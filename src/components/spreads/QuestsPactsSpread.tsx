import React, { useRef, useState } from 'react';
import {
  Award,
  Check,
  Compass,
  Flame,
  Scale,
  ScrollText,
  ShieldAlert,
  Sparkles,
  Swords,
} from 'lucide-react';
import {
  BORDER_PACTS,
  RESTRICTION_QUESTS,
  WORLD_MAP,
  WORLDS,
} from '../../game/data';
import { getPactAggregate } from '../../game/engine';
import { PlayerSaveState, WorldId } from '../../game/types';
import { soundFx } from '../../utils/audio';
import { GuillochePatternSvg, WorldCrestSvg } from '../ArtAssets';
import { FlipLeafHandle, FlipLeafTransition } from '../FlipLeafTransition';

interface QuestsPactsSpreadProps {
  save: PlayerSaveState;
  onTogglePact: (pactId: string) => void;
  onClaimQuest: (questId: string) => void;
  onLaunchQuestTrial: (worldId: WorldId, questId: string) => void;
}

export const QuestsPactsSpread: React.FC<QuestsPactsSpreadProps> = ({
  save,
  onTogglePact,
  onClaimQuest,
  onLaunchQuestTrial,
}) => {
  const [worldFilter, setWorldFilter] = useState<'all' | WorldId>('all');
  const [filterDir, setFilterDir] = useState<'forward' | 'backward'>('forward');
  const questFlipRef = useRef<FlipLeafHandle | null>(null);
  const FILTER_ORDER: ('all' | WorldId)[] = ['all', 'world-1', 'world-2', 'world-3', 'world-4'];
  const switchFilter = (next: 'all' | WorldId) => {
    if (next === worldFilter) return;
    questFlipRef.current?.captureBeforeFlip();
    setFilterDir(FILTER_ORDER.indexOf(next) >= FILTER_ORDER.indexOf(worldFilter) ? 'forward' : 'backward');
    soundFx.playPageFlip();
    setWorldFilter(next);
  };

  const filteredQuests =
    worldFilter === 'all'
      ? RESTRICTION_QUESTS
      : RESTRICTION_QUESTS.filter((q) => q.worldId === worldFilter);

  const completedSet = new Set(save.completedQuestIds ?? []);
  const claimedSet = new Set(save.claimedQuestIds ?? []);
  const activePactSet = new Set(save.selectedPactIds ?? []);
  const pactSummary = getPactAggregate(save.selectedPactIds ?? []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[560px]">
      {/* LEFT PAGE: 12 RESTRICTION CHALLENGE QUESTS */}
      <div className="relative p-5 sm:p-6 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#DDD2BC] spine-shadow-left">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <GuillochePatternSvg className="absolute inset-0 w-full h-full opacity-55" />
        </div>

        <div className="relative z-10 flex flex-col flex-1">
          <div className="flex items-start justify-between border-b border-[#D5C9B0] pb-2.5 mb-3">
            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
                OPTIONAL CHALLENGE TRIALS · {completedSet.size}/{RESTRICTION_QUESTS.length} CLEARED
              </p>
              <h2 className="font-serif-editorial text-2xl font-bold text-[#1A2130]">
                Optional Restriction Trials
              </h2>
              <p className="text-[10px] text-[#5C6478] mt-0.5">
                Bonus reward trials — separate from Mandatory 3/3 World Clearance Missions on Page 01.
              </p>
            </div>
            <span className="shrink-0 font-mono-tabular text-[10px] px-2 py-0.5 rounded bg-[#1A2130] text-[#E2C275] font-bold flex items-center gap-1">
              <ScrollText className="w-3 h-3" />
              OPTIONAL
            </span>
          </div>

          {/* World Filter Strip */}
          <div className="flex flex-wrap gap-1 mb-3">
            <button
              type="button"
              onClick={() => switchFilter('all')}
              className={`px-2.5 py-1 rounded font-mono-tabular text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                worldFilter === 'all'
                  ? 'bg-[#1A2130] text-[#E2C275]'
                  : 'bg-[#FDFBF6] text-[#5C6478] border border-[#D5C9B0] hover:border-[#1A2130]'
              }`}
            >
              All ({RESTRICTION_QUESTS.length})
            </button>
            {WORLDS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => switchFilter(w.id)}
                className={`px-2.5 py-1 rounded font-mono-tabular text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                  worldFilter === w.id
                    ? 'bg-[#1A2130] text-[#E2C275]'
                    : 'bg-[#FDFBF6] text-[#5C6478] border border-[#D5C9B0] hover:border-[#1A2130]'
                }`}
              >
                W{w.index} · {w.shortName}
              </button>
            ))}
          </div>

          {/* Quests List */}
          <FlipLeafTransition
            ref={questFlipRef}
            pageKey={worldFilter}
            direction={filterDir}
            mode="single"
            reducedMotion={save.settings.vfxIntensity === 'reduced'}
          >
          <div className="space-y-2 overflow-y-auto archival-scroll max-h-[415px] pr-1">
            {filteredQuests.map((q) => {
              const isDone = completedSet.has(q.id);
              const isClaimed = claimedSet.has(q.id);
              const world = WORLD_MAP[q.worldId];
              const worldUnlocked = save.unlockedWorlds.includes(q.worldId);

              return (
                <div
                  key={q.id}
                  className={`p-3 rounded-xl border transition-all ${
                    isDone && !isClaimed
                      ? 'bg-amber-50/95 border-[#C8A24A] shadow-sm'
                      : isClaimed
                      ? 'bg-emerald-50/60 border-emerald-700/30 opacity-85'
                      : 'bg-[#FDFBF6]/92 border-[#D5C9B0]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono-tabular text-[10px] font-black px-1.5 py-0.5 rounded bg-[#1A2130] text-[#E2C275]">
                          {q.code}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono-tabular text-[10px] font-bold text-[#6B5B3E]">
                          <WorldCrestSvg worldId={q.worldId} className="w-3.5 h-3.5" />
                          {world?.shortName}
                        </span>
                        <span className="font-mono-tabular text-[10px] font-bold text-[#8C2D19] bg-amber-100/80 px-1.5 py-0.5 rounded">
                          {q.restrictionLabel}
                        </span>
                        {isClaimed && (
                          <span className="inline-flex items-center gap-0.5 font-mono-tabular text-[10px] font-black uppercase text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                            <Check className="w-2.5 h-2.5" />
                            Stamped
                          </span>
                        )}
                      </div>
                      <h3 className="font-serif-editorial text-sm font-bold text-[#1A2130] mt-1">
                        {q.title}
                      </h3>
                      <p className="text-[11px] text-[#4C556A] leading-snug mt-0.5">
                        {q.description}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 font-mono-tabular text-[10px]">
                        <span className="font-bold text-amber-800">+{q.rewardMarks} Marks</span>
                        <span className="text-[#C8B998]">·</span>
                        <span className="font-bold text-sky-800">+{q.rewardInk} Ink</span>
                        {q.rewardManuals > 0 && (
                          <>
                            <span className="text-[#C8B998]">·</span>
                            <span className="font-bold text-emerald-800">
                              +{q.rewardManuals} Manuals
                            </span>
                          </>
                        )}
                        {q.rewardVouchers && q.rewardVouchers > 0 && (
                          <>
                            <span className="text-[#C8B998]">·</span>
                            <span className="font-bold text-indigo-800 flex items-center gap-0.5">
                              <Award className="w-3 h-3" />+{q.rewardVouchers} Vault Voucher
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 flex flex-col items-end gap-1.5">
                      {isDone && !isClaimed ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playLegendaryTraitFanfare();
                            onClaimQuest(q.id);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#C8A24A] hover:bg-[#D9B45A] text-[#1A2130] font-mono-tabular text-[10px] font-black uppercase tracking-wider shadow cursor-pointer flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Claim</span>
                        </button>
                      ) : !isClaimed ? (
                        <button
                          type="button"
                          disabled={!worldUnlocked}
                          onClick={() => {
                            soundFx.playStamp();
                            onLaunchQuestTrial(q.worldId, q.id);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg font-mono-tabular text-[10px] font-bold uppercase flex items-center gap-1 ${
                            worldUnlocked
                              ? 'bg-[#1A2130] text-[#E2C275] hover:bg-[#253047] cursor-pointer'
                              : 'bg-[#E5DCC8] text-[#8E8168] cursor-not-allowed'
                          }`}
                          title={
                            worldUnlocked
                              ? `Launch expedition into ${world?.name}`
                              : `Clear previous World to unlock ${world?.name}`
                          }
                        >
                          <Swords className="w-3 h-3" />
                          <span>{worldUnlocked ? 'Attempt' : 'Locked'}</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          </FlipLeafTransition>
        </div>
      </div>

      {/* RIGHT PAGE: 6 OPTIONAL BORDER PACTS (HANDICAP <-> BOON) */}
      <div className="relative p-5 sm:p-6 flex flex-col justify-between spine-shadow-right">
        <div>
          <div className="flex items-start justify-between border-b border-[#D5C9B0] pb-2.5 mb-3">
            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
                CONSULAR RISK COVENANTS · MAX 2 ACTIVE
              </p>
              <h2 className="font-serif-editorial text-2xl font-bold text-[#1A2130]">
                Border Pacts
              </h2>
            </div>
            <span className="font-mono-tabular text-[10px] px-2.5 py-0.5 rounded bg-[#8C2D19] text-[#FEF3C7] font-bold flex items-center gap-1">
              <Scale className="w-3 h-3" />
              {activePactSet.size} / 2 SIGNED
            </span>
          </div>

          <p className="text-[11px] text-[#4C556A] mb-3 leading-relaxed">
            Sign up to <strong>2 Border Pacts</strong> before departing on any Expedition or Pact
            Trial. Each covenant binds a strict tactical handicap in exchange for powerful boons and
            amplified Mint Mark / Audit Ink payouts.
          </p>

          <div className="space-y-2 max-h-[370px] overflow-y-auto archival-scroll pr-1">
            {BORDER_PACTS.map((pact) => {
              const active = activePactSet.has(pact.id);
              const disabled = !active && activePactSet.size >= 2;
              return (
                <button
                  key={pact.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    soundFx.playStamp();
                    onTogglePact(pact.id);
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    active
                      ? 'bg-[#1A2130] text-[#F5EFE2] border-[#C8A24A] shadow-md cursor-pointer'
                      : disabled
                      ? 'bg-[#EAE0CC]/60 text-[#8E8168] border-dashed border-[#C8B998] cursor-not-allowed opacity-65'
                      : 'bg-[#FDFBF6] text-[#1A2130] border-[#D5C9B0] hover:border-[#1A2130] cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-mono-tabular text-[10px] font-black px-1.5 py-0.5 rounded ${
                          active ? 'bg-[#C8A24A] text-[#1A2130]' : 'bg-[#EBE3D2] text-[#6B5B3E]'
                        }`}
                      >
                        {pact.code}
                      </span>
                      <span className="font-serif-editorial text-sm font-bold">{pact.name}</span>
                    </div>
                    <span
                      className={`font-mono-tabular text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                        active
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                          : 'bg-[#EBE3D2] text-[#5C6478]'
                      }`}
                    >
                      {active ? 'Signed' : 'Toggle'}
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-1.5 mt-2 font-mono-tabular text-[10px]">
                    <div
                      className={`px-2 py-1.5 rounded flex items-start gap-1.5 ${
                        active
                          ? 'bg-red-950/60 text-red-200 border border-red-400/30'
                          : 'bg-red-50 text-red-800 border border-red-200'
                      }`}
                    >
                      <ShieldAlert className="w-3 h-3 shrink-0 mt-0.5" />
                      <span className="leading-snug">{pact.handicapLabel}</span>
                    </div>
                    <div
                      className={`px-2 py-1.5 rounded flex items-start gap-1.5 ${
                        active
                          ? 'bg-emerald-950/60 text-emerald-200 border border-emerald-400/30'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      <Flame className="w-3 h-3 shrink-0 mt-0.5" />
                      <span className="leading-snug">{pact.boonLabel}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Pact Aggregate Strip */}
        <div className="mt-3 p-3 rounded-xl bg-[#EBE3D2]/85 border border-[#C8B998] font-mono-tabular text-[10px] text-[#1A2130]">
          <div className="flex items-center justify-between font-bold uppercase tracking-wider mb-1">
            <span className="flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-[#9A7228]" />
              Active Pact Multipliers
            </span>
            <span className="text-amber-900">
              +{pactSummary.marksBonusPercent}% Marks · +{pactSummary.inkBonus} Ink
            </span>
          </div>
          <p className="text-[#5C6478]">
            {activePactSet.size === 0
              ? 'No Border Pacts signed. Departing under standard Realm Transit clearance.'
              : 'Signed Pacts apply automatically on departure and unlock the Double Covenant quest.'}
          </p>
        </div>
      </div>
    </div>
  );
};
