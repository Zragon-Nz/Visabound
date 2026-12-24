import React, { useEffect, useId, useRef, useState } from 'react';
import { Compass, FastForward, ShieldCheck } from 'lucide-react';
import { WORLD_MAP } from '../game/data';
import { WorldId } from '../game/types';
import { soundFx } from '../utils/audio';

interface WorldTravelSequenceProps {
  targetWorldId: WorldId;
  serialId: string;
  leaderCourierId?: string;
  leaderIsFoil?: boolean;
  reducedVfx?: boolean;
  onComplete: () => void;
}

type TravelPhase = 'approach' | 'scan' | 'insert' | 'voyage' | 'arrival';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

interface Pt {
  x: number;
  y: number;
}

// Single C1-continuous Cubic Bézier path from Left Sky-Pier (170, 425)
// through high midpoint (y ≈ 214) onto Destination Citadel Seal (1010, 418)
const VOYAGE_P0: Pt = { x: 170, y: 425 };
const VOYAGE_P1: Pt = { x: 430, y: 145 };
const VOYAGE_P2: Pt = { x: 760, y: 145 };
const VOYAGE_P3: Pt = { x: 1010, y: 418 };

function evalCubicBezier(u: number): Pt {
  const t = clamp01(u);
  const omt = 1 - t;
  const x =
    omt * omt * omt * VOYAGE_P0.x +
    3 * omt * omt * t * VOYAGE_P1.x +
    3 * omt * t * t * VOYAGE_P2.x +
    t * t * t * VOYAGE_P3.x;
  const y =
    omt * omt * omt * VOYAGE_P0.y +
    3 * omt * omt * t * VOYAGE_P1.y +
    3 * omt * t * t * VOYAGE_P2.y +
    t * t * t * VOYAGE_P3.y;
  return { x, y };
}

function evalCubicBezierDerivative(u: number): Pt {
  const t = clamp01(u);
  const omt = 1 - t;
  const dx =
    3 * omt * omt * (VOYAGE_P1.x - VOYAGE_P0.x) +
    6 * omt * t * (VOYAGE_P2.x - VOYAGE_P1.x) +
    3 * t * t * (VOYAGE_P3.x - VOYAGE_P2.x);
  const dy =
    3 * omt * omt * (VOYAGE_P1.y - VOYAGE_P0.y) +
    6 * omt * t * (VOYAGE_P2.y - VOYAGE_P1.y) +
    3 * t * t * (VOYAGE_P3.y - VOYAGE_P2.y);
  return { x: dx, y: dy };
}

const WORLD_GATE_META: Record<
  WorldId,
  {
    gate: string;
    terminal: string;
    crest: 'compass' | 'trident' | 'flame' | 'leaf';
    skyTop: string;
    skyMid: string;
    skyBottom: string;
    cloudTint: string;
    keelGlow: string;
    sailAccent: string;
  }
> = {
  'world-1': {
    gate: 'BORDER TRANSIT GATE 01 · MRD',
    terminal: 'REALM TRANSIT PORT · PIER A',
    crest: 'compass',
    skyTop: '#162238',
    skyMid: '#374B6B',
    skyBottom: '#D7AA6F',
    cloudTint: '#F6EEDF',
    keelGlow: '#5EEAD4',
    sailAccent: '#1E3A5F',
  },
  'world-2': {
    gate: 'BORDER TRANSIT GATE 02 · AUR',
    terminal: 'REALM TRANSIT PORT · TIDAL PIER B',
    crest: 'trident',
    skyTop: '#0E293D',
    skyMid: '#245873',
    skyBottom: '#78BED0',
    cloudTint: '#E8F5F8',
    keelGlow: '#67E8F9',
    sailAccent: '#0F4C5C',
  },
  'world-3': {
    gate: 'BORDER TRANSIT GATE 03 · CND',
    terminal: 'REALM TRANSIT PORT · CALDERA BAY C',
    crest: 'flame',
    skyTop: '#261210',
    skyMid: '#6E2E1F',
    skyBottom: '#D97A3E',
    cloudTint: '#F6DFCA',
    keelGlow: '#FDE68A',
    sailAccent: '#7C2D12',
  },
  'world-4': {
    gate: 'BORDER TRANSIT GATE 04 · SYL',
    terminal: 'REALM TRANSIT PORT · CANOPY GATE D',
    crest: 'leaf',
    skyTop: '#0D261F',
    skyMid: '#225949',
    skyBottom: '#6DBE99',
    cloudTint: '#E6F6ED',
    keelGlow: '#6EE7B7',
    sailAccent: '#14532D',
  },
};

const WorldHoloCrest: React.FC<{
  crest: 'compass' | 'trident' | 'flame' | 'leaf';
  color: string;
}> = ({ crest, color }) => {
  if (crest === 'trident') {
    return (
      <g stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M50 22 V78 M34 32 V46 C34 54 50 54 50 48 C50 54 66 54 66 46 V32" />
        <path d="M30 36 L34 26 L38 36 M46 28 L50 18 L54 28 M62 36 L66 26 L70 36" />
        <path d="M26 70 Q50 62 74 70" strokeOpacity="0.65" />
      </g>
    );
  }
  if (crest === 'flame') {
    return (
      <g stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M50 20 C64 36 72 48 66 64 C62 74 56 78 50 78 C44 78 38 74 34 64 C28 48 36 36 50 20 Z" />
        <path d="M50 40 C57 50 59 58 55 66 C53 70 47 70 45 66 C41 58 43 50 50 40 Z" />
        <path d="M28 76 L72 76" strokeOpacity="0.6" />
      </g>
    );
  }
  if (crest === 'leaf') {
    return (
      <g stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M50 20 C68 32 72 54 50 78 C28 54 32 32 50 20 Z" />
        <path d="M50 22 V78 M50 40 L61 35 M50 52 L39 46 M50 62 L60 57" />
      </g>
    );
  }
  return (
    <g stroke={color} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="50" cy="50" r="24" />
      <polygon points="50,20 56,44 80,50 56,56 50,80 44,56 20,50 44,44" />
      <circle cx="50" cy="50" r="4" fill={color} />
    </g>
  );
};

/**
 * Hand-Inked Consular Sky-Galleon (Side-3/4 Facing Right)
 * Curved brass-plated timber hull, glowing arcane turquoise-gold keel engines,
 * billowing cream-and-navy rune-stitched sails, miniature brass compass astrolabe mast,
 * warm bow lantern, and fluttering crimson consular pennant.
 */
