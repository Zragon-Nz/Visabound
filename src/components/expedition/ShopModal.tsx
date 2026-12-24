import React, { useEffect, useRef, useState } from 'react';
import {
  Brain,
  Flame,
  Hammer,
  HeartPulse,
  RefreshCw,
  Sparkles,
  Store,
  Swords,
  UserPlus,
} from 'lucide-react';
import { canSynthesizeSeals } from '../../game/data';
import { RunState } from '../../game/types';
import { soundFx } from '../../utils/audio';
import { ItemArtSvg } from '../ItemAssets';

interface ShopModalProps {
  run: RunState;
  onBuySeal: (index: number) => void;
  onBuyConsumable: (index: number) => void;
  onBuyScoutFlare: () => void;
  onRerollShop: () => void;
  onHealSquad: () => void;
  onReviveDowned: () => void;
  onBuyTraining: () => void;
  onCureStress: () => void;
  onSynthesizeSeals?: (indexA: number, indexB: number) => void;
  onLeave: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  run,
  onBuySeal,
  onBuyConsumable,
  onBuyScoutFlare,
  onRerollShop,
  onHealSquad,
  onReviveDowned,
  onBuyTraining,
  onCureStress,
  onSynthesizeSeals,
  onLeave,
}) => {
  const [forgeSelection, setForgeSelection] = useState<number[]>([]);
  const dialogRef = useRef<HTMLDivElement>(null);
  const shop = run.activeShop;

  const rerollCost = shop ? 20 + shop.rerollCount * 10 : 20;
  const hasDowned = Object.values(run.squadHp).some((st) => st.hp <= 0);
  const beltFull = run.consumables.length >= 3;

  useEffect(() => {
    if (!shop) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (
        t instanceof HTMLInputElement ||
        t instanceof HTMLTextAreaElement ||
        t instanceof HTMLSelectElement ||
        (t instanceof HTMLElement && t.isContentEditable)
      ) {
        return;
      }
      const dialogs = document.querySelectorAll('[role="dialog"]');
      if (dialogs.length > 0 && dialogs[dialogs.length - 1] !== dialogRef.current) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        soundFx.playPageFlip();
        onLeave();
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        if (run.runScrip >= rerollCost) {
          e.preventDefault();
          soundFx.playShopCoin();
          onRerollShop();
        }
        return;
      }
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const idx = Number(e.key) - 1;
        const offer = shop.seals[idx];
        if (offer && !offer.purchased && run.runScrip >= offer.price) {
          e.preventDefault();
          soundFx.playShopCoin();
          onBuySeal(idx);
        }
        return;
      }
      if (e.key === '4' || e.key === '5' || e.key === '6') {
        const idx = Number(e.key) - 4;
        const offer = shop.consumables[idx];
        if (offer && !offer.purchased && !beltFull && run.runScrip >= offer.price) {
          e.preventDefault();
          soundFx.playShopCoin();
          onBuyConsumable(idx);
        }
        return;
      }
      if (e.key === '7') {
        if (!shop.healUsed && run.runScrip >= 25) {
          e.preventDefault();
          soundFx.playSupport();
          onHealSquad();
        }
        return;
      }
      if (e.key === '8') {
        if (!shop.reviveUsed && hasDowned && run.runScrip >= 35) {
          e.preventDefault();
          soundFx.playSupport();
          onReviveDowned();
        }
        return;
      }
      if (e.key === '9') {
        if (!shop.stressCureUsed && run.runScrip >= 22) {
          e.preventDefault();
          soundFx.playSupport();
          onCureStress();
        }
        return;
      }
      if (e.key === '0') {
        if (!shop.trainingUsed && run.runScrip >= 40) {
          e.preventDefault();
          soundFx.playStamp();
          onBuyTraining();
        }
        return;
      }
      if (e.key === 'f' || e.key === 'F') {
        if (
          shop.scoutFlareOffer &&
          !shop.scoutFlareOffer.purchased &&
          run.runScrip >= shop.scoutFlareOffer.price
        ) {
          e.preventDefault();
          soundFx.playShopCoin();
          onBuyScoutFlare();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    beltFull,
    hasDowned,
    onBuyConsumable,
    onBuyScoutFlare,
    onBuySeal,
    onBuyTraining,
    onCureStress,
    onHealSquad,
    onLeave,
    onRerollShop,
    onReviveDowned,
    rerollCost,
    run.runScrip,
    shop,
  ]);

  if (!shop) return null;

  const toggleForgeIndex = (idx: number) => {
    soundFx.playClick();
    setForgeSelection((prev) => {
      if (prev.includes(idx)) return prev.filter((i) => i !== idx);
      if (prev.length >= 2) return [prev[1], idx];
      return [...prev, idx];
    });
  };

  const canFusePair =
    forgeSelection.length === 2 &&
    Boolean(run.seals[forgeSelection[0]]) &&
    Boolean(run.seals[forgeSelection[1]]) &&
    canSynthesizeSeals(run.seals[forgeSelection[0]], run.seals[forgeSelection[1]]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Embassy Exchange Shop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-5"
    >
      <div className="archival-paper w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border-2 border-[#C8B998] shadow-2xl text-[#0E1525] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#0E1525] text-[#F6F2E9] flex flex-wrap items-center justify-between gap-2 border-b border-[#E2C275]/40">
          <div className="flex items-center gap-2.5">
            <Store className="w-5 h-5 text-[#E2C275]" />
            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#E2C275]">
                WARD {run.ward} · EMBASSY EXCHANGE
              </p>
              <h2 className="font-serif-editorial text-xl font-bold">
                Quartermaster Counter &amp; Apothecary
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="px-3 py-1 rounded-lg bg-[#E2C275]/15 border border-[#E2C275]/40 font-mono-tabular text-xs font-black text-[#E2C275]">
              {run.runScrip} RUN SCRIP
            </span>
            <button
              type="button"
              disabled={run.runScrip < rerollCost}
              onClick={() => {
                soundFx.playShopCoin();
                onRerollShop();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 font-mono-tabular text-[11px] font-bold uppercase disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Restock ({rerollCost})</span>
              <kbd className="hidden sm:inline-flex px-1 py-0.5 rounded bg-white/15 text-[10px]">
                R
              </kbd>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto archival-scroll p-5 space-y-5">
          {/* Ward Seals Shelf */}
          <div>
            <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.18em] text-[#7A6B4F] mb-2">
              Stamped Ward Seals (Relics)
            </p>
            <div className="grid sm:grid-cols-3 gap-3">
              {shop.seals.map((offer, idx) => {
                const canBuy = !offer.purchased && run.runScrip >= offer.price;
                return (
                  <div
                    key={`${offer.seal.id}-${idx}`}
                    className={`p-3.5 rounded-xl border flex flex-col justify-between ${
                      offer.purchased
                        ? 'bg-[#EBE3D2]/60 border-[#D5C9B0] opacity-55'
                        : offer.seal.isCursed
                        ? 'bg-red-50/90 border-red-400 shadow-sm'
                        : 'bg-[#FDFBF6] border-[#D5C9B0] shadow-sm'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <ItemArtSvg artId={offer.seal.artId} className="w-11 h-11 rounded-lg shrink-0" />
                        <div className="text-right">
                          {offer.discounted && (
                            <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-700 text-white font-mono-tabular text-[10px] font-bold uppercase">
                              CLEARANCE -28%
                            </span>
                          )}
                          {offer.seal.isCursed && (
                            <span className="inline-block ml-1 px-1.5 py-0.5 rounded bg-red-700 text-white font-mono-tabular text-[10px] font-bold uppercase">
                              CURSED
                            </span>
                          )}
                        </div>
                      </div>
                      <h3 className="font-bold text-sm text-[#0E1525]">{offer.seal.name}</h3>
                      <p className="font-mono-tabular text-[10px] uppercase text-[#7A6B4F] mb-1">
                        {offer.seal.synergyTag}
                      </p>
                      <p className="text-xs text-[#374151] leading-snug">{offer.seal.description}</p>
                    </div>

                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => {
                        soundFx.playShopCoin();
                        onBuySeal(idx);
                      }}
                      className={`mt-3 w-full py-2 rounded-lg font-mono-tabular text-[11px] font-bold uppercase transition-colors flex items-center justify-center gap-1.5 ${
                        offer.purchased
                          ? 'bg-[#D5C9B0] text-[#7A6B4F] cursor-default'
                          : canBuy
                          ? 'bg-[#0E1525] text-[#E2C275] hover:bg-[#192540] cursor-pointer'
                          : 'bg-[#EBE3D2] text-[#9A8B70] cursor-not-allowed'
                      }`}
                    >
                      {!offer.purchased && (
                        <kbd className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-white/15 text-[10px]">
                          {idx + 1}
                        </kbd>
                      )}
                      <span>
                        {offer.purchased ? 'Purchased' : `Acquire · ${offer.price} Scrip`}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Belt Consumables Shelf */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.18em] text-[#7A6B4F]">
                Tactical Belt Supplies ({run.consumables.length}/3 Slots)
              </p>
              {beltFull && (
                <span className="font-mono-tabular text-[10px] font-bold text-amber-800">
                  Belt Full (3/3)
                </span>
              )}
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              {shop.consumables.map((offer, idx) => {
                const canBuy = !offer.purchased && !beltFull && run.runScrip >= offer.price;
                return (
                  <div
                    key={`${offer.consumable.id}-${idx}`}
                    className={`p-3 rounded-xl border flex flex-col justify-between ${
                      offer.purchased
                        ? 'bg-[#EBE3D2]/60 border-[#D5C9B0] opacity-55'
                        : 'bg-[#FDFBF6] border-[#D5C9B0]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <ItemArtSvg artId={offer.consumable.artId} className="w-9 h-9 rounded shrink-0" />
                      <div>
                        <h4 className="text-xs font-bold text-[#0E1525]">{offer.consumable.name}</h4>
                        <p className="text-[11px] text-[#4C556A] leading-snug mt-0.5">
                          {offer.consumable.description}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => {
                        soundFx.playShopCoin();
                        onBuyConsumable(idx);
                      }}
                      className={`mt-2.5 w-full py-1.5 rounded-md font-mono-tabular text-[10px] font-bold uppercase flex items-center justify-center gap-1.5 ${
                        offer.purchased
                          ? 'bg-[#D5C9B0] text-[#7A6B4F]'
                          : canBuy
                          ? 'bg-[#0E1525] text-[#E2C275] hover:bg-[#192540] cursor-pointer'
                          : 'bg-[#EBE3D2] text-[#9A8B70] cursor-not-allowed'
                      }`}
                    >
                      {!offer.purchased && (
                        <kbd className="hidden sm:inline-flex px-1 py-0.5 rounded bg-white/15 text-[10px]">
                          {idx + 4}
                        </kbd>
                      )}
                      <span>{offer.purchased ? 'Stocked' : `Buy · ${offer.price} Scrip`}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Exchange Services & Fog Recon */}
          <div>
            <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.18em] text-[#7A6B4F] mb-2">
              Consular Medical, Conditioning &amp; Fog Recon Services
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <button
                type="button"
                disabled={shop.healUsed || run.runScrip < 25}
                onClick={() => {
                  soundFx.playSupport();
                  onHealSquad();
                }}
                className="p-3 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0] hover:border-[#0E1525] text-left disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
              >
                <div className="flex items-center justify-between mb-1">
                  <HeartPulse className="w-4 h-4 text-emerald-700" />
                  <kbd className="hidden sm:inline-flex px-1 py-0.5 rounded bg-[#0E1525]/10 text-[#0E1525] font-mono-tabular text-[10px] font-bold">
                    7
                  </kbd>
                </div>
                <div className="text-xs font-bold">Field Triage</div>
                <div className="text-[10px] text-[#5C6478]">Heal living +35% HP</div>
                <div className="font-mono-tabular text-[10px] font-black text-amber-800 mt-1">
                  {shop.healUsed ? 'USED' : '25 SCRIP'}
                </div>
              </button>

              <button
                type="button"
                disabled={shop.reviveUsed || !hasDowned || run.runScrip < 35}
                onClick={() => {
                  soundFx.playSupport();
                  onReviveDowned();
                }}
                className="p-3 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0] hover:border-[#0E1525] text-left disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
              >
                <div className="flex items-center justify-between mb-1">
                  <UserPlus className="w-4 h-4 text-sky-700" />
                  <kbd className="hidden sm:inline-flex px-1 py-0.5 rounded bg-[#0E1525]/10 text-[#0E1525] font-mono-tabular text-[10px] font-bold">
                    8
                  </kbd>
                </div>
                <div className="text-xs font-bold">Revive Med-Kit</div>
                <div className="text-[10px] text-[#5C6478]">Revive KO at 55% HP</div>
                <div className="font-mono-tabular text-[10px] font-black text-amber-800 mt-1">
                  {shop.reviveUsed ? 'USED' : !hasDowned ? 'NONE KO' : '35 SCRIP'}
                </div>
              </button>

              <button
                type="button"
                disabled={shop.stressCureUsed || run.runScrip < 22}
                onClick={() => {
                  soundFx.playSupport();
                  onCureStress();
                }}
                className="p-3 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0] hover:border-[#0E1525] text-left disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
              >
                <div className="flex items-center justify-between mb-1">
                  <Brain className="w-4 h-4 text-purple-700" />
                  <kbd className="hidden sm:inline-flex px-1 py-0.5 rounded bg-[#0E1525]/10 text-[#0E1525] font-mono-tabular text-[10px] font-bold">
                    9
                  </kbd>
                </div>
                <div className="text-xs font-bold">Consular Balm</div>
                <div className="text-[10px] text-[#5C6478]">Soothe -40 Audit Stress</div>
                <div className="font-mono-tabular text-[10px] font-black text-amber-800 mt-1">
                  {shop.stressCureUsed ? 'USED' : '22 SCRIP'}
                </div>
              </button>

              <button
                type="button"
                disabled={shop.trainingUsed || run.runScrip < 40}
                onClick={() => {
                  soundFx.playStamp();
                  onBuyTraining();
                }}
                className="p-3 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0] hover:border-[#0E1525] text-left disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
              >
                <div className="flex items-center justify-between mb-1">
                  <Swords className="w-4 h-4 text-amber-700" />
                  <kbd className="hidden sm:inline-flex px-1 py-0.5 rounded bg-[#0E1525]/10 text-[#0E1525] font-mono-tabular text-[10px] font-bold">
                    0
                  </kbd>
                </div>
                <div className="text-xs font-bold">Field Drill</div>
                <div className="text-[10px] text-[#5C6478]">+10% Squad Stats (Run)</div>
                <div className="font-mono-tabular text-[10px] font-black text-amber-800 mt-1">
                  {shop.trainingUsed ? 'USED' : '40 SCRIP'}
                </div>
              </button>

              {shop.scoutFlareOffer && (
                <button
                  type="button"
                  disabled={
                    shop.scoutFlareOffer.purchased ||
                    run.runScrip < shop.scoutFlareOffer.price
                  }
                  onClick={() => {
                    soundFx.playShopCoin();
                    onBuyScoutFlare();
                  }}
                  className="p-3 rounded-xl bg-amber-50/90 border border-amber-400/75 hover:border-[#0E1525] text-left disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                >
                  <div className="flex items-center justify-between mb-1">
                    <Flame className="w-4 h-4 text-amber-600" />
                    <kbd className="hidden sm:inline-flex px-1 py-0.5 rounded bg-amber-900/15 text-amber-950 font-mono-tabular text-[10px] font-bold">
                      F
                    </kbd>
                  </div>
                  <div className="text-xs font-bold">Scout Flare</div>
                  <div className="text-[10px] text-[#5C6478]">
                    Clear 1 Fog ring (Have {run.scoutFlares})
                  </div>
                  <div className="font-mono-tabular text-[10px] font-black text-amber-800 mt-1">
                    {shop.scoutFlareOffer.purchased
                      ? 'PURCHASED'
                      : `${shop.scoutFlareOffer.price} SCRIP`}
                  </div>
                </button>
              )}
            </div>
          </div>

          {/* CUSTOMS RELIC SYNTHESIS FORGE (Fuse 2 Standard/Rare Seals into 1 Hybrid Seal) */}
          {onSynthesizeSeals && (
            <div className="p-3.5 rounded-xl bg-amber-50/75 border border-[#C8A24A] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono-tabular text-[10px] font-black uppercase tracking-[0.16em] text-[#78350F] flex items-center gap-1.5">
                    <Hammer className="w-3.5 h-3.5" />
                    <span>Customs Relic Synthesis Forge (Free)</span>
                  </div>
                  <p className="text-[11px] text-[#4A3B27]">
                    Select 2 non-cursed Standard/Rare Ward Seals to fuse into 1 boosted Hybrid Seal.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!canFusePair}
                  data-testid="shop-forge-fuse-btn"
                  onClick={() => {
                    if (!canFusePair) return;
                    soundFx.playStamp();
                    onSynthesizeSeals(forgeSelection[0], forgeSelection[1]);
                    setForgeSelection([]);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#1A2130] text-[#E2C275] font-mono-tabular text-[10px] font-black uppercase tracking-wider disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  Fuse Selected ({forgeSelection.length}/2)
                </button>
              </div>
              {run.seals.length < 2 ? (
                <p className="text-[11px] italic text-[#7A6B4F]">
                  Carry at least 2 Ward Seals to use the Synthesis Forge.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {run.seals.map((seal, idx) => {
                    const eligible =
                      !seal.isCursed &&
                      !seal.id.startsWith('forged-') &&
                      (seal.rarity === 'Standard' || seal.rarity === 'Rare');
                    const selected = forgeSelection.includes(idx);
                    return (
                      <button
                        key={`${seal.id}-${idx}`}
                        type="button"
                        disabled={!eligible}
                        onClick={() => toggleForgeIndex(idx)}
                        className={`p-2 rounded-lg border text-left transition-all ${
                          selected
                            ? 'bg-[#1A2130] text-[#F5EFE2] border-[#C8A24A] shadow cursor-pointer'
                            : eligible
                            ? 'bg-[#FDFBF6] text-[#1A2130] border-[#D5C9B0] hover:border-[#1A2130] cursor-pointer'
                            : 'bg-[#EBE3D2]/60 text-[#8E8168] border-dashed border-[#C8B998] cursor-not-allowed opacity-60'
                        }`}
                      >
                        <div className="text-[10.5px] font-bold truncate">{seal.name}</div>
                        <div className="font-mono-tabular text-[10px] uppercase opacity-75">
                          {seal.rarity} · {seal.synergyTag}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#EBE3D2] border-t border-[#D5C9B0] flex items-center justify-between gap-2">
          <span className="hidden sm:inline font-mono-tabular text-[10px] text-[#6B5E46]">
            Keys: 1–6 Goods · 7–0/F Services · R Restock · Esc Leave
          </span>
          <button
            type="button"
            onClick={() => {
              soundFx.playPageFlip();
              onLeave();
            }}
            className="ml-auto px-5 py-2 rounded-lg bg-[#0E1525] text-[#E2C275] font-mono-tabular text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 hover:bg-[#192540] cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Continue Transit →</span>
            <kbd className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-white/10 text-[#E2C275] text-[10px]">
              ESC
            </kbd>
          </button>
        </div>
      </div>
    </div>
  );
};
