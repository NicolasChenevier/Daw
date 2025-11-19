import React from 'react';
import { Track, Note } from '../types';
import { SCALE_NOTES, TOTAL_STEPS } from '../constants';

interface SequencerProps {
  track: Track;
  onToggleStep: (stepIndex: number, value: number | null) => void;
  currentStep: number;
}

export const Sequencer: React.FC<SequencerProps> = ({ track, onToggleStep, currentStep }) => {
  
  // --- DRUM SEQUENCER ---
  if (track.type === 'drum') {
    return (
      <div className="flex gap-1 pb-2 overflow-x-auto no-scrollbar">
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => {
          const isActive = track.pattern[i] === 1;
          const isCurrent = currentStep === i;
          
          return (
            <button
              key={i}
              onClick={() => onToggleStep(i, isActive ? 0 : 1)}
              className={`
                relative flex-shrink-0 w-8 h-12 rounded flex items-center justify-center border transition-all duration-75
                ${isActive 
                  ? 'bg-emerald-500 border-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.5)]' 
                  : 'bg-slate-800 border-slate-700 hover:border-slate-500'
                }
                ${isCurrent ? 'ring-2 ring-white/50 z-10' : ''}
              `}
            >
              <span className={`text-[10px] font-bold ${isActive ? 'text-emerald-900' : 'text-slate-600'}`}>
                {i + 1}
              </span>
              {/* Beat Marker every 4 steps */}
              {i % 4 === 0 && !isActive && (
                <div className="absolute inset-0 bg-white/5 pointer-events-none rounded"></div>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  // --- SYNTH PIANO ROLL ---
  return (
    <div className="overflow-x-auto no-scrollbar bg-slate-900/50 rounded-lg border border-slate-800">
      <div className="flex flex-col gap-[1px] min-w-fit p-1">
        {SCALE_NOTES.map((note: Note, noteIdx: number) => (
          <div key={note.name} className="flex gap-[1px]">
            {/* Note Label */}
            <div className="sticky left-0 z-10 w-8 h-8 bg-slate-900/90 flex items-center justify-end pr-2 text-[10px] font-mono text-slate-500 border-r border-slate-800 shadow-md">
              {note.name}
            </div>
            
            {/* Grid Cells */}
            {Array.from({ length: TOTAL_STEPS }).map((_, stepIdx) => {
              const isActive = track.pattern[stepIdx] === noteIdx;
              const isCurrent = currentStep === stepIdx;
              
              return (
                <div
                  key={stepIdx}
                  onClick={() => onToggleStep(stepIdx, isActive ? null : noteIdx)}
                  className={`
                    w-8 h-8 flex-shrink-0 cursor-pointer transition-colors duration-75 border-r border-b border-slate-800/30
                    ${isActive 
                      ? 'bg-blue-500 shadow-inner' 
                      : (stepIdx % 4 === 0 ? 'bg-slate-800/80' : 'bg-slate-800/40')
                    }
                    ${isCurrent ? 'bg-white/10' : ''}
                  `}
                >
                   {isActive && <div className="w-full h-full border-2 border-blue-400 opacity-50"></div>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};