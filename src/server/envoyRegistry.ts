import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type {
  FellowEnvoy,
  PassportCoverMaterial,
  PassportCoverTrim,
  StatGrade,
} from '../game/types';

export interface StoredEnvoyRecord {
  id: string;
  envoy: FellowEnvoy;
  updatedAt: string;
}

export interface StoredPostcardExchange {
  fromId: string;
  toId: string;
  date: string;
  recordedAt: string;
}

interface RegistryFileSchema {
  version: 1;
  envoys: Record<string, StoredEnvoyRecord>;
  postcards: StoredPostcardExchange[];
}

const VALID_COVER_MATERIALS = new Set<PassportCoverMaterial>([
  'obsidian_navy',
  'burgundy_diplomatic',
  'forest_consulate',
  'ivory_sovereign',
  'volcanic_slate',
]);

const VALID_FOIL_TRIMS = new Set<PassportCoverTrim>([
  'gilded_brass',
  'cobalt_enamel',
  'crimson_velvet',
  'emerald_sylvanglass',
]);

const VALID_STAT_GRADES = new Set<StatGrade>(['D', 'C', 'B', 'A', 'S', 'S+']);

const PASSPORT_ID_REGEX = /^[A-Z0-9-]{4,32}$/;
const SAFE_ID_REGEX = /^[a-zA-Z0-9:_-]{1,48}$/;
const MAX_BODY_BYTES = 16 * 1024;
const MAX_REGISTRY_ENTRIES = 2000;
const MAX_POSTCARD_ENTRIES = 5000;

export function normalizePassportId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase();
  if (!PASSPORT_ID_REGEX.test(cleaned)) return null;
  return cleaned;
}

function cleanText(raw: unknown, fallback: string, maxLen: number): string {
  if (typeof raw !== 'string') return fallback;
  // Strip control characters and collapse runs of whitespace
  const stripped = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!stripped) return fallback;
  return stripped.slice(0, maxLen);
}

function cleanSafeId(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  return SAFE_ID_REGEX.test(trimmed) ? trimmed : fallback;
}

