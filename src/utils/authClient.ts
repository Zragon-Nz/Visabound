import { createInitialSaveState } from '../game/engine';
import { PlayerSaveState } from '../game/types';
import { migrateSave } from './storage';

export type AuthStorageMode = 'cloud' | 'local_vault';

export interface AuthUser {
  id: string;
  username: string;
  email: string | null;
  passportSerialId: string;
  createdAt: string;
  updatedAt: string;
}

export type AuthSessionRestoreResult =
  | {
      authenticated: true;
      mode: AuthStorageMode;
      user: AuthUser;
      save: PlayerSaveState;
      syncedAt: string;
    }
  | {
      authenticated: false;
      mode: AuthStorageMode;
    };

export type AuthActionResult =
  | {
      ok: true;
      mode: AuthStorageMode;
      user: AuthUser;
      save: PlayerSaveState;
      syncedAt: string;
    }
  | {
      ok: false;
      field?: 'username' | 'email' | 'password';
      error: string;
    };

export type CloudSyncResult =
  | { ok: true; mode: AuthStorageMode; syncedAt: string }
  | { ok: false; error: string };

export type ChangePasswordResult =
  | { ok: true; mode: AuthStorageMode }
  | { ok: false; error: string };

// Active bearer token is kept strictly in module memory (never written to localStorage/sessionStorage).
let memoryBearerToken: string | null = null;
let activeAuthMode: AuthStorageMode = 'cloud';
let activeLocalUserId: string | null = null;

export function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
    ...(extra ?? {}),
  };
  if (memoryBearerToken) {
    headers.Authorization = `Bearer ${memoryBearerToken}`;
  }
  return headers;
}

export function getCurrentAuthMode(): AuthStorageMode {
  return activeAuthMode;
}

// ---------------------------------------------------------------------------
// Offline Local Account Vault Fallback (Web Crypto PBKDF2-SHA256)
// Used ONLY when the /api/auth/* server middleware is unreachable (e.g., static build)
// ---------------------------------------------------------------------------
const LOCAL_VAULT_STORAGE_KEY = 'visabound_local_accounts_v1';
const LOCAL_ACTIVE_USER_KEY = 'visabound_local_active_uid_v1';
const USERNAME_REGEX = /^[a-zA-Z0-9_-]{3,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface LocalVaultAccount {
  id: string;
  username: string;
  usernameLower: string;
  email: string | null;
  emailLower: string | null;
  saltHex: string;
  hashHex: string;
  passportSerialId: string;
  createdAt: string;
  updatedAt: string;
  save: PlayerSaveState;
  syncedAt: string;
}

interface LocalVaultSchema {
  version: 1;
  accounts: Record<string, LocalVaultAccount>;
}

const localFailedLogins = new Map<string, { failures: number; blockedUntil: number }>();

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const len = Math.floor(hex.length / 2);
  const out = new Uint8Array(new ArrayBuffer(len));
  for (let i = 0; i < len; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hashLocalPassword(password: string, saltHex?: string): Promise<{ saltHex: string; hashHex: string }> {
  const subtle = typeof crypto !== 'undefined' ? crypto.subtle : undefined;
  const saltBytes: Uint8Array<ArrayBuffer> = saltHex
    ? hexToBytes(saltHex)
    : (() => {
        const arr = new Uint8Array(new ArrayBuffer(16));
        crypto.getRandomValues(arr);
        return arr;
      })();
  const finalSaltHex = saltHex ?? bytesToHex(saltBytes);

  if (subtle) {
    const enc = new TextEncoder();
    const keyMaterial = await subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
      'deriveBits',
    ]);
    const derived = await subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations: 100000,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return { saltHex: finalSaltHex, hashHex: bytesToHex(new Uint8Array(derived)) };
  }

  // Fallback for non-secure contexts without crypto.subtle
  let acc = 2166136261;
  const input = `${finalSaltHex}:${password}`;
  for (let i = 0; i < input.length; i += 1) {
    acc ^= input.charCodeAt(i);
    acc = Math.imul(acc, 16777619);
  }
  return { saltHex: finalSaltHex, hashHex: (acc >>> 0).toString(16).padStart(8, '0') };
}

function readLocalVault(): LocalVaultSchema {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { version: 1, accounts: {} };
    }
    const raw = window.localStorage.getItem(LOCAL_VAULT_STORAGE_KEY);
    if (!raw) return { version: 1, accounts: {} };
    const parsed = JSON.parse(raw) as Partial<LocalVaultSchema>;
    if (parsed && typeof parsed === 'object' && parsed.accounts) {
      return { version: 1, accounts: parsed.accounts };
    }
  } catch {
    // Ignore corrupt local vault
  }
  return { version: 1, accounts: {} };
}

