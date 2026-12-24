import React, { useId } from 'react';
import { BEARER_AVATAR_PRESETS, COURIER_MAP } from '../game/data';
import { getFoilCollectorScheme } from './Sprites2D';
import {
  CourierCosmetic,
  CourierDef,
  ElementType,
  PassportPhotoFrame,
  VisaStampDef,
  WeaknessType,
  WorldId,
} from '../game/types';

/** Official ICAO Doc 9303 Biometric e-Passport Chip Emblem (Debossed Gold Foil) */
export const EPassportChipSvg: React.FC<{ className?: string }> = ({ className = 'w-10 h-6' }) => (
  <svg viewBox="0 0 48 28" fill="none" className={className} aria-hidden="true">
    <rect x="2" y="2" width="44" height="24" rx="2.2" stroke="currentColor" strokeWidth="2.4" />
    <line x1="2" y1="14" x2="17" y2="14" stroke="currentColor" strokeWidth="2.4" />
    <line x1="31" y1="14" x2="46" y2="14" stroke="currentColor" strokeWidth="2.4" />
    <circle cx="24" cy="14" r="6.5" stroke="currentColor" strokeWidth="2.4" />
  </svg>
);

/** Live Calligraphic Bearer Handwritten Signature derived deterministically from Callsign */
export const HandwrittenSignatureSvg: React.FC<{ callsign: string; className?: string }> = ({
  callsign,
  className = 'w-full h-9',
}) => {
  const clean = (callsign || 'COURIER').trim().toUpperCase().slice(0, 16);
  let seed = 7;
  for (let i = 0; i < clean.length; i++) {
    seed = (seed * 31 + clean.charCodeAt(i)) % 997;
  }
  const flourishY = 25 + (seed % 5);
  return (
    <svg viewBox="0 0 220 40" fill="none" className={className} aria-hidden="true">
      <text
        x="10"
        y="24"
        fill="#1E2942"
        fontSize="17"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontStyle="italic"
        fontWeight="600"
        letterSpacing="1.2"
        opacity="0.92"
      >
        {clean}
      </text>
      <path
        d={`M8 30 Q ${58 + (seed % 28)} ${flourishY - 6}, ${118 + (seed % 22)} 28 T 206 ${flourishY}`}
        stroke="#1E2942"
        strokeWidth="1.25"
        strokeLinecap="round"
        opacity="0.78"
      />
      <path
        d={`M18 34 Q 84 30 162 33`}
        stroke="#1E2942"
        strokeWidth="0.7"
        strokeLinecap="round"
        opacity="0.45"
      />
    </svg>
  );
};

/** Debossed metallic gold compass-gate emblem for Passport Cover & headers */
export const TransitCrestSvg: React.FC<{ className?: string }> = ({ className = 'w-24 h-24' }) => (
  <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
    <circle cx="60" cy="60" r="54" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.65" />
    <circle cx="60" cy="60" r="46" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="60" cy="60" r="34" stroke="currentColor" strokeWidth="0.9" opacity="0.7" />
    <ellipse cx="60" cy="60" rx="22" ry="46" stroke="currentColor" strokeWidth="0.9" opacity="0.55" />
    <ellipse cx="60" cy="60" rx="46" ry="18" stroke="currentColor" strokeWidth="0.9" opacity="0.55" />
    <path d="M60 8L65.5 46L60 39L54.5 46L60 8Z" fill="currentColor" />
    <path d="M60 112L65.5 74L60 81L54.5 74L60 112Z" fill="currentColor" opacity="0.85" />
    <path d="M8 60L46 54.5L39 60L46 65.5L8 60Z" fill="currentColor" opacity="0.85" />
    <path d="M112 60L74 54.5L81 60L74 65.5L112 60Z" fill="currentColor" />
    <polygon points="60,42 74,60 60,78 46,60" stroke="currentColor" strokeWidth="1.8" fill="#111827" />
    <polygon points="60,49 68,60 60,71 52,60" fill="currentColor" opacity="0.9" />
    <circle cx="60" cy="60" r="3.2" fill="#111827" />
  </svg>
);

/** Bespoke Heraldic World Crest for Worlds 1-4 (Transit Gate, Airport Scanner UV Check, 3D Diorama) */
export const WorldCrestSvg: React.FC<{ worldId: WorldId; className?: string }> = ({
  worldId,
  className = 'w-12 h-12',
}) => {
  if (worldId === 'world-2') {
    // Aurelia of the Sunken Tides — Trident & Drowned Bell Arch
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <circle cx="32" cy="32" r="28" fill="#0D2638" stroke="#38BDF8" strokeWidth="1.8" />
        <path d="M14 42 Q23 36 32 42 T50 42" stroke="#7DD3FC" strokeWidth="2" strokeLinecap="round" />
        <path d="M18 49 Q25 44 32 49 T46 49" stroke="#38BDF8" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
        <path d="M32 13 V41 M22 20 V29 C22 33 26 35 32 35 C38 35 42 33 42 29 V20" stroke="#E2C275" strokeWidth="2.4" strokeLinecap="round" />
        <polygon points="32,10 35,17 29,17" fill="#E2C275" />
        <polygon points="22,16 25,22 19,22" fill="#E2C275" />
        <polygon points="42,16 45,22 39,22" fill="#E2C275" />
      </svg>
    );
  }
  if (worldId === 'world-3') {
    // Cinderveil Caldera — Anvil Crown & Wyrm Flame
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <circle cx="32" cy="32" r="28" fill="#2A1210" stroke="#F97316" strokeWidth="1.8" />
        <path d="M32 12 C40 20 44 27 42 36 C40 43 36 47 32 49 C28 47 24 43 22 36 C20 27 24 20 32 12 Z" fill="#EA580C" stroke="#FDE68A" strokeWidth="1.6" />
        <path d="M32 23 C36 28 37 35 32 41 C27 35 28 28 32 23 Z" fill="#FDE047" />
        <path d="M15 47 H49 L44 53 H20 Z" fill="#1C1917" stroke="#C8A24A" strokeWidth="1.5" />
      </svg>
    );
  }
  if (worldId === 'world-4') {
    // Sylvanglass Canopy — Eclipse Antlers & Crystal Moon
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <circle cx="32" cy="32" r="28" fill="#0F2620" stroke="#34D399" strokeWidth="1.8" />
        <circle cx="32" cy="24" r="8" fill="#FEF3C7" stroke="#C8A24A" strokeWidth="1.5" />
        <circle cx="35" cy="22" r="6.5" fill="#0F2620" />
        <path d="M22 44 C15 36 14 25 20 18 M17 28 L12 24 M42 44 C49 36 50 25 44 18 M47 28 L52 24" stroke="#6EE7B7" strokeWidth="2.2" strokeLinecap="round" />
        <polygon points="32,33 39,45 32,53 25,45" fill="#10B981" stroke="#E2C275" strokeWidth="1.5" />
      </svg>
    );
  }
  // World 1 — The Meridian Concourse — Brass Compass & Sky-Arch
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="28" fill="#162033" stroke="#E2C275" strokeWidth="1.8" />
      <path d="M16 44 C16 26 24 18 32 18 C40 18 48 26 48 44" stroke="#C8A24A" strokeWidth="2.2" />
      <path d="M12 44 H52" stroke="#E2C275" strokeWidth="2.2" strokeLinecap="round" />
      <polygon points="32,12 36,28 50,32 36,36 32,50 28,36 14,32 28,28" fill="#E2C275" opacity="0.88" />
      <circle cx="32" cy="32" r="4" fill="#162033" />
    </svg>
  );
};

/** Subtle guilloche security background linework for archival passport paper */
export const GuillochePatternSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 400 520"
    preserveAspectRatio="none"
    fill="none"
    className={`pointer-events-none select-none ${className}`}
    aria-hidden="true"
  >
    <g stroke="#9D8354" strokeWidth="0.65" opacity="0.16">
      <circle cx="200" cy="260" r="145" />
      <circle cx="200" cy="260" r="128" strokeDasharray="4 4" />
      <circle cx="200" cy="260" r="108" />
      <ellipse cx="200" cy="260" rx="160" ry="72" transform="rotate(24 200 260)" />
      <ellipse cx="200" cy="260" rx="160" ry="72" transform="rotate(-24 200 260)" />
      <ellipse cx="200" cy="260" rx="160" ry="72" transform="rotate(66 200 260)" />
      <ellipse cx="200" cy="260" rx="160" ry="72" transform="rotate(-66 200 260)" />
      <path d="M24 24 H376 V496 H24 Z" strokeWidth="0.9" />
      <path d="M30 30 H370 V490 H30 Z" strokeDasharray="2 3" />
    </g>
  </svg>
);

/** Hand-crafted Fantasy Envoy Portrait for Player Passport ID */
export const BiometricOwnerSvg: React.FC<{ className?: string }> = ({ className = 'w-24 h-28' }) => (
  <svg viewBox="0 0 112 132" fill="none" className={className} aria-hidden="true">
    <rect width="112" height="132" rx="5" fill="#E8DFCE" />
    <path d="M0 30H112M0 64H112M0 98H112M28 0V132M84 0V132" stroke="#C5B492" strokeWidth="0.6" opacity="0.45" />
    {/* Brass astrolabe halo */}
    <circle cx="56" cy="48" r="34" stroke="#B08A42" strokeWidth="1" strokeDasharray="3 3" opacity="0.65" />
    <circle cx="56" cy="48" r="27" stroke="#C8A24A" strokeWidth="0.8" opacity="0.45" />
    {/* Asymmetrical Envoy Greatcoat & Brass Pauldron */}
    <path d="M12 132 C16 96 32 82 56 82 C80 82 96 96 100 132 Z" fill="#1A2438" />
    <path d="M14 132 C22 104 34 86 52 84 L48 132 Z" fill="#2A3A58" />
    <path d="M62 84 C78 86 92 98 96 116 L76 112 Z" fill="#8C6B32" stroke="#E2C275" strokeWidth="1.2" />
    <path d="M38 84 L56 114 L74 84 L66 78 H46 Z" fill="#F5EFE2" />
    <path d="M44 85 L56 108 L68 85" stroke="#C8A24A" strokeWidth="2" />
    {/* Neck & shading */}
    <path d="M48 70 H64 V86 C64 89 48 89 48 86 Z" fill="#D8B696" />
    <path d="M48 73 Q56 80 64 73 V78 Q56 84 48 78 Z" fill="#B58E6C" opacity="0.5" />
    {/* Sculpted Face */}
    <path d="M35 47 C35 30 44 22 56 22 C68 22 77 30 77 47 C77 61 68 74 56 75 C44 74 35 61 35 47 Z" fill="#F2D4B8" stroke="#2D231B" strokeWidth="1.4" />
    <path d="M56 22 C68 22 77 30 77 47 C77 61 68 74 56 75 C62 67 66 56 66 44 C66 33 62 25 56 22 Z" fill="#DDA984" opacity="0.32" />
    {/* Swept Hair & Brass Circlet */}
    <path d="M32 51 C29 31 40 16 58 17 C74 18 83 29 80 51 C76 42 71 34 62 32 C55 30 45 33 38 41 Z" fill="#1F2433" />
    <path d="M38 27 Q56 20 74 27" stroke="#E2C275" strokeWidth="2.2" strokeLinecap="round" />
    <polygon points="56,21 60,26 56,31 52,26" fill="#E2C275" stroke="#78350F" strokeWidth="0.8" />
    {/* Expressive Eyes with Irises & Specular Highlights */}
    <ellipse cx="46" cy="49" rx="4.2" ry="2.8" fill="#FFFDF9" />
    <circle cx="46.5" cy="49" r="2.2" fill="#254E70" />
    <circle cx="47.4" cy="48.2" r="0.8" fill="#FFFFFF" />
    <path d="M41 46.5 Q46 44 51 46.8" stroke="#1E1B18" strokeWidth="1.5" strokeLinecap="round" />
    <ellipse cx="66" cy="49" rx="4.2" ry="2.8" fill="#FFFDF9" />
    <circle cx="65.5" cy="49" r="2.2" fill="#254E70" />
    <circle cx="66.4" cy="48.2" r="0.8" fill="#FFFFFF" />
    <path d="M61 46.8 Q66 44 71 46.5" stroke="#1E1B18" strokeWidth="1.5" strokeLinecap="round" />
    {/* Nose & Confident Mouth */}
    <path d="M56 50 L54.5 57 L57.5 58" stroke="#B68B6B" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M50 63 Q56 66 62 63" stroke="#8C5A46" strokeWidth="1.5" strokeLinecap="round" />
    {/* Corner framing clasps */}
    <path d="M9 17V9H17M95 9H103V17M9 115V123H17M95 123H103V115" stroke="#1A2130" strokeWidth="1.4" opacity="0.55" />
  </svg>
);

