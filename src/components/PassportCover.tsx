import React, { useEffect, useState } from 'react';
import { BookOpen, Cloud, Play, SlidersHorizontal, Sparkles, UserCheck } from 'lucide-react';
import {
  BEARER_TITLES,
  PASSPORT_COVER_MATERIALS,
  PASSPORT_ENDPAPER_PATTERNS,
  PASSPORT_TRIM_META,
} from '../game/data';
import {
  BearerProfile,
  PassportCoverTrim,
  PassportEndpaperPattern,
} from '../game/types';
import { soundFx } from '../utils/audio';
import { AuthUser } from '../utils/authClient';
import {
  BearerAvatarSvg,
  EPassportChipSvg,
  GuillochePatternSvg,
  TransitCrestSvg,
} from './ArtAssets';

export type CoverAnimPhase = 'closed' | 'opening' | 'closing';

interface PassportCoverProps {
  serialId: string;
  runsAttempted: number;
  worldsUnlocked: number;
  stampsCount: number;
  totalStamps: number;
  passportTrim?: PassportCoverTrim;
  profile?: BearerProfile;
  animPhase?: CoverAnimPhase;
  dissolveOut?: boolean;
  onOpen: () => void;
  onSkipTransition?: () => void;
  onOpenHandbook: () => void;
  onOpenSettings: () => void;
  onReplayPrologue?: () => void;
  authUser?: AuthUser | null;
  syncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  onOpenAuth?: (tab?: 'signin' | 'signup') => void;
}

