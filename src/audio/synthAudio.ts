import type { GameSettings } from '../game/types';
import {
  BGM_TRACKS,
  type BgmMode,
  type LegacyBgmMode,
  type SfxKind,
  getElementalSkillSfx,
  getSpeakerVoiceProfile,
  normalizeBgmMode,
} from './audioProfiles';

const ALL_BGM_MODES: ReadonlyArray<BgmMode> = [
  'title_prologue',
  'exploration',
  'juuban_school',
  'crown_arcade',
  'hikawa_temple',
  'alfea_magix',
  'red_fountain',
  'dark_tower',
  'battle',
  'rooftop_crisis',
  'tactical_boss',
];

interface TrackChannel {
  gain: GainNode;
  nextStepTime: number;
  stepIndex: number;
}

class SynthAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmBus: GainNode | null = null;
  private bgmDuckGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private echoInput: GainNode | null = null;
  private echoDelay: DelayNode | null = null;
  private echoFilter: BiquadFilterNode | null = null;
  private echoFeedback: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private trackChannels: Partial<Record<BgmMode, TrackChannel>> = {};
  private schedulerTimer: number | null = null;
  private currentMode: BgmMode = 'title_prologue';
  private isBgmRequested = false;
  private lastBlipAtMs = 0;
  private duckTimeout: number | null = null;
  private autoUnlockInstalled = false;

  private settings: GameSettings = {
    bgmEnabled: true,
    bgmVolume: 0.35,
    sfxEnabled: true,
    sfxVolume: 0.55,
    gridOpacity: 0.38,
    cameraZoomEnabled: true,
    dialogueSpeed: 'normal',
    enemySpeed: 1,
  };

  constructor() {
    this.installAutoUnlock();
  }

  /**
   * Automatically unlocks Web Audio on the very first touch, click, or keypress
   * so mobile Android/iOS browsers start playing seamlessly.
   */
  public installAutoUnlock() {
    if (this.autoUnlockInstalled || typeof window === 'undefined') return;
    this.autoUnlockInstalled = true;
    const handleGesture = () => {
      this.unlock();
      if (this.ctx && this.ctx.state === 'running') {
        window.removeEventListener('pointerdown', handleGesture);
        window.removeEventListener('touchstart', handleGesture);
        window.removeEventListener('keydown', handleGesture);
      }
    };
    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('touchstart', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
  }

  public isMuted(): boolean {
    return !this.settings.bgmEnabled && !this.settings.sfxEnabled;
  }

  public getCurrentMode(): BgmMode {
    return this.currentMode;
  }

  public playElementalSkillSfx(
    skill: { id?: string; iconKey?: string; name?: string; type?: string } | null | undefined,
    attackerTemplateId?: string
  ) {
    this.playSfx(getElementalSkillSfx(skill, attackerTemplateId));
  }

  private ensureGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Master compressor keeps layered chords & chimes silky without clipping
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      compressor.ratio.setValueAtTime(3.2, this.ctx.currentTime);
      compressor.attack.setValueAtTime(0.01, this.ctx.currentTime);
      compressor.release.setValueAtTime(0.2, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.92, this.ctx.currentTime);
      compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.bgmBus = this.ctx.createGain();
      this.bgmDuckGain = this.ctx.createGain();
      this.bgmBus.gain.setValueAtTime(this.computeBgmGain(), this.ctx.currentTime);
      this.bgmDuckGain.gain.setValueAtTime(1, this.ctx.currentTime);
      this.bgmBus.connect(this.bgmDuckGain);
      this.bgmDuckGain.connect(compressor);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.setValueAtTime(this.computeSfxGain(), this.ctx.currentTime);
      this.sfxBus.connect(compressor);

      // Light filtered echo bus for classic JRPG spatial warmth
      this.echoInput = this.ctx.createGain();
      this.echoDelay = this.ctx.createDelay(1.0);
      this.echoDelay.delayTime.setValueAtTime(0.28, this.ctx.currentTime);
      this.echoFilter = this.ctx.createBiquadFilter();
      this.echoFilter.type = 'lowpass';
      this.echoFilter.frequency.setValueAtTime(2100, this.ctx.currentTime);
      this.echoFeedback = this.ctx.createGain();
      this.echoFeedback.gain.setValueAtTime(0.32, this.ctx.currentTime);
      const echoWet = this.ctx.createGain();
      echoWet.gain.setValueAtTime(0.28, this.ctx.currentTime);

      this.echoInput.connect(this.echoDelay);
      this.echoDelay.connect(this.echoFilter);
      this.echoFilter.connect(this.echoFeedback);
      this.echoFeedback.connect(this.echoDelay);
      this.echoFilter.connect(echoWet);
      echoWet.connect(compressor);

      // Pre-built short white-noise buffer for subtle marimba/percussion/magic dust
      const len = Math.floor(this.ctx.sampleRate * 0.6);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;

      // One gain channel per scene track so we can smoothly crossfade without abrupt cuts
      ALL_BGM_MODES.forEach((mode) => {
        const gain = this.ctx!.createGain();
        gain.gain.setValueAtTime(0, this.ctx!.currentTime);
        gain.connect(this.bgmBus!);
        this.trackChannels[mode] = {
          gain,
          nextStepTime: this.ctx!.currentTime + 0.08,
          stepIndex: 0,
        };
      });
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private computeBgmGain(): number {
    if (!this.settings.bgmEnabled) return 0.0001;
    return Math.max(0.0001, Math.min(1, this.settings.bgmVolume) * 0.42);
  }

  private computeSfxGain(): number {
    if (!this.settings.sfxEnabled) return 0.0001;
    return Math.max(0.0001, Math.min(1, this.settings.sfxVolume) * 0.62);
  }

  public updateSettings(next: GameSettings) {
    this.settings = next;
    if (this.ctx && this.bgmBus && this.sfxBus) {
      const now = this.ctx.currentTime;
      this.bgmBus.gain.setTargetAtTime(this.computeBgmGain(), now, 0.06);
      this.sfxBus.gain.setTargetAtTime(this.computeSfxGain(), now, 0.04);
    }
    if (!next.bgmEnabled) {
      this.stopBgm(true);
    } else if (this.isBgmRequested && this.ctx && this.ctx.state === 'running') {
      this.applyCrossfade(this.currentMode, 0.45);
      this.ensureSchedulerRunning();
    }
  }

  public unlock() {
    const ctx = this.ensureGraph();
    if (ctx && this.isBgmRequested && this.settings.bgmEnabled) {
      this.applyCrossfade(this.currentMode, 0.7);
      this.ensureSchedulerRunning();
    }
  }

  private applyCrossfade(target: BgmMode, fadeSeconds = 0.85) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    ALL_BGM_MODES.forEach((mode) => {
      const ch = this.trackChannels[mode];
      if (!ch) return;
      const isTarget = this.settings.bgmEnabled && this.isBgmRequested && mode === target;
      ch.gain.gain.cancelScheduledValues(now);
      ch.gain.gain.setValueAtTime(Math.max(0.0001, ch.gain.gain.value), now);
      ch.gain.gain.linearRampToValueAtTime(isTarget ? 1.0 : 0.0001, now + fadeSeconds);
      if (isTarget && ch.nextStepTime < now) {
        ch.nextStepTime = now + 0.06;
      }
    });
  }

  private duckBgm(depth = 0.25, durationMs = 1350) {
    if (!this.ctx || !this.bgmDuckGain) return;
    const now = this.ctx.currentTime;
    this.bgmDuckGain.gain.cancelScheduledValues(now);
    this.bgmDuckGain.gain.setTargetAtTime(depth, now, 0.06);
    if (this.duckTimeout !== null) {
      window.clearTimeout(this.duckTimeout);
    }
    this.duckTimeout = window.setTimeout(() => {
      if (this.ctx && this.bgmDuckGain) {
        this.bgmDuckGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.35);
      }
      this.duckTimeout = null;
    }, durationMs);
  }

  private ensureSchedulerRunning() {
    if (this.schedulerTimer !== null) return;
    this.schedulerTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      if (!this.settings.bgmEnabled || !this.isBgmRequested || document.hidden) return;
      this.scheduleAhead();
    }, 65);
  }

  private scheduleAhead() {
    const ctx = this.ctx;
    if (!ctx) return;
    const lookAheadSec = 0.16;
    const now = ctx.currentTime;

    ALL_BGM_MODES.forEach((mode) => {
      const ch = this.trackChannels[mode];
      if (!ch) return;
      // Only synthesize notes for the active track or tracks still gently fading out
      if (mode !== this.currentMode && ch.gain.gain.value < 0.02) {
        ch.nextStepTime = now + 0.08;
        return;
      }
      const score = BGM_TRACKS[mode];
      const stepSec = score.stepMs / 1000;
      if (ch.nextStepTime < now - 0.1) {
        ch.nextStepTime = now + 0.05;
      }
      while (ch.nextStepTime < now + lookAheadSec) {
        this.scheduleTrackStep(mode, ch, ch.nextStepTime, stepSec);
        ch.stepIndex += 1;
        ch.nextStepTime += stepSec;
      }
    });
  }

  private scheduleTrackStep(
    mode: BgmMode,
    channel: TrackChannel,
    time: number,
    stepSec: number
  ) {
    const score = BGM_TRACKS[mode];
    const idx = channel.stepIndex;
    const mel = score.melody[idx % score.melody.length];
    const har = score.harmony[idx % score.harmony.length];
    const bas = score.bass[idx % score.bass.length];
    const pul = score.pulse[idx % score.pulse.length];

    if (mode === 'title_prologue') {
      // Sailor Moon celestial star harp + vibrant Winx 16-bit synth shimmer
      if (mel) {
        this.playMusicBoxNote(channel.gain, mel, time, 0.92, 0.16, 0.42);
        if (idx % 4 === 0) {
          this.playHeroicLeadNote(channel.gain, mel * 0.5, time, stepSec * 2.1, 0.055, 0.3);
        }
      }
      if (har) {
        this.playHarpPluck(channel.gain, har, time, 0.65, 0.088, 0.38);
      }
      if (bas) {
        this.playWarmPad(channel.gain, bas, time, stepSec * 7.6, 0.11);
      }
    } else if (mode === 'hikawa_temple') {
      // Mystical Japanese shrine: pentatonic flute + soft temple bells
      if (mel) {
        this.playFluteLeadNote(channel.gain, mel, time, stepSec * 2.2, 0.145, 0.4);
      }
      if (har) {
        this.playMusicBoxNote(channel.gain, har, time, stepSec * 2.6, 0.085, 0.48);
      }
      if (bas) {
        this.playWarmPad(channel.gain, bas, time, stepSec * 7.2, 0.095);
      }
      if (pul === 1) {
        this.playSoftShaker(channel.gain, time, 0.015);
      }
    } else if (mode === 'alfea_magix') {
      // Sparkling fairy school & magic plaza: crystal bells + bright harp arpeggios
      if (mel) {
        this.playMusicBoxNote(channel.gain, mel, time, stepSec * 2.2, 0.14, 0.44);
      }
      if (har) {
        this.playHarpPluck(channel.gain, har, time, stepSec * 1.7, 0.082, 0.36);
      }
      if (bas) {
        this.playWarmPad(channel.gain, bas, time, stepSec * 3.8, 0.09);
      }
      if (pul === 1) {
        this.playSoftShaker(channel.gain, time, 0.018);
      }
    } else if (mode === 'red_fountain') {
      // Heroic high-tech academy: energetic 16-bit brass/synth lead + driving bass
      if (mel) {
        this.playBrassHornNote(channel.gain, mel, time, stepSec * 1.85, 0.105, 0.24);
        this.playHeroicLeadNote(channel.gain, mel, time, stepSec * 1.65, 0.075, 0.26);
      }
      if (har) {
        this.playElectricPianoNote(channel.gain, har, time, stepSec * 0.9, 0.062, 0.2);
      }
      if (bas) {
        this.playBattleBass(channel.gain, bas, time, stepSec * 0.92, 0.145);
      }
      if (pul === 2) {
        this.playSoftKick(channel.gain, time, 0.145);
      } else if (pul === 1) {
        this.playSnareTick(channel.gain, time, 0.042);
      }
    } else if (mode === 'dark_tower') {
      // Dark Forest & Cloud Tower: gothic pipe organ + ominous low suspense bass
      if (mel) {
        this.playOrganLeadNote(channel.gain, mel, time, stepSec * 2.3, 0.125, 0.38);
      }
      if (har) {
        this.playStringEnsembleNote(channel.gain, har, time, stepSec * 1.6, 0.058, 0.28);
      }
      if (bas) {
        this.playWarmBass(channel.gain, bas, time, stepSec * 3.6, 0.145);
      }
      if (pul === 2) {
        this.playTimpaniHit(channel.gain, bas ?? 73.42, time, 0.14);
      } else if (pul === 1) {
        this.playSoftShaker(channel.gain, time, 0.02);
      }
    } else if (mode === 'exploration') {
      // Light, joyful morning electric-piano / marimba
      if (mel) {
        this.playMarimbaNote(channel.gain, mel, time, 0.34, 0.15, 0.24);
      }
      if (har) {
        this.playElectricPianoNote(channel.gain, har, time, 0.48, 0.075, 0.18);
      }
      if (bas) {
        this.playWarmBass(channel.gain, bas, time, stepSec * 3.2, 0.12);
      }
      if (pul === 1) {
        this.playSoftShaker(channel.gain, time, 0.025);
      }
    } else if (mode === 'juuban_school') {
      // Chamber orchestral school theme: breathy flute, harp arpeggios & warm strings
      if (mel) {
        this.playFluteLeadNote(channel.gain, mel, time, stepSec * 2.1, 0.14, 0.34);
      }
      if (har) {
        this.playHarpPluck(channel.gain, har, time, stepSec * 1.9, 0.072, 0.32);
      }
      if (bas) {
        this.playStringEnsembleNote(channel.gain, bas, time, stepSec * 3.7, 0.095, 0.24);
      }
      if (pul === 1) {
        this.playSoftShaker(channel.gain, time, 0.018);
      }
    } else if (mode === 'crown_arcade') {
      // Sleek neon-orchestral Crown & Secret Base: celesta lead, harp pulses & warm string pad
      if (mel) {
        this.playMusicBoxNote(channel.gain, mel, time, stepSec * 2.4, 0.14, 0.38);
      }
      if (har) {
        this.playElectricPianoNote(channel.gain, har, time, stepSec * 1.6, 0.068, 0.28);
      }
      if (bas) {
        this.playWarmBass(channel.gain, bas, time, stepSec * 1.4, 0.13);
      }
      if (idx % 16 === 0 && bas) {
        this.playStringEnsembleNote(channel.gain, bas * 2, time, stepSec * 7.2, 0.055, 0.28);
      }
      if (pul === 2) {
        this.playSoftKick(channel.gain, time, 0.11);
      } else if (pul === 1) {
        this.playSoftShaker(channel.gain, time, 0.022);
      }
    } else if (mode === 'rooftop_crisis') {
      // Dramatic orchestral confrontation: dark organ/brass lead, tense strings ostinato & timpani
      if (mel) {
        this.playOrganLeadNote(channel.gain, mel, time, stepSec * 2.0, 0.12, 0.32);
        if (idx % 8 === 0) {
          this.playBrassHornNote(channel.gain, mel * 0.5, time, stepSec * 3.2, 0.09, 0.22);
        }
      }
      if (har) {
        this.playStringEnsembleNote(channel.gain, har, time, stepSec * 1.05, 0.065, 0.2);
      }
      if (bas) {
        this.playBattleBass(channel.gain, bas, time, stepSec * 0.92, 0.155);
      }
      if (pul === 2) {
        this.playTimpaniHit(channel.gain, bas ?? 65.41, time, 0.17);
      } else if (pul === 1) {
        this.playSnareTick(channel.gain, time, 0.048);
      }
    } else if (mode === 'tactical_boss') {
      // Epic orchestral boss battle: soaring brass + lush strings + timpani & snare march
      if (mel) {
        this.playBrassHornNote(channel.gain, mel, time, stepSec * 2.1, 0.115, 0.28);
        this.playStringEnsembleNote(channel.gain, mel, time, stepSec * 1.9, 0.072, 0.3);
      }
      if (har) {
        this.playHarpPluck(channel.gain, har, time, stepSec * 1.3, 0.065, 0.24);
      }
      if (bas) {
        this.playBattleBass(channel.gain, bas, time, stepSec * 0.96, 0.165);
      }
      if (pul === 2) {
        this.playTimpaniHit(channel.gain, bas ?? 73.42, time, 0.18);
      } else if (pul === 1) {
        this.playSnareTick(channel.gain, time, 0.052);
      }
    } else {
      // Rhythmic heroic JRPG tactical battle
      if (mel) {
        this.playHeroicLeadNote(channel.gain, mel, time, stepSec * 1.9, 0.135, 0.26);
        if (idx % 4 === 0) {
          this.playStringEnsembleNote(channel.gain, mel, time, stepSec * 2.4, 0.055, 0.28);
        }
      }
      if (har) {
        this.playHarpPluck(channel.gain, har, time, stepSec * 1.4, 0.068, 0.2);
      }
      if (bas) {
        this.playBattleBass(channel.gain, bas, time, stepSec * 0.95, 0.16);
      }
      if (pul === 2) {
        this.playSoftKick(channel.gain, time, 0.16);
      } else if (pul === 1) {
        this.playSoftShaker(channel.gain, time, 0.036);
      }
    }
  }

  private connectWithEcho(node: AudioNode, dest: AudioNode, echoSend: number) {
    node.connect(dest);
    if (this.echoInput && echoSend > 0) {
      const send = this.ctx!.createGain();
      send.gain.setValueAtTime(echoSend, this.ctx!.currentTime);
      node.connect(send);
      send.connect(this.echoInput);
    }
  }

  private playMusicBoxNote(
    dest: AudioNode,
    freq: number,
    time: number,
    dur: number,
    peak: number,
    echoSend: number
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const chime = ctx.createOscillator();
    const gain = ctx.createGain();
    const chimeGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(freq * 2, time);

    chimeGain.gain.setValueAtTime(0.0001, time);
    chimeGain.gain.linearRampToValueAtTime(peak * 0.28, time + 0.008);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.45);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(gain);
    chime.connect(chimeGain);
    chimeGain.connect(gain);
    this.connectWithEcho(gain, dest, echoSend);

    osc.start(time);
    chime.start(time);
    osc.stop(time + dur + 0.03);
    chime.stop(time + dur * 0.5);
  }

  private playHarpPluck(
    dest: AudioNode,
    freq: number,
    time: number,
    dur: number,
    peak: number,
    echoSend: number
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3400, freq * 5), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), time + dur);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    this.connectWithEcho(gain, dest, echoSend);

    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  private playWarmPad(
    dest: AudioNode,
    freq: number,
    time: number,
    dur: number,
    peak: number
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.5, time); // airy fifth shimmer

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.35);
    gain.gain.setValueAtTime(peak * 0.85, time + Math.max(0.4, dur * 0.65));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc2.start(time);
    osc.stop(time + dur + 0.04);
    osc2.stop(time + dur + 0.04);
  }

  private playMarimbaNote(
    dest: AudioNode,
    freq: number,
    time: number,
    dur: number,
    peak: number,
    echoSend: number
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const oGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 4, time);

    oGain.gain.setValueAtTime(0.0001, time);
    oGain.gain.linearRampToValueAtTime(peak * 0.14, time + 0.004);
    oGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(gain);
    overtone.connect(oGain);
    oGain.connect(gain);
    this.connectWithEcho(gain, dest, echoSend);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + dur + 0.02);
    overtone.stop(time + 0.07);
  }

  private playElectricPianoNote(
    dest: AudioNode,
    freq: number,
    time: number,
    dur: number,
    peak: number,
    echoSend: number
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    this.connectWithEcho(gain, dest, echoSend);

    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playWarmBass(
    dest: AudioNode,
    freq: number,
    time: number,
    dur: number,
    peak: number
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playHeroicLeadNote(
    dest: AudioNode,
    freq: number,
    time: number,
    dur: number,
    peak: number,
    echoSend: number
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq * 1.003, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, time);
    filter.frequency.exponentialRampToValueAtTime(1100, time + dur);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.015);
    gain.gain.setValueAtTime(peak * 0.72, time + dur * 0.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    this.connectWithEcho(gain, dest, echoSend);

    osc.start(time);
    sub.start(time);
    osc.stop(time + dur + 0.03);
    sub.stop(time + dur + 0.03);
  }

  private playBattleBass(
    dest: AudioNode,
    freq: number,
    time: number,
    dur: number,
    peak: number
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, time);
    filter.frequency.exponentialRampToValueAtTime(190, time + dur);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playSoftKick(dest: AudioNode, time: number, peak: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, time);
    osc.frequency.exponentialRampToValueAtTime(46, time + 0.11);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(time);
    osc.stop(time + 0.16);
  }

  private playSoftShaker(dest: AudioNode, time: number, peak: number) {
    if (!this.noiseBuffer) return;
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(5200, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    src.start(time);
    src.stop(time + 0.065);
  }

  private playStringEnsembleNote(
    dest: AudioNode,
    freq: number,
    time: number,
    dur: number,
    peak: number,
    echoSend = 0.24
  ) {
    const ctx = this.ctx!;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq * 0.996, time);
    osc2.frequency.setValueAtTime(freq * 1.004, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2200, Math.max(520, freq * 3.2)), time);
    filter.frequency.linearRampToValueAtTime(Math.min(2800, Math.max(680, freq * 4.1)), time + dur * 0.35);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.6), time + dur);

    const attack = Math.min(0.14, dur * 0.26);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + attack);
    gain.gain.setValueAtTime(peak * 0.82, time + Math.max(attack, dur * 0.62));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    this.connectWithEcho(gain, dest, echoSend);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.04);
    osc2.stop(time + dur + 0.04);
  }

  private playBrassHornNote(
    dest: AudioNode,
    freq: number,
    time: number,
    dur: number,
    peak: number,
    echoSend = 0.26
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    sub.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    sub.frequency.setValueAtTime(freq * 1.0025, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3000, freq * 1.8), time);
    filter.frequency.linearRampToValueAtTime(Math.min(3200, freq * 4.5), time + Math.min(0.09, dur * 0.25));
    filter.frequency.exponentialRampToValueAtTime(Math.max(460, freq * 1.7), time + dur);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.042);
    gain.gain.setValueAtTime(peak * 0.78, time + dur * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    this.connectWithEcho(gain, dest, echoSend);

    osc.start(time);
    sub.start(time);
    osc.stop(time + dur + 0.04);
    sub.stop(time + dur + 0.04);
  }

  private playFluteLeadNote(
    dest: AudioNode,
    freq: number,
    time: number,
    dur: number,
    peak: number,
    echoSend = 0.34
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.2, time);
    lfoGain.gain.setValueAtTime(Math.min(6, freq * 0.008), time);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3600, freq * 4.2), time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.055);
    gain.gain.setValueAtTime(peak * 0.78, time + Math.max(0.08, dur * 0.65));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    this.connectWithEcho(gain, dest, echoSend);

    osc.start(time);
    lfo.start(time);
    osc.stop(time + dur + 0.03);
    lfo.stop(time + dur + 0.03);
  }

  private playOrganLeadNote(
    dest: AudioNode,
    freq: number,
    time: number,
    dur: number,
    peak: number,
    echoSend = 0.32
  ) {
    const ctx = this.ctx!;
    const fund = ctx.createOscillator();
    const fifth = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    fund.type = 'triangle';
    fifth.type = 'sawtooth';
    fund.frequency.setValueAtTime(freq, time);
    fifth.frequency.setValueAtTime(freq * 1.498, time);

    const fifthGain = ctx.createGain();
    fifthGain.gain.setValueAtTime(0.32, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2600, freq * 3.4), time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.02);
    gain.gain.setValueAtTime(peak * 0.8, time + dur * 0.5);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    fund.connect(filter);
    fifth.connect(fifthGain);
    fifthGain.connect(filter);
    filter.connect(gain);
    this.connectWithEcho(gain, dest, echoSend);

    fund.start(time);
    fifth.start(time);
    fund.stop(time + dur + 0.04);
    fifth.stop(time + dur + 0.04);
  }

  private playTimpaniHit(dest: AudioNode, bassFreq: number, time: number, peak: number) {
    const ctx = this.ctx!;
    const pitch = Math.max(58, Math.min(130, bassFreq));
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch * 1.45, time);
    osc.frequency.exponentialRampToValueAtTime(pitch, time + 0.14);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);

    osc.connect(gain);
    this.connectWithEcho(gain, dest, 0.18);

    osc.start(time);
    osc.stop(time + 0.36);
  }

  private playSnareTick(dest: AudioNode, time: number, peak: number) {
    if (!this.noiseBuffer) return;
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2100, time);
    filter.Q.setValueAtTime(1.1, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.085);

    src.connect(filter);
    filter.connect(gain);
    this.connectWithEcho(gain, dest, 0.12);

    src.start(time);
    src.stop(time + 0.095);
  }

  public setBgmMode(mode: LegacyBgmMode) {
    const normalized = normalizeBgmMode(mode);
    const changed = normalized !== this.currentMode || !this.isBgmRequested;
    this.currentMode = normalized;
    this.isBgmRequested = true;

    if (!this.settings.bgmEnabled) return;
    const ctx = this.ensureGraph();
    if (!ctx) return;
    if (changed) {
      this.applyCrossfade(normalized, 0.9);
    }
    this.ensureSchedulerRunning();
  }

  public startBgm(mode: LegacyBgmMode = 'title_prologue') {
    this.setBgmMode(mode);
  }

  public stopBgm(soft = true) {
    if (soft && this.ctx) {
      this.applyCrossfade(this.currentMode, 0.25);
      // Force all channels down immediately when muted
      const now = this.ctx.currentTime;
      ALL_BGM_MODES.forEach((mode) => {
        const ch = this.trackChannels[mode];
        if (!ch) return;
        ch.gain.gain.cancelScheduledValues(now);
        ch.gain.gain.setTargetAtTime(0.0001, now, 0.08);
      });
    }
    if (!soft && this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  public playVoiceBlip(speakerId?: string) {
    if (!this.settings.sfxEnabled) return;
    const nowMs = performance.now();
    const profile = getSpeakerVoiceProfile(speakerId);
    if (nowMs - this.lastBlipAtMs < profile.minIntervalMs) return;
    this.lastBlipAtMs = nowMs;

    const ctx = this.ensureGraph();
    if (!ctx || !this.sfxBus || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const jitter = (Math.random() * 2 - 1) * profile.pitchJitter;
    const freq = Math.max(120, profile.baseFreqHz + jitter);
    const vol = 0.095 * profile.gainScale;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = profile.waveType;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.04, now + 0.036);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(profile.pitchClass === 'low' ? 980 : 2200, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);

    osc.start(now);
    osc.stop(now + 0.056);
  }

  public playSfx(kind: SfxKind) {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.sfxBus) return;

    const bus = this.sfxBus;
    const now = ctx.currentTime;

    const playTone = (
      freqStart: number,
      freqEnd: number,
      dur: number,
      type: OscillatorType = 'triangle',
      delay = 0,
      gainScale = 1,
      echoSend = 0.08
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + delay);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(24, freqEnd),
          now + delay + dur
        );
      }
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(0.26 * gainScale, now + delay + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      osc.connect(gain);
      this.connectWithEcho(gain, bus, echoSend);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.025);
    };

    const playNoiseBurst = (
      dur: number,
      filterType: BiquadFilterType,
      freqStart: number,
      freqEnd: number,
      delay = 0,
      gainScale = 0.5,
      echoSend = 0.1
    ) => {
      if (!this.noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freqStart, now + delay);
      if (freqEnd !== freqStart) {
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(80, freqEnd),
          now + delay + dur
        );
      }
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(0.22 * gainScale, now + delay + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      src.connect(filter);
      filter.connect(gain);
      this.connectWithEcho(gain, bus, echoSend);
      src.start(now + delay);
      src.stop(now + delay + dur + 0.03);
    };

    switch (kind) {
      case 'select':
        playTone(720, 920, 0.075, 'sine', 0, 0.48, 0.12);
        break;
      case 'tile_blue':
        // Subtle crystalline tap on 2.5D blue movement cells
        playTone(987.77, 1318.51, 0.11, 'sine', 0, 0.42, 0.24);
        playTone(1479.98, 1479.98, 0.14, 'triangle', 0.02, 0.2, 0.26);
        break;
      case 'forecast_confirm':
        // Crisp tactical confirmation chime when opening Combat Forecast
        playTone(587.33, 587.33, 0.09, 'triangle', 0, 0.58, 0.16);
        playTone(880.0, 1046.5, 0.16, 'sine', 0.055, 0.62, 0.22);
        break;
      case 'move':
        playTone(340, 460, 0.075, 'triangle', 0, 0.4, 0.06);
        break;
      case 'melee':
        // Agile physical strike (0 MP)
        playNoiseBurst(0.11, 'bandpass', 1800, 420, 0, 0.72, 0.08);
        playTone(460, 115, 0.13, 'sawtooth', 0, 0.58, 0.06);
        playTone(210, 72, 0.12, 'triangle', 0.025, 0.64, 0.05);
        break;
      case 'cast':
        playTone(523.25, 880, 0.24, 'sine', 0, 0.6, 0.3);
        playTone(659.25, 1046.5, 0.26, 'triangle', 0.06, 0.5, 0.3);
        break;
      case 'moon_skill':
        // Sailor Moon: crystalline star chimes ascending with airy sparkle
        [1046.5, 1318.51, 1567.98, 2093.0, 1760.0].forEach((f, idx) => {
          playTone(f, f * 1.015, 0.34, 'sine', idx * 0.055, 0.52, 0.42);
        });
        playTone(523.25, 783.99, 0.42, 'triangle', 0, 0.28, 0.35);
        break;
      case 'stella_skill':
        // Stella: warm explosive solar shimmer
        playTone(261.63, 523.25, 0.22, 'sawtooth', 0, 0.36, 0.26);
        playTone(392.0, 783.99, 0.3, 'triangle', 0.03, 0.48, 0.32);
        playNoiseBurst(0.32, 'bandpass', 2400, 520, 0.06, 0.68, 0.28);
        [523.25, 659.25, 987.77].forEach((f, idx) => {
          playTone(f, f * 1.08, 0.38, 'triangle', 0.07 + idx * 0.03, 0.42, 0.35);
        });
        break;
      case 'mercury_skill':
        // Sailor Mercury: crystalline water bubble chimes + cool mist sweep
        playNoiseBurst(0.34, 'bandpass', 1200, 2600, 0, 0.42, 0.36);
        [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0].forEach((f, idx) => {
          playTone(f * 0.92, f * 1.08, 0.22, 'sine', idx * 0.048, 0.46, 0.44);
        });
        playTone(440.0, 659.25, 0.42, 'triangle', 0.05, 0.24, 0.36);
        break;
      case 'mercury_bubbles':
        // Crystalline rising soap bubbles pop cascade + misty shimmer
        playNoiseBurst(0.28, 'bandpass', 1600, 3200, 0, 0.28, 0.34);
        [523.25, 659.25, 880.0, 1046.5, 1318.51, 1567.98, 1975.53].forEach((f, idx) => {
          playTone(f * 0.78, f * 1.32, 0.14, 'sine', idx * 0.042, 0.38, 0.46);
        });
        break;
      case 'mercury_wave':
        // Surging glacial ocean wave sweep + crystalline harmonic crest
        playNoiseBurst(0.46, 'bandpass', 420, 2200, 0, 0.62, 0.3);
        playTone(220, 440, 0.34, 'sine', 0, 0.38, 0.28);
        playTone(440, 1174.66, 0.38, 'triangle', 0.08, 0.36, 0.34);
        [1046.5, 1396.91, 1760.0].forEach((f, idx) => {
          playTone(f, f * 1.05, 0.28, 'sine', 0.14 + idx * 0.05, 0.36, 0.46);
        });
        break;
      case 'jupiter_thunder':
        // Sailor Jupiter: roaring thunderclap + crackling emerald lightning arcs
        playNoiseBurst(0.42, 'bandpass', 3200, 380, 0, 0.78, 0.34);
        playTone(130.81, 52.0, 0.46, 'sawtooth', 0.03, 0.62, 0.26);
        [1567.98, 1975.53, 1318.51, 2349.32].forEach((f, idx) => {
          playTone(f, f * 0.72, 0.11, 'square', idx * 0.045, 0.22, 0.36);
        });
        playTone(587.33, 1174.66, 0.28, 'triangle', 0.09, 0.4, 0.38);
        break;
      case 'darcy_illusion':
        // Darcy / Trix: eerie descending illusion chord + violet shadow whoosh
        playNoiseBurst(0.44, 'bandpass', 1800, 320, 0, 0.56, 0.36);
        playTone(466.16, 233.08, 0.42, 'sawtooth', 0, 0.32, 0.38);
        playTone(622.25, 311.13, 0.46, 'triangle', 0.05, 0.38, 0.42);
        playTone(349.23, 196.0, 0.5, 'sine', 0.08, 0.44, 0.45);
        break;
      case 'tecna_skill':
        // Tecna: digital emerald laser arpeggio + hex shield resonance
        [523.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, idx) => {
          playTone(f, f * 1.01, 0.09, 'square', idx * 0.032, 0.22, 0.28);
        });
        playTone(1046.5, 420, 0.28, 'sawtooth', 0.08, 0.28, 0.24);
        playTone(1567.98, 1567.98, 0.26, 'sine', 0.14, 0.36, 0.38);
        break;
      case 'tecna_laser':
        // Precision emerald digital laser beam (100% accuracy lock-on chirp + sweep)
        playTone(1318.51, 1760.0, 0.07, 'square', 0, 0.24, 0.36);
        playTone(2093.0, 420.0, 0.24, 'sawtooth', 0.06, 0.38, 0.24);
        playTone(1567.98, 620.0, 0.22, 'triangle', 0.07, 0.32, 0.3);
        playNoiseBurst(0.11, 'highpass', 3600, 1800, 0.05, 0.24, 0.16);
        break;
      case 'tecna_pulse':
        // Electronic binary pulse + harmonic data storm resonance
        [440, 659.25, 880, 1318.51, 1174.66, 1760].forEach((f, idx) => {
          playTone(f, f * 1.02, 0.085, 'square', idx * 0.036, 0.24, 0.26);
        });
        playTone(329.63, 659.25, 0.32, 'sawtooth', 0.1, 0.28, 0.24);
        playTone(987.77, 1975.53, 0.28, 'sine', 0.16, 0.34, 0.4);
        playNoiseBurst(0.22, 'bandpass', 2800, 1200, 0.08, 0.36, 0.22);
        break;
      case 'drone_laser':
        // Zenith Drone: crisp high-tech crimson laser zap
        playTone(1680, 280, 0.19, 'sawtooth', 0, 0.44, 0.18);
        playTone(1120, 190, 0.17, 'square', 0.02, 0.24, 0.14);
        playNoiseBurst(0.1, 'highpass', 3200, 1400, 0, 0.32, 0.12);
        break;
      case 'robot_slash':
        // Heavy Guard Robot: metallic plasma claw slash
        playTone(320, 88, 0.24, 'sawtooth', 0, 0.62, 0.14);
        playTone(920, 240, 0.2, 'square', 0.03, 0.26, 0.22);
        playNoiseBurst(0.22, 'bandpass', 2200, 380, 0.01, 0.66, 0.16);
        break;
      case 'cutin_zenith':
        // Crisp crystalline cyber chime for Mercury / Tecna / Zenith Boss cut-ins
        playTone(523.25, 783.99, 0.18, 'triangle', 0, 0.54, 0.32);
        playTone(783.99, 1046.5, 0.24, 'sine', 0.06, 0.58, 0.38);
        playTone(1046.5, 1567.98, 0.32, 'sine', 0.12, 0.52, 0.44);
        playTone(659.25, 1318.51, 0.26, 'triangle', 0.1, 0.26, 0.34);
        break;
      case 'combo_chord':
        // Harmonized magic chord before combined team-up strike
        [523.25, 659.25, 783.99, 987.77, 1318.51].forEach((f, idx) => {
          playTone(f, f, 0.42, idx % 2 === 0 ? 'triangle' : 'sine', idx * 0.025, 0.44, 0.36);
        });
        break;
      case 'cutin':
        playTone(392, 587.33, 0.2, 'triangle', 0, 0.68, 0.28);
        playTone(587.33, 880, 0.26, 'sine', 0.08, 0.68, 0.34);
        playTone(783.99, 1174.66, 0.36, 'sine', 0.16, 0.62, 0.38);
        break;
      case 'flash':
        playTone(880, 220, 0.52, 'sine', 0, 0.72, 0.35);
        playTone(440, 110, 0.58, 'triangle', 0.03, 0.58, 0.26);
        break;
      case 'hit':
        // Heavy low impact
        playTone(175, 58, 0.17, 'sawtooth', 0, 0.68, 0.12);
        playNoiseBurst(0.11, 'lowpass', 950, 240, 0, 0.58, 0.08);
        break;
      case 'critical_hit':
        // Dramatic orchestral impact + metallic shimmer + low timpani boom
        playTone(146.83, 48, 0.34, 'sawtooth', 0, 0.78, 0.22);
        playNoiseBurst(0.28, 'highpass', 2600, 1200, 0, 0.62, 0.36);
        playTone(1046.5, 523.25, 0.28, 'triangle', 0.03, 0.52, 0.38);
        playTone(1567.98, 783.99, 0.32, 'sine', 0.06, 0.46, 0.42);
        break;
      case 'guard_shield':
        // Resonant crystalline barrier chime for defensive/shield skills
        playTone(392.0, 783.99, 0.26, 'sine', 0, 0.48, 0.36);
        playTone(587.33, 1174.66, 0.3, 'triangle', 0.04, 0.42, 0.4);
        playTone(1567.98, 1567.98, 0.34, 'sine', 0.08, 0.28, 0.46);
        break;
      case 'enemy_defeat':
        // Heavy impact followed by shimmering magical dissipation
        playTone(148, 48, 0.24, 'sawtooth', 0, 0.76, 0.18);
        playNoiseBurst(0.36, 'bandpass', 1400, 320, 0.08, 0.52, 0.32);
        playTone(880, 330, 0.38, 'sine', 0.1, 0.4, 0.4);
        playTone(1174.66, 523.25, 0.34, 'triangle', 0.16, 0.3, 0.42);
        break;
      case 'coin':
        // Crisp clinking coins (pickup or stall purchase)
        playTone(1318.51, 1318.51, 0.09, 'sine', 0, 0.52, 0.24);
        playTone(1760.0, 1760.0, 0.2, 'sine', 0.07, 0.58, 0.3);
        playTone(2637.02, 2637.02, 0.14, 'triangle', 0.085, 0.24, 0.28);
        break;
      case 'heal':
        // Short soothing melody restoring HP/MP
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          playTone(f, f * 1.01, 0.22, 'sine', idx * 0.065, 0.54, 0.36);
        });
        playTone(1318.51, 1318.51, 0.32, 'triangle', 0.24, 0.36, 0.42);
        break;
      case 'regen':
        playTone(587.33, 880, 0.16, 'sine', 0, 0.42, 0.28);
        playTone(880, 1174.66, 0.2, 'sine', 0.08, 0.34, 0.32);
        break;
      case 'pair':
        playTone(440, 659.25, 0.16, 'triangle', 0, 0.56, 0.25);
        playTone(659.25, 880, 0.22, 'sine', 0.07, 0.56, 0.3);
        break;
      case 'level_up':
        this.duckBgm(0.32, 1200);
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, idx) => {
          playTone(f, f, idx === 4 ? 0.42 : 0.14, idx % 2 === 0 ? 'triangle' : 'sine', idx * 0.075, 0.58, 0.36);
        });
        playTone(1567.98, 1567.98, 0.46, 'sine', 0.32, 0.44, 0.42);
        break;
      case 'chapter_banner': {
        this.duckBgm(0.28, 2200);
        // Acorde cristalino etéreo estilo Fire Emblem / anime clássico (Dó maior 9ª com brilho agudo)
        const bellChord: ReadonlyArray<[number, number, number, OscillatorType, number]> = [
          [261.63, 0.0, 1.5, 'sine', 0.24],
          [392.0, 0.06, 1.45, 'triangle', 0.22],
          [493.88, 0.14, 1.4, 'sine', 0.2],
          [587.33, 0.22, 1.35, 'sine', 0.2],
          [783.99, 0.32, 1.3, 'triangle', 0.18],
          [1046.5, 0.42, 1.35, 'sine', 0.22],
          [1318.51, 0.56, 1.25, 'sine', 0.16],
          [1567.98, 0.72, 1.2, 'sine', 0.12],
        ];
        bellChord.forEach(([freq, delay, dur, type, scale]) => {
          playTone(freq, freq, dur, type, delay, scale, 0.48);
        });
        break;
      }
      case 'school_bell': {
        this.duckBgm(0.35, 3400);
        // Sinal escolar japonês clássico (kin-kon-kan-kon: Mi4 → Sol#4 → Fá#4 → Si3)
        const chimeNotes: ReadonlyArray<[number, number, number]> = [
          [329.63, 0.0, 0.95], // E4
          [415.3, 0.56, 0.95], // G#4
          [369.99, 1.12, 0.95], // F#4
          [246.94, 1.68, 1.45], // B3
        ];
        chimeNotes.forEach(([freq, delay, dur]) => {
          playTone(freq, freq, dur, 'sine', delay, 0.42, 0.55);
          playTone(freq * 2, freq * 2, dur * 0.72, 'triangle', delay, 0.14, 0.36);
          playTone(freq * 3, freq * 3, dur * 0.45, 'sine', delay, 0.06, 0.2);
        });
        break;
      }
      case 'bento_cheer': {
        // Warm cozy courtyard harp & glockenspiel sparkle for Makoto's bento scene
        [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51].forEach((f, idx) => {
          playTone(f, f * 1.01, 0.28, idx % 2 === 0 ? 'sine' : 'triangle', idx * 0.055, 0.48, 0.38);
        });
        break;
      }
      case 'dark_portal': {
        // Ominous dimensional rift rumble + dissonant dark organ swell
        this.duckBgm(0.28, 1500);
        playNoiseBurst(0.6, 'bandpass', 620, 140, 0, 0.72, 0.38);
        playTone(110.0, 65.41, 0.82, 'sawtooth', 0, 0.48, 0.34);
        playTone(155.56, 130.81, 0.78, 'triangle', 0.08, 0.36, 0.4);
        playTone(233.08, 207.65, 0.72, 'sine', 0.14, 0.3, 0.44);
        break;
      }
      case 'transformation_fanfare': {
        // Soaring orchestral magical transformation arpeggio + brass-bell bloom
        this.duckBgm(0.32, 1800);
        [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98].forEach((f, idx) => {
          playTone(f, f * 1.01, 0.34, 'triangle', idx * 0.055, 0.46, 0.44);
          playTone(f * 0.5, f * 0.5, 0.38, 'sine', idx * 0.055, 0.24, 0.32);
        });
        playTone(1975.53, 1975.53, 0.62, 'sine', 0.38, 0.34, 0.48);
        break;
      }
      case 'arcade_chime': {
        // Crisp retro-neon arcade unlock melody for Salão Crown secret terminal
        [659.25, 880.0, 1174.66, 1318.51, 1760.0].forEach((f, idx) => {
          playTone(f, f, 0.12, 'square', idx * 0.06, 0.19, 0.28);
          playTone(f * 0.5, f * 0.5, 0.16, 'triangle', idx * 0.06, 0.26, 0.24);
        });
        break;
      }
      case 'terminal_scan': {
        // Holographic Base Secreta radar sweep + crystalline confirm triad
        playTone(440, 1760, 0.36, 'sine', 0, 0.32, 0.38);
        playNoiseBurst(0.28, 'bandpass', 1400, 3600, 0.04, 0.26, 0.3);
        [587.33, 880.0, 1318.51].forEach((f, idx) => {
          playTone(f, f, 0.26, 'triangle', 0.26 + idx * 0.06, 0.34, 0.4);
        });
        break;
      }
      case 'tactical_turn_ally': {
        // Noble brass horn + bright chime announcing Ally Turn
        this.duckBgm(0.55, 750);
        playTone(392.0, 392.0, 0.14, 'triangle', 0, 0.46, 0.28);
        playTone(587.33, 587.33, 0.18, 'triangle', 0.09, 0.52, 0.32);
        playTone(783.99, 783.99, 0.34, 'sine', 0.18, 0.54, 0.38);
        break;
      }
      case 'tactical_turn_enemy': {
        // Low ominous timpani + muted minor brass announcing Enemy Turn
        this.duckBgm(0.55, 800);
        playTone(130.81, 98.0, 0.3, 'sawtooth', 0, 0.42, 0.24);
        playTone(233.08, 196.0, 0.32, 'triangle', 0.08, 0.44, 0.28);
        break;
      }
      case 'victory': {
        this.duckBgm(0.18, 1700);
        const notes: Array<[number, number, number]> = [
          [523.25, 0.0, 0.14],
          [659.25, 0.11, 0.14],
          [783.99, 0.22, 0.14],
          [1046.5, 0.35, 0.52],
        ];
        notes.forEach(([f, delay, dur]) => {
          playTone(f, f, dur, 'triangle', delay, 0.62, 0.34);
          playTone(f * 0.5, f * 0.5, dur, 'sine', delay, 0.32, 0.2);
        });
        playTone(1318.51, 1318.51, 0.56, 'sine', 0.35, 0.45, 0.42);
        playTone(1567.98, 1567.98, 0.56, 'sine', 0.37, 0.36, 0.44);
        break;
      }
      case 'journal_page':
        // Soft paper rustle + crisp fairy chime when opening/turning Journal pages
        playNoiseBurst(0.11, 'bandpass', 2400, 1100, 0, 0.36, 0.14);
        playTone(698.46, 932.33, 0.09, 'sine', 0.025, 0.28, 0.22);
        break;
      case 'chest_open':
        // Classic 16-bit SNES treasure chest creak + sparkling golden reward arpeggio
        this.duckBgm(0.45, 950);
        playTone(220.0, 311.13, 0.14, 'triangle', 0, 0.36, 0.16);
        [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, idx) => {
          playTone(f, f, 0.2, idx % 2 === 0 ? 'triangle' : 'sine', 0.11 + idx * 0.055, 0.48, 0.38);
        });
        break;
      case 'monster_alert':
        // Classic crisp JRPG "!" enemy detection alert chime
        playTone(987.77, 1318.51, 0.085, 'square', 0, 0.28, 0.2);
        playTone(1567.98, 1760.0, 0.14, 'triangle', 0.07, 0.48, 0.24);
        break;
      case 'skill_fire_light':
        // Fogo / Luz: solar burst + fiery beam crackle + golden harmonic tail
        playNoiseBurst(0.32, 'bandpass', 2200, 480, 0.02, 0.68, 0.26);
        playTone(293.66, 659.25, 0.24, 'sawtooth', 0, 0.36, 0.24);
        [523.25, 783.99, 1046.5, 1318.51].forEach((f, idx) => {
          playTone(f, f * 1.06, 0.3, 'triangle', 0.04 + idx * 0.035, 0.42, 0.34);
        });
        break;
      case 'skill_water_ice':
        // Água / Gelo: sparkling ice crystals + cool wave sweep
        playNoiseBurst(0.38, 'bandpass', 900, 2800, 0, 0.48, 0.34);
        [659.25, 880.0, 1174.66, 1479.98, 1760.0, 2093.0].forEach((f, idx) => {
          playTone(f * 0.94, f * 1.06, 0.22, 'sine', idx * 0.042, 0.42, 0.44);
        });
        break;
      case 'skill_thunder_tech':
        // Trovão / Tecnologia: electric lightning bolt + crisp digital laser pulse
        playNoiseBurst(0.34, 'bandpass', 3400, 440, 0, 0.68, 0.3);
        playTone(1567.98, 420, 0.22, 'sawtooth', 0.02, 0.38, 0.24);
        [1318.51, 1760.0, 1174.66, 2093.0].forEach((f, idx) => {
          playTone(f, f * 0.85, 0.1, 'square', idx * 0.038, 0.24, 0.3);
        });
        playTone(130.81, 55.0, 0.34, 'sawtooth', 0.04, 0.46, 0.2);
        break;
      case 'skill_music_nature':
        // Música / Natureza: warm harmonic chord + airy petal breeze
        playNoiseBurst(0.32, 'bandpass', 1800, 3200, 0, 0.26, 0.38);
        [523.25, 659.25, 783.99, 987.77, 1318.51].forEach((f, idx) => {
          playTone(f, f * 1.01, 0.36, idx % 2 === 0 ? 'sine' : 'triangle', idx * 0.048, 0.42, 0.42);
        });
        break;
      case 'skill_shadow':
        // Sombras: deep resonant dark wave + ominous tritone shimmer
        playNoiseBurst(0.42, 'lowpass', 1200, 220, 0, 0.6, 0.32);
        playTone(146.83, 69.3, 0.44, 'sawtooth', 0, 0.52, 0.3);
        playTone(311.13, 185.0, 0.42, 'triangle', 0.05, 0.4, 0.38);
        playTone(233.08, 130.81, 0.48, 'sine', 0.08, 0.38, 0.42);
        break;
      case 'skill_physical':
        // Golpes Físicos: crisp sword/cane slash + punchy physical impact
        playNoiseBurst(0.12, 'bandpass', 2600, 520, 0, 0.74, 0.1);
        playTone(580, 140, 0.14, 'sawtooth', 0, 0.54, 0.08);
        playTone(190, 62, 0.16, 'triangle', 0.04, 0.7, 0.06);
        break;
      case 'defeat':
        this.duckBgm(0.2, 1600);
        [392.0, 349.23, 311.13, 261.63].forEach((f, idx) =>
          playTone(f, f * 0.96, 0.32, 'triangle', idx * 0.16, 0.56, 0.3)
        );
        break;
    }
  }
}

export const synthAudio = new SynthAudioEngine();
export const AudioManager = synthAudio;
