/**
 * 100% Procedural Web Audio API Relaxing Medieval-Nocturne Gramophone Synthesizer.
 * Generates warm antique harp/celesta arpeggios, soft sustained pad chords,
 * and gentle warm vinyl crackle with zero external audio files or 404s.
 */

export class AmbientGramophoneAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbInput: GainNode | null = null;
  private crackleSource: AudioBufferSourceNode | null = null;
  private stepTimer: number | null = null;
  private playing = false;
  private stepIndex = 0;

  // D Dorian / Aeolian medieval nocturne chord voicings (Hz)
  private readonly chords: readonly number[][] = [
    [146.83, 220.0, 261.63, 329.63, 440.0], // Dm9
    [116.54, 174.61, 220.0, 293.66, 349.23], // Bbmaj7
    [130.81, 196.0, 246.94, 293.66, 392.0], // C6/9
    [110.0, 164.81, 220.0, 261.63, 329.63], // Am7
  ];

  // Delicate music-box / gothic harp melody notes
  private readonly melodyPattern: readonly (number | null)[] = [
    587.33, null, 523.25, 440.0, 523.25, null, 659.25, null,
    587.33, null, 440.0, 349.23, 440.0, null, 523.25, null,
    493.88, null, 523.25, 587.33, 659.25, null, 587.33, null,
    523.25, 440.0, 392.0, null, 440.0, null, null, null,
  ];

  public isPlaying(): boolean {
    return this.playing;
  }

  public toggle(): boolean {
    if (this.playing) {
      this.mute();
    } else {
      this.play();
    }
    return this.playing;
  }

  public play(): void {
    if (this.playing) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.setupGraph(this.ctx);
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }

      this.playing = true;
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.32, now, 0.35);
      }

      this.startSequencer();
    } catch {
      this.playing = false;
    }
  }

  public mute(): void {
    this.playing = false;
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
  }

  private setupGraph(ctx: AudioContext): void {
    const master = ctx.createGain();
    master.gain.value = 0.0001;

    // Warm antique horn bandpass coloration + gentle low-pass warmth
    const hornWarmth = ctx.createBiquadFilter();
    hornWarmth.type = 'lowpass';
    hornWarmth.frequency.value = 2650;
    hornWarmth.Q.value = 0.65;

    const hornBody = ctx.createBiquadFilter();
    hornBody.type = 'peaking';
    hornBody.frequency.value = 820;
    hornBody.Q.value = 1.1;
    hornBody.gain.value = 2.8;

    master.connect(hornBody);
    hornBody.connect(hornWarmth);
    hornWarmth.connect(ctx.destination);
    this.masterGain = master;

    // Cathedral stone delay-reverb network (lightweight, lush, zero convolution files)
    const reverbIn = ctx.createGain();
    reverbIn.gain.value = 0.42;

    const delayL = ctx.createDelay(1.2);
    delayL.delayTime.value = 0.37;
    const delayR = ctx.createDelay(1.2);
    delayR.delayTime.value = 0.53;

    const fbL = ctx.createGain();
    fbL.gain.value = 0.38;
    const fbR = ctx.createGain();
    fbR.gain.value = 0.36;

    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 1450;

    reverbIn.connect(delayL);
    reverbIn.connect(delayR);
    delayL.connect(fbL);
    fbL.connect(damp);
    damp.connect(delayR);
    delayR.connect(fbR);
    fbR.connect(delayL);
    delayL.connect(master);
    delayR.connect(master);
    this.reverbInput = reverbIn;

    // Soft nostalgic vinyl record crackle bed
    const bufferLen = ctx.sampleRate * 3;
    const noiseBuf = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let seed = 2029;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < bufferLen; i++) {
      const r = rand();
      // Very subtle hiss + occasional gentle dust pop
      const pop = r > 0.9992 ? (rand() - 0.5) * 0.35 : 0;
      data[i] = (rand() - 0.5) * 0.012 + pop;
    }

    const crackle = ctx.createBufferSource();
    crackle.buffer = noiseBuf;
    crackle.loop = true;

    const crackleFilter = ctx.createBiquadFilter();
    crackleFilter.type = 'bandpass';
    crackleFilter.frequency.value = 1600;
    crackleFilter.Q.value = 0.7;

    const crackleGain = ctx.createGain();
    crackleGain.gain.value = 0.14;

    crackle.connect(crackleFilter);
    crackleFilter.connect(crackleGain);
    crackleGain.connect(master);
    crackle.start();
    this.crackleSource = crackle;
  }

  private startSequencer(): void {
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
    }
    this.triggerStep();
    this.stepTimer = window.setInterval(() => {
      if (this.playing) this.triggerStep();
    }, 520);
  }

  private triggerStep(): void {
    if (!this.ctx || !this.masterGain || !this.reverbInput) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.02;

    const step = this.stepIndex % 32;
    const chordIdx = Math.floor(step / 8) % this.chords.length;
    const chord = this.chords[chordIdx];

    // Warm sustained cathedral chord pad every bar (8 steps)
    if (step % 8 === 0) {
      for (let i = 0; i < 3; i++) {
        this.playWarmPadVoice(ctx, chord[i], now, 4.1, 0.055);
      }
    }

    // Gentle plucked medieval harp arpeggio note on alternating beats
    const arpIdx = step % chord.length;
    this.playHarpPluck(ctx, chord[arpIdx] * (step % 2 === 0 ? 1 : 2), now, 1.85, 0.085);

    // Delicate celesta melody note
    const melFreq = this.melodyPattern[step];
    if (melFreq !== null) {
      this.playCelestaVoice(ctx, melFreq, now, 2.2, 0.095);
    }

    this.stepIndex++;
  }

  private playWarmPadVoice(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number
  ): void {
    if (!this.masterGain || !this.reverbInput) return;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.75);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    env.connect(this.masterGain);
    env.connect(this.reverbInput);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  private playHarpPluck(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number
  ): void {
    if (!this.masterGain || !this.reverbInput) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(peakGain * 0.28, startTime);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.35);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(this.masterGain);
    env.connect(this.reverbInput);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.05);
    overtone.stop(startTime + 0.4);
  }

  private playCelestaVoice(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number
  ): void {
    if (!this.masterGain || !this.reverbInput) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    env.connect(this.masterGain);
    env.connect(this.reverbInput);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  public dispose(): void {
    this.mute();
    try {
      this.crackleSource?.stop();
      this.crackleSource?.disconnect();
    } catch {
      // Ignore already stopped source
    }
    this.crackleSource = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.reverbInput = null;
  }
}
