import {
  BearerProfile,
  ElementType,
  FellowEnvoy,
  JointRaidState,
  PassportCoverMaterial,
  PassportCoverTrim,
  PassportPhotoFrame,
  PlayerSaveState,
  StatGrade,
  TravelItinerary,
  VisaStampDef,
  WardSealDef,
} from './types';

// ============================================================================
// VISABOUND v7.0 — COVER MATERIALS, BEARER TITLES, AVATARS & HOME WARDS
// ============================================================================

export interface CoverMaterialDef {
  id: PassportCoverMaterial;
  name: string;
  subtitle: string;
  leatherBg: string;
  leatherSpine: string;
  cardstockText: string;
  isLight?: boolean;
}

export const PASSPORT_COVER_MATERIALS: Record<PassportCoverMaterial, CoverMaterialDef> = {
  obsidian_navy: {
    id: 'obsidian_navy',
    name: 'Obsidian Navy',
    subtitle: 'Standard Transit Authority Calfskin',
    leatherBg: 'linear-gradient(145deg, #121B30 0%, #0E1525 56%, #080D18 100%)',
    leatherSpine: '#070B14',
    cardstockText: '#E2C275',
  },
  burgundy_diplomatic: {
    id: 'burgundy_diplomatic',
    name: 'Burgundy Diplomatic',
    subtitle: 'Senior Envoy Consular Binding',
    leatherBg: 'linear-gradient(145deg, #4B1622 0%, #310D16 56%, #1D060C 100%)',
    leatherSpine: '#140408',
    cardstockText: '#F0D58C',
  },
  forest_consulate: {
    id: 'forest_consulate',
    name: 'Forest Consulate',
    subtitle: 'Sylvanglass Canopy Accord Folio',
    leatherBg: 'linear-gradient(145deg, #163729 0%, #0E261C 56%, #081711 100%)',
    leatherSpine: '#050F0B',
    cardstockText: '#C5F0D8',
  },
  ivory_sovereign: {
    id: 'ivory_sovereign',
    name: 'Ivory Sovereign',
    subtitle: 'Archival Vellum Ceremonial Edition',
    leatherBg: 'linear-gradient(145deg, #EFE7D4 0%, #DFD3B9 58%, #CBBBA0 100%)',
    leatherSpine: '#A69578',
    cardstockText: '#2A2116',
    isLight: true,
  },
  volcanic_slate: {
    id: 'volcanic_slate',
    name: 'Volcanic Slate',
    subtitle: 'Cinderveil Basalt-Tanned Ledger',
    leatherBg: 'linear-gradient(145deg, #272226 0%, #1B171A 56%, #110E11 100%)',
    leatherSpine: '#0A080A',
    cardstockText: '#F5B882',
  },
};

export interface BearerTitleDef {
  id: string;
  label: string;
  unlockRequirement: string;
  isUnlocked: (save: PlayerSaveState) => boolean;
}

export const BEARER_TITLES: BearerTitleDef[] = [
  {
    id: 'licensed-courier',
    label: 'Licensed Courier',
    unlockRequirement: 'Default Induction Credential',
    isUnlocked: () => true,
  },
  {
    id: 'meridian-runner',
    label: 'Meridian Runner',
    unlockRequirement: 'Clear Meridian Concourse (World 1)',
    isUnlocked: (s) => s.clearedWorlds.includes('world-1'),
  },
  {
    id: 'tide-breaker',
    label: 'Tide-Breaker',
    unlockRequirement: 'Clear Aurelia of the Sunken Tides (World 2)',
    isUnlocked: (s) => s.clearedWorlds.includes('world-2'),
  },
  {
    id: 'caldera-auditor',
    label: 'Caldera Auditor',
    unlockRequirement: 'Clear Cinderveil Caldera (World 3)',
    isUnlocked: (s) => s.clearedWorlds.includes('world-3'),
  },
  {
    id: 'canopy-warden',
    label: 'Canopy Warden',
    unlockRequirement: 'Clear Sylvanglass Canopy (World 4)',
    isUnlocked: (s) => s.clearedWorlds.includes('world-4'),
  },
  {
    id: 'reaction-alchemist',
    label: 'Reaction Alchemist',
    unlockRequirement: 'Trigger 15+ Elemental Reactions',
    isUnlocked: (s) => s.reactionsTriggeredTotal >= 15,
  },
  {
    id: 'grand-envoy',
    label: 'Grand Envoy',
    unlockRequirement: 'Unlock 12+ Visa Stamps',
    isUnlocked: (s) => s.unlockedStamps.length >= 12,
  },
  {
    id: 'classified-archivist',
    label: 'Classified Archivist',
    unlockRequirement: 'Declassify 3+ Hidden Visa Stamps',
    isUnlocked: (s) =>
      s.unlockedStamps.filter((st) => HIDDEN_STAMP_ID_SET.has(st.id)).length >= 3,
  },
  {
    id: 'embassy-duelist',
    label: 'Embassy Duelist',
    unlockRequirement: 'Win 1+ Embassy Calibration Duel',
    isUnlocked: (s) => s.calibrationDuelsWon >= 1,
  },
  {
    id: 'sovereign-cartographer',
    label: 'Sovereign Cartographer',
    unlockRequirement: 'Unlock 30+ Visa Stamps',
    isUnlocked: (s) => s.unlockedStamps.length >= 30,
  },
];

export const HOME_WARDS: { id: string; label: string; code: string }[] = [
  { id: 'Meridian Concourse', label: 'Meridian Concourse', code: 'MRD-01' },
  { id: 'Aurelia Sunken Tides', label: 'Aurelia Sunken Tides', code: 'AUR-02' },
  { id: 'Cinderveil Caldera', label: 'Cinderveil Caldera', code: 'CND-03' },
  { id: 'Sylvanglass Canopy', label: 'Sylvanglass Canopy', code: 'SYL-04' },
  { id: 'Port Vael Customs', label: 'Port Vael Customs', code: 'PVL-00' },
  { id: 'Clockwork Annex', label: 'Clockwork Annex', code: 'CLK-09' },
];

