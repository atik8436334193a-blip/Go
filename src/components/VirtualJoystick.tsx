import React, { useRef, useState } from 'react';

interface VirtualJoystickProps {
  onChange: (x: number, y: number) => void;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ onChange }) => {
  const padRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const centerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [state, setState] = useState<{
    x: number;
    y: number;
    nx: number;
    ny: number;
    active: boolean;
  }>({
    x: 0,
    y: 0,
    nx: 0,
    ny: 0,
    active: false,
  });

  const maxRadius = 46;

  const updateStick = (clientX: number, clientY: number) => {
    const dx = clientX - centerRef.current.x;
    const dy = clientY - centerRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 0 ? Math.sin(angle) * clamped : 0;

    const rawNx = kx / maxRadius;
    const rawNy = -ky / maxRadius; // up is positive forward
    const dead = 0.08;
    const nx = Math.abs(rawNx) < dead ? 0 : rawNx;
    const ny = Math.abs(rawNy) < dead ? 0 : rawNy;

    setState({ x: kx, y: ky, nx, ny, active: true });
    onChange(nx, ny);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerIdRef.current = e.pointerId;
    centerRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    pointerIdRef.current = null;
    setState({ x: 0, y: 0, nx: 0, ny: 0, active: false });
    onChange(0, 0);
  };

  const sprinting = state.active && state.ny > 0.85;
  const dirAngleDeg = Math.atan2(-state.ny, state.nx) * (180 / Math.PI) + 90;

  return (
    <div
      ref={padRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-full flex items-center justify-center touch-none pointer-events-auto cursor-pointer"
      aria-label="Movement joystick"
      style={{
        background:
          'radial-gradient(circle, rgba(16,22,30,0.28) 0%, rgba(10,14,20,0.58) 72%, rgba(255,255,255,0.12) 100%)',
        boxShadow:
          'inset 0 0 0 1.5px rgba(255,255,255,0.22), inset 0 2px 10px rgba(0,0,0,0.6), 0 4px 14px rgba(0,0,0,0.45)',
      }}
    >
      {/* Tactical compass ring & directional chevrons */}
      <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full pointer-events-none">
        {/* Outer subtle tick ring */}
        <circle
          cx="60"
          cy="60"
          r="53"
          fill="none"
          stroke={state.active ? 'rgba(245,158,11,0.45)' : 'rgba(255,255,255,0.16)'}
          strokeWidth="1.2"
          strokeDasharray="3 5"
        />
        {/* Inner guide ring */}
        <circle
          cx="60"
          cy="60"
          r="34"
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1"
        />

        {/* Directional chevrons highlighting active direction */}
        <polygon
          points="60,11 54,19 66,19"
          fill={state.ny > 0.25 ? '#F59E0B' : 'rgba(255,255,255,0.34)'}
        />
        <polygon
          points="60,109 54,101 66,101"
          fill={state.ny < -0.25 ? '#F59E0B' : 'rgba(255,255,255,0.26)'}
        />
        <polygon
          points="11,60 19,54 19,66"
          fill={state.nx < -0.25 ? '#F59E0B' : 'rgba(255,255,255,0.26)'}
        />
        <polygon
          points="109,60 101,54 101,66"
          fill={state.nx > 0.25 ? '#F59E0B' : 'rgba(255,255,255,0.26)'}
        />

        {/* Active aim wedge showing thumbstick vector */}
        {state.active && Math.hypot(state.nx, state.ny) > 0.15 && (
          <g transform={`rotate(${dirAngleDeg} 60 60)`}>
            <path
              d="M 46 14 A 48 48 0 0 1 74 14"
              fill="none"
              stroke={sprinting ? '#FBBF24' : '#F59E0B'}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        )}
      </svg>

      {/* Subtle sprint lock arrow at top rim */}
      <div
        className={`absolute -top-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 text-[9px] font-display font-bold uppercase tracking-widest pointer-events-none transition-opacity duration-100 ${
          sprinting
            ? 'opacity-100 text-amber-300 bg-[#0b1017]/85 border border-amber-400/60'
            : 'opacity-55 text-slate-300'
        }`}
      >
        Sprint
      </div>

      {/* Sculpted metallic tactical thumbstick cap */}
      <div
        className="absolute w-14 h-14 sm:w-15 sm:h-15 rounded-full flex items-center justify-center pointer-events-none transition-[box-shadow] duration-100"
        style={{
          transform: `translate3d(${state.x}px, ${state.y}px, 0) scale(${state.active ? 0.96 : 1})`,
          background: state.active
            ? 'radial-gradient(circle at 35% 30%, #f5c369 0%, #c98218 48%, #473212 100%)'
            : 'radial-gradient(circle at 35% 30%, rgba(235,240,245,0.68) 0%, rgba(120,132,146,0.48) 52%, rgba(28,36,46,0.88) 100%)',
          boxShadow: state.active
            ? 'inset 0 1px 3px rgba(255,245,210,0.8), 0 0 0 2px rgba(251,191,36,0.85), 0 6px 14px rgba(0,0,0,0.6)'
            : 'inset 0 1px 2px rgba(255,255,255,0.55), 0 0 0 1.5px rgba(255,255,255,0.45), 0 6px 12px rgba(0,0,0,0.55)',
        }}
      >
        {/* Knurled inner grip ring */}
        <div
          className="w-8 h-8 rounded-full border border-dashed flex items-center justify-center"
          style={{
            borderColor: state.active ? 'rgba(20,14,4,0.55)' : 'rgba(255,255,255,0.42)',
            background: 'radial-gradient(circle, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.05) 100%)',
          }}
        >
          <div
            className="w-2.5 h-2.5 rounded-full"
            style={{
              backgroundColor: state.active ? '#1a1206' : 'rgba(255,255,255,0.65)',
            }}
          />
        </div>
      </div>
    </div>
  );
};