const ConsularSkyGalleonSvg: React.FC<{
  timeSec: number;
  keelGlow: string;
  sailAccent: string;
}> = ({ timeSec, keelGlow, sailAccent }) => {
  const uid = useId().replace(/:/g, '');
  const hullTimberId = `galleonHull-${uid}`;
  const brassPlatingId = `galleonBrass-${uid}`;
  const sailCreamId = `galleonSail-${uid}`;
  const engineGlowId = `galleonEngine-${uid}`;

  const pennantWave = Math.sin(timeSec * 11) * 4.5;
  const sailBillow = Math.sin(timeSec * 5.2) * 2.2;
  const astrolabeSpin = (timeSec * 65) % 360;
  const enginePulse = 0.78 + Math.sin(timeSec * 14) * 0.22;

  return (
    <g>
      <defs>
        <linearGradient id={hullTimberId} x1="0" y1="68" x2="0" y2="122" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6D4428" />
          <stop offset="52%" stopColor="#4A2B18" />
          <stop offset="100%" stopColor="#2B170C" />
        </linearGradient>
        <linearGradient id={brassPlatingId} x1="20" y1="70" x2="210" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5DD9E" />
          <stop offset="48%" stopColor="#C89B45" />
          <stop offset="100%" stopColor="#7C561B" />
        </linearGradient>
        <linearGradient id={sailCreamId} x1="70" y1="14" x2="178" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBF6EA" />
          <stop offset="68%" stopColor="#ECE1C9" />
          <stop offset="100%" stopColor="#D6C4A1" />
        </linearGradient>
        <radialGradient id={engineGlowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="1" />
          <stop offset="45%" stopColor={keelGlow} stopOpacity="0.9" />
          <stop offset="100%" stopColor={keelGlow} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Subtle Arcane Keel Lift Aura */}
      <ellipse
        cx="118"
        cy="118"
        rx={52 + enginePulse * 8}
        ry="11"
        fill={`url(#${engineGlowId})`}
        opacity={0.48 * enginePulse}
      />

      {/* Aft & Mid-Keel Arcane Thruster Plumes */}
      <path
        d={`M 36 102 Q 16 ${104 + pennantWave * 0.35} 0 100 Q 16 111 40 112 Z`}
        fill={keelGlow}
        opacity={0.62 * enginePulse}
      />
      <path
        d={`M 42 104 Q 24 106 12 103 Q 26 109 44 109 Z`}
        fill="#FEF08A"
        opacity={0.85 * enginePulse}
      />

      {/* Rear Rudder Fin & Brass Fin Stabilizer */}
      <path
        d="M 40 88 L 16 74 L 24 98 L 46 104 Z"
        fill={sailAccent}
        stroke="#1A1614"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M 22 81 L 39 92" stroke="#E2C275" strokeWidth="1.8" />

      {/* Rigging Lines */}
      <g stroke="#1A1614" strokeWidth="1.35" strokeOpacity="0.65">
        <line x1="68" y1="30" x2="42" y2="78" />
        <line x1="122" y1="16" x2="188" y2="76" />
        <line x1="122" y1="16" x2="72" y2="78" />
        <line x1="158" y1="32" x2="210" y2="78" />
      </g>

      {/* Main & Fore Timber Masts */}
      <line x1="68" y1="32" x2="68" y2="86" stroke="#1A1614" strokeWidth="4.2" strokeLinecap="round" />
      <line x1="68" y1="32" x2="68" y2="86" stroke="#C89B45" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="122" y1="14" x2="122" y2="88" stroke="#1A1614" strokeWidth="5" strokeLinecap="round" />
      <line x1="122" y1="14" x2="122" y2="88" stroke="#E2C275" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="158" y1="32" x2="158" y2="88" stroke="#1A1614" strokeWidth="3.8" strokeLinecap="round" />

      {/* Aft Billowing Sail */}
      <path
        d={`M 68 38 C ${86 + sailBillow} 44 ${90 + sailBillow} 64 70 76 L 52 72 C ${64 + sailBillow * 0.5} 60 ${62 + sailBillow * 0.5} 46 56 38 Z`}
        fill={`url(#${sailCreamId})`}
        stroke="#1A1614"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path
        d={`M 56 54 Q ${72 + sailBillow * 0.7} 56 80 54`}
        fill="none"
        stroke={sailAccent}
        strokeWidth="3.5"
      />

      {/* Grand Center Rune-Stitched Sail */}
      <path
        d={`M 102 26 C ${134 + sailBillow} 24 ${146 + sailBillow} 52 ${134 + sailBillow} 78 L 98 76 C ${112 + sailBillow * 0.6} 58 ${112 + sailBillow * 0.6} 40 102 26 Z`}
        fill={`url(#${sailCreamId})`}
        stroke="#1A1614"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Navy Consular Band & Gold Compass Rune on Main Sail */}
      <path
        d={`M 106 43 Q ${126 + sailBillow * 0.8} 45 ${140 + sailBillow * 0.8} 43`}
        fill="none"
        stroke={sailAccent}
        strokeWidth="6"
      />
      <path
        d={`M 106 43 Q ${126 + sailBillow * 0.8} 45 ${140 + sailBillow * 0.8} 43`}
        fill="none"
        stroke="#E2C275"
        strokeWidth="1.6"
        strokeDasharray="4 4"
      />
      <polygon
        points={`${123 + sailBillow * 0.7},50 ${126 + sailBillow * 0.7},58 ${133 + sailBillow * 0.7},61 ${126 + sailBillow * 0.7},64 ${123 + sailBillow * 0.7},71 ${120 + sailBillow * 0.7},64 ${113 + sailBillow * 0.7},61 ${120 + sailBillow * 0.7},58`}
        fill="#C89B45"
        stroke="#1A1614"
        strokeWidth="1.2"
      />

      {/* Forward Jib Sail */}
      <path
        d={`M 156 36 C ${176 + sailBillow} 44 ${182 + sailBillow} 60 176 76 L 152 74 C ${160 + sailBillow * 0.5} 62 ${160 + sailBillow * 0.5} 48 156 36 Z`}
        fill={`url(#${sailCreamId})`}
        stroke="#1A1614"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d={`M 156 58 Q ${169 + sailBillow * 0.6} 60 ${177 + sailBillow * 0.6} 58`}
        fill="none"
        stroke="#991B1B"
        strokeWidth="3"
      />

      {/* Miniature Brass Compass Astrolabe atop Main Mast */}
      <g transform={`translate(122, 13)`}>
        <circle cx="0" cy="0" r="8.5" fill="#141C2E" stroke="#E2C275" strokeWidth="2" />
        <g transform={`rotate(${astrolabeSpin})`}>
          <ellipse cx="0" cy="0" rx="6.5" ry="3" fill="none" stroke="#5EEAD4" strokeWidth="1.3" />
          <line x1="0" y1="-6.5" x2="0" y2="6.5" stroke="#FDE68A" strokeWidth="1.3" />
        </g>
        <circle cx="0" cy="0" r="2" fill="#FEF08A" />
      </g>

      {/* Fluttering Crimson Consular Pennant */}
      <path
        d={`M 68 33 Q 50 ${28 + pennantWave} 32 ${34 - pennantWave * 0.7} L 38 ${39 - pennantWave * 0.5} Q 52 ${35 + pennantWave * 0.8} 68 39 Z`}
        fill="#991B1B"
        stroke="#1A1614"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d={`M 65 36 Q 50 ${32 + pennantWave * 0.8} 38 ${36 - pennantWave * 0.5}`}
        fill="none"
        stroke="#E2C275"
        strokeWidth="1.1"
      />

      {/* Curved Brass-Plated Timber Hull */}
      <path
        d="M 38 78 L 62 74 L 166 78 L 210 74 C 198 92 184 106 154 111 L 66 111 C 46 109 36 96 38 78 Z"
        fill={`url(#${hullTimberId})`}
        stroke="#1A1614"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />

      {/* Aft Quarterdeck Cabin with Glowing Porthole Windows */}
      <path
        d="M 40 68 L 76 70 L 78 84 L 40 84 Z"
        fill={sailAccent}
        stroke="#1A1614"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="51" cy="76" r="3" fill="#FEF08A" stroke="#1A1614" strokeWidth="1.3" />
      <circle cx="62" cy="76" r="3" fill="#FEF08A" stroke="#1A1614" strokeWidth="1.3" />

      {/* Gilded Brass Hull Strake & Ribs */}
      <path
        d="M 42 87 Q 124 93 198 84 L 191 95 Q 122 103 45 97 Z"
        fill={`url(#${brassPlatingId})`}
        stroke="#1A1614"
        strokeWidth="2"
      />
      {[72, 100, 128, 156, 180].map((rx) => (
        <line
          key={rx}
          x1={rx}
          y1="88"
          x2={rx - 3}
          y2="110"
          stroke="#1A1614"
          strokeWidth="1.6"
          strokeOpacity="0.65"
        />
      ))}

      {/* Glowing Arcane Turquoise-Gold Keel Engines */}
      {[74, 114, 152].map((kx) => (
        <g key={kx}>
          <ellipse
            cx={kx}
            cy="112"
            rx="12"
            ry="5"
            fill="#141C2E"
            stroke="#E2C275"
            strokeWidth="1.8"
          />
          <ellipse
            cx={kx}
            cy="113"
            rx={8.5}
            ry={3}
            fill={keelGlow}
            opacity={enginePulse}
          />
          <ellipse cx={kx} cy="113" rx="4.2" ry="1.6" fill="#FEF08A" />
        </g>
      ))}

      {/* Bow Spirit Spar & Warm Hanging Bow Lantern */}
      <line x1="184" y1="80" x2="224" y2="71" stroke="#1A1614" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="184" y1="80" x2="224" y2="71" stroke="#E2C275" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="222" cy="79" r="10" fill="#FDE68A" opacity={0.34 * enginePulse} />
      <line x1="222" y1="72" x2="222" y2="76" stroke="#1A1614" strokeWidth="1.5" />
      <rect
        x="218"
        y="76"
        width="8"
        height="9"
        rx="2.5"
        fill="#FEF08A"
        stroke="#1A1614"
        strokeWidth="1.6"
      />
    </g>
  );
};

