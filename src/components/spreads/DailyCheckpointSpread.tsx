import React from 'react';
import { CalendarCheck, CheckCircle2, Compass, Flame, Gift, ShieldCheck, Sparkles } from 'lucide-react';
import { DAILY_CHECKIN_REWARDS } from '../../game/data';
import {
  canClaimDailyCheckIn,
  getDailyContractEdicts,
  getTodayDateStr,
} from '../../game/engine';
import { PlayerSaveState } from '../../game/types';
import { soundFx } from '../../utils/audio';

interface DailyCheckpointSpreadProps {
  save: PlayerSaveState;
  onClaimCheckIn: () => void;
  onClaimDirective: (directiveId: string) => void;
  onLaunchDailyContract: () => void;
}

export const DailyCheckpointSpread: React.FC<DailyCheckpointSpreadProps> = ({
  save,
  onClaimCheckIn,
  onClaimDirective,
  onLaunchDailyContract,
}) => {
  const today = getTodayDateStr();
  const canCheckIn = canClaimDailyCheckIn(save, today);
  const [edict1, edict2] = getDailyContractEdicts(today);
  const dailyDoneToday = save.dailyCheckIn.dailyContractCompletedDate === today;
  const graceAvailable = save.dailyCheckIn.graceStampAvailable ?? true;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[540px]">
      {/* LEFT PAGE: 7-DAY STAMP CARD + DAILY SEEDED CONTRACT */}
      <div className="relative p-5 sm:p-6 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#DDD2BC] spine-shadow-left">
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#D5C9B0] pb-2.5">
            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
                PAGE 11 · DAILY CUSTOMS CHECKPOINT
              </p>
              <h2 className="font-serif-editorial text-xl font-bold text-[#0E1525]">
                7-Day Attendance Stamp Card
              </h2>
            </div>
            <span className="font-mono-tabular text-[11px] font-bold px-2.5 py-1 rounded bg-[#EBE3D2] text-[#0E1525]">
              STREAK: {save.dailyCheckIn.streak}/7
            </span>
          </div>

          {/* Weekly Grace Stamp Streak Protection Strip */}
          <div
            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-[11px] ${
              graceAvailable
                ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
                : 'bg-[#EBE3D2]/70 border-[#D5C9B0] text-[#5C6478]'
            }`}
            data-testid="weekly-grace-stamp-badge"
          >
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-700" />
              <span className="leading-snug">
                <strong>Weekly Grace Stamp:</strong> Preserves your 7-day streak automatically if you miss 1 day.
              </span>
            </div>
            <span className="shrink-0 font-mono-tabular text-[9px] font-black uppercase px-2 py-0.5 rounded bg-[#0E1525] text-[#E2C275]">
              {graceAvailable ? 'READY' : 'USED'}
            </span>
          </div>

          {/* 7-Day Stamp Grid */}
          <div className="grid grid-cols-4 gap-2">
            {DAILY_CHECKIN_REWARDS.map((rew) => {
              const stamped = save.dailyCheckIn.streak >= rew.day;
              const isNext = canCheckIn && (save.dailyCheckIn.streak % 7) + 1 === rew.day;
              return (
                <div
                  key={rew.day}
                  className={`relative p-2.5 rounded-lg border text-center transition-all ${
                    rew.day === 7 ? 'col-span-2' : ''
                  } ${
                    stamped
                      ? 'bg-emerald-50/90 border-emerald-400 text-emerald-950'
                      : isNext
                      ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/50 text-[#0E1525]'
                      : 'bg-[#FDFBF6] border-[#D5C9B0] text-[#4C556A]'
                  }`}
                >
                  <div className="font-mono-tabular text-[9px] font-bold uppercase tracking-wider">
                    Day {rew.day}
                  </div>
                  <div className="text-[11px] font-bold mt-1 leading-tight">{rew.label}</div>
                  {stamped && (
                    <div className="mt-1 inline-flex items-center gap-0.5 font-mono-tabular text-[9px] font-bold text-emerald-700">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>STAMPED</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!canCheckIn}
            onClick={() => {
              soundFx.playStamp();
              onClaimCheckIn();
            }}
            className={`w-full py-2.5 rounded-lg font-mono-tabular text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
              canCheckIn
                ? 'bg-[#0E1525] text-[#E2C275] hover:bg-[#192540] shadow cursor-pointer'
                : 'bg-[#EBE3D2] text-[#7A6B4F] cursor-not-allowed'
            }`}
          >
            <CalendarCheck className="w-4 h-4" />
            <span>
              {canCheckIn
                ? `Stamp Today's Attendance (${today})`
                : `Attendance Stamped · Return Tomorrow`}
            </span>
          </button>

          {/* Daily Seeded Transit Contract */}
          <div className="p-4 rounded-xl bg-[#0E1525] text-[#F6F2E9] border border-[#E2C275]/45 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#E2C275]" />
                <span className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.18em] text-[#E2C275]">
                  Daily Seeded Transit Contract · {today}
                </span>
              </div>
              {dailyDoneToday && (
                <span className="font-mono-tabular text-[10px] px-2 py-0.5 rounded bg-emerald-900/70 text-emerald-300 border border-emerald-500/40 font-bold">
                  CLEARED
                </span>
              )}
            </div>
            <p className="text-xs text-[#CBD5E1]">
              A deterministic daily dispatch governed by <strong>two simultaneous Border Edicts</strong>.
              Clearing grants bonus Mint Marks, Audit Ink &amp; unlocks the Daily Dispatch Visa Stamp!
            </p>
            <div className="grid sm:grid-cols-2 gap-2">
              {[edict1, edict2].map((ed) => (
                <div
                  key={ed.id}
                  className="p-2 rounded bg-white/5 border border-[#E2C275]/25 text-[11px]"
                >
                  <div className="font-mono-tabular font-bold text-[#E2C275] flex items-center gap-1">
                    <Flame className="w-3 h-3" />
                    <span>{ed.name}</span>
                  </div>
                  <p className="text-[10px] text-[#94A3B8] leading-snug mt-0.5">{ed.description}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.playStamp();
                onLaunchDailyContract();
              }}
              className="w-full py-2 rounded-lg bg-[#E2C275] text-[#0E1525] font-mono-tabular text-xs font-black uppercase tracking-wider hover:bg-[#F3D892] transition-colors cursor-pointer"
            >
              Depart on Daily Contract →
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT PAGE: ACTIVE TRANSIT DIRECTIVES (BOUNTY BOARD) */}
      <div className="relative p-5 sm:p-6 flex flex-col justify-between spine-shadow-right">
        <div>
          <div className="border-b border-[#D5C9B0] pb-2.5 mb-4">
            <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#7A6B4F]">
              PAGE 12 · ACTIVE TRANSIT DIRECTIVES
            </p>
            <h2 className="font-serif-editorial text-xl font-bold text-[#0E1525]">
              Embassy Bounty Ledger
            </h2>
          </div>

          <div className="space-y-3">
            {save.directives.map((dir) => {
              const pct = Math.min(100, Math.round((dir.progress / Math.max(1, dir.target)) * 100));
              const ready = !dir.claimed && dir.progress >= dir.target;
              return (
                <div
                  key={dir.id}
                  className={`p-3.5 rounded-lg border transition-all ${
                    dir.claimed
                      ? 'bg-[#EBE3D2]/60 border-[#D5C9B0] opacity-70'
                      : ready
                      ? 'bg-amber-50/90 border-amber-400 shadow-sm'
                      : 'bg-[#FDFBF6] border-[#D5C9B0]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div>
                      <h3 className="text-sm font-bold text-[#0E1525]">{dir.title}</h3>
                      <p className="text-xs text-[#4C556A]">{dir.description}</p>
                    </div>
                    <div className="shrink-0 text-right font-mono-tabular text-[10px] font-bold">
                      <span className="block text-amber-800">+{dir.rewardMarks} Marks</span>
                      <span className="block text-sky-800">+{dir.rewardInk} Ink</span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="flex items-center gap-2.5 mt-2">
                    <div className="flex-1 h-2 rounded-full bg-[#E4DAC4] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          dir.claimed || ready ? 'bg-emerald-600' : 'bg-[#0E1525]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono-tabular text-[11px] font-bold text-[#0E1525] min-w-[44px] text-right">
                      {dir.progress}/{dir.target}
                    </span>
                  </div>

                  {ready && (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playShopCoin();
                        onClaimDirective(dir.id);
                      }}
                      className="mt-2.5 w-full py-1.5 rounded-md bg-emerald-700 text-white font-mono-tabular text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-emerald-800 cursor-pointer"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Claim Bounty Reward</span>
                    </button>
                  )}
                  {dir.claimed && (
                    <div className="mt-1.5 font-mono-tabular text-[10px] font-bold text-emerald-800 uppercase flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Directive Completed &amp; Paid</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-4 p-3 rounded-lg bg-[#EBE3D2]/80 border border-[#D5C9B0] flex items-center gap-2.5 text-xs text-[#4C556A]">
          <Sparkles className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            Claiming all 3 Active Directives immediately rotates in a fresh dossier of 3 new
            Embassy bounties!
          </span>
        </div>
      </div>
    </div>
  );
};
