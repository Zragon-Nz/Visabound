import React, { useId } from 'react';
import { ElementType } from '../game/types';

export type SpritePose = 'idle' | 'attack' | 'cast' | 'hit' | 'staggered' | 'ko';

interface CharacterSprite2DProps {
  courierId: string;
  element?: ElementType;
  pose?: SpritePose;
  facing?: 'right' | 'left';
  showShadow?: boolean;
  ghostAura?: boolean;
  isFoil?: boolean;
  className?: string;
}

/**
 * 7 Bespoke Anatomical Rigs — Unified Hand-Inked Tactical Paper-Standee Art Direction
 * Inspired by Wildfrost, Darkest Dungeon & Wargroove:
 *  - Crisp tapered charcoal ink outlines (#181412, 2.6px outer / 1.2px inner detail)
 *  - Warm archival cream die-cut standee rim (#F6F2E9) via SVG filter/halo
 *  - 2-tone flat gouache cel-shading (zero glossy AI airbrushing)
 *  - Articulated multi-part <g> layers (legs, torso/cloak, head, weapon-arm)
 */
type StandeeRig =
  | 'juggernaut'
  | 'arcanist'
  | 'stalker'
  | 'musketeer'
  | 'chronosage'
  | 'warden'
  | 'artificer';

type WeaponKind =
  | 'halberd'
  | 'tome'
  | 'lantern'
  | 'carbine'
  | 'daggers'
  | 'rapier'
  | 'glaive'
  | 'greatshield'
  | 'scepter'
  | 'twinblades'
  | 'longbow'
  | 'wrench'
  | 'greatsword'
  | 'trident'
  | 'censer'
  | 'thornbow'
  | 'harpoongun'
  | 'totem';

type HeadgearKind =
  | 'helm'
  | 'hood'
  | 'hat'
  | 'goggles'
  | 'circlet'
  | 'tricorne'
  | 'crown'
  | 'halo'
  | 'band'
  | 'antlers'
  | 'visor'
  | 'none';

type BrowMood = 'stern' | 'fierce' | 'calm' | 'sly';

interface CourierStandeeProfile {
  rig: StandeeRig;
  coat: string;
  coatShadow: string;
  trim: string;
  accent: string;
  hair: string;
  skin: string;
  skinShadow: string;
  headgear: HeadgearKind;
  weapon: WeaponKind;
  mood: BrowMood;
  cloakSplit?: boolean;
  scarf?: boolean;
}

const INK = '#181412';
const PAPER_RIM = '#F6F2E9';

const COURIER_PROFILES: Record<string, CourierStandeeProfile> = {
  // === STARTERS & CORE ROSTER ===
  'kael-vance': {
    rig: 'juggernaut',
    coat: '#284A70',
    coatShadow: '#162C46',
    trim: '#DFBE72',
    accent: '#7DD3FC',
    hair: '#3A4658',
    skin: '#ECCBB0',
    skinShadow: '#CCA383',
    headgear: 'visor',
    weapon: 'halberd',
    mood: 'stern',
    scarf: true,
  },
  'lyra-ash': {
    rig: 'arcanist',
    coat: '#9E2A2B',
    coatShadow: '#5E1618',
    trim: '#E8C56E',
    accent: '#FB923C',
    hair: '#3F1815',
    skin: '#DFB594',
    skinShadow: '#BE8F6C',
    headgear: 'hood',
    weapon: 'tome',
    mood: 'fierce',
  },
  'tamsin-reed': {
    rig: 'chronosage',
    coat: '#EAE0C8',
    coatShadow: '#C7B898',
    trim: '#C99B3B',
    accent: '#A78BFA',
    hair: '#6B3F24',
    skin: '#F1D4BC',
    skinShadow: '#D4B093',
    headgear: 'halo',
    weapon: 'lantern',
    mood: 'calm',
  },
  'doran-flint': {
    rig: 'musketeer',
    coat: '#5E3A2A',
    coatShadow: '#3A2116',
    trim: '#D9A441',
    accent: '#F97316',
    hair: '#291D18',
    skin: '#CE9F7D',
    skinShadow: '#AC7C5B',
    headgear: 'hat',
    weapon: 'carbine',
    mood: 'sly',
    scarf: true,
  },
  'mira-solis': {
    rig: 'stalker',
    coat: '#1E5270',
    coatShadow: '#103145',
    trim: '#C8E6F5',
    accent: '#38BDF8',
    hair: '#E2EDF5',
    skin: '#F0D7C5',
    skinShadow: '#D0B29C',
    headgear: 'band',
    weapon: 'daggers',
    mood: 'fierce',
    cloakSplit: true,
  },
  'felix-sterling': {
    rig: 'musketeer',
    coat: '#423163',
    coatShadow: '#261B3D',
    trim: '#E2C275',
    accent: '#FBBF24',
    hair: '#2C1E19',
    skin: '#E6C2A3',
    skinShadow: '#C29A7A',
    headgear: 'tricorne',
    weapon: 'rapier',
    mood: 'sly',
  },
  'seraphine-knox': {
    rig: 'arcanist',
    coat: '#7E241E',
    coatShadow: '#491210',
    trim: '#F0C869',
    accent: '#FDBA74',
    hair: '#1E1816',
    skin: '#D6A684',
    skinShadow: '#B38261',
    headgear: 'circlet',
    weapon: 'glaive',
    mood: 'stern',
  },
  'balthazar-cairn': {
    rig: 'juggernaut',
    coat: '#354252',
    coatShadow: '#1E2733',
    trim: '#D4A84A',
    accent: '#93C5FD',
    hair: '#6B7280',
    skin: '#DFB697',
    skinShadow: '#BC9070',
    headgear: 'helm',
    weapon: 'greatshield',
    mood: 'stern',
  },
  'isolde-verne': {
    rig: 'chronosage',
    coat: '#2E2A5C',
    coatShadow: '#1A173B',
    trim: '#E6C67A',
    accent: '#C4B5FD',
    hair: '#E5E1EC',
    skin: '#F0D8C8',
    skinShadow: '#CEB09E',
    headgear: 'crown',
    weapon: 'scepter',
    mood: 'calm',
  },
  'corvus-hale': {
    rig: 'stalker',
    coat: '#262C38',
    coatShadow: '#141821',
    trim: '#B68F40',
    accent: '#F87171',
    hair: '#141316',
    skin: '#E4C1A8',
    skinShadow: '#BF9A80',
    headgear: 'hood',
    weapon: 'twinblades',
    mood: 'fierce',
    cloakSplit: true,
  },
  'garrick-thorne': {
    rig: 'musketeer',
    coat: '#324B3A',
    coatShadow: '#1C2E22',
    trim: '#D8B362',
    accent: '#6EE7B7',
    hair: '#5A3A22',
    skin: '#D9AE8C',
    skinShadow: '#B58967',
    headgear: 'hat',
    weapon: 'longbow',
    mood: 'stern',
  },
  'mina-cogwell': {
    rig: 'artificer',
    coat: '#7C4B28',
    coatShadow: '#4B2B14',
    trim: '#E8C56E',
    accent: '#38BDF8',
    hair: '#9A3412',
    skin: '#F0D0B6',
    skinShadow: '#CEAA8C',
    headgear: 'goggles',
    weapon: 'wrench',
    mood: 'sly',
  },
  'ronan-vane': {
    rig: 'juggernaut',
    coat: '#7D231C',
    coatShadow: '#4A120E',
    trim: '#D9A74A',
    accent: '#F97316',
    hair: '#241816',
    skin: '#C89674',
    skinShadow: '#A27252',
    headgear: 'band',
    weapon: 'greatsword',
    mood: 'fierce',
  },
  'aurelia-voss': {
    rig: 'chronosage',
    coat: '#1B5E6F',
    coatShadow: '#0F3845',
    trim: '#F0D182',
    accent: '#5EEAD4',
    hair: '#F4F1E8',
    skin: '#EDD0B8',
    skinShadow: '#CAAB91',
    headgear: 'circlet',
    weapon: 'trident',
    mood: 'calm',
  },
  'vesper-norde': {
    rig: 'arcanist',
    coat: '#263B59',
    coatShadow: '#152338',
    trim: '#C9D8E8',
    accent: '#60A5FA',
    hair: '#CBD5E1',
    skin: '#F2DDD0',
    skinShadow: '#D0B7A7',
    headgear: 'hood',
    weapon: 'censer',
    mood: 'calm',
  },
  'orion-kel': {
    rig: 'artificer',
    coat: '#342A4F',
    coatShadow: '#1E1730',
    trim: '#E4C16F',
    accent: '#A78BFA',
    hair: '#4B3624',
    skin: '#DFB694',
    skinShadow: '#BC916F',
    headgear: 'goggles',
    weapon: 'lantern',
    mood: 'sly',
  },
  'sable-vance': {
    rig: 'stalker',
    coat: '#202634',
    coatShadow: '#10141D',
    trim: '#E2C275',
    accent: '#38BDF8',
    hair: '#1A1C24',
    skin: '#E6C4AA',
    skinShadow: '#C29E84',
    headgear: 'band',
    weapon: 'twinblades',
    mood: 'fierce',
    scarf: true,
    cloakSplit: true,
  },
  'nadia-sterling': {
    rig: 'arcanist',
    coat: '#5E2440',
    coatShadow: '#381325',
    trim: '#ECCB7E',
    accent: '#F472B6',
    hair: '#2E1A22',
    skin: '#D4A180',
    skinShadow: '#B07D5C',
    headgear: 'circlet',
    weapon: 'tome',
    mood: 'calm',
  },
  // === v6.0 EXPANSION COURIERS (VERDANT & WORLD SPECIALISTS) ===
  'briar-vane': {
    rig: 'warden',
    coat: '#245B3E',
    coatShadow: '#133624',
    trim: '#DFBD6F',
    accent: '#4ADE80',
    hair: '#4A2C1D',
    skin: '#E6C2A3',
    skinShadow: '#C29B7B',
    headgear: 'antlers',
    weapon: 'thornbow',
    mood: 'stern',
  },
  'maren-kestrel': {
    rig: 'musketeer',
    coat: '#1D596B',
    coatShadow: '#103642',
    trim: '#E5C67E',
    accent: '#38BDF8',
    hair: '#3A2A20',
    skin: '#E8C5A8',
    skinShadow: '#C49F81',
    headgear: 'tricorne',
    weapon: 'harpoongun',
    mood: 'sly',
    scarf: true,
  },
  'nerissa-kelp': {
    rig: 'warden',
    coat: '#175452',
    coatShadow: '#0C3130',
    trim: '#D9C28B',
    accent: '#5EEAD4',
    hair: '#1E4A4A',
    skin: '#DEC0A8',
    skinShadow: '#B99A82',
    headgear: 'circlet',
    weapon: 'trident',
    mood: 'calm',
  },
  'calder-vane': {
    rig: 'juggernaut',
    coat: '#6E281B',
    coatShadow: '#42150D',
    trim: '#E8B85C',
    accent: '#FB923C',
    hair: '#2B1D19',
    skin: '#C99672',
    skinShadow: '#A3724F',
    headgear: 'helm',
    weapon: 'greatsword',
    mood: 'fierce',
  },
  'vespa-ash': {
    rig: 'stalker',
    coat: '#8A2E1B',
    coatShadow: '#52180D',
    trim: '#F0CA74',
    accent: '#FACC15',
    hair: '#3B1410',
    skin: '#E0B594',
    skinShadow: '#BB8E6E',
    headgear: 'goggles',
    weapon: 'daggers',
    mood: 'sly',
    cloakSplit: true,
  },
  'torin-bastion': {
    rig: 'warden',
    coat: '#2E5236',
    coatShadow: '#19321E',
    trim: '#CFA856',
    accent: '#86EFAC',
    hair: '#523B26',
    skin: '#CFA07D',
    skinShadow: '#AA7D5C',
    headgear: 'antlers',
    weapon: 'totem',
    mood: 'stern',
  },
  'rowan-bough': {
    rig: 'warden',
    coat: '#346644',
    coatShadow: '#1D3E28',
    trim: '#E4C476',
    accent: '#34D399',
    hair: '#7A3E24',
    skin: '#EFCFB6',
    skinShadow: '#CCAA90',
    headgear: 'hood',
    weapon: 'thornbow',
    mood: 'calm',
  },
  'seraph-lume': {
    rig: 'chronosage',
    coat: '#42316B',
    coatShadow: '#261A42',
    trim: '#F2D280',
    accent: '#FDE047',
    hair: '#EFECE6',
    skin: '#EED2BC',
    skinShadow: '#CBAD96',
    headgear: 'halo',
    weapon: 'scepter',
    mood: 'calm',
  },
  // === WORLD 2–4 NATIVE COURIERS (v4.0–v8.0 COMPLETE ROSTER COVERAGE) ===
  'coralyn-tide': {
    rig: 'warden',
    coat: '#134E5E',
    coatShadow: '#0A2E38',
    trim: '#E8C67A',
    accent: '#67E8F9',
    hair: '#1D3E4E',
    skin: '#E8CBB8',
    skinShadow: '#C3A28D',
    headgear: 'circlet',
    weapon: 'lantern',
    mood: 'calm',
    scarf: true,
  },
  'thalassa-vey': {
    rig: 'chronosage',
    coat: '#0E3A54',
    coatShadow: '#072233',
    trim: '#F3D68C',
    accent: '#5EEAD4',
    hair: '#D8F3F0',
    skin: '#DDECEB',
    skinShadow: '#AFC8C8',
    headgear: 'crown',
    weapon: 'trident',
    mood: 'stern',
  },
  'ignis-kael': {
    rig: 'juggernaut',
    coat: '#5E2018',
    coatShadow: '#34100C',
    trim: '#EAB354',
    accent: '#FB923C',
    hair: '#241715',
    skin: '#C8926E',
    skinShadow: '#9E6C4B',
    headgear: 'helm',
    weapon: 'greatsword',
    mood: 'fierce',
  },
  'ashara-sol': {
    rig: 'stalker',
    coat: '#8F2418',
    coatShadow: '#54120B',
    trim: '#F5CE74',
    accent: '#FDE047',
    hair: '#3A1410',
    skin: '#E3B492',
    skinShadow: '#BD8C6B',
    headgear: 'circlet',
    weapon: 'twinblades',
    mood: 'fierce',
    cloakSplit: true,
  },
  'sylvan-orr': {
    rig: 'musketeer',
    coat: '#1F5438',
    coatShadow: '#10301F',
    trim: '#DFBD6F',
    accent: '#4ADE80',
    hair: '#4C331F',
    skin: '#E5C3A2',
    skinShadow: '#BE9A79',
    headgear: 'antlers',
    weapon: 'thornbow',
    mood: 'stern',
    scarf: true,
  },
  'lyriel-prism': {
    rig: 'arcanist',
    coat: '#155248',
    coatShadow: '#0A2E29',
    trim: '#F0D07E',
    accent: '#A7F3D0',
    hair: '#E2F8F0',
    skin: '#F1D9C6',
    skinShadow: '#CCAFA0',
    headgear: 'halo',
    weapon: 'scepter',
    mood: 'calm',
  },
};

