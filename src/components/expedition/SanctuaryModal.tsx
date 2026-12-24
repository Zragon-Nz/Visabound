import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Brain, Flame, Heart, HeartPulse, ShieldPlus, UserPlus } from 'lucide-react';
import { SANCTUARY_CAMPFIRE_STORIES } from '../../game/data';
import { RunState } from '../../game/types';
import { soundFx } from '../../utils/audio';

interface SanctuaryModalProps {
  run: RunState;
  onRest: () => void;
  onRevive: () => void;
  onDrill: () => void;
}

export const SanctuaryModal: React.FC<SanctuaryModalProps> = ({
  run,
  onRest,
  onRevive,
  onDrill,
}) => {
  const [focusedIdx, setFocusedIdx] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const hasDowned = Object.values(run.squadHp).some((st) => st.hp <= 0);
  const maxStress = Math.max(
    0,
    ...Object.values(run.squadHp).map((st) => st.auditStress)
  );
  const storyIdx =
    Math.abs(run.ward - 1 + (run.worldId.charCodeAt(run.worldId.length - 1) || 0)) %
    SANCTUARY_CAMPFIRE_STORIES.length;
  const campfireStory = SANCTUARY_CAMPFIRE_STORIES[storyIdx] ?? SANCTUARY_CAMPFIRE_STORIES[0];

  useEffect(() => {
    const triggerOption = (idx: number) => {
      if (idx === 0) {
        soundFx.playSupport();
        onRest();
      } else if (idx === 1) {
        soundFx.playSupport();
        onRevive();
      } else {
        soundFx.playStamp();
        onDrill();
      }
    };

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

      if (e.key === '1' || e.key === '2' || e.key === '3') {
        e.preventDefault();
        triggerOption(Number(e.key) - 1);
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        setFocusedIdx((prev) => (prev + 2) % 3);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        setFocusedIdx((prev) => (prev + 1) % 3);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerOption(focusedIdx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusedIdx, onDrill, onRest, onRevive]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Bell-Hour Sanctuary"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="archival-paper w-full max-w-2xl max-h-[92dvh] overflow-y-auto archival-scroll rounded-2xl border-2 border-[#C8A24A] shadow-2xl text-[#0E1525]">
        <div className="px-6 py-4 bg-[#0E1525] text-[#F6F2E9] border-b border-[#E2C275]/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.22em] text-[#E2C275]">
                WARD {run.ward} · BELL-HOUR SANCTUARY
              </p>
              <h2 className="font-serif-editorial text-2xl font-bold mt-0.5">
                Quiet Alcove Before the Gate
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-950/85 border border-rose-400/60 text-rose-200 font-mono-tabular text-[10px] font-black uppercase">
              <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
              +25 Field Bond XP
            </span>
          </div>
          <p className="text-xs text-[#CBD5E1] mt-1">
            Choose one preparation before confronting the Ward Boss. Highest Squad Stress:{' '}
            <strong className="text-purple-300">{maxStress}%</strong>
          </p>
        </div>

        {/* 2-Line Sanctuary Campfire Micro-Story */}
        {campfireStory && (
          <div
            className="mx-6 mt-5 p-3.5 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0] flex items-start gap-3"
            data-testid="sanctuary-campfire-story"
          >
            <div className="w-8 h-8 rounded-lg bg-amber-900/90 text-amber-200 flex items-center justify-center shrink-0 mt-0.5">
              <Flame className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#8C6B28] font-black">
                CAMPFIRE CHRONICLE · {campfireStory.speakerA}
              </div>
              <p className="font-serif-editorial text-xs sm:text-[13px] italic text-[#1A1614] mt-0.5 leading-snug">
                {campfireStory.lineA}
              </p>
              <p className="text-xs text-[#4A3F32] mt-0.5 leading-snug">
                {campfireStory.lineB}
              </p>
            </div>
          </div>
        )}

        <div className="p-6 space-y-3">
          <div className="grid sm:grid-cols-3 gap-3">
            <button
              type="button"
              onMouseEnter={() => setFocusedIdx(0)}
              onClick={() => {
                soundFx.playSupport();
                onRest();
              }}
              className={`p-4 rounded-xl bg-[#FDFBF6] border-2 hover:border-emerald-600 text-left transition-all cursor-pointer flex flex-col justify-between ${
                focusedIdx === 0
                  ? 'border-emerald-600 ring-2 ring-[#C8A24A] shadow-md'
                  : 'border-[#D5C9B0]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between mb-2.5">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                    <HeartPulse className="w-5 h-5" />
                  </div>
                  <kbd className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-[#0E1525] text-[#E2C275] font-mono-tabular text-[10px] font-bold">
                    1
                  </kbd>
                </div>
                <h3 className="font-bold text-sm text-[#0E1525]">Bell-Hour Rest</h3>
                <p className="text-xs text-[#4C556A] mt-1">
                  Restore <strong>45% Max HP</strong> to all living Couriers and soothe{' '}
                  <strong>-30 Audit Stress</strong>.
                </p>
              </div>
              <span className="mt-3 font-mono-tabular text-[10px] font-bold text-emerald-800 uppercase flex items-center gap-1">
                <Brain className="w-3 h-3" />
                Heal + Bond XP →
              </span>
            </button>

            <button
              type="button"
              onMouseEnter={() => setFocusedIdx(1)}
              onClick={() => {
                soundFx.playSupport();
                onRevive();
              }}
              className={`p-4 rounded-xl bg-[#FDFBF6] border-2 hover:border-sky-600 text-left transition-all cursor-pointer flex flex-col justify-between ${
                focusedIdx === 1
                  ? 'border-sky-600 ring-2 ring-[#C8A24A] shadow-md'
                  : 'border-[#D5C9B0]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between mb-2.5">
                  <div className="w-9 h-9 rounded-lg bg-sky-100 text-sky-800 flex items-center justify-center">
                    {hasDowned ? (
                      <UserPlus className="w-5 h-5" />
                    ) : (
                      <ShieldPlus className="w-5 h-5" />
                    )}
                  </div>
                  <kbd className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-[#0E1525] text-[#E2C275] font-mono-tabular text-[10px] font-bold">
                    2
                  </kbd>
                </div>
                <h3 className="font-bold text-sm text-[#0E1525]">
                  {hasDowned ? 'Revive Fallen' : 'Fortify & Soothe'}
                </h3>
                <p className="text-xs text-[#4C556A] mt-1">
                  {hasDowned
                    ? 'Revive all downed Couriers at 55% HP and soothe -20 Stress.'
                    : 'All standing: soothe -45 Stress and charge +35% Ultimate gauge!'}
                </p>
              </div>
              <span className="mt-3 font-mono-tabular text-[10px] font-bold text-sky-800 uppercase">
                {hasDowned ? 'Revive + Bond →' : 'Charge + Bond →'}
              </span>
            </button>

            <button
              type="button"
              onMouseEnter={() => setFocusedIdx(2)}
              onClick={() => {
                soundFx.playStamp();
                onDrill();
              }}
              className={`p-4 rounded-xl bg-[#FDFBF6] border-2 hover:border-amber-600 text-left transition-all cursor-pointer flex flex-col justify-between ${
                focusedIdx === 2
                  ? 'border-amber-600 ring-2 ring-[#C8A24A] shadow-md'
                  : 'border-[#D5C9B0]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between mb-2.5">
                  <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <kbd className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-[#0E1525] text-[#E2C275] font-mono-tabular text-[10px] font-bold">
                    3
                  </kbd>
                </div>
                <h3 className="font-bold text-sm text-[#0E1525]">Embassy Drill</h3>
                <p className="text-xs text-[#4C556A] mt-1">
                  Gain <strong>+12% Squad ATK/DEF/HP</strong> for this expedition &amp;{' '}
                  <strong>+15 Audit Ink</strong>.
                </p>
              </div>
              <span className="mt-3 font-mono-tabular text-[10px] font-bold text-amber-800 uppercase">
                Drill + Bond →
              </span>
            </button>
          </div>
          <p className="hidden sm:block font-mono-tabular text-[10px] text-[#7A6B4F]">
            Keys: 1–3 or ←/→ + Enter to Prepare
          </p>
        </div>
      </div>
    </div>
  );
};
