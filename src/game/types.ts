export type Rarity = 3 | 4 | 5;

export type CourierRole = 'Vanguard' | 'Arcanist' | 'Striker' | 'Warden';

export type ElementType = 'Cinder' | 'Frost' | 'Chrono' | 'Verdant';

export type ElementalReactionId =
  | 'thermal_shock'
  | 'wildfire_detonation'
  | 'permafrost_root'
  | 'temporal_echo';

export type WeaknessType = ElementType | 'Displacement';

export type WorldId = 'world-1' | 'world-2' | 'world-3' | 'world-4';

export type GameMode =
  | 'standard'
  | 'boss_rush'
  | 'draft_scramble'
  | 'pact_trial'
  | 'daily_contract'
  | 'endless';

export type TraitRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';

export type DescriptionMode = 'brief' | 'specific';

export type PassportCoverMaterial =
  | 'obsidian_navy'
  | 'burgundy_diplomatic'
  | 'forest_consulate'
  | 'ivory_sovereign'
  | 'volcanic_slate';

export type PassportCoverTrim =
  | 'gilded_brass'
  | 'cobalt_enamel'
  | 'crimson_velvet'
  | 'emerald_sylvanglass';

export type PassportPhotoFrame = 'brass' | 'embassy' | 'stamp' | 'foil' | 'holographic';

export type PassportEndpaperPattern =
  | 'marbled_navy'
  | 'gilded_emerald'
  | 'crimson_silk'
  | 'ivory_guilloche';

export interface OfficialObservationEntry {
  id: string;
  date: string;
  code: string;
  text: string;
}

export interface DutyFreeSupplyDef {
  id: string;
  name: string;
  code: string;
  subtitle: string;
  description: string;
  artId: string;
  priceMarks: number;
  dailyLimit: number;
  grant: {
    fieldManuals?: number;
    auditInk?: number;
    bonusScoutFlares?: number;
    vaultVouchers?: number;
    graceStamp?: boolean;
  };
}

export interface DutyFreeRequisitionOffer {
  id: string;
  kind: 'charter' | 'trait_bundle' | 'courier_permit' | 'foil_shards';
  code: string;
  name: string;
  subtitle: string;
  description: string;
  artId: string;
  targetId?: string;
  quantity?: number;
  basePriceMarks: number;
  priceMarks: number;
  discounted: boolean;
  purchased: boolean;
}

export interface DutyFreeAtelierItemDef {
  id: string;
  kind: 'cover_material' | 'foil_trim' | 'photo_frame' | 'endpaper';
  targetId: string;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  artId: string;
  priceMarks: number;
}

export interface DutyFreeShopState {
  dateStr: string;
  restockCount: number;
  supplyPurchasesToday: Record<string, number>;
  requisitionOffers: DutyFreeRequisitionOffer[];
}

export interface BearerProfile {
  callsign: string;
  titleId: string;
  homeWard: string;
  motto: string;
  avatarId: string; // 'avatar-1'..'avatar-12' or 'courier:<courierId>' or 'foil:<courierId>'
  photoFrame: PassportPhotoFrame;
  coverMaterial: PassportCoverMaterial;
  endpaperPattern?: PassportEndpaperPattern;
  showcaseCourierId: string;
  pinnedStampIds: string[]; // up to 3
}

export interface TravelItinerary {
  id: string;
  name: string;
  squadIds: string[];
  pactIds: string[];
}

export interface FellowEnvoyShowcase {
  courierId: string;
  level: number;
  endorsement: number;
  statGrade: StatGrade;
  traitIds: string[];
  atk: number;
  def: number;
  maxHp: number;
  isFoil?: boolean;
}

export interface FellowEnvoy {
  id: string;
  passportCode: string;
  callsign: string;
  title: string;
  homeWard: string;
  motto: string;
  coverMaterial: PassportCoverMaterial;
  foilTrim: PassportCoverTrim;
  avatarId: string;
  isNpc: boolean;
  pinnedStampIds: string[];
  showcaseCourier: FellowEnvoyShowcase;
  defenseSquadIds: string[];
  defenseLevel: number;
  lastPostcardSentDate: string | null;
  lastPostcardClaimedDate: string | null;
  duelWins: number;
}

export interface JointRaidHistoryEntry {
  envoyId: string;
  envoyName: string;
  playerDamage: number;
  partnerDamage: number;
  date: string;
}

export interface JointRaidState {
  weekKey: string;
  bossId: string;
  bossName: string;
  bossMaxHp: number;
  totalDamageDealt: number;
  dispatchesToday: number;
  lastDispatchDate: string | null;
  claimedChestIds: string[];
  partnerHistory: JointRaidHistoryEntry[];
}

