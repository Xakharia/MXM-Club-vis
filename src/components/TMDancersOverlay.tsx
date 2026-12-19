import React, { useState, useEffect, useRef } from 'react';
import { DancerClip, MusicFeatures, TMDancersConfig, ZoomTarget } from '../types/visualizer';
import { DancerVideoTile } from './DancerVideoTile';

interface TMDancersOverlayProps {
  config: TMDancersConfig;
  clips: DancerClip[];
  features: MusicFeatures;
  trackId: string;
  offsetX?: number; // -50 to 50 (% of viewport width)
  offsetY?: number; // -50 to 50 (% of viewport height)
  onSelectClipForTile?: (tileIndex: number, clipId: string) => void;
  onOpenVideoManager?: (tileIndex?: number) => void;
}

export const TMDancersOverlay: React.FC<TMDancersOverlayProps> = ({
  config,
  clips,
  features,
  trackId,
  offsetX = 0,
  offsetY = 0,
  onSelectClipForTile,
  onOpenVideoManager,
}) => {
  // Filter clips to those enabled in rotation, or fallback to all clips
  const enabledClips = clips.filter(c => c.enabled !== false);
  const pool = enabledClips.length > 0 ? enabledClips : clips;

  // Active clip IDs for each tile
  const [activeClipIndices, setActiveClipIndices] = useState<number[]>([0, 1, 2]);
  const [zoomStates, setZoomStates] = useState<ZoomTarget[]>(['none', 'none', 'none']);

  // Reset zoom states immediately when zoomMode is set to Off / Manual
  useEffect(() => {
    if (config.zoomMode === 'off' || config.zoomMode === 'manual') {
      setZoomStates(['none', 'none', 'none']);
    }
  }, [config.zoomMode]);

  // Sync assigned clips from config if present
  useEffect(() => {
    if (config.assignedClipIds && config.assignedClipIds.length > 0) {
      setActiveClipIndices(prev => {
        return prev.map((currIdx, tileIdx) => {
          const assignedId = config.assignedClipIds?.[tileIdx];
          if (assignedId) {
            const foundIdx = clips.findIndex(c => c.id === assignedId);
            if (foundIdx !== -1) return foundIdx;
          }
          return currIdx;
        });
      });
    }
  }, [config.assignedClipIds, clips]);

  const lastBeatCountRef = useRef<number>(0);
  const lastBpmRef = useRef<number>(features.bpm);
  const timerSecRef = useRef<number>(0);
  const zoomTimerSecRef = useRef<number>(0);
  const lastTrackIdRef = useRef<string>(trackId);

  // Helper to pick a random clip from the enabled pool
  const getRandomClipIndex = (currentIdx: number): number => {
    if (pool.length <= 1) return 0;
    let nextIdx = Math.floor(Math.random() * pool.length);
    if (nextIdx === currentIdx && pool.length > 1) {
      nextIdx = (nextIdx + 1) % pool.length;
    }
    const chosenClip = pool[nextIdx];
    const fullIdx = clips.findIndex(c => c.id === chosenClip.id);
    return fullIdx !== -1 ? fullIdx : 0;
  };

  const changeTileClip = (tileIndex: number) => {
    setActiveClipIndices(prev => {
      const next = [...prev];
      const newIdx = getRandomClipIndex(next[tileIndex]);
      next[tileIndex] = newIdx;
      if (onSelectClipForTile && clips[newIdx]) {
        onSelectClipForTile(tileIndex, clips[newIdx].id);
      }
      return next;
    });
  };

  const changeAllClips = () => {
    setActiveClipIndices(prev => {
      return prev.map((currIdx, tileIdx) => {
        const newIdx = getRandomClipIndex(currIdx);
        if (onSelectClipForTile && clips[newIdx]) {
          onSelectClipForTile(tileIdx, clips[newIdx].id);
        }
        return newIdx;
      });
    });
  };

  // Helper to trigger zoom punch
  const triggerZoom = () => {
    const targets: ZoomTarget[] = ['upper', 'lower', 'none'];
    if (config.zoomSync === 'synced') {
      const chosen = targets[Math.floor(Math.random() * targets.length)];
      setZoomStates([chosen, chosen, chosen]);
    } else {
      setZoomStates([
        targets[Math.floor(Math.random() * targets.length)],
        targets[Math.floor(Math.random() * targets.length)],
        targets[Math.floor(Math.random() * targets.length)],
      ]);
    }
  };

  // 1. Handle BPM Change or Song Change trigger
  useEffect(() => {
    const isSongChange = lastTrackIdRef.current !== trackId;
    const isBpmShift = Math.abs((features.bpm || 128) - (lastBpmRef.current || 128)) >= 4;

    if (isSongChange || isBpmShift) {
      lastTrackIdRef.current = trackId;
      lastBpmRef.current = features.bpm;

      if (config.playMode === 'random' && config.changeInterval === 'bpm_change') {
        changeAllClips();
      }

      if (config.zoomMode === 'song_change') {
        triggerZoom();
      }
    }
  }, [trackId, features.bpm, config.playMode, config.changeInterval, config.zoomMode]);

  // 2. Handle Beat-based triggers
  useEffect(() => {
    const currentBeats = features.beatCount;
    if (currentBeats > lastBeatCountRef.current) {
      lastBeatCountRef.current = currentBeats;

      if (config.zoomMode === 'beats' && (config.zoomBeats || 32) > 0) {
        if (currentBeats % (config.zoomBeats || 32) === 0) {
          triggerZoom();
        }
      }
    }
  }, [features.beatCount, config.zoomMode, config.zoomBeats]);

  // 3. Handle Timed Random Change: 15s, 30s, 45s, 60s (1 minute)
  useEffect(() => {
    if (config.playMode === 'loop' && config.zoomMode !== 'timer') return;

    const targetSeconds = typeof config.changeInterval === 'number'
      ? config.changeInterval
      : (config.switchSeconds || 30);

    const interval = setInterval(() => {
      if (config.playMode === 'random' && config.changeInterval !== 'bpm_change') {
        timerSecRef.current += 1;
        if (timerSecRef.current >= targetSeconds) {
          timerSecRef.current = 0;
          if (config.stagger) {
            for (let t = 0; t < config.tileCount; t++) {
              setTimeout(() => changeTileClip(t), t * 350);
            }
          } else {
            changeAllClips();
          }
        }
      }

      if (config.zoomMode === 'timer' && (config.zoomSeconds || 15) > 0) {
        zoomTimerSecRef.current += 1;
        if (zoomTimerSecRef.current >= (config.zoomSeconds || 15)) {
          zoomTimerSecRef.current = 0;
          triggerZoom();
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [config.playMode, config.changeInterval, config.switchSeconds, config.stagger, config.tileCount, config.zoomMode, config.zoomSeconds]);

  const visibleTiles = Array.from({ length: config.tileCount }, (_, i) => i);
  const shiftX = config.moveWithVisualizerPosition ? offsetX : 0;
  const shiftY = config.moveWithVisualizerPosition ? offsetY : 0;

  return (
    <div className="absolute inset-0 w-full h-full flex items-center justify-center p-2 sm:p-6 pointer-events-none z-10">
      <div
        className="w-full h-full max-w-6xl max-h-[85vh] flex items-center justify-center pointer-events-auto transition-transform duration-150 ease-out"
        style={{
          transform: shiftX !== 0 || shiftY !== 0 ? `translate(${shiftX}vw, ${shiftY}vh)` : undefined,
        }}
      >
        {visibleTiles.map(tileIndex => {
          const assignedId = config.assignedClipIds?.[tileIndex];
          let clip = clips.find(c => c.id === assignedId);

          if (!clip) {
            const clipIdx = activeClipIndices[tileIndex] % Math.max(1, clips.length);
            clip = clips[clipIdx] || clips[0];
          }

          const zoom = (config.zoomMode === 'off' || config.zoomMode === 'manual') ? 'none' : (zoomStates[tileIndex] || 'none');

          return (
            <DancerVideoTile
              key={`tile-${tileIndex}-${clip?.id || 'none'}`}
              tileIndex={tileIndex}
              clip={clip}
              allClips={clips}
              fitMode={config.fitMode}
              zoomState={zoom}
              onChangeClipNow={changeTileClip}
              onSelectClipForTile={onSelectClipForTile}
              onOpenVideoManager={onOpenVideoManager}
            />
          );
        })}
      </div>
    </div>
  );
};
