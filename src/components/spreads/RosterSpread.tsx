import React, { useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  Heart,
  Lock,
  Palette,
  Save,
  Shield,
  Sparkles,
  Star,
  Swords,
  UserCheck,
} from 'lucide-react';
import {
  BOND_LEVEL_PERKS,
  BOND_XP_THRESHOLDS,
  COURIER_MAP,
  COURIERS,
  EQUIPMENT_MAP,
  FOIL_CRAFT_COST_BY_RARITY,
  getBondLevelFromXp,
  getCourierBondLore,
  TRAIT_MAP,
  TRAIT_RARITY_STYLE,
  WORLD_MAP,
} from '../../game/data';
import {
  computeCourierStats,
  formatDynamicAbilityDescription,
  getCourierTraitIds,
  xpRequiredForLevel,
} from '../../game/engine';
import {
  CourierBaseStats,
  CourierCosmetic,
  DescriptionMode,
  ElementType,
  PlayerSaveState,
} from '../../game/types';
import { soundFx } from '../../utils/audio';
import { CourierPortraitSvg, ElementIcon, WorldCrestSvg } from '../ArtAssets';
import { FlipLeafHandle, FlipLeafTransition } from '../FlipLeafTransition';
import { ItemArtSvg } from '../ItemAssets';
import { CharacterSprite2D, getFoilCollectorScheme } from '../Sprites2D';

interface RosterSpreadProps {
  save: PlayerSaveState;
  onToggleSquadMember: (courierId: string) => void;
  onUseManual: (courierId: string) => void;
  onEquipSkill: (courierId: string, kind: 'tactical' | 'ultimate', idx: 0 | 1) => void;
  onEquipCharter: (courierId: string, slotIdx: 0 | 1, charterId: string | null) => void;
  onUpdateCosmetic: (courierId: string, cosmetic: Partial<CourierCosmetic>) => void;
  onSetDescriptionMode: (mode: DescriptionMode) => void;
  onSaveItinerary?: (itineraryId: string, name?: string) => void;
  onLoadItinerary?: (itineraryId: string) => void;
  onSetShowcaseCourier?: (courierId: string) => void;
  onToggleFoil?: (courierId: string) => void;
  onCraftFoil?: (courierId: string) => void;
  onSetFoilBioPhoto?: (courierId: string) => void;
}

const STAT_KEYS: (keyof CourierBaseStats)[] = ['str', 'vit', 'res', 'agi', 'arc', 'lck'];
const FRAMES: CourierCosmetic['frame'][] = ['brass', 'cobalt', 'crimson', 'prismatic'];

