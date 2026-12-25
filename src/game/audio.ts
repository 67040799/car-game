/**
 * Lightweight Web Audio synthesizer producing cute pastel game sounds
 * and an optional cheerful music-box loop with zero external audio files.
 */
export class SoundManager {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private bgmTimer: number | null = null;
  private bgmStep: number = 0;
  private bgmPlaying: boolean = false;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopBgm();
    } else if (this.bgmPlaying) {
      this.startBgmLoop();
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    startOffset = 0,
    slideTo?: number
  ): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + startOffset;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.unlock();
    this.playTone(620, 0.075, 'triangle', 0.11, 0, 880);
  }

  public playStart(): void {
    this.unlock();
    this.playTone(523.25, 0.1, 'triangle', 0.13, 0);
    this.playTone(659.25, 0.1, 'triangle', 0.13, 0.08);
    this.playTone(783.99, 0.11, 'triangle', 0.13, 0.16);
    this.playTone(1046.5, 0.24, 'sine', 0.16, 0.24);
  }

  public playCoin(combo = 0): void {
    this.unlock();
    const boost = Math.min(combo, 8) * 35;
    this.playTone(880 + boost, 0.09, 'sine', 0.13, 0);
    this.playTone(1318.5 + boost, 0.14, 'sine', 0.12, 0.055);
  }

  public playStar(): void {
    this.unlock();
    const notes = [659.25, 783.99, 987.77, 1318.5, 1567.98];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.18, 'triangle', 0.12, idx * 0.045);
    });
  }

  public playHeart(): void {
    this.unlock();
    this.playTone(587.33, 0.12, 'sine', 0.14, 0);
    this.playTone(783.99, 0.14, 'sine', 0.14, 0.07);
    this.playTone(1046.5, 0.24, 'sine', 0.14, 0.14);
  }

  public playBonk(): void {
    this.unlock();
    this.playTone(260, 0.16, 'triangle', 0.18, 0, 110);
    this.playTone(170, 0.18, 'sawtooth', 0.07, 0.02, 75);
  }

  public playSplash(): void {
    this.unlock();
    this.playTone(420, 0.1, 'sine', 0.12, 0, 190);
    this.playTone(680, 0.09, 'sine', 0.09, 0.04, 310);
    this.playTone(520, 0.12, 'sine', 0.08, 0.09, 240);
  }

  public playGiftPop(): void {
    this.unlock();
    this.playTone(340, 0.09, 'square', 0.06, 0, 130);
    this.playTone(210, 0.17, 'triangle', 0.15, 0.04, 90);
  }

  public playGameOver(isNewBest: boolean): void {
    this.unlock();
    if (isNewBest) {
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
      const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52];
      fanfare.forEach((f, i) => {
        this.playTone(f, i === fanfare.length - 1 ? 0.42 : 0.14, 'triangle', 0.13, times[i]);
      });
    } else {
      this.playTone(523.25, 0.18, 'triangle', 0.11, 0, 466.16);
      this.playTone(440, 0.18, 'triangle', 0.11, 0.18, 392);
      this.playTone(349.23, 0.34, 'sine', 0.12, 0.36, 293.66);
    }
  }

  public startBgm(): void {
    this.bgmPlaying = true;
    if (!this.muted) {
      this.startBgmLoop();
    }
  }

  public pauseBgm(): void {
    this.bgmPlaying = false;
    this.stopBgm();
  }

  private stopBgm(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private startBgmLoop(): void {
    this.stopBgm();
    // Cute upbeat C-major pentatonic melody (light music-box feel)
    const melody = [
      523.25, 659.25, 783.99, 659.25,
      880.0, 783.99, 659.25, 0,
      587.33, 659.25, 783.99, 880.0,
      783.99, 0, 659.25, 0,
      523.25, 587.33, 659.25, 783.99,
      1046.5, 880.0, 783.99, 659.25,
      587.33, 783.99, 659.25, 587.33,
      523.25, 0, 0, 0,
    ];
    const bass = [
      261.63, 0, 0, 0, 261.63, 0, 0, 0,
      293.66, 0, 0, 0, 196.0, 0, 0, 0,
      261.63, 0, 0, 0, 220.0, 0, 0, 0,
      174.61, 0, 196.0, 0, 261.63, 0, 0, 0,
    ];

    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmPlaying || !this.ctx || this.ctx.state !== 'running') return;
      const i = this.bgmStep % melody.length;
      const m = melody[i];
      const b = bass[i];
      if (m > 0) {
        this.playTone(m, 0.14, 'sine', 0.042, 0);
      }
      if (b > 0) {
        this.playTone(b, 0.22, 'triangle', 0.032, 0);
      }
      this.bgmStep++;
    }, 185);
  }
}
