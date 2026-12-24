import React from 'react';
import { EnemySkillDef, ItemRarity } from '../game/types';

export const ITEM_RARITY_STYLES: Record<
  ItemRarity,
  {
    frameBorder: string;
    frameBg: string;
    badgeBg: string;
    badgeText: string;
    accentHex: string;
  }
> = {
  Standard: {
    frameBorder: 'border-[#B45309]/40',
    frameBg: 'bg-gradient-to-b from-[#FAF5EA] to-[#EFE6D4]',
    badgeBg: 'bg-[#B45309]/12',
    badgeText: 'text-[#92400E]',
    accentHex: '#B45309',
  },
  Rare: {
    frameBorder: 'border-[#2563EB]/45',
    frameBg: 'bg-gradient-to-b from-[#F4F7FC] to-[#E6EEF9]',
    badgeBg: 'bg-[#2563EB]/12',
    badgeText: 'text-[#1D4ED8]',
    accentHex: '#2563EB',
  },
  Embassy: {
    frameBorder: 'border-[#D97706]/60',
    frameBg: 'bg-gradient-to-b from-[#FEF9EC] to-[#F6E8C8]',
    badgeBg: 'bg-[#D97706]/15',
    badgeText: 'text-[#B45309]',
    accentHex: '#D97706',
  },
  Contraband: {
    frameBorder: 'border-[#9F1239]/55',
    frameBg: 'bg-gradient-to-b from-[#FDF2F5] to-[#F4DEE4]',
    badgeBg: 'bg-[#9F1239]/14',
    badgeText: 'text-[#9F1239]',
    accentHex: '#9F1239',
  },
};

