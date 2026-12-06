/**
 * Motor de Audio Procedural (Web Audio API)
 * Genera efectos de combate marcial instantáneos sin dependencias externas.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sawtooth',
    gainPeak = 0.22
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, gainPeak = 0.2, filterFreq = 1200): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  public punch(): void {
    this.playTone(170, 52, 0.11, 'triangle', 0.28);
    this.playNoise(0.08, 0.22, 900);
  }

  public kick(): void {
    this.playTone(230, 44, 0.14, 'sawtooth', 0.26);
    this.playNoise(0.11, 0.28, 1500);
  }

  public specialHit(): void {
    this.playTone(420, 75, 0.22, 'sawtooth', 0.3);
    this.playTone(680, 140, 0.18, 'square', 0.14);
    this.playNoise(0.16, 0.3, 2100);
  }

  public block(): void {
    this.playTone(760, 320, 0.09, 'square', 0.16);
    this.playTone(1120, 620, 0.08, 'triangle', 0.14);
  }

  public paralysis(): void {
    this.playTone(980, 320, 0.26, 'sawtooth', 0.2);
    this.playTone(1420, 480, 0.32, 'square', 0.12);
  }

  public dash(): void {
    this.playNoise(0.14, 0.2, 2400);
    this.playTone(320, 720, 0.12, 'sine', 0.15);
  }

  public jump(): void {
    this.playTone(180, 460, 0.14, 'sine', 0.16);
  }

  public burn(): void {
    this.playNoise(0.18, 0.24, 3000);
    this.playTone(150, 70, 0.18, 'sawtooth', 0.18);
  }

  public pickup(): void {
    this.playTone(520, 880, 0.12, 'sine', 0.2);
    setTimeout(() => this.playTone(880, 1320, 0.16, 'triangle', 0.2), 70);
  }

  public powerMove(level: number): void {
    const base = 180 + level * 55;
    this.playTone(base, base * 2.4, 0.22, 'sawtooth', 0.24);
    setTimeout(() => {
      this.playTone(base * 1.4, 42, 0.36, 'sawtooth', 0.34);
      this.playNoise(0.32, 0.35, 1100);
    }, 110);
  }

  public fatality(): void {
    this.playTone(140, 520, 0.35, 'sawtooth', 0.3);
    this.playTone(210, 780, 0.35, 'square', 0.18);
    setTimeout(() => {
      this.playTone(180, 32, 0.65, 'sawtooth', 0.42);
      this.playNoise(0.55, 0.44, 700);
    }, 240);
  }

  public ko(): void {
    this.playTone(220, 36, 0.75, 'sawtooth', 0.38);
    this.playNoise(0.45, 0.34, 650);
  }

  public fightStart(): void {
    this.playTone(330, 660, 0.18, 'triangle', 0.24);
    setTimeout(() => this.playTone(660, 990, 0.24, 'sawtooth', 0.24), 120);
  }
}

export const soundEngine = new SoundEngine();
