import React, { useEffect, useRef } from 'react';
import { X, Radio, Disc, Sliders, Tv } from 'lucide-react';
import { InputTab } from './settings/InputTab';
import { ThemeTab, AVAILABLE_THEMES } from './settings/ThemeTab';
import { VisualizerSettingsTab, VisualizerSettingsTabProps } from './settings/VisualizerSettingsTab';
import { TVRemoteTab } from './settings/TVRemoteTab';
import { RemotePresence, RemoteTransportMode } from '../services/remoteControlService';
import { AudioSourceType, TvPerformanceProfile, VisualThemeType } from '../types/visualizer';
import { focusElement, handleSpatialDpadKeyDown, isBackKey } from '../utils/tvRemoteNav';

export type SettingsTabType = 'input' | 'theme' | 'visualizer' | 'remote';

interface UnifiedSettingsModalProps extends VisualizerSettingsTabProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: SettingsTabType;
  onChangeTab: (tab: SettingsTabType) => void;
  // TV Performance Profile
  performanceProfile: TvPerformanceProfile;
  onChangePerformanceProfile: (profile: TvPerformanceProfile) => void;
  onOpenTvSetupWizard: () => void;
  // Input Tab Props
  sourceStatus: string;
  savedSource?: AudioSourceType;
  onSelectNoInput: () => void;
  onSelectMic: () => void;
  onSelectDevice: () => void;
  onUploadFile: (file: File) => void;
  // Theme Tab Props
  onSelectTheme: (theme: VisualThemeType) => void;
  // TV Remote Tab Props
  remotePairingCode: string;
  remoteBaseUrl: string;
  remoteTransportMode: RemoteTransportMode;
  remoteStatus: 'connected' | 'reconnecting' | 'error' | 'idle';
  remotePresence: RemotePresence;
  remoteServerError?: string;
  onRegenerateRemoteCode: () => void;
  onRemoteServerUrlChange: (url: string) => void;
  onOpenPhoneRemote: () => void;
}

export const UnifiedSettingsModal: React.FC<UnifiedSettingsModalProps> = ({
  isOpen,
  onClose,
  activeTab,
  onChangeTab,
  performanceProfile,
  onChangePerformanceProfile,
  onOpenTvSetupWizard,
  sourceType,
  sourceStatus,
  savedSource,
  onSelectNoInput,
  onSelectMic,
  onSelectDevice,
  onUploadFile,
  currentTheme,
  onSelectTheme,
  remotePairingCode,
  remoteBaseUrl,
  remoteTransportMode,
  remoteStatus,
  remotePresence,
  remoteServerError,
  onRegenerateRemoteCode,
  onRemoteServerUrlChange,
  onOpenPhoneRemote,
  ...visualizerProps
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => {
      const tabBtn = modalRef.current?.querySelector<HTMLElement>(`[data-settings-tab="${activeTab}"]`);
      if (tabBtn) focusElement(tabBtn);
    }, 50);

    const onKeyDown = (e: KeyboardEvent) => {
      // Allow text inputs/textarea/select Backspace to edit text normally
      const target = e.target as HTMLElement | null;
      const isTextField =
        target instanceof HTMLInputElement &&
        ['text', 'url', 'search', 'number', 'password'].includes(target.type);
      const isTextarea = target instanceof HTMLTextAreaElement;

      if (isBackKey(e.key) && !(e.key === 'Backspace' && (isTextField || isTextarea))) {
        e.preventDefault();
        e.stopPropagation();
        onClose();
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
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const normalizedTheme = currentTheme === 'video_dancers' ? 'tm_dancers' : currentTheme;
  const activeThemeMeta = AVAILABLE_THEMES.find((t) => t.id === normalizedTheme) || AVAILABLE_THEMES[0];

  const sourceLabel =
    sourceType === 'none'
      ? 'No Input'
      : sourceType === 'mic'
        ? 'Microphone'
        : sourceType === 'device'
          ? 'System Sound'
          : 'Audio File';

  const profileLabel =
    performanceProfile === 'slow' ? 'Slow TV' : performanceProfile === 'standard' ? 'Standard TV' : 'High-End';

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="w-full max-w-4xl p-4 sm:p-6 rounded-2xl bg-zinc-950 border border-white/15 shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-white tracking-wide">Settings</h3>
              <p className="text-[11px] text-slate-400 truncate">
                Input: <span className="text-cyan-300 font-semibold">{sourceLabel}</span> · Theme:{' '}
                <span className="text-white font-semibold">{activeThemeMeta.name}</span> · Profile:{' '}
                <span className="text-emerald-300 font-semibold">{profileLabel}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Main Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mt-3 p-1 rounded-xl bg-white/5 border border-white/10">
          <button
            type="button"
            data-settings-tab="input"
            onClick={() => onChangeTab('input')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'input'
                ? 'bg-cyan-500 text-black font-bold shadow-lg'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Radio className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">1. Input</span>
          </button>

          <button
            type="button"
            data-settings-tab="theme"
            onClick={() => onChangeTab('theme')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'theme'
                ? 'bg-cyan-500 text-black font-bold shadow-lg'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Disc className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">2. Theme</span>
          </button>

          <button
            type="button"
            data-settings-tab="visualizer"
            onClick={() => onChangeTab('visualizer')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'visualizer'
                ? 'bg-cyan-500 text-black font-bold shadow-lg'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">3. Visualizer</span>
          </button>

          <button
            type="button"
            data-settings-tab="remote"
            onClick={() => onChangeTab('remote')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'remote'
                ? 'bg-cyan-500 text-black font-bold shadow-lg'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Tv className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">4. TV Remote</span>
          </button>
        </div>

        {/* Scrollable Tab Body */}
        <div className="flex-1 overflow-y-auto pr-1 my-3.5">
          {activeTab === 'input' && (
            <InputTab
              currentSource={sourceType}
              sourceStatus={sourceStatus}
              savedSource={savedSource}
              onSelectNoInput={onSelectNoInput}
              onSelectMic={onSelectMic}
              onSelectDevice={onSelectDevice}
              onUploadFile={onUploadFile}
              onGoToThemeTab={() => onChangeTab('theme')}
            />
          )}

          {activeTab === 'theme' && (
            <ThemeTab
              currentTheme={currentTheme}
              performanceProfile={performanceProfile}
              onSelectTheme={onSelectTheme}
              onGoToVisualizerSettings={() => onChangeTab('visualizer')}
            />
          )}

          {activeTab === 'visualizer' && (
            <VisualizerSettingsTab
              currentTheme={currentTheme}
              sourceType={sourceType}
              performanceProfile={performanceProfile}
              {...visualizerProps}
            />
          )}

          {activeTab === 'remote' && (
            <TVRemoteTab
              pairingCode={remotePairingCode}
              remoteBaseUrl={remoteBaseUrl}
              transportMode={remoteTransportMode}
              connectionStatus={remoteStatus}
              presence={remotePresence}
              serverError={remoteServerError}
              performanceProfile={performanceProfile}
              onChangePerformanceProfile={onChangePerformanceProfile}
              onOpenTvSetupWizard={onOpenTvSetupWizard}
              onRegenerateCode={onRegenerateRemoteCode}
              onServerUrlChange={onRemoteServerUrlChange}
              onOpenPhoneRemote={onOpenPhoneRemote}
            />
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400">
            All settings auto-save · TV Remote: Arrows move, OK selects, Back closes
          </span>
          <button
            type="button"
            onClick={onClose}
            className="py-2 px-5 rounded-xl bg-white text-black font-bold text-xs hover:bg-cyan-300 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
