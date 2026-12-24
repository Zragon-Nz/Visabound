import { BEARER_TITLES, COURIER_MAP, decodeVisaboundPassportCode } from '../game/data';
import { computeCourierStats, createDefaultCourierProgress, getBearerPassportCode } from '../game/engine';
import { FellowEnvoy, PlayerSaveState } from '../game/types';
import { getAuthHeaders } from './authClient';

export const PUBLIC_REGISTRY_STORAGE_KEY = 'visabound_public_registry_v1';
const MAX_LOCAL_REGISTRY_ENTRIES = 120;

export function normalizePassportSerial(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isPortableShareCode(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('VB-')) return false;
  const parts = trimmed.split('-');
  if (parts.length < 3) return false;
  // Short serial IDs look like VB-2026-8419 (body len 4), while portable codes encode JSON base64url (>16 chars)
  const body = parts.slice(2).join('-');
  return parts[1].length === 4 && body.length > 16;
}

export function buildPublishableEnvoyRecord(save: PlayerSaveState): FellowEnvoy {
  const serialId = normalizePassportSerial(save.playerSerialId || 'VB-2026-0001');
  const showcaseId = save.profile.showcaseCourierId || save.activeSquad[0] || 'kael-vance';
  const def = COURIER_MAP[showcaseId] ?? COURIER_MAP['kael-vance'];
  const prog = save.roster[showcaseId] ?? createDefaultCourierProgress(def);
  const unlockedIds = save.unlockedStamps.map((s) => s.id);
  const stats = computeCourierStats(
    def,
    prog,
    unlockedIds,
    [],
    0,
    save.courierBonds?.[showcaseId]?.level ?? 1
  );
  const titleObj = BEARER_TITLES.find((t) => t.id === save.profile.titleId);

  const avgSquadLevel = Math.max(
    1,
    Math.round(
      save.activeSquad.reduce((acc, cid) => acc + (save.roster[cid]?.level ?? 1), 0) /
        Math.max(1, save.activeSquad.length)
    )
  );

  return {
    id: `envoy-id-${serialId.toLowerCase()}`,
    passportCode: serialId,
    callsign: (save.profile.callsign || 'COURIER-01').slice(0, 24),
    title: titleObj?.label ?? 'Licensed Courier',
    homeWard: (save.profile.homeWard || 'Meridian Concourse').slice(0, 36),
    motto: (save.profile.motto || 'Every border yields to the right stamp.').slice(0, 90),
    coverMaterial: save.profile.coverMaterial || 'obsidian_navy',
    foilTrim: save.passportTrim || 'gilded_brass',
    avatarId: save.profile.avatarId || 'avatar-1',
    isNpc: false,
    pinnedStampIds:
      save.profile.pinnedStampIds.length > 0
        ? save.profile.pinnedStampIds.slice(0, 3)
        : ['entry-visa'],
    showcaseCourier: {
      courierId: showcaseId,
      level: prog.level,
      endorsement: prog.endorsement,
      statGrade: prog.statGrade,
      traitIds: [def.innateTraitId, prog.secondaryTraitId, prog.tertiaryTraitId]
        .filter((t): t is string => Boolean(t))
        .slice(0, 3),
      atk: Math.round(stats.atk),
      def: Math.round(stats.def),
      maxHp: Math.round(stats.maxHp),
      isFoil: Boolean(prog.hasFoil && prog.useFoil),
    },
    defenseSquadIds:
      save.activeSquad.length === 3
        ? [...save.activeSquad]
        : ['kael-vance', 'lyra-ash', 'tamsin-reed'],
    defenseLevel: avgSquadLevel,
    lastPostcardSentDate: null,
    lastPostcardClaimedDate: null,
    duelWins: 0,
  };
}

function readLocalRegistryMirror(): Record<string, FellowEnvoy> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(PUBLIC_REGISTRY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, FellowEnvoy>;
    }
  } catch {
    // Ignore corrupt local mirror
  }
  return {};
}

function writeLocalRegistryMirror(serialId: string, envoy: FellowEnvoy): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const map = readLocalRegistryMirror();
    map[normalizePassportSerial(serialId)] = envoy;
    const keys = Object.keys(map);
    if (keys.length > MAX_LOCAL_REGISTRY_ENTRIES) {
      for (const k of keys.slice(0, keys.length - MAX_LOCAL_REGISTRY_ENTRIES)) {
        delete map[k];
      }
    }
    window.localStorage.setItem(PUBLIC_REGISTRY_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Storage unavailable
  }
}