export type PassportTab =
  | 'identity'
  | 'stamps'
  | 'registry'
  | 'shop'
  | 'embassy'
  | 'roster'
  | 'reaudit'
  | 'quests'
  | 'archive'
  | 'daily';

export type ItemRarity = 'Standard' | 'Rare' | 'Embassy' | 'Contraband';

export type StatGrade = 'D' | 'C' | 'B' | 'A' | 'S' | 'S+';

export type SummonBannerType =
  | 'spotlight'
  | 'general'
  | 'division'
  | 'vault'
  | 'world_1'
  | 'world_2'
  | 'world_3'
  | 'world_4';

export type DivisionFocus = 'vanguard_warden' | 'cinder_frost' | 'chrono_specialist';

export type DeliberationSpeed = 'fast' | 'normal' | 'deliberate';

export interface WorldDef {
  id: WorldId;
  index: 1 | 2 | 3 | 4;
  name: string;
  shortName: string;
  subtitle: string;
  visaCode: string;
  biome: 'concourse' | 'sunken_tides' | 'caldera' | 'canopy';
  accentHex: string;
  secondaryHex: string;
  parchmentTint: string;
  unlockRequirement: string;
  bannerId: 'world_1' | 'world_2' | 'world_3' | 'world_4';
  bannerTitle: string;
  bannerSubtitle: string;
  nativeCourierIds: string[];
  bossArchetypeId: string;
  enemyMultiplier: number;
  marksMultiplier: number;
  wardNames: string[];
}

export interface BorderPactDef {
  id: string;
  code: string;
  name: string;
  handicapLabel: string;
  boonLabel: string;
  marksBonusPercent: number;
  inkBonus: number;
  effect: {
    enemyHpPercent?: number;
    enemyAtkPercent?: number;
    enemyExtraGuard?: number;
    maxAetherDelta?: number;
    healingPercentPenalty?: number;
    stressGainPercent?: number;
    squadCritBonus?: number;
    startingScripBonus?: number;
    startingAetherBonus?: number;
    ultChargeBonus?: number;
    burnDamagePercent?: number;
    collisionBonusPercent?: number;
  };
}

export interface RestrictionQuestDef {
  id: string;
  code: string;
  worldId: WorldId;
  title: string;
  description: string;
  restrictionLabel: string;
  conditionType:
    | 'clear_world_boss'
    | 'zero_ko_boss'
    | 'starters_only'
    | 'single_element'
    | 'two_pacts_boss'
    | 'no_shop_purchases'
    | 'thermal_shocks'
    | 'guard_breaches'
    | 'collisions'
    | 'low_stress_clear'
    | 'boss_rush_clear'
    | 'draft_victory';
  targetValue: number;
  rewardMarks: number;
  rewardInk: number;
  rewardManuals: number;
  rewardVouchers?: number;
}

export interface DraftPickRound {
  round: 1 | 2 | 3;
  candidateIds: string[];
  pickedId: string | null;
}

export interface CourierBaseStats {
  str: number; // Physical / Striker / Vanguard power & Collision damage (6..24)
  vit: number; // Max HP & Burn/Bleed resistance (6..24)
  res: number; // DEF, Shield potency & Audit Stress resistance (6..24)
  agi: number; // Dodge chance (5-22%), initiative & Guard break bonus (6..24)
  arc: number; // Elemental potency, Healing power & Thermal Shock mult (6..24)
  lck: number; // Crit chance, Fate Die roll modifier & refund/drop odds (6..24)
}

export interface CourierCosmetic {
  frame: 'brass' | 'cobalt' | 'crimson' | 'prismatic';
  inkTint: 'navy' | 'sepia' | 'emerald' | 'gold';
  callsign: string;
}

