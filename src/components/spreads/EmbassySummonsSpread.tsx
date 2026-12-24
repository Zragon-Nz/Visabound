import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, Droplets, Eye, FastForward, Lock, Package, Sparkles, Stamp } from 'lucide-react';
import {
  COURIER_MAP,
  COURIERS,
  EQUIPMENT_CHARTERS,
  EQUIPMENT_MAP,
  FOIL_PITY_CAP,
  SPOTLIGHT_4_STAR_IDS,
  SPOTLIGHT_5_STAR_ID,
  WORLD_MAP,
  WORLDS,
} from '../../game/data';
import { getBannerUnitCost, getBannerWorldId } from '../../game/engine';
import {
  DivisionFocus,
  PlayerSaveState,
  PullResultItem,
  SummonBannerType,
} from '../../game/types';
import { soundFx } from '../../utils/audio';
import { CourierPortraitSvg, ElementIcon, WorldCrestSvg } from '../ArtAssets';
import { ItemArtSvg } from '../ItemAssets';

interface EmbassySummonsSpreadProps {
  save: PlayerSaveState;
  onSummon: (
    banner: SummonBannerType,
    count: 1 | 10,
    divisionFocus: DivisionFocus
  ) => PullResultItem[];
}

const BANNERS: { id: SummonBannerType; label: string; badge: string }[] = [
  { id: 'world_1', label: 'Meridian Gate', badge: 'World I' },
  { id: 'world_2', label: 'Sunken Tide', badge: 'World II' },
  { id: 'world_3', label: 'Caldera Forge', badge: 'World III' },
  { id: 'world_4', label: 'Sylvanglass', badge: 'World IV' },
  { id: 'spotlight', label: 'Spotlight', badge: '50% Up' },
  { id: 'general', label: 'General', badge: 'All 24' },
  { id: 'division', label: 'Division', badge: 'Focus' },
  { id: 'vault', label: 'Charter Vault', badge: '14 Gear' },
];

const DIVISION_OPTIONS: { id: DivisionFocus; label: string; desc: string }[] = [
  { id: 'vanguard_warden', label: 'Vanguard & Warden', desc: 'Frontline Shields & Healers' },
  { id: 'cinder_frost', label: 'Cinder & Frost', desc: 'Thermal Shock Specialists' },
  { id: 'chrono_specialist', label: 'Chrono & Strikers', desc: 'Aether, Displacement & Burst' },
];

type RitualStage = 'idle' | 'wax_press' | 'envelope_slice' | 'reveal';