export async function publishOwnPassport(save: PlayerSaveState): Promise<void> {
  const record = buildPublishableEnvoyRecord(save);
  const serialId = normalizePassportSerial(save.playerSerialId);
  writeLocalRegistryMirror(serialId, record);

  try {
    if (typeof fetch !== 'function') return;
    await fetch('/api/envoys/publish', {
      method: 'POST',
      credentials: 'same-origin',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        passportId: serialId,
        callsign: record.callsign,
        title: record.title,
        homeWard: record.homeWard,
        motto: record.motto,
        coverMaterial: record.coverMaterial,
        foilTrim: record.foilTrim,
        avatarId: record.avatarId,
        pinnedStampIds: record.pinnedStampIds,
        showcaseCourier: record.showcaseCourier,
        defenseSquadIds: record.defenseSquadIds,
        defenseLevel: record.defenseLevel,
      }),
    });
  } catch {
    // Silent offline fallback: localStorage mirror already updated
  }
}

export type EnvoyLookupResult =
  | { ok: true; envoy: FellowEnvoy; source: 'directory' | 'code' | 'local' }
  | { ok: false; error: string; notFound?: boolean; isSelf?: boolean };

export async function lookupEnvoyByQuery(
  save: PlayerSaveState,
  rawQuery: string
): Promise<EnvoyLookupResult> {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return {
      ok: false,
      notFound: true,
      error: "Can't find — Enter a Friend's Passport ID or full VB- share code.",
    };
  }

  const ownSerial = normalizePassportSerial(save.playerSerialId);
  const ownFullCode = getBearerPassportCode(save);
  const normalizedInput = normalizePassportSerial(trimmed);

  // 1. Reject own Passport ID or own full share code
  if (normalizedInput === ownSerial || trimmed === ownFullCode) {
    return {
      ok: false,
      isSelf: true,
      error: "That's your own Passport ID.",
    };
  }

  // 2. Full portable cross-device share code (VB-<4-CHAR-CHECK>-<BASE64URL> — CASE-SENSITIVE!)
  if (isPortableShareCode(trimmed)) {
    const decoded = decodeVisaboundPassportCode(trimmed);
    if (!decoded.ok) {
      return {
        ok: false,
        notFound: true,
        error: `Can't find — No Envoy matches share code "${trimmed.slice(0, 20)}…". Double-check the full VB- code.`,
      };
    }
    return { ok: true, envoy: decoded.envoy, source: 'code' };
  }

  // 3. Live directory lookup by short Passport Serial ID (e.g., VB-2026-8419 or VISA-2026-0842-K)
  let serverReachable = false;
  try {
    if (typeof fetch === 'function') {
      const resp = await fetch(
        `/api/envoys/lookup?id=${encodeURIComponent(normalizedInput)}`,
        {
          method: 'GET',
          headers: { Accept: 'application/json' },
        }
      );
      if (resp.status === 200) {
        serverReachable = true;
        const data = (await resp.json()) as { found?: boolean; envoy?: FellowEnvoy };
        if (data?.found && data.envoy) {
          return { ok: true, envoy: data.envoy, source: 'directory' };
        }
      } else if (resp.status === 404) {
        serverReachable = true;
      }
    }
  } catch {
    serverReachable = false;
  }

  // 4. Seamless offline fallback ONLY if server is unreachable
  if (!serverReachable) {
    const localMirror = readLocalRegistryMirror();
    const localHit = localMirror[normalizedInput];
    if (localHit) {
      return { ok: true, envoy: localHit, source: 'local' };
    }
  }

  return {
    ok: false,
    notFound: true,
    error: `Can't find — No Envoy exists with Passport ID "${trimmed}". Double-check the ID or paste their full VB- share code.`,
  };
}

export async function sendDirectoryPostcard(fromId: string, toId: string): Promise<void> {
  try {
    if (typeof fetch !== 'function') return;
    await fetch('/api/envoys/postcard', {
      method: 'POST',
      credentials: 'same-origin',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        fromId: normalizePassportSerial(fromId),
        toId: normalizePassportSerial(toId),
      }),
    });
  } catch {
    // Non-blocking network call
  }
}
