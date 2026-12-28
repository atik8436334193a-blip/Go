import React, { useRef, useState } from 'react';
import {
  Check,
  Grid,
  HeartPulse,
  MapPin,
  Move,
  Play,
  RefreshCw,
  Repeat,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  cloneHudLayout,
  DEFAULT_HUD_LAYOUT,
  HUD_ELEMENT_IDS,
  HUD_ELEMENT_LABELS,
  HUD_LAYOUT_PRESETS,
} from '../game/catalog';
import { HudElementId, HudLayout } from '../game/types';

interface HudCustomizerProps {
  initialLayout?: HudLayout;
  onSave: (layout: HudLayout) => void;
  onCancel: () => void;
}

export const HudCustomizer: React.FC<HudCustomizerProps> = ({
  initialLayout,
  onSave,
  onCancel,
}) => {
  const [layout, setLayout] = useState<HudLayout>(() => cloneHudLayout(initialLayout));
  const [selected, setSelected] = useState<HudElementId>('fire');
  const [snapGrid, setSnapGrid] = useState(false);
  const [activePreset, setActivePreset] = useState<string>('');
  const dragRef = useRef<{
    id: HudElementId;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const cur = layout[selected];

  const handlePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    id: HudElementId
  ) => {
    e.stopPropagation();
    setSelected(id);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: layout[id].x,
      origY: layout[id].y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    e.stopPropagation();
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    let nx = d.origX + ((e.clientX - d.startClientX) / vw) * 100;
    let ny = d.origY + ((e.clientY - d.startClientY) / vh) * 100;
    if (snapGrid) {
      nx = Math.round(nx / 2) * 2;
      ny = Math.round(ny / 2) * 2;
    }
    nx = Math.max(4, Math.min(96, nx));
    ny = Math.max(6, Math.min(94, ny));
    setActivePreset('');
    setLayout((prev) => ({
      ...prev,
      [d.id]: { ...prev[d.id], x: Number(nx.toFixed(1)), y: Number(ny.toFixed(1)) },
    }));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const updateSelected = (patch: Partial<{ scale: number; opacity: number }>) => {
    setActivePreset('');
    setLayout((prev) => ({
      ...prev,
      [selected]: { ...prev[selected], ...patch },
    }));
  };

  const applyPreset = (id: string, presetLayout: HudLayout) => {
    setActivePreset(id);
    setLayout(cloneHudLayout(presetLayout));
  };

  const resetSelected = () => {
    setActivePreset('');
    setLayout((prev) => ({
      ...prev,
      [selected]: { ...DEFAULT_HUD_LAYOUT[selected] },
    }));
  };

  const resetAll = () => {
    setActivePreset('default');
    setLayout(cloneHudLayout(DEFAULT_HUD_LAYOUT));
  };

  const renderPreview = (id: HudElementId) => {
    const isSel = selected === id;
    switch (id) {
      case 'joystick':
        return (
          <div className="w-32 h-32 rounded-full border-2 border-white/40 bg-[#0c121b]/65 flex items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-slate-300/60 border border-white/70" />
          </div>
        );
      case 'fire':
        return (
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-400/90 to-amber-700/90 border-2 border-amber-100/85 flex items-center justify-center shadow-lg">
            <span className="font-display font-extrabold text-xs uppercase tracking-widest text-[#170c02]">
              Fire
            </span>
          </div>
        );
      case 'aim':
        return (
          <div className="w-16 h-16 rounded-full bg-[#1a2432]/85 border-2 border-white/55 flex items-center justify-center">
            <span className="font-display font-bold text-[10px] uppercase tracking-wider text-amber-300">
              ADS
            </span>
          </div>
        );
      case 'jump':
        return (
          <div className="w-15 h-15 rounded-full bg-[#1a2432]/85 border-2 border-white/50 flex items-center justify-center">
            <span className="font-display font-bold text-[10px] uppercase text-white">
              Jump
            </span>
          </div>
        );
      case 'crouch':
        return (
          <div className="w-14 h-14 rounded-full bg-[#1a2432]/85 border-2 border-white/45 flex items-center justify-center">
            <span className="font-display font-bold text-[9px] uppercase text-slate-200">
              Crouch
            </span>
          </div>
        );
      case 'reload':
        return (
          <div className="w-14 h-14 rounded-full bg-[#1a2432]/85 border-2 border-white/45 flex flex-col items-center justify-center">
            <RefreshCw className="w-4 h-4 text-white" />
            <span className="text-[7px] font-display font-bold text-slate-300 mt-0.5">
              RLD
            </span>
          </div>
        );
      case 'switch':
        return (
          <div className="w-12 h-12 rounded-full bg-[#1a2432]/85 border-2 border-white/45 flex flex-col items-center justify-center">
            <Repeat className="w-4 h-4 text-white" />
            <span className="text-[7px] font-display font-bold text-amber-300">1/2</span>
          </div>
        );
      case 'grenade':
        return (
          <div className="w-12 h-12 rounded-full bg-[#243022]/85 border-2 border-amber-400/75 flex items-center justify-center">
            <span className="font-display font-bold text-[9px] uppercase text-amber-200">
              Frag
            </span>
          </div>
        );
      case 'actions':
        return (
          <div className="flex items-center gap-1.5 px-1.5 py-1 bg-[#0b1017]/80 border border-white/30">
            <span className="px-2 py-1 border border-white/25 text-[9px] font-display font-bold uppercase text-slate-100 flex items-center gap-1">
              <Play className="w-2.5 h-2.5" /> Run
            </span>
            <span className="px-2 py-1 border border-emerald-400/50 text-[9px] font-display font-bold uppercase text-emerald-300 flex items-center gap-1">
              <HeartPulse className="w-3 h-3" /> Heal
            </span>
            <span className="px-2 py-1 border border-amber-400/50 text-[9px] font-display font-bold uppercase text-amber-300 flex items-center gap-1">
              <MapPin className="w-3 h-3" /> Ping
            </span>
          </div>
        );
      case 'minimap':
        return (
          <div
            className={`w-22 h-22 rounded-full bg-[#0a0f15]/88 border-2 flex items-center justify-center ${
              isSel ? 'border-amber-400' : 'border-white/35'
            }`}
          >
            <div className="w-12 h-12 rounded-full border border-sky-400/60 flex items-center justify-center">
              <div className="w-2 h-2 bg-white rotate-45" />
            </div>
          </div>
        );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 select-none overflow-hidden touch-none"
      style={{
        background: 'rgba(5, 8, 13, 0.72)',
      }}
    >
      {/* Subtle tactical alignment grid */}
      <svg
        className={`fixed inset-0 w-full h-full pointer-events-none transition-opacity ${
          snapGrid ? 'opacity-45' : 'opacity-18'
        }`}
        aria-hidden="true"
      >
        <defs>
          <pattern id="hud-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              stroke={snapGrid ? '#F59E0B' : '#94A3B8'}
              strokeWidth="0.6"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hud-grid)" />
        {/* Center crosshair guide lines */}
        <line x1="50%" y1="0" x2="50%" y2="100%" stroke="#F59E0B" strokeWidth="1" strokeDasharray="4 6" opacity="0.55" />
        <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#F59E0B" strokeWidth="1" strokeDasharray="4 6" opacity="0.55" />
      </svg>

      {/* Center floating editor panel (compact & unobtrusive) */}
      <div
        className="fixed top-3 left-1/2 -translate-x-1/2 z-20 w-[min(94vw,620px)] px-3.5 py-2.5 border border-amber-500/45 ss-cut-sm flex flex-col gap-2"
        style={{ background: 'rgba(10, 15, 22, 0.94)' }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Move className="w-4 h-4 text-amber-400" />
            <span className="font-display font-bold text-xs sm:text-sm uppercase tracking-[0.16em] text-amber-400">
              Customize HUD
            </span>
            <span className="px-1.5 py-0.5 bg-white/[0.06] border border-white/15 font-mono-hud text-[10px] text-slate-200">
              {HUD_ELEMENT_LABELS[selected]}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {HUD_LAYOUT_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => applyPreset(p.id, p.layout)}
                className={`px-2 py-1 text-[10px] font-display font-bold uppercase tracking-wider border cursor-pointer ${
                  activePreset === p.id
                    ? 'bg-amber-500 text-[#0a0e13] border-amber-400'
                    : 'bg-white/[0.04] text-slate-300 border-white/15 hover:border-amber-400/60'
                }`}
              >
                {p.label}
              </button>
            ))}
            <button
              onClick={() => setSnapGrid((g) => !g)}
              className={`px-2 py-1 text-[10px] font-display font-bold uppercase border flex items-center gap-1 cursor-pointer ${
                snapGrid
                  ? 'bg-sky-500/25 border-sky-400 text-sky-300'
                  : 'bg-white/[0.04] border-white/15 text-slate-300'
              }`}
              title="Toggle snap to grid"
            >
              <Grid className="w-3 h-3" />
              Grid
            </button>
          </div>
        </div>

        {/* Sliders for Selected Button */}
        <div className="grid grid-cols-2 gap-3 items-center">
          <div>
            <div className="flex justify-between text-[10px] mb-0.5">
              <span className="text-slate-300 uppercase font-display tracking-wider">Size</span>
              <span className="font-mono-hud text-amber-400">{Math.round(cur.scale * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.65}
              max={1.55}
              step={0.05}
              value={cur.scale}
              onChange={(e) => updateSelected({ scale: parseFloat(e.target.value) })}
              className="w-full ss-range"
            />
          </div>

          <div>
            <div className="flex justify-between text-[10px] mb-0.5">
              <span className="text-slate-300 uppercase font-display tracking-wider">Opacity</span>
              <span className="font-mono-hud text-amber-400">{Math.round(cur.opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.3}
              max={1.0}
              step={0.05}
              value={cur.opacity}
              onChange={(e) => updateSelected({ opacity: parseFloat(e.target.value) })}
              className="w-full ss-range"
            />
          </div>
        </div>

        {/* Actions row */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-1.5">
            <button
              onClick={resetSelected}
              className="px-2.5 py-1.5 bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-slate-200 text-[10px] font-display font-bold uppercase tracking-wider cursor-pointer"
            >
              Reset Item
            </button>
            <button
              onClick={resetAll}
              className="px-2.5 py-1.5 bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-slate-200 text-[10px] font-display font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset All
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={onCancel}
              className="px-3 py-1.5 bg-white/[0.05] hover:bg-white/[0.12] border border-white/20 text-slate-200 text-[10px] font-display font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Cancel
            </button>
            <button
              onClick={() => onSave(cloneHudLayout(layout))}
              className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-[#0a0e13] text-[10px] font-display font-extrabold uppercase tracking-[0.12em] flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              Save
            </button>
          </div>
        </div>
      </div>

      {/* Draggable HUD Elements */}
      {HUD_ELEMENT_IDS.map((id) => {
        const cfg = layout[id];
        const isSel = selected === id;
        return (
          <div
            key={id}
            onPointerDown={(e) => handlePointerDown(e, id)}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="fixed touch-none cursor-grab active:cursor-grabbing"
            style={{
              left: `${cfg.x}%`,
              top: `${cfg.y}%`,
              transform: `translate(-50%, -50%) scale(${cfg.scale})`,
              opacity: cfg.opacity,
              zIndex: isSel ? 15 : 10,
            }}
          >
            <div
              className={`relative p-1 transition-shadow ${
                isSel ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-black/40' : ''
              }`}
              style={{
                borderRadius: id === 'actions' ? '4px' : '9999px',
              }}
            >
              {renderPreview(id)}
              {isSel && (
                <span className="absolute -top-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-amber-500 text-[#090d14] font-mono-hud font-bold text-[9px] whitespace-nowrap pointer-events-none">
                  {Math.round(cfg.x)}%, {Math.round(cfg.y)}%
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
