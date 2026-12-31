import { experienceConfig, type AudioTrackConfig, type SceneId } from '../config/experienceConfig';

export type TrackKey = keyof typeof experienceConfig.media.audio;

/**
 * Lightweight HTML5 Audio crossfade manager built for mobile autoplay policies.
 * All audio playback stays locked until the user performs an explicit gesture
 * (calling `unlock()`). After unlocking, scene transitions smoothly crossfade
 * the corresponding MP3 track.
 */
export class AudioEngine {
  private elements = new Map<TrackKey, HTMLAudioElement>();
  private fadeTimers = new Map<TrackKey, number>();
  private unlocked = false;
  private muted = false;
  private activeTrack: TrackKey | null = null;
  private currentVideoDucked = false;
  private audioCtx: AudioContext | null = null;
  private newYearMotifGain: GainNode | null = null;
  private newYearMotifInterval: number | null = null;

  constructor() {
    this.initElements();
  }

  private initElements(): void {
    const entries = Object.entries(experienceConfig.media.audio) as [TrackKey, AudioTrackConfig][];
    for (const [key, cfg] of entries) {
      const audio = new Audio();
      audio.src = cfg.src;
      audio.loop = cfg.loop;
      audio.preload = key === 'fireworks' || key === 'egg' ? 'auto' : 'metadata';
      audio.volume = 0;
      // Required for smooth playback on iOS Safari without fullscreen takeover
      audio.setAttribute('playsinline', 'true');
      this.elements.set(key, audio);
    }
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /** Must be invoked synchronously inside a user click / touch event handler. */
  public async unlock(): Promise<boolean> {
    if (this.unlocked) return true;

    try {
      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxCtor) {
        if (!this.audioCtx) this.audioCtx = new AudioCtxCtor();
        if (this.audioCtx.state === 'suspended') {
          await this.audioCtx.resume().catch(() => undefined);
        }
        if (!this.newYearMotifGain) {
          this.newYearMotifGain = this.audioCtx.createGain();
          this.newYearMotifGain.gain.value = 0.28;
          this.newYearMotifGain.connect(this.audioCtx.destination);
        }
        // Short silent pulse to unlock iOS WebKit audio routing
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        gain.gain.value = 0.0001;
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start();
        osc.stop(this.audioCtx.currentTime + 0.03);
      }
    } catch {
      // Proceed even if Web Audio API is unavailable
    }

    // Prime HTMLAudioElements gently so later scene switches can play immediately on mobile Safari
    const primePromises = Array.from(this.elements.values()).map(async (el) => {
      try {
        el.muted = true;
        const p = el.play();
        if (p) await p;
        el.pause();
        el.currentTime = 0;
        el.muted = this.muted;
      } catch {
        el.muted = this.muted;
      }
    });

    await Promise.allSettled(primePromises);
    this.unlocked = true;

    if (this.activeTrack) {
      this.activateTrack(this.activeTrack, this.currentVideoDucked);
    }
    return true;
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    if (this.newYearMotifGain && this.audioCtx) {
      this.newYearMotifGain.gain.setTargetAtTime(nextMuted ? 0 : 0.28, this.audioCtx.currentTime, 0.06);
    }
    for (const [key, el] of this.elements.entries()) {
      el.muted = nextMuted;
      if (!nextMuted && this.unlocked && key === this.activeTrack && el.paused) {
        void el.play().catch(() => undefined);
      }
    }
    if (nextMuted) {
      this.stopNewYearMotif();
    } else if (this.activeTrack === 'fireworks') {
      this.startNewYearMotif();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public syncScene(scene: SceneId, finaleLetterStage: boolean): void {
    let target: TrackKey | null = null;
    let ducked = false;

    switch (scene) {
      case 'prestart':
        target = null;
        break;
      case 'fireworks':
        target = 'fireworks';
        break;
      case 'egg':
        target = 'egg';
        break;
      case 'memories':
        target = 'memories';
        break;
      case 'video':
        target = 'videoTheme';
        ducked = true;
        break;
      case 'finale':
        target = finaleLetterStage ? 'letter' : 'character';
        break;
    }

    if (target === this.activeTrack && ducked === this.currentVideoDucked) return;
    this.activeTrack = target;
    this.currentVideoDucked = ducked;
    if (target === 'fireworks') {
      this.startNewYearMotif();
    } else {
      this.stopNewYearMotif();
    }

    if (!this.unlocked) return;

    if (target) {
      this.activateTrack(target, ducked);
    } else {
      for (const key of this.elements.keys()) {
        this.fadeElement(key, 0, 700, true);
      }
    }
  }

  private activateTrack(activeKey: TrackKey, ducked: boolean): void {
    const configs = experienceConfig.media.audio;
    const master = experienceConfig.music.masterVolume;

    for (const [key, el] of this.elements.entries()) {
      const cfg = configs[key];
      if (key === activeKey) {
        const targetVolume = ducked
          ? Math.min(cfg.volume, experienceConfig.music.duckDuringVideoVolume) * master
          : cfg.volume * master;
        el.muted = this.muted;
        if (el.paused) {
          void el.play().catch(() => undefined);
        }
        this.fadeElement(key, targetVolume, cfg.fadeInMs, false);
      } else {
        this.fadeElement(key, 0, cfg.fadeOutMs, true);
      }
    }
    if (activeKey === 'fireworks') {
      this.startNewYearMotif();
    } else {
      this.stopNewYearMotif();
    }
  }

  private startNewYearMotif(): void {
    const ctx = this.audioCtx;
    const output = this.newYearMotifGain;
    if (!ctx || !output || !this.unlocked || this.muted || this.newYearMotifInterval !== null) return;

    const melody = [
      659.25, 783.99, 987.77, 783.99, 880, 1046.5,
      987.77, 783.99, 698.46, 880, 1046.5, 1318.51,
    ];
    const playPhrase = () => {
      if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
      const phraseStart = ctx.currentTime + 0.08;

      melody.forEach((frequency, index) => {
        const noteStart = phraseStart + index * 0.36;
        const fundamental = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const fundamentalGain = ctx.createGain();
        const overtoneGain = ctx.createGain();

        fundamental.type = 'sine';
        fundamental.frequency.setValueAtTime(frequency, noteStart);
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(frequency * 2.01, noteStart);

        fundamentalGain.gain.setValueAtTime(0.0001, noteStart);
        fundamentalGain.gain.exponentialRampToValueAtTime(0.09, noteStart + 0.025);
        fundamentalGain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.88);
        overtoneGain.gain.setValueAtTime(0.0001, noteStart);
        overtoneGain.gain.exponentialRampToValueAtTime(0.025, noteStart + 0.02);
        overtoneGain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.55);

        fundamental.connect(fundamentalGain);
        overtone.connect(overtoneGain);
        fundamentalGain.connect(output);
        overtoneGain.connect(output);
        fundamental.start(noteStart);
        overtone.start(noteStart);
        fundamental.stop(noteStart + 0.9);
        overtone.stop(noteStart + 0.6);
      });
    };

    playPhrase();
    this.newYearMotifInterval = window.setInterval(playPhrase, 5_200);
  }

