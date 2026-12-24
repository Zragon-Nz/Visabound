import {
  ANOMALY_EVENTS,
  BOND_LEVEL_PERKS,
  BORDER_EDICTS,
  BORDER_PACT_MAP,
  BORDER_PACTS,
  BOSS_BANTER,
  canSynthesizeSeals,
  CONSUMABLES,
  COURIER_MAP,
  COURIERS,
  createDefaultBearerProfile,
  createDefaultItineraries,
  createInitialDutyFreeShop,
  createInitialJointRaidState,
  createInitialObservations,
  DAILY_CHECKIN_REWARDS,
  decodeVisaboundPassportCode,
  DIRECTIVES_TEMPLATE_POOL,
  DUTY_FREE_ATELIER_ITEMS,
  DUTY_FREE_SUPPLIES,
  encodeVisaboundPassportCode,
  ENEMY_ARCHETYPES,
  EQUIPMENT_CHARTERS,
  EQUIPMENT_MAP,
  FOIL_CRAFT_COST_BY_RARITY,
  FOIL_DUPLICATE_SHARDS_BY_RARITY,
  FOIL_PITY_CAP,
  FOIL_RATE_BASE,
  FOIL_RATE_SPOTLIGHT,
  generateDutyFreeRequisitionOffers,
  getBondLevelFromXp,
  getCurrentWeekKey,
  HIDDEN_STAMP_ID_SET,
  JOINT_RAID_MILESTONES,
  MILEAGE_TIERS,
  RESTRICTION_QUEST_MAP,
  RESTRICTION_QUESTS,
  SPOTLIGHT_4_STAR_IDS,
  SPOTLIGHT_5_STAR_ID,
  STARTER_COURIER_IDS,
  synthesizeTwoSeals,
  TRAIT_MAP,
  TRAIT_RARITY_WEIGHTS,
  TRAITS,
  VISA_STAMPS,
  WARD_SEALS,
  WORLD_CLEARANCE_MISSIONS,
  WORLD_MAP,
  WORLD_RANK_HAZARDS,
  WORLDS,
} from './data';
import {
  AbilityDef,
  ActionForecast,
  AnomalyChoice,
  AnomalyEvent,
  BearerProfile,
  BorderEdictDef,
  CombatCourier,
  CombatEnemy,
  CombatLogEntry,
  CombatPopup,
  CombatState,
  CombatVfxEvent,
  ConsularEscortUnit,
  ConsumableDef,
  CourierBaseStats,
  CourierBondProgress,
  CourierCosmetic,
  CourierDef,
  CourierRosterProgress,
  DescriptionMode,
  DivisionFocus,
  DraftPickRound,
  ElementalReactionId,
  ElementType,
  EliteAffix,
  EnemyArchetype,
  EnemyPlannedAction,
  EnemySkillDef,
  FateDieRoll,
  FellowEnvoy,
  FogRingState,
  GameMode,
  MapNodeType,
  OfficialObservationEntry,
  PassportCoverMaterial,
  PassportCoverTrim,
  PassportEndpaperPattern,
  PassportPhotoFrame,
  PlayerSaveState,
  PullResultItem,
  Rarity,
  RunState,
  ShopState,
  StatGrade,
  SummonBannerType,
  TraitRarity,
  TransitDirective,
  UserSettings,
  WardMapNode,
  WardSealDef,
  WeaknessType,
  WorldId,
  WorldMissionKey,
  WorldMissionProgress,
} from './types';

