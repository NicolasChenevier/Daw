import React, { useState } from 'react';
import { Track } from '../types';
import { Sequencer } from './Sequencer';
import { TOTAL_STEPS } from '../constants';

interface TrackCardProps {
  track: Track;
  currentStep: number;
  onUpdateTrack: (id: number, updates: Partial<Track>) => void;
  onTogglePattern: (id: number, step: number, value: number | null) => void;
}

export const TrackCard: React.FC<TrackCardProps> = ({ track, currentStep, onUpdateTrack, onTogglePattern }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-sm overflow-hidden mb-3 transition-all hover:border-slate-600">
      {/* Track Header */}
      <div className="flex justify-between items-center p-3 bg-slate-800 border-b border-slate-700/50">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl shadow-inner ${track.color.replace('bg-', 'bg-opacity-20 text-')}`}>
            <span className="filter drop-shadow-sm">{track.icon}</span>
          </div>
          <div>
            <div className="font-bold text-sm text-slate-200">{track.name}</div>
            <div className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">{track.type}</div>
          </div>
        </div>

        <div className="flex gap-2">
          <button 
            onClick={() => onUpdateTrack(track.id, { muted: !track.muted })}
            className={`w-8 h-8 rounded-md text-xs font-bold border transition-colors ${
              track.muted 
                ? 'bg-red-500/20 border-red-500 text-red-500' 
                : 'border-slate-600 text-slate-500 hover:text-slate-300 hover:border-slate-500'
            }`}
          >
            M
          </button>
          <button 
            onClick={() => onUpdateTrack(track.id, { solo: !track.solo })}
            className={`w-8 h-8 rounded-md text-xs font-bold border transition-colors ${
              track.solo 
                ? 'bg-amber-400/20 border-amber-400 text-amber-400' 
                : 'border-slate-600 text-slate-500 hover:text-slate-300 hover:border-slate-500'
            }`}
          >
            S
          </button>
        </div>
      </div>

      {/* Controls Row */}
      <div className="p-3 flex gap-3 items-center border-b border-slate-700/30 bg-slate-800/50">
        <span className="text-[10px] font-bold text-slate-500 uppercase w-6">Vol</span>
        <input 
          type="range" 
          className="flex-1 h-1 bg-slate-600 rounded-lg appearance-none cursor-pointer"
          min="0" max="1" step="0.05" 
          value={track.volume}
          onChange={(e) => onUpdateTrack(track.id, { volume: parseFloat(e.target.value) })}
        />
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className={`px-3 py-1 text-[10px] font-bold rounded-full border transition-all ${
            isExpanded 
              ? 'bg-blue-500 text-white border-blue-400' 
              : 'bg-slate-700/50 text-blue-400 border-blue-500/30 hover:bg-blue-500/10'
          }`}
        >
          {isExpanded ? 'CLOSE' : 'EDIT'}
        </button>
      </div>

      {/* Mini Preview (Always Visible) */}
      {!isExpanded && (
        <div className="h-6 flex gap-[1px] px-3 py-1.5 bg-slate-900/30 cursor-pointer" onClick={() => setIsExpanded(true)}>
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => {
            const hasNote = track.pattern[i] !== null && (track.pattern[i] as number) !== 0;
            const isCurrent = currentStep === i;
            return (
              <div 
                key={i} 
                className={`flex-1 rounded-[1px] transition-colors duration-75 ${
                  isCurrent ? 'bg-white' : (hasNote ? (track.type === 'drum' ? 'bg-emerald-500' : 'bg-blue-500') : (i % 4 === 0 ? 'bg-slate-700' : 'bg-slate-800'))
                }`}
              />
            );
          })}
        </div>
      )}
      
      {/* Expanded Sequencer */}
      {isExpanded && (
        <div className="p-3 bg-slate-900/80 shadow-inner border-t border-slate-900">
          <Sequencer 
            track={track} 
            currentStep={currentStep}
            onToggleStep={(step, val) => onTogglePattern(track.id, step, val)} 
          />
        </div>
      )}
    </div>
  );
};