/** Customizable Visabound Bearer Portrait (12 Hand-Inked Avatars OR any unlocked Courier / Archival Foil Courier + 5 Photo Frames) */
export const BearerAvatarSvg: React.FC<{
  avatarId: string;
  photoFrame?: PassportPhotoFrame;
  className?: string;
}> = ({ avatarId, photoFrame = 'brass', className = 'w-24 h-28' }) => {
  const holoGradId = `bearer-holo-laminate-${useId().replace(/:/g, '')}`;
  const isHoloFrame = photoFrame === 'holographic';
  const frameBorderColor =
    photoFrame === 'embassy'
      ? '#1E3A8A'
      : photoFrame === 'stamp'
      ? '#991B1B'
      : photoFrame === 'foil'
      ? '#EAB308'
      : isHoloFrame
      ? '#38BDF8'
      : '#C8A24A';

  if (avatarId.startsWith('courier:') || avatarId.startsWith('foil:')) {
    const isFoilAvatar = avatarId.startsWith('foil:');
    const cid = avatarId.slice(isFoilAvatar ? 'foil:'.length : 'courier:'.length);
    const courier = COURIER_MAP[cid];
    if (courier) {
      return (
        <div
          className={`relative rounded-md overflow-hidden border-2 bg-[#E8DFCE] flex items-center justify-center ${
            isFoilAvatar || isHoloFrame ? 'archival-foil-sheen' : ''
          } ${className}`}
          style={{ borderColor: isFoilAvatar ? '#EAB308' : frameBorderColor }}
        >
          <CourierPortraitSvg
            courier={courier}
            isFoil={isFoilAvatar}
            frameOverride={isFoilAvatar ? 'prismatic' : undefined}
            className="w-full h-full"
          />
          {isFoilAvatar && (
            <div className="pointer-events-none absolute bottom-0.5 inset-x-0.5 flex items-center justify-center">
              <span className="px-1 py-[1px] rounded-[2px] bg-[#0E1525]/90 border border-[#FDE047]/80 font-mono-tabular text-[6.5px] leading-none font-black uppercase tracking-[0.12em] text-[#FEF08A] whitespace-nowrap">
                ✦ FOIL
              </span>
            </div>
          )}
          {photoFrame === 'stamp' && (
            <div className="pointer-events-none absolute -bottom-1 -right-1 w-9 h-9 rounded-full border-2 border-[#991B1B]/80 flex items-center justify-center rotate-[-14deg] bg-[#F5EFE2]/55">
              <span className="font-mono-tabular text-[6px] font-black text-[#991B1B]">VAEL</span>
            </div>
          )}
          {photoFrame === 'embassy' && (
            <div className="pointer-events-none absolute inset-1 rounded-sm border border-[#1E3A8A]/70" />
          )}
          {(photoFrame === 'foil' || isHoloFrame) && (
            <div className="pointer-events-none absolute inset-1 rounded-sm border border-[#FDE047]/85" />
          )}
        </div>
      );
    }
  }

  const preset =
    BEARER_AVATAR_PRESETS.find((a) => a.id === avatarId) ?? BEARER_AVATAR_PRESETS[0];

  return (
    <svg viewBox="0 0 112 132" fill="none" className={className} aria-hidden="true">
      {/* Archival Bio Paper Backdrop */}
      <rect width="112" height="132" rx="6" fill="#EFE6D3" />
      <path d="M0 32H112M0 66H112M0 100H112M28 0V132M84 0V132" stroke="#C5B492" strokeWidth="0.6" opacity="0.45" />
      <circle cx="56" cy="52" r="34" stroke={preset.accent} strokeWidth="1.2" strokeDasharray="3 3" opacity="0.55" />

      {/* Greatcoat & Brass Collar */}
      <path d="M12 132 C16 94 31 80 56 80 C81 80 96 94 100 132 Z" fill={preset.coat} stroke="#181412" strokeWidth="2" />
      <path d="M36 82 L56 112 L76 82 L68 76 H44 Z" fill="#FBF6EA" stroke="#181412" strokeWidth="1.4" />
      <path d="M44 83 L56 104 L68 83" stroke={preset.accent} strokeWidth="2.4" />
      {/* Epaulette */}
      <path d="M68 83 C80 86 90 95 94 109 L76 106 Z" fill={preset.accent} stroke="#181412" strokeWidth="1.4" />

      {/* Neck & Face */}
      <rect x="47" y="68" width="18" height="16" rx="4" fill={preset.skin} stroke="#181412" strokeWidth="1.5" />
      <path d="M35 48 C35 30 44 22 56 22 C68 22 77 30 77 48 C77 62 68 74 56 75 C44 74 35 62 35 48 Z" fill={preset.skin} stroke="#181412" strokeWidth="2" />

      {/* Back Hair */}
      <path d="M31 52 C29 30 40 16 56 16 C72 16 83 30 81 52 C75 41 69 34 56 32 C43 34 37 41 31 52 Z" fill={preset.hair} stroke="#181412" strokeWidth="1.8" />

      {/* Expressive Inked Eyes */}
      <ellipse cx="46" cy="49" rx="4" ry="2.6" fill="#FFFDF9" stroke="#181412" strokeWidth="0.9" />
      <circle cx="46.4" cy="49" r="2" fill="#181412" />
      <circle cx="47.2" cy="48.2" r="0.7" fill="#FFFFFF" />
      <path d="M40.5 45.8 Q46 43.2 51 46" stroke="#181412" strokeWidth="1.7" strokeLinecap="round" />

      <ellipse cx="66" cy="49" rx="4" ry="2.6" fill="#FFFDF9" stroke="#181412" strokeWidth="0.9" />
      <circle cx="65.6" cy="49" r="2" fill="#181412" />
      <circle cx="66.4" cy="48.2" r="0.7" fill="#FFFFFF" />
      <path d="M61 46 Q66 43.2 71.5 45.8" stroke="#181412" strokeWidth="1.7" strokeLinecap="round" />

      {/* Nose & Confident Expression */}
      <path d="M56 50 L54.5 57 L57.5 58" stroke="#8C6245" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M50 64 Q56 67 62 64" stroke="#6E4433" strokeWidth="1.6" strokeLinecap="round" />

      {/* Headgear Variants */}
      {preset.hat === 'cap' && (
        <g>
          <path d="M29 33 L42 15 H70 L83 33 Z" fill={preset.coat} stroke="#181412" strokeWidth="2" />
          <path d="M26 33 Q56 38 86 33 L82 39 Q56 42 30 39 Z" fill="#181412" />
          <circle cx="56" cy="24" r="4.5" fill={preset.accent} stroke="#181412" strokeWidth="1.2" />
        </g>
      )}
      {preset.hat === 'hood' && (
        <path d="M26 62 C25 22 38 12 56 12 C74 12 87 22 86 62 L76 42 C72 28 65 25 56 25 C47 25 40 28 36 42 Z" fill={preset.coat} stroke="#181412" strokeWidth="2" />
      )}
      {preset.hat === 'beret' && (
        <g>
          <path d="M27 35 C27 17 44 12 64 16 C77 18 84 26 80 35 Z" fill={preset.coat} stroke="#181412" strokeWidth="2" />
          <polygon points="72,22 77,26 72,30 67,26" fill={preset.accent} stroke="#181412" strokeWidth="1" />
        </g>
      )}
      {preset.hat === 'goggles' && (
        <g>
          <rect x="33" y="26" width="46" height="6" rx="2" fill="#4A3222" stroke="#181412" strokeWidth="1.4" />
          <circle cx="44" cy="29" r="7" fill={preset.accent} stroke="#181412" strokeWidth="1.8" />
          <circle cx="68" cy="29" r="7" fill={preset.accent} stroke="#181412" strokeWidth="1.8" />
          <circle cx="42" cy="27" r="2" fill="#FFFFFF" opacity="0.8" />
          <circle cx="66" cy="27" r="2" fill="#FFFFFF" opacity="0.8" />
        </g>
      )}
      {preset.hat === 'helm' && (
        <g>
          <path d="M31 44 V26 C31 15 41 12 56 12 C71 12 81 15 81 26 V44 L74 36 H38 Z" fill="#475569" stroke="#181412" strokeWidth="2" />
          <path d="M56 12 V36" stroke={preset.accent} strokeWidth="2.4" />
        </g>
      )}
      {preset.hat === 'circlet' && (
        <g>
          <path d="M36 29 Q56 21 76 29" stroke={preset.accent} strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="56,19 61,27 56,33 51,27" fill={preset.accent} stroke="#181412" strokeWidth="1.3" />
        </g>
      )}

      {/* Passport Photo Frame Treatments */}
      <rect
        x="2"
        y="2"
        width="108"
        height="128"
        rx="5"
        stroke={frameBorderColor}
        strokeWidth={photoFrame === 'foil' || isHoloFrame ? '3.4' : '2.4'}
      />
      {photoFrame === 'embassy' && (
        <rect x="7" y="7" width="98" height="118" rx="3" stroke="#1E3A8A" strokeWidth="1.2" strokeDasharray="4 3" />
      )}
      {(photoFrame === 'foil' || isHoloFrame) && (
        <path d="M9 20V9H20M92 9H103V20M9 112V123H20M92 123H103V112" stroke="#EAB308" strokeWidth="2.4" />
      )}
      {isHoloFrame && (
        <>
          <defs>
            <linearGradient id={holoGradId} x1="0" y1="0" x2="112" y2="132" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.22" />
              <stop offset="35%" stopColor="#38BDF8" stopOpacity="0.2" />
              <stop offset="70%" stopColor="#F472B6" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#FDE047" stopOpacity="0.24" />
            </linearGradient>
          </defs>
          <rect x="3" y="3" width="106" height="126" rx="4" fill={`url(#${holoGradId})`} />
          <polygon points="94,18 96.5,23 101.5,25.5 96.5,28 94,33 91.5,28 86.5,25.5 91.5,23" fill="#FEF08A" opacity="0.9" />
        </>
      )}
      {photoFrame === 'stamp' && (
        <g transform="translate(84, 104) rotate(-14)">
          <circle cx="0" cy="0" r="18" fill="#FBF6EA" fillOpacity="0.65" stroke="#991B1B" strokeWidth="2" strokeDasharray="8 2" />
          <text x="0" y="3" textAnchor="middle" fill="#991B1B" fontSize="6.5" fontFamily="JetBrains Mono, monospace" fontWeight="900">
            VISABOUND
          </text>
        </g>
      )}
      {photoFrame === 'brass' && (
        <path d="M9 17V9H17M95 9H103V17M9 115V123H17M95 123H103V115" stroke="#1A2130" strokeWidth="1.5" opacity="0.6" />
      )}
    </svg>
  );
};

