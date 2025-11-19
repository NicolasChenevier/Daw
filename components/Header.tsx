import React, { useEffect, useRef } from 'react';
import { AudioState } from '../types';
import { audioEngine } from '../services/audioEngine';

interface HeaderProps {
  audioState: AudioState;
  setBpm: (bpm: number) => void;
  togglePlay: () => void;
  updateGlobalParams: (key: keyof AudioState, value: number) => void;
}

export const Header: React.FC<HeaderProps> = ({ audioState, setBpm, togglePlay, updateGlobalParams }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let animationId: number;

    const render = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        // If audio engine isn't init or playing, we might get null data
        const data = audioEngine.getAnalyserData();

        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          
          // If we have data, draw frequency bars
          if (data) {
            // We can skip every nth bin if we want less bars, or just draw them all.
            // With fftSize 128, we have 64 bins. width is 80px. 
            const barWidth = Math.max(2, (canvas.width / data.length)); 
            
            for (let i = 0; i < data.length; i++) {
              const value = data[i];
              const percent = value / 255;
              const barHeight = percent * canvas.height;
              
              // Dynamic coloring: Blue/Cyan/Emerald gradient feel
              ctx.fillStyle = `rgba(${50 + (percent * 50)}, ${150 + (percent * 100)}, 255, ${0.4 + (percent * 0.6)})`;
              
              const x = i * barWidth;
              const y = canvas.height - barHeight;
              
              ctx.fillRect(x, y, barWidth - 1, barHeight);
            }
          } else {
            // Idle visualizer (just a flat line or nothing)
            ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
            ctx.fillRect(0, canvas.height - 2, canvas.width, 2);
          }
        }
      }
      animationId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animationId);
  }, []);

  return (
    <header className="flex-none bg-slate-900 border-b border-slate-800 p-4 z-20 shadow-lg">
      <div className="flex justify-between items-center mb-4">
        <div className="font-black text-xl text-blue-400 tracking-wider whitespace-nowrap">
          POCKET<span className="text-white">DAW</span>
        </div>
        
        {/* Visualizer Canvas */}
        <div className="flex-1 mx-4 h-8 flex justify-center">
           <canvas 
             ref={canvasRef} 
             width={100} 
             height={32} 
             className="rounded bg-slate-950/50 w-full max-w-[160px] h-full"
           />
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={togglePlay}
            className={`w-12 h-10 rounded-lg flex items-center justify-center transition-all active:scale-95 flex-shrink-0 ${
              audioState.isPlaying ? 'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]' : 'bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
            }`}
          >
            {audioState.isPlaying ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <rect x="6" y="4" width="4" height="16"></rect>
                <rect x="14" y="4" width="4" height="16"></rect>
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-white ml-1">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
            )}
          </button>
          
          <div className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-center w-[70px] hidden sm:block">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">BPM</span>
            <input 
              type="number" 
              value={audioState.bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="bg-transparent text-white font-mono text-lg w-full text-center focus:outline-none" 
              min="40" 
              max="240"
            />
          </div>
        </div>
      </div>
      
      {/* Mobile BPM (only shown on tiny screens if hidden above) - Actually let's just show global mix controls */}
      
      {/* Global Mix Controls */}
      <div className="grid grid-cols-3 gap-4 text-xs p-2 bg-slate-800/50 rounded-xl border border-slate-800">
        <div className="flex flex-col gap-2">
          <label className="text-slate-400 font-medium flex justify-between">
            Master <span className="text-white">{Math.round(audioState.masterVolume * 100)}%</span>
          </label>
          <input 
            type="range" 
            min="0" max="1" step="0.05" 
            value={audioState.masterVolume}
            onChange={(e) => updateGlobalParams('masterVolume', parseFloat(e.target.value))}
            className="accent-blue-500"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-slate-400 font-medium flex justify-between">
            Reverb <span className="text-white">{Math.round(audioState.reverbAmount * 100)}%</span>
          </label>
          <input 
            type="range" 
            min="0" max="1" step="0.05" 
            value={audioState.reverbAmount}
            onChange={(e) => updateGlobalParams('reverbAmount', parseFloat(e.target.value))}
            className="accent-purple-500"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-slate-400 font-medium flex justify-between">
            Delay <span className="text-white">{Math.round(audioState.delayAmount * 100)}%</span>
          </label>
          <input 
            type="range" 
            min="0" max="0.8" step="0.05" 
            value={audioState.delayAmount}
            onChange={(e) => updateGlobalParams('delayAmount', parseFloat(e.target.value))}
            className="accent-pink-500"
          />
        </div>
      </div>
    </header>
  );
};