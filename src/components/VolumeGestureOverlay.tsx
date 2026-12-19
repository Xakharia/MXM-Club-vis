import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Volume1 } from 'lucide-react';
import { AudioSourceType } from '../types/visualizer';

interface VolumeGestureOverlayProps {
  sourceType: AudioSourceType;
  volume: number;
  onVolumeChange: (vol: number) => void;
  onSwipeTheme?: (direction: 'next' | 'prev') => void;
}

export const VolumeGestureOverlay: React.FC<VolumeGestureOverlayProps> = ({
  sourceType,
  volume,
  onVolumeChange,
  onSwipeTheme,
}) => {
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [showIndicator, setShowIndicator] = useState<boolean>(false);
  const hideTimerRef = useRef<number | null>(null);
  const startXRef = useRef<number>(0);
  const startYRef = useRef<number>(0);
  const startVolRef = useRef<number>(volume);
  const gestureTypeRef = useRef<'none' | 'volume' | 'swipe'>('none');

  const disabled = sourceType === 'mic';

  // Handle pointer down on left 35%
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    setIsDragging(true);
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    startVolRef.current = volume;
    gestureTypeRef.current = 'none';

    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || disabled) return;
    const deltaX = e.clientX - startXRef.current;
    const deltaY = startYRef.current - e.clientY;

    if (gestureTypeRef.current === 'none') {
      if (Math.abs(deltaX) > 20 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
        gestureTypeRef.current = 'swipe';
      } else if (Math.abs(deltaY) > 12) {
        gestureTypeRef.current = 'volume';
        setShowIndicator(true);
      }
    }

    if (gestureTypeRef.current === 'volume') {
      const sensitivity = 0.0035;
      const newVol = Math.max(0, Math.min(1, startVolRef.current + deltaY * sensitivity));
      onVolumeChange(newVol);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);

    if (gestureTypeRef.current === 'swipe' && onSwipeTheme) {
      const deltaX = e.clientX - startXRef.current;
      if (Math.abs(deltaX) > 40) {
        onSwipeTheme(deltaX < 0 ? 'next' : 'prev');
      }
    }

    gestureTypeRef.current = 'none';

    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      setShowIndicator(false);
    }, 1200);
  };

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  return (
    <>
      {/* Invisible Gesture Hitbox over left 35% of screen */}
      <div
        className={`fixed top-0 left-0 w-[35vw] h-full z-20 touch-none select-none ${
          disabled ? 'pointer-events-none' : 'pointer-events-auto cursor-ns-resize'
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />

      {/* Sleek HUD Volume Indicator (Left Edge) */}
      <div
        className={`fixed left-8 top-1/2 -translate-y-1/2 z-40 flex items-center gap-4 transition-all duration-300 pointer-events-none select-none ${
          showIndicator ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}
      >
        <div className="flex flex-col items-center gap-3 p-4 rounded-2xl bg-black/80 border border-white/20 backdrop-blur-xl shadow-2xl">
          {/* Icon */}
          <div className="text-cyan-400">
            {volume <= 0.01 ? (
              <VolumeX className="w-5 h-5 text-rose-400" />
            ) : volume < 0.5 ? (
              <Volume1 className="w-5 h-5 text-cyan-300" />
            ) : (
              <Volume2 className="w-5 h-5 text-cyan-400" />
            )}
          </div>

          {/* Vertical Bar */}
          <div className="relative w-2.5 h-36 bg-white/10 rounded-full overflow-hidden">
            <div
              className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-cyan-500 to-indigo-400 rounded-full transition-all duration-75"
              style={{ height: `${volume * 100}%` }}
            />
          </div>

          {/* Percent text */}
          <span className="text-[11px] font-mono font-bold text-white tabular-nums">
            {Math.round(volume * 100)}%
          </span>
        </div>
      </div>
    </>
  );
};
