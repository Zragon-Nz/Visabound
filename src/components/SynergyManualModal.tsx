import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BookMarked,
  Flame,
  Search,
  Shield,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import {
  ELEMENTAL_REACTIONS,
  ELEMENT_META,
  WORLD_MAP,
  WORLD_RANK_HAZARDS,
} from '../game/data';
import { ElementType, WorldId } from '../game/types';
import { soundFx } from '../utils/audio';
import { ElementIcon } from './ArtAssets';

interface SynergyManualModalProps {
  open: boolean;
  onClose: () => void;
  initialTab?: 'elements' | 'formation' | 'glossary';
}

type ManualTab = 'elements' | 'formation' | 'glossary';

interface GlossaryEntry {
  term: string;
  tag: string;
  color: string;
  summary: string;
}

const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Burn (BRN)',
    tag: 'Cinder DoT',
    color: '#F97316',
    summary: 'Deals fire damage each turn. Hit with Frost for Thermal Shock or Verdant for Wildfire Detonation.',
  },
  {
    term: 'Frost / Chill (FRS)',
    tag: 'Frost Debuff',
    color: '#38BDF8',
    summary: 'Reduces target ATK by 15%. Pair with Burn for Thermal Shock or Verdant for Permafrost Root.',
  },
  {
    term: 'Venom (VNM)',
    tag: 'Verdant DoT',
    color: '#34D399',
    summary: 'Deals stacking poison damage each enemy turn. Detonates with Cinder for Wildfire AoE.',
  },
  {
    term: 'Root (ROOT)',
    tag: 'Verdant Control',
    color: '#10B981',
    summary: 'Locks an enemy in place for 1 turn, canceling displacement and reducing ATK by 15%.',
  },
  {
    term: 'Bleed (BLD)',
    tag: 'Physical DoT',
    color: '#F43F5E',
    summary: 'Stacking crimson wound damage that ticks every turn until cleansed or expired.',
  },
  {
    term: 'Mark (MARK)',
    tag: 'Vulnerability',
    color: '#EAB308',
    summary: 'Marked units take +25% bonus damage from all incoming attacks.',
  },
  {
    term: 'Braced (BRC)',
    tag: '0-Aether Guard',
    color: '#60A5FA',
    summary: 'Gained via Brace & Shift: reduces incoming damage by 35% for 1 turn and adds a Shield.',
  },
  {
    term: 'Counter / Riposte',
    tag: 'Defensive',
    color: '#818CF8',
    summary: 'Automatically strikes back when hit by a hostile attack during the enemy phase.',
  },
  {
    term: 'Guard Breach (Stagger)',
    tag: 'Core Mechanic',
    color: '#E2C275',
    summary: 'Depleting all Guard Pips cancels the enemy turn, boosts damage taken by +35%, and opens a free RELAY!',
  },
  {
    term: 'Follow-Up Relay',
    tag: '0-Aether Assist',
    color: '#F59E0B',
    summary: 'Triggered on Guard Breach or Elemental Reaction: pick a standing ally to deal a free 60% ATK strike (+15% at Bond Lv.5).',
  },
  {
    term: 'Audit Stress (0–100)',
    tag: 'Resolve',
    color: '#A855F7',
    summary: 'At 100 Stress, roll a Verdict: 70% Sanctioned (-15% ATK) or 30% Diplomatic Resolve (+20% ATK & +50% Ult).',
  },
  {
    term: 'World Rank Hazard',
    tag: 'Terrain Tile',
    color: '#EF4444',
    summary: 'Each World energizes one enemy rank tile. Push or pull a foe onto it for bonus damage and status effects.',
  },
];

