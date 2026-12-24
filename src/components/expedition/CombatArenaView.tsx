import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookMarked,
  Brain,
  Cog,
  Crosshair,
  Dice6,
  Droplets,
  FastForward,
  Flame,
  Handshake,
  Leaf,
  Lock,
  MessageSquareQuote,
  Package,
  Shield,
  ShieldAlert,
  SkipForward,
  Skull,
  Snowflake,
  Sparkles,
  Swords,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';
import {
  COURIER_MAP,
  ELITE_AFFIX_META,
  REACTION_MAP,
  WORLD_MAP,
  WORLD_RANK_HAZARDS,
} from '../../game/data';
import {
  formatDynamicAbilityDescription,
  previewCourierAction,
} from '../../game/engine';
import {
  ActionForecast,
  CombatCourier,
  CombatEnemy,
  CombatPopup,
  CombatState,
  CourierDef,
  DeliberationSpeed,
  DescriptionMode,
  EnemySkillDef,
  PlayerSaveState,
  RunState,
  WorldId,
} from '../../game/types';
import { soundFx } from '../../utils/audio';
import { WORLD_PHOTO_ATLAS } from '../../utils/worldArt';
import {
  ElementIcon,
  FateDieFaceSvg,
  WeaknessIcon,
  WorldCrestSvg,
} from '../ArtAssets';
import { ItemArtSvg } from '../ItemAssets';
import { CharacterSprite2D, EnemySprite2D, SpritePose } from '../Sprites2D';
import { CombatVfxOverlay } from './CombatVfxOverlay';

const EMPTY_POPUPS: CombatPopup[] = [];

interface CombatArenaViewProps {
  combat: CombatState;
  run: RunState;
  save: PlayerSaveState;
  onSelectCourier: (courierId: string) => void;
  onSelectEnemy: (enemyId: string) => void;
  onAction: (actionType: 'basic' | 'tactical' | 'ultimate') => void;
  onUseConsumable: (index: number) => void;
  onSetDescriptionMode: (mode: DescriptionMode) => void;
  onRelayStrike?: (courierId: string) => void;
  onDismissRelay?: () => void;
  onBraceAndShift?: (swapTargetCourierId?: string) => void;
  onEscortAssist?: () => void;
  onEscortSwap?: (downedCourierId: string) => void;
  onEndTurn?: () => void;
  onSkipEnemyTurn?: () => void;
  combatSpeed?: 1 | 2;
  onToggleCombatSpeed?: () => void;
  onOpenSynergyManual?: () => void;
  onOpenHandbook?: () => void;
  onDismissTurn1Coach?: () => void;
}

const SPEED_SCALE: Record<DeliberationSpeed, number> = {
  fast: 0.58,
  normal: 1.0,
  deliberate: 1.42,
};

interface WorldStageTheme {
  floorTop: string;
  floorBottom: string;
  tileFace: string;
  tileBorder: string;
  tileGlow: string;
  seamColor: string;
  ambientGlow: string;
  particleColor: string;
  stageSubtitle: string;
}

const WORLD_STAGE_THEMES: Record<WorldId, WorldStageTheme> = {
  'world-1': {
    floorTop: '#3A3229',
    floorBottom: '#1C1917',
    tileFace: 'rgba(214, 193, 152, 0.16)',
    tileBorder: 'rgba(226, 194, 117, 0.48)',
    tileGlow: 'rgba(226, 194, 117, 0.35)',
    seamColor: '#E2C275',
    ambientGlow: 'rgba(226, 194, 117, 0.22)',
    particleColor: '#FDE68A',
    stageSubtitle: 'OAKHAVEN SKY-BRIDGE CAUSEWAY',
  },
  'world-2': {
    floorTop: '#163B4D',
    floorBottom: '#0B1D29',
    tileFace: 'rgba(125, 211, 252, 0.15)',
    tileBorder: 'rgba(56, 189, 248, 0.48)',
    tileGlow: 'rgba(56, 189, 248, 0.38)',
    seamColor: '#7DD3FC',
    ambientGlow: 'rgba(56, 189, 248, 0.22)',
    particleColor: '#BAE6FD',
    stageSubtitle: 'AURELIA CORAL MARBLE PIER',
  },
  'world-3': {
    floorTop: '#3B1E1A',
    floorBottom: '#180B0A',
    tileFace: 'rgba(249, 115, 22, 0.16)',
    tileBorder: 'rgba(251, 146, 60, 0.52)',
    tileGlow: 'rgba(249, 115, 22, 0.42)',
    seamColor: '#FB923C',
    ambientGlow: 'rgba(234, 88, 12, 0.28)',
    particleColor: '#FDBA74',
    stageSubtitle: 'CINDERVAIL BASALT RIDGE',
  },
  'world-4': {
    floorTop: '#18372F',
    floorBottom: '#0A191A',
    tileFace: 'rgba(110, 231, 183, 0.14)',
    tileBorder: 'rgba(110, 231, 183, 0.50)',
    tileGlow: 'rgba(52, 211, 153, 0.38)',
    seamColor: '#6EE7B7',
    ambientGlow: 'rgba(52, 211, 153, 0.22)',
    particleColor: '#A7F3D0',
    stageSubtitle: 'SYLVANGLASS CRYSTAL GLADE',
  },
};

function getSkillBadgeColor(icon: EnemySkillDef['icon']): string {
  switch (icon) {
    case 'ultimate':
      return 'bg-[#3D1214]/95 border-[#E2C275] text-amber-100';
    case 'heavy':
      return 'bg-[#3B1519]/92 border-red-400/75 text-red-100';
    case 'aoe':
      return 'bg-[#3D1D0D]/92 border-orange-400/75 text-orange-100';
    case 'shield':
    case 'cleanse':
      return 'bg-[#12293D]/92 border-sky-400/70 text-sky-100';
    case 'debuff':
    case 'summon':
      return 'bg-[#2B173D]/92 border-purple-400/70 text-purple-100';
    default:
      return 'bg-[#1A2130]/95 border-[#C8A24A]/55 text-[#F5EFE2]';
  }
}

function getEnemySkillTags(sk: EnemySkillDef): string[] {
  const tags: string[] = [];
  if (sk.target === 'all_allies') tags.push('AoE');
  if (sk.shieldBreaker) tags.push('BRK');
  if (sk.appliesBurnToAlly) tags.push(`BRN+${sk.appliesBurnToAlly}`);
  if (sk.appliesFrostToAlly) tags.push('CHILL');
  if (sk.appliesBleedToAlly) tags.push(`BLD+${sk.appliesBleedToAlly}`);
  if (sk.appliesMarkToAlly) tags.push('MARK');
  if (sk.appliesStunToAlly) tags.push('STUN');
  if (sk.appliesStressToAlly) tags.push(`STR+${sk.appliesStressToAlly}`);
  if (sk.aetherDrain) tags.push('-1AE');
  if (sk.copiesBuffs) tags.push('COPY');
  if (sk.fleesIfUnstaggered) tags.push('FLEE');
  return tags.slice(0, 2);
}

