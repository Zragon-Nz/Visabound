import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Compass,
  Dice6,
  Droplets,
  Flame,
  Heart,
  Infinity as InfinityIcon,
  MailOpen,
  RotateCcw,
  Sparkles,
  Stamp,
  Trophy,
  Users,
} from 'lucide-react';
import {
  COURIER_MAP,
  RESTRICTION_QUESTS,
  TRAIT_MAP,
  VISA_STAMPS,
  WORLD_CLEARANCE_MISSIONS,
  WORLD_MAP,
} from '../../game/data';
import {
  AnomalyChoice,
  FateDieRoll,
  PlayerSaveState,
  RunState,
  WardSealDef,
} from '../../game/types';
import { soundFx } from '../../utils/audio';
import {
  CourierPortraitSvg,
  ElementIcon,
  FateDieFaceSvg,
  VisaStampSvg,
  WorldCrestSvg,
} from '../ArtAssets';
import { ItemArtSvg } from '../ItemAssets';

// ============================================================================
// 1. COMBAT VICTORY REWARD SEAL MODAL (SYNCED SCRIP + MARKS + XP + AUDIT INK!)
// ============================================================================

const isEditableTarget = (el: EventTarget | null): boolean =>
  el instanceof HTMLInputElement ||
  el instanceof HTMLTextAreaElement ||
  el instanceof HTMLSelectElement ||
  (el instanceof HTMLElement && el.isContentEditable);

const isTopDialog = (el: HTMLDivElement | null): boolean => {
  if (!el) return true;
  const dialogs = document.querySelectorAll('[role="dialog"]');
  return dialogs.length === 0 || dialogs[dialogs.length - 1] === el;
};

