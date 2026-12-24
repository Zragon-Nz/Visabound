import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Compass,
  Crosshair,
  Crown,
  Eye,
  Flame,
  HeartPulse,
  HelpCircle,
  Keyboard,
  MapPin,
  Package,
  Scale,
  ShieldAlert,
  Sparkles,
  Store,
  Swords,
  X,
} from 'lucide-react';
import {
  COURIER_MAP,
  WORLD_CLEARANCE_MISSIONS,
  WORLD_MAP,
  WORLD_TOUCHDOWN_LORE,
} from '../../game/data';
import {
  computeAllFogRings,
  getAccessibleNodeIds,
  getRunSquadIds,
  getWorldMissionCompletedCount,
} from '../../game/engine';
import {
  FogRingState,
  MapNodeType,
  PlayerSaveState,
  RunState,
  WardMapNode,
  WorldId,
} from '../../game/types';
import { soundFx } from '../../utils/audio';
import { WORLD_PHOTO_ATLAS } from '../../utils/worldArt';
import { WorldCrestSvg } from '../ArtAssets';
import { CharacterSprite2D } from '../Sprites2D';

interface WardMapViewProps {
  run: RunState;
  save: PlayerSaveState;
  onSelectNode: (nodeId: string) => void;
  onUseScoutFlare: () => void;
  onDismissTouchdown?: () => void;
  onOpenSynergyManual?: () => void;
  onOpenHandbook?: () => void;
  isModalBlocked?: boolean;
}

const WORLD_DIORAMA_THEME: Record<
  WorldId,
  {
    skyBg: string;
    cliffTop: string;
    cliffSide: string;
    cliffDeep: string;
    rimBorder: string;
    routeTrail: string;
    cloudBase: string;
    cloudMid: string;
    cloudHighlight: string;
    sunWash: string;
  }
> = {
  'world-1': {
    skyBg:
      'radial-gradient(ellipse 85% 65% at 50% 18%, #2C3958 0%, #161E31 55%, #0B0F1A 100%)',
    cliffTop: '#363E4F',
    cliffSide: '#252B3B',
    cliffDeep: '#121622',
    rimBorder: '#D4B05E',
    routeTrail: '#C8A24A',
    cloudBase: '#232C40',
    cloudMid: '#9DA9C2',
    cloudHighlight: '#F5EFE2',
    sunWash: 'rgba(246, 224, 168, 0.16)',
  },
  'world-2': {
    skyBg:
      'radial-gradient(ellipse 85% 65% at 50% 18%, #1C566E 0%, #0E2F42 58%, #071724 100%)',
    cliffTop: '#1E5466',
    cliffSide: '#123847',
    cliffDeep: '#091E29',
    rimBorder: '#67E8F9',
    routeTrail: '#5EEAD4',
    cloudBase: '#184457',
    cloudMid: '#72BAC9',
    cloudHighlight: '#E0F9FC',
    sunWash: 'rgba(147, 238, 232, 0.16)',
  },
  'world-3': {
    skyBg:
      'radial-gradient(ellipse 85% 65% at 50% 18%, #57231A 0%, #28110E 58%, #120808 100%)',
    cliffTop: '#45251F',
    cliffSide: '#2C1612',
    cliffDeep: '#150908',
    rimBorder: '#FB923C',
    routeTrail: '#FDBA74',
    cloudBase: '#3A1E1A',
    cloudMid: '#B0745D',
    cloudHighlight: '#FBE4CF',
    sunWash: 'rgba(251, 146, 60, 0.18)',
  },
  'world-4': {
    skyBg:
      'radial-gradient(ellipse 85% 65% at 50% 18%, #1D4F3C 0%, #102D23 58%, #071510 100%)',
    cliffTop: '#1E4C3B',
    cliffSide: '#123327',
    cliffDeep: '#091C15',
    rimBorder: '#6EE7B7',
    routeTrail: '#A7F3D0',
    cloudBase: '#173E31',
    cloudMid: '#6EB89B',
    cloudHighlight: '#E2FCEB',
    sunWash: 'rgba(110, 231, 183, 0.16)',
  },
};

function getNodeVisual(type: MapNodeType) {
  switch (type) {
    case 'boss':
      return {
        icon: Crown,
        plinthTop: '#991B1B',
        plinthSide: '#570F0F',
        ring: '#FBBF24',
        auraColor: 'rgba(239, 68, 68, 0.58)',
        hintLabel: 'Sovereign Threat',
      };
    case 'elite':
      return {
        icon: ShieldAlert,
        plinthTop: '#9A3412',
        plinthSide: '#5A1E0A',
        ring: '#FB923C',
        auraColor: 'rgba(234, 88, 12, 0.52)',
        hintLabel: 'Elite Garrison Aura',
      };
    case 'skirmish':
      return {
        icon: Swords,
        plinthTop: '#7F1D1D',
        plinthSide: '#450E0E',
        ring: '#FCA5A5',
        auraColor: 'rgba(220, 38, 38, 0.45)',
        hintLabel: 'Hostile Patrol Aura',
      };
    case 'shop':
      return {
        icon: Store,
        plinthTop: '#92400E',
        plinthSide: '#552508',
        ring: '#FDE68A',
        auraColor: 'rgba(245, 158, 11, 0.48)',
        hintLabel: 'Merchant Haven Aura',
      };
    case 'customs':
      return {
        icon: Package,
        plinthTop: '#1E40AF',
        plinthSide: '#112569',
        ring: '#93C5FD',
        auraColor: 'rgba(245, 158, 11, 0.46)',
        hintLabel: 'Customs Cache Aura',
      };
    case 'sanctuary':
      return {
        icon: HeartPulse,
        plinthTop: '#065F46',
        plinthSide: '#03392A',
        ring: '#6EE7B7',
        auraColor: 'rgba(52, 211, 153, 0.48)',
        hintLabel: 'Campfire Sanctuary Aura',
      };
    case 'shrine':
      return {
        icon: Scale,
        plinthTop: '#5B21B6',
        plinthSide: '#34116B',
        ring: '#DDD6FE',
        auraColor: 'rgba(139, 92, 246, 0.5)',
        hintLabel: 'Oath Shrine Aura',
      };
    case 'anomaly':
      return {
        icon: Sparkles,
        plinthTop: '#6D28D9',
        plinthSide: '#3E1580',
        ring: '#E9D5FF',
        auraColor: 'rgba(167, 139, 250, 0.52)',
        hintLabel: 'Rift Anomaly Aura',
      };
  }
}