export const BEARER_AVATAR_PRESETS: {
  id: string;
  label: string;
  coat: string;
  accent: string;
  hair: string;
  skin: string;
  hat: 'cap' | 'hood' | 'beret' | 'goggles' | 'helm' | 'circlet' | 'none';
}[] = [
  { id: 'avatar-1', label: 'Consul Brass', coat: '#1E3148', accent: '#E2C275', hair: '#2B221E', skin: '#E9C9AE', hat: 'cap' },
  { id: 'avatar-2', label: 'Cinder Clerk', coat: '#6E241C', accent: '#F59E0B', hair: '#4A1F18', skin: '#D4A582', hat: 'goggles' },
  { id: 'avatar-3', label: 'Tide Navigator', coat: '#194F63', accent: '#7DD3FC', hair: '#E5E7EB', skin: '#F0D5BC', hat: 'beret' },
  { id: 'avatar-4', label: 'Canopy Ranger', coat: '#1D4D38', accent: '#6EE7B7', hair: '#3B281B', skin: '#BA8863', hat: 'hood' },
  { id: 'avatar-5', label: 'Chrono Scribe', coat: '#3E2B5C', accent: '#D8B4FE', hair: '#1F1B24', skin: '#E5C0A2', hat: 'circlet' },
  { id: 'avatar-6', label: 'Iron Inspector', coat: '#333C4B', accent: '#CBD5E1', hair: '#64748B', skin: '#C99B79', hat: 'helm' },
  { id: 'avatar-7', label: 'Saffron Envoy', coat: '#8C5B1A', accent: '#FDE68A', hair: '#1A1614', skin: '#9F6D4A', hat: 'beret' },
  { id: 'avatar-8', label: 'Frost Signalist', coat: '#1F3A52', accent: '#93C5FD', hair: '#9A3412', skin: '#F2D8C4', hat: 'goggles' },
  { id: 'avatar-9', label: 'Velvet Attache', coat: '#5B1A33', accent: '#F9A8D4', hair: '#181412', skin: '#D7AE8D', hat: 'none' },
  { id: 'avatar-10', label: 'Cartographer', coat: '#3F4A32', accent: '#D9F99D', hair: '#78350F', skin: '#E2BD9C', hat: 'cap' },
  { id: 'avatar-11', label: 'Vault Keeper', coat: '#26232B', accent: '#E2C275', hair: '#D1D5DB', skin: '#B07D58', hat: 'circlet' },
  { id: 'avatar-12', label: 'Border Scout', coat: '#4A3222', accent: '#FDBA74', hair: '#2A1D15', skin: '#E8C6AA', hat: 'hood' },
];

export const RANDOM_CALLSIGNS = [
  'VANCE-07',
  'SOLIS-14',
  'KESTREL-9',
  'MORROW-4',
  'BRAMBLE-2',
  'ALDER-88',
  'CINDER-6',
  'AUREL-12',
  'VESPER-3',
  'ORION-21',
];

export function createDefaultBearerProfile(): BearerProfile {
  return {
    callsign: 'COURIER-01',
    titleId: 'licensed-courier',
    homeWard: 'Meridian Concourse',
    motto: 'Through every border storm, the seal holds.',
    avatarId: 'avatar-1',
    photoFrame: 'brass',
    coverMaterial: 'obsidian_navy',
    endpaperPattern: 'marbled_navy',
    showcaseCourierId: 'kael-vance',
    pinnedStampIds: ['entry-visa'],
  };
}

export function createDefaultItineraries(): TravelItinerary[] {
  return [
    {
      id: 'itinerary-1',
      name: 'Meridian Vanguard',
      squadIds: ['kael-vance', 'lyra-ash', 'tamsin-reed'],
      pactIds: [],
    },
    {
      id: 'itinerary-2',
      name: 'Reaction Blitz',
      squadIds: ['kael-vance', 'lyra-ash', 'tamsin-reed'],
      pactIds: [],
    },
    {
      id: 'itinerary-3',
      name: 'Boss Audit Line',
      squadIds: ['kael-vance', 'lyra-ash', 'tamsin-reed'],
      pactIds: [],
    },
  ];
}

// ============================================================================
// 48 VISA STAMPS (36 VISIBLE + 12 HIDDEN / CLASSIFIED ACROSS 6 SPREADS)
// Spread 0 (Pages 03–04): 8 Visible — World Clearances & Sovereign Seals
// Spread 1 (Pages 05–06): 7 Visible + 1 Hidden — Elemental Mastery
// Spread 2 (Pages 07–08): 7 Visible + 1 Hidden — Tactical Discipline
// Spread 3 (Pages 09–10): 7 Visible + 1 Hidden — Consular Patronage & Craft
// Spread 4 (Pages 11–12): 7 Visible + 1 Hidden — Diplomatic & Mode Honors
// Spread 5 (Pages 13–14): 8 Hidden — Classified Archive
// ============================================================================