export const RewardSealModal: React.FC<{
  run: RunState;
  onChooseSeal: (seal: WardSealDef) => void;
  onSkip: () => void;
}> = ({ run, onChooseSeal, onSkip }) => {
  const [focusedIdx, setFocusedIdx] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const choices = run.pendingSealChoices;

  useEffect(() => {
    setFocusedIdx((prev) => Math.min(prev, Math.max(0, choices.length - 1)));
  }, [choices.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isEditableTarget(e.target)) return;
      if (!isTopDialog(dialogRef.current)) return;

      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const idx = Number(e.key) - 1;
        const seal = choices[idx];
        if (seal) {
          e.preventDefault();
          soundFx.playStamp();
          onChooseSeal(seal);
        }
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (choices.length > 0) {
          e.preventDefault();
          setFocusedIdx((prev) => (prev - 1 + choices.length) % choices.length);
        }
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (choices.length > 0) {
          e.preventDefault();
          setFocusedIdx((prev) => (prev + 1) % choices.length);
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        const seal = choices[focusedIdx];
        if (seal) {
          e.preventDefault();
          soundFx.playStamp();
          onChooseSeal(seal);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        soundFx.playShopCoin();
        onSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [choices, focusedIdx, onChooseSeal, onSkip]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Select Ward Seal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="archival-paper w-full max-w-3xl max-h-[92dvh] overflow-y-auto archival-scroll rounded-2xl border-2 border-[#E2C275] shadow-2xl text-[#0E1525]">
        <div className="px-6 py-4 bg-[#0E1525] text-[#F6F2E9] border-b border-[#E2C275]/40 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono-tabular text-[10px] uppercase tracking-[0.22em] text-[#E2C275]">
              ENCOUNTER CLEARED · BORDER DIVIDEND
            </p>
            <h2 className="font-serif-editorial text-2xl font-bold">
              Select One Ward Seal to Stamp
            </h2>
          </div>

          <div className="flex flex-wrap gap-2 font-mono-tabular text-[11px] font-bold">
            <span className="px-2.5 py-1 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200">
              +{run.lastCombatScripEarned} Scrip
            </span>
            <span className="px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-200">
              +{run.lastCombatMarksEarned} Marks
            </span>
            <span className="px-2.5 py-1 rounded bg-sky-500/20 border border-sky-400/50 text-sky-200 flex items-center gap-1">
              <Droplets className="w-3 h-3" />+{run.lastCombatInkEarned} Ink
            </span>
            <span className="px-2.5 py-1 rounded bg-indigo-500/20 border border-indigo-400/50 text-indigo-200">
              +{run.lastCombatXpEarned} XP
            </span>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            {choices.map((seal, idx) => {
              const isFocused = focusedIdx === idx;
              return (
                <button
                  key={seal.id}
                  type="button"
                  onMouseEnter={() => setFocusedIdx(idx)}
                  onClick={() => {
                    soundFx.playStamp();
                    onChooseSeal(seal);
                  }}
                  className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                    seal.isCursed
                      ? 'bg-red-50/95 border-red-400 hover:border-red-700'
                      : 'bg-[#FDFBF6] border-[#D5C9B0] hover:border-[#0E1525]'
                  } ${isFocused ? 'ring-2 ring-[#C8A24A] border-[#0E1525] shadow-md' : ''}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <ItemArtSvg artId={seal.artId} className="w-11 h-11 rounded-lg" />
                      <div className="flex items-center gap-1.5">
                        <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-[#0E1525] text-[#E2C275] font-mono-tabular text-[10px] font-bold">
                          {idx + 1}
                        </kbd>
                        <span
                          className={`font-mono-tabular text-[10px] font-black uppercase px-1.5 py-0.5 rounded ${
                            seal.isCursed
                              ? 'bg-red-700 text-white'
                              : 'bg-[#EBE3D2] text-[#5C6478]'
                          }`}
                        >
                          {seal.isCursed ? 'CURSED' : seal.rarity}
                        </span>
                      </div>
                    </div>
                    <h3 className="font-bold text-sm text-[#0E1525]">{seal.name}</h3>
                    <p className="font-mono-tabular text-[10px] uppercase text-[#7A6B4F] mb-1">
                      {seal.synergyTag}
                    </p>
                    <p className="text-xs text-[#374151] leading-snug">{seal.description}</p>
                  </div>
                  <span className="mt-3 font-mono-tabular text-[10px] font-bold uppercase text-amber-800">
                    Stamp onto Passport →
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="hidden sm:inline font-mono-tabular text-[10px] text-[#7A6B4F]">
              Keys: 1–3 or ←/→ + Enter to Stamp · Esc to Skip
            </span>
            <button
              type="button"
              onClick={() => {
                soundFx.playShopCoin();
                onSkip();
              }}
              className="ml-auto px-4 py-2 rounded-lg bg-[#EBE3D2] hover:bg-[#DDD2BC] border border-[#C8B998] font-mono-tabular text-xs font-bold uppercase text-[#0E1525] cursor-pointer flex items-center gap-2"
            >
              <span>Skip Seal (+15 Run Scrip &amp; +8 Audit Ink)</span>
              <kbd className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-[#0E1525]/10 text-[#0E1525] text-[10px] font-bold">
                ESC
              </kbd>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. CUSTOMS ENVELOPE DRAFT MODAL
// ============================================================================

export const CustomsEnvelopeModal: React.FC<{
  run: RunState;
  onChooseSeal: (seal: WardSealDef) => void;
}> = ({ run, onChooseSeal }) => {
  const [openedIdx, setOpenedIdx] = useState<number | null>(null);
  const [focusedIdx, setFocusedIdx] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const choices = run.pendingSealChoices;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isEditableTarget(e.target)) return;
      if (!isTopDialog(dialogRef.current)) return;

      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const idx = Number(e.key) - 1;
        const seal = choices[idx];
        if (!seal) return;
        e.preventDefault();
        if (openedIdx === idx) {
          soundFx.playStamp();
          onChooseSeal(seal);
        } else {
          soundFx.playEnvelopeSlice();
          setFocusedIdx(idx);
          setOpenedIdx(idx);
        }
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (choices.length > 0) {
          e.preventDefault();
          setFocusedIdx((prev) => (prev - 1 + choices.length) % choices.length);
        }
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (choices.length > 0) {
          e.preventDefault();
          setFocusedIdx((prev) => (prev + 1) % choices.length);
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        const seal = choices[focusedIdx];
        if (!seal) return;
        e.preventDefault();
        if (openedIdx === focusedIdx) {
          soundFx.playStamp();
          onChooseSeal(seal);
        } else {
          soundFx.playEnvelopeSlice();
          setOpenedIdx(focusedIdx);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [choices, focusedIdx, openedIdx, onChooseSeal]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Diplomatic Envelope Draft"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="archival-paper w-full max-w-3xl max-h-[92dvh] overflow-y-auto archival-scroll rounded-2xl border-2 border-[#C8B998] shadow-2xl text-[#0E1525]">
        <div className="px-6 py-4 bg-[#0E1525] text-[#F6F2E9] border-b border-[#E2C275]/40 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono-tabular text-[10px] uppercase tracking-[0.22em] text-[#E2C275]">
              CUSTOMS CLEARANCE · DIPLOMATIC POUCH
            </p>
            <h2 className="font-serif-editorial text-2xl font-bold">
              Unseal One Diplomatic Envelope
            </h2>
          </div>
          <span className="hidden sm:inline font-mono-tabular text-[10px] text-slate-300">
            Keys: 1–3 or ←/→ + Enter
          </span>
        </div>

        <div className="p-6 grid sm:grid-cols-3 gap-3">
          {choices.map((seal, idx) => {
            const opened = openedIdx === idx;
            const isFocused = focusedIdx === idx;
            return (
              <div
                key={seal.id}
                onMouseEnter={() => setFocusedIdx(idx)}
                className={`p-4 rounded-xl border-2 flex flex-col justify-between transition-all ${
                  opened
                    ? 'bg-[#FDFBF6] border-[#0E1525] shadow-md'
                    : 'bg-[#131C31] text-[#F6F2E9] border-[#E2C275]/50'
                } ${isFocused ? 'ring-2 ring-[#E2C275]' : ''}`}
              >
                {!opened ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playEnvelopeSlice();
                      setFocusedIdx(idx);
                      setOpenedIdx(idx);
                    }}
                    className="py-10 flex flex-col items-center justify-center text-center gap-2 cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      <kbd className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-[#E2C275]/20 border border-[#E2C275]/50 text-[#E2C275] font-mono-tabular text-[10px] font-bold">
                        {idx + 1}
                      </kbd>
                      <MailOpen className="w-9 h-9 text-[#E2C275]" />
                    </div>
                    <span className="font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#E2C275]">
                      Pouch #{idx + 1}
                    </span>
                    <span className="font-mono-tabular text-[10px] text-slate-300">
                      {seal.synergyTag}
                    </span>
                    <span className="mt-1 px-2.5 py-1 rounded bg-[#E2C275] text-[#0E1525] font-mono-tabular text-[10px] font-black uppercase">
                      Unseal
                    </span>
                  </button>
                ) : (
                  <>
                    <div>
                      <div className="flex items-start justify-between mb-2">
                        <ItemArtSvg artId={seal.artId} className="w-11 h-11 rounded-lg" />
                        <span className="font-mono-tabular text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#EBE3D2]">
                          {seal.rarity}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm text-[#0E1525]">{seal.name}</h3>
                      <p className="text-xs text-[#374151] mt-1">{seal.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playStamp();
                        onChooseSeal(seal);
                      }}
                      className="mt-3 w-full py-2 rounded-lg bg-[#0E1525] text-[#E2C275] font-mono-tabular text-xs font-bold uppercase cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>Claim Seal →</span>
                      <kbd className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-white/10 text-[#E2C275] text-[10px]">
                        ENTER
                      </kbd>
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. ARCHIVE ANOMALY EVENT MODAL (WITH 1D6 FATE DIE ROLL DISPLAY!)
// ============================================================================

export const AnomalyModal: React.FC<{
  run: RunState;
  onChoose: (choice: AnomalyChoice) => { summary: string; fateRoll?: FateDieRoll };
  onComplete: () => void;
}> = ({ run, onChoose, onComplete }) => {
  const [resolved, setResolved] = useState<{
    summary: string;
    fateRoll?: FateDieRoll;
  } | null>(null);
  const [focusedIdx, setFocusedIdx] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);

  const anomaly = run.activeAnomaly;

  useEffect(() => {
    if (!anomaly) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isEditableTarget(e.target)) return;
      if (!isTopDialog(dialogRef.current)) return;

      if (resolved) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          soundFx.playPageFlip();
          onComplete();
        }
        return;
      }

      const num = Number(e.key);
      if (num >= 1 && num <= anomaly.choices.length) {
        const ch = anomaly.choices[num - 1];
        if (ch) {
          e.preventDefault();
          if (ch.usesFateDie) soundFx.playFateDie();
          else soundFx.playStamp();
          setResolved(onChoose(ch));
        }
        return;
      }

      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowLeft' ||
        e.key === 'w' ||
        e.key === 'W' ||
        e.key === 'a' ||
        e.key === 'A'
      ) {
        e.preventDefault();
        setFocusedIdx((prev) => (prev - 1 + anomaly.choices.length) % anomaly.choices.length);
        return;
      }
      if (
        e.key === 'ArrowDown' ||
        e.key === 'ArrowRight' ||
        e.key === 's' ||
        e.key === 'S' ||
        e.key === 'd' ||
        e.key === 'D'
      ) {
        e.preventDefault();
        setFocusedIdx((prev) => (prev + 1) % anomaly.choices.length);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        const ch = anomaly.choices[focusedIdx];
        if (ch) {
          e.preventDefault();
          if (ch.usesFateDie) soundFx.playFateDie();
          else soundFx.playStamp();
          setResolved(onChoose(ch));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [anomaly, focusedIdx, onChoose, onComplete, resolved]);

  if (!anomaly) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={anomaly.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="archival-paper w-full max-w-xl max-h-[92dvh] overflow-y-auto archival-scroll rounded-2xl border-2 border-[#C8B998] shadow-2xl text-[#0E1525]">
        <div className="px-6 py-4 bg-[#0E1525] text-[#F6F2E9] border-b border-[#E2C275]/40">
          <p className="font-mono-tabular text-[10px] uppercase tracking-[0.22em] text-[#E2C275]">
            {anomaly.code} · ARCHIVE ANOMALY
          </p>
          <h2 className="font-serif-editorial text-2xl font-bold mt-0.5">{anomaly.title}</h2>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-[#374151] leading-relaxed">{anomaly.description}</p>

          {!resolved ? (
            <div className="space-y-2.5">
              {anomaly.choices.map((ch, idx) => {
                const isFocused = focusedIdx === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onMouseEnter={() => setFocusedIdx(idx)}
                    onClick={() => {
                      if (ch.usesFateDie) soundFx.playFateDie();
                      else soundFx.playStamp();
                      const res = onChoose(ch);
                      setResolved(res);
                    }}
                    className={`w-full p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                      ch.effect.grantCursedSeal
                        ? 'bg-red-50/90 border-red-300 hover:border-red-600'
                        : 'bg-[#FDFBF6] border-[#D5C9B0] hover:border-[#0E1525]'
                    } ${isFocused ? 'ring-2 ring-[#C8A24A] border-[#0E1525] shadow-sm' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-[#0E1525] text-[#E2C275] font-mono-tabular text-[10px] font-bold shrink-0">
                          {idx + 1}
                        </kbd>
                        <span className="text-xs font-bold text-[#0E1525]">{ch.label}</span>
                      </div>
                      {ch.usesFateDie && (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0E1525] text-[#E2C275] font-mono-tabular text-[10px] font-bold uppercase">
                          <Dice6 className="w-3 h-3" />
                          1d6 Fate
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
              <p className="hidden sm:block font-mono-tabular text-[10px] text-[#7A6B4F]">
                Keys: 1–{anomaly.choices.length} or ↑/↓ + Enter to Choose
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#0E1525] text-[#F6F2E9] border border-[#E2C275]/50 space-y-3">
              {resolved.fateRoll && (
                <div className="flex items-center gap-3 pb-2.5 border-b border-white/10">
                  <div className="animate-die-tumble">
                    <FateDieFaceSvg value={resolved.fateRoll.finalValue} className="w-10 h-10" />
                  </div>
                  <div className="font-mono-tabular">
                    <div className="text-[10px] uppercase text-[#E2C275] font-bold">
                      Transit Fate Die Result
                    </div>
                    <div className="text-sm font-black">
                      Rolled {resolved.fateRoll.finalValue}{' '}
                      {resolved.fateRoll.lckBonus > 0 && `(+${resolved.fateRoll.lckBonus} LCK)`}
                    </div>
                  </div>
                </div>
              )}
              <p className="text-xs text-[#E2E8F0] leading-relaxed">{resolved.summary}</p>
              <button
                type="button"
                onClick={() => {
                  soundFx.playPageFlip();
                  onComplete();
                }}
                className="w-full py-2.5 rounded-lg bg-[#E2C275] text-[#0E1525] font-mono-tabular text-xs font-black uppercase tracking-wider hover:bg-[#F3D892] cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Continue Expedition →</span>
                <kbd className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-[#0E1525]/15 text-[#0E1525] text-[10px] font-bold">
                  ENTER
                </kbd>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. DRAFT SCRAMBLE SQUAD BUILDER MODAL (3 ROUNDS OF 3 COURIERS!)
// ============================================================================

export const DraftScrambleModal: React.FC<{
  run: RunState;
  onPickCourier: (courierId: string) => void;
}> = ({ run, onPickCourier }) => {
  const currentRoundIdx = run.draftedSquadIds.length;
  const activeRound = run.draftRounds[currentRoundIdx];
  const world = WORLD_MAP[run.worldId] ?? WORLD_MAP['world-1'];
  const [focusedIdx, setFocusedIdx] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setFocusedIdx(0);
  }, [currentRoundIdx]);

  useEffect(() => {
    if (!activeRound) return;
    const candidates = activeRound.candidateIds;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isEditableTarget(e.target)) return;
      if (!isTopDialog(dialogRef.current)) return;

      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const cid = candidates[Number(e.key) - 1];
        if (cid) {
          e.preventDefault();
          soundFx.playStamp();
          onPickCourier(cid);
        }
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (candidates.length > 0) {
          e.preventDefault();
          setFocusedIdx((prev) => (prev - 1 + candidates.length) % candidates.length);
        }
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (candidates.length > 0) {
          e.preventDefault();
          setFocusedIdx((prev) => (prev + 1) % candidates.length);
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        const cid = candidates[focusedIdx];
        if (cid) {
          e.preventDefault();
          soundFx.playStamp();
          onPickCourier(cid);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeRound, focusedIdx, onPickCourier]);

  if (!activeRound) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Draft Scramble Squad Builder"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="archival-paper w-full max-w-4xl max-h-[92dvh] overflow-y-auto archival-scroll rounded-2xl border-2 border-[#C8A24A] shadow-2xl text-[#1A2130]">
        <div className="px-6 py-4 bg-[#1A2130] text-[#F5EFE2] border-b border-[#C8A24A]/50 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono-tabular text-[10px] uppercase tracking-[0.22em] text-[#E2C275]">
              DRAFT SCRAMBLE · ROUND {currentRoundIdx + 1} OF 3 · {world.name.toUpperCase()}
            </p>
            <h2 className="font-serif-editorial text-2xl font-bold mt-0.5">
              Draft Courier #{currentRoundIdx + 1} for This Expedition
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {[0, 1, 2].map((slot) => {
              const cid = run.draftedSquadIds[slot];
              const def = cid ? COURIER_MAP[cid] : null;
              return (
                <div
                  key={slot}
                  className={`px-2.5 py-1 rounded-lg border font-mono-tabular text-[10px] font-bold flex items-center gap-1.5 ${
                    def
                      ? 'bg-[#2B2418] border-[#E2C275] text-[#F5EFE2]'
                      : slot === currentRoundIdx
                      ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
                      : 'bg-black/30 border-white/15 text-slate-400'
                  }`}
                >
                  <Users className="w-3 h-3" />
                  <span>{def ? def.name.split(' ')[0] : `Slot ${slot + 1}`}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#4B5563]">
              Draft Scramble lets you command <strong>any</strong> Courier across all 4 Worlds—even
              4★ and 5★ heroes not yet in your passport! Completing Round 3 automatically grants{' '}
              <strong>2 Bonus Starter Ward Seals</strong>.
            </p>
            <span className="hidden sm:inline font-mono-tabular text-[10px] text-[#7A6B4F]">
              Keys: 1–3 or ←/→ + Enter
            </span>
          </div>

          <div className="grid sm:grid-cols-3 gap-3.5">
            {activeRound.candidateIds.map((cid, idx) => {
              const def = COURIER_MAP[cid];
              if (!def) return null;
              const innate = TRAIT_MAP[def.innateTraitId];
              const originWorld = WORLD_MAP[def.originWorld];
              const isFocused = focusedIdx === idx;
              return (
                <button
                  key={cid}
                  type="button"
                  onMouseEnter={() => setFocusedIdx(idx)}
                  onClick={() => {
                    soundFx.playStamp();
                    onPickCourier(cid);
                  }}
                  className={`p-4 rounded-xl bg-[#FDFBF6] border-2 hover:border-[#1A2130] hover:shadow-lg text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                    isFocused
                      ? 'border-[#1A2130] ring-2 ring-[#C8A24A] shadow-md'
                      : 'border-[#D5C9B0]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <CourierPortraitSvg courier={def} className="w-16 h-16 rounded-xl shadow" />
                      <div className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <kbd className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-[#1A2130] text-[#E2C275] font-mono-tabular text-[10px] font-bold">
                            {idx + 1}
                          </kbd>
                          <span
                            className={`inline-block font-mono-tabular text-[10px] font-black px-2 py-0.5 rounded ${
                              def.rarity === 5
                                ? 'bg-[#C8A24A] text-[#1A2130]'
                                : def.rarity === 4
                                ? 'bg-purple-800 text-purple-100'
                                : 'bg-slate-700 text-slate-100'
                            }`}
                          >
                            {'★'.repeat(def.rarity)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-end gap-1 font-mono-tabular text-[10px] font-bold uppercase text-[#5C6478]">
                          <ElementIcon element={def.element} className="w-3.5 h-3.5" />
                          <span>{def.role}</span>
                        </div>
                      </div>
                    </div>

                    <h3 className="font-serif-editorial text-base font-bold text-[#1A2130]">
                      {def.name}
                    </h3>
                    <p className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#7A6B4F] mb-2">
                      {def.serialCode} · {originWorld?.shortName ?? 'Meridian'}
                    </p>

                    <div className="p-2 rounded-lg bg-[#F3ECDC] border border-[#DFD4BC] mb-2">
                      <div className="font-mono-tabular text-[10px] font-black uppercase text-amber-900">
                        Passive: {def.specialAbility.name}
                      </div>
                      <p className="text-[11px] text-[#374151] leading-snug mt-0.5">
                        {def.specialAbility.description}
                      </p>
                    </div>

                    {innate && (
                      <div className="font-mono-tabular text-[10px] text-[#4C556A]">
                        Innate: <strong className="text-[#1A2130]">{innate.name}</strong>
                      </div>
                    )}
                  </div>

                  <span className="w-full py-2 rounded-lg bg-[#1A2130] text-[#E2C275] font-mono-tabular text-[11px] font-black uppercase tracking-wider text-center">
                    Draft {def.name.split(' ')[0]} →
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. FINAL EXPEDITION AUDIT MODAL (WORLD UNLOCKS, QUESTS, STAMPS & ENDLESS!)
// ============================================================================

export const FinalAuditModal: React.FC<{
  run: RunState;
  save?: PlayerSaveState;
  onReturnToPassport: () => void;
  onContinueEndless?: () => void;
  onReboardSameWorld?: () => void;
}> = ({ run, save, onReturnToPassport, onContinueEndless, onReboardSameWorld }) => {
  const isVictory = run.outcome === 'victory';
  const newStamps = VISA_STAMPS.filter((s) => run.newlyUnlockedStampIds.includes(s.id));
  const unlockedWorld = run.newlyUnlockedWorldId ? WORLD_MAP[run.newlyUnlockedWorldId] : null;
  const completedQuests = RESTRICTION_QUESTS.filter((q) =>
    run.newlyCompletedQuestIds.includes(q.id)
  );
  const currentWorld = WORLD_MAP[run.worldId] ?? WORLD_MAP['world-1'];
  const worldMissions = WORLD_CLEARANCE_MISSIONS[run.worldId] ?? [];
  const missionProg = save?.worldMissionProgress?.[run.worldId];
  const completedMissionCount = missionProg
    ? (missionProg.fieldReadiness ? 1 : 0) +
      (missionProg.tacticalMastery ? 1 : 0) +
      (missionProg.sovereignDefeated ? 1 : 0)
    : 0;

  // Compute MVP Courier from damage totals (fallback to first squad courier)
  const damageEntries = Object.entries(run.courierDamageTotals ?? {});
  damageEntries.sort((a, b) => b[1] - a[1]);
  const mvpId = damageEntries[0]?.[0] ?? Object.keys(run.squadHp)[0] ?? 'kael-vance';
  const mvpDamage = damageEntries[0]?.[1] ?? 0;
  const mvpCourier = COURIER_MAP[mvpId];

  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isEditableTarget(e.target)) return;
      if (!isTopDialog(dialogRef.current)) return;

      if (e.key === '1' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        soundFx.playPageFlip();
        onReturnToPassport();
        return;
      }
      if (e.key === '2' && onReboardSameWorld) {
        e.preventDefault();
        soundFx.playStamp();
        onReboardSameWorld();
        return;
      }
      if (e.key === '3' && isVictory && run.mode === 'endless' && onContinueEndless) {
        e.preventDefault();
        soundFx.playStamp();
        onContinueEndless();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isVictory, onContinueEndless, onReboardSameWorld, onReturnToPassport, run.mode]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Final Customs Audit"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4"
    >
      <div className="archival-paper w-full max-w-2xl max-h-[92dvh] overflow-y-auto archival-scroll rounded-2xl border-2 border-[#C8A24A] shadow-2xl text-[#1A2130]">
        <div
          className={`px-6 py-5 border-b border-[#C8A24A]/45 ${
            isVictory ? 'bg-[#1A2130] text-[#F5EFE2]' : 'bg-[#2C1117] text-red-50'
          }`}
        >
          <p className="font-mono-tabular text-[10px] uppercase tracking-[0.24em] text-[#E2C275]">
            FINAL CUSTOMS AUDIT · {currentWorld.shortName.toUpperCase()} ·{' '}
            {run.mode.toUpperCase().replace('_', ' ')}
          </p>
          <h2 className="font-serif-editorial text-3xl font-bold mt-1">
            {isVictory
              ? run.mode === 'daily_contract'
                ? 'Daily Transit Contract Cleared!'
                : run.mode === 'boss_rush'
                ? '4-Sovereign Boss Rush Cleared!'
                : `${currentWorld.shortName} Expedition Complete!`
              : `Transit Halted · Ward ${run.ward}`}
          </h2>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="p-3 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0]">
              <div className="font-mono-tabular text-[10px] uppercase text-[#7A6B4F]">Mint Marks</div>
              <div className="font-mono-tabular text-lg font-black text-amber-800">
                +{run.mintMarksEarned}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0]">
              <div className="font-mono-tabular text-[10px] uppercase text-[#7A6B4F]">Audit Ink</div>
              <div className="font-mono-tabular text-lg font-black text-sky-800">
                +{run.inkEarned}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0]">
              <div className="font-mono-tabular text-[10px] uppercase text-[#7A6B4F]">Manuals</div>
              <div className="font-mono-tabular text-lg font-black text-emerald-800">
                +{run.manualsEarned}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0]">
              <div className="font-mono-tabular text-[10px] uppercase text-[#7A6B4F]">Guards Broken</div>
              <div className="font-mono-tabular text-lg font-black text-[#1A2130]">
                {run.guardsBreached}
              </div>
            </div>
          </div>

          {/* V6.0 Run-End Highlight Reel: MVP, Biggest Hit, Reactions, Relays, Mileage & Bond XP */}
          <div className="p-3.5 rounded-xl bg-[#0E1525] text-[#F6F2E9] border border-[#C8A24A]/55 grid sm:grid-cols-[1.2fr_1fr] gap-3 items-center">
            <div className="flex items-center gap-3">
              {mvpCourier && (
                <CourierPortraitSvg courier={mvpCourier} className="w-12 h-12 rounded-lg shrink-0" />
              )}
              <div className="min-w-0">
                <div className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#E2C275] font-bold">
                  EXPEDITION MVP COURIER
                </div>
                <div className="font-serif-editorial text-base font-bold truncate">
                  {mvpCourier?.name ?? 'Squad Vanguard'}
                </div>
                <div className="font-mono-tabular text-[10px] text-slate-300">
                  {mvpDamage} DMG · Biggest Hit: <strong className="text-amber-300">{run.biggestHitThisRun ?? 0}</strong>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-mono-tabular text-[10px]">
              <div className="px-2 py-1 rounded bg-white/6 border border-white/10 flex items-center justify-between">
                <span className="text-slate-300 flex items-center gap-1"><Flame className="w-3 h-3 text-orange-400" />React</span>
                <strong className="text-orange-200">{run.reactionsTriggered ?? run.thermalShocks}</strong>
              </div>
              <div className="px-2 py-1 rounded bg-white/6 border border-white/10 flex items-center justify-between">
                <span className="text-slate-300">Relays</span>
                <strong className="text-amber-200">{run.relayStrikesTriggered ?? 0}</strong>
              </div>
              <div className="px-2 py-1 rounded bg-white/6 border border-white/10 flex items-center justify-between">
                <span className="text-slate-300 flex items-center gap-1"><Trophy className="w-3 h-3 text-[#E2C275]" />Mileage</span>
                <strong className="text-[#E2C275]">+{run.mileageXpEarned ?? 0}</strong>
              </div>
              <div className="px-2 py-1 rounded bg-white/6 border border-white/10 flex items-center justify-between">
                <span className="text-slate-300 flex items-center gap-1"><Heart className="w-3 h-3 text-rose-400" />Bond</span>
                <strong className="text-rose-200">+{run.bondXpEarned ?? 0}</strong>
              </div>
            </div>
          </div>

          {/* Mandatory 3/3 World Clearance Missions Progress */}
          {worldMissions.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[#FDFBF6] border border-[#C8B998] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono-tabular text-[10px] font-black uppercase tracking-wider text-[#1A2130]">
                  Mandatory {currentWorld.shortName} Clearance Missions
                </span>
                <span
                  className={`px-2 py-0.5 rounded font-mono-tabular text-[10px] font-black ${
                    completedMissionCount >= 3
                      ? 'bg-emerald-700 text-white'
                      : 'bg-[#1A2130] text-[#E2C275]'
                  }`}
                >
                  {completedMissionCount >= 3
                    ? 'VISA CLEARED · 3/3'
                    : `${completedMissionCount}/3 CLEARED`}
                </span>
              </div>
              <div className="grid sm:grid-cols-3 gap-2">
                {worldMissions.map((m) => {
                  const done = Boolean(missionProg?.[m.key]);
                  const isNew = (run.newlyCompletedWorldMissions ?? []).some(
                    (item) => item.key === m.key
                  );
                  return (
                    <div
                      key={m.key}
                      className={`p-2 rounded-lg border text-[11px] ${
                        done
                          ? 'bg-emerald-50 border-emerald-400/70 text-emerald-950'
                          : 'bg-[#F5EFE2]/70 border-[#D5C9B0] text-[#5C6478]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-mono-tabular text-[10px] font-black uppercase">
                        <span>{done ? '✓ CLEARED' : '○ PENDING'}</span>
                        {isNew && (
                          <span className="px-1 rounded bg-amber-500 text-[#1A2130]">NEW!</span>
                        )}
                      </div>
                      <div className="font-bold text-[#1A2130] mt-0.5 leading-tight">{m.title}</div>
                      <div className="text-[10px] opacity-85 leading-snug mt-0.5">
                        {m.description}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {unlockedWorld && (
            <div className="p-4 rounded-xl bg-[#1A2130] text-[#F5EFE2] border-2 border-[#E2C275] flex items-center gap-3.5">
              <WorldCrestSvg worldId={unlockedWorld.id} className="w-12 h-12 shrink-0" />
              <div className="min-w-0">
                <div className="font-mono-tabular text-[10px] font-black uppercase tracking-[0.2em] text-[#E2C275] flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  <span>3/3 MISSIONS COMPLETE · NEW WORLD UNLOCKED!</span>
                </div>
                <div className="font-serif-editorial text-lg font-bold">
                  {unlockedWorld.name}
                </div>
                <div className="text-xs text-slate-300">
                  World-Exclusive Embassy Summon Pool &amp; 3D Planet Route now open!
                </div>
              </div>
            </div>
          )}

          {completedQuests.length > 0 && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-400">
              <div className="font-mono-tabular text-[10px] font-black uppercase tracking-wider text-emerald-900 flex items-center gap-1.5 mb-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Restriction Quests Cleared — Claim Rewards in Passport!</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {completedQuests.map((q) => (
                  <span
                    key={q.id}
                    className="px-2.5 py-1 rounded-md bg-emerald-800 text-emerald-50 font-mono-tabular text-[10px] font-bold"
                  >
                    {q.title} (+{q.rewardMarks} Marks)
                  </span>
                ))}
              </div>
            </div>
          )}

          {newStamps.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-50/90 border border-amber-300">
              <div className="font-mono-tabular text-[10px] font-black uppercase tracking-wider text-amber-900 flex items-center gap-1.5 mb-2">
                <Stamp className="w-3.5 h-3.5" />
                <span>Newly Stamped Visa Clearances ({newStamps.length})</span>
              </div>
              <div className="flex flex-wrap gap-3 justify-center">
                {newStamps.map((st) => (
                  <div key={st.id} className="w-28 text-center">
                    <VisaStampSvg stamp={st} unlocked date="NEW" />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5 pt-1">
            {isVictory && run.mode === 'endless' && onContinueEndless && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playStamp();
                  onContinueEndless();
                }}
                className="flex-1 py-3 rounded-xl bg-indigo-800 text-white font-mono-tabular text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-indigo-900 cursor-pointer"
              >
                <InfinityIcon className="w-4 h-4" />
                <span>Push Deeper → District {run.ward + 1}</span>
                <kbd className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-white/15 text-[10px]">
                  3
                </kbd>
              </button>
            )}
            {onReboardSameWorld && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playStamp();
                  onReboardSameWorld();
                }}
                data-testid="reboard-same-world-btn"
                className="flex-1 py-3 rounded-xl bg-[#C8A24A] hover:bg-[#DFB962] text-[#0E1525] font-mono-tabular text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Re-Board {currentWorld.shortName}</span>
                <kbd className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-[#0E1525]/15 text-[10px]">
                  2
                </kbd>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundFx.playPageFlip();
                onReturnToPassport();
              }}
              className="flex-1 py-3 rounded-xl bg-[#1A2130] text-[#E2C275] font-mono-tabular text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#252F44] cursor-pointer"
            >
              {isVictory ? <Award className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              <span>Return to Passport Desk</span>
              <kbd className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-white/10 text-[#E2C275] text-[10px]">
                1 / ENTER
              </kbd>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
