import {
  DutyFreeAtelierItemDef,
  DutyFreeRequisitionOffer,
  DutyFreeShopState,
  DutyFreeSupplyDef,
  OfficialObservationEntry,
  PassportEndpaperPattern,
  Rarity,
} from './types';
import { COURIERS, EQUIPMENT_CHARTERS } from './dataCouriers';

// ============================================================================
// ICAO DOC 9303 TD3 MACHINE-READABLE ZONE (2 × 44 CHARS + MOD-10 CHECK DIGITS)
// ============================================================================

const ICAO_WEIGHTS = [7, 3, 1];

export function icaoCharValue(ch: string): number {
  if (ch >= '0' && ch <= '9') return ch.charCodeAt(0) - 48;
  if (ch >= 'A' && ch <= 'Z') return ch.charCodeAt(0) - 55; // A=10 .. Z=35
  return 0; // '<' and any filler
}

export function computeIcaoCheckDigit(field: string): string {
  const upper = field.toUpperCase();
  let sum = 0;
  for (let i = 0; i < upper.length; i += 1) {
    sum += icaoCharValue(upper[i]) * ICAO_WEIGHTS[i % 3];
  }
  return String(sum % 10);
}

function sanitizeMrzName(input: string, maxLen: number): string {
  const cleaned = input
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '<')
    .replace(/^<+|<+$/g, '');
  return (cleaned || 'COURIER').slice(0, maxLen);
}

function formatYymmdd(isoDate: string, addYears = 0): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return addYears > 0 ? '360101' : '260101';
  const year = (parseInt(match[1], 10) + addYears) % 100;
  return `${String(year).padStart(2, '0')}${match[2]}${match[3]}`;
}

export function getPassportExpiryDate(issueDateIso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(issueDateIso);
  if (!match) return '2036-01-01';
  const expYear = parseInt(match[1], 10) + 10;
  return `${expYear}-${match[2]}-${match[3]}`;
}

/**
 * Generates a strictly compliant ICAO Doc 9303 TD3 2-line × 44-character MRZ
 * with exact Mod-10 check digits (weights 7, 3, 1; A=10..Z=35; '<'=0).
 */
export function formatIcaoTd3Mrz(
  callsign: string,
  serialId: string,
  issueDateIso = '2026-01-01'
): [string, string] {
  // Line 1 (44 chars): P<VLB + SURNAME<<GIVEN + filler '<' to 44
  const cleanCallsign = sanitizeMrzName(callsign || 'COURIER', 22);
  const line1Raw = `P<VLB${cleanCallsign}<<VISABOUND`;
  const line1 = line1Raw.slice(0, 44).padEnd(44, '<');

  // Line 2 (44 chars):
  //  1-9:   Passport No (9 chars)
  //  10:    Check digit for 1-9
  //  11-13: Nationality (VLB)
  //  14-19: Issue/Induction YYMMDD (6 chars)
  //  20:    Check digit for 14-19
  //  21:    Class / Bearer Marker (X)
  //  22-27: Expiry Date YYMMDD (6 chars, +10 years)
  //  28:    Check digit for 22-27
  //  29-42: Personal/Consular Code (14 chars)
  //  43:    Check digit for 29-42
  //  44:    Composite check digit over (1-10 + 14-20 + 22-43)
  const docNo = (serialId || 'VISA26842')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 9)
    .padEnd(9, '<');
  const docCheck = computeIcaoCheckDigit(docNo);

  const issueYYMMDD = formatYymmdd(issueDateIso, 0);
  const issueCheck = computeIcaoCheckDigit(issueYYMMDD);

  const expiryYYMMDD = formatYymmdd(issueDateIso, 10);
  const expiryCheck = computeIcaoCheckDigit(expiryYYMMDD);

  const personalField = `VAEL${docNo.slice(-4)}`.slice(0, 14).padEnd(14, '<');
  const personalCheck = computeIcaoCheckDigit(personalField);

  const compositeInput =
    docNo +
    docCheck +
    issueYYMMDD +
    issueCheck +
    expiryYYMMDD +
    expiryCheck +
    personalField +
    personalCheck;
  const compositeCheck = computeIcaoCheckDigit(compositeInput);

  const line2 =
    `${docNo}${docCheck}VLB${issueYYMMDD}${issueCheck}X${expiryYYMMDD}${expiryCheck}${personalField}${personalCheck}${compositeCheck}`;

  return [line1, line2];
}

// ============================================================================
// ARCHIVAL FOIL EDITION CONSTANTS & ENDPAPER PATTERNS
// ============================================================================

export const FOIL_CRAFT_COST_BY_RARITY: Record<Rarity, number> = {
  3: 60,
  4: 100,
  5: 160,
};