export const VISA_STAMPS_V7: VisaStampDef[] = [
  // ── SPREAD 0 (Pages 03–04): WORLD CLEARANCES & SOVEREIGN SEALS (8 Visible) ──
  {
    id: 'entry-visa',
    spreadIndex: 0,
    category: 'world',
    title: 'ENTRY VISA',
    wardCode: 'PORT-00',
    inkColor: 'indigo',
    shape: 'rectangle',
    rotation: -4,
    requirement: 'Issued upon Courier induction.',
    bonusLabel: '+5% Squad Max HP',
    bonusEffect: { hpPercent: 5 },
  },
  {
    id: 'ward-1-cleared',
    spreadIndex: 0,
    category: 'world',
    title: 'MERIDIAN GATE',
    wardCode: 'MRD-01',
    inkColor: 'crimson',
    shape: 'circle',
    rotation: 5,
    requirement: 'Defeat the Meridian Concourse Sovereign.',
    bonusLabel: '+15 Starting Run Scrip',
    bonusEffect: { startingScrip: 15 },
  },
  {
    id: 'ward-2-cleared',
    spreadIndex: 0,
    category: 'world',
    title: 'SUNKEN TIDES',
    wardCode: 'AUR-02',
    inkColor: 'indigo',
    shape: 'octagon',
    rotation: -6,
    requirement: 'Defeat the Aurelia Sunken Tides Sovereign.',
    bonusLabel: '+5% Squad ATK',
    bonusEffect: { atkPercent: 5 },
  },
  {
    id: 'ward-3-cleared',
    spreadIndex: 0,
    category: 'world',
    title: 'CALDERA SEAL',
    wardCode: 'CND-03',
    inkColor: 'crimson',
    shape: 'circle',
    rotation: 4,
    requirement: 'Defeat the Cinderveil Caldera Sovereign.',
    bonusLabel: '+12% Burn Damage',
    bonusEffect: { burnDamageBonus: 12 },
  },
  {
    id: 'ward-4-cleared',
    spreadIndex: 0,
    category: 'world',
    title: 'CANOPY ACCORD',
    wardCode: 'SYL-04',
    inkColor: 'emerald',
    shape: 'octagon',
    rotation: -5,
    requirement: 'Defeat the Sylvanglass Canopy Sovereign.',
    bonusLabel: '+12% Stress Resistance',
    bonusEffect: { stressResistPercent: 12 },
  },
  {
    id: 'ward-5-cleared',
    spreadIndex: 0,
    category: 'world',
    title: 'FOUR-REALM APEX',
    wardCode: 'ALL-04',
    inkColor: 'gold',
    shape: 'shield',
    rotation: 3,
    requirement: 'Conquer all 4 Worlds & unlock Hazard Tiers.',
    bonusLabel: '+16 Squad Starting Shield',
    bonusEffect: { startingShield: 16 },
  },
  {
    id: 'hazard-1-cleared',
    spreadIndex: 0,
    category: 'world',
    title: 'HAZARD CLEAR',
    wardCode: 'HAZ-01',
    inkColor: 'crimson',
    shape: 'shield',
    rotation: -4,
    requirement: 'Complete an expedition on Hazard Tier 1+.',
    bonusLabel: '+6% Squad ATK',
    bonusEffect: { atkPercent: 6 },
  },
  {
    id: 'hazard-3-cleared',
    spreadIndex: 0,
    category: 'world',
    title: 'PRIME HAZARD',
    wardCode: 'HAZ-03',
    inkColor: 'gold',
    shape: 'shield',
    rotation: 5,
    requirement: 'Complete an expedition on Hazard Tier 3+.',
    bonusLabel: '+8% Squad Max HP',
    bonusEffect: { hpPercent: 8 },
  },

  // ── SPREAD 1 (Pages 05–06): ELEMENTAL MASTERY (7 Visible + 1 Hidden) ──
  {
    id: 'thermal-alchemist',
    spreadIndex: 1,
    category: 'elemental',
    title: 'THERMAL SHOCK',
    wardCode: 'ELM-TS',
    inkColor: 'crimson',
    shape: 'circle',
    rotation: -5,
    requirement: 'Trigger Thermal Shock (Frost on Burn).',
    bonusLabel: '+15% Reaction Damage',
    bonusEffect: { thermalShockBonus: 15 },
  },
  {
    id: 'wildfire-pyro',
    spreadIndex: 1,
    category: 'elemental',
    title: 'WILDFIRE SPARK',
    wardCode: 'ELM-WF',
    inkColor: 'crimson',
    shape: 'octagon',
    rotation: 4,
    requirement: 'Trigger Wildfire Detonation (Cinder + Verdant).',
    bonusLabel: '+10% Burn Damage',
    bonusEffect: { burnDamageBonus: 10 },
  },
  {
    id: 'permafrost-warden',
    spreadIndex: 1,
    category: 'elemental',
    title: 'PERMAFROST ROOT',
    wardCode: 'ELM-PR',
    inkColor: 'emerald',
    shape: 'shield',
    rotation: -3,
    requirement: 'Trigger Permafrost Root (Frost + Verdant).',
    bonusLabel: '+10 Squad Starting Shield',
    bonusEffect: { startingShield: 10 },
  },
  {
    id: 'temporal-savant',
    spreadIndex: 1,
    category: 'elemental',
    title: 'TEMPORAL ECHO',
    wardCode: 'ELM-TE',
    inkColor: 'indigo',
    shape: 'circle',
    rotation: 6,
    requirement: 'Trigger Temporal Echo (Chrono on any debuff).',
    bonusLabel: '+4% Crit Chance',
    bonusEffect: { critChanceBonus: 4 },
  },
  {
    id: 'reaction-streak',
    spreadIndex: 1,
    category: 'elemental',
    title: 'CATALYST CHAIN',
    wardCode: 'ELM-20',
    inkColor: 'gold',
    shape: 'rectangle',
    rotation: -4,
    requirement: 'Trigger 20 lifetime Elemental Reactions.',
    bonusLabel: '+12% Reaction Damage',
    bonusEffect: { thermalShockBonus: 12 },
  },
  {
    id: 'aether-savant',
    spreadIndex: 1,
    category: 'elemental',
    title: 'AETHER FLOW',
    wardCode: 'AE-100',
    inkColor: 'indigo',
    shape: 'rectangle',
    rotation: 3,
    requirement: 'Expend 100 lifetime Aether in combat.',
    bonusLabel: '+8 Starting Shield',
    bonusEffect: { startingShield: 8 },
  },
  {
    id: 'mono-element-clear',
    spreadIndex: 1,
    category: 'elemental',
    title: 'PURE SPECTRUM',
    wardCode: 'MONO-1',
    inkColor: 'emerald',
    shape: 'shield',
    rotation: -6,
    requirement: 'Clear any World with a mono-element squad.',
    bonusLabel: '+6% Squad ATK',
    bonusEffect: { atkPercent: 6 },
  },
  {
    id: 'hidden-alchemists-quartet',
    spreadIndex: 1,
    category: 'classified',
    hidden: true,
    crypticHint: 'Weave fire, frost, root, and time into one single expedition.',
    bonusMarks: 120,
    title: "ALCHEMIST'S QUARTET",
    wardCode: 'SEC-04',
    inkColor: 'gold',
    shape: 'octagon',
    rotation: 5,
    requirement: 'Trigger all 4 Elemental Reactions in one run.',
    bonusLabel: '+18% Reaction Damage',
    bonusEffect: { thermalShockBonus: 18 },
  },

  // ── SPREAD 2 (Pages 07–08): TACTICAL DISCIPLINE (7 Visible + 1 Hidden) ──
  {
    id: 'stagger-breaker',
    spreadIndex: 2,
    category: 'tactical',
    title: 'GUARD BREACH',
    wardCode: 'STAG-10',
    inkColor: 'indigo',
    shape: 'octagon',
    rotation: 4,
    requirement: 'Breach 10 Enemy Guard Gauges.',
    bonusLabel: '+4% Squad ATK',
    bonusEffect: { atkPercent: 4 },
  },
  {
    id: 'collision-expert',
    spreadIndex: 2,
    category: 'tactical',
    title: 'RAIL COLLISION',
    wardCode: 'PUSH-KO',
    inkColor: 'crimson',
    shape: 'rectangle',
    rotation: -3,
    requirement: 'Score a KO using Push/Pull Collision damage.',
    bonusLabel: '+4% Crit Chance',
    bonusEffect: { critChanceBonus: 4 },
  },
  {
    id: 'virtue-awakened',
    spreadIndex: 2,
    category: 'tactical',
    title: 'DIPLOMAT WILL',
    wardCode: 'VIRT-01',
    inkColor: 'gold',
    shape: 'shield',
    rotation: 6,
    requirement: 'Roll Diplomatic Resolve Virtue at 100 Stress.',
    bonusLabel: '+10% Stress Resistance',
    bonusEffect: { stressResistPercent: 10 },
  },
  {
    id: 'flawless-auditor',
    spreadIndex: 2,
    category: 'tactical',
    title: 'CLEAR PASSAGE',
    wardCode: 'NO-LOSS',
    inkColor: 'emerald',
    shape: 'shield',
    rotation: -3,
    requirement: 'Defeat any Sovereign Boss with all 3 Couriers standing.',
    bonusLabel: '+6% Squad Max HP',
    bonusEffect: { hpPercent: 6 },
  },
  {
    id: 'fate-six-roller',
    spreadIndex: 2,
    category: 'tactical',
    title: 'LUCKY SIGNET',
    wardCode: 'DIE-06',
    inkColor: 'gold',
    shape: 'circle',
    rotation: 5,
    requirement: 'Roll a 6 on the Transit Fate Die 5 times.',
    bonusLabel: '+5% Crit Chance',
    bonusEffect: { critChanceBonus: 5 },
  },
  {
    id: 'relay-conductor',
    spreadIndex: 2,
    category: 'tactical',
    title: 'RELAY CONDUCTOR',
    wardCode: 'RLY-10',
    inkColor: 'indigo',
    shape: 'rectangle',
    rotation: -5,
    requirement: 'Execute 10 Follow-Up Relay Strikes.',
    bonusLabel: '+5% Squad ATK',
    bonusEffect: { atkPercent: 5 },
  },
  {
    id: 'brace-bulwark',
    spreadIndex: 2,
    category: 'tactical',
    title: 'IRON TIMETABLE',
    wardCode: 'BRC-05',
    inkColor: 'emerald',
    shape: 'octagon',
    rotation: 3,
    requirement: 'Complete 5 runs with Hazard Tier or Border Pacts active.',
    bonusLabel: '+10 Starting Shield',
    bonusEffect: { startingShield: 10 },
  },
  {
    id: 'hidden-floor-audit',
    spreadIndex: 2,
    category: 'classified',
    hidden: true,
    crypticHint: 'Let the track, tide, or masonry deliver the fatal verdict.',
    bonusMarks: 100,
    title: 'FLOOR FINISHES AUDIT',
    wardCode: 'SEC-02',
    inkColor: 'crimson',
    shape: 'rectangle',
    rotation: -4,
    requirement: 'Defeat an enemy via an Environmental Rank Hazard or Collision.',
    bonusLabel: '+5% Crit Chance',
    bonusEffect: { critChanceBonus: 5 },
  },

  // ── SPREAD 3 (Pages 09–10): CONSULAR PATRONAGE & CRAFT (7 Visible + 1 Hidden) ──
  {
    id: 'embassy-patron',
    spreadIndex: 3,
    category: 'craft',
    title: 'DIPLOMAT SEAL',
    wardCode: 'EMB-10',
    inkColor: 'gold',
    shape: 'rectangle',
    rotation: 5,
    requirement: 'Complete 10 Embassy Summons.',
    bonusLabel: '+4% Squad ATK',
    bonusEffect: { atkPercent: 4 },
  },
  {
    id: 'embassy-grand',
    spreadIndex: 3,
    category: 'craft',
    title: 'GRAND ENVOY',
    wardCode: 'EMB-30',
    inkColor: 'gold',
    shape: 'shield',
    rotation: -4,
    requirement: 'Complete 30 Embassy Summons.',
    bonusLabel: '+6% Squad Max HP',
    bonusEffect: { hpPercent: 6 },
  },
  {
    id: 'roster-collector',
    spreadIndex: 3,
    category: 'craft',
    title: 'FULL MANIFEST',
    wardCode: 'ROST-10',
    inkColor: 'indigo',
    shape: 'octagon',
    rotation: 4,
    requirement: 'Unlock 10 distinct Couriers in your Roster.',
    bonusLabel: '+5% Squad ATK',
    bonusEffect: { atkPercent: 5 },
  },
  {
    id: 'reaudit-splus',
    spreadIndex: 3,
    category: 'craft',
    title: 'S-GRADE AUDIT',
    wardCode: 'STAT-S',
    inkColor: 'gold',
    shape: 'circle',
    rotation: -6,
    requirement: 'Hold a Courier with an S or S+ 6-Stat Allocation.',
    bonusLabel: '+4% Crit Chance',
    bonusEffect: { critChanceBonus: 4 },
  },
  {
    id: 'reaudit-regular',
    spreadIndex: 3,
    category: 'craft',
    title: 'INK CALIBRATED',
    wardCode: 'AUD-03',
    inkColor: 'indigo',
    shape: 'rectangle',
    rotation: 3,
    requirement: 'Complete 3 Re-Audit filings at the Consular Desk.',
    bonusLabel: '+10 Starting Shield',
    bonusEffect: { startingShield: 10 },
  },
  {
    id: 'relic-synthesist',
    spreadIndex: 3,
    category: 'craft',
    title: 'RELIC FORGEMASTER',
    wardCode: 'SYN-01',
    inkColor: 'crimson',
    shape: 'octagon',
    rotation: -4,
    requirement: 'Fuse 2 Ward Seals into a Forged Hybrid Seal.',
    bonusLabel: '+15 Starting Run Scrip',
    bonusEffect: { startingScrip: 15 },
  },
  {
    id: 'bond-devotee',
    spreadIndex: 3,
    category: 'craft',
    title: 'SWORN PARTNER',
    wardCode: 'BND-05',
    inkColor: 'emerald',
    shape: 'circle',
    rotation: 5,
    requirement: 'Raise any Courier to Field Bond Level 5.',
    bonusLabel: '+6% Squad Max HP',
    bonusEffect: { hpPercent: 6 },
  },
  {
    id: 'hidden-collector-contraband',
    spreadIndex: 3,
    category: 'classified',
    hidden: true,
    crypticHint: 'Smuggle two forbidden black-wax seals safely past a Sovereign.',
    bonusMarks: 120,
    title: 'CONTRABAND COLLECTOR',
    wardCode: 'SEC-06',
    inkColor: 'crimson',
    shape: 'octagon',
    rotation: 6,
    requirement: 'Win a run while holding 2+ Cursed Seals.',
    bonusLabel: '+12% Burn Damage',
    bonusEffect: { burnDamageBonus: 12 },
  },

  // ── SPREAD 4 (Pages 11–12): DIPLOMATIC & MODE HONORS (7 Visible + 1 Hidden) ──
  {
    id: 'daily-contractor',
    spreadIndex: 4,
    category: 'diplomatic',
    title: 'DAILY DISPATCH',
    wardCode: 'CTR-01',
    inkColor: 'emerald',
    shape: 'rectangle',
    rotation: 3,
    requirement: 'Complete a Daily Seeded Transit Contract.',
    bonusLabel: '+15 Starting Run Scrip',
    bonusEffect: { startingScrip: 15 },
  },
  {
    id: 'checkin-streak',
    spreadIndex: 4,
    category: 'diplomatic',
    title: 'SEVEN DAWNS',
    wardCode: 'DAY-07',
    inkColor: 'emerald',
    shape: 'circle',
    rotation: -4,
    requirement: 'Reach a 7-Day Daily Checkpoint streak.',
    bonusLabel: '+10% Stress Resistance',
    bonusEffect: { stressResistPercent: 10 },
  },
  {
    id: 'endless-overstay',
    spreadIndex: 4,
    category: 'diplomatic',
    title: 'OVERSTAY VISA',
    wardCode: 'END-06',
    inkColor: 'gold',
    shape: 'shield',
    rotation: -5,
    requirement: 'Reach District 6 in Endless Overstay Protocol.',
    bonusLabel: '+8% Squad ATK',
    bonusEffect: { atkPercent: 8 },
  },
  {
    id: 'boss-rush-victor',
    spreadIndex: 4,
    category: 'diplomatic',
    title: 'SOVEREIGN GAUNTLET',
    wardCode: 'BR-04',
    inkColor: 'crimson',
    shape: 'shield',
    rotation: 4,
    requirement: 'Clear 2+ Bosses in Sovereign Boss Rush.',
    bonusLabel: '+6% Squad ATK',
    bonusEffect: { atkPercent: 6 },
  },
  {
    id: 'draft-tactician',
    spreadIndex: 4,
    category: 'diplomatic',
    title: 'SCRAMBLE MASTER',
    wardCode: 'DRF-01',
    inkColor: 'indigo',
    shape: 'octagon',
    rotation: -3,
    requirement: 'Win a Draft Scramble expedition.',
    bonusLabel: '+12 Starting Shield',
    bonusEffect: { startingShield: 12 },
  },
  {
    id: 'consular-escort-ally',
    spreadIndex: 4,
    category: 'diplomatic',
    title: 'CONSULAR ESCORT',
    wardCode: 'ESC-01',
    inkColor: 'gold',
    shape: 'rectangle',
    rotation: 5,
    requirement: 'Complete an expedition alongside a Fellow Envoy Escort.',
    bonusLabel: '+5% Squad Max HP',
    bonusEffect: { hpPercent: 5 },
  },
  {
    id: 'joint-raid-envoy',
    spreadIndex: 4,
    category: 'diplomatic',
    title: 'TITAN DISPATCH',
    wardCode: 'RAD-01',
    inkColor: 'crimson',
    shape: 'circle',
    rotation: -5,
    requirement: 'Complete a Joint Transit Dispatch against the Border Titan.',
    bonusLabel: '+5% Squad ATK',
    bonusEffect: { atkPercent: 5 },
  },
  {
    id: 'hidden-ghost-of-gate',
    spreadIndex: 4,
    category: 'classified',
    hidden: true,
    crypticHint: 'Best the mirror echo of a fellow diplomat in an Embassy trial.',
    bonusMarks: 120,
    title: 'GHOST OF THE GATE',
    wardCode: 'SEC-08',
    inkColor: 'indigo',
    shape: 'shield',
    rotation: 4,
    requirement: "Defeat a Fellow Envoy's squad in a Calibration Duel.",
    bonusLabel: '+5% Crit Chance',
    bonusEffect: { critChanceBonus: 5 },
  },

  // ── SPREAD 5 (Pages 13–14): CLASSIFIED ARCHIVE (8 Hidden Secret Stamps) ──
  {
    id: 'hidden-brink-of-ruin',
    spreadIndex: 5,
    category: 'classified',
    hidden: true,
    crypticHint: 'Topple a Sovereign with a breath of life left—a tenth or less.',
    bonusMarks: 140,
    title: 'BRINK OF RUIN',
    wardCode: 'SEC-01',
    inkColor: 'crimson',
    shape: 'shield',
    rotation: -5,
    requirement: 'Win a Boss fight with a surviving Courier at <=10% HP.',
    bonusLabel: '+8% Squad Max HP',
    bonusEffect: { hpPercent: 8 },
  },
  {
    id: 'hidden-madness-majesty',
    spreadIndex: 5,
    category: 'classified',
    hidden: true,
    crypticHint: 'Break past panic into golden resolve twice in one journey.',
    bonusMarks: 130,
    title: 'MADNESS INTO MAJESTY',
    wardCode: 'SEC-03',
    inkColor: 'gold',
    shape: 'circle',
    rotation: 5,
    requirement: 'Awaken Diplomatic Resolve Virtue twice in one run.',
    bonusLabel: '+15% Stress Resistance',
    bonusEffect: { stressResistPercent: 15 },
  },
  {
    id: 'hidden-paupers-passage',
    spreadIndex: 5,
    category: 'classified',
    hidden: true,
    crypticHint: 'Cross an entire World without spending a coin or uncorking a vial.',
    bonusMarks: 160,
    title: "PAUPER'S PASSAGE",
    wardCode: 'SEC-05',
    inkColor: 'emerald',
    shape: 'rectangle',
    rotation: -3,
    requirement: 'Clear a World with 0 Scrip spent and 0 Consumables used.',
    bonusLabel: '+25 Starting Run Scrip',
    bonusEffect: { startingScrip: 25 },
  },
  {
    id: 'hidden-double-six',
    spreadIndex: 5,
    category: 'classified',
    hidden: true,
    crypticHint: 'Let Fortune strike six twice before a single skirmish ends.',
    bonusMarks: 110,
    title: 'DOUBLE-SIX SMUGGLER',
    wardCode: 'SEC-07',
    inkColor: 'gold',
    shape: 'octagon',
    rotation: 6,
    requirement: 'Roll two natural 6s on the Fate Die in one combat.',
    bonusLabel: '+6% Crit Chance',
    bonusEffect: { critChanceBonus: 6 },
  },
  {
    id: 'hidden-overkill-decree',
    spreadIndex: 5,
    category: 'classified',
    hidden: true,
    crypticHint: 'Deliver three hundred points of ruin in one decisive strike.',
    bonusMarks: 140,
    title: 'OVERKILL DECREE',
    wardCode: 'SEC-09',
    inkColor: 'crimson',
    shape: 'shield',
    rotation: -4,
    requirement: 'Deal 300+ damage in a single hit.',
    bonusLabel: '+8% Squad ATK',
    bonusEffect: { atkPercent: 8 },
  },
  {
    id: 'hidden-unbreakable-line',
    spreadIndex: 5,
    category: 'classified',
    hidden: true,
    crypticHint: 'Absorb a hundred and twenty blows against pure Aether wards in one clash.',
    bonusMarks: 120,
    title: 'UNBREAKABLE LINE',
    wardCode: 'SEC-10',
    inkColor: 'indigo',
    shape: 'shield',
    rotation: 4,
    requirement: 'Block 120+ damage with Shields in a single fight.',
    bonusLabel: '+18 Starting Shield',
    bonusEffect: { startingShield: 18 },
  },
  {
    id: 'hidden-midnight-border',
    spreadIndex: 5,
    category: 'classified',
    hidden: true,
    crypticHint: 'Stamp your passport or clear a gate in the witching hours (11 PM–3 AM).',
    bonusMarks: 100,
    title: 'MIDNIGHT BORDER',
    wardCode: 'SEC-11',
    inkColor: 'indigo',
    shape: 'circle',
    rotation: -6,
    requirement: 'Claim a Daily Check-In or clear a node between 11 PM and 3 AM local time.',
    bonusLabel: '+10% Stress Resistance',
    bonusEffect: { stressResistPercent: 10 },
  },
  {
    id: 'hidden-true-completionist',
    spreadIndex: 5,
    category: 'classified',
    hidden: true,
    crypticHint: 'Fill thirty visas across the grand ledger to claim the final gold leaf.',
    bonusMarks: 250,
    title: 'TRUE COMPLETIONIST',
    wardCode: 'SEC-12',
    inkColor: 'gold',
    shape: 'shield',
    rotation: 2,
    requirement: 'Unlock 30+ other Visa Stamps.',
    bonusLabel: '+10% Squad Max HP',
    bonusEffect: { hpPercent: 10 },
  },
];

