import {
  BearerProfile,
  CourierRosterProgress,
  DutyFreeShopState,
  FellowEnvoy,
  JointRaidState,
  OfficialObservationEntry,
  PassportCoverMaterial,
  PassportEndpaperPattern,
  PassportPhotoFrame,
  PlayerSaveState,
  TravelItinerary,
  WorldId,
  WorldMissionProgress,
} from '../game/types';
import {
  COURIER_MAP,
  createDefaultBearerProfile,
  createDefaultItineraries,
  createInitialDutyFreeShop,
  createInitialJointRaidState,
  createInitialObservations,
  STARTER_COURIER_IDS,
} from '../game/data';
import {
  createDefaultCourierProgress,
  createInitialDirectives,
  createInitialSaveState,
  createInitialWorldMissionProgress,
  DEFAULT_USER_SETTINGS,
  getTodayDateStr,
} from '../game/engine';

export const GUEST_SAVE_KEY = 'visabound_save_guest';
export const STORAGE_KEY_V8 = 'visabound_save_v8';
export const STORAGE_KEY_V7 = 'visabound_save_v7';
const STORAGE_KEY_V6 = 'aetherpass_save_v6';
const STORAGE_KEY_V5 = 'aetherpass_save_v5';
const STORAGE_KEY_V4 = 'aetherpass_save_v4';
const STORAGE_KEY_V3 = 'aetherpass_save_v3';
const STORAGE_KEY_V2 = 'aetherpass_save_v2';
const STORAGE_KEY_V1 = 'aetherpass_save_v1';

export function getAccountSaveKey(userId: string): string {
  return `visabound_save_acct_${userId}`;
}

const ALL_WORLD_IDS: WorldId[] = ['world-1', 'world-2', 'world-3', 'world-4'];