export interface AbilityDef {
  id: string;
  name: string;
  descriptionTemplate: string; // Supports {dmg}, {shield}, {heal}
  briefSummary?: string; // Optional concise 1-line summary
  aetherCost: number;
  target: 'single_enemy' | 'all_enemies' | 'self' | 'all_allies' | 'lowest_ally';
  rangeType?: 'melee' | 'ranged' | 'arcane'; // Melee hits Front unless bypassed; Ranged/Arcane hit any rank
  damageMultiplier?: number;
  shieldMultiplier?: number;
  healMultiplier?: number;
  appliesBurn?: number;
  appliesFrost?: number;
  appliesVenom?: number;
  appliesRoot?: number;
  appliesBleed?: number;
  appliesMark?: number;
  grantsTaunt?: number;
  grantsCounter?: number;
  grantsAether?: number;
  grantsUlt?: number;
  appliesWeak?: number;
  revivesAlly?: boolean;
  shieldBreaker?: boolean;
  pushEnemy?: number; // Push enemy back N ranks (+collision)
  pullEnemy?: number; // Pull enemy forward N ranks (+collision)
  swapAlly?: boolean; // Swap Courier forward/back with adjacent ally
  guardBreakBonus?: number; // Extra guard pips removed
  cleanseAllies?: boolean;
  stressHeal?: number; // Reduce squad Audit Stress
  hpCostPercent?: number; // Berserker self-HP sacrifice
  stealShield?: boolean; // Hex Auditor steals enemy shield
  deployTurret?: number; // Clockwork Summoner / Heartwood Sentinel deploys companion charges
  usesFateDie?: boolean; // Rolls 1d6 (or 2d6 for gambler) to scale damage/bonus
  fateDiceCount?: 1 | 2;
  vfxType:
    | 'cinder_bolt'
    | 'cinder_aoe'
    | 'frost_lance'
    | 'frost_aoe'
    | 'frost_ward'
    | 'chrono_slash'
    | 'chrono_aoe'
    | 'chrono_rewind'
    | 'verdant_arrow'
    | 'verdant_aoe'
    | 'verdant_thorn'
    | 'vanguard_aegis'
    | 'warden_heal';
}

export interface SpecialAbilityDef {
  id: string;
  name: string;
  description: string;
}

export interface TraitDef {
  id: string;
  name: string;
  rarity: TraitRarity;
  category: 'Offense' | 'Defense' | 'Elemental' | 'Utility';
  artId: string;
  description: string;
  effect: {
    defPercent?: number;
    atkPercent?: number;
    hpPercent?: number;
    startShield?: number;
    retainsShieldPercent?: number;
    burnCritBonus?: number;
    tacticalAetherRefundChance?: number;
    executeBelow40Bonus?: number;
    overhealToShieldPercent?: number;
    thermalShockBonus?: number;
    basicUltBonus?: number;
    healPotencyPercent?: number;
    bossDamageBonus?: number;
    firstTurnAtkBonus?: number;
    burnDamageBonus?: number;
    frostShieldBonus?: number;
    thornsDamage?: number;
    ultDamageBonus?: number;
    guardBreakExtra?: number;
    stressResistPercent?: number;
    critChanceBonus?: number;
    collisionBonusPercent?: number;
    startUltGauge?: number;
    dodgeBonus?: number;
  };
}

export interface EquipmentCharterDef {
  id: string;
  name: string;
  code: string;
  rarity: ItemRarity;
  artId: string;
  description: string;
  bonuses: Partial<CourierBaseStats> & {
    atkPercent?: number;
    hpPercent?: number;
    critBonus?: number;
    stressResist?: number;
  };
}

export interface CourierDef {
  id: string;
  name: string;
  title: string;
  serialCode: string;
  originWard: string;
  originWorld: WorldId;
  rarity: Rarity;
  role: CourierRole;
  element: ElementType;
  preferredRank: 0 | 1 | 2; // 0 Front, 1 Mid, 2 Back
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  statWeights: CourierBaseStats; // Class tendency for randomized 6-stat rolling
  portraitSeed: number;
  innateTraitId: string;
  specialAbility: SpecialAbilityDef;
  basic: AbilityDef;
  tacticals: [AbilityDef, AbilityDef]; // Index 0 at Lv.1, Index 1 at Lv.4
  ultimates: [AbilityDef, AbilityDef]; // Index 0 at Lv.1, Index 1 at Lv.8
}

export interface CourierRosterProgress {
  endorsement: number; // +10% base stats per duplicate
  level: number; // 1..20
  xp: number;
  equippedTacticalIdx: 0 | 1;
  equippedUltIdx: 0 | 1;
  secondaryTraitId: string | null; // Unlocks at Lv.6
  tertiaryTraitId: string | null; // Unlocks at Lv.12 Mastery Trait
  stats: CourierBaseStats; // Randomized 6-stat allocation
  statGrade: StatGrade;
  equippedSeals: [string | null, string | null]; // 2 Permanent Charter/Badge Equipment Slots
  cosmetic: CourierCosmetic;
  hasFoil?: boolean;
  useFoil?: boolean;
}

export type VisaStampCategory =
  | 'world'
  | 'elemental'
  | 'tactical'
  | 'craft'
  | 'diplomatic'
  | 'classified';