export const HIDDEN_STAMP_ID_SET = new Set(
  VISA_STAMPS_V7.filter((s) => s.hidden).map((s) => s.id)
);

export const STAMP_SPREAD_META: {
  spreadIndex: 0 | 1 | 2 | 3 | 4 | 5;
  pagesLabel: string;
  title: string;
  subtitle: string;
  category: string;
}[] = [
  {
    spreadIndex: 0,
    pagesLabel: 'PAGES 13–14',
    title: 'World Clearances & Sovereign Seals',
    subtitle: '8 Official Realm Transit & Hazard Endorsements',
    category: 'world',
  },
  {
    spreadIndex: 1,
    pagesLabel: 'PAGES 15–16',
    title: 'Elemental Mastery',
    subtitle: '7 Reaction & Spectrum Visas · 1 Classified Slot',
    category: 'elemental',
  },
  {
    spreadIndex: 2,
    pagesLabel: 'PAGES 17–18',
    title: 'Tactical Discipline',
    subtitle: '7 Breach, Relay & Resolve Visas · 1 Classified Slot',
    category: 'tactical',
  },
  {
    spreadIndex: 3,
    pagesLabel: 'PAGES 19–20',
    title: 'Consular Patronage & Craft',
    subtitle: '7 Embassy, Bond & Synthesis Visas · 1 Classified Slot',
    category: 'craft',
  },
  {
    spreadIndex: 4,
    pagesLabel: 'PAGES 21–22',
    title: 'Diplomatic & Mode Honors',
    subtitle: '7 Gauntlet, Escort & Dispatch Visas · 1 Classified Slot',
    category: 'diplomatic',
  },
  {
    spreadIndex: 5,
    pagesLabel: 'PAGES 23–24',
    title: 'Classified Archive',
    subtitle: '8 Black-Wax Redacted Secret Endorsements',
    category: 'classified',
  },
];

