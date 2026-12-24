import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, EyeOff, Pin, Stamp } from 'lucide-react';
import { HIDDEN_STAMP_ID_SET, STAMP_SPREAD_META, VISA_STAMPS } from '../../game/data';
import { getStampBonusSummary } from '../../game/engine';
import { PlayerSaveState, VisaStampCategory } from '../../game/types';
import { soundFx } from '../../utils/audio';
import { GuillochePatternSvg, VisaStampSvg } from '../ArtAssets';
import { FlipLeafHandle, FlipLeafTransition } from '../FlipLeafTransition';

interface VisaStampsSpreadProps {
  save: PlayerSaveState;
  onTogglePinStamp?: (stampId: string) => void;
}

const CATEGORY_FILTERS: { id: 'all' | VisaStampCategory; label: string }[] = [
  { id: 'all', label: 'All Spreads' },
  { id: 'world', label: 'Worlds' },
  { id: 'elemental', label: 'Elemental' },
  { id: 'tactical', label: 'Tactical' },
  { id: 'craft', label: 'Craft' },
  { id: 'diplomatic', label: 'Diplomatic' },
  { id: 'classified', label: 'Classified' },
];

export const VisaStampsSpread: React.FC<VisaStampsSpreadProps> = ({
  save,
  onTogglePinStamp,
}) => {
  const [spreadIdx, setSpreadIdx] = useState<0 | 1 | 2 | 3 | 4 | 5>(0);
  const [categoryFilter, setCategoryFilter] = useState<'all' | VisaStampCategory>('all');
  const [flipDir, setFlipDir] = useState<'forward' | 'backward'>('forward');
  const visaFlipRef = useRef<FlipLeafHandle | null>(null);

  const unlockedMap = new Map(save.unlockedStamps.map((s) => [s.id, s.unlockedAt]));
  const unlockedIds = save.unlockedStamps.map((s) => s.id);
  const summary = getStampBonusSummary(unlockedIds);
  const pinnedSet = new Set(save.profile?.pinnedStampIds ?? []);

  const hiddenUnlockedCount = unlockedIds.filter((id) => HIDDEN_STAMP_ID_SET.has(id)).length;
  const hiddenTotalCount = HIDDEN_STAMP_ID_SET.size;

  const meta = STAMP_SPREAD_META[spreadIdx] ?? STAMP_SPREAD_META[0];
  const baseStamps =
    categoryFilter === 'all'
      ? VISA_STAMPS.filter((s) => s.spreadIndex === spreadIdx)
      : VISA_STAMPS.filter((s) => s.category === categoryFilter);

  const half = Math.ceil(baseStamps.length / 2);
  const leftStamps = baseStamps.slice(0, half);
  const rightStamps = baseStamps.slice(half);

  const flipTo = useCallback(
    (next: 0 | 1 | 2 | 3 | 4 | 5) => {
      if (next === spreadIdx && categoryFilter === 'all') return;
      visaFlipRef.current?.captureBeforeFlip();
      setCategoryFilter('all');
      setFlipDir(next >= spreadIdx ? 'forward' : 'backward');
      soundFx.playPageFlip();
      setSpreadIdx(next);
    },
    [spreadIdx, categoryFilter]
  );

  // Keyboard ArrowLeft / ArrowRight flips Visa Stamp Spreads 1–6
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        flipTo(Math.max(0, spreadIdx - 1) as 0 | 1 | 2 | 3 | 4 | 5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        flipTo(Math.min(5, spreadIdx + 1) as 0 | 1 | 2 | 3 | 4 | 5);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [spreadIdx, flipTo]);

  const renderStampCard = (stamp: (typeof VISA_STAMPS)[number]) => {
    const date = unlockedMap.get(stamp.id);
    const unlocked = Boolean(date);
    const isHiddenLocked = Boolean(stamp.hidden && !unlocked);
    const isPinned = pinnedSet.has(stamp.id);

    return (
      <div
        key={stamp.id}
        data-testid={`visa-stamp-card-${stamp.id}`}
        className={`relative px-2.5 pt-2.5 pb-3.5 sm:px-3 sm:pt-3 sm:pb-4 rounded-xl border flex flex-col items-center text-center transition-all ${
          isHiddenLocked
            ? 'bg-[#211B18] border-[#C8A24A]/65 text-[#EFE6D3] shadow-inner'
            : unlocked
            ? 'bg-[#FDFBF6]/92 border-[#C8B998] shadow-sm'
            : 'bg-[#F0E9DA]/55 border-dashed border-[#C8B998]'
        }`}
      >
        {unlocked && onTogglePinStamp && (
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onTogglePinStamp(stamp.id);
            }}
            title={isPinned ? 'Unpin from Passport Bio' : 'Pin to Passport Bio (max 3)'}
            className={`absolute top-1.5 right-1.5 p-1 rounded-md border transition-colors cursor-pointer ${
              isPinned
                ? 'bg-[#1A2130] text-[#E2C275] border-[#C8A24A]'
                : 'bg-[#F5EFE2] text-[#7A6B4F] border-[#D5C9B0] hover:text-[#1A2130]'
            }`}
          >
            <Pin className="w-3 h-3" />
          </button>
        )}

        <VisaStampSvg stamp={stamp} unlocked={unlocked} date={date} />

        {isHiddenLocked ? (
          <>
            <p className="mt-1.5 font-mono-tabular text-[10px] font-black uppercase tracking-wider text-[#E2C275] flex items-center gap-1">
              <EyeOff className="w-3 h-3" />
              <span>CLASSIFIED · +{stamp.bonusMarks ?? 120} MARKS</span>
            </p>
            <p className="mt-0.5 text-[10px] italic text-[#D5C6AA] leading-tight">
              “{stamp.crypticHint ?? 'A sealed feat known only to senior border auditors.'}”
            </p>
          </>
        ) : (
          <>
            <p className="mt-1.5 text-[11px] font-bold text-[#0E1525] leading-snug">
              {stamp.bonusLabel}
            </p>
            <p className="mt-0.5 text-[10px] text-[#5C6478] leading-tight">
              {stamp.requirement}
            </p>
            {stamp.hidden && unlocked && (
              <span className="mt-1 px-1.5 py-0.5 rounded bg-amber-100 border border-amber-400 font-mono-tabular text-[10px] font-black uppercase text-amber-900">
                DECLASSIFIED SECRET
              </span>
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-[560px]">
      {/* Top Flippable Spread Navigator & Classified Counter */}
      <div className="relative z-30 px-4 sm:px-5 py-2.5 bg-[#EBE3D2] border-b border-[#D5C9B0] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Stamp className="w-4 h-4 text-[#8C2D19]" />
            <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#0E1525]">
              {categoryFilter === 'all'
                ? `Spread ${spreadIdx + 1}/6 · ${meta.title}`
                : `Filtered: ${CATEGORY_FILTERS.find((c) => c.id === categoryFilter)?.label}`}
            </span>
            <span className="font-mono-tabular text-[10.5px] px-2 py-0.5 rounded bg-[#0E1525] text-[#E2C275] font-bold">
              {save.unlockedStamps.length} / {VISA_STAMPS.length} STAMPED
            </span>
            <span className="font-mono-tabular text-[10px] px-2 py-0.5 rounded bg-[#211B18] text-[#E2C275] border border-[#C8A24A]/60 font-bold">
              CLASSIFIED {hiddenUnlockedCount}/{hiddenTotalCount}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={spreadIdx === 0 && categoryFilter === 'all'}
              onClick={() => flipTo(Math.max(0, spreadIdx - 1) as 0 | 1 | 2 | 3 | 4 | 5)}
              className="flex items-center gap-0.5 px-2 py-1 min-h-[34px] rounded bg-[#FDFBF6] border border-[#C8B998] font-mono-tabular text-[10px] font-bold uppercase text-[#0E1525] hover:bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Prev</span>
            </button>

            <div className="flex items-center gap-1 px-0.5">
              {([0, 1, 2, 3, 4, 5] as const).map((idx) => (
                <button
                  key={idx}
                  type="button"
                  data-testid={`visa-spread-btn-${idx}`}
                  onClick={() => flipTo(idx)}
                  className={`w-7 h-7 rounded font-mono-tabular text-[10px] font-bold cursor-pointer ${
                    categoryFilter === 'all' && spreadIdx === idx
                      ? idx === 5
                        ? 'bg-[#211B18] text-[#E2C275] border border-[#C8A24A]'
                        : 'bg-[#0E1525] text-[#E2C275]'
                      : 'bg-[#FDFBF6] text-[#4C556A] border border-[#C8B998]'
                  }`}
                >
                  {idx === 5 ? '?' : idx + 1}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={spreadIdx === 5 && categoryFilter === 'all'}
              onClick={() => flipTo(Math.min(5, spreadIdx + 1) as 0 | 1 | 2 | 3 | 4 | 5)}
              className="flex items-center gap-0.5 px-2 py-1 min-h-[34px] rounded bg-[#FDFBF6] border border-[#C8B998] font-mono-tabular text-[10px] font-bold uppercase text-[#0E1525] hover:bg-white disabled:opacity-40 cursor-pointer"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Category Filter Ribbon — kept cleanly clear of the center spine thread */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 lg:max-w-[47%]">
            {CATEGORY_FILTERS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  if (cat.id === categoryFilter) return;
                  visaFlipRef.current?.captureBeforeFlip();
                  const curIdx = CATEGORY_FILTERS.findIndex((c) => c.id === categoryFilter);
                  const nextIdx = CATEGORY_FILTERS.findIndex((c) => c.id === cat.id);
                  setFlipDir(nextIdx >= curIdx ? 'forward' : 'backward');
                  soundFx.playPageFlip();
                  setCategoryFilter(cat.id);
                }}
                className={`shrink-0 px-2 py-0.5 rounded font-mono-tabular text-[10px] font-bold uppercase tracking-wide cursor-pointer transition-colors ${
                  categoryFilter === cat.id
                    ? cat.id === 'classified'
                      ? 'bg-[#211B18] text-[#E2C275] border border-[#C8A24A]'
                      : 'bg-[#1A2130] text-[#E2C275]'
                    : 'bg-[#FDFBF6] text-[#5C6478] border border-[#D5C9B0] hover:text-[#1A2130]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
          <span className="hidden lg:inline font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-[#7A6B4F]">
            ← / → Turn Spread
          </span>
        </div>
      </div>

      {/* Two-Page Flippable Visa Grid with Spine-Hinged Leaf Turn */}
      <FlipLeafTransition
        ref={visaFlipRef}
        pageKey={`${categoryFilter}-${spreadIdx}`}
        direction={flipDir}
        mode="spread"
        reducedMotion={save.settings.vfxIntensity === 'reduced'}
        className="flex-1 flex flex-col"
      >
      <div className="grid grid-cols-1 lg:grid-cols-2 flex-1">
        {/* LEFT PAGE */}
        <div className="relative p-4 sm:p-6 border-b lg:border-b-0 lg:border-r border-[#DDD2BC] spine-shadow-left">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <GuillochePatternSvg className="absolute inset-0 w-full h-full opacity-55" />
          </div>
          <div className="relative z-10">
            <div className="border-b border-[#D5C9B0] pb-2 mb-3.5">
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
                {categoryFilter === 'all' ? meta.pagesLabel : 'VISA INDEX'} · OFFICIAL ENDORSEMENTS
              </p>
              <h2 className="font-serif-editorial text-lg sm:text-xl font-bold text-[#0E1525]">
                {categoryFilter === 'all' ? meta.title : `${CATEGORY_FILTERS.find((c) => c.id === categoryFilter)?.label} Visas`}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {leftStamps.map(renderStampCard)}
            </div>
          </div>
        </div>

        {/* RIGHT PAGE */}
        <div className="relative p-4 sm:p-6 spine-shadow-right flex flex-col justify-between">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <GuillochePatternSvg className="absolute inset-0 w-full h-full opacity-55" />
          </div>
          <div className="relative z-10">
            <div className="border-b border-[#D5C9B0] pb-2 mb-3.5">
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
                {categoryFilter === 'all' ? meta.subtitle : 'PIN UP TO 3 STAMPS TO YOUR BIO'}
              </p>
              <h2 className="font-serif-editorial text-lg sm:text-xl font-bold text-[#0E1525]">
                {categoryFilter === 'all' && spreadIdx === 5
                  ? 'Black-Wax Secret Vault'
                  : 'Endorsement Ledger'}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {rightStamps.map(renderStampCard)}
            </div>
          </div>

          {/* Cumulative Passive Ledger Strip */}
          <div className="relative z-10 mt-4 pt-2.5 border-t border-[#D5C9B0] flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[10px] text-[#374151]">
            <span className="font-bold text-[#0E1525] uppercase">Total Visa Buffs:</span>
            <span>+{summary.hpPercent}% HP</span>
            <span>+{summary.atkPercent}% ATK</span>
            <span>+{summary.critChanceBonus}% Crit</span>
            <span>+{summary.startingShield} Shd</span>
            <span>+{summary.stressResistPercent}% Stress Res</span>
          </div>
        </div>
      </div>
      </FlipLeafTransition>
    </div>
  );
};