export interface VisaStampDef {
  id: string;
  spreadIndex: 0 | 1 | 2 | 3 | 4 | 5; // 6 spreads (12 pages), 8 stamps per spread = 48 total
  category?: VisaStampCategory;
  hidden?: boolean;
  crypticHint?: string;
  bonusMarks?: number;
  title: string;
  wardCode: string;
  inkColor: 'crimson' | 'indigo' | 'emerald' | 'gold';
  shape: 'circle' | 'rectangle' | 'octagon' | 'shield';
  rotation: number;
  requirement: string;
  bonusLabel: string;
  bonusEffect: {
    hpPercent?: number;
    atkPercent?: number;
    startingScrip?: number;
    startingShield?: number;
    thermalShockBonus?: number;
    burnDamageBonus?: number;
    critChanceBonus?: number;
    stressResistPercent?: number;
  };
}

export interface UnlockedStamp {
  id: string;
  unlockedAt: string;
}

export interface WardSealDef {
  id: string;
  name: string;
  code: string;
  rarity: ItemRarity;
  artId: string;
  synergyTag: string;
  description: string;
  shopCost: number;
  isCursed?: boolean;
  curseLabel?: string;
  effect: {
    burnDamagePercent?: number;
    startingAether?: number;
    thermalShockPercent?: number;
    combatStartShield?: number;
    atkPercent?: number;
    maxHpPercent?: number;
    healBoostPercent?: number;
    ultGainBonus?: number;
    scripBonusPercent?: number;
    endTurnHeal?: number;
    defPercent?: number;
    shieldRetainPercent?: number;
    critChanceBonus?: number;
    guardBreakBonus?: number;
    cursedAetherLossChance?: number; // Forged Visa: chance at turn start to lose 1 Aether
    cursedCoinFlip?: boolean; // Weighted Brass Coin: 50% +50% dmg / 50% +10 Stress
    cursedStressPerTurn?: number;
    cursedStartBurn?: number;
  };
}

export interface BorderEdictDef {
  id: string;
  name: string;
  code: string;
  description: string;
  tone: 'hazard' | 'boon' | 'volatile';
  effect: {
    allStartBurn?: number;
    extraShopDiscount?: boolean;
    squadCritBonus?: number;
    frostExtraGuardBreak?: number;
    startingAetherDelta?: number;
    enemyDamagePercent?: number;
    collisionBonusPercent?: number;
    stressGainPercent?: number;
  };
}

export interface ConsumableDef {
  id: string;
  name: string;
  code: string;
  rarity: ItemRarity;
  artId: string;
  shopCost: number;
  description: string;
  target: 'all_enemies' | 'all_allies' | 'downed_ally' | 'self_pool';
  effect: {
    grantAether?: number;
    aoeFrost?: number;
    aoeDamage?: number;
    aoeBurn?: number;
    reviveHpPercent?: number;
    squadShield?: number;
    squadHealPercent?: number;
    squadUlt?: number;
    squadStressHeal?: number;
    cleanseAllies?: boolean;
  };
}

export interface PullResultItem {
  kind: 'courier' | 'charter' | 'ink' | 'manual';
  courierId?: string;
  charterId?: string;
  quantity?: number;
  rarity: Rarity;
  isNew: boolean;
  newEndorsement: number;
  manualsGranted: number;
  inkGranted: number;
  pullIndex: number;
  isFoil?: boolean;
  isNewFoil?: boolean;
  foilShardsGranted?: number;
}

export interface TransitDirective {
  id: string;
  title: string;
  description: string;
  metric:
    | 'guardsBreached'
    | 'scripSpent'
    | 'collisionKills'
    | 'thermalShocks'
    | 'enemiesDefeated'
    | 'fateSixes';
  target: number;
  progress: number;
  rewardMarks: number;
  rewardInk: number;
  claimed: boolean;
}

export interface DailyCheckInState {
  lastCheckInDate: string | null; // YYYY-MM-DD
  streak: number; // 0..7
  totalCheckIns: number;
  dailyContractCompletedDate: string | null;
  graceStampAvailable: boolean;
  lastGraceWeek: string | null;
}

export interface CourierBondProgress {
  xp: number;
  level: number; // 1..5
}

export interface CompendiumState {
  enemies: string[];
  seals: string[];
  traits: string[];
  reactions: ElementalReactionId[];
  claimedIds: string[]; // format: 'enemy:id' | 'seal:id' | 'trait:id' | 'reaction:id'
}

export interface MileageTierDef {
  tier: number; // 1..20
  xpRequired: number;
  title: string;
  rewardLabel: string;
  reward: {
    marks?: number;
    ink?: number;
    manuals?: number;
    vouchers?: number;
    trim?: PassportCoverTrim;
  };
}

