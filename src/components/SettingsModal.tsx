import React, { useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  Download,
  HardDrive,
  KeyRound,
  LogOut,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DeliberationSpeed, PlayerSaveState, UserSettings } from '../game/types';
import { soundFx } from '../utils/audio';
import { AuthStorageMode, AuthUser } from '../utils/authClient';
import { exportSaveJson, importSaveJson } from '../utils/storage';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  save: PlayerSaveState;
  authUser: AuthUser | null;
  authMode: AuthStorageMode;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  lastSyncedAt: string | null;
  onOpenAuth: (tab?: 'signin' | 'signup') => void;
  onSyncNow: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onChangePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onImportSave: (state: PlayerSaveState) => void;
  onResetSave: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  save,
  authUser,
  authMode,
  syncStatus,
  lastSyncedAt,
  onOpenAuth,
  onSyncNow,
  onSignOut,
  onChangePassword,
  onUpdateSettings,
  onImportSave,
  onResetSave,
}) => {
  const [copied, setCopied] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pwDrawerOpen, setPwDrawerOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwStatus, setPwStatus] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  const [pwBusy, setPwBusy] = useState(false);
  const [syncingNow, setSyncingNow] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPwDrawerOpen(false);
    setCurrentPw('');
    setNewPw('');
    setPwStatus(null);
    setConfirmReset(false);
  }, [open]);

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

  const { settings } = save;

  const handleCopyExport = () => {
    const json = exportSaveJson(save);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(json).catch(() => {});
    }
    setCopied(true);
    soundFx.playStamp();
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadExport = () => {
    const json = exportSaveJson(save);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `visabound-dossier-${save.playerSerialId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    soundFx.playStamp();
  };

  const handleApplyImport = () => {
    const res = importSaveJson(importText);
    if (!res.ok) {
      setImportError(res.error);
      return;
    }
    setImportError(null);
    setImportText('');
    setImportOpen(false);
    soundFx.playStamp();
    onImportSave(res.state);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Passport & System Settings"
    >
      <div className="archival-paper relative w-full max-w-xl max-h-[88vh] flex flex-col rounded-xl border-2 border-[#C8B998] shadow-[0_30px_90px_rgba(0,0,0,0.85)] text-[#0E1525] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0E1525] text-[#F6F2E9] border-b border-[#E2C275]/35">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-[#E2C275]" />
            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.22em] text-[#E2C275]">
                TRANSIT AUTHORITY · PREFERENCES
              </p>
              <h2 className="font-serif-editorial text-lg font-bold leading-tight">
                Settings &amp; Dossier Management
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="p-1.5 rounded-md border border-[#E2C275]/30 text-[#E2C275] hover:bg-white/10 cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto archival-scroll p-5 space-y-5">
          {/* Consular Account & Cloud Sync */}
          <section
            data-testid="settings-account-card"
            className="p-4 rounded-lg bg-[#FDFBF6] border border-[#C8B185] space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#8C6422]" />
                <p className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#0E1525]">
                  Consular Account &amp; Cloud Sync
                </p>
              </div>
              {authUser ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#18263C] text-[#E5C17B] font-mono-tabular text-[10px] font-bold uppercase tracking-wider">
                  {authMode === 'cloud' ? (
                    <Cloud className="w-3 h-3" />
                  ) : (
                    <HardDrive className="w-3 h-3" />
                  )}
                  <span>
                    {authMode === 'cloud'
                      ? syncStatus === 'syncing'
                        ? 'Syncing…'
                        : syncStatus === 'error'
                        ? 'Local Mirror'
                        : 'Cloud Vault'
                      : 'Local Vault'}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#C8B998] bg-[#F4ECDC] text-[#5B4F3C] font-mono-tabular text-[10px] font-bold uppercase tracking-wider">
                  Guest Mode
                </span>
              )}
            </div>

            {authUser ? (
              <div className="space-y-3">
                <div className="rounded-md bg-[#F6EFE0] border border-[#DDD0B5] p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-serif-editorial text-sm font-bold text-[#0E1525] truncate">
                      @{authUser.username}
                    </p>
                    <p className="font-mono-tabular text-[11px] text-[#5B4F3C]">
                      Bound Passport ID:{' '}
                      <strong className="text-[#0E1525]">{authUser.passportSerialId}</strong>
                    </p>
                    {lastSyncedAt && (
                      <p className="font-mono-tabular text-[10px] text-[#6B5F4B] mt-0.5">
                        Last synced: {new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid="settings-sync-now-btn"
                    disabled={syncingNow}
                    onClick={async () => {
                      soundFx.playClick();
                      setSyncingNow(true);
                      await onSyncNow();
                      setSyncingNow(false);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md bg-[#0E1525] text-[#E2C275] hover:bg-[#192640] disabled:opacity-60 font-mono-tabular text-[11px] font-bold cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingNow ? 'animate-spin' : ''}`} />
                    <span>{syncingNow ? 'Syncing…' : 'Sync Now'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid="settings-change-pw-toggle"
                    onClick={() => {
                      soundFx.playClick();
                      setPwDrawerOpen((v) => !v);
                      setPwStatus(null);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md bg-white border border-[#C8B998] text-[#0E1525] font-mono-tabular text-[11px] font-bold hover:bg-[#F3ECE0] cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Change Password</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      onClose();
                      onOpenAuth('signin');
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md bg-white border border-[#C8B998] text-[#0E1525] font-mono-tabular text-[11px] font-bold hover:bg-[#F3ECE0] cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Switch Account</span>
                  </button>
                  <button
                    type="button"
                    data-testid="settings-signout-btn"
                    disabled={signingOut}
                    onClick={async () => {
                      soundFx.playClick();
                      setSigningOut(true);
                      await onSignOut();
                      setSigningOut(false);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md border border-[#C48E88] bg-[#FDF2F0] text-[#7D231C] font-mono-tabular text-[11px] font-bold hover:bg-[#FAE3DF] disabled:opacity-60 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{signingOut ? 'Signing Out…' : 'Sign Out'}</span>
                  </button>
                </div>

                {pwDrawerOpen && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setPwStatus(null);
                      setPwBusy(true);
                      const res = await onChangePassword(currentPw, newPw);
                      setPwBusy(false);
                      if (res.ok) {
                        setCurrentPw('');
                        setNewPw('');
                        setPwStatus({ kind: 'ok', text: 'Password updated and other sessions revoked.' });
                      } else {
                        setPwStatus({ kind: 'error', text: res.error ?? 'Failed to update password.' });
                      }
                    }}
                    className="pt-3 border-t border-[#E4DAC4] space-y-2.5"
                  >
                    <div className="grid sm:grid-cols-2 gap-2.5 items-end">
                      <div>
                        <label
                          htmlFor="settings-current-pw"
                          className="block font-mono-tabular text-[10px] uppercase tracking-wider text-[#5B4F3C] mb-1"
                        >
                          Current Password
                        </label>
                        <input
                          id="settings-current-pw"
                          type="password"
                          autoComplete="current-password"
                          placeholder="Enter current password"
                          value={currentPw}
                          onChange={(e) => setCurrentPw(e.target.value)}
                          className="w-full px-2.5 py-2 rounded border border-[#C8B998] bg-white text-xs text-[#0E1525]"
                          required
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="settings-new-pw"
                          className="block font-mono-tabular text-[10px] uppercase tracking-wider text-[#5B4F3C] mb-1"
                        >
                          New Password
                        </label>
                        <input
                          id="settings-new-pw"
                          type="password"
                          autoComplete="new-password"
                          placeholder="8+ chars, 1 letter & 1 digit"
                          value={newPw}
                          onChange={(e) => setNewPw(e.target.value)}
                          className="w-full px-2.5 py-2 rounded border border-[#C8B998] bg-white text-xs text-[#0E1525]"
                          required
                        />
                      </div>
                    </div>
                    {pwStatus && (
                      <p
                        className={`text-[11px] font-medium ${
                          pwStatus.kind === 'ok' ? 'text-emerald-800' : 'text-red-700'
                        }`}
                      >
                        {pwStatus.text}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={pwBusy}
                      className="px-3 py-1.5 rounded-md bg-[#0E1525] text-[#E2C275] font-mono-tabular text-[11px] font-bold hover:bg-[#192640] disabled:opacity-60 cursor-pointer"
                    >
                      {pwBusy ? 'Updating…' : 'Update Vault Password'}
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-[#F6EFE0] border border-[#DDD0B5] p-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-serif-editorial font-bold text-[#0E1525]">
                    Playing as Guest ({save.playerSerialId})
                  </p>
                  <p className="text-[11px] text-[#5B4F3C] leading-snug">
                    Create a Consular account to cloud-sync your Couriers, Visa Stamps, and lock your Passport Serial ID.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="settings-open-auth-btn"
                  onClick={() => {
                    soundFx.playClick();
                    onClose();
                    onOpenAuth('signup');
                  }}
                  className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md bg-[#0E1525] text-[#E2C275] hover:bg-[#192640] font-mono-tabular text-[11px] font-bold uppercase tracking-wider cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Sign In / Sign Up</span>
                </button>
              </div>
            )}
          </section>

          {/* Audio Controls */}
          <section className="p-4 rounded-lg bg-[#FDFBF6] border border-[#D5C9B0] space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#0E1525]">
                Audio &amp; Tactile Sound FX
              </p>
              <button
                type="button"
                onClick={() => {
                  const nextMuted = !settings.muted;
                  onUpdateSettings({ muted: nextMuted });
                  if (!nextMuted) soundFx.playClick();
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded font-mono-tabular text-[11px] font-bold uppercase cursor-pointer ${
                  settings.muted
                    ? 'bg-red-100 text-red-800 border border-red-300'
                    : 'bg-[#0E1525] text-[#E2C275]'
                }`}
              >
                {settings.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{settings.muted ? 'Muted' : 'Sound On'}</span>
              </button>
            </div>

            <div className="space-y-2.5">
              <label className="block">
                <div className="flex justify-between font-mono-tabular text-xs text-[#4C556A] mb-1">
                  <span>Master Volume</span>
                  <span className="font-bold text-[#0E1525]">
                    {Math.round(settings.masterVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.masterVolume * 100)}
                  onChange={(e) => {
                    onUpdateSettings({
                      masterVolume: Number(e.target.value) / 100,
                      muted: false,
                    });
                  }}
                  onMouseUp={() => soundFx.playClick()}
                  className="w-full accent-[#0E1525] cursor-pointer"
                />
              </label>

              <label className="block">
                <div className="flex justify-between font-mono-tabular text-xs text-[#4C556A] mb-1">
                  <span>SFX Intensity</span>
                  <span className="font-bold text-[#0E1525]">
                    {Math.round(settings.sfxVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.sfxVolume * 100)}
                  onChange={(e) => {
                    onUpdateSettings({
                      sfxVolume: Number(e.target.value) / 100,
                      muted: false,
                    });
                  }}
                  onMouseUp={() => soundFx.playRouletteTick(1.1)}
                  className="w-full accent-[#B45309] cursor-pointer"
                />
              </label>
            </div>
          </section>

          {/* Combat Pacing & Visuals */}
          <section className="p-4 rounded-lg bg-[#FDFBF6] border border-[#D5C9B0] space-y-4">
            <p className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#0E1525]">
              Combat Pacing &amp; Visual Telemetry
            </p>

            <div>
              <span className="block font-mono-tabular text-[11px] text-[#4C556A] mb-1.5">
                Enemy Overhead Skill Carousel Speed
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'fast', label: 'Fast · 0.9s' },
                    { id: 'normal', label: 'Normal · 1.55s' },
                    { id: 'deliberate', label: 'Deliberate · 2.2s' },
                  ] as { id: DeliberationSpeed; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      onUpdateSettings({ deliberationSpeed: opt.id });
                    }}
                    className={`py-2 px-2 rounded-md font-mono-tabular text-[11px] font-bold border transition-all cursor-pointer ${
                      settings.deliberationSpeed === opt.id
                        ? 'bg-[#0E1525] text-[#E2C275] border-[#0E1525]'
                        : 'bg-white text-[#4C556A] border-[#D5C9B0] hover:border-[#0E1525]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <span className="block font-mono-tabular text-[11px] text-[#4C556A] mb-1.5">
                  Combat VFX Intensity
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['full', 'reduced'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        onUpdateSettings({ vfxIntensity: mode });
                      }}
                      className={`py-1.5 rounded-md font-mono-tabular text-[11px] font-bold uppercase border cursor-pointer ${
                        settings.vfxIntensity === mode
                          ? 'bg-[#0E1525] text-[#E2C275] border-[#0E1525]'
                          : 'bg-white text-[#4C556A] border-[#D5C9B0]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block font-mono-tabular text-[11px] text-[#4C556A] mb-1.5">
                  Explanation Detail Mode
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'brief', label: 'Brief' },
                      { id: 'specific', label: 'Specific' },
                    ] as const
                  ).map((mode) => {
                    const active = (settings.descriptionMode ?? 'brief') === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          onUpdateSettings({
                            descriptionMode: mode.id,
                            tooltipMode: mode.id === 'specific' ? 'formulas' : 'standard',
                          });
                        }}
                        className={`py-1.5 rounded-md font-mono-tabular text-[11px] font-bold uppercase border cursor-pointer ${
                          active
                            ? 'bg-[#1A2130] text-[#E2C275] border-[#1A2130]'
                            : 'bg-white text-[#4C556A] border-[#D5C9B0]'
                        }`}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-[#6B7280] mt-1">
                  Brief: clean 1-line summary · Specific: full ATK/DEF multipliers, range &amp; crit math.
                </p>
              </div>
            </div>
            {/* 3D Planet Map Pointer Parallax Tilt Toggle */}
            <div className="pt-2 border-t border-[#E4DAC4] flex items-center justify-between gap-3">
              <div>
                <span className="block font-mono-tabular text-[11px] font-bold text-[#0E1525]">
                  3D Planet Map Parallax Tilt
                </span>
                <span className="text-[10px] text-[#6B7280]">
                  Subtle pointer-reactive 3D tilt on the floating World expedition planet.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  onUpdateSettings({ mapParallax: !(settings.mapParallax ?? true) });
                }}
                className={`shrink-0 px-3 py-1.5 rounded-md font-mono-tabular text-[11px] font-bold uppercase border cursor-pointer transition-colors ${
                  settings.mapParallax ?? true
                    ? 'bg-[#0E1525] text-[#E2C275] border-[#0E1525]'
                    : 'bg-white text-[#4C556A] border-[#D5C9B0]'
                }`}
              >
                {settings.mapParallax ?? true ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          </section>

          {/* Save Data Export / Import / Protected Reset */}
          <section className="p-4 rounded-lg bg-[#FDFBF6] border border-[#D5C9B0] space-y-3">
            <p className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#0E1525]">
              Visabound Dossier Backup &amp; Export
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyExport}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0E1525] text-[#E2C275] font-mono-tabular text-[11px] font-bold hover:bg-[#192540] cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied JSON!' : 'Copy Save JSON'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadExport}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-[#C8B998] text-[#0E1525] font-mono-tabular text-[11px] font-bold hover:bg-[#F3ECE0] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .JSON</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setImportOpen((v) => !v);
                  setImportError(null);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-[#C8B998] text-[#0E1525] font-mono-tabular text-[11px] font-bold hover:bg-[#F3ECE0] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import JSON</span>
              </button>
            </div>

            {importOpen && (
              <div className="space-y-2 pt-2 border-t border-[#E4DAC4]">
                <textarea
                  rows={4}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Paste exported Visabound JSON dossier here..."
                  className="w-full p-2.5 rounded-md bg-white border border-[#C8B998] font-mono-tabular text-[11px] text-[#0E1525]"
                />
                {importError && (
                  <p className="font-mono-tabular text-[11px] text-red-700 font-semibold">
                    {importError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleApplyImport}
                  className="px-3 py-1.5 rounded-md bg-emerald-700 text-white font-mono-tabular text-[11px] font-bold uppercase hover:bg-emerald-800 cursor-pointer"
                >
                  Validate &amp; Restore Dossier
                </button>
              </div>
            )}

            {/* Protected Reset */}
            <div className="pt-3 border-t border-[#E4DAC4] flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#5C6478]">
                {authUser
                  ? 'Reset gameplay progress while keeping your account login and bound Passport Serial ID.'
                  : 'Start a fresh Courier passport from scratch (clears roster & stamps).'}
              </span>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setConfirmReset(true);
                  }}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-red-300 bg-red-50 text-red-800 font-mono-tabular text-[11px] font-bold hover:bg-red-100 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Save</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1.5 rounded-md bg-white border border-[#C8B998] font-mono-tabular text-[10px] font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playStamp();
                      setConfirmReset(false);
                      onResetSave();
                      onClose();
                    }}
                    className="px-2.5 py-1.5 rounded-md bg-red-700 text-white font-mono-tabular text-[10px] font-bold uppercase cursor-pointer"
                  >
                    Confirm Wipe
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
