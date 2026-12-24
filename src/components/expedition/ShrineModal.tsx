import React, { useEffect, useRef, useState } from 'react';
import { Check, Compass, Droplets, Hammer, HeartPulse, RefreshCw, X } from 'lucide-react';
import { canSynthesizeSeals, COURIER_MAP } from '../../game/data';
import { proposeStatReAudit } from '../../game/engine';
import { CourierBaseStats, PlayerSaveState, RunState, StatGrade } from '../../game/types';
import { soundFx } from '../../utils/audio';
import { CourierPortraitSvg } from '../ArtAssets';

interface ShrineModalProps {
  run: RunState;
  save: PlayerSaveState;
  onApplyShrineAudit: (
    courierId: string,
    proposedStats: CourierBaseStats | null,
    proposedGrade: StatGrade | null,
    payWith: 'scrip' | 'ink'
  ) => void;
  onSootheStress: () => void;
  onSynthesizeSeals?: (indexA: number, indexB: number) => void;
  onLeave: () => void;
}

const STAT_KEYS: (keyof CourierBaseStats)[] = ['str', 'vit', 'res', 'agi', 'arc', 'lck'];

export const ShrineModal: React.FC<ShrineModalProps> = ({
  run,
  save,
  onApplyShrineAudit,
  onSootheStress,
  onSynthesizeSeals,
  onLeave,
}) => {
  const [selectedId, setSelectedId] = useState<string>(save.activeSquad[0] ?? 'kael-vance');
  const [payWith, setPayWith] = useState<'scrip' | 'ink'>('scrip');
  const [proposal, setProposal] = useState<{
    stats: CourierBaseStats;
    grade: StatGrade;
  } | null>(null);
  const [stressSoothed, setStressSoothed] = useState(false);
  const [forgeSelection, setForgeSelection] = useState<number[]>([]);
  const dialogRef = useRef<HTMLDivElement>(null);

  const toggleForgeIndex = (idx: number) => {
    soundFx.playClick();
    setForgeSelection((prev) => {
      if (prev.includes(idx)) return prev.filter((i) => i !== idx);
      if (prev.length >= 2) return [prev[1], idx];
      return [...prev, idx];
    });
  };
  const canFusePair =
    forgeSelection.length === 2 &&
    Boolean(run.seals[forgeSelection[0]]) &&
    Boolean(run.seals[forgeSelection[1]]) &&
    canSynthesizeSeals(run.seals[forgeSelection[0]], run.seals[forgeSelection[1]]);

  const def = COURIER_MAP[selectedId];
  const progress = save.roster[selectedId];
  const scripCost = 28;
  const inkCost = 15;
  const canAffordAudit = payWith === 'scrip' ? run.runScrip >= scripCost : save.auditInk >= inkCost;

  const handleRoll = () => {
    if (!canAffordAudit || !def) return;
    const rolled = proposeStatReAudit(def.id);
    if (!rolled) return;
    soundFx.playFateDie();
    setProposal({ stats: rolled.proposedStats, grade: rolled.proposedGrade });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (
        t instanceof HTMLInputElement ||
        t instanceof HTMLTextAreaElement ||
        t instanceof HTMLSelectElement ||
        (t instanceof HTMLElement && t.isContentEditable)
      ) {
        return;
      }
      const dialogs = document.querySelectorAll('[role="dialog"]');
      if (dialogs.length > 0 && dialogs[dialogs.length - 1] !== dialogRef.current) return;

      if (e.key === '1') {
        if (!stressSoothed) {
          e.preventDefault();
          soundFx.playSupport();
          setStressSoothed(true);
          onSootheStress();
        }
        return;
      }
      if (e.key === '2' || e.key === '3' || e.key === '4') {
        const cid = save.activeSquad[Number(e.key) - 2];
        if (cid && COURIER_MAP[cid] && save.roster[cid]) {
          e.preventDefault();
          soundFx.playClick();
          setSelectedId(cid);
          setProposal(null);
        }
        return;
      }
      if ((e.key === 'p' || e.key === 'P') && !proposal) {
        e.preventDefault();
        soundFx.playClick();
        setPayWith((prev) => (prev === 'scrip' ? 'ink' : 'scrip'));
        return;
      }
      if ((e.key === 'r' || e.key === 'R') && !proposal && canAffordAudit && def) {
        e.preventDefault();
        const rolled = proposeStatReAudit(def.id);
        if (rolled) {
          soundFx.playFateDie();
          setProposal({ stats: rolled.proposedStats, grade: rolled.proposedGrade });
        }
        return;
      }
      if (proposal && def) {
        if (e.key === 'Enter') {
          e.preventDefault();
          soundFx.playStamp();
          onApplyShrineAudit(def.id, proposal.stats, proposal.grade, payWith);
          setProposal(null);
          return;
        }
        if (e.key === 'Backspace' || e.key === 'Escape') {
          e.preventDefault();
          soundFx.playClick();
          onApplyShrineAudit(def.id, null, null, payWith);
          setProposal(null);
          return;
        }
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        soundFx.playPageFlip();
        onLeave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    canAffordAudit,
    def,
    onApplyShrineAudit,
    onLeave,
    onSootheStress,
    payWith,
    proposal,
    save.activeSquad,
    save.roster,
    stressSoothed,
  ]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Border Calibration Shrine"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-5"
    >
      <div className="archival-paper w-full max-w-2xl max-h-[92dvh] overflow-y-auto archival-scroll rounded-2xl border-2 border-[#E2C275] shadow-2xl text-[#0E1525]">
        <div className="px-5 py-4 bg-[#0E1525] text-[#F6F2E9] flex items-center justify-between border-b border-[#E2C275]/40">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-[#E2C275]" />
            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#E2C275]">
                BORDER CALIBRATION SHRINE
              </p>
              <h2 className="font-serif-editorial text-xl font-bold">
                Mid-Run Attribute Audit &amp; Calm
              </h2>
            </div>
          </div>
          <div className="text-right font-mono-tabular text-xs">
            <div className="text-[#E2C275] font-bold">{run.runScrip} SCRIP</div>
            <div className="text-sky-300 text-[10px]">{save.auditInk} INK</div>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Free / Light Stress Calm Option */}
          <div className="p-3.5 rounded-xl bg-emerald-50/85 border border-emerald-300 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono-tabular text-[10px] font-bold uppercase text-emerald-900 flex items-center gap-1">
                <HeartPulse className="w-3.5 h-3.5" />
                <span>Sanctum Incense · Free Blessing</span>
              </div>
              <p className="text-xs text-[#374151]">
                Soothe <strong>-35 Audit Stress</strong> across all active Couriers once at this Shrine.
              </p>
            </div>
            <button
              type="button"
              disabled={stressSoothed}
              onClick={() => {
                soundFx.playSupport();
                setStressSoothed(true);
                onSootheStress();
              }}
              className="px-3.5 py-2 rounded-lg bg-emerald-700 text-white font-mono-tabular text-[11px] font-bold uppercase hover:bg-emerald-800 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed flex items-center gap-1.5"
            >
              {!stressSoothed && (
                <kbd className="hidden sm:inline-flex px-1 py-0.5 rounded bg-black/20 text-[10px]">
                  1
                </kbd>
              )}
              <span>{stressSoothed ? 'Blessed ✓' : 'Soothe -35 Stress'}</span>
            </button>
          </div>

          {/* Squad Selector */}
          <div className="grid grid-cols-3 gap-2">
            {save.activeSquad.map((cid, idx) => {
              const c = COURIER_MAP[cid];
              const p = save.roster[cid];
              if (!c || !p) return null;
              const active = cid === selectedId;
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setSelectedId(cid);
                    setProposal(null);
                  }}
                  className={`p-2 rounded-lg border flex items-center gap-2 text-left cursor-pointer ${
                    active
                      ? 'bg-[#0E1525] text-[#F6F2E9] border-[#E2C275]'
                      : 'bg-[#FDFBF6] text-[#0E1525] border-[#D5C9B0]'
                  }`}
                >
                  <CourierPortraitSvg
                    courier={c}
                    frameOverride={p.cosmetic.frame}
                    className="w-9 h-9 rounded shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold truncate">{c.name.split(' ')[0]}</span>
                      <kbd
                        className={`hidden sm:inline-flex px-1 py-0.5 rounded font-mono-tabular text-[10px] font-bold ${
                          active ? 'bg-white/15 text-[#E2C275]' : 'bg-[#0E1525]/10 text-[#0E1525]'
                        }`}
                      >
                        {idx + 2}
                      </kbd>
                    </div>
                    <div className="font-mono-tabular text-[10px] text-amber-500 font-bold">
                      Grade {p.statGrade}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 6-Stat Comparison */}
          {def && progress && (
            <div className="p-3.5 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0] space-y-2">
              <div className="flex items-center justify-between font-mono-tabular text-[10px] uppercase text-[#7A6B4F]">
                <span>{def.name} · Current Grade {progress.statGrade}</span>
                {proposal && (
                  <span className="font-black text-amber-800">
                    Proposed Grade {proposal.grade}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {STAT_KEYS.map((k) => {
                  const cur = progress.stats[k];
                  const prop = proposal ? proposal.stats[k] : null;
                  const delta = prop !== null ? prop - cur : 0;
                  return (
                    <div
                      key={k}
                      className="p-2 rounded bg-[#F6F2E9] border border-[#E4DAC4] flex items-center justify-between font-mono-tabular text-xs"
                    >
                      <span className="font-bold uppercase text-[#5C6478]">{k}</span>
                      {prop !== null ? (
                        <span className="font-black">
                          {cur}→
                          <span
                            className={
                              delta > 0
                                ? 'text-emerald-700'
                                : delta < 0
                                ? 'text-red-700'
                                : 'text-[#0E1525]'
                            }
                          >
                            {prop}
                          </span>
                        </span>
                      ) : (
                        <span className="font-black text-[#0E1525]">{cur}</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Payment Toggle & Action */}
              {!proposal ? (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPayWith('scrip')}
                      className={`px-2.5 py-1 rounded font-mono-tabular text-[10px] font-bold uppercase cursor-pointer ${
                        payWith === 'scrip'
                          ? 'bg-[#0E1525] text-[#E2C275]'
                          : 'bg-[#EBE3D2] text-[#4C556A]'
                      }`}
                    >
                      Pay {scripCost} Scrip
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayWith('ink')}
                      className={`px-2.5 py-1 rounded font-mono-tabular text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer ${
                        payWith === 'ink'
                          ? 'bg-[#0E1525] text-sky-300'
                          : 'bg-[#EBE3D2] text-[#4C556A]'
                      }`}
                    >
                      <Droplets className="w-3 h-3" />
                      Pay {inkCost} Ink
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!canAffordAudit}
                    onClick={handleRoll}
                    className="px-4 py-2 rounded-lg bg-[#0E1525] text-[#E2C275] font-mono-tabular text-[11px] font-bold uppercase flex items-center gap-1.5 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Roll Re-Audit</span>
                    <kbd className="hidden sm:inline-flex px-1 py-0.5 rounded bg-white/15 text-[10px]">
                      R
                    </kbd>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      onApplyShrineAudit(def.id, null, null, payWith);
                      setProposal(null);
                    }}
                    className="py-2 rounded-lg border border-[#C8B998] bg-white text-[#4C556A] font-mono-tabular text-[11px] font-bold uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                    <kbd className="hidden sm:inline-flex px-1 py-0.5 rounded bg-[#0E1525]/10 text-[10px]">
                      BKSP
                    </kbd>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playStamp();
                      onApplyShrineAudit(def.id, proposal.stats, proposal.grade, payWith);
                      setProposal(null);
                    }}
                    className="py-2 rounded-lg bg-emerald-700 text-white font-mono-tabular text-[11px] font-bold uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve New Stats</span>
                    <kbd className="hidden sm:inline-flex px-1 py-0.5 rounded bg-black/20 text-[10px]">
                      ENTER
                    </kbd>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Relic Synthesis Forge */}
          {onSynthesizeSeals && run.seals.length >= 2 && (
            <div className="p-3 rounded-xl bg-amber-50/75 border border-[#C8A24A] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono-tabular text-[10px] font-black uppercase text-[#78350F] flex items-center gap-1.5">
                  <Hammer className="w-3.5 h-3.5" />
                  <span>Relic Synthesis Forge (Fuse 2 Seals → 1 Hybrid)</span>
                </div>
                <button
                  type="button"
                  disabled={!canFusePair}
                  onClick={() => {
                    if (!canFusePair) return;
                    soundFx.playStamp();
                    onSynthesizeSeals(forgeSelection[0], forgeSelection[1]);
                    setForgeSelection([]);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0E1525] text-[#E2C275] font-mono-tabular text-[10px] font-bold uppercase disabled:opacity-40 cursor-pointer"
                >
                  Fuse ({forgeSelection.length}/2)
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {run.seals.map((seal, idx) => {
                  const eligible =
                    !seal.isCursed &&
                    !seal.id.startsWith('forged-') &&
                    (seal.rarity === 'Standard' || seal.rarity === 'Rare');
                  const selected = forgeSelection.includes(idx);
                  return (
                    <button
                      key={`${seal.id}-${idx}`}
                      type="button"
                      disabled={!eligible}
                      onClick={() => toggleForgeIndex(idx)}
                      className={`p-1.5 rounded-lg border text-left ${
                        selected
                          ? 'bg-[#0E1525] text-[#E2C275] border-[#C8A24A] cursor-pointer'
                          : eligible
                          ? 'bg-[#FDFBF6] text-[#0E1525] border-[#D5C9B0] cursor-pointer'
                          : 'bg-[#EBE3D2]/60 text-[#8E8168] border-dashed opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div className="text-[10px] font-bold truncate">{seal.name}</div>
                      <div className="font-mono-tabular text-[10px] uppercase opacity-75">
                        {seal.rarity}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="hidden sm:inline font-mono-tabular text-[10px] text-[#7A6B4F]">
              Keys: 1 Soothe · 2–4 Squad · P Currency · R Roll · Esc Depart
            </span>
            <button
              type="button"
              onClick={() => {
                soundFx.playPageFlip();
                onLeave();
              }}
              className="ml-auto px-5 py-2 rounded-lg bg-[#0E1525] text-[#E2C275] font-mono-tabular text-xs font-bold uppercase tracking-wider hover:bg-[#192540] cursor-pointer flex items-center gap-1.5"
            >
              <span>Depart Shrine →</span>
              <kbd className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-white/10 text-[#E2C275] text-[10px]">
                ESC
              </kbd>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
