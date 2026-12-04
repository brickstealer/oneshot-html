import type { ElementTheme } from './buoyancy';

/**
 * Pure Web Audio API procedural sound designer for KAIROA.
 * Synthesizes realistic water droplets, ripples, splash washes,
 * and volcanic fire crackles, ember pops, and thermal ignition whooshes.
 */
class ElementalSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private lastHoverAt = 0;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
  }

  public playClick(theme: ElementTheme, pitchVariance = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (theme === 'water') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const baseFreq = (320 + Math.random() * 140) * pitchVariance;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * 0.72, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 2.45, now + 0.085);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.9, now + 0.16);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.21);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);

      const overtone = ctx.createOscillator();
      const overGain = ctx.createGain();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(baseFreq * 2.1, now + 0.035);
      overtone.frequency.exponentialRampToValueAtTime(baseFreq * 3.6, now + 0.14);

      overGain.gain.setValueAtTime(0.0001, now + 0.035);
      overGain.gain.linearRampToValueAtTime(0.045, now + 0.055);
      overGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.2);

      overtone.connect(overGain);
      overGain.connect(ctx.destination);
      overtone.start(now + 0.035);
      overtone.stop(now + 0.22);

      this.playNoiseBurst(ctx, {
        start: now,
        duration: 0.12,
        filterType: 'bandpass',
        freqStart: 1900,
        freqEnd: 750,
        q: 2.2,
        peakGain: 0.055,
      });
    } else if (theme === 'air') {
      // Crystalline aeolian glass-chime triad + silky high-altitude breeze whisper
      const pentatonic = [587.33, 659.25, 783.99, 880, 1046.5];
      const base =
        pentatonic[Math.floor(Math.random() * pentatonic.length)] *
        (0.92 + pitchVariance * 0.08);
      const intervals = [1, 1.5, 2.0];
      intervals.forEach((mult, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const start = now + idx * 0.018;
        osc.frequency.setValueAtTime(base * mult, start);
        osc.frequency.exponentialRampToValueAtTime(base * mult * 1.015, start + 0.28);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.075 : 0.036, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0005, start + 0.42);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.44);
      });

      this.playNoiseBurst(ctx, {
        start: now,
        duration: 0.22,
        filterType: 'bandpass',
        freqStart: 1100,
        freqEnd: 2600,
        q: 1.8,
        peakGain: 0.038,
      });
    } else if (theme === 'earth') {
      // Warm carved cedar marimba & resonant hollow terracotta/stone gong thrum
      const base = (196 + Math.random() * 26) * (0.94 + pitchVariance * 0.06);
      const partials = [
        { mult: 1.0, type: 'sine' as OscillatorType, peak: 0.14, decay: 0.36 },
        { mult: 1.5, type: 'triangle' as OscillatorType, peak: 0.055, decay: 0.24 },
        { mult: 2.75, type: 'sine' as OscillatorType, peak: 0.028, decay: 0.14 },
      ];
      partials.forEach((p, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = p.type;
        const start = now + idx * 0.008;
        osc.frequency.setValueAtTime(base * p.mult * 1.03, start);
        osc.frequency.exponentialRampToValueAtTime(base * p.mult, start + 0.06);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(p.peak, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0006, start + p.decay);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + p.decay + 0.02);
      });

      this.playNoiseBurst(ctx, {
        start: now,
        duration: 0.11,
        filterType: 'bandpass',
        freqStart: 640,
        freqEnd: 320,
        q: 1.5,
        peakGain: 0.045,
      });
    } else if (theme === 'fifth') {
      // Crisp futuristic Multipass harmonic scan chime + radiant celestial triad shimmer
      const notes = [587.33, 880.0, 1174.66];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 1 ? 'triangle' : 'sine';
        const start = now + idx * 0.022;
        osc.frequency.setValueAtTime(freq * pitchVariance, start);
        osc.frequency.exponentialRampToValueAtTime(freq * pitchVariance * 1.012, start + 0.24);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.095 : 0.052, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0006, start + 0.34);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.36);
      });
    } else {
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(145 * pitchVariance, now);
      sub.frequency.exponentialRampToValueAtTime(48, now + 0.11);

      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.linearRampToValueAtTime(0.14, now + 0.008);
      subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);

      sub.connect(subGain);
      subGain.connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 0.15);

      this.playNoiseBurst(ctx, {
        start: now,
        duration: 0.065,
        filterType: 'highpass',
        freqStart: 2800,
        freqEnd: 1100,
        q: 1.5,
        peakGain: 0.09,
      });
      this.playNoiseBurst(ctx, {
        start: now + 0.04,
        duration: 0.09,
        filterType: 'bandpass',
        freqStart: 1600,
        freqEnd: 420,
        q: 1.8,
        peakGain: 0.065,
      });
    }
  }

  public playHover(theme: ElementTheme): void {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 130) return;
    this.lastHoverAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (theme === 'water') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const freq = 520 + Math.random() * 180;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.42, now + 0.07);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.028, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.095);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (theme === 'air') {
      this.playNoiseBurst(ctx, {
        start: now,
        duration: 0.11,
        filterType: 'bandpass',
        freqStart: 1400,
        freqEnd: 3100,
        q: 2.4,
        peakGain: 0.024,
      });
    } else if (theme === 'earth') {
      // Soft rustling woodland fern / mossy stone brush
      this.playNoiseBurst(ctx, {
        start: now,
        duration: 0.1,
        filterType: 'bandpass',
        freqStart: 780,
        freqEnd: 460,
        q: 1.7,
        peakGain: 0.028,
      });
    } else if (theme === 'fifth') {
      // Delicate high-harmonic crystal prism shimmer
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const freq = 980 + Math.random() * 240;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.09);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.024, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } else {
      this.playNoiseBurst(ctx, {
        start: now,
        duration: 0.07,
        filterType: 'bandpass',
        freqStart: 2200,
        freqEnd: 950,
        q: 2.6,
        peakGain: 0.032,
      });
    }
  }

  public playThemeTransition(targetTheme: ElementTheme): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (targetTheme === 'fire') {
      this.playNoiseBurst(ctx, {
        start: now,
        duration: 0.72,
        filterType: 'bandpass',
        freqStart: 220,
        freqEnd: 1650,
        q: 1.1,
        peakGain: 0.13,
      });

      const drone = ctx.createOscillator();
      const gain = ctx.createGain();
      drone.type = 'sawtooth';
      drone.frequency.setValueAtTime(72, now);
      drone.frequency.exponentialRampToValueAtTime(118, now + 0.45);
      drone.frequency.exponentialRampToValueAtTime(64, now + 0.8);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(340, now);
      lp.frequency.exponentialRampToValueAtTime(980, now + 0.35);
      lp.frequency.exponentialRampToValueAtTime(220, now + 0.8);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.82);

      drone.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      drone.start(now);
      drone.stop(now + 0.84);
    } else if (targetTheme === 'air') {
      // Sweeping stratospheric gust + airy ascending ethereal fifth chord
      this.playNoiseBurst(ctx, {
        start: now,
        duration: 0.85,
        filterType: 'bandpass',
        freqStart: 420,
        freqEnd: 2900,
        q: 1.4,
        peakGain: 0.095,
      });

      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const start = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq * 0.94, start);
        osc.frequency.exponentialRampToValueAtTime(freq, start + 0.24);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.04, start + 0.09);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 1.05);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(now + 1.08);
      });
    } else if (targetTheme === 'earth') {
      // Deep grounding Tibetan stone bowl + warm cedar-forest fifth chord + woodland breeze rustle
      this.playNoiseBurst(ctx, {
        start: now,
        duration: 0.78,
        filterType: 'bandpass',
        freqStart: 320,
        freqEnd: 920,
        q: 1.1,
        peakGain: 0.085,
      });

      const earthChord = [146.83, 220.0, 293.66, 369.99];
      earthChord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        const start = now + idx * 0.05;
        osc.frequency.setValueAtTime(freq * 0.97, start);
        osc.frequency.exponentialRampToValueAtTime(freq, start + 0.18);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.085 : 0.042, start + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0006, now + 1.15);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(now + 1.18);
      });
    } else if (targetTheme === 'fifth') {
      // Sacred Fifth Element temple beam activation: radiant ascending major-9th celestial choir + energy swell
      this.playNoiseBurst(ctx, {
        start: now,
        duration: 0.92,
        filterType: 'bandpass',
        freqStart: 360,
        freqEnd: 3400,
        q: 1.3,
        peakGain: 0.09,
      });

      const templeChord = [293.66, 369.99, 440.0, 554.37, 659.25];
      templeChord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        const start = now + idx * 0.048;
        osc.frequency.setValueAtTime(freq * 0.96, start);
        osc.frequency.exponentialRampToValueAtTime(freq, start + 0.22);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.07 : 0.038, start + 0.09);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 1.28);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(now + 1.32);
      });
    } else {
      this.playNoiseBurst(ctx, {
        start: now,
        duration: 0.65,
        filterType: 'lowpass',
        freqStart: 2800,
        freqEnd: 380,
        q: 0.9,
        peakGain: 0.11,
      });

      const notes = [293.66, 440, 587.33];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * 0.96, now + idx * 0.045);
        osc.frequency.exponentialRampToValueAtTime(freq, now + idx * 0.045 + 0.12);

        gain.gain.setValueAtTime(0.0001, now + idx * 0.045);
        gain.gain.linearRampToValueAtTime(0.045, now + idx * 0.045 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.85);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.045);
        osc.stop(now + 0.88);
      });
    }
  }

  private playNoiseBurst(
    ctx: AudioContext,
    opts: {
      start: number;
      duration: number;
      filterType: BiquadFilterType;
      freqStart: number;
      freqEnd: number;
      q: number;
      peakGain: number;
    },
  ): void {
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * opts.duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType;
    filter.Q.value = opts.q;
    filter.frequency.setValueAtTime(opts.freqStart, opts.start);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(40, opts.freqEnd),
      opts.start + opts.duration,
    );

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, opts.start);
    gain.gain.linearRampToValueAtTime(
      opts.peakGain,
      opts.start + Math.min(0.025, opts.duration * 0.25),
    );
    gain.gain.exponentialRampToValueAtTime(0.0006, opts.start + opts.duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    src.start(opts.start);
    src.stop(opts.start + opts.duration + 0.02);
  }
}

export const soundEngine = new ElementalSoundEngine();
