import React, { useLayoutEffect, useState } from 'react';
import { CombatVfxEvent } from '../../game/types';

interface CombatVfxOverlayProps {
  events: CombatVfxEvent[];
  arenaRef: React.RefObject<HTMLDivElement | null>;
  reducedVfx?: boolean;
}

interface Point {
  x: number;
  y: number;
}

interface MeasuredVfx {
  ev: CombatVfxEvent;
  sourcePt: Point | null;
  targetPts: Point[];
}

function getStrokePalette(vfxType: CombatVfxEvent['vfxType']) {
  switch (vfxType) {
    case 'cinder_bolt':
    case 'cinder_aoe':
      return { primary: '#EA580C', glow: '#FDE047', fill: 'rgba(234,88,12,0.32)' };
    case 'frost_lance':
    case 'frost_aoe':
    case 'frost_ward':
      return { primary: '#38BDF8', glow: '#E0F2FE', fill: 'rgba(56,189,248,0.28)' };
    case 'chrono_slash':
    case 'chrono_aoe':
    case 'chrono_rewind':
      return { primary: '#D99B26', glow: '#FEF3C7', fill: 'rgba(217,155,38,0.3)' };
    case 'vanguard_aegis':
      return { primary: '#E2C275', glow: '#FEF9C3', fill: 'rgba(200,162,74,0.26)' };
    case 'warden_heal':
      return { primary: '#10B981', glow: '#D1FAE5', fill: 'rgba(16,185,129,0.26)' };
    case 'verdant_arrow':
    case 'verdant_aoe':
    case 'verdant_thorn':
      return { primary: '#10B981', glow: '#A7F3D0', fill: 'rgba(16,185,129,0.28)' };
    case 'thermal_shock':
      return { primary: '#F97316', glow: '#38BDF8', fill: 'rgba(249,115,22,0.34)' };
    case 'wildfire_detonation':
      return { primary: '#EA580C', glow: '#34D399', fill: 'rgba(234,88,12,0.36)' };
    case 'permafrost_root':
      return { primary: '#10B981', glow: '#7DD3FC', fill: 'rgba(16,185,129,0.34)' };
    case 'temporal_echo':
      return { primary: '#E2C275', glow: '#FEF08A', fill: 'rgba(226,194,117,0.34)' };
    case 'relay_strike':
      return { primary: '#FACC15', glow: '#FEF9C3', fill: 'rgba(250,204,21,0.36)' };
    case 'guard_breach':
      return { primary: '#FACC15', glow: '#FEF9C3', fill: 'rgba(250,204,21,0.34)' };
    case 'collision_impact':
      return { primary: '#F59E0B', glow: '#FDE68A', fill: 'rgba(245,158,11,0.36)' };
    case 'counter_parry':
      return { primary: '#E2C275', glow: '#7DD3FC', fill: 'rgba(226,194,117,0.34)' };
    case 'enemy_riposte':
      return { primary: '#E11D48', glow: '#FECDD3', fill: 'rgba(225,29,72,0.34)' };
    case 'boss_phase':
      return { primary: '#E2C275', glow: '#EF4444', fill: 'rgba(220,38,38,0.34)' };
    default:
      return { primary: '#DC2626', glow: '#FCA5A5', fill: 'rgba(220,38,38,0.28)' };
  }
}