export type FoilSchemeName =
  | 'Gilded Ivory'
  | 'Nocturne Silver'
  | 'Rose-Copper'
  | 'Prismatic Teal';

interface FoilCollectorPalette {
  scheme: FoilSchemeName;
  coat: string;
  coatShadow: string;
  trim: string;
  accent: string;
  rim: string;
}

const FOIL_SCHEMES: FoilCollectorPalette[] = [
  {
    scheme: 'Gilded Ivory',
    coat: '#EFE7D2',
    coatShadow: '#C7B691',
    trim: '#E5B94C',
    accent: '#FDE047',
    rim: '#F6DC8C',
  },
  {
    scheme: 'Nocturne Silver',
    coat: '#263047',
    coatShadow: '#131926',
    trim: '#E2E8F0',
    accent: '#93C5FD',
    rim: '#E2E8F0',
  },
  {
    scheme: 'Rose-Copper',
    coat: '#6B2A3E',
    coatShadow: '#3D1522',
    trim: '#F0B69C',
    accent: '#FDA4AF',
    rim: '#F5C4A8',
  },
  {
    scheme: 'Prismatic Teal',
    coat: '#114B59',
    coatShadow: '#092B34',
    trim: '#F2D078',
    accent: '#5EEAD4',
    rim: '#99F6E4',
  },
];

export function getFoilCollectorScheme(courierId: string): FoilCollectorPalette {
  let hash = 0;
  for (let i = 0; i < courierId.length; i++) {
    hash = (hash * 33 + courierId.charCodeAt(i)) >>> 0;
  }
  return FOIL_SCHEMES[hash % FOIL_SCHEMES.length];
}

function getFoilPalette(courierId: string, base: CourierStandeeProfile): CourierStandeeProfile {
  const foil = getFoilCollectorScheme(courierId);
  return {
    ...base,
    coat: foil.coat,
    coatShadow: foil.coatShadow,
    trim: foil.trim,
    accent: foil.accent,
  };
}

function getFallbackProfile(courierId: string, element?: ElementType): CourierStandeeProfile {
  let hash = 0;
  for (let i = 0; i < courierId.length; i++) {
    hash = (hash * 31 + courierId.charCodeAt(i)) >>> 0;
  }
  const rigs: StandeeRig[] = [
    'juggernaut',
    'arcanist',
    'stalker',
    'musketeer',
    'chronosage',
    'warden',
    'artificer',
  ];
  const weapons: WeaponKind[] = [
    'halberd',
    'tome',
    'twinblades',
    'carbine',
    'scepter',
    'thornbow',
    'wrench',
  ];
  const hats: HeadgearKind[] = ['visor', 'hood', 'band', 'hat', 'halo', 'antlers', 'goggles'];
  const idx = hash % rigs.length;
  const palette =
    element === 'Cinder'
      ? { coat: '#8E2B22', coatShadow: '#541610', accent: '#FB923C' }
      : element === 'Frost'
      ? { coat: '#245274', coatShadow: '#133047', accent: '#7DD3FC' }
      : element === 'Verdant'
      ? { coat: '#245B3E', coatShadow: '#133624', accent: '#4ADE80' }
      : { coat: '#3E2D62', coatShadow: '#23183A', accent: '#C4B5FD' };

  return {
    rig: rigs[idx],
    coat: palette.coat,
    coatShadow: palette.coatShadow,
    trim: '#DFBE72',
    accent: palette.accent,
    hair: ['#2A201D', '#5E3824', '#D8DFE8', '#3F1D1A'][hash % 4],
    skin: ['#ECCBB0', '#DFB594', '#CE9F7D'][hash % 3],
    skinShadow: ['#CAA588', '#BC8F6E', '#A87A59'][hash % 3],
    headgear: hats[idx],
    weapon: weapons[idx],
    mood: (['stern', 'fierce', 'calm', 'sly'] as BrowMood[])[hash % 4],
  };
}

