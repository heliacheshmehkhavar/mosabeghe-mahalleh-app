class SoundEngine {
  private ctx: AudioContext | null = null;
  private bellTimerId: number | null = null;
  private activeNodes: Set<AudioNode> = new Set();
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopBell();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  public playTick(isTock = false, urgent = false): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.triggerClick(ctx, now, isTock ? 780 : 1080, urgent ? 0.55 : 0.35);

    if (urgent) {
      // Subtle rapid double-tick pulse to signal final seconds
      this.triggerClick(ctx, now + 0.14, 1380, 0.32);
    }
  }

  private triggerClick(
    ctx: AudioContext,
    startTime: number,
    freq: number,
    volume: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.45, startTime + 0.045);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * 1.2, startTime);
    filter.Q.setValueAtTime(2.5, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.055);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + 0.06);
  }

  public playBell(durationMs = 2000): void {
    this.stopBell();
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([220, 90, 220, 90, 300]);
      } catch {
        // Ignore vibration failure
      }
    }
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const strikeIntervalMs = 115;
    const startMs = performance.now();

    const strike = () => {
      const elapsed = performance.now() - startMs;
      if (elapsed >= durationMs - 60) {
        this.stopBell();
        return;
      }
      this.triggerBellStrike(ctx, ctx.currentTime);
    };

    strike();
    this.bellTimerId = window.setInterval(strike, strikeIntervalMs);
  }

  private triggerBellStrike(ctx: AudioContext, startTime: number): void {
    const partials = [
      { freq: 1180, gain: 0.34, dur: 0.19 },
      { freq: 2365, gain: 0.24, dur: 0.16 },
      { freq: 3540, gain: 0.16, dur: 0.12 },
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(p.gain, startTime + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + p.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      this.activeNodes.add(osc);
      osc.onended = () => {
        this.activeNodes.delete(osc);
      };
      osc.start(startTime);
      osc.stop(startTime + p.dur + 0.01);
    }
  }

  public stopBell(): void {
    if (this.bellTimerId !== null) {
      window.clearInterval(this.bellTimerId);
      this.bellTimerId = null;
    }
    this.activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Node already stopped
      }
    });
    this.activeNodes.clear();
  }

  public playSuccess(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.07;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playFail(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(140, now + 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }
}

export const soundEngine = new SoundEngine();
