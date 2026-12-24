import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { PlayerSaveState } from '../game/types';
import { createInitialSaveState } from '../game/engine';
import { migrateSave } from '../utils/storage';

export interface PublicAuthUser {
  id: string;
  username: string;
  email: string | null;
  passportSerialId: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredAccountRecord {
  id: string;
  username: string;
  usernameLower: string;
  email: string | null;
  emailLower: string | null;
  passwordHash: string; // `${saltHex}:${scryptHex}`
  passportSerialId: string;
  createdAt: string;
  updatedAt: string;
  save: PlayerSaveState;
  syncedAt: string;
}

interface StoredSessionRecord {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

interface AccountsFileSchema {
  version: 1;
  accounts: Record<string, StoredAccountRecord>;
  sessions: Record<string, StoredSessionRecord>;
}

const SESSION_COOKIE_NAME = 'visabound_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const MAX_BODY_BYTES = 256 * 1024;
const USERNAME_REGEX = /^[a-zA-Z0-9_-]{3,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSPORT_SERIAL_REGEX = /^[A-Z0-9-]{4,32}$/;

const DEFAULT_RATE_LIMIT_MAX_FAILS = 5;
const DEFAULT_RATE_LIMIT_WINDOW_MS = 60 * 1000;

export function atomicWriteJsonFile(filePath: string, dataDir: string, payload: unknown): void {
  fs.mkdirSync(dataDir, { recursive: true });
  const uniqueSuffix = `${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}`;
  const tmpPath = `${filePath}.${uniqueSuffix}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    if (expectedBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, derivedBuf);
  } catch {
    return false;
  }
}

function stripControlChars(raw: string): string {
  return raw.replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

export function validateUsername(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Courier username is required.' };
  }
  const cleaned = stripControlChars(raw);
  if (cleaned.length < 3 || cleaned.length > 20) {
    return { ok: false, error: 'Courier username must be 3–20 characters.' };
  }
  if (!USERNAME_REGEX.test(cleaned)) {
    return {
      ok: false,
      error: 'Courier username may only contain letters, numbers, hyphens, and underscores.',
    };
  }
  return { ok: true, value: cleaned };
}

export function validateOptionalEmail(
  raw: unknown
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === undefined || raw === null) {
    return { ok: true, value: null };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Email address must be valid text.' };
  }
  const cleaned = stripControlChars(raw);
  if (!cleaned) {
    return { ok: true, value: null };
  }
  if (cleaned.length > 120 || !EMAIL_REGEX.test(cleaned)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  return { ok: true, value: cleaned };
}

export function validatePassword(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Password must be at least 8 characters with 1 letter and 1 number.' };
  }
  if (raw.length < 8 || raw.length > 128) {
    return { ok: false, error: 'Password must be at least 8 characters with 1 letter and 1 number.' };
  }
  if (!/[A-Za-z]/.test(raw) || !/[0-9]/.test(raw)) {
    return { ok: false, error: 'Password must be at least 8 characters with 1 letter and 1 number.' };
  }
  return { ok: true, value: raw };
}

function toPublicUser(record: StoredAccountRecord): PublicAuthUser {
  return {
    id: record.id,
    username: record.username,
    email: record.email,
    passportSerialId: record.passportSerialId,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function generateUniquePassportSerial(usedSerials: Set<string>): string {
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const num = (crypto.randomInt(1000, 10000)).toString();
    const candidate = `VB-${year}-${num}`;
    if (!usedSerials.has(candidate)) {
      return candidate;
    }
  }
  const fallbackHex = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `VB-${year}-${fallbackHex}`;
}

export interface AuthStoreOptions {
  rateLimitMaxFails?: number;
  rateLimitWindowMs?: number;
}

export type AuthSignupResult =
  | { ok: true; token: string; user: PublicAuthUser; save: PlayerSaveState; syncedAt: string }
  | { ok: false; status: number; field?: 'username' | 'email' | 'password'; error: string };

export type AuthSigninResult =
  | { ok: true; token: string; user: PublicAuthUser; save: PlayerSaveState; syncedAt: string }
  | { ok: false; status: number; error: string; retryAfterSec?: number };

export type AuthMeResult =
  | { authenticated: true; user: PublicAuthUser; save: PlayerSaveState; syncedAt: string }
  | { authenticated: false };

export type AuthSaveResult =
  | { ok: true; syncedAt: string; save: PlayerSaveState }
  | { ok: false; status: number; error: string };

export type AuthChangePasswordResult =
  | { ok: true }
  | { ok: false; status: number; error: string };

export interface AuthStore {
  signup: (rawBody: unknown) => AuthSignupResult;
  signin: (rawBody: unknown) => AuthSigninResult;
  getSession: (token: string | null | undefined) => AuthMeResult;
  signout: (token: string | null | undefined) => { ok: true };
  saveCloudState: (token: string | null | undefined, rawBody: unknown) => AuthSaveResult;
  changePassword: (token: string | null | undefined, rawBody: unknown) => AuthChangePasswordResult;
  getOwnerByPassportId: (passportId: string) => string | null;
  getUserIdForToken: (token: string | null | undefined) => string | null;
  resolveSessionUserIdFromRequest: (req: IncomingMessage) => string | null;
  extractTokenFromRequest: (req: IncomingMessage) => string | null;
}

interface LoginAttemptEntry {
  failures: number;
  blockedUntil: number;
}

export function createAuthStore(
  rootDir: string = process.cwd(),
  options: AuthStoreOptions = {}
): AuthStore {
  const safeRoot = path.resolve(rootDir);
  const dataDir = path.resolve(safeRoot, 'data');
  const filePath = path.resolve(dataDir, 'accounts.json');

  // Strict path confinement check
  if (!filePath.startsWith(dataDir + path.sep)) {
    throw new Error('Account store path escaped data directory.');
  }

  const maxFails = options.rateLimitMaxFails ?? DEFAULT_RATE_LIMIT_MAX_FAILS;
  const windowMs = options.rateLimitWindowMs ?? DEFAULT_RATE_LIMIT_WINDOW_MS;
  const loginAttempts = new Map<string, LoginAttemptEntry>();

  let cache: AccountsFileSchema | null = null;

  const loadFromDisk = (): AccountsFileSchema => {
    if (cache) return cache;
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<AccountsFileSchema>;
        if (
          parsed &&
          typeof parsed === 'object' &&
          parsed.accounts &&
          typeof parsed.accounts === 'object'
        ) {
          cache = {
            version: 1,
            accounts: parsed.accounts,
            sessions:
              parsed.sessions && typeof parsed.sessions === 'object'
                ? parsed.sessions
                : {},
          };
          return cache;
        }
      }
    } catch {
      // Fall back cleanly if corrupted
    }
    cache = { version: 1, accounts: {}, sessions: {} };
    return cache;
  };

  const persistToDisk = (store: AccountsFileSchema): void => {
    try {
      atomicWriteJsonFile(filePath, dataDir, store);
    } catch {
      // Keep in-memory store working on read-only FS
    }
  };

  const pruneExpiredSessions = (store: AccountsFileSchema): boolean => {
    const now = Date.now();
    let pruned = false;
    for (const [tok, sess] of Object.entries(store.sessions)) {
      const exp = Date.parse(sess.expiresAt);
      if (!Number.isFinite(exp) || exp <= now || !store.accounts[sess.userId]) {
        delete store.sessions[tok];
        pruned = true;
      }
    }
    return pruned;
  };

  const issueSession = (store: AccountsFileSchema, userId: string): string => {
    const token = crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    store.sessions[token] = {
      token,
      userId,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
    };
    return token;
  };

  const getValidSessionRecord = (
    token: string | null | undefined
  ): { store: AccountsFileSchema; session: StoredSessionRecord; account: StoredAccountRecord } | null => {
    if (!token || typeof token !== 'string' || token.length < 32) return null;
    const store = loadFromDisk();
    const session = store.sessions[token];
    if (!session) return null;
    const exp = Date.parse(session.expiresAt);
    if (!Number.isFinite(exp) || exp <= Date.now()) {
      delete store.sessions[token];
      persistToDisk(store);
      return null;
    }
    const account = store.accounts[session.userId];
    if (!account) {
      delete store.sessions[token];
      persistToDisk(store);
      return null;
    }
    return { store, session, account };
  };

  const extractTokenFromRequest = (req: IncomingMessage): string | null => {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      const bearer = authHeader.slice(7).trim();
      if (bearer.length >= 32) return bearer;
    }
    const cookieHeader = req.headers.cookie;
    if (typeof cookieHeader === 'string') {
      const parts = cookieHeader.split(';');
      for (const part of parts) {
        const idx = part.indexOf('=');
        if (idx === -1) continue;
        const k = part.slice(0, idx).trim();
        if (k === SESSION_COOKIE_NAME) {
          const val = decodeURIComponent(part.slice(idx + 1).trim());
          if (val.length >= 32) return val;
        }
      }
    }
    return null;
  };

  return {
    signup(rawBody: unknown): AuthSignupResult {
      if (!rawBody || typeof rawBody !== 'object') {
        return { ok: false, status: 400, error: 'Invalid sign-up request.' };
      }
      const obj = rawBody as Record<string, unknown>;
      const userCheck = validateUsername(obj.username);
      if (!userCheck.ok) {
        return { ok: false, status: 400, field: 'username', error: userCheck.error };
      }
      const emailCheck = validateOptionalEmail(obj.email);
      if (!emailCheck.ok) {
        return { ok: false, status: 400, field: 'email', error: emailCheck.error };
      }
      const passCheck = validatePassword(obj.password);
      if (!passCheck.ok) {
        return { ok: false, status: 400, field: 'password', error: passCheck.error };
      }

      const store = loadFromDisk();
      pruneExpiredSessions(store);

      const usernameLower = userCheck.value.toLowerCase();
      const emailLower = emailCheck.value ? emailCheck.value.toLowerCase() : null;
      const usedSerials = new Set<string>();

      for (const acct of Object.values(store.accounts)) {
        usedSerials.add(acct.passportSerialId.toUpperCase());
        if (acct.usernameLower === usernameLower) {
          return {
            ok: false,
            status: 409,
            field: 'username',
            error: 'That Courier username is already registered.',
          };
        }
        if (emailLower && acct.emailLower === emailLower) {
          return {
            ok: false,
            status: 409,
            field: 'email',
            error: 'That email address is already registered to another Courier.',
          };
        }
      }

      let boundSave: PlayerSaveState;
      let boundSerial: string;

      if (obj.initialSave && typeof obj.initialSave === 'object') {
        const migrated = migrateSave(obj.initialSave as Record<string, unknown>);
        const candidateSerial = (migrated.playerSerialId || '').trim().toUpperCase();
        if (PASSPORT_SERIAL_REGEX.test(candidateSerial) && !usedSerials.has(candidateSerial)) {
          boundSerial = candidateSerial;
        } else {
          boundSerial = generateUniquePassportSerial(usedSerials);
        }
        boundSave = {
          ...migrated,
          playerSerialId: boundSerial,
        };
      } else {
        const fresh = createInitialSaveState();
        boundSerial = generateUniquePassportSerial(usedSerials);
        boundSave = {
          ...fresh,
          playerSerialId: boundSerial,
          profile: {
            ...fresh.profile,
            callsign: userCheck.value.slice(0, 18),
          },
        };
      }

      const nowIso = new Date().toISOString();
      const userId = `usr_${crypto.randomBytes(12).toString('hex')}`;
      const account: StoredAccountRecord = {
        id: userId,
        username: userCheck.value,
        usernameLower,
        email: emailCheck.value,
        emailLower,
        passwordHash: hashPassword(passCheck.value),
        passportSerialId: boundSerial,
        createdAt: nowIso,
        updatedAt: nowIso,
        save: boundSave,
        syncedAt: nowIso,
      };

      store.accounts[userId] = account;
      const token = issueSession(store, userId);
      persistToDisk(store);

      return {
        ok: true,
        token,
        user: toPublicUser(account),
        save: boundSave,
        syncedAt: nowIso,
      };
    },

    signin(rawBody: unknown): AuthSigninResult {
      if (!rawBody || typeof rawBody !== 'object') {
        return { ok: false, status: 400, error: 'Invalid sign-in request.' };
      }
      const obj = rawBody as Record<string, unknown>;
      const rawIdentifier = typeof obj.identifier === 'string' ? stripControlChars(obj.identifier) : '';
      const rawPassword = typeof obj.password === 'string' ? obj.password : '';
      if (!rawIdentifier || !rawPassword) {
        return { ok: false, status: 400, error: 'Enter your username or email and password.' };
      }

      const normId = rawIdentifier.toLowerCase();
      const now = Date.now();
      const existingAttempt = loginAttempts.get(normId);
      if (existingAttempt && existingAttempt.blockedUntil > now) {
        const retryAfterSec = Math.max(1, Math.ceil((existingAttempt.blockedUntil - now) / 1000));
        return {
          ok: false,
          status: 429,
          retryAfterSec,
          error: `Too many failed sign-in attempts. Wait ${retryAfterSec}s before trying again.`,
        };
      }

      const store = loadFromDisk();
      let matched: StoredAccountRecord | null = null;
      for (const acct of Object.values(store.accounts)) {
        if (acct.usernameLower === normId || (acct.emailLower && acct.emailLower === normId)) {
          matched = acct;
          break;
        }
      }

      // Always verify against a real hash so timing does not reveal account existence
      const dummyHash =
        '00112233445566778899aabbccddeeff:' + '0'.repeat(128);
      const passwordValid = matched
        ? verifyPassword(rawPassword, matched.passwordHash)
        : (verifyPassword(rawPassword, dummyHash), false);

      if (!matched || !passwordValid) {
        const fails = (existingAttempt && existingAttempt.blockedUntil <= now
          ? existingAttempt.failures
          : existingAttempt?.failures ?? 0) + 1;
        if (fails >= maxFails) {
          loginAttempts.set(normId, {
            failures: 0,
            blockedUntil: now + windowMs,
          });
          const retryAfterSec = Math.max(1, Math.ceil(windowMs / 1000));
          return {
            ok: false,
            status: 429,
            retryAfterSec,
            error: `Too many failed sign-in attempts. Wait ${retryAfterSec}s before trying again.`,
          };
        }
        loginAttempts.set(normId, { failures: fails, blockedUntil: 0 });
        return {
          ok: false,
          status: 401,
          error: 'Incorrect username/email or password.',
        };
      }

      loginAttempts.delete(normId);
      pruneExpiredSessions(store);
      const token = issueSession(store, matched.id);
      persistToDisk(store);

      const safeSave = migrateSave(matched.save as unknown as Record<string, unknown>);
      safeSave.playerSerialId = matched.passportSerialId;

      return {
        ok: true,
        token,
        user: toPublicUser(matched),
        save: safeSave,
        syncedAt: matched.syncedAt,
      };
    },

    getSession(token: string | null | undefined): AuthMeResult {
      const hit = getValidSessionRecord(token);
      if (!hit) {
        return { authenticated: false };
      }
      const safeSave = migrateSave(hit.account.save as unknown as Record<string, unknown>);
      safeSave.playerSerialId = hit.account.passportSerialId;
      return {
        authenticated: true,
        user: toPublicUser(hit.account),
        save: safeSave,
        syncedAt: hit.account.syncedAt,
      };
    },

    signout(token: string | null | undefined): { ok: true } {
      if (token && typeof token === 'string') {
        const store = loadFromDisk();
        if (store.sessions[token]) {
          delete store.sessions[token];
          persistToDisk(store);
        }
      }
      return { ok: true };
    },

    saveCloudState(token: string | null | undefined, rawBody: unknown): AuthSaveResult {
      const hit = getValidSessionRecord(token);
      if (!hit) {
        return { ok: false, status: 401, error: 'Sign in required to sync Passport.' };
      }
      if (!rawBody || typeof rawBody !== 'object') {
        return { ok: false, status: 400, error: 'Invalid save payload.' };
      }
      const obj = rawBody as Record<string, unknown>;
      const candidateSave = obj.save && typeof obj.save === 'object' ? obj.save : null;
      if (!candidateSave) {
        return { ok: false, status: 400, error: 'Save state payload is required.' };
      }

      const migrated = migrateSave(candidateSave as Record<string, unknown>);
      // Lock playerSerialId strictly to the account's bound serial ID
      migrated.playerSerialId = hit.account.passportSerialId;

      const nowIso = new Date().toISOString();
      hit.account.save = migrated;
      hit.account.syncedAt = nowIso;
      hit.account.updatedAt = nowIso;
      persistToDisk(hit.store);

      return { ok: true, syncedAt: nowIso, save: migrated };
    },

    changePassword(token: string | null | undefined, rawBody: unknown): AuthChangePasswordResult {
      const hit = getValidSessionRecord(token);
      if (!hit) {
        return { ok: false, status: 401, error: 'Sign in required to change password.' };
      }
      if (!rawBody || typeof rawBody !== 'object') {
        return { ok: false, status: 400, error: 'Invalid password change request.' };
      }
      const obj = rawBody as Record<string, unknown>;
      const currentPassword = typeof obj.currentPassword === 'string' ? obj.currentPassword : '';
      if (!currentPassword || !verifyPassword(currentPassword, hit.account.passwordHash)) {
        return { ok: false, status: 401, error: 'Current password is incorrect.' };
      }

      const newPassCheck = validatePassword(obj.newPassword);
      if (!newPassCheck.ok) {
        return { ok: false, status: 400, error: newPassCheck.error };
      }
      if (newPassCheck.value === currentPassword) {
        return { ok: false, status: 400, error: 'New password must be different from your current password.' };
      }

      hit.account.passwordHash = hashPassword(newPassCheck.value);
      hit.account.updatedAt = new Date().toISOString();

      // Revoke all OTHER sessions for this user, preserving the current active session
      for (const [sessTok, sess] of Object.entries(hit.store.sessions)) {
        if (sess.userId === hit.account.id && sessTok !== hit.session.token) {
          delete hit.store.sessions[sessTok];
        }
      }
      persistToDisk(hit.store);
      return { ok: true };
    },

    getOwnerByPassportId(passportId: string): string | null {
      const cleaned = passportId.trim().toUpperCase();
      if (!cleaned) return null;
      const store = loadFromDisk();
      for (const acct of Object.values(store.accounts)) {
        if (acct.passportSerialId.toUpperCase() === cleaned) {
          return acct.id;
        }
      }
      return null;
    },

    getUserIdForToken(token: string | null | undefined): string | null {
      const hit = getValidSessionRecord(token);
      return hit ? hit.account.id : null;
    },

    extractTokenFromRequest,

    resolveSessionUserIdFromRequest(req: IncomingMessage): string | null {
      const token = extractTokenFromRequest(req);
      const hit = getValidSessionRecord(token);
      return hit ? hit.account.id : null;
    },
  };
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

function isHttpsRequest(req: IncomingMessage): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim().toLowerCase() === 'https') {
    return true;
  }
  const socket = req.socket as { encrypted?: boolean } | undefined;
  return Boolean(socket?.encrypted);
}

function buildSessionCookie(token: string, req: IncomingMessage, clear = false): string {
  const secure = isHttpsRequest(req);
  const maxAge = clear ? 0 : Math.floor(SESSION_TTL_MS / 1000);
  const val = clear ? '' : encodeURIComponent(token);
  if (secure) {
    return `${SESSION_COOKIE_NAME}=${val}; HttpOnly; Path=/; Max-Age=${maxAge}; Secure; SameSite=None; Partitioned`;
  }
  return `${SESSION_COOKIE_NAME}=${val}; HttpOnly; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
}

function isCsrfAllowed(req: IncomingMessage): boolean {
  const method = (req.method ?? 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;

  // Requests authenticating via Bearer header are not vulnerable to ambient-cookie CSRF
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return true;
  }

  // Same-origin Origin header validation when Origin is present
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) ?? req.headers.host;
  if (typeof origin === 'string' && origin.trim() !== '') {
    try {
      const parsedOrigin = new URL(origin);
      if (host && parsedOrigin.host.toLowerCase() === host.split(',')[0].trim().toLowerCase()) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  // Custom non-simple header protects cookie-based XHR/fetch mutations
  const xrw = req.headers['x-requested-with'];
  if (typeof xrw === 'string' && xrw.toLowerCase() === 'xmlhttprequest') {
    return true;
  }

  // Allow non-browser / cookie-less JSON calls when no session cookie is attached
  const hasSessionCookie =
    typeof req.headers.cookie === 'string' && req.headers.cookie.includes(`${SESSION_COOKIE_NAME}=`);
  return !hasSessionCookie;
}

function readJsonBody(
  req: IncomingMessage
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; error: string }> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    req.on('data', (chunk: Buffer | string) => {
      if (settled) return;
      const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk;
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        settled = true;
        resolve({ ok: false, status: 413, error: 'Payload too large.' });
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      if (chunks.length === 0) {
        resolve({ ok: true, data: {} });
        return;
      }
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve({ ok: true, data: parsed });
      } catch {
        resolve({ ok: false, status: 400, error: 'Malformed JSON body.' });
      }
    });

    req.on('error', () => {
      if (settled) return;
      settled = true;
      resolve({ ok: false, status: 400, error: 'Failed to read request body.' });
    });
  });
}