// ============================================================================
// 6 PRE-SEEDED NPC FELLOW ENVOYS (DIPLOMATIC REGISTRY)
// ============================================================================

export function createSeededFellowEnvoys(): FellowEnvoy[] {
  return [
    {
      id: 'envoy-npc-1',
      passportCode: 'VB-MRD1-MARA-7K9P',
      callsign: 'CONSUL MARA',
      title: 'Meridian Runner',
      homeWard: 'Meridian Concourse',
      motto: 'Every timetable is a promise written in brass.',
      coverMaterial: 'obsidian_navy',
      foilTrim: 'gilded_brass',
      avatarId: 'avatar-1',
      isNpc: true,
      pinnedStampIds: ['entry-visa', 'ward-1-cleared', 'stagger-breaker'],
      showcaseCourier: {
        courierId: 'kael-vance',
        level: 6,
        endorsement: 2,
        statGrade: 'A',
        traitIds: ['iron-ledger', 'fortified-spine'],
        atk: 31,
        def: 29,
        maxHp: 215,
      },
      defenseSquadIds: ['kael-vance', 'lyra-ash', 'tamsin-reed'],
      defenseLevel: 4,
      lastPostcardSentDate: null,
      lastPostcardClaimedDate: null,
      duelWins: 0,
    },
    {
      id: 'envoy-npc-2',
      passportCode: 'VB-AUR2-THAL-4M2X',
      callsign: 'NAUTICA VEX',
      title: 'Tide-Breaker',
      homeWard: 'Aurelia Sunken Tides',
      motto: 'Chart the undertow before you drop anchor.',
      coverMaterial: 'ivory_sovereign',
      foilTrim: 'cobalt_enamel',
      avatarId: 'avatar-3',
      isNpc: true,
      pinnedStampIds: ['ward-2-cleared', 'permafrost-warden', 'flawless-auditor'],
      showcaseCourier: {
        courierId: 'maren-kestrel',
        level: 7,
        endorsement: 2,
        statGrade: 'S',
        traitIds: ['frost-temper', 'swift-auditor'],
        atk: 35,
        def: 26,
        maxHp: 204,
      },
      defenseSquadIds: ['maren-kestrel', 'nerissa-kelp', 'mira-solis'],
      defenseLevel: 5,
      lastPostcardSentDate: null,
      lastPostcardClaimedDate: null,
      duelWins: 0,
    },
    {
      id: 'envoy-npc-3',
      passportCode: 'VB-CND3-ASHN-8R6Q',
      callsign: 'KILNMASTER REN',
      title: 'Caldera Auditor',
      homeWard: 'Cinderveil Caldera',
      motto: 'If the wax melts, stamp it in basalt instead.',
      coverMaterial: 'volcanic_slate',
      foilTrim: 'crimson_velvet',
      avatarId: 'avatar-2',
      isNpc: true,
      pinnedStampIds: ['ward-3-cleared', 'thermal-alchemist', 'collision-expert'],
      showcaseCourier: {
        courierId: 'lyra-ash',
        level: 8,
        endorsement: 3,
        statGrade: 'S',
        traitIds: ['pyroclast', 'thermal-conductor'],
        atk: 44,
        def: 19,
        maxHp: 178,
      },
      defenseSquadIds: ['calder-vane', 'lyra-ash', 'vespa-ash'],
      defenseLevel: 6,
      lastPostcardSentDate: null,
      lastPostcardClaimedDate: null,
      duelWins: 0,
    },
    {
      id: 'envoy-npc-4',
      passportCode: 'VB-SYL4-BRIR-5T3N',
      callsign: 'WARDEN SYLVA',
      title: 'Canopy Warden',
      homeWard: 'Sylvanglass Canopy',
      motto: 'Roots remember every road the storm erased.',
      coverMaterial: 'forest_consulate',
      foilTrim: 'emerald_sylvanglass',
      avatarId: 'avatar-4',
      isNpc: true,
      pinnedStampIds: ['ward-4-cleared', 'wildfire-pyro', 'bond-devotee'],
      showcaseCourier: {
        courierId: 'briar-vane',
        level: 9,
        endorsement: 2,
        statGrade: 'S',
        traitIds: ['vanguard-thorns', 'apothecary-seal'],
        atk: 42,
        def: 25,
        maxHp: 224,
      },
      defenseSquadIds: ['torin-bastion', 'briar-vane', 'rowan-bough'],
      defenseLevel: 7,
      lastPostcardSentDate: null,
      lastPostcardClaimedDate: null,
      duelWins: 0,
    },
    {
      id: 'envoy-npc-5',
      passportCode: 'VB-CLK9-ORLO-2V9C',
      callsign: 'ARCHIVIST ORLO',
      title: 'Grand Envoy',
      homeWard: 'Clockwork Annex',
      motto: 'Borrow a second today, repay it in victory.',
      coverMaterial: 'burgundy_diplomatic',
      foilTrim: 'gilded_brass',
      avatarId: 'avatar-5',
      isNpc: true,
      pinnedStampIds: ['temporal-savant', 'reaudit-splus', 'embassy-patron'],
      showcaseCourier: {
        courierId: 'tamsin-reed',
        level: 8,
        endorsement: 3,
        statGrade: 'S+',
        traitIds: ['chrono-frugal', 'field-medic'],
        atk: 34,
        def: 24,
        maxHp: 210,
      },
      defenseSquadIds: ['orion-kel', 'seraph-lume', 'tamsin-reed'],
      defenseLevel: 6,
      lastPostcardSentDate: null,
      lastPostcardClaimedDate: null,
      duelWins: 0,
    },
    {
      id: 'envoy-npc-6',
      passportCode: 'VB-PVL0-SORA-9H4W',
      callsign: 'INSPECTOR SORA',
      title: 'Classified Archivist',
      homeWard: 'Port Vael Customs',
      motto: 'No contraband passes Gate Zero uninspected.',
      coverMaterial: 'obsidian_navy',
      foilTrim: 'crimson_velvet',
      avatarId: 'avatar-6',
      isNpc: true,
      pinnedStampIds: ['hazard-1-cleared', 'fate-six-roller', 'daily-contractor'],
      showcaseCourier: {
        courierId: 'sable-vance',
        level: 7,
        endorsement: 2,
        statGrade: 'A',
        traitIds: ['executioner', 'duelist-poise'],
        atk: 40,
        def: 18,
        maxHp: 172,
      },
      defenseSquadIds: ['kael-vance', 'sable-vance', 'doran-flint'],
      defenseLevel: 5,
      lastPostcardSentDate: null,
      lastPostcardClaimedDate: null,
      duelWins: 0,
    },
  ];
}