export const FOIL_DUPLICATE_SHARDS_BY_RARITY: Record<Rarity, number> = {
  3: 15,
  4: 30,
  5: 60,
};

export const FOIL_PITY_CAP = 40;
export const FOIL_RATE_BASE = 0.06;
export const FOIL_RATE_SPOTLIGHT = 0.12;

export const PASSPORT_ENDPAPER_PATTERNS: Record<
  PassportEndpaperPattern,
  {
    id: PassportEndpaperPattern;
    name: string;
    subtitle: string;
    bgCss: string;
    accentHex: string;
    inkHex: string;
  }
> = {
  marbled_navy: {
    id: 'marbled_navy',
    name: 'Marbled Meridian Navy',
    subtitle: 'Standard Consular Security Endpaper',
    bgCss:
      'radial-gradient(ellipse at 20% 20%, rgba(226,194,117,0.16) 0%, transparent 48%), radial-gradient(ellipse at 82% 76%, rgba(56,189,248,0.12) 0%, transparent 54%), repeating-linear-gradient(125deg, #131E34 0px, #131E34 10px, #192845 10px, #192845 20px)',
    accentHex: '#E2C275',
    inkHex: '#F5EFE2',
  },
  gilded_emerald: {
    id: 'gilded_emerald',
    name: 'Sylvanglass Leaf Filigree',
    subtitle: 'Canopy Botanical Guilloché Endpaper',
    bgCss:
      'radial-gradient(ellipse at 26% 24%, rgba(110,231,183,0.18) 0%, transparent 50%), radial-gradient(ellipse at 78% 72%, rgba(226,194,117,0.16) 0%, transparent 52%), repeating-linear-gradient(135deg, #102B22 0px, #102B22 10px, #163A2E 10px, #163A2E 20px)',
    accentHex: '#6EE7B7',
    inkHex: '#ECFDF5',
  },
  crimson_silk: {
    id: 'crimson_silk',
    name: 'Diplomatic Crimson Damask',
    subtitle: 'Embassy Ambassador Silk Lining',
    bgCss:
      'radial-gradient(ellipse at 22% 28%, rgba(251,191,36,0.18) 0%, transparent 50%), radial-gradient(ellipse at 80% 70%, rgba(244,63,94,0.16) 0%, transparent 52%), repeating-linear-gradient(115deg, #3B101A 0px, #3B101A 10px, #4F1724 10px, #4F1724 20px)',
    accentHex: '#F5D08A',
    inkHex: '#FFF5F5',
  },
  ivory_guilloche: {
    id: 'ivory_guilloche',
    name: 'Archival Vellum Guilloché',
    subtitle: 'Sovereign Cream Engraved Security Paper',
    bgCss:
      'radial-gradient(ellipse at 30% 25%, rgba(200,162,74,0.22) 0%, transparent 55%), repeating-linear-gradient(130deg, #EFE6D2 0px, #EFE6D2 10px, #E5D7BC 10px, #E5D7BC 20px)',
    accentHex: '#8C6220',
    inkHex: '#1A2130',
  },
};

// ============================================================================
// DUTY-FREE & CONSULAR EXCHANGE — FIELD SUPPLIES & PASSPORT ATELIER CATALOGS
// ============================================================================

export const DUTY_FREE_SUPPLIES: DutyFreeSupplyDef[] = [
  {
    id: 'df-manuals-pack',
    name: 'Consular Field Manual Folio (×3)',
    code: 'DF-01',
    subtitle: 'Courier XP · Daily Limit 3',
    description: 'Add +3 Field Manuals to immediately promote Couriers and unlock Lv.4/Lv.8 skills.',
    artId: 'cons-ampoule',
    priceMarks: 95,
    dailyLimit: 3,
    grant: { fieldManuals: 3 },
  },
  {
    id: 'df-ink-vials',
    name: 'Archival Audit Ink Carafe (+35)',
    code: 'DF-02',
    subtitle: 'Re-Audit & Traits · Daily Limit 3',
    description: 'Refill +35 Audit Ink for Stat Re-Audits and Legendary Trait re-stamping.',
    artId: 'cons-aether',
    priceMarks: 110,
    dailyLimit: 3,
    grant: { auditInk: 35 },
  },
  {
    id: 'df-scout-flare',
    name: 'Extra Boarding Scout Flare (+1)',
    code: 'DF-03',
    subtitle: 'Next Run Fog-of-War · Daily Limit 2',
    description: 'Pack +1 bonus Scout Flare for your next expedition to illuminate uncharted Fog-of-War rings.',
    artId: 'cons-cinder',
    priceMarks: 65,
    dailyLimit: 2,
    grant: { bonusScoutFlares: 1 },
  },
  {
    id: 'df-vault-voucher',
    name: 'Embassy Vault Voucher (×2)',
    code: 'DF-04',
    subtitle: 'Charter Summons · Daily Limit 2',
    description: 'Redeemable on the Embassy Vault Banner for Equipment Charters, Ink & Manuals.',
    artId: 'seal-foil',
    priceMarks: 140,
    dailyLimit: 2,
    grant: { vaultVouchers: 2 },
  },
  {
    id: 'df-grace-stamp',
    name: 'Consular Streak Grace Stamp',
    code: 'DF-05',
    subtitle: 'Check-In Protection · Daily Limit 1',
    description: 'Replenishes your 7-Day Daily Checkpoint Grace Stamp so a missed day will never reset your streak.',
    artId: 'seal-wax',
    priceMarks: 80,
    dailyLimit: 1,
    grant: { graceStamp: true },
  },
];