function clampFinite(raw: unknown, min: number, max: number, fallback: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function sanitizeEnvoyPayload(
  rawBody: unknown
): { ok: true; passportId: string; envoy: FellowEnvoy } | { ok: false; error: string } {
  if (!rawBody || typeof rawBody !== 'object') {
    return { ok: false, error: 'Invalid passport payload.' };
  }
  const obj = rawBody as Record<string, unknown>;
  const passportId = normalizePassportId(obj.passportId ?? obj.passportCode);
  if (!passportId) {
    return { ok: false, error: 'Invalid Passport Serial ID format.' };
  }

  const rawShowcase =
    obj.showcaseCourier && typeof obj.showcaseCourier === 'object'
      ? (obj.showcaseCourier as Record<string, unknown>)
      : {};

  const coverMaterial: PassportCoverMaterial = VALID_COVER_MATERIALS.has(
    obj.coverMaterial as PassportCoverMaterial
  )
    ? (obj.coverMaterial as PassportCoverMaterial)
    : 'obsidian_navy';

  const foilTrim: PassportCoverTrim = VALID_FOIL_TRIMS.has(
    obj.foilTrim as PassportCoverTrim
  )
    ? (obj.foilTrim as PassportCoverTrim)
    : 'gilded_brass';

  const statGrade: StatGrade = VALID_STAT_GRADES.has(
    rawShowcase.statGrade as StatGrade
  )
    ? (rawShowcase.statGrade as StatGrade)
    : 'B';

  const pinnedStampIds = Array.isArray(obj.pinnedStampIds)
    ? obj.pinnedStampIds
        .slice(0, 3)
        .map((s) => cleanSafeId(s, ''))
        .filter(Boolean)
    : [];

  const rawSquad = Array.isArray(obj.defenseSquadIds)
    ? obj.defenseSquadIds
        .slice(0, 3)
        .map((s) => cleanSafeId(s, ''))
        .filter(Boolean)
    : [];
  const defenseSquadIds =
    rawSquad.length === 3 ? rawSquad : ['kael-vance', 'lyra-ash', 'tamsin-reed'];

  const traitIds = Array.isArray(rawShowcase.traitIds)
    ? rawShowcase.traitIds
        .slice(0, 3)
        .map((s) => cleanSafeId(s, ''))
        .filter(Boolean)
    : [];

  const envoy: FellowEnvoy = {
    id: `envoy-id-${passportId.toLowerCase()}`,
    passportCode: passportId,
    callsign: cleanText(obj.callsign, 'COURIER-01', 24),
    title: cleanText(obj.title, 'Licensed Courier', 40),
    homeWard: cleanText(obj.homeWard, 'Meridian Concourse', 36),
    motto: cleanText(obj.motto, 'Every border yields to the right stamp.', 90),
    coverMaterial,
    foilTrim,
    avatarId: cleanSafeId(obj.avatarId, 'avatar-1'),
    isNpc: false,
    pinnedStampIds: pinnedStampIds.length > 0 ? pinnedStampIds : ['entry-visa'],
    showcaseCourier: {
      courierId: cleanSafeId(rawShowcase.courierId, defenseSquadIds[0] ?? 'kael-vance'),
      level: clampFinite(rawShowcase.level, 1, 20, 1),
      endorsement: clampFinite(rawShowcase.endorsement, 0, 6, 0),
      statGrade,
      traitIds: traitIds.length > 0 ? traitIds : ['iron-passport'],
      atk: clampFinite(rawShowcase.atk, 10, 220, 24),
      def: clampFinite(rawShowcase.def, 5, 160, 18),
      maxHp: clampFinite(rawShowcase.maxHp, 60, 900, 150),
      isFoil: Boolean(rawShowcase.isFoil),
    },
    defenseSquadIds,
    defenseLevel: clampFinite(obj.defenseLevel, 1, 20, 1),
    lastPostcardSentDate: null,
    lastPostcardClaimedDate: null,
    duelWins: 0,
  };

  return { ok: true, passportId, envoy };
}

export interface EnvoyRegistryStore {
  publish: (rawBody: unknown) => { ok: true; id: string; envoy: FellowEnvoy } | { ok: false; error: string };
  lookup: (rawId: unknown) => { found: true; envoy: FellowEnvoy } | { found: false; error: "Can't find" };
  recordPostcard: (
    rawBody: unknown
  ) => { ok: true; recorded: boolean } | { ok: false; error: string; status: number };
  removeById: (rawId: unknown) => boolean;
  count: () => number;
}

export function createEnvoyRegistryStore(rootDir: string = process.cwd()): EnvoyRegistryStore {
  const safeRoot = path.resolve(rootDir);
  const dataDir = path.resolve(safeRoot, 'data');
  const filePath = path.resolve(dataDir, 'envoy-registry.json');

  // Strict path confinement check
  if (!filePath.startsWith(dataDir + path.sep)) {
    throw new Error('Registry path escaped data directory.');
  }

  let cache: RegistryFileSchema | null = null;

  const loadFromDisk = (): RegistryFileSchema => {
    if (cache) return cache;
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<RegistryFileSchema>;
        if (parsed && typeof parsed === 'object' && parsed.envoys && typeof parsed.envoys === 'object') {
          cache = {
            version: 1,
            envoys: parsed.envoys,
            postcards: Array.isArray(parsed.postcards) ? parsed.postcards : [],
          };
          return cache;
        }
      }
    } catch {
      // Fall back to empty store if JSON is corrupted
    }
    cache = { version: 1, envoys: {}, postcards: [] };
    return cache;
  };

  const persistToDisk = (store: RegistryFileSchema) => {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      const uniqueSuffix = `${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}`;
      const tmpPath = `${filePath}.${uniqueSuffix}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
      fs.renameSync(tmpPath, filePath);
    } catch {
      // Keep in-memory store functional even on read-only FS
    }
  };

  return {
    publish(rawBody: unknown) {
      const sanitized = sanitizeEnvoyPayload(rawBody);
      if (!sanitized.ok) return sanitized;

      const store = loadFromDisk();
      const nowIso = new Date().toISOString();
      store.envoys[sanitized.passportId] = {
        id: sanitized.passportId,
        envoy: sanitized.envoy,
        updatedAt: nowIso,
      };

      // Enforce bounded registry capacity (evict oldest records if over limit)
      const keys = Object.keys(store.envoys);
      if (keys.length > MAX_REGISTRY_ENTRIES) {
        const sorted = keys.sort((a, b) =>
          (store.envoys[a]?.updatedAt ?? '').localeCompare(store.envoys[b]?.updatedAt ?? '')
        );
        const toDrop = sorted.slice(0, keys.length - MAX_REGISTRY_ENTRIES);
        for (const k of toDrop) {
          delete store.envoys[k];
        }
      }

      persistToDisk(store);
      return { ok: true, id: sanitized.passportId, envoy: sanitized.envoy };
    },

    lookup(rawId: unknown) {
      const id = normalizePassportId(rawId);
      if (!id) {
        return { found: false, error: "Can't find" };
      }
      const store = loadFromDisk();
      const hit = store.envoys[id];
      if (!hit || !hit.envoy) {
        return { found: false, error: "Can't find" };
      }
      return { found: true, envoy: hit.envoy };
    },

    recordPostcard(rawBody: unknown) {
      if (!rawBody || typeof rawBody !== 'object') {
        return { ok: false, error: 'Invalid postcard payload.', status: 400 };
      }
      const obj = rawBody as Record<string, unknown>;
      const fromId = normalizePassportId(obj.fromId);
      const toId = normalizePassportId(obj.toId);
      if (!fromId || !toId) {
        return { ok: false, error: 'Invalid Passport Serial IDs.', status: 400 };
      }
      if (fromId === toId) {
        return { ok: false, error: 'Cannot send a postcard to yourself.', status: 400 };
      }

      const store = loadFromDisk();
      if (!store.envoys[toId]) {
        return { ok: false, error: "Can't find", status: 404 };
      }

      const today = new Date().toISOString().slice(0, 10);
      const alreadySent = store.postcards.some(
        (p) => p.fromId === fromId && p.toId === toId && p.date === today
      );
      if (!alreadySent) {
        store.postcards.push({
          fromId,
          toId,
          date: today,
          recordedAt: new Date().toISOString(),
        });
        if (store.postcards.length > MAX_POSTCARD_ENTRIES) {
          store.postcards = store.postcards.slice(-MAX_POSTCARD_ENTRIES);
        }
        persistToDisk(store);
      }
      return { ok: true, recorded: !alreadySent };
    },

    removeById(rawId: unknown) {
      const id = normalizePassportId(rawId);
      if (!id) return false;
      const store = loadFromDisk();
      if (!store.envoys[id]) return false;
      delete store.envoys[id];
      persistToDisk(store);
      return true;
    },

    count() {
      const store = loadFromDisk();
      return Object.keys(store.envoys).length;
    },
  };
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

function readJsonBody(req: IncomingMessage): Promise<{ ok: true; data: unknown } | { ok: false; status: number; error: string }> {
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
        resolve({ ok: false, status: 400, error: 'Empty request body.' });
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

export interface EnvoyRegistryMiddlewareOptions {
  getPassportOwner?: (passportId: string) => string | null;
  resolveSessionUserId?: (req: IncomingMessage) => string | null;
}

export function createEnvoyRegistryMiddleware(
  rootDir: string = process.cwd(),
  options: EnvoyRegistryMiddlewareOptions = {}
) {
  const store = createEnvoyRegistryStore(rootDir);

  return async function envoyRegistryMiddleware(
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void
  ) {
    const rawUrl = req.url ?? '';
    if (!rawUrl.startsWith('/api/envoys')) {
      next();
      return;
    }

    const parsedUrl = new URL(rawUrl, 'http://localhost');
    const pathname = parsedUrl.pathname;
    const method = (req.method ?? 'GET').toUpperCase();

    if (pathname === '/api/envoys/lookup' && method === 'GET') {
      const idParam = parsedUrl.searchParams.get('id');
      const resLookup = store.lookup(idParam);
      if (resLookup.found) {
        sendJson(res, 200, resLookup);
      } else {
        sendJson(res, 404, resLookup);
      }
      return;
    }

    if (pathname === '/api/envoys/publish' && method === 'POST') {
      const bodyRes = await readJsonBody(req);
      if (!bodyRes.ok) {
        sendJson(res, bodyRes.status, { ok: false, error: bodyRes.error });
        return;
      }

      // Protect registered account Passport IDs from unauthenticated or cross-account spoofing
      if (options.getPassportOwner && bodyRes.data && typeof bodyRes.data === 'object') {
        const rawObj = bodyRes.data as Record<string, unknown>;
        const targetId = normalizePassportId(rawObj.passportId ?? rawObj.passportCode);
        if (targetId) {
          const ownerId = options.getPassportOwner(targetId);
          if (ownerId) {
            const requesterId = options.resolveSessionUserId?.(req) ?? null;
            if (!requesterId || requesterId !== ownerId) {
              sendJson(res, 403, {
                ok: false,
                error: 'This Passport Serial ID belongs to a registered Consular account.',
              });
              return;
            }
          }
        }
      }

      const pubRes = store.publish(bodyRes.data);
      if (pubRes.ok) {
        sendJson(res, 200, pubRes);
      } else {
        sendJson(res, 400, pubRes);
      }
      return;
    }

    if (pathname === '/api/envoys/postcard' && method === 'POST') {
      const bodyRes = await readJsonBody(req);
      if (!bodyRes.ok) {
        sendJson(res, bodyRes.status, { ok: false, error: bodyRes.error });
        return;
      }
      const postRes = store.recordPostcard(bodyRes.data);
      if (postRes.ok) {
        sendJson(res, 200, postRes);
      } else {
        sendJson(res, postRes.status, { ok: false, error: postRes.error });
      }
      return;
    }

    sendJson(res, 404, { ok: false, error: 'Unknown envoy endpoint.' });
  };
}