export function createAuthMiddleware(
  rootDir: string = process.cwd(),
  options: AuthStoreOptions = {}
) {
  const store = createAuthStore(rootDir, options);

  const middleware = async function authMiddleware(
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void
  ) {
    const rawUrl = req.url ?? '';
    if (!rawUrl.startsWith('/api/auth')) {
      next();
      return;
    }

    const parsedUrl = new URL(rawUrl, 'http://localhost');
    const pathname = parsedUrl.pathname;
    const method = (req.method ?? 'GET').toUpperCase();

    if (!isCsrfAllowed(req)) {
      sendJson(res, 403, { ok: false, error: 'Cross-origin request rejected.' });
      return;
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      const token = store.extractTokenFromRequest(req);
      const me = store.getSession(token);
      sendJson(res, 200, me);
      return;
    }

    if (pathname === '/api/auth/signup' && method === 'POST') {
      const bodyRes = await readJsonBody(req);
      if (!bodyRes.ok) {
        sendJson(res, bodyRes.status, { ok: false, error: bodyRes.error });
        return;
      }
      const signupRes = store.signup(bodyRes.data);
      if (signupRes.ok) {
        res.setHeader('Set-Cookie', buildSessionCookie(signupRes.token, req, false));
        sendJson(res, 201, signupRes);
      } else {
        sendJson(res, signupRes.status, {
          ok: false,
          field: signupRes.field,
          error: signupRes.error,
        });
      }
      return;
    }

    if (pathname === '/api/auth/signin' && method === 'POST') {
      const bodyRes = await readJsonBody(req);
      if (!bodyRes.ok) {
        sendJson(res, bodyRes.status, { ok: false, error: bodyRes.error });
        return;
      }
      const signinRes = store.signin(bodyRes.data);
      if (signinRes.ok) {
        res.setHeader('Set-Cookie', buildSessionCookie(signinRes.token, req, false));
        sendJson(res, 200, signinRes);
      } else {
        if (signinRes.retryAfterSec) {
          res.setHeader('Retry-After', String(signinRes.retryAfterSec));
        }
        sendJson(res, signinRes.status, { ok: false, error: signinRes.error });
      }
      return;
    }

    if (pathname === '/api/auth/signout' && method === 'POST') {
      const token = store.extractTokenFromRequest(req);
      store.signout(token);
      res.setHeader('Set-Cookie', buildSessionCookie('', req, true));
      sendJson(res, 200, { ok: true });
      return;
    }

    if (pathname === '/api/auth/save' && method === 'PUT') {
      const bodyRes = await readJsonBody(req);
      if (!bodyRes.ok) {
        sendJson(res, bodyRes.status, { ok: false, error: bodyRes.error });
        return;
      }
      const token = store.extractTokenFromRequest(req);
      const saveRes = store.saveCloudState(token, bodyRes.data);
      if (saveRes.ok) {
        sendJson(res, 200, { ok: true, syncedAt: saveRes.syncedAt });
      } else {
        sendJson(res, saveRes.status, { ok: false, error: saveRes.error });
      }
      return;
    }

    if (pathname === '/api/auth/change-password' && method === 'POST') {
      const bodyRes = await readJsonBody(req);
      if (!bodyRes.ok) {
        sendJson(res, bodyRes.status, { ok: false, error: bodyRes.error });
        return;
      }
      const token = store.extractTokenFromRequest(req);
      const chgRes = store.changePassword(token, bodyRes.data);
      if (chgRes.ok) {
        sendJson(res, 200, { ok: true });
      } else {
        sendJson(res, chgRes.status, { ok: false, error: chgRes.error });
      }
      return;
    }

    sendJson(res, 404, { ok: false, error: 'Unknown authentication endpoint.' });
  };

  return { middleware, store };
}