function writeLocalVault(vault: LocalVaultSchema): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(LOCAL_VAULT_STORAGE_KEY, JSON.stringify(vault));
  } catch {
    // Storage quota error
  }
}

function setLocalActiveUid(uid: string | null): void {
  activeLocalUserId = uid;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (uid) {
      window.localStorage.setItem(LOCAL_ACTIVE_USER_KEY, uid);
    } else {
      window.localStorage.removeItem(LOCAL_ACTIVE_USER_KEY);
    }
  } catch {
    // Ignore
  }
}

function getLocalActiveUid(): string | null {
  if (activeLocalUserId) return activeLocalUserId;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(LOCAL_ACTIVE_USER_KEY);
  } catch {
    return null;
  }
}

function toLocalPublicUser(acct: LocalVaultAccount): AuthUser {
  return {
    id: acct.id,
    username: acct.username,
    email: acct.email,
    passportSerialId: acct.passportSerialId,
    createdAt: acct.createdAt,
    updatedAt: acct.updatedAt,
  };
}

function generateLocalSerial(used: Set<string>): string {
  const year = new Date().getFullYear();
  for (let i = 0; i < 40; i += 1) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const candidate = `VB-${year}-${num}`;
    if (!used.has(candidate)) return candidate;
  }
  return `VB-${year}-${Date.now().toString().slice(-4)}`;
}