export function migrateSave(parsed: Record<string, unknown>): PlayerSaveState {
  const base = createInitialSaveState();

  const rawRoster =
    (parsed.roster as Record<string, Partial<CourierRosterProgress>>) ?? {};
  const migratedRoster: Record<string, CourierRosterProgress> = {};

  for (const [cid, entry] of Object.entries(rawRoster)) {
    const def = COURIER_MAP[cid];
    if (!def) continue;
    const defaults = createDefaultCourierProgress(def);
    migratedRoster[cid] = {
      ...defaults,
      ...entry,
      stats: entry.stats ? { ...defaults.stats, ...entry.stats } : defaults.stats,
      statGrade: entry.statGrade ?? defaults.statGrade,
      equippedSeals:
        Array.isArray(entry.equippedSeals) && entry.equippedSeals.length === 2
          ? [entry.equippedSeals[0] ?? null, entry.equippedSeals[1] ?? null]
          : [null, null],
      cosmetic: entry.cosmetic
        ? { ...defaults.cosmetic, ...entry.cosmetic }
        : defaults.cosmetic,
      level: typeof entry.level === 'number' ? Math.max(1, entry.level) : 1,
      xp: typeof entry.xp === 'number' ? Math.max(0, entry.xp) : 0,
      endorsement:
        typeof entry.endorsement === 'number' ? Math.max(0, entry.endorsement) : 0,
      equippedTacticalIdx: entry.equippedTacticalIdx === 1 ? 1 : 0,
      equippedUltIdx: entry.equippedUltIdx === 1 ? 1 : 0,
      secondaryTraitId:
        typeof entry.secondaryTraitId === 'string' ? entry.secondaryTraitId : null,
      tertiaryTraitId:
        typeof entry.tertiaryTraitId === 'string' ? entry.tertiaryTraitId : null,
      hasFoil: Boolean(entry.hasFoil),
      useFoil: Boolean(entry.hasFoil && (entry.useFoil ?? true)),
    };
  }

  for (const starterId of STARTER_COURIER_IDS) {
    if (!migratedRoster[starterId] && COURIER_MAP[starterId]) {
      migratedRoster[starterId] = createDefaultCourierProgress(COURIER_MAP[starterId]);
    }
  }

  const activeSquad =
    Array.isArray(parsed.activeSquad) && parsed.activeSquad.length === 3
      ? (parsed.activeSquad as string[]).filter((id) => Boolean(migratedRoster[id]))
      : [...STARTER_COURIER_IDS];
  const validSquad =
    activeSquad.length === 3 ? activeSquad : [...STARTER_COURIER_IDS];

  const unlockedStamps =
    Array.isArray(parsed.unlockedStamps) && parsed.unlockedStamps.length > 0
      ? (parsed.unlockedStamps as PlayerSaveState['unlockedStamps'])
      : base.unlockedStamps;

  const rawSettings = (parsed.settings as Partial<PlayerSaveState['settings']>) ?? {};
  const settings = {
    ...DEFAULT_USER_SETTINGS,
    ...rawSettings,
    mapParallax:
      typeof rawSettings.mapParallax === 'boolean' ? rawSettings.mapParallax : true,
  };

  const rawCheckIn =
    (parsed.dailyCheckIn as Partial<PlayerSaveState['dailyCheckIn']>) ?? {};
  const dailyCheckIn = {
    lastCheckInDate:
      typeof rawCheckIn.lastCheckInDate === 'string'
        ? rawCheckIn.lastCheckInDate
        : null,
    streak: typeof rawCheckIn.streak === 'number' ? rawCheckIn.streak : 0,
    totalCheckIns:
      typeof rawCheckIn.totalCheckIns === 'number' ? rawCheckIn.totalCheckIns : 0,
    dailyContractCompletedDate:
      typeof rawCheckIn.dailyContractCompletedDate === 'string'
        ? rawCheckIn.dailyContractCompletedDate
        : null,
    graceStampAvailable:
      typeof rawCheckIn.graceStampAvailable === 'boolean'
        ? rawCheckIn.graceStampAvailable
        : true,
    lastGraceWeek:
      typeof rawCheckIn.lastGraceWeek === 'string' ? rawCheckIn.lastGraceWeek : null,
  };

  const directives =
    Array.isArray(parsed.directives) && parsed.directives.length === 3
      ? (parsed.directives as PlayerSaveState['directives'])
      : createInitialDirectives();

  const equipmentInventory =
    Array.isArray(parsed.equipmentInventory) && parsed.equipmentInventory.length > 0
      ? (parsed.equipmentInventory as string[])
      : base.equipmentInventory;

  const rawClearedWorlds = Array.isArray(parsed.clearedWorlds)
    ? (parsed.clearedWorlds as WorldId[])
    : [];
  const rawUnlockedWorlds =
    Array.isArray(parsed.unlockedWorlds) && parsed.unlockedWorlds.length > 0
      ? (parsed.unlockedWorlds as WorldId[])
      : ['world-1' as WorldId];
  const unlockedWorlds: WorldId[] = rawUnlockedWorlds.includes('world-1')
    ? rawUnlockedWorlds
    : ['world-1', ...rawUnlockedWorlds];

  const defaultMissions = createInitialWorldMissionProgress();
  const rawMissions =
    (parsed.worldMissionProgress as Partial<Record<WorldId, Partial<WorldMissionProgress>>>) ??
    {};
  const worldMissionProgress = { ...defaultMissions };

  for (const wid of ALL_WORLD_IDS) {
    const existing = rawMissions[wid];
    const wasCleared = rawClearedWorlds.includes(wid);
    worldMissionProgress[wid] = {
      fieldReadiness: Boolean(existing?.fieldReadiness || wasCleared),
      tacticalMastery: Boolean(existing?.tacticalMastery || wasCleared),
      sovereignDefeated: Boolean(existing?.sovereignDefeated || wasCleared),
      elitesDefeated:
        typeof existing?.elitesDefeated === 'number'
          ? existing.elitesDefeated
          : wasCleared
          ? 1
          : 0,
      encountersCleared:
        typeof existing?.encountersCleared === 'number'
          ? existing.encountersCleared
          : wasCleared
          ? 4
          : 0,
    };
  }

  const rawCompendium =
    (parsed.compendium as Partial<PlayerSaveState['compendium']>) ?? {};
  const compendium: PlayerSaveState['compendium'] = {
    enemies: Array.isArray(rawCompendium.enemies) ? rawCompendium.enemies : [],
    seals: Array.isArray(rawCompendium.seals) ? rawCompendium.seals : [],
    traits: Array.isArray(rawCompendium.traits)
      ? rawCompendium.traits
      : base.compendium.traits,
    reactions: Array.isArray(rawCompendium.reactions) ? rawCompendium.reactions : [],
    claimedIds: Array.isArray(rawCompendium.claimedIds) ? rawCompendium.claimedIds : [],
  };

  const rawBonds =
    (parsed.courierBonds as Record<string, { xp: number; level: number }>) ?? {};
  const courierBonds: PlayerSaveState['courierBonds'] = { ...base.courierBonds };
  for (const [cid, b] of Object.entries(rawBonds)) {
    if (b && typeof b.xp === 'number') {
      courierBonds[cid] = {
        xp: Math.max(0, b.xp),
        level: Math.max(1, Math.min(5, typeof b.level === 'number' ? b.level : 1)),
      };
    }
  }

  const unlockedTrims: PlayerSaveState['unlockedTrims'] = Array.isArray(parsed.unlockedTrims)
    ? (parsed.unlockedTrims as PlayerSaveState['unlockedTrims'])
    : ['gilded_brass'];
  if (!unlockedTrims.includes('gilded_brass')) {
    unlockedTrims.unshift('gilded_brass');
  }

  const runsAttempted =
    typeof parsed.runsAttempted === 'number' ? parsed.runsAttempted : 0;

  // v7.0 Bearer Profile migration
  const defaultProfile = createDefaultBearerProfile();
  const rawProfile = (parsed.profile as Partial<BearerProfile>) ?? {};
  const profile: BearerProfile = {
    ...defaultProfile,
    ...rawProfile,
    callsign:
      typeof rawProfile.callsign === 'string' && rawProfile.callsign.trim()
        ? rawProfile.callsign.trim().slice(0, 18)
        : defaultProfile.callsign,
    motto:
      typeof rawProfile.motto === 'string'
        ? rawProfile.motto.slice(0, 80)
        : defaultProfile.motto,
    showcaseCourierId:
      typeof rawProfile.showcaseCourierId === 'string' &&
      migratedRoster[rawProfile.showcaseCourierId]
        ? rawProfile.showcaseCourierId
        : validSquad[0] || 'kael-vance',
    pinnedStampIds:
      Array.isArray(rawProfile.pinnedStampIds) && rawProfile.pinnedStampIds.length > 0
        ? rawProfile.pinnedStampIds.slice(0, 3).map(String)
        : defaultProfile.pinnedStampIds,
  };

  // v9.0 Real Friend Registry migration: purge any legacy NPC bots; keep only real registered Envoys
  const rawEnvoys = Array.isArray(parsed.fellowEnvoys)
    ? (parsed.fellowEnvoys as FellowEnvoy[])
    : [];
  const envoyMap = new Map<string, FellowEnvoy>();
  for (const e of rawEnvoys) {
    if (e && typeof e === 'object' && typeof e.id === 'string' && !e.isNpc) {
      envoyMap.set(e.id, { ...e, isNpc: false });
    }
  }
  const fellowEnvoys = Array.from(envoyMap.values());

  // v7.0 Itineraries
  const defaultItins = createDefaultItineraries();
  const itineraries: TravelItinerary[] =
    Array.isArray(parsed.itineraries) && parsed.itineraries.length === 3
      ? (parsed.itineraries as TravelItinerary[])
      : defaultItins.map((it) => ({ ...it, squadIds: [...validSquad] }));

  // v7.0 Joint Raid progress
  const defaultRaid = createInitialJointRaidState();
  const rawRaid = (parsed.raidProgress as Partial<JointRaidState>) ?? {};
  const raidProgress: JointRaidState =
    rawRaid.weekKey === defaultRaid.weekKey
      ? {
          ...defaultRaid,
          ...rawRaid,
          claimedChestIds: Array.isArray(rawRaid.claimedChestIds)
            ? rawRaid.claimedChestIds
            : [],
          partnerHistory: Array.isArray(rawRaid.partnerHistory)
            ? rawRaid.partnerHistory
            : [],
        }
      : defaultRaid;

  const rawSerial =
    typeof parsed.playerSerialId === 'string' ? parsed.playerSerialId : base.playerSerialId;
  const migratedSerial = rawSerial.startsWith('AETH-')
    ? rawSerial.replace('AETH-', 'VISA-')
    : rawSerial;

  const today = getTodayDateStr();
  const issueDate =
    typeof parsed.issueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.issueDate)
      ? parsed.issueDate
      : unlockedStamps[0]?.unlockedAt && /^\d{4}-\d{2}-\d{2}$/.test(unlockedStamps[0].unlockedAt)
      ? unlockedStamps[0].unlockedAt
      : today;

  // v8.0 Atelier unlocks (preserve equipped items on older v7 saves automatically!)
  const baseCoverMats: PassportCoverMaterial[] = [
    'obsidian_navy',
    'burgundy_diplomatic',
    'forest_consulate',
    'volcanic_slate',
  ];
  const unlockedCoverMaterials: PassportCoverMaterial[] = Array.isArray(parsed.unlockedCoverMaterials)
    ? Array.from(new Set([...baseCoverMats, ...(parsed.unlockedCoverMaterials as PassportCoverMaterial[])]))
    : [...baseCoverMats];
  if (profile.coverMaterial && !unlockedCoverMaterials.includes(profile.coverMaterial)) {
    unlockedCoverMaterials.push(profile.coverMaterial);
  }

  const baseFrames: PassportPhotoFrame[] = ['brass', 'embassy', 'stamp', 'foil'];
  const unlockedPhotoFrames: PassportPhotoFrame[] = Array.isArray(parsed.unlockedPhotoFrames)
    ? Array.from(new Set([...baseFrames, ...(parsed.unlockedPhotoFrames as PassportPhotoFrame[])]))
    : [...baseFrames];
  if (profile.photoFrame && !unlockedPhotoFrames.includes(profile.photoFrame)) {
    unlockedPhotoFrames.push(profile.photoFrame);
  }

  const unlockedEndpapers: PassportEndpaperPattern[] = Array.isArray(parsed.unlockedEndpapers)
    ? Array.from(new Set(['marbled_navy' as PassportEndpaperPattern, ...(parsed.unlockedEndpapers as PassportEndpaperPattern[])]))
    : ['marbled_navy'];
  const endpaperPattern: PassportEndpaperPattern =
    profile.endpaperPattern && unlockedEndpapers.includes(profile.endpaperPattern)
      ? profile.endpaperPattern
      : 'marbled_navy';
  const finalProfile: BearerProfile = {
    ...profile,
    endpaperPattern,
  };

  const rawShop = parsed.dutyFreeShop as Partial<DutyFreeShopState> | undefined;
  const dutyFreeShop: DutyFreeShopState =
    rawShop &&
    rawShop.dateStr === today &&
    Array.isArray(rawShop.requisitionOffers) &&
    rawShop.requisitionOffers.length > 0
      ? {
          dateStr: rawShop.dateStr,
          restockCount: typeof rawShop.restockCount === 'number' ? rawShop.restockCount : 0,
          supplyPurchasesToday:
            rawShop.supplyPurchasesToday && typeof rawShop.supplyPurchasesToday === 'object'
              ? rawShop.supplyPurchasesToday
              : {},
          requisitionOffers: rawShop.requisitionOffers,
        }
      : createInitialDutyFreeShop(today, Object.keys(migratedRoster), equipmentInventory);

  const officialObservations: OfficialObservationEntry[] =
    Array.isArray(parsed.officialObservations) && parsed.officialObservations.length > 0
      ? (parsed.officialObservations as OfficialObservationEntry[]).slice(0, 12)
      : createInitialObservations(issueDate);

  return {
    ...base,
    version: 8,
    prologueSeen:
      typeof parsed.prologueSeen === 'boolean'
        ? parsed.prologueSeen
        : runsAttempted > 0,
    turn1CoachDismissed: Boolean(parsed.turn1CoachDismissed),
    issueDate,
    profile: finalProfile,
    passportTrim:
      typeof parsed.passportTrim === 'string' &&
      unlockedTrims.includes(parsed.passportTrim as PlayerSaveState['passportTrim'])
        ? (parsed.passportTrim as PlayerSaveState['passportTrim'])
        : 'gilded_brass',
    unlockedTrims,
    unlockedCoverMaterials,
    unlockedPhotoFrames,
    unlockedEndpapers,
    foilShards:
      typeof parsed.foilShards === 'number' ? Math.max(0, parsed.foilShards) : base.foilShards,
    foilPityCounter:
      typeof parsed.foilPityCounter === 'number'
        ? Math.max(0, Math.min(39, parsed.foilPityCounter))
        : 0,
    bonusStartingScoutFlares:
      typeof parsed.bonusStartingScoutFlares === 'number'
        ? Math.max(0, parsed.bonusStartingScoutFlares)
        : 0,
    officialObservations,
    dutyFreeShop,
    fellowEnvoys,
    selectedEscortEnvoyId:
      typeof parsed.selectedEscortEnvoyId === 'string' &&
      envoyMap.has(parsed.selectedEscortEnvoyId)
        ? parsed.selectedEscortEnvoyId
        : null,
    itineraries,
    raidProgress,
    calibrationDuelsWon:
      typeof parsed.calibrationDuelsWon === 'number' ? parsed.calibrationDuelsWon : 0,
    escortRunsCompleted:
      typeof parsed.escortRunsCompleted === 'number' ? parsed.escortRunsCompleted : 0,
    jointDispatchesCompleted:
      typeof parsed.jointDispatchesCompleted === 'number'
        ? parsed.jointDispatchesCompleted
        : 0,
    synthesizedSealsTotal:
      typeof parsed.synthesizedSealsTotal === 'number'
        ? parsed.synthesizedSealsTotal
        : 0,
    combatSpeed: parsed.combatSpeed === 2 ? 2 : 1,
    playerSerialId: migratedSerial,
    mintMarks:
      typeof parsed.mintMarks === 'number' ? parsed.mintMarks : base.mintMarks,
    fieldManuals:
      typeof parsed.fieldManuals === 'number'
        ? parsed.fieldManuals
        : base.fieldManuals,
    auditInk:
      typeof parsed.auditInk === 'number' ? parsed.auditInk : base.auditInk,
    vaultVouchers:
      typeof parsed.vaultVouchers === 'number'
        ? parsed.vaultVouchers
        : base.vaultVouchers,
    mileageXp:
      typeof parsed.mileageXp === 'number'
        ? parsed.mileageXp
        : runsAttempted * 120,
    claimedMileageTiers: Array.isArray(parsed.claimedMileageTiers)
      ? (parsed.claimedMileageTiers as number[])
      : [],
    courierBonds,
    compendium,
    lifetimeAetherSpent:
      typeof parsed.lifetimeAetherSpent === 'number'
        ? parsed.lifetimeAetherSpent
        : 0,
    runsAttempted,
    bestWardCleared:
      typeof parsed.bestWardCleared === 'number'
        ? parsed.bestWardCleared
        : typeof parsed.bestActCleared === 'number'
        ? parsed.bestActCleared
        : 0,
    currentWorldId:
      typeof parsed.currentWorldId === 'string' &&
      unlockedWorlds.includes(parsed.currentWorldId as WorldId)
        ? (parsed.currentWorldId as WorldId)
        : 'world-1',
    selectedMode:
      typeof parsed.selectedMode === 'string'
        ? (parsed.selectedMode as PlayerSaveState['selectedMode'])
        : 'standard',
    unlockedWorlds,
    clearedWorlds: rawClearedWorlds,
    worldMissionProgress,
    selectedPactIds: Array.isArray(parsed.selectedPactIds)
      ? (parsed.selectedPactIds as string[]).slice(0, 2)
      : [],
    completedQuestIds: Array.isArray(parsed.completedQuestIds)
      ? (parsed.completedQuestIds as string[])
      : [],
    claimedQuestIds: Array.isArray(parsed.claimedQuestIds)
      ? (parsed.claimedQuestIds as string[])
      : [],
    bossRushBestStage:
      typeof parsed.bossRushBestStage === 'number' ? parsed.bossRushBestStage : 0,
    draftWins: typeof parsed.draftWins === 'number' ? parsed.draftWins : 0,
    hazardTierUnlocked:
      typeof parsed.hazardTierUnlocked === 'number' ? parsed.hazardTierUnlocked : 0,
    selectedHazardTier:
      typeof parsed.selectedHazardTier === 'number' ? parsed.selectedHazardTier : 0,
    endlessUnlocked: Boolean(parsed.endlessUnlocked),
    bestEndlessDistrict:
      typeof parsed.bestEndlessDistrict === 'number'
        ? parsed.bestEndlessDistrict
        : 0,
    totalSummons:
      typeof parsed.totalSummons === 'number' ? parsed.totalSummons : 0,
    pity5Star: typeof parsed.pity5Star === 'number' ? parsed.pity5Star : 0,
    pity4Star: typeof parsed.pity4Star === 'number' ? parsed.pity4Star : 0,
    thermalShocksTriggered:
      typeof parsed.thermalShocksTriggered === 'number'
        ? parsed.thermalShocksTriggered
        : 0,
    reactionsTriggeredTotal:
      typeof parsed.reactionsTriggeredTotal === 'number'
        ? parsed.reactionsTriggeredTotal
        : typeof parsed.thermalShocksTriggered === 'number'
        ? parsed.thermalShocksTriggered
        : 0,
    customsDraftsCompleted:
      typeof parsed.customsDraftsCompleted === 'number'
        ? parsed.customsDraftsCompleted
        : 0,
    guardsBreachedTotal:
      typeof parsed.guardsBreachedTotal === 'number'
        ? parsed.guardsBreachedTotal
        : 0,
    collisionKillsTotal:
      typeof parsed.collisionKillsTotal === 'number'
        ? parsed.collisionKillsTotal
        : 0,
    virtuesAwakenedTotal:
      typeof parsed.virtuesAwakenedTotal === 'number'
        ? parsed.virtuesAwakenedTotal
        : 0,
    fateSixesRolledTotal:
      typeof parsed.fateSixesRolledTotal === 'number'
        ? parsed.fateSixesRolledTotal
        : 0,
    contrabandCollectedTotal:
      typeof parsed.contrabandCollectedTotal === 'number'
        ? parsed.contrabandCollectedTotal
        : 0,
    reAuditsCompleted:
      typeof parsed.reAuditsCompleted === 'number' ? parsed.reAuditsCompleted : 0,
    roster: migratedRoster,
    activeSquad: validSquad,
    equipmentInventory,
    unlockedStamps: unlockedStamps.map((s) => ({
      id: s.id,
      unlockedAt: s.unlockedAt || getTodayDateStr(),
    })),
    dailyCheckIn,
    directives,
    settings,
  };
}