let uidCounter = 1;
function uid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}-${uidCounter}-${Math.floor(Math.random() * 10000)}`;
}

// ============================================================================
// DETERMINISTIC RNG & DATE HELPERS
// ============================================================================

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ============================================================================
// DEFAULT SETTINGS, 6-STAT ROLLING & INITIAL SAVE STATE
// ============================================================================

export const DEFAULT_USER_SETTINGS: UserSettings = {
  masterVolume: 0.75,
  sfxVolume: 0.8,
  muted: false,
  deliberationSpeed: 'normal',
  vfxIntensity: 'full',
  mapParallax: true,
  tooltipMode: 'standard',
  descriptionMode: 'brief',
};

export function createInitialWorldMissionProgress(): Record<WorldId, WorldMissionProgress> {
  const empty = (): WorldMissionProgress => ({
    fieldReadiness: false,
    tacticalMastery: false,
    sovereignDefeated: false,
    elitesDefeated: 0,
    encountersCleared: 0,
  });
  return {
    'world-1': empty(),
    'world-2': empty(),
    'world-3': empty(),
    'world-4': empty(),
  };
}

export function computeStatGrade(stats: CourierBaseStats): StatGrade {
  const sum = stats.str + stats.vit + stats.res + stats.agi + stats.arc + stats.lck;
  if (sum >= 96) return 'S+';
  if (sum >= 88) return 'S';
  if (sum >= 80) return 'A';
  if (sum >= 72) return 'B';
  if (sum >= 64) return 'C';
  return 'D';
}

export function rollCourierBaseStats(
  def: CourierDef,
  rng: () => number = Math.random
): { stats: CourierBaseStats; statGrade: StatGrade } {
  const clamp = (n: number) => Math.max(6, Math.min(24, Math.round(n)));
  const rollAxis = (w: number) => {
    // Bell-ish distribution centered slightly around class weight (-4 to +5)
    const jitter = (rng() + rng()) * 4.5 - 4.0;
    return clamp(w + jitter);
  };
  const stats: CourierBaseStats = {
    str: rollAxis(def.statWeights.str),
    vit: rollAxis(def.statWeights.vit),
    res: rollAxis(def.statWeights.res),
    agi: rollAxis(def.statWeights.agi),
    arc: rollAxis(def.statWeights.arc),
    lck: rollAxis(def.statWeights.lck),
  };
  return { stats, statGrade: computeStatGrade(stats) };
}

export function createDefaultCourierProgress(
  def: CourierDef,
  rng: () => number = Math.random
): CourierRosterProgress {
  const { stats, statGrade } = rollCourierBaseStats(def, rng);
  return {
    endorsement: 0,
    level: 1,
    xp: 0,
    equippedTacticalIdx: 0,
    equippedUltIdx: 0,
    secondaryTraitId: null,
    tertiaryTraitId: null,
    stats,
    statGrade,
    equippedSeals: [null, null],
    cosmetic: {
      frame: def.rarity === 5 ? 'prismatic' : def.rarity === 4 ? 'cobalt' : 'brass',
      inkTint: 'navy',
      callsign: def.serialCode,
    },
    hasFoil: false,
    useFoil: false,
  };
}

export function createInitialDirectives(rng: () => number = Math.random): TransitDirective[] {
  const pool = [...DIRECTIVES_TEMPLATE_POOL];
  const chosen: TransitDirective[] = [];
  for (let i = 0; i < 3 && pool.length > 0; i += 1) {
    const idx = Math.floor(rng() * pool.length);
    const tpl = pool.splice(idx, 1)[0];
    chosen.push({ ...tpl, progress: 0, claimed: false });
  }
  return chosen;
}

export function createInitialSaveState(
  rng: () => number = Math.random
): PlayerSaveState {
  const today = getTodayDateStr();
  const roster: Record<string, CourierRosterProgress> = {};
  const courierBonds: Record<string, CourierBondProgress> = {};
  const starterTraits: string[] = [];
  for (const id of STARTER_COURIER_IDS) {
    const def = COURIER_MAP[id];
    if (def) {
      roster[id] = createDefaultCourierProgress(def, rng);
      courierBonds[id] = { xp: 0, level: 1 };
      if (!starterTraits.includes(def.innateTraitId)) {
        starterTraits.push(def.innateTraitId);
      }
    }
  }
  const starterEquipment = ['eq-iron-pass', 'eq-cinder-nib'];
  const serialDigits = String(Math.floor(1000 + rng() * 9000));
  return {
    version: 8,
    prologueSeen: false,
    turn1CoachDismissed: false,
    playerSerialId: `VB-2026-${serialDigits}`,
    issueDate: today,
    profile: createDefaultBearerProfile(),
    passportTrim: 'gilded_brass',
    unlockedTrims: ['gilded_brass'],
    unlockedCoverMaterials: [
      'obsidian_navy',
      'burgundy_diplomatic',
      'forest_consulate',
      'volcanic_slate',
    ],
    unlockedPhotoFrames: ['brass', 'embassy', 'stamp', 'foil'],
    unlockedEndpapers: ['marbled_navy'],
    foilShards: 30,
    foilPityCounter: 0,
    bonusStartingScoutFlares: 0,
    officialObservations: createInitialObservations(today),
    dutyFreeShop: createInitialDutyFreeShop(
      today,
      Object.keys(roster),
      starterEquipment
    ),
    fellowEnvoys: [],
    selectedEscortEnvoyId: null,
    itineraries: createDefaultItineraries(),
    raidProgress: createInitialJointRaidState(),
    calibrationDuelsWon: 0,
    escortRunsCompleted: 0,
    jointDispatchesCompleted: 0,
    synthesizedSealsTotal: 0,
    combatSpeed: 1,
    mintMarks: 300,
    fieldManuals: 2,
    auditInk: 40,
    vaultVouchers: 2,
    mileageXp: 0,
    claimedMileageTiers: [],
    courierBonds,
    compendium: {
      enemies: [],
      seals: [],
      traits: starterTraits,
      reactions: [],
      claimedIds: [],
    },
    lifetimeAetherSpent: 0,
    runsAttempted: 0,
    bestWardCleared: 0,
    currentWorldId: 'world-1',
    selectedMode: 'standard',
    unlockedWorlds: ['world-1'],
    clearedWorlds: [],
    worldMissionProgress: createInitialWorldMissionProgress(),
    selectedPactIds: [],
    completedQuestIds: [],
    claimedQuestIds: [],
    bossRushBestStage: 0,
    draftWins: 0,
    hazardTierUnlocked: 0,
    selectedHazardTier: 0,
    endlessUnlocked: false,
    bestEndlessDistrict: 0,
    totalSummons: 0,
    pity5Star: 0,
    pity4Star: 0,
    thermalShocksTriggered: 0,
    reactionsTriggeredTotal: 0,
    customsDraftsCompleted: 0,
    guardsBreachedTotal: 0,
    collisionKillsTotal: 0,
    virtuesAwakenedTotal: 0,
    fateSixesRolledTotal: 0,
    contrabandCollectedTotal: 0,
    reAuditsCompleted: 0,
    roster,
    activeSquad: [...STARTER_COURIER_IDS],
    equipmentInventory: ['eq-iron-pass', 'eq-cinder-nib'],
    unlockedStamps: [
      {
        id: 'entry-visa',
        unlockedAt: getTodayDateStr(),
      },
    ],
    dailyCheckIn: {
      lastCheckInDate: null,
      streak: 0,
      totalCheckIns: 0,
      dailyContractCompletedDate: null,
      graceStampAvailable: true,
      lastGraceWeek: null,
    },
    directives: createInitialDirectives(rng),
    settings: { ...DEFAULT_USER_SETTINGS },
  };
}

// ============================================================================
// XP, LEVELING, WEIGHTED 5-TIER TRAITS & STAT COMPUTATION
// ============================================================================

export function xpRequiredForLevel(level: number): number {
  return 60 + (level - 1) * 35;
}

const TRAIT_RARITY_ORDER: TraitRarity[] = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];

export function rollTraitRarity(rng: () => number = Math.random): TraitRarity {
  const total = TRAIT_RARITY_ORDER.reduce((sum, r) => sum + TRAIT_RARITY_WEIGHTS[r], 0);
  let cursor = rng() * total;
  for (const rarity of TRAIT_RARITY_ORDER) {
    cursor -= TRAIT_RARITY_WEIGHTS[rarity];
    if (cursor <= 0) return rarity;
  }
  return 'Common';
}

export function rollRandomTrait(
  excludeIds: string[],
  rng: () => number = Math.random
): string {
  const targetRarity = rollTraitRarity(rng);
  const exactPool = TRAITS.filter(
    (t) => t.rarity === targetRarity && !excludeIds.includes(t.id)
  );
  if (exactPool.length > 0) {
    return exactPool[Math.floor(rng() * exactPool.length)].id;
  }
  const pool = TRAITS.filter((t) => !excludeIds.includes(t.id));
  if (pool.length === 0) return TRAITS[0].id;
  return pool[Math.floor(rng() * pool.length)].id;
}

export function getCourierTraitIds(
  def: CourierDef,
  progress: CourierRosterProgress
): string[] {
  const ids = [def.innateTraitId];
  if (progress.secondaryTraitId && !ids.includes(progress.secondaryTraitId)) {
    ids.push(progress.secondaryTraitId);
  }
  if (progress.tertiaryTraitId && !ids.includes(progress.tertiaryTraitId)) {
    ids.push(progress.tertiaryTraitId);
  }
  return ids;
}

export function getStampBonusSummary(unlockedStampIds: string[]) {
  const unlocked = new Set(unlockedStampIds);
  let hpPercent = 0;
  let atkPercent = 0;
  let startingScrip = 0;
  let startingShield = 0;
  let thermalShockBonus = 0;
  let burnDamageBonus = 0;
  let critChanceBonus = 0;
  let stressResistPercent = 0;

  for (const stamp of VISA_STAMPS) {
    if (!unlocked.has(stamp.id)) continue;
    hpPercent += stamp.bonusEffect.hpPercent ?? 0;
    atkPercent += stamp.bonusEffect.atkPercent ?? 0;
    startingScrip += stamp.bonusEffect.startingScrip ?? 0;
    startingShield += stamp.bonusEffect.startingShield ?? 0;
    thermalShockBonus += stamp.bonusEffect.thermalShockBonus ?? 0;
    burnDamageBonus += stamp.bonusEffect.burnDamageBonus ?? 0;
    critChanceBonus += stamp.bonusEffect.critChanceBonus ?? 0;
    stressResistPercent += stamp.bonusEffect.stressResistPercent ?? 0;
  }

  return {
    hpPercent,
    atkPercent,
    startingScrip,
    startingShield,
    thermalShockBonus,
    burnDamageBonus,
    critChanceBonus,
    stressResistPercent,
  };
}

export function computeCourierStats(
  def: CourierDef,
  progress: CourierRosterProgress,
  unlockedStampIds: string[],
  seals: WardSealDef[] = [],
  runStatBonusPercent = 0,
  bondLevel = 1
): {
  maxHp: number;
  atk: number;
  def: number;
  dodgeChance: number;
  critChance: number;
  stressResist: number;
  fateMod: number;
  effectiveStats: CourierBaseStats;
} {
  const stamps = getStampBonusSummary(unlockedStampIds);
  const endorsementMult = 1 + progress.endorsement * 0.1;
  const levelMult = 1 + (progress.level - 1) * 0.055;
  const bondBonusPct = BOND_LEVEL_PERKS[Math.max(1, Math.min(5, bondLevel))]?.statBonusPercent ?? 0;

  // Base 6 stats + Permanent Equipment Charters
  const effectiveStats: CourierBaseStats = { ...progress.stats };
  let eqAtkPct = 0;
  let eqHpPct = 0;
  let eqCritBonus = 0;
  let eqStressResist = 0;

  for (const eqId of progress.equippedSeals) {
    if (!eqId) continue;
    const eq = EQUIPMENT_MAP[eqId];
    if (!eq) continue;
    effectiveStats.str += eq.bonuses.str ?? 0;
    effectiveStats.vit += eq.bonuses.vit ?? 0;
    effectiveStats.res += eq.bonuses.res ?? 0;
    effectiveStats.agi += eq.bonuses.agi ?? 0;
    effectiveStats.arc += eq.bonuses.arc ?? 0;
    effectiveStats.lck += eq.bonuses.lck ?? 0;
    eqAtkPct += eq.bonuses.atkPercent ?? 0;
    eqHpPct += eq.bonuses.hpPercent ?? 0;
    eqCritBonus += eq.bonuses.critBonus ?? 0;
    eqStressResist += eq.bonuses.stressResist ?? 0;
  }

  // Trait bonuses
  const traitIds = getCourierTraitIds(def, progress);
  let traitHpPct = 0;
  let traitAtkPct = 0;
  let traitDefPct = 0;
  let traitCrit = 0;
  let traitStressResist = 0;

  for (const tid of traitIds) {
    const t = TRAIT_MAP[tid];
    if (!t) continue;
    traitHpPct += t.effect.hpPercent ?? 0;
    traitAtkPct += t.effect.atkPercent ?? 0;
    traitDefPct += t.effect.defPercent ?? 0;
    traitCrit += t.effect.critChanceBonus ?? 0;
    traitStressResist += t.effect.stressResistPercent ?? 0;
  }

  // Ward Seal bonuses
  let sealHpPct = 0;
  let sealAtkPct = 0;
  let sealDefPct = 0;
  let sealCrit = 0;
  for (const seal of seals) {
    sealHpPct += seal.effect.maxHpPercent ?? 0;
    sealAtkPct += seal.effect.atkPercent ?? 0;
    sealDefPct += seal.effect.defPercent ?? 0;
    sealCrit += seal.effect.critChanceBonus ?? 0;
  }

  // Map 6-stats into combat parameters (baseline stat ~12 => neutral 1.0)
  const primaryPowerStat =
    def.role === 'Arcanist' || def.role === 'Warden'
      ? effectiveStats.arc
      : effectiveStats.str;
  const statAtkMult = 1 + (primaryPowerStat - 12) * 0.022;
  const statHpMult = 1 + (effectiveStats.vit - 12) * 0.028;
  const statDefAdd = Math.max(-3, Math.round((effectiveStats.res - 12) * 0.75));

  const maxHp = Math.round(
    def.baseHp *
      endorsementMult *
      levelMult *
      statHpMult *
      (1 + (stamps.hpPercent + traitHpPct + sealHpPct + eqHpPct + runStatBonusPercent + bondBonusPct) / 100)
  );
  const atk = Math.round(
    def.baseAtk *
      endorsementMult *
      levelMult *
      statAtkMult *
      (1 + (stamps.atkPercent + traitAtkPct + sealAtkPct + eqAtkPct + runStatBonusPercent + bondBonusPct) / 100)
  );
  const defense = Math.max(
    4,
    Math.round(
      (def.baseDef + statDefAdd) *
        endorsementMult *
        (1 + (progress.level - 1) * 0.04) *
        (1 + (traitDefPct + sealDefPct + runStatBonusPercent + bondBonusPct) / 100)
    )
  );

  // AGI -> Dodge (5%..22%, +10% for Sable Vance)
  const baseDodge = 0.04 + Math.max(0, effectiveStats.agi - 8) * 0.011;
  const dodgeChance = Math.min(
    0.28,
    baseDodge + (def.id === 'sable-vance' ? 0.08 : 0)
  );

  // LCK -> Crit Chance (8%..55%)
  const critChance = Math.min(
    0.6,
    (8 +
      Math.max(0, effectiveStats.lck - 10) * 1.4 +
      stamps.critChanceBonus +
      traitCrit +
      sealCrit +
      eqCritBonus) /
      100
  );

  // RES + Traits + Charters + Stamps -> Audit Stress Resist (0..65%)
  const stressResist = Math.min(
    0.65,
    (Math.max(0, effectiveStats.res - 10) * 1.8 +
      stamps.stressResistPercent +
      traitStressResist +
      eqStressResist) /
      100
  );

  // LCK >= 16 grants +1 Fate Die bonus
  const fateMod =
    (effectiveStats.lck >= 16 ? 1 : 0) + (def.id === 'felix-sterling' ? 1 : 0);

  return {
    maxHp,
    atk,
    def: defense,
    dodgeChance,
    critChance,
    stressResist,
    fateMod,
    effectiveStats,
  };
}

export function formatDynamicAbilityDescription(
  ability: AbilityDef,
  stats: { atk: number; def: number; maxHp?: number; critChance?: number },
  traitIds: string[],
  seals: WardSealDef[],
  role: string,
  mode: DescriptionMode | 'standard' | 'formulas' = 'brief'
): string {
  let healBoost = 0;
  let frostShieldBoost = 0;
  for (const tid of traitIds) {
    const t = TRAIT_MAP[tid];
    if (!t) continue;
    healBoost += t.effect.healPotencyPercent ?? 0;
    frostShieldBoost += t.effect.frostShieldBonus ?? 0;
  }
  for (const seal of seals) {
    if (role === 'Warden') {
      healBoost += seal.effect.healBoostPercent ?? 0;
    }
  }

  const dmgVal = ability.damageMultiplier
    ? Math.max(1, Math.round(stats.atk * ability.damageMultiplier))
    : 0;
  const shieldBase = ability.shieldMultiplier
    ? Math.round((stats.def * 1.3 + stats.atk * 0.48) * ability.shieldMultiplier)
    : 0;
  const shieldVal = Math.round(
    shieldBase * (1 + (healBoost + frostShieldBoost) / 100)
  );
  const healBase = ability.healMultiplier
    ? Math.round((stats.atk * 1.38 + 10) * ability.healMultiplier)
    : 0;
  const healVal = Math.round(healBase * (1 + healBoost / 100));

  const isSpecific = mode === 'specific' || mode === 'formulas';

  if (!isSpecific && ability.briefSummary) {
    return ability.briefSummary
      .replace('{dmg}', String(dmgVal))
      .replace('{shield}', String(shieldVal))
      .replace('{heal}', String(healVal));
  }

  let text = ability.descriptionTemplate
    .replace('{dmg}', String(dmgVal))
    .replace('{shield}', String(shieldVal))
    .replace('{heal}', String(healVal));

  if (!isSpecific) {
    // Brief mode trims long parenthetical clauses for instant tactical readability
    const firstSentence = text.split(/(?<=\.)\s+/)[0] ?? text;
    return firstSentence.length > 98 ? `${firstSentence.slice(0, 95)}…` : firstSentence;
  }

  const parts: string[] = [];
  if (ability.damageMultiplier) {
    parts.push(`${Math.round(ability.damageMultiplier * 100)}% ATK`);
  }
  if (ability.shieldMultiplier) {
    parts.push(`${Math.round(ability.shieldMultiplier * 100)}% DEF/ATK SHIELD`);
  }
  if (ability.healMultiplier) {
    parts.push(`${Math.round(ability.healMultiplier * 100)}% HEAL`);
  }
  if (ability.rangeType) {
    parts.push(ability.rangeType.toUpperCase());
  }
  if (ability.pushEnemy) parts.push(`PUSH ${ability.pushEnemy}`);
  if (ability.pullEnemy) parts.push(`PULL ${ability.pullEnemy}`);
  if (ability.appliesBurn) parts.push(`BURN +${ability.appliesBurn}`);
  if (ability.appliesFrost) parts.push(`FROST ${ability.appliesFrost}T`);
  if (ability.appliesBleed) parts.push(`BLEED +${ability.appliesBleed}`);
  if (ability.appliesMark) parts.push(`MARK ${ability.appliesMark}T`);
  if (ability.guardBreakBonus) parts.push(`+${ability.guardBreakBonus} GUARD`);
  if (ability.cleanseAllies) parts.push('CLEANSE');
  if (ability.stressHeal) parts.push(`-${ability.stressHeal} STRESS`);
  if (stats.critChance) {
    parts.push(`CRIT ${Math.round(stats.critChance * 100)}%`);
  }
  if (parts.length > 0) {
    text = `${text} [${parts.join(' · ')}]`;
  }
  return text;
}

export function grantCourierXp(
  save: PlayerSaveState,
  courierIds: string[],
  xpGain: number,
  rng: () => number = Math.random
): { save: PlayerSaveState; leveledUpIds: string[] } {
  const nextRoster = { ...save.roster };
  const leveledUpIds: string[] = [];

  for (const id of courierIds) {
    const entry = nextRoster[id];
    const def = COURIER_MAP[id];
    if (!entry || !def) continue;
    let level = entry.level;
    let xp = entry.xp + xpGain;
    let secondaryTraitId = entry.secondaryTraitId;
    let tertiaryTraitId = entry.tertiaryTraitId;
    let leveled = false;

    while (level < 20 && xp >= xpRequiredForLevel(level)) {
      xp -= xpRequiredForLevel(level);
      level += 1;
      leveled = true;
      if (level >= 6 && !secondaryTraitId) {
        secondaryTraitId = rollRandomTrait([def.innateTraitId], rng);
      }
      if (level >= 12 && !tertiaryTraitId) {
        tertiaryTraitId = rollRandomTrait(
          [def.innateTraitId, ...(secondaryTraitId ? [secondaryTraitId] : [])],
          rng
        );
      }
    }
    if (level >= 20) xp = 0;

    nextRoster[id] = {
      ...entry,
      level,
      xp,
      secondaryTraitId,
      tertiaryTraitId,
    };
    if (leveled) leveledUpIds.push(id);
  }

  return {
    save: { ...save, roster: nextRoster },
    leveledUpIds,
  };
}

export function useFieldManual(
  save: PlayerSaveState,
  courierId: string,
  rng: () => number = Math.random
): PlayerSaveState {
  if (save.fieldManuals <= 0) return save;
  const entry = save.roster[courierId];
  if (!entry || entry.level >= 20) return save;
  const res = grantCourierXp(save, [courierId], 80, rng);
  return {
    ...res.save,
    fieldManuals: save.fieldManuals - 1,
  };
}

// ============================================================================
// CONSULAR RE-AUDIT DESK (6-STAT REROLL, WAX-LOCK TRAITS, CHARTERS, COSMETICS)
// ============================================================================

export function proposeStatReAudit(
  courierId: string,
  rng: () => number = Math.random
): { proposedStats: CourierBaseStats; proposedGrade: StatGrade } | null {
  const def = COURIER_MAP[courierId];
  if (!def) return null;
  const { stats, statGrade } = rollCourierBaseStats(def, rng);
  return { proposedStats: stats, proposedGrade: statGrade };
}

export function applyStatReAudit(
  save: PlayerSaveState,
  courierId: string,
  proposedStats: CourierBaseStats | null, // null = reject proposal (still pays ink cost)
  proposedGrade: StatGrade | null,
  inkCost = 15
): PlayerSaveState {
  if (save.auditInk < inkCost) return save;
  const entry = save.roster[courierId];
  if (!entry) return save;

  const nextEntry: CourierRosterProgress =
    proposedStats && proposedGrade
      ? { ...entry, stats: proposedStats, statGrade: proposedGrade }
      : entry;

  let nextSave: PlayerSaveState = {
    ...save,
    auditInk: save.auditInk - inkCost,
    reAuditsCompleted: save.reAuditsCompleted + 1,
    roster: {
      ...save.roster,
      [courierId]: nextEntry,
    },
  };
  nextSave = evaluateVisaStamps(nextSave).save;
  return nextSave;
}

export function rerollCourierTraitsDetailed(
  save: PlayerSaveState,
  courierId: string,
  lockSecondary: boolean,
  lockTertiary: boolean,
  inkCost = 20,
  rng: () => number = Math.random
): { save: PlayerSaveState; rolledTraitIds: string[]; highestRarity: TraitRarity } {
  const entry = save.roster[courierId];
  const def = COURIER_MAP[courierId];
  if (!entry || !def || entry.level < 6) {
    return { save, rolledTraitIds: [], highestRarity: 'Common' };
  }
  const finalCost = inkCost + (lockSecondary ? 10 : 0) + (lockTertiary ? 10 : 0);
  if (save.auditInk < finalCost) {
    return { save, rolledTraitIds: [], highestRarity: 'Common' };
  }

  let nextSecondary = entry.secondaryTraitId;
  let nextTertiary = entry.tertiaryTraitId;
  const rolledTraitIds: string[] = [];

  if (!lockSecondary) {
    nextSecondary = rollRandomTrait(
      [def.innateTraitId, ...(nextTertiary ? [nextTertiary] : [])],
      rng
    );
    rolledTraitIds.push(nextSecondary);
  }
  if (entry.level >= 12 && !lockTertiary) {
    nextTertiary = rollRandomTrait(
      [def.innateTraitId, ...(nextSecondary ? [nextSecondary] : [])],
      rng
    );
    rolledTraitIds.push(nextTertiary);
  }

  let highestIdx = 0;
  for (const tid of rolledTraitIds) {
    const r = TRAIT_MAP[tid]?.rarity ?? 'Common';
    const idx = TRAIT_RARITY_ORDER.indexOf(r);
    if (idx > highestIdx) highestIdx = idx;
  }

  let nextSave: PlayerSaveState = {
    ...save,
    auditInk: save.auditInk - finalCost,
    reAuditsCompleted: save.reAuditsCompleted + 1,
    roster: {
      ...save.roster,
      [courierId]: {
        ...entry,
        secondaryTraitId: nextSecondary,
        tertiaryTraitId: nextTertiary,
      },
    },
  };
  nextSave = evaluateVisaStamps(nextSave).save;
  return {
    save: nextSave,
    rolledTraitIds,
    highestRarity: TRAIT_RARITY_ORDER[highestIdx] ?? 'Common',
  };
}

export function rerollCourierTraitsWithLock(
  save: PlayerSaveState,
  courierId: string,
  lockSecondary: boolean,
  lockTertiary: boolean,
  inkCost = 20,
  rng: () => number = Math.random
): PlayerSaveState {
  return rerollCourierTraitsDetailed(
    save,
    courierId,
    lockSecondary,
    lockTertiary,
    inkCost,
    rng
  ).save;
}

export function toggleSelectedPact(
  save: PlayerSaveState,
  pactId: string
): PlayerSaveState {
  if (!BORDER_PACT_MAP[pactId]) return save;
  const exists = save.selectedPactIds.includes(pactId);
  if (exists) {
    return {
      ...save,
      selectedPactIds: save.selectedPactIds.filter((id) => id !== pactId),
    };
  }
  if (save.selectedPactIds.length >= 2) {
    // Replace oldest selected pact so max 2 active
    return {
      ...save,
      selectedPactIds: [save.selectedPactIds[1], pactId],
    };
  }
  return {
    ...save,
    selectedPactIds: [...save.selectedPactIds, pactId],
  };
}

export function equipCourierCharter(
  save: PlayerSaveState,
  courierId: string,
  slotIdx: 0 | 1,
  charterId: string | null
): PlayerSaveState {
  const entry = save.roster[courierId];
  if (!entry) return save;
  if (charterId && !save.equipmentInventory.includes(charterId)) return save;

  const nextRoster: Record<string, CourierRosterProgress> = { ...save.roster };

  // Remove charter from any other slot / courier if already equipped
  if (charterId) {
    for (const [cid, prog] of Object.entries(nextRoster)) {
      if (prog.equippedSeals[0] === charterId || prog.equippedSeals[1] === charterId) {
        nextRoster[cid] = {
          ...prog,
          equippedSeals: [
            prog.equippedSeals[0] === charterId ? null : prog.equippedSeals[0],
            prog.equippedSeals[1] === charterId ? null : prog.equippedSeals[1],
          ],
        };
      }
    }
  }

  const targetEntry = nextRoster[courierId];
  const nextSlots: [string | null, string | null] = [...targetEntry.equippedSeals] as [
    string | null,
    string | null,
  ];
  nextSlots[slotIdx] = charterId;

  nextRoster[courierId] = {
    ...targetEntry,
    equippedSeals: nextSlots,
  };

  return {
    ...save,
    roster: nextRoster,
  };
}

export function updateCourierCosmetic(
  save: PlayerSaveState,
  courierId: string,
  cosmetic: Partial<CourierCosmetic>
): PlayerSaveState {
  const entry = save.roster[courierId];
  if (!entry) return save;
  const cleanedCallsign =
    cosmetic.callsign !== undefined
      ? cosmetic.callsign.trim().slice(0, 14) || COURIER_MAP[courierId]?.serialCode || 'RTA'
      : entry.cosmetic.callsign;
  return {
    ...save,
    roster: {
      ...save.roster,
      [courierId]: {
        ...entry,
        cosmetic: {
          ...entry.cosmetic,
          ...cosmetic,
          callsign: cleanedCallsign,
        },
      },
    },
  };
}

// ============================================================================
// EMBASSY 4-BANNER SUMMON SYSTEM (PITY + RATE-UP + DIVISION + CHARTER VAULT)
// ============================================================================

export function getBannerUnitCost(banner: SummonBannerType): number {
  return banner === 'vault' ? 80 : 100;
}

export function getDivisionPool(focus: DivisionFocus): CourierDef[] {
  if (focus === 'vanguard_warden') {
    return COURIERS.filter((c) => c.role === 'Vanguard' || c.role === 'Warden');
  }
  if (focus === 'cinder_frost') {
    return COURIERS.filter((c) => c.element === 'Cinder' || c.element === 'Frost');
  }
  return COURIERS.filter(
    (c) => c.element === 'Chrono' || c.role === 'Striker'
  );
}

export function getBannerWorldId(banner: SummonBannerType): WorldId | null {
  if (banner === 'world_1') return 'world-1';
  if (banner === 'world_2') return 'world-2';
  if (banner === 'world_3') return 'world-3';
  if (banner === 'world_4') return 'world-4';
  return null;
}

export function isBannerUnlocked(save: PlayerSaveState, banner: SummonBannerType): boolean {
  const worldId = getBannerWorldId(banner);
  if (!worldId) return true;
  return save.unlockedWorlds.includes(worldId);
}

export function performBannerSummon(
  save: PlayerSaveState,
  banner: SummonBannerType,
  count: 1 | 10,
  divisionFocus: DivisionFocus = 'vanguard_warden',
  rng: () => number = Math.random
): { save: PlayerSaveState; results: PullResultItem[] } {
  if (!isBannerUnlocked(save, banner)) {
    return { save, results: [] };
  }
  const unitCost = getBannerUnitCost(banner);
  let nextVouchers = save.vaultVouchers;
  let nextMarks = save.mintMarks;

  if (banner === 'vault') {
    const vouchersUsed = Math.min(nextVouchers, count);
    const remainingPulls = count - vouchersUsed;
    const markCost = remainingPulls * unitCost;
    if (nextMarks < markCost) {
      return { save, results: [] };
    }
    nextVouchers -= vouchersUsed;
    nextMarks -= markCost;
  } else {
    const markCost = count * unitCost;
    if (nextMarks < markCost) {
      return { save, results: [] };
    }
    nextMarks -= markCost;
  }

  let pity5 = save.pity5Star;
  let pity4 = save.pity4Star;
  let foilPity = save.foilPityCounter ?? 0;
  let foilShards = save.foilShards ?? 0;
  let manuals = save.fieldManuals;
  let ink = save.auditInk;
  const nextRoster: Record<string, CourierRosterProgress> = { ...save.roster };
  const nextEquipment = [...save.equipmentInventory];
  const nextObservations = [...(save.officialObservations ?? [])];
  const results: PullResultItem[] = [];

  if (banner === 'vault') {
    for (let i = 0; i < count; i += 1) {
      const roll = rng();
      if (roll < 0.35 || (count === 10 && i === 9)) {
        // Drop Equipment Charter!
        const rarityRoll = rng();
        const pool =
          rarityRoll < 0.16
            ? EQUIPMENT_CHARTERS.filter((e) => e.rarity === 'Embassy' || e.rarity === 'Contraband')
            : rarityRoll < 0.55
            ? EQUIPMENT_CHARTERS.filter((e) => e.rarity === 'Rare')
            : EQUIPMENT_CHARTERS.filter((e) => e.rarity === 'Standard');
        const chosen = pool[Math.floor(rng() * pool.length)] ?? EQUIPMENT_CHARTERS[0];
        const isNew = !nextEquipment.includes(chosen.id);
        if (isNew) {
          nextEquipment.push(chosen.id);
        } else {
          ink += chosen.rarity === 'Embassy' || chosen.rarity === 'Contraband' ? 35 : 18;
        }
        const rar: Rarity =
          chosen.rarity === 'Embassy' || chosen.rarity === 'Contraband'
            ? 5
            : chosen.rarity === 'Rare'
            ? 4
            : 3;
        results.push({
          kind: 'charter',
          charterId: chosen.id,
          rarity: rar,
          isNew,
          newEndorsement: 0,
          manualsGranted: 0,
          inkGranted: isNew ? 0 : rar === 5 ? 35 : 18,
          pullIndex: i,
        });
      } else if (roll < 0.72) {
        const qty = roll < 0.45 ? 35 : 20;
        ink += qty;
        results.push({
          kind: 'ink',
          quantity: qty,
          rarity: qty >= 35 ? 4 : 3,
          isNew: false,
          newEndorsement: 0,
          manualsGranted: 0,
          inkGranted: qty,
          pullIndex: i,
        });
      } else {
        const qty = roll < 0.85 ? 3 : 2;
        manuals += qty;
        results.push({
          kind: 'manual',
          quantity: qty,
          rarity: qty >= 3 ? 4 : 3,
          isNew: false,
          newEndorsement: 0,
          manualsGranted: qty,
          inkGranted: 0,
          pullIndex: i,
        });
      }
    }
  } else {
    const bannerWorldId = getBannerWorldId(banner);
    const unlockedCourierPool = COURIERS.filter((c) =>
      save.unlockedWorlds.includes(c.originWorld)
    );
    const basePool = bannerWorldId
      ? COURIERS.filter((c) => c.originWorld === bannerWorldId)
      : banner === 'division'
      ? getDivisionPool(divisionFocus).filter((c) =>
          save.unlockedWorlds.includes(c.originWorld)
        )
      : unlockedCourierPool.length > 0
      ? unlockedCourierPool
      : COURIERS;
    const pool3 = basePool.filter((c) => c.rarity === 3);
    const pool4 = basePool.filter((c) => c.rarity === 4);
    const pool5 = basePool.filter((c) => c.rarity === 5);

    const fallback3 = (unlockedCourierPool.length > 0 ? unlockedCourierPool : COURIERS).filter(
      (c) => c.rarity === 3
    );
    const fallback4 = (unlockedCourierPool.length > 0 ? unlockedCourierPool : COURIERS).filter(
      (c) => c.rarity === 4
    );
    const fallback5 = (unlockedCourierPool.length > 0 ? unlockedCourierPool : COURIERS).filter(
      (c) => c.rarity === 5
    );

    for (let i = 0; i < count; i += 1) {
      pity5 += 1;
      pity4 += 1;

      const roll = rng();
      let rarity: Rarity = 3;
      const softPity5Rate = pity5 >= 40 ? 0.03 + (pity5 - 39) * 0.08 : 0.03;

      if (pity5 >= 50 || roll < softPity5Rate) {
        rarity = 5;
        pity5 = 0;
        pity4 = 0;
      } else if (pity4 >= 10 || roll < softPity5Rate + 0.14) {
        rarity = 4;
        pity4 = 0;
      } else {
        rarity = 3;
      }

      let chosen: CourierDef;
      if (rarity === 5) {
        if (banner === 'spotlight' && rng() < 0.5 && COURIER_MAP[SPOTLIGHT_5_STAR_ID]) {
          chosen = COURIER_MAP[SPOTLIGHT_5_STAR_ID];
        } else {
          const p = pool5.length > 0 ? pool5 : fallback5;
          chosen = p[Math.floor(rng() * p.length)];
        }
      } else if (rarity === 4) {
        if (banner === 'spotlight' && rng() < 0.5) {
          const featured = SPOTLIGHT_4_STAR_IDS.map((id) => COURIER_MAP[id]).filter(Boolean);
          chosen = featured[Math.floor(rng() * featured.length)] ?? fallback4[0];
        } else {
          const p = pool4.length > 0 ? pool4 : fallback4;
          chosen = p[Math.floor(rng() * p.length)];
        }
      } else {
        const p = pool3.length > 0 ? pool3 : fallback3;
        chosen = p[Math.floor(rng() * p.length)];
      }

      const existing = nextRoster[chosen.id];
      const isNew = !existing;
      let newEndorsement = 0;
      let manualsGranted = 0;
      let inkGranted = 0;

      // v8.0 Archival Foil Edition roll (6% base / 12% spotlight, guaranteed every 40 pulls)
      foilPity += 1;
      const foilRate = banner === 'spotlight' ? FOIL_RATE_SPOTLIGHT : FOIL_RATE_BASE;
      const rolledFoil = foilPity >= FOIL_PITY_CAP || rng() < foilRate;
      if (rolledFoil) {
        foilPity = 0;
      }

      let isNewFoil = false;
      let foilShardsGranted = 0;

      if (isNew) {
        const baseProg = createDefaultCourierProgress(chosen, rng);
        nextRoster[chosen.id] = {
          ...baseProg,
          hasFoil: rolledFoil,
          useFoil: rolledFoil,
        };
        if (rolledFoil) {
          isNewFoil = true;
          nextObservations.unshift({
            id: uid('obs'),
            date: getTodayDateStr(),
            code: 'FOIL-ED',
            text: `Special-Issue Archival Foil issued for ${chosen.name}.`,
          });
        }
      } else {
        newEndorsement = existing.endorsement + 1;
        manualsGranted = rarity === 5 ? 4 : rarity === 4 ? 2 : 1;
        inkGranted = rarity === 5 ? 30 : rarity === 4 ? 16 : 8;
        manuals += manualsGranted;
        ink += inkGranted;
        let hasFoil = Boolean(existing.hasFoil);
        let useFoil = Boolean(existing.useFoil);
        if (rolledFoil) {
          if (hasFoil) {
            foilShardsGranted = FOIL_DUPLICATE_SHARDS_BY_RARITY[rarity];
            foilShards += foilShardsGranted;
          } else {
            hasFoil = true;
            useFoil = true;
            isNewFoil = true;
            nextObservations.unshift({
              id: uid('obs'),
              date: getTodayDateStr(),
              code: 'FOIL-ED',
              text: `Special-Issue Archival Foil stamped for ${chosen.name}.`,
            });
          }
        }
        nextRoster[chosen.id] = {
          ...existing,
          endorsement: newEndorsement,
          hasFoil,
          useFoil,
        };
      }

      results.push({
        kind: 'courier',
        courierId: chosen.id,
        rarity,
        isNew,
        newEndorsement,
        manualsGranted,
        inkGranted,
        pullIndex: i,
        isFoil: rolledFoil,
        isNewFoil,
        foilShardsGranted,
      });
    }
  }

  let updatedSave: PlayerSaveState = {
    ...save,
    mintMarks: nextMarks,
    vaultVouchers: nextVouchers,
    fieldManuals: manuals,
    auditInk: ink,
    foilShards,
    foilPityCounter: foilPity,
    officialObservations: nextObservations.slice(0, 12),
    totalSummons: save.totalSummons + count,
    pity5Star: pity5,
    pity4Star: pity4,
    roster: nextRoster,
    equipmentInventory: nextEquipment,
  };
  updatedSave = evaluateVisaStamps(updatedSave).save;
  return { save: updatedSave, results };
}

// Legacy alias kept for compatibility
export function performSummon(
  save: PlayerSaveState,
  count: 1 | 10,
  rng: () => number = Math.random
): { save: PlayerSaveState; results: PullResultItem[] } {
  return performBannerSummon(save, 'spotlight', count, 'vanguard_warden', rng);
}

// ============================================================================
// DAILY CUSTOMS CHECKPOINT & DIRECTIVES
// ============================================================================

export function getDailyContractEdicts(dateStr: string): [BorderEdictDef, BorderEdictDef] {
  const rng = createSeededRng(`daily-contract-${dateStr}`);
  const firstIdx = Math.floor(rng() * BORDER_EDICTS.length);
  let secondIdx = Math.floor(rng() * BORDER_EDICTS.length);
  if (secondIdx === firstIdx) {
    secondIdx = (firstIdx + 1) % BORDER_EDICTS.length;
  }
  return [BORDER_EDICTS[firstIdx], BORDER_EDICTS[secondIdx]];
}

export function canClaimDailyCheckIn(
  save: PlayerSaveState,
  todayStr: string = getTodayDateStr()
): boolean {
  return save.dailyCheckIn.lastCheckInDate !== todayStr;
}

function getIsoWeekKey(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  const d = new Date(Date.UTC(parts[0] || 2026, (parts[1] || 1) - 1, parts[2] || 1));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function daysBetweenDateStr(a: string, b: string): number {
  const pa = a.split('-').map(Number);
  const pb = b.split('-').map(Number);
  const da = Date.UTC(pa[0] || 2026, (pa[1] || 1) - 1, pa[2] || 1);
  const db = Date.UTC(pb[0] || 2026, (pb[1] || 1) - 1, pb[2] || 1);
  return Math.round((db - da) / 86400000);
}

export function claimDailyCheckIn(
  save: PlayerSaveState,
  todayStr: string = getTodayDateStr()
): { save: PlayerSaveState; rewardLabel: string; dayClaimed: number; graceUsed?: boolean } {
  if (!canClaimDailyCheckIn(save, todayStr)) {
    return { save, rewardLabel: 'Already stamped today', dayClaimed: save.dailyCheckIn.streak };
  }

  const currentWeek = getIsoWeekKey(todayStr);
  let graceAvailable =
    save.dailyCheckIn.lastGraceWeek !== currentWeek
      ? true
      : save.dailyCheckIn.graceStampAvailable ?? true;
  let lastGraceWeek = save.dailyCheckIn.lastGraceWeek ?? null;
  let graceUsed = false;

  let nextStreak = (save.dailyCheckIn.streak % 7) + 1;
  if (save.dailyCheckIn.lastCheckInDate) {
    const gap = daysBetweenDateStr(save.dailyCheckIn.lastCheckInDate, todayStr);
    if (gap === 2 && graceAvailable && save.dailyCheckIn.streak > 0) {
      // Missed 1 day — consume Weekly Grace Stamp to preserve 7-day streak!
      graceUsed = true;
      graceAvailable = false;
      lastGraceWeek = currentWeek;
      nextStreak = (save.dailyCheckIn.streak % 7) + 1;
    } else if (gap > 1) {
      nextStreak = 1;
    }
  }

  const reward = DAILY_CHECKIN_REWARDS[nextStreak - 1] ?? DAILY_CHECKIN_REWARDS[0];

  let nextSave: PlayerSaveState = {
    ...save,
    mintMarks: save.mintMarks + (reward.marks ?? 0),
    fieldManuals: save.fieldManuals + (reward.manuals ?? 0),
    auditInk: save.auditInk + (reward.ink ?? 0),
    vaultVouchers: save.vaultVouchers + (reward.vouchers ?? 0),
    dailyCheckIn: {
      ...save.dailyCheckIn,
      lastCheckInDate: todayStr,
      streak: nextStreak,
      totalCheckIns: save.dailyCheckIn.totalCheckIns + 1,
      graceStampAvailable: graceAvailable,
      lastGraceWeek,
    },
  };
  nextSave = evaluateVisaStamps(nextSave).save;
  return {
    save: nextSave,
    rewardLabel: graceUsed ? `${reward.label} (Grace Stamp Saved Streak!)` : reward.label,
    dayClaimed: nextStreak,
    graceUsed,
  };
}

export function applyDirectiveProgress(
  save: PlayerSaveState,
  deltas: Partial<Record<TransitDirective['metric'], number>>
): PlayerSaveState {
  const nextDirectives = save.directives.map((d) => {
    if (d.claimed) return d;
    const add = deltas[d.metric] ?? 0;
    if (add <= 0) return d;
    return {
      ...d,
      progress: Math.min(d.target, d.progress + add),
    };
  });
  return { ...save, directives: nextDirectives };
}

export function claimDirective(
  save: PlayerSaveState,
  directiveId: string,
  rng: () => number = Math.random
): PlayerSaveState {
  const target = save.directives.find((d) => d.id === directiveId);
  if (!target || target.claimed || target.progress < target.target) return save;

  let nextDirectives = save.directives.map((d) =>
    d.id === directiveId ? { ...d, claimed: true } : d
  );

  // If all 3 directives are claimed, issue a fresh set of 3 directives!
  if (nextDirectives.every((d) => d.claimed)) {
    nextDirectives = createInitialDirectives(rng);
  }

  return {
    ...save,
    mintMarks: save.mintMarks + target.rewardMarks,
    auditInk: save.auditInk + target.rewardInk,
    directives: nextDirectives,
  };
}

// ============================================================================
// 24 VISA STAMPS EVALUATION
// ============================================================================

export function evaluateVisaStamps(
  save: PlayerSaveState,
  run?: RunState,
  nowDate: Date = new Date()
): { save: PlayerSaveState; newlyUnlocked: string[] } {
  const owned = new Set(save.unlockedStamps.map((s) => s.id));
  const newlyUnlocked: string[] = [];

  const check = (id: string, condition: boolean) => {
    if (!owned.has(id) && condition) {
      owned.add(id);
      newlyUnlocked.push(id);
    }
  };

  const hasSGrade = Object.values(save.roster).some(
    (r) => r.statGrade === 'S' || r.statGrade === 'S+'
  );
  const hasBond5 = Object.values(save.courierBonds ?? {}).some((b) => b.level >= 5);
  const reactionsSeen = new Set<ElementalReactionId>([
    ...(save.compendium?.reactions ?? []),
    ...(run?.reactionsTypesThisRun ?? []),
  ]);

  // Check mono-element clear
  const runSquadIds = run ? getRunSquadIds(run, save) : save.activeSquad;
  const squadElements = new Set(
    runSquadIds.map((cid) => COURIER_MAP[cid]?.element).filter(Boolean)
  );
  const isMonoWin = Boolean(run && run.outcome === 'victory' && squadElements.size === 1);

  // Spread 0: World Clearances & Sovereign Seals (8 Visible)
  check('ward-1-cleared', save.bestWardCleared >= 1 || save.clearedWorlds.includes('world-1'));
  check('ward-2-cleared', save.bestWardCleared >= 2 || save.clearedWorlds.includes('world-2'));
  check('ward-3-cleared', save.bestWardCleared >= 3 || save.clearedWorlds.includes('world-3'));
  check('ward-4-cleared', save.bestWardCleared >= 4 || save.clearedWorlds.includes('world-4'));
  check('ward-5-cleared', save.bestWardCleared >= 5 || save.clearedWorlds.length >= 4);
  check(
    'hazard-1-cleared',
    Boolean(run && run.outcome === 'victory' && run.hazardTier >= 1) ||
      save.hazardTierUnlocked >= 2
  );
  check(
    'hazard-3-cleared',
    Boolean(run && run.outcome === 'victory' && run.hazardTier >= 3) ||
      save.hazardTierUnlocked >= 4
  );

  // Spread 1: Elemental Mastery (7 Visible + 1 Hidden)
  check('thermal-alchemist', save.thermalShocksTriggered >= 1 || reactionsSeen.has('thermal_shock'));
  check('wildfire-pyro', reactionsSeen.has('wildfire_detonation'));
  check('permafrost-warden', reactionsSeen.has('permafrost_root'));
  check('temporal-savant', reactionsSeen.has('temporal_echo'));
  check('reaction-streak', save.reactionsTriggeredTotal >= 20);
  check('aether-savant', save.lifetimeAetherSpent >= 100);
  check('mono-element-clear', isMonoWin);
  // Hidden #10: Alchemist's Quartet (all 4 reactions in one run)
  check(
    'hidden-alchemists-quartet',
    Boolean(run && new Set(run.reactionsTypesThisRun ?? []).size >= 4)
  );

  // Spread 2: Tactical Discipline (7 Visible + 1 Hidden)
  check('stagger-breaker', save.guardsBreachedTotal >= 10);
  check('collision-expert', save.collisionKillsTotal >= 1);
  check('virtue-awakened', save.virtuesAwakenedTotal >= 1);
  check('flawless-auditor', Boolean(run?.bossClearedWithoutLoss));
  check('fate-six-roller', save.fateSixesRolledTotal >= 5);
  check('relay-conductor', Boolean(run && run.relayStrikesTriggered >= 10));
  check(
    'brace-bulwark',
    save.runsAttempted >= 5 && (save.selectedHazardTier >= 1 || save.selectedPactIds.length >= 1)
  );
  // Hidden #2: Floor Finishes the Audit (Hazard or Collision KO)
  check(
    'hidden-floor-audit',
    save.collisionKillsTotal >= 1 || Boolean(run && (run.hazardOrCollisionKillsThisRun ?? 0) >= 1)
  );

  // Spread 3: Consular Patronage & Craft (7 Visible + 1 Hidden)
  check('embassy-patron', save.totalSummons >= 10);
  check('embassy-grand', save.totalSummons >= 30);
  check('roster-collector', Object.keys(save.roster).length >= 10);
  check('reaudit-splus', hasSGrade);
  check('reaudit-regular', save.reAuditsCompleted >= 3);
  check(
    'relic-synthesist',
    (save.synthesizedSealsTotal ?? 0) >= 1 || Boolean(run && (run.synthesizedSealsCount ?? 0) >= 1)
  );
  check('bond-devotee', hasBond5);
  // Hidden #6: Collector of Contraband (win a run while holding 2+ Cursed Seals)
  const cursedHeld = run ? run.seals.filter((s) => s.isCursed).length : 0;
  check(
    'hidden-collector-contraband',
    Boolean(run && run.outcome === 'victory' && cursedHeld >= 2)
  );

  // Spread 4: Diplomatic & Mode Honors (7 Visible + 1 Hidden)
  check(
    'daily-contractor',
    Boolean(save.dailyCheckIn.dailyContractCompletedDate) ||
      Boolean(run && run.mode === 'daily_contract' && run.outcome === 'victory')
  );
  check('checkin-streak', save.dailyCheckIn.streak >= 7 || save.dailyCheckIn.totalCheckIns >= 7);
  check('endless-overstay', save.bestEndlessDistrict >= 6);
  check('boss-rush-victor', save.bossRushBestStage >= 2);
  check('draft-tactician', save.draftWins >= 1);
  check('consular-escort-ally', (save.escortRunsCompleted ?? 0) >= 1);
  check('joint-raid-envoy', (save.jointDispatchesCompleted ?? 0) >= 1);
  // Hidden #8: Ghost of the Gate (win a Calibration Duel)
  check('hidden-ghost-of-gate', (save.calibrationDuelsWon ?? 0) >= 1);

  // Spread 5: Classified Archive (8 Hidden Secret Stamps)
  // Hidden #1: Brink of Ruin (win Boss with surviving Courier at <= 10% HP)
  check('hidden-brink-of-ruin', Boolean(run?.lowHpBossWinThisRun));
  // Hidden #3: Madness Into Majesty (Awaken Diplomatic Resolve Virtue twice in one run)
  check('hidden-madness-majesty', Boolean(run && run.virtuesAwakened >= 2));
  // Hidden #4: Pauper's Passage (Clear World with 0 Scrip spent & 0 Consumables used)
  check(
    'hidden-paupers-passage',
    Boolean(
      run &&
        run.outcome === 'victory' &&
        run.scripSpentThisRun === 0 &&
        (run.consumablesUsedThisRun ?? 0) === 0
    )
  );
  // Hidden #5: Double-Six Smuggler (two natural 6s on Fate Die in one combat)
  check('hidden-double-six', Boolean(run?.doubleSixInOneCombatThisRun));
  // Hidden #7: Overkill Decree (300+ damage in a single hit)
  check('hidden-overkill-decree', Boolean(run && run.biggestHitThisRun >= 300));
  // Hidden #9: Unbreakable Line (Block 120+ damage with Shields in a single fight)
  check('hidden-unbreakable-line', Boolean(run && (run.shieldBlockedPeakThisRun ?? 0) >= 120));
  // Hidden #11: Midnight Border (Daily Check-In or node clear between 23:00 and 03:00 local time)
  const localHour = nowDate.getHours();
  const isMidnightWindow = localHour >= 23 || localHour < 3;
  const justClearedOrCheckedIn =
    Boolean(run && run.encountersClearedThisRun > 0) ||
    save.dailyCheckIn.lastCheckInDate === getTodayDateStr();
  check('hidden-midnight-border', isMidnightWindow && justClearedOrCheckedIn);
  // Hidden #12: True Completionist (30+ other Visa Stamps unlocked)
  const otherStampsCount = owned.has('hidden-true-completionist')
    ? owned.size - 1
    : owned.size;
  check('hidden-true-completionist', otherStampsCount >= 30);

  if (newlyUnlocked.length === 0) {
    return { save, newlyUnlocked: [] };
  }

  let bonusMarksTotal = 0;
  let bonusFoilShards = 0;
  for (const id of newlyUnlocked) {
    const def = VISA_STAMPS.find((s) => s.id === id);
    if (def?.bonusMarks) {
      bonusMarksTotal += def.bonusMarks;
    }
    if (HIDDEN_STAMP_ID_SET.has(id)) {
      bonusFoilShards += 15;
    }
  }

  const today = getTodayDateStr();
  return {
    save: {
      ...save,
      mintMarks: save.mintMarks + bonusMarksTotal,
      foilShards: (save.foilShards ?? 0) + bonusFoilShards,
      unlockedStamps: [
        ...save.unlockedStamps,
        ...newlyUnlocked.map((id) => ({ id, unlockedAt: today })),
      ],
    },
    newlyUnlocked,
  };
}

// ============================================================================
// TRANSIT FATE DIE (1D6 / 2D6 BRASS CUSTOMS DIE)
// ============================================================================

export function rollFateDie(
  lck: number,
  count: 1 | 2,
  actorName: string,
  label: string,
  extraBonus = 0,
  rng: () => number = Math.random
): FateDieRoll {
  const minFace = lck >= 20 ? 2 : 1;
  const rawRolls: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const face = minFace + Math.floor(rng() * (7 - minFace));
    rawRolls.push(face);
  }
  const lckBonus = (lck >= 16 ? 1 : 0) + extraBonus;
  const maxRaw = Math.max(...rawRolls);
  const finalValue = Math.min(6, maxRaw + lckBonus);

  let outcome: FateDieRoll['outcome'] = 'neutral';
  if (finalValue >= 6) outcome = 'crit_boon';
  else if (finalValue >= 4) outcome = 'favorable';
  else if (finalValue <= 2) outcome = 'mishap';

  return {
    id: uid('die'),
    actorName,
    label,
    rawRolls,
    lckBonus,
    finalValue,
    outcome,
  };
}

// ============================================================================
// PROCEDURAL WARD MAP GENERATOR (WITH BORDER CALIBRATION SHRINE NODE!)
// ============================================================================

const NODE_TITLES: Record<MapNodeType, { title: string; subtitle: string }> = {
  skirmish: { title: 'Transit Patrol', subtitle: 'Skirmish · Scrip & XP' },
  elite: { title: 'Customs Enforcer', subtitle: 'Elite · Seal + High Marks' },
  shop: { title: 'Embassy Exchange', subtitle: 'Seals, Supplies & Balm' },
  customs: { title: 'Customs Clearance', subtitle: 'Envelope Draft · Free Seal' },
  sanctuary: { title: 'Bell-Hour Sanctuary', subtitle: 'Heal, Revive & Soothe Stress' },
  shrine: { title: 'Calibration Shrine', subtitle: 'Re-Audit Stats & Soothe Stress' },
  anomaly: { title: 'Archive Anomaly', subtitle: 'Fate Die Gamble & Contraband' },
  boss: { title: 'Ward Boss Gate', subtitle: 'Sovereign Boss Encounter' },
};

export function generateProceduralWardMap(
  ward: number,
  rng: () => number = Math.random,
  worldId: WorldId = 'world-1'
): WardMapNode[] {
  const colLaneCounts = [1, 3, 3, 3, 2, 1];
  const nodesByCol: WardMapNode[][] = [];

  const pickMiddleType = (col: number, lane: number): MapNodeType => {
    if (col === 1) {
      if (lane === 0) return 'skirmish';
      if (lane === 1) return rng() < 0.6 ? 'customs' : 'anomaly';
      return 'skirmish';
    }
    if (col === 2) {
      if (lane === 0) return 'elite';
      if (lane === 1) return rng() < 0.55 ? 'shop' : 'shrine';
      return rng() < 0.5 ? 'anomaly' : 'skirmish';
    }
    if (col === 3) {
      if (lane === 0) return rng() < 0.55 ? 'shrine' : 'customs';
      if (lane === 1) return 'elite';
      return 'shop';
    }
    // col === 4 (pre-boss)
    return lane === 0 ? 'sanctuary' : rng() < 0.5 ? 'shop' : 'shrine';
  };

  const world = WORLD_MAP[worldId] ?? WORLD_MAP['world-1'];
  const sovereignArch = ENEMY_ARCHETYPES.find((e) => e.id === world.bossArchetypeId);
  const isSovereignWard = ward % 3 === 0 || ward >= 3;

  const worldMiniBossNames: Record<WorldId, [string, string]> = {
    'world-1': ['Arch-Collector Vane', 'Magistrate Cryos'],
    'world-2': ['Tidal Gate Warden', 'Drowned Basilica Marshal'],
    'world-3': ['Slag-Rail Castellan', 'Obsidian Kiln Master'],
    'world-4': ['Glassbough Sentinel', 'Prism Nave Custodian'],
  };

  const wardBossTitle = isSovereignWard
    ? sovereignArch?.name ?? `${world.shortName} Sovereign`
    : worldMiniBossNames[worldId]?.[ward === 1 ? 0 : 1] ?? `${world.shortName} Ward Boss`;

  for (let col = 0; col < colLaneCounts.length; col += 1) {
    const laneCount = colLaneCounts[col];
    const colNodes: WardMapNode[] = [];
    for (let lane = 0; lane < laneCount; lane += 1) {
      let type: MapNodeType = 'skirmish';
      if (col === 0) type = 'skirmish';
      else if (col === 5) type = 'boss';
      else type = pickMiddleType(col, lane);

      const meta = NODE_TITLES[type];
      const baseX = 7 + col * 17.2;
      const x = Math.round(
        baseX + (col > 0 && col < 5 ? (rng() - 0.5) * 3.0 : 0)
      );
      const yBase =
        laneCount === 1
          ? 50
          : laneCount === 2
          ? lane === 0
            ? 30
            : 70
          : lane === 0
          ? 20
          : lane === 1
          ? 50
          : 80;
      const y = Math.round(
        yBase + (col > 0 && col < 5 ? (rng() - 0.5) * 5 : 0)
      );

      colNodes.push({
        id: `w${ward}-c${col}-l${lane}`,
        ward,
        column: col,
        lane,
        x,
        y,
        type,
        title: type === 'boss' ? wardBossTitle : meta.title,
        subtitle:
          type === 'boss'
            ? isSovereignWard
              ? `${world.shortName} Sovereign Boss · Final Clearance`
              : `Ward ${ward} Boss · Transit Gate`
            : meta.subtitle,
        nextIds: [],
        cleared: false,
      });
    }
    nodesByCol.push(colNodes);
  }

  for (let col = 0; col < nodesByCol.length - 1; col += 1) {
    const current = nodesByCol[col];
    const next = nodesByCol[col + 1];
    for (let i = 0; i < current.length; i += 1) {
      const node = current[i];
      if (next.length === 1) {
        node.nextIds.push(next[0].id);
      } else if (current.length === 1) {
        for (const target of next) node.nextIds.push(target.id);
      } else if (current.length === next.length) {
        node.nextIds.push(next[i].id);
        if (i + 1 < next.length && rng() < 0.55) node.nextIds.push(next[i + 1].id);
        if (i - 1 >= 0 && rng() < 0.45) node.nextIds.push(next[i - 1].id);
      } else {
        if (i === 0) node.nextIds.push(next[0].id);
        else if (i === current.length - 1) node.nextIds.push(next[next.length - 1].id);
        else {
          node.nextIds.push(next[0].id);
          node.nextIds.push(next[next.length - 1].id);
        }
      }
      node.nextIds = Array.from(new Set(node.nextIds));
    }
    for (const target of next) {
      const hasIncoming = current.some((c) => c.nextIds.includes(target.id));
      if (!hasIncoming) {
        current[Math.min(target.lane, current.length - 1)].nextIds.push(target.id);
      }
    }
  }

  return nodesByCol.flat();
}

export function getAccessibleNodeIds(run: RunState): string[] {
  if (!run.lastClearedNodeId) {
    const first = run.nodes.find((n) => n.column === 0);
    return first ? [first.id] : [];
  }
  const last = run.nodes.find((n) => n.id === run.lastClearedNodeId);
  if (!last) return [];
  return last.nextIds.filter((id) => {
    const target = run.nodes.find((n) => n.id === id);
    return Boolean(target && !target.cleared);
  });
}

// ============================================================================
// v5.0 3-RING ROGUELIKE FOG-OF-WAR & SCOUT FLARE ENGINE
// ============================================================================

export function computeNodeHopDistances(run: RunState): Record<string, number> {
  const distances: Record<string, number> = {};
  const nodeMap = new Map(run.nodes.map((n) => [n.id, n]));
  const queue: string[] = [];

  if (!run.lastClearedNodeId) {
    const startNodes = run.nodes.filter((n) => n.column === 0);
    for (const sn of startNodes) {
      distances[sn.id] = 1;
      queue.push(sn.id);
    }
  } else {
    for (const n of run.nodes) {
      if (n.cleared) {
        distances[n.id] = 0;
      }
    }
    distances[run.lastClearedNodeId] = 0;
    queue.push(run.lastClearedNodeId);
  }

  let head = 0;
  while (head < queue.length) {
    const curId = queue[head++];
    const curDist = distances[curId] ?? 0;
    const node = nodeMap.get(curId);
    if (!node) continue;
    for (const nextId of node.nextIds) {
      if (distances[nextId] === undefined || distances[nextId] > curDist + 1) {
        distances[nextId] = curDist + 1;
        queue.push(nextId);
      }
    }
  }

  return distances;
}

export function computeNodeFogRing(run: RunState, nodeId: string): FogRingState {
  const node = run.nodes.find((n) => n.id === nodeId);
  if (!node) return 'uncharted';
  if (
    node.cleared ||
    run.currentNodeId === node.id ||
    run.lastClearedNodeId === node.id ||
    run.revealedNodeIds.includes(node.id)
  ) {
    return 'revealed';
  }

  const distances = computeNodeHopDistances(run);
  const dist = distances[node.id];
  const visionBonus = run.extraFogVision ?? 0;
  const ring1Threshold = 1 + visionBonus;
  const ring2Threshold = 2 + visionBonus;

  if (dist !== undefined && dist <= ring1Threshold) {
    return 'revealed';
  }
  if (dist !== undefined && dist <= ring2Threshold) {
    return 'scouted';
  }
  if (node.type === 'boss') {
    return 'boss_horizon';
  }
  return 'uncharted';
}

export function computeAllFogRings(run: RunState): Record<string, FogRingState> {
  const result: Record<string, FogRingState> = {};
  for (const n of run.nodes) {
    result[n.id] = computeNodeFogRing(run, n.id);
  }
  return result;
}

export function useScoutFlare(run: RunState): RunState {
  if ((run.scoutFlares ?? 0) <= 0) return run;

  const rings = computeAllFogRings(run);
  const revealed = new Set(run.revealedNodeIds);
  // Reveal all Ring 2 ('scouted') nodes permanently; if none remain, reveal next uncharted column
  const scoutedIds = run.nodes
    .filter((n) => rings[n.id] === 'scouted')
    .map((n) => n.id);

  if (scoutedIds.length > 0) {
    for (const id of scoutedIds) revealed.add(id);
  } else {
    const unrevealedCols = run.nodes
      .filter((n) => rings[n.id] === 'uncharted' || rings[n.id] === 'boss_horizon')
      .map((n) => n.column);
    if (unrevealedCols.length === 0) return run;
    const minCol = Math.min(...unrevealedCols);
    for (const n of run.nodes) {
      if (n.column === minCol) revealed.add(n.id);
    }
  }

  return {
    ...run,
    scoutFlares: run.scoutFlares - 1,
    revealedNodeIds: Array.from(revealed),
    scoutFlareFlashTick: (run.scoutFlareFlashTick ?? 0) + 1,
  };
}

function rollHighAgiFogVision(
  save: PlayerSaveState,
  squadIds: string[],
  rng: () => number
): number {
  let maxAgi = 0;
  for (const cid of squadIds) {
    const prog = save.roster[cid];
    if (prog && prog.stats.agi > maxAgi) {
      maxAgi = prog.stats.agi;
    }
  }
  if (maxAgi >= 20) return 1;
  if (maxAgi >= 16 && rng() < 0.45) return 1;
  return 0;
}

// ============================================================================
// RUN LIFECYCLE & CENTRALIZED SEAL ADDITION
// ============================================================================

export function addWardSealToRun(
  run: RunState,
  save: PlayerSaveState,
  seal: WardSealDef
): RunState {
  const nextSeals = [...run.seals, seal];
  const unlockedIds = save.unlockedStamps.map((s) => s.id);
  const nextSquadHp = { ...run.squadHp };

  for (const cid of Object.keys(nextSquadHp)) {
    const def = COURIER_MAP[cid];
    const prog = run.draftRosterOverrides[cid] ?? save.roster[cid];
    if (!def || !prog) continue;
    const oldEntry = nextSquadHp[cid];
    const newStats = computeCourierStats(
      def,
      prog,
      unlockedIds,
      nextSeals,
      run.runStatBonusPercent
    );
    const maxHpDiff = Math.max(0, newStats.maxHp - oldEntry.maxHp);
    const nextHp =
      oldEntry.hp > 0
        ? Math.min(newStats.maxHp, oldEntry.hp + maxHpDiff)
        : 0; // STRICT KO PERSISTENCE
    nextSquadHp[cid] = {
      ...oldEntry,
      maxHp: newStats.maxHp,
      hp: nextHp,
    };
  }

  return {
    ...run,
    seals: nextSeals,
    squadHp: nextSquadHp,
  };
}

export function generateBossRushMap(worldId: WorldId): WardMapNode[] {
  const w = WORLD_MAP[worldId] ?? WORLD_MAP['world-1'];
  return [
    {
      id: 'br-1',
      ward: 1,
      column: 0,
      lane: 1,
      x: 10,
      y: 50,
      type: 'elite',
      title: 'Gate Warden Gauntlet',
      subtitle: `${w.shortName} Boss Rush · Stage 1`,
      nextIds: ['br-2'],
      cleared: false,
    },
    {
      id: 'br-2',
      ward: 2,
      column: 1,
      lane: 1,
      x: 26,
      y: 50,
      type: 'shop',
      title: 'Tactical Supply Depot',
      subtitle: 'Spend Scrip before Stage 2',
      nextIds: ['br-3'],
      cleared: false,
    },
    {
      id: 'br-3',
      ward: 2,
      column: 2,
      lane: 1,
      x: 42,
      y: 50,
      type: 'elite',
      title: 'Chancery Duelist Boss',
      subtitle: `${w.shortName} Boss Rush · Stage 2`,
      nextIds: ['br-4'],
      cleared: false,
    },
    {
      id: 'br-4',
      ward: 3,
      column: 3,
      lane: 1,
      x: 58,
      y: 50,
      type: 'sanctuary',
      title: 'Transit Field Sanctuary',
      subtitle: 'Mend, Revive & Soothe Stress',
      nextIds: ['br-5'],
      cleared: false,
    },
    {
      id: 'br-5',
      ward: 4,
      column: 4,
      lane: 1,
      x: 74,
      y: 50,
      type: 'elite',
      title: 'Bastion Commander',
      subtitle: `${w.shortName} Boss Rush · Stage 3`,
      nextIds: ['br-6'],
      cleared: false,
    },
    {
      id: 'br-6',
      ward: 5,
      column: 5,
      lane: 1,
      x: 90,
      y: 50,
      type: 'boss',
      title: `${w.shortName} Sovereign`,
      subtitle: 'Final Boss Rush Encounter · Stage 4',
      nextIds: [],
      cleared: false,
    },
  ];
}

function buildDraftRounds(rng: () => number): DraftPickRound[] {
  const pool = [...COURIERS].sort(() => rng() - 0.5);
  const r1 = pool.slice(0, 3).map((c) => c.id);
  const r2 = pool.slice(3, 6).map((c) => c.id);
  const r3 = pool.slice(6, 9).map((c) => c.id);
  return [
    { round: 1, candidateIds: r1, pickedId: null },
    { round: 2, candidateIds: r2, pickedId: null },
    { round: 3, candidateIds: r3, pickedId: null },
  ];
}

export function pickDraftCourier(
  run: RunState,
  save: PlayerSaveState,
  courierId: string,
  rng: () => number = Math.random
): RunState {
  if (run.status !== 'draft') return run;
  const activeIdx = run.draftRounds.findIndex((r) => !r.pickedId);
  if (activeIdx < 0) return run;
  const activeRound = run.draftRounds[activeIdx];
  if (!activeRound.candidateIds.includes(courierId)) return run;

  const nextRounds = run.draftRounds.map((r, idx) =>
    idx === activeIdx ? { ...r, pickedId: courierId } : r
  );
  const nextDraftedIds = [...run.draftedSquadIds, courierId];
  const nextOverrides = { ...run.draftRosterOverrides };
  const def = COURIER_MAP[courierId];
  if (def && !save.roster[courierId]) {
    const trial = createDefaultCourierProgress(def, rng);
    trial.level = 5;
    trial.secondaryTraitId = rollRandomTrait([def.innateTraitId], rng);
    nextOverrides[courierId] = trial;
  }

  const allPicked = nextRounds.every((r) => Boolean(r.pickedId));
  if (!allPicked) {
    return {
      ...run,
      draftRounds: nextRounds,
      draftedSquadIds: nextDraftedIds,
      draftRosterOverrides: nextOverrides,
    };
  }

  // Finalize Draft Scramble squad HP + grant 2 random starter Relics
  const unlockedIds = save.unlockedStamps.map((s) => s.id);
  const starterSeals = [...WARD_SEALS]
    .filter((s) => !s.isCursed)
    .sort(() => rng() - 0.5)
    .slice(0, 2);

  const squadHp: RunState['squadHp'] = {};
  for (const cid of nextDraftedIds) {
    const cDef = COURIER_MAP[cid];
    const prog = nextOverrides[cid] ?? save.roster[cid];
    if (!cDef || !prog) continue;
    const stats = computeCourierStats(cDef, prog, unlockedIds, starterSeals, 0);
    squadHp[cid] = {
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      ultGauge: 0,
      auditStress: 0,
    };
  }

  return {
    ...run,
    draftRounds: nextRounds,
    draftedSquadIds: nextDraftedIds,
    draftRosterOverrides: nextOverrides,
    seals: [...run.seals, ...starterSeals],
    squadHp,
    status: 'map',
  };
}

export function startRun(
  save: PlayerSaveState,
  hazardTier = 0,
  mode: GameMode = 'standard',
  rngArg?: () => number,
  options?: {
    worldId?: WorldId;
    activePactIds?: string[];
    activeQuestId?: string | null;
  }
): RunState {
  const today = getTodayDateStr();
  const rng =
    rngArg ??
    (mode === 'daily_contract'
      ? createSeededRng(`daily-run-${today}`)
      : Math.random);

  const requestedWorld = options?.worldId ?? save.currentWorldId ?? 'world-1';
  const worldId: WorldId = save.unlockedWorlds.includes(requestedWorld)
    ? requestedWorld
    : 'world-1';
  const activePactIds = (options?.activePactIds ?? save.selectedPactIds ?? []).slice(0, 2);
  const activeQuestId = options?.activeQuestId ?? null;

  let pactScripBonus = 0;
  for (const pid of activePactIds) {
    pactScripBonus += BORDER_PACT_MAP[pid]?.effect.startingScripBonus ?? 0;
  }

  const unlockedIds = save.unlockedStamps.map((s) => s.id);
  const stampBonus = getStampBonusSummary(unlockedIds);
  const squadHp: RunState['squadHp'] = {};

  if (mode !== 'draft_scramble') {
    for (const cid of save.activeSquad) {
      const def = COURIER_MAP[cid];
      const prog = save.roster[cid];
      if (!def || !prog) continue;
      const stats = computeCourierStats(def, prog, unlockedIds, [], 0);
      squadHp[cid] = {
        hp: stats.maxHp,
        maxHp: stats.maxHp,
        ultGauge: 0,
        auditStress: 0,
      };
    }
  }

  let activeEdict: BorderEdictDef;
  let secondaryEdict: BorderEdictDef | null = null;
  if (mode === 'daily_contract') {
    const [e1, e2] = getDailyContractEdicts(today);
    activeEdict = e1;
    secondaryEdict = e2;
  } else {
    activeEdict = BORDER_EDICTS[Math.floor(rng() * BORDER_EDICTS.length)];
  }

  const nodes =
    mode === 'boss_rush'
      ? generateBossRushMap(worldId)
      : generateProceduralWardMap(1, rng, worldId);

  const draftRounds = mode === 'draft_scramble' ? buildDraftRounds(rng) : [];
  const extraFogVision = rollHighAgiFogVision(save, save.activeSquad, rng);

  return {
    mode,
    worldId,
    activePactIds,
    activeQuestId,
    ward: 1,
    bossRushStage: 1,
    hazardTier: Math.max(0, Math.min(5, hazardTier)),
    activeEdict,
    secondaryEdict,
    nodes,
    currentNodeId: null,
    lastClearedNodeId: null,
    scoutFlares: 1 + Math.max(0, save.bonusStartingScoutFlares ?? 0),
    revealedNodeIds: [],
    extraFogVision,
    scoutFlareFlashTick: 0,
    elitesDefeatedThisRun: 0,
    encountersClearedThisRun: 0,
    anomaliesOrShrinesCleared: 0,
    sovereignBossDefeatedThisRun: false,
    draftRounds,
    draftedSquadIds: [],
    draftRosterOverrides: {},
    squadHp,
    runStatBonusPercent: 0,
    runScrip: 35 + stampBonus.startingScrip + pactScripBonus + (mode === 'boss_rush' ? 65 : 0),
    scripSpentThisRun: 0,
    shopPurchasesCount: 0,
    mintMarksEarned: 0,
    manualsEarned: 0,
    inkEarned: 0,
    xpEarnedThisRun: 0,
    aetherSpent: 0,
    enemiesDefeated: 0,
    thermalShocks: 0,
    reactionsTriggered: 0,
    relayStrikesTriggered: 0,
    biggestHitThisRun: 0,
    courierDamageTotals: {},
    mileageXpEarned: 0,
    bondXpEarned: 0,
    touchdownBannerSeen: false,
    guardsBreached: 0,
    collisionKills: 0,
    collisionHitsThisRun: 0,
    maxStressHitThisRun: false,
    virtuesAwakened: 0,
    fateSixesRolled: 0,
    customsDrafts: 0,
    bossClearedWithoutLoss: false,
    seals: [],
    consumables: [CONSUMABLES[0], CONSUMABLES[4]], // Start with Aether Phial + Warding Salve
    status: mode === 'draft_scramble' ? 'draft' : 'map',
    outcome: 'in_progress',
    combat: null,
    pendingSealChoices: [],
    lastCombatScripEarned: 0,
    lastCombatMarksEarned: 0,
    lastCombatXpEarned: 0,
    lastCombatInkEarned: 0,
    activeShop: null,
    activeAnomaly: null,
    escortEnvoyId: save.selectedEscortEnvoyId ?? null,
    consumablesUsedThisRun: 0,
    reactionsTypesThisRun: [],
    hazardOrCollisionKillsThisRun: 0,
    shieldBlockedPeakThisRun: 0,
    lowHpBossWinThisRun: false,
    doubleSixInOneCombatThisRun: false,
    synthesizedSealsCount: 0,
    newlyUnlockedStampIds: [],
    newlyUnlockedWorldId: null,
    newlyCompletedQuestIds: [],
    newlyCompletedWorldMissions: [],
  };
}

export function advanceToNextWard(
  run: RunState,
  rng: () => number = Math.random
): RunState {
  const nextWard = run.ward + 1;
  const nextSquadHp: RunState['squadHp'] = {};
  for (const [cid, st] of Object.entries(run.squadHp)) {
    nextSquadHp[cid] = {
      ...st,
      // Tighter v5.0 recovery: +15% HP (living only) & -15 Stress between Wards
      hp: st.hp > 0 ? Math.min(st.maxHp, st.hp + Math.round(st.maxHp * 0.15)) : 0,
      auditStress: Math.max(0, st.auditStress - 15),
    };
  }
  const activeEdict =
    run.mode === 'daily_contract'
      ? run.activeEdict
      : BORDER_EDICTS[Math.floor(rng() * BORDER_EDICTS.length)];
  return {
    ...run,
    ward: nextWard,
    activeEdict,
    nodes: generateProceduralWardMap(nextWard, rng, run.worldId),
    currentNodeId: null,
    lastClearedNodeId: null,
    revealedNodeIds: [],
    squadHp: nextSquadHp,
    status: 'map',
    combat: null,
  };
}

export function getWorldMissionCompletedCount(
  save: PlayerSaveState,
  worldId: WorldId
): number {
  const prog = save.worldMissionProgress?.[worldId];
  if (!prog) return 0;
  return (
    (prog.fieldReadiness ? 1 : 0) +
    (prog.tacticalMastery ? 1 : 0) +
    (prog.sovereignDefeated ? 1 : 0)
  );
}

export function isWorldVisaCleared(
  save: PlayerSaveState,
  worldId: WorldId
): boolean {
  return getWorldMissionCompletedCount(save, worldId) >= 3;
}

export function evaluateWorldClearanceMissions(
  save: PlayerSaveState,
  run: RunState,
  outcome: 'victory' | 'defeat'
): {
  save: PlayerSaveState;
  newlyCompletedWorldMissions: {
    worldId: WorldId;
    key: WorldMissionKey;
    title: string;
  }[];
  newlyUnlockedWorldId: WorldId | null;
} {
  const worldId = run.worldId;
  const prevMap = save.worldMissionProgress ?? createInitialWorldMissionProgress();
  const prev = prevMap[worldId] ?? {
    fieldReadiness: false,
    tacticalMastery: false,
    sovereignDefeated: false,
    elitesDefeated: 0,
    encountersCleared: 0,
  };

  const nextElites = prev.elitesDefeated + (run.elitesDefeatedThisRun ?? 0);
  const nextEncounters = prev.encountersCleared + (run.encountersClearedThisRun ?? 0);

  const fieldReadinessMet =
    prev.fieldReadiness || nextElites >= 1 || nextEncounters >= 4;

  let tacticalMasteryMet = prev.tacticalMastery;
  if (!tacticalMasteryMet) {
    if (worldId === 'world-1') {
      tacticalMasteryMet = run.guardsBreached >= 4 || run.collisionHitsThisRun >= 2;
    } else if (worldId === 'world-2') {
      tacticalMasteryMet =
        run.thermalShocks >= 4 || (run.anomaliesOrShrinesCleared ?? 0) >= 1;
    } else if (worldId === 'world-3') {
      tacticalMasteryMet = outcome === 'victory' && run.activePactIds.length >= 1;
    } else if (worldId === 'world-4') {
      tacticalMasteryMet = run.bossClearedWithoutLoss && !run.maxStressHitThisRun;
    }
  }

  const sovereignDefeatedMet =
    prev.sovereignDefeated ||
    Boolean(run.sovereignBossDefeatedThisRun) ||
    (outcome === 'victory' && (run.ward >= 3 || run.mode === 'boss_rush'));

  const newlyCompletedWorldMissions: {
    worldId: WorldId;
    key: WorldMissionKey;
    title: string;
  }[] = [];
  const defs = WORLD_CLEARANCE_MISSIONS[worldId];
  if (!prev.fieldReadiness && fieldReadinessMet) {
    newlyCompletedWorldMissions.push({
      worldId,
      key: 'fieldReadiness',
      title: defs[0].title,
    });
  }
  if (!prev.tacticalMastery && tacticalMasteryMet) {
    newlyCompletedWorldMissions.push({
      worldId,
      key: 'tacticalMastery',
      title: defs[1].title,
    });
  }
  if (!prev.sovereignDefeated && sovereignDefeatedMet) {
    newlyCompletedWorldMissions.push({
      worldId,
      key: 'sovereignDefeated',
      title: defs[2].title,
    });
  }

  const nextProg: WorldMissionProgress = {
    fieldReadiness: fieldReadinessMet,
    tacticalMastery: tacticalMasteryMet,
    sovereignDefeated: sovereignDefeatedMet,
    elitesDefeated: nextElites,
    encountersCleared: nextEncounters,
  };

  let nextSave: PlayerSaveState = {
    ...save,
    worldMissionProgress: {
      ...prevMap,
      [worldId]: nextProg,
    },
  };

  // STRICT v5.0 UNLOCK RULE: World N+1 unlocks ONLY when ALL 3/3 Mandatory Missions in World N are complete!
  let newlyUnlockedWorldId: WorldId | null = null;
  if (fieldReadinessMet && tacticalMasteryMet && sovereignDefeatedMet) {
    const unlock = unlockWorldProgression(nextSave, worldId);
    nextSave = unlock.save;
    newlyUnlockedWorldId = unlock.newlyUnlockedWorldId;
  }

  return {
    save: nextSave,
    newlyCompletedWorldMissions,
    newlyUnlockedWorldId,
  };
}

export function unlockWorldProgression(
  save: PlayerSaveState,
  clearedWorldId: WorldId
): { save: PlayerSaveState; newlyUnlockedWorldId: WorldId | null } {
  // Enforce strict 3/3 Mandatory World Clearance Missions before unlocking the next World
  if (!isWorldVisaCleared(save, clearedWorldId)) {
    return { save, newlyUnlockedWorldId: null };
  }
  const nextCleared = save.clearedWorlds.includes(clearedWorldId)
    ? save.clearedWorlds
    : [...save.clearedWorlds, clearedWorldId];
  const worldOrder: WorldId[] = ['world-1', 'world-2', 'world-3', 'world-4'];
  const idx = worldOrder.indexOf(clearedWorldId);
  let newlyUnlockedWorldId: WorldId | null = null;
  let nextUnlocked = [...save.unlockedWorlds];
  if (idx >= 0 && idx < worldOrder.length - 1) {
    const candidate = worldOrder[idx + 1];
    if (!nextUnlocked.includes(candidate)) {
      nextUnlocked = [...nextUnlocked, candidate];
      newlyUnlockedWorldId = candidate;
    }
  }
  return {
    save: {
      ...save,
      clearedWorlds: nextCleared,
      unlockedWorlds: nextUnlocked,
      endlessUnlocked: save.endlessUnlocked || nextCleared.length > 0,
    },
    newlyUnlockedWorldId,
  };
}

export function getRunSquadIds(run: RunState, save: PlayerSaveState): string[] {
  return run.draftedSquadIds.length > 0 ? run.draftedSquadIds : save.activeSquad;
}

export function getRunCourierProgress(
  run: RunState,
  save: PlayerSaveState,
  courierId: string
): CourierRosterProgress | undefined {
  return run.draftRosterOverrides[courierId] ?? save.roster[courierId];
}

export function getPactAggregate(pactIds: string[]): {
  marksBonusPercent: number;
  inkBonusPercent: number;
  inkBonus: number;
  enemyHpPercent: number;
  enemyAtkPercent: number;
  enemyExtraGuard: number;
} {
  let marksBonusPercent = 0;
  let inkBonus = 0;
  let enemyHpPercent = 0;
  let enemyAtkPercent = 0;
  let enemyExtraGuard = 0;
  for (const id of pactIds) {
    const p = BORDER_PACT_MAP[id];
    if (!p) continue;
    marksBonusPercent += p.marksBonusPercent;
    inkBonus += p.inkBonus;
    enemyHpPercent += p.effect.enemyHpPercent ?? 0;
    enemyAtkPercent += p.effect.enemyAtkPercent ?? 0;
    enemyExtraGuard += p.effect.enemyExtraGuard ?? 0;
  }
  return {
    marksBonusPercent,
    inkBonusPercent: inkBonus,
    inkBonus,
    enemyHpPercent,
    enemyAtkPercent,
    enemyExtraGuard,
  };
}

export function evaluateRestrictionQuests(
  save: PlayerSaveState,
  run: RunState,
  bossDefeated: boolean
): { save: PlayerSaveState; newlyCompletedQuestIds: string[] } {
  const completed = new Set(save.completedQuestIds);
  const newlyCompletedQuestIds: string[] = [];
  const squadIds =
    run.draftedSquadIds.length > 0 ? run.draftedSquadIds : save.activeSquad;

  for (const quest of RESTRICTION_QUESTS) {
    if (completed.has(quest.id)) continue;
    let passed = false;

    if (quest.conditionType === 'draft_victory') {
      passed =
        bossDefeated &&
        (run.mode === 'draft_scramble' || run.mode === 'boss_rush');
    } else if (run.worldId === quest.worldId) {
      switch (quest.conditionType) {
        case 'clear_world_boss':
          passed = bossDefeated;
          break;
        case 'zero_ko_boss':
          passed = bossDefeated && run.bossClearedWithoutLoss;
          break;
        case 'starters_only':
          passed =
            bossDefeated &&
            squadIds.length > 0 &&
            squadIds.every((id) => STARTER_COURIER_IDS.includes(id));
          break;
        case 'single_element': {
          const els = new Set(squadIds.map((id) => COURIER_MAP[id]?.element));
          passed = bossDefeated && els.size === 1;
          break;
        }
        case 'two_pacts_boss':
          passed = bossDefeated && run.activePactIds.length >= 2;
          break;
        case 'no_shop_purchases':
          passed = bossDefeated && run.shopPurchasesCount === 0;
          break;
        case 'thermal_shocks':
          passed = run.thermalShocks >= quest.targetValue;
          break;
        case 'guard_breaches':
          passed = run.guardsBreached >= quest.targetValue;
          break;
        case 'collisions':
          passed = run.collisionHitsThisRun >= quest.targetValue;
          break;
        case 'low_stress_clear':
          passed = bossDefeated && !run.maxStressHitThisRun;
          break;
        case 'boss_rush_clear':
          passed = bossDefeated && run.mode === 'boss_rush';
          break;
      }
    }

    if (passed) {
      completed.add(quest.id);
      newlyCompletedQuestIds.push(quest.id);
    }
  }

  return {
    save: {
      ...save,
      completedQuestIds: Array.from(completed),
    },
    newlyCompletedQuestIds,
  };
}

export function claimRestrictionQuest(
  save: PlayerSaveState,
  questId: string
): PlayerSaveState {
  const quest = RESTRICTION_QUEST_MAP[questId];
  if (!quest) return save;
  if (!save.completedQuestIds.includes(questId)) return save;
  if (save.claimedQuestIds.includes(questId)) return save;

  return {
    ...save,
    mintMarks: save.mintMarks + quest.rewardMarks,
    auditInk: save.auditInk + quest.rewardInk,
    fieldManuals: save.fieldManuals + quest.rewardManuals,
    vaultVouchers: save.vaultVouchers + (quest.rewardVouchers ?? 0),
    claimedQuestIds: [...save.claimedQuestIds, questId],
  };
}

// Helper to combine active + secondary Border Edicts
function getRunEdicts(run: RunState): BorderEdictDef[] {
  return [run.activeEdict, ...(run.secondaryEdict ? [run.secondaryEdict] : [])];
}

// ============================================================================
// EMBASSY SHOP, SHRINE, SANCTUARY & ANOMALY GENERATORS
// ============================================================================

export function createShopInventory(
  run: RunState,
  rng: () => number = Math.random
): ShopState {
  const ownedIds = new Set(run.seals.map((s) => s.id));
  const availableSeals = WARD_SEALS.filter((s) => !ownedIds.has(s.id));
  const shuffledSeals = [...availableSeals].sort(() => rng() - 0.5).slice(0, 3);
  const edicts = getRunEdicts(run);
  const discountCount = edicts.some((e) => e.effect.extraShopDiscount) ? 2 : 1;

  const seals = shuffledSeals.map((seal, idx) => {
    const discounted = idx < discountCount;
    return {
      seal,
      price: discounted ? Math.round(seal.shopCost * 0.72) : seal.shopCost,
      discounted,
      purchased: false,
    };
  });

  const shuffledCons = [...CONSUMABLES].sort(() => rng() - 0.5).slice(0, 3);
  const consumables = shuffledCons.map((c) => ({
    consumable: c,
    price: c.shopCost,
    purchased: false,
  }));

  return {
    seals,
    consumables,
    scoutFlareOffer: {
      price: 28,
      purchased: false,
    },
    rerollCount: 0,
    healUsed: false,
    reviveUsed: false,
    trainingUsed: false,
    stressCureUsed: false,
  };
}

export function rollSealChoices(
  existingSeals: WardSealDef[],
  count = 3,
  includeCursed = true,
  rng: () => number = Math.random
): WardSealDef[] {
  const owned = new Set(existingSeals.map((s) => s.id));
  const pool = WARD_SEALS.filter(
    (s) => !owned.has(s.id) && (includeCursed || !s.isCursed)
  );
  const source = pool.length >= count ? pool : WARD_SEALS;
  return [...source].sort(() => rng() - 0.5).slice(0, count);
}

export function pickRandomAnomaly(rng: () => number = Math.random): AnomalyEvent {
  return ANOMALY_EVENTS[Math.floor(rng() * ANOMALY_EVENTS.length)];
}

export function applyAnomalyChoice(
  run: RunState,
  save: PlayerSaveState,
  choice: AnomalyChoice,
  rng: () => number = Math.random
): { run: RunState; save: PlayerSaveState; fateRoll?: FateDieRoll; summary: string } {
  let nextRun = { ...run, squadHp: { ...run.squadHp } };
  let nextSave = { ...save };
  let fateRoll: FateDieRoll | undefined;
  let summary = choice.outcomeText;

  // Optional 1d6 Fate Die gamble inside Anomaly!
  let fateSuccess = true;
  if (choice.usesFateDie) {
    const leaderId = save.activeSquad[0];
    const leaderProg = leaderId ? save.roster[leaderId] : null;
    const lck = leaderProg?.stats.lck ?? 12;
    fateRoll = rollFateDie(lck, 1, 'Squad', 'Anomaly Check', 0, rng);
    if (fateRoll.finalValue >= 6) {
      nextRun.fateSixesRolled += 1;
      nextSave.fateSixesRolledTotal += 1;
    }
    if (fateRoll.finalValue <= 2) {
      fateSuccess = false;
      summary = `Fate Roll ${fateRoll.finalValue} (Mishap)! Aether backlash deals 15% HP & +12 Stress.`;
      for (const [cid, st] of Object.entries(nextRun.squadHp)) {
        if (st.hp > 0) {
          nextRun.squadHp[cid] = {
            ...st,
            hp: Math.max(1, st.hp - Math.round(st.maxHp * 0.15)),
            auditStress: Math.min(100, st.auditStress + 12),
          };
        }
      }
    } else if (fateRoll.finalValue >= 5) {
      summary = `Fate Roll ${fateRoll.finalValue} (Favorable)! Clean extraction + bonus +15 Run Scrip!`;
      nextRun.runScrip += 15;
    } else {
      summary = `Fate Roll ${fateRoll.finalValue}: Standard clearance achieved.`;
    }
  }

  if (fateSuccess) {
    if (choice.effect.healPercent) {
      for (const [cid, st] of Object.entries(nextRun.squadHp)) {
        if (st.hp > 0) {
          nextRun.squadHp[cid] = {
            ...st,
            hp: Math.min(
              st.maxHp,
              st.hp + Math.round(st.maxHp * (choice.effect.healPercent / 100))
            ),
          };
        }
      }
    }
    if (choice.effect.hpCostPercent) {
      for (const [cid, st] of Object.entries(nextRun.squadHp)) {
        if (st.hp > 0) {
          nextRun.squadHp[cid] = {
            ...st,
            hp: Math.max(1, st.hp - Math.round(st.maxHp * (choice.effect.hpCostPercent / 100))),
          };
        }
      }
    }
    if (choice.effect.stressDelta) {
      for (const [cid, st] of Object.entries(nextRun.squadHp)) {
        nextRun.squadHp[cid] = {
          ...st,
          auditStress: Math.max(0, Math.min(100, st.auditStress + choice.effect.stressDelta)),
        };
      }
    }
    if (choice.effect.scripDelta) {
      nextRun.runScrip = Math.max(0, nextRun.runScrip + choice.effect.scripDelta);
      if (choice.effect.scripDelta < 0) {
        nextRun.scripSpentThisRun += Math.abs(choice.effect.scripDelta);
      }
    }
    if (choice.effect.mintMarksDelta) {
      nextRun.mintMarksEarned += choice.effect.mintMarksDelta;
    }
    if (choice.effect.manualsDelta) {
      nextRun.manualsEarned += choice.effect.manualsDelta;
    }
    if (choice.effect.inkDelta) {
      nextRun.inkEarned += choice.effect.inkDelta;
    }
    if (choice.effect.grantCursedSeal) {
      const owned = new Set(nextRun.seals.map((s) => s.id));
      const cursedPool = WARD_SEALS.filter((s) => s.isCursed && !owned.has(s.id));
      const pick =
        cursedPool[Math.floor(rng() * cursedPool.length)] ??
        WARD_SEALS.find((s) => s.isCursed)!;
      if (pick) {
        nextRun = addWardSealToRun(nextRun, nextSave, pick);
        nextSave.contrabandCollectedTotal += 1;
      }
    } else if (choice.effect.grantRandomSeal) {
      const [pick] = rollSealChoices(nextRun.seals, 1, false, rng);
      if (pick) {
        nextRun = addWardSealToRun(nextRun, nextSave, pick);
      }
    }
    if (choice.effect.grantRandomConsumable && nextRun.consumables.length < 3) {
      const pick = CONSUMABLES[Math.floor(rng() * CONSUMABLES.length)];
      nextRun.consumables = [...nextRun.consumables, pick];
    }
  }

  return { run: nextRun, save: nextSave, fateRoll, summary };
}

// ============================================================================
// TACTICAL ENEMY AI & SKILL SELECTION
// ============================================================================

export function selectOptimalEnemySkill(
  enemy: CombatEnemy,
  allEnemies: CombatEnemy[],
  couriers: CombatCourier[],
  rng: () => number = Math.random
): EnemyPlannedAction {
  const livingCouriers = couriers.filter((c) => c.alive);
  const taunter = livingCouriers.find((c) => c.tauntTurns > 0);
  // Prefer Frontline or Taunter for melee/single hits
  const frontCouriers = livingCouriers.filter((c) => c.rank === 0);
  const lowestCourier = [...livingCouriers].sort((a, b) => a.hp - b.hp)[0];
  const shieldedCouriers = livingCouriers.filter((c) => c.shield > 0);

  const available = enemy.skills.filter((s) => (enemy.cooldowns[s.id] ?? 0) <= 0);
  const candidates = available.length > 0 ? available : [enemy.skills[0]];

  let bestSkill = candidates[0];
  let bestScore = -999;

  for (const sk of candidates) {
    let score = 10 + rng() * 14;

    if (sk.fleesIfUnstaggered) {
      // Mimic attempts to flee if below 70% HP or after turn 1
      score += enemy.hp < enemy.maxHp * 0.75 ? 60 : 12;
    }
    if (sk.cleanseSelf) {
      const debuffCount =
        enemy.burnStacks + enemy.bleedStacks + (enemy.frostTurns > 0 ? 2 : 0) + (enemy.weakTurns > 0 ? 2 : 0);
      score += debuffCount >= 2 ? 48 : -25;
    }
    if (sk.healSelfPercent) {
      score += enemy.hp / enemy.maxHp < 0.65 ? 45 : -20;
    }
    if (sk.shieldMultiplier && !sk.damageMultiplier) {
      score += enemy.shield === 0 ? 24 : -12;
    }
    if (sk.copiesBuffs) {
      score += shieldedCouriers.length > 0 ? 44 : 8;
    }
    if (sk.summonsArchetypeId) {
      const aliveEnemies = allEnemies.filter((e) => e.alive).length;
      score += aliveEnemies < 3 ? 44 : -30;
    }
    if (sk.shieldBreaker && shieldedCouriers.length > 0) {
      score += 32;
    }
    if (sk.appliesStressToAlly) {
      score += 22;
    }
    if (sk.icon === 'ultimate') {
      score += enemy.phase === 2 ? 52 : 24;
    }
    if (sk.target === 'all_allies' && livingCouriers.length >= 2) {
      score += 18;
    }

    if (score > bestScore) {
      bestScore = score;
      bestSkill = sk;
    }
  }

  let targetCourierId: string | undefined;
  if (bestSkill.target === 'single_ally') {
    if (taunter) {
      targetCourierId = taunter.courierId;
    } else if (bestSkill.shieldBreaker && shieldedCouriers.length > 0) {
      targetCourierId = shieldedCouriers[0].courierId;
    } else if (bestSkill.appliesMarkToAlly && livingCouriers.length > 0) {
      // Snipers target backline / lowest HP
      targetCourierId = lowestCourier?.courierId;
    } else if (frontCouriers.length > 0 && rng() < 0.55) {
      targetCourierId = frontCouriers[0].courierId;
    } else if (lowestCourier && rng() < 0.55) {
      targetCourierId = lowestCourier.courierId;
    } else if (livingCouriers.length > 0) {
      targetCourierId =
        livingCouriers[Math.floor(rng() * livingCouriers.length)].courierId;
    }
  }

  const weakMult = enemy.weakTurns > 0 ? 0.78 : 1;
  const frenzyMult =
    enemy.affixes?.includes('frenzied') && enemy.hp <= enemy.maxHp * 0.5 ? 1.25 : 1;
  const value = bestSkill.damageMultiplier
    ? Math.round(enemy.atk * bestSkill.damageMultiplier * weakMult * frenzyMult)
    : bestSkill.shieldMultiplier
    ? Math.round(enemy.atk * bestSkill.shieldMultiplier)
    : bestSkill.healSelfPercent
    ? Math.round((enemy.maxHp * bestSkill.healSelfPercent) / 100)
    : 0;

  return {
    skill: bestSkill,
    value,
    targetCourierId,
  };
}

// ============================================================================
// COMBAT ENCOUNTER FACTORY (3-RANK FORMATION + GUARD PIPS + STRICT KO PERSISTENCE)
// ============================================================================

const WORLD_DIFFICULTY_SCALE: Record<WorldId, { hp: number; atk: number }> = {
  'world-1': { hp: 1.0, atk: 1.0 },
  'world-2': { hp: 1.42, atk: 1.32 },
  'world-3': { hp: 1.95, atk: 1.68 },
  'world-4': { hp: 2.6, atk: 2.08 },
};

const ALL_ELITE_AFFIXES: EliteAffix[] = [
  'ironhide',
  'vampiric',
  'volatile',
  'aether_leech',
  'frenzied',
];

function rollEnemyAffixes(
  archetype: EnemyArchetype,
  worldId: WorldId,
  column: number,
  hazardTier: number,
  rng: () => number
): EliteAffix[] {
  let count = 0;
  if (archetype.isElite) {
    if (column >= 2 || worldId !== 'world-1') count = 1;
    if (worldId === 'world-3' || worldId === 'world-4' || hazardTier >= 2) count = 2;
  } else if (archetype.isBoss && hazardTier >= 2) {
    count = hazardTier >= 4 ? 2 : 1;
  }
  if (count <= 0) return [];
  const pool = [...ALL_ELITE_AFFIXES];
  const chosen: EliteAffix[] = [];
  for (let i = 0; i < count && pool.length > 0; i += 1) {
    const pickIdx = Math.floor(rng() * pool.length);
    chosen.push(pool.splice(pickIdx, 1)[0]);
  }
  return chosen;
}

export function getElementAdvantage(
  attacker: ElementType,
  defender: ElementType,
  isBoss = false
): { mult: number; guardBonus: number; status: ActionForecast['advantage'] } {
  if (attacker === 'Chrono') {
    if (isBoss) return { mult: 1.15, guardBonus: 0, status: 'boss_catalyst' };
    return { mult: 1.0, guardBonus: 0, status: 'neutral' };
  }
  if (
    (attacker === 'Cinder' && defender === 'Verdant') ||
    (attacker === 'Verdant' && defender === 'Frost') ||
    (attacker === 'Frost' && defender === 'Cinder')
  ) {
    return { mult: 1.25, guardBonus: 1, status: 'strong' };
  }
  if (
    (attacker === 'Cinder' && defender === 'Frost') ||
    (attacker === 'Frost' && defender === 'Verdant') ||
    (attacker === 'Verdant' && defender === 'Cinder')
  ) {
    return { mult: 0.8, guardBonus: 0, status: 'resist' };
  }
  return { mult: 1.0, guardBonus: 0, status: 'neutral' };
}

function inferEnemyElement(arch: EnemyArchetype, worldId: WorldId): ElementType {
  if (arch.element) return arch.element;
  const v = `${arch.id} ${arch.artVariant} ${arch.name}`.toLowerCase();
  if (v.includes('frost') || v.includes('cryo') || v.includes('tidal') || v.includes('coral') || v.includes('abyss') || v.includes('leviathan')) {
    return 'Frost';
  }
  if (v.includes('slag') || v.includes('cinder') || v.includes('pyro') || v.includes('magma') || v.includes('forge') || v.includes('kiln') || v.includes('ember')) {
    return 'Cinder';
  }
  if (v.includes('sylvan') || v.includes('briar') || v.includes('thorn') || v.includes('stag') || v.includes('vine') || v.includes('glass')) {
    return 'Verdant';
  }
  if (worldId === 'world-2') return 'Frost';
  if (worldId === 'world-3') return 'Cinder';
  if (worldId === 'world-4') return 'Verdant';
  // World 1 mixes elements cleanly based on weakness so triangle feels alive right away!
  if (arch.weaknesses.includes('Frost')) return 'Cinder';
  if (arch.weaknesses.includes('Cinder')) return 'Verdant';
  if (arch.weaknesses.includes('Verdant')) return 'Frost';
  return 'Chrono';
}

function spawnEnemyInstance(
  archetype: EnemyArchetype,
  ward: number,
  hazardTier: number,
  rank: number,
  options?: {
    worldId?: WorldId;
    column?: number;
    rng?: () => number;
  }
): CombatEnemy {
  const worldId = options?.worldId ?? archetype.worldId ?? 'world-1';
  const column = Math.max(0, Math.min(6, options?.column ?? 0));
  const rng = options?.rng ?? Math.random;

  // Compound Multi-Layer Difficulty Scaling (v5.0):
  // 1) World scaling (W1 1.0x -> W2 1.42/1.32 -> W3 1.95/1.68 -> W4 2.60/2.08) — NO bypass!
  const wScale = WORLD_DIFFICULTY_SCALE[worldId] ?? { hp: 1.0, atk: 1.0 };
  // 2) Intra-World Depth Scaling: +10% HP / +7% ATK per map column + +22% HP / +16% ATK per deeper Ward
  const colHpMult = 1 + column * 0.1;
  const colAtkMult = 1 + column * 0.07;
  const wardOffset = Math.max(0, ward - 1);
  const wardHpMult = 1 + wardOffset * 0.22;
  const wardAtkMult = 1 + wardOffset * 0.16;
  // 3) Hazard Tiers (H1-H5): +28% HP, +20% ATK, +1 Guard Pip at H2+
  const hazardHpMult = 1 + hazardTier * 0.28;
  const hazardAtkMult = 1 + hazardTier * 0.2;
  // 4) Endless Overstay extra escalation beyond Ward 3
  const endlessScale = ward > 3 ? 1 + (ward - 3) * 0.2 : 1;

  const totalHpMult = wScale.hp * colHpMult * wardHpMult * hazardHpMult * endlessScale;
  const totalAtkMult = wScale.atk * colAtkMult * wardAtkMult * hazardAtkMult * (ward > 3 ? 1 + (ward - 3) * 0.14 : 1);

  const maxHp = Math.round(archetype.maxHp * totalHpMult);
  const atk = Math.round(archetype.atk * totalAtkMult);
  const affixes = rollEnemyAffixes(archetype, worldId, column, hazardTier, rng);

  const hasIronhide = affixes.includes('ironhide');
  const guardPips = Math.min(
    7,
    archetype.guardPips + (hazardTier >= 2 ? 1 : 0) + (hasIronhide ? 1 : 0)
  );
  const baseShield = archetype.isBoss ? Math.round(atk * 1.25) : 0;
  const ironhideShield = hasIronhide ? Math.round(maxHp * 0.3) : 0;
  const element = inferEnemyElement(archetype, worldId);

  return {
    instanceId: uid('enemy'),
    archetypeId: archetype.id,
    name: archetype.name,
    title: archetype.title,
    isElite: Boolean(archetype.isElite),
    isBoss: Boolean(archetype.isBoss),
    element,
    artVariant: archetype.artVariant,
    rank,
    maxHp,
    hp: maxHp,
    atk,
    shield: baseShield + ironhideShield,
    maxGuardPips: guardPips,
    guardPips,
    weaknesses: [...archetype.weaknesses],
    staggeredTurns: 0,
    burnStacks: 0,
    frostTurns: 0,
    venomStacks: 0,
    rootTurns: 0,
    bleedStacks: 0,
    markedTurns: 0,
    weakTurns: 0,
    counterTurns: 0,
    affixes,
    splitsOnDeath: archetype.splitsOnDeath,
    isMimic: archetype.isMimic,
    phase: 1,
    skills: archetype.skills,
    cooldowns: {},
    plannedAction: {
      skill: archetype.skills[0],
      value: atk,
    },
    alive: true,
  };
}

function normalizeEnemyRanks(enemies: CombatEnemy[]): void {
  const living = enemies
    .filter((e) => e.alive && !e.fled)
    .sort((a, b) => a.rank - b.rank);
  living.forEach((e, idx) => {
    e.rank = idx;
  });
}

export function createCombatEncounter(
  save: PlayerSaveState,
  run: RunState,
  encounterType: 'skirmish' | 'elite' | 'boss',
  rng: () => number = Math.random
): CombatState {
  const unlockedIds = save.unlockedStamps.map((s) => s.id);
  const stampBonus = getStampBonusSummary(unlockedIds);
  const edicts = getRunEdicts(run);

  let sealStartShield = 0;
  let sealStartAether = 0;
  let cursedStartBurn = 0;
  for (const s of run.seals) {
    sealStartShield += s.effect.combatStartShield ?? 0;
    sealStartAether += s.effect.startingAether ?? 0;
    cursedStartBurn += s.effect.cursedStartBurn ?? 0;
  }

  let edictStartAether = 0;
  let edictStartBurn = 0;
  for (const e of edicts) {
    edictStartAether += e.effect.startingAetherDelta ?? 0;
    edictStartBurn += e.effect.allStartBurn ?? 0;
  }

  const world = WORLD_MAP[run.worldId] ?? WORLD_MAP['world-1'];
  const activeSquadIds =
    run.draftedSquadIds.length > 0 ? run.draftedSquadIds : save.activeSquad;

  let pactEnemyHpPct = 0;
  let pactEnemyAtkPct = 0;
  let pactExtraGuard = 0;
  let pactMaxAetherDelta = 0;
  let pactStartAetherBonus = 0;
  let pactSquadCritBonus = 0;
  let pactUltChargeBonus = 0;
  for (const pid of run.activePactIds) {
    const eff = BORDER_PACT_MAP[pid]?.effect;
    if (!eff) continue;
    pactEnemyHpPct += eff.enemyHpPercent ?? 0;
    pactEnemyAtkPct += eff.enemyAtkPercent ?? 0;
    pactExtraGuard += eff.enemyExtraGuard ?? 0;
    pactMaxAetherDelta += eff.maxAetherDelta ?? 0;
    pactStartAetherBonus += eff.startingAetherBonus ?? 0;
    pactSquadCritBonus += eff.squadCritBonus ?? 0;
    pactUltChargeBonus += eff.ultChargeBonus ?? 0;
  }

  let bonusAetherFromPassives = 0;
  let bonusUltFromPassives = 0;
  if (activeSquadIds.includes('orion-kel')) {
    const orionHp = run.squadHp['orion-kel']?.hp ?? 0;
    if (orionHp > 0) {
      bonusAetherFromPassives += 1;
      bonusUltFromPassives += 15;
    }
  }

  const couriers: CombatCourier[] = activeSquadIds.map((cid, idx) => {
    const def = COURIER_MAP[cid];
    const prog = run.draftRosterOverrides[cid] ?? save.roster[cid];
    const bondLevel = save.courierBonds?.[cid]?.level ?? 1;
    const stats = computeCourierStats(
      def,
      prog,
      unlockedIds,
      run.seals,
      run.runStatBonusPercent,
      bondLevel
    );
    const saved = run.squadHp[cid];
    const traitIds = getCourierTraitIds(def, prog);
    let traitStartShield = 0;
    let traitStartUlt = 0;
    let traitDodgeBonus = 0;
    for (const tid of traitIds) {
      traitStartShield += TRAIT_MAP[tid]?.effect.startShield ?? 0;
      traitStartUlt += TRAIT_MAP[tid]?.effect.startUltGauge ?? 0;
      traitDodgeBonus += (TRAIT_MAP[tid]?.effect.dodgeBonus ?? 0) / 100;
    }

    // STRICT KO PERSISTENCE: 0 HP stays 0 HP and alive: false!
    const rawHp = saved ? saved.hp : stats.maxHp;
    const isAlive = rawHp > 0;
    const clampedHp = isAlive ? Math.min(stats.maxHp, rawHp) : 0;

    return {
      courierId: cid,
      name: def.name,
      callsign: prog.cosmetic?.callsign || def.serialCode,
      role: def.role,
      element: def.element,
      rarity: def.rarity,
      level: prog.level,
      endorsement: prog.endorsement,
      bondLevel,
      rank: Math.min(2, idx) as 0 | 1 | 2,
      equippedTacticalIdx: prog.equippedTacticalIdx,
      equippedUltIdx: prog.equippedUltIdx,
      traitIds,
      baseStats: stats.effectiveStats,
      statGrade: prog.statGrade,
      maxHp: stats.maxHp,
      hp: clampedHp,
      atk: stats.atk,
      def: stats.def,
      dodgeChance: Math.min(0.32, stats.dodgeChance + traitDodgeBonus),
      critChance: Math.min(0.65, stats.critChance + pactSquadCritBonus),
      shield: isAlive ? stampBonus.startingShield + sealStartShield + traitStartShield : 0,
      ultGauge: isAlive
        ? Math.min(100, (saved?.ultGauge ?? 0) + bonusUltFromPassives + traitStartUlt + pactUltChargeBonus)
        : 0,
      tauntTurns: 0,
      bracedTurns: 0,
      counterTurns: 0,
      burnStacks: isAlive ? edictStartBurn + cursedStartBurn : 0,
      frostTurns: 0,
      venomStacks: 0,
      bleedStacks: 0,
      markedTurns: 0,
      stunTurns: 0,
      auditStress: saved?.auditStress ?? 0,
      stressState: 'steady',
      turretCharges: 0,
      actedThisTurn: !isAlive,
      alive: isAlive,
      borrowedSecondUsed: false,
      auditStrikeCharged: false,
      isFoil: Boolean(prog.hasFoil && prog.useFoil),
    };
  });

  // World-aware Enemy & True World Sovereign Boss Spawning (v5.0 Fix!)
  const activeNode = run.nodes.find((n) => n.id === run.currentNodeId);
  const mapColumn = activeNode?.column ?? (encounterType === 'boss' ? 5 : encounterType === 'elite' ? 2 : 0);
  const effectiveWard = ((run.ward - 1) % 5) + 1;

  const worldRegulars = ENEMY_ARCHETYPES.filter(
    (e) => e.worldId === run.worldId && !e.isElite && !e.isBoss
  );
  const classicWardRegulars = ENEMY_ARCHETYPES.filter(
    (e) => !e.worldId && e.wardTier === effectiveWard && !e.isElite && !e.isBoss && e.id !== 'slag-spark'
  );
  const wardRegulars =
    worldRegulars.length > 0 ? [...worldRegulars, ...classicWardRegulars.slice(0, 2)] : classicWardRegulars;

  const frontlinePool = wardRegulars.filter((e) => e.preferredRank === 0);
  const backlinePool = wardRegulars.filter((e) => e.preferredRank >= 1);

  const worldElite = ENEMY_ARCHETYPES.find((e) => e.worldId === run.worldId && e.isElite);
  const wardElite =
    worldElite ?? ENEMY_ARCHETYPES.find((e) => !e.worldId && e.wardTier === effectiveWard && e.isElite);

  const worldSovereignBoss = ENEMY_ARCHETYPES.find((e) => e.id === world.bossArchetypeId);
  // CRITICAL FIX: Every World Campaign's final Ward (Ward 3) or Boss Rush finale ALWAYS spawns that World's Sovereign Boss!
  const isSovereignEncounter =
    encounterType === 'boss' &&
    (run.ward >= 3 || run.ward % 3 === 0 || run.mode === 'boss_rush');
  const wardBoss =
    isSovereignEncounter && worldSovereignBoss
      ? worldSovereignBoss
      : run.worldId !== 'world-1' && worldElite
      ? {
          ...worldElite,
          isBoss: true,
          title: `${world.shortName} Ward ${run.ward} Commander`,
          maxHp: Math.round(worldElite.maxHp * 1.45),
          atk: Math.round(worldElite.atk * 1.15),
          guardPips: Math.min(6, worldElite.guardPips + 1),
        }
      : ENEMY_ARCHETYPES.find((e) => !e.worldId && e.wardTier === effectiveWard && e.isBoss) ??
        worldSovereignBoss;

  const chosenArchetypes: EnemyArchetype[] = [];
  if (encounterType === 'boss' && wardBoss) {
    chosenArchetypes.push(wardBoss);
    const escortPool = backlinePool.length > 0 ? backlinePool : wardRegulars;
    if (escortPool.length > 0) {
      chosenArchetypes.push(escortPool[Math.floor(rng() * escortPool.length)]);
    }
  } else if (encounterType === 'elite' && wardElite) {
    chosenArchetypes.push(wardElite);
    // Coordinated Elite formation: pair Elite Tank with Backline Artillery/Hexer!
    const supportPool = backlinePool.length > 0 ? backlinePool : wardRegulars;
    if (supportPool.length > 0) {
      chosenArchetypes.push(supportPool[Math.floor(rng() * supportPool.length)]);
    }
    if (run.ward >= 2 && wardRegulars.length > 0) {
      chosenArchetypes.push(wardRegulars[Math.floor(rng() * wardRegulars.length)]);
    }
  } else {
    // Coordinated Skirmish formation: Frontline Tank + Backline Artillery/Healer/Hexer!
    if (frontlinePool.length > 0) {
      chosenArchetypes.push(frontlinePool[Math.floor(rng() * frontlinePool.length)]);
    }
    if (backlinePool.length > 0) {
      chosenArchetypes.push(backlinePool[Math.floor(rng() * backlinePool.length)]);
    }
    const targetCount = run.ward >= 2 || mapColumn >= 2 || rng() < 0.55 ? 3 : 2;
    while (chosenArchetypes.length < targetCount && wardRegulars.length > 0) {
      chosenArchetypes.push(wardRegulars[Math.floor(rng() * wardRegulars.length)]);
    }
  }

  // Sort archetypes by preferredRank so frontliners spawn in Rank 0 and snipers in Back!
  chosenArchetypes.sort((a, b) => a.preferredRank - b.preferredRank);

  const enemies: CombatEnemy[] = chosenArchetypes.map((arch, idx) => {
    const inst = spawnEnemyInstance(arch, run.ward, run.hazardTier, idx, {
      worldId: run.worldId,
      column: mapColumn,
      rng,
    });
    const hpMult = 1 + pactEnemyHpPct;
    const atkMult = 1 + pactEnemyAtkPct;
    inst.maxHp = Math.round(inst.maxHp * hpMult);
    inst.hp = inst.maxHp;
    inst.atk = Math.round(inst.atk * atkMult);
    if (pactExtraGuard > 0) {
      inst.maxGuardPips += pactExtraGuard;
      inst.guardPips += pactExtraGuard;
    }
    if (edictStartBurn > 0) {
      inst.burnStacks += edictStartBurn;
    }
    return inst;
  });

  for (const enemy of enemies) {
    enemy.plannedAction = selectOptimalEnemySkill(enemy, enemies, couriers, rng);
  }

  const firstAliveCourier = couriers.find((c) => c.alive);
  const maxAether = Math.max(4, 6 + pactMaxAetherDelta);
  const startingAether = Math.max(
    1,
    Math.min(
      maxAether,
      3 + sealStartAether + bonusAetherFromPassives + edictStartAether + pactStartAetherBonus
    )
  );

  const edictLog =
    edicts.length > 0
      ? ` Border Edict: ${edicts.map((e) => e.name).join(' + ')}.`
      : '';

  const worldHazard = WORLD_RANK_HAZARDS[run.worldId] ?? WORLD_RANK_HAZARDS['world-1'];
  const hazardRank = enemies.length >= 3 ? (rng() < 0.5 ? 1 : 2) : enemies.length === 2 ? 1 : 0;
  const bossUnit = enemies.find((e) => e.isBoss);
  const banterPack = bossUnit ? BOSS_BANTER[bossUnit.archetypeId] ?? BOSS_BANTER.default : null;

  // Build Consular Escort reserve unit if a Fellow Envoy was attached
  let escort: ConsularEscortUnit | null = null;
  if (run.escortEnvoyId && Array.isArray(save.fellowEnvoys)) {
    const envoy = save.fellowEnvoys.find((e) => e.id === run.escortEnvoyId);
    const scDef = envoy ? COURIER_MAP[envoy.showcaseCourier.courierId] : undefined;
    if (envoy && scDef) {
      escort = {
        envoyId: envoy.id,
        envoyName: envoy.callsign,
        assistUsed: false,
        swappedIn: false,
        courier: {
          courierId: scDef.id,
          name: scDef.name,
          callsign: envoy.callsign,
          role: scDef.role,
          element: scDef.element,
          rarity: scDef.rarity,
          level: envoy.showcaseCourier.level,
          endorsement: envoy.showcaseCourier.endorsement,
          bondLevel: 2,
          rank: 1,
          equippedTacticalIdx: 0,
          equippedUltIdx: 0,
          traitIds: envoy.showcaseCourier.traitIds.length > 0 ? envoy.showcaseCourier.traitIds : [scDef.innateTraitId],
          baseStats: { ...scDef.statWeights },
          statGrade: envoy.showcaseCourier.statGrade,
          maxHp: envoy.showcaseCourier.maxHp,
          hp: envoy.showcaseCourier.maxHp,
          atk: envoy.showcaseCourier.atk,
          def: envoy.showcaseCourier.def,
          dodgeChance: 0.1,
          critChance: 0.16,
          shield: 12,
          ultGauge: 50,
          tauntTurns: 0,
          bracedTurns: 0,
          counterTurns: 0,
          burnStacks: 0,
          frostTurns: 0,
          venomStacks: 0,
          bleedStacks: 0,
          markedTurns: 0,
          stunTurns: 0,
          auditStress: 0,
          stressState: 'steady',
          turretCharges: 0,
          actedThisTurn: false,
          alive: true,
          borrowedSecondUsed: false,
          auditStrikeCharged: false,
        },
      };
    }
  }

  return {
    worldId: run.worldId,
    ward: run.ward,
    hazardTier: run.hazardTier,
    encounterType,
    activeEdict: run.activeEdict,
    activePactIds: [...run.activePactIds],
    hazardRank,
    hazardId: worldHazard.id,
    turn: 1,
    deliberationTick: 1,
    phase: 'player',
    aether: startingAether,
    maxAether,
    pendingAetherDrain: 0,
    temporalEchoUsedThisTurn: false,
    pendingRelay: null,
    bossBanter: bossUnit && banterPack
      ? { speaker: bossUnit.name, text: banterPack.intro, phase: 1 }
      : null,
    escort,
    shieldBlockedThisCombat: 0,
    hazardOrCollisionKillsThisCombat: 0,
    couriers,
    enemies,
    selectedCourierId: firstAliveCourier?.courierId ?? couriers[0]?.courierId ?? '',
    selectedEnemyId: enemies[0]?.instanceId ?? '',
    aetherSpentThisCombat: 0,
    thermalShocksThisCombat: 0,
    reactionsTriggeredThisCombat: 0,
    reactionsTypesThisCombat: [],
    relayStrikesThisCombat: 0,
    biggestHitThisCombat: 0,
    courierDamageDealt: {},
    guardsBreachedThisCombat: 0,
    collisionKillsThisCombat: 0,
    collisionHitsThisCombat: 0,
    virtuesThisCombat: 0,
    fateSixesThisCombat: 0,
    lastFateRoll: null,
    log: [
      {
        id: uid('log'),
        text: `${world.shortName} · Ward ${run.ward} ${encounterType.toUpperCase()} engaged!${edictLog} Hazard Tile [${worldHazard.name}] active at Enemy Rank ${hazardRank + 1}.${escort ? ` Consular Escort ${escort.courier.name} (${escort.envoyName}) standing by.` : ''}`,
        tone: 'neutral',
      },
    ],
    lastPopups: [],
    lastVfx: [],
    thermalShockBanner: null,
  };
}

// ============================================================================
// COMBAT INTERNAL HELPERS (GUARD BREACH, COLLISION, STRESS VERDICT, SLAG SPLIT)
// ============================================================================

function getEffectiveTraitBonuses(traitIds: string[]) {
  const agg = {
    burnCritBonus: 0,
    tacticalAetherRefundChance: 0,
    executeBelow40Bonus: 0,
    overhealToShieldPercent: 0,
    thermalShockBonus: 0,
    basicUltBonus: 0,
    healPotencyPercent: 0,
    bossDamageBonus: 0,
    firstTurnAtkBonus: 0,
    burnDamageBonus: 0,
    frostShieldBonus: 0,
    thornsDamage: 0,
    ultDamageBonus: 0,
    retainsShieldPercent: 0,
    guardBreakExtra: 0,
    stressResistPercent: 0,
  };
  for (const tid of traitIds) {
    const t = TRAIT_MAP[tid];
    if (!t) continue;
    agg.burnCritBonus += t.effect.burnCritBonus ?? 0;
    agg.tacticalAetherRefundChance = Math.max(
      agg.tacticalAetherRefundChance,
      t.effect.tacticalAetherRefundChance ?? 0
    );
    agg.executeBelow40Bonus += t.effect.executeBelow40Bonus ?? 0;
    agg.overhealToShieldPercent = Math.max(
      agg.overhealToShieldPercent,
      t.effect.overhealToShieldPercent ?? 0
    );
    agg.thermalShockBonus += t.effect.thermalShockBonus ?? 0;
    agg.basicUltBonus += t.effect.basicUltBonus ?? 0;
    agg.healPotencyPercent += t.effect.healPotencyPercent ?? 0;
    agg.bossDamageBonus += t.effect.bossDamageBonus ?? 0;
    agg.firstTurnAtkBonus += t.effect.firstTurnAtkBonus ?? 0;
    agg.burnDamageBonus += t.effect.burnDamageBonus ?? 0;
    agg.frostShieldBonus += t.effect.frostShieldBonus ?? 0;
    agg.thornsDamage += t.effect.thornsDamage ?? 0;
    agg.ultDamageBonus += t.effect.ultDamageBonus ?? 0;
    agg.retainsShieldPercent = Math.max(
      agg.retainsShieldPercent,
      t.effect.retainsShieldPercent ?? 0
    );
    agg.guardBreakExtra += t.effect.guardBreakExtra ?? 0;
    agg.stressResistPercent += t.effect.stressResistPercent ?? 0;
  }
  return agg;
}

function addAuditStress(
  courier: CombatCourier,
  rawAmount: number,
  run: RunState,
  popups: CombatPopup[],
  log: CombatLogEntry[],
  combat: CombatState,
  rng: () => number
) {
  if (!courier.alive || rawAmount <= 0) return;
  const edicts = getRunEdicts(run);
  const edictStressPct = edicts.reduce(
    (acc, e) => acc + (e.effect.stressGainPercent ?? 0),
    0
  );
  const traits = getEffectiveTraitBonuses(courier.traitIds);
  const resist = Math.min(
    0.65,
    (Math.max(0, courier.baseStats.res - 10) * 1.8 + traits.stressResistPercent) / 100
  );
  const finalStress = Math.max(
    1,
    Math.round(rawAmount * (1 + edictStressPct / 100) * (1 - resist))
  );
  courier.auditStress = Math.min(100, courier.auditStress + finalStress);
  popups.push({
    id: uid('pop'),
    targetId: courier.courierId,
    text: `+${finalStress} STRESS`,
    tone: 'stress',
  });

  if (courier.auditStress >= 100) {
    // Inspection Verdict Roll: 30% Diplomatic Resolve Virtue / 70% Sanctioned Affliction
    const roll = rng();
    if (roll < 0.3) {
      courier.stressState = 'virtuous';
      courier.auditStress = 35;
      courier.burnStacks = 0;
      courier.bleedStacks = 0;
      courier.frostTurns = 0;
      courier.markedTurns = 0;
      courier.ultGauge = Math.min(100, courier.ultGauge + 50);
      combat.virtuesThisCombat += 1;
      popups.push({
        id: uid('pop'),
        targetId: courier.courierId,
        text: 'DIPLOMATIC RESOLVE!',
        tone: 'passive',
      });
      log.push({
        id: uid('log'),
        text: `VERDICT · ${courier.name} awakens DIPLOMATIC RESOLVE! Cleanse + +20% ATK & +50% Ult!`,
        tone: 'combo',
      });
    } else {
      courier.stressState = 'sanctioned';
      courier.auditStress = 85;
      popups.push({
        id: uid('pop'),
        targetId: courier.courierId,
        text: 'SANCTIONED (-15% ATK)',
        tone: 'stress',
      });
      log.push({
        id: uid('log'),
        text: `VERDICT · ${courier.name} is SANCTIONED under Audit Stress (-15% ATK)!`,
        tone: 'enemy',
      });
    }
  }
}

function stripEnemyGuard(
  enemy: CombatEnemy,
  pipsToRemove: number,
  combat: CombatState,
  popups: CombatPopup[],
  vfx: CombatVfxEvent[],
  log: CombatLogEntry[]
) {
  if (!enemy.alive || enemy.staggeredTurns > 0 || pipsToRemove <= 0) return;
  enemy.guardPips = Math.max(0, enemy.guardPips - pipsToRemove);
  if (enemy.guardPips <= 0) {
    enemy.staggeredTurns = 1;
    combat.guardsBreachedThisCombat += 1;
    popups.push({
      id: uid('pop'),
      targetId: enemy.instanceId,
      text: 'BREACHED! (STAGGERED)',
      tone: 'stagger',
    });
    vfx.push({
      id: uid('vfx'),
      vfxType: 'guard_breach',
      targetIds: [enemy.instanceId],
      calloutTitle: 'CLEARANCE BREACHED',
      calloutActor: enemy.name,
    });
    log.push({
      id: uid('log'),
      text: `GUARD BREACHED! ${enemy.name} is STAGGERED (cancels planned action, +35% damage taken)!`,
      tone: 'combo',
    });

    // Nadia Sterling passive: Seizure Warrant (-15 Stress & +1 Aether on any Guard Breach!)
    const nadia = combat.couriers.find((c) => c.alive && c.courierId === 'nadia-sterling');
    if (nadia) {
      combat.aether = Math.min(combat.maxAether, combat.aether + 1);
      for (const ally of combat.couriers) {
        if (ally.alive) {
          ally.auditStress = Math.max(0, ally.auditStress - 15);
        }
      }
      popups.push({
        id: uid('pop'),
        targetId: nadia.courierId,
        text: 'SEIZURE +1 AE / -15 STR',
        tone: 'passive',
      });
    }
  }
}

function handleEnemyDeathTriggers(
  enemy: CombatEnemy,
  killerCourier: CombatCourier | null,
  combat: CombatState,
  popups: CombatPopup[],
  log: CombatLogEntry[],
  rng: () => number
) {
  // Lyra Flashpoint Index: spread 2 Burn on Burning enemy death
  if (enemy.burnStacks > 0) {
    const lyra = combat.couriers.find((c) => c.alive && c.courierId === 'lyra-ash');
    if (lyra) {
      for (const other of combat.enemies) {
        if (other.alive) other.burnStacks += 2;
      }
      log.push({
        id: uid('log'),
        text: `Flashpoint Index: ${lyra.name} spreads 2 Burn across remaining foes!`,
        tone: 'combo',
      });
    }
  }

  // Corvus Hale Audit Strike
  if (killerCourier && killerCourier.courierId === 'corvus-hale') {
    killerCourier.auditStrikeCharged = true;
    combat.aether = Math.min(combat.maxAether, combat.aether + 1);
    popups.push({
      id: uid('pop'),
      targetId: killerCourier.courierId,
      text: 'AUDIT STRIKE! +1 AE',
      tone: 'passive',
    });
  }

  // v5.0 Volatile Elite Affix: AoE Burn explosion on death!
  if (enemy.affixes?.includes('volatile')) {
    const burstDmg = Math.max(8, Math.round(enemy.atk * 0.55));
    const livingCouriers = combat.couriers.filter((c) => c.alive);
    for (const c of livingCouriers) {
      let rem = burstDmg;
      if (c.shield > 0) {
        const abs = Math.min(c.shield, rem);
        c.shield -= abs;
        rem -= abs;
      }
      if (rem > 0) {
        c.hp = Math.max(1, c.hp - rem);
      }
      c.burnStacks += 2;
      popups.push({
        id: uid('pop'),
        targetId: c.courierId,
        text: `VOLATILE -${burstDmg} +2 BURN`,
        tone: 'burn',
      });
    }
    log.push({
      id: uid('log'),
      text: `VOLATILE AFFIX · ${enemy.name} detonates on death, searing the squad with +2 Burn!`,
      tone: 'enemy',
    });
  }

  // Splitting Slag-Ooze spawns up to 2 Fractured Slaglings!
  if (enemy.splitsOnDeath) {
    const sparkArch = ENEMY_ARCHETYPES.find((a) => a.id === 'slag-spark');
    const aliveCount = combat.enemies.filter((e) => e.alive).length;
    if (sparkArch && aliveCount < 4) {
      const spawnCount = Math.min(2, 4 - aliveCount);
      for (let i = 0; i < spawnCount; i += 1) {
        const spark = spawnEnemyInstance(
          sparkArch,
          combat.ward,
          combat.hazardTier,
          aliveCount + i,
          { worldId: combat.worldId, column: 1, rng }
        );
        spark.plannedAction = selectOptimalEnemySkill(
          spark,
          combat.enemies,
          combat.couriers,
          rng
        );
        combat.enemies.push(spark);
      }
      log.push({
        id: uid('log'),
        text: `${enemy.name} splits into ${spawnCount} Fractured Slaglings!`,
        tone: 'enemy',
      });
    }
  }

  normalizeEnemyRanks(combat.enemies);
}

// ============================================================================
// PLAYER ACTION EXECUTION (3-RANK, PUSH/PULL COLLISION, FATE DIE, GUARD BREAK)
// ============================================================================

export function executeCourierAction(
  combat: CombatState,
  run: RunState,
  courierId: string,
  actionType: 'basic' | 'tactical' | 'ultimate',
  targetEnemyId?: string,
  rng: () => number = Math.random
): CombatState {
  if (combat.phase !== 'player') return combat;

  const next: CombatState = {
    ...combat,
    couriers: combat.couriers.map((c) => ({ ...c })),
    enemies: combat.enemies.map((e) => ({
      ...e,
      cooldowns: { ...e.cooldowns },
      weaknesses: [...e.weaknesses],
    })),
    log: [...combat.log],
    lastPopups: [],
    lastVfx: [],
    thermalShockBanner: null,
  };

  const courier = next.couriers.find((c) => c.courierId === courierId);
  if (!courier || !courier.alive || courier.actedThisTurn || courier.stunTurns > 0) {
    return combat;
  }

  const def = COURIER_MAP[courierId];
  const ability: AbilityDef =
    actionType === 'basic'
      ? def.basic
      : actionType === 'tactical'
      ? def.tacticals[courier.equippedTacticalIdx]
      : def.ultimates[courier.equippedUltIdx];

  if (actionType === 'ultimate' && courier.ultGauge < 100) return combat;
  if (actionType !== 'ultimate' && next.aether < ability.aetherCost) return combat;

  const traits = getEffectiveTraitBonuses(courier.traitIds);
  const edicts = getRunEdicts(run);

  let sealBurnPct = 0;
  let sealThermalPct = 0;
  let sealHealPct = 0;
  let sealUltBonus = 0;
  let sealGuardBreak = 0;
  let hasCursedCoin = false;
  for (const s of run.seals) {
    sealBurnPct += s.effect.burnDamagePercent ?? 0;
    sealThermalPct += s.effect.thermalShockPercent ?? 0;
    if (courier.role === 'Warden') sealHealPct += s.effect.healBoostPercent ?? 0;
    sealUltBonus += s.effect.ultGainBonus ?? 0;
    sealGuardBreak += s.effect.guardBreakBonus ?? 0;
    if (s.effect.cursedCoinFlip) hasCursedCoin = true;
  }

  const edictCritBonus = edicts.reduce((acc, e) => acc + (e.effect.squadCritBonus ?? 0), 0) / 100;
  const edictFrostBreak = edicts.reduce((acc, e) => acc + (e.effect.frostExtraGuardBreak ?? 0), 0);
  const edictCollisionBonus = edicts.reduce((acc, e) => acc + (e.effect.collisionBonusPercent ?? 0), 0);

  // Spend Aether or Ultimate gauge
  if (actionType === 'ultimate') {
    courier.ultGauge = 0;
  } else {
    next.aether -= ability.aetherCost;
    next.aetherSpentThisCombat += ability.aetherCost;
    if (
      actionType === 'tactical' &&
      traits.tacticalAetherRefundChance > 0 &&
      rng() < traits.tacticalAetherRefundChance
    ) {
      next.aether = Math.min(next.maxAether, next.aether + 1);
      next.lastPopups.push({
        id: uid('pop'),
        targetId: courier.courierId,
        text: 'CHRONO REFUND +1 AE',
        tone: 'aether',
      });
    }
  }

  // Ronan Vane HP sacrifice cost
  if (ability.hpCostPercent && courier.hp > 1) {
    const cost = Math.min(
      courier.hp - 1,
      Math.max(1, Math.round((courier.maxHp * ability.hpCostPercent) / 100))
    );
    courier.hp -= cost;
    next.lastPopups.push({
      id: uid('pop'),
      targetId: courier.courierId,
      text: `-${cost} TITHE`,
      tone: 'bleed',
    });
  }

  // Resolve target enemies + 3-RANK MELEE FRONTLINE BLOCKING
  const livingEnemies = next.enemies
    .filter((e) => e.alive && !e.fled)
    .sort((a, b) => a.rank - b.rank);
  const requestedTarget =
    livingEnemies.find((e) => e.instanceId === (targetEnemyId ?? next.selectedEnemyId)) ??
    livingEnemies[0];

  let resolvedSingleTarget = requestedTarget;
  if (
    ability.target === 'single_enemy' &&
    ability.rangeType === 'melee' &&
    resolvedSingleTarget &&
    resolvedSingleTarget.rank > 0 &&
    livingEnemies[0] &&
    livingEnemies[0].rank === 0
  ) {
    // Frontline blocks melee strikes targeting Backline
    resolvedSingleTarget = livingEnemies[0];
    next.log.push({
      id: uid('log'),
      text: `Frontline Intercept: ${livingEnemies[0].name} blocks melee strike on backline!`,
      tone: 'neutral',
    });
  }

  const targets: CombatEnemy[] =
    ability.target === 'all_enemies'
      ? livingEnemies
      : ability.target === 'single_enemy' && resolvedSingleTarget
      ? [resolvedSingleTarget]
      : [];

  // VFX event
  const vfxTargets =
    targets.length > 0
      ? targets.map((t) => t.instanceId)
      : next.couriers.filter((c) => c.alive).map((c) => c.courierId);

  next.lastVfx.push({
    id: uid('vfx'),
    vfxType: ability.vfxType,
    sourceId: courier.courierId,
    targetIds: vfxTargets,
    element: courier.element,
    isUltimate: actionType === 'ultimate',
    calloutTitle: ability.name,
    calloutActor: courier.name,
  });

  // Fate Die roll if ability usesFateDie (Felix Sterling!)
  let fateMult = 1.0;
  let fateAutoCrit = false;
  if (ability.usesFateDie) {
    const fBonus = courier.courierId === 'felix-sterling' ? 1 : 0;
    const roll = rollFateDie(
      courier.baseStats.lck,
      ability.fateDiceCount ?? 1,
      courier.name,
      ability.name,
      fBonus,
      rng
    );
    next.lastFateRoll = roll;
    if (roll.finalValue >= 6) {
      next.fateSixesThisCombat += 1;
      fateMult = 1.45;
      fateAutoCrit = true;
      if (courier.courierId === 'felix-sterling') {
        next.aether = Math.min(next.maxAether, next.aether + 1);
      }
      next.lastPopups.push({
        id: uid('pop'),
        targetId: courier.courierId,
        text: `FATE 6! JACKPOT`,
        tone: 'crit',
      });
    } else if (roll.finalValue >= 4) {
      fateMult = 1.15;
    } else if (roll.finalValue <= 2) {
      fateMult = 0.85;
    }
  }

  // Cursed Weighted Brass Coin 50/50 gamble on offensive abilities
  let cursedCoinMult = 1.0;
  if (hasCursedCoin && ability.damageMultiplier) {
    if (rng() < 0.5) {
      cursedCoinMult = 1.5;
      next.lastPopups.push({
        id: uid('pop'),
        targetId: courier.courierId,
        text: 'COIN HEADS +50% DMG!',
        tone: 'crit',
      });
    } else {
      addAuditStress(courier, 10, run, next.lastPopups, next.log, next, rng);
    }
  }

  // Allied Swap Formation if ability.swapAlly
  if (ability.swapAlly) {
    const frontAlly = next.couriers.find((c) => c.alive && c.rank === 0 && c.courierId !== courier.courierId);
    if (frontAlly && courier.rank !== 0) {
      const oldRank = courier.rank;
      courier.rank = 0;
      frontAlly.rank = oldRank;
      next.log.push({
        id: uid('log'),
        text: `${courier.name} swaps into Rank 1 Frontline!`,
        tone: 'ally',
      });
    }
  }

  // Mina Cogwell Clockwork Turret deploy
  if (ability.deployTurret) {
    courier.turretCharges = Math.min(8, courier.turretCharges + ability.deployTurret);
    next.lastPopups.push({
      id: uid('pop'),
      targetId: courier.courierId,
      text: `TURRET +${ability.deployTurret}`,
      tone: 'passive',
    });
  }

  // Apply Damage + Debuffs + Guard Break + Push/Pull Collision
  if (ability.damageMultiplier && targets.length > 0) {
    const firstTurnMult = next.turn === 1 ? 1 + traits.firstTurnAtkBonus / 100 : 1;
    const ultMult = actionType === 'ultimate' ? 1 + traits.ultDamageBonus / 100 : 1;
    const auditStrikeMult = courier.auditStrikeCharged ? 1.35 : 1;
    const frostPenalty = courier.frostTurns > 0 ? 0.85 : 1.0;
    const stressMult =
      courier.stressState === 'virtuous'
        ? 1.2
        : courier.stressState === 'sanctioned'
        ? 0.85
        : 1.0;
    const missingHpBonus =
      courier.courierId === 'ronan-vane'
        ? 1 + ((courier.maxHp - courier.hp) / Math.max(1, courier.maxHp)) * 0.4
        : 1.0;

    if (courier.auditStrikeCharged) courier.auditStrikeCharged = false;

    for (const enemy of targets) {
      if (!enemy.alive) continue;

      // Nadia Sterling Shield Steal!
      if (ability.stealShield && enemy.shield > 0) {
        const stolen = enemy.shield;
        enemy.shield = 0;
        const perAlly = Math.max(6, Math.round(stolen / Math.max(1, next.couriers.filter((c) => c.alive).length)));
        for (const ally of next.couriers) {
          if (ally.alive) ally.shield += perAlly;
        }
        next.lastPopups.push({
          id: uid('pop'),
          targetId: enemy.instanceId,
          text: `STOLE ${stolen} SHD!`,
          tone: 'shield',
        });
      }

      let mult =
        ability.damageMultiplier *
        firstTurnMult *
        ultMult *
        auditStrikeMult *
        frostPenalty *
        stressMult *
        missingHpBonus *
        fateMult *
        cursedCoinMult;

      // 3-Rank Positional Modifiers: Frontline takes +10% melee damage
      if (ability.rangeType === 'melee' && enemy.rank === 0) {
        mult *= 1.1;
      }
      // Breached (Staggered) enemies take +35% damage!
      if (enemy.staggeredTurns > 0) {
        mult *= 1.35;
      }
      // Marked enemies take +25% damage
      if (enemy.markedTurns > 0) {
        mult *= 1.25;
      }
      if (enemy.burnStacks > 0 && traits.burnCritBonus > 0) {
        mult *= 1 + traits.burnCritBonus / 100;
      }
      if (enemy.hp / enemy.maxHp < 0.4 && traits.executeBelow40Bonus > 0) {
        mult *= 1 + traits.executeBelow40Bonus / 100;
      }
      if ((enemy.isElite || enemy.isBoss) && traits.bossDamageBonus > 0) {
        mult *= 1 + traits.bossDamageBonus / 100;
      }
      if (courier.courierId === 'doran-flint' && enemy.shield > 0) {
        mult *= 1.2;
      }
      if (courier.courierId === 'mira-solis' && enemy.frostTurns > 0) {
        mult *= 1.25;
      }

      // Critical Hit check (Backline +10% crit on ranged/arcane; Sable auto-crit vs Marked!)
      const backlineCrit =
        courier.rank === 2 && (ability.rangeType === 'ranged' || ability.rangeType === 'arcane')
          ? 0.1
          : 0;
      const sableAutoCrit = courier.courierId === 'sable-vance' && enemy.markedTurns > 0;
      const isCrit =
        fateAutoCrit ||
        sableAutoCrit ||
        rng() < courier.critChance + edictCritBonus + backlineCrit;
      if (isCrit) {
        const briarCritMult = courier.courierId === 'briar-vane' ? 1.58 : 1.4;
        mult *= sableAutoCrit ? 1.55 : briarCritMult;
      }

      // 4-Element Advantage (Cinder > Verdant > Frost > Cinder; Chrono Catalyst +15% vs Bosses)
      const elemAdv = getElementAdvantage(courier.element, enemy.element, enemy.isBoss);
      mult *= elemAdv.mult;

      const rawDmg = Math.max(1, Math.round(courier.atk * mult));
      next.biggestHitThisCombat = Math.max(next.biggestHitThisCombat, rawDmg);
      next.courierDamageDealt[courier.courierId] =
        (next.courierDamageDealt[courier.courierId] ?? 0) + rawDmg;

      if (ability.shieldBreaker && enemy.shield > 0) {
        const broken = enemy.shield;
        enemy.shield = 0;
        next.lastPopups.push({
          id: uid('pop'),
          targetId: enemy.instanceId,
          text: `SHIELD BREAK (-${broken})`,
          tone: 'debuff',
        });
      }

      let remaining = rawDmg;
      if (enemy.shield > 0) {
        const absorbed = Math.min(enemy.shield, remaining);
        enemy.shield -= absorbed;
        remaining -= absorbed;
      }
      enemy.hp = Math.max(0, enemy.hp - remaining);

      const advSuffix = elemAdv.status === 'strong' ? ' STRONG!' : elemAdv.status === 'resist' ? ' (RESIST)' : '';
      next.lastPopups.push({
        id: uid('pop'),
        targetId: enemy.instanceId,
        text: isCrit ? `CRIT -${rawDmg}!` : `-${rawDmg}${advSuffix}`,
        tone: isCrit ? 'crit' : 'damage',
      });

      // Guard Pip stripping via Weakness, Element Advantage, & guardBreakBonus
      let pipsToStrip = (ability.guardBreakBonus ?? 0) + elemAdv.guardBonus;
      const hitElementWeakness = enemy.weaknesses.includes(courier.element as WeaknessType);
      if (hitElementWeakness) {
        pipsToStrip += 1 + traits.guardBreakExtra + sealGuardBreak;
        if (courier.element === 'Frost' && edictFrostBreak > 0) {
          pipsToStrip += edictFrostBreak;
        }
      }

      const prevGuardBreaches = next.guardsBreachedThisCombat;
      let triggeredReactionThisHit: ElementalReactionId | null = null;
      const bondReactionMult = courier.bondLevel >= 5 ? 1.15 : 1.0;

      // Debuffs (Venom, Root, Burn, Bleed, Mark, Weak)
      if (ability.appliesVenom && enemy.hp > 0) {
        enemy.venomStacks += ability.appliesVenom;
        next.lastPopups.push({
          id: uid('pop'),
          targetId: enemy.instanceId,
          text: `+${ability.appliesVenom} VENOM`,
          tone: 'venom',
        });
      }
      if (ability.appliesRoot && enemy.hp > 0) {
        enemy.rootTurns = Math.max(enemy.rootTurns, ability.appliesRoot);
        next.lastPopups.push({
          id: uid('pop'),
          targetId: enemy.instanceId,
          text: `ROOT ${ability.appliesRoot}T`,
          tone: 'venom',
        });
      }
      if (ability.appliesBleed && enemy.hp > 0) {
        enemy.bleedStacks += ability.appliesBleed;
        next.lastPopups.push({
          id: uid('pop'),
          targetId: enemy.instanceId,
          text: `+${ability.appliesBleed} BLEED`,
          tone: 'bleed',
        });
      }
      if (ability.appliesMark && enemy.hp > 0) {
        enemy.markedTurns = Math.max(enemy.markedTurns, ability.appliesMark);
        next.lastPopups.push({
          id: uid('pop'),
          targetId: enemy.instanceId,
          text: 'MARKED',
          tone: 'debuff',
        });
      }
      if (ability.appliesWeak && enemy.hp > 0) {
        enemy.weakTurns = Math.max(enemy.weakTurns, ability.appliesWeak);
      }

      // === 4 ELEMENTAL REACTIONS ===
      // 1) WILDFIRE DETONATION (Cinder hitting Venom -> AoE Cinder explosion!)
      if (courier.element === 'Cinder' && enemy.venomStacks > 0 && enemy.hp > 0) {
        const stacks = enemy.venomStacks;
        enemy.venomStacks = 0;
        const wildfireDmg = Math.round((28 + stacks * 12 + courier.atk * 0.45) * bondReactionMult);
        const splashTargets = next.enemies.filter((e) => e.alive && !e.fled);
        for (const st of splashTargets) {
          st.hp = Math.max(0, st.hp - wildfireDmg);
          st.burnStacks += 1;
          next.lastPopups.push({
            id: uid('pop'),
            targetId: st.instanceId,
            text: `WILDFIRE -${wildfireDmg}!`,
            tone: 'burn',
          });
          if (st.hp <= 0 && st.instanceId !== enemy.instanceId) {
            st.alive = false;
            handleEnemyDeathTriggers(st, courier, next, next.lastPopups, next.log, rng);
          }
        }
        triggeredReactionThisHit = 'wildfire_detonation';
        next.reactionsTriggeredThisCombat += 1;
        if (!next.reactionsTypesThisCombat.includes('wildfire_detonation')) {
          next.reactionsTypesThisCombat.push('wildfire_detonation');
        }
        next.thermalShockBanner = `WILDFIRE DETONATION! ${wildfireDmg} AoE CINDER`;
        next.lastVfx.push({
          id: uid('vfx'),
          vfxType: 'wildfire_detonation',
          sourceId: courier.courierId,
          targetIds: splashTargets.map((s) => s.instanceId),
          calloutTitle: 'WILDFIRE DETONATION',
          calloutActor: courier.name,
        });
        next.log.push({
          id: uid('log'),
          text: `WILDFIRE DETONATION! ${courier.name} ignited ${stacks} Venom on ${enemy.name} for ${wildfireDmg} AoE damage!`,
          tone: 'combo',
        });
      }

      // 2) PERMAFROST ROOT (Verdant hitting Frost -> bonus damage + 2t Root + -1 Guard!)
      if (courier.element === 'Verdant' && enemy.frostTurns > 0 && enemy.hp > 0) {
        const rootDmg = Math.round((24 + courier.atk * 0.48) * bondReactionMult);
        enemy.hp = Math.max(0, enemy.hp - rootDmg);
        enemy.rootTurns = Math.max(enemy.rootTurns, 2);
        pipsToStrip += 1;
        triggeredReactionThisHit = 'permafrost_root';
        next.reactionsTriggeredThisCombat += 1;
        if (!next.reactionsTypesThisCombat.includes('permafrost_root')) {
          next.reactionsTypesThisCombat.push('permafrost_root');
        }
        next.thermalShockBanner = `PERMAFROST ROOT! ${rootDmg} DMG + ROOT 2T`;
        next.lastPopups.push({
          id: uid('pop'),
          targetId: enemy.instanceId,
          text: `PERMAFROST -${rootDmg} · ROOT!`,
          tone: 'venom',
        });
        next.lastVfx.push({
          id: uid('vfx'),
          vfxType: 'permafrost_root',
          sourceId: courier.courierId,
          targetIds: [enemy.instanceId],
          calloutTitle: 'PERMAFROST ROOT',
          calloutActor: courier.name,
        });
        next.log.push({
          id: uid('log'),
          text: `PERMAFROST ROOT! ${courier.name} froze thorns around ${enemy.name} for ${rootDmg} damage, 2t Root & -1 Guard!`,
          tone: 'combo',
        });
      }

      // 3) TEMPORAL ECHO (Chrono hitting enemy with Burn / Frost / Venom -> 65% instant echo + +15% Ult + +1 Aether once/turn!)
      if (
        courier.element === 'Chrono' &&
        (enemy.burnStacks > 0 || enemy.frostTurns > 0 || enemy.venomStacks > 0) &&
        enemy.hp > 0
      ) {
        const echoPower = Math.round(
          (Math.max(18, enemy.burnStacks * 9 + enemy.venomStacks * 8 + (enemy.frostTurns > 0 ? 20 : 0)) +
            courier.atk * 0.35) *
            0.65 *
            bondReactionMult
        );
        enemy.hp = Math.max(0, enemy.hp - echoPower);
        courier.ultGauge = Math.min(100, courier.ultGauge + 15);
        let aetherMsg = '';
        if (!next.temporalEchoUsedThisTurn) {
          next.temporalEchoUsedThisTurn = true;
          next.aether = Math.min(next.maxAether, next.aether + 1);
          aetherMsg = ' +1 AE';
        }
        triggeredReactionThisHit = 'temporal_echo';
        next.reactionsTriggeredThisCombat += 1;
        if (!next.reactionsTypesThisCombat.includes('temporal_echo')) {
          next.reactionsTypesThisCombat.push('temporal_echo');
        }
        next.thermalShockBanner = `TEMPORAL ECHO! ${echoPower} DMG · +15% ULT${aetherMsg}`;
        next.lastPopups.push({
          id: uid('pop'),
          targetId: enemy.instanceId,
          text: `ECHO -${echoPower}${aetherMsg}`,
          tone: 'aether',
        });
        next.lastVfx.push({
          id: uid('vfx'),
          vfxType: 'temporal_echo',
          sourceId: courier.courierId,
          targetIds: [enemy.instanceId],
          calloutTitle: 'TEMPORAL ECHO',
          calloutActor: courier.name,
        });
        next.log.push({
          id: uid('log'),
          text: `TEMPORAL ECHO! ${courier.name} echoed active statuses on ${enemy.name} for ${echoPower} damage (+15% Ult${aetherMsg})!`,
          tone: 'combo',
        });
      }

      // 4) THERMAL SHOCK (Frost skill or Frost Courier hitting Burn, OR Cinder hitting Frost)
      if (
        ((ability.appliesFrost || courier.element === 'Frost') && enemy.burnStacks > 0 && enemy.hp > 0) ||
        (ability.appliesBurn && enemy.frostTurns > 0 && enemy.hp > 0)
      ) {
        const vesperBonus = courier.courierId === 'vesper-norde' ? 35 : 0;
        const arcBonus = Math.max(0, courier.baseStats.arc - 12) * 3;
        const shockMult =
          (1 + (sealThermalPct + traits.thermalShockBonus + vesperBonus + arcBonus) / 100) *
          bondReactionMult;
        const shockDmg = Math.round(
          (32 + Math.max(1, enemy.burnStacks) * 14 + courier.atk * 0.5) * shockMult
        );
        enemy.burnStacks = 0;
        enemy.frostTurns = Math.max(ability.appliesFrost ?? 0, 1);
        enemy.hp = Math.max(0, enemy.hp - shockDmg);
        next.thermalShocksThisCombat += 1;
        triggeredReactionThisHit = 'thermal_shock';
        next.reactionsTriggeredThisCombat += 1;
        if (!next.reactionsTypesThisCombat.includes('thermal_shock')) {
          next.reactionsTypesThisCombat.push('thermal_shock');
        }
        next.thermalShockBanner = `THERMAL SHOCK! ${shockDmg} SHATTER DMG`;
        pipsToStrip += 1;
        if (courier.courierId === 'vesper-norde') {
          courier.ultGauge = Math.min(100, courier.ultGauge + 15);
        }
        next.lastPopups.push({
          id: uid('pop'),
          targetId: enemy.instanceId,
          text: `SHOCK -${shockDmg}!`,
          tone: 'thermal',
        });
        next.lastVfx.push({
          id: uid('vfx'),
          vfxType: 'thermal_shock',
          sourceId: courier.courierId,
          targetIds: [enemy.instanceId],
          calloutTitle: 'THERMAL SHOCK',
          calloutActor: courier.name,
        });
        next.log.push({
          id: uid('log'),
          text: `THERMAL SHOCK! ${courier.name} detonated Burn + Frost on ${enemy.name} for ${shockDmg} damage!`,
          tone: 'combo',
        });
      } else {
        if (ability.appliesBurn && enemy.hp > 0) {
          enemy.burnStacks += ability.appliesBurn;
          next.lastPopups.push({
            id: uid('pop'),
            targetId: enemy.instanceId,
            text: `+${ability.appliesBurn} BURN`,
            tone: 'burn',
          });
        }
        if (ability.appliesFrost && enemy.hp > 0) {
          enemy.frostTurns = Math.max(enemy.frostTurns, ability.appliesFrost);
          next.lastPopups.push({
            id: uid('pop'),
            targetId: enemy.instanceId,
            text: 'FROST',
            tone: 'debuff',
          });
        }
      }

      // Helper to trigger World Battlefield Rank Hazard when an enemy is displaced onto next.hazardRank!
      const triggerRankHazard = (victim: CombatEnemy) => {
        if (!victim.alive || victim.hp <= 0 || victim.rank !== next.hazardRank) return;
        const haz = WORLD_RANK_HAZARDS[next.worldId] ?? WORLD_RANK_HAZARDS['world-1'];
        victim.hp = Math.max(0, victim.hp - haz.bonusDamage);
        if (haz.appliesFrost) victim.frostTurns = Math.max(victim.frostTurns, haz.appliesFrost);
        if (haz.appliesBurn) victim.burnStacks += haz.appliesBurn;
        if (haz.appliesVenom) victim.venomStacks += haz.appliesVenom;
        if (haz.extraGuardBreak && victim.hp > 0) {
          stripEnemyGuard(victim, haz.extraGuardBreak, next, next.lastPopups, next.lastVfx, next.log);
        }
        next.lastPopups.push({
          id: uid('pop'),
          targetId: victim.instanceId,
          text: `${haz.shortTag} -${haz.bonusDamage}!`,
          tone: 'stagger',
        });
        next.log.push({
          id: uid('log'),
          text: `HAZARD TRIGGERED! ${victim.name} was forced onto ${haz.name} for ${haz.bonusDamage} damage!`,
          tone: 'combo',
        });
        if (victim.hp <= 0) {
          victim.alive = false;
          next.hazardOrCollisionKillsThisCombat = (next.hazardOrCollisionKillsThisCombat ?? 0) + 1;
          handleEnemyDeathTriggers(victim, courier, next, next.lastPopups, next.log, rng);
        }
      };

      // PUSH / PULL DISPLACEMENT, COLLISION DAMAGE & WORLD RANK HAZARDS!
      const shiftDelta = ability.pushEnemy
        ? ability.pushEnemy
        : ability.pullEnemy
        ? -ability.pullEnemy
        : 0;
      if (shiftDelta !== 0 && enemy.hp > 0) {
        if (enemy.rootTurns > 0) {
          next.lastPopups.push({
            id: uid('pop'),
            targetId: enemy.instanceId,
            text: 'ROOTED (NO SHIFT)',
            tone: 'venom',
          });
        } else {
          const hitDispWeakness = enemy.weaknesses.includes('Displacement');
          if (hitDispWeakness) pipsToStrip += 1;

          const maxRank = Math.max(0, livingEnemies.length - 1);
          const desiredRank = Math.max(0, Math.min(maxRank, enemy.rank + shiftDelta));
          if (desiredRank !== enemy.rank) {
            const occupant = next.enemies.find(
              (other) =>
                other.alive &&
                !other.fled &&
                other.instanceId !== enemy.instanceId &&
                other.rank === desiredRank
            );
            const oldRank = enemy.rank;
            enemy.rank = desiredRank;

            if (occupant) {
              occupant.rank = oldRank;
              const garrickMult = courier.courierId === 'garrick-thorne' ? 1.5 : 1.0;
              const collisionDmg = Math.round(
                (16 + courier.baseStats.str * 1.45) *
                  garrickMult *
                  (1 + edictCollisionBonus / 100)
              );
              const collisionPips = courier.courierId === 'garrick-thorne' ? 2 : 1;

              enemy.hp = Math.max(0, enemy.hp - collisionDmg);
              occupant.hp = Math.max(0, occupant.hp - collisionDmg);

              next.lastPopups.push({
                id: uid('pop'),
                targetId: enemy.instanceId,
                text: `COLLISION -${collisionDmg}!`,
                tone: 'stagger',
              });
              next.lastPopups.push({
                id: uid('pop'),
                targetId: occupant.instanceId,
                text: `COLLISION -${collisionDmg}!`,
                tone: 'stagger',
              });
              next.lastVfx.push({
                id: uid('vfx'),
                vfxType: 'collision_impact',
                sourceId: enemy.instanceId,
                targetIds: [enemy.instanceId, occupant.instanceId],
                calloutTitle: 'RAIL COLLISION',
                calloutActor: courier.name,
              });
              next.log.push({
                id: uid('log'),
                text: `COLLISION! ${enemy.name} slammed into ${occupant.name} for ${collisionDmg} impact damage each!`,
                tone: 'combo',
              });

              next.collisionHitsThisCombat += 1;
              if (enemy.hp <= 0) {
                enemy.alive = false;
                next.collisionKillsThisCombat += 1;
                next.hazardOrCollisionKillsThisCombat = (next.hazardOrCollisionKillsThisCombat ?? 0) + 1;
                handleEnemyDeathTriggers(enemy, courier, next, next.lastPopups, next.log, rng);
              } else {
                pipsToStrip += collisionPips;
              }
              if (occupant.hp <= 0) {
                occupant.alive = false;
                next.collisionKillsThisCombat += 1;
                next.hazardOrCollisionKillsThisCombat = (next.hazardOrCollisionKillsThisCombat ?? 0) + 1;
                handleEnemyDeathTriggers(occupant, courier, next, next.lastPopups, next.log, rng);
              } else {
                stripEnemyGuard(occupant, collisionPips, next, next.lastPopups, next.lastVfx, next.log);
                triggerRankHazard(occupant);
              }
            }
            if (enemy.alive && enemy.hp > 0) {
              triggerRankHazard(enemy);
            }
          }
        }
      }

      // Boss Phase 2 Transformation at <= 50% HP (v5.0 + v6.0 Phase-2 Banter!)
      triggerBossPhase2IfNeeded(enemy, next, run, rng);

      if (enemy.hp <= 0 && enemy.alive) {
        enemy.alive = false;
        next.log.push({
          id: uid('log'),
          text: `${courier.name} defeated ${enemy.name}!`,
          tone: 'ally',
        });
        handleEnemyDeathTriggers(enemy, courier, next, next.lastPopups, next.log, rng);
      } else if (enemy.alive && pipsToStrip > 0) {
        stripEnemyGuard(enemy, pipsToStrip, next, next.lastPopups, next.lastVfx, next.log);
      }

      // v8.1 Fair Tactical Enemy RIPOSTE: triggers ONLY on Melee while enemy is alive & NOT Staggered
      resolveEnemyCounterAttack(enemy, courier, ability, next, run, rng);
      if (next.phase === 'defeat') {
        return next;
      }

      // v6.0 FOLLOW-UP RELAY TRIGGER (Guard Breach OR Elemental Reaction!)
      const causedBreach = next.guardsBreachedThisCombat > prevGuardBreaches;
      if (causedBreach || triggeredReactionThisHit) {
        const eligibleAllies = next.couriers
          .filter((c) => c.alive && c.courierId !== courier.courierId)
          .map((c) => c.courierId);
        const relayTarget = enemy.alive
          ? enemy
          : next.enemies.find((e) => e.alive && !e.fled);
        if (eligibleAllies.length > 0 && relayTarget) {
          next.pendingRelay = {
            triggerReason: causedBreach
              ? 'Guard Breach Opening!'
              : `${triggeredReactionThisHit!.replace('_', ' ').toUpperCase()} Opening!`,
            eligibleCourierIds: eligibleAllies,
            targetEnemyId: relayTarget.instanceId,
          };
        }
      }
    }
  }

  // Apply Revives
  if (ability.revivesAlly) {
    const downed = next.couriers.filter((c) => !c.alive);
    for (const d of downed) {
      d.alive = true;
      d.hp = Math.round(d.maxHp * 0.45);
      d.actedThisTurn = true;
      next.lastPopups.push({
        id: uid('pop'),
        targetId: d.courierId,
        text: `REVIVED +${d.hp}`,
        tone: 'heal',
      });
      next.log.push({
        id: uid('log'),
        text: `${courier.name} revived ${d.name} (${d.hp} HP)!`,
        tone: 'ally',
      });
    }
  }

  // Apply Cleanse & Stress Heal
  if (ability.cleanseAllies || ability.stressHeal) {
    for (const ally of next.couriers) {
      if (!ally.alive) continue;
      if (ability.cleanseAllies) {
        ally.burnStacks = 0;
        ally.bleedStacks = 0;
        ally.venomStacks = 0;
        ally.frostTurns = 0;
        ally.markedTurns = 0;
      }
      if (ability.stressHeal) {
        ally.auditStress = Math.max(0, ally.auditStress - ability.stressHeal);
        if (ally.stressState === 'sanctioned' && ally.auditStress < 50) {
          ally.stressState = 'steady';
        }
      }
    }
    if (ability.stressHeal) {
      next.lastPopups.push({
        id: uid('pop'),
        targetId: courier.courierId,
        text: `-${ability.stressHeal} STRESS`,
        tone: 'heal',
      });
    }
  }

  // Apply Shielding
  if (ability.shieldMultiplier) {
    const baseShield = Math.round(
      (courier.def * 1.3 + courier.atk * 0.48) * ability.shieldMultiplier
    );
    const shieldAmt = Math.round(
      baseShield * (1 + (sealHealPct + traits.healPotencyPercent + traits.frostShieldBonus) / 100)
    );
    for (const ally of next.couriers) {
      if (!ally.alive) continue;
      ally.shield += shieldAmt;
      next.lastPopups.push({
        id: uid('pop'),
        targetId: ally.courierId,
        text: `+${shieldAmt} SHD`,
        tone: 'shield',
      });
    }
  }

  // Apply Healing + Overheal-to-Shield
  if (ability.healMultiplier) {
    const rawHeal = Math.round(
      (courier.atk * 1.38 + 10) *
        ability.healMultiplier *
        (1 + (sealHealPct + traits.healPotencyPercent) / 100)
    );
    const overhealPct =
      courier.courierId === 'isolde-verne'
        ? Math.max(45, traits.overhealToShieldPercent)
        : traits.overhealToShieldPercent;

    const healTargets =
      ability.target === 'single_enemy' && courier.courierId === 'ronan-vane'
        ? [courier]
        : next.couriers.filter((c) => c.alive);

    for (const ally of healTargets) {
      if (!ally.alive) continue;
      const missing = ally.maxHp - ally.hp;
      const actualHeal = Math.min(missing, rawHeal);
      const overheal = Math.max(0, rawHeal - actualHeal);
      ally.hp += actualHeal;
      if (actualHeal > 0) {
        next.lastPopups.push({
          id: uid('pop'),
          targetId: ally.courierId,
          text: `+${actualHeal} HP`,
          tone: 'heal',
        });
      }
      if (overheal > 0 && overhealPct > 0) {
        const bonusShd = Math.round((overheal * overhealPct) / 100);
        if (bonusShd > 0) {
          ally.shield += bonusShd;
          next.lastPopups.push({
            id: uid('pop'),
            targetId: ally.courierId,
            text: `+${bonusShd} OVERHEAL SHD`,
            tone: 'shield',
          });
        }
      }
    }
  }

  // Taunt & Counter-Parry Stance
  if (ability.grantsTaunt) {
    courier.tauntTurns = Math.max(courier.tauntTurns, ability.grantsTaunt);
  }
  if (ability.grantsCounter) {
    courier.counterTurns = Math.max(courier.counterTurns, ability.grantsCounter);
    next.lastPopups.push({
      id: uid('pop'),
      targetId: courier.courierId,
      text: `COUNTER ${ability.grantsCounter}T`,
      tone: 'passive',
    });
  }

  // Aether Gain
  if (ability.grantsAether) {
    if (next.aether < next.maxAether) {
      const gained = Math.min(next.maxAether - next.aether, ability.grantsAether);
      next.aether += gained;
      if (gained > 0) {
        next.lastPopups.push({
          id: uid('pop'),
          targetId: courier.courierId,
          text: `+${gained} AETHER`,
          tone: 'aether',
        });
      }
    }
  }

  // Ultimate Gauge Gain
  if (actionType !== 'ultimate') {
    const basicExtra = actionType === 'basic' ? sealUltBonus + traits.basicUltBonus : 0;
    const baseUlt = ability.grantsUlt ?? (actionType === 'tactical' ? 20 : 25);
    if (ability.target === 'all_allies' && ability.grantsUlt) {
      for (const ally of next.couriers) {
        if (ally.alive) {
          ally.ultGauge = Math.min(100, ally.ultGauge + ability.grantsUlt);
        }
      }
    } else {
      courier.ultGauge = Math.min(100, courier.ultGauge + baseUlt + basicExtra);
    }
  } else if (ability.grantsUlt) {
    for (const ally of next.couriers) {
      if (ally.alive && ally.courierId !== courier.courierId) {
        ally.ultGauge = Math.min(100, ally.ultGauge + ability.grantsUlt);
      }
    }
  }

  // Mark acted
  courier.actedThisTurn = true;

  // Check victory
  const remainingFoes = next.enemies.filter((e) => e.alive && !e.fled);
  if (remainingFoes.length === 0) {
    next.pendingRelay = null;
    next.phase = 'victory';
    next.log.push({
      id: uid('log'),
      text: 'All hostiles neutralized! Border clearance stamped.',
      tone: 'combo',
    });
    return next;
  }

  // Auto-select next unacted courier and living enemy
  const nextReadyCourier = next.couriers.find((c) => c.alive && !c.actedThisTurn);
  if (nextReadyCourier) {
    next.selectedCourierId = nextReadyCourier.courierId;
  }
  const currentSelectedEnemy = next.enemies.find(
    (e) => e.instanceId === next.selectedEnemyId && e.alive && !e.fled
  );
  if (!currentSelectedEnemy && remainingFoes[0]) {
    next.selectedEnemyId = remainingFoes[0].instanceId;
  }

  // Wait if a Follow-Up Relay is open so the player can fire their free assist before the enemy acts!
  // v8.1 Choreographed Pacing: enter 'enemy_pending' instead of synchronously resolving the enemy turn,
  // allowing the final Courier's VFX, lunge, and popups to play out before enemy beats begin.
  if (!nextReadyCourier && !next.pendingRelay) {
    return beginEnemyTurnPending(next);
  }

  return next;
}

// ============================================================================
// CONSUMABLE BELT USAGE
// ============================================================================

export function useCombatConsumable(
  combat: CombatState,
  run: RunState,
  consumableIndex: number,
  rng: () => number = Math.random
): { combat: CombatState; run: RunState } {
  const item = run.consumables[consumableIndex];
  if (!item || combat.phase !== 'player') return { combat, run };

  const next: CombatState = {
    ...combat,
    couriers: combat.couriers.map((c) => ({ ...c })),
    enemies: combat.enemies.map((e) => ({ ...e })),
    log: [...combat.log],
    lastPopups: [],
    lastVfx: [],
    thermalShockBanner: null,
  };

  if (item.target === 'downed_ally') {
    const downed = next.couriers.find((c) => !c.alive);
    if (!downed) return { combat, run };
    downed.alive = true;
    downed.hp = Math.round(downed.maxHp * ((item.effect.reviveHpPercent ?? 45) / 100));
    downed.actedThisTurn = false;
    next.lastPopups.push({
      id: uid('pop'),
      targetId: downed.courierId,
      text: `REVIVED +${downed.hp}`,
      tone: 'heal',
    });
    next.lastVfx.push({
      id: uid('vfx'),
      vfxType: 'warden_heal',
      targetIds: [downed.courierId],
      calloutTitle: item.name,
      calloutActor: 'Belt Supply',
    });
  } else if (item.target === 'self_pool' && item.effect.grantAether) {
    next.aether = Math.min(next.maxAether, next.aether + item.effect.grantAether);
    next.lastPopups.push({
      id: uid('pop'),
      targetId: next.selectedCourierId,
      text: `+${item.effect.grantAether} AETHER`,
      tone: 'aether',
    });
  } else if (item.target === 'all_allies') {
    for (const c of next.couriers) {
      if (!c.alive) continue;
      if (item.effect.squadShield) {
        c.shield += item.effect.squadShield;
        next.lastPopups.push({
          id: uid('pop'),
          targetId: c.courierId,
          text: `+${item.effect.squadShield} SHD`,
          tone: 'shield',
        });
      }
      if (item.effect.squadHealPercent) {
        const heal = Math.round((c.maxHp * item.effect.squadHealPercent) / 100);
        c.hp = Math.min(c.maxHp, c.hp + heal);
        next.lastPopups.push({
          id: uid('pop'),
          targetId: c.courierId,
          text: `+${heal} HP`,
          tone: 'heal',
        });
      }
      if (item.effect.squadUlt) {
        c.ultGauge = Math.min(100, c.ultGauge + item.effect.squadUlt);
      }
      if (item.effect.cleanseAllies) {
        c.burnStacks = 0;
        c.bleedStacks = 0;
        c.frostTurns = 0;
        c.markedTurns = 0;
      }
      if (item.effect.squadStressHeal) {
        c.auditStress = Math.max(0, c.auditStress - item.effect.squadStressHeal);
      }
    }
    next.lastVfx.push({
      id: uid('vfx'),
      vfxType: 'vanguard_aegis',
      targetIds: next.couriers.filter((c) => c.alive).map((c) => c.courierId),
      calloutTitle: item.name,
      calloutActor: 'Belt Supply',
    });
  } else if (item.target === 'all_enemies') {
    const living = next.enemies.filter((e) => e.alive && !e.fled);
    next.lastVfx.push({
      id: uid('vfx'),
      vfxType: item.effect.aoeFrost ? 'frost_aoe' : 'cinder_aoe',
      sourceId: next.selectedCourierId,
      targetIds: living.map((e) => e.instanceId),
      calloutTitle: item.name,
      calloutActor: 'Belt Supply',
    });
    for (const enemy of living) {
      if (item.effect.aoeDamage) {
        enemy.hp = Math.max(0, enemy.hp - item.effect.aoeDamage);
        next.lastPopups.push({
          id: uid('pop'),
          targetId: enemy.instanceId,
          text: `-${item.effect.aoeDamage}`,
          tone: 'damage',
        });
      }
      if (item.effect.aoeBurn && enemy.hp > 0) {
        enemy.burnStacks += item.effect.aoeBurn;
      }
      if (item.effect.aoeFrost && enemy.hp > 0) {
        if (enemy.burnStacks > 0) {
          const shock = 34 + enemy.burnStacks * 14;
          enemy.burnStacks = 0;
          enemy.frostTurns = item.effect.aoeFrost;
          enemy.hp = Math.max(0, enemy.hp - shock);
          next.thermalShocksThisCombat += 1;
          next.thermalShockBanner = `THERMAL SHOCK! ${shock} SHATTER DMG`;
          next.lastPopups.push({
            id: uid('pop'),
            targetId: enemy.instanceId,
            text: `SHOCK -${shock}!`,
            tone: 'thermal',
          });
          stripEnemyGuard(enemy, 1, next, next.lastPopups, next.lastVfx, next.log);
        } else {
          enemy.frostTurns = Math.max(enemy.frostTurns, item.effect.aoeFrost);
        }
      }
      if (enemy.hp <= 0 && enemy.alive) {
        enemy.alive = false;
        handleEnemyDeathTriggers(enemy, null, next, next.lastPopups, next.log, rng);
      }
    }
  }

  next.log.push({
    id: uid('log'),
    text: `Used ${item.name} from Tactical Belt!`,
    tone: 'ally',
  });

  if (next.enemies.filter((e) => e.alive && !e.fled).length === 0) {
    next.phase = 'victory';
  }

  const nextConsumables = run.consumables.filter((_, idx) => idx !== consumableIndex);
  return {
    combat: next,
    run: { ...run, consumables: nextConsumables },
  };
}

// ============================================================================
// v8.1 COUNTER-ATTACK ENGINE & STEPPED ENEMY TURN CHOREOGRAPHY
// ============================================================================

function beginEnemyTurnPending(next: CombatState): CombatState {
  next.phase = 'enemy_pending';
  next.pendingRelay = null;
  next.enemyTurnStep = {
    stage: 'status_ticks',
    nextEnemyIndex: 0,
    activeEnemyIds: next.enemies
      .filter((e) => e.alive && !e.fled)
      .sort((a, b) => a.rank - b.rank)
      .map((e) => e.instanceId),
    lastStepTriggeredCounter: false,
  };
  return next;
}

export function endPlayerTurn(combat: CombatState): CombatState {
  if (combat.phase !== 'player') return combat;
  const next: CombatState = {
    ...combat,
    couriers: combat.couriers.map((c) => ({ ...c })),
    enemies: combat.enemies.map((e) => ({
      ...e,
      cooldowns: { ...e.cooldowns },
      weaknesses: [...e.weaknesses],
    })),
    log: [...combat.log],
    lastPopups: [],
    lastVfx: [],
    thermalShockBanner: null,
    pendingRelay: null,
  };
  return beginEnemyTurnPending(next);
}

function triggerBossPhase2IfNeeded(
  enemy: CombatEnemy,
  next: CombatState,
  run: RunState,
  rng: () => number
): void {
  if (!(enemy.isBoss && enemy.phase === 1 && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.5)) {
    return;
  }
  enemy.phase = 2;
  enemy.atk = Math.round(enemy.atk * 1.15);
  enemy.shield += Math.round(enemy.atk * 1.6);
  enemy.burnStacks = 0;
  enemy.bleedStacks = 0;
  enemy.frostTurns = 0;
  enemy.venomStacks = 0;
  enemy.weakTurns = 0;
  enemy.markedTurns = 0;
  enemy.cooldowns = {};
  enemy.guardPips = enemy.maxGuardPips;
  enemy.staggeredTurns = 0;

  const bPack = BOSS_BANTER[enemy.archetypeId] ?? BOSS_BANTER.default;
  next.bossBanter = {
    speaker: enemy.name,
    text: bPack.phase2,
    phase: 2,
  };

  const guardIdByWorld: Record<WorldId, string> = {
    'world-1': 'wax-golem',
    'world-2': 'aurelia_coral_lancer',
    'world-3': 'cinder_slag_hound',
    'world-4': 'sylvan_glass_stag',
  };
  const aliveEnemyCount = next.enemies.filter((e) => e.alive && !e.fled).length;
  const guardArch = ENEMY_ARCHETYPES.find((a) => a.id === guardIdByWorld[next.worldId]);
  if (guardArch && aliveEnemyCount < 3) {
    const guardInst = spawnEnemyInstance(
      guardArch,
      next.ward,
      next.hazardTier,
      aliveEnemyCount,
      { worldId: next.worldId, column: 2, rng }
    );
    guardInst.maxHp = Math.round(guardInst.maxHp * 0.65);
    guardInst.hp = guardInst.maxHp;
    guardInst.plannedAction = selectOptimalEnemySkill(
      guardInst,
      next.enemies,
      next.couriers,
      rng
    );
    next.enemies.push(guardInst);
  }

  const livingCouriers = next.couriers.filter((c) => c.alive);
  for (const ally of livingCouriers) {
    if (next.worldId === 'world-2') {
      ally.frostTurns = Math.max(ally.frostTurns, 2);
      addAuditStress(ally, 10, run, next.lastPopups, next.log, next, rng);
    } else if (next.worldId === 'world-3') {
      ally.burnStacks += 2;
      addAuditStress(ally, 10, run, next.lastPopups, next.log, next, rng);
    } else if (next.worldId === 'world-4') {
      ally.bleedStacks += 2;
      addAuditStress(ally, 10, run, next.lastPopups, next.log, next, rng);
    } else {
      ally.markedTurns = Math.max(ally.markedTurns, 2);
      addAuditStress(ally, 10, run, next.lastPopups, next.log, next, rng);
    }
  }
  if (next.worldId === 'world-4') {
    next.pendingAetherDrain += 1;
  }

  enemy.plannedAction = selectOptimalEnemySkill(
    enemy,
    next.enemies,
    next.couriers,
    rng
  );

  next.lastVfx.push({
    id: uid('vfx'),
    vfxType: 'boss_phase',
    sourceId: enemy.instanceId,
    targetIds: [enemy.instanceId],
    calloutTitle: 'PHASE II · SOVEREIGN AWAKENING',
    calloutActor: enemy.name,
  });
  next.log.push({
    id: uid('log'),
    text: `${enemy.name} enters PHASE II! Cleanses debuffs, +15% ATK, summons Guard & unleashes a World Hazard Wave!`,
    tone: 'enemy',
  });
}

function applyUnifiedRetaliationDamageToEnemy(
  enemy: CombatEnemy,
  rawDmg: number,
  attacker: CombatCourier,
  next: CombatState,
  run: RunState,
  rng: () => number
): { hpDamage: number; shieldAbsorbed: number; killed: boolean } {
  if (!enemy.alive || enemy.hp <= 0 || enemy.fled || rawDmg <= 0) {
    return { hpDamage: 0, shieldAbsorbed: 0, killed: false };
  }
  const shieldAbsorbed = Math.min(enemy.shield, rawDmg);
  enemy.shield -= shieldAbsorbed;
  const hpDamage = Math.max(0, rawDmg - shieldAbsorbed);
  enemy.hp = Math.max(0, enemy.hp - hpDamage);

  next.courierDamageDealt[attacker.courierId] =
    (next.courierDamageDealt[attacker.courierId] ?? 0) + rawDmg;
  next.biggestHitThisCombat = Math.max(next.biggestHitThisCombat, rawDmg);

  if (enemy.hp > 0) {
    triggerBossPhase2IfNeeded(enemy, next, run, rng);
  }
  if (enemy.hp <= 0 && enemy.alive) {
    enemy.alive = false;
    next.log.push({
      id: uid('log'),
      text: `${attacker.name}'s counter neutralized ${enemy.name}!`,
      tone: 'ally',
    });
    handleEnemyDeathTriggers(enemy, attacker, next, next.lastPopups, next.log, rng);
    return { hpDamage, shieldAbsorbed, killed: true };
  }
  return { hpDamage, shieldAbsorbed, killed: false };
}

