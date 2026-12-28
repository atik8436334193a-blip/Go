import React, { useEffect, useMemo, useRef } from 'react';
import {
  Crosshair,
  Eye,
  HeartPulse,
  MapPin,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { cloneHudLayout, isBattleRoyaleMode } from '../game/catalog';
import { GameMode, GameSettings, HudElementId, HudSnapshot } from '../game/types';
import { VirtualJoystick } from './VirtualJoystick';

interface GameHudProps {
  hud: HudSnapshot;
  mode: GameMode;
  settings: GameSettings;
  onJoystick: (x: number, y: number) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onFire: (active: boolean) => void;
  onAim: (active: boolean) => void;
  onJump: () => void;
  onCrouch: () => void;
  onReload: () => void;
  onSwitch: () => void;
  onGrenadeStart: () => void;
  onGrenadeRelease: () => void;
  onPause: () => void;
  onToggleView: () => void;
  onToggleMute: () => void;
  onToggleAutoAim: () => void;
  onRequestPointerLock: () => void;
  onBoardPlane: () => void;
  onJumpPlane: () => void;
  onDeployChute: () => void;
  onTogglePlaneCam: () => void;
  onSkipAirdrop: () => void;
  onHeal: () => void;
  onToggleAutoRun: () => void;
  onPing: () => void;
}

const HeadshotLogo: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <circle cx="16" cy="16" r="13.5" fill="none" stroke="#EF4444" strokeWidth="2.2" />
    <path
      d="M10 15.5c0-3.8 2.7-6.5 6-6.5s6 2.7 6 6.5c0 2.6-1.2 4.3-2.5 5.2V23h-7v-2.3C11.2 19.8 10 18.1 10 15.5Z"
      fill="#EF4444"
    />
    <circle cx="13.5" cy="15.5" r="1.7" fill="#090d13" />
    <circle cx="18.5" cy="15.5" r="1.7" fill="#090d13" />
    <path d="M16 17.5l-1 2h2l-1-2Z" fill="#090d13" />
    <line x1="16" y1="1.5" x2="16" y2="6" stroke="#FCA5A5" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="16" y1="26" x2="16" y2="30.5" stroke="#FCA5A5" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="1.5" y1="16" x2="6" y2="16" stroke="#FCA5A5" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="26" y1="16" x2="30.5" y2="16" stroke="#FCA5A5" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

const BodyShotLogo: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <path
      d="M11 6h10l3 5-2 2v12H10V13l-2-2 3-5Z"
      fill="#F8FAFC"
      stroke="#94A3B8"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="15.5" r="4.2" fill="none" stroke="#0f172a" strokeWidth="2" />
    <circle cx="16" cy="15.5" r="1.5" fill="#0f172a" />
    <line x1="16" y1="9.5" x2="16" y2="12" stroke="#0f172a" strokeWidth="1.8" />
    <line x1="16" y1="19" x2="16" y2="21.5" stroke="#0f172a" strokeWidth="1.8" />
  </svg>
);

const MedalCrest: React.FC<{ kind: 'double' | 'triple' | 'streak' | 'headshot' | 'blast' }> = ({
  kind,
}) => {
  const accent =
    kind === 'headshot' ? '#EF4444' : kind === 'blast' ? '#FB923C' : '#F59E0B';
  return (
    <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
      <polygon
        points="18,2 32,10 32,26 18,34 4,26 4,10"
        fill="rgba(10,14,20,0.9)"
        stroke={accent}
        strokeWidth="2.2"
      />
      {kind === 'blast' ? (
        <polygon
          points="18,7 21,14 28,13 23,19 27,26 19,23 15,29 14,21 7,20 13,15 11,9 17,13"
          fill={accent}
        />
      ) : (
        <polygon
          points="18,7 21,14.5 29,15 22.8,20 24.8,27.8 18,23.5 11.2,27.8 13.2,20 7,15 15,14.5"
          fill={accent}
        />
      )}
    </svg>
  );
};

function yawToHeading(yaw: number): number {
  return Math.round((((-yaw * 180) / Math.PI) % 360 + 360) % 360);
}

function headingLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  mode,
  settings,
  onJoystick,
  onLookDelta,
  onFire,
  onAim,
  onJump,
  onCrouch,
  onReload,
  onSwitch,
  onGrenadeStart,
  onGrenadeRelease,
  onPause,
  onToggleView,
  onToggleMute,
  onToggleAutoAim,
  onRequestPointerLock,
  onBoardPlane,
  onJumpPlane,
  onDeployChute,
  onTogglePlaneCam,
  onSkipAirdrop,
  onHeal,
  onToggleAutoRun,
  onPing,
}) => {
  const lookPointerRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const onFireRef = useRef(onFire);
  const onAimRef = useRef(onAim);
  onFireRef.current = onFire;
  onAimRef.current = onAim;

  useEffect(() => {
    const clear = () => {
      onFireRef.current(false);
      onAimRef.current(false);
      lookPointerRef.current = null;
    };
    window.addEventListener('blur', clear);
    window.addEventListener('mouseup', clear);
    return () => {
      window.removeEventListener('blur', clear);
      window.removeEventListener('mouseup', clear);
    };
  }, []);

  const isTouchDevice = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches
    );
  }, []);

  const showTouch =
    settings.showTouchControls === 'always' ||
    (settings.showTouchControls === 'auto' && isTouchDevice);

  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') {
      if (hud.airdropPhase === 'none') {
        if (e.button === 0) {
          onFire(true);
          if (!document.pointerLockElement) {
            onRequestPointerLock();
          }
        } else if (e.button === 2) {
          onAim(true);
        }
      }
      lookPointerRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      return;
    }
    if (lookPointerRef.current) return;
    lookPointerRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!lookPointerRef.current || lookPointerRef.current.id !== e.pointerId) return;
    const dx = e.clientX - lookPointerRef.current.x;
    const dy = e.clientY - lookPointerRef.current.y;
    lookPointerRef.current.x = e.clientX;
    lookPointerRef.current.y = e.clientY;
    onLookDelta(dx * (e.pointerType === 'touch' ? 1.45 : 1.05), dy * (e.pointerType === 'touch' ? 1.45 : 1.05));
  };

  const handleLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') {
      if (e.button === 0) onFire(false);
      else if (e.button === 2) onAim(false);
    }
    if (lookPointerRef.current?.id === e.pointerId) {
      lookPointerRef.current = null;
    }
  };

  // Minimap coordinate transform (centered on player, rotated by playerYaw)
  const hudLayout = useMemo(
    () => cloneHudLayout(settings.hudLayout),
    [settings.hudLayout]
  );
  const elStyle = (id: HudElementId): React.CSSProperties => {
    const c = hudLayout[id];
    return {
      position: 'fixed',
      left: `${c.x}%`,
      top: `${c.y}%`,
      transform: `translate(-50%, -50%) scale(${c.scale})`,
      opacity: c.opacity,
    };
  };

  const isBrMode = isBattleRoyaleMode(mode);
  const playerBlip = hud.minimapBlips.find((b) => b.kind === 'player');
  const px = playerBlip?.x || 0;
  const pz = playerBlip?.z || 0;
  const mapRadius = isBrMode ? 96 : 42;
  const cosY = Math.cos(hud.playerYaw);
  const sinY = Math.sin(hud.playerYaw);

  const worldToMap = (wx: number, wz: number) => {
    const dx = wx - px;
    const dz = wz - pz;
    const rx = dx * cosY - dz * sinY;
    const rz = dx * sinY + dz * cosY;
    return {
      x: (rx / mapRadius) * 44,
      y: (rz / mapRadius) * 44,
    };
  };

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const armorPct = Math.max(0, Math.min(100, (hud.armor / Math.max(1, hud.maxArmor)) * 100));
  const isScopedSniper = hud.aiming && hud.weaponId === 'sr25' && hud.cameraView === 'fps';

  // Special streamlined HUD for Pre-Match Waiting Island
  if (hud.airdropPhase === 'waiting') {
    return (
      <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
        <div
          className="absolute inset-y-0 right-0 left-1/3 pointer-events-auto touch-none"
          onPointerDown={handleLookDown}
          onPointerMove={handleLookMove}
          onPointerUp={handleLookUp}
          onPointerCancel={handleLookUp}
          onContextMenu={(e) => e.preventDefault()}
        />

        <div className="absolute inset-x-0 top-0 p-3 sm:p-4 flex items-start justify-between gap-2">
          <div className="px-3.5 py-2 border border-white/15 bg-[#0a0f15]/88 ss-cut-sm">
            <div className="text-[10px] font-display uppercase tracking-[0.18em] text-amber-400">
              Pre-Match Waiting Island
            </div>
            <div className="flex items-center gap-3 mt-0.5">
              <span className="font-mono-hud font-bold text-lg text-white">
                {Math.max(0, Math.ceil(hud.waitingCountdown))}s
              </span>
              <span className="text-xs font-mono-hud text-slate-300">
                {hud.waitingPlayerCount} Operators
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              onClick={onBoardPlane}
              className="ss-cut-sm px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-[#0a0e13] font-display font-bold text-xs uppercase tracking-[0.14em] cursor-pointer"
            >
              Board Plane
            </button>
            <button
              onClick={onPause}
              className="w-10 h-10 bg-[#0a0f15]/88 border border-white/15 hover:border-amber-500/60 text-slate-100 flex items-center justify-center cursor-pointer"
              aria-label="Pause"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="absolute left-4 bottom-5">
          {showTouch && <VirtualJoystick onChange={onJoystick} />}
        </div>

        {showTouch && (
          <div className="absolute right-5 bottom-6 pointer-events-auto">
            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                onJump();
              }}
              className="w-16 h-16 rounded-full border border-white/35 bg-[#0a0f15]/85 text-amber-400 font-display font-bold text-xs uppercase tracking-wider active:scale-90 cursor-pointer"
            >
              Jump
            </button>
          </div>
        )}

        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 px-3 py-1 bg-[#0a0f15]/80 border border-white/12 text-[11px] text-slate-300 whitespace-nowrap">
          Warm up before boarding · Move &amp; Jump freely
        </div>
      </div>
    );
  }

  // Dedicated Cinematic Airplane & Parachute Drop HUD
  if (hud.airdropPhase === 'plane' || hud.airdropPhase === 'freefall' || hud.airdropPhase === 'parachute') {
    const inPlane = hud.airdropPhase === 'plane';
    const isChute = hud.airdropPhase === 'parachute';
    const alt = Math.max(0, Math.min(160, Math.round(hud.altitude)));
    const spd = Math.abs(Math.round(hud.verticalSpeed));
    const altPct = Math.max(0, Math.min(100, (hud.altitude / 160) * 100));
    const inPrimeZone = !inPlane && !isChute && hud.altitude <= 95;
    const altColor = isChute ? '#38BDF8' : inPrimeZone ? '#22C55E' : '#F59E0B';

    return (
      <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
        <div
          className="absolute inset-y-0 right-0 left-1/3 pointer-events-auto touch-none"
          onPointerDown={handleLookDown}
          onPointerMove={handleLookMove}
          onPointerUp={handleLookUp}
          onPointerCancel={handleLookUp}
          onContextMenu={(e) => e.preventDefault()}
        />

        {/* Top flight telemetry strip */}
        <div className="absolute inset-x-0 top-0 p-3 sm:p-4 flex items-start justify-between gap-3">
          <div
            className="px-3.5 py-2 border ss-cut-sm min-w-[218px]"
            style={{
              background: 'rgba(9, 13, 20, 0.90)',
              borderColor: isChute
                ? 'rgba(56, 189, 248, 0.55)'
                : inPrimeZone
                  ? 'rgba(34, 197, 94, 0.65)'
                  : 'rgba(245, 158, 11, 0.55)',
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <span
                className="text-[10px] font-display font-bold uppercase tracking-[0.18em]"
                style={{ color: altColor }}
              >
                {inPlane ? 'C-130 Hercules · 30 Ops' : isChute ? 'Canopy Open · Glide' : 'Skydiving Freefall'}
              </span>
              <span className="text-[10px] font-mono-hud text-slate-400">
                AUTO 35m
              </span>
            </div>
            <div className="flex items-baseline gap-3 mt-1 font-mono-hud">
              <span className="text-xl font-extrabold text-white leading-none">
                {alt}
                <span className="text-xs text-slate-400 ml-0.5">m</span>
              </span>
              <span className="text-xs text-slate-300">{spd} m/s</span>
              {!inPlane && !isChute && (
                <span
                  className="text-[10px] font-display font-bold uppercase tracking-wider px-1.5 py-0.5 border"
                  style={{
                    color: inPrimeZone ? '#4ADE80' : '#FBBF24',
                    borderColor: inPrimeZone ? 'rgba(74,222,128,0.5)' : 'rgba(251,191,36,0.45)',
                    background: 'rgba(0,0,0,0.4)',
                  }}
                >
                  {inPrimeZone ? 'Open Now' : 'High Alt'}
                </span>
              )}
            </div>
            {inPlane && (
              <div className="mt-2">
                <div className="h-1.5 w-full bg-white/10 overflow-hidden relative">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-300"
                    style={{ width: `${Math.round(hud.planeProgress * 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[9px] font-mono-hud text-slate-400 mt-0.5">
                  <span>1 KM CORRIDOR</span>
                  <span>{Math.round(hud.planeProgress * 100)}%</span>
                  <span>END</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            {inPlane && (
              <button
                onClick={onTogglePlaneCam}
                className="ss-cut-sm px-3.5 py-2 border border-amber-500/45 hover:border-amber-400 bg-[#0a0f15]/90 text-[11px] font-display font-bold uppercase tracking-wider text-amber-300 cursor-pointer"
              >
                {hud.planeCameraInterior ? 'Exterior Cam' : 'Cabin Cam'}
              </button>
            )}
            <button
              onClick={onSkipAirdrop}
              className="ss-cut-sm px-3 py-2 border border-white/20 hover:border-amber-500 bg-[#0a0f15]/90 text-[11px] font-display font-semibold uppercase tracking-wider text-slate-200 cursor-pointer"
            >
              Skip
            </button>
            <button
              onClick={onPause}
              className="w-10 h-10 bg-[#0a0f15]/90 border border-white/15 hover:border-amber-500/60 text-slate-100 flex items-center justify-center cursor-pointer"
              aria-label="Pause"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Gaming-Style Vertical Altitude Altimeter Gauge (Right Margin) */}
        <div
          className="fixed right-3 sm:right-5 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none select-none"
          aria-label="Altitude meter"
        >
          {/* Moving current-height readout badge */}
          <div className="relative h-48 sm:h-56 w-16">
            <div
              className="absolute right-0 translate-y-1/2 px-2 py-0.5 border font-mono-hud text-[11px] font-extrabold whitespace-nowrap flex items-center gap-1"
              style={{
                bottom: `${altPct}%`,
                color: '#FFFFFF',
                background: 'rgba(9, 13, 20, 0.94)',
                borderColor: altColor,
                boxShadow: `0 0 12px ${altColor}44`,
              }}
            >
              <span style={{ color: altColor }}>▶</span>
              {alt}m
            </div>
            {/* Auto-open 35m callout tag */}
            <div
              className="absolute right-0 translate-y-1/2 text-[9px] font-mono-hud font-bold text-rose-300 bg-[#2a0c10]/90 border border-rose-500/60 px-1 py-px whitespace-nowrap"
              style={{ bottom: '22%' }}
            >
              AUTO 35m
            </div>
          </div>

          {/* Color-coded vertical gauge bar */}
          <div className="relative w-3 h-48 sm:h-56 bg-[#070b11]/92 border border-white/25 overflow-hidden">
            {/* High sky amber zone (95-160m) */}
            <div
              className="absolute inset-x-0 top-0"
              style={{ height: '41%', background: 'rgba(245, 158, 11, 0.24)' }}
            />
            {/* Prime parachute open emerald zone (35-95m) */}
            <div
              className="absolute inset-x-0"
              style={{ top: '41%', height: '37%', background: 'rgba(34, 197, 94, 0.30)' }}
            />
            {/* Danger / auto-deploy floor (0-35m) */}
            <div
              className="absolute inset-x-0 bottom-0"
              style={{ height: '22%', background: 'rgba(239, 68, 68, 0.38)' }}
            />
            {/* Filled altitude column */}
            <div
              className="absolute inset-x-0 bottom-0 transition-[height] duration-75"
              style={{ height: `${altPct}%`, backgroundColor: altColor, opacity: 0.9 }}
            />
            {/* Horizontal auto-open threshold line at 35m */}
            <div
              className="absolute inset-x-0 h-[2px] bg-white"
              style={{ bottom: '22%' }}
            />
            {/* Recommended open marker at 95m */}
            <div
              className="absolute inset-x-0 h-px bg-emerald-300/80"
              style={{ bottom: '59%' }}
            />
          </div>

          {/* Altitude tick labels */}
          <div className="hidden sm:flex flex-col justify-between h-48 sm:h-56 text-[9px] font-mono-hud text-slate-300/90 py-0.5">
            <span>160</span>
            <span>120</span>
            <span className="text-emerald-300">95</span>
            <span className="text-rose-300">35</span>
            <span>0m</span>
          </div>
        </div>

        {/* Status event banner */}
        {hud.statusBanner && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 px-4 py-1 bg-[#0a0f15]/90 border border-amber-500/60 text-amber-400 font-display font-bold text-xs uppercase tracking-[0.2em] whitespace-nowrap">
            {hud.statusBanner}
          </div>
        )}

        {/* Steer joystick during freefall/parachute */}
        {!inPlane && showTouch && (
          <div className="absolute left-4 bottom-5">
            <VirtualJoystick onChange={onJoystick} />
          </div>
        )}

        {/* Primary drop action buttons with custom SVG gaming logos */}
        <div className="fixed right-5 bottom-6 pointer-events-auto flex items-end gap-3">
          {inPlane && (
            <button
              onClick={onJumpPlane}
              className="w-24 h-24 rounded-full flex flex-col items-center justify-center gap-0.5 active:scale-92 transition-transform cursor-pointer"
              style={{
                background:
                  'radial-gradient(circle at 35% 28%, #fbbf24 0%, #d97706 58%, #5c2d02 100%)',
                boxShadow:
                  'inset 0 2px 4px rgba(255,244,204,0.82), 0 0 0 2.5px rgba(254,243,199,0.8), 0 0 0 6px rgba(10,14,20,0.6), 0 10px 24px rgba(0,0,0,0.65)',
              }}
              aria-label="Jump from transport airplane"
            >
              <svg viewBox="0 0 40 40" className="w-9 h-9">
                <path
                  d="M20 4 L23 14 L35 20 L35 23 L23 20 L23 29 L28 33 L28 35 L20 33 L12 35 L12 33 L17 29 L17 20 L5 23 L5 20 L17 14 Z"
                  fill="#170c02"
                  transform="rotate(180 20 20)"
                />
              </svg>
              <span className="font-display font-extrabold text-[11px] uppercase tracking-[0.16em] text-[#170c02] leading-none">
                Jump
              </span>
            </button>
          )}

          {hud.airdropPhase === 'freefall' && (
            <button
              onClick={onDeployChute}
              className="w-24 h-24 rounded-full flex flex-col items-center justify-center gap-0.5 active:scale-92 transition-transform cursor-pointer"
              style={{
                background: inPrimeZone
                  ? 'radial-gradient(circle at 35% 28%, #4ade80 0%, #16a34a 58%, #0c3d1e 100%)'
                  : 'radial-gradient(circle at 35% 28%, #fbbf24 0%, #b45309 58%, #451a03 100%)',
                boxShadow: inPrimeZone
                  ? 'inset 0 2px 4px rgba(220,252,231,0.85), 0 0 0 2.5px rgba(134,239,172,0.9), 0 0 0 6px rgba(10,14,20,0.6), 0 0 22px rgba(34,197,94,0.55)'
                  : 'inset 0 2px 4px rgba(255,244,204,0.75), 0 0 0 2.5px rgba(254,243,199,0.72), 0 0 0 6px rgba(10,14,20,0.6), 0 10px 22px rgba(0,0,0,0.65)',
              }}
              aria-label="Open parachute canopy"
            >
              {/* Crisp custom Parachute Canopy Logo */}
              <svg viewBox="0 0 44 44" className="w-10 h-10">
                <path
                  d="M6 20 C6 9 13 4 22 4 C31 4 38 9 38 20 Z"
                  fill="#0b150e"
                  stroke="#f8fafc"
                  strokeWidth="1.6"
                />
                <path d="M14 20 C14 11 17.5 5 22 4 C26.5 5 30 11 30 20" fill="none" stroke="#f8fafc" strokeWidth="1.4" />
                <line x1="8" y1="20" x2="22" y2="33" stroke="#0b150e" strokeWidth="1.8" />
                <line x1="15" y1="20" x2="22" y2="33" stroke="#0b150e" strokeWidth="1.5" />
                <line x1="29" y1="20" x2="22" y2="33" stroke="#0b150e" strokeWidth="1.5" />
                <line x1="36" y1="20" x2="22" y2="33" stroke="#0b150e" strokeWidth="1.8" />
                <circle cx="22" cy="34.5" r="2.6" fill="#0b150e" />
                <path d="M19 37.5 L25 37.5 L24 41 L20 41 Z" fill="#0b150e" />
              </svg>
              <span className="font-display font-extrabold text-[10px] uppercase tracking-[0.12em] text-[#07110a] leading-none">
                Open Chute
              </span>
            </button>
          )}

          {isChute && (
            <div
              className="px-4 py-2.5 border ss-cut-sm flex items-center gap-2"
              style={{
                background: 'rgba(10, 18, 28, 0.90)',
                borderColor: 'rgba(56, 189, 248, 0.65)',
              }}
            >
              <svg viewBox="0 0 32 32" className="w-6 h-6 shrink-0">
                <path d="M4 15 C4 6 10 3 16 3 C22 3 28 6 28 15 Z" fill="#38BDF8" />
                <line x1="6" y1="15" x2="16" y2="25" stroke="#BAE6FD" strokeWidth="1.5" />
                <line x1="26" y1="15" x2="16" y2="25" stroke="#BAE6FD" strokeWidth="1.5" />
                <circle cx="16" cy="26.5" r="2" fill="#F8FAFC" />
              </svg>
              <div className="text-left">
                <div className="text-[10px] font-display font-bold uppercase tracking-wider text-sky-300 leading-none">
                  Gliding
                </div>
                <div className="text-[10px] font-mono-hud text-slate-300 mt-0.5 leading-none">
                  {alt}m to ground
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 px-3 py-1 bg-[#0a0f15]/84 border border-white/14 text-[11px] text-slate-300 whitespace-nowrap">
          {inPlane
            ? 'Space Jump · V Toggle Cabin View · Nose heading straight over drop zone'
            : isChute
              ? 'Steer toward cover with Joystick / WASD'
              : 'Tap Open Chute button (or Space) · Auto-opens at 35m'}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
      {/* Right-side drag area for camera rotation and desktop mouse combat input */}
      <div
        className="absolute inset-y-0 right-0 left-1/3 pointer-events-auto touch-none"
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookUp}
        onPointerCancel={handleLookUp}
        onContextMenu={(e) => e.preventDefault()}
      />

      {/* Non-graphic directional damage edge vignette */}
      {(hud.damageFlash > 0.02 || hud.lowHealthPulse) && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle, transparent 52%, rgba(220, 48, 38, ${(
              Math.max(hud.damageFlash * 0.58, hud.lowHealthPulse ? 0.28 : 0)
            ).toFixed(2)}) 100%)`,
          }}
        />
      )}

      {/* Electric blue storm edge vignette when outside safe zone */}
      {hud.outsideZone && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle, transparent 58%, rgba(56, 189, 248, 0.34) 100%)',
          }}
        />
      )}

      {/* 3D Tactical World Ping Marker */}
      {hud.pingMarker && hud.pingMarker.visible && (
        <div
          className="fixed pointer-events-none -translate-x-1/2 -translate-y-full flex flex-col items-center gap-0.5"
          style={{
            left: `${Math.max(3, Math.min(97, hud.pingMarker.screenX))}%`,
            top: `${Math.max(8, Math.min(92, hud.pingMarker.screenY))}%`,
          }}
        >
          <span className="px-1.5 py-0.5 bg-[#090d14]/90 border border-amber-400/75 text-amber-300 font-mono-hud text-[10px] font-bold whitespace-nowrap">
            {hud.pingMarker.dist}m
          </span>
          <div className="w-2.5 h-2.5 rotate-45 bg-amber-400 border border-[#090d14]" />
        </div>
      )}

      {/* Floating projected enemy health bars */}
      {hud.enemyBars.map((eb) => {
        const pct = Math.max(0, Math.min(100, (eb.hp / Math.max(1, eb.maxHp)) * 100));
        return (
          <div
            key={eb.id}
            className="fixed pointer-events-none -translate-x-1/2 -translate-y-full flex flex-col items-center gap-0.5"
            style={{ left: `${eb.screenX}%`, top: `${eb.screenY}%` }}
          >
            <span className="text-[10px] font-display font-semibold uppercase tracking-wider text-slate-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              {eb.name}
            </span>
            <div className="w-16 h-1.5 bg-black/80 border border-white/25 overflow-hidden">
              <div
                className="h-full bg-rose-500 transition-[width] duration-75"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}

      {/* Floating 3D-to-2D Damage Popups (RED + headshot logo on headshot, WHITE + body logo on body hit) */}
      {hud.damagePopups.map((dp) => {
        const ratio = Math.max(0, Math.min(1, dp.life / Math.max(0.01, dp.maxLife)));
        const lift = (1 - ratio) * 26;
        const scale = dp.headshot ? 1.08 + Math.max(0, ratio - 0.72) * 0.65 : 0.96 + Math.max(0, ratio - 0.75) * 0.35;
        return (
          <div
            key={dp.id}
            className="fixed pointer-events-none -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 select-none"
            style={{
              left: `${dp.screenX}%`,
              top: `${dp.screenY}%`,
              opacity: Math.min(1, ratio * 1.45),
              transform: `translate(-50%, calc(-50% - ${lift}px)) scale(${scale.toFixed(2)})`,
            }}
          >
            {dp.headshot ? (
              <HeadshotLogo className="w-5 h-5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]" />
            ) : (
              <BodyShotLogo className="w-4 h-4 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]" />
            )}
            <span
              className={`font-mono-hud font-extrabold leading-none ${
                dp.headshot
                  ? 'text-xl text-rose-500 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]'
                  : 'text-base text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]'
              }`}
            >
              -{dp.amount}
            </span>
          </div>
        );
      })}

      {/* Scoped DMR optic frame overlay */}
      {isScopedSniper && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center">
          <div
            className="w-[340px] h-[340px] sm:w-[440px] sm:h-[440px] rounded-full border-2 border-slate-900/90"
            style={{ boxShadow: '0 0 0 9999px rgba(5, 8, 12, 0.82)' }}
          />
          <div className="fixed inset-x-0 top-1/2 h-px bg-black/70" />
          <div className="fixed inset-y-0 left-1/2 w-px bg-black/70" />
        </div>
      )}

      {/* Center dynamic crosshair & hit marker */}
      <div className="fixed inset-0 flex items-center justify-center pointer-events-none">
        <div className="relative w-24 h-24 flex items-center justify-center">
          {/* Center dot */}
          <div
            className={`w-1 h-1 rounded-full ${
              hud.hitMarker === 'kill' || hud.hitMarker === 'headshot'
                ? 'bg-amber-400'
                : 'bg-white'
            }`}
          />
          {/* Crosshair ticks */}
          <div
            className="absolute w-2.5 h-[2px] bg-white/90"
            style={{ transform: `translateX(-${hud.crosshairSpread + 7}px)` }}
          />
          <div
            className="absolute w-2.5 h-[2px] bg-white/90"
            style={{ transform: `translateX(${hud.crosshairSpread + 7}px)` }}
          />
          <div
            className="absolute h-2.5 w-[2px] bg-white/90"
            style={{ transform: `translateY(-${hud.crosshairSpread + 7}px)` }}
          />
          <div
            className="absolute h-2.5 w-[2px] bg-white/90"
            style={{ transform: `translateY(${hud.crosshairSpread + 7}px)` }}
          />

          {/* 360° Directional Damage Indicator Arc pointing toward shooter */}
          {hud.damageFlash > 0.04 && (
            <svg
              viewBox="0 0 120 120"
              className="absolute w-32 h-32 pointer-events-none"
              style={{
                transform: `rotate(${((-hud.damageAngle * 180) / Math.PI).toFixed(1)}deg)`,
                opacity: Math.min(1, hud.damageFlash * 1.4),
              }}
            >
              <path
                d="M40 16 A48 48 0 0 1 80 16"
                fill="none"
                stroke="#EF4444"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <polygon points="60,4 54,14 66,14" fill="#FCA5A5" />
            </svg>
          )}

          {/* Auto-Aim body lock corner brackets */}
          {hud.targetLocked && (
            <svg viewBox="0 0 64 64" className="absolute w-16 h-16">
              <g stroke="#F59E0B" strokeWidth="2.5" fill="none" strokeLinecap="square">
                <polyline points="18,8 8,8 8,18" />
                <polyline points="46,8 56,8 56,18" />
                <polyline points="8,46 8,56 18,56" />
                <polyline points="56,46 56,56 46,56" />
              </g>
            </svg>
          )}

          {/* Hitmarker X (RED on headshot, WHITE on body hit, AMBER on kill) */}
          {hud.hitMarker !== 'none' && (
            <svg viewBox="0 0 40 40" className="absolute w-11 h-11">
              <g
                stroke={
                  hud.hitMarker === 'headshot'
                    ? '#EF4444'
                    : hud.hitMarker === 'kill'
                      ? '#F59E0B'
                      : '#F8FAFC'
                }
                strokeWidth={hud.hitMarker === 'headshot' ? 3.2 : 2.3}
                strokeLinecap="square"
              >
                <line x1="7" y1="7" x2="14.5" y2="14.5" />
                <line x1="33" y1="7" x2="25.5" y2="14.5" />
                <line x1="7" y1="33" x2="14.5" y2="25.5" />
                <line x1="33" y1="33" x2="25.5" y2="25.5" />
              </g>
            </svg>
          )}

          {/* Animated Shot Logo Confirmation Badge right above crosshair */}
          {hud.shotBadge && (
            <div
              key={hud.shotBadge.id}
              className="absolute -top-14 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1 whitespace-nowrap pointer-events-none border"
              style={{
                opacity: Math.min(1, hud.shotBadge.progress * 1.8),
                transform: `translate(-50%, ${-(1 - hud.shotBadge.progress) * 10}px) scale(${(
                  0.92 + Math.min(0.22, hud.shotBadge.progress * 0.25)
                ).toFixed(2)})`,
                background:
                  hud.shotBadge.kind === 'headshot'
                    ? 'rgba(60, 12, 16, 0.9)'
                    : hud.shotBadge.kind === 'pickup'
                      ? 'rgba(12, 42, 28, 0.9)'
                      : 'rgba(12, 18, 26, 0.88)',
                borderColor:
                  hud.shotBadge.kind === 'headshot'
                    ? 'rgba(239, 68, 68, 0.85)'
                    : hud.shotBadge.kind === 'kill'
                      ? 'rgba(245, 158, 11, 0.85)'
                      : hud.shotBadge.kind === 'pickup'
                        ? 'rgba(34, 197, 94, 0.8)'
                        : 'rgba(248, 250, 252, 0.55)',
              }}
            >
              {hud.shotBadge.kind === 'headshot' ? (
                <HeadshotLogo className="w-5 h-5" />
              ) : hud.shotBadge.kind === 'pickup' ? (
                <span className="font-mono-hud font-bold text-xs text-emerald-400">+</span>
              ) : (
                <BodyShotLogo className="w-4 h-4" />
              )}
              <span
                className={`font-display font-bold text-[11px] uppercase tracking-[0.14em] ${
                  hud.shotBadge.kind === 'headshot'
                    ? 'text-rose-400'
                    : hud.shotBadge.kind === 'kill'
                      ? 'text-amber-400'
                      : hud.shotBadge.kind === 'pickup'
                        ? 'text-emerald-300'
                        : 'text-white'
                }`}
              >
                {hud.shotBadge.label}
              </span>
              {hud.shotBadge.kind !== 'pickup' && (
                <span
                  className={`font-mono-hud font-extrabold text-xs ${
                    hud.shotBadge.kind === 'headshot' ? 'text-rose-400' : 'text-white'
                  }`}
                >
                  -{hud.shotBadge.amount}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Reload progress arc near center */}
      {hud.reloading && (
        <div className="fixed left-1/2 top-[58%] -translate-x-1/2 flex flex-col items-center gap-1 pointer-events-none">
          <div className="w-24 h-1 bg-black/70 border border-white/15">
            <div
              className="h-full bg-amber-500"
              style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }}
            />
          </div>
          <span className="font-display text-[11px] uppercase tracking-[0.18em] text-amber-400">
            Reloading
          </span>
        </div>
      )}

      {/* Carryable Medkit bandage progress bar */}
      {hud.healing && (
        <div className="fixed left-1/2 top-[63%] -translate-x-1/2 flex flex-col items-center gap-1 pointer-events-none">
          <div className="w-28 h-1.5 bg-black/75 border border-emerald-400/50">
            <div
              className="h-full bg-emerald-400"
              style={{ width: `${Math.round(hud.healProgress * 100)}%` }}
            />
          </div>
          <span className="font-display text-[11px] uppercase tracking-[0.18em] text-emerald-300">
            Applying Medkit
          </span>
        </div>
      )}

      {/* Chargeable Grenade Throw Power Bar */}
      {hud.grenadeCharging && (
        <div className="fixed left-1/2 bottom-[22%] -translate-x-1/2 flex flex-col items-center gap-1 pointer-events-none">
          <div className="flex items-center justify-between w-40 text-[10px] font-display font-bold uppercase tracking-wider text-amber-300">
            <span>Throw Power</span>
            <span className="font-mono-hud">{Math.round(hud.grenadeCharge * 100)}%</span>
          </div>
          <div className="w-40 h-2 bg-[#0a0f15]/90 border border-amber-500/60 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500"
              style={{ width: `${Math.round(hud.grenadeCharge * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Status event banner (Wave, Streak, Match Start) */}
      {hud.statusBanner && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 px-5 py-1.5 bg-[#0a0f15]/88 border border-amber-500/60 text-amber-400 font-display font-bold text-sm uppercase tracking-[0.2em] pointer-events-none whitespace-nowrap">
          {hud.statusBanner}
        </div>
      )}

      {/* TOP BAR: Radar (customizable) · Timer & Score (center) · Controls (right) */}
      <div className="absolute inset-x-0 top-0 p-3 sm:p-4 flex items-start justify-center sm:justify-between gap-2">
        {/* Customizable Tactical Minimap */}
        <div
          className="flex flex-col items-center gap-1.5 pointer-events-none z-10"
          style={elStyle('minimap')}
        >
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 bg-[#0a0f15]/84 border border-white/20 rounded-full overflow-hidden">
            <svg viewBox="-50 -50 100 100" className="w-full h-full">
              <circle cx="0" cy="0" r="32" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <line x1="-48" y1="0" x2="48" y2="0" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <line x1="0" y1="-48" x2="0" y2="48" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              {/* Forward cone */}
              <polygon points="0,0 -22,-42 22,-42" fill="rgba(245,158,11,0.08)" />

              {hud.minimapBlips.map((b, idx) => {
                if (b.kind === 'player') return null;
                const dx = b.x - px;
                const dz = b.z - pz;
                // Rotate so player's forward (-Z) points up (-Y on SVG)
                const rx = dx * cosY - dz * sinY;
                const rz = dx * sinY + dz * cosY;
                const sx = Math.max(-44, Math.min(44, (rx / mapRadius) * 44));
                const sy = Math.max(-44, Math.min(44, (rz / mapRadius) * 44));
                const fill =
                  b.kind === 'ally'
                    ? '#38BDF8'
                    : b.kind === 'pickup'
                      ? '#22C55E'
                      : b.kind === 'target'
                        ? '#F59E0B'
                        : b.firing
                          ? '#FF4D4D'
                          : '#EF4444';
                return (
                  <circle
                    key={idx}
                    cx={sx}
                    cy={sy}
                    r={b.kind === 'pickup' ? 2.5 : b.firing ? 4.2 : 3.2}
                    fill={fill}
                  />
                );
              })}

              {/* Battle Royale Current Storm Ring (Blue) & Next Safe Ring (White dashed) */}
              {hud.zoneActive && (() => {
                const cur = worldToMap(hud.zoneCenterX, hud.zoneCenterZ);
                const nxt = worldToMap(hud.zoneNextCenterX, hud.zoneNextCenterZ);
                return (
                  <>
                    <circle
                      cx={cur.x}
                      cy={cur.y}
                      r={(hud.zoneRadius / mapRadius) * 44}
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="1.6"
                      opacity="0.9"
                    />
                    <circle
                      cx={nxt.x}
                      cy={nxt.y}
                      r={(hud.zoneNextRadius / mapRadius) * 44}
                      fill="none"
                      stroke="#F8FAFC"
                      strokeWidth="1"
                      strokeDasharray="2.5 2.5"
                      opacity="0.7"
                    />
                  </>
                );
              })()}

              {/* Tactical World Ping Marker on Radar */}
              {hud.pingMarker && (() => {
                const pm = worldToMap(hud.pingMarker.x, hud.pingMarker.z);
                const pxC = Math.max(-44, Math.min(44, pm.x));
                const pyC = Math.max(-44, Math.min(44, pm.y));
                return (
                  <rect
                    x={pxC - 2.6}
                    y={pyC - 2.6}
                    width="5.2"
                    height="5.2"
                    fill="#FBBF24"
                    stroke="#090D14"
                    strokeWidth="0.9"
                    transform={`rotate(45 ${pxC} ${pyC})`}
                  />
                );
              })()}

              {/* Player arrow */}
              <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#F8FAFC" />
            </svg>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 max-w-[172px]">
            <div className="text-[10px] font-mono-hud text-slate-200 bg-[#0a0f15]/82 border border-white/12 px-1.5 py-0.5 whitespace-nowrap">
              {mode === 'practice'
                ? `Targets ${hud.targetsRemaining}`
                : `Hostiles ${hud.enemiesAlive}`}
            </div>
            <div className="text-[10px] font-mono-hud text-amber-300 bg-[#0a0f15]/82 border border-amber-500/25 px-1.5 py-0.5 whitespace-nowrap">
              DMG {hud.damageDealt}
            </div>
            {hud.zoneActive && (
              <div
                className={`text-[10px] font-mono-hud font-bold px-1.5 py-0.5 border whitespace-nowrap ${
                  hud.outsideZone
                    ? 'bg-sky-950/90 border-sky-400 text-sky-300'
                    : hud.zoneShrinking
                      ? 'bg-rose-950/85 border-rose-400/70 text-rose-300'
                      : 'bg-[#0a0f15]/84 border-sky-500/40 text-sky-300'
                }`}
              >
                {hud.outsideZone
                  ? 'OUT OF ZONE'
                  : hud.zoneShrinking
                    ? `CLOSING ${formatClock(hud.zoneTimer)}`
                    : `Z${hud.zonePhase} ${formatClock(hud.zoneTimer)}`}
              </div>
            )}
          </div>
        </div>
        {/* Spacer keeps center scoreboard balanced */}
        <div className="hidden sm:block w-24 shrink-0" />

        {/* Top-Center: Live Tactical Compass Strip + Score & Timer + Kill Medal */}
        <div className="flex flex-col items-center gap-1.5">
          {(() => {
            const deg = yawToHeading(hud.playerYaw);
            const card = headingLabel(deg);
            return (
              <div className="px-3 py-0.5 bg-[#0a0f15]/78 border border-white/12 flex items-center gap-2.5 text-[10px] font-mono-hud text-slate-300">
                <span className="text-slate-500">
                  {headingLabel((deg + 315) % 360)}
                </span>
                <span className="text-amber-400 font-bold tracking-wider">
                  {card} {deg.toString().padStart(3, '0')}°
                </span>
                <span className="text-slate-500">
                  {headingLabel((deg + 45) % 360)}
                </span>
              </div>
            );
          })()}

          <div className="flex items-center gap-3 px-4 py-2 bg-[#0a0f15]/86 border border-white/15 ss-cut-sm">
          {mode === 'tdm' ? (
            <>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-sky-400 font-display uppercase tracking-wider">
                  Alpha
                </span>
                <span className="font-mono-hud font-bold text-lg text-white">
                  {hud.teamAlphaScore}
                </span>
              </div>
              <div className="h-5 w-px bg-white/15" />
              <div className="font-mono-hud font-bold text-sm sm:text-base text-amber-400 min-w-[46px] text-center">
                {formatClock(hud.timeRemaining)}
              </div>
              <div className="h-5 w-px bg-white/15" />
              <div className="flex items-center gap-2">
                <span className="font-mono-hud font-bold text-lg text-white">
                  {hud.teamBravoScore}
                </span>
                <span className="text-[11px] text-rose-400 font-display uppercase tracking-wider">
                  Bravo
                </span>
              </div>
            </>
          ) : isBrMode ? (
            <>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-emerald-400 font-display uppercase">Alive</span>
                <span className="font-mono-hud font-bold text-base text-white">
                  {hud.aliveTotal}
                </span>
              </div>
              <div className="h-5 w-px bg-white/15" />
              <div className="font-mono-hud font-bold text-sm sm:text-base text-amber-400 min-w-[46px] text-center">
                {formatClock(hud.timeRemaining)}
              </div>
              <div className="h-5 w-px bg-white/15" />
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-400 font-display uppercase">Elims</span>
                <span className="font-mono-hud font-bold text-base text-white">
                  {hud.kills}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-400 font-display uppercase">Score</span>
                <span className="font-mono-hud font-bold text-base text-white">
                  {hud.score}
                </span>
              </div>
              <div className="h-5 w-px bg-white/15" />
              <div className="font-mono-hud font-bold text-sm sm:text-base text-amber-400 min-w-[46px] text-center">
                {formatClock(hud.timeRemaining)}
              </div>
              <div className="h-5 w-px bg-white/15" />
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-400 font-display uppercase">
                  {mode === 'practice' ? 'Wave' : 'Elims'}
                </span>
                <span className="font-mono-hud font-bold text-base text-white">
                  {mode === 'practice' ? hud.wave : hud.kills}
                </span>
              </div>
            </>
          )}
          </div>

          {/* Kill Medal Crest Banner */}
          {hud.medal && (
            <div
              key={hud.medal.id}
              className="flex items-center gap-2 px-3.5 py-1.5 bg-[#0a0f15]/92 border ss-cut-sm pointer-events-none"
              style={{
                borderColor:
                  hud.medal.kind === 'headshot'
                    ? 'rgba(239,68,68,0.85)'
                    : hud.medal.kind === 'blast'
                      ? 'rgba(251,146,60,0.85)'
                      : 'rgba(245,158,11,0.85)',
                opacity: Math.min(1, hud.medal.progress * 2.2),
                transform: `scale(${(0.94 + Math.min(0.12, hud.medal.progress * 0.16)).toFixed(2)})`,
              }}
            >
              <MedalCrest kind={hud.medal.kind} />
              <span
                className={`font-display font-bold text-xs sm:text-sm uppercase tracking-[0.16em] ${
                  hud.medal.kind === 'headshot'
                    ? 'text-rose-400'
                    : hud.medal.kind === 'blast'
                      ? 'text-orange-400'
                      : 'text-amber-300'
                }`}
              >
                {hud.medal.label}
              </span>
            </div>
          )}
        </div>

        {/* Top-Right: Utility Buttons + Kill Feed */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              onClick={onToggleAutoAim}
              className={`px-2.5 h-10 border text-xs font-display font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors ${
                settings.autoAimAssist
                  ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                  : 'bg-[#0a0f15]/88 border-white/15 text-slate-400 hover:border-white/35'
              }`}
              aria-label="Toggle auto-aim body lock"
            >
              <Crosshair className="w-3.5 h-3.5" />
              Lock {settings.autoAimAssist ? 'On' : 'Off'}
            </button>
            <button
              onClick={onToggleView}
              className="px-2.5 h-10 bg-[#0a0f15]/88 border border-white/15 hover:border-amber-500/60 text-xs font-display font-semibold uppercase tracking-wider text-slate-100 flex items-center gap-1.5 cursor-pointer"
              aria-label="Toggle camera view"
            >
              <Eye className="w-3.5 h-3.5 text-amber-400" />
              {hud.cameraView.toUpperCase()}
            </button>
            <button
              onClick={onToggleMute}
              className="w-10 h-10 bg-[#0a0f15]/88 border border-white/15 hover:border-amber-500/60 text-slate-200 flex items-center justify-center cursor-pointer"
              aria-label={settings.muted ? 'Unmute audio' : 'Mute audio'}
            >
              {settings.muted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={onPause}
              className="w-10 h-10 bg-[#0a0f15]/88 border border-white/15 hover:border-amber-500/60 text-slate-100 flex items-center justify-center cursor-pointer"
              aria-label="Pause match"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Compact Kill Feed */}
          {hud.killFeed.length > 0 && (
            <div className="flex flex-col items-end gap-1 pointer-events-none">
              {hud.killFeed.map((item) => (
                <div
                  key={item.id}
                  className="px-2.5 py-1 bg-[#0a0f15]/78 border border-white/10 text-[11px] text-slate-200 whitespace-nowrap"
                >
                  <span
                    className={
                      item.killerTeam === 'alpha'
                        ? 'text-sky-400 font-semibold'
                        : item.killerTeam === 'bravo'
                          ? 'text-rose-400 font-semibold'
                          : 'text-amber-400 font-semibold'
                    }
                  >
                    {item.killer}
                  </span>
                  <span className="text-slate-400 mx-1.5">
                    {item.headshot ? 'HS' : '·'} {item.weapon} ·
                  </span>
                  <span className="text-slate-200">{item.victim}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Customizable Quick Actions Bar (Run / Heal / Ping) */}
      <div
        className="flex items-center gap-2 pointer-events-auto z-20"
        style={elStyle('actions')}
      >
        <button
          onPointerDown={(e) => {
            e.stopPropagation();
            onToggleAutoRun();
          }}
          className={`px-2.5 py-1.5 border text-[10px] font-display font-bold uppercase tracking-wider flex items-center gap-1 ss-cut-sm cursor-pointer transition-colors whitespace-nowrap ${
            hud.autoRun
              ? 'bg-amber-500/90 border-amber-300 text-[#0c0e12]'
              : 'bg-[#0a0f15]/86 border-white/20 text-slate-200 hover:border-amber-400/60'
          }`}
          aria-label="Toggle auto run"
        >
          <Play className="w-3 h-3" />
          Run
        </button>
        <button
          onPointerDown={(e) => {
            e.stopPropagation();
            onHeal();
          }}
          className={`px-2.5 py-1.5 border text-[10px] font-display font-bold uppercase tracking-wider flex items-center gap-1.5 ss-cut-sm cursor-pointer transition-colors whitespace-nowrap ${
            hud.healing
              ? 'bg-emerald-500/90 border-emerald-200 text-[#07140d]'
              : hud.medkits > 0
                ? 'bg-[#0a0f15]/86 border-emerald-400/55 text-emerald-300 hover:border-emerald-300'
                : 'bg-[#0a0f15]/72 border-white/12 text-slate-500'
          }`}
          aria-label="Use medkit"
        >
          <HeartPulse className="w-3.5 h-3.5" />
          <span>Heal</span>
          <span className="font-mono-hud text-white">{hud.medkits}</span>
        </button>
        <button
          onPointerDown={(e) => {
            e.stopPropagation();
            onPing();
          }}
          className="px-2 py-1.5 border border-amber-500/45 bg-[#0a0f15]/86 hover:border-amber-400 text-amber-300 text-[10px] font-display font-bold uppercase tracking-wider flex items-center gap-1 ss-cut-sm cursor-pointer whitespace-nowrap"
          aria-label="Place tactical ping"
        >
          <MapPin className="w-3.5 h-3.5" />
          Ping
        </button>
      </div>

      {/* Customizable Mobile Virtual Joystick */}
      {showTouch && (
        <div className="z-20 pointer-events-auto" style={elStyle('joystick')}>
          <VirtualJoystick onChange={onJoystick} />
        </div>
      )}

      {/* BOTTOM-LEFT: Health / Armor / Stamina Bar */}
      <div className="absolute left-3 sm:left-5 bottom-3 sm:bottom-5 flex flex-col items-start gap-2.5">
        <div className="w-48 sm:w-56 bg-[#0a0f15]/86 border border-white/15 p-2.5 ss-cut-sm">
          <div className="flex items-center justify-between text-xs mb-1">
            <span
              className={`font-display uppercase tracking-wider ${
                hud.sliding ? 'text-amber-300 font-bold' : 'text-slate-300'
              }`}
            >
              {hud.sliding ? 'Sliding' : hud.playerState}
            </span>
            <span className="font-mono-hud font-bold text-slate-100">
              {hud.hp}
              <span className="text-slate-400 font-normal">/{hud.maxHp}</span>
            </span>
          </div>
          <div className="h-2 w-full bg-white/10 mb-1.5 overflow-hidden">
            <div
              className={`h-full transition-[width] duration-100 ${
                hpPct < 30 ? 'bg-rose-500' : 'bg-emerald-400'
              }`}
              style={{ width: `${hpPct}%` }}
            />
          </div>
          <div className="flex items-center gap-2 mb-1">
            <div className="flex-1 h-1 bg-white/10 overflow-hidden">
              <div
                className="h-full bg-sky-400 transition-[width] duration-100"
                style={{ width: `${armorPct}%` }}
              />
            </div>
            <span className="font-mono-hud text-[10px] text-sky-300 w-7 text-right">
              {hud.armor}
            </span>
          </div>
          <div className="h-1 w-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-amber-400 transition-[width] duration-75"
              style={{ width: `${Math.max(0, Math.min(100, hud.stamina))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Customizable Touch Combat Buttons */}
      {showTouch && (
        <>
          {/* Switch Weapon */}
          <button
            onPointerDown={(e) => {
              e.stopPropagation();
              onSwitch();
            }}
            className="pointer-events-auto z-20 w-12 h-12 sm:w-13 sm:h-13 rounded-full flex flex-col items-center justify-center touch-none active:scale-90 transition-transform cursor-pointer"
            style={{
              ...elStyle('switch'),
              background:
                'radial-gradient(circle at 32% 28%, rgba(56,66,80,0.82) 0%, rgba(15,20,28,0.88) 78%)',
              boxShadow:
                'inset 0 1px 1px rgba(255,255,255,0.32), 0 0 0 1.5px rgba(255,255,255,0.3), 0 4px 10px rgba(0,0,0,0.55)',
            }}
            aria-label="Switch weapon"
          >
              <Repeat className="w-4 h-4 text-slate-100" />
              <span className="text-[8px] font-display font-bold uppercase tracking-wider text-amber-300 leading-none mt-0.5">
                {hud.activeSlot === 'primary' ? '1/2' : '2/2'}
              </span>
            </button>

            {/* Frag Grenade Throw Button (hold to charge distance & trajectory arc) */}
            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                onGrenadeStart();
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                onGrenadeRelease();
              }}
              onPointerCancel={() => onGrenadeRelease()}
              onPointerLeave={() => {
                if (hud.grenadeCharging) onGrenadeRelease();
              }}
              className="pointer-events-auto z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full flex flex-col items-center justify-center touch-none active:scale-90 transition-transform cursor-pointer"
              style={{
                ...elStyle('grenade'),
                background: hud.grenadeCharging
                  ? 'radial-gradient(circle at 32% 28%, rgba(245,158,11,0.92) 0%, rgba(120,54,8,0.96) 78%)'
                  : hud.grenades > 0
                    ? 'radial-gradient(circle at 32% 28%, rgba(72,88,58,0.88) 0%, rgba(16,22,16,0.92) 78%)'
                    : 'radial-gradient(circle at 32% 28%, rgba(44,48,54,0.7) 0%, rgba(14,18,24,0.8) 78%)',
                boxShadow:
                  hud.grenades > 0
                    ? 'inset 0 1px 1px rgba(255,255,255,0.3), 0 0 0 1.5px rgba(245,158,11,0.55), 0 4px 10px rgba(0,0,0,0.55)'
                    : 'inset 0 1px 1px rgba(255,255,255,0.16), 0 0 0 1px rgba(255,255,255,0.18)',
              }}
              aria-label="Hold to charge and release to throw frag grenade"
            >
              <svg viewBox="0 0 28 28" className="w-5 h-5">
                <rect x="12" y="3" width="4" height="4" rx="1" fill="#CBD5E1" />
                <path d="M16 5 L20 6 L19 10" fill="none" stroke="#CBD5E1" strokeWidth="1.6" strokeLinecap="round" />
                <ellipse cx="14" cy="16" rx="6.5" ry="8" fill={hud.grenades > 0 ? '#6b7e50' : '#475569'} stroke="#0f172a" strokeWidth="1.2" />
                <line x1="8" y1="15.5" x2="20" y2="15.5" stroke="#F59E0B" strokeWidth="1.6" />
              </svg>
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-[#090d13] font-mono-hud font-bold text-[10px] leading-4 text-center">
                {hud.grenades}
              </span>
            </button>

            {/* Reload Button with live circular reload progress ring */}
            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                onReload();
              }}
              className="pointer-events-auto z-20 w-13 h-13 sm:w-14 sm:h-14 rounded-full flex flex-col items-center justify-center touch-none active:scale-90 transition-transform cursor-pointer"
              style={{
                ...elStyle('reload'),
                background: hud.reloading
                  ? 'radial-gradient(circle at 32% 28%, rgba(120,76,12,0.9) 0%, rgba(30,20,8,0.92) 78%)'
                  : 'radial-gradient(circle at 32% 28%, rgba(56,66,80,0.84) 0%, rgba(15,20,28,0.88) 78%)',
                boxShadow: hud.reloading
                  ? 'inset 0 1px 2px rgba(255,215,120,0.5), 0 0 0 1.5px rgba(245,158,11,0.85), 0 4px 12px rgba(0,0,0,0.55)'
                  : 'inset 0 1px 1px rgba(255,255,255,0.35), 0 0 0 1.5px rgba(255,255,255,0.32), 0 4px 10px rgba(0,0,0,0.55)',
              }}
              aria-label="Reload weapon"
            >
              {/* Circular SVG reload progress ring */}
              <svg viewBox="0 0 48 48" className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
                <circle
                  cx="24"
                  cy="24"
                  r="21"
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="2.4"
                />
                {hud.reloading && (
                  <circle
                    cx="24"
                    cy="24"
                    r="21"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="2.8"
                    strokeDasharray={131.95}
                    strokeDashoffset={131.95 * (1 - hud.reloadProgress)}
                    strokeLinecap="round"
                  />
                )}
              </svg>
              <RefreshCw
                className={`w-4 h-4 ${hud.reloading ? 'text-amber-300' : 'text-slate-100'}`}
              />
              <span className="text-[7.5px] font-display font-bold uppercase tracking-wider text-slate-300 leading-none mt-0.5">
                {hud.ammo <= Math.ceil(hud.magSize * 0.25) ? 'LOW' : 'RLD'}
              </span>
            </button>

            {/* Crouch Button with tactical kneeling operator SVG */}
            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                onCrouch();
              }}
              className="pointer-events-auto z-20 w-13 h-13 sm:w-14 sm:h-14 rounded-full flex items-center justify-center touch-none active:scale-90 transition-transform cursor-pointer"
              style={{
                ...elStyle('crouch'),
                background: hud.crouching
                  ? 'radial-gradient(circle at 32% 28%, #f7c56a 0%, #c47e14 62%, #4a2f08 100%)'
                  : 'radial-gradient(circle at 32% 28%, rgba(56,66,80,0.84) 0%, rgba(15,20,28,0.88) 78%)',
                boxShadow: hud.crouching
                  ? 'inset 0 1px 2px rgba(255,245,200,0.75), 0 0 0 2px rgba(251,191,36,0.9), 0 4px 12px rgba(0,0,0,0.55)'
                  : 'inset 0 1px 1px rgba(255,255,255,0.35), 0 0 0 1.5px rgba(255,255,255,0.32), 0 4px 10px rgba(0,0,0,0.55)',
              }}
              aria-label="Toggle crouch"
            >
              <svg viewBox="0 0 36 36" className="w-7 h-7">
                <circle
                  cx="20"
                  cy="9"
                  r="3.2"
                  fill={hud.crouching ? '#0b0f15' : '#F1F5F9'}
                />
                <path
                  d="M19 13 L14 21 L22 23 L19 29 M14 21 L10 28 M17 16 L26 17"
                  fill="none"
                  stroke={hud.crouching ? '#0b0f15' : '#F1F5F9'}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {/* Jump Button with dynamic leaping figure & chevron SVG */}
            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                onJump();
              }}
              className="pointer-events-auto z-20 w-15 h-15 sm:w-16 sm:h-16 rounded-full flex items-center justify-center touch-none active:scale-90 transition-transform cursor-pointer"
              style={{
                ...elStyle('jump'),
                background:
                  'radial-gradient(circle at 32% 28%, rgba(62,72,88,0.86) 0%, rgba(15,20,28,0.9) 78%)',
                boxShadow:
                  'inset 0 1px 2px rgba(255,255,255,0.38), 0 0 0 1.5px rgba(255,255,255,0.38), 0 5px 12px rgba(0,0,0,0.58)',
              }}
              aria-label="Jump"
            >
              <svg viewBox="0 0 40 40" className="w-8 h-8">
                <polyline
                  points="13,13 20,6 27,13"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="21" cy="17" r="3" fill="#F1F5F9" />
                <path
                  d="M20 21 L16 27 L11 26 M20 21 L25 27 L27 33 M19 22 L12 20 M21 22 L28 19"
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {/* ADS Scope Aim Button (bottom-left of fire arc) */}
            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                onAim(true);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                onAim(false);
              }}
              onPointerCancel={() => onAim(false)}
              className="pointer-events-auto z-20 w-16 h-16 sm:w-17 sm:h-17 rounded-full flex items-center justify-center touch-none active:scale-92 transition-transform cursor-pointer"
              style={{
                ...elStyle('aim'),
                background: hud.aiming
                  ? 'radial-gradient(circle at 32% 28%, #f7c56a 0%, #c47e14 62%, #4a2f08 100%)'
                  : 'radial-gradient(circle at 32% 28%, rgba(62,72,88,0.86) 0%, rgba(15,20,28,0.9) 78%)',
                boxShadow: hud.aiming
                  ? 'inset 0 1px 2px rgba(255,245,200,0.8), 0 0 0 2px rgba(251,191,36,0.95), 0 5px 14px rgba(0,0,0,0.6)'
                  : 'inset 0 1px 2px rgba(255,255,255,0.4), 0 0 0 1.8px rgba(255,255,255,0.4), 0 5px 12px rgba(0,0,0,0.58)',
              }}
              aria-label="Aim down sights"
            >
              <svg viewBox="0 0 44 44" className="w-9 h-9">
                <circle
                  cx="22"
                  cy="22"
                  r="13"
                  fill="none"
                  stroke={hud.aiming ? '#0b0f15' : '#F1F5F9'}
                  strokeWidth="2.4"
                />
                <circle
                  cx="22"
                  cy="22"
                  r="3"
                  fill={hud.aiming ? '#0b0f15' : '#F59E0B'}
                />
                <line
                  x1="22"
                  y1="4"
                  x2="22"
                  y2="12"
                  stroke={hud.aiming ? '#0b0f15' : '#F1F5F9'}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <line
                  x1="22"
                  y1="32"
                  x2="22"
                  y2="40"
                  stroke={hud.aiming ? '#0b0f15' : '#F1F5F9'}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <line
                  x1="4"
                  y1="22"
                  x2="12"
                  y2="22"
                  stroke={hud.aiming ? '#0b0f15' : '#F1F5F9'}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <line
                  x1="32"
                  y1="22"
                  x2="40"
                  y2="22"
                  stroke={hud.aiming ? '#0b0f15' : '#F1F5F9'}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            {/* Primary Fire Trigger Button (large metallic bullet emblem) */}
            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                onFire(true);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                onFire(false);
              }}
              onPointerCancel={() => onFire(false)}
              className="pointer-events-auto z-20 w-24 h-24 sm:w-26 sm:h-26 rounded-full flex items-center justify-center touch-none active:scale-92 transition-transform cursor-pointer"
              style={{
                ...elStyle('fire'),
                background:
                  'radial-gradient(circle at 35% 28%, #fbbf24 0%, #d97706 54%, #613103 100%)',
                boxShadow:
                  'inset 0 2px 4px rgba(255,244,204,0.78), inset 0 -4px 10px rgba(40,18,0,0.65), 0 0 0 2.5px rgba(254,243,199,0.75), 0 0 0 6px rgba(10,14,20,0.55), 0 8px 20px rgba(0,0,0,0.65)',
              }}
              aria-label="Fire weapon"
            >
              {/* Recessed inner trigger ring + triple bullet emblem */}
              <div
                className="w-[74px] h-[74px] sm:w-[82px] sm:h-[82px] rounded-full flex items-center justify-center"
                style={{
                  border: '1.5px solid rgba(35,16,0,0.45)',
                  background:
                    'radial-gradient(circle at 40% 35%, rgba(255,220,130,0.28) 0%, rgba(120,52,0,0.35) 100%)',
                }}
              >
                <svg viewBox="0 0 56 56" className="w-12 h-12 sm:w-13 sm:h-13">
                  {/* Single large angled tactical bullet + motion trails */}
                  <g transform="rotate(-38 28 28)">
                    <line x1="8" y1="24" x2="18" y2="24" stroke="#180b00" strokeWidth="2.6" strokeLinecap="round" opacity="0.65" />
                    <line x1="4" y1="28" x2="16" y2="28" stroke="#180b00" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
                    <line x1="8" y1="32" x2="18" y2="32" stroke="#180b00" strokeWidth="2.6" strokeLinecap="round" opacity="0.65" />
                    <path
                      d="M21 21 H36 C44 21 50 24.5 50 28 C50 31.5 44 35 36 35 H21 Z"
                      fill="#180b00"
                    />
                    <rect x="21" y="21" width="4" height="14" fill="#3b1d02" />
                    <line x1="33" y1="21.5" x2="33" y2="34.5" stroke="#d97706" strokeWidth="1.6" />
                    <path
                      d="M26 24 H39 C43 24 46 25.5 47 26.8"
                      fill="none"
                      stroke="rgba(255,244,204,0.45)"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </g>
                </svg>
              </div>
          </button>
        </>
      )}

      {/* BOTTOM-RIGHT: Weapon & Ammo Counter */}
      <div className="absolute right-3 sm:right-5 bottom-3 sm:bottom-5 flex flex-col items-end gap-2">
        {/* Weapon & Ammo Counter */}
        <div
          className="min-w-[186px] px-3.5 py-2.5 ss-cut-sm flex items-center justify-between gap-4 border border-white/18"
          style={{
            background:
              'linear-gradient(135deg, rgba(16,22,30,0.92) 0%, rgba(10,14,20,0.92) 100%)',
          }}
        >
          <div className="text-left">
            <div className="font-display font-bold text-xs uppercase tracking-wider text-amber-400 whitespace-nowrap">
              {hud.weaponName}
            </div>
            <div className="text-[11px] text-slate-400">
              {hud.activeSlot === 'primary' ? 'Primary' : 'Sidearm'}
              {hud.combo >= 2 ? ` · ${hud.combo}x Combo` : ''}
            </div>
          </div>
          <div className="font-mono-hud text-right">
            <span
              className={`text-2xl font-bold ${
                hud.ammo <= Math.ceil(hud.magSize * 0.25)
                  ? 'text-rose-400'
                  : 'text-white'
              }`}
            >
              {hud.ammo}
            </span>
            <span className="text-xs text-slate-400 ml-1">
              /{hud.reserve >= 999 ? '∞' : hud.reserve}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
