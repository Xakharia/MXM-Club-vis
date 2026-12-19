import React from 'react';
import { AIDancerProfile, DanceGenre } from '../types/visualizer';
import { ThumbsUp, Sparkles, Music, Bookmark } from 'lucide-react';

interface AIDancerHUDProps {
  profile: AIDancerProfile;
  detectedGenre: string;
  activeMove?: string;
  isLiked: boolean;
  onToggleLike: () => void;
  onOpenFavorites: () => void;
  visible: boolean;
}

export const AIDancerHUD: React.FC<AIDancerHUDProps> = ({
  profile,
  detectedGenre,
  activeMove,
  isLiked,
  onToggleLike,
  onOpenFavorites,
  visible,
}) => {
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`fixed top-18 left-4 z-30 transition-all duration-300 ${
        visible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 -translate-y-2 pointer-events-none'
      }`}
    >
      <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-black/70 border border-white/15 backdrop-blur-md shadow-2xl">
        {/* Thumbs Up Button */}
        <button
          onClick={onToggleLike}
          title={isLiked ? 'Liked! In favorites' : 'Like this AI Dancer'}
          className={`p-2 rounded-lg transition-all transform active:scale-90 ${
            isLiked
              ? 'bg-pink-500 text-white shadow-[0_0_15px_rgba(236,72,153,0.5)] scale-105'
              : 'bg-white/10 text-slate-300 hover:text-pink-400 hover:bg-white/20'
          }`}
        >
          <ThumbsUp className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
        </button>

        {/* Dancer info */}
        <div className="flex flex-col min-w-0 pr-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-white tracking-wide truncate max-w-[140px] sm:max-w-[200px]">
              {profile.name}
            </span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/40 uppercase">
              {detectedGenre}
            </span>
          </div>

          <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
            <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
            <span className="truncate max-w-[150px] font-medium text-slate-300">
              {activeMove || profile.activeMove || 'Grooving'}
            </span>
          </div>
        </div>

        {/* Favorites list trigger */}
        <button
          onClick={onOpenFavorites}
          title="Open AI Dancers & Favorites"
          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
        >
          <Bookmark className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
