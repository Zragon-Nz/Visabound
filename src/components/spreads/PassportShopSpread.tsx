import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Coins,
  Droplets,
  Flame,
  Palette,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  COURIERS,
  DUTY_FREE_ATELIER_ITEMS,
  DUTY_FREE_SUPPLIES,
  FOIL_CRAFT_COST_BY_RARITY,
} from '../../game/data';
import {
  getDutyFreeRestockCost,
  isAtelierItemOwned,
} from '../../game/engine';
import { PlayerSaveState } from '../../game/types';
import { soundFx } from '../../utils/audio';
import { GuillochePatternSvg } from '../ArtAssets';
import { FlipLeafHandle, FlipLeafTransition } from '../FlipLeafTransition';
import { ItemArtSvg } from '../ItemAssets';
import { CharacterSprite2D, getFoilCollectorScheme } from '../Sprites2D';

interface PassportShopSpreadProps {
  save: PlayerSaveState;
  onBuySupply: (supplyId: string) => { ok: boolean; error?: string };
  onBuyRequisition: (offerId: string) => { ok: boolean; error?: string };
  onRestockRequisition: () => { ok: boolean; error?: string };
  onBuyAtelier: (itemId: string) => { ok: boolean; error?: string };
  onCraftFoil: (courierId: string) => { ok: boolean; error?: string };
}