function resolveCourierLethalOrKo(
  target: CombatCourier,
  sourceName: string,
  actionLabel: string,
  next: CombatState,
  run: RunState,
  rng: () => number
): boolean {
  if (target.hp > 0) return true;
  const tamsin = next.couriers.find(
    (c) => c.alive && c.courierId === 'tamsin-reed' && !c.borrowedSecondUsed
  );
  if (tamsin) {
    tamsin.borrowedSecondUsed = true;
    target.hp = Math.max(1, Math.round(target.maxHp * 0.15));
    target.shield += 25;
    next.lastPopups.push({
      id: uid('pop'),
      targetId: target.courierId,
      text: 'BORROWED SECOND!',
      tone: 'passive',
    });
    next.log.push({
      id: uid('log'),
      text: `Borrowed Second: ${tamsin.name} saved ${target.name} from a fatal blow!`,
      tone: 'combo',
    });
    return true;
  }
  target.alive = false;
  next.log.push({
    id: uid('log'),
    text: `${target.name} was downed by ${sourceName}'s ${actionLabel}!`,
    tone: 'enemy',
  });
  // Ally KO builds +12 Audit Stress on remaining living Couriers
  for (const survivor of next.couriers) {
    if (survivor.alive) {
      addAuditStress(survivor, 12, run, next.lastPopups, next.log, next, rng);
    }
  }
  return false;
}

