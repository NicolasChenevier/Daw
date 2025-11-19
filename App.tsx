import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Header } from './components/Header';
import { TrackCard } from './components/TrackCard';
import { INITIAL_TRACKS } from './constants';
import { Track, AudioState } from './types';
import { audioEngine } from './services/audioEngine';

const App: React.FC = () => {
  const [tracks, setTracks] = useState<Track[]>(INITIAL_TRACKS);
  const [audioStarted, setAudioStarted] = useState(false);
  
  const [audioState, setAudioState] = useState<AudioState>({
    isPlaying: false,
    currentStep: -1, // -1 means stopped/reset
    bpm: 120,
    masterVolume: 0.8,
    reverbAmount: 0.3,
    delayAmount: 0.2
  });

  // Use a Ref to track current step to avoid excessive re-renders if not needed,
  // but here we want to drive UI, so state is fine.
  // Optimization: If performance issues arise, step indicators can be extracted to context or refs.
  // For < 30 tracks, React 18 is fast enough.

  // Sync tracks with Audio Engine ref
  useEffect(() => {
    audioEngine.setTracks(tracks);
  }, [tracks]);

  // Initialize Audio on first user interaction
  const initAudio = async () => {
    await audioEngine.init();
    setAudioStarted(true);
  };

  const togglePlay = () => {
    if (audioState.isPlaying) {
      audioEngine.stop();
      setAudioState(prev => ({ ...prev, isPlaying: false, currentStep: -1 }));
    } else {
      // Start Scheduler
      audioEngine.start(audioState.bpm, (step) => {
        // This callback runs often (every 16th note)
        // We use functional update to avoid dependency on stale state
        setAudioState(prev => ({ ...prev, currentStep: step }));
      });
      setAudioState(prev => ({ ...prev, isPlaying: true }));
    }
  };

  const updateGlobalParams = (key: keyof AudioState, value: number) => {
    setAudioState(prev => {
      const newState = { ...prev, [key]: value };
      // Push to audio engine immediately
      audioEngine.updateParams(newState.masterVolume, newState.reverbAmount, newState.delayAmount);
      return newState;
    });
  };

  const handleBpmChange = (bpm: number) => {
    const safeBpm = Math.max(40, Math.min(240, bpm));
    setAudioState(prev => ({ ...prev, bpm: safeBpm }));
    if (audioState.isPlaying) {
      // Restart to apply new BPM timing (simple approach)
      // Ideally, scheduler handles dynamic BPM, but for now restart is safer to prevent drift in simple implementation
      audioEngine.stop();
      audioEngine.start(safeBpm, (step) => setAudioState(prev => ({ ...prev, currentStep: step })));
    }
  };

  const updateTrack = useCallback((id: number, updates: Partial<Track>) => {
    setTracks(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  }, []);

  const togglePattern = useCallback((id: number, step: number, value: number | null) => {
    setTracks(prev => prev.map(t => {
      if (t.id === id) {
        const newPattern = [...t.pattern];
        newPattern[step] = value;
        return { ...t, pattern: newPattern };
      }
      return t;
    }));
  }, []);

  if (!audioStarted) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-900 text-white p-6">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-900/20 to-slate-900"></div>
        <div className="relative z-10 text-center space-y-8">
          <h1 className="text-5xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400 drop-shadow-lg">
            Pocket DAW
          </h1>
          <p className="text-slate-400 text-lg max-w-md mx-auto">
            Your mobile studio awaits. Headphones recommended for best experience.
          </p>
          <button 
            onClick={initAudio}
            className="group relative px-8 py-4 bg-blue-600 rounded-full font-bold text-xl shadow-xl transition-all hover:scale-105 active:scale-95 hover:shadow-blue-500/25 overflow-hidden"
          >
            <span className="relative z-10 flex items-center gap-3">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
              START ENGINE
            </span>
            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-200 overflow-hidden font-sans">
      <Header 
        audioState={audioState} 
        setBpm={handleBpmChange} 
        togglePlay={togglePlay}
        updateGlobalParams={updateGlobalParams}
      />
      
      <main className="flex-1 overflow-y-auto p-3 pb-32 scroll-smooth">
        <div className="max-w-3xl mx-auto space-y-1">
          {tracks.map(track => (
            <TrackCard 
              key={track.id} 
              track={track} 
              currentStep={audioState.currentStep}
              onUpdateTrack={updateTrack}
              onTogglePattern={togglePattern}
            />
          ))}
          
          <div className="h-12 flex items-center justify-center mt-8 text-slate-700 text-sm font-medium">
            <span className="px-3 py-1 border border-slate-800 rounded-full bg-slate-900">
              End of rack
            </span>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;