async function localVaultSignUp(params: {
  username: string;
  email?: string;
  password: string;
  initialSave?: PlayerSaveState;
}): Promise<AuthActionResult> {
  const username = params.username.trim();
  if (!USERNAME_REGEX.test(username)) {
    return {
      ok: false,
      field: 'username',
      error: 'Courier username must be 3–20 letters, numbers, hyphens, or underscores.',
    };
  }
  const email = params.email?.trim() || null;
  if (email && !EMAIL_REGEX.test(email)) {
    return { ok: false, field: 'email', error: 'Please enter a valid email address.' };
  }
  if (params.password.length < 8 || !/[A-Za-z]/.test(params.password) || !/[0-9]/.test(params.password)) {
    return {
      ok: false,
      field: 'password',
      error: 'Password must be at least 8 characters with 1 letter and 1 number.',
    };
  }

  const vault = readLocalVault();
  const usernameLower = username.toLowerCase();
  const emailLower = email ? email.toLowerCase() : null;
  const usedSerials = new Set<string>();

  for (const acct of Object.values(vault.accounts)) {
    usedSerials.add(acct.passportSerialId.toUpperCase());
    if (acct.usernameLower === usernameLower) {
      return { ok: false, field: 'username', error: 'That Courier username is already registered.' };
    }
    if (emailLower && acct.emailLower === emailLower) {
      return { ok: false, field: 'email', error: 'That email address is already registered to another Courier.' };
    }
  }

  let boundSave: PlayerSaveState;
  let boundSerial: string;
  if (params.initialSave) {
    const migrated = migrateSave(params.initialSave as unknown as Record<string, unknown>);
    const candidate = (migrated.playerSerialId || '').trim().toUpperCase();
    boundSerial = candidate && !usedSerials.has(candidate) ? candidate : generateLocalSerial(usedSerials);
    boundSave = { ...migrated, playerSerialId: boundSerial };
  } else {
    const fresh = createInitialSaveState();
    boundSerial = generateLocalSerial(usedSerials);
    boundSave = {
      ...fresh,
      playerSerialId: boundSerial,
      profile: { ...fresh.profile, callsign: username.slice(0, 18) },
    };
  }

  const { saltHex, hashHex } = await hashLocalPassword(params.password);
  const nowIso = new Date().toISOString();
  const id = `lusr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  const record: LocalVaultAccount = {
    id,
    username,
    usernameLower,
    email,
    emailLower,
    saltHex,
    hashHex,
    passportSerialId: boundSerial,
    createdAt: nowIso,
    updatedAt: nowIso,
    save: boundSave,
    syncedAt: nowIso,
  };

  vault.accounts[id] = record;
  writeLocalVault(vault);
  activeAuthMode = 'local_vault';
  setLocalActiveUid(id);

  return {
    ok: true,
    mode: 'local_vault',
    user: toLocalPublicUser(record),
    save: boundSave,
    syncedAt: nowIso,
  };
}

async function localVaultSignIn(identifier: string, password: string): Promise<AuthActionResult> {
  const normId = identifier.trim().toLowerCase();
  const now = Date.now();
  const attempt = localFailedLogins.get(normId);
  if (attempt && attempt.blockedUntil > now) {
    const sec = Math.max(1, Math.ceil((attempt.blockedUntil - now) / 1000));
    return { ok: false, error: `Too many failed sign-in attempts. Wait ${sec}s before trying again.` };
  }

  const vault = readLocalVault();
  const match = Object.values(vault.accounts).find(
    (a) => a.usernameLower === normId || (a.emailLower && a.emailLower === normId)
  );
  if (!match) {
    const fails = (attempt?.failures ?? 0) + 1;
    localFailedLogins.set(normId, {
      failures: fails >= 5 ? 0 : fails,
      blockedUntil: fails >= 5 ? now + 60_000 : 0,
    });
    return { ok: false, error: 'Incorrect username/email or password.' };
  }

  const { hashHex } = await hashLocalPassword(password, match.saltHex);
  if (!constantTimeHexEqual(hashHex, match.hashHex)) {
    const fails = (attempt?.failures ?? 0) + 1;
    localFailedLogins.set(normId, {
      failures: fails >= 5 ? 0 : fails,
      blockedUntil: fails >= 5 ? now + 60_000 : 0,
    });
    return { ok: false, error: 'Incorrect username/email or password.' };
  }

  localFailedLogins.delete(normId);
  activeAuthMode = 'local_vault';
  setLocalActiveUid(match.id);
  const safeSave = migrateSave(match.save as unknown as Record<string, unknown>);
  safeSave.playerSerialId = match.passportSerialId;

  return {
    ok: true,
    mode: 'local_vault',
    user: toLocalPublicUser(match),
    save: safeSave,
    syncedAt: match.syncedAt,
  };
}

// ---------------------------------------------------------------------------
// Public Client API (Server-first with transparent Local Vault fallback)
// ---------------------------------------------------------------------------
export async function fetchCurrentSession(): Promise<AuthSessionRestoreResult> {
  try {
    if (typeof fetch === 'function') {
      const resp = await fetch('/api/auth/me', {
        method: 'GET',
        credentials: 'same-origin',
        headers: getAuthHeaders({ Accept: 'application/json' }),
      });
      if (resp.ok) {
        activeAuthMode = 'cloud';
        const data = (await resp.json()) as {
          authenticated?: boolean;
          user?: AuthUser;
          save?: PlayerSaveState;
          syncedAt?: string;
        };
        if (data.authenticated && data.user && data.save) {
          return {
            authenticated: true,
            mode: 'cloud',
            user: data.user,
            save: migrateSave(data.save as unknown as Record<string, unknown>),
            syncedAt: data.syncedAt ?? new Date().toISOString(),
          };
        }
        return { authenticated: false, mode: 'cloud' };
      }
    }
  } catch {
    // Server unreachable — fall back to offline Local Account Vault
  }

  activeAuthMode = 'local_vault';
  const uid = getLocalActiveUid();
  if (uid) {
    const vault = readLocalVault();
    const acct = vault.accounts[uid];
    if (acct) {
      const safeSave = migrateSave(acct.save as unknown as Record<string, unknown>);
      safeSave.playerSerialId = acct.passportSerialId;
      return {
        authenticated: true,
        mode: 'local_vault',
        user: toLocalPublicUser(acct),
        save: safeSave,
        syncedAt: acct.syncedAt,
      };
    }
  }
  return { authenticated: false, mode: 'local_vault' };
}

export async function signUpAccount(params: {
  username: string;
  email?: string;
  password: string;
  initialSave?: PlayerSaveState;
}): Promise<AuthActionResult> {
  try {
    if (typeof fetch === 'function') {
      const resp = await fetch('/api/auth/signup', {
        method: 'POST',
        credentials: 'same-origin',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          username: params.username.trim(),
          email: params.email?.trim() || undefined,
          password: params.password,
          initialSave: params.initialSave,
        }),
      });
      const contentType = resp.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        activeAuthMode = 'cloud';
        const data = (await resp.json()) as {
          ok?: boolean;
          token?: string;
          user?: AuthUser;
          save?: PlayerSaveState;
          syncedAt?: string;
          field?: 'username' | 'email' | 'password';
          error?: string;
        };
        if (resp.ok && data.ok && data.user && data.save) {
          memoryBearerToken = data.token ?? null;
          setLocalActiveUid(null);
          return {
            ok: true,
            mode: 'cloud',
            user: data.user,
            save: migrateSave(data.save as unknown as Record<string, unknown>),
            syncedAt: data.syncedAt ?? new Date().toISOString(),
          };
        }
        return {
          ok: false,
          field: data.field,
          error: data.error ?? 'Could not create Consular account.',
        };
      }
    }
  } catch {
    // Fall back to offline Local Account Vault
  }

  return localVaultSignUp(params);
}

export async function signInAccount(
  identifier: string,
  password: string
): Promise<AuthActionResult> {
  try {
    if (typeof fetch === 'function') {
      const resp = await fetch('/api/auth/signin', {
        method: 'POST',
        credentials: 'same-origin',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
        }),
      });
      const contentType = resp.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        activeAuthMode = 'cloud';
        const data = (await resp.json()) as {
          ok?: boolean;
          token?: string;
          user?: AuthUser;
          save?: PlayerSaveState;
          syncedAt?: string;
          error?: string;
        };
        if (resp.ok && data.ok && data.user && data.save) {
          memoryBearerToken = data.token ?? null;
          setLocalActiveUid(null);
          return {
            ok: true,
            mode: 'cloud',
            user: data.user,
            save: migrateSave(data.save as unknown as Record<string, unknown>),
            syncedAt: data.syncedAt ?? new Date().toISOString(),
          };
        }
        return {
          ok: false,
          error: data.error ?? 'Incorrect username/email or password.',
        };
      }
    }
  } catch {
    // Fall back to offline Local Account Vault
  }

  return localVaultSignIn(identifier, password);
}

export async function signOutAccount(): Promise<void> {
  if (activeAuthMode === 'cloud') {
    try {
      if (typeof fetch === 'function') {
        await fetch('/api/auth/signout', {
          method: 'POST',
          credentials: 'same-origin',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: '{}',
        });
      }
    } catch {
      // Clear local session state regardless
    }
  }
  memoryBearerToken = null;
  setLocalActiveUid(null);
}

export async function syncCloudSave(save: PlayerSaveState): Promise<CloudSyncResult> {
  if (activeAuthMode === 'cloud') {
    try {
      if (typeof fetch === 'function') {
        const resp = await fetch('/api/auth/save', {
          method: 'PUT',
          credentials: 'same-origin',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ save, updatedAt: new Date().toISOString() }),
        });
        const contentType = resp.headers.get('content-type') ?? '';
        if (contentType.includes('application/json')) {
          const data = (await resp.json()) as {
            ok?: boolean;
            syncedAt?: string;
            error?: string;
          };
          if (resp.ok && data.ok) {
            return {
              ok: true,
              mode: 'cloud',
              syncedAt: data.syncedAt ?? new Date().toISOString(),
            };
          }
          return { ok: false, error: data.error ?? 'Cloud sync failed.' };
        }
      }
    } catch {
      return { ok: false, error: 'Consular vault temporarily unreachable — saved locally.' };
    }
  }

  // Offline Local Vault sync
  const uid = getLocalActiveUid();
  if (!uid) {
    return { ok: false, error: 'Not signed in.' };
  }
  const vault = readLocalVault();
  const acct = vault.accounts[uid];
  if (!acct) {
    return { ok: false, error: 'Local Vault account not found.' };
  }
  const nowIso = new Date().toISOString();
  acct.save = { ...save, playerSerialId: acct.passportSerialId };
  acct.syncedAt = nowIso;
  acct.updatedAt = nowIso;
  writeLocalVault(vault);
  return { ok: true, mode: 'local_vault', syncedAt: nowIso };
}

export async function changeAccountPassword(
  currentPassword: string,
  newPassword: string
): Promise<ChangePasswordResult> {
  if (activeAuthMode === 'cloud') {
    try {
      if (typeof fetch === 'function') {
        const resp = await fetch('/api/auth/change-password', {
          method: 'POST',
          credentials: 'same-origin',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        const contentType = resp.headers.get('content-type') ?? '';
        if (contentType.includes('application/json')) {
          const data = (await resp.json()) as { ok?: boolean; error?: string };
          if (resp.ok && data.ok) {
            return { ok: true, mode: 'cloud' };
          }
          return { ok: false, error: data.error ?? 'Could not update password.' };
        }
      }
    } catch {
      return { ok: false, error: 'Consular server unreachable. Try again when online.' };
    }
  }

  const uid = getLocalActiveUid();
  if (!uid) return { ok: false, error: 'Not signed in.' };
  const vault = readLocalVault();
  const acct = vault.accounts[uid];
  if (!acct) return { ok: false, error: 'Account not found.' };

  const currentCheck = await hashLocalPassword(currentPassword, acct.saltHex);
  if (!constantTimeHexEqual(currentCheck.hashHex, acct.hashHex)) {
    return { ok: false, error: 'Current password is incorrect.' };
  }
  if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
    return {
      ok: false,
      error: 'Password must be at least 8 characters with 1 letter and 1 number.',
    };
  }
  if (newPassword === currentPassword) {
    return { ok: false, error: 'New password must be different from your current password.' };
  }
  const freshHash = await hashLocalPassword(newPassword);
  acct.saltHex = freshHash.saltHex;
  acct.hashHex = freshHash.hashHex;
  acct.updatedAt = new Date().toISOString();
  writeLocalVault(vault);
  return { ok: true, mode: 'local_vault' };
}