function resolveEnemyCounterAttack(
  enemy: CombatEnemy,
  courier: CombatCourier,
  ability: AbilityDef,
  next: CombatState,
  run: RunState,
  rng: () => number
): boolean {
  if (
    enemy.counterTurns <= 0 ||
    !enemy.alive ||
    enemy.hp <= 0 ||
    enemy.fled ||
    enemy.staggeredTurns > 0 ||
    !courier.alive
  ) {
    return false;
  }
  // Tactical rule: Only Melee strikes trigger Enemy Riposte (Ranged & Arcane bypass cleanly)
  if (ability.rangeType !== 'melee') {
    return false;
  }

  const rawCounter = Math.max(4, Math.round(enemy.atk * 0.55));
  const defMitigation = Math.min(0.32, courier.def * 0.01);
  const braceMult = courier.bracedTurns > 0 ? 0.65 : 1.0;
  const markMult = courier.markedTurns > 0 ? 1.25 : 1.0;
  const counterDmg = Math.max(
    3,
    Math.round(rawCounter * (1 - defMitigation) * braceMult * markMult)
  );

  let rem = counterDmg;
  if (courier.shield > 0) {
    const abs = Math.min(courier.shield, rem);
    courier.shield -= abs;
    rem -= abs;
    next.shieldBlockedThisCombat = (next.shieldBlockedThisCombat ?? 0) + abs;
  }
  // No arbitrary Math.max(1, ...) clamp: lethal Riposte routes cleanly through Borrowed Second / KO
  courier.hp = Math.max(0, courier.hp - rem);

  next.lastPopups.push({
    id: uid('pop'),
    targetId: courier.courierId,
    text: rem > 0 ? `RIPOSTE -${rem}` : 'RIPOSTE BLOCKED',
    tone: rem > 0 ? 'damage' : 'shield',
  });
  next.lastVfx.push({
    id: uid('vfx'),
    vfxType: 'enemy_riposte',
    sourceId: enemy.instanceId,
    targetIds: [courier.courierId],
    calloutTitle: 'ENEMY RIPOSTE',
    calloutActor: enemy.name,
  });
  next.log.push({
    id: uid('log'),
    text: `${enemy.name} Riposted ${courier.name}'s melee strike for ${rem > 0 ? `${rem} damage` : '0 damage (blocked by Shield)'}!`,
    tone: 'enemy',
  });

  resolveCourierLethalOrKo(courier, enemy.name, 'Riposte', next, run, rng);
  if (next.couriers.every((c) => !c.alive)) {
    next.phase = 'defeat';
    next.log.push({
      id: uid('log'),
      text: 'All Couriers downed. Transit pass revoked.',
      tone: 'enemy',
    });
  }
  return true;
}

