import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  CalendarCheck,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Cloud,
  Droplets,
  FileBadge2,
  Handshake,
  HardDrive,
  ScrollText,
  ShoppingBag,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Stamp,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { MILEAGE_TIERS } from '../game/data';
import { canClaimDailyCheckIn } from '../game/engine';
import {
  BearerProfile,
  CompendiumState,
  CourierBaseStats,
  CourierCosmetic,
  DescriptionMode,
  DivisionFocus,
  FellowEnvoy,
  GameMode,
  PassportCoverTrim,
  PassportTab,
  PlayerSaveState,
  PullResultItem,
  StatGrade,
  SummonBannerType,
  TraitRarity,
  WorldId,
} from '../game/types';
import { soundFx } from '../utils/audio';
import { AuthStorageMode, AuthUser } from '../utils/authClient';
import { FlipLeafHandle, FlipLeafTransition } from './FlipLeafTransition';
import { DailyCheckpointSpread } from './spreads/DailyCheckpointSpread';
import { DiplomaticRegistrySpread } from './spreads/DiplomaticRegistrySpread';
import { EmbassySummonsSpread } from './spreads/EmbassySummonsSpread';
import { IdentitySpread } from './spreads/IdentitySpread';
import { MileageArchiveSpread } from './spreads/MileageArchiveSpread';
import { PassportShopSpread } from './spreads/PassportShopSpread';
import { QuestsPactsSpread } from './spreads/QuestsPactsSpread';
import { ReAuditSpread } from './spreads/ReAuditSpread';
import { RosterSpread } from './spreads/RosterSpread';
import { VisaStampsSpread } from './spreads/VisaStampsSpread';

interface PassportBookletProps {
  save: PlayerSaveState;
  activeTab: PassportTab;
  onSelectTab: (tab: PassportTab) => void;
  onClosePassport: () => void;
  onDepartRun: (mode: GameMode, worldId?: WorldId, questId?: string | null) => void;
  onSelectWorld: (worldId: WorldId) => void;
  onSelectMode: (mode: GameMode) => void;
  onTogglePact: (pactId: string) => void;
  onClaimQuest: (questId: string) => void;
  onSelectHazardTier: (tier: number) => void;
  onSummon: (
    banner: SummonBannerType,
    count: 1 | 10,
    divisionFocus: DivisionFocus
  ) => PullResultItem[];
  onToggleSquadMember: (courierId: string) => void;
  onUseManual: (courierId: string) => void;
  onEquipSkill: (courierId: string, kind: 'tactical' | 'ultimate', idx: 0 | 1) => void;
  onEquipCharter: (courierId: string, slotIdx: 0 | 1, charterId: string | null) => void;
  onUpdateCosmetic: (courierId: string, cosmetic: Partial<CourierCosmetic>) => void;
  onToggleFoil: (courierId: string) => void;
  onCraftFoil: (courierId: string) => { ok: boolean; error?: string };
  onSetFoilBioPhoto: (courierId: string) => void;
  onBuyDutyFreeSupply: (supplyId: string) => { ok: boolean; error?: string };
  onBuyDutyFreeRequisition: (offerId: string) => { ok: boolean; error?: string };
  onRestockDutyFree: () => { ok: boolean; error?: string };
  onBuyDutyFreeAtelier: (itemId: string) => { ok: boolean; error?: string };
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
  onSetDescriptionMode: (mode: DescriptionMode) => void;
  onClaimCheckIn: () => void;
  onClaimDirective: (directiveId: string) => void;
  onClaimMileageTier: (tier: number) => void;
  onEquipPassportTrim: (trim: PassportCoverTrim) => void;
  onClaimCompendiumEntry: (category: keyof CompendiumState, entryId: string) => void;
  onUpdateProfile: (patch: Partial<BearerProfile>) => void;
  onTogglePinStamp: (stampId: string) => void;
  onSaveItinerary: (itineraryId: string, name?: string) => void;
  onLoadItinerary: (itineraryId: string) => void;
  onRegisterEnvoy: (envoy: FellowEnvoy) => { ok: boolean; error?: string };
  onRemoveEnvoy: (envoyId: string) => void;
  onSelectEscort: (envoyId: string | null) => void;
  onExchangeAllPostcards: () => { marks: number; ink: number; exchangedCount: number };
  onLaunchCalibrationDuel: (envoyId: string | null) => void;
  onLaunchJointRaid: (envoyId: string | null) => void;
  onClaimRaidChest: (chestId: string) => void;
  onOpenHandbook: () => void;
  onOpenSynergyManual: () => void;
  onOpenSettings: () => void;
  authUser?: AuthUser | null;
  authMode?: AuthStorageMode;
  syncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  onOpenAuth?: (tab?: 'signin' | 'signup') => void;
}

