import React from 'react';
import {
  BookMarked,
  BookOpen,
  Coins,
  Droplets,
  Flag,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { WORLD_MAP } from '../game/data';
import {
  AnomalyChoice,
  CourierBaseStats,
  DescriptionMode,
  FateDieRoll,
  PlayerSaveState,
  RunState,
  StatGrade,
  WardSealDef,
} from '../game/types';
import { soundFx } from '../utils/audio';
import { WorldCrestSvg } from './ArtAssets';
import { CombatArenaView } from './expedition/CombatArenaView';
import {
  AnomalyModal,
  CustomsEnvelopeModal,
  DraftScrambleModal,
  FinalAuditModal,
  RewardSealModal,
} from './expedition/ExpeditionModals';
import { SanctuaryModal } from './expedition/SanctuaryModal';
import { ShopModal } from './expedition/ShopModal';
import { ShrineModal } from './expedition/ShrineModal';
import { WardMapView } from './expedition/WardMapView';

interface ExpeditionViewProps {
  run: RunState;
  save: PlayerSaveState;
  onSelectNode: (nodeId: string) => void;
  onUseScoutFlare: () => void;
  onDismissTouchdown: () => void;
  onSelectCourier: (courierId: string) => void;
  onSelectEnemy: (enemyId: string) => void;
  onCombatAction: (actionType: 'basic' | 'tactical' | 'ultimate') => void;
  onRelayStrike: (courierId: string) => void;
  onDismissRelay: () => void;
  onBraceAndShift: (swapTargetCourierId?: string) => void;
  onEscortAssist?: () => void;
  onEscortSwap?: (downedCourierId: string) => void;
  onEndTurn?: () => void;
  onSkipEnemyTurn?: () => void;
  combatSpeed?: 1 | 2;
  onToggleCombatSpeed?: () => void;
  onDismissTurn1Coach: () => void;
  onUseConsumable: (index: number) => void;
  onPickDraftCourier: (courierId: string) => void;
  onSetDescriptionMode: (mode: DescriptionMode) => void;
  onChooseRewardSeal: (seal: WardSealDef) => void;
  onSkipRewardSeal: () => void;
  onChooseCustomsSeal: (seal: WardSealDef) => void;
  onBuyShopSeal: (index: number) => void;
  onBuyShopConsumable: (index: number) => void;
  onBuyShopScoutFlare: () => void;
  onRerollShop: () => void;
  onShopHeal: () => void;
  onShopRevive: () => void;
  onShopTraining: () => void;
  onShopCureStress: () => void;
  onSynthesizeSeals?: (indexA: number, indexB: number) => void;
  onLeaveShop: () => void;
  onSanctuaryRest: () => void;
  onSanctuaryRevive: () => void;
  onSanctuaryDrill: () => void;
  onShrineAudit: (
    courierId: string,
    proposedStats: CourierBaseStats | null,
    proposedGrade: StatGrade | null,
    payWith: 'scrip' | 'ink'
  ) => void;
  onShrineSoothe: () => void;
  onLeaveShrine: () => void;
  onChooseAnomaly: (choice: AnomalyChoice) => { summary: string; fateRoll?: FateDieRoll };
  onCompleteAnomaly: () => void;
  onAbandonRun: () => void;
  onReturnToPassport: () => void;
  onReboardSameWorld: () => void;
  onContinueEndless: () => void;
  onOpenHandbook: () => void;
  onOpenSynergyManual: () => void;
  onOpenSettings: () => void;
}

export const ExpeditionView: React.FC<ExpeditionViewProps> = ({
  run,
  save,
  onSelectNode,
  onUseScoutFlare,
  onDismissTouchdown,
  onSelectCourier,
  onSelectEnemy,
  onCombatAction,
  onRelayStrike,
  onDismissRelay,
  onBraceAndShift,
  onEscortAssist,
  onEscortSwap,
  onEndTurn,
  onSkipEnemyTurn,
  combatSpeed,
  onToggleCombatSpeed,
  onDismissTurn1Coach,
  onUseConsumable,
  onPickDraftCourier,
  onSetDescriptionMode,
  onChooseRewardSeal,
  onSkipRewardSeal,
  onChooseCustomsSeal,
  onBuyShopSeal,
  onBuyShopConsumable,
  onBuyShopScoutFlare,
  onRerollShop,
  onShopHeal,
  onShopRevive,
  onShopTraining,
  onShopCureStress,
  onSynthesizeSeals,
  onLeaveShop,
  onSanctuaryRest,
  onSanctuaryRevive,
  onSanctuaryDrill,
  onShrineAudit,
  onShrineSoothe,
  onLeaveShrine,
  onChooseAnomaly,
  onCompleteAnomaly,
  onAbandonRun,
  onReturnToPassport,
  onReboardSameWorld,
  onContinueEndless,
  onOpenHandbook,
  onOpenSynergyManual,
  onOpenSettings,
}) => {
  const world = WORLD_MAP[run.worldId] ?? WORLD_MAP['world-1'];
  const modeLabel = run.mode.replace('_', ' ').toUpperCase();

  return (
    <div className="min-h-screen w-full bg-[#090D16] flex flex-col">
      {/* Compact Full-Bleed Expedition Telemetry Strip */}
      <header className="w-full z-30 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-6 py-2 bg-[#0E1525]/95 border-b border-[#C8A24A]/45 backdrop-blur-sm shadow-lg">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-mono-tabular text-[11px] sm:text-xs">
          <span className="flex items-center gap-1.5 font-black text-[#E2C275] tracking-wider">
            <WorldCrestSvg worldId={run.worldId} className="w-5 h-5" />
            <span>
              {world.shortName.toUpperCase()} · W{run.ward}
            </span>
          </span>
          <span className="px-2 py-0.5 rounded bg-white/10 border border-white/15 text-[10px] font-bold text-[#F5EFE2]">
            {modeLabel}
          </span>
          {run.activePactIds.length > 0 && (
            <span className="px-2 py-0.5 rounded bg-red-950/80 border border-red-400/50 text-[10px] font-bold text-red-200">
              {run.activePactIds.length} PACT{run.activePactIds.length > 1 ? 'S' : ''}
            </span>
          )}
          <span className="flex items-center gap-1 text-amber-200 font-bold">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            {run.runScrip} SCRIP
          </span>
          <span className="flex items-center gap-1 text-emerald-200 font-bold">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            +{run.mintMarksEarned} MARKS
          </span>
          <span className="hidden sm:flex items-center gap-1 text-sky-200 font-bold">
            <Droplets className="w-3.5 h-3.5 text-sky-400" />
            +{run.inkEarned} INK
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              soundFx.playPageFlip();
              onOpenSynergyManual();
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#241B0F]/90 hover:bg-[#332512] border border-[#E2C275]/60 text-[#FDE68A] font-mono-tabular text-[10px] font-bold uppercase cursor-pointer"
          >
            <BookMarked className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Synergy</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onOpenHandbook();
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-[#C8A24A]/40 text-[#E2C275] font-mono-tabular text-[10px] font-bold uppercase cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Guide</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onOpenSettings();
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-[#C8A24A]/40 text-[#E2C275] font-mono-tabular text-[10px] font-bold uppercase cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Settings</span>
          </button>
          {run.status !== 'audit' && (
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onAbandonRun();
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-950/75 hover:bg-red-900/85 border border-red-400/40 text-red-200 font-mono-tabular text-[10px] font-bold uppercase cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>End Run</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Full-Viewport Active Stage */}
      <main className="flex-1 flex flex-col">
        {run.status === 'combat' && run.combat ? (
          <CombatArenaView
            combat={run.combat}
            run={run}
            save={save}
            onSelectCourier={onSelectCourier}
            onSelectEnemy={onSelectEnemy}
            onAction={onCombatAction}
            onRelayStrike={onRelayStrike}
            onDismissRelay={onDismissRelay}
            onBraceAndShift={onBraceAndShift}
            onEscortAssist={onEscortAssist}
            onEscortSwap={onEscortSwap}
            onEndTurn={onEndTurn}
            onSkipEnemyTurn={onSkipEnemyTurn}
            combatSpeed={combatSpeed}
            onToggleCombatSpeed={onToggleCombatSpeed}
            onOpenSynergyManual={onOpenSynergyManual}
            onOpenHandbook={onOpenHandbook}
            onDismissTurn1Coach={onDismissTurn1Coach}
            onUseConsumable={onUseConsumable}
            onSetDescriptionMode={onSetDescriptionMode}
          />
        ) : (
          <WardMapView
            run={run}
            save={save}
            onSelectNode={onSelectNode}
            onUseScoutFlare={onUseScoutFlare}
            onDismissTouchdown={onDismissTouchdown}
            onOpenSynergyManual={onOpenSynergyManual}
            onOpenHandbook={onOpenHandbook}
            isModalBlocked={run.status !== 'map'}
          />
        )}
      </main>

      {/* Expedition Overlays */}
      {run.status === 'draft' && (
        <DraftScrambleModal run={run} onPickCourier={onPickDraftCourier} />
      )}
      {run.status === 'reward' && (
        <RewardSealModal
          run={run}
          onChooseSeal={onChooseRewardSeal}
          onSkip={onSkipRewardSeal}
        />
      )}
      {run.status === 'customs' && (
        <CustomsEnvelopeModal run={run} onChooseSeal={onChooseCustomsSeal} />
      )}
      {run.status === 'shop' && (
        <ShopModal
          run={run}
          onBuySeal={onBuyShopSeal}
          onBuyConsumable={onBuyShopConsumable}
          onBuyScoutFlare={onBuyShopScoutFlare}
          onRerollShop={onRerollShop}
          onHealSquad={onShopHeal}
          onReviveDowned={onShopRevive}
          onBuyTraining={onShopTraining}
          onCureStress={onShopCureStress}
          onSynthesizeSeals={onSynthesizeSeals}
          onLeave={onLeaveShop}
        />
      )}
      {run.status === 'sanctuary' && (
        <SanctuaryModal
          run={run}
          onRest={onSanctuaryRest}
          onRevive={onSanctuaryRevive}
          onDrill={onSanctuaryDrill}
        />
      )}
      {run.status === 'shrine' && (
        <ShrineModal
          run={run}
          save={save}
          onApplyShrineAudit={onShrineAudit}
          onSootheStress={onShrineSoothe}
          onSynthesizeSeals={onSynthesizeSeals}
          onLeave={onLeaveShrine}
        />
      )}
      {run.status === 'anomaly' && (
        <AnomalyModal
          run={run}
          onChoose={onChooseAnomaly}
          onComplete={onCompleteAnomaly}
        />
      )}
      {run.status === 'audit' && (
        <FinalAuditModal
          run={run}
          save={save}
          onReturnToPassport={onReturnToPassport}
          onReboardSameWorld={onReboardSameWorld}
          onContinueEndless={onContinueEndless}
        />
      )}
    </div>
  );
};
