import React from 'react';
import { TrackInfo } from '../types';
import { Play, ListMusic } from 'lucide-react';

interface TrackSelectorProps {
  tracks: TrackInfo[];
  onSelect: (track: TrackInfo) => void;
  onCancel: () => void;
}

const TrackSelector: React.FC<TrackSelectorProps> = ({ tracks, onSelect, onCancel }) => {
  return (
    <div className="w-full bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-xl animate-fade-in mt-4">
      <div className="flex items-center gap-3 mb-6 border-b border-slate-700 pb-4">
        <div className="p-2 bg-purple-500/10 rounded-lg">
          <ListMusic className="w-6 h-6 text-purple-400" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-white">Multiple Songs Detected</h3>
          <p className="text-slate-400 text-sm">Please select a song to analyze:</p>
        </div>
      </div>

      <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
        {tracks.map((track, idx) => (
          <button
            key={idx}
            onClick={() => onSelect(track)}
            className="w-full flex items-center gap-4 p-3 rounded-lg hover:bg-slate-700/50 transition-all group border border-transparent hover:border-slate-600 text-left"
          >
            <div className="w-12 text-sm font-mono text-slate-500 group-hover:text-purple-400">
              {track.timestamp}
            </div>
            <div className="flex-1 font-medium text-slate-200 group-hover:text-white truncate">
              {track.title}
            </div>
            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
              <Play className="w-4 h-4 text-purple-400 fill-current" />
            </div>
          </button>
        ))}
      </div>

      <div className="mt-6 pt-4 border-t border-slate-700 flex justify-end">
        <button
          onClick={onCancel}
          className="text-sm text-slate-400 hover:text-white transition-colors"
        >
          Analyze entire video instead
        </button>
      </div>
    </div>
  );
};

export default TrackSelector;