export interface WorldHazardDef {
  id: string;
  worldId: WorldId;
  name: string;
  shortTag: string;
  description: string;
  accentHex: string;
  bonusDamage: number;
  appliesFrost?: number;
  appliesBurn?: number;
  appliesVenom?: number;
  extraGuardBreak?: number;
}

export interface ActionForecast {
  minDmg: number;
  maxDmg: number;
  advantage: 'strong' | 'resist' | 'neutral' | 'boss_catalyst';
  predictedReaction: ElementalReactionId | null;
  isLethal: boolean;
  hazardTriggered: boolean;
  collisionTriggered: boolean;
  triggersEnemyRiposte?: boolean;
  estimatedRiposteDmg?: number;
  bypassesEnemyRiposte?: boolean;
}

export interface UserSettings {
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1
  muted: boolean;
  deliberationSpeed: DeliberationSpeed;
  vfxIntensity: 'full' | 'reduced';
  mapParallax: boolean;
  tooltipMode: 'standard' | 'formulas';
  descriptionMode: DescriptionMode;
}

export interface PlayerSaveState {
  version: 8;
  prologueSeen: boolean;
  turn1CoachDismissed: boolean;
  playerSerialId: string;
  issueDate?: string; // YYYY-MM-DD for ICAO TD3 MRZ & 10-year expiry
  profile: BearerProfile;
  passportTrim: PassportCoverTrim;
  unlockedTrims: PassportCoverTrim[];
  unlockedCoverMaterials: PassportCoverMaterial[];
  unlockedPhotoFrames: PassportPhotoFrame[];
  unlockedEndpapers: PassportEndpaperPattern[];
  foilShards: number;
  foilPityCounter: number; // 0..40 (guaranteed Archival Foil pull at 40)
  bonusStartingScoutFlares: number; // Consumed on next run start
  officialObservations: OfficialObservationEntry[];
  dutyFreeShop: DutyFreeShopState;
  fellowEnvoys: FellowEnvoy[];
  selectedEscortEnvoyId: string | null;
  itineraries: TravelItinerary[];
  raidProgress: JointRaidState;
  calibrationDuelsWon: number;
  escortRunsCompleted: number;
  jointDispatchesCompleted: number;
  synthesizedSealsTotal: number;
  combatSpeed: 1 | 2;
  mintMarks: number;
  fieldManuals: number;
  auditInk: number;
  vaultVouchers: number;
  mileageXp: number;
  claimedMileageTiers: number[];
  courierBonds: Record<string, CourierBondProgress>;
  compendium: CompendiumState;
  lifetimeAetherSpent: number;
  runsAttempted: number;
  bestWardCleared: number; // 0..5
  currentWorldId: WorldId;
  selectedMode?: GameMode;
  unlockedWorlds: WorldId[];
  clearedWorlds: WorldId[];
  worldMissionProgress: Record<WorldId, WorldMissionProgress>;
  selectedPactIds: string[];
  completedQuestIds: string[];
  claimedQuestIds: string[];
  bossRushBestStage: number;
  draftWins: number;
  hazardTierUnlocked: number; // 0..5
  selectedHazardTier: number; // 0..hazardTierUnlocked
  endlessUnlocked: boolean;
  bestEndlessDistrict: number;
  totalSummons: number;
  pity5Star: number;
  pity4Star: number;
  thermalShocksTriggered: number;
  reactionsTriggeredTotal: number;
  customsDraftsCompleted: number;
  guardsBreachedTotal: number;
  collisionKillsTotal: number;
  virtuesAwakenedTotal: number;
  fateSixesRolledTotal: number;
  contrabandCollectedTotal: number;
  reAuditsCompleted: number;
  roster: Record<string, CourierRosterProgress>;
  activeSquad: string[]; // up to 3 courierIds (Slot 0 Front, Slot 1 Mid, Slot 2 Back)
  equipmentInventory: string[]; // Owned EquipmentCharterDef IDs
  unlockedStamps: UnlockedStamp[];
  dailyCheckIn: DailyCheckInState;
  directives: TransitDirective[];
  settings: UserSettings;
}

export type MapNodeType =
  | 'skirmish'
  | 'elite'
  | 'shop'
  | 'customs'
  | 'sanctuary'
  | 'shrine'
  | 'anomaly'
  | 'boss';

export type FogRingState = 'revealed' | 'scouted' | 'uncharted' | 'boss_horizon';

export type EliteAffix =
  | 'ironhide'
  | 'vampiric'
  | 'volatile'
  | 'aether_leech'
  | 'frenzied';

export type WorldMissionKey =
  | 'fieldReadiness'
  | 'tacticalMastery'
  | 'sovereignDefeated';

