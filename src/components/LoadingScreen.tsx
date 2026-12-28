import React from 'react';

interface LoadingScreenProps {
  title: string;
  subtitle: string;
  progress: number;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  title,
  subtitle,
  progress,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090d13] text-slate-100 px-6">
      <div className="w-full max-w-md flex flex-col items-center">
        {/* Bespoke inline SVG title lockup */}
        <svg
          viewBox="0 0 420 74"
          className="w-full max-w-[360px] h-auto mb-3"
          aria-label="Shadow Strike"
        >
          <path
            d="M14 58 L30 16 L46 16 L30 58 Z"
            fill="#F59E0B"
          />
          <path
            d="M39 58 L55 16 L63 16 L47 58 Z"
            fill="#F1F5F9"
            opacity="0.9"
          />
          <text
            x="76"
            y="48"
            fill="#F1F5F9"
            fontFamily="Chakra Petch, sans-serif"
            fontSize="40"
            fontWeight="700"
            letterSpacing="4"
          >
            SHADOW
          </text>
          <text
            x="266"
            y="48"
            fill="#F59E0B"
            fontFamily="Chakra Petch, sans-serif"
            fontSize="40"
            fontWeight="700"
            letterSpacing="4"
          >
            STRIKE
          </text>
          <line x1="76" y1="60" x2="408" y2="60" stroke="#F59E0B" strokeOpacity="0.45" strokeWidth="1.5" />
        </svg>

        <p className="font-display text-sm tracking-[0.22em] text-slate-300 uppercase mb-6">
          {title}
        </p>

        <div className="w-full h-1.5 bg-white/10 overflow-hidden mb-3">
          <div
            className="h-full bg-amber-500 transition-[width] duration-150"
            style={{ width: `${clamped}%` }}
          />
        </div>

        <div className="w-full flex items-center justify-between text-xs text-slate-400">
          <span>{subtitle}</span>
          <span className="font-mono-hud text-amber-400">{clamped}%</span>
        </div>
      </div>
    </div>
  );
};