export const WorldTravelSequence: React.FC<WorldTravelSequenceProps> = ({
  targetWorldId,
  serialId,
  reducedVfx = false,
  onComplete,
}) => {
  const world = WORLD_MAP[targetWorldId] ?? WORLD_MAP['world-1'];
  const gateMeta = WORLD_GATE_META[targetWorldId] ?? WORLD_GATE_META['world-1'];

  const [elapsed, setElapsed] = useState(0);
  const completedRef = useRef(false);
  const scanSfxPlayedRef = useRef(false);
  const insertSfxPlayedRef = useRef(false);
  const portalSfxPlayedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const prefersReduced =
    reducedVfx ||
    (typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  // Full cinematic duration: 4.40s (reduced motion: 1.45s)
  const totalDuration = prefersReduced ? 1.45 : 4.4;

  const triggerComplete = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    const startTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const sec = (now - startTs) / 1000;
      const clamped = Math.min(totalDuration, sec);
      setElapsed(clamped);

      const norm = prefersReduced ? (clamped / totalDuration) * 4.4 : clamped;
      if (norm >= 0.64 && !scanSfxPlayedRef.current) {
        scanSfxPlayedRef.current = true;
        soundFx.playBiometricScan();
      }
      if (norm >= 1.42 && !insertSfxPlayedRef.current) {
        insertSfxPlayedRef.current = true;
        soundFx.playPassportInsert();
      }
      if (norm >= 1.98 && !portalSfxPlayedRef.current) {
        portalSfxPlayedRef.current = true;
        soundFx.playWorldPortal();
      }

      if (sec >= totalDuration) {
        triggerComplete();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [totalDuration, prefersReduced]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        triggerComplete();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Normalize timeline to 0..4.40s choreography
  const t = prefersReduced ? (elapsed / totalDuration) * 4.4 : elapsed;

  // Act 1: 0.00s - 1.95s (kept mounted until 2.22s for seamless iris dissolve into Act 2!)
  // Iris dissolve: 1.90s - 2.16s (260ms expanding brass-and-parchment iris — ZERO hard black cut!)
  // Act 2: 1.95s - 4.40s (Enchanted Brass Sky-Galleon Atlas Voyage + Arrival + 220ms exit cross-fade)
  const showAct1 = t < 2.24;
  const showAct2 = t >= 1.88;
  const act2IrisP = easeInOutCubic((t - 1.9) / 0.26);
  const finalCrossfadeOut = clamp01((t - 4.18) / 0.22);

  const phase: TravelPhase =
    t < 0.62
      ? 'approach'
      : t < 1.42
      ? 'scan'
      : t < 1.95
      ? 'insert'
      : t < 3.88
      ? 'voyage'
      : 'arrival';

  // =========================================================================
  // ACT 1 KINEMATICS (Single Shared Coordinate Stage — Zero Hand/Booklet Drift!)
  // =========================================================================
  const approachP = easeOutCubic(t / 0.62);
  const scanP = clamp01((t - 0.62) / 0.8);
  const verified = t >= 1.18;
  const laserSweep =
    t >= 0.62 && t < 1.42
      ? scanP < 0.5
        ? scanP * 2
        : (1 - scanP) * 2
      : -1;
  const holoOpacity =
    t < 0.72
      ? 0
      : t < 1.48
      ? clamp01((t - 0.72) / 0.24)
      : clamp01(1 - (t - 1.48) / 0.22);

  const nudgeP = easeInOutCubic((t - 1.42) / 0.16);
  const rollerDrawP = easeInOutCubic((t - 1.54) / 0.41);

  // Proportional coordinate deltas (in SVG viewBox units of our unified 720x540 Act 1 stage!)
  const approachSway = Math.sin(t * 9.5) * (1 - approachP) * 6;
  const passportDx = (1 - approachP) * 46 + approachSway;
  const passportDy = (1 - approachP) * 140 - nudgeP * 24 - rollerDrawP * 188;
  const passportZ =
    t < 0.62
      ? 72 * (1 - approachP)
      : t < 1.42
      ? 0
      : 0;
  const passportRot = (1 - approachP) * -8 + Math.sin(t * 9.5) * (1 - approachP) * 2.5;
  const passportScale = 1 + passportZ * 0.0022;

  // Hand stays LOCKED to the bottom-right corner of the Visabound booklet during approach & scan,
  // then releases and retracts cleanly backward as rollers draw the booklet in!
  const handRetractDx = rollerDrawP * 26;
  const handRetractDy = rollerDrawP * 124;
  const handDx = passportDx + handRetractDx;
  const handDy = (1 - approachP) * 140 - nudgeP * 20 + handRetractDy;
  const handOpacity = 1 - clamp01((t - 1.68) / 0.26);

  // Continuous height-sharpening floor shadow (z: 72 -> 0)
  const shadowOffsetX = 8 + passportZ * 0.42;
  const shadowOffsetY = 10 + passportZ * 0.52;
  const shadowOpacity = clamp01(0.58 - passportZ * 0.0038) * (1 - rollerDrawP * 0.88);
  const rollersSpinning = t >= 1.48 && t <= 2.02;

  // =========================================================================
  // ACT 2 KINEMATICS (Single C1-Continuous Cubic Bézier Voyage — Zero Jump!)
  // =========================================================================
  const voyageU = easeInOutCubic((t - 2.02) / 1.88); // 0 -> 1 smoothly
  const shipPos = evalCubicBezier(voyageU);
  const shipTan = evalCubicBezierDerivative(voyageU);
  const rawPitchDeg = (Math.atan2(shipTan.y, shipTan.x) * 180) / Math.PI;
  // Smoothly damp pitch to 0deg at launch (u=0) and touchdown (u=1)
  const pitchDamp = Math.sin(Math.PI * voyageU);
  const shipPitchDeg = Math.max(-16, Math.min(16, rawPitchDeg * 0.42 * pitchDamp));
  // Subtle arcane buoyancy bob during mid-flight
  const shipBobY = Math.sin(t * 6.5) * 3.5 * pitchDamp;
  const arrivalP = easeOutCubic((t - 3.84) / 0.42);

  const wakeSamples = [0.035, 0.07, 0.11, 0.15, 0.19]
    .map((lag, idx) => {
      const sampleU = voyageU - lag;
      if (sampleU <= 0.005 || voyageU >= 0.995) return null;
      const pt = evalCubicBezier(sampleU);
      return {
        key: idx,
        x: pt.x,
        y: pt.y + Math.sin(t * 7 + idx * 1.4) * 3,
        r: Math.max(2.2, 6.2 - idx * 0.9),
        opacity: Math.max(0.14, 0.72 - idx * 0.13) * (1 - arrivalP * 0.8),
      };
    })
    .filter((s): s is NonNullable<typeof s> => s !== null);

  const terminalStatus =
    phase === 'approach'
      ? 'PRESENTING VISABOUND'
      : phase === 'scan' && !verified
      ? 'OPTICAL VISA SCAN'
      : phase === 'scan' && verified
      ? `VISA VERIFIED · ${world.visaCode}`
      : phase === 'insert'
      ? 'CLEARANCE STAMPED'
      : phase === 'voyage'
      ? `EN ROUTE · ${world.visaCode}`
      : `ARRIVED · ${world.shortName.toUpperCase()}`;

  return (
    <div
      className="fixed inset-0 z-50 select-none flex items-center justify-center bg-[#090D16] transition-opacity duration-200"
      style={{ opacity: 1 - finalCrossfadeOut }}
      role="dialog"
      data-testid="world-travel-sequence"
      aria-label={`Realm Transit — Departing for ${world.name}`}
    >
      {/* Top HUD Bar: Realm Transit Telemetry + Single-Line Skip Button */}
      <div className="fixed top-3 left-3 right-3 sm:top-5 sm:left-6 sm:right-6 z-40 flex items-center justify-between gap-3 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2.5 px-3 py-1.5 rounded-sm border border-[#C8A24A]/60 bg-[#0D1322]/92 shadow-lg">
          <Compass className="w-4 h-4 text-[#E2C275] shrink-0" />
          <div className="leading-tight">
            <div className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#E2C275] font-bold">
              {t >= 2.02
                ? `ACT II · CONSULAR SKY-GALLEON · ${world.visaCode}`
                : `${gateMeta.gate}`}
            </div>
            <div className="text-xs sm:text-sm font-serif-editorial font-semibold text-[#F6F2E9] tracking-wide">
              {world.name}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={triggerComplete}
          data-testid="skip-travel-btn"
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border border-[#E2C275]/65 bg-[#121A2D]/95 hover:bg-[#1E2B47] text-[#F6F2E9] font-mono-tabular text-xs uppercase tracking-[0.16em] whitespace-nowrap shrink-0 cursor-pointer shadow-lg transition-colors"
        >
          <span>Skip</span>
          <FastForward className="w-3.5 h-3.5 text-[#E2C275]" />
        </button>
      </div>

      {/* ==================================================================== */}
      {/* ACT 1: UNIFIED 3D OVERHEAD VISA INSPECTION TERMINAL (0.00s - 1.95s)  */}
      {/* Kept mounted through 2.24s so Act 2 iris dissolves seamlessly over it */}
      {/* ==================================================================== */}
      {showAct1 && (
        <div
          data-testid="travel-act1-scanner"
          className="absolute inset-0 flex items-center justify-center p-3 sm:p-6"
          style={{
            perspective: '1400px',
            perspectiveOrigin: '50% 44%',
            background:
              'radial-gradient(ellipse 75% 65% at 50% 44%, #1C2538 0%, #101624 60%, #090D16 100%)',
          }}
        >
          {/* ONE Single Shared Responsive Stage (aspect-[4/3]): NO overflow-hidden on preserve-3d! */}
          <div
            className="relative w-[min(94vw,760px)] aspect-[4/3] flex items-center justify-center"
            style={{
              transformStyle: 'preserve-3d',
              transform: 'rotateX(14deg)',
            }}
          >
            {/* Unified Overhead Terrazzo Floor + Brass Terminal + Glass Bed + Passport + Gloved Hand */}
            <svg
              viewBox="0 0 720 540"
              className="w-full h-full"
              style={{ overflow: 'visible' }}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="v9FloorGrad" x1="0" y1="0" x2="0" y2="540" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#20283A" />
                  <stop offset="100%" stopColor="#121825" />
                </linearGradient>
                <linearGradient id="v9ChassisGrad" x1="150" y1="24" x2="570" y2="498" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#2A344B" />
                  <stop offset="56%" stopColor="#192132" />
                  <stop offset="100%" stopColor="#101623" />
                </linearGradient>
                <radialGradient id="v9GlassGrad" cx="50%" cy="48%" r="58%">
                  <stop offset="0%" stopColor="#142B3E" />
                  <stop offset="68%" stopColor="#0A1522" />
                  <stop offset="100%" stopColor="#060B13" />
                </radialGradient>
                <linearGradient id="v9BookletGrad" x1="0" y1="0" x2="128" y2="174" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1A2948" />
                  <stop offset="58%" stopColor="#10192D" />
                  <stop offset="100%" stopColor="#090E1B" />
                </linearGradient>
                <linearGradient id="v9LaserGrad" x1="186" y1="0" x2="534" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0" />
                  <stop offset="16%" stopColor="#2DD4BF" stopOpacity="0.95" />
                  <stop offset="50%" stopColor="#FDE68A" stopOpacity="1" />
                  <stop offset="84%" stopColor="#2DD4BF" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0" />
                </linearGradient>
                {/* Stationary Roller Feeder Slot Clip Mask: cleanly clips passport as rollers draw it upward into slot! */}
                <clipPath id="v9FeederSlotClip">
                  <rect x="120" y="218" width="480" height="440" />
                </clipPath>
              </defs>

              {/* LAYER 1: Stylized Realm Transit Port Floor Plate */}
              <g>
                <rect
                  x="-36"
                  y="-16"
                  width="792"
                  height="576"
                  rx="12"
                  fill="url(#v9FloorGrad)"
                  stroke="#C8A24A"
                  strokeOpacity="0.24"
                  strokeWidth="1.5"
                />
                {/* Subtle Brass Architectural Grid */}
                {[90, 180, 270, 360, 450, 540, 630].map((gx) => (
                  <line key={`gx-${gx}`} x1={gx} y1="-16" x2={gx} y2="560" stroke="#C8A24A" strokeOpacity="0.1" strokeWidth="1" />
                ))}
                {[80, 170, 260, 350, 440, 530].map((gy) => (
                  <line key={`gy-${gy}`} x1="-36" y1={gy} x2="756" y2={gy} stroke="#C8A24A" strokeOpacity="0.1" strokeWidth="1" />
                ))}
                {/* Illuminated Guidance Lane Rails */}
                <line x1="115" y1="548" x2="176" y2="230" stroke="#C8A24A" strokeWidth="2.4" strokeOpacity="0.4" />
                <line x1="605" y1="548" x2="544" y2="230" stroke="#C8A24A" strokeWidth="2.4" strokeOpacity="0.4" />
                {[514, 488].map((cy, i) => (
                  <path
                    key={cy}
                    d={`M 336 ${cy + 12} L 360 ${cy} L 384 ${cy + 12}`}
                    fill="none"
                    stroke={verified ? '#34D399' : '#E2C275'}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeOpacity={verified ? 0.65 - i * 0.18 : 0.32 - i * 0.1}
                  />
                ))}
              </g>

              {/* LAYER 2: 3D Brass Visa Inspection Terminal Chassis */}
              <g>
                {/* Chassis Cast Shadow */}
                <rect x="164" y="42" width="396" height="452" rx="12" fill="#05080F" opacity="0.72" />
                {/* Chassis 3D Side Lip */}
                <rect x="160" y="34" width="400" height="454" rx="10" fill="#0B101C" stroke="#C8A24A" strokeOpacity="0.45" strokeWidth="1.5" />
                {/* Chassis Top Face */}
                <rect x="160" y="24" width="400" height="444" rx="10" fill="url(#v9ChassisGrad)" stroke="#C8A24A" strokeWidth="2.2" />

                {/* Top Console Header */}
                <circle cx="182" cy="46" r="4" fill={verified ? '#34D399' : '#E2C275'} />
                <text
                  x="194"
                  y="50"
                  fill="#E2C275"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="10.5"
                  fontWeight="700"
                  letterSpacing="2"
                >
                  VISA INSPECTION TERMINAL
                </text>
                <text
                  x="540"
                  y="50"
                  textAnchor="end"
                  fill="#A8B3C7"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="10.5"
                  fontWeight="700"
                  letterSpacing="1.6"
                >
                  {world.visaCode}
                </text>

                {/* Split-Flap Status Screen */}
                <rect x="180" y="62" width="360" height="58" rx="4" fill="#080C15" stroke="#3B465E" strokeWidth="1.4" />
                <text
                  x="192"
                  y="80"
                  fill="#94A3B8"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="10"
                  fontWeight="600"
                  letterSpacing="1.4"
                >
                  REALM TRANSIT PORT
                </text>
                <text
                  x="528"
                  y="80"
                  textAnchor="end"
                  fill={verified ? '#34D399' : '#E2C275'}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="10"
                  fontWeight="700"
                  letterSpacing="1.4"
                >
                  {verified ? 'CLEARANCE GRANTED' : 'INSPECTION HOLD'}
                </text>
                <line x1="190" y1="88" x2="530" y2="88" stroke="#1E293B" strokeWidth="1" />
                <text
                  x="192"
                  y="109"
                  fill="#F6F2E9"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="13.5"
                  fontWeight="800"
                  letterSpacing="1.6"
                >
                  {terminalStatus}
                </text>

                {/* LED Clearance Strip */}
                <rect x="180" y="130" width="244" height="14" rx="7" fill="#080C15" stroke="#334155" strokeWidth="1.2" />
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                  const active =
                    verified ||
                    (phase === 'scan' && i <= Math.floor(scanP * 8)) ||
                    (phase === 'approach' && i < 2);
                  return (
                    <rect
                      key={i}
                      x={186 + i * 29.5}
                      y="133.5"
                      width="24"
                      height="7"
                      rx="3.5"
                      fill={!active ? '#1E293B' : verified ? '#10B981' : '#E2C275'}
                    />
                  );
                })}
                <text
                  x="540"
                  y="141"
                  textAnchor="end"
                  fill={verified ? '#34D399' : '#E2C275'}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="10.5"
                  fontWeight="800"
                  letterSpacing="1.3"
                >
                  {verified ? 'VISA VERIFIED ✓' : phase === 'scan' ? 'SCANNING...' : 'READY'}
                </text>

                {/* Biometric Optical Glass Scan Bed */}
                <rect x="180" y="218" width="360" height="232" rx="5" fill="url(#v9GlassGrad)" stroke="#475569" strokeWidth="2" />
                {/* Brass Optical Framing Corners */}
                <path
                  d="M 204 256 V 236 H 224 M 516 256 V 236 H 496 M 204 412 V 432 H 224 M 516 412 V 432 H 496"
                  stroke="#E2C275"
                  strokeWidth="2.2"
                  fill="none"
                  strokeOpacity="0.82"
                />
                <rect
                  x="294"
                  y="244"
                  width="132"
                  height="176"
                  rx="7"
                  fill="none"
                  stroke="#E2C275"
                  strokeOpacity="0.28"
                  strokeDasharray="6 4"
                  strokeWidth="1.4"
                />
                <text
                  x="360"
                  y="441"
                  textAnchor="middle"
                  fill="#E2C275"
                  fillOpacity="0.82"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="10"
                  fontWeight="700"
                  letterSpacing="1.6"
                >
                  PLACE VISABOUND FACE UP
                </text>

                {/* Continuous Floor/Glass Shadow (sharpens as z: 72 -> 0) */}
                {shadowOpacity > 0.02 && (
                  <g
                    transform={`translate(${360 + passportDx + shadowOffsetX}, ${332 + passportDy + shadowOffsetY}) rotate(${passportRot}) scale(${passportScale})`}
                    opacity={shadowOpacity}
                  >
                    <rect x="-64" y="-87" width="128" height="174" rx="8" fill="#020409" />
                  </g>
                )}

                {/* CLIPPED PASSPORT BOOKLET (Drawn cleanly into Stationary Roller Feeder Slot!) */}
                <g clipPath="url(#v9FeederSlotClip)">
                  <g
                    data-testid="travel-act1-passport"
                    transform={`translate(${360 + passportDx}, ${332 + passportDy}) rotate(${passportRot}) scale(${passportScale})`}
                  >
                    {/* Navy Leather Cover */}
                    <rect
                      x="-64"
                      y="-87"
                      width="128"
                      height="174"
                      rx="8"
                      fill="url(#v9BookletGrad)"
                      stroke="#E2C275"
                      strokeWidth="2"
                    />
                    {/* Spine Binding Strip */}
                    <rect x="-64" y="-87" width="11" height="174" rx="4" fill="#C8A24A" fillOpacity="0.32" />
                    <line x1="-53" y1="-85" x2="-53" y2="85" stroke="#E2C275" strokeOpacity="0.45" strokeWidth="1" />
                    {/* Embossed Title & Emblem */}
                    <text
                      x="5"
                      y="-54"
                      textAnchor="middle"
                      fill="#E2C275"
                      fontFamily="Georgia, serif"
                      fontSize="14"
                      fontWeight="700"
                      letterSpacing="2"
                    >
                      VISABOUND
                    </text>
                    <text
                      x="5"
                      y="-38"
                      textAnchor="middle"
                      fill="#E2C275"
                      fillOpacity="0.8"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="10"
                      fontWeight="600"
                      letterSpacing="1.2"
                    >
                      REALM TRANSIT
                    </text>
                    {/* Gold Compass Emblem */}
                    <g transform="translate(5, 6)">
                      <circle cx="0" cy="0" r="24" fill="none" stroke="#E2C275" strokeWidth="1.5" />
                      <polygon points="0,-20 4,-4 20,0 4,4 0,20 -4,4 -20,0 -4,-4" fill="#E2C275" />
                      <circle cx="0" cy="0" r="3" fill="#0E1525" />
                    </g>
                    {/* Serial Number Foil Stamp */}
                    <line x1="-44" y1="54" x2="54" y2="54" stroke="#E2C275" strokeOpacity="0.35" strokeWidth="1" />
                    <text
                      x="5"
                      y="71"
                      textAnchor="middle"
                      fill="#E2C275"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="10"
                      fontWeight="700"
                      letterSpacing="1"
                    >
                      {serialId.slice(0, 14)}
                    </text>
                  </g>
                </g>

                {/* Turquoise-Gold Optical Scan Beam */}
                {laserSweep >= 0 && (
                  <g>
                    <rect
                      x="186"
                      y={230 + laserSweep * 204}
                      width="348"
                      height="6"
                      rx="3"
                      fill="url(#v9LaserGrad)"
                    />
                    <rect
                      x="186"
                      y={224 + laserSweep * 204}
                      width="348"
                      height="18"
                      fill="url(#v9LaserGrad)"
                      opacity="0.25"
                    />
                  </g>
                )}

                {/* Destination World Holographic Crest + Emerald VISA VERIFIED Stamp */}
                {holoOpacity > 0.01 && (
                  <g opacity={holoOpacity}>
                    <g transform="translate(310, 272)">
                      <circle
                        cx="50"
                        cy="50"
                        r="46"
                        fill="rgba(16, 185, 129, 0.14)"
                        stroke="#34D399"
                        strokeWidth="1.8"
                        strokeDasharray="6 4"
                      />
                      <circle cx="50" cy="50" r="38" fill="none" stroke="#E2C275" strokeWidth="1.3" />
                      <WorldHoloCrest crest={gateMeta.crest} color="#5EEAD4" />
                    </g>
                    {verified && (
                      <g transform="translate(360, 392)">
                        <rect
                          x="-106"
                          y="-14"
                          width="212"
                          height="28"
                          rx="4"
                          fill="#062825"
                          fillOpacity="0.94"
                          stroke="#34D399"
                          strokeWidth="1.8"
                        />
                        <text
                          x="0"
                          y="4"
                          textAnchor="middle"
                          fill="#6EE7B7"
                          fontFamily="JetBrains Mono, monospace"
                          fontSize="11"
                          fontWeight="800"
                          letterSpacing="1.8"
                        >
                          VISA VERIFIED · {world.visaCode}
                        </text>
                      </g>
                    )}
                  </g>
                )}

                {/* STATIONARY BRASS FEEDER LIP & RECESSED ROLLER SLOT (Always above clipped passport!) */}
                <g>
                  <rect
                    x="180"
                    y="156"
                    width="360"
                    height="62"
                    rx="5"
                    fill="#090D16"
                    stroke="#C8A24A"
                    strokeOpacity="0.72"
                    strokeWidth="2"
                  />
                  {/* Recessed Dark Slot Opening */}
                  <rect x="196" y="170" width="328" height="32" rx="3" fill="#03050A" stroke="#334155" strokeWidth="1.2" />
                  {/* 4 Mechanical Brass Feed Rollers */}
                  {[216, 294, 372, 450].map((rx, idx) => {
                    const stripeShift = rollersSpinning ? ((t * 110 + idx * 7) % 10) : 0;
                    return (
                      <g key={rx}>
                        <rect
                          x={rx}
                          y="177"
                          width="54"
                          height="18"
                          rx="5"
                          fill="#2B364B"
                          stroke="#C8A24A"
                          strokeWidth="1.4"
                        />
                        {[0, 1, 2].map((s) => (
                          <line
                            key={s}
                            x1={rx + 4}
                            y1={179 + ((s * 6 + stripeShift) % 15)}
                            x2={rx + 50}
                            y2={179 + ((s * 6 + stripeShift) % 15)}
                            stroke="#E2C275"
                            strokeWidth="1.6"
                            strokeOpacity="0.75"
                          />
                        ))}
                      </g>
                    );
                  })}
                  {/* Brass Feeder Lip Highlight */}
                  <line x1="184" y1="217" x2="536" y2="217" stroke="#E2C275" strokeWidth="2.4" strokeOpacity="0.7" />
                </g>

                {/* LAYER 3: GLOVED ENVOY HAND (In the EXACT SAME 720x540 Coordinate Space — Zero Drift!) */}
                {handOpacity > 0.01 && (
                  <g
                    data-testid="travel-act1-hand"
                    opacity={handOpacity}
                    transform={`translate(${360 + handDx}, ${332 + handDy}) rotate(${passportRot}) scale(${passportScale})`}
                  >
                    {/* Hand Drop Shadow */}
                    <path
                      d="M 46 34 C 74 28 106 42 126 70 L 178 168 L 116 198 L 62 118 C 46 98 34 62 46 34 Z"
                      fill="#020409"
                      opacity="0.34"
                      transform="translate(10, 12)"
                    />
                    {/* Gloved Fingers Gripping Bottom-Right Corner of Visabound Booklet (x: 30..64, y: 24..86) */}
                    <g stroke="#1A1614" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      {/* Index Finger resting over right-lower edge */}
                      <path
                        d="M 38 22 C 26 24 22 36 32 42 L 72 48 C 80 48 84 36 76 30 Z"
                        fill="#EAE0CC"
                      />
                      {/* Thumb gripping lower-right border */}
                      <path
                        d="M 24 58 C 14 62 14 75 26 80 L 66 84 C 76 84 80 70 72 62 Z"
                        fill="#E2D5BC"
                      />
                      {/* Hand Palm & Leather Archival Glove Back */}
                      <path
                        d="M 54 28 C 82 22 112 34 128 60 L 146 106 L 96 130 L 58 92 C 48 80 44 48 54 28 Z"
                        fill="#D9C7A6"
                      />
                      {/* Glove Seam Stitching */}
                      <path d="M 76 42 L 106 86 M 92 38 L 122 80" stroke="#7A623C" strokeWidth="1.5" fill="none" />
                      {/* Crisp White Diplomatic Cuff */}
                      <path d="M 92 120 L 150 92 L 160 112 L 102 142 Z" fill="#FBF6EA" />
                      {/* Navy Consular Coat Sleeve & Gold Braid */}
                      <path d="M 102 136 L 162 106 L 204 222 L 138 238 Z" fill="#18243E" />
                      <path d="M 110 150 L 166 122" stroke="#E2C275" strokeWidth="3.6" fill="none" />
                      <path d="M 115 162 L 171 134" stroke="#E2C275" strokeWidth="1.6" fill="none" />
                    </g>
                  </g>
                )}
              </g>
            </svg>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ACT 2: ENCHANTED BRASS SKY-GALLEON ATLAS VOYAGE (1.90s - 4.40s)      */}
      {/* Smooth 260ms brass-and-parchment iris/dissolve over Act 1!           */}
      {/* ==================================================================== */}
      {showAct2 && (
        <div
          data-testid="travel-act2-voyage"
          className="absolute inset-0 overflow-hidden flex items-center justify-center"
          style={{
            opacity: clamp01((t - 1.88) / 0.16),
            clipPath:
              act2IrisP < 0.999
                ? `circle(${Math.round(act2IrisP * 145)}% at 50% 44%)`
                : undefined,
            background: `linear-gradient(180deg, ${gateMeta.skyTop} 0%, ${gateMeta.skyMid} 48%, ${gateMeta.skyBottom} 100%)`,
          }}
        >
          {/* Warm Painterly Cartographic Sky Wash (Zero External Network Stall) */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(ellipse 90% 62% at 62% 38%, rgba(246, 238, 223, 0.22) 0%, transparent 62%), linear-gradient(180deg, ${gateMeta.skyTop} 0%, ${gateMeta.skyMid} 48%, ${gateMeta.skyBottom} 100%)`,
            }}
          />

          {/* Subtle Gilded Brass Iris Ring during the 260ms Act 1 -> Act 2 Dissolve */}
          {act2IrisP > 0.02 && act2IrisP < 0.98 && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(circle at 50% 44%, transparent ${Math.max(
                  0,
                  act2IrisP * 92 - 6
                )}%, rgba(226, 194, 117, 0.55) ${act2IrisP * 92}%, transparent ${
                  act2IrisP * 92 + 4
                }%)`,
              }}
            />
          )}

          {/* Soft Lower Cloud Mist Grounding (eliminates bottom SVG seam on all aspect ratios) */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[22%] z-[5]"
            style={{
              background: `linear-gradient(to top, ${gateMeta.cloudTint}99 0%, ${gateMeta.cloudTint}33 55%, transparent 100%)`,
            }}
          />

          {/* ONE UNIFIED ACT 2 SVG STAGE (viewBox="0 0 1200 640", preserveAspectRatio="xMidYMid meet") */}
          <svg
            viewBox="0 0 1200 640"
            preserveAspectRatio="xMidYMid meet"
            className="relative z-10 w-full h-full max-w-[1440px]"
            style={{ overflow: 'visible' }}
            aria-hidden="true"
          >
            <defs>
              {/* True Progress Reveal Mask: reveals dashed crimson-and-gold route strictly BEHIND Sky-Galleon */}
              <mask id="v9VoyageTrailMask" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="640">
                <path
                  d={`M ${VOYAGE_P0.x} ${VOYAGE_P0.y} C ${VOYAGE_P1.x} ${VOYAGE_P1.y}, ${VOYAGE_P2.x} ${VOYAGE_P2.y}, ${VOYAGE_P3.x} ${VOYAGE_P3.y}`}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="18"
                  strokeLinecap="round"
                  pathLength={1000}
                  strokeDasharray="1000 1000"
                  strokeDashoffset={Math.round((1 - voyageU) * 1000)}
                />
              </mask>
            </defs>
            {/* Etched Cartographic Rhumb Lines & Compass Rose Watermark */}
            <g stroke="#F6EEDF" strokeOpacity="0.16" fill="none">
              <circle cx="600" cy="310" r="220" strokeDasharray="6 8" strokeWidth="1.2" />
              <circle cx="600" cy="310" r="145" strokeWidth="1" />
              <line x1="120" y1="310" x2="1080" y2="310" strokeDasharray="4 10" />
              <line x1="600" y1="50" x2="600" y2="570" strokeDasharray="4 10" />
              <line x1="250" y1="80" x2="950" y2="540" strokeOpacity="0.1" />
              <line x1="950" y1="80" x2="250" y2="540" strokeOpacity="0.1" />
              <polygon
                points="600,224 612,298 686,310 612,322 600,396 588,322 514,310 588,298"
                stroke="#E2C275"
                strokeOpacity="0.22"
                strokeWidth="1.4"
              />
            </g>

            {/* Distant World-Specific Architectural & Mountain Horizon Silhouette (Slow Parallax) */}
            <g transform={`translate(${-voyageU * 45}, 0)`} opacity="0.44">
              {targetWorldId === 'world-2' ? (
                <path
                  d="M -40 500 L 120 405 L 250 430 L 390 365 L 540 412 L 690 348 L 835 398 L 990 356 L 1160 408 L 1290 450 L 1290 660 L -40 660 Z"
                  fill="#0B2233"
                />
              ) : targetWorldId === 'world-3' ? (
                <path
                  d="M -40 510 L 160 390 L 310 435 L 470 322 L 580 350 L 720 296 L 860 390 L 1040 342 L 1240 430 L 1290 660 L -40 660 Z"
                  fill="#23100E"
                />
              ) : targetWorldId === 'world-4' ? (
                <path
                  d="M -40 490 Q 110 380 240 420 Q 370 340 520 395 Q 670 315 820 385 Q 960 330 1120 395 L 1290 445 L 1290 660 L -40 660 Z"
                  fill="#0D241C"
                />
              ) : (
                <g fill="#161F31">
                  <path d="M -40 500 L 130 410 L 290 438 L 460 370 L 630 415 L 820 354 L 1010 392 L 1260 432 L 1290 660 L -40 660 Z" />
                  {/* Distant Meridian Railway Viaduct Arches */}
                  <path
                    d="M 270 436 H 890 V 464 H 270 Z"
                    fill="#1D273B"
                    stroke="#E2C275"
                    strokeOpacity="0.24"
                    strokeWidth="1.2"
                  />
                  {[305, 375, 445, 515, 585, 655, 725, 795].map((ax) => (
                    <path
                      key={ax}
                      d={`M ${ax} 464 V 448 A 22 22 0 0 1 ${ax + 44} 448 V 464 Z`}
                      fill={gateMeta.skyBottom}
                      fillOpacity="0.45"
                    />
                  ))}
                </g>
              )}
            </g>

            {/* Distant Painterly Cloud Bank (Parallax) */}
            <g transform={`translate(${-voyageU * 95}, 0)`} opacity="0.52">
              <path
                d="M -60 470 Q 80 398 200 436 Q 315 368 450 422 Q 580 374 720 432 Q 860 368 1010 428 Q 1140 388 1300 446 L 1360 660 L -80 660 Z"
                fill={gateMeta.cloudTint}
                stroke="#1A1614"
                strokeOpacity="0.18"
                strokeWidth="2"
              />
            </g>

            {/* Mid-Sky Hand-Inked Cloud Puffs (Faster Parallax) */}
            <g transform={`translate(${-voyageU * 190}, 0)`} opacity="0.82">
              <path
                d="M 175 182 C 194 152 242 150 264 170 C 288 148 336 156 348 186 C 368 192 370 214 346 220 L 172 220 C 148 214 152 188 175 182 Z"
                fill={gateMeta.cloudTint}
                stroke="#1A1614"
                strokeOpacity="0.26"
                strokeWidth="2"
              />
              <path
                d="M 655 138 C 676 108 728 106 752 128 C 778 108 826 118 840 146 C 860 152 862 174 838 180 L 652 180 C 628 174 632 146 655 138 Z"
                fill={gateMeta.cloudTint}
                stroke="#1A1614"
                strokeOpacity="0.26"
                strokeWidth="2"
              />
              <path
                d="M 1035 204 C 1054 178 1102 176 1122 194 C 1146 176 1190 184 1204 210 C 1222 216 1222 236 1198 242 L 1032 242 C 1012 236 1014 210 1035 204 Z"
                fill={gateMeta.cloudTint}
                stroke="#1A1614"
                strokeOpacity="0.22"
                strokeWidth="2"
              />
            </g>

            {/* LEFT DEPARTURE SKY-PIER (Anchored at P0 = (170, 425)) */}
            <g>
              <path
                d="M 56 462 L 266 462 L 244 516 L 78 516 Z"
                fill="#282320"
                stroke="#1A1614"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <ellipse cx="170" cy="462" rx="88" ry="15" fill="#1C2434" stroke="#E2C275" strokeWidth="2.2" />
              <ellipse cx="170" cy="462" rx="58" ry="9" fill="none" stroke="#E2C275" strokeWidth="1.4" strokeDasharray="6 5" />
              {/* Mooring Brass Bollards & Beacon */}
              <rect x="94" y="438" width="10" height="24" rx="2" fill="#C89B45" stroke="#1A1614" strokeWidth="2" />
              <circle cx="99" cy="434" r="5" fill="#FEF08A" stroke="#1A1614" strokeWidth="1.5" />
              <text
                x="170"
                y="498"
                textAnchor="middle"
                fill="#E2C275"
                fontFamily="JetBrains Mono, monospace"
                fontSize="11"
                fontWeight="800"
                letterSpacing="1.8"
              >
                SKY-PIER DEPARTURE
              </text>
            </g>

            {/* RIGHT DESTINATION CITADEL SEAL (Anchored at P3 = (1010, 418)) */}
            <g>
              <path
                d="M 886 456 L 1134 456 L 1106 520 L 914 520 Z"
                fill="#2B241E"
                stroke="#1A1614"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Citadel Seal Rings */}
              <ellipse cx="1010" cy="456" rx="100" ry="18" fill="#172234" stroke="#E2C275" strokeWidth="2.6" />
              <ellipse cx="1010" cy="456" rx="70" ry="12" fill="none" stroke={gateMeta.keelGlow} strokeWidth="1.8" strokeDasharray="8 5" />
              <circle cx="1010" cy="456" r="6" fill="#E2C275" />
              <text
                x="1010"
                y="497"
                textAnchor="middle"
                fill="#E2C275"
                fontFamily="JetBrains Mono, monospace"
                fontSize="11.5"
                fontWeight="800"
                letterSpacing="2"
              >
                CITADEL SEAL · {world.visaCode}
              </text>
            </g>

            {/* GLOWING DASHED CRIMSON-AND-GOLD ROUTE TRAIL (Masked 1:1 Behind Sky-Galleon!) */}
            <g>
              {/* Faint Guide Arc Ahead */}
              <path
                d={`M ${VOYAGE_P0.x} ${VOYAGE_P0.y} C ${VOYAGE_P1.x} ${VOYAGE_P1.y}, ${VOYAGE_P2.x} ${VOYAGE_P2.y}, ${VOYAGE_P3.x} ${VOYAGE_P3.y}`}
                fill="none"
                stroke="#F6EEDF"
                strokeOpacity="0.24"
                strokeWidth="2"
                strokeDasharray="6 10"
              />
              {/* Active Crimson-and-Gold Stitched Trail Drawn Strictly Behind Ship via SVG Mask */}
              <g mask="url(#v9VoyageTrailMask)">
                <path
                  d={`M ${VOYAGE_P0.x} ${VOYAGE_P0.y} C ${VOYAGE_P1.x} ${VOYAGE_P1.y}, ${VOYAGE_P2.x} ${VOYAGE_P2.y}, ${VOYAGE_P3.x} ${VOYAGE_P3.y}`}
                  fill="none"
                  stroke="#991B1B"
                  strokeWidth="5.2"
                  strokeLinecap="round"
                  strokeDasharray="16 11"
                  opacity="0.94"
                />
                <path
                  d={`M ${VOYAGE_P0.x} ${VOYAGE_P0.y} C ${VOYAGE_P1.x} ${VOYAGE_P1.y}, ${VOYAGE_P2.x} ${VOYAGE_P2.y}, ${VOYAGE_P3.x} ${VOYAGE_P3.y}`}
                  fill="none"
                  stroke="#FDE68A"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeDasharray="8 19"
                />
              </g>
            </g>

            {/* Trailing Arcane Wake Motes */}
            {wakeSamples.map((mote) => (
              <g key={mote.key} opacity={mote.opacity}>
                <circle cx={mote.x} cy={mote.y} r={mote.r * 1.9} fill={gateMeta.keelGlow} opacity="0.32" />
                <circle cx={mote.x} cy={mote.y} r={mote.r} fill="#FEF08A" />
              </g>
            ))}

            {/* Golden Arrival Ripple Rings at Destination Citadel Seal */}
            {arrivalP > 0.01 && (
              <g>
                <ellipse
                  cx="1010"
                  cy="456"
                  rx={56 + arrivalP * 92}
                  ry={11 + arrivalP * 20}
                  fill="none"
                  stroke="#FDE68A"
                  strokeWidth={3.2 * (1 - arrivalP * 0.65)}
                  opacity={1 - arrivalP * 0.72}
                />
                <ellipse
                  cx="1010"
                  cy="456"
                  rx={32 + arrivalP * 64}
                  ry={7 + arrivalP * 13}
                  fill="none"
                  stroke={gateMeta.keelGlow}
                  strokeWidth={2.4 * (1 - arrivalP * 0.5)}
                  opacity={1 - arrivalP * 0.55}
                />
              </g>
            )}

            {/* ENCHANTED BRASS CONSULAR SKY-GALLEON (Driven along exact Cubic Bézier P(u)!) */}
            <g
              data-testid="travel-act2-galleon"
              transform={`translate(${shipPos.x.toFixed(2)}, ${(shipPos.y + shipBobY - 26).toFixed(2)}) rotate(${shipPitchDeg.toFixed(2)}) scale(0.95) translate(-115, -72)`}
            >
              <ConsularSkyGalleonSvg
                timeSec={t}
                keelGlow={gateMeta.keelGlow}
                sailAccent={gateMeta.sailAccent}
              />
            </g>

            {/* ARRIVED · [WORLD NAME] Diplomatic Stamp Banner */}
            {arrivalP > 0.05 && (
              <g
                transform={`translate(1010, ${324 - arrivalP * 14}) scale(${0.86 + arrivalP * 0.14})`}
                opacity={clamp01(arrivalP * 1.6)}
              >
                <rect
                  x="-152"
                  y="-24"
                  width="304"
                  height="48"
                  rx="6"
                  fill="#0E1525"
                  fillOpacity="0.94"
                  stroke="#E2C275"
                  strokeWidth="2.4"
                />
                <text
                  x="0"
                  y="-4"
                  textAnchor="middle"
                  fill="#6EE7B7"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="10.5"
                  fontWeight="800"
                  letterSpacing="2.2"
                >
                  ARRIVED · {world.visaCode}
                </text>
                <text
                  x="0"
                  y="15"
                  textAnchor="middle"
                  fill="#FBF6EA"
                  fontFamily="Georgia, serif"
                  fontSize="14.5"
                  fontWeight="700"
                  letterSpacing="0.8"
                >
                  {world.name}
                </text>
              </g>
            )}
          </svg>
        </div>
      )}

      {/* Bottom Status Strip */}
      <div className="fixed bottom-4 sm:bottom-6 inset-x-4 z-40 flex items-center justify-center pointer-events-none">
        <div className="flex items-center gap-3 px-4 py-2 rounded-sm border border-[#C8A24A]/60 bg-[#0D1322]/92 shadow-xl">
          {verified ? (
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-[#E2C275] shadow-[0_0_8px_#E2C275]" />
          )}
          <span className="font-mono-tabular text-[11px] sm:text-xs uppercase tracking-[0.16em] text-[#F6F2E9]">
            {phase === 'approach'
              ? `Presenting Visabound at ${gateMeta.gate}`
              : phase === 'scan'
              ? `Verifying ${world.shortName} Visa Credentials...`
              : phase === 'insert'
              ? `Visa Verified · Boarding Consular Sky-Galleon`
              : phase === 'voyage'
              ? `Consular Sky-Galleon Charting Course to ${world.name}`
              : `Arrived · Descending onto ${world.shortName} Atlas`}
          </span>
        </div>
      </div>
    </div>
  );
};