/** Bespoke Per-Skill Elemental Impact Geometry at Target Coordinates (nested scale wrapper avoids CSS transform override) */
const ImpactGlyph: React.FC<{
  vfxType: CombatVfxEvent['vfxType'];
  isUltimate?: boolean;
  pal: { primary: string; glow: string; fill: string };
}> = ({ vfxType, isUltimate, pal }) => {
  const scale = isUltimate ? 1.28 : 1;

  // Cinder: Expanding Ember Ring + Rising Flame Licks
  if (vfxType === 'cinder_bolt' || vfxType === 'cinder_aoe') {
    return (
      <g transform={`scale(${scale})`}>
        <g className="animate-vfx-expand">
          <circle
            r="34"
            fill={pal.fill}
            stroke={pal.primary}
            strokeWidth="2.6"
            strokeDasharray="10 5"
          />
          <circle r="22" fill="none" stroke={pal.glow} strokeWidth="1.6" opacity="0.85" />
        </g>
        <g className="animate-vfx-ember">
          <path
            d="M 0 -48 C 14 -26 22 -12 18 14 C 14 26 6 32 0 34 C -6 32 -14 26 -18 14 C -22 -12 -14 -26 0 -48 Z"
            fill={pal.fill}
            stroke={pal.primary}
            strokeWidth="2.4"
          />
          <path
            d="M 0 -32 C 8 -14 10 0 6 18 C 3 24 -3 24 -6 18 C -10 0 -8 -14 0 -32 Z"
            fill={pal.glow}
            opacity="0.9"
          />
          <path
            d="M -22 6 C -26 -8 -18 -20 -12 -28 C -10 -14 -14 -2 -18 8 Z"
            fill="#FB923C"
            opacity="0.85"
          />
          <path
            d="M 22 4 C 26 -10 18 -22 12 -30 C 10 -16 14 -4 18 6 Z"
            fill="#FDE047"
            opacity="0.85"
          />
          <circle cx="-22" cy="-22" r="3" fill="#FDE047" />
          <circle cx="24" cy="-26" r="2.6" fill="#FB923C" />
          <circle cx="14" cy="-40" r="2.2" fill="#FEF08A" />
          <circle cx="-12" cy="-38" r="2" fill="#FDBA74" />
        </g>
      </g>
    );
  }

  // Frost: Spinning Faceted Ice Crystal Shatter
  if (vfxType === 'frost_lance' || vfxType === 'frost_aoe' || vfxType === 'frost_ward') {
    return (
      <g transform={`scale(${scale})`}>
        <g className="animate-vfx-crystal">
          <polygon
            points="0,-44 12,-11 40,0 12,11 0,44 -12,11 -40,0 -12,-11"
            fill={pal.fill}
            stroke={pal.primary}
            strokeWidth="2.2"
          />
          <polygon
            points="0,-26 7,-7 24,0 7,7 0,26 -7,7 -24,0 -7,-7"
            fill={pal.glow}
            opacity="0.8"
          />
          <polygon points="-28,-28 -16,-14 -29,-11" fill="#BAE6FD" stroke="#E0F2FE" strokeWidth="1" />
          <polygon points="29,-24 17,-10 30,-7" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="1" />
          <polygon points="24,26 12,15 27,13" fill="#7DD3FC" />
          <polygon points="-26,24 -13,14 -25,11" fill="#BAE6FD" />
        </g>
      </g>
    );
  }

  // Chrono: Rotating Brass Clockwork Astrolabe Reticle & Arc Slash
  if (vfxType === 'chrono_slash' || vfxType === 'chrono_aoe' || vfxType === 'chrono_rewind') {
    return (
      <g transform={`scale(${scale})`}>
        <g className="animate-vfx-clockwork">
          <circle r="38" fill={pal.fill} stroke={pal.primary} strokeWidth="2.4" strokeDasharray="8 4" />
          <circle r="27" fill="none" stroke={pal.glow} strokeWidth="1.6" strokeDasharray="3 4" />
          <circle r="14" fill="none" stroke={pal.primary} strokeWidth="1.4" />
          {[0, 90, 180, 270].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={Math.cos(rad) * 28}
                y1={Math.sin(rad) * 28}
                x2={Math.cos(rad) * 42}
                y2={Math.sin(rad) * 42}
                stroke={pal.glow}
                strokeWidth="2"
                strokeLinecap="round"
              />
            );
          })}
          <path d="M 0 -24 V 0 L 17 11" stroke={pal.glow} strokeWidth="2.6" strokeLinecap="round" />
        </g>
        <g className="animate-vfx-expand">
          <path d="M -34 -20 Q 0 -38 36 22" stroke="#FEF3C7" strokeWidth="3.4" fill="none" strokeLinecap="round" />
        </g>
      </g>
    );
  }

  // Warden: Emerald Rune Healing Well
  if (vfxType === 'warden_heal') {
    return (
      <g transform={`scale(${scale})`}>
        <g className="animate-vfx-expand">
          <ellipse cx="0" cy="14" rx="34" ry="14" fill={pal.fill} stroke={pal.primary} strokeWidth="2.2" />
          <path d="M 0 -24 V 18 M -18 -3 H 18" stroke={pal.glow} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="-18" cy="-16" r="3" fill="#6EE7B7" />
          <circle cx="18" cy="-22" r="2.5" fill="#A7F3D0" />
        </g>
      </g>
    );
  }

  // Vanguard: Golden Bastion Hex-Dome
  if (vfxType === 'vanguard_aegis') {
    return (
      <g transform={`scale(${scale})`}>
        <g className="animate-vfx-expand">
          <polygon points="0,-38 33,-19 33,19 0,38 -33,19 -33,-19" fill={pal.fill} stroke={pal.primary} strokeWidth="2.6" />
          <polygon points="0,-24 21,-12 21,12 0,24 -21,12 -21,-12" fill="none" stroke={pal.glow} strokeWidth="1.6" />
        </g>
      </g>
    );
  }

  // Verdant: Snapping Briar Thorn Arc & Drifting Emerald Leaves
  if (vfxType === 'verdant_arrow' || vfxType === 'verdant_aoe' || vfxType === 'verdant_thorn') {
    return (
      <g transform={`scale(${scale})`}>
        <g className="animate-vfx-expand">
          <path
            d="M -38 20 Q -6 -20 38 -24 Q 16 10 -14 36 Z"
            fill={pal.fill}
            stroke={pal.primary}
            strokeWidth="2.4"
          />
          <path d="M -32 16 Q 0 -6 32 -20" stroke={pal.glow} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <path d="M -28 -22 Q 0 0 28 24" stroke={pal.primary} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          {/* Thorn barbs */}
          <polygon points="-10,-2 -16,-12 -4,-8" fill="#A7F3D0" />
          <polygon points="10,-12 6,-22 18,-15" fill="#6EE7B7" />
        </g>
        <g className="animate-vfx-ember">
          <path d="M 24 -32 Q 36 -24 26 -12 Q 16 -20 24 -32 Z" fill="#6EE7B7" stroke="#065F46" strokeWidth="1" />
          <path d="M -28 24 Q -16 14 -14 28 Q -24 32 -28 24 Z" fill="#34D399" stroke="#065F46" strokeWidth="1" />
          <path d="M -20 -28 Q -10 -22 -14 -12 Q -24 -16 -20 -28 Z" fill="#A7F3D0" />
        </g>
      </g>
    );
  }

  // Elemental Reactions: Thermal Shock, Wildfire Detonation, Permafrost Root, Temporal Echo
  if (
    vfxType === 'thermal_shock' ||
    vfxType === 'wildfire_detonation' ||
    vfxType === 'permafrost_root' ||
    vfxType === 'temporal_echo'
  ) {
    return (
      <g transform={`scale(${scale * 1.18})`}>
        <g className="animate-vfx-clockwork">
          <circle r="45" fill={pal.fill} stroke={pal.primary} strokeWidth="3.2" strokeDasharray="16 6" />
          <circle r="31" fill="none" stroke={pal.glow} strokeWidth="2.8" />
        </g>
        <g className="animate-vfx-expand">
          <polygon
            points="0,-40 9,-11 38,-9 13,9 21,38 0,19 -21,38 -13,9 -38,-9 -9,-11"
            fill="none"
            stroke="#FEF08A"
            strokeWidth="2.4"
          />
        </g>
      </g>
    );
  }

  // Follow-Up Relay Strike: Golden Twin-Arc Assist Slash
  if (vfxType === 'relay_strike') {
    return (
      <g transform={`scale(${scale * 1.12})`}>
        <g className="animate-vfx-expand">
          <circle r="38" fill={pal.fill} stroke={pal.primary} strokeWidth="2.8" />
          <path d="M -38 -14 Q 0 -36 38 14" stroke="#FEF9C3" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M -34 18 Q 0 36 36 -18" stroke="#F59E0B" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      </g>
    );
  }

  // Guard Breach & Collision: Shattered Gold Starburst
  if (vfxType === 'guard_breach' || vfxType === 'collision_impact') {
    return (
      <g transform={`scale(${scale * 1.1})`}>
        <g className="animate-vfx-flare">
          <circle r="40" fill={pal.fill} stroke={pal.primary} strokeWidth="3" />
          <polygon
            points="0,-42 10,-12 40,-10 15,8 24,38 0,20 -24,38 -15,8 -40,-10 -10,-12"
            fill="none"
            stroke={pal.glow}
            strokeWidth="2.6"
          />
        </g>
      </g>
    );
  }

  // Courier Counter-Parry / Vow / Thorns: Sharp Metallic Cross-Flare & Spark Scatter
  if (vfxType === 'counter_parry') {
    return (
      <g transform={`scale(${scale * 1.16})`}>
        <g className="animate-vfx-flare">
          <circle r="36" fill={pal.fill} stroke={pal.primary} strokeWidth="2.6" strokeDasharray="10 5" />
          <path d="M -38 -28 L 38 28 M 38 -28 L -38 28" stroke={pal.glow} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M 0 -40 L 0 40 M -40 0 L 40 0" stroke="#FFFDF5" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
          <polygon points="0,-32 6,-8 30,0 6,8 0,32 -6,8 -30,0 -6,-8" fill="#FEF9C3" opacity="0.95" />
          <circle cx="-30" cy="-14" r="2.6" fill="#7DD3FC" />
          <circle cx="32" cy="12" r="2.6" fill="#FDE047" />
          <circle cx="24" cy="-30" r="2.2" fill="#FFFDF5" />
          <circle cx="-22" cy="30" r="2.2" fill="#7DD3FC" />
        </g>
      </g>
    );
  }

  // Enemy Riposte: Crimson Metallic Counter-Arc & Spark Scatter
  if (vfxType === 'enemy_riposte') {
    return (
      <g transform={`scale(${scale * 1.12})`}>
        <g className="animate-vfx-flare">
          <circle r="34" fill={pal.fill} stroke={pal.primary} strokeWidth="2.8" />
          <path d="M 36 -30 Q -6 -4 -36 30" stroke="#FFE4E6" strokeWidth="4.4" fill="none" strokeLinecap="round" />
          <path d="M 26 -34 L -30 20" stroke={pal.primary} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M -28 -22 L 28 22" stroke="#FDA4AF" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
          <polygon points="0,-26 5,-6 24,0 5,6 0,26 -5,6 -24,0 -5,-6" fill={pal.glow} opacity="0.92" />
          <circle cx="-32" cy="14" r="2.4" fill="#FECDD3" />
          <circle cx="30" cy="-18" r="2.4" fill="#FB7185" />
        </g>
      </g>
    );
  }

  // Default Hostile / Slash
  return (
    <g transform={`scale(${scale})`}>
      <g className="animate-vfx-expand">
        <circle r="30" fill={pal.fill} stroke={pal.primary} strokeWidth="2.4" />
        <path d="M -28 -20 L 28 20 M -20 24 L 24 -22" stroke={pal.glow} strokeWidth="3" strokeLinecap="round" />
      </g>
    </g>
  );
};

