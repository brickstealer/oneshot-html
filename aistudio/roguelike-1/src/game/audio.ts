export type SfxKind =
  | 'step'
  | 'slash'
  | 'heavy'
  | 'crit'
  | 'fire'
  | 'shadow'
  | 'hurt'
  | 'block'
  | 'potion'
  | 'loot'
  | 'secret'
  | 'craft'
  | 'levelup'
  | 'portal'
  | 'gameover';

class DarkFantasyAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public play(kind: SfxKind): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    const tone = (
      type: OscillatorType,
      fStart: number,
      fEnd: number,
      dur: number,
      gainVal: number,
      delay = 0
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fStart * jitter, now + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd * jitter), now + delay + dur);
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(gainVal, now + delay + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    const noise = (dur: number, gainVal: number, cutoff = 1200, delay = 0) => {
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainVal, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now + delay);
    };

    switch (kind) {
      case 'step':
        noise(0.06, 0.05, 420);
        tone('triangle', 95, 55, 0.05, 0.05);
        break;
      case 'slash':
        noise(0.11, 0.14, 2400);
        tone('sawtooth', 320, 110, 0.12, 0.09);
        break;
      case 'heavy':
        noise(0.18, 0.22, 900);
        tone('sawtooth', 160, 48, 0.22, 0.18);
        break;
      case 'crit':
        noise(0.14, 0.18, 3200);
        tone('triangle', 540, 220, 0.18, 0.16);
        tone('sine', 880, 1180, 0.14, 0.1, 0.03);
        break;
      case 'fire':
        noise(0.28, 0.18, 1100);
        tone('sawtooth', 240, 75, 0.28, 0.12);
        break;
      case 'shadow':
        tone('sine', 520, 180, 0.18, 0.12);
        noise(0.14, 0.1, 2600);
        break;
      case 'hurt':
        tone('sawtooth', 140, 62, 0.18, 0.16);
        noise(0.12, 0.14, 700);
        break;
      case 'block':
        tone('square', 420, 290, 0.1, 0.1);
        tone('triangle', 680, 420, 0.12, 0.08, 0.02);
        break;
      case 'potion':
        tone('sine', 340, 620, 0.18, 0.11);
        tone('sine', 520, 840, 0.2, 0.09, 0.09);
        break;
      case 'loot':
        tone('triangle', 587, 880, 0.14, 0.11);
        tone('triangle', 880, 1174, 0.18, 0.09, 0.08);
        break;
      case 'secret':
        noise(0.45, 0.16, 360);
        tone('sine', 110, 68, 0.45, 0.16);
        tone('triangle', 392, 587, 0.35, 0.1, 0.18);
        break;
      case 'craft':
        tone('square', 720, 460, 0.09, 0.12);
        tone('triangle', 980, 1320, 0.24, 0.12, 0.1);
        break;
      case 'levelup':
        tone('triangle', 330, 440, 0.2, 0.12);
        tone('triangle', 440, 554, 0.22, 0.12, 0.12);
        tone('triangle', 554, 659, 0.32, 0.14, 0.24);
        break;
      case 'portal':
        tone('sine', 180, 520, 0.4, 0.14);
        tone('triangle', 260, 680, 0.42, 0.1, 0.08);
        break;
      case 'gameover':
        tone('sawtooth', 196, 130, 0.35, 0.14);
        tone('sawtooth', 130, 82, 0.55, 0.16, 0.25);
        break;
    }
  }
}

export const soundFx = new DarkFantasyAudio();