// ============================================================================
// SIGNATURE HAND-INKED WEAPON ARTICULATION LAYER
// ============================================================================

const StandeeWeapon: React.FC<{ weapon: WeaponKind; accent: string; trim: string }> = ({
  weapon,
  accent,
  trim,
}) => {
  switch (weapon) {
    case 'halberd':
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
          <line x1="100" y1="20" x2="88" y2="146" stroke="#5C4430" strokeWidth="4.4" />
          <line x1="100" y1="20" x2="88" y2="146" stroke={INK} strokeWidth="1.4" />
          <path d="M98 20 L118 8 L112 34 L126 42 L106 54 L94 40 Z" fill="#C4D4E4" />
          <path d="M104 26 L120 40 L106 49 L97 38 Z" fill={accent} strokeWidth="1.4" />
          <rect x="93" y="42" width="10" height="7" rx="1.5" fill={trim} />
        </g>
      );
    case 'tome':
      return (
        <g stroke={INK} strokeWidth="2.2" strokeLinejoin="round">
          <path d="M92 66 L122 58 L128 90 L98 98 Z" fill="#5A1E1E" />
          <path d="M96 68 L120 62 L124 88 L100 94 Z" fill="#F5ECD6" strokeWidth="1.3" />
          <path d="M108 65 L112 91" stroke={INK} strokeWidth="1.2" />
          {/* Floating gouache flame glyph */}
          <path d="M108 54 C102 44 108 32 114 24 C118 34 126 40 120 52 C116 58 110 58 108 54 Z" fill={accent} />
          <path d="M111 50 C109 44 112 38 114 34 C117 40 119 46 115 51 Z" fill="#FEF08A" stroke="none" />
        </g>
      );
    case 'lantern':
      return (
        <g stroke={INK} strokeWidth="2.2" strokeLinejoin="round">
          <line x1="96" y1="30" x2="96" y2="146" stroke="#6E5434" strokeWidth="3.8" />
          <path d="M96 32 C108 26 118 32 118 44" fill="none" stroke={trim} strokeWidth="3" />
          <rect x="108" y="44" width="18" height="24" rx="4" fill={trim} />
          <rect x="111" y="48" width="12" height="16" rx="2" fill={accent} strokeWidth="1.2" />
          <circle cx="117" cy="56" r="3.5" fill="#FFFBEB" stroke="none" />
        </g>
      );
    case 'carbine':
    case 'harpoongun':
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
          <path d="M84 86 L132 72 L134 80 L96 94 L86 102 L78 96 Z" fill="#523726" />
          <path d="M96 81 L134 70 L136 77 L98 88 Z" fill="#64748B" />
          <rect x="112" y="73" width="10" height="8" rx="1" fill={trim} />
          <polygon points="134,71 142,68 136,77" fill={accent} />
        </g>
      );
    case 'daggers':
    case 'twinblades':
      return (
        <g stroke={INK} strokeWidth="2.2" strokeLinejoin="round">
          <path d="M92 80 L130 62 L120 82 L94 90 Z" fill="#CBD5E1" />
          <path d="M104 74 L124 66 L116 78 Z" fill={accent} stroke="none" />
          <rect x="88" y="78" width="10" height="12" rx="2" fill={trim} />
          {/* Offhand reverse blade */}
          <path d="M44 86 L18 102 L30 108 L50 94 Z" fill="#94A3B8" />
        </g>
      );
    case 'rapier':
      return (
        <g stroke={INK} strokeWidth="2.2" strokeLinejoin="round">
          <line x1="94" y1="86" x2="138" y2="48" stroke="#E2E8F0" strokeWidth="3.2" />
          <circle cx="94" cy="86" r="7" fill="none" stroke={trim} strokeWidth="3" />
          <circle cx="94" cy="86" r="3" fill={accent} stroke="none" />
        </g>
      );
    case 'glaive':
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
          <line x1="98" y1="22" x2="88" y2="146" stroke="#593B2B" strokeWidth="4" />
          <path d="M98 14 C118 22 122 46 102 64 L94 42 Z" fill="#E2E8F0" />
          <path d="M101 24 C112 30 113 44 102 54 Z" fill={accent} stroke="none" />
        </g>
      );
    case 'greatshield':
      return (
        <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
          <path d="M88 58 L128 62 L124 114 L106 132 L86 114 Z" fill="#2A3A4E" />
          <path d="M94 64 L122 67 L119 109 L106 123 L92 109 Z" fill="#3B516B" strokeWidth="1.3" />
          <path d="M107 68 L107 118 M94 88 L120 88" stroke={trim} strokeWidth="3.2" />
          <polygon points="107,78 115,88 107,98 99,88" fill={accent} />
        </g>
      );
    case 'greatsword':
      return (
        <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
          <path d="M96 84 L126 16 L136 24 L106 90 Z" fill="#CBD5E1" />
          <line x1="103" y1="82" x2="128" y2="24" stroke={accent} strokeWidth="2.4" />
          <path d="M86 80 L114 92 L110 98 L82 86 Z" fill={trim} />
        </g>
      );
    case 'scepter':
      return (
        <g stroke={INK} strokeWidth="2.2" strokeLinejoin="round">
          <line x1="100" y1="32" x2="90" y2="146" stroke={trim} strokeWidth="3.8" />
          <circle cx="102" cy="24" r="11" fill="none" stroke={trim} strokeWidth="3" />
          <polygon points="102,15 109,24 102,33 95,24" fill={accent} />
        </g>
      );
    case 'trident':
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
          <line x1="102" y1="24" x2="90" y2="146" stroke="#1E5266" strokeWidth="4" />
          <path d="M88 26 L92 44 L114 44 L118 26" fill="none" stroke={trim} strokeWidth="3.4" />
          <line x1="103" y1="12" x2="103" y2="44" stroke={accent} strokeWidth="3.4" />
        </g>
      );
    case 'longbow':
    case 'thornbow':
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
          <path d="M100 32 C126 54 126 106 100 128" fill="none" stroke="#5C4026" strokeWidth="4.4" />
          <line x1="100" y1="34" x2="100" y2="126" stroke="#E5DEC9" strokeWidth="1.5" />
          <line x1="90" y1="80" x2="134" y2="80" stroke={trim} strokeWidth="2.4" />
          <polygon points="134,75 142,80 134,85" fill={accent} />
        </g>
      );
    case 'wrench':
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
          <line x1="92" y1="90" x2="124" y2="50" stroke={trim} strokeWidth="5.4" />
          <path d="M118 42 C126 36 136 42 134 52 L126 48 L122 54 L114 48 Z" fill="#94A3B8" />
          <circle cx="122" cy="52" r="3" fill={accent} stroke="none" />
        </g>
      );
    case 'totem':
      return (
        <g stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
          <rect x="94" y="34" width="14" height="108" rx="4" fill="#5A3E28" />
          <path d="M88 46 L114 46 L110 66 L92 66 Z" fill={trim} />
          <circle cx="101" cy="56" r="5" fill={accent} />
          <path d="M90 82 L112 82 M90 100 L112 100" stroke={accent} strokeWidth="2.2" />
        </g>
      );
    case 'censer':
    default:
      return (
        <g stroke={INK} strokeWidth="2.2" strokeLinejoin="round">
          <line x1="98" y1="26" x2="90" y2="146" stroke="#475569" strokeWidth="3.6" />
          <path d="M98 28 L116 42" stroke={trim} strokeWidth="2.2" />
          <polygon points="116,42 126,56 116,68 106,56" fill={trim} />
          <circle cx="116" cy="55" r="4" fill={accent} stroke="none" />
        </g>
      );
  }
};

// ============================================================================
// HEADGEAR & EXPRESSIVE GRAPHIC FACE LAYER
// ============================================================================