export interface WorldMissionDef {
  key: WorldMissionKey;
  title: string;
  description: string;
  shortLabel: string;
}

export interface WorldMissionProgress {
  fieldReadiness: boolean;
  tacticalMastery: boolean;
  sovereignDefeated: boolean;
  elitesDefeated: number;
  encountersCleared: number;
}

export type WardTopology = 'railway' | 'canal' | 'kiln' | 'bastion' | 'spire';

export interface WardMapNode {
  id: string;
  ward: number; // 1..5 (or Endless district)
  column: number;
  lane: number;
  x: number;
  y: number;
  type: MapNodeType;
  title: string;
  subtitle: string;
  nextIds: string[];
  cleared: boolean;
}

export type EnemySkillTarget = 'single_ally' | 'all_allies' | 'self' | 'all_enemies';

export interface EnemySkillDef {
  id: string;
  name: string;
  description: string;
  icon: 'slash' | 'heavy' | 'shield' | 'debuff' | 'aoe' | 'cleanse' | 'summon' | 'ultimate';
  target: EnemySkillTarget;
  cooldown: number;
  damageMultiplier?: number;
  shieldMultiplier?: number;
  healSelfPercent?: number;
  aetherDrain?: number;
  appliesBurnToAlly?: number;
  appliesFrostToAlly?: number;
  appliesBleedToAlly?: number;
  appliesMarkToAlly?: number;
  appliesStunToAlly?: boolean;
  appliesStressToAlly?: number;
  shieldBreaker?: boolean;
  cleanseSelf?: boolean;
  grantsCounter?: number;
  copiesBuffs?: boolean;
  fleesIfUnstaggered?: boolean;
  summonsArchetypeId?: string;
  vfxType:
    | 'enemy_slash'
    | 'enemy_stamp'
    | 'enemy_aoe'
    | 'enemy_siphon'
    | 'enemy_shield'
    | 'boss_phase';
}

export interface EnemyArchetype {
  id: string;
  name: string;
  title: string;
  isElite?: boolean;
  isBoss?: boolean;
  worldId?: WorldId;
  element?: ElementType;
  wardTier: number; // 1..5
  maxHp: number;
  atk: number;
  guardPips: number; // 2..5
  weaknesses: WeaknessType[];
  preferredRank: 0 | 1 | 2;
  artVariant: string;
  xpReward: number;
  splitsOnDeath?: boolean;
  isMimic?: boolean;
  skills: EnemySkillDef[];
}

export interface EnemyPlannedAction {
  skill: EnemySkillDef;
  value: number;
  targetCourierId?: string;
}

export interface FateDieRoll {
  id: string;
  actorName: string;
  label: string;
  rawRolls: number[];
  lckBonus: number;
  finalValue: number;
  outcome: 'crit_boon' | 'favorable' | 'neutral' | 'mishap';
}

export interface CombatCourier {
  courierId: string;
  name: string;
  callsign: string;
  role: CourierRole;
  element: ElementType;
  rarity: Rarity;
  level: number;
  endorsement: number;
  bondLevel: number; // 1..5
  rank: 0 | 1 | 2; // 0 Front, 1 Mid, 2 Back
  equippedTacticalIdx: 0 | 1;
  equippedUltIdx: 0 | 1;
  traitIds: string[];
  baseStats: CourierBaseStats;
  statGrade: StatGrade;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  dodgeChance: number; // 0.05..0.24
  critChance: number; // 0.08..0.45
  shield: number;
  ultGauge: number; // 0..100
  tauntTurns: number;
  bracedTurns: number; // v6.0 Brace & Shift (+35% DMG reduction)
  counterTurns: number; // v6.0 Counter-Parry stance
  burnStacks: number;
  frostTurns: number;
  venomStacks: number;
  bleedStacks: number;
  markedTurns: number;
  stunTurns: number;
  auditStress: number; // 0..100
  stressState: 'steady' | 'sanctioned' | 'virtuous';
  turretCharges: number; // Companion/Turret charges
  actedThisTurn: boolean;
  alive: boolean;
  borrowedSecondUsed: boolean;
  auditStrikeCharged: boolean;
  isFoil?: boolean;
}

