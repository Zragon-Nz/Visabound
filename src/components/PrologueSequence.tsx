import React, { useEffect, useId, useState } from 'react';
import { Pause, Play, Shuffle, Stamp } from 'lucide-react';
import { RANDOM_CALLSIGNS } from '../game/data';
import { soundFx } from '../utils/audio';

interface PrologueSequenceProps {
  initialCallsign?: string;
  onComplete: (chosenCallsign?: string) => void;
}

interface PrologueChapter {
  step: number;
  roman: string;
  kicker: string;
  title: string;
  caption: string;
  durationMs: number;
}

const CHAPTERS: PrologueChapter[] = [
  {
    step: 1,
    roman: 'I',
    kicker: 'ARCHIVE PLATE 01 · THE SUNDERING OF THE MERIDIAN',
    title: 'When the Great Compass Fractured',
    caption:
      'Centuries ago, the brass astrolabe anchoring the Four Realms of Vael cracked along its meridian. Skyways drifted apart, oceans rose around stone gates, and trade fell silent.',
    durationMs: 5800,
  },
  {
    step: 2,
    roman: 'II',
    kicker: 'ARCHIVE PLATE 02 · THE FOUR FRONTIER WORLDS',
    title: 'Concourse, Tides, Caldera, and Canopy',
    caption:
      'From the clockwork spires of Meridian Concourse to drowned Aurelia, volcanic Cinderveil, and the glass-leafed eaves of Sylvanglass—each realm guarded its border behind sealed wards.',
    durationMs: 6000,
  },
  {
    step: 3,
    roman: 'III',
    kicker: 'ARCHIVE PLATE 03 · THE REALM TRANSIT AUTHORITY',
    title: 'Ink, Brass, and the Visabound Charter',
    caption:
      'To stitch the worlds back together, the Realm Transit Authority forged gilded Visabound booklets—living passports bound in calfskin that record every border crossed and sovereign defeated.',
    durationMs: 5800,
  },
  {
    step: 4,
    roman: 'IV',
    kicker: 'ARCHIVE PLATE 04 · THE COURIER CORPS',
    title: 'Thirty-Two Couriers Across Four Elements',
    caption:
      'Vanguards, Arcanists, Strikers, and Wardens answer the embassy bell. Attuned to Cinder, Frost, Chrono, and Verdant, a squad of three enters where armies cannot march.',
    durationMs: 5800,
  },
  {
    step: 5,
    roman: 'V',
    kicker: 'ARCHIVE PLATE 05 · THE ELEMENTAL ACCORD',
    title: 'Combos That Shatter Border Wards',
    caption:
      'Prime foes with Burn, Chill, Thorn, or Mark—then detonate Thermal Shock, Wildfire, Permafrost Root, or Temporal Echo to break shields and turn lethal Sovereign turns in your favor.',
    durationMs: 6000,
  },
  {
    step: 6,
    roman: 'VI',
    kicker: 'ARCHIVE PLATE 06 · SEALED SOVEREIGNS & CLASSIFIED VISAS',
    title: 'Forty-Eight Stamps Wait in the Ledger',
    caption:
      'Four Ward Sovereigns hold the frontier gates, and twelve redacted wax seals hide secret feats known only to veteran Envoys. Your booklet begins blank—save for one stamp.',
    durationMs: 6000,
  },
  {
    step: 7,
    roman: 'VII',
    kicker: 'ARCHIVE PLATE 07 · PORT VAEL INDUCTION DESK',
    title: 'Inscribe Your Callsign & Seal Page One',
    caption:
      'Declare your courier callsign and press the brass Entry Visa into your new Visabound passport to begin your first expedition across the Meridian.',
    durationMs: 0,
  },
];