export const EmbassySummonsSpread: React.FC<EmbassySummonsSpreadProps> = ({
  save,
  onSummon,
}) => {
  const [banner, setBanner] = useState<SummonBannerType>('world_1');
  const [divisionFocus, setDivisionFocus] = useState<DivisionFocus>('vanguard_warden');
  const [ritualStage, setRitualStage] = useState<RitualStage>('idle');
  const [results, setResults] = useState<PullResultItem[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<Set<number>>(new Set());

  const spotlight5 = COURIER_MAP[SPOTLIGHT_5_STAR_ID];
  const spotlight4s = SPOTLIGHT_4_STAR_IDS.map((id) => COURIER_MAP[id]).filter(Boolean);
  const bannerWorldId = getBannerWorldId(banner);
  const bannerWorld = bannerWorldId ? WORLD_MAP[bannerWorldId] : null;
  const isBannerLocked = Boolean(
    bannerWorldId && !save.unlockedWorlds.includes(bannerWorldId)
  );
  const nativeWorldCouriers = bannerWorldId
    ? COURIERS.filter((c) => c.originWorld === bannerWorldId).sort((a, b) => b.rarity - a.rarity)
    : [];

  const unitCost = getBannerUnitCost(banner);
  const canAfford = (count: 1 | 10) => {
    if (isBannerLocked) return false;
    if (banner === 'vault') {
      const rem = Math.max(0, count - save.vaultVouchers);
      return save.mintMarks >= rem * unitCost;
    }
    return save.mintMarks >= count * unitCost;
  };

  const getButtonPriceLabel = (count: 1 | 10) => {
    if (isBannerLocked) return 'World Locked';
    if (banner === 'vault' && save.vaultVouchers > 0) {
      const vUsed = Math.min(save.vaultVouchers, count);
      const remMarks = (count - vUsed) * unitCost;
      if (remMarks === 0) return `${vUsed} Voucher${vUsed > 1 ? 's' : ''}`;
      return `${vUsed}V + ${remMarks}M`;
    }
    return `${count * unitCost} Marks`;
  };

  useEffect(() => {
    if (ritualStage === 'wax_press') {
      const t = window.setTimeout(() => {
        soundFx.playEnvelopeSlice();
        setRitualStage('envelope_slice');
      }, 520);
      return () => window.clearTimeout(t);
    }
    if (ritualStage === 'envelope_slice') {
      const t = window.setTimeout(() => {
        setRitualStage('reveal');
        if (results.length === 1) {
          setFlippedIndices(new Set([0]));
          if (results[0].isFoil) {
            soundFx.playFoilPrismChime();
          } else {
            soundFx.playSummonChime(results[0].rarity);
          }
        }
      }, 420);
      return () => window.clearTimeout(t);
    }
  }, [ritualStage, results]);

  const handlePull = (count: 1 | 10) => {
    if (!canAfford(count) || isBannerLocked) return;
    const pulled = onSummon(banner, count, divisionFocus);
    if (pulled.length === 0) return;
    setResults(pulled);
    setFlippedIndices(new Set());
    soundFx.playStamp();
    setTimeout(() => soundFx.playWaxCrack(), 220);
    setRitualStage('wax_press');
  };

  const flipCard = (idx: number) => {
    if (flippedIndices.has(idx)) return;
    const item = results[idx];
    const next = new Set(flippedIndices);
    next.add(idx);
    setFlippedIndices(next);
    soundFx.playCardFlip();
    if (item) {
      if (item.isFoil) {
        soundFx.playFoilPrismChime();
      } else {
        soundFx.playSummonChime(item.rarity);
      }
    }
  };

  const revealAll = () => {
    const all = new Set(results.map((_, i) => i));
    setFlippedIndices(all);
    if (results.some((r) => r.isFoil)) {
      soundFx.playFoilPrismChime();
      return;
    }
    const highest = results.reduce<3 | 4 | 5>(
      (max, r) => (r.rarity > max ? r.rarity : max),
      3
    );
    soundFx.playSummonChime(highest);
  };

  const skipRitual = () => {
    setRitualStage('reveal');
    revealAll();
  };

  const highestPullRarity = results.reduce<3 | 4 | 5>(
    (max, r) => (r.rarity > max ? r.rarity : max),
    3
  );

  return (
    <div className="flex flex-col min-h-[550px]">
      {/* 4 World-Exclusive Pools + 4 Diplomatic Banners */}
      <div className="px-4 py-2.5 bg-[#EBE3D2] border-b border-[#D5C9B0] grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {BANNERS.map((b) => {
          const active = banner === b.id;
          const bWorld = getBannerWorldId(b.id);
          const locked = Boolean(bWorld && !save.unlockedWorlds.includes(bWorld));
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                soundFx.playPageFlip();
                setBanner(b.id);
              }}
              className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg font-mono-tabular text-[10px] font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-[#1A2130] text-[#E2C275] shadow-sm'
                  : locked
                  ? 'bg-[#E3D9C4] text-[#7A6B4F] border border-dashed border-[#B8A88A]'
                  : 'bg-[#FDFBF6] text-[#4C556A] border border-[#C8B998] hover:border-[#1A2130]'
              }`}
            >
              <span className="flex items-center gap-1 min-w-0 truncate">
                {locked && <Lock className="w-3 h-3 shrink-0" />}
                <span className="truncate">{b.label}</span>
              </span>
              <span
                className={`shrink-0 text-[10px] px-1 py-0.5 rounded uppercase ${
                  active ? 'bg-[#C8A24A]/25 text-[#E2C275]' : 'bg-[#EBE3D2] text-[#7A6B4F]'
                }`}
              >
                {b.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Two-Page Embassy Spread */}
      <div className="grid grid-cols-1 lg:grid-cols-2 flex-1">
        {/* LEFT PAGE: BANNER DOSSIER & PITY PUNCH-HOLE TRACKER */}
        <div className="p-5 sm:p-6 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#DDD2BC] spine-shadow-left">
          <div className="space-y-4">
            <div className="flex items-start justify-between border-b border-[#D5C9B0] pb-2.5">
              <div>
                <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
                  EMBASSY CLEARANCE · DIPLOMATIC DISPATCH
                </p>
                <h2 className="font-serif-editorial text-2xl font-bold text-[#1A2130]">
                  {bannerWorld ? bannerWorld.bannerTitle : BANNERS.find((b) => b.id === banner)?.label}
                </h2>
              </div>
              <div className="text-right font-mono-tabular text-[11px]">
                <div className="font-black text-amber-800">{save.mintMarks} MARKS</div>
                <div className="font-bold text-cyan-800 text-[10px]">
                  ✦ {save.foilShards ?? 0} FOIL SHARDS
                </div>
                {banner === 'vault' && (
                  <div className="font-bold text-indigo-800">{save.vaultVouchers} VOUCHERS</div>
                )}
              </div>
            </div>

            {/* WORLD-EXCLUSIVE SUMMONING POOL DOSSIER */}
            {bannerWorld && (
              <div className="p-4 rounded-xl bg-[#1A2130] text-[#F5EFE2] border border-[#C8A24A]/55 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <WorldCrestSvg worldId={bannerWorld.id} className="w-10 h-10 shrink-0" />
                    <div>
                      <span className="font-mono-tabular text-[10px] font-black uppercase tracking-[0.16em] text-[#E2C275]">
                        WORLD {bannerWorld.index} EXCLUSIVE POOL · {bannerWorld.visaCode}
                      </span>
                      <h3 className="font-serif-editorial text-base font-bold leading-tight">
                        {bannerWorld.name}
                      </h3>
                    </div>
                  </div>
                  {isBannerLocked && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-950 border border-red-400/40 font-mono-tabular text-[10px] font-bold uppercase text-red-200">
                      <Lock className="w-3 h-3" />
                      Locked
                    </span>
                  )}
                </div>

                {isBannerLocked ? (
                  <div className="p-2.5 rounded-lg bg-red-950/55 border border-red-400/35 text-xs text-red-100">
                    Defeat the Sovereign Boss of{' '}
                    <strong>
                      {WORLDS[Math.max(0, bannerWorld.index - 2)]?.name ?? 'the previous World'}
                    </strong>{' '}
                    to open the {bannerWorld.bannerTitle} summoning pool!
                  </div>
                ) : (
                  <p className="text-[11px] text-[#CBD5E1] leading-snug">
                    100% of recruits from this Consulate are native{' '}
                    <strong>{bannerWorld.shortName}</strong> Couriers! Ideal for targeting specific
                    realm synergies and 5★ Sovereign heroes.
                  </p>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-2 border-t border-white/10">
                  {nativeWorldCouriers.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center gap-1.5 p-1.5 rounded-lg bg-white/6 border border-white/10"
                    >
                      <CourierPortraitSvg courier={c} className="w-8 h-8 rounded shrink-0" />
                      <div className="min-w-0">
                        <div className="font-mono-tabular text-[10px] text-[#E2C275] leading-none">
                          {'★'.repeat(c.rarity)}
                        </div>
                        <div className="text-[10px] font-bold truncate leading-tight">
                          {c.name.split(' ')[0]}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Banner Specific Feature Display */}
            {banner === 'spotlight' && spotlight5 && (
              <div className="p-4 rounded-xl bg-[#1A2130] text-[#F5EFE2] border border-[#C8A24A]/50 space-y-3">
                <div className="flex items-center gap-3">
                  <CourierPortraitSvg courier={spotlight5} className="w-16 h-16 rounded-lg shrink-0" />
                  <div>
                    <span className="font-mono-tabular text-[10px] font-black uppercase tracking-[0.16em] text-[#E2C275]">
                      5★ FEATURED RATE-UP (50% OF 5★ PULLS)
                    </span>
                    <h3 className="font-serif-editorial text-lg font-bold">{spotlight5.name}</h3>
                    <p className="text-xs text-[#CBD5E1]">{spotlight5.title} · Mark &amp; Execute Frost Assassin</p>
                  </div>
                </div>
                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular text-[10px] uppercase text-[#E2C275]">
                    4★ Boosted:
                  </span>
                  {spotlight4s.map((c) => (
                    <span
                      key={c.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-950/90 border border-blue-400/40 font-mono-tabular text-[10px] text-blue-200"
                    >
                      <ElementIcon element={c.element} className="w-3 h-3" />
                      {c.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {banner === 'general' && (
              <div className="p-4 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0] space-y-2">
                <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-indigo-800">
                  Full Diplomatic Pool · All {COURIERS.length} Couriers
                </p>
                <p className="text-xs text-[#4C556A] leading-relaxed">
                  Recruit across all <strong>{COURIERS.length} Couriers</strong> spanning every
                  Realm—including World-native Tidecallers, Caldera Wyrm-Lancers, and Canopy
                  Moonbows. Duplicates grant <strong>+10% Endorsement</strong>, Field Manuals &amp;
                  Audit Ink!
                </p>
              </div>
            )}

            {banner === 'division' && (
              <div className="space-y-2">
                <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#7A6B4F]">
                  Select Target Division Focus:
                </p>
                <div className="grid gap-2">
                  {DIVISION_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setDivisionFocus(opt.id);
                      }}
                      className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                        divisionFocus === opt.id
                          ? 'bg-[#1A2130] text-[#F5EFE2] border-[#C8A24A]'
                          : 'bg-[#FDFBF6] text-[#1A2130] border-[#D5C9B0] hover:border-[#1A2130]'
                      }`}
                    >
                      <div className="font-mono-tabular text-xs font-bold">{opt.label}</div>
                      <div
                        className={`text-[11px] ${
                          divisionFocus === opt.id ? 'text-[#CBD5E1]' : 'text-[#5C6478]'
                        }`}
                      >
                        {opt.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {banner === 'vault' && (
              <div className="p-4 rounded-xl bg-[#1A2130] text-[#F5EFE2] border border-[#C8A24A]/45 space-y-2.5">
                <div className="flex items-center gap-2 font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#E2C275]">
                  <Package className="w-4 h-4" />
                  <span>Permanent Equipment Charters, Audit Ink &amp; Manuals</span>
                </div>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  Unseal permanent <strong>Equipment Charters</strong> (2 slots per Courier in
                  Roster!), high-grade <strong>Audit Ink</strong> vials, and{' '}
                  <strong>Field Manuals</strong>. Automatically consumes free{' '}
                  <strong>Daily Vault Vouchers</strong> before Mint Marks!
                </p>
                <div className="font-mono-tabular text-[10px] text-amber-300">
                  Owned Charters: {save.equipmentInventory.length} / {EQUIPMENT_CHARTERS.length} ·
                  10× guarantees at least 1 Charter!
                </div>
              </div>
            )}

            {/* Shared 50-Pull Hard Pity & 10-Pull 4★ Punch-Hole Tracker */}
            {banner !== 'vault' && (
              <div className="p-3.5 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0] space-y-2.5">
                <div className="flex items-center justify-between font-mono-tabular text-[10px] font-bold uppercase text-[#0E1525]">
                  <span>5★ Hard Pity Clearance</span>
                  <span className="text-amber-800">{save.pity5Star} / 50</span>
                </div>
                <div className="grid grid-cols-10 gap-1">
                  {Array.from({ length: 50 }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-2 rounded-full border ${
                        i < save.pity5Star
                          ? 'bg-[#0E1525] border-[#0E1525]'
                          : 'bg-[#EBE3D2] border-[#C8B998]'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 font-mono-tabular text-[10px] text-[#5C6478] pt-1 border-t border-[#EBE3D2]">
                  <span>4★ Guarantee: {save.pity4Star}/10</span>
                  <span className="text-cyan-800 font-bold" data-testid="foil-pity-counter">
                    ✦ Foil Guarantee: {save.foilPityCounter ?? 0}/{FOIL_PITY_CAP}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Stamp x1 / Stamp x10 Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-4">
            <button
              type="button"
              disabled={!canAfford(1)}
              onClick={() => handlePull(1)}
              className={`py-3 px-3 rounded-xl font-mono-tabular text-xs font-black uppercase tracking-wider flex flex-col items-center justify-center transition-all ${
                canAfford(1)
                  ? 'bg-[#FDFBF6] border-2 border-[#0E1525] text-[#0E1525] hover:bg-[#0E1525] hover:text-[#E2C275] cursor-pointer shadow-sm'
                  : 'bg-[#EBE3D2] border border-[#C8B998] text-[#9A8B70] cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Stamp className="w-3.5 h-3.5" />
                Stamp ×1
              </span>
              <span className="text-[10px] font-bold opacity-80 mt-0.5">
                {getButtonPriceLabel(1)}
              </span>
            </button>

            <button
              type="button"
              disabled={!canAfford(10)}
              onClick={() => handlePull(10)}
              className={`py-3 px-3 rounded-xl font-mono-tabular text-xs font-black uppercase tracking-wider flex flex-col items-center justify-center transition-all ${
                canAfford(10)
                  ? 'bg-[#0E1525] border-2 border-[#E2C275] text-[#E2C275] hover:bg-[#192540] cursor-pointer shadow-md'
                  : 'bg-[#EBE3D2] border border-[#C8B998] text-[#9A8B70] cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Stamp ×10
              </span>
              <span className="text-[10px] font-bold opacity-85 mt-0.5">
                {getButtonPriceLabel(10)}
              </span>
            </button>
          </div>
        </div>

        {/* RIGHT PAGE: RECENT CLEARANCE DOSSIER & DUPLICATE CONVERSION GUIDE */}
        <div className="p-5 sm:p-6 flex flex-col justify-between spine-shadow-right">
          <div>
            <div className="border-b border-[#D5C9B0] pb-2.5 mb-4">
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
                DISPATCH LOG · LAST SUMMON RESULTS
              </p>
              <h2 className="font-serif-editorial text-xl font-bold text-[#0E1525]">
                Diplomatic Seal Ledger
              </h2>
            </div>

            {results.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#FDFBF6] border border-dashed border-[#C8B998] text-center space-y-2">
                <Award className="w-9 h-9 text-[#B45309] mx-auto opacity-75" />
                <p className="font-serif-editorial text-base font-bold text-[#0E1525]">
                  Ready for Embassy Clearance
                </p>
                <p className="text-xs text-[#5C6478] max-w-xs mx-auto">
                  Press <strong>Stamp ×1</strong> or <strong>Stamp ×10</strong> to initiate the
                  3-stage Wax Seal &amp; Envelope Unsealing Ritual.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 max-h-[340px] overflow-y-auto archival-scroll pr-1">
                {results.map((item, idx) => {
                  const courier = item.courierId ? COURIER_MAP[item.courierId] : null;
                  const charter = item.charterId ? EQUIPMENT_MAP[item.charterId] : null;
                  const rarityCls =
                    item.rarity === 5
                      ? 'border-amber-500 bg-amber-50/90'
                      : item.rarity === 4
                      ? 'border-blue-500 bg-blue-50/80'
                      : 'border-[#C8B998] bg-[#FDFBF6]';
                  return (
                    <div
                      key={`${item.pullIndex}-${idx}`}
                      className={`p-2 rounded-lg border flex items-center gap-2 ${
                        item.isFoil ? 'border-cyan-500 bg-cyan-50/70 archival-foil-sheen' : rarityCls
                      }`}
                    >
                      {courier ? (
                        <CourierPortraitSvg
                          courier={courier}
                          isFoil={Boolean(item.isFoil)}
                          className="w-10 h-10 rounded shrink-0"
                        />
                      ) : charter ? (
                        <ItemArtSvg artId={charter.artId} className="w-10 h-10 rounded shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded bg-[#0E1525] text-[#E2C275] flex items-center justify-center shrink-0">
                          <Droplets className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#0E1525] truncate flex items-center gap-1">
                          <span className="truncate">
                            {courier
                              ? courier.name
                              : charter
                              ? charter.name
                              : item.kind === 'ink'
                              ? `+${item.quantity} Audit Ink`
                              : `+${item.quantity} Field Manuals`}
                          </span>
                          {item.isFoil && (
                            <span className="shrink-0 px-1 py-0.5 rounded bg-[#0E1525] text-[#67E8F9] font-mono-tabular text-[10px] font-black">
                              ✦ FOIL
                            </span>
                          )}
                        </div>
                        <div className="font-mono-tabular text-[10px] font-bold text-[#5C6478]">
                          {'★'.repeat(item.rarity)}{' '}
                          {item.isNew
                            ? '· NEW'
                            : item.newEndorsement > 0
                            ? `· ENDORSE +${item.newEndorsement}`
                            : item.inkGranted > 0
                            ? `· +${item.inkGranted} INK`
                            : ''}
                          {(item.foilShardsGranted ?? 0) > 0
                            ? ` · +${item.foilShardsGranted} SHARDS`
                            : ''}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 p-3 rounded-lg bg-[#EBE3D2]/85 border border-[#D5C9B0] text-[11px] text-[#4C556A] space-y-1">
            <div className="font-mono-tabular text-[10px] font-bold uppercase text-[#0E1525]">
              Duplicate Endorsement Dividends
            </div>
            <p>
              Duplicate Couriers automatically gain <strong>+10% base stats</strong> plus bonus{' '}
              <strong>Field Manuals</strong> (+1/+2/+4) and <strong>Audit Ink</strong> (+8/+16/+30).
            </p>
          </div>
        </div>
      </div>

      {/* 3-STAGE THEATRICAL SUMMON RITUAL MODAL (Portaled above Passport Spine) */}
      {ritualStage !== 'idle' &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Embassy Summon Ritual"
          >
          <div className="w-full max-w-4xl rounded-2xl bg-[#0E1525] border-2 border-[#E2C275]/55 shadow-[0_32px_90px_rgba(0,0,0,0.95)] p-6 sm:p-8 text-[#F6F2E9] relative overflow-hidden">
            {/* Stage 1: Brass Seal Press & Wax Glow */}
            {ritualStage === 'wax_press' && (
              <div className="py-16 flex flex-col items-center justify-center text-center space-y-5">
                <div className="relative flex items-center justify-center">
                  {(highestPullRarity === 5 || results.some((r) => r.isFoil)) && (
                    <svg
                      viewBox="0 0 180 180"
                      className="pointer-events-none absolute w-44 h-44 animate-pulse"
                      aria-hidden="true"
                    >
                      <circle cx="90" cy="90" r="78" fill="none" stroke="#FDE68A" strokeWidth="1.4" strokeDasharray="6 6" strokeOpacity="0.6" />
                      {[
                        [24, 52],
                        [154, 42],
                        [162, 128],
                        [30, 138],
                        [90, 12],
                      ].map(([sx, sy], i) => (
                        <polygon
                          key={i}
                          points={`${sx},${sy - 7} ${sx + 2},${sy - 2} ${sx + 7},${sy} ${sx + 2},${sy + 2} ${sx},${sy + 7} ${sx - 2},${sy + 2} ${sx - 7},${sy} ${sx - 2},${sy - 2}`}
                          fill={results.some((r) => r.isFoil) && i % 2 === 0 ? '#67E8F9' : '#FDE68A'}
                        />
                      ))}
                    </svg>
                  )}
                  <div
                    className={`relative z-10 w-28 h-28 rounded-full flex items-center justify-center border-4 animate-stamp-slam shadow-2xl ${
                      highestPullRarity === 5
                        ? 'bg-gradient-to-br from-amber-300 via-amber-500 to-amber-700 border-yellow-200 text-[#0E1525]'
                        : highestPullRarity === 4
                        ? 'bg-gradient-to-br from-blue-400 to-indigo-700 border-sky-200 text-white'
                        : 'bg-gradient-to-br from-amber-700 to-stone-800 border-amber-400/60 text-amber-100'
                    }`}
                  >
                    <Stamp className="w-12 h-12" />
                  </div>
                </div>
                <div>
                  <p className="font-mono-tabular text-xs uppercase tracking-[0.26em] text-[#E2C275]">
                    STAGE I · BRASS SEAL PRESS
                  </p>
                  <h3 className="font-serif-editorial text-2xl font-bold mt-1">
                    {results.some((r) => r.isFoil)
                      ? 'Archival Foil Prismatic Seal Detected...'
                      : highestPullRarity === 5
                      ? 'Prismatic Sovereign Resonance Detected...'
                      : highestPullRarity === 4
                      ? 'Cobalt Embassy Clearance Stamped...'
                      : 'Diplomatic Wax Seal Pressed...'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={skipRitual}
                  className="px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 font-mono-tabular text-[11px] uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>Skip Animation</span>
                </button>
              </div>
            )}

            {/* Stage 2: Envelope Unsealing */}
            {ritualStage === 'envelope_slice' && (
              <div className="py-16 flex flex-col items-center justify-center text-center space-y-5">
                <div className="relative w-64 h-36 rounded-xl archival-paper border-2 border-[#E2C275] shadow-2xl flex items-center justify-center overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-16 bg-[#E6DCC8] border-b-2 border-dashed border-[#B45309] -translate-y-4 transition-transform duration-500" />
                  <div className="font-mono-tabular text-xs font-black uppercase tracking-[0.22em] text-[#0E1525]">
                    UNSEALING DISPATCH...
                  </div>
                </div>
                <p className="font-mono-tabular text-xs uppercase tracking-[0.26em] text-[#E2C275]">
                  STAGE II · OPENING DIPLOMATIC ENVELOPE
                </p>
              </div>
            )}

            {/* Stage 3: Interactive Card-Flip Reveal */}
            {ritualStage === 'reveal' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <p className="font-mono-tabular text-[10px] uppercase tracking-[0.22em] text-[#E2C275]">
                      STAGE III · CLICK CARDS TO FLIP &amp; UNSEAL
                    </p>
                    <h3 className="font-serif-editorial text-xl font-bold">
                      Embassy Dispatch Dossiers ({flippedIndices.size}/{results.length} Revealed)
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {flippedIndices.size < results.length && (
                      <button
                        type="button"
                        onClick={revealAll}
                        className="px-3 py-1.5 rounded-lg bg-[#E2C275] text-[#0E1525] font-mono-tabular text-xs font-black uppercase flex items-center gap-1.5 hover:bg-[#F3D892] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Reveal All</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setRitualStage('idle');
                      }}
                      className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 font-mono-tabular text-xs font-bold uppercase cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                </div>

                <div
                  className={`grid gap-3 ${
                    results.length === 1
                      ? 'grid-cols-1 max-w-xs mx-auto'
                      : 'grid-cols-2 sm:grid-cols-5'
                  }`}
                >
                  {results.map((item, idx) => {
                    const flipped = flippedIndices.has(idx);
                    const courier = item.courierId ? COURIER_MAP[item.courierId] : null;
                    const charter = item.charterId ? EQUIPMENT_MAP[item.charterId] : null;

                    const frontBorder =
                      item.rarity === 5
                        ? 'border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.45)]'
                        : item.rarity === 4
                        ? 'border-blue-400 shadow-[0_0_16px_rgba(96,165,250,0.3)]'
                        : 'border-amber-700/60';

                    return (
                      <button
                        key={`${item.pullIndex}-${idx}`}
                        type="button"
                        onClick={() => flipCard(idx)}
                        className="flip-perspective h-48 w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2C275] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E1525] rounded-xl"
                      >
                        <div
                          className={`flip-card-inner relative w-full h-full ${
                            flipped ? 'is-flipped' : ''
                          }`}
                        >
                          {/* Sealed Front Envelope Face */}
                          <div
                            className={`flip-card-face absolute inset-0 rounded-xl bg-[#162038] border-2 ${frontBorder} p-3 flex flex-col items-center justify-center text-center gap-2`}
                          >
                            <div
                              className={`w-12 h-12 rounded-full flex items-center justify-center border-2 ${
                                item.rarity === 5
                                  ? 'bg-amber-400/25 border-amber-300 text-amber-300 animate-pulse'
                                  : item.rarity === 4
                                  ? 'bg-blue-500/20 border-blue-400 text-blue-300'
                                  : 'bg-amber-900/30 border-amber-600/60 text-amber-400'
                              }`}
                            >
                              <Stamp className="w-6 h-6" />
                            </div>
                            <span className="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#E2C275]">
                              {item.rarity === 5
                                ? '5★ PRISMATIC!'
                                : item.rarity === 4
                                ? '4★ COBALT'
                                : '3★ BRONZE'}
                            </span>
                            <span className="font-mono-tabular text-[10px] text-slate-400">
                              Click to Unseal
                            </span>
                          </div>

                          {/* Revealed Back Dossier Face */}
                          <div
                            className={`flip-card-face flip-card-back absolute inset-0 rounded-xl p-2.5 flex flex-col items-center justify-between text-center border-2 overflow-hidden ${
                              item.isFoil
                                ? 'archival-paper archival-foil-sheen border-cyan-400 text-[#0E1525] shadow-[0_0_24px_rgba(103,232,249,0.5)]'
                                : item.rarity === 5
                                ? 'archival-paper prismatic-foil border-amber-500 text-[#0E1525] shadow-[0_0_24px_rgba(251,191,36,0.45)]'
                                : item.rarity === 4
                                ? 'archival-paper border-blue-600 text-[#0E1525]'
                                : 'archival-paper border-[#B45309] text-[#0E1525]'
                            }`}
                          >
                            {/* Crisp Gold Foil Spark Accents on 5-Star & Archival Foil Reveals */}
                            {(item.rarity === 5 || item.isFoil) && (
                              <svg
                                viewBox="0 0 120 160"
                                className="pointer-events-none absolute inset-0 w-full h-full opacity-85"
                                aria-hidden="true"
                              >
                                <polygon points="16,28 18,33 23,35 18,37 16,42 14,37 9,35 14,33" fill={item.isFoil ? '#06B6D4' : '#D97706'} />
                                <polygon points="104,40 105.8,44 110,45.8 105.8,47.5 104,51.5 102.2,47.5 98,45.8 102.2,44" fill="#F59E0B" />
                                <polygon points="100,118 101.5,121.5 105,123 101.5,124.5 100,128 98.5,124.5 95,123 98.5,121.5" fill={item.isFoil ? '#0891B2' : '#B45309'} />
                              </svg>
                            )}
                            <div className="flex items-center gap-1">
                              <span
                                className={`font-mono-tabular text-[10px] font-black uppercase px-1.5 py-0.5 rounded ${
                                  item.rarity === 5
                                    ? 'bg-amber-500 text-[#0E1525]'
                                    : item.rarity === 4
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-amber-800 text-amber-100'
                                }`}
                              >
                                {'★'.repeat(item.rarity)} {item.isNew ? 'NEW' : 'DUP'}
                              </span>
                              {item.isFoil && (
                                <span className="font-mono-tabular text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-[#0E1525] text-[#67E8F9] border border-cyan-400/60">
                                  ✦ FOIL
                                </span>
                              )}
                            </div>

                            {courier ? (
                              <CourierPortraitSvg
                                courier={courier}
                                isFoil={Boolean(item.isFoil)}
                                className="w-16 h-16 rounded-md"
                              />
                            ) : charter ? (
                              <ItemArtSvg artId={charter.artId} className="w-14 h-14 rounded-md" />
                            ) : (
                              <div className="w-14 h-14 rounded-lg bg-[#0E1525] text-[#E2C275] flex items-center justify-center">
                                <Droplets className="w-7 h-7" />
                              </div>
                            )}

                            <div className="w-full">
                              <div className="font-bold text-[11px] leading-tight truncate">
                                {courier
                                  ? courier.name
                                  : charter
                                  ? charter.name
                                  : item.kind === 'ink'
                                  ? `+${item.quantity} Audit Ink`
                                  : `+${item.quantity} Manuals`}
                              </div>
                              <div className="font-mono-tabular text-[10px] text-[#5C6478] truncate">
                                {(item.foilShardsGranted ?? 0) > 0
                                  ? `+${item.foilShardsGranted} Foil Shards`
                                  : item.newEndorsement > 0
                                  ? `Endorse +${item.newEndorsement} · +${item.inkGranted} Ink`
                                  : courier
                                  ? `${courier.role} · ${courier.element}`
                                  : charter
                                  ? charter.rarity
                                  : 'Supply Drop'}
                              </div>
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>,
          document.body
        )}
    </div>
  );
};