export function loadScopedSaveState(scopeKey: string): PlayerSaveState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createInitialSaveState();
    }
    let raw = window.localStorage.getItem(scopeKey);
    let migratedFromLegacy = false;

    if (!raw && scopeKey === GUEST_SAVE_KEY) {
      raw =
        window.localStorage.getItem(STORAGE_KEY_V8) ??
        window.localStorage.getItem(STORAGE_KEY_V7) ??
        window.localStorage.getItem(STORAGE_KEY_V6) ??
        window.localStorage.getItem(STORAGE_KEY_V5) ??
        window.localStorage.getItem(STORAGE_KEY_V4) ??
        window.localStorage.getItem(STORAGE_KEY_V3) ??
        window.localStorage.getItem(STORAGE_KEY_V2) ??
        window.localStorage.getItem(STORAGE_KEY_V1);
      if (raw) {
        migratedFromLegacy = true;
      }
    }

    if (!raw) return createInitialSaveState();
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return createInitialSaveState();
    }
    const migrated = migrateSave(parsed);
    if (migratedFromLegacy) {
      persistScopedSaveState(scopeKey, migrated);
    }
    return migrated;
  } catch {
    return createInitialSaveState();
  }
}

export function persistScopedSaveState(scopeKey: string, save: PlayerSaveState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(scopeKey, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}

export function resetScopedSaveState(
  scopeKey: string,
  options?: { preserveSerialId?: string; defaultCallsign?: string }
): PlayerSaveState {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(scopeKey);
      if (scopeKey === GUEST_SAVE_KEY) {
        window.localStorage.removeItem(STORAGE_KEY_V8);
        window.localStorage.removeItem(STORAGE_KEY_V7);
        window.localStorage.removeItem(STORAGE_KEY_V6);
        window.localStorage.removeItem(STORAGE_KEY_V5);
        window.localStorage.removeItem(STORAGE_KEY_V4);
        window.localStorage.removeItem(STORAGE_KEY_V3);
        window.localStorage.removeItem(STORAGE_KEY_V2);
        window.localStorage.removeItem(STORAGE_KEY_V1);
      }
    }
  } catch {
    // Ignore
  }
  const fresh = createInitialSaveState();
  const next: PlayerSaveState = {
    ...fresh,
    playerSerialId: options?.preserveSerialId ?? fresh.playerSerialId,
    profile: {
      ...fresh.profile,
      callsign: options?.defaultCallsign
        ? options.defaultCallsign.slice(0, 18)
        : fresh.profile.callsign,
    },
  };
  persistScopedSaveState(scopeKey, next);
  return next;
}

export function loadSaveState(): PlayerSaveState {
  return loadScopedSaveState(GUEST_SAVE_KEY);
}

export function persistSaveState(save: PlayerSaveState): void {
  persistScopedSaveState(GUEST_SAVE_KEY, save);
}

export const saveSaveState = persistSaveState;

export function exportSaveJson(save: PlayerSaveState): string {
  return JSON.stringify(save, null, 2);
}

export function importSaveJson(
  raw: string
): { ok: true; state: PlayerSaveState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid JSON payload.' };
    }
    if (!parsed.roster || typeof parsed.roster !== 'object') {
      return { ok: false, error: 'Save dossier is missing roster data.' };
    }
    return { ok: true, state: migrateSave(parsed) };
  } catch {
    return { ok: false, error: 'Could not parse JSON. Verify the exported save text.' };
  }
}

export function resetSaveState(): PlayerSaveState {
  return resetScopedSaveState(GUEST_SAVE_KEY);
}