export interface CombatEnemy {
  instanceId: string;
  archetypeId: string;
  name: string;
  title: string;
  isElite: boolean;
  isBoss: boolean;
  element: ElementType;
  artVariant: string;
  rank: number; // 0..3 ordered positional slot (0 = Front)
  maxHp: number;
  hp: number;
  atk: number;
  shield: number;
  maxGuardPips: number;
  guardPips: number;
  weaknesses: WeaknessType[];
  staggeredTurns: number; // > 0 => BREACHED (+35% dmg taken, skips turn)
  burnStacks: number;
  frostTurns: number;
  venomStacks: number;
  rootTurns: number; // Rooted in rank (from Permafrost Root / Snare)
  bleedStacks: number;
  markedTurns: number;
  weakTurns: number;
  counterTurns: number;
  affixes: EliteAffix[];
  splitsOnDeath?: boolean;
  isMimic?: boolean;
  fled?: boolean;
  phase: 1 | 2;
  skills: EnemySkillDef[];
  cooldowns: Record<string, number>;
  plannedAction: EnemyPlannedAction;
  alive: boolean;
}

export interface CombatPopup {
  id: string;
  targetId: string;
  text: string;
  tone:
    | 'damage'
    | 'burn'
    | 'venom'
    | 'bleed'
    | 'thermal'
    | 'shield'
    | 'heal'
    | 'aether'
    | 'debuff'
    | 'passive'
    | 'stagger'
    | 'stress'
    | 'crit';
}

export interface CombatVfxEvent {
  id: string;
  vfxType:
    | AbilityDef['vfxType']
    | EnemySkillDef['vfxType']
    | 'thermal_shock'
    | 'wildfire_detonation'
    | 'permafrost_root'
    | 'temporal_echo'
    | 'relay_strike'
    | 'guard_breach'
    | 'collision_impact'
    | 'counter_parry'
    | 'enemy_riposte';
  sourceId?: string;
  targetIds: string[];
  element?: ElementType;
  isUltimate?: boolean;
  calloutTitle?: string;
  calloutActor?: string;
}

export interface EnemyTurnStepState {
  stage: 'status_ticks' | 'enemy_action' | 'finish';
  nextEnemyIndex: number;
  activeEnemyIds: string[];
  lastStepTriggeredCounter?: boolean;
}

export interface CombatLogEntry {
  id: string;
  text: string;
  tone: 'neutral' | 'combo' | 'enemy' | 'ally';
}

export interface PendingRelayState {
  triggerReason: string;
  eligibleCourierIds: string[];
  targetEnemyId: string;
}

export interface BossBanterBubble {
  speaker: string;
  text: string;
  phase: 1 | 2;
}

export interface ConsularEscortUnit {
  envoyId: string;
  envoyName: string;
  courier: CombatCourier;
  assistUsed: boolean;
  swappedIn: boolean;
}

export interface CombatState {
  worldId: WorldId;
  ward: number;
  hazardTier: number;
  encounterType: 'skirmish' | 'elite' | 'boss';
  activeEdict: BorderEdictDef | null;
  activePactIds: string[];
  hazardRank: number; // 0..2 enemy rank holding the World Environmental Hazard Tile
  hazardId: string;
  turn: number;
  deliberationTick: number;
  phase: 'player' | 'enemy_pending' | 'enemy_resolving' | 'enemy' | 'victory' | 'defeat';
  enemyTurnStep?: EnemyTurnStepState | null;
  aether: number;
  maxAether: number;
  pendingAetherDrain: number;
  temporalEchoUsedThisTurn: boolean;
  pendingRelay: PendingRelayState | null;
  bossBanter: BossBanterBubble | null;
  escort?: ConsularEscortUnit | null;
  isCalibrationDuel?: boolean;
  duelEnvoyId?: string;
  duelEnvoyName?: string;
  isJointRaid?: boolean;
  raidEnvoyId?: string;
  raidEnvoyName?: string;
  raidTurnLimit?: number;
  raidDamageDealt?: number;
  shieldBlockedThisCombat: number;
  hazardOrCollisionKillsThisCombat: number;
  couriers: CombatCourier[];
  enemies: CombatEnemy[];
  selectedCourierId: string;
  selectedEnemyId: string;
  aetherSpentThisCombat: number;
  thermalShocksThisCombat: number;
  reactionsTriggeredThisCombat: number;
  reactionsTypesThisCombat: ElementalReactionId[];
  relayStrikesThisCombat: number;
  biggestHitThisCombat: number;
  courierDamageDealt: Record<string, number>;
  guardsBreachedThisCombat: number;
  collisionKillsThisCombat: number;
  collisionHitsThisCombat: number;
  virtuesThisCombat: number;
  fateSixesThisCombat: number;
  lastFateRoll: FateDieRoll | null;
  log: CombatLogEntry[];
  lastPopups: CombatPopup[];
  lastVfx: CombatVfxEvent[];
  thermalShockBanner: string | null;
}

