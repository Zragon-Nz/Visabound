import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Gift,
  Handshake,
  Loader2,
  Mail,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  COURIER_MAP,
  JOINT_RAID_MILESTONES,
  PASSPORT_COVER_MATERIALS,
  TRAIT_MAP,
  VISA_STAMPS,
} from '../../game/data';
import { getBearerPassportCode } from '../../game/engine';
import { FellowEnvoy, PlayerSaveState } from '../../game/types';
import { soundFx } from '../../utils/audio';
import { lookupEnvoyByQuery } from '../../utils/envoyDirectory';
import { BearerAvatarSvg, CourierPortraitSvg, GuillochePatternSvg } from '../ArtAssets';

interface DiplomaticRegistrySpreadProps {
  save: PlayerSaveState;
  onRegisterEnvoy: (envoy: FellowEnvoy) => { ok: boolean; error?: string };
  onRemoveEnvoy: (envoyId: string) => void;
  onSelectEscort: (envoyId: string | null) => void;
  onExchangeAllPostcards: () => { marks: number; ink: number; exchangedCount: number };
  onLaunchCalibrationDuel: (envoyId: string | null) => void;
  onLaunchJointRaid: (envoyId: string | null) => void;
  onClaimRaidChest: (chestId: string) => void;
}

export const DiplomaticRegistrySpread: React.FC<DiplomaticRegistrySpreadProps> = ({
  save,
  onRegisterEnvoy,
  onRemoveEnvoy,
  onSelectEscort,
  onExchangeAllPostcards,
  onLaunchCalibrationDuel,
  onLaunchJointRaid,
  onClaimRaidChest,
}) => {
  const [selectedEnvoyId, setSelectedEnvoyId] = useState<string | null>(
    save.fellowEnvoys[0]?.id ?? null
  );
  const [lookupInput, setLookupInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [foundPreview, setFoundPreview] = useState<{
    envoy: FellowEnvoy;
    source: 'directory' | 'code' | 'local';
  } | null>(null);
  const [registerFeedback, setRegisterFeedback] = useState<{
    ok: boolean;
    msg: string;
    notFound?: boolean;
  } | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedShareCode, setCopiedShareCode] = useState(false);
  const [postcardMsg, setPostcardMsg] = useState<string | null>(null);

  // Keep selectedEnvoyId synced if the currently selected friend is removed or list changes
  useEffect(() => {
    if (save.fellowEnvoys.length === 0) {
      if (selectedEnvoyId !== null) setSelectedEnvoyId(null);
      return;
    }
    if (!selectedEnvoyId || !save.fellowEnvoys.some((e) => e.id === selectedEnvoyId)) {
      setSelectedEnvoyId(save.fellowEnvoys[0].id);
    }
  }, [save.fellowEnvoys, selectedEnvoyId]);

  const selectedEnvoy =
    save.fellowEnvoys.find((e) => e.id === selectedEnvoyId) ?? save.fellowEnvoys[0] ?? null;
  const myShareCode = getBearerPassportCode(save);
  const today = new Date().toISOString().slice(0, 10);
  const unexchangedCount = save.fellowEnvoys.filter(
    (e) => e.lastPostcardSentDate !== today
  ).length;

  const raid = save.raidProgress;
  const totalRaidDamage = raid.totalDamageDealt;
  const playerRaidSum = raid.partnerHistory.reduce((s, h) => s + h.playerDamage, 0);
  const partnerRaidSum = raid.partnerHistory.reduce((s, h) => s + h.partnerDamage, 0);
  const maxRaidThreshold =
    JOINT_RAID_MILESTONES[JOINT_RAID_MILESTONES.length - 1]?.threshold ?? 2000;
  const raidPercent = Math.min(100, Math.round((totalRaidDamage / maxRaidThreshold) * 100));

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lookupLoading) return;
    setRegisterFeedback(null);
    setFoundPreview(null);
    setLookupLoading(true);

    try {
      const res = await lookupEnvoyByQuery(save, lookupInput);
      if (res.ok) {
        soundFx.playClick();
        setFoundPreview({ envoy: res.envoy, source: res.source });
      } else {
        soundFx.playClick();
        setRegisterFeedback({
          ok: false,
          msg: res.error,
          notFound: Boolean(res.notFound),
        });
      }
    } finally {
      setLookupLoading(false);
    }
  };

  const handleConfirmStampEnvoy = () => {
    if (!foundPreview) return;
    const res = onRegisterEnvoy(foundPreview.envoy);
    if (res.ok) {
      soundFx.playStamp();
      setSelectedEnvoyId(foundPreview.envoy.id);
      setFoundPreview(null);
      setLookupInput('');
      setRegisterFeedback({
        ok: true,
        msg: `${foundPreview.envoy.callsign} stamped into your Diplomatic Registry!`,
      });
    } else {
      soundFx.playClick();
      setRegisterFeedback({
        ok: false,
        msg: res.error ?? "Can't find — unable to stamp Envoy.",
      });
    }
  };

  const handleCopyShortId = () => {
    soundFx.playClick();
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(save.playerSerialId).catch(() => {});
    }
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  };

  const handleCopyShareCode = () => {
    soundFx.playClick();
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(myShareCode).catch(() => {});
    }
    setCopiedShareCode(true);
    window.setTimeout(() => setCopiedShareCode(false), 1800);
  };

  const handleExchangePostcards = () => {
    if (save.fellowEnvoys.length === 0) return;
    const res = onExchangeAllPostcards();
    if (res.exchangedCount > 0) {
      soundFx.playStamp();
      setPostcardMsg(
        `Stamped ${res.exchangedCount} Postcards: +${res.marks} Marks, +${res.ink} Audit Ink & Bond XP!`
      );
    } else {
      soundFx.playClick();
      setPostcardMsg('All Fellow Envoy postcards already exchanged today.');
    }
  };

  const showcaseDef = selectedEnvoy
    ? COURIER_MAP[selectedEnvoy.showcaseCourier.courierId]
    : undefined;
  const isCurrentEscort = Boolean(
    selectedEnvoy && save.selectedEscortEnvoyId === selectedEnvoy.id
  );
  const envoyCover =
    PASSPORT_COVER_MATERIALS[selectedEnvoy?.coverMaterial ?? 'obsidian_navy'] ??
    PASSPORT_COVER_MATERIALS.obsidian_navy;
  const previewShowcaseDef = foundPreview
    ? COURIER_MAP[foundPreview.envoy.showcaseCourier.courierId]
    : undefined;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[570px]">
      {/* LEFT PAGE: REAL ENVOY LOOKUP, OWN PASSPORT ID & REGISTERED FRIENDS */}
      <div className="relative min-w-0 p-4 sm:p-6 border-b lg:border-b-0 lg:border-r border-[#DDD2BC] spine-shadow-left flex flex-col justify-between overflow-hidden">
        <GuillochePatternSvg className="absolute inset-0 w-full h-full opacity-50" />

        <div className="relative z-10 space-y-3">
          <div className="flex items-start justify-between gap-2 border-b border-[#D5C9B0] pb-2">
            <div className="min-w-0">
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
                DIPLOMATIC REGISTRY · {save.fellowEnvoys.length} REGISTERED{' '}
                {save.fellowEnvoys.length === 1 ? 'ENVOY' : 'ENVOYS'}
              </p>
              <h2 className="font-serif-editorial text-xl font-bold text-[#1A2130]">
                Fellow Envoys &amp; Postcards
              </h2>
            </div>
            <button
              type="button"
              onClick={handleExchangePostcards}
              disabled={save.fellowEnvoys.length === 0}
              data-testid="exchange-postcards-btn"
              className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-lg font-mono-tabular text-[10px] font-bold uppercase tracking-wider transition-colors ${
                save.fellowEnvoys.length === 0
                  ? 'bg-[#EBE3D2] text-[#7A6B4F] border border-[#D5C9B0] cursor-not-allowed opacity-75'
                  : unexchangedCount > 0
                  ? 'bg-[#1E3A8A] text-[#FBF6EA] hover:bg-[#172D6B] border border-[#E2C275] cursor-pointer'
                  : 'bg-[#EBE3D2] text-[#6B5B3E] border border-[#C8B998] cursor-pointer'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>
                {save.fellowEnvoys.length === 0
                  ? 'No Friends'
                  : unexchangedCount > 0
                  ? `Stamp All (${unexchangedCount})`
                  : 'Exchanged ✓'}
              </span>
            </button>
          </div>

          {postcardMsg && (
            <div className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-900 font-mono-tabular text-[10px] font-bold">
              {postcardMsg}
            </div>
          )}

          {/* Your Passport ID + Cross-Device Share Code + Real Friend ID Lookup */}
          <div className="p-3 rounded-xl bg-[#FDFBF6]/95 border border-[#D5C9B0] space-y-2.5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E8DFCE]">
              <div className="min-w-0">
                <div className="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#7A6B4F]">
                  Your Passport ID
                </div>
                <div
                  data-testid="own-passport-serial-id"
                  className="font-mono-tabular text-xs font-black tracking-[0.12em] text-[#1A2130]"
                >
                  {save.playerSerialId}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyShortId}
                  data-testid="copy-short-id-btn"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] rounded-lg bg-[#1A2130] text-[#E2C275] hover:bg-[#27324A] font-mono-tabular text-[10px] font-bold uppercase cursor-pointer transition-colors"
                >
                  {copiedId ? (
                    <Check className="w-3 h-3 shrink-0 text-emerald-300" />
                  ) : (
                    <Copy className="w-3 h-3 shrink-0" />
                  )}
                  <span>{copiedId ? 'ID Copied!' : 'Copy ID'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyShareCode}
                  data-testid="copy-share-code-btn"
                  title={myShareCode}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] rounded-lg bg-[#F4ECD9] text-[#1A2130] hover:bg-[#EAE0C8] border border-[#C8B998] font-mono-tabular text-[10px] font-bold uppercase cursor-pointer transition-colors"
                >
                  {copiedShareCode ? (
                    <Check className="w-3 h-3 shrink-0 text-emerald-700" />
                  ) : (
                    <Copy className="w-3 h-3 shrink-0 text-[#8C6422]" />
                  )}
                  <span>{copiedShareCode ? 'Code Copied!' : 'Copy Share Code'}</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleLookup} className="flex gap-1.5">
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => {
                  // Preserve exact Base64URL case for portable VB- share codes!
                  setLookupInput(e.target.value);
                  if (registerFeedback) setRegisterFeedback(null);
                }}
                placeholder="Friend's Passport ID (VB-2026-XXXX) or VB- code..."
                data-testid="register-envoy-input"
                aria-label="Friend Passport ID or Share Code"
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white border border-[#C8B998] font-mono-tabular text-[11px] font-bold text-[#1A2130] placeholder:text-[#8A7D65] focus:outline-none focus:border-[#1A2130]"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                data-testid="register-envoy-submit"
                className="shrink-0 flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg bg-[#1A2130] text-[#E2C275] hover:bg-[#27324A] disabled:opacity-60 font-mono-tabular text-[10px] font-bold uppercase cursor-pointer transition-colors"
              >
                {lookupLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Search className="w-3.5 h-3.5" />
                )}
                <span>{lookupLoading ? 'Finding...' : 'Find'}</span>
              </button>
            </form>

            {/* Feedback Banner: Prominent "Can't find" error or Stamp confirmation */}
            {registerFeedback && (
              <div
                data-testid={
                  registerFeedback.notFound ? 'envoy-not-found-banner' : 'envoy-feedback-banner'
                }
                role="status"
                className={`px-2.5 py-2 rounded-lg border font-mono-tabular text-[10px] font-bold flex items-start gap-2 ${
                  registerFeedback.ok
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-red-50 border-red-300 text-red-900'
                }`}
              >
                {!registerFeedback.ok && (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-700" />
                )}
                <span className="leading-snug">{registerFeedback.msg}</span>
              </div>
            )}

            {/* Live Envoy Found Verification Card */}
            {foundPreview && (
              <div
                data-testid="envoy-found-card"
                className="p-2.5 rounded-xl bg-[#1A2130] text-[#F5EFE2] border border-[#C8A24A] shadow-md space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BearerAvatarSvg
                      avatarId={foundPreview.envoy.avatarId}
                      photoFrame="foil"
                      className="w-10 h-12 rounded shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-emerald-300 font-bold">
                        ENVOY VERIFIED ·{' '}
                        {foundPreview.source === 'code' ? 'SHARE CODE' : 'LIVE DIRECTORY'}
                      </div>
                      <div className="font-serif-editorial text-sm font-bold text-[#F5EFE2] truncate">
                        {foundPreview.envoy.callsign}
                      </div>
                      <div className="font-mono-tabular text-[10px] text-[#E2C275] truncate">
                        {foundPreview.envoy.title} · {foundPreview.envoy.homeWard}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFoundPreview(null)}
                    aria-label="Dismiss preview"
                    className="p-1 rounded bg-white/10 hover:bg-white/20 text-[#CBD5E1] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {previewShowcaseDef && (
                  <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-black/30 border border-white/10 font-mono-tabular text-[10px]">
                    <span className="text-[#CBD5E1] truncate">
                      Escort: <strong className="text-white">{previewShowcaseDef.name}</strong> Lv.
                      {foundPreview.envoy.showcaseCourier.level} (
                      {foundPreview.envoy.showcaseCourier.statGrade})
                    </span>
                    {foundPreview.envoy.showcaseCourier.isFoil && (
                      <span className="shrink-0 px-1.5 py-0.5 rounded bg-cyan-400/20 text-cyan-200 border border-cyan-300/40 font-black">
                        ✦ FOIL
                      </span>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleConfirmStampEnvoy}
                  data-testid="confirm-stamp-envoy-btn"
                  className="w-full py-2 min-h-[36px] rounded-lg bg-[#C8A24A] hover:bg-[#D8B45E] text-[#141A26] font-mono-tabular text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Stamp Into Diplomatic Registry</span>
                </button>
              </div>
            )}
          </div>

          {/* Registered Friends Roster OR Clean Empty State */}
          {save.fellowEnvoys.length === 0 ? (
            <div
              data-testid="empty-registry-left"
              className="p-4 rounded-xl bg-[#F8F3E6]/90 border border-dashed border-[#C5B38E] text-center space-y-2.5"
            >
              <div className="w-11 h-11 mx-auto rounded-full bg-[#1A2130] text-[#E2C275] border border-[#C8A24A]/60 flex items-center justify-center shadow-sm">
                <Handshake className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif-editorial text-base font-bold text-[#1A2130]">
                  No Fellow Envoys Registered Yet
                </h3>
                <p className="text-xs text-[#554B3B] leading-relaxed max-w-sm mx-auto">
                  Share your Passport ID (
                  <strong className="font-mono-tabular text-[#1A2130]">
                    {save.playerSerialId}
                  </strong>
                  ) with a friend, or search their Passport ID above to exchange daily postcards,
                  borrow their Consular Escort, and spar against their squad.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[310px] overflow-y-auto archival-scroll pr-1">
              {save.fellowEnvoys.map((envoy) => {
                const active = selectedEnvoy?.id === envoy.id;
                const isEscort = save.selectedEscortEnvoyId === envoy.id;
                const sc = COURIER_MAP[envoy.showcaseCourier.courierId];
                return (
                  <button
                    key={envoy.id}
                    type="button"
                    data-testid={`envoy-card-${envoy.id}`}
                    onClick={() => {
                      soundFx.playClick();
                      setSelectedEnvoyId(envoy.id);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#1A2130] text-[#F5EFE2] border-[#C8A24A] shadow-md'
                        : 'bg-[#FDFBF6] text-[#1A2130] border-[#D5C9B0] hover:border-[#1A2130]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <BearerAvatarSvg
                        avatarId={envoy.avatarId}
                        className="w-9 h-11 rounded shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono-tabular text-[11px] font-black truncate">
                            {envoy.callsign}
                          </span>
                          {isEscort && (
                            <span className="shrink-0 px-1.5 py-0.5 rounded bg-emerald-600 text-white font-mono-tabular text-[10px] font-black">
                              ESCORT
                            </span>
                          )}
                        </div>
                        <div
                          className={`font-mono-tabular text-[10px] truncate ${
                            active ? 'text-[#E2C275]' : 'text-[#8C6422]'
                          }`}
                        >
                          {envoy.title}
                        </div>
                        <div
                          className={`text-[10px] truncate mt-0.5 ${
                            active ? 'text-[#CBD5E1]' : 'text-[#5C6478]'
                          }`}
                        >
                          Escort: {sc?.name.split(' ')[0] ?? 'Courier'} Lv.
                          {envoy.showcaseCourier.level}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="relative z-10 mt-3 pt-2 border-t border-[#D5C9B0] flex items-center justify-between font-mono-tabular text-[10px] text-[#5C6478]">
          <span>Duels Won: {save.calibrationDuelsWon}</span>
          <span>Escort Runs: {save.escortRunsCompleted}</span>
          <span>Dispatches: {save.jointDispatchesCompleted}</span>
        </div>
      </div>

      {/* RIGHT PAGE: ENVOY PASSPORT CARD (OR SOLO TRAINING DOSSIER) + WEEKLY BORDER TITAN RAID */}
      <div className="relative min-w-0 p-4 sm:p-6 spine-shadow-right flex flex-col justify-between gap-3">
        {selectedEnvoy ? (
          <div key={selectedEnvoy.id} className="space-y-3 animate-dossier-swap">
            {/* Envoy Inspect Passport Plate */}
            <div
              className="rounded-xl border-2 border-[#C8A24A] p-3.5 shadow-md"
              style={{
                background: envoyCover.leatherBg,
                color: envoyCover.isLight ? '#1D1712' : '#F5EFE2',
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <BearerAvatarSvg
                    avatarId={selectedEnvoy.avatarId}
                    photoFrame="foil"
                    className="w-[52px] h-16 rounded shrink-0"
                  />
                  <div className="min-w-0">
                    <div
                      className={`font-mono-tabular text-[10px] uppercase tracking-[0.14em] truncate ${
                        envoyCover.isLight ? 'text-[#5C4B32]' : 'text-[#D6CCBA]'
                      }`}
                    >
                      {selectedEnvoy.passportCode.length > 22
                        ? `${selectedEnvoy.passportCode.slice(0, 18)}…`
                        : selectedEnvoy.passportCode}{' '}
                      · {selectedEnvoy.homeWard}
                    </div>
                    <h3 className="font-serif-editorial text-lg font-bold leading-tight truncate">
                      {selectedEnvoy.callsign}
                    </h3>
                    <div
                      className="font-mono-tabular text-[10px] font-bold"
                      style={{ color: envoyCover.isLight ? '#6E4D14' : '#E2C275' }}
                    >
                      {selectedEnvoy.title}
                    </div>
                    <p
                      className={`text-[11px] italic line-clamp-1 mt-0.5 ${
                        envoyCover.isLight ? 'text-[#3F3528]' : 'text-[#E7DFCE]'
                      }`}
                    >
                      “{selectedEnvoy.motto}”
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="remove-envoy-btn"
                  onClick={() => {
                    soundFx.playClick();
                    onRemoveEnvoy(selectedEnvoy.id);
                  }}
                  title="Remove Fellow Envoy"
                  aria-label={`Remove ${selectedEnvoy.callsign}`}
                  className={`p-1.5 rounded cursor-pointer transition-colors ${
                    envoyCover.isLight
                      ? 'bg-red-800/15 text-red-900 hover:bg-red-800/25 border border-red-900/25'
                      : 'bg-red-950/65 text-red-200 hover:bg-red-900 border border-red-400/30'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Pinned Stamps */}
              <div className="mt-2.5 flex flex-wrap gap-1">
                {selectedEnvoy.pinnedStampIds.map((sid) => {
                  const st = VISA_STAMPS.find((v) => v.id === sid);
                  if (!st) return null;
                  return (
                    <span
                      key={sid}
                      className={`px-1.5 py-0.5 rounded font-mono-tabular text-[10px] font-bold border ${
                        envoyCover.isLight
                          ? 'bg-[#1D1712]/10 border-[#6E4D14]/45 text-[#1D1712]'
                          : 'bg-black/25 border-[#E2C275]/45 text-[#F5EFE2]'
                      }`}
                    >
                      ★ {st.title}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Showcase Courier & 3 Connected Mode Actions */}
            {showcaseDef && (
              <div className="p-3 rounded-xl bg-[#FDFBF6] border border-[#D5C9B0] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CourierPortraitSvg
                      courier={showcaseDef}
                      isFoil={Boolean(selectedEnvoy.showcaseCourier.isFoil)}
                      className="w-12 h-12 rounded-lg shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase text-[#8C6422] font-bold">
                        <span>Showcase Consular Escort</span>
                        {selectedEnvoy.showcaseCourier.isFoil && (
                          <span className="px-1.5 py-0.5 rounded bg-gradient-to-r from-[#C8A24A] via-[#FDE68A] to-[#67E8F9] text-[#0E1525] font-black text-[10px]">
                            ✦ FOIL ED.
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-bold text-[#1A2130] truncate">
                        {showcaseDef.name} · Lv.{selectedEnvoy.showcaseCourier.level} (
                        {selectedEnvoy.showcaseCourier.statGrade})
                      </div>
                      <div className="flex flex-wrap gap-2 font-mono-tabular text-[10px] text-[#4C556A]">
                        <span className="flex items-center gap-0.5">
                          <Shield className="w-3 h-3 text-emerald-700" />
                          {selectedEnvoy.showcaseCourier.maxHp} HP
                        </span>
                        <span className="flex items-center gap-0.5">
                          <Swords className="w-3 h-3 text-amber-700" />
                          {selectedEnvoy.showcaseCourier.atk} ATK
                        </span>
                        {selectedEnvoy.showcaseCourier.traitIds.slice(0, 2).map((tid) => {
                          const label =
                            TRAIT_MAP[tid]?.name ??
                            tid
                              .split(/[-_]+/)
                              .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
                              .join(' ');
                          return (
                            <span key={tid} className="text-indigo-800 font-bold">
                              [{label}]
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons: Consular Escort + Calibration Duel + Joint Raid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    data-testid="toggle-escort-btn"
                    onClick={() => {
                      soundFx.playStamp();
                      onSelectEscort(isCurrentEscort ? null : selectedEnvoy.id);
                    }}
                    className={`px-2.5 py-2 min-h-[40px] rounded-lg font-mono-tabular text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      isCurrentEscort
                        ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                        : 'bg-[#1A2130] text-[#E2C275] hover:bg-[#27324A]'
                    }`}
                  >
                    <Handshake className="w-3.5 h-3.5 shrink-0" />
                    <span>{isCurrentEscort ? 'Escort Active ✓' : 'Set Escort'}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="launch-calibration-duel-btn"
                    onClick={() => {
                      soundFx.playStamp();
                      onLaunchCalibrationDuel(selectedEnvoy.id);
                    }}
                    className="px-2.5 py-2 min-h-[40px] rounded-lg bg-[#7C2D12] hover:bg-[#9A3412] text-[#FBF6EA] font-mono-tabular text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5 shrink-0" />
                    <span>3v3 Duel</span>
                  </button>

                  <button
                    type="button"
                    data-testid="launch-joint-raid-btn"
                    onClick={() => {
                      soundFx.playStamp();
                      onLaunchJointRaid(selectedEnvoy.id);
                    }}
                    className="px-2.5 py-2 min-h-[40px] rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-[#FBF6EA] font-mono-tabular text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span>Joint Raid</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* SOLO-SAFE EMPTY RIGHT PAGE: Mirror Calibration Sparring & Solo Raid */
          <div
            data-testid="empty-registry-solo-panel"
            className="rounded-xl bg-[#FDFBF6] border border-[#D5C9B0] p-4 space-y-3 shadow-sm"
          >
            <div className="border-b border-[#E6DCC8] pb-2">
              <div className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#8C6422] font-bold">
                SOLO CONSULAR TRAINING · READY IMMEDIATELY
              </div>
              <h3 className="font-serif-editorial text-lg font-bold text-[#1A2130] mt-0.5">
                Calibration Sparring &amp; Solo Titan Dispatch
              </h3>
              <p className="text-xs text-[#554B3B] mt-1 leading-relaxed">
                You never need a friend online to test builds or earn weekly Raid chests. Spar
                against a mirror copy of your own squad, or challenge the weekly Border Titan solo.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="launch-mirror-sparring-btn"
                onClick={() => {
                  soundFx.playStamp();
                  onLaunchCalibrationDuel(null);
                }}
                className="p-3 rounded-xl bg-[#7C2D12] hover:bg-[#9A3412] text-[#FBF6EA] text-left transition-colors cursor-pointer space-y-1 shadow-sm"
              >
                <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] font-black uppercase tracking-wider text-[#FDE68A]">
                  <Swords className="w-3.5 h-3.5 shrink-0" />
                  <span>Mirror Sparring (3v3)</span>
                </div>
                <div className="text-xs font-serif-editorial font-bold">
                  Test Active Squad vs Mirror
                </div>
                <div className="font-mono-tabular text-[10px] text-[#F5EFE2]/80">
                  +60 Mint Marks on victory
                </div>
              </button>

              <button
                type="button"
                data-testid="launch-solo-raid-btn"
                onClick={() => {
                  soundFx.playStamp();
                  onLaunchJointRaid(null);
                }}
                className="p-3 rounded-xl bg-[#1E3A8A] hover:bg-[#172D6B] text-[#FBF6EA] text-left transition-colors cursor-pointer space-y-1 shadow-sm"
              >
                <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] font-black uppercase tracking-wider text-[#E2C275]">
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span>Solo Titan Dispatch</span>
                </div>
                <div className="text-xs font-serif-editorial font-bold">
                  6-Turn Weekly Raid Boss
                </div>
                <div className="font-mono-tabular text-[10px] text-[#CBD5E1]">
                  Progress all 4 Raid chests solo
                </div>
              </button>
            </div>
          </div>
        )}

        {/* WEEKLY BORDER TITAN RAID BOARD (Always playable Solo or Joint!) */}
        <div className="rounded-xl bg-[#1A2130] text-[#F5EFE2] border border-[#C8A24A]/65 p-3.5 space-y-2.5 shadow-lg">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-mono-tabular text-[10px] uppercase tracking-[0.15em] text-[#E2C275] font-bold">
                BORDER TITAN · {raid.weekKey} · 6-TURN WEEKLY
              </div>
              <div className="font-serif-editorial text-base font-bold leading-snug">
                {raid.bossName}
              </div>
            </div>
            <div className="text-right font-mono-tabular shrink-0">
              <div className="text-xs font-black text-[#E2C275]">
                {totalRaidDamage} / {maxRaidThreshold} DMG
              </div>
              <div className="text-[10px] text-[#CBD5E1]">
                You {playerRaidSum}
                {partnerRaidSum > 0 ? ` + Envoys ${partnerRaidSum}` : ' · Solo/Joint'}
              </div>
            </div>
          </div>

          <div className="h-2.5 rounded-full bg-black/50 overflow-hidden border border-[#C8A24A]/40">
            <div
              className="h-full bg-gradient-to-r from-[#C8A24A] via-amber-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${raidPercent}%` }}
            />
          </div>

          {/* 4 Raid Milestone Chests */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {JOINT_RAID_MILESTONES.map((m) => {
              const reached = totalRaidDamage >= m.threshold;
              const claimed = raid.claimedChestIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={!reached || claimed}
                  onClick={() => {
                    soundFx.playStamp();
                    onClaimRaidChest(m.id);
                  }}
                  className={`p-2 rounded-lg border text-left transition-all ${
                    claimed
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200 cursor-default'
                      : reached
                      ? 'bg-[#C8A24A] border-[#FDE68A] text-[#1A2130] hover:brightness-110 cursor-pointer animate-pulse'
                      : 'bg-black/30 border-white/15 text-[#94A3B8] cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono-tabular text-[10px] font-black">
                    <span className="flex items-center gap-0.5">
                      <Gift className="w-3 h-3 shrink-0" />
                      {m.threshold}
                    </span>
                    {claimed ? <span>✓</span> : reached ? <Sparkles className="w-3 h-3" /> : null}
                  </div>
                  <div className="font-mono-tabular text-[10px] leading-snug mt-0.5 font-bold">
                    {claimed ? (
                      'Claimed'
                    ) : (
                      <>
                        <div>+{m.marks} Marks</div>
                        <div className="opacity-85">+{m.ink} Ink</div>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