  private stopNewYearMotif(): void {
    if (this.newYearMotifInterval !== null) {
      window.clearInterval(this.newYearMotifInterval);
      this.newYearMotifInterval = null;
    }
  }

  private fadeElement(
    key: TrackKey,
    targetVolume: number,
    durationMs: number,
    pauseAtZero: boolean
  ): void {
    const el = this.elements.get(key);
    if (!el) return;

    const existing = this.fadeTimers.get(key);
    if (existing !== undefined) {
      window.clearInterval(existing);
      this.fadeTimers.delete(key);
    }

    const startVolume = el.volume;
    const clampedTarget = Math.max(0, Math.min(1, targetVolume));
    const steps = Math.max(1, Math.round(durationMs / 40));
    let step = 0;

    const timer = window.setInterval(() => {
      step += 1;
      const t = step / steps;
      const next = startVolume + (clampedTarget - startVolume) * t;
      el.volume = Math.max(0, Math.min(1, next));

      if (step >= steps) {
        window.clearInterval(timer);
        this.fadeTimers.delete(key);
        el.volume = clampedTarget;
        if (pauseAtZero && clampedTarget <= 0.001) {
          el.pause();
        }
      }
    }, 40);

    this.fadeTimers.set(key, timer);
  }

  /** Plays a delicate tactile chime / crack sound when tapping the egg locally. */
  public playEggTapSfx(stage: 1 | 2 | 3): void {
    if (this.muted || !this.unlocked || !this.audioCtx) return;
    try {
      const ctx = this.audioCtx;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => undefined);
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      const baseFreq = stage === 1 ? 520 : stage === 2 ? 660 : 880;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.14);

      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(baseFreq * 2.02, now);
      harmonic.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.25);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(stage === 3 ? 0.18 : 0.11, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (stage === 3 ? 0.75 : 0.34));

      osc.connect(gain);
      harmonic.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      harmonic.start(now);
      osc.stop(now + 0.8);
      harmonic.stop(now + 0.8);
    } catch {
      // Non-critical SFX
    }
  }

  /** Plays a gentle soft flip rustle tone on memory card reveal. */
  public playCardFlipSfx(): void {
    if (this.muted || !this.unlocked || !this.audioCtx) return;
    try {
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.12);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    } catch {
      // Ignore
    }
  }

  /** Plays a gentle rising crystalline pulse during the final 10-second countdown. */
  public playCountdownTickSfx(secondsLeft: number): void {
    if (this.muted || !this.unlocked || !this.audioCtx) return;
    try {
      const ctx = this.audioCtx;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => undefined);
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const isFinalThree = secondsLeft <= 3;
      const freq = isFinalThree ? 660 + (3 - secondsLeft) * 110 : 440;

      osc.type = isFinalThree ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.04, now + 0.2);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(isFinalThree ? 0.14 : 0.065, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (isFinalThree ? 0.48 : 0.24));

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.52);
    } catch {
      // Ignore
    }
  }

  public dispose(): void {
    this.stopNewYearMotif();
    for (const timer of this.fadeTimers.values()) {
      window.clearInterval(timer);
    }
    this.fadeTimers.clear();
    for (const el of this.elements.values()) {
      el.pause();
      el.src = '';
    }
    this.elements.clear();
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => undefined);
      this.audioCtx = null;
    }
  }
}
