import React from 'react';
import { Home, Play, RotateCcw, Sliders } from 'lucide-react';
import { GameSettings, QualityLevel } from '../game/types';

interface PauseModalProps {
  settings: GameSettings;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onUpdateSettings: (settings: GameSettings) => void;
  onOpenHudCustomizer: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  settings,
  onResume,
  onRestart,
  onMenu,
  onUpdateSettings,
  onOpenHudCustomizer,
}) => {
  return (
    <div className="fixed inset-0 z-30 bg-[#05080c]/75 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0c1118] border border-white/15 p-6 ss-cut">
        <h2 className="font-display font-bold text-2xl uppercase tracking-[0.16em] text-amber-400 mb-1">
          Paused
        </h2>
        <p className="text-xs text-slate-400 mb-5">
          Adjust sensitivity, audio, or graphics without leaving the match.
        </p>

        <div className="space-y-4 mb-6">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-300">Look Sensitivity</span>
              <span className="font-mono-hud text-amber-400">
                {settings.sensitivity.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0.3}
              max={2.0}
              step={0.05}
              value={settings.sensitivity}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  sensitivity: parseFloat(e.target.value),
                })
              }
              className="w-full ss-range"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-300">Master Volume</span>
              <span className="font-mono-hud text-amber-400">
                {Math.round(settings.masterVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.masterVolume}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  masterVolume: parseFloat(e.target.value),
                })
              }
              className="w-full ss-range"
            />
          </div>

          <div>
            <div className="text-xs text-slate-300 mb-1.5">Graphics Quality</div>
            <div className="grid grid-cols-4 gap-1.5">
              {(['low', 'medium', 'high', 'cinematic'] as QualityLevel[]).map((q) => (
                <button
                  key={q}
                  onClick={() => onUpdateSettings({ ...settings, quality: q })}
                  className={`py-2 text-xs font-display font-semibold uppercase border cursor-pointer ${
                    settings.quality === q
                      ? 'bg-amber-500 text-[#0a0e13] border-amber-500'
                      : 'bg-white/[0.03] text-slate-300 border-white/15'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-300 mb-1.5">Auto-Aim Body Lock</div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() =>
                  onUpdateSettings({ ...settings, autoAimAssist: true })
                }
                className={`py-2 text-xs font-display font-semibold uppercase border cursor-pointer ${
                  settings.autoAimAssist
                    ? 'bg-amber-500 text-[#0a0e13] border-amber-500'
                    : 'bg-white/[0.03] text-slate-300 border-white/15'
                }`}
              >
                On
              </button>
              <button
                onClick={() =>
                  onUpdateSettings({ ...settings, autoAimAssist: false })
                }
                className={`py-2 text-xs font-display font-semibold uppercase border cursor-pointer ${
                  !settings.autoAimAssist
                    ? 'bg-amber-500 text-[#0a0e13] border-amber-500'
                    : 'bg-white/[0.03] text-slate-300 border-white/15'
                }`}
              >
                Off
              </button>
            </div>
          </div>

          <button
            onClick={onOpenHudCustomizer}
            className="w-full py-2.5 bg-amber-500/18 hover:bg-amber-500/30 border border-amber-400/70 text-amber-300 font-display font-bold text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Sliders className="w-4 h-4" />
            Customize HUD Layout
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <button
            onClick={onResume}
            className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-[#0a0e13] font-display font-bold text-sm uppercase tracking-[0.14em] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onRestart}
              className="py-2.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-slate-100 font-display font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restart
            </button>
            <button
              onClick={onMenu}
              className="py-2.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-slate-100 font-display font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              Main Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