/** Staggered Decelerating Overhead Enemy Skill Carousel with Tap-Popover Inspection */
const EnemyOverheadCarousel: React.FC<{
  enemy: CombatEnemy;
  enemyIndex: number;
  deliberationTick: number;
  speed: DeliberationSpeed;
  speedMult?: number;
  targetName?: string;
  inspected?: boolean;
  onToggleInspect?: (enemyId: string) => void;
}> = React.memo(({
  enemy,
  enemyIndex,
  deliberationTick,
  speed,
  speedMult = 1,
  targetName,
  inspected = false,
  onToggleInspect,
}) => {
  const [phase, setPhase] = useState<'spinning' | 'locked'>('locked');
  const [displaySkill, setDisplaySkill] = useState<EnemySkillDef>(enemy.plannedAction.skill);
  const lastSpunKeyRef = useRef<string>('');
  const latestPlannedRef = useRef<EnemySkillDef>(enemy.plannedAction.skill);
  const latestSkillsRef = useRef<EnemySkillDef[]>(enemy.skills);
  const latestIndexRef = useRef<number>(enemyIndex);

  latestPlannedRef.current = enemy.plannedAction.skill;
  latestSkillsRef.current = enemy.skills;
  latestIndexRef.current = enemyIndex;

  useEffect(() => {
    if (!enemy.alive || enemy.fled || enemy.staggeredTurns > 0) {
      setPhase('locked');
      setDisplaySkill(latestPlannedRef.current);
      return;
    }

    const spinKey = `${deliberationTick}:${enemy.instanceId}`;
    if (lastSpunKeyRef.current === spinKey) {
      setDisplaySkill(latestPlannedRef.current);
      setPhase('locked');
      return;
    }
    lastSpunKeyRef.current = spinKey;

    const idxSnapshot = latestIndexRef.current;
    const scale = SPEED_SCALE[speed] / Math.max(1, speedMult);
    const baseSteps = [110, 150, 210, 290, 380, 410];
    const staggerMs = idxSnapshot * Math.round(140 * scale);
    const pool =
      latestSkillsRef.current.length > 1
        ? latestSkillsRef.current
        : [latestPlannedRef.current];

    setPhase('spinning');
    const timers: number[] = [];
    let elapsed = staggerMs;

    baseSteps.forEach((stepDur, idx) => {
      const tId = window.setTimeout(() => {
        const candidate = pool[(idx + idxSnapshot + deliberationTick) % pool.length];
        setDisplaySkill(candidate);
        if (idxSnapshot === 0) {
          soundFx.playRouletteTick(0.92 + idx * 0.08);
        }
      }, elapsed);
      timers.push(tId);
      elapsed += Math.round(stepDur * scale);
    });

    const lockTimer = window.setTimeout(() => {
      setDisplaySkill(latestPlannedRef.current);
      setPhase('locked');
      if (idxSnapshot === 0) {
        soundFx.playLockIn();
      }
    }, elapsed);
    timers.push(lockTimer);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [
    deliberationTick,
    enemy.instanceId,
    enemy.staggeredTurns,
    enemy.alive,
    enemy.fled,
    speed,
    speedMult,
  ]);

  if (!enemy.alive || enemy.fled) return null;

  if (enemy.staggeredTurns > 0) {
    return (
      <div className="px-2 py-0.5 rounded-md bg-[#E2C275] text-[#1A2130] border border-[#FFF8E6] font-mono-tabular text-[10px] font-black uppercase tracking-wider text-center shadow-lg animate-roulette-lock whitespace-nowrap">
        ⚡ BREACH +35%
      </div>
    );
  }

  const isLocked = phase === 'locked';
  const tags = getEnemySkillTags(displaySkill);

  return (
    <div className="relative w-full max-w-[155px] sm:max-w-[185px]">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          soundFx.playClick();
          onToggleInspect?.(enemy.instanceId);
        }}
        data-testid={`enemy-skill-capsule-${enemy.instanceId}`}
        className={`w-full text-left px-2 py-1 rounded-lg border transition-all shadow-lg cursor-pointer ${
          isLocked
            ? `${getSkillBadgeColor(displaySkill.icon)} animate-roulette-lock`
            : 'bg-[#1A2130]/95 border-[#C8A24A]/65 text-[#E2C275]'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="font-mono-tabular text-[10px] font-black truncate">
            {isLocked ? displaySkill.name : `⟐ ${displaySkill.name}`}
          </span>
          {isLocked && enemy.plannedAction.value > 0 && (
            <span className="shrink-0 font-mono-tabular text-[10px] font-black px-1 py-[1px] rounded bg-black/45 text-amber-200">
              {displaySkill.damageMultiplier
                ? `${enemy.plannedAction.value}`
                : displaySkill.shieldMultiplier
                ? `+${enemy.plannedAction.value}S`
                : `+${enemy.plannedAction.value}H`}
            </span>
          )}
        </div>

        {isLocked ? (
          <div className="flex items-center justify-between gap-1 mt-0.5 font-mono-tabular text-[10px] opacity-90">
            <span className="truncate">
              {displaySkill.target === 'all_allies'
                ? '→ ALL'
                : targetName
                ? `→ ${targetName.split(' ')[0]}`
                : '→ SELF'}
            </span>
            {tags.length > 0 && (
              <span className="hidden sm:inline font-bold text-amber-200 truncate">
                {tags.join('·')}
              </span>
            )}
          </div>
        ) : (
          <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#E2C275]/85 mt-0.5 truncate">
            DELIBERATING...
          </div>
        )}
      </button>

      {/* Tap-to-Inspect Enemy Skill Popover */}
      {inspected && isLocked && (
        <div
          className="absolute left-1/2 -translate-x-1/2 top-full mt-1.5 z-50 w-52 sm:w-60 p-2.5 rounded-lg bg-[#0E1525]/98 border-2 border-[#E2C275] shadow-2xl text-left text-[#F5EFE2]"
          onClick={(e) => {
            e.stopPropagation();
            onToggleInspect?.(enemy.instanceId);
          }}
          data-testid="enemy-skill-popover"
        >
          <div className="flex items-center justify-between gap-1 border-b border-white/15 pb-1 mb-1">
            <span className="font-mono-tabular text-[10px] font-black uppercase text-[#E2C275] truncate">
              {displaySkill.name}
            </span>
            <X className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </div>
          <p className="text-[11px] text-slate-200 leading-snug">{displaySkill.description}</p>
          <div className="mt-1.5 flex flex-wrap gap-1 font-mono-tabular text-[10px] font-bold">
            <span className="px-1.5 py-0.5 rounded bg-black/50 text-amber-200">
              {displaySkill.target === 'all_allies'
                ? 'Target: Whole Squad'
                : targetName
                ? `Target: ${targetName}`
                : 'Target: Self'}
            </span>
            {tags.map((t) => (
              <span key={t} className="px-1.5 py-0.5 rounded bg-red-900/75 text-red-100">
                {t}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});

/** Memoized Allied Courier Standee Card — avoids re-rendering SVG standees on skill hover */
const CourierUnitCard = React.memo<{
  courier: CombatCourier;
  idx: number;
  isSelected: boolean;
  popups: CombatPopup[];
  pose: SpritePose;
  isMeleeDash: boolean;
  isCasting: boolean;
  isRecoiling: boolean;
  reducedVfx: boolean;
  stageTheme: WorldStageTheme;
  onSelectCourier: (courierId: string) => void;
}>(
  ({
    courier,
    idx,
    isSelected,
    popups,
    pose,
    isMeleeDash,
    isCasting,
    isRecoiling,
    reducedVfx,
    stageTheme,
    onSelectCourier,
  }) => {
    const hpPct = Math.round((courier.hp / Math.max(1, courier.maxHp)) * 100);
    const ready = courier.alive && !courier.actedThisTurn && courier.stunTurns === 0;

    return (
      <div className="relative flex flex-col items-center justify-end transition-all duration-300">
        {popups.map((p, pIdx) => (
          <span
            key={p.id}
            style={{ top: `${4 + pIdx * 20}px` }}
            className={`pointer-events-none absolute left-1/2 z-40 font-mono-tabular text-[10px] sm:text-xs font-black whitespace-nowrap px-2 py-0.5 rounded shadow-lg animate-float-damage ${
              p.tone === 'heal'
                ? 'bg-emerald-500 text-[#1A2130]'
                : p.tone === 'shield'
                ? 'bg-sky-500 text-white'
                : p.tone === 'stress'
                ? 'bg-purple-600 text-white'
                : p.tone === 'passive' || p.tone === 'aether'
                ? 'bg-[#E2C275] text-[#1A2130]'
                : 'bg-red-600 text-white'
            }`}
          >
            {p.text}
          </span>
        ))}

        <button
          type="button"
          disabled={!courier.alive}
          onClick={() => {
            soundFx.playClick();
            onSelectCourier(courier.courierId);
          }}
          className={`group relative w-full flex flex-col items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2C275] ${
            courier.alive ? 'cursor-pointer' : 'cursor-default'
          }`}
        >
          <div className="h-5 mb-0.5 flex items-center justify-center pointer-events-none">
            {courier.alive && isSelected && (
              <span
                aria-hidden="true"
                className="font-mono-tabular text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-[#E2C275] text-[#1A2130] shadow-md whitespace-nowrap"
              >
                ACTIVE
              </span>
            )}
          </div>

          <div
            data-unit-id={courier.courierId}
            className={`relative z-20 transition-transform duration-200 ${
              isMeleeDash
                ? 'animate-melee-dash-right z-30'
                : isRecoiling
                ? 'animate-hit-recoil'
                : courier.alive && !reducedVfx
                ? 'animate-sprite-breathe'
                : ''
            }`}
            style={{
              animationDelay: !isMeleeDash && !isRecoiling ? `${idx * 0.35}s` : undefined,
            }}
          >
            {isCasting && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 bottom-1 -translate-x-1/2 w-24 h-8 rounded-full border-2 border-[#E2C275] bg-[#E2C275]/20 shadow-[0_0_24px_rgba(226,194,117,0.85)] animate-ping"
              />
            )}

            <CharacterSprite2D
              courierId={courier.courierId}
              element={courier.element}
              pose={pose}
              facing="right"
              showShadow={true}
              isFoil={Boolean(courier.isFoil)}
              className={`w-14 h-16 sm:w-28 sm:h-32 md:w-32 md:h-36 transition-transform duration-200 ${
                isSelected ? 'scale-[1.06]' : 'group-hover:scale-[1.04]'
              }`}
            />
          </div>

          <div
            aria-hidden="true"
            className="relative -mt-4 w-[88%] max-w-[138px] h-7 sm:h-8 rounded-[50%] border-2 transition-all duration-200 flex items-center justify-center"
            style={{
              background: isSelected
                ? 'radial-gradient(ellipse at center, rgba(226,194,117,0.42) 0%, rgba(226,194,117,0.09) 72%)'
                : ready
                ? 'radial-gradient(ellipse at center, rgba(52,211,153,0.24) 0%, rgba(16,24,38,0.2) 72%)'
                : `radial-gradient(ellipse at center, ${stageTheme.tileFace} 0%, rgba(10,14,22,0.25) 75%)`,
              borderColor: isSelected
                ? '#FDE047'
                : ready
                ? 'rgba(52, 211, 153, 0.65)'
                : stageTheme.tileBorder,
              boxShadow: isSelected
                ? '0 0 26px rgba(253, 224, 71, 0.68), inset 0 0 14px rgba(253,224,71,0.4)'
                : '0 6px 14px rgba(0,0,0,0.45)',
            }}
          >
            <span className="font-mono-tabular text-[10px] font-black uppercase tracking-wider text-[#F5EFE2]/90 mt-0.5 whitespace-nowrap">
              <span className="sm:hidden">
                {courier.rank === 0 ? 'R1' : courier.rank === 1 ? 'R2' : 'R3'}
              </span>
              <span className="hidden sm:inline">
                {courier.rank === 0 ? 'R1 FRONT' : courier.rank === 1 ? 'R2 MID' : 'R3 BACK'}
              </span>
            </span>
          </div>

          <div
            className={`mt-1.5 w-full max-w-[152px] px-2 py-1.5 rounded-lg backdrop-blur-[2px] border transition-all ${
              !courier.alive
                ? 'bg-[#1D1014]/75 border-red-900/50 opacity-60'
                : isSelected
                ? 'bg-[#111927]/92 border-[#E2C275] shadow-[0_6px_18px_rgba(0,0,0,0.65)]'
                : 'bg-[#0F1623]/82 border-white/15 group-hover:border-[#E2C275]/60'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1 min-w-0">
                <ElementIcon element={courier.element} className="w-3 h-3 shrink-0" />
                <span className="text-[10.5px] sm:text-[11px] font-bold text-[#F5EFE2] truncate">
                  {courier.name.split(' ')[0]}
                </span>
              </div>
              <span
                className={`font-mono-tabular text-[10px] font-black shrink-0 ${
                  !courier.alive
                    ? 'text-red-400'
                    : courier.stunTurns > 0
                    ? 'text-amber-300'
                    : ready
                    ? 'text-emerald-300'
                    : 'text-slate-400'
                }`}
              >
                {!courier.alive ? 'KO' : courier.stunTurns > 0 ? 'STN' : ready ? '●' : '✓'}
              </span>
            </div>

            <div className="mt-1">
              <div className="flex justify-between items-center gap-0.5 font-mono-tabular text-[10px]">
                <span className="text-emerald-200 font-bold shrink-0">
                  {courier.hp}
                  <span className="hidden sm:inline">/{courier.maxHp}</span>
                </span>
                {courier.shield > 0 && (
                  <span className="text-sky-300 font-bold shrink-0">+{courier.shield}S</span>
                )}
              </div>
              <div className="h-1.5 rounded-full bg-black/65 overflow-hidden mt-0.5">
                <div
                  className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-300"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1 sm:gap-1.5 mt-1">
              <div className="min-w-0">
                <div className="flex justify-between items-center font-mono-tabular text-[10px] text-amber-200 leading-tight">
                  <span className="hidden sm:inline">ULT</span>
                  <span className="truncate">{courier.ultGauge}%</span>
                </div>
                <div className="h-1 rounded-full bg-black/65 overflow-hidden mt-0.5">
                  <div
                    className={`h-full ${
                      courier.ultGauge >= 100
                        ? 'bg-[#FFF0B3] animate-pulse'
                        : 'bg-[#C8A24A]'
                    }`}
                    style={{ width: `${courier.ultGauge}%` }}
                  />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex justify-end sm:justify-between items-center gap-0.5 font-mono-tabular text-[10px] text-purple-200 leading-tight">
                  <Brain className="w-2.5 h-2.5 shrink-0" />
                  <span>{courier.auditStress}</span>
                </div>
                <div className="h-1 rounded-full bg-black/65 overflow-hidden mt-0.5">
                  <div
                    className={`h-full ${
                      courier.auditStress >= 75 ? 'bg-red-500' : 'bg-purple-400'
                    }`}
                    style={{ width: `${courier.auditStress}%` }}
                  />
                </div>
              </div>
            </div>

            {(courier.stressState !== 'steady' ||
              courier.bracedTurns > 0 ||
              courier.counterTurns > 0 ||
              courier.tauntTurns > 0 ||
              courier.turretCharges > 0 ||
              courier.burnStacks > 0 ||
              courier.frostTurns > 0 ||
              courier.bleedStacks > 0 ||
              courier.markedTurns > 0) && (
              <div className="flex flex-wrap gap-0.5 mt-1">
                {courier.bracedTurns > 0 && (
                  <span className="px-1 rounded bg-sky-700 text-white font-mono-tabular text-[10px] font-black leading-tight">
                    BRACED
                  </span>
                )}
                {courier.counterTurns > 0 && (
                  <span className="px-1 rounded bg-indigo-700 text-white font-mono-tabular text-[10px] font-black leading-tight">
                    PARRY
                  </span>
                )}
                {courier.stressState === 'virtuous' && (
                  <span className="px-1 rounded bg-[#E2C275] text-[#1A2130] font-mono-tabular text-[10px] font-black leading-tight">
                    VIRT
                  </span>
                )}
                {courier.stressState === 'sanctioned' && (
                  <span className="px-1 rounded bg-red-900 text-red-100 font-mono-tabular text-[10px] font-black leading-tight">
                    SANC
                  </span>
                )}
                {courier.tauntTurns > 0 && (
                  <span className="px-1 rounded bg-sky-900 text-sky-100 font-mono-tabular text-[10px] font-bold leading-tight">
                    TNT {courier.tauntTurns}
                  </span>
                )}
                {courier.turretCharges > 0 && (
                  <span className="px-1 rounded bg-amber-950 text-amber-200 font-mono-tabular text-[10px] font-bold leading-tight inline-flex items-center gap-0.5">
                    <Cog className="w-2.5 h-2.5" />
                    {courier.turretCharges}
                  </span>
                )}
                {courier.burnStacks > 0 && (
                  <span className="px-1 rounded bg-orange-950 text-orange-200 font-mono-tabular text-[10px] font-bold leading-tight inline-flex items-center gap-0.5">
                    <Flame className="w-2.5 h-2.5" />
                    {courier.burnStacks}
                  </span>
                )}
                {courier.frostTurns > 0 && (
                  <span className="px-1 rounded bg-sky-950 text-sky-200 font-mono-tabular text-[10px] font-bold leading-tight inline-flex items-center gap-0.5">
                    <Snowflake className="w-2.5 h-2.5" />
                    {courier.frostTurns}
                  </span>
                )}
                {courier.bleedStacks > 0 && (
                  <span className="px-1 rounded bg-rose-950 text-rose-200 font-mono-tabular text-[10px] font-bold leading-tight inline-flex items-center gap-0.5">
                    <Droplets className="w-2.5 h-2.5" />
                    {courier.bleedStacks}
                  </span>
                )}
                {courier.markedTurns > 0 && (
                  <span className="px-1 rounded bg-red-950 text-red-200 font-mono-tabular text-[10px] font-bold leading-tight">
                    MARK
                  </span>
                )}
              </div>
            )}
          </div>
        </button>
      </div>
    );
  }
);

