import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  Stamp,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { PlayerSaveState } from '../game/types';
import { AuthActionResult, signInAccount, signUpAccount } from '../utils/authClient';

interface AuthModalProps {
  open: boolean;
  initialTab?: 'signin' | 'signup';
  isGuest: boolean;
  currentUsername?: string | null;
  guestSave: PlayerSaveState;
  inActiveExpedition?: boolean;
  onClose: () => void;
  onAuthSuccess: (result: Extract<AuthActionResult, { ok: true }>, mode: 'signin' | 'signup') => void;
}

type PasswordStrength = {
  score: 0 | 1 | 2 | 3;
  label: 'Empty' | 'Weak' | 'Fair' | 'Strong';
  barClass: string;
  textClass: string;
};

function evaluatePasswordStrength(pw: string): PasswordStrength {
  if (!pw) {
    return { score: 0, label: 'Empty', barClass: 'bg-[#D7C9AC]', textClass: 'text-[#6A5C48]' };
  }
  const hasLen8 = pw.length >= 8;
  const hasLen12 = pw.length >= 12;
  const hasLetter = /[A-Za-z]/.test(pw);
  const hasDigit = /[0-9]/.test(pw);
  const hasUpperAndLower = /[a-z]/.test(pw) && /[A-Z]/.test(pw);
  const hasSymbol = /[^A-Za-z0-9]/.test(pw);

  if (!hasLen8 || !hasLetter || !hasDigit) {
    return { score: 1, label: 'Weak', barClass: 'bg-[#A63A32]', textClass: 'text-[#8B2E26]' };
  }
  if (hasLen12 || (hasUpperAndLower && hasSymbol) || (pw.length >= 10 && (hasUpperAndLower || hasSymbol))) {
    return { score: 3, label: 'Strong', barClass: 'bg-[#2C6B50]', textClass: 'text-[#1F553E]' };
  }
  return { score: 2, label: 'Fair', barClass: 'bg-[#B9852E]', textClass: 'text-[#8B621F]' };
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialTab = 'signin',
  isGuest,
  currentUsername,
  guestSave,
  inActiveExpedition = false,
  onClose,
  onAuthSuccess,
}) => {
  const [tab, setTab] = useState<'signin' | 'signup'>(initialTab);
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [linkGuestProgress, setLinkGuestProgress] = useState(true);
  const [confirmExpeditionSwitch, setConfirmExpeditionSwitch] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<'username' | 'email' | 'password' | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setIdentifier('');
    setUsername('');
    setEmail('');
    setPassword('');
    setErrorMsg(null);
    setErrorField(null);
    setShowPassword(false);
    setLinkGuestProgress(true);
    setConfirmExpeditionSwitch(false);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);

  if (!open) return null;

  const rosterCount = Object.keys(guestSave.roster).length;
  const stampCount = guestSave.unlockedStamps.length;

  const switchTab = (next: 'signin' | 'signup') => {
    setTab(next);
    setErrorMsg(null);
    setErrorField(null);
    setPassword('');
    setConfirmExpeditionSwitch(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setErrorField(null);

    if (inActiveExpedition && !confirmExpeditionSwitch) {
      setConfirmExpeditionSwitch(true);
      return;
    }

    if (tab === 'signin') {
      if (!identifier.trim() || !password) {
        setErrorMsg('Enter your Courier username or email and password.');
        return;
      }
      setSubmitting(true);
      const res = await signInAccount(identifier.trim(), password);
      setSubmitting(false);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setPassword('');
      onAuthSuccess(res, 'signin');
      return;
    }

    // Sign Up client-side pre-validation matching server rules
    const cleanUser = username.trim();
    if (!/^[a-zA-Z0-9_-]{3,20}$/.test(cleanUser)) {
      setErrorField('username');
      setErrorMsg('Courier username must be 3–20 letters, numbers, hyphens, or underscores.');
      return;
    }
    const cleanEmail = email.trim();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setErrorField('email');
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setErrorField('password');
      setErrorMsg('Password must be at least 8 characters with 1 letter and 1 number.');
      return;
    }

    setSubmitting(true);
    const shouldLinkGuest = isGuest && linkGuestProgress;
    const res = await signUpAccount({
      username: cleanUser,
      email: cleanEmail || undefined,
      password,
      initialSave: shouldLinkGuest ? guestSave : undefined,
    });
    setSubmitting(false);

    if (!res.ok) {
      setErrorField(res.field ?? null);
      setErrorMsg(res.error);
      return;
    }
    setPassword('');
    onAuthSuccess(res, 'signup');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="consular-vault-title"
      data-testid="auth-modal"
    >
      <div
        className="w-full max-w-[490px] max-h-[92vh] overflow-y-auto rounded-lg border-2 border-[#B9944C] bg-[#F7F0E0] text-[#1A1614] shadow-[0_28px_72px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Archival Leather Header */}
        <div className="relative bg-gradient-to-b from-[#172133] to-[#101827] px-5 py-4 text-[#F3E7CB] border-b-2 border-[#B9944C]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded border border-[#D4AF6A]/60 bg-[#202F47] flex items-center justify-center shrink-0 text-[#E5C17B]">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#D8B66E] whitespace-nowrap">
                  Consular Account Vault · Credentials
                </p>
                <h2
                  id="consular-vault-title"
                  className="font-serif text-lg sm:text-xl font-bold tracking-wide text-[#FBF3E0] leading-tight"
                >
                  {tab === 'signin' ? 'Sign In to Passport Vault' : 'Register Courier Credentials'}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Consular Account Vault"
              className="w-9 h-9 rounded border border-[#D4AF6A]/35 bg-[#1B283D] hover:bg-[#263753] text-[#F3E7CB] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!isGuest && currentUsername && (
            <div className="mt-3 rounded border border-[#D4AF6A]/35 bg-[#1E2E45]/80 px-3 py-1.5 text-[11px] text-[#E6D4AD] flex items-center justify-between gap-2">
              <span>
                Currently active: <strong className="text-[#FBF3E0]">@{currentUsername}</strong>
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#D4AF6A]">
                Switch Account
              </span>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="mt-3.5 grid grid-cols-2 gap-1.5 rounded border border-[#D4AF6A]/30 bg-[#0D1420] p-1">
            <button
              type="button"
              data-testid="auth-tab-signin"
              onClick={() => switchTab('signin')}
              className={`flex items-center justify-center gap-1.5 rounded px-3 py-2 text-xs font-serif font-bold tracking-wide transition-colors cursor-pointer ${
                tab === 'signin'
                  ? 'bg-[#C89F52] text-[#141A24] shadow-sm'
                  : 'text-[#C8BCA4] hover:text-[#FBF3E0] hover:bg-white/5'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              data-testid="auth-tab-signup"
              onClick={() => switchTab('signup')}
              className={`flex items-center justify-center gap-1.5 rounded px-3 py-2 text-xs font-serif font-bold tracking-wide transition-colors cursor-pointer ${
                tab === 'signup'
                  ? 'bg-[#C89F52] text-[#141A24] shadow-sm'
                  : 'text-[#C8BCA4] hover:text-[#FBF3E0] hover:bg-white/5'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Sign Up</span>
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div
              data-testid="auth-error-banner"
              role="alert"
              className="rounded border border-[#A63A32]/50 bg-[#FDF0EE] px-3.5 py-2.5 text-xs text-[#7D231C] flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#A63A32]" />
              <span className="leading-snug font-medium">{errorMsg}</span>
            </div>
          )}

          {confirmExpeditionSwitch && (
            <div
              role="alert"
              className="rounded border border-[#B9852E] bg-[#FFF8E8] px-3.5 py-2.5 text-xs text-[#6B4A14] space-y-1"
            >
              <p className="font-bold">Expedition in Progress</p>
              <p className="leading-snug">
                Switching accounts now will leave your current world map expedition (your Passport
                progress stays safely saved). Click submit again to confirm.
              </p>
            </div>
          )}

          {tab === 'signin' ? (
            <div className="space-y-3.5">
              <div>
                <label
                  htmlFor="auth-identifier-input"
                  className="block text-[11px] font-mono uppercase tracking-[0.14em] text-[#554735] font-semibold mb-1.5"
                >
                  Courier Username or Email
                </label>
                <input
                  id="auth-identifier-input"
                  data-testid="auth-identifier-input"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. Vaelen_01 or courier@realm.org"
                  className="w-full rounded border border-[#C3B18F] bg-[#FFFDF7] px-3.5 py-2.5 text-sm text-[#1A1614] placeholder:text-[#9A8B74] focus:border-[#8C6829] focus:outline-none focus:ring-2 focus:ring-[#C89F52]/30"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password-input"
                  className="block text-[11px] font-mono uppercase tracking-[0.14em] text-[#554735] font-semibold mb-1.5"
                >
                  Vault Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password-input"
                    data-testid="auth-password-input"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded border border-[#C3B18F] bg-[#FFFDF7] pl-3.5 pr-11 py-2.5 text-sm text-[#1A1614] placeholder:text-[#9A8B74] focus:border-[#8C6829] focus:outline-none focus:ring-2 focus:ring-[#C89F52]/30"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded text-[#6B5C47] hover:text-[#1A1614] hover:bg-[#EDE2CC] flex items-center justify-center cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div>
                <label
                  htmlFor="auth-username-input"
                  className="block text-[11px] font-mono uppercase tracking-[0.14em] text-[#554735] font-semibold mb-1.5"
                >
                  Courier Username <span className="text-[#9E352B]">*</span>
                </label>
                <input
                  id="auth-username-input"
                  data-testid="auth-username-input"
                  type="text"
                  autoComplete="username"
                  maxLength={20}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (errorField === 'username') setErrorField(null);
                  }}
                  placeholder="3–20 letters, numbers, - or _"
                  className={`w-full rounded border bg-[#FFFDF7] px-3.5 py-2.5 text-sm text-[#1A1614] placeholder:text-[#9A8B74] focus:outline-none focus:ring-2 ${
                    errorField === 'username'
                      ? 'border-[#A63A32] focus:border-[#A63A32] focus:ring-[#A63A32]/20'
                      : 'border-[#C3B18F] focus:border-[#8C6829] focus:ring-[#C89F52]/30'
                  }`}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="auth-email-input"
                  className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.14em] text-[#554735] font-semibold mb-1.5"
                >
                  <span>Email Address</span>
                  <span className="text-[10px] font-normal text-[#7B6B56]">Optional</span>
                </label>
                <input
                  id="auth-email-input"
                  data-testid="auth-email-input"
                  type="email"
                  autoComplete="email"
                  maxLength={120}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorField === 'email') setErrorField(null);
                  }}
                  placeholder="courier@example.com (for sign-in)"
                  className={`w-full rounded border bg-[#FFFDF7] px-3.5 py-2.5 text-sm text-[#1A1614] placeholder:text-[#9A8B74] focus:outline-none focus:ring-2 ${
                    errorField === 'email'
                      ? 'border-[#A63A32] focus:border-[#A63A32] focus:ring-[#A63A32]/20'
                      : 'border-[#C3B18F] focus:border-[#8C6829] focus:ring-[#C89F52]/30'
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password-input"
                  className="block text-[11px] font-mono uppercase tracking-[0.14em] text-[#554735] font-semibold mb-1.5"
                >
                  Vault Password <span className="text-[#9E352B]">*</span>
                </label>
                <div className="relative">
                  <input
                    id="auth-password-input"
                    data-testid="auth-password-input"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorField === 'password') setErrorField(null);
                    }}
                    placeholder="Min. 8 chars, 1 letter & 1 number"
                    className={`w-full rounded border bg-[#FFFDF7] pl-3.5 pr-11 py-2.5 text-sm text-[#1A1614] placeholder:text-[#9A8B74] focus:outline-none focus:ring-2 ${
                      errorField === 'password'
                        ? 'border-[#A63A32] focus:border-[#A63A32] focus:ring-[#A63A32]/20'
                        : 'border-[#C3B18F] focus:border-[#8C6829] focus:ring-[#C89F52]/30'
                    }`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded text-[#6B5C47] hover:text-[#1A1614] hover:bg-[#EDE2CC] flex items-center justify-center cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Live Password Strength Meter */}
                <div
                  data-testid="auth-strength-meter"
                  className="mt-2 flex items-center justify-between gap-3"
                >
                  <div className="flex-1 grid grid-cols-3 gap-1.5">
                    {[1, 2, 3].map((seg) => (
                      <div
                        key={seg}
                        className={`h-1.5 rounded-sm transition-colors ${
                          strength.score >= seg ? strength.barClass : 'bg-[#DFD3BA]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className={`text-[10px] font-mono uppercase tracking-wider font-semibold ${strength.textClass}`}>
                    {strength.score === 0 ? '8+ chars · 1 letter · 1 digit' : `Strength: ${strength.label}`}
                  </span>
                </div>
              </div>

              {/* Guest Passport Linking Option */}
              {isGuest && (
                <label
                  htmlFor="auth-link-guest-checkbox"
                  className="block rounded border border-[#C6B38F] bg-[#EFE5CF]/80 p-3 cursor-pointer hover:bg-[#EBE0C7] transition-colors"
                >
                  <div className="flex items-start gap-2.5">
                    <input
                      id="auth-link-guest-checkbox"
                      data-testid="auth-link-guest-checkbox"
                      type="checkbox"
                      checked={linkGuestProgress}
                      onChange={(e) => setLinkGuestProgress(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[#8B7553] accent-[#1E3452] cursor-pointer"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-serif font-bold text-[#1A1614]">
                          {linkGuestProgress
                            ? 'Link & keep my current Guest Passport progress'
                            : 'Start a brand-new Passport'}
                        </span>
                        <Stamp className="w-3.5 h-3.5 text-[#8C6829] shrink-0" />
                      </div>
                      <p className="mt-1 text-[11px] text-[#5C4E3C] leading-snug">
                        {linkGuestProgress
                          ? `Preserves ${guestSave.profile.callsign} (${guestSave.playerSerialId}) · ${rosterCount} Couriers · ${stampCount} Stamps · ${guestSave.mintMarks} Marks.`
                          : 'Creates a fresh Courier booklet with a brand-new Passport Serial ID. Your Guest save stays untouched locally.'}
                      </p>
                    </div>
                  </div>
                </label>
              )}
            </div>
          )}

          {/* Primary Action */}
          <button
            type="submit"
            data-testid="auth-submit-btn"
            disabled={submitting}
            className="w-full min-h-[44px] rounded border border-[#96702D] bg-[#18263C] hover:bg-[#223654] disabled:opacity-60 text-[#FBF3E0] font-serif font-bold text-sm tracking-wide px-4 py-2.5 shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {tab === 'signin' ? (
              <KeyRound className="w-4 h-4 text-[#E5C17B]" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#E5C17B]" />
            )}
            <span>
              {submitting
                ? tab === 'signin'
                  ? 'Verifying Credentials…'
                  : 'Issuing Consular Credentials…'
                : confirmExpeditionSwitch
                ? 'Confirm Account Switch'
                : tab === 'signin'
                ? 'Sign In & Sync Passport'
                : 'Create Account & Bind Passport'}
            </span>
          </button>

          {/* Footer: Continue as Guest */}
          <div className="pt-2 border-t border-[#DDD0B6] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6A5C48]">
            <span>Cloud-synced Passport · Protected Envoy ID</span>
            <button
              type="button"
              data-testid="auth-guest-btn"
              onClick={onClose}
              className="font-mono text-[11px] uppercase tracking-wider text-[#264166] hover:text-[#14253D] underline underline-offset-2 cursor-pointer"
            >
              {isGuest ? 'Continue as Guest' : 'Cancel'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
