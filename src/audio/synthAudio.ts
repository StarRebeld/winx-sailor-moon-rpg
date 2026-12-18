import type { GameSettings } from '../game/types';

class SynthAudioEngine {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private settings: GameSettings = {
    bgmEnabled: true,
    bgmVolume: 0.35,
    sfxEnabled: true,
    sfxVolume: 0.55,
    gridOpacity: 0.38,
    cameraZoomEnabled: true,
    dialogueSpeed: 'normal',
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public updateSettings(next: GameSettings) {
    this.settings = next;
    if (!next.bgmEnabled) {
      this.stopBgm();
    }
  }

  public unlock() {
    this.ensureContext();
  }

  public startBgm(mode: 'title' | 'battle' = 'title') {
    if (!this.settings.bgmEnabled) return;
    if (this.bgmTimer !== null) return;

    const scaleTitle = [261.63, 329.63, 392.0, 493.88, 523.25, 392.0, 329.63, 293.66];
    const scaleBattle = [220.0, 261.63, 329.63, 392.0, 440.0, 392.0, 349.23, 293.66];

    this.bgmTimer = window.setInterval(() => {
      if (!this.settings.bgmEnabled || document.hidden) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const notes = mode === 'title' ? scaleTitle : scaleBattle;
      const freq = notes[this.bgmStep % notes.length];
      this.bgmStep += 1;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = mode === 'title' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      const vol = Math.max(0.01, this.settings.bgmVolume * 0.08);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    }, 440);
  }

  public stopBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public playSfx(
    kind:
      | 'select'
      | 'move'
      | 'melee'
      | 'cast'
      | 'cutin'
      | 'flash'
      | 'hit'
      | 'heal'
      | 'regen'
      | 'pair'
      | 'victory'
      | 'defeat'
  ) {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = Math.max(0.02, this.settings.sfxVolume * 0.22);

    const playTone = (
      freqStart: number,
      freqEnd: number,
      dur: number,
      type: OscillatorType = 'triangle',
      delay = 0,
      gainScale = 1
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + delay);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, freqEnd),
          now + delay + dur
        );
      }
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.exponentialRampToValueAtTime(vol * gainScale, now + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    switch (kind) {
      case 'select':
        playTone(620, 780, 0.08, 'sine', 0, 0.6);
        break;
      case 'move':
        playTone(320, 440, 0.07, 'triangle', 0, 0.5);
        break;
      case 'melee':
        playTone(420, 120, 0.14, 'sawtooth', 0, 0.85);
        playTone(220, 80, 0.12, 'square', 0.04, 0.5);
        break;
      case 'cast':
        playTone(523, 880, 0.22, 'sine', 0, 0.7);
        playTone(659, 1046, 0.24, 'triangle', 0.06, 0.6);
        break;
      case 'cutin':
        playTone(392, 587, 0.18, 'triangle', 0, 0.9);
        playTone(587, 880, 0.25, 'sine', 0.08, 0.9);
        playTone(784, 1174, 0.35, 'sine', 0.16, 0.8);
        break;
      case 'flash':
        playTone(880, 220, 0.55, 'sine', 0, 1.1);
        playTone(440, 110, 0.6, 'triangle', 0.03, 0.9);
        break;
      case 'hit':
        playTone(180, 65, 0.16, 'sawtooth', 0, 0.9);
        break;
      case 'heal':
        playTone(523, 659, 0.14, 'sine', 0, 0.7);
        playTone(659, 784, 0.16, 'sine', 0.08, 0.7);
        playTone(784, 1046, 0.22, 'sine', 0.16, 0.6);
        break;
      case 'regen':
        playTone(587, 880, 0.12, 'sine', 0, 0.45);
        break;
      case 'pair':
        playTone(440, 659, 0.15, 'triangle', 0, 0.7);
        playTone(659, 880, 0.2, 'sine', 0.07, 0.7);
        break;
      case 'victory':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) =>
          playTone(f, f, 0.25, 'triangle', idx * 0.11, 0.8)
        );
        break;
      case 'defeat':
        [392.0, 349.23, 311.13, 261.63].forEach((f, idx) =>
          playTone(f, f * 0.96, 0.28, 'sawtooth', idx * 0.14, 0.65)
        );
        break;
    }
  }
}

export const synthAudio = new SynthAudioEngine();
