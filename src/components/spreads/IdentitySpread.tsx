import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CalendarCheck,
  Check,
  Copy,
  Crown,
  Droplets,
  Flame,
  Globe2,
  Handshake,
  Infinity as InfinityIcon,
  Lock,
  Palette,
  Scale,
  Shield,
  Shuffle,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  BEARER_AVATAR_PRESETS,
  BEARER_TITLES,
  BORDER_PACT_MAP,
  COURIER_MAP,
  formatIcaoTd3Mrz,
  getPassportExpiryDate,
  HOME_WARDS,
  PASSPORT_COVER_MATERIALS,
  PASSPORT_ENDPAPER_PATTERNS,
  PASSPORT_TRIM_META,
  VISA_STAMPS,
  WORLD_CLEARANCE_MISSIONS,
  WORLD_MAP,
  WORLDS,
} from '../../game/data';
import {
  computeCourierStats,
  getBearerPassportCode,
  getStampBonusSummary,
  getWorldMissionCompletedCount,
  isAtelierItemOwned,
} from '../../game/engine';
import {
  BearerProfile,
  GameMode,
  PassportCoverMaterial,
  PassportCoverTrim,
  PassportEndpaperPattern,
  PassportPhotoFrame,
  PassportTab,
  PlayerSaveState,
  WorldId,
} from '../../game/types';
import { soundFx } from '../../utils/audio';
import {
  BearerAvatarSvg,
  CourierPortraitSvg,
  ElementIcon,
  GuillochePatternSvg,
  HandwrittenSignatureSvg,
  WorldCrestSvg,
} from '../ArtAssets';

interface IdentitySpreadProps {
  save: PlayerSaveState;
  onDepartRun: (mode: GameMode, worldId?: WorldId) => void;
  onSelectWorld: (worldId: WorldId) => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectHazardTier: (tier: number) => void;
  onJumpToTab: (tab: PassportTab) => void;
  onUpdateProfile: (patch: Partial<BearerProfile>) => void;
  onEquipPassportTrim: (trim: PassportCoverTrim) => void;
  onLoadItinerary: (itineraryId: string) => void;
}

const RANK_LABELS = ['R1 FRONT', 'R2 MID', 'R3 BACK'];
const PHOTO_FRAMES: { id: PassportPhotoFrame; label: string }[] = [
  { id: 'brass', label: 'Brass Clasps' },
  { id: 'embassy', label: 'Embassy Stitch' },
  { id: 'stamp', label: 'Wax Stamp' },
  { id: 'foil', label: 'Gold Foil' },
  { id: 'holographic', label: 'Holographic Seal' },
];

const MODE_CARDS: {
  id: GameMode;
  label: string;
  tagline: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'standard',
    label: 'Campaign',
    tagline: 'Branching World Map & Boss',
    icon: <Globe2 className="w-3.5 h-3.5" />,
  },
  {
    id: 'boss_rush',
    label: 'Boss Rush',
    tagline: '4 World Sovereigns Gauntlet',
    icon: <Crown className="w-3.5 h-3.5" />,
  },
  {
    id: 'draft_scramble',
    label: 'Draft Scramble',
    tagline: 'Draft Any 3 Heroes + 2 Relics',
    icon: <Shuffle className="w-3.5 h-3.5" />,
  },
  {
    id: 'pact_trial',
    label: 'Pact Trial',
    tagline: 'Border Pacts Risk-Reward Run',
    icon: <Scale className="w-3.5 h-3.5" />,
  },
  {
    id: 'daily_contract',
    label: 'Daily Contract',
    tagline: 'Seeded Dual-Edict Challenge',
    icon: <CalendarCheck className="w-3.5 h-3.5" />,
  },
  {
    id: 'endless',
    label: 'Endless',
    tagline: 'Cross-World Cycling Districts',
    icon: <InfinityIcon className="w-3.5 h-3.5" />,
  },
];