const TABS: {
  id: PassportTab;
  label: string;
  shortLabel: string;
  pages: [string, string];
  icon: React.ReactNode;
}[] = [
  { id: 'identity', label: 'Identity', shortLabel: 'ID', pages: ['01', '02'], icon: <FileBadge2 className="w-3.5 h-3.5" /> },
  { id: 'shop', label: 'Duty-Free', shortLabel: 'Shop', pages: ['03', '04'], icon: <ShoppingBag className="w-3.5 h-3.5" /> },
  { id: 'quests', label: 'Quests & Pacts', shortLabel: 'Quests', pages: ['05', '06'], icon: <ScrollText className="w-3.5 h-3.5" /> },
  { id: 'embassy', label: 'Embassy', shortLabel: 'Summon', pages: ['07', '08'], icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'roster', label: 'Roster', shortLabel: 'Roster', pages: ['09', '10'], icon: <Users className="w-3.5 h-3.5" /> },
  { id: 'reaudit', label: 'Re-Audit', shortLabel: 'Audit', pages: ['11', '12'], icon: <Sliders className="w-3.5 h-3.5" /> },
  { id: 'stamps', label: 'Visa Stamps', shortLabel: 'Visas', pages: ['13', '24'], icon: <Stamp className="w-3.5 h-3.5" /> },
  { id: 'registry', label: 'Registry', shortLabel: 'Envoys', pages: ['25', '26'], icon: <Handshake className="w-3.5 h-3.5" /> },
  { id: 'archive', label: 'Archive', shortLabel: 'Codex', pages: ['27', '28'], icon: <Trophy className="w-3.5 h-3.5" /> },
  { id: 'daily', label: 'Daily', shortLabel: 'Daily', pages: ['29', '30'], icon: <CalendarCheck className="w-3.5 h-3.5" /> },
];