function resolveCourierCounterAttack(
  target: CombatCourier,
  enemy: CombatEnemy,
  hadShield: boolean,
  next: CombatState,
  run: RunState,
  rng: () => number
): boolean {
  // Dead-unit guard: downed Couriers NEVER trigger Parry, Vow, Burn Mantle, or Thorns
  if (!target.alive || target.hp <= 0 || !enemy.alive || enemy.hp <= 0 || enemy.fled) {
    return false;
  }

  let counterTriggered = false;
  const triggerCounterThermalShock = () => {
    if (!enemy.alive || enemy.hp <= 0) return;
    const burnCount = Math.max(1, enemy.burnStacks);
    enemy.burnStacks = 0;
    enemy.frostTurns = Math.max(0, enemy.frostTurns - 1);
    const shockDmg = Math.round(32 + burnCount * 14 + target.atk * 0.5);
    applyUnifiedRetaliationDamageToEnemy(enemy, shockDmg, target, next, run, rng);
    next.thermalShocksThisCombat += 1;
    next.reactionsTriggeredThisCombat += 1;
    if (!next.reactionsTypesThisCombat.includes('thermal_shock')) {
      next.reactionsTypesThisCombat.push('thermal_shock');
    }
    next.thermalShockBanner = 'THERMAL SHOCK!';
    next.lastPopups.push({
      id: uid('pop'),
      targetId: enemy.instanceId,
      text: `THERMAL SHOCK -${shockDmg}!`,
      tone: 'thermal',
    });
    next.lastVfx.push({
      id: uid('vfx'),
      vfxType: 'thermal_shock',
      sourceId: target.courierId,
      targetIds: [enemy.instanceId],
      calloutTitle: 'THERMAL SHOCK',
      calloutActor: target.name,
    });
    next.log.push({
      id: uid('log'),
      text: `THERMAL SHOCK! ${target.name}'s elemental counter shattered ${enemy.name} for ${shockDmg} bonus damage!`,
      tone: 'combo',
    });
  };

  // 1. Aegis Thorns
  const targetTraits = getEffectiveTraitBonuses(target.traitIds);
  if (hadShield && targetTraits.thornsDamage > 0 && enemy.alive && enemy.hp > 0) {
    counterTriggered = true;
    applyUnifiedRetaliationDamageToEnemy(
      enemy,
      targetTraits.thornsDamage,
      target,
      next,
      run,
      rng
    );
    next.lastPopups.push({
      id: uid('pop'),
      targetId: enemy.instanceId,
      text: `THORNS -${targetTraits.thornsDamage}`,
      tone: 'passive',
    });
    next.lastVfx.push({
      id: uid('vfx'),
      vfxType: 'counter_parry',
      sourceId: target.courierId,
      targetIds: [enemy.instanceId],
      element: target.element,
      calloutTitle: 'AEGIS THORNS',
      calloutActor: target.name,
    });
    next.log.push({
      id: uid('log'),
      text: `${target.name}'s Thorns reflected ${targetTraits.thornsDamage} damage onto ${enemy.name}!`,
      tone: 'ally',
    });
  }

  // 2. Balthazar Cairn's Cinder Counter Mantle (+1 Burn with popup & log)
  if (target.courierId === 'balthazar-cairn' && enemy.alive && enemy.hp > 0) {
    counterTriggered = true;
    enemy.burnStacks += 1;
    next.lastPopups.push({
      id: uid('pop'),
      targetId: enemy.instanceId,
      text: 'CINDER COUNTER +1 BURN',
      tone: 'burn',
    });
    next.lastVfx.push({
      id: uid('vfx'),
      vfxType: 'counter_parry',
      sourceId: target.courierId,
      targetIds: [enemy.instanceId],
      element: 'Cinder',
      calloutTitle: 'CINDER COUNTER',
      calloutActor: target.name,
    });
    next.log.push({
      id: uid('log'),
      text: `${target.name}'s Cinder Counter scorched ${enemy.name} (+1 Burn)!`,
      tone: 'ally',
    });
  }

  // 3. Kael Vance's Gatekeeper's Vow (Frost 65% ATK + 1t Frost + Thermal Shock + Frost Guard Strip)
  if (target.courierId === 'kael-vance' && target.tauntTurns > 0 && enemy.alive && enemy.hp > 0) {
    counterTriggered = true;
    const vowDmg = Math.max(6, Math.round(target.atk * 0.65));
    const hadBurn = enemy.burnStacks > 0;
    applyUnifiedRetaliationDamageToEnemy(enemy, vowDmg, target, next, run, rng);
    next.lastPopups.push({
      id: uid('pop'),
      targetId: enemy.instanceId,
      text: `VOW -${vowDmg}`,
      tone: 'passive',
    });
    next.lastVfx.push({
      id: uid('vfx'),
      vfxType: 'counter_parry',
      sourceId: target.courierId,
      targetIds: [enemy.instanceId],
      element: 'Frost',
      calloutTitle: "GATEKEEPER'S VOW",
      calloutActor: target.name,
    });
    next.log.push({
      id: uid('log'),
      text: `Gatekeeper's Vow: ${target.name} countered ${enemy.name} with Frost for ${vowDmg} damage!`,
      tone: 'ally',
    });
    if (enemy.alive && enemy.hp > 0) {
      enemy.frostTurns = Math.max(enemy.frostTurns, 1);
      if (hadBurn) {
        triggerCounterThermalShock();
      }
      if (enemy.alive && enemy.hp > 0 && enemy.weaknesses.includes('Frost')) {
        stripEnemyGuard(enemy, 1, next, next.lastPopups, next.lastVfx, next.log);
      }
    }
  }

  // 4. Counter-Parry Stance (85% ATK + Elemental kit effects: Maren Frost + Thermal Shock + Guard Strip, etc.)
  if (target.counterTurns > 0 && enemy.alive && enemy.hp > 0) {
    counterTriggered = true;
    const parryDmg = Math.max(8, Math.round(target.atk * 0.85));
    const hadBurn = enemy.burnStacks > 0;
    const hadFrost = enemy.frostTurns > 0;
    applyUnifiedRetaliationDamageToEnemy(enemy, parryDmg, target, next, run, rng);
    next.lastPopups.push({
      id: uid('pop'),
      targetId: enemy.instanceId,
      text: `PARRY -${parryDmg}!`,
      tone: 'passive',
    });
    next.lastVfx.push({
      id: uid('vfx'),
      vfxType: 'counter_parry',
      sourceId: target.courierId,
      targetIds: [enemy.instanceId],
      element: target.element,
      calloutTitle: 'COUNTER-PARRY',
      calloutActor: target.name,
    });
    next.log.push({
      id: uid('log'),
      text: `Counter-Parry! ${target.name} parried ${enemy.name} for ${parryDmg} ${target.element} damage!`,
      tone: 'ally',
    });
    if (enemy.alive && enemy.hp > 0) {
      if (target.element === 'Frost') {
        enemy.frostTurns = Math.max(enemy.frostTurns, 1);
        if (hadBurn) {
          triggerCounterThermalShock();
        }
      } else if (target.element === 'Cinder') {
        enemy.burnStacks += 1;
        if (hadFrost) {
          triggerCounterThermalShock();
        }
      } else if (target.element === 'Verdant') {
        enemy.venomStacks += 1;
      }
      if (enemy.alive && enemy.hp > 0 && enemy.weaknesses.includes(target.element)) {
        stripEnemyGuard(enemy, 1, next, next.lastPopups, next.lastVfx, next.log);
      }
    }
  }

  return counterTriggered;
}