export const PassportShopSpread: React.FC<PassportShopSpreadProps> = ({
  save,
  onBuySupply,
  onBuyRequisition,
  onRestockRequisition,
  onBuyAtelier,
  onCraftFoil,
}) => {
  const [rightSection, setRightSection] = useState<'atelier' | 'foil'>('atelier');
  const [rightDir, setRightDir] = useState<'forward' | 'backward'>('forward');
  const shopFlipRef = useRef<FlipLeafHandle | null>(null);
  const [receiptStamp, setReceiptStamp] = useState<{ label: string; id: number } | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const stampTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (stampTimerRef.current !== null) {
        window.clearTimeout(stampTimerRef.current);
      }
    };
  }, []);

  const triggerReceipt = (label: string, text: string, isFoil = false) => {
    if (isFoil) {
      soundFx.playFoilPrismChime();
    } else {
      soundFx.playStamp();
    }
    setReceiptStamp({ label, id: Date.now() });
    setFeedback({ ok: true, text });
    if (stampTimerRef.current !== null) {
      window.clearTimeout(stampTimerRef.current);
    }
    stampTimerRef.current = window.setTimeout(() => {
      setReceiptStamp(null);
      stampTimerRef.current = null;
    }, 1450);
  };

  const handleSupplyBuy = (id: string, name: string) => {
    const res = onBuySupply(id);
    if (res.ok) {
      triggerReceipt('PAID · DUTY FREE', `Issued ${name} to Passport Manifest.`);
    } else {
      soundFx.playClick();
      setFeedback({ ok: false, text: res.error ?? 'Insufficient Mint Marks.' });
    }
  };

  const handleReqBuy = (offerId: string, label: string) => {
    const res = onBuyRequisition(offerId);
    if (res.ok) {
      triggerReceipt('PAID · DUTY FREE', `Diplomatic Requisition stamped: ${label}.`);
    } else {
      soundFx.playClick();
      setFeedback({ ok: false, text: res.error ?? 'Unable to complete requisition.' });
    }
  };

  const handleRestock = () => {
    const res = onRestockRequisition();
    if (res.ok) {
      soundFx.playPageFlip();
      setFeedback({ ok: true, text: 'Diplomatic Requisition counter restocked with fresh stock!' });
    } else {
      soundFx.playClick();
      setFeedback({ ok: false, text: res.error ?? 'Not enough Mint Marks to restock.' });
    }
  };

  const handleAtelierBuy = (itemId: string, name: string) => {
    const res = onBuyAtelier(itemId);
    if (res.ok) {
      triggerReceipt('ATELIER SEALED', `Unlocked ${name} in Profile Studio!`);
    } else {
      soundFx.playClick();
      setFeedback({ ok: false, text: res.error ?? 'Unable to acquire Atelier item.' });
    }
  };

  const handleFoilMint = (courierId: string, name: string) => {
    const res = onCraftFoil(courierId);
    if (res.ok) {
      triggerReceipt('FOIL MINTED', `Archival Foil Edition minted for ${name}!`, true);
    } else {
      soundFx.playClick();
      setFeedback({ ok: false, text: res.error ?? 'Not enough Consular Foil Shards.' });
    }
  };

  const restockCost = getDutyFreeRestockCost(save.dutyFreeShop?.restockCount ?? 0);
  const reqOffers = save.dutyFreeShop?.requisitionOffers ?? [];
  const ownedCouriers = COURIERS.filter((c) => Boolean(save.roster[c.id]));

  return (
    <div
      className="relative grid grid-cols-1 lg:grid-cols-2 min-h-[570px]"
      data-testid="passport-shop-spread"
    >
      {/* TILTED "PAID · DUTY FREE" RUBBER RECEIPT STAMP OVERLAY */}
      {receiptStamp && (
        <div
          key={receiptStamp.id}
          aria-live="polite"
          data-testid="duty-free-receipt-stamp"
          className="pointer-events-none fixed lg:absolute inset-0 z-40 flex items-center justify-center"
        >
          <div className="animate-receipt-stamp px-6 py-3 rounded-lg border-4 border-double border-[#991B1B] bg-[#F6F2E9]/95 shadow-[0_14px_40px_rgba(0,0,0,0.45)] text-center">
            <div className="font-mono-tabular text-[10px] font-black uppercase tracking-[0.26em] text-[#8C6422]">
              PORT VAEL CONSULAR EXCHANGE
            </div>
            <div className="font-serif-editorial text-2xl sm:text-3xl font-black tracking-[0.12em] text-[#991B1B] uppercase">
              {receiptStamp.label}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* LEFT PAGE: FIELD SUPPLY COUNTER + DIPLOMATIC REQUISITION DEALS    */}
      {/* ================================================================= */}
      <div className="relative p-4 sm:p-6 border-b lg:border-b-0 lg:border-r border-[#DDD2BC] spine-shadow-left flex flex-col justify-between gap-3 overflow-hidden">
        <GuillochePatternSvg className="absolute inset-0 w-full h-full opacity-45" />

        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#D5C9B0] pb-2.5">
            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
                DUTY-FREE &amp; CONSULAR EXCHANGE · TERMINAL CONCOURSE
              </p>
              <h2 className="font-serif-editorial text-xl font-bold text-[#1A2130]">
                Field Supply &amp; Daily Deals
              </h2>
            </div>
            <div className="flex items-center gap-1.5 font-mono-tabular text-[10px]">
              <span className="px-2 py-1 rounded bg-[#1A2130] text-[#E2C275] font-black flex items-center gap-1">
                <Coins className="w-3 h-3" />
                {save.mintMarks} M
              </span>
              <span className="px-2 py-1 rounded bg-[#0E2433] text-[#67E8F9] font-black border border-cyan-500/40">
                ✦ {save.foilShards ?? 0} Shards
              </span>
            </div>
          </div>

          {feedback && (
            <div
              className={`px-3 py-1.5 rounded-lg border font-mono-tabular text-[10px] font-bold ${
                feedback.ok
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-red-50 border-red-300 text-red-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* SECTION 1: FIELD SUPPLY COUNTER */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono-tabular text-[10px] font-black uppercase tracking-wider text-[#1A2130]">
              <span className="flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-[#9A7228]" />
                1. Field Supply Counter
              </span>
              {(save.bonusStartingScoutFlares ?? 0) > 0 && (
                <span className="text-amber-800 flex items-center gap-1 text-[10px]">
                  <Flame className="w-3 h-3" />
                  Next Run +{save.bonusStartingScoutFlares} Flare
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {DUTY_FREE_SUPPLIES.map((sup, idx) => {
                const boughtToday = save.dutyFreeShop?.supplyPurchasesToday?.[sup.id] ?? 0;
                const soldOut = boughtToday >= sup.dailyLimit;
                const graceAlreadyActive = Boolean(
                  sup.grant.graceStamp && save.dailyCheckIn.graceStampAvailable
                );
                const canAfford = !soldOut && !graceAlreadyActive && save.mintMarks >= sup.priceMarks;
                const isWideTail =
                  idx === DUTY_FREE_SUPPLIES.length - 1 && DUTY_FREE_SUPPLIES.length % 2 === 1;
                return (
                  <div
                    key={sup.id}
                    className={`p-2 rounded-xl border flex flex-col justify-between gap-1.5 ${
                      isWideTail ? 'sm:col-span-2 sm:flex-row sm:items-center sm:gap-3' : ''
                    } ${
                      soldOut || graceAlreadyActive
                        ? 'bg-[#EBE3D2]/65 border-[#C8B998] opacity-75'
                        : 'bg-[#FDFBF6]/95 border-[#D5C9B0]'
                    }`}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <ItemArtSvg artId={sup.artId} className="w-8 h-8 rounded shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[11.5px] font-bold text-[#1A2130] leading-tight">
                          {sup.name}
                        </div>
                        <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#8C6422] font-bold">
                          {sup.code} · {boughtToday}/{sup.dailyLimit} Today
                        </div>
                        <p className="text-[10px] text-[#5C6478] leading-snug mt-0.5 line-clamp-2">
                          {sup.description}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      data-testid={`buy-supply-${sup.id}`}
                      onClick={() => handleSupplyBuy(sup.id, sup.name)}
                      className={`${
                        isWideTail ? 'w-full sm:w-auto sm:shrink-0 sm:px-3.5' : 'w-full px-2'
                      } py-1 rounded-lg font-mono-tabular text-[10px] font-black uppercase tracking-wider transition-colors whitespace-nowrap ${
                        soldOut || graceAlreadyActive
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 cursor-default'
                          : canAfford
                          ? 'bg-[#1A2130] text-[#E2C275] hover:bg-[#27344E] cursor-pointer'
                          : 'bg-[#E6DCC6] text-[#8E8168] cursor-not-allowed'
                      }`}
                    >
                      {soldOut
                        ? 'Quota Filled'
                        : graceAlreadyActive
                        ? 'Grace Active'
                        : `Buy · ${sup.priceMarks} Marks`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SECTION 2: DIPLOMATIC REQUISITION (ROTATING DAILY DEALS) */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-tabular text-[10px] font-black uppercase tracking-wider text-[#1A2130] flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#991B1B]" />
                2. Diplomatic Requisition · {save.dutyFreeShop?.dateStr}
              </span>
              <button
                type="button"
                disabled={save.mintMarks < restockCost}
                data-testid="duty-free-restock-btn"
                onClick={handleRestock}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#EBE3D2] hover:bg-[#DFD2B8] border border-[#C8B998] font-mono-tabular text-[10px] font-bold uppercase text-[#1A2130] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Restock ({restockCost}M)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {reqOffers.map((offer) => {
                const alreadyOwnedCharter =
                  offer.kind === 'charter' &&
                  Boolean(offer.targetId && save.equipmentInventory.includes(offer.targetId));
                const soldOut = offer.purchased || alreadyOwnedCharter;
                const canAfford = !soldOut && save.mintMarks >= offer.priceMarks;
                return (
                  <div
                    key={offer.id}
                    className={`relative p-2.5 rounded-xl border flex flex-col justify-between gap-2 ${
                      soldOut
                        ? 'bg-[#EBE3D2]/65 border-[#C8B998] opacity-70'
                        : offer.discounted
                        ? 'bg-amber-50/90 border-[#C8A24A] shadow-sm'
                        : 'bg-[#FDFBF6]/95 border-[#D5C9B0]'
                    }`}
                  >
                    {offer.discounted && !soldOut && (
                      <span className="absolute -top-2 right-2 px-1.5 py-0.5 rounded bg-[#991B1B] text-[#FEF3C7] font-mono-tabular text-[10px] font-black uppercase tracking-wider shadow">
                        25% OFF · DUTY FREE
                      </span>
                    )}
                    <div className="flex items-start gap-2">
                      <ItemArtSvg artId={offer.artId} className="w-9 h-9 rounded shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1A2130] leading-tight truncate">
                          {offer.name}
                        </div>
                        <p className="text-[10px] text-[#5C6478] leading-snug mt-0.5">
                          {offer.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      data-testid={`buy-requisition-${offer.id}`}
                      onClick={() => handleReqBuy(offer.id, offer.name)}
                      className={`w-full py-1.5 px-2.5 rounded-lg font-mono-tabular text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 ${
                        soldOut
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 cursor-default'
                          : canAfford
                          ? 'bg-[#991B1B] hover:bg-[#7F1D1D] text-[#FEF3C7] cursor-pointer'
                          : 'bg-[#E6DCC6] text-[#8E8168] cursor-not-allowed'
                      }`}
                    >
                      {soldOut ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>{alreadyOwnedCharter ? 'Owned' : 'Stamped Paid'}</span>
                        </>
                      ) : (
                        <>
                          {offer.discounted && (
                            <span className="line-through opacity-65 text-[10px]">
                              {offer.basePriceMarks}M
                            </span>
                          )}
                          <span>Claim · {offer.priceMarks} Marks</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="relative z-10 pt-2 border-t border-[#D5C9B0] flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[10px] text-[#5C6478]">
          <span className="flex items-center gap-1">
            <Droplets className="w-3 h-3 text-sky-700" />
            Ink {save.auditInk} · Manuals {save.fieldManuals} · Vouchers {save.vaultVouchers}
          </span>
          <span>Zero Pay-to-Win · Earned Marks &amp; Shards Only</span>
        </div>
      </div>

      {/* ================================================================= */}
      {/* RIGHT PAGE: PASSPORT ATELIER <-> MINT & FOIL EXCHANGE             */}
      {/* ================================================================= */}
      <div className="relative p-4 sm:p-6 spine-shadow-right flex flex-col justify-between gap-3">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2 border-b border-[#D5C9B0] pb-2.5">
            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
                PERMANENT COSMETICS &amp; ARCHIVAL FOIL MINT
              </p>
              <h2 className="font-serif-editorial text-xl font-bold text-[#1A2130]">
                {rightSection === 'atelier' ? 'Passport Atelier' : 'Mint & Foil Exchange'}
              </h2>
            </div>

            <div className="flex gap-1 bg-[#EBE3D2] p-1 rounded-lg border border-[#C8B998]">
              <button
                type="button"
                data-testid="shop-tab-atelier"
                onClick={() => {
                  if (rightSection === 'atelier') return;
                  shopFlipRef.current?.captureBeforeFlip();
                  setRightDir('backward');
                  soundFx.playPageFlip();
                  setRightSection('atelier');
                }}
                className={`px-2.5 py-1 rounded font-mono-tabular text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer ${
                  rightSection === 'atelier'
                    ? 'bg-[#1A2130] text-[#E2C275]'
                    : 'text-[#5C6478]'
                }`}
              >
                <Palette className="w-3 h-3" />
                <span>Atelier</span>
              </button>
              <button
                type="button"
                data-testid="shop-tab-foil"
                onClick={() => {
                  if (rightSection === 'foil') return;
                  shopFlipRef.current?.captureBeforeFlip();
                  setRightDir('forward');
                  soundFx.playPageFlip();
                  setRightSection('foil');
                }}
                className={`px-2.5 py-1 rounded font-mono-tabular text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer ${
                  rightSection === 'foil'
                    ? 'bg-[#1A2130] text-[#67E8F9]'
                    : 'text-[#5C6478]'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>Foil Mint</span>
              </button>
            </div>
          </div>

          <FlipLeafTransition
            ref={shopFlipRef}
            pageKey={rightSection}
            direction={rightDir}
            mode="single"
            reducedMotion={save.settings.vfxIntensity === 'reduced'}
          >
            {/* SECTION 3: PASSPORT ATELIER (PERMANENT COSMETIC UNLOCKS) */}
            {rightSection === 'atelier' && (
              <div className="space-y-2 max-h-[540px] overflow-y-auto archival-scroll pr-1" data-testid="shop-atelier-list">
                {DUTY_FREE_ATELIER_ITEMS.map((item) => {
                  const owned = isAtelierItemOwned(save, item.id);
                  const canAfford = !owned && save.mintMarks >= item.priceMarks;
                  return (
                    <div
                      key={item.id}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 ${
                        owned
                          ? 'bg-emerald-50/65 border-emerald-300/70'
                          : 'bg-[#FDFBF6] border-[#D5C9B0]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ItemArtSvg artId={item.artId} className="w-9 h-9 rounded-lg border border-[#C8A24A]/70 shrink-0 shadow-inner" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-[#1A2130] truncate">
                              {item.name}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-[#EBE3D2] font-mono-tabular text-[10px] font-bold uppercase text-[#6B5B3E]">
                              {item.kind.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-[10px] text-[#5C6478] leading-snug mt-0.5">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      {owned ? (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 font-mono-tabular text-[10px] font-black uppercase">
                          <Check className="w-3 h-3" />
                          Owned
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          data-testid={`buy-atelier-${item.id}`}
                          onClick={() => handleAtelierBuy(item.id, item.name)}
                          className={`shrink-0 px-3 py-1.5 rounded-lg font-mono-tabular text-[10px] font-black uppercase ${
                            canAfford
                              ? 'bg-[#1A2130] text-[#E2C275] hover:bg-[#27344E] cursor-pointer'
                              : 'bg-[#E6DCC6] text-[#8E8168] cursor-not-allowed'
                          }`}
                        >
                          {item.priceMarks}M
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* SECTION 4: MINT & FOIL EXCHANGE (CRAFT ARCHIVAL FOIL COURIERS) */}
            {rightSection === 'foil' && (
              <div className="space-y-2.5" data-testid="shop-foil-exchange">
                <div className="p-2.5 rounded-lg bg-[#0E1525] text-[#F5EFE2] border border-cyan-400/45 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-mono-tabular text-[10px] font-black uppercase tracking-wider text-[#67E8F9]">
                      ✦ Consular Foil Mint Reserve
                    </div>
                    <p className="text-[10.5px] text-slate-300 mt-0.5">
                      Convert Foil Shards into bespoke Archival Foil Editions (+3% Bond XP &amp; Foil Bio Photo).
                    </p>
                  </div>
                  <div className="shrink-0 font-mono-tabular text-sm font-black text-[#FDE68A] px-2.5 py-1 rounded bg-white/10 border border-[#E2C275]/40">
                    ✦ {save.foilShards ?? 0}
                  </div>
                </div>

                <div className="space-y-2 max-h-[450px] overflow-y-auto archival-scroll pr-1">
                  {ownedCouriers.map((c) => {
                    const prog = save.roster[c.id];
                    const hasFoil = Boolean(prog?.hasFoil);
                    const cost = FOIL_CRAFT_COST_BY_RARITY[c.rarity];
                    const scheme = getFoilCollectorScheme(c.id);
                    const canCraft = !hasFoil && (save.foilShards ?? 0) >= cost;
                    return (
                      <div
                        key={c.id}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 ${
                          hasFoil
                            ? 'bg-cyan-50/70 border-cyan-400/70 archival-foil-sheen'
                            : 'bg-[#FDFBF6] border-[#D5C9B0]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-11 h-12 rounded-lg bg-[#12192A] border border-[#E2C275]/60 flex items-center justify-center shrink-0">
                            <CharacterSprite2D
                              courierId={c.id}
                              element={c.element}
                              pose="idle"
                              facing="right"
                              showShadow={false}
                              isFoil={true}
                              className="w-10 h-11"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-[#1A2130] truncate">
                                {c.name}
                              </span>
                              <span className="font-mono-tabular text-[10px] text-amber-700 font-bold">
                                {'★'.repeat(c.rarity)}
                              </span>
                            </div>
                            <div className="font-mono-tabular text-[10px] font-bold text-cyan-800">
                              {scheme.scheme} · +3% Bond XP
                            </div>
                          </div>
                        </div>

                        {hasFoil ? (
                          <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0E1525] text-[#67E8F9] font-mono-tabular text-[10px] font-black uppercase">
                            <Check className="w-3 h-3" />
                            Foil Owned
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canCraft}
                            data-testid={`craft-foil-${c.id}`}
                            onClick={() => handleFoilMint(c.id, c.name)}
                            className={`shrink-0 px-2.5 py-1.5 rounded-lg font-mono-tabular text-[10px] font-black uppercase ${
                              canCraft
                                ? 'bg-gradient-to-r from-[#0E1525] to-[#164E63] text-[#FDE68A] border border-cyan-400/60 cursor-pointer'
                                : 'bg-[#E6DCC6] text-[#8E8168] cursor-not-allowed'
                            }`}
                          >
                            Mint · {cost}✦
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </FlipLeafTransition>
        </div>

        <div className="p-2.5 rounded-lg bg-[#EBE3D2]/85 border border-[#D5C9B0] font-mono-tabular text-[10px] text-[#4C556A]">
          Earn Consular Foil Shards from duplicate Foil summons (+15/+30/+60), Joint Raid chests, and declassifying Hidden Visa Stamps (+15).
        </div>
      </div>
    </div>
  );
};
