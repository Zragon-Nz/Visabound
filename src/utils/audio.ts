import { UserSettings } from '../game/types';

// Procedural Web Audio API sound effects with Master/SFX gain mixing for tactile passport, roulette & combat VFX

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private masterVolume = 0.75;
  private sfxVolume = 0.8;

  constructor() {
    try {
      const saved =
        window.localStorage.getItem('visabound_muted') ??
        window.localStorage.getItem('aetherpass_muted');
      if (saved === 'true') this.muted = true;
      if (
        window.localStorage.getItem('visabound_muted') === null &&
        saved !== null
      ) {
        window.localStorage.setItem('visabound_muted', saved);
      }
    } catch {
      // ignore
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
    this.syncGain();
    try {
      window.localStorage.setItem('visabound_muted', val ? 'true' : 'false');
    } catch {
      // ignore
    }
  }

  public applySettings(settings: UserSettings): void {
    this.muted = settings.muted;
    this.masterVolume = Math.max(0, Math.min(1, settings.masterVolume));
    this.sfxVolume = Math.max(0, Math.min(1, settings.sfxVolume));
    this.syncGain();
  }

  private syncGain(): void {
    if (this.masterGain && this.ctx) {
      const target = this.muted ? 0 : this.masterVolume * this.sfxVolume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.015);
    }
  }

  private getContext(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVolume * this.sfxVolume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
    }
    this.syncGain();
    return { ctx: this.ctx, out: this.masterGain };
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public playPageFlip(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 0.14);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + 0.12);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + 0.15);
  }

  public playStamp(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.11);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.28, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(oscGain);
    oscGain.connect(out);
    osc.start(now);
    osc.stop(now + 0.14);

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.05);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(out);
    noise.start(now);
    noise.stop(now + 0.06);
  }

  public playWaxCrack(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.09);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    noise.connect(hp);
    hp.connect(gain);
    gain.connect(out);
    noise.start(now);
    noise.stop(now + 0.1);
  }

  public playEnvelopeSlice(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.22);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.exponentialRampToValueAtTime(3600, now + 0.2);
    bp.Q.value = 2.0;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    noise.start(now);
    noise.stop(now + 0.23);
  }

  public playCardFlip(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(940, now + 0.08);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playFateDie(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // 4 rapid brass clacks slowing down
    const offsets = [0, 0.055, 0.125, 0.215];
    offsets.forEach((off, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const base = 1100 + idx * 140;
      osc.frequency.setValueAtTime(base, now + off);
      osc.frequency.exponentialRampToValueAtTime(420, now + off + 0.04);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, now + off);
      gain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.045);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now + off);
      osc.stop(now + off + 0.05);
    });
  }

  public playGuardBreach(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Shattering metallic chord
    [330, 493.88, 783.99, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
      const t = now + i * 0.018;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.28);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1900;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  public playStressPulse(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [164.81, 174.61].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, now + 0.32);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.35);
    });
  }

  public playSummonChime(rarity: 3 | 4 | 5): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const notes =
      rarity === 5
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : rarity === 4
        ? [440, 554.37, 659.25, 880]
        : [392, 493.88, 587.33];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = rarity === 5 ? 'sine' : 'triangle';
      const start = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(rarity === 5 ? 0.16 : 0.11, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);

      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.44);
    });
  }

  public playHit(heavy = false): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;

    const osc = ctx.createOscillator();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime((heavy ? 180 : 250) * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(
      (heavy ? 52 : 75) * jitter,
      now + (heavy ? 0.16 : 0.09)
    );

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = heavy ? 620 : 1100;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.22 : 0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.18 : 0.1));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playCinder(heavy = false): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, heavy ? 0.34 : 0.2);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.exponentialRampToValueAtTime(1150, now + 0.1);
    filter.frequency.exponentialRampToValueAtTime(220, now + (heavy ? 0.32 : 0.19));
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(heavy ? 0.22 : 0.16, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.34 : 0.2));

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(now);
    noise.stop(now + (heavy ? 0.36 : 0.22));
    this.playHit(heavy);
  }

  public playFrost(heavy = false): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const freqs = heavy ? [1046.5, 1396.9, 1760] : [1174.66, 1567.98];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + idx * 0.025;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.86, t + 0.2);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playChrono(heavy = false): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const freqs = heavy ? [659.25, 493.88, 987.77] : [783.99, 587.33];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(f, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playRouletteTick(pitch = 1): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(860 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(420 * pitch, now + 0.022);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  public playLockIn(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.06);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playUltimateFanfare(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [440, 554.37, 659.25, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playShopCoin(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [1318.5, 1760].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playBossPhase(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [110, 146.83, 220].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, now + 0.45);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 480;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.5);
    });
  }

  public playThermalShock(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [880, 1174.66, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + i * 0.03;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.65, t + 0.28);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  public playSupport(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playClick(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.03);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playBiometricScan(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [880, 1174.66, 1760].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playPassportInsert(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.28);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(600, now);
    bp.frequency.exponentialRampToValueAtTime(1600, now + 0.22);
    bp.Q.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    noise.start(now);
    noise.stop(now + 0.3);

    const thump = ctx.createOscillator();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(170, now + 0.14);
    thump.frequency.exponentialRampToValueAtTime(65, now + 0.26);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.16, now + 0.14);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    thump.connect(tg);
    tg.connect(out);
    thump.start(now + 0.14);
    thump.stop(now + 0.29);
  }

  public playWorldPortal(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [261.63, 392.0, 523.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.42);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  public playUltimateCutIn(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.35);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(2900, now + 0.26);
    bp.Q.value = 1.5;

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.01, now);
    ng.gain.linearRampToValueAtTime(0.16, now + 0.08);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(out);
    noise.start(now);
    noise.stop(now + 0.36);

    [293.66, 440, 587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      const t = now + idx * 0.04;
      osc.frequency.setValueAtTime(freq, t);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(lp);
      lp.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  public playLegendaryTraitFanfare(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      const t = now + idx * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  public playBookCoverOpen(closing = false): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Tactile leather hinge creak + linen paper swoosh
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.26);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(closing ? 1600 : 750, now);
    bp.frequency.exponentialRampToValueAtTime(closing ? 520 : 1950, now + 0.22);
    bp.Q.value = 1.3;

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.11, now + 0.05);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(out);
    noise.start(now);
    noise.stop(now + 0.27);

    // Subtle heavy cover thump at settle
    const thump = ctx.createOscillator();
    thump.type = 'triangle';
    const thumpAt = closing ? now + 0.16 : now + 0.04;
    thump.frequency.setValueAtTime(120, thumpAt);
    thump.frequency.exponentialRampToValueAtTime(46, thumpAt + 0.11);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.15, thumpAt);
    tg.gain.exponentialRampToValueAtTime(0.001, thumpAt + 0.12);
    thump.connect(tg);
    tg.connect(out);
    thump.start(thumpAt);
    thump.stop(thumpAt + 0.13);
  }

  public playFoilPrismChime(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Wax crack burst + shimmering Archival Foil prism harmonic chord
    this.playWaxCrack();
    [587.33, 880, 1174.66, 1479.98, 1760, 2349.32].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      const t = now + 0.04 + idx * 0.052;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.012, t + 0.45);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }

  public playCounterClash(): void {
    const audio = this.getContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Sharp metallic transient burst (steel-on-steel strike)
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.085);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2400, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.18, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(out);
    noise.start(now);
    noise.stop(now + 0.09);

    // Dual inharmonic metallic ring overtones (bell/blade shimmer)
    [1318.5, 1975.5, 2793.8, 3520].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      const t = now + idx * 0.012;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, t + 0.24);
      const g = ctx.createGain();
      g.gain.setValueAtTime(idx < 2 ? 0.13 : 0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }
}

export const soundFx = new SoundEngine();
