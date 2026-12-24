import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { createInitialSaveState } from '../game/engine';
import { createAuthMiddleware, createAuthStore, hashPassword, verifyPassword } from './authStore';
import { createEnvoyRegistryMiddleware, createEnvoyRegistryStore } from './envoyRegistry';

function makeTempRoot(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'visabound-auth-test-'));
}

function cleanupDir(dir: string): void {
  fs.rmSync(dir, { recursive: true, force: true });
}

async function startTestServer(rootDir: string, options?: { rateLimitMaxFails?: number; rateLimitWindowMs?: number }) {
  const auth = createAuthMiddleware(rootDir, options);
  const envoy = createEnvoyRegistryMiddleware(rootDir, {
    getPassportOwner: auth.store.getOwnerByPassportId,
    resolveSessionUserId: auth.store.resolveSessionUserIdFromRequest,
  });

  const server = http.createServer((req, res) => {
    auth.middleware(req, res, () => {
      envoy(req, res, () => {
        res.statusCode = 404;
        res.end('Not found');
      });
    });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return {
    baseUrl,
    auth,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

describe('Consular Account Vault (authStore + HTTP API + Envoy ownership)', () => {
  it('hashes passwords with unique salts using scrypt and never persists plaintext', () => {
    const h1 = hashPassword('Meridian42!');
    const h2 = hashPassword('Meridian42!');
    assert.notEqual(h1, h2);
    assert.equal(verifyPassword('Meridian42!', h1), true);
    assert.equal(verifyPassword('WrongPass99', h1), false);

    const tmp = makeTempRoot();
    try {
      const store = createAuthStore(tmp);
      const res = store.signup({
        username: 'Archivist_1',
        email: 'archivist@vael.org',
        password: 'SecretPass42',
      });
      assert.equal(res.ok, true);
      if (!res.ok) return;
      assert.equal('passwordHash' in (res.user as unknown as Record<string, unknown>), false);

      const diskRaw = fs.readFileSync(path.join(tmp, 'data', 'accounts.json'), 'utf8');
      assert.equal(diskRaw.includes('SecretPass42'), false, 'Plaintext password must never appear on disk');
    } finally {
      cleanupDir(tmp);
    }
  });

  it('enforces validation and case-insensitive uniqueness for username and email', () => {
    const tmp = makeTempRoot();
    try {
      const store = createAuthStore(tmp);
      const badUser = store.signup({ username: 'a!', password: 'ValidPass1' });
      assert.equal(badUser.ok, false);
      if (!badUser.ok) assert.equal(badUser.status, 400);

      const badPw = store.signup({ username: 'CourierOne', password: 'onlyletters' });
      assert.equal(badPw.ok, false);
      if (!badPw.ok) {
        assert.equal(badPw.status, 400);
        assert.match(badPw.error, /8 characters with 1 letter and 1 number/i);
      }

      const ok1 = store.signup({
        username: 'NovaCourier',
        email: 'Nova@Realm.io',
        password: 'Password123',
      });
      assert.equal(ok1.ok, true);

      const dupUser = store.signup({
        username: 'novacourier',
        email: 'other@realm.io',
        password: 'Password123',
      });
      assert.equal(dupUser.ok, false);
      if (!dupUser.ok) {
        assert.equal(dupUser.status, 409);
        assert.equal(dupUser.error, 'That Courier username is already registered.');
      }

      const dupEmail = store.signup({
        username: 'NovaCourier2',
        email: 'nova@realm.io',
        password: 'Password123',
      });
      assert.equal(dupEmail.ok, false);
      if (!dupEmail.ok) {
        assert.equal(dupEmail.status, 409);
      }
    } finally {
      cleanupDir(tmp);
    }
  });

  it('supports signin by username or email, returns generic 401 on wrong creds, and rate-limits after 5 failures', () => {
    const tmp = makeTempRoot();
    try {
      const store = createAuthStore(tmp, { rateLimitMaxFails: 5, rateLimitWindowMs: 15_000 });
      const reg = store.signup({
        username: 'Kaelen_V',
        email: 'kaelen@meridian.org',
        password: 'Compass99',
      });
      assert.equal(reg.ok, true);

      const byUser = store.signin({ identifier: 'kaelen_v', password: 'Compass99' });
      assert.equal(byUser.ok, true);

      const byEmail = store.signin({ identifier: 'KAELEN@MERIDIAN.ORG', password: 'Compass99' });
      assert.equal(byEmail.ok, true);

      // 4 consecutive bad attempts return generic 401
      for (let i = 0; i < 4; i += 1) {
        const fail = store.signin({ identifier: 'kaelen_v', password: 'WrongPassword1' });
        assert.equal(fail.ok, false);
        if (!fail.ok) {
          assert.equal(fail.status, 401);
          assert.equal(fail.error, 'Incorrect username/email or password.');
        }
      }

      // 5th consecutive failure triggers 429 cooldown
      const throttled = store.signin({ identifier: 'kaelen_v', password: 'WrongPassword1' });
      assert.equal(throttled.ok, false);
      if (!throttled.ok) {
        assert.equal(throttled.status, 429);
      }

      // Even correct password is blocked during active cooldown window
      const stillBlocked = store.signin({ identifier: 'kaelen_v', password: 'Compass99' });
      assert.equal(stillBlocked.ok, false);
      if (!stillBlocked.ok) {
        assert.equal(stillBlocked.status, 429);
      }
    } finally {
      cleanupDir(tmp);
    }
  });

  it('links Guest Passport progress on signup and generates collision-free serial if already owned', () => {
    const tmp = makeTempRoot();
    try {
      const store = createAuthStore(tmp);
      const guestSave = createInitialSaveState();
      guestSave.playerSerialId = 'VB-2026-7741';
      guestSave.mintMarks = 987;
      guestSave.profile.callsign = 'SOLAR-ACE';

      const accA = store.signup({
        username: 'CourierAlpha',
        password: 'AlphaPass1',
        initialSave: guestSave,
      });
      assert.equal(accA.ok, true);
      if (!accA.ok) return;
      assert.equal(accA.user.passportSerialId, 'VB-2026-7741');
      assert.equal(accA.save.mintMarks, 987);
      assert.equal(accA.save.profile.callsign, 'SOLAR-ACE');

      // Second account attempting to claim the exact same serial gets a collision-free serial instead
      const accB = store.signup({
        username: 'CourierBeta',
        password: 'BetaPass2',
        initialSave: guestSave,
      });
      assert.equal(accB.ok, true);
      if (!accB.ok) return;
      assert.notEqual(accB.user.passportSerialId, 'VB-2026-7741');
      assert.equal(accB.save.playerSerialId, accB.user.passportSerialId);
      assert.equal(accB.save.mintMarks, 987);
    } finally {
      cleanupDir(tmp);
    }
  });

  it('isolates Account A and Account B cloud saves, locks playerSerialId, revokes sessions on signout & password change', () => {
    const tmp = makeTempRoot();
    try {
      const store = createAuthStore(tmp);
      const a = store.signup({ username: 'VaultOne', password: 'VaultPass1' });
      const b = store.signup({ username: 'VaultTwo', password: 'VaultPass2' });
      assert.equal(a.ok && b.ok, true);
      if (!a.ok || !b.ok) return;

      // Save custom state to Account A while attempting to spoof Account B's serial ID
      const modifiedA = {
        ...a.save,
        mintMarks: 4321,
        playerSerialId: b.user.passportSerialId,
      };
      const putA = store.saveCloudState(a.token, { save: modifiedA });
      assert.equal(putA.ok, true);
      if (!putA.ok) return;
      // Server MUST lock playerSerialId back to Account A's bound serial
      assert.equal(putA.save.playerSerialId, a.user.passportSerialId);
      assert.equal(putA.save.mintMarks, 4321);

      // Account B remains untouched
      const meB = store.getSession(b.token);
      assert.equal(meB.authenticated, true);
      if (meB.authenticated) {
        assert.notEqual(meB.save.mintMarks, 4321);
        assert.equal(meB.user.passportSerialId, b.user.passportSerialId);
      }

      // Create second session for Account A, then change password from first session
      const aSession2 = store.signin({ identifier: 'VaultOne', password: 'VaultPass1' });
      assert.equal(aSession2.ok, true);
      if (!aSession2.ok) return;

      const chgFail = store.changePassword(a.token, {
        currentPassword: 'WrongPassword1',
        newPassword: 'NewVaultPass9',
      });
      assert.equal(chgFail.ok, false);

      const chgOk = store.changePassword(a.token, {
        currentPassword: 'VaultPass1',
        newPassword: 'NewVaultPass9',
      });
      assert.equal(chgOk.ok, true);

      // Current session stays valid; other session is revoked
      assert.equal(store.getSession(a.token).authenticated, true);
      assert.equal(store.getSession(aSession2.token).authenticated, false);

      // Signout revokes current session
      store.signout(a.token);
      assert.equal(store.getSession(a.token).authenticated, false);

      // Old password no longer works; new password works
      assert.equal(store.signin({ identifier: 'VaultOne', password: 'VaultPass1' }).ok, false);
      assert.equal(store.signin({ identifier: 'VaultOne', password: 'NewVaultPass9' }).ok, true);
    } finally {
      cleanupDir(tmp);
    }
  });

  it('enforces HTTP auth cookies, GET /api/auth/me 200 guest response, and Envoy Directory ownership protection', async () => {
    const tmp = makeTempRoot();
    const srv = await startTestServer(tmp);
    try {
      // Guest /api/auth/me returns 200 { authenticated: false } (never 401 console noise)
      const guestMe = await fetch(`${srv.baseUrl}/api/auth/me`);
      assert.equal(guestMe.status, 200);
      const guestMeJson = (await guestMe.json()) as { authenticated: boolean };
      assert.equal(guestMeJson.authenticated, false);

      // Sign up Account A & Account B over HTTP
      const upA = await fetch(`${srv.baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ username: 'EnvoyAlpha', password: 'EnvoyPass1' }),
      });
      assert.equal(upA.status, 201);
      const setCookie = upA.headers.get('set-cookie') ?? '';
      assert.match(setCookie, /visabound_session=/);
      assert.match(setCookie, /HttpOnly/i);
      const dataA = (await upA.json()) as { token: string; user: { passportSerialId: string } };

      const upB = await fetch(`${srv.baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ username: 'EnvoyBeta', password: 'EnvoyPass2' }),
      });
      assert.equal(upB.status, 201);
      const dataB = (await upB.json()) as { token: string; user: { passportSerialId: string } };

      // Unauthenticated spoofing of Account A's Passport ID MUST be rejected with 403
      const spoofUnauth = await fetch(`${srv.baseUrl}/api/envoys/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passportId: dataA.user.passportSerialId,
          callsign: 'IMPOSTOR',
        }),
      });
      assert.equal(spoofUnauth.status, 403);

      // Account B attempting to overwrite Account A's Passport ID MUST be rejected with 403
      const spoofB = await fetch(`${srv.baseUrl}/api/envoys/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${dataB.token}`,
        },
        body: JSON.stringify({
          passportId: dataA.user.passportSerialId,
          callsign: 'IMPOSTOR-B',
        }),
      });
      assert.equal(spoofB.status, 403);

      // Account A publishing its own Passport ID succeeds (200)
      const legitA = await fetch(`${srv.baseUrl}/api/envoys/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${dataA.token}`,
        },
        body: JSON.stringify({
          passportId: dataA.user.passportSerialId,
          callsign: 'REAL-ALPHA',
        }),
      });
      assert.equal(legitA.status, 200);

      // Unclaimed Guest Passport ID still publishes normally (200)
      const guestPub = await fetch(`${srv.baseUrl}/api/envoys/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passportId: 'VB-2026-9911',
          callsign: 'GUEST-ROVER',
        }),
      });
      assert.equal(guestPub.status, 200);
    } finally {
      await srv.close();
      cleanupDir(tmp);
    }
  });

  it('handles rapid concurrent writes cleanly without .tmp filename collisions', async () => {
    const tmp = makeTempRoot();
    try {
      const authStore = createAuthStore(tmp);
      const envoyStore = createEnvoyRegistryStore(tmp);

      const writes = Array.from({ length: 12 }, (_, idx) =>
        Promise.resolve().then(() => {
          const r1 = authStore.signup({
            username: `ConcUser_${idx}`,
            password: `ConcPass${idx}9`,
          });
          const r2 = envoyStore.publish({
            passportId: `VB-2026-${3000 + idx}`,
            callsign: `CONC-${idx}`,
          });
          return { r1: r1.ok, r2: r2.ok };
        })
      );

      const results = await Promise.all(writes);
      for (const r of results) {
        assert.equal(r.r1, true);
        assert.equal(r.r2, true);
      }

      // No leftover .tmp files in data/
      const dataFiles = fs.readdirSync(path.join(tmp, 'data'));
      assert.equal(dataFiles.some((f) => f.endsWith('.tmp')), false);
    } finally {
      cleanupDir(tmp);
    }
  });
});