/** Memoized Hostile Enemy Standee Card — skips re-render on non-targeted enemies during skill hover */
const EnemyUnitCard = React.memo<{
  enemy: CombatEnemy;
  idx: number;
  isSelected: boolean;
  popups: CombatPopup[];
  deliberationTick: number;
  deliberationSpeed: DeliberationSpeed;
  effectiveSpeed: 1 | 2;
  targetCourierName?: string;
  inspected: boolean;
  pose: SpritePose;
  isMeleeDash: boolean;
  isCasting: boolean;
  isRecoiling: boolean;
  isOnHazardRank: boolean;
  worldHazard: (typeof WORLD_RANK_HAZARDS)[WorldId] | undefined;
  forecastForThisEnemy: ActionForecast | null;
  reducedVfx: boolean;
  stageTheme: WorldStageTheme;
  onSelectEnemy: (enemyId: string) => void;
  onToggleInspect: (enemyId: string) => void;
}>(
  ({
    enemy,
    idx,
    isSelected,
    popups,
    deliberationTick,
    deliberationSpeed,
    effectiveSpeed,
    targetCourierName,
    inspected,
    pose,
    isMeleeDash,
    isCasting,
    isRecoiling,
    isOnHazardRank,
    worldHazard,
    forecastForThisEnemy,
    reducedVfx,
    stageTheme,
    onSelectEnemy,
    onToggleInspect,
  }) => {
    const hpPct = Math.round((enemy.hp / Math.max(1, enemy.maxHp)) * 100);
    const isBoss = enemy.isBoss;
    const isPhase2 = isBoss && enemy.phase === 2;
    const forecastDmgPct = forecastForThisEnemy
      ? Math.min(
          hpPct,
          Math.round((forecastForThisEnemy.maxDmg / Math.max(1, enemy.maxHp)) * 100)
        )
      : 0;
    const remainingAfterForecastPct = Math.max(0, hpPct - forecastDmgPct);

    return (
      <div
        className="relative flex flex-col items-center justify-end transition-all duration-300"
        data-testid={`enemy-unit-card-${enemy.instanceId}`}
      >
        {/* Overhead Enemy Skill Carousel */}
        <div className="mb-1.5 sm:mb-2 w-full flex justify-center">
          <EnemyOverheadCarousel
            enemy={enemy}
            enemyIndex={idx}
            deliberationTick={deliberationTick}
            speed={deliberationSpeed}
            speedMult={effectiveSpeed}
            targetName={targetCourierName}
            inspected={inspected}
            onToggleInspect={onToggleInspect}
          />
        </div>

        {/* Elite Affix Badges */}
        {enemy.alive && enemy.affixes && enemy.affixes.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1 mb-1">
            {enemy.affixes.map((affix) => {
              const meta = ELITE_AFFIX_META[affix];
              return (
                <span
                  key={affix}
                  title={`${meta.label}: ${meta.shortDesc}`}
                  className="px-1.5 py-0.5 rounded bg-[#2B1218]/92 border border-amber-400/65 font-mono-tabular text-[10px] font-black uppercase tracking-wider text-amber-200 shadow-sm"
                >
                  ✦ {meta.label}
                </span>
              );
            })}
          </div>
        )}

        {/* Floating Popups */}
        {popups.map((p, pIdx) => (
          <span
            key={p.id}
            style={{ top: `${36 + pIdx * 20}px` }}
            className={`pointer-events-none absolute left-1/2 z-40 font-mono-tabular text-[10px] sm:text-xs font-black whitespace-nowrap px-2 py-0.5 rounded shadow-lg animate-float-damage ${
              p.tone === 'crit'
                ? 'bg-amber-400 text-[#1A2130]'
                : p.tone === 'stagger'
                ? 'bg-yellow-300 text-[#1A2130]'
                : p.tone === 'thermal'
                ? 'bg-orange-500 text-white'
                : p.tone === 'burn' || p.tone === 'bleed'
                ? 'bg-red-700 text-amber-100'
                : p.tone === 'shield'
                ? 'bg-sky-600 text-white'
                : 'bg-red-600 text-white'
            }`}
          >
            {p.text}
          </span>
        ))}

        <button
          type="button"
          disabled={!enemy.alive}
          onClick={() => {
            soundFx.playClick();
            onSelectEnemy(enemy.instanceId);
          }}
          className={`group relative w-full flex flex-col items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2C275] ${
            enemy.alive ? 'cursor-pointer' : 'cursor-default'
          }`}
        >
          <div className="h-5 mb-0.5 flex items-center justify-center pointer-events-none">
            {isSelected && enemy.alive && (
              <span
                aria-hidden="true"
                className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-600 text-white border border-amber-200 font-mono-tabular text-[10px] font-black uppercase shadow-lg whitespace-nowrap"
              >
                <Crosshair className="w-3 h-3" />
                <span>TARGET</span>
              </span>
            )}
          </div>

          <div
            data-unit-id={enemy.instanceId}
            className={`relative z-20 transition-transform duration-200 ${
              isMeleeDash
                ? 'animate-melee-dash-left z-30'
                : isRecoiling
                ? 'animate-hit-recoil-right'
                : enemy.alive && !reducedVfx
                ? 'animate-sprite-breathe'
                : ''
            }`}
            style={{
              animationDelay: !isMeleeDash && !isRecoiling ? `${(idx + 2) * 0.35}s` : undefined,
            }}
          >
            {isCasting && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 bottom-1 -translate-x-1/2 w-24 h-8 rounded-full border-2 border-red-400 bg-red-500/25 shadow-[0_0_24px_rgba(248,113,113,0.85)] animate-ping"
              />
            )}

            <EnemySprite2D
              artVariant={enemy.artVariant}
              isBoss={isBoss}
              isElite={Boolean(enemy.affixes && enemy.affixes.length > 0)}
              phase={enemy.phase}
              pose={pose}
              showShadow={true}
              className={`transition-transform duration-200 ${
                isBoss
                  ? 'w-20 h-24 sm:w-40 sm:h-44 md:w-44 md:h-48'
                  : 'w-14 h-16 sm:w-28 sm:h-32 md:w-32 md:h-36'
              } ${isSelected ? 'scale-[1.06]' : 'group-hover:scale-[1.04]'}`}
            />
          </div>

          {/* 3D Perspective Enemy Rank Ground Tile */}
          <div
            aria-hidden="true"
            className={`relative -mt-4 w-[88%] max-w-[144px] h-7 sm:h-8 rounded-[50%] border-2 transition-all duration-200 flex items-center justify-center ${
              isOnHazardRank && worldHazard ? 'ring-2 ring-offset-1 ring-offset-transparent' : ''
            }`}
            style={{
              background:
                isOnHazardRank && worldHazard
                  ? `radial-gradient(ellipse at center, ${worldHazard.accentHex}66 0%, rgba(16,12,12,0.38) 74%)`
                  : isPhase2
                  ? 'radial-gradient(ellipse at center, rgba(239,68,68,0.45) 0%, rgba(234,88,12,0.12) 74%)'
                  : enemy.staggeredTurns > 0
                  ? 'radial-gradient(ellipse at center, rgba(250,204,21,0.38) 0%, rgba(250,204,21,0.08) 74%)'
                  : isSelected
                  ? 'radial-gradient(ellipse at center, rgba(239,68,68,0.34) 0%, rgba(239,68,68,0.08) 74%)'
                  : `radial-gradient(ellipse at center, ${stageTheme.tileFace} 0%, rgba(10,14,22,0.25) 75%)`,
              borderColor:
                isOnHazardRank && worldHazard
                  ? worldHazard.accentHex
                  : enemy.staggeredTurns > 0
                  ? '#FDE047'
                  : isSelected
                  ? '#F87171'
                  : isBoss
                  ? '#E2C275'
                  : stageTheme.tileBorder,
              boxShadow:
                isOnHazardRank && worldHazard
                  ? `0 0 26px ${worldHazard.accentHex}AA, inset 0 0 12px ${worldHazard.accentHex}55`
                  : isSelected
                  ? '0 0 22px rgba(248, 113, 113, 0.55)'
                  : '0 6px 14px rgba(0,0,0,0.45)',
            }}
          >
            <span className="font-mono-tabular text-[10px] font-black uppercase tracking-wider text-red-100/95 mt-0.5 whitespace-nowrap">
              {isOnHazardRank && worldHazard
                ? `⚡ R${enemy.rank + 1} HAZ`
                : enemy.rank === 0
                ? 'R1 FRONT'
                : enemy.rank === 1
                ? 'R2 MID'
                : `R${enemy.rank + 1} BACK`}
            </span>
          </div>

          {/* Compact Floating Enemy Tactical Plate (with zero-reflow absolute Live Attack Forecast Pill anchored cleanly below) */}
          <div
            className={`relative z-30 mt-1.5 w-full max-w-[158px] px-2 py-1.5 rounded-lg backdrop-blur-[2px] border transition-all ${
              !enemy.alive
                ? 'bg-slate-950/60 border-slate-800 opacity-40'
                : enemy.staggeredTurns > 0
                ? 'bg-[#2E220F]/92 border-[#E2C275] shadow-[0_6px_18px_rgba(226,194,117,0.3)]'
                : isSelected
                ? 'bg-[#24131B]/92 border-red-400 shadow-[0_6px_18px_rgba(0,0,0,0.7)]'
                : 'bg-[#14141F]/85 border-white/15 group-hover:border-red-400/60'
            }`}
          >
            {/* ZERO-BOUNCE ABSOLUTE LIVE PRE-ATTACK FORECAST PILL (below plate — zero sprite overlap!) */}
            {forecastForThisEnemy && (
              <div
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[calc(100%+5px)] z-50 w-max max-w-[236px] flex flex-wrap items-center justify-center gap-1 px-2 py-1 rounded-md bg-[#0E1525]/96 border border-[#FDE047] shadow-[0_8px_24px_rgba(0,0,0,0.85)]"
                data-testid="live-attack-forecast"
              >
                <span className="font-mono-tabular text-[10px] font-black text-[#FDE047]">
                  -{forecastForThisEnemy.minDmg}–{forecastForThisEnemy.maxDmg}
                </span>
                {forecastForThisEnemy.advantage === 'strong' && (
                  <span className="px-1 rounded bg-emerald-500 text-[#0E1525] font-mono-tabular text-[10px] font-black">
                    STRONG +25%
                  </span>
                )}
                {forecastForThisEnemy.advantage === 'resist' && (
                  <span className="px-1 rounded bg-slate-600 text-slate-100 font-mono-tabular text-[10px] font-black">
                    RESIST -20%
                  </span>
                )}
                {forecastForThisEnemy.advantage === 'boss_catalyst' && (
                  <span className="px-1 rounded bg-yellow-400 text-[#0E1525] font-mono-tabular text-[10px] font-black">
                    BOSS +15%
                  </span>
                )}
                {forecastForThisEnemy.predictedReaction && (
                  <span className="px-1 rounded bg-orange-500 text-white font-mono-tabular text-[10px] font-black uppercase">
                    {REACTION_MAP[forecastForThisEnemy.predictedReaction]?.name.split(' ')[0]}
                  </span>
                )}
                {forecastForThisEnemy.collisionTriggered && (
                  <span className="px-1 rounded bg-amber-300 text-[#0E1525] font-mono-tabular text-[10px] font-black">
                    COLLIDE
                  </span>
                )}
                {forecastForThisEnemy.hazardTriggered && (
                  <span className="px-1 rounded bg-red-600 text-white font-mono-tabular text-[10px] font-black">
                    HAZARD
                  </span>
                )}
                {forecastForThisEnemy.triggersEnemyRiposte && (
                  <span
                    data-testid="forecast-riposte-warning"
                    className="px-1 rounded bg-rose-700 text-rose-50 border border-rose-300/70 font-mono-tabular text-[10px] font-black"
                  >
                    ⚠ RIPOSTE (-{forecastForThisEnemy.estimatedRiposteDmg ?? 0})
                  </span>
                )}
                {forecastForThisEnemy.bypassesEnemyRiposte && (
                  <span
                    data-testid="forecast-riposte-bypass"
                    className="px-1 rounded bg-emerald-700 text-emerald-50 font-mono-tabular text-[10px] font-black"
                  >
                    ✓ BYPASSES
                  </span>
                )}
                {forecastForThisEnemy.isLethal && (
                  <span className="inline-flex items-center gap-0.5 px-1 rounded bg-red-600 text-white font-mono-tabular text-[10px] font-black">
                    <Skull className="w-2.5 h-2.5" /> KO
                  </span>
                )}
              </div>
            )}

            <div className="flex items-center justify-center gap-1">
              <ElementIcon element={enemy.element} className="w-3 h-3 shrink-0" />
              <span className="text-[10.5px] sm:text-[11px] font-bold text-[#F5EFE2] truncate">
                {enemy.name}
                {enemy.phase === 2 ? ' · II' : ''}
              </span>
            </div>

            <div className="mt-1">
              <div className="flex justify-between font-mono-tabular text-[10px]">
                <span className="text-red-200 font-bold">
                  {enemy.hp}/{enemy.maxHp}
                </span>
                {enemy.shield > 0 && (
                  <span className="text-sky-300 font-bold">+{enemy.shield}S</span>
                )}
              </div>
              <div className="relative h-1.5 rounded-full bg-black/65 overflow-hidden mt-0.5">
                <div
                  className="h-full bg-gradient-to-r from-red-600 to-rose-400 transition-all duration-300"
                  style={{ width: `${hpPct}%` }}
                />
                {forecastDmgPct > 0 && (
                  <div
                    className="absolute top-0 bottom-0 bg-[#FDE047] animate-pulse"
                    style={{
                      left: `${remainingAfterForecastPct}%`,
                      width: `${forecastDmgPct}%`,
                    }}
                  />
                )}
              </div>
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-1">
              <div className="flex items-center gap-0.5" title="Clearance Guard Pips">
                <ShieldAlert className="w-3 h-3 text-[#E2C275] shrink-0" />
                <div className="flex gap-0.5">
                  {Array.from({ length: enemy.maxGuardPips }).map((_, pipIdx) => (
                    <span
                      key={pipIdx}
                      className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-[2px] border ${
                        pipIdx < enemy.guardPips
                          ? 'bg-[#E2C275] border-[#FFF8E6]'
                          : 'bg-slate-800 border-slate-600'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div
                className="flex items-center gap-0.5 px-1 py-0.5 rounded bg-black/50 border border-white/10"
                title={`Weaknesses: ${enemy.weaknesses.join(', ')}`}
              >
                {enemy.weaknesses.map((w) => (
                  <WeaknessIcon key={w} weakness={w} className="w-2.5 h-2.5" />
                ))}
              </div>
            </div>

            {(enemy.burnStacks > 0 ||
              enemy.frostTurns > 0 ||
              enemy.venomStacks > 0 ||
              enemy.rootTurns > 0 ||
              enemy.bleedStacks > 0 ||
              enemy.markedTurns > 0 ||
              enemy.weakTurns > 0 ||
              enemy.counterTurns > 0) && (
              <div className="flex flex-wrap gap-0.5 mt-1">
                {enemy.burnStacks > 0 && (
                  <span className="px-1 rounded bg-orange-950 font-mono-tabular text-[10px] font-bold text-orange-200 leading-tight inline-flex items-center gap-0.5">
                    <Flame className="w-2.5 h-2.5" />
                    {enemy.burnStacks}
                  </span>
                )}
                {enemy.frostTurns > 0 && (
                  <span className="px-1 rounded bg-sky-950 font-mono-tabular text-[10px] font-bold text-sky-200 leading-tight inline-flex items-center gap-0.5">
                    <Snowflake className="w-2.5 h-2.5" />
                    {enemy.frostTurns}
                  </span>
                )}
                {enemy.venomStacks > 0 && (
                  <span className="px-1 rounded bg-emerald-950 font-mono-tabular text-[10px] font-bold text-emerald-200 leading-tight inline-flex items-center gap-0.5">
                    <Leaf className="w-2.5 h-2.5" />
                    {enemy.venomStacks}
                  </span>
                )}
                {enemy.rootTurns > 0 && (
                  <span className="px-1 rounded bg-teal-900 font-mono-tabular text-[10px] font-bold text-teal-100 leading-tight inline-flex items-center gap-0.5">
                    <Lock className="w-2.5 h-2.5" />
                    ROOT
                  </span>
                )}
                {enemy.bleedStacks > 0 && (
                  <span className="px-1 rounded bg-rose-950 font-mono-tabular text-[10px] font-bold text-rose-200 leading-tight inline-flex items-center gap-0.5">
                    <Droplets className="w-2.5 h-2.5" />
                    {enemy.bleedStacks}
                  </span>
                )}
                {enemy.markedTurns > 0 && (
                  <span className="px-1 rounded bg-amber-950 font-mono-tabular text-[10px] font-bold text-amber-200 leading-tight">
                    MARK
                  </span>
                )}
                {enemy.weakTurns > 0 && (
                  <span className="px-1 rounded bg-purple-950 font-mono-tabular text-[10px] font-bold text-purple-200 leading-tight">
                    WEAK
                  </span>
                )}
                {enemy.counterTurns > 0 && (
                  <span className="px-1 rounded bg-rose-900 border border-rose-400/60 font-mono-tabular text-[10px] font-black text-rose-100 leading-tight">
                    RIPOSTE {enemy.counterTurns}t
                  </span>
                )}
              </div>
            )}
          </div>
        </button>
      </div>
    );
  }
);

interface UltCutInState {
  courier: CombatCourier;
  def: CourierDef;
  skillName: string;
}

type AttackChoreographyMode = 'melee' | 'cast';

export const CombatArenaView: React.FC<CombatArenaViewProps> = ({
  combat,
  run,
  save,
  onSelectCourier,
  onSelectEnemy,
  onAction,
  onUseConsumable,
  onSetDescriptionMode,
  onRelayStrike,
  onDismissRelay,
  onBraceAndShift,
  onEscortAssist,
  onEscortSwap,
  onEndTurn,
  onSkipEnemyTurn,
  combatSpeed,
  onToggleCombatSpeed,
  onOpenSynergyManual,
  onOpenHandbook,
  onDismissTurn1Coach,
}) => {
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const cutInTimerRef = useRef<number | null>(null);

  const [activePopups, setActivePopups] = useState<CombatPopup[]>([]);
  const [shaking, setShaking] = useState(false);
  const [ultCutIn, setUltCutIn] = useState<UltCutInState | null>(null);
  const [hoveredAction, setHoveredAction] = useState<'basic' | 'tactical' | 'ultimate' | null>(null);
  const [mobileArmedAction, setMobileArmedAction] = useState<
    'basic' | 'tactical' | 'ultimate' | null
  >(null);
  const [mobileBeltOpen, setMobileBeltOpen] = useState(false);
  const [inspectedEnemyId, setInspectedEnemyId] = useState<string | null>(null);
  const [braceMenuOpen, setBraceMenuOpen] = useState(false);
  const [braceSwapIdx, setBraceSwapIdx] = useState<number | null>(null);
  const [localCoachDismissed, setLocalCoachDismissed] = useState(false);
  const [localSpeed, setLocalSpeed] = useState<1 | 2>(1);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [photoLoaded, setPhotoLoaded] = useState(false);
  const [actingUnit, setActingUnit] = useState<{
    id: string;
    side: 'ally' | 'enemy';
    mode: AttackChoreographyMode;
  } | null>(null);
  const [recoilingUnitIds, setRecoilingUnitIds] = useState<string[]>([]);

  const effectiveSpeed = combatSpeed ?? localSpeed;
  const isEnemyPhase =
    combat.phase === 'enemy_pending' || combat.phase === 'enemy_resolving' || combat.phase === 'enemy';

  const handleSpeedToggle = () => {
    soundFx.playClick();
    if (onToggleCombatSpeed) {
      onToggleCombatSpeed();
    } else {
      setLocalSpeed((s) => (s === 1 ? 2 : 1));
    }
  };

  const handleToggleInspectEnemy = useCallback((enemyId: string) => {
    setInspectedEnemyId((cur) => (cur === enemyId ? null : enemyId));
  }, []);

  const worldId: WorldId = combat.worldId ?? run.worldId ?? 'world-1';
  const worldDef = WORLD_MAP[worldId] ?? WORLD_MAP['world-1'];
  const stageTheme = WORLD_STAGE_THEMES[worldId];
  const worldHazard = WORLD_RANK_HAZARDS[worldId];
  const photoAtlas = WORLD_PHOTO_ATLAS[worldId] ?? WORLD_PHOTO_ATLAS['world-1'];
  const descMode: DescriptionMode = save.settings.descriptionMode ?? 'specific';
  const reducedVfx = save.settings.vfxIntensity === 'reduced';

  useEffect(() => {
    setPhotoFailed(false);
    setPhotoLoaded(false);
  }, [worldId]);

  const selectedCourier =
    combat.couriers.find((c) => c.courierId === combat.selectedCourierId) ??
    combat.couriers.find((c) => c.alive);
  const selectedDef = selectedCourier ? COURIER_MAP[selectedCourier.courierId] : null;
  const selectedEnemy =
    combat.enemies.find((e) => e.instanceId === combat.selectedEnemyId && e.alive && !e.fled) ??
    combat.enemies.find((e) => e.alive && !e.fled);

  // Close Brace swap picker & mobile armed preview when active courier/turn changes
  useEffect(() => {
    setBraceMenuOpen(false);
    setBraceSwapIdx(null);
    setMobileArmedAction(null);
    setInspectedEnemyId(null);
  }, [selectedCourier?.courierId, combat.turn]);

  useEffect(() => {
    return () => {
      if (cutInTimerRef.current !== null) {
        window.clearTimeout(cutInTimerRef.current);
      }
    };
  }, []);

  // Trigger combat choreography (respects 1x / 2x speed)
  useEffect(() => {
    const timers: number[] = [];
    const speedDiv = effectiveSpeed;

    if (combat.lastVfx.length > 0 && !reducedVfx) {
      const primary = combat.lastVfx[0];
      if (primary.sourceId) {
        const isEnemySource = combat.enemies.some((e) => e.instanceId === primary.sourceId);
        const isMeleeVfx =
          primary.vfxType === 'chrono_slash' ||
          primary.vfxType === 'vanguard_aegis' ||
          primary.vfxType === 'collision_impact' ||
          primary.vfxType === 'enemy_slash' ||
          primary.vfxType === 'enemy_stamp' ||
          primary.vfxType === 'relay_strike' ||
          primary.vfxType === 'counter_parry' ||
          primary.vfxType === 'enemy_riposte';
        const mode: AttackChoreographyMode = isMeleeVfx ? 'melee' : 'cast';
        setActingUnit({
          id: primary.sourceId,
          side: isEnemySource ? 'enemy' : 'ally',
          mode,
        });
        timers.push(
          window.setTimeout(
            () => setActingUnit(null),
            Math.round((mode === 'melee' ? 420 : 360) / speedDiv)
          )
        );
      }
      const targets = combat.lastVfx.flatMap((v) => v.targetIds);
      if (targets.length > 0) {
        setRecoilingUnitIds(targets);
        timers.push(window.setTimeout(() => setRecoilingUnitIds([]), Math.round(390 / speedDiv)));
      }
    }

    if (combat.lastPopups.length > 0) {
      setActivePopups(combat.lastPopups);
      if (
        !reducedVfx &&
        combat.lastVfx.some(
          (v) =>
            v.isUltimate ||
            v.vfxType === 'guard_breach' ||
            v.vfxType === 'thermal_shock' ||
            v.vfxType === 'wildfire_detonation' ||
            v.vfxType === 'permafrost_root' ||
            v.vfxType === 'temporal_echo' ||
            v.vfxType === 'collision_impact' ||
            v.vfxType === 'counter_parry' ||
            v.vfxType === 'enemy_riposte' ||
            v.vfxType === 'boss_phase'
        )
      ) {
        setShaking(true);
        timers.push(window.setTimeout(() => setShaking(false), Math.round(310 / speedDiv)));
      }
      timers.push(window.setTimeout(() => setActivePopups([]), Math.round(980 / speedDiv)));
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [combat.lastPopups, combat.lastVfx, combat.enemies, reducedVfx, effectiveSpeed]);

  // Live Pre-Attack Forecast when hovering/focusing/arming an offensive action
  const previewActionKind = hoveredAction ?? mobileArmedAction;
  const activeForecast = useMemo(() => {
    if (!previewActionKind || !selectedCourier || !selectedEnemy || combat.phase !== 'player') {
      return null;
    }
    return previewCourierAction(
      combat,
      selectedCourier.courierId,
      previewActionKind,
      selectedEnemy.instanceId
    );
  }, [previewActionKind, combat, selectedCourier, selectedEnemy]);

  const facingCouriers = [...combat.couriers].sort((a, b) => b.rank - a.rank);
  const facingEnemies = [...combat.enemies]
    .filter((e) => !e.fled)
    .sort((a, b) => a.rank - b.rank);

  const livingFrontEnemy = facingEnemies.find((e) => e.alive && e.rank === 0);

  const activeTactical =
    selectedDef && selectedCourier
      ? selectedDef.tacticals[selectedCourier.equippedTacticalIdx]
      : null;
  const activeUlt =
    selectedDef && selectedCourier
      ? selectedDef.ultimates[selectedCourier.equippedUltIdx]
      : null;

  const relayPending = Boolean(combat.pendingRelay && combat.pendingRelay.eligibleCourierIds.length > 0);

  const canAct =
    combat.phase === 'player' &&
    !ultCutIn &&
    !relayPending &&
    Boolean(selectedCourier?.alive) &&
    !selectedCourier?.actedThisTurn &&
    (selectedCourier?.stunTurns ?? 0) === 0;

  const adjacentAllies = useMemo(() => {
    if (!selectedCourier) return [];
    return combat.couriers.filter(
      (c) =>
        c.alive &&
        c.courierId !== selectedCourier.courierId &&
        Math.abs(c.rank - selectedCourier.rank) === 1
    );
  }, [combat.couriers, selectedCourier]);

  const showTurn1Coach =
    !save.turn1CoachDismissed &&
    !localCoachDismissed &&
    combat.turn === 1 &&
    combat.phase === 'player' &&
    !relayPending;

  const handleUltimateClick = () => {
    if (!canAct || !selectedCourier || !selectedDef || !activeUlt || selectedCourier.ultGauge < 100) {
      return;
    }

    const prefersReduced =
      reducedVfx ||
      (typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    soundFx.playUltimateCutIn();
    setUltCutIn({
      courier: selectedCourier,
      def: selectedDef,
      skillName: activeUlt.name,
    });

    const durationMs = Math.round((prefersReduced ? 250 : 750) / effectiveSpeed);
    if (cutInTimerRef.current !== null) {
      window.clearTimeout(cutInTimerRef.current);
    }
    cutInTimerRef.current = window.setTimeout(() => {
      setUltCutIn(null);
      cutInTimerRef.current = null;
      onAction('ultimate');
    }, durationMs);
  };

  const getCourierPose = (c: CombatCourier): SpritePose => {
    if (!c.alive) return 'ko';
    if (actingUnit?.id === c.courierId) return actingUnit.mode === 'melee' ? 'attack' : 'cast';
    if (recoilingUnitIds.includes(c.courierId)) return 'hit';
    if (c.stunTurns > 0) return 'staggered';
    return 'idle';
  };

  const getEnemyPose = (e: CombatEnemy): SpritePose => {
    if (!e.alive) return 'ko';
    if (actingUnit?.id === e.instanceId) return actingUnit.mode === 'melee' ? 'attack' : 'cast';
    if (recoilingUnitIds.includes(e.instanceId)) return 'hit';
    if (e.staggeredTurns > 0) return 'staggered';
    return 'idle';
  };

  const bossInPhase2 = facingEnemies.some((e) => e.alive && e.isBoss && e.phase === 2);
  const firstDownedCourier = combat.couriers.find((c) => !c.alive) ?? null;

  // Ordered horizontal turn-order sequence
  const turnOrderAllies = [...combat.couriers]
    .filter((c) => c.alive)
    .sort((a, b) => Number(a.actedThisTurn) - Number(b.actedThisTurn) || a.rank - b.rank);
  const turnOrderEnemies = facingEnemies.filter((e) => e.alive);

  const handleMobileActionTap = (kind: 'basic' | 'tactical' | 'ultimate') => {
    if (!canAct) return;
    if (kind === 'tactical' && activeTactical && combat.aether < activeTactical.aetherCost) return;
    if (kind === 'ultimate' && (!selectedCourier || selectedCourier.ultGauge < 100)) return;
    if (mobileArmedAction === kind) {
      setMobileArmedAction(null);
      setHoveredAction(null);
      if (kind === 'ultimate') {
        handleUltimateClick();
      } else {
        onAction(kind);
      }
      return;
    }
    soundFx.playClick();
    setMobileArmedAction(kind);
  };

  // Pre-group active popups by unitId so memoized standees keep stable EMPTY_POPUPS identity on hover
  const popupsByTarget = useMemo(() => {
    const map: Record<string, CombatPopup[]> = {};
    for (const p of activePopups) {
      if (!map[p.targetId]) map[p.targetId] = [];
      map[p.targetId].push(p);
    }
    return map;
  }, [activePopups]);

  // v8.2 Full Mouse-Free Keyboard Combat Controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl &&
        (targetEl.tagName === 'INPUT' ||
          targetEl.tagName === 'TEXTAREA' ||
          targetEl.tagName === 'SELECT' ||
          targetEl.isContentEditable)
      ) {
        return;
      }
      // Do not hijack shortcuts when any modal dialog is open over the arena
      if (document.querySelector('[role="dialog"]')) return;
      if (ultCutIn) return;

      const key = e.key;
      const lower = key.toLowerCase();

      // 1. Escape closes inline menus/popovers or dismisses Relay
      if (key === 'Escape') {
        if (braceMenuOpen) {
          e.preventDefault();
          setBraceMenuOpen(false);
          setBraceSwapIdx(null);
          return;
        }
        if (inspectedEnemyId) {
          e.preventDefault();
          setInspectedEnemyId(null);
          return;
        }
        if (mobileArmedAction) {
          e.preventDefault();
          setMobileArmedAction(null);
          return;
        }
        if (mobileBeltOpen) {
          e.preventDefault();
          setMobileBeltOpen(false);
          return;
        }
        if (relayPending && onDismissRelay) {
          e.preventDefault();
          soundFx.playClick();
          onDismissRelay();
          return;
        }
        return;
      }

      // 2. Inline Brace & Shift Keyboard Sub-Mode
      if (braceMenuOpen && canAct && onBraceAndShift) {
        if (key === '4' || key === 'Enter') {
          e.preventDefault();
          soundFx.playSupport();
          const chosenAlly = braceSwapIdx !== null ? adjacentAllies[braceSwapIdx] : undefined;
          setBraceMenuOpen(false);
          setBraceSwapIdx(null);
          onBraceAndShift(chosenAlly?.courierId);
          return;
        }
        if (
          key === 'ArrowLeft' ||
          key === 'ArrowRight' ||
          key === 'ArrowUp' ||
          key === 'ArrowDown' ||
          lower === 'a' ||
          lower === 'd' ||
          lower === 'w' ||
          lower === 's'
        ) {
          e.preventDefault();
          const options: (number | null)[] = [null, ...adjacentAllies.map((_, i) => i)];
          const curIdx = options.indexOf(braceSwapIdx);
          const dir =
            key === 'ArrowLeft' || key === 'ArrowUp' || lower === 'a' || lower === 'w' ? -1 : 1;
          const next = options[(curIdx + dir + options.length) % options.length];
          soundFx.playClick();
          setBraceSwapIdx(next);
          return;
        }
        return;
      }

      // 3. Pending Relay Banner: 1/2/3 or Space/Enter fires Relay Strike
      if (relayPending && combat.pendingRelay) {
        const eligible = combat.pendingRelay.eligibleCourierIds;
        if ((key === '1' || key === '2' || key === '3') && onRelayStrike) {
          const idx = Number(key) - 1;
          const cid = eligible[idx];
          if (cid) {
            e.preventDefault();
            soundFx.playUltimateFanfare();
            onRelayStrike(cid);
            return;
          }
        }
        if ((key === ' ' || key === 'Enter') && eligible[0] && onRelayStrike) {
          e.preventDefault();
          soundFx.playUltimateFanfare();
          onRelayStrike(eligible[0]);
          return;
        }
        return;
      }

      // 4. Primary Skills & Brace (1-4)
      if (key === '1' && canAct) {
        e.preventDefault();
        setHoveredAction(null);
        onAction('basic');
      } else if (key === '2' && canAct && activeTactical && combat.aether >= activeTactical.aetherCost) {
        e.preventDefault();
        setHoveredAction(null);
        onAction('tactical');
      } else if (key === '3' && canAct && selectedCourier && selectedCourier.ultGauge >= 100) {
        e.preventDefault();
        setHoveredAction(null);
        handleUltimateClick();
      } else if (key === '4' && canAct && onBraceAndShift) {
        e.preventDefault();
        soundFx.playClick();
        setBraceSwapIdx(null);
        setBraceMenuOpen(true);
      } else if ((key === '5' || key === '6' || key === '7') && combat.phase === 'player') {
        const slotIdx = Number(key) - 5;
        if (run.consumables[slotIdx]) {
          e.preventDefault();
          soundFx.playSupport();
          onUseConsumable(slotIdx);
        }
      } else if (lower === 'r' && combat.phase === 'player' && combat.escort) {
        if (!combat.escort.swappedIn && !combat.escort.assistUsed && onEscortAssist) {
          e.preventDefault();
          soundFx.playUltimateFanfare();
          onEscortAssist();
        } else if (firstDownedCourier && !combat.escort.swappedIn && onEscortSwap) {
          e.preventDefault();
          soundFx.playStamp();
          onEscortSwap(firstDownedCourier.courierId);
        }
      } else if (
        key === 'Tab' ||
        key === 'ArrowUp' ||
        key === 'ArrowDown' ||
        lower === 'w' ||
        lower === 's'
      ) {
        const livingAllies = combat.couriers.filter((c) => c.alive);
        if (livingAllies.length > 1) {
          e.preventDefault();
          const readyAllies = livingAllies.filter((c) => !c.actedThisTurn && c.stunTurns === 0);
          const pool = key === 'Tab' && readyAllies.length > 0 ? readyAllies : livingAllies;
          const curIdx = pool.findIndex((c) => c.courierId === selectedCourier?.courierId);
          const dir =
            (key === 'Tab' && e.shiftKey) || key === 'ArrowUp' || lower === 'w' ? -1 : 1;
          const nextAlly = pool[(curIdx + dir + pool.length) % pool.length];
          if (nextAlly) {
            soundFx.playClick();
            onSelectCourier(nextAlly.courierId);
          }
        }
      } else if (
        key === 'ArrowLeft' ||
        key === 'ArrowRight' ||
        lower === 'a' ||
        lower === 'd' ||
        lower === 'q' ||
        lower === 'e'
      ) {
        const livingFoes = facingEnemies.filter((f) => f.alive);
        if (livingFoes.length > 1) {
          e.preventDefault();
          const curIdx = livingFoes.findIndex((f) => f.instanceId === selectedEnemy?.instanceId);
          const step = key === 'ArrowLeft' || lower === 'a' || lower === 'q' ? -1 : 1;
          const nextIdx = (curIdx + step + livingFoes.length) % livingFoes.length;
          soundFx.playClick();
          onSelectEnemy(livingFoes[nextIdx].instanceId);
        }
      } else if (key === ' ') {
        e.preventDefault();
        if (isEnemyPhase && onSkipEnemyTurn) {
          soundFx.playClick();
          onSkipEnemyTurn();
        } else if (combat.phase === 'player' && !relayPending && onEndTurn) {
          soundFx.playClick();
          onEndTurn();
        }
      } else if (lower === 'x') {
        e.preventDefault();
        handleSpeedToggle();
      } else if (lower === 'v') {
        e.preventDefault();
        soundFx.playClick();
        onSetDescriptionMode(descMode === 'brief' ? 'specific' : 'brief');
      } else if (lower === 'i' && selectedEnemy) {
        e.preventDefault();
        soundFx.playClick();
        handleToggleInspectEnemy(selectedEnemy.instanceId);
      } else if (lower === 'c' && onOpenSynergyManual) {
        e.preventDefault();
        soundFx.playPageFlip();
        onOpenSynergyManual();
      } else if (lower === 'h' && onOpenHandbook) {
        e.preventDefault();
        soundFx.playClick();
        onOpenHandbook();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="w-full flex flex-col gap-2 sm:gap-3">
      {/* =====================================================================
          FULL-WIDTH 3D PERSPECTIVE WORLD BATTLEGROUND WITH 2D STANDEES
      ===================================================================== */}
      <div
        ref={arenaRef}
        className={`relative w-full overflow-hidden border-y-2 border-[#C8A24A]/65 shadow-[0_24px_80px_rgba(0,0,0,0.85)] ${
          shaking ? 'animate-arena-shake' : ''
        }`}
        style={{ background: photoAtlas.fallbackGradient }}
      >
        {/* Curated Real-World Landscape Horizon Photo (smooth opacity-0 -> opacity-58 fade-in over CSS fallback) */}
        {!photoFailed ? (
          <img
            src={photoAtlas.url}
            alt=""
            aria-hidden="true"
            crossOrigin="anonymous"
            referrerPolicy="no-referrer"
            onLoad={() => setPhotoLoaded(true)}
            onError={() => setPhotoFailed(true)}
            className={`pointer-events-none absolute inset-0 w-full h-full object-cover object-center scale-[1.02] transition-opacity duration-500 ${
              photoLoaded ? 'opacity-58' : 'opacity-0'
            }`}
            style={{ filter: photoAtlas.battleFilter }}
          />
        ) : (
          <div
            className="pointer-events-none absolute inset-0 opacity-85"
            aria-hidden="true"
            style={{ background: photoAtlas.fallbackGradient }}
          />
        )}

        {/* Atmospheric World Sky-to-Horizon Scrim */}
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(180deg, rgba(9,13,22,0.8) 0%, rgba(14,20,32,0.32) 36%, rgba(12,17,27,0.44) 62%, rgba(9,13,22,0.92) 100%)',
          }}
        />

        {/* World-Specific Overhead Atmospheric Light Pool */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[55%]"
          aria-hidden="true"
          style={{
            background: `radial-gradient(ellipse 68% 48% at 50% 18%, ${stageTheme.ambientGlow} 0%, transparent 72%)`,
          }}
        />

        {/* 3D Perspective Terrain Floor Stage Plane */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] overflow-hidden"
          aria-hidden="true"
          style={{ perspective: '900px' }}
        >
          <div
            className="absolute inset-x-[-14%] top-0 bottom-[-26%] border-t-2"
            style={{
              transform: 'rotateX(58deg)',
              transformOrigin: '50% 0%',
              borderColor: stageTheme.tileBorder,
              background: `linear-gradient(180deg, ${stageTheme.floorTop} 0%, ${stageTheme.floorBottom} 100%)`,
              boxShadow: `inset 0 28px 60px ${stageTheme.ambientGlow}`,
            }}
          >
            <svg
              viewBox="0 0 1200 420"
              preserveAspectRatio="none"
              className="w-full h-full opacity-45"
            >
              {[120, 280, 440, 600, 760, 920, 1080].map((x) => (
                <line
                  key={x}
                  x1={x}
                  y1="0"
                  x2={x}
                  y2="420"
                  stroke={stageTheme.tileBorder}
                  strokeWidth={x === 600 ? '3' : '1.2'}
                  strokeDasharray={x === 600 ? '10 6' : undefined}
                />
              ))}
              {[75, 165, 265, 360].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={y}
                  x2="1200"
                  y2={y}
                  stroke={stageTheme.tileBorder}
                  strokeWidth="1.2"
                />
              ))}
            </svg>
          </div>
        </div>

        {/* Target-Tracked Elemental Combat VFX Overlay */}
        <CombatVfxOverlay events={combat.lastVfx} arenaRef={arenaRef} reducedVfx={reducedVfx} />

        {/* Elemental Reaction Banner */}
        {combat.thermalShockBanner && (
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-40 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#B45309] via-[#E2C275] to-[#0284C7] text-[#1A2130] font-mono-tabular text-sm font-black uppercase tracking-[0.18em] shadow-2xl border-2 border-[#FFF8E6] animate-thermal-shock">
            {combat.thermalShockBanner}
          </div>
        )}

        {/* 0.75s DRAMATIC ULTIMATE PRE-CAST CUT-IN */}
        {ultCutIn && (
          <div
            role="status"
            aria-live="assertive"
            className="absolute inset-0 z-50 flex items-center justify-center bg-[#090D16]/82 backdrop-blur-[3px] overflow-hidden"
          >
            <div className="relative w-full max-w-3xl mx-4 animate-ult-cutin">
              <div
                className="relative flex items-center gap-4 sm:gap-7 px-6 py-4 sm:py-5 border-y-4 border-[#E2C275] shadow-[0_22px_70px_rgba(0,0,0,0.92)]"
                style={{
                  background:
                    'linear-gradient(102deg, #121826 0%, #2C2113 44%, #F5EFE2 44.8%, #E9DEC5 100%)',
                  transform: 'skewX(-6deg)',
                }}
              >
                <div
                  className="shrink-0 relative -my-8 sm:-my-10 drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
                  style={{ transform: 'skewX(6deg)' }}
                >
                  <CharacterSprite2D
                    courierId={ultCutIn.courier.courierId}
                    element={ultCutIn.courier.element}
                    pose="cast"
                    facing="right"
                    showShadow={false}
                    isFoil={Boolean(ultCutIn.courier.isFoil)}
                    className="w-28 h-32 sm:w-40 sm:h-44"
                  />
                </div>
                <div className="flex-1 min-w-0" style={{ transform: 'skewX(6deg)' }}>
                  <div className="flex items-center gap-2 font-mono-tabular text-[10px] font-black uppercase tracking-[0.26em] text-[#8C6825]">
                    <ElementIcon element={ultCutIn.courier.element} className="w-4 h-4" />
                    <span>ULTIMATE CLEARANCE · {ultCutIn.courier.callsign}</span>
                  </div>
                  <div className="font-serif-editorial text-2xl sm:text-4xl font-black text-[#1A2130] leading-tight mt-0.5 truncate">
                    {ultCutIn.skillName}
                  </div>
                  <div className="font-mono-tabular text-xs font-bold text-[#4B5563] mt-1">
                    {ultCutIn.courier.name} unleashes sovereign authority
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STAGE FOREGROUND CONTENT */}
        <div className="relative z-10 max-w-[1380px] mx-auto px-2.5 sm:px-6 pt-2.5 sm:pt-3.5 pb-4 sm:pb-5">
          {/* TOP COMPACT BATTLE TELEMETRY BAR */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 pb-2.5 mb-2 border-b border-white/10">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0F1623]/92 border border-[#C8A24A]/65">
                <WorldCrestSvg worldId={worldId} className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="font-mono-tabular text-[10px] sm:text-[11px] font-black text-[#E2C275]">
                  {combat.isJointRaid
                    ? `TURN ${combat.turn}/${combat.raidTurnLimit ?? 6}`
                    : `TURN ${combat.turn}`}
                </span>
              </div>
              {combat.isJointRaid ? (
                <span className="px-2 py-1 rounded-lg bg-amber-950/90 border border-[#E2C275]/75 font-mono-tabular text-[10px] font-black uppercase text-[#FDE68A]">
                  JOINT RAID · {combat.raidDamageDealt ?? 0} DMG
                </span>
              ) : combat.isCalibrationDuel ? (
                <span className="px-2 py-1 rounded-lg bg-indigo-950/90 border border-indigo-400/70 font-mono-tabular text-[10px] font-black uppercase text-indigo-200">
                  CALIBRATION DUEL · VS {combat.duelEnvoyName ?? 'ENVOY'}
                </span>
              ) : (
                <span className="px-2 py-1 rounded-lg bg-[#0F1623]/85 border border-white/15 font-mono-tabular text-[10px] uppercase tracking-wider text-[#F5EFE2]">
                  {worldDef.shortName} · W{run.ward} · {combat.encounterType.toUpperCase()}
                </span>
              )}
              {/* World Battlefield Rank Hazard Pill */}
              {worldHazard && !combat.isCalibrationDuel && !combat.isJointRaid && (
                <span
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#231410]/92 border font-mono-tabular text-[10px] font-bold"
                  style={{ borderColor: worldHazard.accentHex, color: worldHazard.accentHex }}
                  title={worldHazard.description}
                  data-testid="world-hazard-pill"
                >
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span>
                    R{combat.hazardRank + 1} {worldHazard.name.toUpperCase()}
                  </span>
                </span>
              )}
              {combat.activeEdict && !combat.isCalibrationDuel && !combat.isJointRaid && (
                <span
                  className="hidden lg:inline-block px-2 py-1 rounded-lg bg-[#2B2111]/90 border border-[#C8A24A]/55 font-mono-tabular text-[10px] font-bold text-[#F3D892]"
                  title={combat.activeEdict.description}
                >
                  EDICT: {combat.activeEdict.name}
                </span>
              )}
              {bossInPhase2 && (
                <span className="px-2 py-1 rounded-lg bg-red-950/90 border border-red-400 font-mono-tabular text-[10px] font-black text-amber-200 animate-pulse">
                  PHASE II · SOVEREIGN AWAKENED
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {/* v8.1 Enemy Turn Indicator + Skip Enemy Turn Animation Button */}
              {isEnemyPhase && (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    onSkipEnemyTurn?.();
                  }}
                  data-testid="skip-enemy-turn-btn"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#3B1519] hover:bg-[#521D22] border border-[#E2C275] text-[#FEF3C7] font-mono-tabular text-[10px] font-black uppercase shadow-md cursor-pointer transition-colors"
                  title="Skip remaining enemy turn beats [Space]"
                >
                  <SkipForward className="w-3 h-3 text-[#E2C275] shrink-0" />
                  <span>Enemy Turn · Skip</span>
                  <kbd className="hidden lg:inline-flex px-1 rounded bg-white/10 text-[10px]">Space</kbd>
                </button>
              )}

              {/* 1x / 2x Speed Toggle */}
              <button
                type="button"
                onClick={handleSpeedToggle}
                data-testid="combat-speed-toggle"
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-mono-tabular text-[10px] font-black uppercase cursor-pointer transition-colors ${
                  effectiveSpeed === 2
                    ? 'bg-[#E2C275] text-[#0E1525] border-[#FFF8E6]'
                    : 'bg-[#0F1623]/90 text-[#E2C275] border-[#C8A24A]/55 hover:bg-[#1B253A]'
                }`}
                title="Toggle 1x / 2x combat choreography speed [X]"
              >
                <FastForward className="w-3 h-3 shrink-0" />
                <span>{effectiveSpeed}x</span>
                <kbd className="hidden lg:inline-flex px-1 rounded bg-black/20 text-[10px]">X</kbd>
              </button>

              {/* Direct Synergy Manual Button */}
              {onOpenSynergyManual && (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playPageFlip();
                    onOpenSynergyManual();
                  }}
                  data-testid="combat-synergy-manual-btn"
                  className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-[#1A2438]/92 hover:bg-[#24324D] border border-[#E2C275]/60 text-[#E2C275] font-mono-tabular text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors"
                >
                  <BookMarked className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Synergy Manual</span>
                  <span className="sm:hidden">Manual</span>
                  <kbd className="hidden lg:inline-flex px-1 rounded bg-white/10 text-[10px]">C</kbd>
                </button>
              )}

              {/* Brass 1d6 Transit Fate Die */}
              <div
                key={combat.lastFateRoll?.id ?? 'die-idle'}
                className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#0F1623]/90 border border-[#C8A24A]/50"
                title="Transit Fate Die: High LCK shifts roll floors & adds +1 Fortune bonus!"
              >
                <div className={combat.lastFateRoll ? 'animate-die-tumble' : ''}>
                  <FateDieFaceSvg
                    value={combat.lastFateRoll?.finalValue ?? 6}
                    className="w-4 h-4 sm:w-5 sm:h-5"
                  />
                </div>
                <div className="font-mono-tabular leading-tight">
                  <div className="text-[10px] uppercase text-[#E2C275] font-bold flex items-center gap-0.5">
                    <Dice6 className="w-2.5 h-2.5" />
                    <span>{combat.lastFateRoll ? `${combat.lastFateRoll.finalValue}` : '1d6'}</span>
                  </div>
                </div>
              </div>

              {/* Aether Pool */}
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#102135]/90 border border-sky-400/50">
                <Zap className="w-3.5 h-3.5 text-sky-300" />
                <div className="hidden sm:flex gap-1">
                  {Array.from({ length: combat.maxAether }).map((_, i) => (
                    <span
                      key={i}
                      className={`w-2 h-2 rounded-full border transition-all ${
                        i < combat.aether
                          ? 'bg-sky-300 border-sky-100 shadow-[0_0_8px_rgba(125,211,252,0.85)]'
                          : 'bg-slate-800 border-slate-600'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-mono-tabular text-[11px] sm:text-xs font-black text-white">
                  {combat.aether}/{combat.maxAether} AE
                </span>
              </div>
            </div>
          </div>

          {/* HORIZONTAL TURN-ORDER STRIP + CONSULAR ESCORT RESERVE BAR */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2 mb-1.5 border-b border-white/10">
            <div
              className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5"
              data-testid="turn-order-strip"
            >
              <span className="shrink-0 font-mono-tabular text-[10px] font-black uppercase tracking-wider text-[#E2C275]/85 mr-0.5">
                ORDER:
              </span>
              {turnOrderAllies.map((c) => {
                const isSel = selectedCourier?.courierId === c.courierId;
                return (
                  <button
                    key={c.courierId}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      onSelectCourier(c.courierId);
                    }}
                    className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono-tabular text-[10px] font-bold border cursor-pointer transition-colors ${
                      isSel
                        ? 'bg-[#E2C275] text-[#0E1525] border-[#FFF8E6]'
                        : c.actedThisTurn
                        ? 'bg-slate-900/75 text-slate-400 border-slate-700'
                        : 'bg-emerald-950/80 text-emerald-200 border-emerald-500/50'
                    }`}
                  >
                    <ElementIcon element={c.element} className="w-3 h-3" />
                    <span>{c.name.split(' ')[0]}</span>
                    <span>{c.actedThisTurn ? '✓' : '●'}</span>
                  </button>
                );
              })}
              <span className="shrink-0 font-mono-tabular text-[10px] text-amber-300/75 px-0.5">
                »
              </span>
              {turnOrderEnemies.map((e) => {
                const isSel = selectedEnemy?.instanceId === e.instanceId;
                return (
                  <button
                    key={e.instanceId}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      onSelectEnemy(e.instanceId);
                    }}
                    className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono-tabular text-[10px] font-bold border cursor-pointer transition-colors ${
                      isSel
                        ? 'bg-red-600 text-white border-amber-200'
                        : e.staggeredTurns > 0
                        ? 'bg-amber-900/80 text-amber-200 border-amber-400/70'
                        : 'bg-red-950/75 text-red-200 border-red-500/40'
                    }`}
                  >
                    <ElementIcon element={e.element} className="w-3 h-3" />
                    <span>{e.name.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>

            {/* Consular Escort Reserve Chip (1 Free Assist / Battle or Swap for KO) */}
            {combat.escort && (
              <div
                className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-indigo-950/90 border border-indigo-400/55"
                data-testid="consular-escort-bar"
              >
                <Handshake className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                <span className="hidden sm:inline font-mono-tabular text-[10px] font-bold text-indigo-100">
                  Escort: {combat.escort.courier.name.split(' ')[0]}
                </span>
                {!combat.escort.swappedIn && (
                  <button
                    type="button"
                    disabled={
                      combat.phase !== 'player' ||
                      combat.escort.assistUsed ||
                      Boolean(ultCutIn)
                    }
                    onClick={() => {
                      soundFx.playUltimateFanfare();
                      onEscortAssist?.();
                    }}
                    data-testid="escort-assist-btn"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E2C275] hover:bg-[#F2D78B] text-[#0E1525] font-mono-tabular text-[10px] font-black uppercase disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>{combat.escort.assistUsed ? 'Assist Used' : 'Assist (0 AE)'}</span>
                    {!combat.escort.assistUsed && (
                      <kbd className="hidden lg:inline-flex px-1 rounded bg-[#0E1525]/15 text-[10px]">R</kbd>
                    )}
                  </button>
                )}
                {firstDownedCourier && !combat.escort.swappedIn && onEscortSwap && (
                  <button
                    type="button"
                    disabled={combat.phase !== 'player' || Boolean(ultCutIn)}
                    onClick={() => {
                      soundFx.playStamp();
                      onEscortSwap(firstDownedCourier.courierId);
                    }}
                    data-testid="escort-swap-btn"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500 hover:bg-emerald-400 text-[#0E1525] font-mono-tabular text-[10px] font-black uppercase cursor-pointer"
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>Swap KO</span>
                    <kbd className="hidden lg:inline-flex px-1 rounded bg-[#0E1525]/15 text-[10px]">R</kbd>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* BOSS PRE-BATTLE & PHASE-2 BANTER BUBBLE */}
          {combat.bossBanter && (
            <div
              className="mb-1.5 flex justify-end"
              data-testid="boss-banter-bubble"
            >
              <div className="inline-flex items-start gap-2 max-w-xl px-3 py-1.5 rounded-lg bg-[#F6F2E9]/95 text-[#1A1614] border-2 border-[#C8A24A] shadow-xl">
                <MessageSquareQuote className="w-3.5 h-3.5 text-[#8C6B28] shrink-0 mt-0.5" />
                <div className="text-[11px] sm:text-xs leading-snug">
                  <span className="font-mono-tabular text-[10px] font-black uppercase tracking-wider text-[#991B1B] mr-1.5">
                    {combat.bossBanter.speaker}
                    {combat.bossBanter.phase === 2 ? ' · PHASE II' : ''}
                  </span>
                  <span className="font-serif-editorial italic font-semibold">
                    {combat.bossBanter.text}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TURN-1 INTERACTIVE COACH TOOLTIP */}
          {showTurn1Coach && (
            <div
              className="mb-1.5 flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[#121D32]/94 border border-[#E2C275]/75 text-[#F6F2E9] shadow-lg"
              data-testid="turn1-coach-banner"
            >
              <div className="flex items-center gap-2 text-[11px] sm:text-xs">
                <Sparkles className="w-3.5 h-3.5 text-[#E2C275] shrink-0" />
                <span>
                  <strong className="text-[#E2C275]">Turn-1 Tip:</strong> Preview exact damage &amp; reactions before casting. Break Guard Pips or trigger a Reaction for a free <strong>RELAY!</strong> strike.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setLocalCoachDismissed(true);
                  onDismissTurn1Coach?.();
                }}
                data-testid="dismiss-turn1-coach-btn"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#E2C275] text-[#0E1525] font-mono-tabular text-[10px] font-black uppercase cursor-pointer"
              >
                <X className="w-3 h-3" /> Got It
              </button>
            </div>
          )}

          {/* =================================================================
              3D BATTLEGROUND STAGE: FACING SPLIT ON MOBILE + FULL DESKTOP
          ================================================================= */}
          <div
            className="grid grid-cols-2 lg:grid-cols-[1fr_40px_1fr] gap-2 lg:gap-2 items-end pt-1 sm:pt-2 pb-8 sm:pb-9 min-h-[225px] sm:min-h-[296px] lg:min-h-[304px]"
            data-testid="facing-split-battlefield"
          >
            {/* LEFT SIDE: ALLIED COURIERS */}
            <div className="relative flex flex-col justify-end min-w-0">
              {/* Grounded Contact Floor Lighting Under Allied Rank Tiles */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1 inset-x-2 h-14 rounded-[50%] opacity-60 blur-md"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(226,194,117,0.22) 0%, rgba(16,185,129,0.08) 52%, transparent 78%)',
                }}
              />
              <div className="relative z-10 flex items-center justify-between mb-1 sm:mb-2 px-0.5 sm:px-1 font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#E2C275]/90">
                <span className="truncate">SQUAD · R3→R1</span>
                <span className="hidden sm:inline text-[#F5EFE2]/75">+10% RANGED CRIT IN R3</span>
              </div>

              <div className="relative z-10 grid grid-cols-3 gap-1 sm:gap-3 items-end">
                {facingCouriers.map((courier, idx) => (
                  <CourierUnitCard
                    key={courier.courierId}
                    courier={courier}
                    idx={idx}
                    isSelected={selectedCourier?.courierId === courier.courierId}
                    popups={popupsByTarget[courier.courierId] ?? EMPTY_POPUPS}
                    pose={getCourierPose(courier)}
                    isMeleeDash={actingUnit?.id === courier.courierId && actingUnit.mode === 'melee'}
                    isCasting={actingUnit?.id === courier.courierId && actingUnit.mode === 'cast'}
                    isRecoiling={recoilingUnitIds.includes(courier.courierId)}
                    reducedVfx={reducedVfx}
                    stageTheme={stageTheme}
                    onSelectCourier={onSelectCourier}
                  />
                ))}
              </div>
            </div>

            {/* CENTER FRONTLINE CLASH SEAM */}
            <div
              className="hidden lg:flex flex-col items-center justify-center self-stretch py-8"
              aria-hidden="true"
            >
              <div
                className="w-px flex-1"
                style={{
                  background: `linear-gradient(180deg, transparent, ${stageTheme.seamColor}, transparent)`,
                }}
              />
              <div
                className="my-2 w-8 h-8 rounded-full bg-[#0F1623]/95 border flex items-center justify-center shadow-lg"
                style={{ borderColor: stageTheme.seamColor }}
              >
                <Swords className="w-3.5 h-3.5 text-[#E2C275]" />
              </div>
              <div
                className="w-px flex-1"
                style={{
                  background: `linear-gradient(180deg, transparent, ${stageTheme.seamColor}, transparent)`,
                }}
              />
            </div>

            {/* RIGHT SIDE: HOSTILE ENEMIES */}
            <div className="relative flex flex-col justify-end min-w-0">
              {/* Grounded Contact Floor Lighting Under Hostile Rank Tiles */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1 inset-x-2 h-14 rounded-[50%] opacity-65 blur-md"
                style={{
                  background: worldHazard
                    ? `radial-gradient(ellipse at center, ${worldHazard.accentHex}34 0%, rgba(239,68,68,0.12) 55%, transparent 80%)`
                    : 'radial-gradient(ellipse at center, rgba(239,68,68,0.22) 0%, rgba(14,21,37,0.1) 58%, transparent 80%)',
                }}
              />
              <div className="relative z-10 flex items-center justify-between mb-1 sm:mb-2 px-0.5 sm:px-1 font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-red-200/90">
                <span className="truncate">HOSTILES · R1→R3</span>
                <span className="hidden sm:inline text-[#E2C275]/85">BREAK GUARD TO BREACH</span>
              </div>

              <div
                className={`relative z-10 grid gap-1 sm:gap-3 items-end ${
                  facingEnemies.length === 1
                    ? 'grid-cols-1 max-w-[160px] sm:max-w-[260px] mx-auto w-full'
                    : facingEnemies.length === 2
                    ? 'grid-cols-2 max-w-[240px] sm:max-w-[440px] mx-auto w-full'
                    : 'grid-cols-3'
                }`}
              >
                {facingEnemies.map((enemy, idx) => {
                  const isSelected = selectedEnemy?.instanceId === enemy.instanceId;
                  const targetCourier = combat.couriers.find(
                    (c) => c.courierId === enemy.plannedAction.targetCourierId
                  );
                  const forecastForThisEnemy =
                    activeForecast &&
                    enemy.alive &&
                    (isSelected ||
                      (previewActionKind === 'ultimate' &&
                        activeUlt?.target === 'all_enemies') ||
                      (previewActionKind === 'tactical' &&
                        activeTactical?.target === 'all_enemies'))
                      ? activeForecast
                      : null;

                  return (
                    <EnemyUnitCard
                      key={enemy.instanceId}
                      enemy={enemy}
                      idx={idx}
                      isSelected={isSelected}
                      popups={popupsByTarget[enemy.instanceId] ?? EMPTY_POPUPS}
                      deliberationTick={combat.deliberationTick}
                      deliberationSpeed={save.settings.deliberationSpeed}
                      effectiveSpeed={effectiveSpeed}
                      targetCourierName={targetCourier?.name}
                      inspected={inspectedEnemyId === enemy.instanceId}
                      pose={getEnemyPose(enemy)}
                      isMeleeDash={actingUnit?.id === enemy.instanceId && actingUnit.mode === 'melee'}
                      isCasting={actingUnit?.id === enemy.instanceId && actingUnit.mode === 'cast'}
                      isRecoiling={recoilingUnitIds.includes(enemy.instanceId)}
                      isOnHazardRank={enemy.rank === combat.hazardRank}
                      worldHazard={worldHazard}
                      forecastForThisEnemy={forecastForThisEnemy}
                      reducedVfx={reducedVfx}
                      stageTheme={stageTheme}
                      onSelectEnemy={onSelectEnemy}
                      onToggleInspect={handleToggleInspectEnemy}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          FOLLOW-UP RELAY STRIKE ("RELAY!") GOLDEN ASSIST BANNER
      ===================================================================== */}
      {combat.pendingRelay && combat.pendingRelay.eligibleCourierIds.length > 0 && (
        <div
          className="max-w-[1380px] mx-auto w-full px-2.5 sm:px-6"
          data-testid="relay-strike-banner"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-[#2D1F07] via-[#4A320C] to-[#2D1F07] border-2 border-[#FDE047] shadow-[0_0_28px_rgba(253,224,71,0.35)] text-[#FEF3C7]">
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded bg-[#FDE047] text-[#1A1614] font-mono-tabular text-xs font-black uppercase tracking-wider animate-pulse">
                RELAY! FREE 0-AE ASSIST
              </span>
              <span className="text-xs sm:text-sm font-semibold">
                {combat.pendingRelay.triggerReason} — Choose an ally to launch a free 60% ATK Follow-Up Strike!
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {combat.pendingRelay.eligibleCourierIds.map((cid, rIdx) => {
                const ally = combat.couriers.find((c) => c.courierId === cid);
                if (!ally) return null;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => {
                      soundFx.playUltimateFanfare();
                      onRelayStrike?.(cid);
                    }}
                    data-testid={`relay-trigger-${cid}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FDE047] hover:bg-[#FEF08A] text-[#0E1525] font-mono-tabular text-xs font-black uppercase shadow cursor-pointer"
                  >
                    <kbd className="hidden lg:inline-flex items-center justify-center w-4 h-4 rounded bg-[#0E1525] text-[#FDE047] text-[10px]">
                      {rIdx + 1}
                    </kbd>
                    <ElementIcon element={ally.element} className="w-3.5 h-3.5" />
                    <span>{ally.name.split(' ')[0]} Strikes!</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  onDismissRelay?.();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-black/40 hover:bg-black/60 text-amber-200 font-mono-tabular text-[11px] font-bold uppercase cursor-pointer"
              >
                <span>Skip</span>
                <kbd className="hidden lg:inline-flex px-1 rounded bg-white/10 text-[10px]">Esc</kbd>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MOBILE STICKY BOTTOM THUMB-ZONE COMMAND DOCK (<768px)
          1st Tap Arms + Previews Live Forecast; 2nd Tap or CAST Executes!
      ===================================================================== */}
      {selectedCourier && selectedDef && activeTactical && activeUlt && (
        <div
          className="md:hidden sticky bottom-0 z-30 w-full px-2 pb-2 pt-1 bg-[#090D16]/96 backdrop-blur-md border-t-2 border-[#C8A24A]/70 shadow-[0_-12px_32px_rgba(0,0,0,0.75)] space-y-1.5"
          data-testid="mobile-thumb-command-dock"
        >
          {/* Active Courier + Mobile Belt Popover Toggle */}
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <ElementIcon element={selectedCourier.element} className="w-3.5 h-3.5 shrink-0" />
              <span className="font-serif-editorial text-xs font-bold text-[#F5EFE2] truncate">
                {selectedCourier.name}
              </span>
              <span className="font-mono-tabular text-[10px] text-[#E2C275]">
                ATK {selectedCourier.atk} · ULT {selectedCourier.ultGauge}%
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setMobileBeltOpen((v) => !v);
              }}
              className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1A2130] border border-[#C8A24A]/50 font-mono-tabular text-[10px] font-bold text-[#E2C275] cursor-pointer"
            >
              <Package className="w-3 h-3" />
              <span>Belt ({run.consumables.length})</span>
            </button>
          </div>

          {/* Mobile Belt Quick Drawer */}
          {mobileBeltOpen && (
            <div className="p-2 rounded-lg bg-[#141B29] border border-[#C8A24A]/50 space-y-1">
              {run.consumables.length === 0 ? (
                <div className="text-[10px] text-slate-300 text-center py-1">
                  Belt empty. Restock at Exchanges.
                </div>
              ) : (
                run.consumables.map((item, idx) => (
                  <button
                    key={`${item.id}-${idx}`}
                    type="button"
                    disabled={combat.phase !== 'player' || Boolean(ultCutIn)}
                    onClick={() => {
                      soundFx.playSupport();
                      setMobileBeltOpen(false);
                      onUseConsumable(idx);
                    }}
                    className="w-full p-2 min-h-[44px] rounded-lg bg-[#20293D] border border-[#C8A24A]/35 flex items-center gap-2 text-left cursor-pointer disabled:opacity-45"
                  >
                    <ItemArtSvg artId={item.artId} className="w-7 h-7 rounded shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#F5EFE2] truncate">{item.name}</div>
                      <div className="text-[10px] text-slate-300 truncate">{item.description}</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}

          {/* 2-Tap Live Skill Preview & CAST Confirm Banner */}
          {mobileArmedAction && (
            <div
              className="archival-paper rounded-xl border-2 border-[#C8A24A] p-2.5 text-[#1A2130] shadow-xl flex items-center justify-between gap-2"
              data-testid="mobile-skill-preview-banner"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono-tabular text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-[#1A2130] text-[#E2C275]">
                    {mobileArmedAction}
                  </span>
                  <span className="text-xs font-bold truncate">
                    {mobileArmedAction === 'basic'
                      ? selectedDef.basic.name
                      : mobileArmedAction === 'tactical'
                      ? activeTactical.name
                      : activeUlt.name}
                  </span>
                  {activeForecast && (
                    <>
                      <span className="font-mono-tabular text-[10px] font-black text-red-700">
                        ~{activeForecast.minDmg}–{activeForecast.maxDmg} DMG
                      </span>
                      {activeForecast.triggersEnemyRiposte && (
                        <span className="px-1 py-[1px] rounded bg-rose-700 text-white font-mono-tabular text-[10px] font-black">
                          ⚠ RIPOSTE (-{activeForecast.estimatedRiposteDmg ?? 0})
                        </span>
                      )}
                      {activeForecast.bypassesEnemyRiposte && (
                        <span className="px-1 py-[1px] rounded bg-emerald-700 text-white font-mono-tabular text-[10px] font-black">
                          ✓ BYPASSES
                        </span>
                      )}
                    </>
                  )}
                </div>
                <p className="text-[10.5px] text-[#4C556A] leading-snug mt-0.5 line-clamp-2">
                  {formatDynamicAbilityDescription(
                    mobileArmedAction === 'basic'
                      ? selectedDef.basic
                      : mobileArmedAction === 'tactical'
                      ? activeTactical
                      : activeUlt,
                    selectedCourier,
                    selectedCourier.traitIds,
                    run.seals,
                    selectedCourier.role,
                    'brief'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleMobileActionTap(mobileArmedAction)}
                data-testid="mobile-cast-confirm-btn"
                className="shrink-0 px-3.5 py-2.5 min-h-[44px] rounded-lg bg-[#0E1525] text-[#E2C275] border border-[#C8A24A] font-mono-tabular text-[11px] font-black uppercase tracking-wider shadow cursor-pointer"
              >
                CAST →
              </button>
            </div>
          )}

          {/* 4-Button Thumb-Zone Command Bar (All >=44px Tall) */}
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              disabled={!canAct}
              onClick={() => handleMobileActionTap('basic')}
              data-testid="mobile-action-basic"
              className={`min-h-[48px] px-1.5 py-1.5 rounded-lg border-2 font-mono-tabular text-center flex flex-col items-center justify-center transition-all disabled:opacity-40 cursor-pointer ${
                mobileArmedAction === 'basic'
                  ? 'bg-[#E2C275] text-[#0E1525] border-white shadow-lg'
                  : 'bg-[#FDFBF6] text-[#1A2130] border-[#C8B998]'
              }`}
            >
              <span className="text-[10px] font-black uppercase leading-tight">Basic</span>
              <span className="text-[10px] font-bold opacity-80">0 AE</span>
            </button>

            <button
              type="button"
              disabled={!canAct || combat.aether < activeTactical.aetherCost}
              onClick={() => handleMobileActionTap('tactical')}
              data-testid="mobile-action-tactical"
              className={`min-h-[48px] px-1.5 py-1.5 rounded-lg border-2 font-mono-tabular text-center flex flex-col items-center justify-center transition-all disabled:opacity-40 cursor-pointer ${
                mobileArmedAction === 'tactical'
                  ? 'bg-sky-400 text-[#0E1525] border-white shadow-lg'
                  : 'bg-[#1A2130] text-[#F5EFE2] border-[#C8A24A]/70'
              }`}
            >
              <span className="text-[10px] font-black uppercase leading-tight">Tactical</span>
              <span
                className={`text-[10px] font-bold ${
                  mobileArmedAction === 'tactical' ? 'text-[#0E1525]/85' : 'text-sky-300'
                }`}
              >
                {activeTactical.aetherCost} AE
              </span>
            </button>

            <button
              type="button"
              disabled={!canAct || selectedCourier.ultGauge < 100}
              onClick={() => handleMobileActionTap('ultimate')}
              data-testid="mobile-action-ultimate"
              className={`min-h-[48px] px-1.5 py-1.5 rounded-lg border-2 font-mono-tabular text-center flex flex-col items-center justify-center transition-all disabled:opacity-40 cursor-pointer ${
                mobileArmedAction === 'ultimate'
                  ? 'bg-[#FDE047] text-[#0E1525] border-white shadow-lg'
                  : selectedCourier.ultGauge >= 100
                  ? 'bg-gradient-to-br from-[#52350C] to-[#1A2130] text-[#FEF3C7] border-[#E2C275]'
                  : 'bg-[#1E2534] text-slate-400 border-slate-700'
              }`}
            >
              <span className="text-[10px] font-black uppercase leading-tight">Ult</span>
              <span className="text-[10px] font-bold">{selectedCourier.ultGauge}%</span>
            </button>

            <button
              type="button"
              disabled={!canAct}
              onClick={() => {
                soundFx.playSupport();
                setMobileArmedAction(null);
                onBraceAndShift?.();
              }}
              data-testid="mobile-action-brace"
              className="min-h-[48px] px-1.5 py-1.5 rounded-lg border-2 bg-[#233247] border-sky-400/50 text-sky-100 font-mono-tabular text-center flex flex-col items-center justify-center disabled:opacity-40 cursor-pointer"
            >
              <span className="text-[10px] font-black uppercase leading-tight">Brace</span>
              <span className="text-[10px] font-bold text-sky-300">-35%</span>
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          DESKTOP BOTTOM TACTICAL COMMAND DOCK + BELT + BATTLE LEDGER (>=768px)
      ===================================================================== */}
      <div className="hidden md:grid max-w-[1380px] mx-auto w-full px-2.5 sm:px-6 pb-2.5 grid-cols-1 lg:grid-cols-[1fr_290px] gap-2.5 sm:gap-3">
        {/* Parchment Command Deck */}
        <div className="archival-paper rounded-2xl border-2 border-[#C8A24A] p-2.5 sm:p-3 text-[#1A2130] shadow-xl">
          {selectedCourier && selectedDef && activeTactical && activeUlt ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5C9B0] pb-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular text-[10px] font-black uppercase px-2 py-0.5 rounded bg-[#1A2130] text-[#E2C275]">
                    ACTIVE COMMAND
                  </span>
                  <span className="font-serif-editorial text-base font-bold">
                    {selectedCourier.name}
                  </span>
                  <span className="font-mono-tabular text-[10px] text-[#5C6478]">
                    ATK {selectedCourier.atk} · DEF {selectedCourier.def} · Bond Lv.{selectedCourier.bondLevel}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="hidden lg:inline font-mono-tabular text-[10px] text-[#6B5B3E] font-bold">
                    [↑↓/Tab] Unit · [←→/QE] Target · [I] Inspect
                  </span>
                  {selectedEnemy && livingFrontEnemy && selectedEnemy.rank > 0 && (
                    <span className="hidden xl:inline font-mono-tabular text-[10px] text-amber-800 font-bold">
                      Melee → R1 {livingFrontEnemy.name.split(' ')[0]}
                    </span>
                  )}
                  {combat.phase === 'player' && !relayPending && onEndTurn && (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        onEndTurn();
                      }}
                      data-testid="end-turn-btn"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EAE2D1] hover:bg-[#DDD2BC] border border-[#B9A782] text-[#1A2130] font-mono-tabular text-[10px] font-black uppercase cursor-pointer transition-colors"
                      title="End player turn early [Space]"
                    >
                      <span>End Turn</span>
                      <kbd className="hidden lg:inline-flex px-1 rounded bg-[#1A2130]/15 text-[10px] font-bold">
                        Space
                      </kbd>
                    </button>
                  )}
                  <div
                    className="inline-flex items-center rounded-lg bg-[#E6DCC6] p-0.5 border border-[#C8B998]"
                    role="group"
                    aria-label="Skill explanation detail mode"
                    title="Toggle Brief / Specific descriptions [V]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        onSetDescriptionMode('brief');
                      }}
                      className={`px-2 py-0.5 rounded-md font-mono-tabular text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                        descMode === 'brief'
                          ? 'bg-[#1A2130] text-[#E2C275]'
                          : 'text-[#5C6478] hover:text-[#1A2130]'
                      }`}
                    >
                      Brief
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        onSetDescriptionMode('specific');
                      }}
                      className={`px-2 py-0.5 rounded-md font-mono-tabular text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                        descMode === 'specific'
                          ? 'bg-[#1A2130] text-[#E2C275]'
                          : 'text-[#5C6478] hover:text-[#1A2130]'
                      }`}
                    >
                      Specific
                    </button>
                    <kbd className="hidden lg:inline-flex px-1 ml-0.5 text-[10px] font-mono-tabular font-bold text-[#6B5B3E]">
                      V
                    </kbd>
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-2">
                {/* BASIC */}
                <button
                  type="button"
                  disabled={!canAct}
                  onClick={() => {
                    setHoveredAction(null);
                    onAction('basic');
                  }}
                  onMouseEnter={() => setHoveredAction('basic')}
                  onMouseLeave={() => setHoveredAction(null)}
                  onFocus={() => setHoveredAction('basic')}
                  onBlur={() => setHoveredAction(null)}
                  data-testid="action-basic-btn"
                  className="p-2.5 sm:p-3 rounded-xl bg-[#FDFBF6] border-2 border-[#C8B998] hover:border-[#1A2130] text-left transition-all disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between font-mono-tabular text-[10px] font-black uppercase">
                      <span className="text-emerald-800 flex items-center gap-1">
                        <kbd className="hidden lg:inline-flex items-center justify-center w-4 h-4 rounded bg-[#1A2130] text-[#E2C275] text-[10px]">
                          1
                        </kbd>
                        <Swords className="w-3 h-3" />
                        Basic · 0 AE
                      </span>
                      <span className="text-[#7A6B4F]">
                        {selectedDef.basic.rangeType?.toUpperCase() ?? 'MELEE'}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#1A2130] mt-0.5">
                      {selectedDef.basic.name}
                    </div>
                    <p className="text-[11px] text-[#4C556A] leading-snug mt-1">
                      {formatDynamicAbilityDescription(
                        selectedDef.basic,
                        selectedCourier,
                        selectedCourier.traitIds,
                        run.seals,
                        selectedCourier.role,
                        descMode
                      )}
                    </p>
                  </div>
                  {(selectedDef.basic.pushEnemy || selectedDef.basic.pullEnemy) && (
                    <span className="mt-1.5 inline-flex items-center gap-1 font-mono-tabular text-[10px] font-bold text-indigo-800">
                      <ArrowLeftRight className="w-3 h-3" />
                      {selectedDef.basic.pushEnemy
                        ? `PUSH ${selectedDef.basic.pushEnemy} (HAZARD/COLLIDE)`
                        : `PULL ${selectedDef.basic.pullEnemy}`}
                    </span>
                  )}
                </button>

                {/* TACTICAL */}
                <button
                  type="button"
                  disabled={!canAct || combat.aether < activeTactical.aetherCost}
                  onClick={() => {
                    setHoveredAction(null);
                    onAction('tactical');
                  }}
                  onMouseEnter={() => setHoveredAction('tactical')}
                  onMouseLeave={() => setHoveredAction(null)}
                  onFocus={() => setHoveredAction('tactical')}
                  onBlur={() => setHoveredAction(null)}
                  data-testid="action-tactical-btn"
                  className="p-2.5 sm:p-3 rounded-xl bg-[#1A2130] text-[#F5EFE2] border-2 border-[#C8A24A]/65 hover:border-[#E2C275] text-left transition-all disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between font-mono-tabular text-[10px] font-black uppercase">
                      <span className="text-sky-300 flex items-center gap-1">
                        <kbd className="hidden lg:inline-flex items-center justify-center w-4 h-4 rounded bg-[#E2C275] text-[#1A2130] text-[10px]">
                          2
                        </kbd>
                        <Shield className="w-3 h-3" />
                        Tactical · {activeTactical.aetherCost} AE
                      </span>
                      <span className="text-slate-300">
                        {activeTactical.rangeType?.toUpperCase() ?? 'ARCANE'}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#F5EFE2] mt-0.5">
                      {activeTactical.name}
                    </div>
                    <p className="text-[11px] text-[#CBD5E1] leading-snug mt-1">
                      {formatDynamicAbilityDescription(
                        activeTactical,
                        selectedCourier,
                        selectedCourier.traitIds,
                        run.seals,
                        selectedCourier.role,
                        descMode
                      )}
                    </p>
                  </div>
                </button>

                {/* ULTIMATE */}
                <button
                  type="button"
                  disabled={!canAct || selectedCourier.ultGauge < 100}
                  onClick={() => {
                    setHoveredAction(null);
                    handleUltimateClick();
                  }}
                  onMouseEnter={() => setHoveredAction('ultimate')}
                  onMouseLeave={() => setHoveredAction(null)}
                  onFocus={() => setHoveredAction('ultimate')}
                  onBlur={() => setHoveredAction(null)}
                  data-testid="action-ultimate-btn"
                  className={`p-2.5 sm:p-3 rounded-xl border-2 text-left transition-all flex flex-col justify-between ${
                    canAct && selectedCourier.ultGauge >= 100
                      ? 'bg-gradient-to-br from-[#3A270B] to-[#1A2130] border-[#E2C275] text-[#FEF3C7] shadow-[0_0_22px_rgba(226,194,117,0.38)] cursor-pointer'
                      : 'bg-[#EBE3D2] border-[#C8B998] text-[#6B7280] opacity-60 cursor-not-allowed'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between font-mono-tabular text-[10px] font-black uppercase">
                      <span className="flex items-center gap-1">
                        <kbd className="hidden lg:inline-flex items-center justify-center w-4 h-4 rounded bg-[#E2C275] text-[#1A2130] text-[10px]">
                          3
                        </kbd>
                        <Sparkles className="w-3 h-3" />
                        Ultimate · {selectedCourier.ultGauge}%
                      </span>
                      <span>0 AE</span>
                    </div>
                    <div className="text-sm font-bold mt-0.5">{activeUlt.name}</div>
                    <p className="text-[11px] leading-snug mt-1 opacity-90">
                      {formatDynamicAbilityDescription(
                        activeUlt,
                        selectedCourier,
                        selectedCourier.traitIds,
                        run.seals,
                        selectedCourier.role,
                        descMode
                      )}
                    </p>
                  </div>
                </button>

                {/* 0-AETHER BRACE & SHIFT (Supports Keyboard Inline Prompt via [4]) */}
                <div
                  className={`p-2.5 sm:p-3 rounded-xl border-2 flex flex-col justify-between transition-all ${
                    braceMenuOpen
                      ? 'bg-[#F5EFE2] border-[#1A2130] ring-2 ring-[#E2C275]'
                      : 'bg-[#EAE2D1] border-[#B9A782]'
                  }`}
                  data-testid="brace-shift-card"
                >
                  <div>
                    <div className="flex items-center justify-between font-mono-tabular text-[10px] font-black uppercase text-sky-900">
                      <span className="flex items-center gap-1">
                        <kbd className="hidden lg:inline-flex items-center justify-center w-4 h-4 rounded bg-[#1A2130] text-[#E2C275] text-[10px]">
                          4
                        </kbd>
                        <Shield className="w-3 h-3" />
                        Brace · 0 AE
                      </span>
                      <span>-35% DMG</span>
                    </div>
                    <div className="text-sm font-bold text-[#1A2130] mt-0.5">
                      Brace &amp; Shift
                    </div>
                    <p className="text-[11px] text-[#4C556A] leading-snug mt-1">
                      {braceMenuOpen
                        ? 'Press [4/Enter] to confirm, [←/→] to pick swap ally, or [Esc] to cancel.'
                        : 'Gain Shield, reduce damage by 35%, +10% Ult, and optionally swap ranks.'}
                    </p>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1">
                    {!braceMenuOpen ? (
                      <>
                        <button
                          type="button"
                          disabled={!canAct}
                          onClick={() => {
                            soundFx.playSupport();
                            onBraceAndShift?.();
                          }}
                          data-testid="action-brace-btn"
                          className="flex-1 px-2 py-1 rounded-md bg-[#1A2130] hover:bg-[#27334A] text-[#E2C275] font-mono-tabular text-[10px] font-black uppercase disabled:opacity-45 cursor-pointer"
                        >
                          Brace
                        </button>
                        {adjacentAllies.length > 0 && (
                          <button
                            type="button"
                            disabled={!canAct}
                            onClick={() => {
                              soundFx.playClick();
                              setBraceSwapIdx(null);
                              setBraceMenuOpen(true);
                            }}
                            className="px-2 py-1 rounded-md bg-[#FDFBF6] hover:bg-white border border-[#1A2130]/35 text-[#1A2130] font-mono-tabular text-[10px] font-bold uppercase disabled:opacity-45 cursor-pointer"
                          >
                            +Shift
                          </button>
                        )}
                      </>
                    ) : (
                      <div className="w-full flex flex-wrap gap-1" data-testid="brace-inline-prompt">
                        <button
                          type="button"
                          disabled={!canAct}
                          onClick={() => {
                            soundFx.playSupport();
                            setBraceMenuOpen(false);
                            setBraceSwapIdx(null);
                            onBraceAndShift?.();
                          }}
                          data-testid="brace-confirm-inplace-btn"
                          className={`flex-1 px-1.5 py-1 rounded font-mono-tabular text-[10px] font-black uppercase cursor-pointer truncate ${
                            braceSwapIdx === null
                              ? 'bg-[#1A2130] text-[#FDE047] ring-2 ring-[#E2C275]'
                              : 'bg-[#FDFBF6] text-[#1A2130] border border-[#C8B998]'
                          }`}
                        >
                          Hold Here
                        </button>
                        {adjacentAllies.map((ally, aIdx) => (
                          <button
                            key={ally.courierId}
                            type="button"
                            disabled={!canAct}
                            onClick={() => {
                              soundFx.playSupport();
                              setBraceMenuOpen(false);
                              setBraceSwapIdx(null);
                              onBraceAndShift?.(ally.courierId);
                            }}
                            className={`flex-1 px-1.5 py-1 rounded font-mono-tabular text-[10px] font-bold uppercase cursor-pointer truncate ${
                              braceSwapIdx === aIdx
                                ? 'bg-sky-700 text-white ring-2 ring-[#FDE047]'
                                : 'bg-sky-900/85 hover:bg-sky-800 text-sky-100'
                            }`}
                          >
                            ⇄ {ally.name.split(' ')[0]} (R{ally.rank + 1})
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            setBraceMenuOpen(false);
                            setBraceSwapIdx(null);
                          }}
                          className="px-1.5 py-1 rounded bg-slate-300 text-slate-800 font-mono-tabular text-[10px] font-bold cursor-pointer"
                          title="Cancel [Esc]"
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-5 text-center font-mono-tabular text-xs text-[#5C6478]">
              Select a standing Courier to issue tactical commands.
            </div>
          )}
        </div>

        {/* Right Panel: Tactical Belt Consumables + Battle Ledger */}
        <div className="rounded-2xl bg-[#141B29]/95 border-2 border-[#C8A24A]/45 p-3 flex flex-col justify-between gap-2.5">
          <div>
            <div className="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#E2C275] mb-1.5">
              Tactical Belt ({run.consumables.length}/3 · Keys 5–7)
            </div>
            {run.consumables.length === 0 ? (
              <p className="text-[11px] text-slate-300">Belt empty. Restock at Exchanges.</p>
            ) : (
              <div className="space-y-1.5">
                {run.consumables.map((item, idx) => (
                  <button
                    key={`${item.id}-${idx}`}
                    type="button"
                    disabled={combat.phase !== 'player' || Boolean(ultCutIn)}
                    onClick={() => {
                      soundFx.playSupport();
                      onUseConsumable(idx);
                    }}
                    data-testid={`belt-consumable-${idx}`}
                    className="w-full p-1.5 rounded-lg bg-[#20293D] hover:bg-[#2A3752] border border-[#C8A24A]/30 flex items-center gap-2 text-left transition-colors cursor-pointer disabled:opacity-45"
                  >
                    <kbd className="hidden lg:inline-flex items-center justify-center w-4 h-4 rounded bg-[#E2C275] text-[#0E1525] font-mono-tabular text-[10px] font-black shrink-0">
                      {5 + idx}
                    </kbd>
                    <ItemArtSvg artId={item.artId} className="w-7 h-7 rounded shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#F5EFE2] truncate">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-slate-300 truncate">{item.description}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-white/10 pt-2">
            <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#E2C275]/85 mb-1">
              Battle Ledger
            </div>
            <div className="space-y-1 max-h-[76px] overflow-y-auto archival-scroll pr-1 text-[10px]">
              {combat.log
                .slice(-5)
                .reverse()
                .map((entry) => (
                  <div
                    key={entry.id}
                    className={
                      entry.tone === 'combo'
                        ? 'text-amber-300 font-semibold'
                        : entry.tone === 'enemy'
                        ? 'text-red-300'
                        : entry.tone === 'ally'
                        ? 'text-emerald-300'
                        : 'text-slate-300'
                    }
                  >
                    • {entry.text}
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
