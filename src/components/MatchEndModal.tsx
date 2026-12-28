import React from 'react';
import { Home, RotateCcw } from 'lucide-react';
import { MAPS, MODES } from '../game/catalog';
import { MatchResult } from '../game/types';

interface MatchEndModalProps {
  result: MatchResult;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

export const MatchEndModal: React.FC<MatchEndModalProps> = ({
  result,
  onPlayAgain,
  onMainMenu,
}) => {
  const modeSpec = MODES[result.mode];
  const mapSpec = MAPS[result.map];

  const heading =
    result.outcome === 'victory'
      ? 'Victory'
      : result.outcome === 'defeat'
        ? 'Defeat'
        : 'Session Complete';

  const headingColor =
    result.outcome === 'victory'
      ? 'text-amber-400'
      : result.outcome === 'defeat'
        ? 'text-rose-400'
        : 'text-sky-400';

  return (
    <div className="fixed inset-0 z-30 bg-[#05080c]/78 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#0c1118] border border-white/15 p-6 sm:p-7 ss-cut">
        <div className="text-center mb-5">
          <h2
            className={`font-display font-bold text-3xl sm:text-4xl uppercase tracking-[0.18em] ${headingColor}`}
          >
            {heading}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {modeSpec.name} · {mapSpec.name}
          </p>
        </div>

        {result.mode === 'tdm' && (
          <div className="flex items-center justify-center gap-6 py-3 mb-5 border-y border-white/10">
            <div className="text-center">
              <div className="text-[11px] font-display uppercase text-sky-400">
                Alpha Squad
              </div>
              <div className="font-mono-hud font-bold text-2xl text-white">
                {result.teamAlphaScore}
              </div>
            </div>
            <div className="text-xs text-slate-500 font-display uppercase">vs</div>
            <div className="text-center">
              <div className="text-[11px] font-display uppercase text-rose-400">
                Bravo Squad
              </div>
              <div className="font-mono-hud font-bold text-2xl text-white">
                {result.teamBravoScore}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 mb-3">
          <StatTile label="Score" value={result.score} />
          <StatTile
            label={result.mode === 'practice' ? 'Targets Hit' : 'Eliminations'}
            value={result.kills}
          />
          <StatTile label="Headshots" value={result.headshots} />
          <StatTile label="Accuracy" value={`${result.accuracy}%`} />
          <StatTile label="Best Combo" value={`${result.bestCombo}x`} />
          <StatTile label="Deaths" value={result.deaths} />
        </div>
        <div className="bg-amber-500/10 border border-amber-500/35 px-4 py-2.5 mb-6 flex items-center justify-between">
          <span className="text-xs font-display uppercase tracking-wider text-amber-300">
            Total Damage Dealt
          </span>
          <span className="font-mono-hud font-bold text-xl text-white">
            {result.damageDealt}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onPlayAgain}
            className="py-3 bg-amber-500 hover:bg-amber-400 text-[#0a0e13] font-display font-bold text-sm uppercase tracking-[0.14em] flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Play Again
          </button>
          <button
            onClick={onMainMenu}
            className="py-3 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-slate-100 font-display font-semibold text-sm uppercase tracking-[0.12em] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};

const StatTile: React.FC<{ label: string; value: string | number }> = ({
  label,
  value,
}) => (
  <div className="bg-white/[0.03] border border-white/10 p-3 text-center">
    <div className="text-[11px] text-slate-400 uppercase tracking-wider">
      {label}
    </div>
    <div className="font-mono-hud font-bold text-xl text-slate-100 mt-0.5">
      {value}
    </div>
  </div>
);
