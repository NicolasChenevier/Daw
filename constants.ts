import { Note, Track } from './types';

export const TOTAL_STEPS = 16;

export const SCALE_NOTES: Note[] = [
  { name: "C5", freq: 523.25 },
  { name: "Bb4", freq: 466.16 },
  { name: "G4", freq: 392.00 },
  { name: "Eb4", freq: 311.13 },
  { name: "C4", freq: 261.63 },
  { name: "Bb3", freq: 233.08 },
  { name: "G3", freq: 196.00 },
  { name: "C3", freq: 130.81 }
];

export const INITIAL_TRACKS: Track[] = [
  { 
    id: 0, 
    name: "Kick", 
    type: "drum", 
    color: "bg-rose-500", 
    icon: "🥁", 
    sample: "kick", 
    volume: 0.8, 
    muted: false, 
    solo: false, 
    pattern: [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0] 
  },
  { 
    id: 1, 
    name: "Snare", 
    type: "drum", 
    color: "bg-amber-500", 
    icon: "💥", 
    sample: "snare", 
    volume: 0.7, 
    muted: false, 
    solo: false, 
    pattern: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0] 
  },
  { 
    id: 2, 
    name: "HiHat", 
    type: "drum", 
    color: "bg-emerald-400", 
    icon: "🥢", 
    sample: "hat", 
    volume: 0.5, 
    muted: false, 
    solo: false, 
    pattern: [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1] 
  },
  { 
    id: 3, 
    name: "Bass", 
    type: "synth", 
    color: "bg-violet-500", 
    icon: "🎸", 
    wave: "sawtooth", 
    volume: 0.6, 
    muted: false, 
    solo: false, 
    pattern: [7,null,7,null, 4,null,7,null, 6,null,7,null, 5,null,6,null] 
  },
  { 
    id: 4, 
    name: "Lead", 
    type: "synth", 
    color: "bg-cyan-400", 
    icon: "🎹", 
    wave: "square", 
    volume: 0.4, 
    muted: false, 
    solo: false, 
    pattern: Array(16).fill(null) 
  }
];