// ============================================================================
// JOINT TRANSIT DISPATCH — BORDER TITAN RAID BOSS & MILESTONE CHESTS
// ============================================================================

export interface RaidMilestoneChest {
  id: string;
  threshold: number;
  label: string;
  rewardLabel: string;
  marks: number;
  ink: number;
  manuals: number;
  vouchers: number;
}

export const JOINT_RAID_MILESTONES: RaidMilestoneChest[] = [
  {
    id: 'raid-chest-1',
    threshold: 350,
    label: 'Tier I Customs Crate',
    rewardLabel: '+80 Marks · +4 Audit Ink',
    marks: 80,
    ink: 4,
    manuals: 0,
    vouchers: 0,
  },
  {
    id: 'raid-chest-2',
    threshold: 850,
    label: 'Tier II Consular Trunk',
    rewardLabel: '+120 Marks · +6 Audit Ink · +2 Manuals',
    marks: 120,
    ink: 6,
    manuals: 2,
    vouchers: 0,
  },
  {
    id: 'raid-chest-3',
    threshold: 1600,
    label: 'Tier III Sovereign Strongbox',
    rewardLabel: '+180 Marks · +10 Audit Ink · +1 Voucher',
    marks: 180,
    ink: 10,
    manuals: 2,
    vouchers: 1,
  },
  {
    id: 'raid-chest-4',
    threshold: 2800,
    label: 'Tier IV Diplomatic Vault',
    rewardLabel: '+260 Marks · +15 Audit Ink · +2 Vouchers',
    marks: 260,
    ink: 15,
    manuals: 4,
    vouchers: 2,
  },
];

