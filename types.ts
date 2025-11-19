export type TrackType = 'drum' | 'synth';

export type DrumSampleType = 'kick' | 'snare' | 'hat' | 'clap';
export type SynthWaveType = 'sawtooth' | 'square' | 'triangle' | 'sine';

export interface Note {
  name: string;
  freq: number;
}

export interface Track {
  id: number;
  name: string;
  type: TrackType;
  color: string;
  icon: string;
  
  // Audio params
  volume: number;
  muted: boolean;
  solo: boolean;
  
  // Drum specific
  sample?: DrumSampleType;
  
  // Synth specific
  wave?: SynthWaveType;
  
  // Sequence data
  // For drums: 1 = trigger, 0 = silent
  // For synth: number = note index in scale, null = silent
  pattern: (number | null)[]; 
}

export interface AudioState {
  isPlaying: boolean;
  currentStep: number;
  bpm: number;
  masterVolume: number;
  reverbAmount: number;
  delayAmount: number;
}