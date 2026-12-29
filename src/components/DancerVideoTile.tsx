import React, { useRef, useEffect, useState } from 'react';
import { DancerClip, ZoomTarget } from '../types/visualizer';
import { RefreshCw, Film, AlertCircle, Video } from 'lucide-react';

export interface DancerVideoTileProps {
  tileIndex: number;
  clip?: DancerClip | null;
  allClips: DancerClip[];
  fitMode: 'fit' | 'fill';
  zoomState: ZoomTarget;
  onChangeClipNow: (tileIndex: number) => void;
  onSelectClipForTile?: (tileIndex: number, clipId: string) => void;
  onOpenVideoManager?: (tileIndex: number) => void;
}

export const DancerVideoTile: React.FC<DancerVideoTileProps> = ({
  tileIndex,
  clip,
  allClips,
  fitMode,
  zoomState,
  onChangeClipNow,
  onSelectClipForTile,
  onOpenVideoManager,
}) => {
  const isZoomed = zoomState !== 'none';
  const [showQuickPicker, setShowQuickPicker] = useState<boolean>(false);
  const [playbackError, setPlaybackError] = useState<boolean>(false);

  // Reset error when clip changes
  useEffect(() => {
    setPlaybackError(false);
  }, [clip?.id, clip?.url]);

  if (!clip) {
    return (
      <div className="relative flex-1 h-full max-w-[420px] mx-1 sm:mx-2 rounded-xl overflow-hidden border border-dashed border-cyan-500/30 shadow-2xl transition-all duration-300 flex flex-col items-center justify-center bg-black/40 p-4 text-center">
        <div className="p-3 rounded-full bg-cyan-500/10 text-cyan-400 mb-2 border border-cyan-500/20">
          <Film className="w-6 h-6" />
        </div>
        <div className="text-xs font-bold text-white mb-1">
          Tile {tileIndex + 1}
        </div>
        <p className="text-[10px] text-slate-400 max-w-[180px] mb-3">
          No dance video loaded. Upload your video or GIF loop.
        </p>
        <button
          onClick={() => onOpenVideoManager?.(tileIndex)}
          className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-all shadow cursor-pointer flex items-center gap-1.5"
        >
          <Film className="w-3.5 h-3.5" />
          <span>Upload Video</span>
        </button>
      </div>
    );
  }

  // Calculate transform for zoom
  let zoomTransform = 'scale(1) translateY(0%)';
  if (zoomState === 'upper') {
    zoomTransform = 'scale(2.0) translateY(20%)';
  } else if (zoomState === 'lower') {
    zoomTransform = 'scale(2.0) translateY(-25%)';
  }

  return (
    <div className="relative flex-1 h-full max-w-[420px] mx-1 sm:mx-2 rounded-xl overflow-hidden border border-white/10 shadow-lg group flex items-center justify-center bg-black/40 transform-gpu">
      {/* Tile Inner Container with Zoom */}
      <div
        className="w-full h-full relative overflow-hidden transition-transform duration-700 ease-out flex items-center justify-center will-change-transform transform-gpu"
        style={{ transform: zoomTransform }}
      >
        {playbackError ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-zinc-950/80 text-center gap-2">
            <Video className="w-8 h-8 text-cyan-400 opacity-60" />
            <span className="text-xs text-slate-300 font-semibold">{clip.name}</span>
            <span className="text-[10px] text-slate-400">Video source unavailable</span>
            <button
              onClick={() => onChangeClipNow(tileIndex)}
              className="mt-2 px-3 py-1 text-xs rounded-lg bg-cyan-600 text-white font-semibold hover:bg-cyan-500 transition-colors"
            >
              Switch Video
            </button>
          </div>
        ) : (
          <VideoTileRenderer
            clip={clip}
            fitMode={isZoomed ? 'fill' : fitMode}
            onError={() => setPlaybackError(true)}
          />
        )}
      </div>

      {/* Playback Error Banner if video fails */}
      {playbackError && (
        <div className="absolute top-10 left-3 right-3 p-2 rounded-lg bg-rose-950/80 border border-rose-500/40 text-[11px] text-rose-200 backdrop-blur-md flex items-center gap-1.5 z-20">
          <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span className="truncate">Playback error: click to switch video</span>
        </div>
      )}

      {/* Tile Top Header Overlay (Hover / Tap) */}
      <div className="absolute top-2 left-2 right-2 flex items-center justify-between opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200 z-20 pointer-events-auto">
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/75 border border-white/20 backdrop-blur-md text-[11px] font-semibold text-white">
          <span className="text-cyan-400 font-mono">T{tileIndex + 1}</span>
          <span className="truncate max-w-[120px]">{clip.name}</span>
          <span className="text-[9px] uppercase px-1 rounded bg-white/10 text-cyan-300 font-mono">
            {clip.type}
          </span>
        </div>

        {/* Quick Choose Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (onOpenVideoManager) {
              onOpenVideoManager(tileIndex);
            } else {
              setShowQuickPicker(prev => !prev);
            }
          }}
          title="Choose video for this tile"
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-600/90 hover:bg-cyan-500 text-white text-[11px] font-semibold shadow-lg backdrop-blur-md transition-colors"
        >
          <Film className="w-3 h-3" />
          <span>Choose</span>
        </button>
      </div>

      {/* Bottom Manual Cycle Button */}
      <div className="absolute bottom-2 right-2 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200 z-20 pointer-events-auto">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onChangeClipNow(tileIndex);
          }}
          title="Cycle to next clip"
          className="p-2 rounded-full bg-black/70 hover:bg-black/90 text-white border border-white/20 backdrop-blur-md shadow-lg transition-transform hover:scale-105"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick In-Tile Video Picker Dropdown */}
      {showQuickPicker && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-x-2 bottom-12 max-h-[60%] overflow-y-auto p-2 rounded-xl bg-zinc-950/95 border border-cyan-500/40 backdrop-blur-xl shadow-2xl z-30 flex flex-col gap-1"
        >
          <div className="flex items-center justify-between pb-1 mb-1 border-b border-white/10 text-[10px] uppercase font-bold text-slate-400">
            <span>Select video for Tile {tileIndex + 1}</span>
            <button
              onClick={() => setShowQuickPicker(false)}
              className="text-slate-400 hover:text-white"
            >
              ✕
            </button>
          </div>
          {allClips.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                onSelectClipForTile?.(tileIndex, c.id);
                setShowQuickPicker(false);
              }}
              className={`flex items-center justify-between p-1.5 rounded-lg text-left text-xs transition-colors ${
                c.id === clip.id
                  ? 'bg-cyan-500 text-black font-bold'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <span className="truncate pr-1">{c.name}</span>
              <span className="text-[9px] font-mono opacity-70 uppercase">{c.type}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface VideoTileRendererProps {
  clip: DancerClip;
  fitMode: 'fit' | 'fill';
  onError?: () => void;
}

const VideoTileRenderer: React.FC<VideoTileRendererProps> = ({
  clip,
  fitMode,
  onError,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch((err) => {
        console.warn('Autoplay prevented or failed for video clip:', clip.name, err);
      });
    }
  }, [clip.url]);

  const objectFitClass = fitMode === 'fill' ? 'object-cover' : 'object-contain';

  if (clip.url.endsWith('.gif') || clip.type === 'gif') {
    return (
      <img
        src={clip.url}
        alt={clip.name}
        onError={onError}
        className={`w-full h-full ${objectFitClass} select-none pointer-events-none transition-all duration-300`}
      />
    );
  }

  return (
    <video
      ref={videoRef}
      src={clip.url}
      loop
      muted
      playsInline
      autoPlay
      onError={onError}
      className={`w-full h-full ${objectFitClass} select-none pointer-events-none transition-all duration-300`}
    />
  );
};