export function getCurrentWeekKey(now: Date = new Date()): string {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function createInitialJointRaidState(): JointRaidState {
  return {
    weekKey: getCurrentWeekKey(),
    bossId: 'border-titan-colossus',
    bossName: 'The Brass Embargo Colossus',
    bossMaxHp: 3500,
    totalDamageDealt: 0,
    dispatchesToday: 0,
    lastDispatchDate: null,
    claimedChestIds: [],
    partnerHistory: [],
  };
}

// ============================================================================
// CHECKSUM-VALIDATED VISABOUND PASSPORT CODE (VB-...) ENCODE / DECODE
// ============================================================================

interface PassportCodePayload {
  c: string; // callsign
  t: string; // titleId
  m: PassportCoverMaterial;
  f: PassportCoverTrim;
  a: string; // avatarId
  w: string; // homeWard
  mo: string; // motto
  sc: string; // showcaseCourierId
  sl: number; // showcase level
  se: number; // endorsement
  sg: StatGrade;
  sa: number; // atk
  sd: number; // def
  sh: number; // maxHp
  sf?: boolean; // showcaseCourier.isFoil
  sq: string[]; // defenseSquadIds
  ps: string[]; // pinnedStampIds
}

function computeChecksum4(str: string): string {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 1679616).toString(36).toUpperCase().padStart(4, '0');
}

