import React, { useEffect, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Compass,
  Flame,
  Handshake,
  Keyboard,
  Play,
  Shield,
  Sparkles,
  Stamp,
  Swords,
  UserPlus,
  X,
} from 'lucide-react';
import { soundFx } from '../utils/audio';

interface HandbookModalProps {
  open: boolean;
  onClose: () => void;
  onOpenSynergyManual?: () => void;
  onReplayPrologue?: () => void;
  isGuest?: boolean;
  onOpenAuth?: (tab?: 'signin' | 'signup') => void;
}

type GuideTabId = 'explore' | 'combat' | 'passport' | 'social';

const GUIDE_TABS: {
  id: GuideTabId;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
}[] = [
  { id: 'explore', label: 'Explore & Worlds', shortLabel: 'Explore', icon: <Compass className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'combat', label: 'Combat & Tactics', shortLabel: 'Combat', icon: <Swords className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'passport', label: 'Passport & Foil', shortLabel: 'Passport', icon: <Stamp className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'social', label: 'Friends & Controls', shortLabel: 'Controls', icon: <Keyboard className="w-3.5 h-3.5 shrink-0" /> },
];

const Keycap: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <kbd className="inline-flex items-center justify-center min-w-[24px] px-1.5 py-0.5 rounded border border-[#B8A37E] bg-[#FBF6EA] shadow-[0_1px_0_#B8A37E] font-mono-tabular text-[10px] font-bold text-[#1A2130]">
    {children}
  </kbd>
);