export const PassportBooklet: React.FC<PassportBookletProps> = ({
  save,
  activeTab,
  onSelectTab,
  onClosePassport,
  onDepartRun,
  onSelectWorld,
  onSelectMode,
  onTogglePact,
  onClaimQuest,
  onSelectHazardTier,
  onSummon,
  onToggleSquadMember,
  onUseManual,
  onEquipSkill,
  onEquipCharter,
  onUpdateCosmetic,
  onToggleFoil,
  onCraftFoil,
  onSetFoilBioPhoto,
  onBuyDutyFreeSupply,
  onBuyDutyFreeRequisition,
  onRestockDutyFree,
  onBuyDutyFreeAtelier,
  onApplyStatAudit,
  onRerollTraits,
  onSetDescriptionMode,
  onClaimCheckIn,
  onClaimDirective,
  onClaimMileageTier,
  onEquipPassportTrim,
  onClaimCompendiumEntry,
  onUpdateProfile,
  onTogglePinStamp,
  onSaveItinerary,
  onLoadItinerary,
  onRegisterEnvoy,
  onRemoveEnvoy,
  onSelectEscort,
  onExchangeAllPostcards,
  onLaunchCalibrationDuel,
  onLaunchJointRaid,
  onClaimRaidChest,
  onOpenHandbook,
  onOpenSynergyManual,
  onOpenSettings,
  authUser = null,
  authMode = 'cloud',
  syncStatus = 'idle',
  onOpenAuth,
}) => {
  const uvLayerRef = useRef<HTMLDivElement | null>(null);
  const [mobileCurrencyOpen, setMobileCurrencyOpen] = useState(false);
  const [flipDirection, setFlipDirection] = useState<'forward' | 'backward'>('forward');
  const lastTabIdxRef = useRef<number>(TABS.findIndex((t) => t.id === activeTab));
  const spreadFlipRef = useRef<FlipLeafHandle | null>(null);
  const tabStripRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Partial<Record<PassportTab, HTMLButtonElement | null>>>({});
  const [tabOverflow, setTabOverflow] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });

  const syncTabOverflow = useCallback(() => {
    const el = tabStripRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setTabOverflow({
      left: el.scrollLeft > 4,
      right: maxScroll - el.scrollLeft > 4,
    });
  }, []);

  useEffect(() => {
    syncTabOverflow();
    if (typeof window === 'undefined') return;
    window.addEventListener('resize', syncTabOverflow);
    return () => window.removeEventListener('resize', syncTabOverflow);
  }, [syncTabOverflow]);

  useEffect(() => {
    const btn = tabButtonRefs.current[activeTab];
    if (btn && typeof btn.scrollIntoView === 'function') {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      btn.scrollIntoView({
        inline: 'center',
        block: 'nearest',
        behavior: reduced ? 'auto' : 'smooth',
      });
    }
    const raf = window.requestAnimationFrame(() => syncTabOverflow());
    return () => window.cancelAnimationFrame(raf);
  }, [activeTab, syncTabOverflow]);

  const currentTabMeta = TABS.find((t) => t.id === activeTab) ?? TABS[0];

  const handleTabChange = useCallback(
    (nextTab: PassportTab) => {
      if (nextTab === activeTab) return;
      const prevIdx = TABS.findIndex((t) => t.id === activeTab);
      const nextIdx = TABS.findIndex((t) => t.id === nextTab);
      spreadFlipRef.current?.captureBeforeFlip();
      setFlipDirection(nextIdx >= prevIdx ? 'forward' : 'backward');
      lastTabIdxRef.current = nextIdx;
      soundFx.playPageFlip();
      onSelectTab(nextTab);
    },
    [activeTab, onSelectTab]
  );

  // Keyboard tab flipping: [ / ] or Alt+ArrowLeft / Alt+ArrowRight
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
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

      const isPrev = e.key === '[' || (e.altKey && e.key === 'ArrowLeft');
      const isNext = e.key === ']' || (e.altKey && e.key === 'ArrowRight');
      if (!isPrev && !isNext) return;

      e.preventDefault();
      const idx = TABS.findIndex((t) => t.id === activeTab);
      if (idx < 0) return;
      const nextIdx = isNext
        ? (idx + 1) % TABS.length
        : (idx - 1 + TABS.length) % TABS.length;
      handleTabChange(TABS[nextIdx].id);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, handleTabChange]);

  const hasDailyAlert =
    canClaimDailyCheckIn(save) ||
    save.directives.some((d) => !d.claimed && d.progress >= d.target);

  const hasQuestAlert = save.completedQuestIds.some(
    (qid) => !save.claimedQuestIds.includes(qid)
  );

  const hasShopAlert =
    (save.dutyFreeShop?.requisitionOffers ?? []).some(
      (o) => !o.purchased && o.discounted && save.mintMarks >= o.priceMarks
    );

  const today = new Date().toISOString().slice(0, 10);
  const hasRegistryAlert = save.fellowEnvoys.some((e) => e.lastPostcardSentDate !== today);

  const hasMileageAlert = MILEAGE_TIERS.some(
    (t) => save.mileageXp >= t.xpRequired && !save.claimedMileageTiers.includes(t.tier)
  );
  const claimedSet = new Set(save.compendium?.claimedIds ?? []);
  const compPairs: Array<['enemies' | 'seals' | 'traits' | 'reactions', string]> = [
    ['enemies', 'enemy'],
    ['seals', 'seal'],
    ['traits', 'trait'],
    ['reactions', 'reaction'],
  ];
  const hasCompendiumAlert = compPairs.some(([cat, prefix]) =>
    (save.compendium?.[cat] ?? []).some((id) => !claimedSet.has(`${prefix}:${id}`))
  );
  const hasArchiveAlert = hasMileageAlert || hasCompendiumAlert;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const layer = uvLayerRef.current;
    if (!layer) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / Math.max(1, rect.width)) * 100);
    const y = Math.round(((e.clientY - rect.top) / Math.max(1, rect.height)) * 100);
    layer.style.setProperty('--uv-x', `${x}%`);
    layer.style.setProperty('--uv-y', `${y}%`);
    layer.style.opacity = '0.13';
  };

  const handleMouseLeave = () => {
    const layer = uvLayerRef.current;
    if (!layer) return;
    layer.style.opacity = '0';
  };

  return (
    <div className="min-h-screen w-full desk-surface flex flex-col items-center justify-start px-2.5 sm:px-6 py-3 sm:py-6 overflow-x-clip">
      {/* Top Desk Control Strip */}
      <div className="w-full max-w-[1160px] space-y-2 mb-2.5">
        <div className="flex items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              data-testid="close-passport-cover-btn"
              onClick={() => onClosePassport()}
              className="shrink-0 flex items-center gap-1 px-2 sm:px-3 py-1.5 min-h-[38px] rounded-lg bg-[#1A2130]/92 border border-[#C8A24A]/40 text-[#E2C275] hover:bg-[#253047] font-mono-tabular text-[10px] sm:text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">VISABOUND</span>
              <span>Cover</span>
            </button>

            {/* Desktop Currency Telemetry */}
            <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#1A2130]/88 border border-[#C8A24A]/20 font-mono-tabular text-[11px]">
              <span className="text-[#E2C275] font-bold">{save.mintMarks} MARKS</span>
              <span className="text-white/25">·</span>
              <span className="text-sky-300 font-bold flex items-center gap-1">
                <Droplets className="w-3 h-3" />
                {save.auditInk} INK
              </span>
              <span className="text-white/25">·</span>
              <span className="text-cyan-300 font-bold">✦ {save.foilShards ?? 0} SHARDS</span>
              <span className="text-white/25">·</span>
              <span className="text-emerald-300 font-bold">{save.fieldManuals} MANUALS</span>
            </div>

            {/* Mobile Collapsible Currency Chip */}
            <button
              type="button"
              onClick={() => setMobileCurrencyOpen((o) => !o)}
              className="shrink-0 flex md:hidden items-center gap-1 px-2 py-1.5 min-h-[38px] rounded-lg bg-[#1A2130]/92 border border-[#C8A24A]/35 font-mono-tabular text-[10px] font-bold text-[#E2C275] cursor-pointer whitespace-nowrap"
            >
              <span>{save.mintMarks}M</span>
              <span className="text-sky-300">{save.auditInk}I</span>
              <span className="text-cyan-300">✦{save.foilShards ?? 0}</span>
              {mobileCurrencyOpen ? (
                <ChevronUp className="w-3 h-3 shrink-0" />
              ) : (
                <ChevronDown className="w-3 h-3 shrink-0" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {onOpenAuth && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  if (authUser) {
                    onOpenSettings();
                  } else {
                    onOpenAuth('signin');
                  }
                }}
                data-testid="booklet-auth-btn"
                aria-label={authUser ? `Account ${authUser.username}` : 'Sign In or Sign Up'}
                className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 min-h-[38px] rounded-lg bg-[#1A2130]/92 border border-[#C8A24A]/60 text-[#F6E6BC] hover:bg-[#253047] font-mono-tabular text-[10px] sm:text-[11px] font-bold tracking-wider transition-colors cursor-pointer whitespace-nowrap"
              >
                {authUser ? (
                  <>
                    {authMode === 'cloud' ? (
                      <Cloud className="w-3.5 h-3.5 text-[#7DD3A8] shrink-0" />
                    ) : (
                      <HardDrive className="w-3.5 h-3.5 text-[#E2C275] shrink-0" />
                    )}
                    <span className="max-w-[92px] sm:max-w-[130px] truncate">
                      @{authUser.username}
                    </span>
                    <span className="hidden lg:inline text-[#A7E6C5] text-[10px]">
                      · {syncStatus === 'syncing' ? 'Syncing' : 'Synced'}
                    </span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-3.5 h-3.5 text-[#E2C275] shrink-0" />
                    <span className="hidden min-[440px]:inline uppercase">Sign In</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundFx.playPageFlip();
                onOpenSynergyManual();
              }}
              data-testid="passport-synergy-manual-btn"
              aria-label="Synergy Manual"
              className="flex items-center gap-1 px-2 sm:px-3 py-1.5 min-h-[38px] rounded-lg bg-[#241B0F]/92 border border-[#E2C275]/65 text-[#FDE68A] hover:bg-[#332512] font-mono-tabular text-[10px] sm:text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookMarked className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Synergy Manual</span>
              <span className="hidden min-[410px]:inline md:hidden">Synergy</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onOpenHandbook();
              }}
              data-testid="passport-handbook-btn"
              aria-label="Quick Guide"
              className="flex items-center gap-1 px-2 sm:px-3 py-1.5 min-h-[38px] rounded-lg bg-[#1A2130]/92 border border-[#C8A24A]/40 text-[#E2C275] hover:bg-[#253047] font-mono-tabular text-[10px] sm:text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Field Guide</span>
              <span className="hidden min-[410px]:inline md:hidden">Guide</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onOpenSettings();
              }}
              data-testid="passport-settings-btn"
              aria-label="Settings"
              className="flex items-center gap-1 px-2 sm:px-3 py-1.5 min-h-[38px] rounded-lg bg-[#1A2130]/92 border border-[#C8A24A]/40 text-[#E2C275] hover:bg-[#253047] font-mono-tabular text-[10px] sm:text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </div>

        {/* Collapsible Mobile Currency Expansion Drawer */}
        {mobileCurrencyOpen && (
          <div className="flex md:hidden flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#1A2130]/95 border border-[#C8A24A]/35 font-mono-tabular text-[10.5px]">
            <span className="text-[#E2C275] font-bold">{save.mintMarks} MINT MARKS</span>
            <span className="text-sky-300 font-bold flex items-center gap-1">
              <Droplets className="w-3 h-3" />
              {save.auditInk} AUDIT INK
            </span>
            <span className="text-cyan-300 font-bold">✦ {save.foilShards ?? 0} SHARDS</span>
            <span className="text-emerald-300 font-bold">{save.fieldManuals} MANUALS</span>
            <span className="text-amber-300 font-bold">{save.vaultVouchers} VOUCHERS</span>
          </div>
        )}
      </div>

      {/* Archival Passport Tabs — Single-Row Horizontally Scrollable Pill Ribbon (≥44px Tap Targets) */}
      <div className="relative w-full max-w-[1160px] mb-1.5 sm:mb-0">
        {tabOverflow.left && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 sm:left-4 w-7 z-20 rounded-l-lg bg-gradient-to-r from-[#0F141E] via-[#0F141E]/75 to-transparent"
          />
        )}
        {tabOverflow.right && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 sm:right-4 w-7 z-20 rounded-r-lg bg-gradient-to-l from-[#0F141E] via-[#0F141E]/75 to-transparent"
          />
        )}
        <div
          ref={tabStripRef}
          onScroll={syncTabOverflow}
          className="w-full flex items-end gap-1.5 sm:gap-1 px-0 sm:px-4 overflow-x-auto no-scrollbar"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabButtonRefs.current[tab.id] = el;
                }}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                data-testid={`passport-tab-${tab.id}`}
                className={`relative shrink-0 flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2.5 min-h-[44px] sm:min-h-[38px] rounded-lg sm:rounded-b-none sm:rounded-t-lg font-mono-tabular text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#F5EFE2] text-[#1A2130] border-2 sm:border-b-0 border-[#C8A24A] shadow-[0_-4px_14px_rgba(0,0,0,0.25)] z-10'
                    : 'bg-[#1A2130] text-[#CBD5E1] hover:text-[#E2C275] border sm:border-b-0 border-[#C8A24A]/25'
                }`}
              >
                {tab.icon}
                <span className="hidden xl:inline">{tab.label}</span>
                <span className="xl:hidden whitespace-nowrap">{tab.shortLabel}</span>
                {tab.id === 'shop' && hasShopAlert && (
                  <span className="w-2 h-2 rounded-full bg-rose-400 ring-2 ring-[#1A2130] shrink-0" />
                )}
                {tab.id === 'daily' && hasDailyAlert && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 ring-2 ring-[#1A2130] shrink-0" />
                )}
                {tab.id === 'quests' && hasQuestAlert && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#1A2130] shrink-0" />
                )}
                {tab.id === 'registry' && hasRegistryAlert && (
                  <span className="w-2 h-2 rounded-full bg-sky-400 ring-2 ring-[#1A2130] shrink-0" />
                )}
                {tab.id === 'archive' && hasArchiveAlert && (
                  <span className="w-2 h-2 rounded-full bg-amber-300 ring-2 ring-[#1A2130] shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Open Two-Page Archival e-Passport Booklet with Fanned Edges & Sewn Linen Spine */}
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="relative w-full max-w-[1160px] lg:min-h-[600px] archival-paper passport-open-edges rounded-xl sm:rounded-tl-none border-2 border-[#C8B998] flex flex-col"
        data-testid="passport-open-booklet"
      >
        {/* Center Sewn Gold Linen Binding Thread + Top & Bottom Kettle Stitches (z-40 above turning leaf) */}
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute top-7 bottom-0 left-1/2 -translate-x-1/2 w-[3px] z-40 spine-stitch-thread opacity-80"
        />
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute top-10 left-1/2 -translate-x-1/2 w-3 h-[3px] rounded-full bg-[#9A742E]/85 z-40"
        />
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 w-3 h-[3px] rounded-full bg-[#9A742E]/85 z-40"
        />

        {/* Dedicated Archival Folio Header Strip (Zero Overlap With Spread Headings) */}
        <div
          data-testid="passport-folio-header"
          className="relative z-20 flex items-center justify-between px-4 sm:px-6 pt-2 pb-1.5 border-b border-[#D5C9B0]/70 font-mono-tabular text-[10px] tracking-[0.22em] text-[#6B5B3E]/85 font-bold select-none"
        >
          <span>PAGE {currentTabMeta.pages[0]}</span>
          <span className="hidden sm:inline text-[#6B5B3E]/75">
            ··· {save.playerSerialId} ··· <span className="hidden lg:inline text-[#7A6B4F]/80 ml-1">[ / ] FLIP</span>
          </span>
          <span>PAGE {currentTabMeta.pages[1]}</span>
        </div>

        {/* Subtle UV Security Fluorescence Cursor Sheen (Zero React re-renders via DOM ref!) */}
        <div
          ref={uvLayerRef}
          className="pointer-events-none absolute inset-0 z-10 rounded-xl transition-opacity duration-300"
          style={{
            opacity: 0,
            background:
              'radial-gradient(circle 190px at var(--uv-x, 50%) var(--uv-y, 50%), rgba(200, 162, 74, 0.24), rgba(56, 189, 248, 0.16) 45%, transparent 72%)',
            mixBlendMode: 'multiply',
          }}
        />

        {/* Spine-Hinged Page Flipping Spread Container */}
        <FlipLeafTransition
          ref={spreadFlipRef}
          pageKey={activeTab}
          direction={flipDirection}
          mode="spread"
          reducedMotion={save.settings.vfxIntensity === 'reduced'}
          className="relative z-10 flex-1 flex flex-col"
        >
          {activeTab === 'identity' && (
            <IdentitySpread
              save={save}
              onDepartRun={(mode, worldId) => onDepartRun(mode, worldId, null)}
              onSelectWorld={onSelectWorld}
              onSelectMode={onSelectMode}
              onSelectHazardTier={onSelectHazardTier}
              onJumpToTab={handleTabChange}
              onUpdateProfile={onUpdateProfile}
              onEquipPassportTrim={onEquipPassportTrim}
              onLoadItinerary={onLoadItinerary}
            />
          )}
          {activeTab === 'shop' && (
            <PassportShopSpread
              save={save}
              onBuySupply={onBuyDutyFreeSupply}
              onBuyRequisition={onBuyDutyFreeRequisition}
              onRestockRequisition={onRestockDutyFree}
              onBuyAtelier={onBuyDutyFreeAtelier}
              onCraftFoil={onCraftFoil}
            />
          )}
          {activeTab === 'quests' && (
            <QuestsPactsSpread
              save={save}
              onTogglePact={onTogglePact}
              onClaimQuest={onClaimQuest}
              onLaunchQuestTrial={(worldId, questId) =>
                onDepartRun('pact_trial', worldId, questId)
              }
            />
          )}
          {activeTab === 'stamps' && (
            <VisaStampsSpread save={save} onTogglePinStamp={onTogglePinStamp} />
          )}
          {activeTab === 'registry' && (
            <DiplomaticRegistrySpread
              save={save}
              onRegisterEnvoy={onRegisterEnvoy}
              onRemoveEnvoy={onRemoveEnvoy}
              onSelectEscort={onSelectEscort}
              onExchangeAllPostcards={onExchangeAllPostcards}
              onLaunchCalibrationDuel={onLaunchCalibrationDuel}
              onLaunchJointRaid={onLaunchJointRaid}
              onClaimRaidChest={onClaimRaidChest}
            />
          )}
          {activeTab === 'embassy' && (
            <EmbassySummonsSpread save={save} onSummon={onSummon} />
          )}
          {activeTab === 'roster' && (
            <RosterSpread
              save={save}
              onToggleSquadMember={onToggleSquadMember}
              onUseManual={onUseManual}
              onEquipSkill={onEquipSkill}
              onEquipCharter={onEquipCharter}
              onUpdateCosmetic={onUpdateCosmetic}
              onSetDescriptionMode={onSetDescriptionMode}
              onSaveItinerary={onSaveItinerary}
              onLoadItinerary={onLoadItinerary}
              onSetShowcaseCourier={(cid) => onUpdateProfile({ showcaseCourierId: cid })}
              onToggleFoil={onToggleFoil}
              onCraftFoil={(cid) => onCraftFoil(cid)}
              onSetFoilBioPhoto={onSetFoilBioPhoto}
            />
          )}
          {activeTab === 'reaudit' && (
            <ReAuditSpread
              save={save}
              onApplyStatAudit={onApplyStatAudit}
              onRerollTraits={onRerollTraits}
            />
          )}
          {activeTab === 'archive' && (
            <MileageArchiveSpread
              save={save}
              onClaimMileageTier={onClaimMileageTier}
              onEquipPassportTrim={onEquipPassportTrim}
              onClaimCompendiumEntry={onClaimCompendiumEntry}
            />
          )}
          {activeTab === 'daily' && (
            <DailyCheckpointSpread
              save={save}
              onClaimCheckIn={onClaimCheckIn}
              onClaimDirective={onClaimDirective}
              onLaunchDailyContract={() => onDepartRun('daily_contract', save.currentWorldId, null)}
            />
          )}
        </FlipLeafTransition>
      </div>
    </div>
  );
};