const StandeeHead: React.FC<{ p: CourierStandeeProfile; dy?: number }> = ({ p, dy = 0 }) => {
  const renderBrows = () => {
    switch (p.mood) {
      case 'fierce':
        return (
          <>
            <line x1="63" y1={35 + dy} x2="71" y2={37.5 + dy} stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
            <line x1="85" y1={35 + dy} x2="77" y2={37.5 + dy} stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
          </>
        );
      case 'sly':
        return (
          <>
            <line x1="63" y1={36 + dy} x2="71" y2={35 + dy} stroke={INK} strokeWidth="2" strokeLinecap="round" />
            <line x1="77" y1={37 + dy} x2="85" y2={34 + dy} stroke={INK} strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'calm':
        return (
          <>
            <path d={`M63 ${36 + dy} Q67 ${34 + dy} 71 ${36 + dy}`} fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
            <path d={`M77 ${36 + dy} Q81 ${34 + dy} 85 ${36 + dy}`} fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
          </>
        );
      default:
        return (
          <>
            <line x1="63" y1={35.5 + dy} x2="71" y2={36.5 + dy} stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
            <line x1="77" y1={36.5 + dy} x2="85" y2={35.5 + dy} stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
          </>
        );
    }
  };

  const renderHeadgear = () => {
    switch (p.headgear) {
      case 'helm':
        return (
          <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
            <path d={`M54 ${38 + dy} C54 ${18 + dy} 90 ${18 + dy} 90 ${38 + dy} L88 ${52 + dy} L78 ${48 + dy} L78 ${38 + dy} L66 ${38 + dy} L66 ${48 + dy} L56 ${52 + dy} Z`} fill="#475569" />
            <path d={`M72 ${14 + dy} L76 ${28 + dy} L68 ${28 + dy} Z`} fill={p.trim} />
          </g>
        );
      case 'visor':
        return (
          <g stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
            <path d={`M55 ${34 + dy} C56 ${18 + dy} 88 ${18 + dy} 89 ${34 + dy} L85 ${38 + dy} L59 ${38 + dy} Z`} fill="#3B5578" />
            <path d={`M62 ${22 + dy} L72 ${14 + dy} L82 ${22 + dy}`} fill={p.trim} />
          </g>
        );
      case 'hood':
        return (
          <path
            d={`M50 ${54 + dy} C48 ${22 + dy} 60 ${16 + dy} 72 ${16 + dy} C86 ${16 + dy} 96 ${24 + dy} 94 ${54 + dy} L84 ${50 + dy} C86 ${34 + dy} 82 ${26 + dy} 72 ${26 + dy} C62 ${26 + dy} 58 ${34 + dy} 60 ${50 + dy} Z`}
            fill={p.coat}
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        );
      case 'hat':
      case 'tricorne':
        return (
          <g stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
            <path d={`M44 ${32 + dy} Q72 ${24 + dy} 102 ${32 + dy} Q72 ${38 + dy} 44 ${32 + dy} Z`} fill={p.coatShadow} />
            <path d={`M56 ${30 + dy} L61 ${14 + dy} L83 ${14 + dy} L88 ${30 + dy} Z`} fill={p.coat} />
            <rect x="57" y={25 + dy} width="30" height="4.5" fill={p.trim} strokeWidth="1.4" />
          </g>
        );
      case 'goggles':
        return (
          <g stroke={INK} strokeWidth="2">
            <rect x="57" y={24 + dy} width="30" height="5" rx="2" fill="#5C3D26" />
            <circle cx="65" cy={26.5 + dy} r="5.5" fill={p.trim} />
            <circle cx="79" cy={26.5 + dy} r="5.5" fill={p.trim} />
            <circle cx="65" cy={26.5 + dy} r="3.2" fill={p.accent} stroke="none" />
            <circle cx="79" cy={26.5 + dy} r="3.2" fill={p.accent} stroke="none" />
          </g>
        );
      case 'halo':
        return (
          <g stroke={INK} strokeWidth="1.8">
            <ellipse cx="72" cy={18 + dy} rx="20" ry="5.5" fill="none" stroke={p.trim} strokeWidth="3" />
            <circle cx="72" cy={12.5 + dy} r="3.5" fill={p.accent} />
          </g>
        );
      case 'antlers':
        return (
          <g stroke={INK} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d={`M59 ${28 + dy} L44 ${12 + dy} M52 ${20 + dy} L54 ${10 + dy}`} fill="none" stroke={p.trim} strokeWidth="4" />
            <path d={`M85 ${28 + dy} L100 ${12 + dy} M92 ${20 + dy} L90 ${10 + dy}`} fill="none" stroke={p.trim} strokeWidth="4" />
            <path d={`M59 ${28 + dy} L44 ${12 + dy} M85 ${28 + dy} L100 ${12 + dy}`} fill="none" stroke={INK} strokeWidth="1.4" />
          </g>
        );
      case 'crown':
      case 'circlet':
        return (
          <path
            d={`M56 ${30 + dy} L60 ${18 + dy} L67 ${26 + dy} L72 ${15 + dy} L77 ${26 + dy} L84 ${18 + dy} L88 ${30 + dy} Z`}
            fill={p.trim}
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        );
      case 'band':
        return (
          <path
            d={`M55 ${29 + dy} Q72 ${25 + dy} 89 ${29 + dy} L89 ${34 + dy} Q72 ${30 + dy} 55 ${34 + dy} Z`}
            fill={p.accent}
            stroke={INK}
            strokeWidth="1.8"
          />
        );
      default:
        return null;
    }
  };

  return (
    <g>
      {/* Back hair volume */}
      <path
        d={`M55 ${34 + dy} C50 ${46 + dy} 52 ${58 + dy} 58 ${62 + dy} L86 ${62 + dy} C92 ${56 + dy} 94 ${44 + dy} 89 ${32 + dy} Z`}
        fill={p.hair}
        stroke={INK}
        strokeWidth="2.3"
      />
      {/* Head with 2-tone flat gouache shadow */}
      <path
        d={`M58 ${32 + dy} C58 ${20 + dy} 86 ${20 + dy} 86 ${34 + dy} C86 ${48 + dy} 79 ${56 + dy} 72 ${56 + dy} C65 ${56 + dy} 58 ${48 + dy} 58 ${32 + dy} Z`}
        fill={p.skin}
        stroke={INK}
        strokeWidth="2.4"
      />
      {/* Hard-edged cel shadow along chin & left cheek */}
      <path
        d={`M59 ${38 + dy} C60 ${49 + dy} 66 ${55 + dy} 72 ${55 + dy} C76 ${55 + dy} 80 ${53 + dy} 82 ${50 + dy} C74 ${52 + dy} 65 ${49 + dy} 62 ${38 + dy} Z`}
        fill={p.skinShadow}
        stroke="none"
      />
      {/* Expressive graphic eyes */}
      {p.headgear !== 'helm' && (
        <g>
          <ellipse cx="67.5" cy={41.5 + dy} rx="2.7" ry="3.2" fill="#FFFDF8" stroke={INK} strokeWidth="1.3" />
          <ellipse cx="80.5" cy={41.5 + dy} rx="2.7" ry="3.2" fill="#FFFDF8" stroke={INK} strokeWidth="1.3" />
          <circle cx="68.3" cy={41.6 + dy} r="1.7" fill={INK} />
          <circle cx="81.3" cy={41.6 + dy} r="1.7" fill={INK} />
          <circle cx="68.9" cy={40.6 + dy} r="0.7" fill="#FFFFFF" />
          <circle cx="81.9" cy={40.6 + dy} r="0.7" fill="#FFFFFF" />
          {renderBrows()}
          {/* Graphic subtle mouth */}
          <path d={`M70 ${49.5 + dy} Q74 ${50.5 + dy} 77 ${49 + dy}`} fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}
      {/* Front hair fringe */}
      <path
        d={`M56 ${33 + dy} C56 ${18 + dy} 88 ${18 + dy} 88 ${33 + dy} C82 ${26 + dy} 77 ${27 + dy} 72 ${32 + dy} C67 ${27 + dy} 61 ${27 + dy} 56 ${33 + dy} Z`}
        fill={p.hair}
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {renderHeadgear()}
    </g>
  );
};

// ============================================================================
// MAIN UNIFIED 2D PAPER-STANDEE COURIER COMPONENT
// ============================================================================

export const CharacterSprite2D: React.FC<CharacterSprite2DProps> = ({
  courierId,
  element,
  pose = 'idle',
  facing = 'right',
  showShadow = true,
  ghostAura = false,
  isFoil = false,
  className = 'w-24 h-28',
}) => {
  const uid = useId().replace(/:/g, '');
  const baseProfile = COURIER_PROFILES[courierId] ?? getFallbackProfile(courierId, element);
  const foilScheme = isFoil ? getFoilCollectorScheme(courierId) : null;
  const p = isFoil ? getFoilPalette(courierId, baseProfile) : baseProfile;
  const flip = facing === 'left' ? 'translate(144, 0) scale(-1, 1)' : undefined;
  const isIdle = pose === 'idle';

  // Articulated pose transforms for multi-part body groups
  const torsoTransform =
    pose === 'attack'
      ? 'translate(6, -2) rotate(8 72 106)'
      : pose === 'cast'
      ? 'translate(0, -4) rotate(-5 72 106)'
      : pose === 'hit'
      ? 'translate(-7, 2) rotate(-10 72 106)'
      : pose === 'staggered'
      ? 'translate(-2, 10) rotate(6 72 106)'
      : undefined;

  const headTransform =
    pose === 'attack'
      ? 'translate(8, -1) rotate(6 72 52)'
      : pose === 'cast'
      ? 'translate(-2, -6) rotate(-7 72 52)'
      : pose === 'hit'
      ? 'translate(-10, 3) rotate(-14 72 52)'
      : pose === 'staggered'
      ? 'translate(2, 12) rotate(10 72 52)'
      : undefined;

  const weaponTransform =
    pose === 'attack'
      ? 'translate(12, -8) rotate(26 92 84)'
      : pose === 'cast'
      ? 'translate(4, -14) rotate(-18 92 84)'
      : pose === 'hit'
      ? 'translate(-8, 6) rotate(-16 92 84)'
      : pose === 'staggered'
      ? 'translate(-4, 14) rotate(18 92 84)'
      : undefined;

  const legsTransform =
    pose === 'staggered'
      ? 'translate(0, 5) scale(1, 0.92)'
      : pose === 'attack'
      ? 'translate(3, 0)'
      : undefined;

  const renderRigLegs = () => {
    switch (p.rig) {
      case 'juggernaut':
        return (
          <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
            <path d="M48 110 L42 150 L60 150 L64 110 Z" fill="#1F2937" />
            <path d="M78 110 L84 150 L102 150 L96 110 Z" fill="#2A3648" />
            <rect x="44" y="132" width="16" height="8" rx="1.5" fill={p.trim} strokeWidth="1.5" />
            <rect x="83" y="132" width="16" height="8" rx="1.5" fill={p.trim} strokeWidth="1.5" />
          </g>
        );
      case 'stalker':
        return (
          <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M56 108 L36 148 L50 150 L68 112 Z" fill="#1B212C" />
            <path d="M74 108 L96 146 L110 144 L86 108 Z" fill="#2A3242" />
          </g>
        );
      case 'chronosage':
        return (
          <g stroke={INK} strokeWidth="2.2" strokeLinejoin="round">
            <ellipse
              cx="72"
              cy="146"
              rx="32"
              ry="7"
              fill="none"
              stroke={p.accent}
              strokeWidth="2.2"
              strokeDasharray="6 4"
            />
            <path d="M56 112 L50 138 L72 142 L94 138 L88 112 Z" fill={p.coatShadow} />
          </g>
        );
      default:
        return (
          <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M56 110 L50 148 L64 148 L68 110 Z" fill="#232936" />
            <path d="M76 110 L82 148 L96 148 L88 110 Z" fill="#31394A" />
          </g>
        );
    }
  };

  const renderRigTorso = () => {
    switch (p.rig) {
      case 'juggernaut':
        return (
          <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
            {/* Heavy Back Cape */}
            <path d="M40 60 L24 138 L78 134 L98 62 Z" fill={p.coatShadow} />
            {/* Broad Armored Chestplate */}
            <path d="M38 60 L106 60 L98 114 L46 114 Z" fill={p.coat} />
            {/* 2-Tone Cel Shadow Side */}
            <path d="M38 60 L58 60 L54 114 L46 114 Z" fill={p.coatShadow} stroke="none" />
            {/* Center Gold Belt & Tabard */}
            <rect x="44" y="96" width="56" height="10" fill={p.trim} />
            <path d="M62 106 L82 106 L78 138 L66 138 Z" fill={p.coat} />
            {/* Massive Asymmetric Pauldrons */}
            <path d="M26 68 C32 44 56 44 60 68 L34 78 Z" fill={p.coatShadow} />
            <path d="M84 68 C88 44 112 44 118 68 L94 78 Z" fill={p.trim} />
            {p.scarf && <path d="M50 56 Q72 68 94 56 L92 65 Q72 76 52 65 Z" fill={p.accent} />}
          </g>
        );
      case 'arcanist':
        return (
          <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
            {/* High Flared Collar */}
            <path d="M46 58 L38 38 L58 48 L86 48 L106 38 L98 58 Z" fill={p.coatShadow} />
            {/* Long Scholar Robe */}
            <path d="M50 58 L94 58 L104 140 L72 146 L40 140 Z" fill={p.coat} />
            <path d="M50 58 L64 58 L54 142 L40 140 Z" fill={p.coatShadow} stroke="none" />
            {/* Embroidered Sash */}
            <path d="M64 60 L80 60 L84 134 L72 142 L60 134 Z" fill={p.trim} />
            <polygon points="72,76 79,88 72,100 65,88" fill={p.accent} />
          </g>
        );
      case 'stalker':
        return (
          <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
            {/* Wind-whipped Split Scarf */}
            <path d="M56 58 C28 54 12 68 8 88 L26 92 C36 78 48 72 64 70 Z" fill={p.accent} />
            <path d="M50 66 C30 84 20 112 24 134 L58 122 L70 68 Z" fill={p.coatShadow} />
            {/* Tapered Agile Jerkin */}
            <path d="M52 60 L92 62 L88 112 L48 110 Z" fill={p.coat} />
            <path d="M52 60 L64 61 L60 111 L48 110 Z" fill={p.coatShadow} stroke="none" />
            <line x1="52" y1="64" x2="88" y2="96" stroke={p.trim} strokeWidth="3.4" />
            <rect x="49" y="96" width="39" height="8" fill={p.trim} />
          </g>
        );
      case 'musketeer':
        return (
          <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
            {/* Asymmetric Frontier Capelet */}
            <path d="M46 60 C24 72 18 104 26 126 L62 116 L76 62 Z" fill={p.coatShadow} />
            {/* Tailored Frontier Coat */}
            <path d="M50 60 L92 60 L98 122 L72 114 L46 122 Z" fill={p.coat} />
            <path d="M50 60 L64 60 L60 118 L46 122 Z" fill={p.coatShadow} stroke="none" />
            <rect x="48" y="94" width="46" height="8" fill={p.trim} />
            {p.scarf && <path d="M52 56 Q72 68 92 56 L96 68 L80 72 L50 64 Z" fill={p.accent} />}
          </g>
        );
      case 'chronosage':
        return (
          <g stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
            {/* Floating Astrolabe Back Halo */}
            <circle cx="72" cy="70" r="30" fill="none" stroke={p.trim} strokeWidth="2.2" strokeDasharray="8 5" />
            <path d="M50 56 L94 56 L100 130 L72 138 L44 130 Z" fill={p.coat} />
            <path d="M50 56 L64 56 L58 134 L44 130 Z" fill={p.coatShadow} stroke="none" />
            <path d="M64 58 L80 58 L82 126 L72 134 L62 126 Z" fill={p.trim} />
            <circle cx="72" cy="84" r="6" fill={p.accent} />
          </g>
        );
      case 'warden':
        return (
          <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
            {/* Layered Leaf & Vine Mantle */}
            <path d="M44 60 C24 78 22 116 32 138 L62 124 L76 140 L94 120 L92 62 Z" fill={p.coatShadow} />
            <path d="M48 60 L94 60 L98 118 L72 126 L44 116 Z" fill={p.coat} />
            <path d="M36 66 C44 50 64 50 68 68 C56 76 44 76 36 66 Z" fill={p.accent} />
            <path d="M78 66 C86 52 104 54 106 70 C94 76 82 74 78 66 Z" fill={p.trim} />
            <path d="M46 94 Q72 102 96 94" fill="none" stroke={p.trim} strokeWidth="4" />
          </g>
        );
      case 'artificer':
      default:
        return (
          <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
            {/* Brass Boiler Backpack */}
            <rect x="28" y="54" width="24" height="44" rx="6" fill={p.trim} />
            <circle cx="40" cy="68" r="5" fill={p.accent} strokeWidth="1.5" />
            <path d="M34 54 L34 42 L44 42 L44 54" fill="#475569" />
            {/* Sturdy Utility Coat & Leather Apron */}
            <path d="M50 60 L94 60 L98 122 L46 122 Z" fill={p.coat} />
            <path d="M56 76 L88 76 L90 124 L54 124 Z" fill={p.coatShadow} />
            <rect x="50" y="92" width="44" height="9" fill={p.trim} />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 144 168"
      className={`overflow-visible select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        {/* Paper-Cut Standee Die-Cut Cream / Archival Foil Rim Filter */}
        <filter id={`standee-${uid}`} x="-14%" y="-12%" width="128%" height="124%">
          <feMorphology in="SourceAlpha" result="DILATED" operator="dilate" radius={isFoil ? '2.8' : '2.4'} />
          <feFlood
            floodColor={ghostAura ? '#93C5FD' : foilScheme ? foilScheme.rim : PAPER_RIM}
            floodOpacity={ghostAura ? '0.84' : '0.96'}
            result="RIMCOLOR"
          />
          <feComposite in="RIMCOLOR" in2="DILATED" operator="in" result="OUTLINE" />
          <feDropShadow dx="0" dy="4" stdDeviation="2.5" floodColor="#090C14" floodOpacity="0.58" />
          <feMerge>
            <feMergeNode in="OUTLINE" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        {isFoil && (
          <linearGradient id={`foil-sheen-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.32" />
            <stop offset="38%" stopColor="#67E8F9" stopOpacity="0.22" />
            <stop offset="68%" stopColor="#F9A8D4" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#FDE047" stopOpacity="0.34" />
          </linearGradient>
        )}
      </defs>

      {showShadow && (
        <ellipse
          cx="72"
          cy="154"
          rx="36"
          ry="8.5"
          fill="#060912"
          fillOpacity={pose === 'ko' ? 0.22 : 0.62}
        />
      )}

      <g
        transform={flip}
        filter={`url(#standee-${uid})`}
        style={{
          opacity: pose === 'ko' ? 0.45 : ghostAura ? 0.94 : 1,
          filter:
            pose === 'hit'
              ? 'brightness(2.1)'
              : pose === 'ko'
              ? 'grayscale(0.85)'
              : undefined,
        }}
      >
        <g
          transform={
            pose === 'ko'
              ? 'translate(10, 56) rotate(-78 72 110)'
              : undefined
          }
        >
          {/* 1. Articulated Legs */}
          <g transform={legsTransform}>{renderRigLegs()}</g>

          {/* 2. Articulated Torso & Cloak */}
          <g className={isIdle ? 'standee-torso-idle' : undefined} transform={torsoTransform}>
            {renderRigTorso()}
          </g>

          {/* 3. Articulated Head & Headgear */}
          <g className={isIdle ? 'standee-head-idle' : undefined} transform={headTransform}>
            <StandeeHead p={p} dy={p.rig === 'juggernaut' ? -2 : 0} />
          </g>

          {/* 4. Articulated Weapon Arm */}
          <g className={isIdle ? 'standee-weapon-idle' : undefined} transform={weaponTransform}>
            <path
              d="M84 70 L102 86 L94 94 L76 78 Z"
              fill={p.coat}
              stroke={INK}
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <StandeeWeapon weapon={p.weapon} accent={p.accent} trim={p.trim} />
          </g>

          {pose === 'cast' && (
            <ellipse
              cx="72"
              cy="152"
              rx="42"
              ry="10"
              fill="none"
              stroke={p.accent}
              strokeWidth="2.4"
              strokeDasharray="6 4"
            />
          )}
        </g>
      </g>

      {/* Archival Foil Edition collector seal & prism glints */}
      {isFoil && pose !== 'ko' && (
        <g pointerEvents="none">
          <ellipse
            cx="72"
            cy="152"
            rx="40"
            ry="9"
            fill="none"
            stroke={`url(#foil-sheen-${uid})`}
            strokeWidth="2.4"
            strokeDasharray="7 3"
          />
          <g transform="translate(120, 22)">
            <polygon
              points="0,-11 3,-3 11,0 3,3 0,11 -3,3 -11,0 -3,-3"
              fill="#FEF08A"
              stroke={INK}
              strokeWidth="1.2"
            />
            <circle cx="0" cy="0" r="2.2" fill="#FFFDF8" />
          </g>
          <polygon
            points="24,42 26,47 31,49 26,51 24,56 22,51 17,49 22,47"
            fill="#67E8F9"
            opacity="0.9"
          />
        </g>
      )}
    </svg>
  );
};

// ============================================================================
// UNIFIED HAND-INKED PAPER-STANDEE ENEMIES, BOSSES & GHOST DUELISTS
// ============================================================================

interface EnemySprite2DProps {
  artVariant: string;
  isBoss?: boolean;
  isElite?: boolean;
  phase?: 1 | 2;
  pose?: SpritePose;
  showShadow?: boolean;
  className?: string;
}

export const EnemySprite2D: React.FC<EnemySprite2DProps> = ({
  artVariant,
  isBoss = false,
  isElite = false,
  phase = 1,
  pose = 'idle',
  showShadow = true,
  className = 'w-28 h-36',
}) => {
  const uid = useId().replace(/:/g, '');
  const isPhase2 = isBoss && phase === 2;

  // Embassy Calibration Duel: Ghost Courier Opponent renders unified CharacterSprite2D facing left!
  if (artVariant.startsWith('courier:')) {
    const cid = artVariant.slice('courier:'.length);
    return (
      <CharacterSprite2D
        courierId={cid}
        pose={pose}
        facing="left"
        showShadow={showShadow}
        ghostAura
        className={className}
      />
    );
  }

  const isIdle = pose === 'idle';
  const bodyTransform =
    pose === 'ko'
      ? 'translate(-10, 56) rotate(78 76 112)'
      : pose === 'attack'
      ? 'translate(-12, -5) rotate(-7 76 112)'
      : pose === 'hit'
      ? 'translate(9, 2) rotate(9 76 112)'
      : pose === 'staggered'
      ? 'translate(4, 10) rotate(5 76 112)'
      : undefined;

  const renderBody = () => {
    switch (artVariant) {
      // WORLD 1 / SOVEREIGN STAMP BOSS
      case 'boss3':
      case 'boss1':
      case 'boss2':
      case 'boss-ward-5': {
        const primary = artVariant === 'boss2' ? '#1E4A6B' : artVariant === 'boss3' ? '#3B1E2E' : '#4E2C1E';
        const shadow = '#201315';
        const trim = isPhase2 ? '#FB923C' : '#E2C275';
        return (
          <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
            {isPhase2 && (
              <g opacity="0.9">
                <path d="M84 68 L150 22 L136 74 L154 96 L92 92 Z" fill="#F97316" fillOpacity="0.45" stroke="#FBBF24" strokeWidth="2" />
                <path d="M64 68 L6 22 L22 74 L8 96 L60 92 Z" fill="#F97316" fillOpacity="0.45" stroke="#FBBF24" strokeWidth="2" />
              </g>
            )}
            <path d="M44 66 L106 66 L120 148 L32 148 Z" fill={primary} />
            <path d="M44 66 L66 66 L54 148 L32 148 Z" fill={shadow} stroke="none" />
            <path d="M56 70 L94 70 L98 148 L52 148 Z" fill="#1D2436" />
            <path d="M30 62 C36 42 58 44 62 66 L34 78 Z" fill={trim} />
            <path d="M88 66 C92 44 114 42 122 62 L114 78 Z" fill={trim} />
            <path d="M56 44 C56 22 94 22 94 44 L88 64 L62 64 Z" fill="#2A3244" />
            <path d="M54 28 L60 8 L70 22 L76 4 L82 22 L92 8 L96 28 Z" fill={trim} />
            <ellipse cx="67" cy="44" rx="4.2" ry="2.6" fill={isPhase2 ? '#FF4500' : '#FDE047'} stroke="none" />
            <ellipse cx="83" cy="44" rx="4.2" ry="2.6" fill={isPhase2 ? '#FF4500' : '#FDE047'} stroke="none" />
            {/* Giant Sovereign Brass Stamp Hammer */}
            <line x1="28" y1="20" x2="40" y2="148" stroke="#7A5B2A" strokeWidth="5.5" />
            <rect x="10" y="16" width="40" height="24" rx="4" fill={trim} />
            <rect x="14" y="40" width="32" height="8" fill={isPhase2 ? '#EF4444' : '#991B1B'} />
          </g>
        );
      }

      case 'boss_aurelia': {
        const glow = isPhase2 ? '#38BDF8' : '#5EEAD4';
        return (
          <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
            <path d="M90 66 C126 36 146 58 134 94 C146 112 128 136 96 122 Z" fill={isPhase2 ? '#0EA5E9' : '#1E6B7B'} />
            <path d="M48 74 L102 74 L114 150 L36 150 Z" fill="#123A4F" />
            <path d="M58 76 L92 76 L96 144 L54 144 Z" fill="#1F5D73" />
            <path d="M56 46 C56 26 94 26 94 46 L88 66 L62 66 Z" fill="#234F63" />
            <path d="M54 32 L46 10 L62 24 L75 4 L88 24 L104 10 L96 32 Z" fill="#F0B67F" />
            <ellipse cx="66" cy="46" rx="4" ry="2.6" fill={glow} stroke="none" />
            <ellipse cx="82" cy="46" rx="4" ry="2.6" fill={glow} stroke="none" />
            <line x1="26" y1="22" x2="36" y2="150" stroke="#99E2EE" strokeWidth="4.5" />
            <path d="M12 24 L16 44 L38 44 L42 24" fill="none" stroke={glow} strokeWidth="4" />
            <line x1="26" y1="10" x2="26" y2="46" stroke={glow} strokeWidth="4" />
          </g>
        );
      }

      case 'boss_cinderveil': {
        const magma = isPhase2 ? '#FDE047' : '#F97316';
        return (
          <g stroke={INK} strokeWidth="2.7" strokeLinejoin="round">
            {isPhase2 && (
              <path d="M84 56 L152 14 L136 74 L154 108 L92 98 Z" fill="#EA580C" fillOpacity="0.48" stroke="#FDE047" strokeWidth="2" />
            )}
            <path d="M36 52 L114 52 L124 114 L98 150 L50 150 L28 114 Z" fill="#2C1D1A" />
            <path d="M36 52 L60 52 L54 150 L28 114 Z" fill="#19100E" stroke="none" />
            <polygon points="75,68 92,88 75,112 58,88" fill={magma} />
            <path d="M46 66 L62 84 M104 66 L88 84 M56 122 L75 108 L94 122" stroke={magma} strokeWidth="3" />
            <path d="M56 38 L75 24 L94 38 L88 58 L62 58 Z" fill="#3A231E" />
            <path d="M56 32 L36 10 L54 44 Z" fill="#47332F" />
            <path d="M94 32 L114 10 L96 44 Z" fill="#47332F" />
            <ellipse cx="67" cy="44" rx="4.5" ry="2.6" fill={magma} stroke="none" />
            <ellipse cx="83" cy="44" rx="4.5" ry="2.6" fill={magma} stroke="none" />
            <path d="M18 14 L36 16 L32 124 L22 124 Z" fill="#EA580C" />
            <line x1="27" y1="22" x2="27" y2="116" stroke="#FEF08A" strokeWidth="2.5" />
            <rect x="12" y="122" width="30" height="8" rx="2" fill="#475569" />
          </g>
        );
      }

      case 'boss_sylvanglass': {
        const prism = isPhase2 ? '#6EE7B7' : '#34D399';
        return (
          <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
            <path d="M62 34 L36 8 M48 20 L48 6 M88 34 L114 8 M102 20 L102 6" stroke="#E2C275" strokeWidth="4" fill="none" strokeLinecap="round" />
            <polygon points="75,4 86,20 75,32 64,20" fill={prism} />
            <path d="M46 60 L104 60 L118 150 L34 150 Z" fill="#174232" />
            <polygon points="75,64 94,98 75,138 56,98" fill={prism} />
            <path d="M56 42 C56 26 94 26 94 42 L86 60 L64 60 Z" fill="#E8F5EE" />
            <ellipse cx="67" cy="44" rx="3.8" ry="2.5" fill={isPhase2 ? '#FDE047' : '#10B981'} stroke="none" />
            <ellipse cx="83" cy="44" rx="3.8" ry="2.5" fill={isPhase2 ? '#FDE047' : '#10B981'} stroke="none" />
            <line x1="26" y1="12" x2="36" y2="150" stroke="#E2C275" strokeWidth="4.2" />
            <polygon points="26,6 38,34 26,48 14,34" fill={prism} />
          </g>
        );
      }

      // QUADRUPED TOLLHOUND / CINDER HOUND / SYLVAN STAG
      case 'hound':
      case 'cinder_hound':
      case 'sylvan_stag': {
        const isCinder = artVariant === 'cinder_hound';
        const isStag = artVariant === 'sylvan_stag';
        const coat = isCinder ? '#6E261A' : isStag ? '#24664A' : '#57483C';
        const coatDark = isCinder ? '#3B110B' : isStag ? '#133828' : '#322820';
        const accent = isCinder ? '#FB923C' : isStag ? '#6EE7B7' : '#E2C275';
        return (
          <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
            {/* Far legs */}
            <path d="M56 102 L44 148 L54 148 L64 108 Z" fill={coatDark} />
            <path d="M100 102 L114 148 L124 148 L110 104 Z" fill={coatDark} />
            {/* Arched Hound Body */}
            <path d="M44 74 C60 60 102 64 118 82 C122 96 112 110 92 108 L54 106 C42 104 38 88 44 74 Z" fill={coat} />
            <path d="M46 92 C66 96 96 96 116 90 C114 104 104 110 88 108 L52 106 Z" fill={coatDark} stroke="none" />
            {/* Jagged Collar & Mane Spikes */}
            <path d="M56 66 L64 46 L76 62 L86 44 L96 64 L106 54 L108 72 Z" fill={accent} />
            {/* Near Legs */}
            <path d="M46 96 L32 148 L44 148 L56 102 Z" fill={coat} />
            <path d="M90 98 L98 148 L110 148 L104 98 Z" fill={coat} />
            {/* Predatory Head */}
            <path d="M20 74 L46 56 L66 64 L62 84 L38 88 L22 82 Z" fill={coat} />
            <polygon points="34,72 44,70 40,78" fill="#FEF08A" stroke="none" />
            {/* Tail */}
            <path d="M116 78 L136 62 L130 78 Z" fill={accent} />
          </g>
        );
      }

      // HEAVY PHALANX / GOLEM / TREANT
      case 'phalanx':
      case 'golem':
      case 'cinder_golem':
      case 'sylvan_treant': {
        const isCinder = artVariant === 'cinder_golem';
        const isTreant = artVariant === 'sylvan_treant';
        const body = isCinder ? '#4A2622' : isTreant ? '#3A5A3E' : '#3C475C';
        const dark = isCinder ? '#261210' : isTreant ? '#1F3322' : '#232B3A';
        const accent = isCinder ? '#F97316' : isTreant ? '#6EE7B7' : '#E2C275';
        return (
          <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
            <path d="M46 110 L40 150 L62 150 L66 110 Z" fill={dark} />
            <path d="M84 110 L90 150 L112 150 L106 110 Z" fill={body} />
            <path d="M36 50 L116 50 L108 114 L44 114 Z" fill={body} />
            <path d="M36 50 L62 50 L58 114 L44 114 Z" fill={dark} stroke="none" />
            <polygon points="76,66 90,82 76,98 62,82" fill={accent} />
            <path d="M56 46 L62 24 L90 24 L96 46 Z" fill={dark} />
            <rect x="64" y="34" width="24" height="5" rx="2" fill={accent} stroke="none" />
            {/* Left Tower Shield */}
            <path d="M16 56 L46 56 L42 126 L26 138 L14 120 Z" fill={accent} />
            <path d="M22 64 L40 64 L37 118 L27 128 L20 116 Z" fill={dark} strokeWidth="1.5" />
          </g>
        );
      }

      // MIMIC / CONTRABAND TRUNK
      case 'mimic':
      case 'ooze': {
        return (
          <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
            {/* Heavy Brass-Bound Chest Base */}
            <path d="M30 88 L122 88 L116 146 L36 146 Z" fill="#6E4424" />
            <path d="M30 88 L58 88 L56 146 L36 146 Z" fill="#472A15" stroke="none" />
            <rect x="44" y="88" width="12" height="58" fill="#D4AF37" />
            <rect x="96" y="88" width="12" height="58" fill="#D4AF37" />
            {/* Gaping Maw */}
            <path d="M32 88 L120 88 L116 64 L36 64 Z" fill="#2A0D10" />
            {/* Fangs */}
            <path d="M40 66 L48 80 L56 66 L64 80 L72 66 L80 80 L88 66 L96 80 L104 66 L112 80" fill="#FFFBEB" />
            {/* Flailing Red Tongue */}
            <path d="M64 88 C46 96 44 114 66 112 C84 110 92 98 84 88 Z" fill="#DC2626" />
            {/* Snapping Lid */}
            <path d="M26 66 C30 34 122 34 126 66 Z" fill="#7C4E28" />
            <rect x="66" y="42" width="20" height="18" rx="2" fill="#E2C275" />
            <circle cx="52" cy="54" r="4.5" fill="#FDE047" />
            <circle cx="100" cy="54" r="4.5" fill="#FDE047" />
          </g>
        );
      }

      // FLOATING WRAITH / CENSOR / OWL / MIRROR
      case 'wraith':
      case 'censor':
      case 'owl':
      case 'mirror': {
        const robe = artVariant === 'owl' ? '#4F3B2B' : '#3B285C';
        const robeDark = '#1E1530';
        const glow = artVariant === 'censor' ? '#F87171' : '#C4B5FD';
        return (
          <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M46 54 L104 54 L118 136 L94 122 L76 142 L58 122 L34 136 Z" fill={robe} />
            <path d="M46 54 L70 54 L58 122 L34 136 Z" fill={robeDark} stroke="none" />
            <path d="M54 52 C54 22 96 22 96 52 Z" fill={robeDark} />
            <ellipse cx="66" cy="40" rx="4" ry="2.6" fill={glow} stroke="none" />
            <ellipse cx="84" cy="40" rx="4" ry="2.6" fill={glow} stroke="none" />
            {/* Floating Seal Ring */}
            <ellipse cx="76" cy="90" rx="26" ry="8" fill="none" stroke="#E2C275" strokeWidth="2.4" />
          </g>
        );
      }

      // WORLD 2: AURELIA DROWNED KNIGHT
      case 'aurelia_knight': {
        return (
          <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M52 108 L46 148 L64 148 L68 108 Z" fill="#102C3D" />
            <path d="M80 108 L86 148 L104 148 L96 108 Z" fill="#174057" />
            <path d="M40 54 L110 54 L104 114 L46 114 Z" fill="#154C63" />
            <path d="M40 54 L64 54 L60 114 L46 114 Z" fill="#0C2F3F" stroke="none" />
            {/* Coral-encrusted Pauldron */}
            <path d="M86 58 C94 38 116 42 120 64 L92 74 Z" fill="#FB7185" />
            <path d="M30 62 C36 42 56 44 60 66 L36 74 Z" fill="#1E607A" />
            <path d="M56 50 C56 24 94 24 94 50 Z" fill="#163F54" />
            <rect x="62" y="37" width="26" height="5" rx="2" fill="#67E8F9" stroke="none" />
            {/* Hooked Abyssal Cutlass */}
            <path d="M18 32 C26 24 38 30 34 62 L38 104 L26 104 L22 58 C18 48 14 40 18 32 Z" fill="#99E2EE" />
            <rect x="20" y="98" width="22" height="7" rx="2" fill="#E2C275" />
          </g>
        );
      }

      // WORLD 2: AURELIA TIDAL LANCER
      case 'aurelia_lancer': {
        return (
          <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M54 110 L46 148 L62 148 L68 110 Z" fill="#133245" />
            <path d="M78 110 L86 148 L102 148 L92 110 Z" fill="#1E4B63" />
            <path d="M46 58 L102 58 L110 120 L74 112 L42 120 Z" fill="#0E5A70" />
            <path d="M46 58 L64 58 L58 116 L42 120 Z" fill="#093947" stroke="none" />
            <path d="M56 52 C56 24 92 24 92 52 Z" fill="#164E63" />
            {/* Wave Crest Fin */}
            <path d="M74 26 C84 10 100 14 104 32 L86 34 Z" fill="#38BDF8" />
            <ellipse cx="67" cy="41" rx="3.5" ry="2.2" fill="#67E8F9" stroke="none" />
            <ellipse cx="81" cy="41" rx="3.5" ry="2.2" fill="#67E8F9" stroke="none" />
            {/* Harpoon Lance */}
            <line x1="22" y1="14" x2="40" y2="148" stroke="#E2C275" strokeWidth="4" />
            <polygon points="20,4 32,26 22,22 12,28" fill="#67E8F9" />
          </g>
        );
      }

      // WORLD 2: AURELIA PELAGIC SIREN
      case 'aurelia_siren': {
        return (
          <g stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
            <path d="M48 64 L102 64 L118 142 C96 134 86 148 75 148 C64 148 54 134 34 142 Z" fill="#0E7490" />
            <path d="M48 64 L68 64 L58 136 L34 142 Z" fill="#084B5E" stroke="none" />
            {/* Translucent Fin Shawl */}
            <path d="M36 68 C16 58 14 88 30 104 L52 84 Z" fill="#67E8F9" fillOpacity="0.65" />
            <path d="M114 68 C134 58 136 88 120 104 L98 84 Z" fill="#67E8F9" fillOpacity="0.65" />
            <circle cx="75" cy="42" r="17" fill="#BAE6FD" />
            <path d="M56 36 L66 18 L75 30 L84 18 L94 36" fill="#E2C275" />
            <ellipse cx="69" cy="43" rx="3" ry="2.2" fill="#0C4A6E" stroke="none" />
            <ellipse cx="81" cy="43" rx="3" ry="2.2" fill="#0C4A6E" stroke="none" />
            {/* Singing Brass Reef Bell */}
            <path d="M22 66 C22 52 40 52 40 66 L44 80 H18 Z" fill="#E2C275" />
            <circle cx="31" cy="82" r="3.5" fill="#67E8F9" />
          </g>
        );
      }

      // WORLD 3: CINDERVEIL ASH-CENSER PRIEST
      case 'cinder_priest': {
        return (
          <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M46 60 L104 60 L116 148 L36 148 Z" fill="#5A1812" />
            <path d="M46 60 L66 60 L56 148 L36 148 Z" fill="#320C09" stroke="none" />
            <path d="M66 62 L84 62 L88 142 L75 148 L62 142 Z" fill="#EA580C" />
            {/* Tall Obsidian Mitre */}
            <path d="M56 54 L64 14 L75 6 L86 14 L94 54 Z" fill="#2A1916" />
            <polygon points="75,18 82,32 75,40 68,32" fill="#FDE047" />
            <ellipse cx="68" cy="47" rx="3.4" ry="2.2" fill="#FDE047" stroke="none" />
            <ellipse cx="82" cy="47" rx="3.4" ry="2.2" fill="#FDE047" stroke="none" />
            {/* Brazier Censer Staff */}
            <line x1="28" y1="24" x2="36" y2="148" stroke="#47332F" strokeWidth="4" />
            <path d="M16 32 H40 L34 48 H22 Z" fill="#E2C275" />
            <path d="M22 30 C22 18 34 14 28 8 C36 14 38 24 34 30 Z" fill="#F97316" />
          </g>
        );
      }

      // WORLD 4: SYLVANGLASS PRISM WEAVER
      case 'sylvan_weaver': {
        return (
          <g stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
            <polygon points="75,18 110,58 75,98 40,58" fill="none" stroke="#6EE7B7" strokeWidth="2.4" strokeDasharray="6 3" />
            <path d="M48 60 L102 60 L114 146 L75 138 L38 146 Z" fill="#134E3A" />
            <path d="M48 60 L66 60 L58 142 L38 146 Z" fill="#0B2E22" stroke="none" />
            <polygon points="75,68 88,92 75,116 62,92" fill="#34D399" />
            <path d="M58 54 C58 28 92 28 92 54 Z" fill="#E8F5EE" />
            <ellipse cx="68" cy="43" rx="3.2" ry="2.2" fill="#10B981" stroke="none" />
            <ellipse cx="82" cy="43" rx="3.2" ry="2.2" fill="#10B981" stroke="none" />
            {/* Emerald Loom Staff */}
            <line x1="28" y1="18" x2="36" y2="148" stroke="#E2C275" strokeWidth="3.8" />
            <polygon points="28,8 38,24 28,38 18,24" fill="#A7F3D0" />
          </g>
        );
      }

      // CLASSIC MERIDIAN KNIGHT
      case 'knight': {
        return (
          <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
            <path d="M50 110 L44 148 L64 148 L68 110 Z" fill="#1E2738" />
            <path d="M80 110 L86 148 L106 148 L96 110 Z" fill="#2E3B52" />
            <path d="M40 56 L108 56 L102 114 L46 114 Z" fill="#32435E" />
            <path d="M40 56 L62 56 L58 114 L46 114 Z" fill="#1C273A" stroke="none" />
            <rect x="46" y="92" width="56" height="9" fill="#E2C275" />
            <path d="M56 54 V28 C56 18 92 18 92 28 V54 Z" fill="#475569" />
            <path d="M74 16 C86 8 98 14 100 28 L82 26 Z" fill="#DC2626" />
            <rect x="62" y="35" width="24" height="5" rx="1.5" fill="#93C5FD" stroke="none" />
            {/* Heavy Broadsword */}
            <path d="M22 22 L32 16 L36 104 L24 104 Z" fill="#CBD5E1" />
            <rect x="14" y="98" width="32" height="7" rx="2" fill="#E2C275" />
          </g>
        );
      }

      // CLASSIC MERIDIAN LANCER
      case 'lancer': {
        return (
          <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M54 110 L46 148 L62 148 L68 110 Z" fill="#1A2436" />
            <path d="M78 110 L86 148 L102 148 L92 110 Z" fill="#293852" />
            <path d="M46 58 L102 58 L108 122 L74 114 L42 122 Z" fill="#264066" />
            <path d="M46 58 L64 58 L58 118 L42 122 Z" fill="#172740" stroke="none" />
            <path d="M56 52 C56 26 92 26 92 52 Z" fill="#334155" />
            <polygon points="74,14 82,30 66,30" fill="#E2C275" />
            <ellipse cx="67" cy="42" rx="3.4" ry="2.2" fill="#93C5FD" stroke="none" />
            <ellipse cx="81" cy="42" rx="3.4" ry="2.2" fill="#93C5FD" stroke="none" />
            {/* Gilded Meridian Halberd */}
            <line x1="26" y1="16" x2="40" y2="148" stroke="#785A32" strokeWidth="4.2" />
            <path d="M26 14 L10 26 L18 44 L34 38 Z" fill="#E2E8F0" />
            <rect x="21" y="38" width="12" height="7" rx="1.5" fill="#E2C275" />
          </g>
        );
      }

      // CLASSIC MERIDIAN BORDER SNIPER
      case 'sniper': {
        return (
          <g stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
            <path d="M56 108 L44 148 L58 148 L68 110 Z" fill="#1C222E" />
            <path d="M76 108 L90 148 L104 148 L88 108 Z" fill="#2A3242" />
            {/* Hooded Marksman Poncho */}
            <path d="M42 60 L106 60 L114 116 L76 108 L38 116 Z" fill="#4B282A" />
            <path d="M42 60 L64 60 L58 112 L38 116 Z" fill="#2B1517" stroke="none" />
            <path d="M56 54 C56 24 94 24 94 54 Z" fill="#2F1A1D" />
            {/* Targeting Monocular Lens */}
            <circle cx="67" cy="42" r="5.5" fill="#EF4444" stroke="#E2C275" strokeWidth="2" />
            <circle cx="67" cy="42" r="2" fill="#FEF08A" stroke="none" />
            <ellipse cx="82" cy="42" rx="3" ry="2" fill="#FDE047" stroke="none" />
            {/* Long Brass Scope Carbine */}
            <path d="M6 74 L68 82 L66 90 L8 82 Z" fill="#475569" />
            <rect x="26" y="68" width="18" height="6" rx="2" fill="#E2C275" />
            <circle cx="8" cy="78" r="3" fill="#EF4444" stroke="none" />
          </g>
        );
      }

      // DEFAULT SENTINEL / CUSTOMS OFFICER
      default: {
        const coat = isElite ? '#7C2420' : '#354156';
        const dark = isElite ? '#471210' : '#1E2533';
        const trim = '#E2C275';
        return (
          <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M54 108 L48 148 L64 148 L68 108 Z" fill="#1C222E" />
            <path d="M78 108 L84 148 L100 148 L92 108 Z" fill="#2A3242" />
            <path d="M46 58 L102 58 L106 116 L44 116 Z" fill={coat} />
            <path d="M46 58 L64 58 L60 116 L44 116 Z" fill={dark} stroke="none" />
            <rect x="46" y="92" width="58" height="9" fill={trim} />
            <path d="M58 52 C58 26 90 26 90 52 Z" fill="#262E3D" />
            <path d="M52 34 L96 34 L88 20 L60 20 Z" fill={trim} />
            <ellipse cx="67" cy="42" rx="3.4" ry="2.2" fill="#FDE047" stroke="none" />
            <ellipse cx="81" cy="42" rx="3.4" ry="2.2" fill="#FDE047" stroke="none" />
            {/* Border Spear */}
            <line x1="28" y1="22" x2="40" y2="148" stroke="#6E5233" strokeWidth="4" />
            <polygon points="28,8 37,28 28,36 19,28" fill="#CBD5E1" />
          </g>
        );
      }
    }
  };

  return (
    <svg
      viewBox="0 0 156 168"
      className={`overflow-visible select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <filter id={`enemy-standee-${uid}`} x="-14%" y="-12%" width="128%" height="124%">
          <feMorphology in="SourceAlpha" result="DILATED" operator="dilate" radius="2.5" />
          <feFlood
            floodColor={isPhase2 ? '#FDBA74' : isBoss ? '#FDE68A' : PAPER_RIM}
            floodOpacity="0.92"
            result="RIMCOLOR"
          />
          <feComposite in="RIMCOLOR" in2="DILATED" operator="in" result="OUTLINE" />
          <feDropShadow dx="0" dy="4" stdDeviation="2.6" floodColor="#090C14" floodOpacity="0.62" />
          <feMerge>
            <feMergeNode in="OUTLINE" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {showShadow && (
        <ellipse
          cx="76"
          cy="154"
          rx={isBoss ? 46 : 36}
          ry={isBoss ? 10 : 8.5}
          fill="#060912"
          fillOpacity={pose === 'ko' ? 0.22 : 0.65}
        />
      )}

      {isPhase2 && pose !== 'ko' && (
        <ellipse
          cx="76"
          cy="150"
          rx="54"
          ry="12"
          fill="none"
          stroke="#FB923C"
          strokeWidth="2.4"
          strokeDasharray="8 5"
        />
      )}

      <g
        filter={`url(#enemy-standee-${uid})`}
        style={{
          opacity: pose === 'ko' ? 0.42 : 1,
          filter:
            pose === 'hit'
              ? 'brightness(2.1)'
              : pose === 'ko'
              ? 'grayscale(0.9)'
              : undefined,
        }}
      >
        <g className={isIdle ? 'standee-torso-idle' : undefined} transform={bodyTransform}>
          {renderBody()}
        </g>
      </g>
    </svg>
  );
};
