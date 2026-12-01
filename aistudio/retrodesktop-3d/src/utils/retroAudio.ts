// 100% Procedural Web Audio API Retro Sound & Music Engine (zero external audio files)

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.55;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicPlaying = false;
  private currentTrackSeed = 1;
  private dialUpTimers: number[] = [];

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopWinampTrack();
      this.stopDialUp();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.2,
    delay = 0,
    endFreq?: number,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak * this.volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, gainPeak: number, delay = 0, bandHz?: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    if (bandHz) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = bandHz;
      filter.Q.value = 1.8;
      src.connect(filter);
      filter.connect(gain);
    } else {
      src.connect(gain);
    }
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public playClick() {
    this.playTone(950, 0.03, 'triangle', 0.14, 0, 320);
  }

  public playLampSwitch() {
    this.playTone(1400, 0.025, 'square', 0.14, 0, 500);
    this.playTone(720, 0.03, 'triangle', 0.12, 0.022, 260);
  }

  public playImpact(speed: number) {
    const strength = Math.min(1, speed / 4.5);
    this.playTone(135 + Math.random() * 65, 0.07 + strength * 0.05, 'triangle', 0.22 * strength, 0, 52);
    this.playNoise(0.045, 0.09 * strength, 0, 900);
  }

  public playCdTray() {
    this.playTone(170, 0.55, 'sawtooth', 0.06, 0, 230);
    this.playNoise(0.45, 0.04, 0.05, 1600);
  }

  public playDegauss() {
    this.playTone(110, 0.85, 'sawtooth', 0.24, 0, 55);
    this.playTone(220, 0.7, 'sine', 0.16, 0.02, 58);
    this.playNoise(0.25, 0.07, 0, 280);
  }

  public playBiosBeep() {
    this.playTone(880, 0.14, 'square', 0.15);
  }

  public playXpStartup() {
    // Warm nostalgic major-9th ascending harp/piano-like chord
    const notes = [
      { f: 311.13, d: 0.45, t: 0.0 },
      { f: 466.16, d: 0.45, t: 0.18 },
      { f: 392.0, d: 0.65, t: 0.36 },
      { f: 622.25, d: 0.9, t: 0.55 },
      { f: 932.33, d: 1.1, t: 0.72 },
    ];
    for (const n of notes) {
      this.playTone(n.f, n.d, 'sine', 0.18, n.t);
      this.playTone(n.f * 2, n.d * 0.7, 'triangle', 0.05, n.t);
    }
  }

  public playXpShutdown() {
    const notes = [
      { f: 783.99, d: 0.35, t: 0.0 },
      { f: 622.25, d: 0.35, t: 0.18 },
      { f: 466.16, d: 0.45, t: 0.36 },
      { f: 311.13, d: 0.85, t: 0.54 },
    ];
    for (const n of notes) {
      this.playTone(n.f, n.d, 'sine', 0.16, n.t);
    }
  }

  public playXpError() {
    this.playTone(185, 0.22, 'sawtooth', 0.18, 0, 140);
    this.playTone(240, 0.24, 'triangle', 0.16, 0.04, 165);
  }

  public playNokiaTune() {
    // Classic nostalgic monophonic Nokia melody (Gran Vals motif)
    const melody: [number, number][] = [
      [1318.5, 0.13],
      [1174.7, 0.13],
      [739.99, 0.24],
      [830.61, 0.24],
      [1108.7, 0.13],
      [987.77, 0.13],
      [587.33, 0.24],
      [659.25, 0.24],
      [987.77, 0.13],
      [880.0, 0.13],
      [554.37, 0.24],
      [659.25, 0.24],
      [880.0, 0.46],
    ];
    let offset = 0;
    for (const [freq, dur] of melody) {
      this.playTone(freq, dur * 0.9, 'square', 0.11, offset);
      offset += dur;
    }
  }

  public playDialUpHandshake() {
    this.stopDialUp();
    // 1. Dial tone (350 + 440 Hz)
    this.playTone(350, 0.45, 'sine', 0.12, 0);
    this.playTone(440, 0.45, 'sine', 0.12, 0);

    // 2. DTMF digits (7 digits)
    const dtmfPairs: [number, number][] = [
      [852, 1336],
      [941, 1336],
      [941, 1336],
      [770, 1336],
      [770, 1336],
      [697, 1336],
      [697, 1477],
    ];
    dtmfPairs.forEach(([f1, f2], i) => {
      const t = 0.52 + i * 0.14;
      this.playTone(f1, 0.09, 'sine', 0.1, t);
      this.playTone(f2, 0.09, 'sine', 0.1, t);
    });

    // 3. Carrier answer tone (2100 Hz)
    this.playTone(2100, 0.55, 'sine', 0.13, 1.65);
    this.playTone(1650, 0.25, 'square', 0.08, 2.25, 2400);

    // 4. V.90 screech & negotiation burst
    this.playTone(1200, 0.35, 'sawtooth', 0.09, 2.55, 2750);
    this.playTone(2400, 0.35, 'square', 0.06, 2.6, 980);
    this.playNoise(0.95, 0.13, 2.95, 1950);
    this.playTone(1800, 0.4, 'sawtooth', 0.08, 3.15, 1400);
    this.playNoise(0.55, 0.1, 3.9, 2500);
  }

  public stopDialUp() {
    for (const id of this.dialUpTimers) {
      window.clearTimeout(id);
    }
    this.dialUpTimers = [];
  }

  public startWinampTrack(seed: number) {
    this.stopWinampTrack();
    this.currentTrackSeed = seed;
    this.musicPlaying = true;
    this.musicStep = 0;

    const scales: Record<number, number[]> = {
      1: [261.63, 311.13, 349.23, 392.0, 466.16, 523.25, 392.0, 349.23],
      2: [220.0, 261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66],
      3: [293.66, 349.23, 440.0, 523.25, 587.33, 523.25, 440.0, 349.23],
      4: [196.0, 246.94, 293.66, 392.0, 493.88, 392.0, 329.63, 293.66],
    };

    const playStep = () => {
      if (!this.musicPlaying || this.muted) return;
      const notes = scales[this.currentTrackSeed] || scales[1];
      const idx = this.musicStep % notes.length;
      const bassIdx = Math.floor(this.musicStep / 4) % 4;
      const note = notes[(idx + (this.musicStep % 3 === 0 ? 2 : 0)) % notes.length];
      const bass = notes[bassIdx] / 2;

      this.playTone(note, 0.22, 'triangle', 0.11);
      if (this.musicStep % 2 === 0) {
        this.playTone(bass, 0.34, 'sine', 0.13);
      }
      if (this.musicStep % 4 === 2) {
        this.playNoise(0.05, 0.04, 0, 3500);
      }
      this.musicStep++;
    };

    playStep();
    this.musicTimer = window.setInterval(playStep, 230);
  }

  public stopWinampTrack() {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public isWinampPlaying(): boolean {
    return this.musicPlaying;
  }
}

export const retroAudio = new RetroAudioEngine();