export const PassportCover: React.FC<PassportCoverProps> = ({
  serialId,
  runsAttempted,
  worldsUnlocked,
  stampsCount,
  totalStamps,
  passportTrim = 'gilded_brass',
  profile,
  animPhase = 'closed',
  dissolveOut = false,
  onOpen,
  onSkipTransition,
  onOpenHandbook,
  onOpenSettings,
  onReplayPrologue,
  authUser = null,
  syncStatus = 'idle',
  onOpenAuth,
}) => {
  const [mousePos, setMousePos] = useState({ x: 50, y: 35 });
  const trim = PASSPORT_TRIM_META[passportTrim] ?? PASSPORT_TRIM_META.gilded_brass;
  const material =
    PASSPORT_COVER_MATERIALS[profile?.coverMaterial ?? 'obsidian_navy'] ??
    PASSPORT_COVER_MATERIALS.obsidian_navy;
  const endpaperKey: PassportEndpaperPattern = profile?.endpaperPattern ?? 'marbled_navy';
  const endpaper =
    PASSPORT_ENDPAPER_PATTERNS[endpaperKey] ?? PASSPORT_ENDPAPER_PATTERNS.marbled_navy;

  const isLightCover = Boolean(material.isLight);
  const foilColor = isLightCover ? '#6E4D14' : trim.accentHex;
  const borderColor = isLightCover ? '#8F6B28' : trim.borderHex;
  const primaryTextColor = isLightCover ? '#1A1410' : '#F5EFE2';
  const mutedTextColor = isLightCover ? '#4B3B28' : 'rgba(245,239,226,0.82)';
  const ctaBg = isLightCover ? '#141B2D' : foilColor;
  const ctaText = isLightCover ? '#F5EFE2' : '#0E1525';

  const callsign = profile?.callsign || 'COURIER-01';
  const titleLabel =
    BEARER_TITLES.find((t) => t.id === profile?.titleId)?.label ?? 'Licensed Courier';
  const motto = profile?.motto || 'Through every border storm, the seal holds.';
  const isAnimating = animPhase === 'opening' || animPhase === 'closing';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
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

      if (isAnimating && onSkipTransition) {
        if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onSkipTransition();
        }
        return;
      }

      if (animPhase === 'closed' && (e.key === 'Enter' || e.key === ' ')) {
        // Don't hijack if user focused a different top-bar button
        if (target && target.tagName === 'BUTTON' && target.getAttribute('data-testid') !== 'open-passport-btn') {
          return;
        }
        e.preventDefault();
        onOpen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [animPhase, isAnimating, onOpen, onSkipTransition]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePos({ x, y });
  };

  return (
    <div
      className={`min-h-screen w-full desk-surface flex flex-col items-center justify-center px-3 sm:px-4 py-12 sm:py-5 relative overflow-x-clip transition-opacity duration-[180ms] ${
        dissolveOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      onClick={() => {
        if (isAnimating && onSkipTransition) {
          onSkipTransition();
        }
      }}
    >
      {/* Top Desk Margin Utility Controls */}
      <div className="absolute top-3 right-3 sm:top-6 sm:right-6 z-20 flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
        {onOpenAuth && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              soundFx.playClick();
              if (authUser) {
                onOpenSettings();
              } else {
                onOpenAuth('signin');
              }
            }}
            data-testid="cover-auth-btn"
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[38px] rounded-lg bg-[#1A2130]/92 border border-[#C8A24A]/65 text-[#F6E6BC] hover:bg-[#232D42] font-mono-tabular text-[11px] font-bold tracking-wider transition-colors cursor-pointer"
          >
            {authUser ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-[#7DD3A8] shrink-0" />
                <span className="max-w-[140px] truncate">
                  @{authUser.username} · {syncStatus === 'syncing' ? 'Syncing' : 'Synced'}
                </span>
              </>
            ) : (
              <>
                <UserCheck className="w-3.5 h-3.5 text-[#E2C275] shrink-0" />
                <span className="uppercase">Sign In / Sign Up</span>
              </>
            )}
          </button>
        )}
        {onReplayPrologue && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              soundFx.playPageFlip();
              onReplayPrologue();
            }}
            data-testid="cover-replay-prologue-btn"
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[38px] rounded-lg bg-[#1A2130]/92 border border-[#C8A24A]/45 text-[#E2C275] hover:bg-[#232D42] font-mono-tabular text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Prologue</span>
          </button>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            soundFx.playClick();
            onOpenHandbook();
          }}
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[38px] rounded-lg bg-[#1A2130]/92 border border-[#C8A24A]/45 text-[#E2C275] hover:bg-[#232D42] font-mono-tabular text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Guide</span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            soundFx.playClick();
            onOpenSettings();
          }}
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[38px] rounded-lg bg-[#1A2130]/92 border border-[#C8A24A]/45 text-[#E2C275] hover:bg-[#232D42] font-mono-tabular text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Settings</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* SHARED 3D HINGED PASSPORT BOOK STAGE (NO overflow-hidden on preserve-3d!) */}
      {/* Desktop (>=1024px) shifts translateX(0 -> 50%) so spine centers cleanly! */}
      {/* ===================================================================== */}
      <div
        className={`relative w-full max-w-[336px] sm:max-w-[440px] xl:max-w-[465px] ${
          animPhase === 'opening'
            ? 'animate-cover-stage-open'
            : animPhase === 'closing'
            ? 'animate-cover-stage-close'
            : ''
        }`}
      >
        <div
          className="passport-3d-stage relative w-full aspect-[3/4.3]"
          data-testid="passport-cover-stage"
          data-cover-phase={animPhase}
        >
          {/* UNDERNEATH PAGE 01 ARCHIVAL SHEET (matches IdentitySpread Page 01 layout for seamless dissolve) */}
          <div
            className={`pointer-events-none absolute inset-0 z-0 rounded-r-2xl rounded-l-md archival-paper border-2 border-[#C8B998] shadow-[0_32px_90px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col justify-between p-5 sm:p-6 transition-opacity duration-150 ${
              isAnimating ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ transform: 'translateZ(-4px)' }}
            aria-hidden="true"
          >
            <GuillochePatternSvg className="absolute inset-0 w-full h-full opacity-60" />
            <div className="relative z-10 space-y-2.5">
              <div className="border-b border-[#C8B998] pb-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-[#7A6B4F] font-bold">
                    PASSPORT · PASSEPORT · VISABOUND
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 font-mono-tabular text-[10px] text-[#4C556A] mt-0.5">
                    <span>TYPE <strong className="text-[#1A2130]">P</strong></span>
                    <span>CODE <strong className="text-[#1A2130]">VLB</strong></span>
                    <span>NO. <strong className="text-[#1A2130]">{serialId}</strong></span>
                  </div>
                </div>
                <span className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#7A6B4F] shrink-0">
                  PAGE 01
                </span>
              </div>

              <div className="p-3 rounded-xl bg-[#FDFBF6]/96 border border-[#C8B998] shadow-sm space-y-2">
                <div className="flex items-start gap-3">
                  <BearerAvatarSvg
                    avatarId={profile?.avatarId ?? 'avatar-1'}
                    photoFrame={profile?.photoFrame ?? 'brass'}
                    className="w-16 h-20 rounded shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#7A6B4F]">
                      Surname / Callsign
                    </div>
                    <div className="font-mono-tabular text-xs font-black text-[#1A2130] truncate">
                      {callsign}
                    </div>
                    <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#7A6B4F] pt-0.5">
                      Given Title
                    </div>
                    <div className="font-mono-tabular text-[10px] text-[#8C6422] font-bold truncate">
                      {titleLabel}
                    </div>
                  </div>
                </div>
                <div className="pt-1.5 border-t border-[#E6DCC6] flex items-center justify-between font-mono-tabular text-[10px] text-[#5C6478]">
                  <span>PORT VAEL RTA</span>
                  <span>{stampsCount}/{totalStamps} VISAS</span>
                </div>
              </div>
            </div>

            <div className="relative z-10 -mx-5 sm:-mx-6 px-5 sm:px-6 pt-2 pb-0.5 border-t border-[#C8B998] bg-[#F1E9D7]/70 font-mono-tabular text-[9px] tracking-[0.09em] text-[#2A3346]/90 leading-snug">
              <div className="truncate">
                P&lt;VLB{callsign.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 12)}&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;
              </div>
              <div className="truncate">
                {serialId.replace(/[^A-Z0-9]/gi, '').toUpperCase()}&lt;VLB2601014M3601019&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;
              </div>
            </div>

            {/* Separate Directional Hinge Crease Shadow on Page 01 during Open vs Close */}
            {animPhase === 'opening' && (
              <div className="pointer-events-none absolute inset-0 animate-cover-crease-open bg-gradient-to-r from-[#090D16]/75 via-[#090D16]/20 to-transparent" />
            )}
            {animPhase === 'closing' && (
              <div className="pointer-events-none absolute inset-0 animate-cover-crease-close bg-gradient-to-r from-[#090D16]/75 via-[#090D16]/20 to-transparent" />
            )}
          </div>

          {/* Stacked 48-Page Archival Cream & Gilt Edge Grooves on Right Book Edge */}
          <div
            aria-hidden="true"
            className="passport-cover-pages-stack pointer-events-none absolute top-[6px] bottom-[6px] -right-[11px] w-[11px] z-10 rounded-r-md border-y border-r border-[#A69268]"
            style={{ transform: 'translateZ(-2px)' }}
          />

          {/* HINGED 3D FRONT COVER LEAF (zero hover transform on this animated leaf!) */}
          <div
            className={`passport-3d-preserve absolute inset-0 z-20 origin-left ${
              animPhase === 'opening'
                ? 'animate-cover-swing-open'
                : animPhase === 'closing'
                ? 'animate-cover-swing-close'
                : ''
            }`}
          >
          {/* FRONT FACE: PHYSICAL GILDED LEATHER VISABOUND COVER */}
          <div
            onMouseMove={handleMouseMove}
            className={`passport-3d-face absolute inset-0 rounded-r-2xl rounded-l-md passport-cover-stock border-2 shadow-[0_26px_70px_rgba(0,0,0,0.78)] transition-shadow duration-300 flex flex-col justify-between p-5 sm:p-7 overflow-hidden group ${
              animPhase === 'closed' ? 'hover:shadow-[0_34px_82px_rgba(0,0,0,0.88)]' : ''
            }`}
            style={{
              background: material.leatherBg,
              borderColor,
              transform: 'translateZ(2px)',
            }}
            data-testid="passport-cover-book"
          >
            {/* Subtle Leather Pebble Grain Texture */}
            <div className="leather-grain-overlay pointer-events-none absolute inset-0" />

            {/* Left Leather Spine Binding, Crease Gutter & Golden Stitching */}
            <div
              className="absolute left-0 top-0 bottom-0 w-7 pointer-events-none border-r"
              style={{
                background: `linear-gradient(90deg, ${material.leatherSpine}F0, ${material.leatherSpine}A5 70%, transparent)`,
                borderColor: `${foilColor}45`,
              }}
            />
            <div className="absolute left-7 top-0 bottom-0 w-2 pointer-events-none bg-gradient-to-r from-black/30 to-transparent" />
            <div className="absolute left-4 top-6 bottom-6 w-[2px] spine-stitch-thread opacity-65 pointer-events-none" />

            {/* Metallic Brass Cover Corner Clasps & Debossed Rivets */}
            <div
              className="pointer-events-none absolute top-0 right-0 w-10 h-10 border-t-[3px] border-r-[3px] rounded-tr-2xl opacity-95"
              style={{
                borderColor: foilColor,
                boxShadow: `inset -1px 1px 0 rgba(255,253,245,0.28)`,
              }}
            />
            <div
              className="pointer-events-none absolute bottom-0 right-0 w-10 h-10 border-b-[3px] border-r-[3px] rounded-br-2xl opacity-95"
              style={{
                borderColor: foilColor,
                boxShadow: `inset -1px -1px 0 rgba(255,253,245,0.28)`,
              }}
            />
            <div
              className="pointer-events-none absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full ring-1 ring-black/35"
              style={{
                background: `radial-gradient(circle at 32% 30%, #FFF7D6 0%, ${foilColor} 58%, #5E4312 100%)`,
                boxShadow: '0 1px 2px rgba(0,0,0,0.45)',
              }}
            />
            <div
              className="pointer-events-none absolute bottom-2.5 right-2.5 w-2.5 h-2.5 rounded-full ring-1 ring-black/35"
              style={{
                background: `radial-gradient(circle at 32% 30%, #FFF7D6 0%, ${foilColor} 58%, #5E4312 100%)`,
                boxShadow: '0 1px 2px rgba(0,0,0,0.45)',
              }}
            />

            {/* Cursor-reactive metallic foil sheen */}
            <div
              className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
              style={{
                background: `radial-gradient(circle 220px at ${mousePos.x}% ${mousePos.y}%, ${foilColor}2E, transparent 72%)`,
              }}
            />

            {/* Inner debossed hairline frame */}
            <div
              className="pointer-events-none absolute inset-3.5 left-8 rounded-lg border"
              style={{ borderColor: `${foilColor}4D` }}
            />

            {/* Top Authority Title — Symmetric 9-Letter Embossing (VISA | B | OUND) */}
            <div className="relative z-10 text-center pl-4 pt-0.5">
              <p
                className="font-mono-tabular text-[10px] tracking-[0.26em] uppercase font-bold"
                style={{ color: foilColor }}
              >
                REALM TRANSIT AUTHORITY
              </p>
              <h1
                className="font-serif-editorial text-[28px] sm:text-[34px] font-bold mt-1 flex items-center justify-center gap-0.5 tracking-[0.14em]"
                style={{
                  color: foilColor,
                  textShadow: isLightCover
                    ? '0 1px 0 rgba(255,255,255,0.65)'
                    : '0 2px 4px rgba(0,0,0,0.85)',
                }}
              >
                <span>VISA</span>
                <span
                  className="inline-block scale-110 mx-0.5 border-b-2 pb-0.5"
                  style={{ borderColor: foilColor }}
                >
                  B
                </span>
                <span>OUND</span>
              </h1>
              <p
                className="font-mono-tabular text-[10px] tracking-[0.22em] uppercase mt-1"
                style={{ color: mutedTextColor }}
              >
                REALM TRANSIT ROGUELIKE
              </p>
              <div
                className="mx-auto mt-1.5 h-[1px] w-28"
                style={{
                  background: `linear-gradient(90deg, transparent, ${foilColor}, transparent)`,
                }}
              />
            </div>

            {/* Center Debossed Emblem + Live Bearer Plate */}
            <div className="relative z-10 flex flex-col items-center justify-center pl-4 my-1.5">
              <div className="relative">
                <div
                  className="absolute inset-0 rounded-full blur-xl opacity-20"
                  style={{ backgroundColor: foilColor }}
                />
                <div style={{ color: foilColor }}>
                  <TransitCrestSvg className="w-20 h-20 sm:w-24 sm:h-24 relative drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]" />
                </div>
              </div>

              {/* Live Personalized Bearer Credential Strip */}
              <div
                className="mt-2.5 w-full rounded-lg border px-2.5 py-2 flex items-center gap-2.5"
                style={{
                  backgroundColor: isLightCover ? 'rgba(255,252,245,0.86)' : 'rgba(9,13,22,0.52)',
                  borderColor: `${foilColor}60`,
                }}
              >
                <BearerAvatarSvg
                  avatarId={profile?.avatarId ?? 'avatar-1'}
                  photoFrame={profile?.photoFrame ?? 'brass'}
                  className="w-9 h-11 shrink-0 rounded"
                />
                <div className="min-w-0 flex-1 text-left">
                  <div
                    className="font-mono-tabular text-[11px] font-black tracking-wider truncate"
                    style={{ color: primaryTextColor }}
                  >
                    {callsign}
                  </div>
                  <div
                    className="font-mono-tabular text-[10px] uppercase tracking-wider truncate"
                    style={{ color: foilColor }}
                  >
                    {titleLabel}
                  </div>
                  <div
                    className="text-[10px] italic truncate mt-0.5"
                    style={{ color: mutedTextColor }}
                  >
                    “{motto}”
                  </div>
                </div>
              </div>

              <p
                className="font-mono-tabular text-[10px] tracking-[0.15em] uppercase mt-1.5"
                style={{ color: mutedTextColor }}
              >
                {material.name} · {serialId}
              </p>
            </div>

            {/* Bottom Telemetry, Official ICAO Biometric e-Passport Chip & CTA */}
            <div className="relative z-10 pl-4 space-y-2.5">
              <div
                className="grid grid-cols-3 gap-2 border-y py-1.5 text-center"
                style={{ borderColor: `${foilColor}40` }}
              >
                <div>
                  <div
                    className="font-mono-tabular text-[10px] uppercase tracking-wider opacity-85"
                    style={{ color: foilColor }}
                  >
                    Runs
                  </div>
                  <div
                    className="font-mono-tabular text-sm font-bold"
                    style={{ color: primaryTextColor }}
                  >
                    {runsAttempted}
                  </div>
                </div>
                <div>
                  <div
                    className="font-mono-tabular text-[10px] uppercase tracking-wider opacity-85"
                    style={{ color: foilColor }}
                  >
                    Worlds
                  </div>
                  <div
                    className="font-mono-tabular text-sm font-bold"
                    style={{ color: primaryTextColor }}
                  >
                    {worldsUnlocked}/4
                  </div>
                </div>
                <div>
                  <div
                    className="font-mono-tabular text-[10px] uppercase tracking-wider opacity-85"
                    style={{ color: foilColor }}
                  >
                    Visas
                  </div>
                  <div
                    className="font-mono-tabular text-sm font-bold"
                    style={{ color: foilColor }}
                  >
                    {stampsCount}/{totalStamps}
                  </div>
                </div>
              </div>

              {/* Official Gold ICAO e-Passport Biometric Chip Symbol */}
              <div
                className="flex items-center justify-center gap-2"
                style={{ color: foilColor }}
                data-testid="epassport-chip-emblem"
              >
                <EPassportChipSvg className="w-9 h-5 opacity-90" />
              </div>

              <button
                type="button"
                disabled={isAnimating}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpen();
                }}
                data-testid="open-passport-btn"
                className="w-full py-3 px-5 min-h-[44px] rounded-lg font-mono-tabular text-xs font-black uppercase tracking-[0.2em] shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-all flex items-center justify-center gap-2 cursor-pointer hover:brightness-110 disabled:opacity-75"
                style={{ backgroundColor: ctaBg, color: ctaText }}
              >
                <Sparkles className="w-4 h-4" />
                <span>Open Visabound</span>
                <kbd
                  className="hidden lg:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold tracking-normal border opacity-85"
                  style={{
                    borderColor: isLightCover ? 'rgba(245,239,226,0.35)' : 'rgba(14,21,37,0.35)',
                    backgroundColor: isLightCover ? 'rgba(255,255,255,0.12)' : 'rgba(14,21,37,0.12)',
                  }}
                >
                  ENTER
                </kbd>
              </button>
            </div>
          </div>

          {/* BACK FACE (rotateY(180deg)): MARBLED SECURITY ENDPAPER */}
          <div
            className="passport-3d-face passport-3d-back marbled-endpaper absolute inset-0 rounded-l-2xl rounded-r-md border-2 p-7 flex flex-col items-center justify-between text-center overflow-hidden"
            style={{
              background: endpaper.bgCss,
              borderColor: endpaper.accentHex,
              color: endpaper.inkHex,
            }}
            data-testid="passport-cover-endpaper"
          >
            <div
              className="pointer-events-none absolute inset-4 rounded-lg border"
              style={{ borderColor: `${endpaper.accentHex}55` }}
            />
            <div className="relative z-10 pt-2">
              <div
                className="font-mono-tabular text-[10px] uppercase tracking-[0.22em] font-bold"
                style={{ color: endpaper.accentHex }}
              >
                {endpaper.name} ENDPAPER
              </div>
              <div className="font-serif-editorial text-xs italic opacity-85 mt-1">
                Archival Security Lining · ICAO Doc 9303
              </div>
            </div>

            <div className="relative z-10 flex flex-col items-center gap-2 px-3">
              <div style={{ color: endpaper.accentHex }}>
                <TransitCrestSvg className="w-20 h-20 opacity-85" />
              </div>
              <p className="font-serif-editorial text-sm font-bold leading-snug max-w-[240px]">
                Property of the Realm Transit Authority
              </p>
              <p
                className="font-mono-tabular text-[10px] uppercase tracking-[0.2em]"
                style={{ color: endpaper.accentHex }}
              >
                OFFICIAL DIPLOMATIC DOCUMENT
              </p>
            </div>

            <div className="relative z-10 pb-2 w-full border-t border-white/15 pt-2.5 font-mono-tabular text-[10px] tracking-[0.18em] opacity-80">
              SERIAL WATERMARK · {serialId}
            </div>
          </div>
        </div>
      </div>
      </div>

      {/* Subtle Architectural Desk Footnote */}
      <p className="mt-3.5 font-mono-tabular text-[10px] tracking-[0.14em] text-[#94A3B8] uppercase text-center">
        4 REALMS · 32 COURIERS · 48 VISA STAMPS · DUTY-FREE EXCHANGE · ARCHIVAL FOIL
      </p>
    </div>
  );
};