export const IdentitySpread: React.FC<IdentitySpreadProps> = ({
  save,
  onDepartRun,
  onSelectWorld,
  onSelectMode,
  onSelectHazardTier,
  onJumpToTab,
  onUpdateProfile,
  onEquipPassportTrim,
  onLoadItinerary,
}) => {
  const [studioOpen, setStudioOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [holoPos, setHoloPos] = useState({ x: 35, y: 28 });

  useEffect(() => {
    if (!studioOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setStudioOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [studioOpen]);

  const unlockedIds = save.unlockedStamps.map((s) => s.id);
  const stampBonus = getStampBonusSummary(unlockedIds);
  const canDepart = save.activeSquad.length > 0;
  const activeWorld = WORLD_MAP[save.currentWorldId] ?? WORLD_MAP['world-1'];
  const selectedMode = save.selectedMode ?? 'standard';
  const activePacts = (save.selectedPactIds ?? [])
    .map((id) => BORDER_PACT_MAP[id])
    .filter(Boolean);

  const profile = save.profile;
  const titleLabel =
    BEARER_TITLES.find((t) => t.id === profile.titleId)?.label ?? 'Licensed Courier';
  const passportCode = getBearerPassportCode(save);
  const selectedEscort = save.fellowEnvoys.find((e) => e.id === save.selectedEscortEnvoyId) ?? null;

  // Authentic ICAO Doc 9303 TD3 Machine Readable Zone (strict 2 × 44 chars + Mod-10 check digits)
  const issueDate = save.issueDate || '2026-01-01';
  const expiryDate = getPassportExpiryDate(issueDate);
  const [mrzLine1, mrzLine2] = formatIcaoTd3Mrz(
    profile.callsign || 'COURIER01',
    save.playerSerialId,
    issueDate
  );
  const foilOwnedCourierIds = Object.keys(save.roster).filter((cid) => save.roster[cid]?.hasFoil);
  const recentObservations = (save.officialObservations ?? []).slice(0, 2);

  const handleCopyPassportCode = () => {
    soundFx.playClick();
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(passportCode).catch(() => {});
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[570px] relative">
      {/* LEFT PAGE: VISABOUND BIOMETRIC CREDENTIAL & 4-WORLD TRANSIT GATE */}
      <div className="relative p-4 sm:p-6 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#DDD2BC] spine-shadow-left">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <GuillochePatternSvg className="absolute inset-0 w-full h-full opacity-65" />
        </div>

        <div className="relative z-10 space-y-2.5">
          {/* ICAO Doc 9303 Top Header Strip */}
          <div className="flex items-start justify-between gap-2 border-b border-[#C8B998] pb-2">
            <div className="min-w-0">
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-[#7A6B4F] font-bold">
                PASSPORT · PASSEPORT · VISABOUND
              </p>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono-tabular text-[10px] text-[#4C556A] mt-0.5">
                <span>
                  TYPE <strong className="text-[#1A2130]">P</strong>
                </span>
                <span>
                  CODE <strong className="text-[#1A2130]">VLB</strong>
                </span>
                <span>
                  PASSPORT NO. <strong className="text-[#1A2130]">{save.playerSerialId}</strong>
                </span>
              </div>
            </div>
            <button
              type="button"
              data-testid="open-profile-studio-btn"
              onClick={() => {
                soundFx.playClick();
                setStudioOpen(true);
              }}
              className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#1A2130] text-[#E2C275] hover:bg-[#253047] font-mono-tabular text-[10px] font-bold uppercase tracking-wider cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Customize</span>
            </button>
          </div>

          {/* Polycarbonate Bio Data Card with Cursor-Reactive Hologram & Ghost Watermark */}
          <div
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setHoloPos({
                x: Math.round(((e.clientX - r.left) / r.width) * 100),
                y: Math.round(((e.clientY - r.top) / r.height) * 100),
              });
            }}
            className="relative overflow-hidden bg-[#FDFBF6]/96 p-3 rounded-xl border border-[#C8B998] shadow-sm space-y-2"
            data-testid="icao-bio-data-card"
          >
            {/* Cursor-Reactive Iridescent Polycarbonate Laminate */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 passport-holo-laminate"
              style={
                {
                  '--holo-x': `${holoPos.x}%`,
                  '--holo-y': `${holoPos.y}%`,
                } as React.CSSProperties
              }
            />
            {/* Faint Monochrome Secondary Ghost Portrait Watermark (tablet/desktop only so mobile bio stays crisp) */}
            <div
              aria-hidden="true"
              className="hidden sm:block pointer-events-none absolute right-2 top-2 w-14 h-[68px] opacity-[0.1] grayscale"
            >
              <BearerAvatarSvg avatarId={profile.avatarId} className="w-full h-full rounded" />
            </div>

            <div className="relative z-10 flex gap-2.5 sm:gap-3 items-start">
              <div className="shrink-0 flex flex-col items-center gap-1">
                <BearerAvatarSvg
                  avatarId={profile.avatarId}
                  photoFrame={profile.photoFrame}
                  className="w-16 h-20 sm:w-[74px] sm:h-[92px] rounded"
                />
                <span className="font-mono-tabular text-[10px] uppercase tracking-wide text-[#6B5B3E] font-bold">
                  {save.unlockedStamps.length}/{VISA_STAMPS.length} VISAS
                </span>
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-2 gap-y-1">
                  <div className="min-w-0">
                    <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#7A6B4F]">
                      Surname / Callsign
                    </div>
                    <div className="font-mono-tabular text-xs font-black text-[#1A2130] truncate">
                      {profile.callsign}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#7A6B4F]">
                      Nationality
                    </div>
                    <div className="font-mono-tabular text-[11px] font-bold text-[#1A2130] truncate">
                      VAEL · {profile.homeWard.split(' ')[0].toUpperCase()}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#7A6B4F]">
                      Given Title
                    </div>
                    <div className="font-mono-tabular text-[10.5px] font-bold text-[#8C6422] truncate">
                      {titleLabel}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#7A6B4F]">
                      Issued / Expiry
                    </div>
                    <div className="font-mono-tabular text-[10px] font-bold text-[#1A2130] whitespace-nowrap">
                      {issueDate} → {expiryDate}
                    </div>
                  </div>
                </div>

                {/* Live Calligraphic Holder's Signature */}
                <div className="flex items-end justify-between gap-2 pt-0.5 border-t border-[#EBE3D2]">
                  <div className="min-w-0">
                    <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#7A6B4F]">
                      Holder&apos;s Signature · Port Vael RTA
                    </div>
                    <HandwrittenSignatureSvg
                      callsign={profile.callsign}
                      className="h-6 w-32 text-[#1A2130] -mt-0.5"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyPassportCode}
                    data-testid="copy-passport-code-btn"
                    title={passportCode}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1A2130] text-[#E2C275] hover:bg-[#27324A] font-mono-tabular text-[10px] font-bold tracking-wider cursor-pointer"
                  >
                    {copiedCode ? (
                      <Check className="w-3 h-3 shrink-0 text-emerald-300" />
                    ) : (
                      <Copy className="w-3 h-3 shrink-0" />
                    )}
                    <span>{copiedCode ? 'COPIED!' : 'VB-CODE'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Official Observations & Emergency Reserve Contact Strip */}
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1.5 border-t border-[#E6DCC6] font-mono-tabular text-[10px]">
              <div className="px-2 py-1 rounded bg-[#F5EFE2]/90 border border-[#D5C9B0] min-w-0">
                <div className="uppercase tracking-wider text-[#7A6B4F] font-bold text-[10px]">
                  Official Observations
                </div>
                <div className="text-[#1A2130] truncate font-semibold">
                  {recentObservations[0]
                    ? `${recentObservations[0].date}: ${recentObservations[0].text}`
                    : 'Cleared for Realm Transit'}
                </div>
              </div>
              <div className="px-2 py-1 rounded bg-[#F5EFE2]/90 border border-[#D5C9B0] min-w-0">
                <div className="uppercase tracking-wider text-[#7A6B4F] font-bold text-[10px]">
                  Emergency Reserve Contact
                </div>
                <div className="text-[#1A2130] truncate font-semibold">
                  {selectedEscort
                    ? `${selectedEscort.callsign} (${selectedEscort.homeWard})`
                    : 'Port Vael Consulate Desk'}
                </div>
              </div>
            </div>
          </div>

          {/* 4 UNLOCKABLE FANTASY WORLDS TRANSIT GATE */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-tabular text-[10px] font-black uppercase tracking-[0.14em] text-[#1A2130] flex items-center gap-1.5">
                <Globe2 className="w-3.5 h-3.5 text-[#9A7228]" />
                Destination World Visa Gate ({save.unlockedWorlds.length}/4)
              </span>
              <span className="font-mono-tabular text-[10px] text-[#6B5B3E]">
                3/3 Missions unlocks next Realm
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {WORLDS.map((w) => {
                const unlocked = save.unlockedWorlds.includes(w.id);
                const selected = save.currentWorldId === w.id;
                const missionCount = getWorldMissionCompletedCount(save, w.id);
                const visaCleared = missionCount >= 3;
                return (
                  <button
                    key={w.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      soundFx.playStamp();
                      onSelectWorld(w.id);
                    }}
                    className={`relative p-2.5 rounded-xl border text-left transition-all ${
                      selected
                        ? 'bg-[#1A2130] text-[#F5EFE2] border-[#C8A24A] shadow-md cursor-pointer'
                        : unlocked
                        ? 'bg-[#FDFBF6] text-[#1A2130] border-[#D5C9B0] hover:border-[#1A2130] cursor-pointer'
                        : 'bg-[#EAE0CC]/65 text-[#8E8168] border-dashed border-[#C8B998] cursor-not-allowed opacity-70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <WorldCrestSvg worldId={w.id} className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-mono-tabular text-[10px] uppercase tracking-wide opacity-80 truncate">
                            W{w.index} · {w.visaCode}
                          </div>
                          <div className="font-serif-editorial text-xs font-bold truncate leading-tight">
                            {w.shortName}
                          </div>
                        </div>
                      </div>
                      {visaCleared ? (
                        <span className="shrink-0 px-1.5 py-0.5 rounded bg-emerald-600 text-white font-mono-tabular text-[10px] font-black flex items-center gap-0.5">
                          <Check className="w-2.5 h-2.5" />
                          3/3
                        </span>
                      ) : !unlocked ? (
                        <Lock className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      ) : (
                        <span
                          className={`shrink-0 px-1.5 py-0.5 rounded font-mono-tabular text-[10px] font-black ${
                            selected
                              ? 'bg-[#C8A24A]/25 text-[#E2C275]'
                              : 'bg-[#EBE3D2] text-[#6B5B3E]'
                          }`}
                        >
                          {missionCount}/3
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-[10px] mt-1 leading-tight truncate ${
                        selected ? 'text-[#CBD5E1]' : 'text-[#5C6478]'
                      }`}
                    >
                      {visaCleared
                        ? 'VISA CLEARED · 3/3'
                        : unlocked
                        ? w.subtitle
                        : w.unlockRequirement}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Selected World Mandatory Clearance Missions Checklist */}
            <div className="p-2.5 rounded-xl bg-[#FDFBF6]/95 border border-[#C8B998] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular text-[10px] font-black uppercase tracking-wider text-[#1A2130]">
                  {activeWorld.shortName} Clearance Missions
                </span>
                <span
                  className={`font-mono-tabular text-[10px] font-black px-1.5 py-0.5 rounded ${
                    getWorldMissionCompletedCount(save, activeWorld.id) >= 3
                      ? 'bg-emerald-700 text-white'
                      : 'bg-[#1A2130] text-[#E2C275]'
                  }`}
                >
                  {getWorldMissionCompletedCount(save, activeWorld.id) >= 3
                    ? 'VISA CLEARED · 3/3'
                    : `${getWorldMissionCompletedCount(save, activeWorld.id)}/3 REQUIRED`}
                </span>
              </div>
              <div className="space-y-0.5">
                {(WORLD_CLEARANCE_MISSIONS[activeWorld.id] ?? []).map((m) => {
                  const done = Boolean(save.worldMissionProgress?.[activeWorld.id]?.[m.key]);
                  return (
                    <div
                      key={m.key}
                      className={`flex items-start gap-1.5 text-[10px] leading-snug ${
                        done ? 'text-emerald-900' : 'text-[#374151]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-3.5 h-3.5 rounded-[2px] shrink-0 flex items-center justify-center font-mono-tabular text-[10px] font-black ${
                          done
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#EBE3D2] text-[#7A6B4F] border border-[#C8B998]'
                        }`}
                      >
                        {done ? '✓' : '·'}
                      </span>
                      <span className={done ? 'line-through opacity-80' : ''}>
                        <strong>{m.title}:</strong> {m.description}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Active Visa Passives Strip */}
          <div className="p-2 rounded-lg bg-[#EBE3D2]/80 border border-[#D5C9B0] text-[10px] font-mono-tabular text-[#374151]">
            <div className="flex items-center justify-between font-bold text-[#1A2130] uppercase tracking-wider mb-0.5">
              <span>Visa Passives ({save.unlockedStamps.length}/{VISA_STAMPS.length})</span>
              <span>Ink {save.auditInk} · Marks {save.mintMarks}</span>
            </div>
            <div className="flex flex-wrap gap-x-2.5 gap-y-0.5">
              <span>+{stampBonus.hpPercent}% HP</span>
              <span>+{stampBonus.atkPercent}% ATK</span>
              <span>+{stampBonus.startingShield} Start Shield</span>
              <span>+{stampBonus.startingScrip} Scrip</span>
            </div>
          </div>
        </div>

        {/* Authentic 2x44 ICAO Doc 9303 TD3 Machine Readable Zone (Mod-10 Check Digits) */}
        <div
          className="relative z-10 mt-2.5 pt-2 border-t border-[#C8B998] bg-[#F1E9D7]/70 -mx-4 sm:-mx-6 px-4 sm:px-6 pb-1 font-mono-tabular text-[8.5px] sm:text-[9.5px] leading-snug tracking-[0.06em] sm:tracking-[0.1em] text-[#2A3346] select-all overflow-x-auto no-scrollbar"
          data-testid="icao-mrz-zone"
        >
          <div className="whitespace-nowrap">{mrzLine1}</div>
          <div className="whitespace-nowrap">{mrzLine2}</div>
        </div>
      </div>

      {/* RIGHT PAGE: 3-RANK SQUAD, ITINERARIES, CONSULAR ESCORT & BOARDING STUB */}
      <div className="relative p-4 sm:p-6 flex flex-col justify-between spine-shadow-right">
        <div className="space-y-2.5">
          <div className="flex items-start justify-between border-b border-[#D5C9B0] pb-2">
            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
                PAGE 02 · DEPARTURE SQUAD &amp; GAME MODES
              </p>
              <h2 className="font-serif-editorial text-xl font-bold text-[#1A2130]">
                Active 3-Rank Formation
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.playPageFlip();
                onJumpToTab('roster');
              }}
              className="font-mono-tabular text-[10px] font-bold uppercase text-indigo-800 hover:underline cursor-pointer"
            >
              Edit Roster →
            </button>
          </div>

          {/* 3-Slot Travel Itineraries Quick-Load Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="shrink-0 font-mono-tabular text-[10px] font-bold uppercase text-[#7A6B4F] flex items-center gap-1">
              <Bookmark className="w-3 h-3" />
              Presets:
            </span>
            {save.itineraries.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  onLoadItinerary(it.id);
                }}
                className="shrink-0 px-2 py-1 rounded-md bg-[#FDFBF6] border border-[#D5C9B0] hover:border-[#1A2130] font-mono-tabular text-[10px] font-bold text-[#1A2130] cursor-pointer"
              >
                {it.name}
              </button>
            ))}
          </div>

          {/* Compact 3-Rank Squad Strip */}
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {save.activeSquad.map((cid, idx) => {
              const def = COURIER_MAP[cid];
              const prog = save.roster[cid];
              if (!def || !prog) return null;
              const stats = computeCourierStats(def, prog, unlockedIds);
              return (
                <div
                  key={cid}
                  className="p-1.5 sm:p-2 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0] flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono-tabular text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-[#1A2130] text-[#E2C275] whitespace-nowrap">
                      <span className="hidden sm:inline">{RANK_LABELS[idx] ?? `R${idx + 1}`}</span>
                      <span className="sm:hidden">R{idx + 1}</span>
                    </span>
                    <ElementIcon element={def.element} className="w-3.5 h-3.5 shrink-0" />
                  </div>
                  <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 text-center sm:text-left">
                    <CourierPortraitSvg
                      courier={def}
                      frameOverride={prog.cosmetic.frame}
                      isFoil={Boolean(prog.hasFoil && prog.useFoil)}
                      className="w-10 h-10 shrink-0 rounded-md"
                    />
                    <div className="min-w-0 w-full">
                      <div className="text-[11px] font-bold text-[#1A2130] truncate leading-tight">
                        {def.name.split(' ')[0]}
                      </div>
                      <div className="font-mono-tabular text-[10px] text-[#6B5B3E] font-bold whitespace-nowrap">
                        Lv.{prog.level} · {prog.statGrade}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between font-mono-tabular text-[10px] text-[#4C556A] border-t border-[#EBE3D2] pt-1 font-semibold">
                    <span className="flex items-center gap-0.5">
                      <Shield className="w-3 h-3 text-emerald-700" />
                      {stats.maxHp}
                    </span>
                    <span className="flex items-center gap-0.5">
                      <Swords className="w-3 h-3 text-amber-700" />
                      {stats.atk}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Consular Escort Chip (4th Reserve Support from Diplomatic Registry) */}
          <button
            type="button"
            onClick={() => {
              soundFx.playPageFlip();
              onJumpToTab('registry');
            }}
            className="w-full px-3 py-2 rounded-lg bg-[#EBE3D2]/85 hover:bg-[#E2D6BE] border border-[#C8B998] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Handshake className="w-4 h-4 text-[#1E3A8A] shrink-0" />
              <div className="min-w-0">
                <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#6B5B3E] font-bold">
                  Consular Reserve Escort (1 Free Assist / Battle)
                </div>
                <div className="text-[11px] font-bold text-[#1A2130] truncate">
                  {selectedEscort
                    ? `${selectedEscort.callsign}'s ${COURIER_MAP[selectedEscort.showcaseCourier.courierId]?.name ?? 'Courier'} (+25 Goodwill Marks)`
                    : 'None Attached — Tap to Borrow a Fellow Envoy Courier'}
                </div>
              </div>
            </div>
            <span className="shrink-0 font-mono-tabular text-[10px] font-bold text-indigo-800 uppercase">
              Registry →
            </span>
          </button>

          {/* 6 PLAYABLE GAME MODES SELECTOR */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-mono-tabular text-[10px] font-black uppercase tracking-[0.14em] text-[#1A2130]">
                Select Expedition Mode (6 Modes)
              </span>
              <button
                type="button"
                onClick={() => {
                  soundFx.playPageFlip();
                  onJumpToTab('quests');
                }}
                className="font-mono-tabular text-[10px] font-bold text-[#8C2D19] hover:underline cursor-pointer flex items-center gap-1"
              >
                <Flame className="w-3 h-3" />
                Pacts ({activePacts.length}/2)
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {MODE_CARDS.map((m) => {
                const active = selectedMode === m.id;
                const endlessLocked = m.id === 'endless' && !save.endlessUnlocked;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={endlessLocked}
                    onClick={() => {
                      soundFx.playClick();
                      onSelectMode(m.id);
                    }}
                    className={`p-2 rounded-lg border text-left transition-all ${
                      active
                        ? 'bg-[#1A2130] text-[#F5EFE2] border-[#C8A24A] shadow-sm cursor-pointer'
                        : endlessLocked
                        ? 'bg-[#EAE0CC]/60 text-[#8E8168] border-dashed border-[#C8B998] cursor-not-allowed'
                        : 'bg-[#FDFBF6] text-[#1A2130] border-[#D5C9B0] hover:border-[#1A2130] cursor-pointer'
                    }`}
                  >
                    <div
                      className={`flex items-center gap-1 font-mono-tabular text-[10px] font-black uppercase ${
                        active ? 'text-[#E2C275]' : 'text-[#1A2130]'
                      }`}
                    >
                      {m.icon}
                      <span className="truncate">{m.label}</span>
                    </div>
                    <div
                      className={`text-[10px] leading-tight mt-0.5 truncate ${
                        active ? 'text-[#CBD5E1]' : 'text-[#5C6478]'
                      }`}
                    >
                      {endlessLocked ? 'Clear W1 Boss' : m.tagline}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Hazard Tier Row */}
          <div className="p-2 rounded-lg bg-[#FDFBF6] border border-[#D5C9B0] flex items-center justify-between gap-2">
            <span className="font-mono-tabular text-[10px] font-bold uppercase text-[#1A2130] flex items-center gap-1 shrink-0">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
              Hazard
            </span>
            <div className="flex gap-1 flex-1 justify-end">
              {[0, 1, 2, 3, 4, 5].map((tier) => {
                const locked = tier > save.hazardTierUnlocked;
                const active = save.selectedHazardTier === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      soundFx.playClick();
                      onSelectHazardTier(tier);
                    }}
                    className={`w-8 py-1 rounded font-mono-tabular text-[10px] font-bold border transition-all ${
                      active
                        ? 'bg-[#1A2130] text-[#E2C275] border-[#1A2130]'
                        : locked
                        ? 'bg-[#EBE3D2]/60 text-[#9A8B70] border-[#D5C9B0] cursor-not-allowed'
                        : 'bg-white text-[#1A2130] border-[#C8B998] hover:border-[#1A2130] cursor-pointer'
                    }`}
                  >
                    H{tier}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Perforated Boarding Pass Stub & Launch Controls */}
        <div className="mt-3 rounded-xl bg-[#1A2130] text-[#F5EFE2] border border-[#C8A24A]/55 p-3.5 space-y-2 shadow-lg">
          <div className="flex items-center justify-between font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-[#E2C275]">
            <span className="truncate">
              GATE {activeWorld.visaCode} · {activeWorld.shortName.toUpperCase()}
            </span>
            <span className="shrink-0">
              {MODE_CARDS.find((m) => m.id === selectedMode)?.label.toUpperCase()}
            </span>
          </div>

          {activePacts.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {activePacts.map((p) => (
                <span
                  key={p.id}
                  className="font-mono-tabular text-[10px] px-1.5 py-0.5 rounded bg-red-950/70 border border-red-400/40 text-amber-200"
                >
                  Pact: {p.name}
                </span>
              ))}
            </div>
          )}

          <button
            type="button"
            disabled={!canDepart}
            data-testid="depart-expedition-btn"
            onClick={() => {
              soundFx.playStamp();
              onDepartRun(selectedMode, activeWorld.id);
            }}
            className="w-full py-3 px-4 min-h-[46px] rounded-lg bg-[#C8A24A] hover:bg-[#DFB962] text-[#1A2130] font-mono-tabular text-xs font-black uppercase tracking-[0.16em] flex items-center justify-center gap-2 transition-colors shadow cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span className="truncate">
              Scan Visabound &amp; Depart ({activeWorld.shortName})
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>

      {/* FULL BEARER PROFILE CUSTOMIZATION STUDIO MODAL (Portaled above Passport Booklet) */}
      {studioOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] bg-black/78 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
            role="dialog"
            aria-label="Bearer Profile Customization Studio"
            data-testid="profile-studio-modal"
          >
            <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto archival-scroll rounded-2xl bg-[#F5EFE2] border-2 border-[#C8A24A] shadow-2xl p-4 sm:p-6 space-y-4 text-[#1A2130]">
              <div className="flex items-center justify-between border-b border-[#D5C9B0] pb-3">
                <div>
                  <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#8C6422] font-bold">
                    VISABOUND BEARER CUSTOMIZATION STUDIO
                  </p>
                  <h3 className="font-serif-editorial text-xl font-bold">
                    Personalize Cover, Bio &amp; Showcase
                  </h3>
                </div>
                <button
                  type="button"
                  data-testid="close-profile-studio-btn"
                  onClick={() => setStudioOpen(false)}
                  aria-label="Close Profile Studio"
                  className="p-2 rounded-lg bg-[#EBE3D2] hover:bg-[#DFD2B8] text-[#1A2130] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

            {/* Callsign, Motto & Home Ward */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-mono-tabular text-[10px] font-bold uppercase text-[#6B5B3E] mb-1">
                  Bearer Callsign (Cover &amp; MRZ)
                </label>
                <input
                  type="text"
                  maxLength={18}
                  value={profile.callsign}
                  onChange={(e) => onUpdateProfile({ callsign: e.target.value })}
                  data-testid="profile-callsign-input"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#C8B998] font-mono-tabular text-xs font-bold uppercase"
                />
              </div>
              <div>
                <label className="block font-mono-tabular text-[10px] font-bold uppercase text-[#6B5B3E] mb-1">
                  Home Ward
                </label>
                <select
                  value={profile.homeWard}
                  onChange={(e) => onUpdateProfile({ homeWard: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#C8B998] font-mono-tabular text-xs font-bold"
                >
                  {HOME_WARDS.map((hw) => (
                    <option key={hw.id} value={hw.label}>
                      {hw.label} ({hw.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-mono-tabular text-[10px] font-bold uppercase text-[#6B5B3E] mb-1">
                  Passport Motto ({profile.motto.length}/80)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={profile.motto}
                  onChange={(e) => onUpdateProfile({ motto: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#C8B998] text-xs"
                />
              </div>
            </div>

            {/* Bearer Title */}
            <div>
              <span className="block font-mono-tabular text-[10px] font-bold uppercase text-[#6B5B3E] mb-1.5">
                Bearer Title
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {BEARER_TITLES.map((t) => {
                  const unlocked = t.isUnlocked(save);
                  const active = profile.titleId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        soundFx.playClick();
                        onUpdateProfile({ titleId: t.id });
                      }}
                      title={unlocked ? t.label : `Locked: ${t.unlockRequirement}`}
                      className={`px-2.5 py-1.5 rounded-lg border text-left font-mono-tabular text-[10px] font-bold transition-colors ${
                        active
                          ? 'bg-[#1A2130] text-[#E2C275] border-[#C8A24A] cursor-pointer'
                          : unlocked
                          ? 'bg-white text-[#1A2130] border-[#D5C9B0] hover:border-[#1A2130] cursor-pointer'
                          : 'bg-[#EBE3D2]/65 text-[#8E8168] border-dashed border-[#C8B998] cursor-not-allowed'
                      }`}
                    >
                      <div className="truncate">{t.label}</div>
                      {!unlocked && (
                        <div className="text-[10px] font-normal truncate opacity-80">
                          {t.unlockRequirement}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cover Material (5), Foil Trim (4), Bio Frame (5) & Marbled Endpaper (4) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="block font-mono-tabular text-[10px] font-bold uppercase text-[#6B5B3E] mb-1.5">
                  Cover Leather Material (5)
                </span>
                <div className="grid grid-cols-1 gap-1.5">
                  {(Object.keys(PASSPORT_COVER_MATERIALS) as PassportCoverMaterial[]).map((matId) => {
                    const mat = PASSPORT_COVER_MATERIALS[matId];
                    const owned =
                      matId !== 'ivory_sovereign' ||
                      (save.unlockedCoverMaterials ?? []).includes(matId) ||
                      isAtelierItemOwned(save, 'at-cover-ivory');
                    const active = profile.coverMaterial === matId;
                    return (
                      <button
                        key={matId}
                        type="button"
                        disabled={!owned}
                        onClick={() => {
                          soundFx.playClick();
                          onUpdateProfile({ coverMaterial: matId });
                        }}
                        className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 ${
                          active
                            ? 'bg-[#1A2130] text-[#E2C275] border-[#C8A24A] cursor-pointer'
                            : owned
                            ? 'bg-white text-[#1A2130] border-[#D5C9B0] cursor-pointer'
                            : 'bg-[#EBE3D2]/65 text-[#8E8168] border-dashed border-[#C8B998] cursor-not-allowed'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-4 h-4 rounded-full border border-black/30 shrink-0"
                            style={{ background: mat.leatherBg }}
                          />
                          <span className="font-mono-tabular text-[10px] font-bold truncate">
                            {mat.name}
                          </span>
                        </span>
                        {active ? (
                          <Check className="w-3.5 h-3.5 shrink-0" />
                        ) : !owned ? (
                          <span className="font-mono-tabular text-[10px] uppercase text-amber-800 flex items-center gap-0.5">
                            <Lock className="w-3 h-3" /> Duty-Free
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="block font-mono-tabular text-[10px] font-bold uppercase text-[#6B5B3E] mb-1.5">
                    Foil Trim Accent (4)
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(Object.keys(PASSPORT_TRIM_META) as PassportCoverTrim[]).map((trimId) => {
                      const tMeta = PASSPORT_TRIM_META[trimId];
                      const active = save.passportTrim === trimId;
                      return (
                        <button
                          key={trimId}
                          type="button"
                          onClick={() => {
                            soundFx.playClick();
                            onEquipPassportTrim(trimId);
                          }}
                          className={`px-2 py-1.5 rounded-lg border font-mono-tabular text-[10px] font-bold flex items-center gap-1.5 cursor-pointer ${
                            active
                              ? 'bg-[#1A2130] text-[#E2C275] border-[#C8A24A]'
                              : 'bg-white text-[#1A2130] border-[#D5C9B0]'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: tMeta.accentHex }}
                          />
                          <span className="truncate">{tMeta.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="block font-mono-tabular text-[10px] font-bold uppercase text-[#6B5B3E] mb-1.5">
                    Bio Photo Frame (5)
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PHOTO_FRAMES.map((pf) => {
                      const owned =
                        pf.id !== 'holographic' ||
                        (save.unlockedPhotoFrames ?? []).includes('holographic') ||
                        isAtelierItemOwned(save, 'at-frame-holo');
                      return (
                        <button
                          key={pf.id}
                          type="button"
                          disabled={!owned}
                          onClick={() => {
                            soundFx.playClick();
                            onUpdateProfile({ photoFrame: pf.id });
                          }}
                          className={`px-2 py-1.5 rounded-lg border font-mono-tabular text-[10px] font-bold flex items-center justify-between gap-1 ${
                            profile.photoFrame === pf.id
                              ? 'bg-[#1A2130] text-[#E2C275] border-[#C8A24A] cursor-pointer'
                              : owned
                              ? 'bg-white text-[#1A2130] border-[#D5C9B0] cursor-pointer'
                              : 'bg-[#EBE3D2]/65 text-[#8E8168] border-dashed border-[#C8B998] cursor-not-allowed'
                          }`}
                        >
                          <span className="truncate">{pf.label}</span>
                          {!owned && <Lock className="w-3 h-3 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="block font-mono-tabular text-[10px] font-bold uppercase text-[#6B5B3E] mb-1.5">
                    Inside Cover Marbled Endpaper (4)
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(Object.keys(PASSPORT_ENDPAPER_PATTERNS) as PassportEndpaperPattern[]).map((epId) => {
                      const ep = PASSPORT_ENDPAPER_PATTERNS[epId];
                      const owned =
                        epId === 'marbled_navy' ||
                        (save.unlockedEndpapers ?? ['marbled_navy']).includes(epId);
                      const active = (profile.endpaperPattern ?? 'marbled_navy') === epId;
                      return (
                        <button
                          key={epId}
                          type="button"
                          disabled={!owned}
                          onClick={() => {
                            soundFx.playClick();
                            onUpdateProfile({ endpaperPattern: epId });
                          }}
                          className={`px-2 py-1.5 rounded-lg border font-mono-tabular text-[10px] font-bold flex items-center justify-between gap-1 ${
                            active
                              ? 'bg-[#1A2130] text-[#E2C275] border-[#C8A24A] cursor-pointer'
                              : owned
                              ? 'bg-white text-[#1A2130] border-[#D5C9B0] cursor-pointer'
                              : 'bg-[#EBE3D2]/65 text-[#8E8168] border-dashed border-[#C8B998] cursor-not-allowed'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-3 h-3 rounded-full shrink-0 border border-black/30"
                              style={{ background: ep.bgCss }}
                            />
                            <span className="truncate">{ep.name}</span>
                          </span>
                          {!owned && <Lock className="w-3 h-3 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Shimmering Holographic Foil Portrait Insert Tray */}
            <div className="p-3 rounded-xl bg-[#0E1525] text-[#F5EFE2] border border-cyan-400/45 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular text-[10px] font-black uppercase tracking-wider text-[#67E8F9]">
                  ✦ Archival Foil Bio-Photo Tray ({foilOwnedCourierIds.length} Unlocked)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStudioOpen(false);
                    onJumpToTab('shop');
                  }}
                  className="font-mono-tabular text-[10px] font-bold uppercase text-[#E2C275] hover:underline cursor-pointer"
                >
                  Open Foil Mint →
                </button>
              </div>
              {foilOwnedCourierIds.length > 0 ? (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {foilOwnedCourierIds.map((cid) => {
                    const c = COURIER_MAP[cid];
                    if (!c) return null;
                    const val = `foil:${cid}`;
                    const active = profile.avatarId === val;
                    return (
                      <button
                        key={cid}
                        type="button"
                        data-testid={`studio-foil-avatar-${cid}`}
                        onClick={() => {
                          soundFx.playFoilPrismChime();
                          onUpdateProfile({ avatarId: val });
                        }}
                        className={`shrink-0 p-1.5 rounded-lg border flex flex-col items-center gap-1 cursor-pointer ${
                          active
                            ? 'bg-cyan-950/90 border-[#67E8F9] ring-1 ring-[#67E8F9]'
                            : 'bg-white/5 border-white/15 hover:border-[#E2C275]'
                        }`}
                      >
                        <BearerAvatarSvg avatarId={val} className="w-11 h-[52px] rounded" />
                        <span className="font-mono-tabular text-[10px] font-bold text-[#FDE68A]">
                          ✦ {c.name.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[10.5px] text-slate-300">
                  Unlock any Archival Foil Courier via Embassy Summons or the Duty-Free Foil Mint to equip a holographic Special Issue passport photo!
                </p>
              )}
            </div>

            {/* 12 Inked Bearer Avatars + Unlocked Courier Photo Mode */}
            <div>
              <span className="block font-mono-tabular text-[10px] font-bold uppercase text-[#6B5B3E] mb-1.5">
                Bearer Bio Photo (12 Hand-Inked Avatars or Any Unlocked Courier)
              </span>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {BEARER_AVATAR_PRESETS.map((av) => {
                  const active = profile.avatarId === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        onUpdateProfile({ avatarId: av.id });
                      }}
                      className={`p-1.5 rounded-lg border flex flex-col items-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-[#1A2130] text-[#E2C275] border-[#C8A24A]'
                          : 'bg-white text-[#1A2130] border-[#D5C9B0]'
                      }`}
                    >
                      <BearerAvatarSvg avatarId={av.id} className="w-11 h-[52px] rounded" />
                      <span className="font-mono-tabular text-[10px] font-bold truncate w-full text-center">
                        {av.label}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                <span className="shrink-0 font-mono-tabular text-[10px] font-bold uppercase text-[#6B5B3E]">
                  Or Use Courier:
                </span>
                {Object.keys(save.roster).map((cid) => {
                  const c = COURIER_MAP[cid];
                  if (!c) return null;
                  const val = `courier:${cid}`;
                  const active = profile.avatarId === val;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        onUpdateProfile({ avatarId: val });
                      }}
                      className={`shrink-0 px-2 py-1 rounded-md border font-mono-tabular text-[10px] font-bold cursor-pointer ${
                        active
                          ? 'bg-[#1A2130] text-[#E2C275] border-[#C8A24A]'
                          : 'bg-white text-[#1A2130] border-[#D5C9B0]'
                      }`}
                    >
                      {c.name.split(' ')[0]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Featured Support Courier for Friends */}
            <div>
              <label className="block font-mono-tabular text-[10px] font-bold uppercase text-[#6B5B3E] mb-1">
                Featured Consular Showcase Courier (Shared via Passport Code)
              </label>
              <select
                value={profile.showcaseCourierId}
                onChange={(e) => onUpdateProfile({ showcaseCourierId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#C8B998] font-mono-tabular text-xs font-bold"
              >
                {Object.keys(save.roster).map((cid) => {
                  const c = COURIER_MAP[cid];
                  if (!c) return null;
                  return (
                    <option key={cid} value={cid}>
                      {c.name} (Lv.{save.roster[cid].level} · {c.element} {c.role})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#D5C9B0]">
              <button
                type="button"
                data-testid="save-profile-studio-btn"
                onClick={() => {
                  soundFx.playStamp();
                  setStudioOpen(false);
                }}
                className="px-5 py-2.5 rounded-lg bg-[#1A2130] text-[#E2C275] font-mono-tabular text-xs font-black uppercase tracking-wider cursor-pointer"
              >
                Seal &amp; Save Profile
              </button>
            </div>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
};