export const SynergyManualModal: React.FC<SynergyManualModalProps> = ({
  open,
  onClose,
  initialTab = 'elements',
}) => {
  const [tab, setTab] = useState<ManualTab>(initialTab);
  const [query, setQuery] = useState('');

  const filteredGlossary = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GLOSSARY_ENTRIES;
    return GLOSSARY_ENTRIES.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        g.tag.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        soundFx.playClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const elements: ElementType[] = ['Cinder', 'Verdant', 'Frost', 'Chrono'];
  const worldIds: WorldId[] = ['world-1', 'world-2', 'world-3', 'world-4'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Skill and Synergy Manual"
      data-testid="synergy-manual-modal"
    >
      <div className="archival-paper relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-xl border-2 border-[#C8A24A] shadow-[0_32px_95px_rgba(0,0,0,0.88)] text-[#1A1614] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0E1525] text-[#F6F2E9] border-b border-[#E2C275]/45">
          <div className="flex items-center gap-2.5">
            <BookMarked className="w-5 h-5 text-[#E2C275]" />
            <div>
              <p className="font-mono-tabular text-[9px] uppercase tracking-[0.24em] text-[#E2C275]">
                VISABOUND TACTICAL CODEX · V7.0
              </p>
              <h2 className="font-serif-editorial text-lg sm:text-xl font-bold leading-tight">
                Skill &amp; Synergy Manual
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            data-testid="close-synergy-manual-btn"
            className="p-1.5 rounded-md border border-[#E2C275]/35 text-[#E2C275] hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close Skill and Synergy Manual"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Interactive Tabs */}
        <div className="flex flex-wrap gap-1.5 px-5 py-2.5 bg-[#EBE3D2] border-b border-[#D5C9B0]">
          {[
            { id: 'elements' as const, label: '4-Element Wheel & Reactions', icon: Flame },
            { id: 'formation' as const, label: 'Formation, Relay & Hazards', icon: ArrowLeftRight },
            { id: 'glossary' as const, label: 'Status & Keyword Glossary', icon: Search },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  soundFx.playPageFlip();
                  setTab(t.id);
                }}
                data-testid={`synergy-tab-${t.id}`}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-mono-tabular text-[10px] sm:text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0E1525] text-[#E2C275] shadow-sm'
                    : 'bg-[#F6F2E9] text-[#4C556A] hover:text-[#0E1525] border border-[#D5C9B0]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto archival-scroll p-5 sm:p-6 space-y-5">
          {/* TAB 1: 4-ELEMENT WHEEL & REACTION MATRIX */}
          {tab === 'elements' && (
            <>
              <div className="grid md:grid-cols-[260px_1fr] gap-4 items-center p-4 rounded-xl bg-[#0E1525] text-[#F6F2E9] border border-[#C8A24A]/55">
                {/* Visual 4-Element Triangle SVG */}
                <div className="flex flex-col items-center">
                  <svg viewBox="0 0 240 200" className="w-56 h-44">
                    <defs>
                      <marker id="synArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 1 L 8 5 L 0 9 z" fill="#E2C275" />
                      </marker>
                    </defs>
                    {/* Triangle Advantage Arrows: Cinder -> Verdant -> Frost -> Cinder */}
                    <path d="M 136 44 Q 176 74 182 128" fill="none" stroke="#E2C275" strokeWidth="2.4" markerEnd="url(#synArrow)" />
                    <path d="M 164 156 Q 120 176 76 156" fill="none" stroke="#E2C275" strokeWidth="2.4" markerEnd="url(#synArrow)" />
                    <path d="M 58 128 Q 64 74 104 44" fill="none" stroke="#E2C275" strokeWidth="2.4" markerEnd="url(#synArrow)" />

                    {/* Top: Cinder */}
                    <circle cx="120" cy="36" r="24" fill="#7C2D12" stroke="#F97316" strokeWidth="2.5" />
                    <text x="120" y="34" textAnchor="middle" fill="#FED7AA" fontSize="10" fontWeight="800" fontFamily="monospace">CINDER</text>
                    <text x="120" y="46" textAnchor="middle" fill="#FDBA74" fontSize="8" fontFamily="monospace">FIRE</text>

                    {/* Right: Verdant */}
                    <circle cx="188" cy="148" r="24" fill="#064E3B" stroke="#34D399" strokeWidth="2.5" />
                    <text x="188" y="146" textAnchor="middle" fill="#A7F3D0" fontSize="9.5" fontWeight="800" fontFamily="monospace">VERDANT</text>
                    <text x="188" y="158" textAnchor="middle" fill="#6EE7B7" fontSize="8" fontFamily="monospace">THORN</text>

                    {/* Left: Frost */}
                    <circle cx="52" cy="148" r="24" fill="#0C4A6E" stroke="#38BDF8" strokeWidth="2.5" />
                    <text x="52" y="146" textAnchor="middle" fill="#BAE6FD" fontSize="10" fontWeight="800" fontFamily="monospace">FROST</text>
                    <text x="52" y="158" textAnchor="middle" fill="#7DD3FC" fontSize="8" fontFamily="monospace">ICE</text>

                    {/* Center: Chrono Catalyst */}
                    <circle cx="120" cy="112" r="22" fill="#422006" stroke="#EAB308" strokeWidth="2.2" strokeDasharray="4 2" />
                    <text x="120" y="110" textAnchor="middle" fill="#FEF08A" fontSize="9.5" fontWeight="800" fontFamily="monospace">CHRONO</text>
                    <text x="120" y="122" textAnchor="middle" fill="#FDE047" fontSize="7.5" fontFamily="monospace">+15% BOSS</text>
                  </svg>
                </div>

                {/* Element Breakdown */}
                <div className="space-y-2.5">
                  <div className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#E2C275] font-bold">
                    4-Element Advantage Rules
                  </div>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    Striking an elemental advantage deals <strong className="text-amber-300">+25% DMG</strong> and strips{' '}
                    <strong className="text-amber-300">+1 extra Guard Pip</strong>. Resisted hits deal{' '}
                    <strong className="text-slate-300">-20% DMG</strong>. <strong className="text-yellow-300">Chrono</strong> is
                    always neutral and gains <strong className="text-yellow-300">+15% DMG vs Sovereign Bosses</strong>.
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {elements.map((el) => {
                      const meta = ELEMENT_META[el];
                      return (
                        <div
                          key={el}
                          className="p-2 rounded-lg bg-white/6 border border-white/12 flex items-start gap-2"
                        >
                          <ElementIcon element={el} className="w-4 h-4 shrink-0 mt-0.5" />
                          <div className="text-[11px] leading-tight">
                            <div className="font-bold" style={{ color: meta.colorHex }}>
                              {meta.label}
                            </div>
                            <div className="text-[10px] text-slate-300 mt-0.5">
                              Strong vs {meta.beats}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 4 Elemental Reactions Matrix */}
              <div>
                <div className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#8C6B28] font-bold mb-2.5">
                  4 Elemental Reactions (Trigger Free Follow-Up RELAY!)
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {ELEMENTAL_REACTIONS.map((rx) => (
                    <div
                      key={rx.id}
                      className="p-3.5 rounded-lg bg-[#FDFBF6] border-2 border-[#D5C9B0] flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif-editorial text-sm font-bold text-[#0E1525]">
                          {rx.name}
                        </span>
                        <span
                          className="px-2 py-0.5 rounded font-mono-tabular text-[9px] font-black uppercase text-[#0E1525]"
                          style={{ backgroundColor: rx.accentHex }}
                        >
                          {rx.triggerFormula}
                        </span>
                      </div>
                      <p className="text-xs text-[#3A342C] leading-snug">{rx.effectSummary}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* TAB 2: FORMATION, RELAY & WORLD HAZARDS */}
          {tab === 'formation' && (
            <>
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-lg bg-[#FDFBF6] border-2 border-[#D5C9B0]">
                  <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] font-black uppercase text-amber-800 mb-1.5">
                    <Swords className="w-3.5 h-3.5" />
                    <span>3-Rank Formation</span>
                  </div>
                  <p className="text-xs text-[#3A342C] leading-relaxed">
                    <strong>Rank 1 (Front)</strong> intercepts melee strikes and takes +10% melee impact.{' '}
                    <strong>Rank 3 (Back)</strong> grants Couriers <strong>+10% Crit</strong> on Ranged &amp; Arcane skills.
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-[#0E1525] text-[#F6F2E9] border-2 border-[#E2C275]/60">
                  <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] font-black uppercase text-[#E2C275] mb-1.5">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Follow-Up Relay!</span>
                  </div>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    Triggering a <strong>Guard Breach</strong> or <strong>Elemental Reaction</strong> opens a free{' '}
                    <strong>0-Aether RELAY</strong>: choose another standing Courier to fire an immediate 60% ATK assist strike!
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-[#FDFBF6] border-2 border-[#D5C9B0]">
                  <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] font-black uppercase text-sky-800 mb-1.5">
                    <Shield className="w-3.5 h-3.5" />
                    <span>Brace &amp; Shift (0 AE)</span>
                  </div>
                  <p className="text-xs text-[#3A342C] leading-relaxed">
                    Instead of attacking, spend 0 Aether to gain <strong>Braced (-35% DMG taken)</strong>, gain a DEF Shield,
                    and optionally swap ranks with an adjacent ally.
                  </p>
                </div>
              </div>

              {/* Push/Pull Collisions + World Hazards */}
              <div>
                <div className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#8C6B28] font-bold mb-2.5">
                  World Battlefield Rank Hazards (Push / Pull Enemies Onto Hazard Tiles!)
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {worldIds.map((wid) => {
                    const hz = WORLD_RANK_HAZARDS[wid];
                    const world = WORLD_MAP[wid];
                    return (
                      <div
                        key={wid}
                        className="p-3.5 rounded-lg bg-[#FDFBF6] border-2 border-[#D5C9B0] flex items-start gap-3"
                      >
                        <div
                          className="px-2 py-1.5 rounded-lg shrink-0 flex items-center justify-center font-mono-tabular text-[10px] font-black text-[#0E1525] whitespace-nowrap"
                          style={{ backgroundColor: hz.accentHex }}
                        >
                          {hz.shortTag}
                        </div>
                        <div className="min-w-0">
                          <div className="font-mono-tabular text-[9px] uppercase tracking-wider text-[#8C6B28] font-bold">
                            {world.shortName} · Hazard Tile (+{hz.bonusDamage} DMG)
                          </div>
                          <div className="font-serif-editorial text-sm font-bold text-[#0E1525]">
                            {hz.name}
                          </div>
                          <p className="text-xs text-[#3A342C] leading-snug mt-0.5">
                            {hz.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* TAB 3: SEARCHABLE STATUS & KEYWORD GLOSSARY */}
          {tab === 'glossary' && (
            <div className="space-y-3.5">
              <div className="relative">
                <Search className="w-4 h-4 text-[#7A6B4F] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search statuses, reactions, or combat keywords (e.g. Venom, Root, Relay)..."
                  data-testid="glossary-search-input"
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FDFBF6] border-2 border-[#C8B998] focus:border-[#0E1525] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2C275] text-xs sm:text-sm text-[#1A1614]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                {filteredGlossary.map((item) => (
                  <div
                    key={item.term}
                    className="p-3 rounded-lg bg-[#FDFBF6] border border-[#D5C9B0]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-xs sm:text-sm text-[#0E1525]">
                        {item.term}
                      </span>
                      <span
                        className="px-1.5 py-0.5 rounded font-mono-tabular text-[9px] font-black uppercase text-[#0E1525]"
                        style={{ backgroundColor: item.color }}
                      >
                        {item.tag}
                      </span>
                    </div>
                    <p className="text-xs text-[#3A342C] leading-snug">{item.summary}</p>
                  </div>
                ))}
                {filteredGlossary.length === 0 && (
                  <div className="sm:col-span-2 py-8 text-center text-xs text-[#6B5B3E]">
                    No status or keyword matched &ldquo;{query}&rdquo;.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#EBE3D2] border-t border-[#D5C9B0] flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] text-[#5C6478]">
            <Sparkles className="w-3.5 h-3.5 text-[#8C6B28]" />
            Accessible anytime from the Passport bar or Combat Arena HUD.
          </span>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="px-4 py-1.5 rounded-md bg-[#0E1525] text-[#E2C275] font-mono-tabular text-xs font-bold uppercase tracking-wider hover:bg-[#192540] cursor-pointer"
          >
            Close Manual
          </button>
        </div>
      </div>
    </div>
  );
};
