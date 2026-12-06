import { useState } from 'react';
import { RotateCcw, Volume2, X } from 'lucide-react';
import { GameSettings } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (next: GameSettings) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onUpdate, onResetProgress, onClose }: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="pixel-panel w-full max-w-md max-h-[90vh] overflow-y-auto bg-[#141C2B] p-6 text-slate-100 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-xl font-bold text-white">Settings</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="pixel-btn border-[#334155] bg-[#162033] p-2 text-slate-300 hover:bg-[#1E2B45] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* SFX Volume */}
          <label className="block space-y-1.5">
            <div className="flex justify-between text-sm">
              <span className="text-slate-200">Sound Effects</span>
              <span className="font-mono-num text-amber-300">{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(e) => onUpdate({ ...settings, sfxVolume: Number(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </label>

          {/* Music Volume */}
          <label className="block space-y-1.5">
            <div className="flex justify-between text-sm">
              <span className="text-slate-200">Ambient Rhythm</span>
              <span className="font-mono-num text-amber-300">{Math.round(settings.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) => onUpdate({ ...settings, musicVolume: Number(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </label>

          {/* Screen Shake */}
          <div className="flex items-center justify-between pt-1">
            <div>
              <div className="text-sm font-medium text-slate-200">Impact Screen Shake</div>
              <div className="text-xs text-slate-400">Subtle shake on heavy combo hits & slams</div>
            </div>
            <button
              onClick={() => onUpdate({ ...settings, screenShake: !settings.screenShake })}
              className={`pixel-btn px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                settings.screenShake
                  ? 'border-emerald-400 bg-emerald-600 text-white'
                  : 'border-[#334155] bg-slate-800 text-slate-400'
              }`}
            >
              {settings.screenShake ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          {/* Particle Quality */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-slate-200">Visual Particles</div>
              <div className="text-xs text-slate-400">Balanced saves battery on mobile devices</div>
            </div>
            <div className="pixel-bar-track flex gap-1 bg-[#0B1019] p-1">
              {(['high', 'balanced'] as const).map((q) => (
                <button
                  key={q}
                  onClick={() => onUpdate({ ...settings, particleQuality: q })}
                  className={`px-2.5 py-1 text-xs font-semibold capitalize cursor-pointer ${
                    settings.particleQuality === q ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Touch Controls */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-slate-200">Touch Controls</div>
              <div className="text-xs text-slate-400">On-screen gamepad overlay</div>
            </div>
            <div className="pixel-bar-track flex gap-1 bg-[#0B1019] p-1">
              {(['auto', 'always', 'off'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => onUpdate({ ...settings, touchControls: m })}
                  className={`px-2.5 py-1 text-xs font-semibold capitalize cursor-pointer ${
                    settings.touchControls === m ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {settings.touchControls !== 'off' && (
            <div className="pixel-panel space-y-3 bg-[#0E1420] p-3 border-[#28354D]">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-bold uppercase tracking-wider text-cyan-300">
                  Touch Pad Layout
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdate({
                      ...settings,
                      touchScale: 1,
                      touchBottomOffset: 12,
                      touchOpacity: 0.92,
                    })
                  }
                  className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                >
                  Reset Layout
                </button>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Button Size</span>
                  <span className="font-mono-num text-amber-300">
                    {Math.round((settings.touchScale ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.35}
                  step={0.05}
                  value={settings.touchScale ?? 1}
                  onChange={(e) => onUpdate({ ...settings, touchScale: Number(e.target.value) })}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Bottom Elevation</span>
                  <span className="font-mono-num text-amber-300">{settings.touchBottomOffset ?? 12}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={48}
                  step={4}
                  value={settings.touchBottomOffset ?? 12}
                  onChange={(e) => onUpdate({ ...settings, touchBottomOffset: Number(e.target.value) })}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Pad Opacity</span>
                  <span className="font-mono-num text-amber-300">
                    {Math.round((settings.touchOpacity ?? 0.92) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1}
                  step={0.05}
                  value={settings.touchOpacity ?? 0.92}
                  onChange={(e) => onUpdate({ ...settings, touchOpacity: Number(e.target.value) })}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </label>
            </div>
          )}
        </div>

        {/* Safe Two-Step Reset */}
        <div className="border-t-2 border-[#1E293B] pt-4">
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 text-xs font-medium text-rose-400 hover:text-rose-300 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset All Saved Progress</span>
            </button>
          ) : (
            <div className="pixel-panel-rose flex items-center justify-between gap-2 bg-rose-950/60 p-3">
              <span className="text-xs text-rose-200">Erase all stars, coins, and upgrades?</span>
              <div className="flex gap-2">
                <button
                  onClick={() => setConfirmReset(false)}
                  className="pixel-btn border-[#334155] bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="pixel-btn border-rose-400 bg-rose-600 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                >
                  Confirm Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