const FRAME_COLORS: Record<CourierCosmetic['frame'], string> = {
  brass: '#C8A24A',
  cobalt: '#2563EB',
  crimson: '#B91C1C',
  prismatic: '#EAB308',
};

interface HeroStyleProfile {
  bgTop: string;
  bgBottom: string;
  skin: string;
  skinShade: string;
  hair: string;
  eyeColor: string;
  cloak: string;
  cloakTrim: string;
  armor: string;
  headgear:
    | 'crest_helm'
    | 'ember_hood'
    | 'ward_veil'
    | 'runed_hat'
    | 'greathelm'
    | 'goggles'
    | 'chrono_crown'
    | 'diver_helm'
    | 'sea_tiara'
    | 'drake_horns'
    | 'forge_visor'
    | 'moon_circlet'
    | 'antler_hood'
    | 'assassin_mask'
    | 'mitre_halo'
    | 'plumed_tricorne'
    | 'frost_diadem'
    | 'cinder_braid'
    | 'scarf_cowl'
    | 'iron_circlet'
    | 'beret_monocle'
    | 'sun_hood'
    | 'raven_cowl'
    | 'starlight_hood';
  weapon: 'halberd' | 'staff' | 'bow' | 'greatsword' | 'lantern' | 'daggers' | 'trident' | 'hammer' | 'rapier' | 'shield' | 'rifle' | 'spear';
  jawStyle: 'sharp' | 'broad' | 'soft';
  hasScarf?: boolean;
  hasBeard?: boolean;
  hasScar?: boolean;
}

const HERO_PROFILES: Record<number, HeroStyleProfile> = {
  // 1: Kael Vance (Vanguard · Chrono · Halberd)
  1: { bgTop: '#242B3E', bgBottom: '#131722', skin: '#EBC9A8', skinShade: '#C89B75', hair: '#2D2622', eyeColor: '#C8A24A', cloak: '#2C3D5E', cloakTrim: '#E2C275', armor: '#64748B', headgear: 'iron_circlet', weapon: 'halberd', jawStyle: 'broad', hasScar: true },
  // 2: Lyra Ashborne (Arcanist · Cinder · Ember Staff)
  2: { bgTop: '#3E1C14', bgBottom: '#1B0D0B', skin: '#F3D2B8', skinShade: '#D3A280', hair: '#8C2D19', eyeColor: '#F59E0B', cloak: '#7C2D12', cloakTrim: '#FCD34D', armor: '#431407', headgear: 'ember_hood', weapon: 'staff', jawStyle: 'soft' },
  // 3: Tamsin Reed (Warden · Frost · Apothecary Lantern)
  3: { bgTop: '#162C3D', bgBottom: '#0C1722', skin: '#D4A582', skinShade: '#AE7A56', hair: '#1E293B', eyeColor: '#38BDF8', cloak: '#0F4C5C', cloakTrim: '#BAE6FD', armor: '#1E3A5F', headgear: 'ward_veil', weapon: 'lantern', jawStyle: 'soft', hasScarf: true },
  // 4: Doran Flint (Striker · Cinder · Flintlock Rifle)
  4: { bgTop: '#3A1E15', bgBottom: '#1A0E0A', skin: '#C8946D', skinShade: '#9E6A44', hair: '#451A03', eyeColor: '#FB923C', cloak: '#572817', cloakTrim: '#F59E0B', armor: '#3F271E', headgear: 'plumed_tricorne', weapon: 'rifle', jawStyle: 'sharp', hasBeard: true },
  // 5: Mira Solis (Warden · Frost · Sun-Glass Lantern)
  5: { bgTop: '#133142', bgBottom: '#0A1A26', skin: '#E9C29D', skinShade: '#C2936B', hair: '#C27D38', eyeColor: '#0EA5E9', cloak: '#1D4E68', cloakTrim: '#FDE68A', armor: '#0C4A6E', headgear: 'sun_hood', weapon: 'lantern', jawStyle: 'soft' },
  // 6: Felix Sterling (Striker · Chrono · Gambler Rapier)
  6: { bgTop: '#26203A', bgBottom: '#120F1F', skin: '#F4D7BD', skinShade: '#D1A686', hair: '#4A3728', eyeColor: '#EAB308', cloak: '#3B2C59', cloakTrim: '#E2C275', armor: '#1E1B4B', headgear: 'beret_monocle', weapon: 'rapier', jawStyle: 'sharp' },
  // 7: Balthazar Cairn (Vanguard · Frost · Greatshield & Helm)
  7: { bgTop: '#19293D', bgBottom: '#0D1521', skin: '#D9B292', skinShade: '#B08462', hair: '#64748B', eyeColor: '#7DD3FC', cloak: '#1E3A5F', cloakTrim: '#93C5FD', armor: '#475569', headgear: 'greathelm', weapon: 'shield', jawStyle: 'broad', hasBeard: true },
  // 8: Isolde Verne (Arcanist · Frost · Cryo Staff)
  8: { bgTop: '#112B42', bgBottom: '#091624', skin: '#F6E0CE', skinShade: '#D5B29A', hair: '#CBD5E1', eyeColor: '#38BDF8', cloak: '#173E5F', cloakTrim: '#E0F2FE', armor: '#1E40AF', headgear: 'frost_diadem', weapon: 'staff', jawStyle: 'soft' },
  // 9: Ronan Vane (Striker · Cinder · Twin Flame Blades)
  9: { bgTop: '#3D1517', bgBottom: '#1C0A0C', skin: '#DEAE8B', skinShade: '#B6805C', hair: '#1C1917', eyeColor: '#EF4444', cloak: '#6B1D1D', cloakTrim: '#F97316', armor: '#292524', headgear: 'scarf_cowl', weapon: 'daggers', jawStyle: 'sharp', hasScar: true },
  // 10: Seraphine Knox (Warden · Chrono · Astrolabe Staff)
  10: { bgTop: '#282338', bgBottom: '#13101C', skin: '#9E6E4F', skinShade: '#784E34', hair: '#1E1B18', eyeColor: '#FDE047', cloak: '#433459', cloakTrim: '#E2C275', armor: '#2E2340', headgear: 'runed_hat', weapon: 'staff', jawStyle: 'soft' },
  // 11: Garrick Thorne (Vanguard · Cinder · Bastion Greatsword)
  11: { bgTop: '#361B16', bgBottom: '#190D0B', skin: '#DFB695', skinShade: '#B58867', hair: '#5C3A21', eyeColor: '#F59E0B', cloak: '#7C2D12', cloakTrim: '#E2C275', armor: '#57534E', headgear: 'crest_helm', weapon: 'greatsword', jawStyle: 'broad', hasBeard: true },
  // 12: Corvus Hale (Striker · Frost · Shadow Bow)
  12: { bgTop: '#162436', bgBottom: '#0B131E', skin: '#EAD0B8', skinShade: '#C4A080', hair: '#0F172A', eyeColor: '#60A5FA', cloak: '#1E293B', cloakTrim: '#94A3B8', armor: '#334155', headgear: 'raven_cowl', weapon: 'bow', jawStyle: 'sharp' },
  // 13: Aurelia Voss (5★ Arcanist · Cinder · Solar Crown)
  13: { bgTop: '#4A1D12', bgBottom: '#1F0C08', skin: '#F0CBB0', skinShade: '#CB9976', hair: '#B45309', eyeColor: '#FDE047', cloak: '#9A3412', cloakTrim: '#FDE047', armor: '#7C2D12', headgear: 'cinder_braid', weapon: 'staff', jawStyle: 'soft' },
  // 14: Vesper Norde (5★ Striker · Frost · Glacier Greatsword)
  14: { bgTop: '#0F2B44', bgBottom: '#071524', skin: '#F3DFCE', skinShade: '#CCAFA0', hair: '#E2E8F0', eyeColor: '#38BDF8', cloak: '#0C4A6E', cloakTrim: '#E0F2FE', armor: '#334155', headgear: 'starlight_hood', weapon: 'greatsword', jawStyle: 'sharp' },
  // 15: Mina Cogwell (4★ Arcanist · Chrono · Brass Goggles)
  15: { bgTop: '#2B2418', bgBottom: '#14110B', skin: '#EAC4A2', skinShade: '#C3946D', hair: '#78350F', eyeColor: '#38BDF8', cloak: '#573B1A', cloakTrim: '#E2C275', armor: '#713F12', headgear: 'goggles', weapon: 'hammer', jawStyle: 'soft' },
  // 16: Orion Kel (5★ Warden · Chrono · Sovereign Astrolabe Crown)
  16: { bgTop: '#23203A', bgBottom: '#100E1C', skin: '#B58362', skinShade: '#8A5D41', hair: '#F1F5F9', eyeColor: '#FDE047', cloak: '#312E81', cloakTrim: '#FDE047', armor: '#1E1B4B', headgear: 'chrono_crown', weapon: 'staff', jawStyle: 'broad' },
  // 17: Sable Vance (5★ Striker · Frost · Phantom Mask & Twin Blades)
  17: { bgTop: '#122033', bgBottom: '#08101A', skin: '#E5C3A8', skinShade: '#BC9475', hair: '#0F172A', eyeColor: '#38BDF8', cloak: '#0F172A', cloakTrim: '#38BDF8', armor: '#1E293B', headgear: 'assassin_mask', weapon: 'daggers', jawStyle: 'sharp' },
  // 18: Nadia Sterling (5★ Arcanist · Frost · Inquisitor Mitre Halo)
  18: { bgTop: '#1C223B', bgBottom: '#0D101E', skin: '#F4D9C2', skinShade: '#CFA88B', hair: '#1E293B', eyeColor: '#E2C275', cloak: '#1E293B', cloakTrim: '#E2C275', armor: '#312E81', headgear: 'mitre_halo', weapon: 'spear', jawStyle: 'soft' },
  // 19: Nerissa Tidecaller (5★ World 2 · Aurelia · Abyssal Trident)
  19: { bgTop: '#0B3547', bgBottom: '#051A24', skin: '#C7E2E0', skinShade: '#8CB5B5', hair: '#0E7490', eyeColor: '#67E8F9', cloak: '#155E75', cloakTrim: '#FDE68A', armor: '#083344', headgear: 'sea_tiara', weapon: 'trident', jawStyle: 'soft' },
  // 20: Corbin Barnaclehelm (4★ World 2 · Aurelia · Coral Diver Helm)
  20: { bgTop: '#0F303D', bgBottom: '#071920', skin: '#D4A886', skinShade: '#A97B5A', hair: '#334155', eyeColor: '#38BDF8', cloak: '#1E4E5F', cloakTrim: '#FB7185', armor: '#475569', headgear: 'diver_helm', weapon: 'halberd', jawStyle: 'broad', hasBeard: true },
  // 21: Ignis Drakesworn (5★ World 3 · Cinderveil · Dragon-Horned Lancer)
  21: { bgTop: '#47150F', bgBottom: '#1F0806', skin: '#C68E68', skinShade: '#9A6340', hair: '#1C1917', eyeColor: '#FDE047', cloak: '#991B1B', cloakTrim: '#F59E0B', armor: '#450A0A', headgear: 'drake_horns', weapon: 'spear', jawStyle: 'sharp', hasScar: true },
  // 22: Valkyr Ashsmith (4★ World 3 · Cinderveil · Forge-Hammer Warden)
  22: { bgTop: '#3B1B12', bgBottom: '#1A0B07', skin: '#966242', skinShade: '#70442B', hair: '#292524', eyeColor: '#FB923C', cloak: '#7C2D12', cloakTrim: '#E2C275', armor: '#44403C', headgear: 'forge_visor', weapon: 'hammer', jawStyle: 'broad', hasBeard: true },
  // 23: Sylvara Moonbow (5★ World 4 · Sylvanglass · Starlight Archer)
  23: { bgTop: '#0F3329', bgBottom: '#071B16', skin: '#F2DEC8', skinShade: '#CCAFA0', hair: '#D1FAE5', eyeColor: '#34D399', cloak: '#065F46', cloakTrim: '#FDE68A', armor: '#064E3B', headgear: 'moon_circlet', weapon: 'bow', jawStyle: 'soft' },
  // 24: Bramwell Briarwarden (4★ World 4 · Sylvanglass · Antler-Crowned Sentinel)
  24: { bgTop: '#163022', bgBottom: '#0B1A12', skin: '#D7B08A', skinShade: '#AD825D', hair: '#3F2E1E', eyeColor: '#86EFAC', cloak: '#14532D', cloakTrim: '#C8A24A', armor: '#365314', headgear: 'antler_hood', weapon: 'halberd', jawStyle: 'broad', hasBeard: true },
  // v6.0 NEW COURIERS (25-32, portraitSeed 601-608)
  601: { bgTop: '#143326', bgBottom: '#091A13', skin: '#E9C9A8', skinShade: '#BE9875', hair: '#2B3A26', eyeColor: '#34D399', cloak: '#14532D', cloakTrim: '#E2C275', armor: '#1E3A2A', headgear: 'antler_hood', weapon: 'bow', jawStyle: 'sharp' },
  602: { bgTop: '#182C3D', bgBottom: '#0B1520', skin: '#DFBA98', skinShade: '#B68C68', hair: '#334155', eyeColor: '#38BDF8', cloak: '#1E3A5F', cloakTrim: '#BAE6FD', armor: '#475569', headgear: 'crest_helm', weapon: 'shield', jawStyle: 'broad' },
  603: { bgTop: '#0B3630', bgBottom: '#051A18', skin: '#C7E2DB', skinShade: '#8FB2A8', hair: '#0F766E', eyeColor: '#34D399', cloak: '#115E59', cloakTrim: '#A7F3D0', armor: '#134E4A', headgear: 'sea_tiara', weapon: 'staff', jawStyle: 'soft' },
  604: { bgTop: '#1B223B', bgBottom: '#0B0F1E', skin: '#C69572', skinShade: '#9B6C4C', hair: '#1E293B', eyeColor: '#FDE047', cloak: '#1E3A5F', cloakTrim: '#E2C275', armor: '#334155', headgear: 'plumed_tricorne', weapon: 'rapier', jawStyle: 'sharp', hasBeard: true },
  605: { bgTop: '#2F2316', bgBottom: '#140E09', skin: '#E6C19D', skinShade: '#BC906A', hair: '#365314', eyeColor: '#6EE7B7', cloak: '#3F6212', cloakTrim: '#F59E0B', armor: '#44403C', headgear: 'goggles', weapon: 'lantern', jawStyle: 'soft' },
  606: { bgTop: '#451610', bgBottom: '#1B0705', skin: '#D8A883', skinShade: '#AB7B58', hair: '#7C2D12', eyeColor: '#FACC15', cloak: '#7C2D12', cloakTrim: '#F97316', armor: '#292524', headgear: 'forge_visor', weapon: 'daggers', jawStyle: 'sharp', hasScar: true },
  607: { bgTop: '#103527', bgBottom: '#061A12', skin: '#F0D8C0', skinShade: '#C7A98E', hair: '#A7F3D0', eyeColor: '#10B981', cloak: '#065F46', cloakTrim: '#E2C275', armor: '#064E3B', headgear: 'moon_circlet', weapon: 'staff', jawStyle: 'soft' },
  608: { bgTop: '#242138', bgBottom: '#100E1B', skin: '#B88868', skinShade: '#8E6245', hair: '#E2E8F0', eyeColor: '#FDE047', cloak: '#312E81', cloakTrim: '#E2C275', armor: '#1E1B4B', headgear: 'chrono_crown', weapon: 'greatsword', jawStyle: 'broad' },
};