export const CombatVfxOverlay: React.FC<CombatVfxOverlayProps> = ({
  events,
  arenaRef,
  reducedVfx = false,
}) => {
  const [measured, setMeasured] = useState<MeasuredVfx[]>([]);
  const [boxSize, setBoxSize] = useState<{ w: number; h: number }>({ w: 1000, h: 480 });

  useLayoutEffect(() => {
    if (events.length === 0 || !arenaRef.current) {
      setMeasured([]);
      return;
    }
    const arenaRect = arenaRef.current.getBoundingClientRect();
    setBoxSize({
      w: Math.max(300, Math.round(arenaRect.width)),
      h: Math.max(200, Math.round(arenaRect.height)),
    });

    const locate = (unitId?: string): Point | null => {
      if (!unitId || !arenaRef.current) return null;
      const el = arenaRef.current.querySelector(`[data-unit-id="${unitId}"]`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: r.left - arenaRect.left + r.width / 2,
        y: r.top - arenaRect.top + r.height / 2,
      };
    };

    const next: MeasuredVfx[] = events.map((ev) => {
      const sourcePt = locate(ev.sourceId);
      const targetPts = ev.targetIds
        .map((tid) => locate(tid))
        .filter((p): p is Point => p !== null);
      return { ev, sourcePt, targetPts };
    });
    setMeasured(next);
  }, [events, arenaRef]);

  if (events.length === 0) return null;

  const primaryCallout =
    events.find(
      (e) =>
        e.isUltimate ||
        e.vfxType === 'guard_breach' ||
        e.vfxType === 'thermal_shock' ||
        e.vfxType === 'wildfire_detonation' ||
        e.vfxType === 'permafrost_root' ||
        e.vfxType === 'temporal_echo' ||
        e.vfxType === 'relay_strike' ||
        e.vfxType === 'counter_parry' ||
        e.vfxType === 'enemy_riposte'
    ) ?? events[0];

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden" aria-hidden="true">
      {!reducedVfx && measured.length > 0 && (
        <svg
          width={boxSize.w}
          height={boxSize.h}
          viewBox={`0 0 ${boxSize.w} ${boxSize.h}`}
          className="absolute inset-0 w-full h-full"
        >
          {measured.map(({ ev, sourcePt, targetPts }) => {
            const pal = getStrokePalette(ev.vfxType);
            const isEnemy = ev.vfxType.startsWith('enemy_') || ev.vfxType === 'boss_phase';
            const fallbackOrigin: Point = sourcePt ?? {
              x: isEnemy ? boxSize.w * 0.72 : boxSize.w * 0.28,
              y: boxSize.h * 0.52,
            };

            return (
              <g key={ev.id}>
                {targetPts.map((pt, idx) => {
                  const dx = pt.x - fallbackOrigin.x;
                  const dy = pt.y - fallbackOrigin.y;
                  const dist = Math.hypot(dx, dy);
                  const midX = (fallbackOrigin.x + pt.x) / 2;
                  const midY = (fallbackOrigin.y + pt.y) / 2 - (idx % 2 === 0 ? 34 : 18);

                  return (
                    <g key={`${ev.id}-t-${idx}`}>
                      {dist > 28 && (
                        <>
                          <path
                            d={`M ${fallbackOrigin.x} ${fallbackOrigin.y} Q ${midX} ${midY} ${pt.x} ${pt.y}`}
                            pathLength={1}
                            stroke={pal.primary}
                            strokeWidth={ev.isUltimate ? 8 : 4.5}
                            strokeLinecap="round"
                            fill="none"
                            opacity="0.9"
                            className="animate-vfx-beam"
                          />
                          <path
                            d={`M ${fallbackOrigin.x} ${fallbackOrigin.y} Q ${midX} ${midY} ${pt.x} ${pt.y}`}
                            pathLength={1}
                            stroke={pal.glow}
                            strokeWidth={ev.isUltimate ? 2.8 : 1.8}
                            strokeLinecap="round"
                            fill="none"
                            className="animate-vfx-beam"
                          />
                        </>
                      )}
                      <g transform={`translate(${pt.x}, ${pt.y})`}>
                        {/* Impact Flash Halo & Dust/Spark Burst for Melee, Collision & Counter Clashes */}
                        {(ev.vfxType === 'chrono_slash' ||
                          ev.vfxType === 'relay_strike' ||
                          ev.vfxType === 'collision_impact' ||
                          ev.vfxType === 'counter_parry' ||
                          ev.vfxType === 'enemy_riposte' ||
                          ev.vfxType === 'guard_breach' ||
                          ev.isUltimate) && (
                          <g className="animate-vfx-expand">
                            <circle
                              r={ev.isUltimate ? 34 : 24}
                              fill={pal.glow}
                              fillOpacity="0.22"
                              stroke={pal.primary}
                              strokeWidth="2.4"
                              strokeDasharray="6 4"
                            />
                            {[0, 48, 102, 158, 212, 268, 320].map((deg, pIdx) => {
                              const rad = (deg * Math.PI) / 180;
                              const r1 = 14 + (pIdx % 2) * 5;
                              const r2 = (ev.isUltimate ? 44 : 32) + (pIdx % 3) * 6;
                              return (
                                <g key={deg}>
                                  <line
                                    x1={Math.cos(rad) * r1}
                                    y1={Math.sin(rad) * r1}
                                    x2={Math.cos(rad) * r2}
                                    y2={Math.sin(rad) * r2}
                                    stroke={pIdx % 2 === 0 ? pal.glow : pal.primary}
                                    strokeWidth={pIdx % 2 === 0 ? 2.4 : 1.6}
                                    strokeLinecap="round"
                                  />
                                  <circle
                                    cx={Math.cos(rad) * (r2 + 4)}
                                    cy={Math.sin(rad) * (r2 + 4)}
                                    r={pIdx % 2 === 0 ? 2.6 : 1.8}
                                    fill={pal.glow}
                                  />
                                </g>
                              );
                            })}
                          </g>
                        )}
                        <ImpactGlyph vfxType={ev.vfxType} isUltimate={ev.isUltimate} pal={pal} />
                      </g>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      )}

      {/* Hand-Crafted Parchment & Brass Skill Callout Ribbon */}
      {primaryCallout?.calloutTitle && (
        <div
          key={`callout-${primaryCallout.id}`}
          className={`animate-vfx-callout absolute left-1/2 top-1/2 px-5 py-2 rounded-lg border-2 shadow-2xl text-center ${
            primaryCallout.vfxType === 'guard_breach' ||
            primaryCallout.vfxType === 'collision_impact' ||
            primaryCallout.vfxType === 'counter_parry'
              ? 'bg-[#2B1F09]/95 border-[#FDE047] text-[#FEF9C3]'
              : primaryCallout.isUltimate
              ? 'bg-[#22180A]/95 border-[#E2C275] text-[#FEF3C7]'
              : primaryCallout.vfxType.startsWith('enemy_') ||
                primaryCallout.vfxType === 'boss_phase'
              ? 'bg-[#2B0F14]/94 border-red-400/75 text-red-100'
              : 'bg-[#1A2130]/94 border-[#C8A24A] text-[#F5EFE2]'
          }`}
        >
          {primaryCallout.calloutActor && (
            <div className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#E2C275] font-bold">
              {primaryCallout.calloutActor}
              {primaryCallout.isUltimate ? ' · SOVEREIGN ULTIMATE' : ''}
            </div>
          )}
          <div className="font-serif-editorial text-sm sm:text-base font-bold tracking-wide whitespace-nowrap">
            {primaryCallout.calloutTitle}
          </div>
        </div>
      )}
    </div>
  );
};