export interface AnomalyChoice {
  label: string;
  outcomeText: string;
  usesFateDie?: boolean;
  effect: {
    healPercent?: number;
    hpCostPercent?: number;
    stressDelta?: number;
    scripDelta?: number;
    mintMarksDelta?: number;
    manualsDelta?: number;
    inkDelta?: number;
    grantRandomSeal?: boolean;
    grantCursedSeal?: boolean;
    grantRandomConsumable?: boolean;
  };
}

export interface AnomalyEvent {
  id: string;
  code: string;
  title: string;
  description: string;
  choices: AnomalyChoice[];
}

export interface ShopSealOffer {
  seal: WardSealDef;
  price: number;
  discounted: boolean;
  purchased: boolean;
}

export interface ShopConsumableOffer {
  consumable: ConsumableDef;
  price: number;
  purchased: boolean;
}

export interface ShopState {
  seals: ShopSealOffer[];
  consumables: ShopConsumableOffer[];
  scoutFlareOffer?: {
    price: number;
    purchased: boolean;
  };
  rerollCount: number;
  healUsed: boolean;
  reviveUsed: boolean;
  trainingUsed: boolean;
  stressCureUsed: boolean;
}

export interface RunState {
  mode: GameMode;
  worldId: WorldId;
  activePactIds: string[];
  activeQuestId: string | null;
  ward: number; // 1..3 (or infinite District in Endless)
  bossRushStage: number; // 1..4 in boss_rush
  hazardTier: number; // 0..5
  activeEdict: BorderEdictDef;
  secondaryEdict?: BorderEdictDef | null; // Daily Contract runs feature 2 Border Edicts
  nodes: WardMapNode[];
  currentNodeId: string | null;
  lastClearedNodeId: string | null;
  // v5.0 Roguelike 3-Ring Fog-of-War & Scout Flare
  scoutFlares: number;
  revealedNodeIds: string[];
  extraFogVision: number;
  scoutFlareFlashTick: number;
  // v5.0 World Mission run tracking
  elitesDefeatedThisRun: number;
  encountersClearedThisRun: number;
  anomaliesOrShrinesCleared: number;
  sovereignBossDefeatedThisRun: boolean;
  draftRounds: DraftPickRound[];
  draftedSquadIds: string[];
  draftRosterOverrides: Record<string, CourierRosterProgress>;
  squadHp: Record<
    string,
    { hp: number; maxHp: number; ultGauge: number; auditStress: number }
  >;
  runStatBonusPercent: number;
  runScrip: number;
  scripSpentThisRun: number;
  shopPurchasesCount: number;
  mintMarksEarned: number;
  manualsEarned: number;
  inkEarned: number;
  xpEarnedThisRun: number;
  aetherSpent: number;
  enemiesDefeated: number;
  thermalShocks: number;
  reactionsTriggered: number;
  relayStrikesTriggered: number;
  biggestHitThisRun: number;
  courierDamageTotals: Record<string, number>;
  mileageXpEarned: number;
  bondXpEarned: number;
  touchdownBannerSeen: boolean;
  guardsBreached: number;
  collisionKills: number;
  collisionHitsThisRun: number;
  maxStressHitThisRun: boolean;
  virtuesAwakened: number;
  fateSixesRolled: number;
  customsDrafts: number;
  bossClearedWithoutLoss: boolean;
  seals: WardSealDef[];
  consumables: ConsumableDef[];
  status:
    | 'draft'
    | 'map'
    | 'combat'
    | 'reward'
    | 'shop'
    | 'customs'
    | 'sanctuary'
    | 'shrine'
    | 'anomaly'
    | 'audit';
  outcome: 'in_progress' | 'victory' | 'defeat';
  combat: CombatState | null;
  pendingSealChoices: WardSealDef[];
  lastCombatScripEarned: number;
  lastCombatMarksEarned: number;
  lastCombatXpEarned: number;
  lastCombatInkEarned: number;
  activeShop: ShopState | null;
  activeAnomaly: AnomalyEvent | null;
  escortEnvoyId?: string | null;
  consumablesUsedThisRun: number;
  reactionsTypesThisRun: ElementalReactionId[];
  hazardOrCollisionKillsThisRun: number;
  shieldBlockedPeakThisRun: number;
  lowHpBossWinThisRun: boolean;
  doubleSixInOneCombatThisRun: boolean;
  synthesizedSealsCount: number;
  newlyUnlockedStampIds: string[];
  newlyUnlockedWorldId: WorldId | null;
  newlyCompletedQuestIds: string[];
  newlyCompletedWorldMissions: {
    worldId: WorldId;
    key: WorldMissionKey;
    title: string;
  }[];
}