/** Bespoke Hand-Crafted Fantasy Portrait for all 32 Couriers (Unique silhouettes, hair/helms, weapons, shading, expressive eyes & Archival Foil colorway) */
export const CourierPortraitSvg: React.FC<{
  courier: CourierDef;
  frameOverride?: CourierCosmetic['frame'];
  isFoil?: boolean;
  className?: string;
}> = ({ courier, frameOverride, isFoil = false, className = 'w-16 h-16' }) => {
  const baseProfile = HERO_PROFILES[courier.portraitSeed] ?? HERO_PROFILES[1];
  const foilScheme = isFoil ? getFoilCollectorScheme(courier.id) : null;
  const p: HeroStyleProfile = foilScheme
    ? {
        ...baseProfile,
        bgTop: foilScheme.coatShadow,
        bgBottom: '#0C1220',
        cloak: foilScheme.coat,
        cloakTrim: foilScheme.trim,
        armor: foilScheme.coatShadow,
        eyeColor: foilScheme.accent,
      }
    : baseProfile;
  const uid = `cp-${courier.portraitSeed}-${courier.id.slice(0, 4)}-${isFoil ? 'f' : 's'}`;
  const rarityBorder = isFoil
    ? '#FACC15'
    : frameOverride
    ? FRAME_COLORS[frameOverride]
    : courier.rarity === 5
    ? '#D99B26'
    : courier.rarity === 4
    ? '#2563EB'
    : '#A17432';

  const jawPath =
    p.jawStyle === 'broad'
      ? 'M33 41 C33 27 40 20 48 20 C56 20 63 27 63 41 L61 53 C58 58 53 60 48 60 C43 60 38 58 35 53 Z'
      : p.jawStyle === 'sharp'
      ? 'M34 40 C34 26 40 20 48 20 C56 20 62 26 62 40 L59 52 L48 60 L37 52 Z'
      : 'M35 41 C35 28 41 21 48 21 C55 21 61 28 61 41 C61 52 55 59 48 59 C41 59 35 52 35 41 Z';

  return (
    <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="96" gradientUnits="userSpaceOnUse">
          <stop stopColor={p.bgTop} />
          <stop offset="1" stopColor={p.bgBottom} />
        </linearGradient>
        {isFoil && (
          <linearGradient id={`${uid}-foil`} x1="0" y1="0" x2="96" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.28" />
            <stop offset="36%" stopColor="#67E8F9" stopOpacity="0.22" />
            <stop offset="68%" stopColor="#F9A8D4" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FDE047" stopOpacity="0.32" />
          </linearGradient>
        )}
      </defs>

      {/* Painterly Parchment-Lit Backdrop */}
      <rect width="96" height="96" rx="6" fill={`url(#${uid}-bg)`} />
      <circle cx="48" cy="40" r="34" fill={p.cloakTrim} opacity={isFoil ? '0.2' : '0.1'} />
      <circle cx="48" cy="44" r="36" stroke={p.cloakTrim} strokeWidth="0.7" strokeDasharray="3 4" opacity={isFoil ? '0.55' : '0.32'} />

      {/* Signature Weapon Silhouette Behind Shoulders */}
      {p.weapon === 'halberd' && (
        <g opacity="0.9">
          <line x1="76" y1="8" x2="66" y2="92" stroke="#9A7A42" strokeWidth="2.8" />
          <path d="M75 10 L88 18 L83 32 L72 26 Z" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
        </g>
      )}
      {p.weapon === 'staff' && (
        <g opacity="0.92">
          <line x1="76" y1="12" x2="72" y2="92" stroke="#78350F" strokeWidth="2.8" />
          <circle cx="76" cy="18" r="7" fill="none" stroke={p.cloakTrim} strokeWidth="1.8" />
          <circle cx="76" cy="18" r="3.2" fill={p.eyeColor} />
        </g>
      )}
      {p.weapon === 'bow' && (
        <g opacity="0.92">
          <path d="M74 10 C87 28 87 64 74 86" stroke="#C8A24A" strokeWidth="2.6" fill="none" />
          <line x1="74" y1="12" x2="74" y2="84" stroke="#E2E8F0" strokeWidth="0.9" opacity="0.7" />
        </g>
      )}
      {p.weapon === 'greatsword' && (
        <g opacity="0.9">
          <polygon points="78,8 84,16 74,78 68,76" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
          <line x1="79" y1="14" x2="71" y2="74" stroke="#F8FAFC" strokeWidth="1" />
        </g>
      )}
      {p.weapon === 'trident' && (
        <g opacity="0.95">
          <line x1="76" y1="14" x2="72" y2="92" stroke="#E2C275" strokeWidth="2.4" />
          <path d="M68 18 V26 C68 29 72 31 76 31 C80 31 84 29 84 26 V18" stroke="#E2C275" strokeWidth="2" />
          <polygon points="76,8 79,16 73,16" fill="#67E8F9" />
        </g>
      )}
      {p.weapon === 'hammer' && (
        <g opacity="0.9">
          <line x1="76" y1="14" x2="70" y2="92" stroke="#78350F" strokeWidth="3" />
          <rect x="66" y="12" width="20" height="12" rx="2" fill="#64748B" stroke="#E2C275" strokeWidth="1.2" />
        </g>
      )}
      {p.weapon === 'daggers' && (
        <g opacity="0.9">
          <polygon points="15,16 25,46 18,48 11,22" fill="#CBD5E1" stroke={p.cloakTrim} strokeWidth="0.9" />
          <polygon points="81,16 85,22 78,48 71,46" fill="#CBD5E1" stroke={p.cloakTrim} strokeWidth="0.9" />
        </g>
      )}
      {p.weapon === 'spear' && (
        <g opacity="0.92">
          <line x1="78" y1="10" x2="68" y2="92" stroke="#B45309" strokeWidth="2.4" />
          <polygon points="79,6 84,22 77,25 73,20" fill="#FDE68A" stroke="#78350F" strokeWidth="0.9" />
        </g>
      )}
      {p.weapon === 'lantern' && (
        <g opacity="0.92">
          <path d="M77 18 V28" stroke="#C8A24A" strokeWidth="1.6" />
          <rect x="71" y="28" width="12" height="16" rx="3" fill={p.eyeColor} fillOpacity="0.85" stroke="#E2C275" strokeWidth="1.5" />
        </g>
      )}
      {p.weapon === 'shield' && (
        <path d="M70 50 L88 56 V76 C88 85 79 90 70 93 Z" fill={p.armor} stroke="#E2C275" strokeWidth="1.8" />
      )}
      {p.weapon === 'rifle' && (
        <g opacity="0.9">
          <line x1="82" y1="12" x2="64" y2="88" stroke="#78350F" strokeWidth="3.2" />
          <line x1="82" y1="12" x2="72" y2="54" stroke="#94A3B8" strokeWidth="2" />
        </g>
      )}
      {p.weapon === 'rapier' && (
        <g opacity="0.9">
          <line x1="82" y1="10" x2="68" y2="76" stroke="#E2E8F0" strokeWidth="2" />
          <circle cx="69" cy="70" r="5" stroke="#E2C275" strokeWidth="1.6" fill="none" />
        </g>
      )}

      {/* Asymmetrical Fantasy Mantle, Armor & Pauldron */}
      <path d="M10 96 C14 69 27 60 48 59 C69 60 82 69 86 96 Z" fill={p.cloak} />
      <path d="M14 96 C20 73 30 64 46 61 L42 96 Z" fill={p.armor} opacity="0.82" />
      <path d="M56 61 C72 64 81 72 84 85 L68 82 Z" fill={p.armor} stroke={p.cloakTrim} strokeWidth="1.2" />
      <path d="M33 61 L48 79 L63 61" stroke={p.cloakTrim} strokeWidth="2" fill="none" />
      {p.hasScarf && (
        <path d="M31 58 Q48 68 65 58 L67 66 Q48 75 29 66 Z" fill={p.cloakTrim} opacity="0.85" />
      )}

      {/* Neck & Collar Shadow */}
      <rect x="42" y="53" width="12" height="12" rx="3" fill={p.skinShade} />

      {/* Back Hair Layer */}
      <path d="M30 42 C28 24 37 15 48 15 C59 15 68 24 66 42 L68 58 L28 58 Z" fill={p.hair} opacity="0.92" />

      {/* Sculpted Face with Warm Side Shading */}
      <path d={jawPath} fill={p.skin} stroke="#231914" strokeWidth="1.1" />
      <path d="M48 20 C56 20 62 27 62 41 C62 52 55 59 48 59 C53 53 56 46 56 38 C56 30 53 23 48 20 Z" fill={p.skinShade} opacity="0.35" />

      {/* Optional Scar or Beard */}
      {p.hasScar && (
        <path d="M54 34 L59 46" stroke="#991B1B" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
      )}
      {p.hasBeard && (
        <path d="M36 47 C38 56 43 61 48 61 C53 61 58 56 60 47 C56 51 52 53 48 53 C44 53 40 51 36 47 Z" fill={p.hair} opacity="0.88" />
      )}

      {/* Expressive Eyes (Whites + Colored Irises + Highlights + Distinct Brows) */}
      {p.headgear !== 'greathelm' && p.headgear !== 'diver_helm' && (
        <g>
          <ellipse cx="42" cy="41" rx="3.4" ry="2.2" fill="#FFFDF9" />
          <circle cx="42.4" cy="41" r="1.8" fill={p.eyeColor} />
          <circle cx="43.1" cy="40.3" r="0.65" fill="#FFFFFF" />
          <path d="M37.8 38.6 Q42 36.6 45.8 38.8" stroke="#1E1814" strokeWidth="1.4" strokeLinecap="round" />

          <ellipse cx="54" cy="41" rx="3.4" ry="2.2" fill="#FFFDF9" />
          <circle cx="53.6" cy="41" r="1.8" fill={p.eyeColor} />
          <circle cx="54.3" cy="40.3" r="0.65" fill="#FFFFFF" />
          <path d="M50.2 38.8 Q54 36.6 58.2 38.6" stroke="#1E1814" strokeWidth="1.4" strokeLinecap="round" />

          <path d="M48 42 L47 47 L49.2 47.6" stroke={p.skinShade} strokeWidth="1.1" strokeLinecap="round" />
          {!p.hasBeard && (
            <path d="M44 52 Q48 54 52 52" stroke="#7A4B3A" strokeWidth="1.3" strokeLinecap="round" />
          )}
        </g>
      )}

      {/* Bespoke Headgear / Hair Forelock per Hero */}
      {p.headgear === 'goggles' && (
        <g>
          <path d="M31 35 C32 21 40 16 48 16 C56 16 64 21 65 35 C58 28 38 28 31 35 Z" fill={p.hair} />
          <rect x="33" y="25" width="30" height="5" rx="2" fill="#78350F" />
          <circle cx="41" cy="28" r="5" fill="#38BDF8" stroke="#E2C275" strokeWidth="1.8" />
          <circle cx="55" cy="28" r="5" fill="#38BDF8" stroke="#E2C275" strokeWidth="1.8" />
          <circle cx="39.5" cy="26.5" r="1.4" fill="#FFFFFF" opacity="0.8" />
          <circle cx="53.5" cy="26.5" r="1.4" fill="#FFFFFF" opacity="0.8" />
        </g>
      )}
      {p.headgear === 'greathelm' && (
        <g>
          <path d="M31 46 V26 C31 16 39 13 48 13 C57 13 65 16 65 26 V46 L56 59 H40 Z" fill="#475569" stroke="#E2C275" strokeWidth="1.6" />
          <path d="M36 37 H60 V42 H36 Z" fill="#0F172A" />
          <circle cx="43" cy="39.5" r="1.8" fill="#7DD3FC" />
          <circle cx="53" cy="39.5" r="1.8" fill="#7DD3FC" />
          <path d="M48 13 V58" stroke="#E2C275" strokeWidth="1.4" opacity="0.7" />
        </g>
      )}
      {p.headgear === 'diver_helm' && (
        <g>
          <circle cx="48" cy="38" r="19" fill="#475569" stroke="#C8A24A" strokeWidth="2.2" />
          <circle cx="48" cy="38" r="11" fill="#0C4A6E" stroke="#E2C275" strokeWidth="1.8" />
          <path d="M48 27 V49 M37 38 H59" stroke="#C8A24A" strokeWidth="1.4" />
          <circle cx="44" cy="35" r="2.2" fill="#7DD3FC" opacity="0.8" />
          {/* Coral growth on helmet */}
          <path d="M62 24 L68 17 M65 27 L72 24" stroke="#FB7185" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {p.headgear === 'sea_tiara' && (
        <g>
          <path d="M30 44 C30 22 39 16 48 16 C57 16 66 22 66 44 C61 32 54 27 48 27 C42 27 35 32 30 44 Z" fill={p.hair} />
          <path d="M34 26 L41 16 L48 22 L55 16 L62 26" stroke="#E2C275" strokeWidth="2" fill="none" />
          <circle cx="48" cy="20" r="3" fill="#67E8F9" stroke="#E2C275" strokeWidth="1" />
        </g>
      )}
      {p.headgear === 'drake_horns' && (
        <g>
          <path d="M32 34 C34 22 41 17 48 17 C55 17 62 22 64 34 C57 28 39 28 32 34 Z" fill="#1C1917" />
          <path d="M35 24 C24 18 22 10 28 6 C29 12 33 17 39 20 Z" fill="#450A0A" stroke="#F59E0B" strokeWidth="1.2" />
          <path d="M61 24 C72 18 74 10 68 6 C67 12 63 17 57 20 Z" fill="#450A0A" stroke="#F59E0B" strokeWidth="1.2" />
          <polygon points="48,16 52,25 48,29 44,25" fill="#F97316" />
        </g>
      )}
      {p.headgear === 'antler_hood' && (
        <g>
          <path d="M27 50 C27 22 36 14 48 14 C60 14 69 22 69 50 L62 34 C58 26 53 24 48 24 C43 24 38 26 34 34 Z" fill="#14532D" stroke="#C8A24A" strokeWidth="1.2" />
          <path d="M34 19 L24 8 M28 13 L21 15 M62 19 L72 8 M68 13 L75 15" stroke="#D7B08A" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
      {p.headgear === 'moon_circlet' && (
        <g>
          <path d="M31 44 C31 23 39 17 48 17 C57 17 65 23 65 44 C60 32 53 26 48 26 C43 26 36 32 31 44 Z" fill={p.hair} />
          <path d="M35 27 Q48 21 61 27" stroke="#E2C275" strokeWidth="1.8" />
          <path d="M48 14 A5 5 0 1 0 53 21 A4 4 0 1 1 48 14 Z" fill="#FEF3C7" />
        </g>
      )}
      {p.headgear === 'assassin_mask' && (
        <g>
          <path d="M27 48 C27 21 37 13 48 13 C59 13 69 21 69 48 L61 33 C56 26 40 26 35 33 Z" fill="#0F172A" stroke="#38BDF8" strokeWidth="1" />
          <path d="M35 46 L48 53 L61 46 V55 L48 61 L35 55 Z" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.1" />
        </g>
      )}
      {p.headgear === 'mitre_halo' && (
        <g>
          <circle cx="48" cy="24" r="14" stroke="#E2C275" strokeWidth="1.5" strokeDasharray="2 2" opacity="0.85" />
          <path d="M33 34 L48 11 L63 34 L55 32 L48 21 L41 32 Z" fill="#1E293B" stroke="#E2C275" strokeWidth="1.3" />
        </g>
      )}
      {p.headgear === 'chrono_crown' && (
        <g>
          <path d="M33 34 C35 23 41 18 48 18 C55 18 61 23 63 34 C56 28 40 28 33 34 Z" fill={p.hair} />
          <polygon points="35,27 40,14 48,22 56,14 61,27" fill="#E2C275" stroke="#78350F" strokeWidth="1" />
          <circle cx="48" cy="18" r="2.8" fill="#FEF08A" />
        </g>
      )}
      {p.headgear === 'plumed_tricorne' && (
        <g>
          <path d="M22 31 L48 13 L74 31 L62 34 H34 Z" fill="#3F271E" stroke="#F59E0B" strokeWidth="1.3" />
          <path d="M62 24 C74 16 78 10 74 6 C68 10 64 16 60 22 Z" fill="#F97316" />
        </g>
      )}
      {p.headgear === 'runed_hat' && (
        <g>
          <path d="M20 32 Q48 25 76 32 L56 12 L40 16 Z" fill="#312E81" stroke="#E2C275" strokeWidth="1.3" />
          <circle cx="48" cy="24" r="2.4" fill="#FDE047" />
        </g>
      )}
      {p.headgear === 'beret_monocle' && (
        <g>
          <path d="M29 33 C29 19 42 14 57 18 C65 20 68 27 64 33 Z" fill="#3B2C59" stroke="#E2C275" strokeWidth="1.2" />
          <circle cx="54" cy="41" r="4.6" stroke="#E2C275" strokeWidth="1.4" fill="rgba(253,224,71,0.12)" />
        </g>
      )}
      {(p.headgear === 'ember_hood' ||
        p.headgear === 'ward_veil' ||
        p.headgear === 'sun_hood' ||
        p.headgear === 'raven_cowl' ||
        p.headgear === 'starlight_hood') && (
        <path
          d="M27 52 C26 22 36 13 48 13 C60 13 70 22 69 52 L62 35 C58 26 53 24 48 24 C43 24 38 26 34 35 Z"
          fill={p.cloak}
          stroke={p.cloakTrim}
          strokeWidth="1.3"
        />
      )}
      {(p.headgear === 'iron_circlet' ||
        p.headgear === 'crest_helm' ||
        p.headgear === 'frost_diadem' ||
        p.headgear === 'cinder_braid' ||
        p.headgear === 'scarf_cowl' ||
        p.headgear === 'forge_visor') && (
        <g>
          <path
            d="M32 37 C32 22 39 16 48 16 C57 16 64 22 64 37 C59 29 53 26 48 27 C42 26 37 29 32 37 Z"
            fill={p.hair}
          />
          <path d="M34 27 Q48 22 62 27" stroke={p.cloakTrim} strokeWidth="2.2" strokeLinecap="round" />
          {p.headgear === 'crest_helm' && <polygon points="48,11 53,24 43,24" fill="#DC2626" />}
          {p.headgear === 'frost_diadem' && <polygon points="48,13 52,24 48,27 44,24" fill="#BAE6FD" />}
          {p.headgear === 'cinder_braid' && <circle cx="48" cy="22" r="3" fill="#FDE047" />}
        </g>
      )}

      {/* 5★ Golden Laurel Diadem */}
      {courier.rarity === 5 && (
        <polygon points="48,5 52,12 48,15 44,12" fill="#FDE047" stroke="#92400E" strokeWidth="0.9" />
      )}

      {/* Archival Foil Holographic Sheen & Embossed Corner Seal */}
      {isFoil && (
        <g pointerEvents="none">
          <rect x="2" y="2" width="92" height="92" rx="5" fill={`url(#${uid}-foil)`} />
          <path d="M12 94 L94 12" stroke="#FEF08A" strokeWidth="6" opacity="0.18" />
          <path d="M26 94 L94 26" stroke="#67E8F9" strokeWidth="3" opacity="0.22" />
          <g transform="translate(80, 16)">
            <circle cx="0" cy="0" r="9.5" fill="#111827" fillOpacity="0.82" stroke="#FDE047" strokeWidth="1.3" />
            <polygon points="0,-6.5 1.8,-1.8 6.5,0 1.8,1.8 0,6.5 -1.8,1.8 -6.5,0 -1.8,-1.8" fill="#FEF08A" />
          </g>
        </g>
      )}

      {/* Carved Brass Frame Border & Corner Clasps */}
      <rect x="2" y="2" width="92" height="92" rx="5" stroke={rarityBorder} strokeWidth={isFoil ? '2.8' : '2.4'} opacity="0.95" />
      {(isFoil || frameOverride === 'prismatic' || courier.rarity === 5) && (
        <path d="M7 15V7H15M81 7H89V15M7 81V89H15M81 89H89V81" stroke="#FDE047" strokeWidth="1.6" />
      )}
    </svg>
  );
};

/** Hand-Crafted Fantasy Enemy & Sovereign Boss Portraits (All Classic + World 2/3/4 Creatures & Bosses) */
export const EnemyPortraitSvg: React.FC<{
  variant: string;
  isBoss?: boolean;
  className?: string;
}> = ({ variant, isBoss = false, className = 'w-16 h-16' }) => {
  const accent = isBoss ? '#E2C275' : '#C2410C';
  const bg =
    variant.includes('leviathan') ||
    variant.startsWith('aurelia_') ||
    variant === 'boss_aurelia' ||
    variant === 'reef_stalker' ||
    variant === 'tide_siren' ||
    variant === 'barnacle_phalanx'
      ? '#0A2230'
      : variant.includes('wyrm') ||
        variant.startsWith('cinder_') ||
        variant === 'boss_cinderveil' ||
        variant === 'ash_drake' ||
        variant === 'magma_colossus' ||
        variant === 'pyro_inquisitor'
      ? '#29100C'
      : variant.includes('stag') ||
        variant.startsWith('sylvan_') ||
        variant === 'boss_sylvanglass' ||
        variant === 'thorn_stalker' ||
        variant === 'glass_archer' ||
        variant === 'moon_fae'
      ? '#0D241C'
      : isBoss
      ? '#221420'
      : '#1A1E2B';

  return (
    <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
      <rect width="96" height="96" rx="6" fill={bg} />
      <circle cx="48" cy="48" r="38" stroke={accent} strokeWidth="0.8" strokeDasharray="3 3" opacity="0.34" />

      {/* === WORLD 2: AURELIA OF THE SUNKEN TIDES === */}
      {variant === 'reef_stalker' && (
        <g>
          <path d="M16 74 C22 44 34 26 48 22 C62 26 74 44 80 74 L62 66 L48 78 L34 66 Z" fill="#155E75" stroke="#67E8F9" strokeWidth="1.8" />
          <path d="M26 30 L14 18 M70 30 L82 18 M30 42 L18 36 M66 42 L78 36" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="39" cy="48" rx="4" ry="2.6" fill="#FEF08A" />
          <ellipse cx="57" cy="48" rx="4" ry="2.6" fill="#FEF08A" />
          <path d="M38 61 L43 65 L48 60 L53 65 L58 61" stroke="#E0F2FE" strokeWidth="1.6" />
        </g>
      )}
      {variant === 'tide_siren' && (
        <g>
          <path d="M20 88 C24 58 34 46 48 46 C62 46 72 58 76 88 Z" fill="#0E7490" />
          <path d="M32 42 C32 24 40 16 48 16 C56 16 64 24 64 42 C64 52 56 59 48 59 C40 59 32 52 32 42 Z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.4" />
          <path d="M26 24 L40 28 L48 14 L56 28 L70 24" stroke="#67E8F9" strokeWidth="2.2" fill="none" />
          <circle cx="42" cy="41" r="2.6" fill="#0C4A6E" />
          <circle cx="54" cy="41" r="2.6" fill="#0C4A6E" />
          <circle cx="48" cy="70" r="7" fill="none" stroke="#E2C275" strokeWidth="1.6" />
        </g>
      )}
      {variant === 'barnacle_phalanx' && (
        <g>
          <path d="M22 22 H74 V58 C74 74 61 82 48 86 C35 82 22 74 22 58 Z" fill="#164E63" stroke="#C8A24A" strokeWidth="2.2" />
          <circle cx="30" cy="30" r="5" fill="#FB7185" opacity="0.85" />
          <circle cx="67" cy="54" r="6" fill="#FDA4AF" opacity="0.8" />
          <rect x="35" y="38" width="26" height="8" rx="3" fill="#082F49" />
          <circle cx="43" cy="42" r="2.5" fill="#38BDF8" />
          <circle cx="53" cy="42" r="2.5" fill="#38BDF8" />
        </g>
      )}
      {variant === 'boss_leviathan' && (
        <g>
          <path d="M12 78 C16 46 28 24 48 14 C68 24 80 46 84 78 L66 70 L48 86 L30 70 Z" fill="#0C4A6E" stroke="#E2C275" strokeWidth="2.2" />
          <path d="M18 32 L8 16 M78 32 L88 16 M24 54 L10 52 M72 54 L86 52" stroke="#38BDF8" strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="48,18 60,44 48,66 36,44" fill="#082F49" stroke="#67E8F9" strokeWidth="1.6" />
          <circle cx="40" cy="42" r="4" fill="#FDE047" />
          <circle cx="56" cy="42" r="4" fill="#FDE047" />
          <circle cx="48" cy="54" r="3" fill="#38BDF8" />
        </g>
      )}

      {/* === WORLD 3: CINDERVEIL CALDERA === */}
      {variant === 'ash_drake' && (
        <g>
          <path d="M14 58 L28 24 L42 36 L48 18 L54 36 L68 24 L82 58 L64 78 L48 70 L32 78 Z" fill="#7C2D12" stroke="#FB923C" strokeWidth="1.8" />
          <polygon points="36,48 44,51 39,55" fill="#FDE047" />
          <polygon points="60,48 52,51 57,55" fill="#FDE047" />
          <path d="M40 64 L48 69 L56 64" stroke="#FDBA74" strokeWidth="2" />
        </g>
      )}
      {variant === 'magma_colossus' && (
        <g>
          <polygon points="24,20 72,20 80,54 66,82 30,82 16,54" fill="#292524" stroke="#F97316" strokeWidth="2.2" />
          <path d="M32 32 L48 48 L64 32 M48 48 V76" stroke="#EA580C" strokeWidth="2.8" />
          <rect x="34" y="38" width="28" height="8" rx="2" fill="#0C0A09" />
          <circle cx="42" cy="42" r="2.8" fill="#FDE047" />
          <circle cx="54" cy="42" r="2.8" fill="#FDE047" />
        </g>
      )}
      {variant === 'pyro_inquisitor' && (
        <g>
          <path d="M24 84 L32 34 L48 12 L64 34 L72 84 Z" fill="#450A0A" stroke="#F59E0B" strokeWidth="1.8" />
          <polygon points="48,18 56,36 48,44 40,36" fill="#EA580C" stroke="#FDE047" strokeWidth="1.3" />
          <circle cx="42" cy="50" r="2.6" fill="#FDE047" />
          <circle cx="54" cy="50" r="2.6" fill="#FDE047" />
        </g>
      )}
      {variant === 'boss_wyrm' && (
        <g>
          <path d="M12 68 L22 22 L38 30 L48 10 L58 30 L74 22 L84 68 L64 84 L48 76 L32 84 Z" fill="#450A0A" stroke="#E2C275" strokeWidth="2.2" />
          <path d="M22 22 L10 10 M74 22 L86 10" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <polygon points="48,26 62,50 48,72 34,50" fill="#7C2D12" stroke="#FDE047" strokeWidth="1.6" />
          <polygon points="37,44 46,48 40,52" fill="#FDE047" />
          <polygon points="59,44 50,48 56,52" fill="#FDE047" />
        </g>
      )}

      {/* === WORLD 4: SYLVANGLASS CANOPY === */}
      {variant === 'thorn_stalker' && (
        <g>
          <path d="M20 74 L30 28 L48 18 L66 28 L76 74 L48 84 Z" fill="#14532D" stroke="#4ADE80" strokeWidth="1.8" />
          <path d="M26 32 L14 16 M70 32 L82 16 M24 52 L12 46 M72 52 L84 46" stroke="#86EFAC" strokeWidth="2" strokeLinecap="round" />
          <circle cx="40" cy="48" r="3.4" fill="#FEF08A" />
          <circle cx="56" cy="48" r="3.4" fill="#FEF08A" />
        </g>
      )}
      {variant === 'glass_archer' && (
        <g>
          <polygon points="48,14 74,48 48,82 22,48" fill="#064E3B" stroke="#6EE7B7" strokeWidth="2" />
          <path d="M22 22 C14 38 14 58 22 74" stroke="#E2C275" strokeWidth="2.2" fill="none" />
          <line x1="22" y1="48" x2="78" y2="48" stroke="#A7F3D0" strokeWidth="2" />
          <circle cx="48" cy="48" r="5" fill="#FEF08A" />
        </g>
      )}
      {variant === 'moon_fae' && (
        <g>
          <path d="M16 44 C16 24 34 22 48 44 C62 22 80 24 80 44 C80 62 62 64 48 54 C34 64 16 62 16 44 Z" fill="#047857" fillOpacity="0.65" stroke="#A7F3D0" strokeWidth="1.6" />
          <circle cx="48" cy="44" r="12" fill="#FEF3C7" stroke="#C8A24A" strokeWidth="1.6" />
          <circle cx="44" cy="43" r="2" fill="#065F46" />
          <circle cx="52" cy="43" r="2" fill="#065F46" />
        </g>
      )}
      {variant === 'boss_stag' && (
        <g>
          {/* Great Eclipse Antlers */}
          <path d="M36 32 C22 24 14 14 16 6 M24 20 L10 18 M60 32 C74 24 82 14 80 6 M72 20 L86 18" stroke="#E2C275" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="48" cy="20" r="8" fill="#FEF3C7" stroke="#C8A24A" strokeWidth="1.5" />
          <circle cx="51" cy="18" r="6" fill="#0D241C" />
          <path d="M30 38 L48 28 L66 38 L60 72 L48 86 L36 72 Z" fill="#064E3B" stroke="#6EE7B7" strokeWidth="2" />
          <circle cx="41" cy="50" r="3.4" fill="#FDE047" />
          <circle cx="55" cy="50" r="3.4" fill="#FDE047" />
        </g>
      )}

      {/* === CLASSIC MERIDIAN ENEMIES (UPGRADED LAYERED ART) === */}
      {variant === 'hound' && (
        <g>
          <path d="M20 70 L30 30 L42 44 L54 44 L66 30 L76 70 L48 82 Z" fill="#3B1D24" stroke="#FB7185" strokeWidth="1.8" />
          <polygon points="35,51 43,54 38,58" fill="#FDE047" />
          <polygon points="61,51 53,54 58,58" fill="#FDE047" />
          <path d="M38 68 L48 74 L58 68" stroke="#FECDD3" strokeWidth="1.8" />
        </g>
      )}
      {variant === 'phalanx' && (
        <g>
          <path d="M22 20 H74 V58 C74 73 61 81 48 85 C35 81 22 73 22 58 Z" fill="#2A3042" stroke="#E2C275" strokeWidth="2.2" />
          <path d="M48 20 V85 M22 44 H74" stroke="#B45309" strokeWidth="2.2" />
          <rect x="36" y="34" width="24" height="7" rx="2" fill="#0E1525" />
          <circle cx="43" cy="37.5" r="2.2" fill="#F87171" />
          <circle cx="53" cy="37.5" r="2.2" fill="#F87171" />
        </g>
      )}
      {variant === 'sniper' && (
        <g>
          <circle cx="48" cy="46" r="25" stroke="#F87171" strokeWidth="1.8" />
          <line x1="48" y1="14" x2="48" y2="78" stroke="#F87171" strokeWidth="1.3" opacity="0.7" />
          <line x1="16" y1="46" x2="80" y2="46" stroke="#F87171" strokeWidth="1.3" opacity="0.7" />
          <circle cx="48" cy="46" r="10" fill="#450A0A" stroke="#FBBF24" strokeWidth="2" />
          <circle cx="48" cy="46" r="3.5" fill="#EF4444" />
        </g>
      )}
      {variant === 'mimic' && (
        <g>
          <rect x="18" y="30" width="60" height="44" rx="5" fill="#451A03" stroke="#F59E0B" strokeWidth="2.2" />
          <path d="M18 46 H78" stroke="#0E1525" strokeWidth="7" />
          <polygon points="26,44 32,51 38,44 44,51 50,44 56,51 62,44 68,51 72,44" fill="#FEF3C7" />
          <circle cx="37" cy="37" r="3" fill="#EF4444" />
          <circle cx="59" cy="37" r="3" fill="#EF4444" />
        </g>
      )}
      {variant === 'mirror' && (
        <g>
          <polygon points="48,12 76,48 48,84 20,48" fill="#1E293B" stroke="#38BDF8" strokeWidth="2.2" />
          <polygon points="48,21 67,48 48,75 29,48" fill="#0F172A" stroke="#BAE6FD" strokeWidth="1.3" />
          <line x1="35" y1="35" x2="55" y2="55" stroke="#E0F2FE" strokeWidth="2" opacity="0.65" />
          <circle cx="48" cy="48" r="4.5" fill="#38BDF8" />
        </g>
      )}
      {variant === 'ooze' && (
        <g>
          <path d="M20 70 C18 48 29 28 48 26 C67 28 78 48 76 70 C71 78 58 80 48 78 C38 80 25 78 20 70 Z" fill="#7C2D12" stroke="#FB923C" strokeWidth="2.2" />
          <circle cx="38" cy="48" r="5" fill="#FDE047" />
          <circle cx="58" cy="48" r="4.2" fill="#FDE047" />
        </g>
      )}
      {variant === 'censor' && (
        <g>
          <path d="M25 22 L48 12 L71 22 V64 L48 84 L25 64 Z" fill="#2E1065" stroke="#C084FC" strokeWidth="2" />
          <path d="M31 42 H65" stroke="#090D16" strokeWidth="7" />
          <rect x="34" y="39" width="28" height="6" fill="#E879F9" />
          <path d="M38 59 L48 66 L58 59" stroke="#C084FC" strokeWidth="1.8" />
        </g>
      )}
      {variant === 'golem' && (
        <g>
          <rect x="24" y="22" width="48" height="52" rx="6" fill="#2C2523" stroke="#D97706" strokeWidth="2" />
          <rect x="34" y="37" width="28" height="9" rx="2" fill="#0E1525" />
          <circle cx="42" cy="41.5" r="2.8" fill="#F59E0B" />
          <circle cx="54" cy="41.5" r="2.8" fill="#F59E0B" />
          <path d="M30 60 H66" stroke="#B45309" strokeWidth="2.4" />
        </g>
      )}
      {variant === 'wraith' && (
        <g>
          <path d="M48 14 C65 14 74 29 74 52 L65 80 L56 69 L48 82 L40 69 L31 80 L22 52 C22 29 31 14 48 14 Z" fill="#1E1B3A" stroke="#818CF8" strokeWidth="1.8" />
          <circle cx="40" cy="42" r="3.2" fill="#C7D2FE" />
          <circle cx="56" cy="42" r="3.2" fill="#C7D2FE" />
        </g>
      )}
      {(variant === 'lancer' || variant === 'knight') && (
        <g>
          <path d="M48 12 L74 30 V62 L48 84 L22 62 V30 Z" fill="#1B283C" stroke="#60A5FA" strokeWidth="2" />
          <path d="M35 42 H61 M48 24 V68" stroke="#93C5FD" strokeWidth="2.2" />
        </g>
      )}
      {variant === 'owl' && (
        <g>
          <path d="M22 28 L38 39 H58 L74 28 L67 74 L48 84 L29 74 Z" fill="#222536" stroke="#E2C275" strokeWidth="1.8" />
          <circle cx="38" cy="49" r="5.5" stroke="#FDE047" strokeWidth="2" />
          <circle cx="58" cy="49" r="5.5" stroke="#FDE047" strokeWidth="2" />
          <polygon points="48,54 52,63 48,68 44,63" fill="#E2C275" />
        </g>
      )}
      {(variant === 'boss1' || variant === 'boss2' || variant === 'boss3') && (
        <g>
          <polygon points="48,8 60,25 80,21 73,44 84,63 63,73 48,88 33,73 12,63 23,44 16,21 36,25" fill="#2A1624" stroke="#E2C275" strokeWidth="2.2" />
          <polygon points="48,25 63,48 48,71 33,48" fill="#0E1525" stroke="#F59E0B" strokeWidth="1.6" />
          <circle cx="48" cy="48" r="8" fill={variant === 'boss2' ? '#38BDF8' : variant === 'boss3' ? '#FDE047' : '#EF4444'} />
        </g>
      )}

      {/* === WORLD 2–4 ADDITIONAL PORTRAIT VARIANTS (COMPLETE v8.0 COVERAGE) === */}
      {variant === 'aurelia_knight' && (
        <g>
          <path d="M22 24 H74 V60 C74 74 61 82 48 86 C35 82 22 74 22 60 Z" fill="#154C63" stroke="#E2C275" strokeWidth="2" />
          <path d="M62 22 L72 14 M68 28 L78 24" stroke="#FB7185" strokeWidth="3" strokeLinecap="round" />
          <rect x="34" y="40" width="28" height="7" rx="2" fill="#082F49" />
          <circle cx="42" cy="43.5" r="2.4" fill="#67E8F9" />
          <circle cx="54" cy="43.5" r="2.4" fill="#67E8F9" />
        </g>
      )}
      {variant === 'aurelia_lancer' && (
        <g>
          <path d="M48 12 L74 34 V64 L48 84 L22 64 V34 Z" fill="#0E5A70" stroke="#38BDF8" strokeWidth="2" />
          <path d="M48 12 C62 8 72 18 70 30 L52 28 Z" fill="#67E8F9" />
          <line x1="20" y1="78" x2="78" y2="20" stroke="#E2C275" strokeWidth="2.6" />
          <polygon points="78,16 82,26 70,22" fill="#67E8F9" />
        </g>
      )}
      {variant === 'aurelia_siren' && (
        <g>
          <path d="M18 82 C22 54 34 44 48 44 C62 44 74 54 78 82 Z" fill="#0E7490" stroke="#67E8F9" strokeWidth="1.6" />
          <circle cx="48" cy="36" r="16" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.6" />
          <path d="M30 24 L42 28 L48 14 L54 28 L66 24" stroke="#E2C275" strokeWidth="2.2" fill="none" />
          <circle cx="43" cy="36" r="2.4" fill="#0C4A6E" />
          <circle cx="53" cy="36" r="2.4" fill="#0C4A6E" />
          <path d="M42 64 C42 56 54 56 54 64 L57 74 H39 Z" fill="#E2C275" />
        </g>
      )}
      {variant === 'boss_aurelia' && (
        <g>
          <path d="M14 78 C18 46 30 24 48 14 C66 24 78 46 82 78 L64 70 L48 86 L32 70 Z" fill="#123A4F" stroke="#5EEAD4" strokeWidth="2.2" />
          <path d="M30 26 L22 10 L38 22 L48 8 L58 22 L74 10 L66 26 Z" fill="#F0B67F" />
          <circle cx="40" cy="44" r="3.6" fill="#5EEAD4" />
          <circle cx="56" cy="44" r="3.6" fill="#5EEAD4" />
          <path d="M38 62 H58 M48 52 V74" stroke="#E2C275" strokeWidth="2.2" />
        </g>
      )}
      {variant === 'cinder_golem' && (
        <g>
          <polygon points="22,20 74,20 82,56 66,82 30,82 14,56" fill="#3B1E1A" stroke="#F97316" strokeWidth="2.2" />
          <polygon points="48,34 60,50 48,66 36,50" fill="#EA580C" stroke="#FDE047" strokeWidth="1.5" />
          <circle cx="40" cy="32" r="2.6" fill="#FDE047" />
          <circle cx="56" cy="32" r="2.6" fill="#FDE047" />
        </g>
      )}
      {variant === 'cinder_hound' && (
        <g>
          <path d="M18 72 L28 28 L42 42 L54 42 L68 28 L78 72 L48 84 Z" fill="#6E261A" stroke="#FB923C" strokeWidth="2" />
          <path d="M32 30 L40 16 L48 28 L56 16 L64 30" stroke="#F97316" strokeWidth="2.4" fill="none" />
          <polygon points="34,50 43,53 38,58" fill="#FDE047" />
          <polygon points="62,50 53,53 58,58" fill="#FDE047" />
        </g>
      )}
      {variant === 'cinder_priest' && (
        <g>
          <path d="M26 84 L34 34 L48 10 L62 34 L70 84 Z" fill="#5A1812" stroke="#EAB354" strokeWidth="2" />
          <polygon points="48,18 55,34 48,42 41,34" fill="#FDE047" />
          <circle cx="42" cy="52" r="2.6" fill="#FB923C" />
          <circle cx="54" cy="52" r="2.6" fill="#FB923C" />
        </g>
      )}
      {variant === 'boss_cinderveil' && (
        <g>
          <path d="M22 30 L10 10 L28 38 M74 30 L86 10 L68 38" stroke="#F97316" strokeWidth="3" strokeLinecap="round" />
          <polygon points="20,30 76,30 82,64 64,86 32,86 14,64" fill="#2C1D1A" stroke="#F97316" strokeWidth="2.2" />
          <polygon points="48,46 60,60 48,74 36,60" fill="#FDE047" stroke="#EA580C" strokeWidth="1.6" />
          <ellipse cx="40" cy="40" rx="4" ry="2.4" fill="#FDE047" />
          <ellipse cx="56" cy="40" rx="4" ry="2.4" fill="#FDE047" />
        </g>
      )}
      {variant === 'sylvan_stag' && (
        <g>
          <path d="M36 32 L20 12 M26 22 L14 22 M60 32 L76 12 M70 22 L82 22" stroke="#6EE7B7" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M26 42 L48 28 L70 42 L62 74 L48 84 L34 74 Z" fill="#1B5E42" stroke="#6EE7B7" strokeWidth="2" />
          <circle cx="41" cy="52" r="3" fill="#FEF08A" />
          <circle cx="55" cy="52" r="3" fill="#FEF08A" />
        </g>
      )}
      {variant === 'sylvan_treant' && (
        <g>
          <path d="M22 24 L36 14 L48 20 L60 14 L74 24 L78 78 L18 78 Z" fill="#2D4A31" stroke="#6EE7B7" strokeWidth="2.2" />
          <circle cx="38" cy="44" r="3.4" fill="#A7F3D0" />
          <circle cx="58" cy="44" r="3.4" fill="#A7F3D0" />
          <polygon points="48,54 56,64 48,74 40,64" fill="#34D399" />
        </g>
      )}
      {variant === 'sylvan_weaver' && (
        <g>
          <polygon points="48,10 80,48 48,86 16,48" fill="none" stroke="#6EE7B7" strokeWidth="2" strokeDasharray="5 3" />
          <path d="M30 82 L36 36 C36 24 60 24 60 36 L66 82 Z" fill="#134E3A" stroke="#E2C275" strokeWidth="1.8" />
          <circle cx="43" cy="40" r="2.5" fill="#A7F3D0" />
          <circle cx="53" cy="40" r="2.5" fill="#A7F3D0" />
          <polygon points="48,52 56,64 48,74 40,64" fill="#34D399" />
        </g>
      )}
      {variant === 'boss_sylvanglass' && (
        <g>
          <path d="M38 30 L16 8 M26 18 L26 6 M58 30 L80 8 M70 18 L70 6" stroke="#E2C275" strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="48,6 56,18 48,28 40,18" fill="#6EE7B7" />
          <path d="M26 38 L48 28 L70 38 L66 82 L30 82 Z" fill="#174232" stroke="#6EE7B7" strokeWidth="2" />
          <polygon points="48,46 60,64 48,80 36,64" fill="#34D399" />
          <circle cx="41" cy="42" r="3.2" fill="#FDE047" />
          <circle cx="55" cy="42" r="3.2" fill="#FDE047" />
        </g>
      )}

      <rect x="2" y="2" width="92" height="92" rx="5" stroke={accent} strokeWidth={isBoss ? '2.2' : '1.4'} opacity="0.72" />
    </svg>
  );
};

/** Distressed-ink Rubber Visa Stamp Vector (with Black-Wax Redacted Classified State for locked Hidden Stamps) */
export const VisaStampSvg: React.FC<{
  stamp: VisaStampDef;
  unlocked: boolean;
  date?: string;
}> = ({ stamp, unlocked, date }) => {
  const colorMap = {
    crimson: '#991B1B',
    indigo: '#312E81',
    emerald: '#065F46',
    gold: '#92400E',
  };
  const isRedactedHidden = Boolean(stamp.hidden && !unlocked);
  const ink = unlocked ? colorMap[stamp.inkColor] : '#9A9080';

  if (isRedactedHidden) {
    return (
      <div className="relative flex items-center justify-center">
        <svg viewBox="0 0 140 112" fill="none" className="w-full max-w-[132px] h-auto" aria-hidden="true">
          <rect x="8" y="14" width="124" height="84" rx="6" fill="#1E1916" stroke="#C8A24A" strokeWidth="1.8" strokeDasharray="6 3" />
          <rect x="14" y="20" width="112" height="72" rx="3" fill="#2A221D" stroke="#6B5A45" strokeWidth="0.9" />
          {/* Black-Wax Seal Center */}
          <circle cx="70" cy="54" r="20" fill="#120E0D" stroke="#C8A24A" strokeWidth="1.8" />
          <circle cx="70" cy="54" r="15" stroke="#9A7228" strokeWidth="0.9" strokeDasharray="3 2" />
          <text x="70" y="59" textAnchor="middle" fill="#E2C275" fontSize="14" fontFamily="JetBrains Mono, monospace" fontWeight="900">
            ?
          </text>
          <text x="70" y="31" textAnchor="middle" fill="#C8A24A" fontSize="7" fontFamily="JetBrains Mono, monospace" fontWeight="800" letterSpacing="1.6">
            CLASSIFIED · ???
          </text>
          <text x="70" y="85" textAnchor="middle" fill="#B8A582" fontSize="6.6" fontFamily="JetBrains Mono, monospace" fontWeight="700" letterSpacing="1.1">
            REDACTED ARCHIVE
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div
      style={{ transform: `rotate(${unlocked ? stamp.rotation : 0}deg)` }}
      className={`relative flex items-center justify-center transition-transform duration-200 ${
        unlocked ? 'opacity-95' : 'opacity-45'
      }`}
    >
      <svg viewBox="0 0 140 112" fill="none" className="w-full max-w-[132px] h-auto" aria-hidden="true">
        {stamp.shape === 'circle' && (
          <>
            <circle cx="70" cy="56" r="48" stroke={ink} strokeWidth={unlocked ? '3' : '1.4'} strokeDasharray={unlocked ? '18 2 9 1' : '4 4'} />
            <circle cx="70" cy="56" r="41" stroke={ink} strokeWidth="1.1" />
          </>
        )}
        {stamp.shape === 'rectangle' && (
          <>
            <rect x="10" y="16" width="120" height="80" rx="6" stroke={ink} strokeWidth={unlocked ? '3' : '1.4'} strokeDasharray={unlocked ? '24 2 14 1' : '4 4'} />
            <rect x="16" y="22" width="108" height="68" rx="3" stroke={ink} strokeWidth="1" />
          </>
        )}
        {stamp.shape === 'octagon' && (
          <>
            <polygon
              points="42,10 98,10 128,38 128,74 98,102 42,102 12,74 12,38"
              stroke={ink}
              strokeWidth={unlocked ? '3' : '1.4'}
              strokeDasharray={unlocked ? '16 2 12 1' : '4 4'}
            />
            <polygon points="45,16 95,16 121,41 121,71 95,96 45,96 19,71 19,41" stroke={ink} strokeWidth="1" />
          </>
        )}
        {stamp.shape === 'shield' && (
          <>
            <path
              d="M70 8L120 22V58C120 80 98 97 70 105C42 97 20 80 20 58V22L70 8Z"
              stroke={ink}
              strokeWidth={unlocked ? '3' : '1.4'}
              strokeDasharray={unlocked ? '20 2 10 1' : '4 4'}
            />
            <path d="M70 15L113 27V57C113 76 94 90 70 97C46 90 27 76 27 57V27L70 15Z" stroke={ink} strokeWidth="1" />
          </>
        )}

        <text x="70" y="40" textAnchor="middle" fill={ink} fontSize="7.6" fontFamily="JetBrains Mono, monospace" fontWeight="700" letterSpacing="1.1">
          {stamp.wardCode}
        </text>
        <text x="70" y="57" textAnchor="middle" fill={ink} fontSize="8.2" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="800" letterSpacing="0.2">
          {stamp.title}
        </text>
        <line x1="38" y1="66" x2="102" y2="66" stroke={ink} strokeWidth="0.9" opacity="0.7" />
        <text x="70" y="79" textAnchor="middle" fill={ink} fontSize="7.3" fontFamily="JetBrains Mono, monospace" fontWeight="600">
          {unlocked ? date ?? 'VERIFIED' : 'UNSTAMPED'}
        </text>
      </svg>
    </div>
  );
};

/** Code-authored Elemental SVG icon */
export const ElementIcon: React.FC<{ element: ElementType; className?: string }> = ({
  element,
  className = 'w-4 h-4',
}) => {
  if (element === 'Cinder') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M12 2.5C12 2.5 18 7.5 18 13.5C18 17.5 15.3 21 12 21C8.7 21 6 17.5 6 13.5C6 10.6 7.6 8.3 9.2 6.8C9 9 10.2 10.2 11.4 10.5C10.9 7.8 12 2.5 12 2.5Z" fill="#EA580C" stroke="#7C2D12" strokeWidth="1.5" />
        <path d="M12 13C13.6 14.5 14 16 14 17.2C14 18.7 13.1 19.6 12 19.6C10.9 19.6 10 18.7 10 17.2C10 15.8 10.9 14.4 12 13Z" fill="#FDE68A" />
      </svg>
    );
  }
  if (element === 'Frost') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M12 3V21M3 12H21M5.6 5.6L18.4 18.4M18.4 5.6L5.6 18.4" stroke="#2563EB" strokeWidth="1.8" strokeLinecap="round" />
        <polygon points="12,7 17,12 12,17 7,12" fill="#BAE6FD" stroke="#1D4ED8" strokeWidth="1.5" />
      </svg>
    );
  }
  if (element === 'Verdant') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M19.5 4.5C12.5 4.5 6.5 8.2 5.2 15.6C5 16.9 5.5 18.3 6.5 19.2C7.4 18.5 8.8 18.8 10.1 18.6C16.2 17.6 19.5 11.8 19.5 4.5Z"
          fill="#10B981"
          stroke="#065F46"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M6 19C9.5 14.8 13.5 10.8 18 6.5" stroke="#D1FAE5" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.6" />
      <path d="M12 7V12L15.5 14.5" stroke="#92400E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="1.5" fill="#92400E" />
    </svg>
  );
};

