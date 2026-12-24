import React, { useRef, useState } from 'react';
import {
  Award,
  BookMarked,
  Check,
  CheckCircle2,
  Gift,
  Lock,
  Palette,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  ELEMENTAL_REACTIONS,
  ENEMY_ARCHETYPES,
  MILEAGE_TIERS,
  PASSPORT_TRIM_META,
  TRAITS,
  WARD_SEALS,
} from '../../game/data';
import {
  CompendiumState,
  PassportCoverTrim,
  PlayerSaveState,
} from '../../game/types';
import { soundFx } from '../../utils/audio';
import { FlipLeafHandle, FlipLeafTransition } from '../FlipLeafTransition';

interface MileageArchiveSpreadProps {
  save: PlayerSaveState;
  onClaimMileageTier: (tier: number) => void;
  onEquipPassportTrim: (trim: PassportCoverTrim) => void;
  onClaimCompendiumEntry: (category: keyof CompendiumState, entryId: string) => void;
}

type ArchiveTab = 'enemies' | 'seals' | 'traits' | 'reactions';

const CLAIM_PREFIX_BY_TAB: Record<ArchiveTab, 'enemy' | 'seal' | 'trait' | 'reaction'> = {
  enemies: 'enemy',
  seals: 'seal',
  traits: 'trait',
  reactions: 'reaction',
};

const TRIM_SWATCH_BG: Record<PassportCoverTrim, string> = {
  gilded_brass: '#0E1525',
  cobalt_enamel: '#0B1D33',
  crimson_velvet: '#2A0F14',
  emerald_sylvanglass: '#0C211A',
};