export const ItemArtSvg: React.FC<{
  artId: string;
  rarity?: ItemRarity;
  size?: number;
  className?: string;
}> = ({ artId, rarity = 'Standard', size = 48, className = '' }) => {
  const accent = ITEM_RARITY_STYLES[rarity].accentHex;

  const renderGlyph = () => {
    switch (artId) {
      // === CLASSIC WARD SEALS ===
      case 'seal-wax':
        return (
          <g>
            <circle cx="32" cy="34" r="17" fill="#991B1B" />
            <circle cx="32" cy="34" r="13" fill="#DC2626" stroke="#FCD34D" strokeWidth="1.4" />
            <path d="M32 23 C37 29 37 35 32 42 C27 35 27 29 32 23 Z" fill="#FDE68A" />
            <circle cx="44" cy="46" r="4" fill="#991B1B" />
          </g>
        );
      case 'seal-astrolabe':
        return (
          <g>
            <circle cx="32" cy="32" r="19" fill="none" stroke="#1E3A8A" strokeWidth="2.5" />
            <circle cx="32" cy="32" r="14" fill="none" stroke="#D97706" strokeWidth="1.6" strokeDasharray="3 2" />
            <ellipse cx="32" cy="32" rx="18" ry="8" fill="none" stroke="#3B82F6" strokeWidth="1.5" transform="rotate(-25 32 32)" />
            <circle cx="32" cy="32" r="4.5" fill="#E2C275" stroke="#0E1525" strokeWidth="1.5" />
          </g>
        );
      case 'seal-prism':
        return (
          <g>
            <polygon points="32,10 50,32 32,54 14,32" fill="#0EA5E9" fillOpacity="0.22" stroke="#0284C7" strokeWidth="2" />
            <polygon points="32,10 50,32 32,32" fill="#38BDF8" fillOpacity="0.55" />
            <polygon points="32,54 14,32 32,32" fill="#F97316" fillOpacity="0.45" />
            <circle cx="32" cy="32" r="4" fill="#FEF08A" />
          </g>
        );
      case 'seal-folio':
        return (
          <g>
            <rect x="16" y="12" width="32" height="40" rx="3" fill="#1E293B" stroke="#E2C275" strokeWidth="2" />
            <rect x="16" y="12" width="6" height="40" fill="#0F172A" />
            <path d="M26 22 H42 M26 28 H40 M26 34 H38" stroke="#E2C275" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="34" cy="43" r="4" fill="#D97706" />
          </g>
        );
      case 'seal-quill':
        return (
          <g>
            <path d="M48 12 C34 15 24 25 18 48 L24 44 C36 38 45 27 48 12 Z" fill="#D97706" stroke="#78350F" strokeWidth="1.6" />
            <line x1="48" y1="12" x2="15" y2="52" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'seal-watermark':
        return (
          <g>
            <rect x="14" y="14" width="36" height="36" rx="4" fill="#ECFDF5" stroke="#059669" strokeWidth="2" />
            <path d="M32 21 C32 21 42 29 42 36 A10 10 0 0 1 22 36 C22 29 32 21 32 21 Z" fill="#10B981" />
            <path d="M28 36 H36 M32 32 V40" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        );
      case 'seal-tincture':
        return (
          <g>
            <rect x="27" y="12" width="10" height="7" rx="1.5" fill="#92400E" />
            <path d="M26 19 H38 L46 38 A10 10 0 0 1 36 52 H28 A10 10 0 0 1 18 38 Z" fill="#047857" stroke="#E2C275" strokeWidth="1.8" />
            <path d="M22 38 H42 A8 8 0 0 1 35 49 H29 A8 8 0 0 1 22 38 Z" fill="#34D399" />
          </g>
        );
      case 'seal-ribbon':
        return (
          <g>
            <path d="M16 20 C24 12 40 12 48 20 C42 32 22 32 16 44 C24 52 40 52 48 44" fill="none" stroke="#2563EB" strokeWidth="5" strokeLinecap="round" />
            <circle cx="32" cy="32" r="6" fill="#0E1525" stroke="#E2C275" strokeWidth="2" />
          </g>
        );
      case 'seal-weights':
        return (
          <g>
            <line x1="16" y1="22" x2="48" y2="22" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="32" y1="14" x2="32" y2="48" stroke="#92400E" strokeWidth="2.5" />
            <path d="M22 48 H42" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
            <path d="M18 22 L13 36 H25 Z" fill="#D97706" stroke="#92400E" strokeWidth="1.5" />
            <path d="M46 22 L39 36 H51 Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
          </g>
        );
      case 'seal-spool':
        return (
          <g>
            <rect x="20" y="14" width="24" height="6" rx="2" fill="#B45309" />
            <rect x="20" y="44" width="24" height="6" rx="2" fill="#B45309" />
            <rect x="23" y="20" width="18" height="24" fill="#059669" />
            <path d="M23 25 H41 M23 32 H41 M23 39 H41" stroke="#A7F3D0" strokeWidth="1.4" />
          </g>
        );
      case 'seal-foil':
        return (
          <g>
            <polygon points="32,8 39,24 56,26 43,37 47,54 32,45 17,54 21,37 8,26 25,24" fill="#F59E0B" stroke="#78350F" strokeWidth="1.8" />
            <polygon points="32,16 36,26 46,27 38,34 40,44 32,39 24,44 26,34 18,27 28,26" fill="#FEF08A" />
          </g>
        );
      case 'seal-capacitor':
        return (
          <g>
            <circle cx="32" cy="32" r="18" fill="#0E1525" stroke="#E2C275" strokeWidth="2" />
            <path d="M22 22 C28 16 36 16 42 22" fill="none" stroke="#F97316" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M22 42 C28 48 36 48 42 42" fill="none" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
            <polygon points="34,20 25,33 32,33 29,44 39,30 32,30" fill="#FDE047" />
          </g>
        );
      case 'seal-buckler':
        return (
          <g>
            <path d="M32 10 L50 18 V34 C50 44 41 51 32 54 C23 51 14 44 14 34 V18 Z" fill="#1E3A8A" stroke="#E2C275" strokeWidth="2.2" />
            <path d="M32 18 V46 M21 29 H43" stroke="#E2C275" strokeWidth="1.8" />
          </g>
        );
      case 'seal-kiln-core':
        return (
          <g>
            <polygon points="32,10 51,21 51,43 32,54 13,43 13,21" fill="#4C0519" stroke="#FB7185" strokeWidth="2" />
            <circle cx="32" cy="32" r="11" fill="#E11D48" />
            <circle cx="32" cy="32" r="6" fill="#FDE047" />
          </g>
        );

      // === 14 NEW v4.0 WORLD SEALS & CHARTERS ===
      case 'seal-pearl':
        return (
          <g>
            <path d="M14 40 C16 22 48 22 50 40 C44 50 20 50 14 40 Z" fill="#155E75" stroke="#E2C275" strokeWidth="1.8" />
            <circle cx="32" cy="32" r="10" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1.6" />
            <circle cx="29" cy="29" r="3" fill="#FFFFFF" />
          </g>
        );
      case 'seal-dragon-astrolabe':
        return (
          <g>
            <circle cx="32" cy="32" r="18" fill="#450A0A" stroke="#F59E0B" strokeWidth="2.2" />
            <path d="M18 32 Q32 14 46 32 Q32 50 18 32 Z" fill="none" stroke="#FDE047" strokeWidth="1.6" />
            <polygon points="32,18 37,32 32,46 27,32" fill="#F97316" />
          </g>
        );
      case 'seal-moonwood-prism':
        return (
          <g>
            <polygon points="32,10 49,32 32,54 15,32" fill="#065F46" stroke="#6EE7B7" strokeWidth="2" />
            <path d="M32 20 A8 8 0 1 0 38 34 A6 6 0 1 1 32 20 Z" fill="#FEF3C7" />
          </g>
        );
      case 'seal-pocketwatch':
        return (
          <g>
            <circle cx="32" cy="35" r="17" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.6" />
            <rect x="28" y="12" width="8" height="6" rx="2" fill="#C8A24A" />
            <path d="M32 24 V35 L40 39" stroke="#1A2130" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        );
      case 'seal-gauntlets':
        return (
          <g>
            <path d="M20 48 L22 24 L32 16 L44 24 L42 48 Z" fill="#475569" stroke="#E2C275" strokeWidth="2" />
            <path d="M22 32 H44 M22 40 H43" stroke="#E2C275" strokeWidth="1.8" />
          </g>
        );
      case 'seal-chalice':
        return (
          <g>
            <path d="M19 16 H45 L40 34 C38 39 26 39 24 34 Z" fill="#D97706" stroke="#78350F" strokeWidth="1.8" />
            <line x1="32" y1="38" x2="32" y2="50" stroke="#92400E" strokeWidth="3.2" />
            <path d="M22 50 H42" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
            <path d="M24 20 H40" stroke="#FDE047" strokeWidth="2" />
          </g>
        );
      case 'seal-compass':
        return (
          <g>
            <circle cx="32" cy="32" r="19" fill="#1E293B" stroke="#E2C275" strokeWidth="2.2" />
            <polygon points="32,15 37,32 32,49 27,32" fill="#EF4444" />
            <polygon points="32,32 37,32 32,49 27,32" fill="#E2E8F0" />
            <circle cx="32" cy="32" r="3" fill="#E2C275" />
          </g>
        );
      case 'seal-bell':
        return (
          <g>
            <path d="M32 14 C22 14 20 26 17 42 H47 C44 26 42 14 32 14 Z" fill="#0E7490" stroke="#E2C275" strokeWidth="2" />
            <circle cx="32" cy="46" r="4" fill="#FDE047" />
          </g>
        );
      case 'seal-buckle':
        return (
          <g>
            <rect x="14" y="18" width="36" height="28" rx="4" fill="none" stroke="#C8A24A" strokeWidth="4.5" />
            <line x1="32" y1="18" x2="32" y2="46" stroke="#78350F" strokeWidth="3" />
            <line x1="32" y1="32" x2="48" y2="32" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      case 'seal-lantern':
        return (
          <g>
            <path d="M26 14 H38 M32 10 V14" stroke="#C8A24A" strokeWidth="2" />
            <rect x="20" y="18" width="24" height="30" rx="4" fill="#064E3B" stroke="#E2C275" strokeWidth="2" />
            <circle cx="32" cy="33" r="7" fill="#34D399" />
            <circle cx="32" cy="33" r="3.5" fill="#FEF08A" />
          </g>
        );
      case 'seal-scale':
        return (
          <g>
            <path d="M32 12 C44 20 48 34 32 52 C16 34 20 20 32 12 Z" fill="#991B1B" stroke="#F59E0B" strokeWidth="2" />
            <path d="M32 16 V48 M24 28 L32 34 L40 28" stroke="#FDE68A" strokeWidth="1.6" />
          </g>
        );
      case 'seal-mirror':
        return (
          <g>
            <ellipse cx="32" cy="28" rx="14" ry="17" fill="#BAE6FD" stroke="#C8A24A" strokeWidth="2.6" />
            <line x1="32" y1="45" x2="32" y2="56" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M24 22 L34 32" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'seal-monocle':
        return (
          <g>
            <circle cx="30" cy="30" r="15" fill="rgba(56,189,248,0.22)" stroke="#E2C275" strokeWidth="2.8" />
            <path d="M44 36 C48 44 46 52 52 55" stroke="#C8A24A" strokeWidth="1.8" strokeDasharray="2 2" fill="none" />
          </g>
        );
      case 'seal-anchor':
        return (
          <g>
            <circle cx="32" cy="16" r="4" stroke="#38BDF8" strokeWidth="2.2" fill="none" />
            <line x1="32" y1="20" x2="32" y2="50" stroke="#E2C275" strokeWidth="3" />
            <line x1="22" y1="28" x2="42" y2="28" stroke="#E2C275" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M16 40 C18 52 46 52 48 40" stroke="#38BDF8" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        );

      // === TACTICAL CONSUMABLES (CLASSIC + 5 NEW v4.0) ===
      case 'cons-aether':
        return (
          <g>
            <rect x="27" y="10" width="10" height="6" rx="1" fill="#E2C275" />
            <path d="M25 16 H39 L44 44 A6 6 0 0 1 38 52 H26 A6 6 0 0 1 20 44 Z" fill="#1E3A8A" stroke="#93C5FD" strokeWidth="1.8" />
            <polygon points="32,23 36,32 32,41 28,32" fill="#FEF08A" />
          </g>
        );
      case 'cons-cryo':
        return (
          <g>
            <rect x="27" y="10" width="10" height="6" rx="1.5" fill="#475569" />
            <circle cx="32" cy="35" r="17" fill="#0369A1" stroke="#BAE6FD" strokeWidth="2" />
            <path d="M32 22 V48 M21 29 L43 41 M43 29 L21 41" stroke="#E0F2FE" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        );
      case 'cons-cinder':
        return (
          <g>
            <path d="M28 12 H36 L38 20 L47 36 A11 11 0 0 1 37 52 H27 A11 11 0 0 1 17 36 L26 20 Z" fill="#7C2D12" stroke="#FDBA74" strokeWidth="1.8" />
            <path d="M32 26 C38 33 39 42 32 47 C25 42 26 33 32 26 Z" fill="#F97316" />
          </g>
        );
      case 'cons-salts':
        return (
          <g>
            <polygon points="24,14 40,14 46,28 42,50 22,50 18,28" fill="#FEF9C3" stroke="#D97706" strokeWidth="2" />
            <path d="M27 40 H37 M32 35 V45" stroke="#059669" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        );
      case 'cons-salve':
        return (
          <g>
            <rect x="16" y="24" width="32" height="24" rx="5" fill="#0F766E" stroke="#E2C275" strokeWidth="2" />
            <rect x="20" y="16" width="24" height="8" rx="2" fill="#D97706" />
            <path d="M32 29 L40 33 V39 C40 43 36 45 32 46 C28 45 24 43 24 39 V33 Z" fill="#5EEAD4" />
          </g>
        );
      case 'cons-ampoule':
        return (
          <g>
            <path d="M24 12 H40 L34 32 L40 52 H24 L30 32 Z" fill="#1E1B4B" stroke="#E2C275" strokeWidth="2" />
            <polygon points="27,16 37,16 32,28" fill="#FDE047" />
            <polygon points="27,48 37,48 32,37" fill="#60A5FA" />
          </g>
        );
      case 'cons-bomb':
        return (
          <g>
            <circle cx="32" cy="36" r="16" fill="#1E293B" stroke="#F59E0B" strokeWidth="2" />
            <path d="M32 20 C34 12 42 10 46 14" stroke="#FDE047" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M22 36 H42 M22 36 L27 31 M42 36 L37 31" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        );
      case 'cons-incense':
        return (
          <g>
            <path d="M18 40 H46 L42 52 H22 Z" fill="#0F766E" stroke="#E2C275" strokeWidth="2" />
            <path d="M26 36 C24 28 30 24 28 16 M34 36 C36 28 32 22 36 14 M40 36 C42 30 38 24 42 18" stroke="#5EEAD4" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>
        );
      case 'cons-die':
        return (
          <g>
            <rect x="14" y="14" width="36" height="36" rx="7" fill="#F5EFE2" stroke="#C8A24A" strokeWidth="2.5" />
            <circle cx="24" cy="23" r="2.8" fill="#991B1B" />
            <circle cx="40" cy="23" r="2.8" fill="#991B1B" />
            <circle cx="24" cy="32" r="2.8" fill="#991B1B" />
            <circle cx="40" cy="32" r="2.8" fill="#991B1B" />
            <circle cx="24" cy="41" r="2.8" fill="#991B1B" />
            <circle cx="40" cy="41" r="2.8" fill="#991B1B" />
          </g>
        );
      case 'cons-shatter':
        return (
          <g>
            <polygon points="32,12 48,26 42,50 22,50 16,26" fill="#78350F" stroke="#FDE047" strokeWidth="2" />
            <path d="M24 22 L36 34 L28 46" stroke="#FEF08A" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          </g>
        );
      case 'cons-phoenix':
        return (
          <g>
            <circle cx="32" cy="34" r="17" fill="#991B1B" stroke="#FDE047" strokeWidth="2.2" />
            <path d="M18 32 C24 22 30 26 32 18 C34 26 40 22 46 32 C40 38 36 36 32 46 C28 36 24 38 18 32 Z" fill="#FDE047" />
          </g>
        );

      // === TRAIT EMBLEMS (COMMON -> LEGENDARY DISTINCT GLYPHS) ===
      default: {
        const isLegendary =
          artId.includes('sovereign') ||
          artId.includes('zero-crown') ||
          artId.includes('loaded-fate') ||
          artId.includes('immortal');
        const isFire = artId.includes('pyro') || artId.includes('cinder') || artId.includes('kindle') || artId.includes('conductor');
        const isFrost = artId.includes('frost') || artId.includes('aegis') || artId.includes('tide') || artId.includes('iron');
        const isHeal = artId.includes('medic') || artId.includes('apoth') || artId.includes('overheal') || artId.includes('spine');
        const fill = isLegendary ? '#D97706' : isFire ? '#EA580C' : isFrost ? '#0284C7' : isHeal ? '#059669' : '#92400E';
        return (
          <g>
            <polygon points="32,9 53,21 53,43 32,55 11,43 11,21" fill={fill} fillOpacity="0.18" stroke={fill} strokeWidth="2.2" />
            {isLegendary ? (
              <polygon points="32,15 37,27 50,28 40,36 43,48 32,41 21,48 24,36 14,28 27,27" fill="#FDE047" stroke="#92400E" strokeWidth="1.5" />
            ) : (
              <>
                <circle cx="32" cy="32" r="10" fill={fill} fillOpacity="0.88" />
                <polygon points="32,24 37,32 32,40 27,32" fill="#FEF9C3" />
              </>
            )}
          </g>
        );
      }
    }
  };

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="3" y="3" width="58" height="58" rx="8" fill="none" stroke={accent} strokeOpacity="0.28" strokeWidth="1.2" strokeDasharray="2 2" />
      {renderGlyph()}
    </svg>
  );
};

export const EnemySkillIconSvg: React.FC<{
  icon: EnemySkillDef['icon'];
  className?: string;
}> = ({ icon, className = 'w-4 h-4' }) => {
  switch (icon) {
    case 'slash':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M5 19 L19 5" strokeLinecap="round" />
          <path d="M13 5 H19 V11" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'heavy':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M4 20 L14 10" strokeLinecap="round" />
          <polygon points="12,4 20,12 16,16 8,8" fill="currentColor" fillOpacity="0.3" />
        </svg>
      );
    case 'aoe':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="3" fill="currentColor" />
          <path d="M12 3 V6 M12 18 V21 M3 12 H6 M18 12 H21 M5.6 5.6 L8 8 M16 16 L18.4 18.4 M18.4 5.6 L16 8 M8 16 L5.6 18.4" strokeLinecap="round" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3 L19 6 V12 C19 16.5 16 19.8 12 21 C8 19.8 5 16.5 5 12 V6 Z" fill="currentColor" fillOpacity="0.2" />
        </svg>
      );
    case 'debuff':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8 V16 M9 13 L12 16 L15 13" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'cleanse':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3 L15 9 L21 12 L15 15 L12 21 L9 15 L3 12 L9 9 Z" fill="currentColor" fillOpacity="0.25" />
        </svg>
      );
    case 'summon':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="9" cy="9" r="3.5" />
          <path d="M3 19 C3 15.8 5.7 14 9 14" strokeLinecap="round" />
          <path d="M17 11 V19 M13 15 H21" strokeLinecap="round" />
        </svg>
      );
    case 'ultimate':
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="12,2 15,9 22,9 16.5,14 18.5,21 12,17 5.5,21 7.5,14 2,9 9,9" fill="currentColor" fillOpacity="0.35" />
        </svg>
      );
  }
};