function runStatusTickBeat(
  next: CombatState,
  run: RunState,
  rng: () => number
): boolean {
  let sealBurnPct = 0;
  let sealEndTurnHeal = 0;
  for (const s of run.seals) {
    sealBurnPct += s.effect.burnDamagePercent ?? 0;
    sealEndTurnHeal += s.effect.endTurnHeal ?? 0;
  }

  let didAnyTick = false;

  // 0. Mina Cogwell's Clockwork Turret fires free Chrono salvo!
  const mina = next.couriers.find((c) => c.alive && c.turretCharges > 0);
  if (mina) {
    const turretTarget = next.enemies.find((e) => e.alive && !e.fled);
    if (turretTarget) {
      didAnyTick = true;
      mina.turretCharges -= 1;
      const tDmg = Math.max(10, Math.round(mina.atk * 0.8 + mina.baseStats.arc * 0.6));
      applyUnifiedRetaliationDamageToEnemy(turretTarget, tDmg, mina, next, run, rng);
      next.lastPopups.push({
        id: uid('pop'),
        targetId: turretTarget.instanceId,
        text: `TURRET -${tDmg}`,
        tone: 'damage',
      });
      next.lastVfx.push({
        id: uid('vfx'),
        vfxType: 'chrono_slash',
        sourceId: mina.courierId,
        targetIds: [turretTarget.instanceId],
        calloutTitle: 'AETHER TURRET',
        calloutActor: mina.name,
      });
      if (turretTarget.weaknesses.includes('Chrono') && turretTarget.alive && turretTarget.hp > 0) {
        stripEnemyGuard(turretTarget, 1, next, next.lastPopups, next.lastVfx, next.log);
      }
    }
  }

  // 1. End-of-player-turn Seal healing
  if (sealEndTurnHeal > 0) {
    for (const c of next.couriers) {
      if (c.alive && c.hp < c.maxHp) {
        didAnyTick = true;
        const heal = Math.min(c.maxHp - c.hp, sealEndTurnHeal);
        c.hp += heal;
        next.lastPopups.push({
          id: uid('pop'),
          targetId: c.courierId,
          text: `+${heal} REGEN`,
          tone: 'heal',
        });
      }
    }
  }

  // 2. Enemy Burn, Bleed & Venom ticks
  const squadBurnTraitBonus = next.couriers.reduce(
    (acc, c) => acc + (c.alive ? getEffectiveTraitBonuses(c.traitIds).burnDamageBonus : 0),
    0
  );
  const aurelia = next.couriers.find((c) => c.alive && c.courierId === 'aurelia-voss');

  for (const enemy of next.enemies) {
    if (!enemy.alive || enemy.fled) continue;
    if (enemy.burnStacks > 0) {
      didAnyTick = true;
      const burnDmg = Math.round(
        enemy.burnStacks * 7 * (1 + (sealBurnPct + squadBurnTraitBonus) / 100)
      );
      enemy.hp = Math.max(0, enemy.hp - burnDmg);
      enemy.burnStacks = Math.max(0, enemy.burnStacks - 1);
      next.lastPopups.push({
        id: uid('pop'),
        targetId: enemy.instanceId,
        text: `BURN -${burnDmg}`,
        tone: 'burn',
      });
      if (aurelia) {
        aurelia.ultGauge = Math.min(100, aurelia.ultGauge + 10);
      }
    }
    if (enemy.bleedStacks > 0 && enemy.hp > 0) {
      didAnyTick = true;
      const bleedDmg = enemy.bleedStacks * 6;
      enemy.hp = Math.max(0, enemy.hp - bleedDmg);
      enemy.bleedStacks = Math.max(0, enemy.bleedStacks - 1);
      next.lastPopups.push({
        id: uid('pop'),
        targetId: enemy.instanceId,
        text: `BLEED -${bleedDmg}`,
        tone: 'bleed',
      });
    }
    if (enemy.venomStacks > 0 && enemy.hp > 0) {
      didAnyTick = true;
      const venomDmg = enemy.venomStacks * 6;
      enemy.hp = Math.max(0, enemy.hp - venomDmg);
      enemy.venomStacks = Math.max(0, enemy.venomStacks - 1);
      next.lastPopups.push({
        id: uid('pop'),
        targetId: enemy.instanceId,
        text: `VENOM -${venomDmg}`,
        tone: 'venom',
      });
    }
    if (enemy.hp > 0) {
      triggerBossPhase2IfNeeded(enemy, next, run, rng);
    }
    if (enemy.hp <= 0 && enemy.alive) {
      enemy.alive = false;
      next.log.push({
        id: uid('log'),
        text: `${enemy.name} succumbed to DoT effects!`,
        tone: 'combo',
      });
      handleEnemyDeathTriggers(enemy, null, next, next.lastPopups, next.log, rng);
    }
  }

  if (next.enemies.filter((e) => e.alive && !e.fled).length === 0) {
    next.phase = 'victory';
    next.enemyTurnStep = null;
    return true;
  }

  // 3. Courier Burn & Bleed ticks (mitigated by VIT!)
  for (const c of next.couriers) {
    if (!c.alive) continue;
    const vitResist = Math.min(0.4, Math.max(0, c.baseStats.vit - 10) * 0.03);
    if (c.burnStacks > 0) {
      didAnyTick = true;
      const bDmg = Math.max(3, Math.round(c.burnStacks * 6 * (1 - vitResist)));
      c.hp = Math.max(1, c.hp - bDmg);
      c.burnStacks = Math.max(0, c.burnStacks - 1);
      next.lastPopups.push({
        id: uid('pop'),
        targetId: c.courierId,
        text: `BURN -${bDmg}`,
        tone: 'burn',
      });
    }
    if (c.bleedStacks > 0) {
      didAnyTick = true;
      const blDmg = Math.max(3, Math.round(c.bleedStacks * 5 * (1 - vitResist)));
      c.hp = Math.max(1, c.hp - blDmg);
      c.bleedStacks = Math.max(0, c.bleedStacks - 1);
      next.lastPopups.push({
        id: uid('pop'),
        targetId: c.courierId,
        text: `BLEED -${blDmg}`,
        tone: 'bleed',
      });
    }
  }

  return didAnyTick;
}

function runSingleEnemyActionBeat(
  enemy: CombatEnemy,
  next: CombatState,
  run: RunState,
  rng: () => number
): boolean {
  const edicts = getRunEdicts(run);
  const edictEnemyDmgMult =
    1 + edicts.reduce((acc, e) => acc + (e.effect.enemyDamagePercent ?? 0), 0) / 100;

  // v8.1 BUG FIX #1: Decrement enemy counterTurns at the START of THAT enemy's own action
  // (NOT at end-of-enemy-turn), so 1-turn counter stances last the entire upcoming player turn!
  if (enemy.counterTurns > 0) {
    enemy.counterTurns = Math.max(0, enemy.counterTurns - 1);
  }

  if (enemy.staggeredTurns > 0) {
    next.log.push({
      id: uid('log'),
      text: `${enemy.name} is BREACHED and skips its turn!`,
      tone: 'combo',
    });
    next.lastPopups.push({
      id: uid('pop'),
      targetId: enemy.instanceId,
      text: 'BREACHED (SKIP)',
      tone: 'stagger',
    });
    return false;
  }

  const plan = enemy.plannedAction;
  const sk = plan.skill;
  if (sk.cooldown > 0) {
    enemy.cooldowns[sk.id] = sk.cooldown + 1;
  }

  // Mimic escape if unstaggered
  if (sk.fleesIfUnstaggered) {
    enemy.fled = true;
    enemy.alive = false;
    next.log.push({
      id: uid('log'),
      text: `${enemy.name} bolted with its contraband loot! (Stagger Mimics to stop escapes!)`,
      tone: 'enemy',
    });
    return false;
  }

  if (sk.cleanseSelf) {
    enemy.burnStacks = 0;
    enemy.bleedStacks = 0;
    enemy.frostTurns = 0;
    enemy.weakTurns = 0;
    next.lastPopups.push({
      id: uid('pop'),
      targetId: enemy.instanceId,
      text: 'CLEANSED',
      tone: 'debuff',
    });
  }

  if (sk.healSelfPercent) {
    const heal = Math.round((enemy.maxHp * sk.healSelfPercent) / 100);
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + heal);
    next.lastPopups.push({
      id: uid('pop'),
      targetId: enemy.instanceId,
      text: `+${heal} HP`,
      tone: 'heal',
    });
  }

  if (sk.copiesBuffs) {
    const totalAllyShield = next.couriers.reduce((acc, c) => acc + (c.alive ? c.shield : 0), 0);
    const copied = Math.max(18, Math.round(totalAllyShield * 0.55));
    enemy.shield += copied;
    next.lastPopups.push({
      id: uid('pop'),
      targetId: enemy.instanceId,
      text: `MIRROR +${copied} SHD`,
      tone: 'shield',
    });
  }

  if (sk.shieldMultiplier) {
    const shd = Math.round(enemy.atk * sk.shieldMultiplier);
    if (sk.target === 'all_enemies') {
      for (const eAlly of next.enemies) {
        if (eAlly.alive && !eAlly.fled) {
          eAlly.shield += shd;
          next.lastPopups.push({
            id: uid('pop'),
            targetId: eAlly.instanceId,
            text: `+${shd} SHD`,
            tone: 'shield',
          });
        }
      }
    } else {
      enemy.shield += shd;
      next.lastPopups.push({
        id: uid('pop'),
        targetId: enemy.instanceId,
        text: `+${shd} SHD`,
        tone: 'shield',
      });
    }
  }

  if (sk.grantsCounter) {
    enemy.counterTurns = Math.max(enemy.counterTurns, sk.grantsCounter);
    next.lastPopups.push({
      id: uid('pop'),
      targetId: enemy.instanceId,
      text: `COUNTER STANCE (${enemy.counterTurns}T)`,
      tone: 'debuff',
    });
    next.log.push({
      id: uid('log'),
      text: `${enemy.name} entered Counter Stance (${enemy.counterTurns}t) — Melee strikes will draw Riposte!`,
      tone: 'enemy',
    });
  }

  if (sk.summonsArchetypeId && next.enemies.filter((e) => e.alive && !e.fled).length < 4) {
    const arch = ENEMY_ARCHETYPES.find((a) => a.id === sk.summonsArchetypeId);
    if (arch) {
      const spawned = spawnEnemyInstance(
        arch,
        next.ward,
        next.hazardTier,
        next.enemies.filter((e) => e.alive).length
      );
      spawned.plannedAction = selectOptimalEnemySkill(
        spawned,
        next.enemies,
        next.couriers,
        rng
      );
      next.enemies.push(spawned);
      next.log.push({
        id: uid('log'),
        text: `${enemy.name} summoned a ${spawned.name}!`,
        tone: 'enemy',
      });
    }
  }

  let counterTriggered = false;

  // Offensive enemy skills + ALL COURIER STATUS EFFECTS!
  if (sk.damageMultiplier) {
    const livingCouriers = next.couriers.filter((c) => c.alive);
    if (livingCouriers.length === 0) return false;

    const taunter = livingCouriers.find((c) => c.tauntTurns > 0);
    let hitTargets: CombatCourier[] = [];
    if (sk.target === 'all_allies') {
      hitTargets = livingCouriers;
    } else {
      const chosen =
        taunter ??
        livingCouriers.find((c) => c.courierId === plan.targetCourierId) ??
        livingCouriers[0];
      if (chosen) hitTargets = [chosen];
    }

    next.lastVfx.push({
      id: uid('vfx'),
      vfxType: sk.vfxType,
      sourceId: enemy.instanceId,
      targetIds: hitTargets.map((h) => h.courierId),
      calloutTitle: sk.name,
      calloutActor: enemy.name,
    });

    const weakMult = enemy.weakTurns > 0 ? 0.78 : 1;
    const frenzyMult =
      enemy.affixes?.includes('frenzied') && enemy.hp <= enemy.maxHp * 0.5 ? 1.25 : 1;
    const baseAttack = Math.round(
      enemy.atk * sk.damageMultiplier * weakMult * frenzyMult * edictEnemyDmgMult
    );

    let totalHpDmgDealt = 0;

    for (const target of hitTargets) {
      if (!target.alive) continue;

      // AGI Dodge Check!
      if (rng() < target.dodgeChance) {
        next.lastPopups.push({
          id: uid('pop'),
          targetId: target.courierId,
          text: 'DODGED!',
          tone: 'passive',
        });
        next.log.push({
          id: uid('log'),
          text: `${target.name} nimbly dodged ${enemy.name}'s ${sk.name}!`,
          tone: 'ally',
        });
        continue;
      }

      // DEF Mitigation CAPPED AT 32% + Braced (-35% DMG) + Marked (+25% dmg taken)!
      const defMitigation = Math.min(0.32, target.def * 0.01);
      const braceMult = target.bracedTurns > 0 ? 0.65 : 1.0;
      const markMult = target.markedTurns > 0 ? 1.25 : 1.0;
      const dmg = Math.max(4, Math.round(baseAttack * (1 - defMitigation) * braceMult * markMult));
      const hadShield = target.shield > 0;

      if (sk.shieldBreaker && target.shield > 0) {
        target.shield = Math.max(0, target.shield - Math.round(dmg * 1.4));
      }

      let remaining = dmg;
      if (target.shield > 0) {
        const absorbed = Math.min(target.shield, remaining);
        target.shield -= absorbed;
        remaining -= absorbed;
        next.shieldBlockedThisCombat = (next.shieldBlockedThisCombat ?? 0) + absorbed;
      }

      if (remaining > 0) {
        target.hp = Math.max(0, target.hp - remaining);
        totalHpDmgDealt += remaining;
        next.lastPopups.push({
          id: uid('pop'),
          targetId: target.courierId,
          text: `-${remaining}`,
          tone: 'damage',
        });
      } else {
        next.lastPopups.push({
          id: uid('pop'),
          targetId: target.courierId,
          text: 'BLOCKED',
          tone: 'shield',
        });
      }

      // === APPLY ENEMY STATUSES TO COURIER ===
      if (target.hp > 0) {
        if (sk.appliesBurnToAlly) {
          target.burnStacks += sk.appliesBurnToAlly;
          next.lastPopups.push({
            id: uid('pop'),
            targetId: target.courierId,
            text: `+${sk.appliesBurnToAlly} BURN`,
            tone: 'burn',
          });
        }
        if (sk.appliesFrostToAlly) {
          target.frostTurns = Math.max(target.frostTurns, sk.appliesFrostToAlly);
          next.lastPopups.push({
            id: uid('pop'),
            targetId: target.courierId,
            text: 'CHILLED (-15% ATK)',
            tone: 'debuff',
          });
        }
        if (sk.appliesBleedToAlly) {
          target.bleedStacks += sk.appliesBleedToAlly;
          next.lastPopups.push({
            id: uid('pop'),
            targetId: target.courierId,
            text: `+${sk.appliesBleedToAlly} BLEED`,
            tone: 'bleed',
          });
        }
        if (sk.appliesMarkToAlly) {
          target.markedTurns = Math.max(target.markedTurns, sk.appliesMarkToAlly);
          next.lastPopups.push({
            id: uid('pop'),
            targetId: target.courierId,
            text: 'MARKED (+25% DMG)',
            tone: 'debuff',
          });
        }
        if (sk.appliesStunToAlly && rng() < 0.45) {
          target.stunTurns = Math.max(target.stunTurns, 1);
          next.lastPopups.push({
            id: uid('pop'),
            targetId: target.courierId,
            text: 'STUNNED!',
            tone: 'stagger',
          });
        }
        if (sk.appliesStressToAlly) {
          addAuditStress(
            target,
            sk.appliesStressToAlly,
            run,
            next.lastPopups,
            next.log,
            next,
            rng
          );
        }
      }

      // v8.1 BUG FIX #2: Check lethal KO / Borrowed Second BEFORE Courier retaliation!
      const survived = resolveCourierLethalOrKo(target, enemy.name, sk.name, next, run, rng);
      if (survived && enemy.alive && enemy.hp > 0) {
        const triggered = resolveCourierCounterAttack(target, enemy, hadShield, next, run, rng);
        if (triggered) counterTriggered = true;
      }
    }

    if (sk.aetherDrain) {
      next.pendingAetherDrain += sk.aetherDrain;
      next.log.push({
        id: uid('log'),
        text: `${enemy.name} used ${sk.name} (drains ${sk.aetherDrain} Aether next turn)!`,
        tone: 'enemy',
      });
    }

    // Elite Affixes: Vampiric & Aether-Leech
    if (enemy.alive && totalHpDmgDealt > 0 && enemy.affixes?.includes('vampiric')) {
      const vampHeal = Math.max(4, Math.round(totalHpDmgDealt * 0.25));
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + vampHeal);
      next.lastPopups.push({
        id: uid('pop'),
        targetId: enemy.instanceId,
        text: `VAMPIRIC +${vampHeal}`,
        tone: 'heal',
      });
    }
    if (
      enemy.alive &&
      enemy.affixes?.includes('aether_leech') &&
      (sk.damageMultiplier >= 1.1 || sk.icon === 'heavy' || sk.icon === 'ultimate')
    ) {
      next.pendingAetherDrain += 1;
      next.lastPopups.push({
        id: uid('pop'),
        targetId: enemy.instanceId,
        text: 'AETHER LEECH (-1 AE)',
        tone: 'debuff',
      });
    }
  } else if (sk.vfxType) {
    next.lastVfx.push({
      id: uid('vfx'),
      vfxType: sk.vfxType,
      sourceId: enemy.instanceId,
      targetIds: [enemy.instanceId],
      calloutTitle: sk.name,
      calloutActor: enemy.name,
    });
  }

  return counterTriggered;
}