export const MileageArchiveSpread: React.FC<MileageArchiveSpreadProps> = ({
  save,
  onClaimMileageTier,
  onEquipPassportTrim,
  onClaimCompendiumEntry,
}) => {
  const [archiveTab, setArchiveTab] = useState<ArchiveTab>('enemies');
  const [archiveDir, setArchiveDir] = useState<'forward' | 'backward'>('forward');
  const archiveFlipRef = useRef<FlipLeafHandle | null>(null);
  const ARCHIVE_ORDER: ArchiveTab[] = ['enemies', 'seals', 'traits', 'reactions'];

  const currentTier = MILEAGE_TIERS.reduce(
    (acc, t) => (save.mileageXp >= t.xpRequired ? t.tier : acc),
    0
  );
  const nextTierDef = MILEAGE_TIERS.find((t) => t.tier === currentTier + 1) ?? null;
  const prevXpFloor =
    currentTier > 0
      ? MILEAGE_TIERS.find((t) => t.tier === currentTier)?.xpRequired ?? 0
      : 0;
  const tierProgressPct = nextTierDef
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((save.mileageXp - prevXpFloor) /
              Math.max(1, nextTierDef.xpRequired - prevXpFloor)) *
              100
          )
        )
      )
    : 100;

  const trims: PassportCoverTrim[] = [
    'gilded_brass',
    'cobalt_enamel',
    'crimson_velvet',
    'emerald_sylvanglass',
  ];

  const allEntries: Record<
    ArchiveTab,
    { id: string; name: string; subtitle: string; tag: string }[]
  > = {
    enemies: ENEMY_ARCHETYPES.map((e) => ({
      id: e.id,
      name: e.name,
      subtitle: e.isBoss
        ? `Sovereign Boss · ${e.guardPips} Guard`
        : `${e.isElite ? 'Elite' : 'Hostile'} · ${e.guardPips} Guard`,
      tag: e.isBoss ? 'BOSS' : e.isElite ? 'ELITE' : 'FOE',
    })),
    seals: WARD_SEALS.map((s) => ({
      id: s.id,
      name: s.name,
      subtitle: s.description,
      tag: s.isCursed ? 'CURSED' : s.rarity.toUpperCase(),
    })),
    traits: TRAITS.map((t) => ({
      id: t.id,
      name: t.name,
      subtitle: t.description,
      tag: t.rarity.toUpperCase(),
    })),
    reactions: ELEMENTAL_REACTIONS.map((r) => ({
      id: r.id,
      name: r.name,
      subtitle: r.effectSummary,
      tag: r.triggerFormula,
    })),
  };

  const activeCategoryEntries = allEntries[archiveTab];
  const discoveredSet = new Set<string>(save.compendium?.[archiveTab] ?? []);
  const claimedSet = new Set<string>(save.compendium?.claimedIds ?? []);

  const totalDiscovered =
    save.compendium.enemies.length +
    save.compendium.seals.length +
    save.compendium.traits.length +
    save.compendium.reactions.length;
  const totalArchiveEntries =
    allEntries.enemies.length +
    allEntries.seals.length +
    allEntries.traits.length +
    allEntries.reactions.length;

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-2 min-h-[550px]"
      data-testid="mileage-archive-spread"
    >
      {/* LEFT PAGE: 20-TIER COURIER CAREER MILEAGE PASS & COVER TRIMS */}
      <div className="p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-[#DDD2BC] spine-shadow-left flex flex-col justify-between gap-4">
        <div className="space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#D5C9B0] pb-2.5">
            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
                CAREER MILEAGE LEDGER · 20 TIERS
              </p>
              <h2 className="font-serif-editorial text-xl font-bold text-[#0E1525]">
                Courier Mileage Pass
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0E1525] text-[#E2C275] font-mono-tabular text-xs font-black">
              <Trophy className="w-3.5 h-3.5" />
              TIER {currentTier}/20
            </span>
          </div>

          {/* Mileage XP Progress Banner */}
          <div className="p-3.5 rounded-xl bg-[#0E1525] text-[#F6F2E9] border border-[#C8A24A]/55">
            <div className="flex items-center justify-between font-mono-tabular text-[10px] uppercase tracking-wider text-[#E2C275]">
              <span>Career Mileage XP</span>
              <span>
                {save.mileageXp} XP {nextTierDef ? `/ ${nextTierDef.xpRequired} XP` : '(MAX)'}
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden mt-2">
              <div
                className="h-full bg-gradient-to-r from-[#C8A24A] to-[#FDE047] transition-all duration-300"
                style={{ width: `${tierProgressPct}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-300 mt-1.5">
              Every expedition awards permanent Mileage XP—even defeats—unlocking Marks, Ink, Vouchers &amp; Cover Trims.
            </p>
          </div>

          {/* 20-Tier Scrollable Reward Track */}
          <div className="space-y-1.5 max-h-[260px] overflow-y-auto archival-scroll pr-1">
            {MILEAGE_TIERS.map((tierDef) => {
              const unlocked = save.mileageXp >= tierDef.xpRequired;
              const claimed = save.claimedMileageTiers.includes(tierDef.tier);
              return (
                <div
                  key={tierDef.tier}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg border transition-all ${
                    claimed
                      ? 'bg-[#EBE3D2]/70 border-[#D5C9B0] opacity-75'
                      : unlocked
                      ? 'bg-amber-50/95 border-amber-400 shadow-sm'
                      : 'bg-[#FDFBF6] border-[#D5C9B0]/80'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-md shrink-0 flex items-center justify-center font-mono-tabular text-[10px] font-black ${
                        claimed
                          ? 'bg-emerald-700 text-white'
                          : unlocked
                          ? 'bg-[#0E1525] text-[#E2C275]'
                          : 'bg-[#E6DCC6] text-[#6B5B3E]'
                      }`}
                    >
                      {tierDef.tier}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0E1525] truncate">
                        {tierDef.title} · <span className="text-[#8C6B28]">{tierDef.rewardLabel}</span>
                      </div>
                      <div className="font-mono-tabular text-[10px] text-[#6B5B3E]">
                        {tierDef.xpRequired} XP required
                      </div>
                    </div>
                  </div>

                  {claimed ? (
                    <span className="inline-flex items-center gap-1 font-mono-tabular text-[10px] font-bold text-emerald-800 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Claimed
                    </span>
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playShopCoin();
                        onClaimMileageTier(tierDef.tier);
                      }}
                      data-testid={`claim-mileage-tier-${tierDef.tier}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-mono-tabular text-[10px] font-black uppercase cursor-pointer shrink-0"
                    >
                      <Gift className="w-3 h-3" />
                      Claim
                    </button>
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#9A8B70] shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Passport Cover Trim Selector */}
        <div className="p-3 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0] space-y-2">
          <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] font-black uppercase text-[#0E1525]">
            <Palette className="w-3.5 h-3.5 text-[#8C6B28]" />
            <span>Passport Cover Trim ({(save.unlockedTrims ?? ['gilded_brass']).length}/4)</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {trims.map((trimId) => {
              const meta = PASSPORT_TRIM_META[trimId];
              const owned = (save.unlockedTrims ?? ['gilded_brass']).includes(trimId);
              const active = save.passportTrim === trimId;
              return (
                <button
                  key={trimId}
                  type="button"
                  disabled={!owned}
                  onClick={() => {
                    soundFx.playStamp();
                    onEquipPassportTrim(trimId);
                  }}
                  className={`p-2 rounded-lg border text-left transition-all ${
                    active
                      ? 'border-[#0E1525] ring-2 ring-[#C8A24A] bg-[#EBE3D2]'
                      : owned
                      ? 'border-[#D5C9B0] bg-white hover:border-[#0E1525] cursor-pointer'
                      : 'border-dashed border-[#D5C9B0] bg-[#F5EFE2]/60 opacity-55 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span
                      className="w-4 h-4 rounded-full border border-black/30"
                      style={{
                        background: `linear-gradient(135deg, ${TRIM_SWATCH_BG[trimId]} 50%, ${meta.accentHex} 50%)`,
                      }}
                    />
                    {active && <Check className="w-3 h-3 text-emerald-700" />}
                    {!owned && <Lock className="w-3 h-3 text-[#7A6B4F]" />}
                  </div>
                  <div className="font-mono-tabular text-[10px] font-bold text-[#0E1525] leading-tight truncate">
                    {meta.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* RIGHT PAGE: REALM ARCHIVE COMPENDIUM (+15 MINT MARKS PER DISCOVERY) */}
      <div className="p-5 sm:p-6 spine-shadow-right flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-[#D5C9B0] pb-2.5">
            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
                REALM ARCHIVE COMPENDIUM · +15 MARKS / ENTRY
              </p>
              <h2 className="font-serif-editorial text-xl font-bold text-[#0E1525]">
                Field Discovery Codex
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#EBE3D2] text-[#0E1525] font-mono-tabular text-xs font-black">
              <BookMarked className="w-3.5 h-3.5 text-[#8C6B28]" />
              {totalDiscovered}/{totalArchiveEntries}
            </span>
          </div>

          {/* 4 Compendium Sub-Tabs */}
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: 'enemies', label: 'Bestiary' },
                { id: 'seals', label: 'Relics' },
                { id: 'traits', label: 'Traits' },
                { id: 'reactions', label: 'Reactions' },
              ] as const
            ).map((sub) => {
              const count = (save.compendium?.[sub.id] ?? []).length;
              const max = allEntries[sub.id].length;
              const prefix = CLAIM_PREFIX_BY_TAB[sub.id];
              const hasUnclaimed = (save.compendium?.[sub.id] ?? []).some(
                (id) => !claimedSet.has(`${prefix}:${id}`)
              );
              const active = archiveTab === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    if (sub.id === archiveTab) return;
                    archiveFlipRef.current?.captureBeforeFlip();
                    const cur = ARCHIVE_ORDER.indexOf(archiveTab);
                    const next = ARCHIVE_ORDER.indexOf(sub.id);
                    setArchiveDir(next >= cur ? 'forward' : 'backward');
                    soundFx.playPageFlip();
                    setArchiveTab(sub.id);
                  }}
                  className={`relative px-2 py-1.5 rounded-lg font-mono-tabular text-[10px] font-bold uppercase transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0E1525] text-[#E2C275]'
                      : 'bg-[#FDFBF6] text-[#4C556A] border border-[#D5C9B0] hover:border-[#0E1525]'
                  }`}
                >
                  <div>{sub.label}</div>
                  <div className="text-[10px] opacity-80">
                    {count}/{max}
                  </div>
                  {hasUnclaimed && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-400" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Compendium Entries Grid */}
          <FlipLeafTransition
            ref={archiveFlipRef}
            pageKey={archiveTab}
            direction={archiveDir}
            mode="single"
            reducedMotion={save.settings.vfxIntensity === 'reduced'}
          >
          <div className="space-y-2 max-h-[380px] overflow-y-auto archival-scroll pr-1">
            {activeCategoryEntries.map((entry) => {
              const discovered = discoveredSet.has(entry.id);
              const claimKey = `${CLAIM_PREFIX_BY_TAB[archiveTab]}:${entry.id}`;
              const claimed = claimedSet.has(claimKey);
              return (
                <div
                  key={entry.id}
                  className={`p-3 rounded-lg border flex items-center justify-between gap-2.5 ${
                    !discovered
                      ? 'bg-[#EBE3D2]/45 border-dashed border-[#C8B998] opacity-65'
                      : !claimed
                      ? 'bg-amber-50/90 border-amber-400 shadow-sm'
                      : 'bg-[#FDFBF6] border-[#D5C9B0]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[#0E1525] truncate">
                        {discovered ? entry.name : 'Uncharted Entry'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[#EBE3D2] font-mono-tabular text-[10px] font-black text-[#6B5B3E]">
                        {entry.tag}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#4C556A] leading-snug mt-0.5">
                      {discovered
                        ? entry.subtitle
                        : 'Encounter, trigger, or collect during an expedition to log.'}
                    </p>
                  </div>

                  {discovered && !claimed ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playShopCoin();
                        onClaimCompendiumEntry(archiveTab, entry.id);
                      }}
                      data-testid={`claim-compendium-${entry.id}`}
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-mono-tabular text-[10px] font-black uppercase cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      +15 Marks
                    </button>
                  ) : discovered ? (
                    <span className="shrink-0 inline-flex items-center gap-1 font-mono-tabular text-[10px] font-bold text-emerald-800">
                      <Award className="w-3.5 h-3.5" />
                      Logged
                    </span>
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#9A8B70] shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
          </FlipLeafTransition>
        </div>
      </div>
    </div>
  );
};