export const DUTY_FREE_ATELIER_ITEMS: DutyFreeAtelierItemDef[] = [
  {
    id: 'at-frame-holo',
    kind: 'photo_frame',
    targetId: 'holographic',
    code: 'AT-01',
    name: 'Holographic Polycarbonate Frame',
    subtitle: 'Bio-Photo Security Laminate',
    description: 'Permanent prismatic security border & foil glint overlay for your Page 01 Bio Portrait.',
    artId: 'seal-prism',
    priceMarks: 220,
  },
  {
    id: 'at-endpaper-emerald',
    kind: 'endpaper',
    targetId: 'gilded_emerald',
    code: 'AT-02',
    name: 'Sylvanglass Leaf Endpaper',
    subtitle: 'Inner Cover Lining',
    description: 'Botanical emerald security filigree displayed on the inside cover during 3D book opening.',
    artId: 'seal-tincture',
    priceMarks: 160,
  },
  {
    id: 'at-endpaper-crimson',
    kind: 'endpaper',
    targetId: 'crimson_silk',
    code: 'AT-03',
    name: 'Diplomatic Crimson Endpaper',
    subtitle: 'Inner Cover Lining',
    description: 'Ambassador-grade damask silk security lining for your Passport interior cover.',
    artId: 'seal-ribbon',
    priceMarks: 180,
  },
  {
    id: 'at-endpaper-ivory',
    kind: 'endpaper',
    targetId: 'ivory_guilloche',
    code: 'AT-04',
    name: 'Archival Vellum Endpaper',
    subtitle: 'Inner Cover Lining',
    description: 'Engraved ivory guilloché endpaper matching ceremonial sovereign bindings.',
    artId: 'seal-folio',
    priceMarks: 170,
  },
  {
    id: 'at-trim-cobalt',
    kind: 'foil_trim',
    targetId: 'cobalt_enamel',
    code: 'AT-05',
    name: 'Cobalt Enamel Corner Clasps',
    subtitle: 'Passport Cover Foil Trim',
    description: 'Early consular acquisition of Cobalt Enamel trim & stitching for your booklet cover.',
    artId: 'seal-buckler',
    priceMarks: 210,
  },
  {
    id: 'at-trim-crimson',
    kind: 'foil_trim',
    targetId: 'crimson_velvet',
    code: 'AT-06',
    name: 'Crimson Velvet Cover Trim',
    subtitle: 'Passport Cover Foil Trim',
    description: 'Ceremonial crimson-lacquered clasps and foil embossing for your Visabound cover.',
    artId: 'seal-wax',
    priceMarks: 240,
  },
  {
    id: 'at-trim-emerald',
    kind: 'foil_trim',
    targetId: 'emerald_sylvanglass',
    code: 'AT-07',
    name: 'Emerald Sylvanglass Trim',
    subtitle: 'Passport Cover Foil Trim',
    description: 'Stained-glass emerald clasp finish forged in the Canopy Guild.',
    artId: 'seal-astrolabe',
    priceMarks: 260,
  },
  {
    id: 'at-cover-ivory',
    kind: 'cover_material',
    targetId: 'ivory_sovereign',
    code: 'AT-08',
    name: 'Ivory Sovereign Vellum Binding',
    subtitle: 'Ceremonial Cover Leather',
    description: 'Rare pale archival calfskin binding with debossed bronze foil lettering.',
    artId: 'seal-watermark',
    priceMarks: 190,
  },
];

