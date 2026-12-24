import React, { useState } from 'react';
import {
  Check,
  Crown,
  Droplets,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import {
  COURIER_MAP,
  COURIERS,
  TRAIT_MAP,
  TRAIT_RARITY_STYLE,
} from '../../game/data';
import { proposeStatReAudit } from '../../game/engine';
import {
  CourierBaseStats,
  PlayerSaveState,
  StatGrade,
  TraitRarity,
} from '../../game/types';
import { soundFx } from '../../utils/audio';
import { CourierPortraitSvg } from '../ArtAssets';
import { ItemArtSvg } from '../ItemAssets';

interface ReAuditSpreadProps {
  save: PlayerSaveState;
  onApplyStatAudit: (
    courierId: string,
    proposedStats: CourierBaseStats | null,
    proposedGrade: StatGrade | null,
    inkCost: number
  ) => void;
  onRerollTraits: (
    courierId: string,
    lockSecondary: boolean,
    lockTertiary: boolean,
    inkCost: number
  ) => TraitRarity;
}

const STAT_META: { key: keyof CourierBaseStats; label: string; hint: string }[] = [
  { key: 'str', label: 'STR', hint: 'Melee ATK & Collision' },
  { key: 'vit', label: 'VIT', hint: 'Max HP & DoT Resist' },
  { key: 'res', label: 'RES', hint: 'DEF, Shield & Stress' },
  { key: 'agi', label: 'AGI', hint: 'Dodge & Tempo' },
  { key: 'arc', label: 'ARC', hint: 'Arcane, Heal & Shock' },
  { key: 'lck', label: 'LCK', hint: 'Crit & Fate Die Mod' },
];

const GRADE_STYLE: Record<StatGrade, string> = {
  'S+': 'bg-amber-500 text-[#1A2130] border-amber-300',
  S: 'bg-amber-100 text-amber-900 border-amber-400',
  A: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  B: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  C: 'bg-slate-100 text-slate-800 border-slate-300',
  D: 'bg-stone-200 text-stone-700 border-stone-400',
};

const RARITY_ODDS: { rarity: TraitRarity; pct: string }[] = [
  { rarity: 'Common', pct: '45%' },
  { rarity: 'Uncommon', pct: '28%' },
  { rarity: 'Rare', pct: '16%' },
  { rarity: 'Epic', pct: '8%' },
  { rarity: 'Legendary', pct: '3%' },
];

export const ReAuditSpread: React.FC<ReAuditSpreadProps> = ({
  save,
  onApplyStatAudit,
  onRerollTraits,
}) => {
  const unlockedCouriers = COURIERS.filter((c) => Boolean(save.roster[c.id]));
  const [selectedId, setSelectedId] = useState<string>(
    save.activeSquad[0] ?? unlockedCouriers[0]?.id ?? 'kael-vance'
  );
  const [proposal, setProposal] = useState<{
    stats: CourierBaseStats;
    grade: StatGrade;
  } | null>(null);
  const [lockSecondary, setLockSecondary] = useState(false);
  const [lockTertiary, setLockTertiary] = useState(false);
  const [rarityFlash, setRarityFlash] = useState<TraitRarity | null>(null);

  const def = COURIER_MAP[selectedId] ?? unlockedCouriers[0];
  const progress = save.roster[def.id];
  if (!def || !progress) return null;

  const statInkCost = 15;
  const traitBaseCost = 20;
  const traitTotalCost =
    traitBaseCost +
    (lockSecondary && progress.level >= 6 ? 10 : 0) +
    (lockTertiary && progress.level >= 12 ? 10 : 0);

  const handleRollProposal = () => {
    if (save.auditInk < statInkCost) return;
    const rolled = proposeStatReAudit(def.id);
    if (!rolled) return;
    soundFx.playFateDie();
    setProposal({ stats: rolled.proposedStats, grade: rolled.proposedGrade });
  };

  const handleApproveProposal = () => {
    if (!proposal) return;
    soundFx.playStamp();
    onApplyStatAudit(def.id, proposal.stats, proposal.grade, statInkCost);
    setProposal(null);
  };

  const handleRejectProposal = () => {
    if (!proposal) return;
    soundFx.playClick();
    onApplyStatAudit(def.id, null, null, statInkCost);
    setProposal(null);
  };

  const handleRerollTraitsClick = () => {
    const highest = onRerollTraits(def.id, lockSecondary, lockTertiary, traitBaseCost);
    if (highest === 'Legendary' || highest === 'Epic') {
      soundFx.playLegendaryTraitFanfare();
      setRarityFlash(highest);
      window.setTimeout(() => setRarityFlash(null), 1750);
    } else {
      soundFx.playStamp();
    }
  };

  const innateTrait = TRAIT_MAP[def.innateTraitId];
  const secTrait = progress.secondaryTraitId ? TRAIT_MAP[progress.secondaryTraitId] : null;
  const tertTrait = progress.tertiaryTraitId ? TRAIT_MAP[progress.tertiaryTraitId] : null;

  const renderTraitBox = (
    slotTitle: string,
    trait: typeof innateTrait | null,
    unlocked: boolean,
    unlockHint: string,
    lockControl?: { locked: boolean; toggle: () => void }
  ) => {
    const rStyle = trait ? TRAIT_RARITY_STYLE[trait.rarity] : null;
    return (
      <div
        className={`p-3 rounded-xl border transition-all ${
          unlocked && rStyle
            ? `${rStyle.bg} ${rStyle.border}`
            : 'bg-[#EBE3D2]/60 border-dashed border-[#C8B998] opacity-75'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-1.5">
            <span className="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#1A2130]">
              {slotTitle}
            </span>
            {trait && rStyle && (
              <span
                className={`font-mono-tabular text-[10px] font-black uppercase px-1.5 py-0.5 rounded ${rStyle.badgeBg} ${rStyle.badgeText}`}
              >
                {trait.rarity}
              </span>
            )}
          </div>
          {lockControl ? (
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                lockControl.toggle();
              }}
              className={`flex items-center gap-1 px-2 py-0.5 rounded font-mono-tabular text-[10px] font-bold cursor-pointer ${
                lockControl.locked
                  ? 'bg-[#8C2D19] text-[#FEF3C7]'
                  : 'bg-white/80 text-[#4C556A] border border-[#C8B998] hover:bg-white'
              }`}
            >
              {lockControl.locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
              <span>{lockControl.locked ? 'Wax-Locked (+10)' : 'Wax-Lock'}</span>
            </button>
          ) : (
            <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
          )}
        </div>
        {trait ? (
          <div className="flex items-start gap-2.5">
            <ItemArtSvg artId={trait.artId} className="w-9 h-9 shrink-0 rounded" />
            <div>
              <div className={`text-xs font-bold ${rStyle?.text ?? 'text-[#1A2130]'}`}>
                {trait.name}
              </div>
              <p className="text-[11px] text-[#4C556A] leading-snug">{trait.description}</p>
            </div>
          </div>
        ) : (
          <p className="font-mono-tabular text-[11px] text-[#6B7280]">{unlockHint}</p>
        )}
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[555px]">
      {/* LEFT PAGE: 6-STAT CALIBRATION & SIDE-BY-SIDE COMPARISON */}
      <div className="relative p-5 sm:p-6 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#DDD2BC] spine-shadow-left">
        <div>
          <div className="flex items-center justify-between border-b border-[#D5C9B0] pb-2.5 mb-3">
            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
                CONSULAR RE-AUDIT DESK · 6-STAT CALIBRATION
              </p>
              <h2 className="font-serif-editorial text-xl font-bold text-[#1A2130]">
                6-Stat Allocation Audit
              </h2>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1A2130] text-[#E2C275] font-mono-tabular text-xs font-bold">
              <Droplets className="w-3.5 h-3.5 text-sky-400" />
              <span>{save.auditInk} INK</span>
            </div>
          </div>

          {/* Courier Selector Strip */}
          <div className="flex gap-1.5 overflow-x-auto pb-2 mb-3">
            {unlockedCouriers.map((c) => {
              const prog = save.roster[c.id];
              const active = c.id === def.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setSelectedId(c.id);
                    setProposal(null);
                  }}
                  className={`shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-[#1A2130] text-[#F5EFE2] border-[#C8A24A]'
                      : 'bg-[#FDFBF6] text-[#1A2130] border-[#D5C9B0] hover:border-[#1A2130]'
                  }`}
                >
                  <CourierPortraitSvg
                    courier={c}
                    frameOverride={prog.cosmetic.frame}
                    isFoil={Boolean(prog.hasFoil && prog.useFoil)}
                    className="w-7 h-7 rounded"
                  />
                  <div>
                    <div className="text-[11px] font-bold leading-tight">
                      {c.name.split(' ')[0]}
                    </div>
                    <div
                      className={`font-mono-tabular text-[10px] ${
                        active ? 'text-[#E2C275]' : 'text-[#6B7280]'
                      }`}
                    >
                      Grade {prog.statGrade}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div key={def.id} className="animate-dossier-swap">
          {/* Selected Courier Header */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0] mb-3">
            <div className="flex items-center gap-2.5">
              <CourierPortraitSvg
                courier={def}
                frameOverride={progress.cosmetic.frame}
                isFoil={Boolean(progress.hasFoil && progress.useFoil)}
                className="w-12 h-12 rounded-md"
              />
              <div>
                <h3 className="font-serif-editorial text-base font-bold text-[#1A2130]">
                  {def.name}
                </h3>
                <p className="font-mono-tabular text-[10px] text-[#6B7280]">
                  LV.{progress.level} · {def.role.toUpperCase()} · {def.element.toUpperCase()}
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="font-mono-tabular text-[10px] uppercase text-[#7A6B4F] block">
                Current Grade
              </span>
              <span
                className={`inline-block px-2.5 py-0.5 rounded border font-mono-tabular text-sm font-black ${
                  GRADE_STYLE[progress.statGrade]
                }`}
              >
                {progress.statGrade}
              </span>
            </div>
          </div>

          {/* Side-by-Side Comparison Sheet */}
          <div className="p-3.5 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0] space-y-2">
            <div className="flex items-center justify-between font-mono-tabular text-[10px] uppercase tracking-wider text-[#7A6B4F] border-b border-[#EBE3D2] pb-1.5">
              <span>Attribute</span>
              <span>{proposal ? 'Old vs. Proposed Audit' : 'Current Allocation (6–24)'}</span>
            </div>

            {STAT_META.map((row) => {
              const cur = progress.stats[row.key];
              const prop = proposal ? proposal.stats[row.key] : null;
              const delta = prop !== null ? prop - cur : 0;
              return (
                <div key={row.key} className="grid grid-cols-[94px_1fr_auto] items-center gap-2">
                  <div>
                    <span className="font-mono-tabular text-xs font-bold text-[#1A2130]">
                      {row.label}
                    </span>
                    <span className="block text-[10px] text-[#6B7280] leading-tight">
                      {row.hint}
                    </span>
                  </div>

                  <div className="h-2.5 rounded-full bg-[#E8DFCE] overflow-hidden relative">
                    <div
                      className="h-full bg-[#1A2130] rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, (cur / 24) * 100)}%` }}
                    />
                    {prop !== null && (
                      <div
                        className={`absolute top-0 bottom-0 transition-all duration-300 ${
                          delta >= 0 ? 'bg-emerald-500/75' : 'bg-red-500/65'
                        }`}
                        style={{
                          left: `${Math.min(100, (Math.min(cur, prop) / 24) * 100)}%`,
                          width: `${Math.min(100, (Math.abs(delta) / 24) * 100)}%`,
                        }}
                      />
                    )}
                  </div>

                  <div className="font-mono-tabular text-xs font-bold text-right min-w-[74px]">
                    {prop !== null ? (
                      <span>
                        <span className="text-[#6B7280]">{cur}</span>
                        <span className="mx-1 text-[#9A8B70]">→</span>
                        <span
                          className={
                            delta > 0
                              ? 'text-emerald-700'
                              : delta < 0
                              ? 'text-red-700'
                              : 'text-[#1A2130]'
                          }
                        >
                          {prop}
                        </span>
                        {delta !== 0 && (
                          <span
                            className={`ml-1 text-[10px] ${
                              delta > 0 ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            ({delta > 0 ? `+${delta}` : delta})
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-[#1A2130]">{cur}</span>
                    )}
                  </div>
                </div>
              );
            })}

            {proposal && (
              <div className="pt-2 mt-2 border-t border-[#EBE3D2] flex items-center justify-between">
                <span className="font-mono-tabular text-[11px] font-bold text-[#1A2130]">
                  PROPOSED GRADE:
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded border font-mono-tabular text-sm font-black ${
                    GRADE_STYLE[proposal.grade]
                  }`}
                >
                  {proposal.grade}
                </span>
              </div>
            )}
          </div>
          </div>
        </div>

        <div className="pt-4">
          {!proposal ? (
            <button
              type="button"
              disabled={save.auditInk < statInkCost}
              onClick={handleRollProposal}
              className={`w-full py-2.5 rounded-lg font-mono-tabular text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                save.auditInk >= statInkCost
                  ? 'bg-[#1A2130] text-[#E2C275] hover:bg-[#253047] shadow cursor-pointer'
                  : 'bg-[#D5C9B0] text-[#7A6B4F] cursor-not-allowed'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>File Stat Re-Audit ({statInkCost} Audit Ink)</span>
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleRejectProposal}
                className="py-2.5 rounded-lg border border-[#C8B998] bg-white text-[#4C556A] font-mono-tabular text-xs font-bold uppercase flex items-center justify-center gap-1.5 hover:bg-[#F3ECE0] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reject (Keep Old)</span>
              </button>
              <button
                type="button"
                onClick={handleApproveProposal}
                className="py-2.5 rounded-lg bg-emerald-700 text-white font-mono-tabular text-xs font-bold uppercase flex items-center justify-center gap-1.5 hover:bg-emerald-800 shadow cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Stamp &amp; Approve</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PAGE: COMMON -> LEGENDARY TRAIT RE-ATTESTATION */}
      <div className="relative p-5 sm:p-6 flex flex-col justify-between spine-shadow-right overflow-hidden">
        {/* Dramatic Golden Stamp Flash Banner for Epic / Legendary Trait Rolls */}
        {rarityFlash && (
          <div className="animate-legendary-flash pointer-events-none absolute inset-x-6 top-16 z-30 p-3.5 rounded-xl bg-gradient-to-r from-[#2D1A06] via-[#5C3A0B] to-[#2D1A06] border-2 border-[#FDE047] shadow-2xl text-center">
            <div className="flex items-center justify-center gap-2 font-mono-tabular text-[11px] font-black uppercase tracking-[0.2em] text-[#FDE047]">
              <Crown className="w-4 h-4" />
              <span>{rarityFlash} Trait Attested!</span>
              <Crown className="w-4 h-4" />
            </div>
          </div>
        )}

        <div>
          <div className="border-b border-[#D5C9B0] pb-2.5 mb-3">
            <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
              TRAIT RE-ATTESTATION · 36 TRAITS · 5 RARITY TIERS
            </p>
            <h2 className="font-serif-editorial text-xl font-bold text-[#1A2130]">
              Common → Legendary Traits
            </h2>
          </div>

          {/* Visible Trait Rarity Odds Bar */}
          <div className="mb-3 p-2 rounded-lg bg-[#FDFBF6] border border-[#D5C9B0]">
            <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#7A6B4F] mb-1">
              Weighted Re-Attestation Drop Odds
            </div>
            <div className="grid grid-cols-5 gap-1 text-center">
              {RARITY_ODDS.map((o) => {
                const st = TRAIT_RARITY_STYLE[o.rarity];
                return (
                  <div
                    key={o.rarity}
                    className={`py-1 px-1 rounded border font-mono-tabular ${st.bg} ${st.border}`}
                  >
                    <div className={`text-[10px] font-black uppercase truncate ${st.text}`}>
                      {o.rarity}
                    </div>
                    <div className="text-[10px] font-black text-[#1A2130]">{o.pct}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            {renderTraitBox('Slot 1 · Innate (Permanent)', innateTrait, true, '')}
            {renderTraitBox(
              'Slot 2 · Lv.6 Secondary',
              secTrait,
              progress.level >= 6,
              `Unlocks automatically when ${def.name} reaches Level 6.`,
              progress.level >= 6
                ? { locked: lockSecondary, toggle: () => setLockSecondary((v) => !v) }
                : undefined
            )}
            {renderTraitBox(
              'Slot 3 · Lv.12 Mastery',
              tertTrait,
              progress.level >= 12,
              `Unlocks automatically when ${def.name} reaches Level 12.`,
              progress.level >= 12
                ? { locked: lockTertiary, toggle: () => setLockTertiary((v) => !v) }
                : undefined
            )}
          </div>
        </div>

        <div className="pt-4 space-y-2">
          <button
            type="button"
            disabled={
              progress.level < 6 ||
              save.auditInk < traitTotalCost ||
              (lockSecondary && (progress.level < 12 || lockTertiary))
            }
            onClick={handleRerollTraitsClick}
            className={`w-full py-2.5 rounded-lg font-mono-tabular text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
              progress.level >= 6 &&
              save.auditInk >= traitTotalCost &&
              !(lockSecondary && (progress.level < 12 || lockTertiary))
                ? 'bg-[#8C2D19] text-[#FEF3C7] hover:bg-[#722312] shadow cursor-pointer'
                : 'bg-[#D5C9B0] text-[#7A6B4F] cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {progress.level < 6
                ? 'Requires Courier Level 6+'
                : `Re-Attest Unlocked Traits (${traitTotalCost} Audit Ink)`}
            </span>
          </button>
          <p className="font-mono-tabular text-[10px] text-[#6B7280] text-center">
            Roll Epic (8%) &amp; Legendary (3%) game-changing traits — Wax-Lock favorites before re-rolling!
          </p>
        </div>
      </div>
    </div>
  );
};