export const WardMapView: React.FC<WardMapViewProps> = ({
  run,
  save,
  onSelectNode,
  onUseScoutFlare,
  onDismissTouchdown,
  onOpenSynergyManual,
  onOpenHandbook,
  isModalBlocked = false,
}) => {
  const world = WORLD_MAP[run.worldId] ?? WORLD_MAP['world-1'];
  const theme = WORLD_DIORAMA_THEME[run.worldId] ?? WORLD_DIORAMA_THEME['world-1'];
  const photoAtlas = WORLD_PHOTO_ATLAS[run.worldId] ?? WORLD_PHOTO_ATLAS['world-1'];
  const touchdownLore = WORLD_TOUCHDOWN_LORE[run.worldId] ?? WORLD_TOUCHDOWN_LORE['world-1'];

  const accessibleList = useMemo(() => getAccessibleNodeIds(run), [run]);
  const accessibleIds = useMemo(() => new Set(accessibleList), [accessibleList]);
  const fogRings = useMemo(() => computeAllFogRings(run), [run]);
  const squadIds = useMemo(() => getRunSquadIds(run, save), [run, save]);
  const leaderId = useMemo(() => {
    const firstAlive = squadIds.find((cid) => (run.squadHp[cid]?.hp ?? 0) > 0);
    return firstAlive ?? squadIds[0] ?? 'kael-vance';
  }, [squadIds, run.squadHp]);

  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);
  const [mobilePreviewNodeId, setMobilePreviewNodeId] = useState<string | null>(null);
  const [passportOpen, setPassportOpen] = useState(false);
  const [legendExpanded, setLegendExpanded] = useState(true);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [hoppingToNodeId, setHoppingToNodeId] = useState<string | null>(null);
  const [flareActive, setFlareActive] = useState(false);
  const [localTouchdownDismissed, setLocalTouchdownDismissed] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [photoLoaded, setPhotoLoaded] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const lastFlareTickRef = useRef(run.scoutFlareFlashTick ?? 0);
  const hopTimerRef = useRef<number | null>(null);
  const panScrollRef = useRef<HTMLDivElement | null>(null);
  const passportDrawerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPhotoFailed(false);
    setPhotoLoaded(false);
  }, [run.worldId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const showTouchdownCard =
    run.ward === 1 &&
    !run.lastClearedNodeId &&
    !run.touchdownBannerSeen &&
    !localTouchdownDismissed;

  const prefersReduced =
    save.settings.vfxIntensity === 'reduced' ||
    (typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const parallaxEnabled = save.settings.mapParallax && !prefersReduced && !isMobile;

  useEffect(() => {
    if ((run.scoutFlareFlashTick ?? 0) > lastFlareTickRef.current) {
      lastFlareTickRef.current = run.scoutFlareFlashTick ?? 0;
      setFlareActive(true);
      const id = window.setTimeout(() => setFlareActive(false), 1150);
      return () => window.clearTimeout(id);
    }
  }, [run.scoutFlareFlashTick]);

  useEffect(() => {
    return () => {
      if (hopTimerRef.current) window.clearTimeout(hopTimerRef.current);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!parallaxEnabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -ny * 6.5,
      ry: nx * 8.5,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const leaderCoords = useMemo(() => {
    if (hoppingToNodeId) {
      const target = run.nodes.find((n) => n.id === hoppingToNodeId);
      if (target) return { x: target.x, y: target.y };
    }
    if (run.lastClearedNodeId) {
      const last = run.nodes.find((n) => n.id === run.lastClearedNodeId);
      if (last) return { x: last.x, y: last.y };
    }
    const startNode = run.nodes.find((n) => n.column === 0);
    return startNode ? { x: Math.max(4, startNode.x - 4), y: startNode.y } : { x: 6, y: 50 };
  }, [run.nodes, run.lastClearedNodeId, hoppingToNodeId]);

  const centerOnSquad = (smooth = true) => {
    const el = panScrollRef.current;
    if (!el) return;
    const targetX = (Math.max(11, Math.min(85, leaderCoords.x)) / 100) * el.scrollWidth;
    const left = Math.max(0, targetX - el.clientWidth * 0.42);
    el.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' });
  };

  useEffect(() => {
    if (!isMobile) return;
    const id = window.setTimeout(() => centerOnSquad(false), 60);
    return () => window.clearTimeout(id);
  }, [isMobile, leaderCoords.x, run.ward]);

  const enterNodeNow = useCallback(
    (node: WardMapNode) => {
      if (!accessibleIds.has(node.id) || hoppingToNodeId) return;
      soundFx.playClick();
      setMobilePreviewNodeId(null);
      if (showTouchdownCard) {
        setLocalTouchdownDismissed(true);
        onDismissTouchdown?.();
      }
      if (prefersReduced) {
        onSelectNode(node.id);
        return;
      }
      setHoppingToNodeId(node.id);
      hopTimerRef.current = window.setTimeout(() => {
        setHoppingToNodeId(null);
        onSelectNode(node.id);
      }, 320);
    },
    [accessibleIds, hoppingToNodeId, showTouchdownCard, onDismissTouchdown, prefersReduced, onSelectNode]
  );

  // Auto-initialize & re-sync focusedNodeId to first accessible node whenever frontier advances
  const accessibleNodesSorted = useMemo(() => {
    return run.nodes
      .filter((n) => accessibleIds.has(n.id))
      .sort((a, b) => a.column - b.column || a.y - b.y);
  }, [run.nodes, accessibleIds]);

  const revealedNodesSorted = useMemo(() => {
    return run.nodes
      .filter((n) => fogRings[n.id] !== 'uncharted')
      .sort((a, b) => a.column - b.column || a.y - b.y);
  }, [run.nodes, fogRings]);

  useEffect(() => {
    if (accessibleNodesSorted.length === 0) return;
    if (!focusedNodeId || !accessibleIds.has(focusedNodeId)) {
      setFocusedNodeId(accessibleNodesSorted[0].id);
    }
  }, [accessibleNodesSorted, accessibleIds, run.ward, run.lastClearedNodeId]);

  const scrollNodeIntoView = useCallback((node: WardMapNode) => {
    const el = panScrollRef.current;
    if (!el) return;
    const clampedX = Math.max(15, Math.min(85, node.x));
    const targetX = (clampedX / 100) * el.scrollWidth;
    const left = Math.max(0, targetX - el.clientWidth * 0.5);
    el.scrollTo({ left, behavior: prefersReduced ? 'auto' : 'smooth' });
  }, [prefersReduced]);

  // Full Mouse-Free Keyboard Navigation on the 3D Planet Map
  useEffect(() => {
    if (isModalBlocked) return;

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

      const key = e.key;
      const lower = key.toLowerCase();

      // Pocket Passport open: Esc closes, ArrowUp/Down scrolls drawer, P closes
      if (passportOpen) {
        if (key === 'Escape' || lower === 'p') {
          e.preventDefault();
          soundFx.playPageFlip();
          setPassportOpen(false);
        } else if (key === 'ArrowDown' || lower === 's') {
          e.preventDefault();
          passportDrawerRef.current?.scrollBy({ top: 72, behavior: 'smooth' });
        } else if (key === 'ArrowUp' || lower === 'w') {
          e.preventDefault();
          passportDrawerRef.current?.scrollBy({ top: -72, behavior: 'smooth' });
        }
        return;
      }

      if (key === 'Escape') {
        if (mobilePreviewNodeId) {
          e.preventDefault();
          setMobilePreviewNodeId(null);
          return;
        }
        if (showTouchdownCard) {
          e.preventDefault();
          setLocalTouchdownDismissed(true);
          onDismissTouchdown?.();
          return;
        }
        return;
      }

      if (lower === 'p') {
        e.preventDefault();
        soundFx.playPageFlip();
        setPassportOpen(true);
        return;
      }

      if (lower === 'f') {
        if (run.scoutFlares > 0) {
          e.preventDefault();
          soundFx.playStamp();
          onUseScoutFlare();
        }
        return;
      }

      if (lower === 'm' && onOpenSynergyManual) {
        e.preventDefault();
        soundFx.playClick();
        onOpenSynergyManual();
        return;
      }

      if (lower === 'h' && onOpenHandbook) {
        e.preventDefault();
        soundFx.playClick();
        onOpenHandbook();
        return;
      }

      if (hoppingToNodeId) return;

      // Tab jumps strictly among accessible next nodes
      if (key === 'Tab' && accessibleNodesSorted.length > 0) {
        e.preventDefault();
        const curIdx = accessibleNodesSorted.findIndex((n) => n.id === focusedNodeId);
        const dir = e.shiftKey ? -1 : 1;
        const nextIdx =
          curIdx < 0
            ? 0
            : (curIdx + dir + accessibleNodesSorted.length) % accessibleNodesSorted.length;
        const nextNode = accessibleNodesSorted[nextIdx];
        soundFx.playClick();
        setFocusedNodeId(nextNode.id);
        scrollNodeIntoView(nextNode);
        return;
      }

      // ArrowUp/Down or W/S cycles vertical sibling branches sorted by y
      if (key === 'ArrowUp' || key === 'ArrowDown' || lower === 'w' || lower === 's') {
        e.preventDefault();
        const dir = key === 'ArrowUp' || lower === 'w' ? -1 : 1;
        const current = run.nodes.find((n) => n.id === focusedNodeId) ?? accessibleNodesSorted[0];
        const pool =
          current && !accessibleIds.has(current.id)
            ? revealedNodesSorted.filter((n) => n.column === current.column)
            : accessibleNodesSorted.length > 0
            ? accessibleNodesSorted
            : revealedNodesSorted;
        if (pool.length === 0) return;
        const sortedByY = [...pool].sort((a, b) => a.y - b.y);
        const curIdx = sortedByY.findIndex((n) => n.id === focusedNodeId);
        const nextIdx =
          curIdx < 0 ? 0 : (curIdx + dir + sortedByY.length) % sortedByY.length;
        const nextNode = sortedByY[nextIdx];
        soundFx.playClick();
        setFocusedNodeId(nextNode.id);
        scrollNodeIntoView(nextNode);
        return;
      }

      // ArrowLeft/Right or A/D cycles revealed columns (or revealed nodes)
      if (key === 'ArrowLeft' || key === 'ArrowRight' || lower === 'a' || lower === 'd') {
        e.preventDefault();
        const dir = key === 'ArrowLeft' || lower === 'a' ? -1 : 1;
        if (revealedNodesSorted.length === 0) return;
        const current = run.nodes.find((n) => n.id === focusedNodeId) ?? accessibleNodesSorted[0];
        if (!current) {
          setFocusedNodeId(revealedNodesSorted[0].id);
          return;
        }
        const cols = Array.from(new Set(revealedNodesSorted.map((n) => n.column))).sort(
          (a, b) => a - b
        );
        const colIdx = cols.indexOf(current.column);
        const nextCol = cols[(colIdx + dir + cols.length) % cols.length];
        const candidates = revealedNodesSorted.filter((n) => n.column === nextCol);
        // Prefer accessible node in target column, else closest y
        const best =
          candidates.find((n) => accessibleIds.has(n.id)) ??
          candidates.reduce((acc, n) =>
            Math.abs(n.y - current.y) < Math.abs(acc.y - current.y) ? n : acc
          );
        soundFx.playClick();
        setFocusedNodeId(best.id);
        scrollNodeIntoView(best);
        return;
      }

      // Enter / Space travels to focused accessible node (or jumps to first accessible if inspecting elsewhere)
      if (key === 'Enter' || key === ' ') {
        if (target && target.tagName === 'BUTTON' && !target.getAttribute('data-testid')?.startsWith('map-node-')) {
          return;
        }
        const current = run.nodes.find((n) => n.id === focusedNodeId);
        if (current && accessibleIds.has(current.id)) {
          e.preventDefault();
          enterNodeNow(current);
        } else if (accessibleNodesSorted.length > 0) {
          e.preventDefault();
          const firstAcc = accessibleNodesSorted[0];
          setFocusedNodeId(firstAcc.id);
          scrollNodeIntoView(firstAcc);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isModalBlocked,
    passportOpen,
    mobilePreviewNodeId,
    showTouchdownCard,
    onDismissTouchdown,
    run.scoutFlares,
    run.nodes,
    onUseScoutFlare,
    onOpenSynergyManual,
    onOpenHandbook,
    hoppingToNodeId,
    accessibleNodesSorted,
    revealedNodesSorted,
    accessibleIds,
    focusedNodeId,
    scrollNodeIntoView,
    enterNodeNow,
  ]);

  const handleNodeClick = (node: WardMapNode) => {
    if (hoppingToNodeId) return;
    setFocusedNodeId(node.id);
    if (isMobile) {
      soundFx.playClick();
      setMobilePreviewNodeId(node.id);
      return;
    }
    if (!accessibleIds.has(node.id)) return;
    enterNodeNow(node);
  };

  const inspectedNode = useMemo(() => {
    const id = hoveredNodeId ?? focusedNodeId;
    return id ? run.nodes.find((n) => n.id === id) ?? null : null;
  }, [run.nodes, hoveredNodeId, focusedNodeId]);
  const mobilePreviewNode = useMemo(
    () => run.nodes.find((n) => n.id === mobilePreviewNodeId) ?? null,
    [run.nodes, mobilePreviewNodeId]
  );

  const worldMissions = WORLD_CLEARANCE_MISSIONS[run.worldId];
  const worldMissionProg = save.worldMissionProgress?.[run.worldId];
  const missionsDoneCount = getWorldMissionCompletedCount(save, run.worldId);
  const wardTitle =
    world.wardNames[(run.ward - 1) % world.wardNames.length] ?? `Ward ${run.ward}`;
  const baseTiltDeg = isMobile ? 12 : 25;

  return (
    <div
      className="relative w-full min-h-[calc(100dvh-64px)] overflow-x-clip flex flex-col justify-between select-none"
      style={{ background: theme.skyBg }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      data-testid="planet-map-viewport"
    >
      {/* Distant Atmospheric Real-World Horizon Wash (with resilient fallback) */}
      {!photoFailed ? (
        <img
          src={photoAtlas.url}
          alt=""
          aria-hidden="true"
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
          onError={() => setPhotoFailed(true)}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-28 scale-105"
          style={{ filter: `${photoAtlas.atlasFilter} blur(8px)` }}
        />
      ) : (
        <div
          className="absolute inset-0 pointer-events-none opacity-65"
          style={{ background: photoAtlas.fallbackGradient }}
        />
      )}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 75% 65% at 50% 48%, transparent 15%, rgba(7, 10, 18, 0.78) 100%)',
        }}
      />

      {/* Scout Flare Sky Streak Overlay */}
      {flareActive && (
        <div className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center">
          <div className="w-[78vw] h-1.5 rounded-full bg-gradient-to-r from-transparent via-amber-200 to-amber-500 shadow-[0_0_32px_10px_rgba(251,191,36,0.85)] animate-ping" />
        </div>
      )}

      {/* ================================================================== */}
      {/* TOP FLOATING WORLD ATLAS HEADER RIBBON                             */}
      {/* ================================================================== */}
      <div className="relative z-20 w-full max-w-[1360px] mx-auto px-3 sm:px-6 pt-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-sm bg-[#121722]/90 border border-[#D4B05E]/55 shadow-xl">
          <WorldCrestSvg worldId={run.worldId} className="w-7 h-7 shrink-0" />
          <div className="leading-tight">
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E2C275]">
              {world.shortName} · Ward {run.ward}/3 {run.hazardTier > 0 ? `· Hazard H${run.hazardTier}` : ''}
            </div>
            <div className="font-serif text-sm sm:text-base font-bold text-[#F6F2E9]">
              {wardTitle}
            </div>
          </div>
        </div>

        {/* Right Floating Tactical Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {run.extraFogVision > 0 && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-emerald-950/90 border border-emerald-400/55 text-emerald-200 font-mono text-[10px] font-bold uppercase tracking-wider shadow-md">
              <Eye className="w-3.5 h-3.5 text-emerald-300" />
              <span>AGI Scout +1 Ring</span>
            </div>
          )}

          <button
            type="button"
            disabled={run.scoutFlares <= 0}
            onClick={() => {
              if (run.scoutFlares <= 0) return;
              soundFx.playUltimateFanfare();
              onUseScoutFlare();
            }}
            data-testid="scout-flare-btn"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border font-mono text-[11px] font-bold uppercase tracking-wider shadow-lg transition-all whitespace-nowrap ${
              run.scoutFlares > 0
                ? 'bg-amber-600/95 hover:bg-amber-500 border-amber-200 text-[#121622] cursor-pointer'
                : 'bg-[#121827]/80 border-slate-700 text-slate-500 cursor-not-allowed'
            }`}
            title="Launch a Scout Flare to permanently clear the next Fog-of-War ring ahead"
          >
            <Flame className="w-3.5 h-3.5 shrink-0" />
            <span>Scout Flare ×{run.scoutFlares}</span>
          </button>

          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#121722]/90 border border-[#D4B05E]/40 text-[#E2C275] font-mono text-[10px] tracking-wider shadow-md">
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span>Edict: {run.activeEdict.name}</span>
          </div>
        </div>
      </div>

      {/* ================================================================== */}
      {/* DISMISSIBLE 2-LINE WORLD TOUCHDOWN STORY CARD                      */}
      {/* ================================================================== */}
      {showTouchdownCard && (
        <div
          className="relative z-30 w-full max-w-[680px] mx-auto px-3 sm:px-4 pt-2"
          data-testid="world-touchdown-card"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-sm bg-[#F6F2E9]/96 text-[#1A1614] border-2 border-[#C8A24A] shadow-[0_14px_32px_rgba(0,0,0,0.55)]">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-sm bg-[#141C2B] text-[#E2C275] flex items-center justify-center shrink-0 mt-0.5 border border-[#C8A24A]/60">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8C6B28] font-bold">
                  TOUCHDOWN LOG · GATE {touchdownLore.gateCode}
                </div>
                <p className="font-serif text-xs sm:text-[13px] font-semibold text-[#1A1614] leading-snug">
                  {touchdownLore.headline}
                </p>
                <p className="text-[11px] sm:text-xs text-[#4A3F32] leading-snug mt-0.5">
                  {touchdownLore.caption}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setLocalTouchdownDismissed(true);
                onDismissTouchdown?.();
              }}
              data-testid="dismiss-touchdown-btn"
              className="shrink-0 self-end sm:self-center px-3 py-1.5 rounded-sm bg-[#141C2B] hover:bg-[#1E2A40] text-[#E2C275] font-mono text-[10px] font-bold uppercase tracking-wider border border-[#C8A24A]/60 cursor-pointer"
            >
              Chart Route
            </button>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* FULL-VIEWPORT SCULPTED 3D FLOATING ISLAND DIORAMA                  */}
      {/* Touch-pannable horizontal scroll wrapper on mobile (<640px);       */}
      {/* CRITICAL: NO overflow-hidden on preserve-3d ancestors!             */}
      {/* ================================================================== */}
      <div
        ref={panScrollRef}
        className="relative z-10 flex-1 w-full overflow-x-auto sm:overflow-visible no-scrollbar flex items-center sm:justify-center px-3 sm:px-6 py-2 sm:py-2.5"
      >
        <div
          className="shrink-0 w-[680px] sm:w-full sm:max-w-[1180px] flex items-center justify-center"
          style={{
            perspective: '1320px',
            perspectiveOrigin: '50% 44%',
          }}
        >
          <div
            className="relative w-full h-[380px] sm:h-[430px] lg:h-[445px] xl:h-[470px] transition-transform duration-200 ease-out"
            style={{
              transformStyle: 'preserve-3d',
              transform: `rotateX(${baseTiltDeg + tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }}
          >
            {/* Floating Diorama Ground Shadow */}
            <div
              className="absolute -inset-x-6 top-16 -bottom-16 rounded-[44px] pointer-events-none"
              style={{
                transform: 'translateZ(-76px)',
                background:
                  'radial-gradient(ellipse at 50% 50%, rgba(2, 4, 12, 0.88) 34%, rgba(2, 4, 12, 0.28) 72%, transparent 100%)',
                filter: 'blur(24px)',
              }}
            />

            {/* Sculpted Deep Basalt Under-Cliff Tier 2 */}
            <div
              className="absolute inset-x-4 top-8 -bottom-10 rounded-[28px] pointer-events-none"
              style={{
                transform: 'translateZ(-36px)',
                background: `linear-gradient(180deg, ${theme.cliffSide} 0%, ${theme.cliffDeep} 100%)`,
                borderBottom: '8px solid #060810',
                boxShadow: '0 26px 44px rgba(0,0,0,0.8)',
              }}
            />

            {/* Carved Stone & Brass Rim Side-Wall Tier 1 with Warm Sunlit Top-Left Bevel */}
            <div
              className="absolute inset-x-1 top-3 -bottom-5 rounded-[26px] pointer-events-none border-b-[14px]"
              style={{
                transform: 'translateZ(-17px)',
                background: `linear-gradient(155deg, ${theme.cliffTop} 0%, ${theme.cliffSide} 52%, ${theme.cliffDeep} 100%)`,
                borderColor: theme.cliffDeep,
                boxShadow: `inset 2px 2px 0 rgba(255, 240, 200, 0.32), inset 0 -8px 16px rgba(0,0,0,0.68), 0 0 0 2px ${theme.rimBorder}55`,
              }}
            />

            {/* ============================================================== */}
            {/* FLOATING MINIATURE ISLAND DECK (ARCHIVAL REAL-WORLD PHOTO MAP) */}
            {/* ============================================================== */}
            <div
              className="relative w-full h-full rounded-[24px] border-[3px]"
              style={{
                transformStyle: 'preserve-3d',
                borderColor: `${theme.rimBorder}CC`,
                backgroundColor: theme.cliffTop,
                boxShadow: `inset 2px 2px 0 rgba(255,244,214,0.42), inset -2px -4px 12px rgba(8,6,4,0.5), inset 0 -18px 34px rgba(10,8,6,0.52), 0 0 44px ${theme.rimBorder}35`,
              }}
            >
              {/* Clipped Inner Archival Photograph Surface (NO preserve-3d here so clipping is clean!) */}
              <div
                className="absolute inset-0 rounded-[21px] overflow-hidden pointer-events-none"
                style={{ background: photoAtlas.fallbackGradient }}
              >
                {!photoFailed && (
                  <img
                    src={photoAtlas.url}
                    alt={photoAtlas.alt}
                    draggable={false}
                    crossOrigin="anonymous"
                    referrerPolicy="no-referrer"
                    onLoad={() => setPhotoLoaded(true)}
                    onError={() => setPhotoFailed(true)}
                    className={`w-full h-full object-cover object-center scale-[1.03] transition-opacity duration-500 ${
                      photoLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                    style={{ filter: photoAtlas.atlasFilter }}
                  />
                )}
                {/* Cartographic Archival Wash + Topo Contours */}
                <div
                  className="absolute inset-0"
                  style={{ background: photoAtlas.cartoTint }}
                />
                <svg
                  viewBox="0 0 1000 500"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full opacity-25"
                  aria-hidden="true"
                >
                  <path
                    d="M-20 110 Q180 65 360 120 T720 95 T1020 130"
                    fill="none"
                    stroke={photoAtlas.contourHex}
                    strokeWidth="1.2"
                  />
                  <path
                    d="M-20 260 Q220 215 440 270 T820 230 T1020 265"
                    fill="none"
                    stroke={photoAtlas.contourHex}
                    strokeWidth="1"
                    strokeDasharray="6 6"
                  />
                  <path
                    d="M-20 390 Q260 350 520 405 T1020 375"
                    fill="none"
                    stroke={photoAtlas.contourHex}
                    strokeWidth="1.2"
                  />
                </svg>
                {/* Warm Directional Sunbeam & Edge Relief Vignette */}
                <div
                  className="absolute inset-0"
                  style={{
                    background: `radial-gradient(ellipse 70% 55% at 32% 24%, ${theme.sunWash} 0%, transparent 65%), radial-gradient(ellipse 92% 88% at 50% 50%, transparent 52%, rgba(12, 10, 14, 0.56) 100%)`,
                  }}
                />
                {/* Delicate Hand-Inked Brass Cartographic Atlas Border Frame */}
                <div
                  className="absolute inset-2.5 rounded-[14px] border border-dashed pointer-events-none"
                  style={{ borderColor: `${theme.rimBorder}55` }}
                />
              </div>

            {/* ============================================================ */}
            {/* HAND-INKED CRIMSON & GOLD ROUTE TRAILS BETWEEN NODES         */}
            {/* ============================================================ */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              {run.nodes.map((node) => {
                const srcFog = fogRings[node.id];
                if (srcFog === 'uncharted') return null;
                return node.nextIds.map((nextId) => {
                  const target = run.nodes.find((n) => n.id === nextId);
                  if (!target) return null;
                  const dstFog = fogRings[target.id];
                  if (dstFog === 'uncharted') return null;

                  const isAccessibleEdge =
                    (node.id === run.lastClearedNodeId && accessibleIds.has(target.id)) ||
                    (!run.lastClearedNodeId && node.column === 0 && accessibleIds.has(node.id));
                  const isClearedEdge = node.cleared && target.cleared;
                  const isMistEdge = dstFog === 'scouted' || dstFog === 'boss_horizon';

                  const nx1 = Math.max(15, Math.min(85, node.x));
                  const nx2 = Math.max(15, Math.min(85, target.x));
                  const midX = (nx1 + nx2) / 2;
                  const midY = (node.y + target.y) / 2 - 2.6;
                  const d = `M ${nx1} ${node.y} Q ${midX} ${midY} ${nx2} ${target.y}`;
                  // Compute quadratic bezier tangent & midpoint (t=0.55) for crisp brass directional arrow
                  const tArrow = 0.54;
                  const omt = 1 - tArrow;
                  const ax = omt * omt * nx1 + 2 * omt * tArrow * midX + tArrow * tArrow * nx2;
                  const ay = omt * omt * node.y + 2 * omt * tArrow * midY + tArrow * tArrow * target.y;
                  const tx = 2 * omt * (midX - nx1) + 2 * tArrow * (nx2 - midX);
                  const ty = 2 * omt * (midY - node.y) + 2 * tArrow * (target.y - midY);
                  const arrowDeg = (Math.atan2(ty, tx) * 180) / Math.PI;

                  return (
                    <g key={`${node.id}->${target.id}`}>
                      {/* Dark Sepia Ink Drop-Line for readability over painted terrain */}
                      <path
                        d={d}
                        fill="none"
                        stroke="#1A1614"
                        strokeWidth={isAccessibleEdge ? 1.55 : 1.05}
                        strokeOpacity={isMistEdge ? 0.32 : 0.72}
                        strokeLinecap="round"
                      />
                      {/* Primary Crimson-and-Gold Cartographic Route Stitch */}
                      <path
                        d={d}
                        fill="none"
                        stroke={
                          isAccessibleEdge
                            ? '#FDE047'
                            : isClearedEdge
                            ? '#34D399'
                            : isMistEdge
                            ? '#F5EFE2'
                            : '#D95B43'
                        }
                        strokeWidth={isAccessibleEdge ? 0.9 : isClearedEdge ? 0.7 : 0.55}
                        strokeDasharray={isAccessibleEdge ? '1.8 1.0' : '1.4 1.2'}
                        strokeOpacity={isAccessibleEdge ? 0.98 : isClearedEdge ? 0.9 : isMistEdge ? 0.55 : 0.85}
                        strokeLinecap="round"
                      />
                      {/* Glowing Brass Directional Chevron along Reachable Route */}
                      {isAccessibleEdge && (
                        <g transform={`translate(${ax}, ${ay}) rotate(${arrowDeg})`}>
                          <polygon
                            points="1.45,0 -1.05,-1.15 -0.45,0 -1.05,1.15"
                            fill="#FDE047"
                            stroke="#1A1614"
                            strokeWidth="0.32"
                          />
                        </g>
                      )}
                    </g>
                  );
                });
              })}
            </svg>

            {/* ============================================================ */}
            {/* PAINTERLY VOLUMETRIC FOG-OF-WAR CLOUD BANKS (4 VARIED SILHOUETTES) */}
            {/* ============================================================ */}
            {run.nodes.map((node, fIdx) => {
              const fog: FogRingState = fogRings[node.id];
              if (fog !== 'uncharted') return null;

              // Deterministic hash from node ID so each uncharted cloud picks 1 of 4 distinct silhouettes & orientation
              let hash = 0;
              for (let i = 0; i < node.id.length; i++) {
                hash = (hash * 31 + node.id.charCodeAt(i)) >>> 0;
              }
              const variant = hash % 4;
              const mirrorX = ((hash >> 2) & 1) === 1;
              const driftClass = !prefersReduced
                ? variant % 2 === 0
                  ? 'animate-cloud-drift-a'
                  : 'animate-cloud-drift-b'
                : '';
              const sizeClass =
                variant === 0
                  ? 'w-20 sm:w-36 h-14 sm:h-[88px]'
                  : variant === 1
                  ? 'w-24 sm:w-40 h-14 sm:h-[82px]'
                  : variant === 2
                  ? 'w-20 sm:w-32 h-14 sm:h-[90px]'
                  : 'w-24 sm:w-[152px] h-14 sm:h-[84px]';

              return (
                <div
                  key={`fog-${node.id}`}
                  data-testid={`fog-cloud-variant-${variant}`}
                  className="absolute pointer-events-none"
                  style={{
                    left: `${Math.max(15, Math.min(85, node.x))}%`,
                    top: `${node.y}%`,
                    transform: `translate(-50%, -50%) translateZ(${24 + (variant % 3) * 3}px) rotateX(${-(baseTiltDeg + tilt.rx)}deg)`,
                    zIndex: 18,
                  }}
                >
                  <div
                    className={driftClass}
                    style={{ animationDelay: `${(fIdx % 5) * 0.75}s` }}
                  >
                    <svg
                      viewBox="0 0 180 110"
                      className={`${sizeClass} drop-shadow-[0_12px_14px_rgba(8,6,12,0.68)]`}
                      style={mirrorX ? { transform: 'scaleX(-1)' } : undefined}
                      aria-hidden="true"
                    >
                      <ellipse cx="90" cy="92" rx={variant === 1 ? 74 : 64} ry="13" fill="rgba(10,8,14,0.42)" />

                      {/* Variant 0: Broad Cumulus Bank with Dual Peaks */}
                      {variant === 0 && (
                        <>
                          <path
                            d="M26 76 C12 76 10 56 26 50 C28 34 48 26 66 34 C76 18 106 18 116 34 C136 28 156 40 156 54 C170 58 168 78 150 78 Z"
                            fill={theme.cloudBase}
                            stroke="#1A1614"
                            strokeWidth="1.6"
                            opacity="0.93"
                          />
                          <path
                            d="M32 68 C20 68 18 52 32 48 C36 32 54 26 70 34 C80 20 106 20 114 36 C132 30 148 40 148 54 C160 56 158 70 144 70 Z"
                            fill={theme.cloudMid}
                            opacity="0.88"
                          />
                          <circle cx="56" cy="44" r="18" fill={theme.cloudHighlight} opacity="0.82" />
                          <circle cx="94" cy="36" r="22" fill={theme.cloudHighlight} opacity="0.9" />
                          <circle cx="128" cy="48" r="16" fill={theme.cloudHighlight} opacity="0.78" />
                          <ellipse cx="90" cy="56" rx="50" ry="14" fill={theme.cloudHighlight} opacity="0.68" />
                        </>
                      )}

                      {/* Variant 1: Elongated Wind-Swept Mist Ribbon */}
                      {variant === 1 && (
                        <>
                          <path
                            d="M14 74 C4 72 6 56 22 52 C28 38 46 34 62 40 C78 24 112 26 126 42 C146 38 166 48 168 62 C176 70 166 80 148 80 L30 78 Z"
                            fill={theme.cloudBase}
                            stroke="#1A1614"
                            strokeWidth="1.5"
                            opacity="0.91"
                          />
                          <path
                            d="M24 68 C16 64 20 52 34 50 C44 38 66 38 78 44 C94 30 120 34 132 48 C148 46 158 56 156 66 Z"
                            fill={theme.cloudMid}
                            opacity="0.86"
                          />
                          <ellipse cx="78" cy="44" rx="28" ry="15" fill={theme.cloudHighlight} opacity="0.85" />
                          <ellipse cx="120" cy="52" rx="26" ry="13" fill={theme.cloudHighlight} opacity="0.78" />
                          <ellipse cx="44" cy="60" rx="18" ry="9" fill={theme.cloudHighlight} opacity="0.66" />
                          <path
                            d="M36 66 Q72 58 108 66 T152 62"
                            fill="none"
                            stroke={theme.rimBorder}
                            strokeWidth="1.2"
                            strokeOpacity="0.52"
                            strokeDasharray="5 4"
                          />
                        </>
                      )}

                      {/* Variant 2: High Sculpted Nimbus Spire + Detached Wisp */}
                      {variant === 2 && (
                        <>
                          <path
                            d="M34 78 C20 78 18 58 34 52 C36 34 52 24 68 30 C76 12 104 10 116 28 C134 26 146 42 144 56 C158 62 154 78 136 78 Z"
                            fill={theme.cloudBase}
                            stroke="#1A1614"
                            strokeWidth="1.6"
                            opacity="0.94"
                          />
                          <path
                            d="M42 70 C30 68 30 54 44 50 C48 34 62 28 74 34 C82 18 104 18 112 34 C126 34 136 46 134 58 Z"
                            fill={theme.cloudMid}
                            opacity="0.88"
                          />
                          <circle cx="92" cy="28" r="20" fill={theme.cloudHighlight} opacity="0.92" />
                          <circle cx="62" cy="44" r="16" fill={theme.cloudHighlight} opacity="0.82" />
                          <circle cx="118" cy="46" r="15" fill={theme.cloudHighlight} opacity="0.8" />
                          {/* Detached trailing mist wisp */}
                          <ellipse cx="158" cy="40" rx="14" ry="7" fill={theme.cloudMid} stroke="#1A1614" strokeWidth="1" opacity="0.78" />
                          <ellipse cx="22" cy="42" rx="11" ry="5.5" fill={theme.cloudHighlight} opacity="0.65" />
                        </>
                      )}

                      {/* Variant 3: Twin-Shelf Layered Cartographic Fog Bank */}
                      {variant === 3 && (
                        <>
                          <path
                            d="M20 76 C10 74 12 58 28 54 C32 42 46 38 60 42 C72 28 96 28 108 40 C124 30 148 36 154 52 C168 56 166 76 148 76 Z"
                            fill={theme.cloudBase}
                            stroke="#1A1614"
                            strokeWidth="1.5"
                            opacity="0.92"
                          />
                          <ellipse cx="64" cy="52" rx="30" ry="14" fill={theme.cloudMid} opacity="0.86" />
                          <ellipse cx="122" cy="54" rx="28" ry="15" fill={theme.cloudMid} opacity="0.86" />
                          <circle cx="88" cy="42" r="18" fill={theme.cloudHighlight} opacity="0.88" />
                          <circle cx="128" cy="46" r="16" fill={theme.cloudHighlight} opacity="0.82" />
                          <circle cx="48" cy="52" r="14" fill={theme.cloudHighlight} opacity="0.78" />
                          <path
                            d="M44 62 Q78 54 114 62 T146 58"
                            fill="none"
                            stroke={theme.rimBorder}
                            strokeWidth="1.3"
                            strokeOpacity="0.55"
                            strokeDasharray="3 4"
                          />
                        </>
                      )}
                    </svg>
                  </div>
                </div>
              );
            })}

            {/* ============================================================ */}
            {/* SCULPTED BRASS & WAX-SEAL 3D NODE MEDALLIONS                 */}
            {/* ============================================================ */}
            {run.nodes.map((node) => {
              const fog: FogRingState = fogRings[node.id];
              if (fog === 'uncharted') return null;

              const vis = getNodeVisual(node.type);
              const Icon = vis.icon;
              const isAccessible = accessibleIds.has(node.id);
              const isCleared = node.cleared;
              const isBoss = node.type === 'boss';
              const isScouted = fog === 'scouted';
              const isBossHorizon = fog === 'boss_horizon';
              const isFocused = focusedNodeId === node.id;

              return (
                <div
                  key={node.id}
                  className="absolute"
                  style={{
                    left: `${Math.max(15, Math.min(85, node.x))}%`,
                    top: `${node.y}%`,
                    transformStyle: 'preserve-3d',
                    transform: `translate(-50%, -50%) translateZ(${
                      isFocused ? 28 : isAccessible ? 24 : isBoss ? 24 : isScouted ? 12 : 16
                    }px)`,
                    zIndex: isFocused ? 31 : isAccessible ? 28 : isBoss ? 26 : 16,
                  }}
                >
                  {/* Grounded Ambient Occlusion Shadow Beneath Plinth */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                    style={{
                      width: isBoss ? '74px' : '58px',
                      height: isBoss ? '52px' : '40px',
                      transform: 'translate(-50%, -32%) translateZ(-12px)',
                      background: isAccessible
                        ? 'radial-gradient(ellipse at center, rgba(6,8,14,0.82) 15%, rgba(6,8,14,0.34) 58%, transparent 78%)'
                        : 'radial-gradient(ellipse at center, rgba(6,8,14,0.68) 12%, transparent 76%)',
                    }}
                  />

                  {/* Animated Golden Brass Compass Reticle for Keyboard-Focused Node */}
                  {isFocused && !isMobile && (
                    <div
                      aria-hidden="true"
                      data-testid="map-focus-reticle"
                      className="pointer-events-none absolute -inset-3.5 rounded-full border-2 border-dashed border-[#FDE047] shadow-[0_0_22px_rgba(253,224,71,0.72)]"
                    >
                      <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-[#FDE047] border border-[#1A1614]" />
                      <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-[#FDE047] border border-[#1A1614]" />
                      <span className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-2 h-2 rotate-45 bg-[#FDE047] border border-[#1A1614]" />
                      <span className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2 h-2 rotate-45 bg-[#FDE047] border border-[#1A1614]" />
                    </div>
                  )}

                  {/* Floating [ENTER] TRAVEL Tooltip Below Node Label (never occluded by leader standee) */}
                  {isFocused && isAccessible && !isMobile && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-full mt-8 whitespace-nowrap z-40"
                      style={{
                        transform: `translateX(-50%) rotateX(${-(baseTiltDeg + tilt.rx)}deg)`,
                      }}
                    >
                      <div className="px-2 py-0.5 rounded bg-[#121722]/96 border border-[#FDE047] text-[#FDE047] font-mono text-[10px] font-black tracking-wider shadow-[0_6px_16px_rgba(0,0,0,0.85)] flex items-center gap-1">
                        <kbd className="px-1 py-[1px] rounded bg-[#FDE047] text-[#0E1525] text-[10px] font-black">
                          ENTER
                        </kbd>
                        <span>TRAVEL</span>
                      </div>
                    </div>
                  )}

                  {(isAccessible || isScouted || isBossHorizon) && (
                    <div
                      className={`absolute -inset-3 rounded-full pointer-events-none ${
                        isAccessible || isBossHorizon ? 'animate-pulse' : ''
                      }`}
                      style={{
                        background: `radial-gradient(circle, ${
                          isAccessible ? 'rgba(253, 224, 71, 0.58)' : vis.auraColor
                        } 0%, transparent 72%)`,
                      }}
                    />
                  )}

                  <button
                    type="button"
                    disabled={(!isMobile && !isAccessible) || Boolean(hoppingToNodeId)}
                    onClick={() => handleNodeClick(node)}
                    onMouseEnter={() => {
                      setHoveredNodeId(node.id);
                      if (isAccessible) setFocusedNodeId(node.id);
                    }}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    data-testid={`map-node-${node.id}`}
                    data-fog-ring={fog}
                    data-accessible={isAccessible ? 'true' : 'false'}
                    data-focused={isFocused ? 'true' : 'false'}
                    className={`relative flex items-center justify-center rounded-full border-2 transition-transform duration-150 min-w-[44px] min-h-[44px] ${
                      isBoss
                        ? 'w-14 h-14 sm:w-16 sm:h-16'
                        : 'w-12 h-12'
                    } ${
                      isAccessible
                        ? 'cursor-pointer hover:scale-110 active:scale-95 ring-2 ring-[#FDE047]/90 ring-offset-2 ring-offset-transparent'
                        : isMobile
                        ? 'cursor-pointer'
                        : 'cursor-default'
                    }`}
                    style={{
                      background: isScouted
                        ? 'linear-gradient(155deg, rgba(28,32,44,0.88) 0%, rgba(14,17,24,0.94) 100%)'
                        : isBossHorizon
                        ? 'linear-gradient(155deg, rgba(135,28,28,0.86) 0%, rgba(36,10,12,0.95) 100%)'
                        : isCleared
                        ? 'linear-gradient(155deg, #065F46 0%, #022C22 100%)'
                        : `linear-gradient(155deg, ${vis.plinthTop} 0%, ${vis.plinthSide} 100%)`,
                      borderColor: isCleared
                        ? '#34D399'
                        : isAccessible
                        ? '#FDE047'
                        : vis.ring,
                      boxShadow: isAccessible
                        ? `0 7px 0 ${vis.plinthSide}, 0 12px 24px rgba(0,0,0,0.72), 0 0 20px rgba(253,224,71,0.55)`
                        : `0 6px 0 ${isScouted ? '#10131C' : vis.plinthSide}, 0 10px 18px rgba(0,0,0,0.62)`,
                      opacity: isScouted ? 0.88 : isBossHorizon ? 0.86 : isCleared ? 0.92 : 1,
                    }}
                  >
                    {isCleared ? (
                      <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-300" />
                    ) : isScouted ? (
                      <HelpCircle className="w-5 h-5 text-[#F6F2E9]/90" />
                    ) : (
                      <Icon
                        className={`${
                          isBoss ? 'w-7 h-7 sm:w-8 sm:h-8' : 'w-4 h-4 sm:w-5 sm:h-5'
                        } text-[#F6F2E9] drop-shadow`}
                      />
                    )}
                  </button>

                  {/* Dynamically Counter-Rotated Brass-Trimmed Cartographic Node Badge */}
                  <div
                    className="absolute left-1/2 top-full mt-2 pointer-events-none whitespace-nowrap"
                    style={{
                      transform: `translateX(-50%) rotateX(${-(baseTiltDeg + tilt.rx)}deg)`,
                    }}
                  >
                    <div
                      className={`relative px-2.5 py-0.5 rounded-[3px] font-mono text-[10px] font-bold tracking-[0.12em] shadow-[0_6px_14px_rgba(0,0,0,0.75)] border ${
                        isAccessible
                          ? 'bg-[#121722]/96 border-[#FDE047]/90 text-[#FDE047] ring-1 ring-[#C8A24A]/35'
                          : isBoss || isBossHorizon
                          ? 'bg-[#340C10]/95 border-[#E2C275]/85 text-[#FDE68A] ring-1 ring-amber-400/25'
                          : isScouted
                          ? 'bg-[#141923]/90 border-slate-500/55 text-slate-300'
                          : 'bg-[#121722]/92 border-[#C8A24A]/45 text-[#F6F2E9]/92'
                      }`}
                    >
                      {(isAccessible || isBoss || isBossHorizon) && (
                        <>
                          <span
                            aria-hidden="true"
                            className="absolute -left-[2px] top-1/2 -translate-y-1/2 w-1 h-1 rotate-45 bg-[#E2C275]"
                          />
                          <span
                            aria-hidden="true"
                            className="absolute -right-[2px] top-1/2 -translate-y-1/2 w-1 h-1 rotate-45 bg-[#E2C275]"
                          />
                        </>
                      )}
                      {isScouted
                        ? 'SCOUTED (?)'
                        : isBossHorizon
                        ? `SOVEREIGN · ${node.title.split(',')[0]}`
                        : isBoss
                        ? node.title.split(',')[0]
                        : node.type.toUpperCase()}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Delicate Cartographic Compass-Rose Watermark on the 3D Island Deck */}
            <svg
              viewBox="0 0 100 100"
              aria-hidden="true"
              data-testid="map-compass-watermark"
              className="pointer-events-none absolute bottom-4 right-5 w-16 h-16 sm:w-20 sm:h-20 opacity-40 z-10"
              style={{ transform: 'translateZ(6px)' }}
            >
              <circle cx="50" cy="50" r="42" fill="none" stroke="#E2C275" strokeWidth="0.9" strokeDasharray="3 3" />
              <circle cx="50" cy="50" r="34" fill="none" stroke="#E2C275" strokeWidth="0.7" opacity="0.7" />
              <polygon points="50,8 55,44 50,50 45,44" fill="#E2C275" />
              <polygon points="50,92 55,56 50,50 45,56" fill="#E2C275" opacity="0.55" />
              <polygon points="92,50 56,55 50,50 56,45" fill="#E2C275" opacity="0.75" />
              <polygon points="8,50 44,55 50,50 44,45" fill="#E2C275" opacity="0.55" />
              <polygon points="78,22 54,48 50,50 52,46" fill="#FDE68A" opacity="0.5" />
              <polygon points="22,78 46,52 50,50 48,54" fill="#FDE68A" opacity="0.4" />
              <polygon points="22,22 48,46 50,50 46,48" fill="#FDE68A" opacity="0.5" />
              <polygon points="78,78 52,54 50,50 54,52" fill="#FDE68A" opacity="0.4" />
              <circle cx="50" cy="50" r="4" fill="#121722" stroke="#E2C275" strokeWidth="1.2" />
              <text
                x="50"
                y="6.5"
                textAnchor="middle"
                fill="#FDE68A"
                fontSize="6.5"
                fontFamily="monospace"
                fontWeight="700"
              >
                N
              </text>
            </svg>

            {/* ============================================================ */}
            {/* FULL-BODY 2D PARTY LEADER STANDEE ON THE 3D DIORAMA          */}
            {/* ============================================================ */}
            <div
              className="absolute pointer-events-none z-30"
              style={{
                left: `${Math.max(7, Math.min(85, leaderCoords.x - 3.2))}%`,
                top: `${leaderCoords.y}%`,
                transform: `translate(-50%, -88%) translateZ(36px) rotateX(${-(baseTiltDeg + tilt.rx)}deg)`,
                transition: 'left 320ms cubic-bezier(0.22, 1, 0.36, 1), top 320ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              data-testid="map-leader-standee"
            >
              <div
                className={hoppingToNodeId ? 'animate-bounce' : ''}
                style={{ transformOrigin: '50% 90%' }}
              >
                <CharacterSprite2D
                  courierId={leaderId}
                  pose={hoppingToNodeId ? 'attack' : 'idle'}
                  facing="right"
                  showShadow
                  isFoil={Boolean(save.roster[leaderId]?.hasFoil && save.roster[leaderId]?.useFoil)}
                  className="w-16 h-20 sm:w-20 sm:h-24 drop-shadow-[0_12px_16px_rgba(0,0,0,0.8)]"
                />
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>

      {/* ================================================================== */}
      {/* BOTTOM FLOATING POCKET PASSPORT + MOBILE CENTER + THREAT TELEMETRY */}
      {/* ================================================================== */}
      <div className="relative z-20 w-full max-w-[1360px] mx-auto px-3 sm:px-6 pb-3.5 flex items-end justify-between gap-2.5 pointer-events-none">
        <div className="flex flex-col items-start gap-1.5">
          {/* Discreet Collapsible Desktop Keyboard Shortcut Legend */}
          <div className="hidden lg:flex pointer-events-auto items-center gap-2">
            <button
              type="button"
              onClick={() => setLegendExpanded((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#121722]/92 hover:bg-[#1B2334] border border-[#D4B05E]/40 text-[#E2C275] font-mono text-[10px] font-bold tracking-wider cursor-pointer shadow"
              title="Toggle Keyboard Legend"
            >
              <Keyboard className="w-3 h-3" />
              {legendExpanded ? (
                <span className="text-[#CBD5E1] font-normal">
                  <strong className="text-[#FDE047]">WASD/Arrows</strong>: Route ·{' '}
                  <strong className="text-[#FDE047]">Enter</strong>: Move ·{' '}
                  <strong className="text-[#FDE047]">F</strong>: Flare ·{' '}
                  <strong className="text-[#FDE047]">P</strong>: Passport
                </span>
              ) : (
                <span>Keys</span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFx.playPageFlip();
              setPassportOpen((v) => !v);
            }}
            data-testid="pocket-passport-btn"
            className="pointer-events-auto inline-flex items-center gap-2.5 px-3.5 sm:px-4 py-2.5 min-h-[44px] rounded-sm bg-[#121722]/96 hover:bg-[#1C2436] border-2 border-[#D4B05E]/80 text-[#F6F2E9] shadow-2xl cursor-pointer transition-colors"
          >
            <BookOpen className="w-4 h-4 text-[#E2C275] shrink-0" />
            <div className="text-left leading-tight">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#E2C275] flex items-center gap-1.5">
                <span>Pocket Passport</span>
                <kbd className="hidden lg:inline-flex px-1 rounded bg-[#E2C275]/15 border border-[#E2C275]/45 text-[10px] font-bold">
                  P
                </kbd>
              </div>
              <div className="font-mono text-xs font-bold text-[#F6F2E9]">
                Missions {missionsDoneCount}/3 · {run.seals.length} Seals
              </div>
            </div>
          </button>
        </div>

        {/* Mobile Center-on-Squad floating pill */}
        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            centerOnSquad(true);
          }}
          data-testid="center-squad-btn"
          className="sm:hidden pointer-events-auto inline-flex items-center gap-1.5 px-3 py-2.5 min-h-[44px] rounded-sm bg-[#121722]/95 border border-[#D4B05E]/75 text-[#E2C275] font-mono text-[10px] font-bold uppercase tracking-wider shadow-xl cursor-pointer"
        >
          <Crosshair className="w-3.5 h-3.5" />
          <span>Center</span>
        </button>

        {inspectedNode && (
          <div className="hidden sm:flex pointer-events-none items-center gap-3 px-4 py-2 rounded-sm bg-[#121722]/95 border border-[#D4B05E]/60 shadow-2xl max-w-md">
            <div className="leading-snug">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#E2C275]">
                {fogRings[inspectedNode.id] === 'scouted'
                  ? `Scouted Horizon · ${getNodeVisual(inspectedNode.type).hintLabel}`
                  : `${inspectedNode.type.toUpperCase()} · Column ${inspectedNode.column + 1}`}
              </div>
              <div className="text-xs font-bold text-[#F6F2E9]">
                {fogRings[inspectedNode.id] === 'scouted'
                  ? 'Use a Scout Flare [F] or advance closer to reveal'
                  : `${inspectedNode.title} — ${inspectedNode.subtitle}`}
              </div>
            </div>
          </div>
        )}

        <div className="hidden md:flex pointer-events-auto items-center gap-3 px-3 py-2 rounded-sm bg-[#121722]/90 border border-[#D4B05E]/30 font-mono text-[10px] text-[#E2E8F0]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#FDE047]" /> Accessible
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-slate-400" /> Scouted (?)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-red-500" /> Sovereign
          </span>
        </div>
      </div>

      {/* ================================================================== */}
      {/* MOBILE BOTTOM-SHEET NODE PREVIEW (1st Tap Inspect -> Big CTA)      */}
      {/* ================================================================== */}
      {isMobile && mobilePreviewNode && (
        <div
          className="fixed inset-x-0 bottom-0 z-40 p-3 bg-gradient-to-t from-black/80 via-black/40 to-transparent"
          data-testid="mobile-node-preview-sheet"
        >
          <div className="archival-paper rounded-xl border-2 border-[#C8A24A] p-4 shadow-2xl text-[#1A1614] space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono-tabular text-[10px] font-black uppercase tracking-[0.16em] text-[#8C6B28]">
                  {fogRings[mobilePreviewNode.id] === 'scouted'
                    ? `SCOUTED HORIZON · ${getNodeVisual(mobilePreviewNode.type).hintLabel}`
                    : `${mobilePreviewNode.type.toUpperCase()} · COLUMN ${mobilePreviewNode.column + 1}`}
                </div>
                <h4 className="font-serif-editorial text-lg font-bold text-[#0E1525] leading-tight">
                  {fogRings[mobilePreviewNode.id] === 'scouted'
                    ? 'Uncharted Fog Sector (?)'
                    : mobilePreviewNode.title}
                </h4>
                <p className="text-xs text-[#4C556A] mt-0.5">
                  {fogRings[mobilePreviewNode.id] === 'scouted'
                    ? 'Advance closer or fire a Scout Flare to lift the fog.'
                    : mobilePreviewNode.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobilePreviewNodeId(null)}
                className="p-2 min-w-[40px] min-h-[40px] rounded-lg bg-[#EBE3D2] text-[#1A2130] flex items-center justify-center cursor-pointer"
                aria-label="Close node preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {accessibleIds.has(mobilePreviewNode.id) ? (
              <button
                type="button"
                onClick={() => enterNodeNow(mobilePreviewNode)}
                data-testid="mobile-enter-node-btn"
                className="w-full py-3 min-h-[48px] rounded-lg bg-[#0E1525] hover:bg-[#192540] text-[#E2C275] font-mono-tabular text-xs font-black uppercase tracking-[0.18em] border border-[#C8A24A] shadow-lg cursor-pointer"
              >
                Enter {mobilePreviewNode.type.toUpperCase()} →
              </button>
            ) : (
              <div className="py-2.5 px-3 rounded-lg bg-[#EBE3D2] text-center font-mono-tabular text-[10px] font-bold uppercase text-[#6B5B3E]">
                {mobilePreviewNode.cleared
                  ? 'Node Already Cleared ✓'
                  : 'Connect via adjacent cleared node first'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* COLLAPSIBLE CORNER POCKET PASSPORT DRAWER OVERLAY                  */}
      {/* ================================================================== */}
      {passportOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end sm:items-center justify-start p-3 sm:p-6 bg-black/55"
          onClick={() => setPassportOpen(false)}
        >
          <div
            ref={passportDrawerRef}
            className="w-full max-w-[420px] max-h-[88dvh] overflow-y-auto archival-scroll rounded-md bg-[#F6F2E9] text-[#1A1614] border-2 border-[#C8A24A] shadow-2xl p-4 sm:p-5"
            onClick={(e) => e.stopPropagation()}
            data-testid="pocket-passport-drawer"
          >
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#C8A24A]/45">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8C6B28]">
                  VISABOUND · {save.playerSerialId}
                </div>
                <h3 className="font-serif text-lg font-bold text-[#0E1525]">
                  {world.name} Dossier
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPassportOpen(false)}
                className="p-1.5 rounded-sm bg-[#0E1525]/10 hover:bg-[#0E1525]/20 text-[#0E1525] cursor-pointer"
                aria-label="Close Pocket Passport"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#6B5B3E] mb-2">
                Active Departure Squad
              </div>
              <div className="space-y-2">
                {squadIds.map((cid) => {
                  const def = COURIER_MAP[cid];
                  const st = run.squadHp[cid];
                  if (!def || !st) return null;
                  const hpPct = st.maxHp > 0 ? Math.round((st.hp / st.maxHp) * 100) : 0;
                  return (
                    <div
                      key={cid}
                      className="flex items-center gap-2.5 p-2 rounded-sm bg-white/80 border border-[#C8A24A]/35"
                    >
                      <CharacterSprite2D
                        courierId={cid}
                        pose={st.hp <= 0 ? 'ko' : 'idle'}
                        showShadow={false}
                        isFoil={Boolean(save.roster[cid]?.hasFoil && save.roster[cid]?.useFoil)}
                        className="w-10 h-12 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs text-[#0E1525] truncate">
                            {def.name}
                          </span>
                          <span className="font-mono text-[10px] font-bold text-[#0E1525]">
                            {st.hp > 0 ? `${st.hp}/${st.maxHp} HP` : 'DOWNED'}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden mt-1">
                          <div
                            className={`h-full ${
                              hpPct > 50 ? 'bg-emerald-600' : hpPct > 25 ? 'bg-amber-500' : 'bg-red-600'
                            }`}
                            style={{ width: `${hpPct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between mt-1 font-mono text-[10px] text-slate-600">
                          <span>ULT {st.ultGauge}%</span>
                          <span>STRESS {st.auditStress}/100</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#C8A24A]/40">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#6B5B3E]">
                  Mandatory World Clearance
                </span>
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-sm bg-[#0E1525] text-[#E2C275]">
                  {missionsDoneCount}/3 CLEARED
                </span>
              </div>
              <div className="space-y-1.5">
                {worldMissions.map((m) => {
                  const done = Boolean(worldMissionProg?.[m.key]);
                  return (
                    <div
                      key={m.key}
                      className={`flex items-start gap-2 p-2 rounded-sm border text-xs ${
                        done
                          ? 'bg-emerald-50 border-emerald-400/60 text-emerald-950'
                          : 'bg-white/75 border-[#C8A24A]/35 text-[#1A2130]'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#8C6B28] shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="font-bold leading-tight">{m.title}</div>
                        <div className="text-[11px] text-slate-600 leading-snug">
                          {m.description}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#C8A24A]/40">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#6B5B3E] mb-1.5">
                Stamped Ward Seals ({run.seals.length})
              </div>
              {run.seals.length === 0 ? (
                <p className="text-xs text-slate-500 italic">
                  No Ward Seals stamped yet this expedition.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {run.seals.map((s) => (
                    <span
                      key={s.id}
                      className="px-2 py-0.5 rounded-sm bg-[#0E1525]/10 border border-[#C8A24A]/45 font-mono text-[10px] font-bold text-[#0E1525]"
                      title={s.description}
                    >
                      {s.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