export const HandbookModal: React.FC<HandbookModalProps> = ({
  open,
  onClose,
  onOpenSynergyManual,
  onReplayPrologue,
  isGuest = false,
  onOpenAuth,
}) => {
  const [activeTab, setActiveTab] = useState<GuideTabId>('explore');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        soundFx.playClick();
        onClose();
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
        e.preventDefault();
        setActiveTab((curr) => {
          const idx = GUIDE_TABS.findIndex((t) => t.id === curr);
          const nextIdx =
            e.key === 'ArrowRight'
              ? (idx + 1) % GUIDE_TABS.length
              : (idx - 1 + GUIDE_TABS.length) % GUIDE_TABS.length;
          soundFx.playPageFlip();
          return GUIDE_TABS[nextIdx].id;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 backdrop-blur-sm p-2.5 sm:p-5"
      onClick={() => {
        soundFx.playClick();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Visabound Visual Field Guide"
      data-testid="handbook-modal"
    >
      <div
        className="archival-paper relative w-full max-w-[780px] max-h-[90vh] flex flex-col rounded-xl border-2 border-[#C8B288] shadow-[0_32px_90px_rgba(0,0,0,0.85)] text-[#1A1614] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Archival Header */}
        <div className="bg-gradient-to-b from-[#131D2F] to-[#0D1422] text-[#F6EFE0] border-b-2 border-[#C8A24A] px-4 sm:px-5 pt-3.5 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg border border-[#E2C275]/45 bg-[#1D2B42] flex items-center justify-center text-[#E2C275] shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#E2C275] whitespace-nowrap">
                  VISABOUND · FIELD GUIDE
                </p>
                <h2 className="font-serif-editorial text-lg sm:text-xl font-bold leading-tight text-[#FBF4E4]">
                  Realm Transit Manual &amp; Quick Reference
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onClose();
              }}
              className="w-9 h-9 rounded-md border border-[#E2C275]/35 bg-[#19263D] text-[#E2C275] hover:bg-[#243656] flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Close field guide"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 4 Illustrated Tabs */}
          <div
            role="tablist"
            aria-label="Field Guide Sections"
            className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-1.5"
          >
            {GUIDE_TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`handbook-tab-${t.id}`}
                  onClick={() => {
                    if (activeTab !== t.id) {
                      soundFx.playPageFlip();
                      setActiveTab(t.id);
                    }
                  }}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[38px] rounded-md font-mono-tabular text-[11px] font-bold cursor-pointer ${
                    active
                      ? 'bg-[#D6AF5E] text-[#111927] shadow-sm'
                      : 'bg-[#19253B]/90 text-[#D7CAB0] border border-[#C8A24A]/25 hover:bg-[#233352] hover:text-[#FBF4E4]'
                  }`}
                >
                  {t.icon}
                  <span className="hidden sm:inline whitespace-nowrap">{t.label}</span>
                  <span className="sm:hidden whitespace-nowrap">{t.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto archival-scroll p-4 sm:p-5 space-y-4">
          {activeTab === 'explore' && (
            <div data-testid="handbook-panel-explore" className="space-y-4">
              {/* Visual Voyage Flow Banner */}
              <div className="rounded-xl border border-[#CBB893] bg-[#FAF4E6] p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="font-serif-editorial text-base font-bold text-[#131D2F]">
                    Expedition Loop: Passport → Visa Gate → Sky-Galleon
                  </h3>
                  <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#7A5B22] font-bold">
                    4 Living Worlds
                  </span>
                </div>
                <svg
                  viewBox="0 0 640 78"
                  className="w-full h-auto"
                  role="img"
                  aria-label="Passport to Visa Gate to Sky-Galleon voyage flow"
                >
                  <defs>
                    <marker id="guideArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                      <path d="M 0 1 L 8 5 L 0 9 z" fill="#8C6422" />
                    </marker>
                  </defs>
                  <rect x="6" y="10" width="176" height="58" rx="8" fill="#18263C" stroke="#C8A24A" strokeWidth="1.5" />
                  <text x="94" y="34" textAnchor="middle" fill="#F5E4BC" fontSize="12" fontWeight="700" fontFamily="serif">1. Prepare Passport</text>
                  <text x="94" y="52" textAnchor="middle" fill="#C9D3E4" fontSize="10" fontFamily="monospace">Squad · Pacts · Escort</text>

                  <line x1="186" y1="39" x2="226" y2="39" stroke="#8C6422" strokeWidth="2" markerEnd="url(#guideArrow)" />

                  <rect x="232" y="10" width="176" height="58" rx="8" fill="#2A1F18" stroke="#C8A24A" strokeWidth="1.5" />
                  <text x="320" y="34" textAnchor="middle" fill="#F5E4BC" fontSize="12" fontWeight="700" fontFamily="serif">2. Visa Inspection</text>
                  <text x="320" y="52" textAnchor="middle" fill="#D9C7A6" fontSize="10" fontFamily="monospace">Scan · Stamp · Board</text>

                  <line x1="412" y1="39" x2="452" y2="39" stroke="#8C6422" strokeWidth="2" markerEnd="url(#guideArrow)" />

                  <rect x="458" y="10" width="176" height="58" rx="8" fill="#18342E" stroke="#C8A24A" strokeWidth="1.5" />
                  <text x="546" y="34" textAnchor="middle" fill="#F5E4BC" fontSize="12" fontWeight="700" fontFamily="serif">3. Sky-Galleon Atlas</text>
                  <text x="546" y="52" textAnchor="middle" fill="#BDE0D4" fontSize="10" fontFamily="monospace">3D Planet Fog-of-War</text>
                </svg>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#D4C5A6] bg-[#FDFBF6] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-serif-editorial text-sm font-bold text-[#131D2F]">
                      3-Ring Fog of War &amp; Scout Flares
                    </h4>
                    <Keycap>F</Keycap>
                  </div>
                  <p className="text-xs text-[#433A2E] leading-relaxed">
                    Every World map starts veiled under living cloud cover. Nodes reveal across{' '}
                    <strong>3 visibility rings</strong>: <em>Cleared</em> (full terrain),{' '}
                    <em>Adjacent</em> (selectable destinations), and <em>Veiled</em> (unexplored).
                    Fire a <strong>Scout Flare</strong> to illuminate hidden Elites, Sanctuaries,
                    and Shrines across the globe before plotting your route.
                  </p>
                </div>

                <div className="rounded-xl border border-[#D4C5A6] bg-[#FDFBF6] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-serif-editorial text-sm font-bold text-[#131D2F]">
                      3/3 World Clearance &amp; Hazard Tiers
                    </h4>
                    <span className="font-mono-tabular text-[10px] font-bold px-2 py-0.5 rounded bg-[#18263C] text-[#E2C275]">
                      H1–H5
                    </span>
                  </div>
                  <p className="text-xs text-[#433A2E] leading-relaxed">
                    To unlock the next Realm, complete all <strong>3 World Missions</strong>:
                    Field Readiness (clear encounters), Tactical Mastery (defeat an Elite), and
                    Sovereign Defeated (beat the World Boss). Press <Keycap>P</Keycap> mid-run to
                    inspect your <strong>Pocket Passport</strong>, and raise Hazard Tiers{' '}
                    <strong>H1–H5</strong> for steeper rewards.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'combat' && (
            <div data-testid="handbook-panel-combat" className="space-y-4">
              {/* 3-Rank Formation + 4-Element Wheel */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#CBB893] bg-[#FAF4E6] p-3.5 space-y-2">
                  <h3 className="font-serif-editorial text-sm font-bold text-[#131D2F]">
                    3-Rank Formation, Hazards &amp; Collision
                  </h3>
                  <svg viewBox="0 0 300 72" className="w-full h-auto" role="img" aria-label="Three rank tactical formation">
                    <rect x="6" y="10" width="84" height="50" rx="6" fill="#1F2E46" stroke="#C8A24A" />
                    <text x="48" y="32" textAnchor="middle" fill="#F6E6BC" fontSize="11" fontWeight="700">RANK 1</text>
                    <text x="48" y="48" textAnchor="middle" fill="#C7D2E2" fontSize="9.5">Vanguard</text>

                    <rect x="108" y="10" width="84" height="50" rx="6" fill="#2A3A54" stroke="#B8A37E" />
                    <text x="150" y="32" textAnchor="middle" fill="#F6E6BC" fontSize="11" fontWeight="700">RANK 2</text>
                    <text x="150" y="48" textAnchor="middle" fill="#C7D2E2" fontSize="9.5">Midguard</text>

                    <rect x="210" y="10" width="84" height="50" rx="6" fill="#354663" stroke="#B8A37E" />
                    <text x="252" y="32" textAnchor="middle" fill="#F6E6BC" fontSize="11" fontWeight="700">RANK 3</text>
                    <text x="252" y="48" textAnchor="middle" fill="#C7D2E2" fontSize="9.5">Rearguard</text>
                  </svg>
                  <p className="text-xs text-[#433A2E] leading-relaxed">
                    Every skill specifies launch &amp; target ranks. <strong>Push</strong> or{' '}
                    <strong>Pull</strong> foes into Row Hazards or into each other to deal bonus{' '}
                    <strong>Collision</strong> damage and disrupt formations.
                  </p>
                </div>

                <div className="rounded-xl border border-[#CBB893] bg-[#FAF4E6] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif-editorial text-sm font-bold text-[#131D2F]">
                      4 Elements, Reactions &amp; Guard Breach
                    </h3>
                    <Flame className="w-4 h-4 text-[#B45309]" />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 font-mono-tabular text-[11px] font-bold">
                    <div className="rounded px-2.5 py-1.5 bg-[#FDECE8] border border-[#DFACA2] text-[#8E261B]">
                      Ember · Burn
                    </div>
                    <div className="rounded px-2.5 py-1.5 bg-[#EAF3FD] border border-[#A8C8EA] text-[#1B4B7D]">
                      Frost · Chill
                    </div>
                    <div className="rounded px-2.5 py-1.5 bg-[#FDF7E3] border border-[#DFC77D] text-[#7D5710]">
                      Volt · Charge
                    </div>
                    <div className="rounded px-2.5 py-1.5 bg-[#E9F6EE] border border-[#9CCDB0] text-[#1A5938]">
                      Verdant · Spore
                    </div>
                  </div>
                  <p className="text-xs text-[#433A2E] leading-relaxed">
                    Combine contrasting Elements to detonate <strong>Reactions</strong> (Thermal
                    Shock, Overload, Bloom, Superconduct). Drain enemy Guard pips to trigger{' '}
                    <strong>STAGGERED</strong> (+35% damage) and a <strong>0-Aether Relay</strong>!
                  </p>
                </div>
              </div>

              {/* Counter-Parry, Riposte & Brace */}
              <div className="rounded-xl border border-[#D4C5A6] bg-[#FDFBF6] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[#1E3A5F]" />
                    <h4 className="font-serif-editorial text-sm font-bold text-[#131D2F]">
                      Counter-Parry, ⚠ RIPOSTE &amp; Brace &amp; Shift
                    </h4>
                  </div>
                  <p className="text-xs text-[#433A2E] leading-relaxed">
                    Watch the enemy intent banner. Foes holding a <strong>Counter-Stance</strong>{' '}
                    flash <span className="font-mono-tabular font-bold text-[#9E2B25]">⚠ RIPOSTE</span>{' '}
                    on direct hits—bypass them with AoE, buffs, or Guard Breach. Need breathing room?
                    Press <Keycap>4</Keycap> for <strong>Brace &amp; Shift</strong> (+Shield,
                    reposition safely, and +1 Aether).
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'passport' && (
            <div data-testid="handbook-panel-passport" className="space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#CBB893] bg-[#FAF4E6] p-4 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#9A6D1F]" />
                    <h3 className="font-serif-editorial text-sm font-bold text-[#131D2F]">
                      Embassy Summons &amp; Archival Foil
                    </h3>
                  </div>
                  <p className="text-xs text-[#433A2E] leading-relaxed">
                    Recruit <strong>32 Couriers</strong> across 4 Divisions using Mint Marks or
                    Vouchers. Every summon has a <strong>4% Archival Foil (Shiny)</strong> rate
                    (guaranteed at 40 pity), or craft Foil directly using <strong>12 Foil Shards</strong>.
                    Equip any Foil Courier as your shimmering <strong>Foil Bio-Photo</strong>!
                  </p>
                </div>

                <div className="rounded-xl border border-[#CBB893] bg-[#FAF4E6] p-4 space-y-1.5">
                  <h3 className="font-serif-editorial text-sm font-bold text-[#131D2F]">
                    Duty-Free Exchange &amp; Re-Audit Desk
                  </h3>
                  <p className="text-xs text-[#433A2E] leading-relaxed">
                    Visit <strong>Duty-Free</strong> daily for discounted Scout Flares, Audit Ink,
                    Foil Shards, and Cover Atelier trims. Spend Audit Ink at the{' '}
                    <strong>Re-Audit Desk</strong> to roll 6-stat grades (<strong>D to S+</strong>),
                    Wax-Lock prized Traits, and fuse Relics in the <strong>Synthesis Forge</strong>.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#D4C5A6] bg-[#FDFBF6] p-4 space-y-1.5">
                <h4 className="font-serif-editorial text-sm font-bold text-[#131D2F]">
                  48 Visa Stamps, 3 Travel Itineraries &amp; Consular Account Vault
                </h4>
                <p className="text-xs text-[#433A2E] leading-relaxed">
                  Collect <strong>48 permanent Visa Stamps</strong>—including{' '}
                  <strong>12 hidden Declassified Stamps</strong> discovered through mastery feats—and
                  save <strong>3 instant Travel Itineraries</strong> on your Identity spread. Sign in
                  to the <strong>Consular Account Vault</strong> to cloud-sync your entire Passport
                  and lock ownership of your unique Passport Serial ID.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'social' && (
            <div data-testid="handbook-panel-social" className="space-y-4">
              {/* Real Diplomatic Registry */}
              <div className="rounded-xl border border-[#CBB893] bg-[#FAF4E6] p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Handshake className="w-4 h-4 text-[#8C6422]" />
                  <h3 className="font-serif-editorial text-sm font-bold text-[#131D2F]">
                    Real Diplomatic Registry &amp; Connected Modes
                  </h3>
                </div>
                <p className="text-xs text-[#433A2E] leading-relaxed">
                  Every friend in your Registry is a real player—zero bots. Add fellow Envoys via
                  their short <strong>Passport Serial ID</strong> (<code>VB-2026-XXXX</code>) or
                  portable <strong>Cross-Device Share Code</strong> (<code>VB-…</code>). Unlock{' '}
                  <strong>Escort Support</strong>, <strong>3v3 Calibration Duels</strong>,{' '}
                  <strong>Joint or Solo Titan Raids</strong>, <strong>Mirror Sparring</strong>,
                  and <strong>Daily Postcards</strong> (+Mint Marks &amp; Audit Ink).
                </p>
              </div>

              {/* Compact 3-Column Keyboard Cheat Sheet */}
              <div className="rounded-xl border border-[#D4C5A6] bg-[#FDFBF6] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-serif-editorial text-sm font-bold text-[#131D2F]">
                    Full Keyboard Controls Cheat Sheet
                  </h4>
                  <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#6A5C48]">
                    100% Keyboard Playable
                  </span>
                </div>
                <div className="grid sm:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-lg border border-[#E3D7BE] bg-[#FAF5EA] p-3 space-y-1.5">
                    <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#7A5B22]">
                      Planet Map
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#433A2E]">Move / Select</span>
                      <span className="flex gap-1"><Keycap>WASD</Keycap><Keycap>←↑↓→</Keycap></span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#433A2E]">Enter Node</span>
                      <Keycap>Enter</Keycap>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#433A2E]">Scout Flare</span>
                      <Keycap>F</Keycap>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#433A2E]">Pocket Passport</span>
                      <Keycap>P</Keycap>
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#E3D7BE] bg-[#FAF5EA] p-3 space-y-1.5">
                    <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#7A5B22]">
                      Battle Arena
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#433A2E]">Select Skill</span>
                      <span className="flex gap-1"><Keycap>1</Keycap><Keycap>2</Keycap><Keycap>3</Keycap></span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#433A2E]">Brace &amp; Shift</span>
                      <Keycap>4</Keycap>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#433A2E]">Target / Courier</span>
                      <span className="flex gap-1"><Keycap>←→</Keycap><Keycap>Tab</Keycap></span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#433A2E]">Execute / Speed</span>
                      <span className="flex gap-1"><Keycap>Space</Keycap><Keycap>X</Keycap></span>
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#E3D7BE] bg-[#FAF5EA] p-3 space-y-1.5">
                    <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#7A5B22]">
                      Passport &amp; Modals
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#433A2E]">Flip Spreads</span>
                      <span className="flex gap-1"><Keycap>[</Keycap><Keycap>]</Keycap></span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#433A2E]">Alt Flip</span>
                      <Keycap>Alt+←/→</Keycap>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#433A2E]">Guide Tabs</span>
                      <Keycap>← / →</Keycap>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#433A2E]">Close Dialog</span>
                      <Keycap>Esc</Keycap>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Shortcuts */}
        <div className="px-4 sm:px-5 py-3 bg-[#F0E6D2] border-t border-[#D2C1A1] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {onOpenSynergyManual && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playPageFlip();
                  onClose();
                  onOpenSynergyManual();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-md bg-[#18263C] text-[#FDE68A] hover:bg-[#223554] font-mono-tabular text-[11px] font-bold cursor-pointer"
              >
                <BookMarked className="w-3.5 h-3.5" />
                <span>Open Skill &amp; Synergy Manual</span>
              </button>
            )}
            {onReplayPrologue && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playPageFlip();
                  onClose();
                  onReplayPrologue();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-md bg-white border border-[#C6B38E] text-[#1A2130] hover:bg-[#FAF5EA] font-mono-tabular text-[11px] font-bold cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 text-[#8C6422]" />
                <span>Replay Story Prologue</span>
              </button>
            )}
            {isGuest && onOpenAuth && (
              <button
                type="button"
                data-testid="handbook-auth-btn"
                onClick={() => {
                  soundFx.playClick();
                  onClose();
                  onOpenAuth('signup');
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-md border border-[#96702D] bg-[#FBF3DF] text-[#5C4112] hover:bg-[#F5E6C2] font-mono-tabular text-[11px] font-bold cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Sign In / Create Account</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="px-3.5 py-1.5 min-h-[38px] rounded-md bg-[#131D2F] text-[#F5E4BC] hover:bg-[#1E2E48] font-mono-tabular text-[11px] font-bold uppercase tracking-wider cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
