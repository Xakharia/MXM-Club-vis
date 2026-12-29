import React, { useEffect, useRef } from 'react';
import { AlertTriangle, ShieldCheck, Zap } from 'lucide-react';
import { focusFirstInContainer, handleSpatialDpadKeyDown, isBackKey } from '../utils/tvRemoteNav';

interface StrobeSafetyModalProps {
  isOpen: boolean;
  onConfirm: (useReducedFlash: boolean) => void;
  onCancel: () => void;
}

export const StrobeSafetyModal: React.FC<StrobeSafetyModalProps> = ({
  isOpen,
  onConfirm,
  onCancel,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => focusFirstInContainer(modalRef.current), 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBackKey(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
        return;
      }
      if (handleSpatialDpadKeyDown(e, modalRef.current)) {
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label="Flashing Lights Warning"
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="w-full max-w-md p-6 rounded-2xl bg-zinc-950 border border-amber-500/30 shadow-2xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Flashing Lights Warning</h3>
            <p className="text-xs text-amber-300/80">Photosensitivity & Safety Notice</p>
          </div>
        </div>

        <p className="text-sm text-zinc-300 leading-relaxed mb-4">
          This feature produces high-contrast flashing lights that may trigger discomfort or seizures in individuals with photosensitive epilepsy or light sensitivities.
        </p>

        <div className="p-3.5 mb-6 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-white">Reduced-Flash Mode Available:</span>
            <span className="text-zinc-400 block mt-0.5">
              Caps flashes to a safe maximum of one flash per 0.5 seconds (2 Hz) and reduces brightness to 35%.
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            data-tv-autofocus="true"
            onClick={() => onConfirm(true)}
            className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            Enable Safe Reduced-Flash Mode
          </button>

          <button
            type="button"
            onClick={() => onConfirm(false)}
            className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-amber-600/80 hover:bg-amber-600 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Zap className="w-4 h-4" />
            Enable Full Club Strobe
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="w-full py-2 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white text-xs font-medium transition-colors mt-1 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
