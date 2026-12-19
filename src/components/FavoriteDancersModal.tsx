import React from 'react';
import { AIDancerProfile, DanceGenre } from '../types/visualizer';
import { X, ThumbsUp, Trash2, Play, Sparkles, Music } from 'lucide-react';

interface FavoriteDancersModalProps {
  isOpen: boolean;
  onClose: () => void;
  favorites: AIDancerProfile[];
  currentProfile: AIDancerProfile;
  currentGenre: DanceGenre;
  onSelectGenre: (genre: DanceGenre) => void;
  onLoadDancer: (profile: AIDancerProfile) => void;
  onRemoveFavorite: (id: string) => void;
}

export const FavoriteDancersModal: React.FC<FavoriteDancersModalProps> = ({
  isOpen,
  onClose,
  favorites,
  currentProfile,
  currentGenre,
  onSelectGenre,
  onLoadDancer,
  onRemoveFavorite,
}) => {
  if (!isOpen) return null;

  const genres: { id: DanceGenre; label: string; desc: string }[] = [
    { id: 'auto', label: 'Auto (AI Music Analysis)', desc: 'Detects tempo and frequency balance in real-time' },
    { id: 'electronic', label: 'Electronic / Techno', desc: 'Fast shuffle footwork, rave arm pumps, 4/4 head nods' },
    { id: 'hiphop', label: 'Hip-Hop / Urban', desc: 'Half-time heavy bounce, shoulder rolls, b-boy swag dip' },
    { id: 'rock', label: 'Rock / Alternative', desc: 'Dynamic headbanging, air guitar solo riff, wide stance' },
  ];

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="w-full max-w-xl p-6 rounded-2xl bg-zinc-950 border border-white/15 shadow-2xl flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-pink-500/10 text-pink-400">
              <ThumbsUp className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-wide">AI Dancers & Favorites</h3>
              <p className="text-xs text-slate-400">Choreography state machine & saved dancer profiles</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex flex-col gap-4 my-4 overflow-y-auto pr-1">
          {/* 1. Dance Genre AI Override */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 mb-2.5">
              <Music className="w-4 h-4 text-cyan-400" />
              Music Genre Adaptation
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {genres.map((g) => {
                const isSelected = currentGenre === g.id;
                return (
                  <button
                    key={g.id}
                    onClick={() => onSelectGenre(g.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-cyan-950/30 border-cyan-500/60 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                        : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/15'
                    }`}
                  >
                    <span className="text-xs font-bold text-white block">{g.label}</span>
                    <span className="text-[10px] text-slate-400 leading-tight block mt-0.5">{g.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Liked / Favorite AI Dancers */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <ThumbsUp className="w-4 h-4 text-pink-400 fill-current" />
                Favorite AI Dancers ({favorites.length})
              </span>
              <span className="text-[11px] text-slate-400">Click 👍 on dancer HUD to add</span>
            </div>

            {favorites.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                No favorite AI dancers saved yet. Tap the <ThumbsUp className="w-3.5 h-3.5 inline mx-1 text-pink-400 fill-current" /> icon while watching the dancer to save your favorite styles!
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {favorites.map((d) => {
                  const isCurrent = currentProfile.id === d.id;
                  return (
                    <div
                      key={d.id}
                      className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                        isCurrent
                          ? 'bg-pink-950/20 border-pink-500/50'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {/* Color Swatch Dot */}
                        <div
                          className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                          style={{ backgroundColor: d.colorScheme[0] }}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">{d.name}</span>
                            {isCurrent && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-300 border border-pink-500/40">
                                ACTIVE
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                            <span className="capitalize">{d.genre} Style</span>
                            <span aria-hidden="true">·</span>
                            <span>Speed {d.bounceSpeed.toFixed(1)}x</span>
                            <span aria-hidden="true">·</span>
                            <span>Energy {d.energyBias.toFixed(1)}x</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            onLoadDancer(d);
                            onClose();
                          }}
                          className="flex items-center gap-1.5 py-1.5 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-semibold transition-colors"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          Load
                        </button>
                        <button
                          onClick={() => onRemoveFavorite(d.id)}
                          title="Remove favorite"
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-white/5 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-white/10 flex justify-end">
          <button
            onClick={onClose}
            className="py-2 px-5 rounded-xl bg-white text-black font-semibold text-xs hover:bg-cyan-300 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