function finishEnemyTurnToNextPlayerRound(
  next: CombatState,
  run: RunState,
  rng: () => number
): CombatState {
  let sealShieldRetain = 0;
  let cursedAetherLossChance = 0;
  let cursedStressPerTurn = 0;
  for (const s of run.seals) {
    sealShieldRetain = Math.max(sealShieldRetain, s.effect.shieldRetainPercent ?? 0);
    cursedAetherLossChance = Math.max(
      cursedAetherLossChance,
      s.effect.cursedAetherLossChance ?? 0
    );
    cursedStressPerTurn += s.effect.cursedStressPerTurn ?? 0;
  }

  // Check defeat or victory (from thorns/counters/fled)
  if (next.couriers.every((c) => !c.alive)) {
    next.phase = 'defeat';
    next.enemyTurnStep = null;
    next.log.push({
      id: uid('log'),
      text: 'All Couriers downed. Transit pass revoked.',
      tone: 'enemy',
    });
    return next;
  }
  if (next.enemies.filter((e) => e.alive && !e.fled).length === 0) {
    next.phase = 'victory';
    next.enemyTurnStep = null;
    return next;
  }

  // PREPARE NEXT PLAYER TURN (+2 BASE AETHER REFRESH)
  next.turn += 1;
  next.deliberationTick += 1;
  next.phase = 'player';
  next.enemyTurnStep = null;

  const baseRegen = 2;
  const seraphineBonus =
    next.turn % 2 === 0 &&
    next.couriers.some((c) => c.alive && c.courierId === 'seraphine-knox')
      ? 1
      : 0;

  let cursedAetherPenalty = 0;
  if (cursedAetherLossChance > 0 && rng() < cursedAetherLossChance) {
    cursedAetherPenalty = 1;
    next.log.push({
      id: uid('log'),
      text: 'Contraband Curse triggered: -1 Aether forfeited this turn!',
      tone: 'enemy',
    });
  }

  const netAetherGain = Math.max(
    0,
    baseRegen + seraphineBonus - next.pendingAetherDrain - cursedAetherPenalty
  );
  next.aether = Math.min(next.maxAether, next.aether + netAetherGain);
  if (next.pendingAetherDrain > 0) {
    next.log.push({
      id: uid('log'),
      text: `Aether Tariff reduced turn refresh by ${next.pendingAetherDrain} (gained +${netAetherGain} Aether).`,
      tone: 'enemy',
    });
  }
  next.pendingAetherDrain = 0;

  // Reset Courier acted state, Shield retention, decrement debuff timers, apply Cursed Stress
  const balthazarAlive = next.couriers.some(
    (c) => c.alive && c.courierId === 'balthazar-cairn'
  );
  for (const c of next.couriers) {
    if (!c.alive) {
      c.actedThisTurn = true;
      continue;
    }
    if (c.stunTurns > 0) {
      c.stunTurns -= 1;
      c.actedThisTurn = true;
      next.lastPopups.push({
        id: uid('pop'),
        targetId: c.courierId,
        text: 'STUNNED (SKIP)',
        tone: 'stagger',
      });
    } else {
      c.actedThisTurn = false;
    }

    const traits = getEffectiveTraitBonuses(c.traitIds);
    const retainPct = Math.max(
      traits.retainsShieldPercent,
      sealShieldRetain,
      balthazarAlive ? 25 : 0
    );
    c.shield = retainPct > 0 ? Math.round((c.shield * retainPct) / 100) : 0;
    c.tauntTurns = Math.max(0, c.tauntTurns - 1);
    c.bracedTurns = Math.max(0, c.bracedTurns - 1);
    c.counterTurns = Math.max(0, c.counterTurns - 1);
    c.frostTurns = Math.max(0, c.frostTurns - 1);
    c.markedTurns = Math.max(0, c.markedTurns - 1);

    if (cursedStressPerTurn > 0) {
      addAuditStress(c, cursedStressPerTurn, run, next.lastPopups, next.log, next, rng);
    }
  }
  next.temporalEchoUsedThisTurn = false;
  next.pendingRelay = null;

  // Decrement enemy timers (EXCEPT counterTurns — decremented at start of each enemy's next action!),
  // recover Staggered Guard Pips, and roll next skills
  for (const e of next.enemies) {
    if (!e.alive || e.fled) continue;
    if (e.staggeredTurns > 0) {
      e.staggeredTurns -= 1;
      if (e.staggeredTurns === 0) {
        e.guardPips = e.maxGuardPips;
      }
    }
    e.frostTurns = Math.max(0, e.frostTurns - 1);
    e.rootTurns = Math.max(0, e.rootTurns - 1);
    e.weakTurns = Math.max(0, e.weakTurns - 1);
    e.markedTurns = Math.max(0, e.markedTurns - 1);
    for (const skId of Object.keys(e.cooldowns)) {
      e.cooldowns[skId] = Math.max(0, e.cooldowns[skId] - 1);
    }
    e.plannedAction = selectOptimalEnemySkill(e, next.enemies, next.couriers, rng);
  }

  // Joint Transit Dispatch 6-turn window completion check
  if (next.isJointRaid && next.turn > (next.raidTurnLimit ?? 6)) {
    next.phase = 'victory';
    next.log.push({
      id: uid('log'),
      text: `JOINT DISPATCH COMPLETE! 6-turn barrage window closed — filing total Raid damage with ${next.raidEnvoyName ?? 'Partner Envoy'}.`,
      tone: 'combo',
    });
    return next;
  }

  const readyCourier = next.couriers.find((c) => c.alive && !c.actedThisTurn);
  if (readyCourier) {
    next.selectedCourierId = readyCourier.courierId;
  } else {
    // Edge case: all living couriers stunned -> queue next enemy turn smoothly
    return beginEnemyTurnPending(next);
  }

  return next;
}

export function resolveNextEnemyStep(
  combat: CombatState,
  run: RunState,
  rng: () => number = Math.random
): CombatState {
  if (combat.phase === 'victory' || combat.phase === 'defeat') return combat;

  const next: CombatState = {
    ...combat,
    couriers: combat.couriers.map((c) => ({ ...c })),
    enemies: combat.enemies.map((e) => ({
      ...e,
      cooldowns: { ...e.cooldowns },
      weaknesses: [...e.weaknesses],
    })),
    log: [...combat.log],
    lastPopups: [],
    lastVfx: [],
    thermalShockBanner: null,
  };

  let step = next.enemyTurnStep
    ? { ...next.enemyTurnStep, activeEnemyIds: [...next.enemyTurnStep.activeEnemyIds] }
    : {
        stage: 'status_ticks' as const,
        nextEnemyIndex: 0,
        activeEnemyIds: next.enemies
          .filter((e) => e.alive && !e.fled)
          .sort((a, b) => a.rank - b.rank)
          .map((e) => e.instanceId),
        lastStepTriggeredCounter: false,
      };

  // Stage 1: Status ticks (Turret + Regen + Burn/Bleed/Venom)
  if (step.stage === 'status_ticks') {
    const didTick = runStatusTickBeat(next, run, rng);
    if (next.phase === 'victory' || next.phase === 'defeat') {
      return next;
    }
    step = {
      ...step,
      stage: 'enemy_action',
      nextEnemyIndex: 0,
      lastStepTriggeredCounter: false,
    };
    if (didTick) {
      next.phase = 'enemy_resolving';
      next.enemyTurnStep = step;
      return next;
    }
    // If nothing ticked during status beat, fall directly into first enemy action so there's no dead pause
  }

  // Stage 2: Execute ONE living enemy in Rank order
  if (step.stage === 'enemy_action') {
    let idx = step.nextEnemyIndex;
    let actingEnemy: CombatEnemy | undefined;
    while (idx < step.activeEnemyIds.length) {
      const candidate = next.enemies.find(
        (e) => e.instanceId === step.activeEnemyIds[idx] && e.alive && !e.fled
      );
      idx += 1;
      if (candidate) {
        actingEnemy = candidate;
        break;
      }
    }

    if (actingEnemy) {
      const triggeredCounter = runSingleEnemyActionBeat(actingEnemy, next, run, rng);
      if (next.couriers.every((c) => !c.alive)) {
        next.phase = 'defeat';
        next.enemyTurnStep = null;
        next.log.push({
          id: uid('log'),
          text: 'All Couriers downed. Transit pass revoked.',
          tone: 'enemy',
        });
        return next;
      }
      if (next.enemies.filter((e) => e.alive && !e.fled).length === 0) {
        next.phase = 'victory';
        next.enemyTurnStep = null;
        return next;
      }

      // Peek whether another living enemy remains in this turn's queue
      const hasMoreLiving = step.activeEnemyIds
        .slice(idx)
        .some((id) => next.enemies.some((e) => e.instanceId === id && e.alive && !e.fled));

      next.phase = 'enemy_resolving';
      next.enemyTurnStep = {
        ...step,
        stage: hasMoreLiving ? 'enemy_action' : 'finish',
        nextEnemyIndex: idx,
        lastStepTriggeredCounter: triggeredCounter,
      };
      return next;
    }

    // No living enemies left in queue -> proceed straight to finish
    step.stage = 'finish';
  }

  // Stage 3: Finalize round & start next player turn
  return finishEnemyTurnToNextPlayerRound(next, run, rng);
}

export function resolveEnemyTurn(
  combat: CombatState,
  run: RunState,
  rng: () => number = Math.random
): CombatState {
  if (combat.phase === 'victory' || combat.phase === 'defeat') return combat;

  const aggregatedPopups: CombatPopup[] = [...combat.lastPopups];
  const aggregatedVfx: CombatVfxEvent[] = [...combat.lastVfx];
  let banner = combat.thermalShockBanner;

  let current: CombatState =
    combat.phase === 'enemy_pending' || combat.phase === 'enemy_resolving'
      ? combat
      : beginEnemyTurnPending({
          ...combat,
          couriers: combat.couriers.map((c) => ({ ...c })),
          enemies: combat.enemies.map((e) => ({
            ...e,
            cooldowns: { ...e.cooldowns },
            weaknesses: [...e.weaknesses],
          })),
          log: [...combat.log],
        });

  let guard = 0;
  while (
    (current.phase === 'enemy_pending' || current.phase === 'enemy_resolving') &&
    guard < 24
  ) {
    guard += 1;
    current = resolveNextEnemyStep(current, run, rng);
    aggregatedPopups.push(...current.lastPopups);
    aggregatedVfx.push(...current.lastVfx);
    if (current.thermalShockBanner) {
      banner = current.thermalShockBanner;
    }
  }

  return {
    ...current,
    lastPopups: aggregatedPopups,
    lastVfx: aggregatedVfx,
    thermalShockBanner: banner,
  };
}

// ============================================================================
// COMBAT REWARDS COMPUTATION
// ============================================================================

export function computeCombatRewards(
  run: RunState,
  combat: CombatState
): { scrip: number; marks: number; xp: number; manuals: number; ink: number } {
  const scripBonusPct = run.seals.reduce(
    (acc, s) => acc + (s.effect.scripBonusPercent ?? 0),
    0
  );
  const doranAlive = combat.couriers.some(
    (c) => c.alive && c.courierId === 'doran-flint'
  );
  const killedCount = combat.enemies.filter((e) => !e.alive && !e.fled).length;
  const mimicBonus = combat.enemies.some((e) => e.isMimic && !e.fled && !e.alive) ? 45 : 0;
  const doranBonus = doranAlive ? killedCount * 8 : 0;

  const baseScrip =
    combat.encounterType === 'boss'
      ? 52 + run.ward * 15
      : combat.encounterType === 'elite'
      ? 36 + run.ward * 10
      : 22 + run.ward * 6;
  const scrip = Math.round(
    (baseScrip + doranBonus + mimicBonus) * (1 + scripBonusPct / 100)
  );

  const world = WORLD_MAP[run.worldId] ?? WORLD_MAP['world-1'];
  const pactMarksBonusPct = run.activePactIds.reduce(
    (sum, pid) => sum + (BORDER_PACT_MAP[pid]?.marksBonusPercent ?? 0),
    0
  );
  const pactInkBonus = run.activePactIds.reduce(
    (sum, pid) => sum + (BORDER_PACT_MAP[pid]?.inkBonus ?? 0),
    0
  );
  const hazardMult = (1 + run.hazardTier * 0.25) * world.marksMultiplier * (1 + pactMarksBonusPct / 100);
  const baseMarks =
    combat.encounterType === 'boss'
      ? 85 + run.ward * 30
      : combat.encounterType === 'elite'
      ? 42 + run.ward * 14
      : 20 + run.ward * 7;
  const marks = Math.round(baseMarks * hazardMult) + (mimicBonus > 0 ? 35 : 0);

  const xp = combat.enemies.reduce((acc, e) => {
    if (e.fled) return acc;
    const arch = ENEMY_ARCHETYPES.find((a) => a.id === e.archetypeId);
    return acc + (arch?.xpReward ?? 24);
  }, 0);

  const manuals = combat.encounterType === 'boss' ? 2 : combat.encounterType === 'elite' ? 1 : 0;
  const ink =
    (combat.encounterType === 'boss'
      ? 18 + run.ward * 3
      : combat.encounterType === 'elite'
      ? 10 + run.ward * 2
      : 4) + pactInkBonus;

  return { scrip, marks, xp, manuals, ink };
}

// ============================================================================
// v6.0 COMBAT MECHANICS: FOLLOW-UP RELAY, BRACE & SHIFT, PRE-ATTACK FORECAST
// ============================================================================

export function executeRelayStrike(
  combat: CombatState,
  run: RunState,
  courierId: string,
  rng: () => number = Math.random
): CombatState {
  if (combat.phase !== 'player' || !combat.pendingRelay) return combat;
  if (!combat.pendingRelay.eligibleCourierIds.includes(courierId)) return combat;

  const next: CombatState = {
    ...combat,
    couriers: combat.couriers.map((c) => ({ ...c })),
    enemies: combat.enemies.map((e) => ({
      ...e,
      cooldowns: { ...e.cooldowns },
      weaknesses: [...e.weaknesses],
    })),
    log: [...combat.log],
    lastPopups: [],
    lastVfx: [],
    pendingRelay: null,
  };

  const courier = next.couriers.find((c) => c.courierId === courierId && c.alive);
  const target =
    next.enemies.find((e) => e.instanceId === combat.pendingRelay!.targetEnemyId && e.alive && !e.fled) ??
    next.enemies.find((e) => e.alive && !e.fled);
  if (!courier || !target) return next;

  const elemAdv = getElementAdvantage(courier.element, target.element, target.isBoss);
  const bondMult = courier.bondLevel >= 5 ? 1.15 : 1.0;
  const staggerMult = target.staggeredTurns > 0 ? 1.35 : 1.0;
  const relayDmg = Math.max(6, Math.round(courier.atk * 0.6 * elemAdv.mult * bondMult * staggerMult));

  let rem = relayDmg;
  if (target.shield > 0) {
    const abs = Math.min(target.shield, rem);
    target.shield -= abs;
    rem -= abs;
  }
  target.hp = Math.max(0, target.hp - rem);
  courier.ultGauge = Math.min(100, courier.ultGauge + 10);
  next.relayStrikesThisCombat += 1;
  next.biggestHitThisCombat = Math.max(next.biggestHitThisCombat, relayDmg);
  next.courierDamageDealt[courier.courierId] =
    (next.courierDamageDealt[courier.courierId] ?? 0) + relayDmg;

  next.lastPopups.push({
    id: uid('pop'),
    targetId: target.instanceId,
    text: `RELAY -${relayDmg}!`,
    tone: 'crit',
  });
  next.lastVfx.push({
    id: uid('vfx'),
    vfxType: 'relay_strike',
    sourceId: courier.courierId,
    targetIds: [target.instanceId],
    element: courier.element,
    calloutTitle: 'FOLLOW-UP RELAY',
    calloutActor: courier.name,
  });
  next.log.push({
    id: uid('log'),
    text: `RELAY STRIKE! ${courier.name} chained a free ${courier.element} assist on ${target.name} for ${relayDmg} damage (+10% Ult)!`,
    tone: 'combo',
  });

  if (target.hp <= 0 && target.alive) {
    target.alive = false;
    handleEnemyDeathTriggers(target, courier, next, next.lastPopups, next.log, rng);
  }

  const remainingFoes = next.enemies.filter((e) => e.alive && !e.fled);
  if (remainingFoes.length === 0) {
    next.phase = 'victory';
    next.log.push({
      id: uid('log'),
      text: 'All hostiles neutralized! Border clearance stamped.',
      tone: 'combo',
    });
    return next;
  }

  const nextReadyCourier = next.couriers.find((c) => c.alive && !c.actedThisTurn);
  if (!nextReadyCourier) {
    return beginEnemyTurnPending(next);
  }
  return next;
}

export function dismissPendingRelay(
  combat: CombatState,
  _run: RunState,
  _rng: () => number = Math.random
): CombatState {
  if (!combat.pendingRelay) return combat;
  const next: CombatState = { ...combat, pendingRelay: null };
  const nextReady = next.couriers.find((c) => c.alive && !c.actedThisTurn);
  if (!nextReady) {
    return beginEnemyTurnPending(next);
  }
  return next;
}

export function executeBraceAndShift(
  combat: CombatState,
  run: RunState,
  courierId: string,
  swapWithCourierId?: string,
  rng: () => number = Math.random
): CombatState {
  if (combat.phase !== 'player') return combat;

  const next: CombatState = {
    ...combat,
    couriers: combat.couriers.map((c) => ({ ...c })),
    enemies: combat.enemies.map((e) => ({
      ...e,
      cooldowns: { ...e.cooldowns },
      weaknesses: [...e.weaknesses],
    })),
    log: [...combat.log],
    lastPopups: [],
    lastVfx: [],
    pendingRelay: null,
  };

  const courier = next.couriers.find((c) => c.courierId === courierId);
  if (!courier || !courier.alive || courier.actedThisTurn || courier.stunTurns > 0) {
    return combat;
  }

  const shieldGain = Math.round(courier.def * 1.1 + 10);
  courier.bracedTurns = 1;
  courier.shield += shieldGain;
  courier.ultGauge = Math.min(100, courier.ultGauge + 10);
  courier.actedThisTurn = true;

  let swapText = '';
  if (swapWithCourierId && swapWithCourierId !== courierId) {
    const partner = next.couriers.find((c) => c.courierId === swapWithCourierId && c.alive);
    if (partner) {
      const oldRank = courier.rank;
      courier.rank = partner.rank;
      partner.rank = oldRank;
      swapText = ` & shifted with ${partner.name}`;
    }
  }

  next.lastPopups.push({
    id: uid('pop'),
    targetId: courier.courierId,
    text: `BRACED +${shieldGain} SHD`,
    tone: 'shield',
  });
  next.lastVfx.push({
    id: uid('vfx'),
    vfxType: 'vanguard_aegis',
    sourceId: courier.courierId,
    targetIds: [courier.courierId],
    calloutTitle: swapText ? 'BRACE & SHIFT' : 'BRACED GUARD',
    calloutActor: courier.name,
  });
  next.log.push({
    id: uid('log'),
    text: `${courier.name} braced (-35% DMG taken, +${shieldGain} Shield, +10% Ult)${swapText}.`,
    tone: 'ally',
  });

  const nextReadyCourier = next.couriers.find((c) => c.alive && !c.actedThisTurn);
  if (nextReadyCourier) {
    next.selectedCourierId = nextReadyCourier.courierId;
    return next;
  }
  return beginEnemyTurnPending(next);
}

export function previewCourierAction(
  combat: CombatState,
  courierId: string,
  actionType: 'basic' | 'tactical' | 'ultimate',
  targetEnemyId?: string
): ActionForecast | null {
  const courier = combat.couriers.find((c) => c.courierId === courierId && c.alive);
  if (!courier) return null;
  const def = COURIER_MAP[courierId];
  if (!def) return null;
  const ability =
    actionType === 'basic'
      ? def.basic
      : actionType === 'tactical'
      ? def.tacticals[courier.equippedTacticalIdx]
      : def.ultimates[courier.equippedUltIdx];
  if (!ability || !ability.damageMultiplier) return null;

  const livingEnemies = combat.enemies
    .filter((e) => e.alive && !e.fled)
    .sort((a, b) => a.rank - b.rank);
  let target =
    livingEnemies.find((e) => e.instanceId === (targetEnemyId ?? combat.selectedEnemyId)) ??
    livingEnemies[0];
  if (!target) return null;

  if (
    ability.target === 'single_enemy' &&
    ability.rangeType === 'melee' &&
    target.rank > 0 &&
    livingEnemies[0]?.rank === 0
  ) {
    target = livingEnemies[0];
  }

  const traits = getEffectiveTraitBonuses(courier.traitIds);
  const elemAdv = getElementAdvantage(courier.element, target.element, target.isBoss);

  let mult = ability.damageMultiplier * elemAdv.mult;
  if (combat.turn === 1 && traits.firstTurnAtkBonus > 0) mult *= 1 + traits.firstTurnAtkBonus / 100;
  if (actionType === 'ultimate' && traits.ultDamageBonus > 0) mult *= 1 + traits.ultDamageBonus / 100;
  if (courier.frostTurns > 0) mult *= 0.85;
  if (courier.stressState === 'virtuous') mult *= 1.2;
  if (courier.stressState === 'sanctioned') mult *= 0.85;
  if (ability.rangeType === 'melee' && target.rank === 0) mult *= 1.1;
  if (target.staggeredTurns > 0) mult *= 1.35;
  if (target.markedTurns > 0) mult *= 1.25;

  const baseDmg = Math.max(1, Math.round(courier.atk * mult));
  const critDmg = Math.max(baseDmg, Math.round(baseDmg * 1.4));

  let predictedReaction: ElementalReactionId | null = null;
  let bonusReactionDmg = 0;
  if (courier.element === 'Cinder' && target.venomStacks > 0) {
    predictedReaction = 'wildfire_detonation';
    bonusReactionDmg = Math.round(28 + target.venomStacks * 12 + courier.atk * 0.45);
  } else if (courier.element === 'Verdant' && target.frostTurns > 0) {
    predictedReaction = 'permafrost_root';
    bonusReactionDmg = Math.round(24 + courier.atk * 0.48);
  } else if (
    courier.element === 'Chrono' &&
    (target.burnStacks > 0 || target.frostTurns > 0 || target.venomStacks > 0)
  ) {
    predictedReaction = 'temporal_echo';
    bonusReactionDmg = Math.round((20 + courier.atk * 0.35) * 0.65);
  } else if (
    ((ability.appliesFrost || courier.element === 'Frost') && target.burnStacks > 0) ||
    (ability.appliesBurn && target.frostTurns > 0)
  ) {
    predictedReaction = 'thermal_shock';
    bonusReactionDmg = Math.round(32 + Math.max(1, target.burnStacks) * 14 + courier.atk * 0.5);
  }

  let hazardTriggered = false;
  let collisionTriggered = false;
  let bonusDispDmg = 0;
  const shiftDelta = ability.pushEnemy ? ability.pushEnemy : ability.pullEnemy ? -ability.pullEnemy : 0;
  if (shiftDelta !== 0 && target.rootTurns <= 0) {
    const maxRank = Math.max(0, livingEnemies.length - 1);
    const desiredRank = Math.max(0, Math.min(maxRank, target.rank + shiftDelta));
    if (desiredRank !== target.rank) {
      const occupant = livingEnemies.find(
        (other) => other.instanceId !== target!.instanceId && other.rank === desiredRank
      );
      if (occupant) {
        collisionTriggered = true;
        bonusDispDmg += Math.round(16 + courier.baseStats.str * 1.45);
      }
      if (desiredRank === combat.hazardRank) {
        hazardTriggered = true;
        bonusDispDmg += (WORLD_RANK_HAZARDS[combat.worldId] ?? WORLD_RANK_HAZARDS['world-1']).bonusDamage;
      }
    }
  }

  const minDmg = baseDmg + bonusReactionDmg + bonusDispDmg;
  const maxDmg = critDmg + bonusReactionDmg + bonusDispDmg;
  const isLethal = minDmg >= target.hp + target.shield;

  // v8.1 Riposte Forecast: warn if Melee hits a non-staggered Countering foe; reassure if Ranged/Arcane bypasses
  const hitPool = ability.target === 'all_enemies' ? livingEnemies : [target];
  const counteringFoes = hitPool.filter(
    (e) => e.alive && !e.fled && e.counterTurns > 0 && e.staggeredTurns === 0
  );
  const defMitigation = Math.min(0.32, courier.def * 0.01);
  const braceMult = courier.bracedTurns > 0 ? 0.65 : 1.0;
  const markMult = courier.markedTurns > 0 ? 1.25 : 1.0;
  const isMelee = ability.rangeType === 'melee';
  const triggersEnemyRiposte =
    isMelee &&
    counteringFoes.some(
      (e) => !(ability.target === 'single_enemy' && e.instanceId === target.instanceId && isLethal)
    );
  const bypassesEnemyRiposte = !isMelee && counteringFoes.length > 0;
  const estimatedRiposteDmg = triggersEnemyRiposte
    ? counteringFoes.reduce((sum, e) => {
        if (ability.target === 'single_enemy' && e.instanceId === target.instanceId && isLethal) {
          return sum;
        }
        const raw = Math.max(4, Math.round(e.atk * 0.55));
        return sum + Math.max(3, Math.round(raw * (1 - defMitigation) * braceMult * markMult));
      }, 0)
    : 0;

  return {
    minDmg,
    maxDmg,
    advantage: elemAdv.status,
    predictedReaction,
    isLethal,
    hazardTriggered,
    collisionTriggered,
    triggersEnemyRiposte,
    estimatedRiposteDmg,
    bypassesEnemyRiposte,
  };
}

// ============================================================================
// v6.0 RETENTION SYSTEMS: MILEAGE PASS, COURIER BOND & COMPENDIUM ARCHIVE
// ============================================================================

export function calculateRunMileageXp(run: RunState): number {
  const base = 40;
  const encounterXp = (run.encountersClearedThisRun ?? 0) * 18;
  const eliteXp = (run.elitesDefeatedThisRun ?? 0) * 30;
  const sovereignXp = run.sovereignBossDefeatedThisRun ? 95 : 0;
  const victoryBonus = run.outcome === 'victory' ? 65 : 0;
  const reactionXp = (run.reactionsTriggered ?? 0) * 6;
  return base + encounterXp + eliteXp + sovereignXp + victoryBonus + reactionXp;
}

export function claimMileageTier(
  save: PlayerSaveState,
  tierNumber: number
): PlayerSaveState {
  const tierDef = MILEAGE_TIERS.find((t) => t.tier === tierNumber);
  if (!tierDef) return save;
  if (save.mileageXp < tierDef.xpRequired) return save;
  if (save.claimedMileageTiers.includes(tierNumber)) return save;

  const nextTrims =
    tierDef.reward.trim && !save.unlockedTrims.includes(tierDef.reward.trim)
      ? [...save.unlockedTrims, tierDef.reward.trim]
      : save.unlockedTrims;

  return {
    ...save,
    mintMarks: save.mintMarks + (tierDef.reward.marks ?? 0),
    auditInk: save.auditInk + (tierDef.reward.ink ?? 0),
    fieldManuals: save.fieldManuals + (tierDef.reward.manuals ?? 0),
    vaultVouchers: save.vaultVouchers + (tierDef.reward.vouchers ?? 0),
    unlockedTrims: nextTrims,
    claimedMileageTiers: [...save.claimedMileageTiers, tierNumber],
  };
}

export function equipPassportTrim(
  save: PlayerSaveState,
  trim: PassportCoverTrim
): PlayerSaveState {
  if (!save.unlockedTrims.includes(trim)) return save;
  return { ...save, passportTrim: trim };
}

export function addCourierBondXp(
  save: PlayerSaveState,
  courierIds: string[],
  xpAmount: number
): PlayerSaveState {
  if (xpAmount <= 0 || courierIds.length === 0) return save;
  const nextBonds = { ...save.courierBonds };
  for (const cid of courierIds) {
    const rosterEntry = save.roster[cid];
    if (!rosterEntry) continue;
    const prev = nextBonds[cid] ?? { xp: 0, level: 1 };
    // Archival Foil Edition Couriers enjoy a subtle +3% Bond XP prestige bonus (min +1)
    const foilBonus = rosterEntry.hasFoil ? Math.max(1, Math.round(xpAmount * 0.03)) : 0;
    const xp = prev.xp + xpAmount + foilBonus;
    nextBonds[cid] = {
      xp,
      level: getBondLevelFromXp(xp),
    };
  }
  return { ...save, courierBonds: nextBonds };
}

export function recordCompendiumDiscovery(
  save: PlayerSaveState,
  kind: 'enemies' | 'seals' | 'traits' | 'reactions',
  ids: string[]
): PlayerSaveState {
  if (ids.length === 0) return save;
  const comp = save.compendium ?? {
    enemies: [],
    seals: [],
    traits: [],
    reactions: [],
    claimedIds: [],
  };
  let changed = false;
  if (kind === 'reactions') {
    const nextList = [...comp.reactions];
    for (const id of ids as ElementalReactionId[]) {
      if (!nextList.includes(id)) {
        nextList.push(id);
        changed = true;
      }
    }
    if (!changed) return save;
    return { ...save, compendium: { ...comp, reactions: nextList } };
  }
  const current = comp[kind];
  const nextList = [...current];
  for (const id of ids) {
    if (id && !nextList.includes(id)) {
      nextList.push(id);
      changed = true;
    }
  }
  if (!changed) return save;
  return { ...save, compendium: { ...comp, [kind]: nextList } };
}

export function claimCompendiumEntry(
  save: PlayerSaveState,
  entryKey: string
): PlayerSaveState {
  const comp = save.compendium;
  if (!comp || comp.claimedIds.includes(entryKey)) return save;
  const [prefix, id] = entryKey.split(':');
  const discovered =
    (prefix === 'enemy' && comp.enemies.includes(id)) ||
    (prefix === 'seal' && comp.seals.includes(id)) ||
    (prefix === 'trait' && comp.traits.includes(id)) ||
    (prefix === 'reaction' && comp.reactions.includes(id as ElementalReactionId));
  if (!discovered) return save;

  return {
    ...save,
    mintMarks: save.mintMarks + 15,
    compendium: {
      ...comp,
      claimedIds: [...comp.claimedIds, entryKey],
    },
  };
}

// ============================================================================
// VISABOUND v7.0 — BEARER PROFILE, ITINERARIES, DIPLOMATIC REGISTRY,
// CONSULAR ESCORTS, CALIBRATION DUELS, JOINT RAIDS & RELIC SYNTHESIS FORGE
// ============================================================================

export function updateBearerProfile(
  save: PlayerSaveState,
  patch: Partial<BearerProfile>
): PlayerSaveState {
  const nextProfile: BearerProfile = {
    ...save.profile,
    ...patch,
    callsign:
      patch.callsign !== undefined
        ? patch.callsign.trim().slice(0, 18) || save.profile.callsign
        : save.profile.callsign,
    motto:
      patch.motto !== undefined
        ? patch.motto.slice(0, 80)
        : save.profile.motto,
    pinnedStampIds:
      patch.pinnedStampIds !== undefined
        ? patch.pinnedStampIds.slice(0, 3)
        : save.profile.pinnedStampIds,
  };
  return {
    ...save,
    profile: nextProfile,
  };
}

export function getBearerPassportCode(save: PlayerSaveState): string {
  const showcaseId = save.profile.showcaseCourierId || save.activeSquad[0] || 'kael-vance';
  const def = COURIER_MAP[showcaseId] ?? COURIER_MAP['kael-vance'];
  const prog = save.roster[showcaseId] ?? createDefaultCourierProgress(def);
  const unlockedIds = save.unlockedStamps.map((s) => s.id);
  const stats = computeCourierStats(def, prog, unlockedIds, [], 0, save.courierBonds?.[showcaseId]?.level ?? 1);
  return encodeVisaboundPassportCode(save, {
    atk: stats.atk,
    def: stats.def,
    maxHp: stats.maxHp,
  });
}