function toBase64Url(input: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(input, 'utf8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }
  const bytes = new TextEncoder().encode(input);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(padded, 'base64').toString('utf8');
  }
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeVisaboundPassportCode(
  save: PlayerSaveState,
  showcaseStats: { atk: number; def: number; maxHp: number }
): string {
  const showcaseId = save.profile.showcaseCourierId || save.activeSquad[0] || 'kael-vance';
  const progress = save.roster[showcaseId];
  const payload: PassportCodePayload = {
    c: (save.profile.callsign || 'COURIER-01').slice(0, 18),
    t: save.profile.titleId || 'licensed-courier',
    m: save.profile.coverMaterial || 'obsidian_navy',
    f: save.passportTrim || 'gilded_brass',
    a: save.profile.avatarId || 'avatar-1',
    w: (save.profile.homeWard || 'Meridian Concourse').slice(0, 26),
    mo: (save.profile.motto || '').slice(0, 80),
    sc: showcaseId,
    sl: progress?.level ?? 1,
    se: progress?.endorsement ?? 0,
    sg: progress?.statGrade ?? 'B',
    sa: Math.round(showcaseStats.atk),
    sd: Math.round(showcaseStats.def),
    sh: Math.round(showcaseStats.maxHp),
    sf: Boolean(progress?.hasFoil && progress?.useFoil),
    sq: save.activeSquad.slice(0, 3),
    ps: save.profile.pinnedStampIds.slice(0, 3),
  };
  const body = toBase64Url(JSON.stringify(payload));
  const check = computeChecksum4(body);
  return `VB-${check}-${body}`;
}

export function decodeVisaboundPassportCode(
  rawCode: string
): { ok: true; envoy: FellowEnvoy } | { ok: false; error: string } {
  const trimmed = rawCode.trim();
  if (!trimmed.startsWith('VB-')) {
    return { ok: false, error: 'Passport code must start with "VB-".' };
  }
  const parts = trimmed.split('-');
  if (parts.length < 3) {
    return { ok: false, error: 'Malformed Visabound Passport code.' };
  }
  const check = parts[1].toUpperCase();
  const body = parts.slice(2).join('-');
  if (!body || check !== computeChecksum4(body)) {
    return { ok: false, error: 'Passport checksum failed — verify the full VB- code.' };
  }
  try {
    const parsed = JSON.parse(fromBase64Url(body)) as Partial<PassportCodePayload>;
    if (!parsed || typeof parsed.c !== 'string' || typeof parsed.sc !== 'string') {
      return { ok: false, error: 'Passport dossier payload is incomplete.' };
    }
    const titleObj = BEARER_TITLES.find((t) => t.id === parsed.t);
    const validMaterials: PassportCoverMaterial[] = [
      'obsidian_navy',
      'burgundy_diplomatic',
      'forest_consulate',
      'ivory_sovereign',
      'volcanic_slate',
    ];
    const validTrims: PassportCoverTrim[] = [
      'gilded_brass',
      'cobalt_enamel',
      'crimson_velvet',
      'emerald_sylvanglass',
    ];
    const coverMaterial: PassportCoverMaterial = validMaterials.includes(
      parsed.m as PassportCoverMaterial
    )
      ? (parsed.m as PassportCoverMaterial)
      : 'obsidian_navy';
    const foilTrim: PassportCoverTrim = validTrims.includes(
      parsed.f as PassportCoverTrim
    )
      ? (parsed.f as PassportCoverTrim)
      : 'gilded_brass';
    const squad =
      Array.isArray(parsed.sq) && parsed.sq.length === 3
        ? parsed.sq.map(String)
        : [parsed.sc, 'lyra-ash', 'tamsin-reed'];
    const envoy: FellowEnvoy = {
      id: `envoy-code-${check.toLowerCase()}-${parsed.c.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8)}`,
      passportCode: trimmed,
      callsign: parsed.c.slice(0, 18),
      title: titleObj?.label ?? 'Licensed Courier',
      homeWard: typeof parsed.w === 'string' ? parsed.w.slice(0, 26) : 'Meridian Concourse',
      motto: typeof parsed.mo === 'string' ? parsed.mo.slice(0, 80) : 'Fellow Visabound Envoy.',
      coverMaterial,
      foilTrim,
      avatarId: typeof parsed.a === 'string' ? parsed.a : 'avatar-1',
      isNpc: false,
      pinnedStampIds: Array.isArray(parsed.ps) ? parsed.ps.slice(0, 3).map(String) : ['entry-visa'],
      showcaseCourier: {
        courierId: parsed.sc,
        level: Math.max(1, Math.min(20, Number(parsed.sl) || 1)),
        endorsement: Math.max(0, Math.min(6, Number(parsed.se) || 0)),
        statGrade: (['D', 'C', 'B', 'A', 'S', 'S+'].includes(String(parsed.sg))
          ? parsed.sg
          : 'B') as StatGrade,
        traitIds: ['iron-passport'],
        atk: Math.max(14, Math.min(95, Number(parsed.sa) || 26)),
        def: Math.max(10, Math.min(80, Number(parsed.sd) || 20)),
        maxHp: Math.max(90, Math.min(480, Number(parsed.sh) || 165)),
        isFoil: Boolean(parsed.sf),
      },
      defenseSquadIds: squad,
      defenseLevel: Math.max(1, Math.min(20, Number(parsed.sl) || 4)),
      lastPostcardSentDate: null,
      lastPostcardClaimedDate: null,
      duelWins: 0,
    };
    return { ok: true, envoy };
  } catch {
    return { ok: false, error: 'Could not decode Visabound Passport payload.' };
  }
}

// ============================================================================
// CUSTOMS RELIC SYNTHESIS FORGE (FUSE 2 SEALS -> 1 FORGED HYBRID SEAL)
// ============================================================================

export function canSynthesizeSeals(sealA: WardSealDef, sealB: WardSealDef): boolean {
  if (!sealA || !sealB || sealA.id === sealB.id) return false;
  if (sealA.isCursed || sealB.isCursed) return false;
  if (sealA.rarity === 'Embassy' || sealB.rarity === 'Embassy') return false;
  return true;
}

export function synthesizeTwoSeals(sealA: WardSealDef, sealB: WardSealDef): WardSealDef {
  const mergedEffect: WardSealDef['effect'] = {};
  const keys = new Set([
    ...Object.keys(sealA.effect),
    ...Object.keys(sealB.effect),
  ]) as Set<keyof WardSealDef['effect']>;

  for (const k of keys) {
    const va = sealA.effect[k];
    const vb = sealB.effect[k];
    if (typeof va === 'number' || typeof vb === 'number') {
      const sum = (typeof va === 'number' ? va : 0) + (typeof vb === 'number' ? vb : 0);
      // Forged Hybrid boosts combined numeric stat by +15% (min +1)
      const boosted = Math.max(sum + 1, Math.round(sum * 1.15));
      (mergedEffect as Record<string, number>)[k] = boosted;
    }
  }

  const shortA = sealA.name.split(' ')[0];
  const shortB = sealB.name.split(' ').slice(-1)[0];
  return {
    id: `forged-${sealA.id}-${sealB.id}-${Date.now().toString(36).slice(-3)}`,
    name: `Forged ${shortA} ${shortB}`,
    code: 'SYN-HYB',
    rarity: 'Embassy',
    artId: sealA.artId,
    synergyTag: `Hybrid · ${sealA.synergyTag.split('·')[0].trim()} + ${sealB.synergyTag.split('·')[0].trim()}`,
    description: `Forged Hybrid combining ${sealA.name} & ${sealB.name} at +15% potency.`,
    shopCost: 0,
    effect: mergedEffect,
  };
}

export function getElementAccent(el: ElementType): string {
  switch (el) {
    case 'Cinder':
      return '#EA580C';
    case 'Frost':
      return '#0284C7';
    case 'Verdant':
      return '#059669';
    case 'Chrono':
      return '#7C3AED';
  }
}