/** Bespoke Hand-Inked Archival Motion-SVG Vignettes (Zero AI images) */
const ChapterInkIllustration: React.FC<{ step: number; stamped: boolean }> = ({
  step,
  stamped,
}) => {
  const uid = useId().replace(/:/g, '');
  const parchmentId = `pro-parchment-${uid}`;
  const hatchId = `pro-hatch-${uid}`;
  return (
    <svg
      key={step}
      viewBox="0 0 800 410"
      className="w-full h-full select-none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={parchmentId} cx="50%" cy="46%" r="64%">
          <stop offset="0%" stopColor="#FBF6EA" />
          <stop offset="68%" stopColor="#EFE5CE" />
          <stop offset="100%" stopColor="#DFCFAF" />
        </radialGradient>
        <pattern id={hatchId} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <line x1="0" y1="0" x2="0" y2="10" stroke="#9A835A" strokeWidth="0.6" opacity="0.16" />
        </pattern>
      </defs>

      {/* Warm Archival Vellum Plate */}
      <rect width="800" height="410" fill={`url(#${parchmentId})`} />
      <rect width="800" height="410" fill={`url(#${hatchId})`} />

      {/* Outer Cartographic Engraving Border */}
      <rect x="16" y="16" width="768" height="378" rx="4" fill="none" stroke="#8C6D38" strokeWidth="1.2" opacity="0.6" />
      <rect x="22" y="22" width="756" height="366" rx="2" fill="none" stroke="#181412" strokeWidth="0.8" strokeDasharray="6 4" opacity="0.35" />

      {/* CHAPTER I: SHATTERED COMPASS */}
      {step === 1 && (
        <g>
          {/* Lat/Long Meridian Lines */}
          <ellipse cx="400" cy="205" rx="270" ry="130" fill="none" stroke="#9A7E4B" strokeWidth="1" strokeDasharray="4 4" opacity="0.45" />
          <ellipse cx="400" cy="205" rx="140" ry="155" fill="none" stroke="#9A7E4B" strokeWidth="1" strokeDasharray="3 5" opacity="0.4" />
          <line x1="80" y1="205" x2="720" y2="205" stroke="#8C6D38" strokeWidth="0.9" opacity="0.4" />
          <line x1="400" y1="36" x2="400" y2="374" stroke="#8C6D38" strokeWidth="0.9" opacity="0.4" />

          {/* Four Drifting Compass Quadrants */}
          <g className="animate-standee-torso" style={{ transformOrigin: '382px 188px' }}>
            <path d="M390 195 L292 195 A98 98 0 0 1 390 97 Z" fill="#1E3148" fillOpacity="0.14" stroke="#181412" strokeWidth="2.4" />
            <circle cx="338" cy="142" r="14" fill="#E2C275" stroke="#181412" strokeWidth="1.8" />
          </g>
          <g className="animate-standee-weapon" style={{ transformOrigin: '422px 188px' }}>
            <path d="M412 195 L412 97 A98 98 0 0 1 510 195 Z" fill="#0E7490" fillOpacity="0.18" stroke="#181412" strokeWidth="2.4" />
            <path d="M442 152 Q460 138 478 152" fill="none" stroke="#0369A1" strokeWidth="2.6" strokeLinecap="round" />
          </g>
          <g className="animate-standee-weapon" style={{ transformOrigin: '382px 222px' }}>
            <path d="M390 215 L390 313 A98 98 0 0 1 292 215 Z" fill="#B91C1C" fillOpacity="0.16" stroke="#181412" strokeWidth="2.4" />
            <polygon points="342,240 356,274 328,274" fill="#EA580C" stroke="#181412" strokeWidth="1.6" />
          </g>
          <g className="animate-standee-torso" style={{ transformOrigin: '422px 222px' }}>
            <path d="M412 215 L510 215 A98 98 0 0 1 412 313 Z" fill="#047857" fillOpacity="0.16" stroke="#181412" strokeWidth="2.4" />
            <circle cx="458" cy="258" r="13" fill="#10B981" stroke="#181412" strokeWidth="1.6" />
          </g>

          {/* Animated Fracture Lightning Crack */}
          <path
            d="M400 54 L390 120 L414 166 L388 214 L415 268 L398 352"
            fill="none"
            stroke="#991B1B"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            className="animate-prologue-ink"
          />
          {/* Compass Cardinal Spikes */}
          <polygon points="400,44 410,92 390,92" fill="#C8A24A" stroke="#181412" strokeWidth="1.8" />
          <polygon points="400,366 410,318 390,318" fill="#C8A24A" stroke="#181412" strokeWidth="1.8" />
          <polygon points="222,205 270,195 270,215" fill="#C8A24A" stroke="#181412" strokeWidth="1.8" />
          <polygon points="578,205 530,195 530,215" fill="#C8A24A" stroke="#181412" strokeWidth="1.8" />
          <circle cx="400" cy="205" r="16" fill="#FBF6EA" stroke="#181412" strokeWidth="2.4" />
          <circle cx="400" cy="205" r="6" fill="#991B1B" />
        </g>
      )}

      {/* CHAPTER II: THE FOUR FRONTIER WORLDS */}
      {step === 2 && (
        <g>
          {/* Four Archival Map Panels */}
          {[
            { x: 56, title: 'I · MERIDIAN', sub: 'Sky-Arches & Brass', fill: '#E4DCC8', accent: '#B4832C' },
            { x: 234, title: 'II · AURELIA', sub: 'Sunken Bell Reefs', fill: '#DCE8EB', accent: '#0369A1' },
            { x: 412, title: 'III · CINDERVEIL', sub: 'Obsidian Caldera', fill: '#ECDAD2', accent: '#C2410C' },
            { x: 590, title: 'IV · SYLVANGLASS', sub: 'Emerald Canopy', fill: '#DAE8DF', accent: '#047857' },
          ].map((w, idx) => (
            <g key={w.title}>
              <rect x={w.x} y="56" width="156" height="296" rx="6" fill={w.fill} stroke="#181412" strokeWidth="2.2" />
              <rect x={w.x + 7} y="63" width="142" height="282" rx="3" fill="none" stroke={w.accent} strokeWidth="1" strokeDasharray="3 3" />
              {/* World Landscape Ink Engraving */}
              {idx === 0 && (
                <g stroke="#181412" strokeWidth="2" fill="none">
                  <path d="M72 252 H196" />
                  <path d="M84 252 V180 C84 148 112 132 134 132 C156 132 184 148 184 180 V252" fill="#D4C29A" />
                  <path d="M104 252 V192 C104 174 118 164 134 164 C150 164 164 174 164 192 V252" fill="#FBF6EA" />
                  <circle cx="134" cy="112" r="14" fill="#E2C275" />
                  <path d="M134 88 V136 M110 112 H158" strokeWidth="1.4" />
                </g>
              )}
              {idx === 1 && (
                <g stroke="#181412" strokeWidth="2" fill="none">
                  <path d="M250 236 Q278 218 308 236 T374 236" stroke="#0369A1" strokeWidth="2.6" />
                  <path d="M254 256 Q284 242 314 256 T372 256" stroke="#0284C7" strokeWidth="2" />
                  <path d="M286 226 L300 132 H324 L338 226 Z" fill="#94B5C0" />
                  <circle cx="312" cy="166" r="10" fill="#E2C275" />
                  <path d="M312 110 V132" strokeWidth="2.4" />
                </g>
              )}
              {idx === 2 && (
                <g stroke="#181412" strokeWidth="2" fill="none">
                  <polygon points="428,256 472,144 508,144 552,256" fill="#6D453D" />
                  <path d="M472 144 Q490 158 508 144" fill="#EA580C" />
                  <path d="M490 136 C480 112 504 106 490 86" stroke="#EA580C" strokeWidth="2.8" pathLength={1} className="animate-prologue-ink" />
                  <path d="M466 256 L486 196 L502 222 L522 256" stroke="#F59E0B" strokeWidth="2.2" />
                </g>
              )}
              {idx === 3 && (
                <g stroke="#181412" strokeWidth="2" fill="none">
                  <path d="M668 256 V164" strokeWidth="4" />
                  <path d="M668 182 L630 148 M668 176 L706 144 M668 206 L640 192" strokeWidth="2.4" />
                  <circle cx="668" cy="138" r="36" fill="#10B981" fillOpacity="0.35" />
                  <circle cx="642" cy="154" r="22" fill="#047857" fillOpacity="0.3" />
                  <circle cx="696" cy="152" r="22" fill="#047857" fillOpacity="0.3" />
                  <path d="M698 92 A10 10 0 1 0 708 106 A8 8 0 1 1 698 92 Z" fill="#FDE68A" />
                </g>
              )}

              <text x={w.x + 78} y="302" textAnchor="middle" fill="#181412" fontSize="11.5" fontFamily="JetBrains Mono, monospace" fontWeight="800">
                {w.title}
              </text>
              <text x={w.x + 78} y="322" textAnchor="middle" fill={w.accent} fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="700">
                {w.sub}
              </text>
            </g>
          ))}
          {/* Dotted Airship Transit Route Linking All 4 Worlds */}
          <path
            d="M134 112 Q224 68 312 132 T490 120 T668 118"
            fill="none"
            stroke="#991B1B"
            strokeWidth="2.5"
            strokeDasharray="7 5"
            pathLength={1}
            className="animate-prologue-ink"
          />
        </g>
      )}

      {/* CHAPTER III: THE VISABOUND PASSPORT BOOKLET */}
      {step === 3 && (
        <g>
          {/* Drafting Desk Grid */}
          <line x1="90" y1="322" x2="710" y2="322" stroke="#181412" strokeWidth="1.6" opacity="0.4" />
          {/* Open Gilded Passport in Center */}
          <g transform="translate(220, 74)">
            <rect x="0" y="14" width="360" height="236" rx="10" fill="#10192D" stroke="#181412" strokeWidth="3" />
            <rect x="14" y="24" width="162" height="216" rx="4" fill="#FBF6EA" stroke="#8C6D38" strokeWidth="1.6" />
            <rect x="184" y="24" width="162" height="216" rx="4" fill="#FBF6EA" stroke="#8C6D38" strokeWidth="1.6" />
            {/* Center Stitch */}
            <line x1="180" y1="24" x2="180" y2="240" stroke="#9A7228" strokeWidth="2.2" strokeDasharray="6 4" />
            {/* Left Page Bio Portrait */}
            <rect x="28" y="46" width="52" height="64" rx="3" fill="#E4D6B8" stroke="#181412" strokeWidth="1.5" />
            <circle cx="54" cy="70" r="12" fill="#C89B75" stroke="#181412" strokeWidth="1.5" />
            <path d="M36 108 C38 92 44 86 54 86 C64 86 70 92 72 108 Z" fill="#1E3148" stroke="#181412" strokeWidth="1.4" />
            <path d="M90 56 H162 M90 70 H152 M90 84 H158 M90 98 H142" stroke="#181412" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            <text x="28" y="218" fill="#181412" fontSize="8" fontFamily="JetBrains Mono, monospace" opacity="0.65">
              P&lt;VAEL&lt;&lt;VISABOUND&lt;&lt;001
            </text>
            {/* Right Page Animated Stamp Grid */}
            <circle cx="228" cy="84" r="24" fill="none" stroke="#991B1B" strokeWidth="2.4" pathLength={1} className="animate-prologue-ink" />
            <text x="228" y="87" textAnchor="middle" fill="#991B1B" fontSize="8" fontFamily="JetBrains Mono, monospace" fontWeight="800">
              MERIDIAN
            </text>
            <rect x="270" y="64" width="58" height="38" rx="4" fill="none" stroke="#1D4ED8" strokeWidth="2.2" transform="rotate(-7 299 83)" pathLength={1} className="animate-prologue-ink" />
            <text x="299" y="86" textAnchor="middle" fill="#1D4ED8" fontSize="7.5" fontFamily="JetBrains Mono, monospace" fontWeight="800" transform="rotate(-7 299 83)">
              AURELIA
            </text>
            <polygon points="232,138 258,138 270,158 258,178 232,178 220,158" fill="none" stroke="#065F46" strokeWidth="2.2" pathLength={1} className="animate-prologue-ink" />
            <text x="245" y="161" textAnchor="middle" fill="#065F46" fontSize="7" fontFamily="JetBrains Mono, monospace" fontWeight="800">
              CANOPY
            </text>
          </g>
          {/* Quill Pen Writing Ink */}
          <g className="animate-standee-weapon" style={{ transformOrigin: '610px 180px' }}>
            <path d="M590 250 L674 114 C650 118 622 142 606 176 L584 252 Z" fill="#FBF6EA" stroke="#181412" strokeWidth="2.2" />
            <line x1="586" y1="252" x2="668" y2="120" stroke="#C8A24A" strokeWidth="2" />
          </g>
        </g>
      )}

      {/* CHAPTER IV: FOUR ELEMENTAL PAPER-STANDEE SILHOUETTES */}
      {step === 4 && (
        <g>
          {/* Stone Bridge Causeway */}
          <path d="M40 308 H760" stroke="#181412" strokeWidth="3" />
          <path d="M90 308 V365 M250 308 V365 M410 308 V365 M570 308 V365 M710 308 V365" stroke="#8C6D38" strokeWidth="2" opacity="0.55" />
          {[
            { x: 165, label: 'VANGUARD · CHRONO', color: '#E2C275', cloak: '#25395A', shape: 'shield' },
            { x: 325, label: 'ARCANIST · CINDER', color: '#EA580C', cloak: '#7C2D12', shape: 'staff' },
            { x: 485, label: 'STRIKER · FROST', color: '#38BDF8', cloak: '#164E63', shape: 'blade' },
            { x: 645, label: 'WARDEN · VERDANT', color: '#10B981', cloak: '#14532D', shape: 'lantern' },
          ].map((c, idx) => (
            <g
              key={c.label}
              transform={`translate(${c.x}, 296)`}
              className={idx % 2 === 0 ? 'animate-standee-torso' : 'animate-standee-head'}
            >
              {/* Die-Cut Paper Standee Rim */}
              <ellipse cx="0" cy="8" rx="42" ry="9" fill="#181412" opacity="0.22" />
              <path
                d="M-32 4 L-24 -76 C-24 -108 -14 -126 0 -126 C14 -126 24 -108 24 -76 L32 4 Z"
                fill="#FBF6EA"
                stroke="#181412"
                strokeWidth="4"
              />
              {/* Cloak Body */}
              <path d="M-24 0 L-18 -72 C-12 -82 12 -82 18 -72 L24 0 Z" fill={c.cloak} stroke="#181412" strokeWidth="2.2" />
              {/* Head */}
              <circle cx="0" cy="-98" r="16" fill="#E8C6AA" stroke="#181412" strokeWidth="2.2" />
              <path d="M-16 -100 C-14 -116 14 -116 16 -100 Z" fill={c.cloak} stroke="#181412" strokeWidth="2" />
              {/* Elemental Emblem */}
              <circle cx="0" cy="-44" r="11" fill={c.color} stroke="#181412" strokeWidth="1.8" />
              {/* Weapon Accent */}
              {c.shape === 'shield' && <path d="M20 -66 L38 -60 V-30 L20 -18 Z" fill={c.color} stroke="#181412" strokeWidth="2" />}
              {c.shape === 'staff' && (
                <g>
                  <line x1="28" y1="-124" x2="22" y2="2" stroke="#5C3A21" strokeWidth="3.5" />
                  <circle cx="28" cy="-124" r="9" fill={c.color} stroke="#181412" strokeWidth="2" />
                </g>
              )}
              {c.shape === 'blade' && <polygon points="24,-118 34,-108 24,-22 18,-26" fill="#E0F2FE" stroke="#181412" strokeWidth="2" />}
              {c.shape === 'lantern' && (
                <g>
                  <line x1="28" y1="-108" x2="28" y2="-76" stroke="#181412" strokeWidth="2" />
                  <rect x="20" y="-76" width="16" height="24" rx="4" fill={c.color} stroke="#181412" strokeWidth="2" />
                </g>
              )}
              <text x="0" y="34" textAnchor="middle" fill="#181412" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fontWeight="800">
                {c.label}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* CHAPTER V: THE ELEMENTAL ACCORD REACTION MATRIX */}
      {step === 5 && (
        <g>
          <circle cx="400" cy="204" r="126" fill="none" stroke="#8C6D38" strokeWidth="1.6" strokeDasharray="6 5" />
          <line x1="250" y1="204" x2="550" y2="204" stroke="#991B1B" strokeWidth="2.5" pathLength={1} className="animate-prologue-ink" />
          <line x1="400" y1="84" x2="400" y2="324" stroke="#0369A1" strokeWidth="2.5" pathLength={1} className="animate-prologue-ink" />
          <line x1="295" y1="114" x2="505" y2="294" stroke="#047857" strokeWidth="2" pathLength={1} className="animate-prologue-ink" />
          <line x1="505" y1="114" x2="295" y2="294" stroke="#B45309" strokeWidth="2" pathLength={1} className="animate-prologue-ink" />

          {/* 4 Element Medallions */}
          {[
            { cx: 230, cy: 204, label: 'CINDER', sub: 'Burn', fill: '#EA580C' },
            { cx: 570, cy: 204, label: 'FROST', sub: 'Chill', fill: '#0284C7' },
            { cx: 400, cy: 76, label: 'VERDANT', sub: 'Thorn', fill: '#059669' },
            { cx: 400, cy: 332, label: 'CHRONO', sub: 'Mark', fill: '#D97706' },
          ].map((el) => (
            <g key={el.label}>
              <circle cx={el.cx} cy={el.cy} r="36" fill="#FBF6EA" stroke="#181412" strokeWidth="2.6" />
              <circle cx={el.cx} cy={el.cy} r="28" fill={el.fill} stroke="#181412" strokeWidth="1.6" />
              <text x={el.cx} y={el.cy - 2} textAnchor="middle" fill="#FFFDF9" fontSize="10" fontFamily="JetBrains Mono, monospace" fontWeight="800">
                {el.label}
              </text>
              <text x={el.cx} y={el.cy + 12} textAnchor="middle" fill="#FEF3C7" fontSize="8.5" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="700">
                {el.sub}
              </text>
            </g>
          ))}

          {/* Reaction Center Core */}
          <rect x="316" y="170" width="168" height="68" rx="8" fill="#141B2D" stroke="#E2C275" strokeWidth="2.4" />
          <text x="400" y="196" textAnchor="middle" fill="#E2C275" fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="800">
            4 REACTIONS
          </text>
          <text x="400" y="214" textAnchor="middle" fill="#FBF6EA" fontSize="9" fontFamily="Plus Jakarta Sans, sans-serif">
            Thermal · Wildfire · Root · Echo
          </text>
        </g>
      )}

      {/* CHAPTER VI: FOUR SOVEREIGNS & 12 CLASSIFIED SEALS */}
      {step === 6 && (
        <g>
          {/* Four Looming Sovereign Silhouettes */}
          {[
            { x: 145, name: 'HIGH AUDITOR', color: '#E2C275' },
            { x: 315, name: 'TIDE LEVIATHAN', color: '#38BDF8' },
            { x: 485, name: 'ASH WYRM', color: '#F97316' },
            { x: 655, name: 'ECLIPSE STAG', color: '#34D399' },
          ].map((b) => (
            <g key={b.name} transform={`translate(${b.x}, 256)`}>
              <path
                d="M-54 0 L-42 -128 L0 -164 L42 -128 L54 0 Z"
                fill="#1A1614"
                stroke={b.color}
                strokeWidth="2.4"
              />
              <circle cx="-14" cy="-92" r="5" fill={b.color} />
              <circle cx="14" cy="-92" r="5" fill={b.color} />
              <text x="0" y="26" textAnchor="middle" fill="#181412" fontSize="10" fontFamily="JetBrains Mono, monospace" fontWeight="800">
                {b.name}
              </text>
            </g>
          ))}
          {/* Row of 12 Redacted Wax Seals along the bottom ledger */}
          <g transform="translate(104, 316)">
            {Array.from({ length: 12 }).map((_, i) => (
              <g key={i} transform={`translate(${i * 52}, 0)`}>
                <circle cx="18" cy="18" r="16" fill="#231D1A" stroke="#C8A24A" strokeWidth="1.5" />
                <text x="18" y="22" textAnchor="middle" fill="#E2C275" fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="800">
                  ?
                </text>
              </g>
            ))}
          </g>
          <text x="400" y="370" textAnchor="middle" fill="#7F1D1D" fontSize="10" fontFamily="JetBrains Mono, monospace" fontWeight="800" letterSpacing="2">
            12 CLASSIFIED ARCHIVE STAMPS AWAIT DECLASSIFICATION
          </text>
        </g>
      )}

      {/* CHAPTER VII: INTERACTIVE PAGE ONE STAMP */}
      {step === 7 && (
        <g>
          {/* Open Page 1 Official Induction Form */}
          <rect x="135" y="42" width="530" height="326" rx="8" fill="#FBF6EA" stroke="#181412" strokeWidth="2.8" />
          <rect x="147" y="54" width="506" height="302" rx="4" fill="none" stroke="#C8A24A" strokeWidth="1.2" strokeDasharray="4 4" />
          <text x="400" y="88" textAnchor="middle" fill="#141B2D" fontSize="15" fontFamily="JetBrains Mono, monospace" fontWeight="800" letterSpacing="3">
            VISABOUND · PORT VAEL INDUCTION LEDGER
          </text>
          <line x1="190" y1="102" x2="610" y2="102" stroke="#C8A24A" strokeWidth="1.4" />
          <text x="400" y="132" textAnchor="middle" fill="#5E4D36" fontSize="12" fontFamily="Plus Jakarta Sans, sans-serif">
            Official Page 01 Entry Clearance · Valid Across Four Frontier Realms
          </text>

          {/* Dashed Stamp Target Box */}
          <rect
            x="258"
            y="162"
            width="284"
            height="146"
            rx="10"
            fill={stamped ? '#EFF6FF' : '#F3EBDA'}
            stroke={stamped ? '#1E3A8A' : '#9A835A'}
            strokeWidth="2"
            strokeDasharray={stamped ? 'none' : '7 5'}
          />

          {stamped ? (
            <g transform="translate(400, 235) rotate(-6)">
              <rect x="-92" y="-52" width="184" height="104" rx="8" fill="none" stroke="#1E3A8A" strokeWidth="4.5" strokeDasharray="24 3 16 2" />
              <rect x="-82" y="-42" width="164" height="84" rx="4" fill="none" stroke="#1E3A8A" strokeWidth="1.6" />
              <text x="0" y="-14" textAnchor="middle" fill="#1E3A8A" fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="800" letterSpacing="2">
                PORT-00 · CLEARED
              </text>
              <text x="0" y="10" textAnchor="middle" fill="#1E3A8A" fontSize="20" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="900">
                ENTRY VISA
              </text>
              <text x="0" y="30" textAnchor="middle" fill="#1E3A8A" fontSize="10" fontFamily="JetBrains Mono, monospace" fontWeight="700">
                VISABOUND AUTHORITY · 2026
              </text>
            </g>
          ) : (
            <text x="400" y="240" textAnchor="middle" fill="#8C734B" fontSize="12" fontFamily="JetBrains Mono, monospace" fontWeight="700" letterSpacing="1.5">
              AWAITING ENTRY VISA STAMP
            </text>
          )}
        </g>
      )}
    </svg>
  );
};

export const PrologueSequence: React.FC<PrologueSequenceProps> = ({
  initialCallsign = 'COURIER-01',
  onComplete,
}) => {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [callsign, setCallsign] = useState(initialCallsign);
  const [stamped, setStamped] = useState(false);

  const chapter = CHAPTERS[chapterIdx] ?? CHAPTERS[0];
  const isFinal = chapterIdx >= CHAPTERS.length - 1;

  // Auto-advance chapters I–VI smoothly when Auto-Play is active
  useEffect(() => {
    if (!autoPlay || isFinal) return;
    const timer = window.setTimeout(() => {
      setChapterIdx((i) => Math.min(CHAPTERS.length - 1, i + 1));
    }, chapter.durationMs);
    return () => window.clearTimeout(timer);
  }, [autoPlay, chapterIdx, isFinal, chapter.durationMs]);

  // Keyboard navigation (disabled while typing inside Callsign input)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape') {
        onComplete(callsign.trim() || 'COURIER-01');
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (!isFinal) {
          soundFx.playPageFlip();
          setChapterIdx((i) => Math.min(CHAPTERS.length - 1, i + 1));
        }
      } else if (e.key === 'ArrowLeft') {
        soundFx.playPageFlip();
        setChapterIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFinal, onComplete, callsign]);

  const handleStampInduction = () => {
    if (stamped) return;
    const cleaned = callsign.trim().toUpperCase().slice(0, 18) || 'COURIER-01';
    setCallsign(cleaned);
    setStamped(true);
    soundFx.playStamp();
    window.setTimeout(() => {
      onComplete(cleaned);
    }, 850);
  };

  const handleRandomizeCallsign = () => {
    soundFx.playClick();
    const pick = RANDOM_CALLSIGNS[Math.floor(Math.random() * RANDOM_CALLSIGNS.length)];
    setCallsign(pick);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090D16] p-3 sm:p-6 select-none overflow-y-auto"
      role="dialog"
      aria-label="Visabound Archival Prologue"
      data-testid="prologue-dialog"
    >
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 30%, rgba(226,194,117,0.14) 0%, rgba(9,13,22,0.96) 70%)',
        }}
      />

      <div className="relative z-10 w-full max-w-4xl flex flex-col gap-3 sm:gap-4 my-auto">
        {/* Top Utility Bar */}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-block w-2 h-2 rounded-full bg-[#E2C275] shrink-0" />
            <span className="font-mono-tabular text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#E2C275]/90 truncate">
              VISABOUND CHRONICLE · CHAPTER {chapter.roman} OF VII
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!isFinal && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setAutoPlay((p) => !p);
                }}
                data-testid="prologue-autoplay-toggle"
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md border border-[#E2C275]/35 bg-[#141D2E]/90 text-[#E2C275] hover:bg-[#1E2A42] text-[11px] font-mono-tabular uppercase tracking-wider transition-colors cursor-pointer"
              >
                {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{autoPlay ? 'Auto' : 'Paused'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onComplete(callsign.trim() || 'COURIER-01')}
              data-testid="prologue-skip-btn"
              className="px-3 py-1.5 rounded-md border border-[#E2C275]/45 bg-[#141D2E]/90 text-[#F5EFE2] hover:bg-[#1E2A42] text-[11px] font-mono-tabular uppercase tracking-wider transition-colors cursor-pointer"
            >
              Skip →
            </button>
          </div>
        </div>

        {/* Animated Motion-Ink Archival Plate */}
        <div
          onClick={() => {
            if (!isFinal) {
              soundFx.playPageFlip();
              setChapterIdx((i) => Math.min(CHAPTERS.length - 1, i + 1));
            }
          }}
          className={`relative w-full aspect-[16/8.6] max-h-[48vh] rounded-xl overflow-hidden border-2 border-[#C8A24A]/70 shadow-[0_24px_70px_rgba(0,0,0,0.75)] bg-[#F5EFE2] ${
            !isFinal ? 'cursor-pointer' : ''
          }`}
        >
          <ChapterInkIllustration step={chapter.step} stamped={stamped} />

          {/* Chapter Index Tag */}
          <div className="absolute top-3 left-3 sm:top-4 sm:left-4 px-2.5 py-1 rounded bg-[#141824]/90 border border-[#E2C275]/60">
            <span className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#E2C275]">
              CHAPTER {chapter.roman} / VII
            </span>
          </div>
        </div>

        {/* Archival Parchment Story & Induction Card */}
        <div className="rounded-xl bg-[#F5EFE2] border-2 border-[#C8A24A] shadow-[0_14px_40px_rgba(0,0,0,0.55)] px-4 py-4 sm:px-6 sm:py-5 text-[#1A1614]">
          <div className="flex flex-col gap-4">
            <div className="space-y-1">
              <div className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#8C6422] font-bold">
                {chapter.kicker}
              </div>
              <h2 className="font-serif-editorial text-lg sm:text-2xl font-bold text-[#141B2D] leading-tight">
                {chapter.title}
              </h2>
              <p className="text-xs sm:text-[14.5px] text-[#332B24] leading-relaxed">
                {chapter.caption}
              </p>
            </div>

            {/* Chapter VII Interactive Callsign & Entry Visa Stamp */}
            {isFinal && (
              <div className="rounded-lg bg-[#EDE3CE] border border-[#C8A24A]/80 p-3.5 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                <div className="flex-1 space-y-1">
                  <label
                    htmlFor="prologue-callsign-input"
                    className="block font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#6B5430] font-bold"
                  >
                    Courier Callsign (Printed on Cover & MRZ)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="prologue-callsign-input"
                      data-testid="prologue-callsign-input"
                      type="text"
                      maxLength={18}
                      value={callsign}
                      onChange={(e) => setCallsign(e.target.value.toUpperCase())}
                      placeholder="VANCE-07"
                      className="flex-1 min-w-0 px-3 py-2.5 rounded-lg bg-[#FBF6EA] border-2 border-[#8C6D38] text-[#141B2D] font-mono-tabular text-sm font-bold tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2C275] focus:border-[#141B2D]"
                    />
                    <button
                      type="button"
                      onClick={handleRandomizeCallsign}
                      title="Randomize Callsign"
                      className="p-2.5 rounded-lg bg-[#FBF6EA] border-2 border-[#B8A582] text-[#4A3B27] hover:bg-[#E4D7BC] cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
                    >
                      <Shuffle className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleStampInduction}
                  disabled={stamped}
                  data-testid="prologue-stamp-induction-btn"
                  className="px-5 py-2.5 min-h-[44px] rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] disabled:bg-emerald-800 text-[#FBF6EA] border-2 border-[#E2C275] font-mono-tabular text-xs font-black uppercase tracking-[0.16em] shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Stamp className="w-4 h-4" />
                  <span>{stamped ? 'Entry Visa Stamped!' : 'Stamp Entry Visa'}</span>
                </button>
              </div>
            )}

            {/* Bottom Stepper & Navigation */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5">
                {CHAPTERS.map((b, idx) => (
                  <button
                    key={b.step}
                    type="button"
                    onClick={() => {
                      soundFx.playPageFlip();
                      setChapterIdx(idx);
                    }}
                    aria-label={`Chapter ${b.roman}`}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      idx === chapterIdx
                        ? 'w-7 bg-[#9A6F22]'
                        : idx < chapterIdx
                        ? 'w-2.5 bg-[#C8A24A]'
                        : 'w-2.5 bg-[#D4C7AE]'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                {chapterIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playPageFlip();
                      setChapterIdx((i) => Math.max(0, i - 1));
                    }}
                    className="px-3 py-2 min-h-[40px] rounded-lg border border-[#B8A582] text-[#3F3427] hover:bg-[#E9DFC9] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    ← Back
                  </button>
                )}
                {!isFinal && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playPageFlip();
                      setChapterIdx((i) => Math.min(CHAPTERS.length - 1, i + 1));
                    }}
                    data-testid="prologue-next-btn"
                    className="px-4 sm:px-5 py-2 min-h-[40px] rounded-lg bg-[#141D30] hover:bg-[#1E2C47] text-[#F5EFE2] border border-[#E2C275] text-xs sm:text-sm font-bold tracking-wide shadow-md transition-colors cursor-pointer"
                  >
                    Continue →
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