export const RosterSpread: React.FC<RosterSpreadProps> = ({
  save,
  onToggleSquadMember,
  onUseManual,
  onEquipSkill,
  onEquipCharter,
  onUpdateCosmetic,
  onSetDescriptionMode,
  onSaveItinerary,
  onLoadItinerary,
  onSetShowcaseCourier,
  onToggleFoil,
  onCraftFoil,
  onSetFoilBioPhoto,
}) => {
  const [selectedId, setSelectedId] = useState<string>(save.activeSquad[0] ?? 'kael-vance');
  const [rightTab, setRightTab] = useState<'skills' | 'charters' | 'cosmetic' | 'foil'>('skills');
  const [rightTabDir, setRightTabDir] = useState<'forward' | 'backward'>('forward');
  const [elementFilter, setElementFilter] = useState<'ALL' | ElementType>('ALL');
  const descMode: DescriptionMode = save.settings.descriptionMode ?? 'brief';

  const unlockedIds = save.unlockedStamps.map((s) => s.id);
  const selectedDef = COURIER_MAP[selectedId] ?? COURIERS[0];
  const progress = save.roster[selectedDef.id];
  const isUnlocked = Boolean(progress);
  const inSquadIdx = save.activeSquad.indexOf(selectedDef.id);
  const isInSquad = inSquadIdx >= 0;
  const selectedHasFoil = Boolean(progress?.hasFoil);
  const selectedUseFoil = Boolean(progress?.hasFoil && progress?.useFoil);
  const foilScheme = getFoilCollectorScheme(selectedDef.id);
  const foilCraftCost = FOIL_CRAFT_COST_BY_RARITY[selectedDef.rarity];
  const isFoilBioPhoto = save.profile?.avatarId === `foil:${selectedDef.id}`;
  const rosterFlipRef = useRef<FlipLeafHandle | null>(null);
  const RIGHT_TAB_ORDER = ['skills', 'charters', 'cosmetic', 'foil'] as const;
  const switchRightTab = (next: 'skills' | 'charters' | 'cosmetic' | 'foil') => {
    if (next === rightTab) return;
    rosterFlipRef.current?.captureBeforeFlip();
    const curIdx = RIGHT_TAB_ORDER.indexOf(rightTab);
    const nextIdx = RIGHT_TAB_ORDER.indexOf(next);
    setRightTabDir(nextIdx >= curIdx ? 'forward' : 'backward');
    setRightTab(next);
  };

  const bondState = save.courierBonds?.[selectedDef.id];
  const bondXp = bondState?.xp ?? 0;
  const bondLevel = bondState?.level ?? getBondLevelFromXp(bondXp);
  const nextBondXp = BOND_XP_THRESHOLDS[bondLevel] ?? BOND_XP_THRESHOLDS[BOND_XP_THRESHOLDS.length - 1];
  const bondLoreEntries = getCourierBondLore(selectedDef.name, selectedDef.originWard, bondLevel);
  const bondLore =
    bondLoreEntries[bondLoreEntries.length - 1] ??
    `Complete runs or rest at Campfires with ${selectedDef.name} to unlock Field Bond lore & stat bonuses.`;

  const computed = progress
    ? computeCourierStats(selectedDef, progress, unlockedIds, [], 0, bondLevel)
    : null;
  const traitIds = progress ? getCourierTraitIds(selectedDef, progress) : [selectedDef.innateTraitId];
  const filteredCouriers =
    elementFilter === 'ALL'
      ? COURIERS
      : COURIERS.filter((c) => c.element === elementFilter);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[550px]">
      {/* LEFT PAGE: 32-COURIER ARCHIVAL SLEEVE INDEX */}
      <div className="p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-[#DDD2BC] spine-shadow-left flex flex-col">
        <div className="flex items-center justify-between border-b border-[#D5C9B0] pb-2.5 mb-2.5">
          <div>
            <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
              ROSTER SLEEVES · {Object.keys(save.roster).length} / {COURIERS.length} UNLOCKED
            </p>
            <h2 className="font-serif-editorial text-xl font-bold text-[#0E1525]">
              Diplomatic Courier Manifest
            </h2>
          </div>
          <span className="font-mono-tabular text-[10px] font-bold px-2 py-0.5 rounded bg-[#0E1525] text-[#E2C275]">
            SQUAD {save.activeSquad.length}/3
          </span>
        </div>

        {/* 3 Saved Travel Itineraries (Squad + Pact Presets) */}
        {save.itineraries && save.itineraries.length > 0 && (
          <div className="mb-2.5 p-2 rounded-lg bg-[#EBE3D2]/75 border border-[#D5C9B0] space-y-1">
            <div className="flex items-center justify-between font-mono-tabular text-[10px] font-bold uppercase text-[#6B5B3E]">
              <span className="flex items-center gap-1">
                <Bookmark className="w-3 h-3" />
                Saved Travel Itineraries
              </span>
              <span>Click Load · Save</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {save.itineraries.map((it) => (
                <div key={it.id} className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      onLoadItinerary?.(it.id);
                    }}
                    className="flex-1 min-w-0 px-1.5 py-1 rounded-l bg-[#FDFBF6] border border-[#C8B998] hover:border-[#1A2130] font-mono-tabular text-[10px] font-bold text-[#1A2130] truncate cursor-pointer"
                    title={`Load ${it.name} (${it.squadIds.length} Couriers, ${it.pactIds.length} Pacts)`}
                  >
                    {it.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playStamp();
                      onSaveItinerary?.(it.id);
                    }}
                    className="px-1.5 py-1 rounded-r bg-[#1A2130] text-[#E2C275] hover:bg-[#27324A] cursor-pointer"
                    title={`Save current Squad & Pacts to ${it.name}`}
                  >
                    <Save className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4-Element Roster Filter Strip */}
        <div className="flex flex-wrap gap-1 mb-2.5">
          {(['ALL', 'Cinder', 'Verdant', 'Frost', 'Chrono'] as const).map((el) => (
            <button
              key={el}
              type="button"
              onClick={() => {
                soundFx.playClick();
                setElementFilter(el);
              }}
              className={`px-2 py-1 rounded font-mono-tabular text-[10px] font-bold uppercase cursor-pointer ${
                elementFilter === el
                  ? 'bg-[#0E1525] text-[#E2C275]'
                  : 'bg-[#FDFBF6] text-[#5C6478] border border-[#D5C9B0]'
              }`}
            >
              {el}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 overflow-y-auto archival-scroll max-h-[420px] pr-1">
          {filteredCouriers.map((c) => {
            const prog = save.roster[c.id];
            const owned = Boolean(prog);
            const squadPos = save.activeSquad.indexOf(c.id);
            const active = selectedDef.id === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setSelectedId(c.id);
                }}
                className={`relative p-2 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0E1525] text-[#F6F2E9] border-[#E2C275] shadow-md'
                    : owned
                    ? 'bg-[#FDFBF6] text-[#0E1525] border-[#D5C9B0] hover:border-[#0E1525]'
                    : 'bg-[#EBE3D2]/55 text-[#7A6B4F] border-dashed border-[#C8B998] opacity-65'
                }`}
              >
                <div className="flex items-center gap-2">
                  <CourierPortraitSvg
                    courier={c}
                    frameOverride={prog?.cosmetic.frame}
                    isFoil={Boolean(prog?.hasFoil && prog?.useFoil)}
                    className={`w-10 h-10 rounded shrink-0 ${owned ? '' : 'grayscale opacity-70'}`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tabular text-[10px] font-bold text-amber-600">
                        {'★'.repeat(c.rarity)}
                        {prog?.hasFoil && (
                          <span className="ml-1 text-cyan-600" title="Archival Foil Edition">
                            ✦
                          </span>
                        )}
                      </span>
                      {squadPos >= 0 && (
                        <span className="font-mono-tabular text-[10px] px-1 rounded bg-emerald-600 text-white font-bold">
                          R{squadPos + 1}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-bold truncate leading-tight mt-0.5">
                      {c.name.split(' ')[0]}
                    </div>
                    <div
                      className={`font-mono-tabular text-[10px] truncate ${
                        active ? 'text-[#CBD5E1]' : 'text-[#6B7280]'
                      }`}
                    >
                      {owned ? `Lv.${prog.level} · ${prog.statGrade}` : 'Locked'}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* RIGHT PAGE: COURIER DOSSIER, SKILLS, 2 CHARTER SLOTS & COSMETICS */}
      <div className="p-5 sm:p-5 spine-shadow-right flex flex-col justify-between">
        <div className="space-y-2.5">
          {/* Header Dossier Card */}
          <div className="flex items-start gap-3 pb-2.5 border-b border-[#D5C9B0]">
            <CourierPortraitSvg
              courier={selectedDef}
              frameOverride={progress?.cosmetic.frame}
              isFoil={selectedUseFoil}
              className="w-16 h-16 rounded-lg shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3 className="font-serif-editorial text-xl font-bold text-[#0E1525] truncate">
                    {selectedDef.name}
                  </h3>
                  <ElementIcon element={selectedDef.element} className="w-4 h-4 shrink-0" />
                </div>
                {isUnlocked && (
                  <div className="flex items-center gap-1 shrink-0">
                    {onSetShowcaseCourier && (
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.playStamp();
                          onSetShowcaseCourier(selectedDef.id);
                        }}
                        title="Set as Consular Showcase Courier for Friends"
                        className={`flex items-center gap-1 px-2 py-1 rounded-md font-mono-tabular text-[10px] font-bold uppercase cursor-pointer border ${
                          save.profile?.showcaseCourierId === selectedDef.id
                            ? 'bg-amber-100 text-amber-900 border-amber-400'
                            : 'bg-[#FDFBF6] text-[#5C6478] border-[#D5C9B0] hover:text-[#1A2130]'
                        }`}
                      >
                        <Star className="w-3 h-3" />
                        <span className="hidden sm:inline">
                          {save.profile?.showcaseCourierId === selectedDef.id ? 'Showcase' : 'Feature'}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playStamp();
                        onToggleSquadMember(selectedDef.id);
                      }}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-mono-tabular text-[10px] font-bold uppercase cursor-pointer ${
                        isInSquad
                          ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                          : 'bg-[#0E1525] text-[#E2C275] hover:bg-[#192540]'
                      }`}
                    >
                      {isInSquad ? <Check className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                      <span>{isInSquad ? `Rank ${inSquadIdx + 1}` : 'Assign'}</span>
                    </button>
                  </div>
                )}
              </div>
              <p className="text-xs text-[#5C6478] flex flex-wrap items-center gap-1">
                <span>{selectedDef.title} · {selectedDef.role}</span>
                {selectedDef.originWorld && WORLD_MAP[selectedDef.originWorld] && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#EBE3D2] text-[#1A2130] font-mono-tabular text-[10px] font-bold">
                    <WorldCrestSvg worldId={selectedDef.originWorld} className="w-3 h-3" />
                    {WORLD_MAP[selectedDef.originWorld].shortName}
                  </span>
                )}
              </p>

              {isUnlocked && progress && computed ? (
                <div className="flex flex-wrap items-center gap-2.5 mt-1.5 font-mono-tabular text-[10px] font-bold text-[#0E1525]">
                  <span>LV.{progress.level}</span>
                  <span className="flex items-center gap-0.5 text-emerald-800">
                    <Shield className="w-3 h-3" />
                    {computed.maxHp} HP
                  </span>
                  <span className="flex items-center gap-0.5 text-amber-800">
                    <Swords className="w-3 h-3" />
                    {computed.atk} ATK
                  </span>
                  <span>DEF {computed.def}</span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900">
                    GRADE {progress.statGrade}
                  </span>
                  {progress.endorsement > 0 && (
                    <span className="text-indigo-800">+{progress.endorsement * 10}% ENDORSE</span>
                  )}
                </div>
              ) : (
                <p className="mt-1.5 font-mono-tabular text-[11px] text-amber-800 font-bold flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" />
                  Recruit via Embassy Summons to unlock this Courier.
                </p>
              )}
            </div>
          </div>

          {/* 6-Stat Mini Grid + Field Manual Training Bar */}
          {isUnlocked && progress && computed && (
            <div className="grid grid-cols-6 gap-1.5 p-2 rounded-lg bg-[#FDFBF6] border border-[#D5C9B0] text-center">
              {STAT_KEYS.map((k) => (
                <div key={k}>
                  <div className="font-mono-tabular text-[10px] uppercase text-[#7A6B4F]">{k}</div>
                  <div className="font-mono-tabular text-xs font-black text-[#0E1525]">
                    {computed.effectiveStats[k]}
                  </div>
                </div>
              ))}
            </div>
          )}

          {isUnlocked && progress && (
            <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#EBE3D2]/75 border border-[#D5C9B0]">
              <div className="flex-1">
                <div className="flex justify-between font-mono-tabular text-[10px] text-[#4C556A] mb-0.5">
                  <span>XP to Lv.{Math.min(20, progress.level + 1)}</span>
                  <span>
                    {progress.level >= 20
                      ? 'MAX'
                      : `${progress.xp}/${xpRequiredForLevel(progress.level)}`}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#D5C9B0] overflow-hidden">
                  <div
                    className="h-full bg-[#0E1525]"
                    style={{
                      width: `${
                        progress.level >= 20
                          ? 100
                          : Math.min(100, (progress.xp / xpRequiredForLevel(progress.level)) * 100)
                      }%`,
                    }}
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={save.fieldManuals <= 0 || progress.level >= 20}
                onClick={() => {
                  soundFx.playSupport();
                  onUseManual(selectedDef.id);
                }}
                className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#0E1525] text-[#E2C275] font-mono-tabular text-[10px] font-bold uppercase disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <BookOpen className="w-3 h-3" />
                <span>Train ({save.fieldManuals})</span>
              </button>
            </div>
          )}

          {/* Field Bond (Lv. 1-5) Progression & Lore Strip */}
          {isUnlocked && (
            <div className="px-3 py-2 rounded-lg bg-rose-50/75 border border-rose-200 space-y-1">
              <div className="flex items-center justify-between gap-2 font-mono-tabular text-[10px]">
                <span className="inline-flex items-center gap-1 font-black text-rose-900 uppercase">
                  <Heart className="w-3 h-3 fill-rose-600 text-rose-600" />
                  Field Bond Lv.{bondLevel}/5
                </span>
                <span className="text-rose-800 font-bold">
                  {BOND_LEVEL_PERKS[bondLevel]?.label ?? 'Field Acquaintance'} · {bondXp}/{nextBondXp} XP
                </span>
              </div>
              <p className="text-[10px] text-[#4A3F32] italic leading-snug">{bondLore}</p>
            </div>
          )}

          {/* Sub-tabs + 1-Click Brief | Specific Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'skills', label: 'Skills & Traits' },
                  { id: 'charters', label: 'Charters (2)' },
                  { id: 'cosmetic', label: 'Style' },
                  { id: 'foil', label: selectedHasFoil ? '✦ Foil Ed.' : 'Foil Ed.' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`roster-subtab-${t.id}`}
                  onClick={() => {
                    soundFx.playPageFlip();
                    switchRightTab(t.id);
                  }}
                  className={`px-2.5 py-1 rounded-md font-mono-tabular text-[10px] font-bold uppercase cursor-pointer ${
                    rightTab === t.id
                      ? 'bg-[#1A2130] text-[#E2C275]'
                      : 'bg-[#FDFBF6] text-[#4C556A] border border-[#D5C9B0]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex items-center rounded-md border border-[#C8B998] overflow-hidden bg-[#FDFBF6]">
              {(['brief', 'specific'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    onSetDescriptionMode(m);
                  }}
                  className={`px-2 py-0.5 font-mono-tabular text-[10px] font-bold uppercase cursor-pointer ${
                    descMode === m ? 'bg-[#1A2130] text-[#E2C275]' : 'text-[#5C6478]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <FlipLeafTransition
            ref={rosterFlipRef}
            pageKey={rightTab}
            direction={rightTabDir}
            mode="single"
            reducedMotion={save.settings.vfxIntensity === 'reduced'}
          >
          <div key={selectedDef.id} className="animate-dossier-swap">
          {/* SUB-TAB 1: SKILLS & TRAITS */}
          {rightTab === 'skills' && (
            <div className="space-y-2 max-h-[305px] overflow-y-auto archival-scroll pr-1">
              {/* Special Passive */}
              <div className="p-2.5 rounded-lg bg-amber-50/90 border border-amber-300 text-xs">
                <div className="font-mono-tabular text-[10px] font-black uppercase text-amber-900 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  <span>Passive · {selectedDef.specialAbility.name}</span>
                </div>
                <p className="text-[11px] text-[#374151] mt-0.5">
                  {selectedDef.specialAbility.description}
                </p>
              </div>

              {/* Tactical Selector */}
              <div className="grid grid-cols-2 gap-2">
                {selectedDef.tacticals.map((tac, idx) => {
                  const locked = idx === 1 && (!progress || progress.level < 4);
                  const active = progress?.equippedTacticalIdx === idx;
                  const desc = formatDynamicAbilityDescription(
                    tac,
                    computed ?? { atk: selectedDef.baseAtk, def: selectedDef.baseDef },
                    traitIds,
                    [],
                    selectedDef.role,
                    descMode
                  );
                  return (
                    <button
                      key={tac.id}
                      type="button"
                      disabled={!isUnlocked || locked}
                      onClick={() => {
                        soundFx.playClick();
                        onEquipSkill(selectedDef.id, 'tactical', idx as 0 | 1);
                      }}
                      className={`p-2 rounded-lg border text-left transition-all ${
                        active
                          ? 'bg-[#0E1525] text-[#F6F2E9] border-[#E2C275]'
                          : 'bg-[#FDFBF6] text-[#0E1525] border-[#D5C9B0]'
                      } ${locked ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      <div className="flex justify-between font-mono-tabular text-[10px] uppercase font-bold">
                        <span className={active ? 'text-[#E2C275]' : 'text-indigo-800'}>
                          Tac {idx + 1} · {tac.aetherCost} AE
                        </span>
                        {locked && <span>Lv.4</span>}
                      </div>
                      <div className="text-[11px] font-bold mt-0.5">{tac.name}</div>
                      <p className={`text-[10px] leading-snug mt-0.5 ${active ? 'text-[#CBD5E1]' : 'text-[#5C6478]'}`}>
                        {desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Ultimate Selector */}
              <div className="grid grid-cols-2 gap-2">
                {selectedDef.ultimates.map((ult, idx) => {
                  const locked = idx === 1 && (!progress || progress.level < 8);
                  const active = progress?.equippedUltIdx === idx;
                  const desc = formatDynamicAbilityDescription(
                    ult,
                    computed ?? { atk: selectedDef.baseAtk, def: selectedDef.baseDef },
                    traitIds,
                    [],
                    selectedDef.role,
                    descMode
                  );
                  return (
                    <button
                      key={ult.id}
                      type="button"
                      disabled={!isUnlocked || locked}
                      onClick={() => {
                        soundFx.playClick();
                        onEquipSkill(selectedDef.id, 'ultimate', idx as 0 | 1);
                      }}
                      className={`p-2 rounded-lg border text-left transition-all ${
                        active
                          ? 'bg-[#0E1525] text-[#F6F2E9] border-[#E2C275]'
                          : 'bg-[#FDFBF6] text-[#0E1525] border-[#D5C9B0]'
                      } ${locked ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      <div className="flex justify-between font-mono-tabular text-[10px] uppercase font-bold">
                        <span className={active ? 'text-[#E2C275]' : 'text-amber-800'}>
                          Ult {idx + 1} · 100%
                        </span>
                        {locked && <span>Lv.8</span>}
                      </div>
                      <div className="text-[11px] font-bold mt-0.5">{ult.name}</div>
                      <p className={`text-[10px] leading-snug mt-0.5 ${active ? 'text-[#CBD5E1]' : 'text-[#5C6478]'}`}>
                        {desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Traits Summary with Rarity Color Coding */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {traitIds.map((tid) => {
                  const t = TRAIT_MAP[tid];
                  if (!t) return null;
                  const rStyle = TRAIT_RARITY_STYLE[t.rarity];
                  return (
                    <span
                      key={tid}
                      title={`${t.rarity}: ${t.description}`}
                      className={`px-2 py-0.5 rounded border font-mono-tabular text-[10px] font-bold ${rStyle.bg} ${rStyle.border} ${rStyle.text}`}
                    >
                      [{t.rarity}] {t.name}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* SUB-TAB 2: 2 PERMANENT EQUIPMENT CHARTER SLOTS */}
          {rightTab === 'charters' && isUnlocked && progress && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                {([0, 1] as const).map((slotIdx) => {
                  const eqId = progress.equippedSeals[slotIdx];
                  const eq = eqId ? EQUIPMENT_MAP[eqId] : null;
                  return (
                    <div
                      key={slotIdx}
                      className="p-2.5 rounded-lg bg-[#FDFBF6] border border-[#D5C9B0]"
                    >
                      <div className="flex items-center justify-between font-mono-tabular text-[10px] uppercase text-[#7A6B4F] mb-1">
                        <span>Charter Slot {slotIdx + 1}</span>
                        {eq && (
                          <button
                            type="button"
                            onClick={() => {
                              soundFx.playClick();
                              onEquipCharter(selectedDef.id, slotIdx, null);
                            }}
                            className="text-red-700 hover:underline font-bold cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      {eq ? (
                        <div className="flex items-center gap-2">
                          <ItemArtSvg artId={eq.artId} className="w-8 h-8 rounded shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-[#0E1525] truncate">
                              {eq.name}
                            </div>
                            <div className="text-[10px] text-[#5C6478] leading-tight">
                              {eq.description}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-[11px] text-[#7A6B4F] italic py-2">
                          Empty — click below to equip
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5 max-h-[155px] overflow-y-auto archival-scroll pr-1">
                <p className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#7A6B4F]">
                  Owned Equipment Charters ({save.equipmentInventory.length})
                </p>
                {save.equipmentInventory.map((cid) => {
                  const eq = EQUIPMENT_MAP[cid];
                  if (!eq) return null;
                  const equippedHere = progress.equippedSeals.includes(cid);
                  return (
                    <div
                      key={cid}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#FDFBF6] border border-[#D5C9B0]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ItemArtSvg artId={eq.artId} className="w-7 h-7 rounded shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-[#0E1525] truncate">
                            {eq.name}
                          </div>
                          <div className="text-[10px] text-[#5C6478]">{eq.description}</div>
                        </div>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        {([0, 1] as const).map((slotIdx) => (
                          <button
                            key={slotIdx}
                            type="button"
                            onClick={() => {
                              soundFx.playStamp();
                              onEquipCharter(selectedDef.id, slotIdx, cid);
                            }}
                            className={`px-2 py-1 rounded font-mono-tabular text-[10px] font-bold uppercase cursor-pointer ${
                              progress.equippedSeals[slotIdx] === cid
                                ? 'bg-emerald-700 text-white'
                                : equippedHere
                                ? 'bg-[#EBE3D2] text-[#4C556A]'
                                : 'bg-[#0E1525] text-[#E2C275]'
                            }`}
                          >
                            S{slotIdx + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SUB-TAB 3: COSMETIC DOSSIER CUSTOMIZATION */}
          {rightTab === 'cosmetic' && isUnlocked && progress && (
            <div className="p-3.5 rounded-lg bg-[#FDFBF6] border border-[#D5C9B0] space-y-3">
              <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] font-bold uppercase text-[#0E1525]">
                <Palette className="w-3.5 h-3.5 text-amber-700" />
                <span>Cosmetic Passport Frame &amp; Callsign</span>
              </div>

              <div>
                <span className="block font-mono-tabular text-[10px] text-[#5C6478] mb-1">
                  Portrait Frame Foil
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {FRAMES.map((fr) => (
                    <button
                      key={fr}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        onUpdateCosmetic(selectedDef.id, { frame: fr });
                      }}
                      className={`py-1.5 rounded font-mono-tabular text-[10px] font-bold uppercase border cursor-pointer ${
                        progress.cosmetic.frame === fr
                          ? 'bg-[#0E1525] text-[#E2C275] border-[#0E1525]'
                          : 'bg-white text-[#4C556A] border-[#C8B998]'
                      }`}
                    >
                      {fr}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-mono-tabular text-[10px] text-[#5C6478] mb-1">
                  Custom Combat Callsign (Max 14 chars)
                </label>
                <input
                  type="text"
                  maxLength={14}
                  value={progress.cosmetic.callsign}
                  onChange={(e) =>
                    onUpdateCosmetic(selectedDef.id, { callsign: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-md bg-white border border-[#C8B998] font-mono-tabular text-xs font-bold text-[#0E1525]"
                />
              </div>
            </div>
          )}

          {/* SUB-TAB 4: ARCHIVAL FOIL EDITION (SHINY COLLECTOR VARIANT) */}
          {rightTab === 'foil' && (
            <div
              className="p-3.5 rounded-lg bg-[#FDFBF6] border border-[#C8A24A]/70 space-y-3"
              data-testid="roster-foil-panel"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative w-16 h-20 rounded-lg bg-[#12192A] border border-[#E2C275]/70 flex items-center justify-center shrink-0 archival-foil-sheen">
                    <CharacterSprite2D
                      courierId={selectedDef.id}
                      element={selectedDef.element}
                      pose="idle"
                      facing="right"
                      showShadow={false}
                      isFoil={true}
                      className="w-14 h-[72px]"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-gradient-to-r from-[#C8A24A] via-[#FDE68A] to-[#67E8F9] text-[#0E1525] font-mono-tabular text-[10px] font-black uppercase">
                      ✦ ARCHIVAL FOIL · {foilScheme.scheme}
                    </div>
                    <h4 className="font-serif-editorial text-sm font-bold text-[#0E1525] mt-1">
                      {selectedDef.name} (Collector Issue)
                    </h4>
                    <p className="text-[10.5px] text-[#4C556A] leading-snug mt-0.5">
                      Bespoke alternate palette, diagonal prismatic sheen, battlefield starburst aura, and{' '}
                      <strong className="text-emerald-800">+3% Bond XP</strong> on every run.
                    </p>
                  </div>
                </div>
              </div>

              {isUnlocked && selectedHasFoil ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-testid="foil-mode-standard-btn"
                      onClick={() => {
                        if (selectedUseFoil) {
                          soundFx.playClick();
                          onToggleFoil?.(selectedDef.id);
                        }
                      }}
                      className={`py-2 rounded-lg font-mono-tabular text-[10px] font-black uppercase border cursor-pointer ${
                        !selectedUseFoil
                          ? 'bg-[#0E1525] text-[#E2C275] border-[#0E1525]'
                          : 'bg-white text-[#5C6478] border-[#C8B998]'
                      }`}
                    >
                      Standard Issue
                    </button>
                    <button
                      type="button"
                      data-testid="foil-mode-foil-btn"
                      onClick={() => {
                        if (!selectedUseFoil) {
                          soundFx.playFoilPrismChime();
                          onToggleFoil?.(selectedDef.id);
                        }
                      }}
                      className={`py-2 rounded-lg font-mono-tabular text-[10px] font-black uppercase border cursor-pointer ${
                        selectedUseFoil
                          ? 'bg-gradient-to-r from-[#0E1525] via-[#1E3A5F] to-[#0E1525] text-[#FDE68A] border-[#E2C275] shadow-sm'
                          : 'bg-white text-[#5C6478] border-[#C8B998]'
                      }`}
                    >
                      ✦ Archival Foil
                    </button>
                  </div>

                  {onSetFoilBioPhoto && (
                    <button
                      type="button"
                      data-testid="set-foil-bio-photo-btn"
                      onClick={() => {
                        soundFx.playStamp();
                        onSetFoilBioPhoto(selectedDef.id);
                      }}
                      className={`w-full py-2 px-3 rounded-lg font-mono-tabular text-[10px] font-black uppercase tracking-wider border cursor-pointer transition-colors ${
                        isFoilBioPhoto
                          ? 'bg-emerald-700 text-white border-emerald-500'
                          : 'bg-[#1A2130] text-[#E2C275] border-[#C8A24A] hover:bg-[#243049]'
                      }`}
                    >
                      {isFoilBioPhoto
                        ? '✓ Active as Passport Foil Bio Photo'
                        : 'Set as Foil Bio Photo (Page 01)'}
                    </button>
                  )}
                </div>
              ) : isUnlocked ? (
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#EBE3D2]/85 border border-[#C8B998]">
                  <div className="font-mono-tabular text-[10px] text-[#4C556A]">
                    <div>
                      Available Foil Shards:{' '}
                      <strong className="text-[#0E1525]">{save.foilShards ?? 0}</strong> /{' '}
                      {foilCraftCost}
                    </div>
                    <div className="text-[10px]">
                      Roll in Embassy Summons (6% / 12% Spotlight, 40-pull guarantee) or Mint now.
                    </div>
                  </div>
                  {onCraftFoil && (
                    <button
                      type="button"
                      disabled={(save.foilShards ?? 0) < foilCraftCost}
                      data-testid="roster-mint-foil-btn"
                      onClick={() => {
                        soundFx.playFoilPrismChime();
                        onCraftFoil(selectedDef.id);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#0E1525] text-[#E2C275] border border-[#C8A24A] font-mono-tabular text-[10px] font-black uppercase disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Mint Foil ({foilCraftCost} Shards)
                    </button>
                  )}
                </div>
              ) : (
                <p className="font-mono-tabular text-[10px] text-amber-800 font-bold">
                  Recruit {selectedDef.name} first to unlock or mint their Archival Foil Edition.
                </p>
              )}
            </div>
          )}
          </div>
          </FlipLeafTransition>
        </div>
      </div>
    </div>
  );
};
