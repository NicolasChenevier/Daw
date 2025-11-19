import { Track, DrumSampleType, SynthWaveType } from '../types';
import { SCALE_NOTES } from '../constants';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private delayOutput: GainNode | null = null;
  
  // Visualizer
  private analyser: AnalyserNode | null = null;
  private dataArray: Uint8Array | null = null;
  
  // Scheduler vars
  private isPlaying: boolean = false;
  private currentStep: number = 0;
  private nextNoteTime: number = 0.0;
  private timerID: number | null = null;
  private readonly scheduleAheadTime: number = 0.1;
  private readonly lookahead: number = 25.0;
  
  // Callbacks
  private onStepCallback: ((step: number) => void) | null = null;
  
  // State reference (to avoid stale closures)
  private tracksRef: Track[] = [];

  public get context() {
    return this.ctx;
  }

  public async init() {
    if (this.ctx) return;
    
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AudioContext();
    
    // Master
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.8;
    
    // Visualizer Analyser
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 128; // 64 bins
    this.analyser.smoothingTimeConstant = 0.85;
    this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);

    // FX: Reverb
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this.createReverbBuffer();
    this.reverbGain = this.ctx.createGain();
    this.reverbGain.gain.value = 0.3;
    
    this.reverbNode.connect(this.reverbGain);
    this.reverbGain.connect(this.masterGain);
    
    // FX: Delay
    this.delayNode = this.ctx.createDelay();
    this.delayNode.delayTime.value = 0.375;
    this.delayFeedback = this.ctx.createGain();
    this.delayFeedback.gain.value = 0.4;
    this.delayOutput = this.ctx.createGain();
    this.delayOutput.gain.value = 0.2;
    
    this.delayNode.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);
    this.delayNode.connect(this.delayOutput);
    this.delayOutput.connect(this.masterGain);
    
    // Final Chain: Master -> Analyser -> Destination
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  public getAnalyserData(): Uint8Array | null {
    if (!this.analyser || !this.dataArray) return null;
    this.analyser.getByteFrequencyData(this.dataArray);
    return this.dataArray;
  }

  private createReverbBuffer(): AudioBuffer {
    if (!this.ctx) throw new Error("No Context");
    const len = this.ctx.sampleRate * 2.0;
    const buffer = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
        const channelData = buffer.getChannelData(c);
        for (let i = 0; i < len; i++) {
            // Noise with exponential decay
            channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
        }
    }
    return buffer;
  }

  public setTracks(tracks: Track[]) {
    this.tracksRef = tracks;
  }

  public updateParams(masterVol: number, reverbAmt: number, delayAmt: number) {
    if (this.masterGain) this.masterGain.gain.setTargetAtTime(masterVol, this.ctx!.currentTime, 0.1);
    if (this.reverbGain) this.reverbGain.gain.setTargetAtTime(reverbAmt, this.ctx!.currentTime, 0.1);
    if (this.delayOutput) this.delayOutput.gain.setTargetAtTime(delayAmt, this.ctx!.currentTime, 0.1);
  }

  public start(bpm: number, onStep: (step: number) => void) {
    if (this.isPlaying) return;
    if (!this.ctx) this.init();
    if (this.ctx?.state === 'suspended') this.ctx.resume();

    this.isPlaying = true;
    this.currentStep = 0;
    this.nextNoteTime = this.ctx!.currentTime + 0.05;
    this.onStepCallback = onStep;
    
    this.scheduler(bpm);
  }

  public stop() {
    this.isPlaying = false;
    if (this.timerID) {
      cancelAnimationFrame(this.timerID);
      this.timerID = null;
    }
  }

  private nextNote(bpm: number) {
    const secondsPerBeat = 60.0 / bpm;
    const secondsPerStep = secondsPerBeat / 4; // 16th notes
    this.nextNoteTime += secondsPerStep;
    this.currentStep++;
    if (this.currentStep === 16) this.currentStep = 0;
  }

  private scheduleNote(stepNumber: number, time: number) {
    if (this.onStepCallback) {
        // Schedule the visual update slightly before the audio to feel responsive
        // But requestAnimationFrame runs ASAP, so we might want to use the Web Audio clock for sync
        // For this app, we just call it. The React component handles the visual.
        this.onStepCallback(stepNumber);
    }

    const anySolo = this.tracksRef.some(t => t.solo);

    this.tracksRef.forEach(track => {
        if (track.muted) return;
        if (anySolo && !track.solo) return;

        if (track.type === 'drum') {
            if (track.pattern[stepNumber] === 1 && track.sample) {
                this.playDrum(track.sample, time, track.volume);
            }
        } else if (track.type === 'synth') {
            const noteIndex = track.pattern[stepNumber];
            if (noteIndex !== null && noteIndex !== undefined && typeof noteIndex === 'number' && track.wave) {
                this.playSynth(SCALE_NOTES[noteIndex].freq, track.wave, time, track.volume);
            }
        }
    });
  }

  private scheduler(bpm: number) {
    if (!this.ctx) return;
    
    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadTime) {
        this.scheduleNote(this.currentStep, this.nextNoteTime);
        this.nextNote(bpm);
    }
    if (this.isPlaying) {
        this.timerID = requestAnimationFrame(() => this.scheduler(bpm));
    }
  }

  // --- Synthesizers ---

  private playDrum(type: DrumSampleType, time: number, vol: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    gain.gain.value = vol;

    if (type === 'kick') {
        osc.frequency.setValueAtTime(150, time);
        osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);
        gain.gain.setValueAtTime(vol, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.5);
        osc.connect(gain);
        osc.start(time);
        osc.stop(time + 0.5);
    } else if (type === 'snare') {
        // Noise
        const bufferSize = this.ctx.sampleRate * 0.2; 
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'highpass';
        noiseFilter.frequency.value = 1000;
        noise.connect(noiseFilter);
        noiseFilter.connect(gain);
        gain.gain.setValueAtTime(vol, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.2);
        noise.start(time);
        
        // Body tone
        const osc2 = this.ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(250, time);
        const gain2 = this.ctx.createGain();
        gain2.gain.setValueAtTime(vol * 0.5, time);
        gain2.gain.exponentialRampToValueAtTime(0.01, time + 0.1);
        osc2.connect(gain2);
        gain2.connect(this.masterGain);
        if (this.reverbNode) gain2.connect(this.reverbNode);
        osc2.start(time);
        osc2.stop(time + 0.2);
    } else if (type === 'hat') {
        const bufferSize = this.ctx.sampleRate * 0.05;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 5000;
        noise.connect(filter);
        filter.connect(gain);
        gain.gain.setValueAtTime(vol * 0.6, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.05);
        noise.start(time);
    } else if (type === 'clap') {
         const bufferSize = this.ctx.sampleRate * 0.2;
         const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
         const data = buffer.getChannelData(0);
         for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1);
         
         const noise = this.ctx.createBufferSource();
         noise.buffer = buffer;
         const filter = this.ctx.createBiquadFilter();
         filter.type = 'bandpass';
         filter.frequency.value = 1500;
         filter.Q.value = 1;
         noise.connect(filter);
         filter.connect(gain);
         
         // Envelope for clap (multiple bursts)
         const t = time;
         gain.gain.setValueAtTime(0, t);
         gain.gain.linearRampToValueAtTime(vol, t + 0.01);
         gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
         
         noise.start(time);
    }

    gain.connect(this.masterGain);
  }

  private playSynth(freq: number, wave: SynthWaveType, time: number, vol: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = wave;
    osc.frequency.value = freq;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1000, time);
    filter.frequency.exponentialRampToValueAtTime(500, time + 0.2);

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.4);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    if (this.delayNode) gain.connect(this.delayNode);
    if (this.reverbNode) gain.connect(this.reverbNode);

    osc.start(time);
    osc.stop(time + 0.5);
  }
}

export const audioEngine = new AudioEngine();