function seededDutyFreeRng(seedStr: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function generateDutyFreeRequisitionOffers(
  dateStr: string,
  restockCount: number,
  ownedCourierIds: string[],
  ownedCharterIds: string[]
): DutyFreeRequisitionOffer[] {
  const rng = seededDutyFreeRng(`duty-free-${dateStr}-${restockCount}`);
  const offers: DutyFreeRequisitionOffer[] = [];

  // 1. Rare/Embassy Equipment Charter
  const unownedCharters = EQUIPMENT_CHARTERS.filter((c) => !ownedCharterIds.includes(c.id));
  const charterPool = unownedCharters.length > 0 ? unownedCharters : EQUIPMENT_CHARTERS;
  const chosenCharter = charterPool[Math.floor(rng() * charterPool.length)] ?? EQUIPMENT_CHARTERS[0];
  const charterBase =
    chosenCharter.rarity === 'Embassy' || chosenCharter.rarity === 'Contraband'
      ? 240
      : chosenCharter.rarity === 'Rare'
      ? 165
      : 120;
  offers.push({
    id: `req-charter-${restockCount}-${chosenCharter.id}`,
    kind: 'charter',
    code: chosenCharter.code,
    name: chosenCharter.name,
    subtitle: `${chosenCharter.rarity} Equipment Charter`,
    description: chosenCharter.description,
    artId: chosenCharter.artId,
    targetId: chosenCharter.id,
    basePriceMarks: charterBase,
    priceMarks: charterBase,
    discounted: false,
    purchased: false,
  });

  // 2. Unowned 3★/4★ Courier Transit Permit (or Endorsement Permit if all owned)
  const permitCandidates = COURIERS.filter(
    (c) => (c.rarity === 3 || c.rarity === 4) && !ownedCourierIds.includes(c.id)
  );
  const fallbackCandidates = COURIERS.filter((c) => c.rarity === 3 || c.rarity === 4);
  const permitPool = permitCandidates.length > 0 ? permitCandidates : fallbackCandidates;
  const chosenCourier = permitPool[Math.floor(rng() * permitPool.length)] ?? COURIERS[0];
  const permitBase = chosenCourier.rarity === 4 ? 260 : 175;
  offers.push({
    id: `req-permit-${restockCount}-${chosenCourier.id}`,
    kind: 'courier_permit',
    code: chosenCourier.serialCode,
    name: `${chosenCourier.name} Permit`,
    subtitle: `${chosenCourier.rarity}★ ${chosenCourier.element} ${chosenCourier.role}`,
    description: ownedCourierIds.includes(chosenCourier.id)
      ? `Grant +1 Endorsement & +2 Field Manuals for ${chosenCourier.name}.`
      : `Directly recruit ${chosenCourier.name} into your active Courier Roster.`,
    artId: 'seal-quill',
    targetId: chosenCourier.id,
    basePriceMarks: permitBase,
    priceMarks: permitBase,
    discounted: false,
    purchased: false,
  });

  // 3. Trait Audit Manual Bundle (Audit Ink + Manuals)
  offers.push({
    id: `req-trait-bundle-${restockCount}`,
    kind: 'trait_bundle',
    code: 'TR-KIT',
    name: 'Consular Trait & Ink Dossier',
    subtitle: '+65 Audit Ink · +4 Field Manuals',
    description: 'High-volume Re-Audit desk bundle ideal for rolling Epic & Legendary traits.',
    artId: 'seal-spool',
    quantity: 65,
    basePriceMarks: 195,
    priceMarks: 195,
    discounted: false,
    purchased: false,
  });

  // 4. Consular Foil Shard Case (+25 Foil Shards)
  offers.push({
    id: `req-foil-shards-${restockCount}`,
    kind: 'foil_shards',
    code: 'FL-25',
    name: 'Archival Foil Shard Case (×25)',
    subtitle: 'Mint & Foil Exchange Reserve',
    description: 'Adds +25 Consular Foil Shards toward stamping any Courier in Archival Foil Edition.',
    artId: 'seal-foil',
    quantity: 25,
    basePriceMarks: 180,
    priceMarks: 180,
    discounted: false,
    purchased: false,
  });

  // Always apply 25% OFF Duty-Free Discount Stamp to exactly one rotating offer
  const discountIdx = Math.floor(rng() * offers.length);
  offers[discountIdx] = {
    ...offers[discountIdx],
    discounted: true,
    priceMarks: Math.max(40, Math.round(offers[discountIdx].basePriceMarks * 0.75)),
  };

  return offers;
}

export function createInitialDutyFreeShop(
  dateStr: string,
  ownedCourierIds: string[],
  ownedCharterIds: string[]
): DutyFreeShopState {
  return {
    dateStr,
    restockCount: 0,
    supplyPurchasesToday: {},
    requisitionOffers: generateDutyFreeRequisitionOffers(
      dateStr,
      0,
      ownedCourierIds,
      ownedCharterIds
    ),
  };
}

export function createInitialObservations(issueDate: string): OfficialObservationEntry[] {
  return [
    {
      id: 'obs-induction',
      date: issueDate,
      code: 'OBS-01',
      text: 'Inducted at Port Vael Customs · Cleared for Meridian Concourse transit.',
    },
  ];
}