export function saveTravelItinerary(
  save: PlayerSaveState,
  slotIndex: number,
  customName?: string
): PlayerSaveState {
  if (slotIndex < 0 || slotIndex >= 3) return save;
  const nextItins = save.itineraries.map((it, idx) =>
    idx === slotIndex
      ? {
          ...it,
          name: (customName ?? it.name).trim().slice(0, 24) || it.name,
          squadIds: [...save.activeSquad],
          pactIds: [...save.selectedPactIds],
        }
      : it
  );
  return { ...save, itineraries: nextItins };
}

export function loadTravelItinerary(
  save: PlayerSaveState,
  slotIndex: number
): PlayerSaveState {
  const preset = save.itineraries[slotIndex];
  if (!preset) return save;
  const validSquad = preset.squadIds.filter((cid) => Boolean(save.roster[cid]));
  if (validSquad.length !== 3) return save;
  return {
    ...save,
    activeSquad: [...validSquad],
    selectedPactIds: preset.pactIds.slice(0, 2),
  };
}

export function registerFellowEnvoy(
  save: PlayerSaveState,
  envoyInput: FellowEnvoy
): { ok: true; save: PlayerSaveState; envoy: FellowEnvoy } | { ok: false; error: string } {
  const trimmedTargetCode = envoyInput.passportCode.trim();
  const normalizedTargetCode = trimmedTargetCode.toUpperCase();
  const normalizedOwnSerial = save.playerSerialId.trim().toUpperCase();
  const ownShareCode = getBearerPassportCode(save).trim();
  if (
    normalizedTargetCode === normalizedOwnSerial ||
    trimmedTargetCode === ownShareCode
  ) {
    return { ok: false, error: "That's your own Passport ID." };
  }
  const cleanEnvoy: FellowEnvoy = {
    ...envoyInput,
    isNpc: false,
  };
  const existingIdx = save.fellowEnvoys.findIndex(
    (e) =>
      e.id === cleanEnvoy.id ||
      e.passportCode.trim().toUpperCase() === normalizedTargetCode
  );
  const nextList =
    existingIdx >= 0
      ? save.fellowEnvoys.map((e, i) =>
          i === existingIdx
            ? {
                ...cleanEnvoy,
                lastPostcardSentDate: e.lastPostcardSentDate,
                lastPostcardClaimedDate: e.lastPostcardClaimedDate,
                duelWins: e.duelWins,
              }
            : e
        )
      : [cleanEnvoy, ...save.fellowEnvoys];
  return {
    ok: true,
    envoy: cleanEnvoy,
    save: {
      ...save,
      fellowEnvoys: nextList,
    },
  };
}

export function registerFellowEnvoyByCode(
  save: PlayerSaveState,
  rawCode: string
): { ok: true; save: PlayerSaveState; envoy: FellowEnvoy } | { ok: false; error: string } {
  const decoded = decodeVisaboundPassportCode(rawCode);
  if (!decoded.ok) return decoded;
  return registerFellowEnvoy(save, decoded.envoy);
}

export function removeFellowEnvoy(save: PlayerSaveState, envoyId: string): PlayerSaveState {
  const target = save.fellowEnvoys.find((e) => e.id === envoyId);
  if (!target) return save;
  return {
    ...save,
    fellowEnvoys: save.fellowEnvoys.filter((e) => e.id !== envoyId),
    selectedEscortEnvoyId:
      save.selectedEscortEnvoyId === envoyId ? null : save.selectedEscortEnvoyId,
  };
}

export function selectConsularEscort(
  save: PlayerSaveState,
  envoyId: string | null
): PlayerSaveState {
  if (envoyId === null) {
    return { ...save, selectedEscortEnvoyId: null };
  }
  const exists = save.fellowEnvoys.some((e) => e.id === envoyId);
  if (!exists) return save;
  return { ...save, selectedEscortEnvoyId: envoyId };
}

export function exchangeAllPostcards(
  save: PlayerSaveState,
  todayStr: string = getTodayDateStr()
): {
  save: PlayerSaveState;
  exchangedCount: number;
  marksEarned: number;
  inkEarned: number;
  bondXpEarned: number;
} {
  let exchangedCount = 0;
  const nextEnvoys = save.fellowEnvoys.map((e) => {
    if (e.lastPostcardSentDate !== todayStr) {
      exchangedCount += 1;
      return {
        ...e,
        lastPostcardSentDate: todayStr,
        lastPostcardClaimedDate: todayStr,
      };
    }
    return e;
  });

  if (exchangedCount === 0) {
    return { save, exchangedCount: 0, marksEarned: 0, inkEarned: 0, bondXpEarned: 0 };
  }

  const marksEarned = exchangedCount * 10;
  const inkEarned = Math.max(1, Math.floor(exchangedCount / 2));
  const bondXpEarned = exchangedCount * 8;

  let nextSave: PlayerSaveState = {
    ...save,
    mintMarks: save.mintMarks + marksEarned,
    auditInk: save.auditInk + inkEarned,
    fellowEnvoys: nextEnvoys,
  };
  nextSave = addCourierBondXp(nextSave, nextSave.activeSquad, bondXpEarned);
  return { save: nextSave, exchangedCount, marksEarned, inkEarned, bondXpEarned };
}

export function executeEscortAssistStrike(
  combat: CombatState
): CombatState {
  if (combat.phase !== 'player' || !combat.escort || combat.escort.assistUsed || combat.escort.swappedIn) {
    return combat;
  }
  const target =
    combat.enemies.find((e) => e.instanceId === combat.selectedEnemyId && e.alive) ??
    combat.enemies.find((e) => e.alive);
  if (!target) return combat;

  const next: CombatState = {
    ...combat,
    escort: { ...combat.escort, assistUsed: true },
    enemies: combat.enemies.map((e) => ({ ...e })),
    couriers: combat.couriers.map((c) => ({ ...c })),
    log: [...combat.log],
    lastPopups: [],
    lastVfx: [],
  };
  const liveTarget = next.enemies.find((e) => e.instanceId === target.instanceId)!;
  const escortUnit = next.escort!.courier;
  const rawDmg = Math.max(18, Math.round(escortUnit.atk * 1.45));

  let remaining = rawDmg;
  if (liveTarget.shield > 0) {
    const abs = Math.min(liveTarget.shield, remaining);
    liveTarget.shield -= abs;
    remaining -= abs;
  }
  liveTarget.hp = Math.max(0, liveTarget.hp - remaining);
  if (liveTarget.guardPips > 0 && liveTarget.hp > 0) {
    liveTarget.guardPips = Math.max(0, liveTarget.guardPips - 1);
    if (liveTarget.guardPips === 0) {
      liveTarget.staggeredTurns = 1;
      next.guardsBreachedThisCombat += 1;
    }
  }
  if (liveTarget.hp <= 0) {
    liveTarget.alive = false;
  }
  next.biggestHitThisCombat = Math.max(next.biggestHitThisCombat, rawDmg);
  if (next.isJointRaid) {
    next.raidDamageDealt = (next.raidDamageDealt ?? 0) + rawDmg;
  }

  // Grant small diplomatic shield to squad
  for (const c of next.couriers) {
    if (c.alive) c.shield += 10;
  }

  next.lastPopups.push({
    id: uid('pop'),
    targetId: liveTarget.instanceId,
    text: `ESCORT -${rawDmg}!`,
    tone: 'crit',
  });
  next.lastVfx.push({
    id: uid('vfx'),
    vfxType: 'relay_strike',
    targetIds: [liveTarget.instanceId],
    element: escortUnit.element,
    calloutTitle: `CONSULAR ESCORT · ${next.escort!.envoyName}`,
    calloutActor: escortUnit.name,
  });
  next.log.push({
    id: uid('log'),
    text: `CONSULAR ESCORT! ${escortUnit.name} (${next.escort!.envoyName}) strikes ${liveTarget.name} for ${rawDmg} damage & shields squad +10!`,
    tone: 'combo',
  });

  if (next.enemies.every((e) => !e.alive || e.fled)) {
    next.phase = 'victory';
  }
  return next;
}

export function swapEscortForDownedCourier(
  combat: CombatState,
  downedCourierId: string
): CombatState {
  if (combat.phase !== 'player' || !combat.escort || combat.escort.swappedIn) {
    return combat;
  }
  const downedIdx = combat.couriers.findIndex(
    (c) => c.courierId === downedCourierId && !c.alive
  );
  if (downedIdx < 0) return combat;

  const escortCourier: CombatCourier = {
    ...combat.escort.courier,
    rank: combat.couriers[downedIdx].rank,
    actedThisTurn: false,
    alive: true,
  };
  const nextCouriers = combat.couriers.map((c, i) => (i === downedIdx ? escortCourier : c));

  return {
    ...combat,
    escort: { ...combat.escort, swappedIn: true, assistUsed: true },
    couriers: nextCouriers,
    selectedCourierId: escortCourier.courierId,
    lastPopups: [
      {
        id: uid('pop'),
        targetId: escortCourier.courierId,
        text: 'ESCORT DEPLOYED!',
        tone: 'passive',
      },
    ],
    log: [
      ...combat.log,
      {
        id: uid('log'),
        text: `${escortCourier.name} (${combat.escort.envoyName}) stepped onto the line to replace a downed Courier!`,
        tone: 'ally',
      },
    ],
  };
}

export function createCalibrationDuelCombat(
  save: PlayerSaveState,
  envoy: FellowEnvoy | null,
  rng: () => number = Math.random
): CombatState {
  const tempRun = startRun(save, 0, 'standard', rng, { worldId: save.currentWorldId });
  const baseCombat = createCombatEncounter(save, { ...tempRun, escortEnvoyId: null }, 'skirmish', rng);

  const isMirror = envoy === null;
  const opponentId = isMirror ? 'self-mirror' : envoy.id;
  const opponentCallsign = isMirror
    ? `${save.profile.callsign} (Mirror)`
    : envoy.callsign;
  const opponentMotto = isMirror
    ? 'Calibrate your active squad against its own mirror dossier.'
    : envoy.motto;
  const avgOwnLevel = Math.max(
    1,
    Math.round(
      save.activeSquad.reduce((acc, cid) => acc + (save.roster[cid]?.level ?? 1), 0) /
        Math.max(1, save.activeSquad.length)
    )
  );
  const defenseLevel = isMirror ? avgOwnLevel : Math.max(1, envoy.defenseLevel);

  // Build 3 enemy CombatEnemies from the Fellow Envoy's 3-Courier Defense Squad (or Mirror active squad)
  const defenseIds = isMirror
    ? save.activeSquad.length === 3
      ? save.activeSquad
      : ['kael-vance', 'lyra-ash', 'tamsin-reed']
    : envoy.defenseSquadIds.length === 3
    ? envoy.defenseSquadIds
    : ['kael-vance', 'lyra-ash', 'tamsin-reed'];

  const duelEnemies: CombatEnemy[] = defenseIds.map((cid, idx) => {
    const def = COURIER_MAP[cid] ?? COURIER_MAP['kael-vance'];
    const lvScale = 1 + (defenseLevel - 1) * 0.08;
    const maxHp = Math.round((def.baseHp + 35) * lvScale);
    const atk = Math.round((def.baseAtk + 4) * lvScale);
    const skills: EnemySkillDef[] = [
      {
        id: `duel-basic-${cid}`,
        name: def.basic.name,
        description: `${def.name}'s signature opening strike.`,
        icon: 'slash',
        target: 'single_ally',
        cooldown: 0,
        damageMultiplier: 1.0,
        vfxType: 'enemy_slash',
      },
      {
        id: `duel-tac-${cid}`,
        name: def.tacticals[0].name,
        description: `${def.name}'s tactical border maneuver.`,
        icon: def.role === 'Vanguard' || def.role === 'Warden' ? 'shield' : 'heavy',
        target: def.tacticals[0].target === 'all_enemies' ? 'all_allies' : def.role === 'Vanguard' ? 'self' : 'single_ally',
        cooldown: 2,
        damageMultiplier: def.role === 'Vanguard' ? 0.75 : 1.25,
        shieldMultiplier: def.role === 'Vanguard' || def.role === 'Warden' ? 1.15 : undefined,
        appliesBurnToAlly: def.element === 'Cinder' ? 2 : undefined,
        appliesFrostToAlly: def.element === 'Frost' ? 1 : undefined,
        appliesStressToAlly: def.element === 'Chrono' ? 12 : undefined,
        vfxType: def.tacticals[0].target === 'all_enemies' ? 'enemy_aoe' : 'enemy_stamp',
      },
    ];
    const enemy: CombatEnemy = {
      instanceId: `duel-${idx}-${cid}`,
      archetypeId: `envoy-courier:${cid}`,
      name: isMirror ? `${def.name} (Mirror)` : `${def.name} (Ghost)`,
      title: isMirror ? 'Mirror Calibration Squad' : `${opponentCallsign}'s Defense`,
      isElite: idx === 0,
      isBoss: false,
      element: def.element,
      artVariant: `courier:${cid}`,
      rank: idx,
      maxHp,
      hp: maxHp,
      atk,
      shield: idx === 0 ? 18 : 0,
      maxGuardPips: idx === 0 ? 3 : 2,
      guardPips: idx === 0 ? 3 : 2,
      weaknesses: [
        def.element === 'Cinder'
          ? 'Frost'
          : def.element === 'Frost'
          ? 'Verdant'
          : def.element === 'Verdant'
          ? 'Cinder'
          : 'Displacement',
      ],
      staggeredTurns: 0,
      burnStacks: 0,
      frostTurns: 0,
      venomStacks: 0,
      rootTurns: 0,
      bleedStacks: 0,
      markedTurns: 0,
      weakTurns: 0,
      counterTurns: 0,
      affixes: [],
      phase: 1,
      skills,
      cooldowns: {},
      plannedAction: { skill: skills[0], value: atk },
      alive: true,
    };
    enemy.plannedAction = selectOptimalEnemySkill(enemy, [], baseCombat.couriers, rng);
    return enemy;
  });

  return {
    ...baseCombat,
    encounterType: 'elite',
    isCalibrationDuel: true,
    duelEnvoyId: opponentId,
    duelEnvoyName: opponentCallsign,
    enemies: duelEnemies,
    selectedEnemyId: duelEnemies[0]?.instanceId ?? '',
    bossBanter: {
      speaker: opponentCallsign,
      text: isMirror
        ? `${opponentMotto}`
        : `"${opponentMotto}" — Embassy Calibration Protocol active!`,
      phase: 1,
    },
    log: [
      {
        id: uid('log'),
        text: isMirror
          ? `MIRROR CALIBRATION SPARRING! Testing your active squad against its own mirror formation.`
          : `EMBASSY CALIBRATION DUEL! Challenging ${opponentCallsign}'s 3-Courier Ghost Defense Squad.`,
        tone: 'combo',
      },
    ],
  };
}

export function completeCalibrationDuel(
  save: PlayerSaveState,
  envoyId: string,
  won: boolean
): { save: PlayerSaveState; marksEarned: number; newlyUnlockedStamps: string[] } {
  if (!won) {
    return { save, marksEarned: 15, newlyUnlockedStamps: [] };
  }
  const marksEarned = 60;
  const nextSave: PlayerSaveState = {
    ...save,
    mintMarks: save.mintMarks + marksEarned,
    calibrationDuelsWon: (save.calibrationDuelsWon ?? 0) + 1,
    fellowEnvoys: save.fellowEnvoys.map((e) =>
      e.id === envoyId ? { ...e, duelWins: e.duelWins + 1 } : e
    ),
  };
  const evaluated = evaluateVisaStamps(nextSave);
  return {
    save: evaluated.save,
    marksEarned,
    newlyUnlockedStamps: evaluated.newlyUnlocked,
  };
}

export function createJointRaidCombat(
  save: PlayerSaveState,
  envoy: FellowEnvoy | null,
  rng: () => number = Math.random
): CombatState {
  const tempRun = startRun(save, 0, 'standard', rng, { worldId: save.currentWorldId });
  const baseCombat = createCombatEncounter(
    save,
    { ...tempRun, escortEnvoyId: envoy ? envoy.id : null },
    'boss',
    rng
  );

  const raidBossSkills: EnemySkillDef[] = [
    {
      id: 'titan-embargo-slam',
      name: 'Embargo Piston Slam',
      description: 'Crushes the frontline with heavy iron force.',
      icon: 'heavy',
      target: 'single_ally',
      cooldown: 0,
      damageMultiplier: 1.15,
      appliesStressToAlly: 10,
      vfxType: 'enemy_stamp',
    },
    {
      id: 'titan-tariff-barrage',
      name: 'Tariff Cinder Barrage',
      description: 'Sweeps the entire squad with embers & frost mist.',
      icon: 'aoe',
      target: 'all_allies',
      cooldown: 2,
      damageMultiplier: 0.72,
      appliesBurnToAlly: 2,
      vfxType: 'enemy_aoe',
    },
    {
      id: 'titan-vault-plating',
      name: 'Brass Vault Plating',
      description: 'Reinforces armor plates with a heavy Shield.',
      icon: 'shield',
      target: 'self',
      cooldown: 3,
      shieldMultiplier: 1.4,
      vfxType: 'enemy_shield',
    },
  ];

  const titanHp = Math.max(450, save.raidProgress.bossMaxHp - save.raidProgress.totalDamageDealt);
  const titan: CombatEnemy = {
    instanceId: 'border-titan-raid-boss',
    archetypeId: 'border-titan-colossus',
    name: save.raidProgress.bossName,
    title: envoy ? 'Joint Transit Dispatch · 6-Turn Window' : 'Solo Border Titan Dispatch · 6-Turn Window',
    isElite: true,
    isBoss: true,
    element: 'Cinder',
    artVariant: 'boss_cinderveil',
    rank: 0,
    maxHp: titanHp,
    hp: titanHp,
    atk: 26,
    shield: 40,
    maxGuardPips: 5,
    guardPips: 5,
    weaknesses: ['Frost', 'Chrono', 'Verdant'],
    staggeredTurns: 0,
    burnStacks: 0,
    frostTurns: 0,
    venomStacks: 0,
    rootTurns: 0,
    bleedStacks: 0,
    markedTurns: 0,
    weakTurns: 0,
    counterTurns: 0,
    affixes: [],
    phase: 1,
    skills: raidBossSkills,
    cooldowns: {},
    plannedAction: { skill: raidBossSkills[0], value: 28 },
    alive: true,
  };
  titan.plannedAction = selectOptimalEnemySkill(titan, [titan], baseCombat.couriers, rng);

  return {
    ...baseCombat,
    encounterType: 'boss',
    isJointRaid: true,
    raidEnvoyId: envoy ? envoy.id : 'solo-dispatch',
    raidEnvoyName: envoy ? envoy.callsign : 'Solo Dispatch',
    raidTurnLimit: 6,
    raidDamageDealt: 0,
    enemies: [titan],
    selectedEnemyId: titan.instanceId,
    bossBanter: {
      speaker: titan.name,
      text: envoy
        ? `6-Turn Joint Dispatch window open! Partner ${envoy.callsign} will file synchronized artillery support.`
        : `6-Turn Solo Border Titan Dispatch open! Push maximum damage before the border seal closes.`,
      phase: 1,
    },
    log: [
      {
        id: uid('log'),
        text: envoy
          ? `JOINT TRANSIT DISPATCH! Deal maximum damage to ${titan.name} within 6 turns alongside ${envoy.callsign}.`
          : `SOLO BORDER TITAN DISPATCH! Deal maximum damage to ${titan.name} within 6 turns.`,
        tone: 'combo',
      },
    ],
  };
}

export function recordJointRaidDispatch(
  save: PlayerSaveState,
  envoyId: string | null,
  playerDamage: number,
  rng: () => number = Math.random
): {
  save: PlayerSaveState;
  partnerDamage: number;
  combinedDamage: number;
  newlyUnlockedStamps: string[];
} {
  const isSolo = !envoyId || envoyId === 'solo-dispatch';
  const envoy = !isSolo ? save.fellowEnvoys.find((e) => e.id === envoyId) : undefined;
  const partnerPower = envoy
    ? Math.round(envoy.showcaseCourier.atk * 5.2 + envoy.showcaseCourier.level * 14)
    : 0;
  const variance = 0.88 + rng() * 0.24;
  const partnerDamage = envoy ? Math.max(95, Math.round(partnerPower * variance)) : 0;
  const safePlayerDamage = Math.max(0, Math.round(playerDamage));
  const combinedDamage = safePlayerDamage + partnerDamage;
  const today = getTodayDateStr();

  const currentRaid =
    save.raidProgress.weekKey === getCurrentWeekKey()
      ? save.raidProgress
      : createInitialJointRaidState();

  const nextRaid = {
    ...currentRaid,
    totalDamageDealt: Math.min(
      currentRaid.bossMaxHp,
      currentRaid.totalDamageDealt + combinedDamage
    ),
    dispatchesToday:
      currentRaid.lastDispatchDate === today ? currentRaid.dispatchesToday + 1 : 1,
    lastDispatchDate: today,
    partnerHistory: [
      {
        envoyId: envoy?.id ?? 'solo-dispatch',
        envoyName: envoy?.callsign ?? 'Solo Dispatch',
        playerDamage: safePlayerDamage,
        partnerDamage,
        date: today,
      },
      ...currentRaid.partnerHistory.slice(0, 9),
    ],
  };

  const nextSave: PlayerSaveState = {
    ...save,
    mintMarks: save.mintMarks + 35,
    jointDispatchesCompleted: (save.jointDispatchesCompleted ?? 0) + 1,
    raidProgress: nextRaid,
  };
  const evaluated = evaluateVisaStamps(nextSave);
  return {
    save: evaluated.save,
    partnerDamage,
    combinedDamage,
    newlyUnlockedStamps: evaluated.newlyUnlocked,
  };
}

export function claimJointRaidChest(
  save: PlayerSaveState,
  chestId: string
): PlayerSaveState {
  const chestIdx = JOINT_RAID_MILESTONES.findIndex((c) => c.id === chestId);
  const chest = chestIdx >= 0 ? JOINT_RAID_MILESTONES[chestIdx] : null;
  if (!chest) return save;
  if (save.raidProgress.claimedChestIds.includes(chestId)) return save;
  if (save.raidProgress.totalDamageDealt < chest.threshold) return save;

  const bonusFoilShards = [12, 18, 25, 35][chestIdx] ?? 15;
  return {
    ...save,
    mintMarks: save.mintMarks + chest.marks,
    auditInk: save.auditInk + chest.ink,
    fieldManuals: save.fieldManuals + chest.manuals,
    vaultVouchers: save.vaultVouchers + chest.vouchers,
    foilShards: (save.foilShards ?? 0) + bonusFoilShards,
    raidProgress: {
      ...save.raidProgress,
      claimedChestIds: [...save.raidProgress.claimedChestIds, chestId],
    },
  };
}

export function synthesizeRunSeals(
  run: RunState,
  save: PlayerSaveState,
  indexA: number,
  indexB: number
): { ok: true; run: RunState; forged: WardSealDef } | { ok: false; error: string } {
  if (indexA === indexB) {
    return { ok: false, error: 'Select two different Ward Seals to synthesize.' };
  }
  const sealA = run.seals[indexA];
  const sealB = run.seals[indexB];
  if (!sealA || !sealB) {
    return { ok: false, error: 'Selected Ward Seal not found.' };
  }
  if (!canSynthesizeSeals(sealA, sealB)) {
    return {
      ok: false,
      error: 'Only non-cursed Standard or Rare Ward Seals can be fused in the Synthesis Forge.',
    };
  }
  const forged = synthesizeTwoSeals(sealA, sealB);
  const remaining = run.seals.filter((_, idx) => idx !== indexA && idx !== indexB);
  const baseRun: RunState = {
    ...run,
    seals: remaining,
    synthesizedSealsCount: (run.synthesizedSealsCount ?? 0) + 1,
  };
  const updatedRun = addWardSealToRun(baseRun, save, forged);
  return { ok: true, run: updatedRun, forged };
}

// ============================================================================
// VISABOUND v8.0 — OFFICIAL OBSERVATIONS, ARCHIVAL FOIL & DUTY-FREE EXCHANGE
// ============================================================================

export function appendOfficialObservation(
  save: PlayerSaveState,
  code: string,
  text: string
): PlayerSaveState {
  const entry: OfficialObservationEntry = {
    id: uid('obs'),
    date: getTodayDateStr(),
    code,
    text,
  };
  return {
    ...save,
    officialObservations: [entry, ...(save.officialObservations ?? [])].slice(0, 12),
  };
}

export function toggleCourierFoil(
  save: PlayerSaveState,
  courierId: string,
  useFoil?: boolean
): PlayerSaveState {
  const existing = save.roster[courierId];
  if (!existing || !existing.hasFoil) return save;
  const nextVal = typeof useFoil === 'boolean' ? useFoil : !existing.useFoil;
  return {
    ...save,
    roster: {
      ...save.roster,
      [courierId]: {
        ...existing,
        useFoil: nextVal,
      },
    },
  };
}

export function craftCourierFoil(
  save: PlayerSaveState,
  courierId: string
): { ok: true; save: PlayerSaveState; cost: number } | { ok: false; error: string } {
  const def = COURIER_MAP[courierId];
  const existing = save.roster[courierId];
  if (!def || !existing) {
    return { ok: false, error: 'Courier must be recruited before stamping Archival Foil.' };
  }
  if (existing.hasFoil) {
    return { ok: false, error: `${def.name} already holds an Archival Foil Edition.` };
  }
  const cost = FOIL_CRAFT_COST_BY_RARITY[def.rarity];
  const shards = save.foilShards ?? 0;
  if (shards < cost) {
    return {
      ok: false,
      error: `Requires ${cost} Consular Foil Shards (you have ${shards}).`,
    };
  }
  const updated = appendOfficialObservation(
    {
      ...save,
      foilShards: shards - cost,
      roster: {
        ...save.roster,
        [courierId]: {
          ...existing,
          hasFoil: true,
          useFoil: true,
        },
      },
    },
    'FOIL-MINT',
    `Minted Archival Foil Edition for ${def.name} at Duty-Free Exchange.`
  );
  return { ok: true, save: updated, cost };
}

export function refreshDutyFreeShop(
  save: PlayerSaveState,
  dateStr: string = getTodayDateStr()
): PlayerSaveState {
  if (save.dutyFreeShop && save.dutyFreeShop.dateStr === dateStr) {
    return save;
  }
  return {
    ...save,
    dutyFreeShop: createInitialDutyFreeShop(
      dateStr,
      Object.keys(save.roster),
      save.equipmentInventory
    ),
  };
}

export function buyDutyFreeSupply(
  save: PlayerSaveState,
  supplyId: string
): { ok: true; save: PlayerSaveState; message: string } | { ok: false; error: string } {
  const fresh = refreshDutyFreeShop(save);
  const item = DUTY_FREE_SUPPLIES.find((s) => s.id === supplyId);
  if (!item) return { ok: false, error: 'Supply item not found.' };
  const boughtToday = fresh.dutyFreeShop.supplyPurchasesToday[supplyId] ?? 0;
  if (boughtToday >= item.dailyLimit) {
    return { ok: false, error: `Daily quota reached (${item.dailyLimit}/${item.dailyLimit}).` };
  }
  if (item.grant.graceStamp && fresh.dailyCheckIn.graceStampAvailable) {
    return { ok: false, error: 'You already hold an active Grace Stamp.' };
  }
  if (fresh.mintMarks < item.priceMarks) {
    return { ok: false, error: `Requires ${item.priceMarks} Mint Marks.` };
  }

  const nextSave: PlayerSaveState = {
    ...fresh,
    mintMarks: fresh.mintMarks - item.priceMarks,
    fieldManuals: fresh.fieldManuals + (item.grant.fieldManuals ?? 0),
    auditInk: fresh.auditInk + (item.grant.auditInk ?? 0),
    bonusStartingScoutFlares:
      (fresh.bonusStartingScoutFlares ?? 0) + (item.grant.bonusScoutFlares ?? 0),
    vaultVouchers: fresh.vaultVouchers + (item.grant.vaultVouchers ?? 0),
    dailyCheckIn: item.grant.graceStamp
      ? { ...fresh.dailyCheckIn, graceStampAvailable: true }
      : fresh.dailyCheckIn,
    dutyFreeShop: {
      ...fresh.dutyFreeShop,
      supplyPurchasesToday: {
        ...fresh.dutyFreeShop.supplyPurchasesToday,
        [supplyId]: boughtToday + 1,
      },
    },
  };
  return { ok: true, save: nextSave, message: `Purchased ${item.name}.` };
}

export function buyDutyFreeRequisition(
  save: PlayerSaveState,
  offerId: string,
  rng: () => number = Math.random
): { ok: true; save: PlayerSaveState; message: string } | { ok: false; error: string } {
  const fresh = refreshDutyFreeShop(save);
  const offer = fresh.dutyFreeShop.requisitionOffers.find((o) => o.id === offerId);
  if (!offer) return { ok: false, error: 'Requisition offer not found.' };
  if (offer.purchased) return { ok: false, error: 'Offer already requisitioned today.' };
  if (fresh.mintMarks < offer.priceMarks) {
    return { ok: false, error: `Requires ${offer.priceMarks} Mint Marks.` };
  }

  let nextMarks = fresh.mintMarks - offer.priceMarks;
  let nextInk = fresh.auditInk;
  let nextManuals = fresh.fieldManuals;
  let nextFoilShards = fresh.foilShards ?? 0;
  const nextEquipment = [...fresh.equipmentInventory];
  const nextRoster = { ...fresh.roster };
  let message = `Requisitioned ${offer.name}.`;

  if (offer.kind === 'charter' && offer.targetId) {
    if (!nextEquipment.includes(offer.targetId)) {
      nextEquipment.push(offer.targetId);
    } else {
      nextInk += 30;
      message = `${offer.name} duplicate converted to +30 Audit Ink.`;
    }
  } else if (offer.kind === 'trait_bundle') {
    nextInk += offer.quantity ?? 65;
    nextManuals += 4;
  } else if (offer.kind === 'foil_shards') {
    nextFoilShards += offer.quantity ?? 25;
  } else if (offer.kind === 'courier_permit' && offer.targetId) {
    const def = COURIER_MAP[offer.targetId];
    if (def) {
      const existing = nextRoster[def.id];
      if (!existing) {
        nextRoster[def.id] = createDefaultCourierProgress(def, rng);
        message = `Recruited ${def.name} via Consular Permit!`;
      } else {
        nextRoster[def.id] = {
          ...existing,
          endorsement: existing.endorsement + 1,
        };
        nextManuals += 2;
        message = `${def.name} Endorsement +1 & +2 Field Manuals!`;
      }
    }
  }

  let nextSave: PlayerSaveState = {
    ...fresh,
    mintMarks: nextMarks,
    auditInk: nextInk,
    fieldManuals: nextManuals,
    foilShards: nextFoilShards,
    equipmentInventory: nextEquipment,
    roster: nextRoster,
    dutyFreeShop: {
      ...fresh.dutyFreeShop,
      requisitionOffers: fresh.dutyFreeShop.requisitionOffers.map((o) =>
        o.id === offerId ? { ...o, purchased: true } : o
      ),
    },
  };
  nextSave = evaluateVisaStamps(nextSave).save;
  return { ok: true, save: nextSave, message };
}

export function getDutyFreeRestockCost(restockCount: number): number {
  return 45 + restockCount * 25;
}

export function restockDutyFreeRequisition(
  save: PlayerSaveState
): { ok: true; save: PlayerSaveState; cost: number } | { ok: false; error: string } {
  const fresh = refreshDutyFreeShop(save);
  const cost = getDutyFreeRestockCost(fresh.dutyFreeShop.restockCount);
  if (fresh.mintMarks < cost) {
    return { ok: false, error: `Restock requires ${cost} Mint Marks.` };
  }
  const nextCount = fresh.dutyFreeShop.restockCount + 1;
  const offers = generateDutyFreeRequisitionOffers(
    fresh.dutyFreeShop.dateStr,
    nextCount,
    Object.keys(fresh.roster),
    fresh.equipmentInventory
  );
  return {
    ok: true,
    cost,
    save: {
      ...fresh,
      mintMarks: fresh.mintMarks - cost,
      dutyFreeShop: {
        ...fresh.dutyFreeShop,
        restockCount: nextCount,
        requisitionOffers: offers,
      },
    },
  };
}

export function isAtelierItemOwned(save: PlayerSaveState, itemId: string): boolean {
  const item = DUTY_FREE_ATELIER_ITEMS.find((i) => i.id === itemId);
  if (!item) return false;
  switch (item.kind) {
    case 'cover_material':
      return (save.unlockedCoverMaterials ?? []).includes(item.targetId as PassportCoverMaterial);
    case 'foil_trim':
      return (save.unlockedTrims ?? []).includes(item.targetId as PassportCoverTrim);
    case 'photo_frame':
      return (save.unlockedPhotoFrames ?? []).includes(item.targetId as PassportPhotoFrame);
    case 'endpaper':
      return (save.unlockedEndpapers ?? []).includes(item.targetId as PassportEndpaperPattern);
  }
}

export function buyDutyFreeAtelierItem(
  save: PlayerSaveState,
  itemId: string
): { ok: true; save: PlayerSaveState; message: string } | { ok: false; error: string } {
  const item = DUTY_FREE_ATELIER_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, error: 'Atelier item not found.' };
  if (isAtelierItemOwned(save, itemId)) {
    return { ok: false, error: `${item.name} is already in your Passport Atelier.` };
  }
  if (save.mintMarks < item.priceMarks) {
    return { ok: false, error: `Requires ${item.priceMarks} Mint Marks.` };
  }

  let nextSave: PlayerSaveState = {
    ...save,
    mintMarks: save.mintMarks - item.priceMarks,
  };

  if (item.kind === 'cover_material') {
    const mat = item.targetId as PassportCoverMaterial;
    nextSave = {
      ...nextSave,
      unlockedCoverMaterials: [...(save.unlockedCoverMaterials ?? []), mat],
      profile: { ...save.profile, coverMaterial: mat },
    };
  } else if (item.kind === 'foil_trim') {
    const trim = item.targetId as PassportCoverTrim;
    nextSave = {
      ...nextSave,
      unlockedTrims: [...(save.unlockedTrims ?? []), trim],
      passportTrim: trim,
    };
  } else if (item.kind === 'photo_frame') {
    const frame = item.targetId as PassportPhotoFrame;
    nextSave = {
      ...nextSave,
      unlockedPhotoFrames: [...(save.unlockedPhotoFrames ?? []), frame],
      profile: { ...save.profile, photoFrame: frame },
    };
  } else if (item.kind === 'endpaper') {
    const ep = item.targetId as PassportEndpaperPattern;
    nextSave = {
      ...nextSave,
      unlockedEndpapers: [...(save.unlockedEndpapers ?? []), ep],
      profile: { ...save.profile, endpaperPattern: ep },
    };
  }

  nextSave = appendOfficialObservation(
    nextSave,
    'ATELIER',
    `Installed ${item.name} via Consular Atelier.`
  );

  return { ok: true, save: nextSave, message: `Unlocked & equipped ${item.name}!` };
}