/** Weakness Icon (Cinder / Frost / Chrono / Displacement) */
export const WeaknessIcon: React.FC<{ weakness: WeaknessType; className?: string }> = ({
  weakness,
  className = 'w-3.5 h-3.5',
}) => {
  if (weakness === 'Displacement') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M4 12H20M4 12L8.5 7.5M4 12L8.5 16.5M20 12L15.5 7.5M20 12L15.5 16.5" stroke="#E2C275" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return <ElementIcon element={weakness} className={className} />;
};

/** Tactile Brass 6-Sided Transit Fate Die Face */
export const FateDieFaceSvg: React.FC<{ value: number; className?: string }> = ({
  value,
  className = 'w-8 h-8',
}) => {
  const dieGradId = `brassDieGrad-${useId().replace(/:/g, '')}`;
  const v = Math.max(1, Math.min(6, Math.round(value)));
  const pips: Record<number, [number, number][]> = {
    1: [[16, 16]],
    2: [[10, 10], [22, 22]],
    3: [[10, 10], [16, 16], [22, 22]],
    4: [[10, 10], [22, 10], [10, 22], [22, 22]],
    5: [[10, 10], [22, 10], [16, 16], [10, 22], [22, 22]],
    6: [[10, 9], [22, 9], [10, 16], [22, 16], [10, 23], [22, 23]],
  };
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="6" fill={`url(#${dieGradId})`} stroke="#FDE68A" strokeWidth="1.5" />
      <rect x="5" y="5" width="22" height="22" rx="4" stroke="#78350F" strokeWidth="0.9" opacity="0.5" />
      {pips[v].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="2.3" fill={v === 6 ? '#991B1B' : '#0E1525'} />
      ))}
      <defs>
        <linearGradient id={dieGradId} x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F5DE9B" />
          <stop offset="0.55" stopColor="#D4AF5A" />
          <stop offset="1" stopColor="#9A7228" />
        </linearGradient>
      </defs>
    </svg>
  );
};

/** Code-authored Enemy Intent SVG icon */
export const IntentIcon: React.FC<{
  type: 'attack' | 'heavy' | 'shield' | 'debuff';
  className?: string;
}> = ({ type, className = 'w-4 h-4' }) => {
  if (type === 'attack') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M5 19L19 5M19 5H12M19 5V12" stroke="#F87171" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (type === 'heavy') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M12 3L20 12L12 21L4 12L12 3Z" fill="#EF4444" stroke="#FCA5A5" strokeWidth="1.5" />
        <path d="M12 8V13M12 16H12.01" stroke="#FFF" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'shield') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M12 3L19 6V12C19 16.5 15.8 19.9 12 21C8.2 19.9 5 16.5 5 12V6L12 3Z" fill="#3B82F6" stroke="#BFDBFE" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8" stroke="#C084FC" strokeWidth="1.8" />
      <path d="M8.5 12H15.5M12 8.5V15.5" stroke="#E9D5FF" strokeWidth="1.8" strokeLinecap="round" transform="rotate(45 12 12)" />
    </svg>
  );
};
