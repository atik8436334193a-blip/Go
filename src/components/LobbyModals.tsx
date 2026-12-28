import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Crosshair,
  Gift,
  Lock,
  Radio,
  Shield,
  Sparkles,
  Star,
  Target,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  CHARACTERS,
  EVENTS,
  getRankTier,
  isWeaponUnlocked,
  MAPS,
  MISSIONS,
  MODES,
  SQUAD_BOTS,
  STORE_ITEMS,
  WEAPON_CATEGORIES,
  WEAPON_STORE_ITEMS,
  WEAPONS,
} from '../game/catalog';
import {
  GameMode,
  LoadoutConfig,
  MapId,
  PlayerProfile,
  WeaponSpec,
} from '../game/types';

interface MatchmakingOverlayProps {
  mode: GameMode;
  map: MapId;
  onCancel: () => void;
  onComplete: () => void;
}

export const MatchmakingOverlay: React.FC<MatchmakingOverlayProps> = ({
  mode,
  map,
  onCancel,
  onComplete,
}) => {
  const modeSpec = MODES[mode];
  const mapSpec = MAPS[map];
  const targetPlayers = Math.max(2, modeSpec.enemyCount + modeSpec.allyCount + 1);
  const [foundPlayers, setFoundPlayers] = useState(1);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [matched, setMatched] = useState(false);

  useEffect(() => {
    const start = Date.now();
    let completeTimer = 0;

    const interval = window.setInterval(() => {
      const sec = Math.floor((Date.now() - start) / 1000);
      setElapsedSec(sec);
      setFoundPlayers((prev) => {
        if (prev >= targetPlayers) return targetPlayers;
        const step = prev < targetPlayers * 0.6 ? 2 : 1;
        const next = Math.min(targetPlayers, prev + step);
        if (next >= targetPlayers) {
          window.clearInterval(interval);
          setMatched(true);
          completeTimer = window.setTimeout(() => {
            onComplete();
          }, 950);
        }
        return next;
      });
    }, 420);

    return () => {
      window.clearInterval(interval);
      if (completeTimer) window.clearTimeout(completeTimer);
    };
  }, [targetPlayers, onComplete]);

  const progress = Math.round((foundPlayers / targetPlayers) * 100);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ background: 'rgba(6, 9, 14, 0.84)' }}
    >
      <div
        className="w-full max-w-[460px] border ss-cut p-5 flex flex-col gap-4"
        style={{
          background: 'rgba(11, 16, 23, 0.94)',
          borderColor: matched ? 'rgba(34, 197, 94, 0.7)' : 'rgba(245, 158, 11, 0.5)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-display font-bold uppercase tracking-[0.2em] text-amber-400">
              {matched ? 'Match Found' : 'Local AI Matchmaking'}
            </div>
            <h2 className="font-display font-bold text-2xl uppercase tracking-wider text-slate-100 mt-0.5">
              {modeSpec.name}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {mapSpec.name} · {mapSpec.timeOfDay}
            </p>
          </div>
          {!matched && (
            <button
              onClick={onCancel}
              className="p-2 border border-white/15 hover:border-rose-400/70 text-slate-300 hover:text-rose-300 cursor-pointer transition-colors"
              aria-label="Cancel matchmaking"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Radar & Live Roster Fill */}
        <div className="flex items-center gap-4 p-3.5 border border-white/10 bg-[#080c12]">
          <div className="relative w-20 h-20 shrink-0 rounded-full border border-amber-500/35 flex items-center justify-center overflow-hidden">
            <svg viewBox="0 0 80 80" className="w-full h-full">
              <circle cx="40" cy="40" r="28" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <circle cx="40" cy="40" r="14" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <line x1="40" y1="0" x2="40" y2="80" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
              <line x1="0" y1="40" x2="80" y2="40" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
              <g className={matched ? '' : 'origin-center animate-spin'} style={{ animationDuration: '2.2s' }}>
                <path
                  d="M40 40 L40 4 A36 36 0 0 1 70 22 Z"
                  fill={matched ? 'rgba(34,197,94,0.35)' : 'rgba(245,158,11,0.32)'}
                />
              </g>
              <circle cx="40" cy="40" r="3" fill={matched ? '#22C55E' : '#F59E0B'} />
            </svg>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-display font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Radio className={`w-3.5 h-3.5 ${matched ? 'text-emerald-400' : 'text-amber-400'}`} />
                {matched ? 'Lobby Ready · Deploying' : 'Assigning AI Operators'}
              </span>
              <span className="font-mono-hud text-slate-400">
                0:{elapsedSec.toString().padStart(2, '0')}
              </span>
            </div>

            <div className="flex items-baseline gap-1.5 my-1">
              <span
                className={`font-mono-hud font-bold text-3xl leading-none ${
                  matched ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {foundPlayers}
              </span>
              <span className="font-mono-hud text-sm text-slate-400">/ {targetPlayers} Operators</span>
            </div>

            <div className="h-1.5 w-full bg-white/10 overflow-hidden mt-2">
              <div
                className={`h-full transition-[width] duration-200 ${
                  matched ? 'bg-emerald-400' : 'bg-amber-500'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Map Preview Metadata */}
        <div
          className="p-3 border border-white/10 flex items-center justify-between gap-3"
          style={{
            background: `linear-gradient(90deg, ${mapSpec.accentHex}1f 0%, rgba(12,17,24,0.6) 100%)`,
          }}
        >
          <div>
            <div className="text-[11px] text-slate-400 uppercase tracking-wider font-display">
              Drop Zone Preview
            </div>
            <div className="text-xs text-slate-200 mt-0.5">{mapSpec.subtitle}</div>
          </div>
          <span
            className="px-2.5 py-1 text-[11px] font-mono-hud font-bold border"
            style={{
              color: mapSpec.accentHex,
              borderColor: `${mapSpec.accentHex}66`,
              background: 'rgba(10,14,20,0.75)',
            }}
          >
            {mapSpec.size}m × {mapSpec.size}m
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            Offline simulation with intelligent AI bots
          </span>
          {!matched && (
            <button
              onClick={onCancel}
              className="px-4 py-2 border border-white/20 hover:border-white/45 text-xs font-display font-semibold uppercase tracking-wider text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface InventoryPanelProps {
  profile: PlayerProfile;
  loadout: LoadoutConfig;
  onEquipSkin: (skinId: string) => void;
  onOpenStore: () => void;
}

export const InventoryPanel: React.FC<InventoryPanelProps> = ({
  profile,
  loadout,
  onEquipSkin,
  onOpenStore,
}) => {
  const char = CHARACTERS[loadout.character];
  const primary = WEAPONS[loadout.primary];
  const secondary = WEAPONS[loadout.secondary];
  const ownedSkins = STORE_ITEMS.filter(
    (item) => item.category === 'skin' && profile.ownedItems.includes(item.id)
  );

  return (
    <div className="space-y-3.5">
      <div className="p-3 border border-white/10 bg-white/[0.03] flex items-center justify-between">
        <div>
          <div className="text-[10px] font-display uppercase tracking-wider text-slate-400">
            Equipped Operator
          </div>
          <div className="font-display font-bold text-sm uppercase text-slate-100 mt-0.5">
            {char.name}
          </div>
          <div className="text-[11px] text-amber-400">{char.role} · {100 + char.armorBonus} HP</div>
        </div>
        <Shield className="w-5 h-5 text-amber-400/80" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="p-2.5 border border-white/10 bg-white/[0.03]">
          <div className="text-[10px] font-display uppercase text-slate-400">Primary</div>
          <div className="font-display font-bold text-xs uppercase text-slate-100 mt-0.5">
            {primary.name}
          </div>
          <div className="text-[11px] text-slate-400">{primary.category}</div>
        </div>
        <div className="p-2.5 border border-white/10 bg-white/[0.03]">
          <div className="text-[10px] font-display uppercase text-slate-400">Sidearm</div>
          <div className="font-display font-bold text-xs uppercase text-slate-100 mt-0.5">
            {secondary.name}
          </div>
          <div className="text-[11px] text-slate-400">{secondary.category}</div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-slate-300 font-display uppercase tracking-wider">Weapon Finishes</span>
          <button
            onClick={onOpenStore}
            className="text-[11px] text-amber-400 hover:text-amber-300 underline cursor-pointer"
          >
            Get more in Store
          </button>
        </div>

        <div className="space-y-1.5">
          <button
            onClick={() => onEquipSkin('skin_default')}
            className={`w-full p-2.5 border text-left flex items-center justify-between cursor-pointer ${
              profile.equippedSkinId === 'skin_default'
                ? 'bg-amber-500/15 border-amber-500'
                : 'bg-white/[0.03] border-white/10 hover:border-white/30'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-slate-500 border border-white/25" />
              <span className="text-xs font-display font-semibold uppercase text-slate-100">
                Standard Issue Steel
              </span>
            </div>
            {profile.equippedSkinId === 'skin_default' && (
              <span className="text-[10px] font-display uppercase text-amber-400">Equipped</span>
            )}
          </button>

          {ownedSkins.map((skin) => {
            const active = profile.equippedSkinId === skin.id;
            return (
              <button
                key={skin.id}
                onClick={() => onEquipSkin(skin.id)}
                className={`w-full p-2.5 border text-left flex items-center justify-between cursor-pointer ${
                  active
                    ? 'bg-amber-500/15 border-amber-500'
                    : 'bg-white/[0.03] border-white/10 hover:border-white/30'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-3.5 h-3.5 rounded-sm border border-white/30"
                    style={{ backgroundColor: skin.accentHex }}
                  />
                  <span className="text-xs font-display font-semibold uppercase text-slate-100">
                    {skin.name}
                  </span>
                </div>
                {active && (
                  <span className="text-[10px] font-display uppercase text-amber-400">Equipped</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-2.5 border border-white/10 bg-white/[0.02] flex items-center justify-between text-xs">
        <span className="text-slate-300 flex items-center gap-1.5">
          <Crosshair className="w-3.5 h-3.5 text-amber-400" />
          Frag Grenades (Hold G to charge)
        </span>
        <span className="font-mono-hud font-bold text-amber-400">×{loadout.grenades}</span>
      </div>
    </div>
  );
};

interface StorePanelProps {
  profile: PlayerProfile;
  loadout: LoadoutConfig;
  onBuyItem: (itemId: string) => void;
  onEquipItem: (itemId: string) => void;
  onBuyWeapon: (weaponItemId: string) => void;
  onEquipWeapon: (weaponItemId: string) => void;
}

const WEAPON_MINI_STATS: { key: keyof WeaponSpec['stats']; label: string }[] = [
  { key: 'damage', label: 'DMG' },
  { key: 'rate', label: 'RATE' },
  { key: 'range', label: 'RNG' },
  { key: 'control', label: 'CTRL' },
];

export const StorePanel: React.FC<StorePanelProps> = ({
  profile,
  loadout,
  onBuyItem,
  onEquipItem,
  onBuyWeapon,
  onEquipWeapon,
}) => {
  const [storeTab, setStoreTab] = useState<'weapons' | 'cosmetics'>('weapons');
  const [catFilter, setCatFilter] = useState<'All' | WeaponSpec['category']>('All');

  const filteredWeapons =
    catFilter === 'All'
      ? WEAPON_STORE_ITEMS
      : WEAPON_STORE_ITEMS.filter((w) => w.category === catFilter);

  const unlockedCount = WEAPON_STORE_ITEMS.filter((w) =>
    isWeaponUnlocked(w, profile)
  ).length;

  return (
    <div className="space-y-3">
      {/* Balance + Level Strip */}
      <div className="flex items-center justify-between px-3 py-2 border border-amber-500/35 bg-amber-500/10">
        <div className="flex items-center gap-2">
          <span className="px-1.5 py-0.5 border border-amber-400/50 bg-[#080c12] font-mono-hud font-bold text-[10px] text-amber-300">
            LVL {profile.level}
          </span>
          <span className="text-[11px] font-display uppercase tracking-wider text-slate-200">
            {unlockedCount}/{WEAPON_STORE_ITEMS.length} Guns
          </span>
        </div>
        <span className="font-mono-hud font-bold text-sm text-amber-400 flex items-center gap-1.5">
          <Coins className="w-4 h-4" />
          {profile.credits}
        </span>
      </div>

      {/* Store Section Tabs */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          onClick={() => setStoreTab('weapons')}
          className={`py-2 text-xs font-display font-bold uppercase tracking-wider border cursor-pointer transition-colors ${
            storeTab === 'weapons'
              ? 'bg-amber-500 border-amber-400 text-[#0a0e13]'
              : 'bg-white/[0.03] border-white/15 text-slate-300 hover:border-white/35'
          }`}
        >
          Weapons
        </button>
        <button
          onClick={() => setStoreTab('cosmetics')}
          className={`py-2 text-xs font-display font-bold uppercase tracking-wider border cursor-pointer transition-colors ${
            storeTab === 'cosmetics'
              ? 'bg-amber-500 border-amber-400 text-[#0a0e13]'
              : 'bg-white/[0.03] border-white/15 text-slate-300 hover:border-white/35'
          }`}
        >
          Operators & Skins
        </button>
      </div>

      {storeTab === 'weapons' && (
        <div className="space-y-2.5">
          {/* Category Filter Chips */}
          <div className="flex flex-wrap gap-1.5">
            {(['All', ...WEAPON_CATEGORIES] as const).map((cat) => {
              const active = catFilter === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setCatFilter(cat)}
                  className={`px-2 py-1 text-[10px] font-display font-bold uppercase tracking-wider border cursor-pointer transition-colors ${
                    active
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                      : 'bg-white/[0.02] border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/25'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Weapon Store Cards */}
          <div className="space-y-2">
            {filteredWeapons.map((w) => {
              const unlocked = isWeaponUnlocked(w, profile);
              const activeId =
                w.slot === 'primary'
                  ? profile.equippedPrimaryId || `w_${loadout.primary}`
                  : profile.equippedSecondaryId || `w_${loadout.secondary}`;
              const equipped =
                unlocked &&
                activeId === w.id &&
                (w.slot === 'primary'
                  ? loadout.primary === w.baseWeaponId
                  : loadout.secondary === w.baseWeaponId);
              const canAfford = profile.credits >= w.priceCredits;

              let statusLabel = 'FREE';
              let statusClass = 'border-emerald-500/50 text-emerald-300 bg-emerald-500/10';
              if (equipped) {
                statusLabel = 'EQUIPPED';
                statusClass = 'border-emerald-400 text-emerald-200 bg-emerald-500/20';
              } else if (unlocked && w.unlockType !== 'free') {
                statusLabel = 'OWNED';
                statusClass = 'border-sky-400/50 text-sky-300 bg-sky-500/10';
              } else if (w.unlockType === 'level') {
                statusLabel = `LVL ${w.requiredLevel}`;
                statusClass = 'border-violet-400/55 text-violet-300 bg-violet-500/10';
              } else if (w.unlockType === 'credits') {
                statusLabel = `${w.priceCredits} CR`;
                statusClass = 'border-amber-400/55 text-amber-300 bg-amber-500/10';
              }

              return (
                <div
                  key={w.id}
                  className={`p-3 border flex flex-col gap-2 ${
                    equipped
                      ? 'bg-emerald-500/[0.06] border-emerald-500/50'
                      : 'bg-white/[0.03] border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/25"
                          style={{ backgroundColor: w.accentHex }}
                        />
                        <span className="font-display font-bold text-xs uppercase tracking-wide text-slate-100 truncate">
                          {w.name}
                        </span>
                      </div>
                      <div className="text-[10px] font-display uppercase tracking-wider text-slate-400 mt-0.5">
                        {w.category} · {w.slot === 'primary' ? 'Primary' : 'Sidearm'}
                      </div>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-mono-hud font-bold uppercase border whitespace-nowrap ${statusClass}`}
                    >
                      {statusLabel}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-snug">{w.description}</p>

                  {/* Mini Stat Bars */}
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                    {WEAPON_MINI_STATS.map((st) => (
                      <div key={st.key} className="flex items-center gap-1.5">
                        <span className="w-7 text-[9px] font-mono-hud text-slate-400">
                          {st.label}
                        </span>
                        <div className="flex-1 h-1 bg-white/10 overflow-hidden">
                          <div
                            className="h-full"
                            style={{
                              width: `${w.stats[st.key]}%`,
                              backgroundColor: w.accentHex,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-0.5">
                    <span className="text-[10px] font-mono-hud text-slate-400">
                      {w.unlockType === 'free'
                        ? 'Starter Issue'
                        : w.unlockType === 'level'
                        ? `Requires Level ${w.requiredLevel}`
                        : unlocked
                        ? 'Purchased'
                        : `Cost: ${w.priceCredits} Credits`}
                    </span>

                    {unlocked ? (
                      <button
                        onClick={() => onEquipWeapon(w.id)}
                        disabled={equipped}
                        className={`px-3 py-1.5 text-[11px] font-display font-bold uppercase tracking-wider border flex items-center gap-1 ${
                          equipped
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 cursor-default'
                            : 'bg-white/10 border-white/25 hover:border-amber-500 text-slate-100 cursor-pointer'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        {equipped ? 'Equipped' : 'Equip'}
                      </button>
                    ) : w.unlockType === 'level' ? (
                      <button
                        disabled
                        className="px-3 py-1.5 text-[10px] font-display font-bold uppercase tracking-wider border border-violet-400/35 bg-violet-500/10 text-violet-300/90 flex items-center gap-1 cursor-not-allowed"
                      >
                        <Lock className="w-3 h-3" />
                        Unlock @ LVL {w.requiredLevel}
                      </button>
                    ) : (
                      <button
                        onClick={() => onBuyWeapon(w.id)}
                        disabled={!canAfford}
                        className={`px-3 py-1.5 text-[11px] font-display font-bold uppercase tracking-wider flex items-center gap-1 ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-[#0a0e13] cursor-pointer'
                            : 'bg-white/5 border border-white/10 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? (
                          <Coins className="w-3 h-3" />
                        ) : (
                          <Lock className="w-3 h-3" />
                        )}
                        {canAfford ? `Buy · ${w.priceCredits} CR` : `${w.priceCredits} CR`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {storeTab === 'cosmetics' && (
        <div className="space-y-2.5">
          {STORE_ITEMS.map((item) => {
            const owned = profile.ownedItems.includes(item.id);
            const equipped = profile.equippedSkinId === item.id;
            const canAfford = profile.credits >= item.priceCredits;
            return (
              <div
                key={item.id}
                className="p-3 border border-white/10 bg-white/[0.03] flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.accentHex }}
                      />
                      <span className="font-display font-bold text-xs uppercase tracking-wide text-slate-100">
                        {item.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <span className="text-[10px] font-display uppercase tracking-wider text-slate-400 whitespace-nowrap border border-white/10 px-1.5 py-0.5">
                    {item.tag}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="font-mono-hud text-xs text-amber-300 flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5" />
                    {item.priceCredits}
                  </span>
                  {owned ? (
                    <button
                      onClick={() => onEquipItem(item.id)}
                      className={`px-3 py-1.5 text-[11px] font-display font-bold uppercase tracking-wider border cursor-pointer flex items-center gap-1 ${
                        equipped
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                          : 'bg-white/10 border-white/25 hover:border-amber-500 text-slate-100'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                      {equipped ? 'Equipped' : item.characterId ? 'Select Operator' : 'Equip'}
                    </button>
                  ) : (
                    <button
                      onClick={() => onBuyItem(item.id)}
                      disabled={!canAfford}
                      className={`px-3 py-1.5 text-[11px] font-display font-bold uppercase tracking-wider flex items-center gap-1 ${
                        canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-[#0a0e13] cursor-pointer'
                          : 'bg-white/5 border border-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {canAfford ? (
                        <Sparkles className="w-3 h-3" />
                      ) : (
                        <Lock className="w-3 h-3" />
                      )}
                      {canAfford ? 'Unlock' : 'Need Credits'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface MissionsPanelProps {
  profile: PlayerProfile;
  onClaimMission: (missionId: string) => void;
}

export const MissionsPanel: React.FC<MissionsPanelProps> = ({
  profile,
  onClaimMission,
}) => {
  const getMetric = (metric: (typeof MISSIONS)[number]['metric']) => {
    switch (metric) {
      case 'matches':
        return profile.matchesPlayed;
      case 'kills':
        return profile.totalKills;
      case 'headshots':
        return profile.totalHeadshots;
      case 'damage':
        return profile.totalDamage;
      case 'wins':
        return profile.wins;
    }
  };

  return (
    <div className="space-y-2.5">
      {MISSIONS.map((m) => {
        const val = getMetric(m.metric);
        const pct = Math.min(100, Math.round((val / m.target) * 100));
        const done = val >= m.target;
        const claimed = profile.claimedMissions.includes(m.id);

        return (
          <div
            key={m.id}
            className="p-3 border border-white/10 bg-white/[0.03] space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 font-display font-bold text-xs uppercase text-slate-100">
                  <Target className="w-3.5 h-3.5 text-amber-400" />
                  {m.title}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">{m.description}</p>
              </div>
              <span className="font-mono-hud text-[11px] text-slate-300 whitespace-nowrap">
                {Math.min(val, m.target)}/{m.target}
              </span>
            </div>

            <div className="h-1.5 w-full bg-white/10 overflow-hidden">
              <div
                className={`h-full transition-[width] duration-200 ${
                  done ? 'bg-emerald-400' : 'bg-amber-500'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono-hud text-amber-300">
                +{m.rewardCredits} Cr · +{m.rewardXp} XP
              </span>
              {claimed ? (
                <span className="text-[11px] font-display uppercase text-emerald-400 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  Claimed
                </span>
              ) : done ? (
                <button
                  onClick={() => onClaimMission(m.id)}
                  className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-[#090d13] font-display font-bold text-[11px] uppercase tracking-wider cursor-pointer"
                >
                  Claim
                </button>
              ) : (
                <span className="text-[10px] font-display uppercase text-slate-500">
                  In Progress
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface EventsPanelProps {
  profile: PlayerProfile;
  onClaimEvent: (eventId: string) => void;
}

export const EventsPanel: React.FC<EventsPanelProps> = ({
  profile,
  onClaimEvent,
}) => (
  <div className="space-y-2.5">
    {EVENTS.map((ev) => {
      const claimed = profile.claimedEvents.includes(ev.id);
      return (
        <div
          key={ev.id}
          className="p-3.5 border border-white/10 space-y-2"
          style={{
            background: `linear-gradient(120deg, ${ev.accentHex}18 0%, rgba(12,17,24,0.8) 100%)`,
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-display uppercase tracking-wider" style={{ color: ev.accentHex }}>
                {ev.subtitle}
              </div>
              <div className="font-display font-bold text-sm uppercase text-slate-100 mt-0.5">
                {ev.title}
              </div>
            </div>
            <span className="px-2 py-0.5 text-[10px] font-display uppercase border border-white/15 text-slate-200 whitespace-nowrap">
              {ev.badge}
            </span>
          </div>
          <p className="text-[11px] text-slate-300/85 leading-relaxed">{ev.description}</p>
          <div className="flex items-center justify-between pt-1">
            <span className="font-mono-hud text-xs text-amber-300 flex items-center gap-1">
              <Gift className="w-3.5 h-3.5" />
              +{ev.rewardCredits} Credits
            </span>
            {claimed ? (
              <span className="text-[11px] font-display uppercase text-emerald-400 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                Claimed
              </span>
            ) : (
              <button
                onClick={() => onClaimEvent(ev.id)}
                className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-[#0a0e13] font-display font-bold text-[11px] uppercase tracking-wider cursor-pointer"
              >
                Claim Crate
              </button>
            )}
          </div>
        </div>
      );
    })}
  </div>
);

interface FriendsPanelProps {
  profile: PlayerProfile;
  onToggleFavoriteBot: (botId: string) => void;
}

export const FriendsPanel: React.FC<FriendsPanelProps> = ({
  profile,
  onToggleFavoriteBot,
}) => (
  <div className="space-y-2.5">
    <div className="px-3 py-2 border border-white/10 bg-white/[0.03] text-[11px] text-slate-300 flex items-center gap-2">
      <Users className="w-4 h-4 text-amber-400 shrink-0" />
      <span>Offline AI Squad Roster — pin favorite tactical bots for your squad.</span>
    </div>

    {SQUAD_BOTS.map((bot) => {
      const pinned = profile.favoriteBots.includes(bot.id);
      return (
        <div
          key={bot.id}
          className="p-3 border border-white/10 bg-white/[0.03] flex items-center justify-between gap-2"
        >
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-xs uppercase text-slate-100">
                {bot.name}
              </span>
              <span className="text-[10px] font-mono-hud text-amber-400">{bot.rank}</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {bot.role} · {CHARACTERS[bot.character].name} · K/D {bot.kd}
            </div>
          </div>

          <button
            onClick={() => onToggleFavoriteBot(bot.id)}
            className={`px-2.5 py-1.5 border text-[10px] font-display font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer ${
              pinned
                ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                : 'bg-white/[0.03] border-white/15 hover:border-white/35 text-slate-300'
            }`}
          >
            <Star className={`w-3 h-3 ${pinned ? 'fill-amber-400 text-amber-400' : ''}`} />
            {pinned ? 'Pinned' : 'Pin'}
          </button>
        </div>
      );
    })}
  </div>
);

interface ProfilePanelProps {
  profile: PlayerProfile;
  onUpdateCallsign: (callsign: string) => void;
}

export const ProfilePanel: React.FC<ProfilePanelProps> = ({
  profile,
  onUpdateCallsign,
}) => {
  const [draft, setDraft] = useState(profile.callsign);
  const tier = getRankTier(profile.rankPoints);
  const xpIntoLevel = profile.xp % 500;
  const xpPct = Math.round((xpIntoLevel / 500) * 100);
  const unlockedWeaponsCount = WEAPON_STORE_ITEMS.filter((w) =>
    isWeaponUnlocked(w, profile)
  ).length;
  const nextLevel = profile.level + 1;
  const nextLevelUnlocks = WEAPON_STORE_ITEMS.filter(
    (w) => w.unlockType === 'level' && w.requiredLevel === nextLevel
  );

  return (
    <div className="space-y-3.5">
      {/* Operator Identity & Metallic Level Hex Badge */}
      <div className="p-3.5 border border-amber-500/35 bg-gradient-to-r from-amber-500/10 via-white/[0.03] to-white/[0.02] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-11 h-11 shrink-0 flex items-center justify-center border"
            style={{ borderColor: tier.color, background: `${tier.color}1e` }}
          >
            <User className="w-5 h-5" style={{ color: tier.color }} />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-base uppercase tracking-wider text-slate-100 truncate">
              {profile.callsign}
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-display font-bold" style={{ color: tier.color }}>
                {tier.label}
              </span>
              <span className="font-mono-hud text-slate-400">{profile.rankPoints} RP</span>
            </div>
          </div>
        </div>

        {/* Metallic Hex Level Crest */}
        <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 64 64" className="absolute inset-0 w-full h-full">
            <polygon
              points="32,3 58,18 58,46 32,61 6,46 6,18"
              fill="#0c121b"
              stroke="#F59E0B"
              strokeWidth="2.5"
            />
            <polygon
              points="32,8 53,20.5 53,43.5 32,56 11,43.5 11,20.5"
              fill="rgba(245,158,11,0.12)"
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="1"
            />
          </svg>
          <div className="relative text-center leading-none">
            <div className="text-[8px] font-display font-bold uppercase tracking-[0.14em] text-amber-300">
              LVL
            </div>
            <div className="font-mono-hud font-bold text-lg text-slate-100">
              {profile.level}
            </div>
          </div>
        </div>
      </div>

      {/* Level XP Progress */}
      <div className="p-2.5 border border-white/10 bg-white/[0.03] space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-display font-semibold uppercase tracking-wider text-amber-300">
            Level {profile.level} → Level {nextLevel}
          </span>
          <span className="font-mono-hud text-slate-200">{xpIntoLevel} / 500 XP</span>
        </div>
        <div className="h-2 w-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-600 to-amber-400 transition-[width] duration-300"
            style={{ width: `${xpPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span>Total XP: {profile.xp}</span>
          <span>{500 - xpIntoLevel} XP to next level</span>
        </div>
      </div>

      {/* Next Level Weapon Unlocks Preview */}
      {nextLevelUnlocks.length > 0 && (
        <div className="p-2.5 border border-violet-400/35 bg-violet-500/10 space-y-1.5">
          <div className="text-[10px] font-display font-bold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
            <Lock className="w-3 h-3" />
            Unlocks at Level {nextLevel}
          </div>
          <div className="space-y-1">
            {nextLevelUnlocks.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between text-[11px] text-slate-200"
              >
                <span className="flex items-center gap-1.5 font-display font-semibold uppercase">
                  <span
                    className="w-2 h-2 rounded-sm"
                    style={{ backgroundColor: w.accentHex }}
                  />
                  {w.name}
                </span>
                <span className="text-[10px] text-slate-400">{w.category}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="text-[11px] text-slate-400 block mb-1">Operator Callsign</label>
        <div className="flex gap-2">
          <input
            type="text"
            maxLength={14}
            value={draft}
            onChange={(e) => setDraft(e.target.value.toUpperCase())}
            className="flex-1 px-3 py-2 bg-[#080c12] border border-white/15 focus:border-amber-500 outline-none text-xs font-mono-hud text-slate-100"
          />
          <button
            onClick={() => {
              const cleaned = draft.trim() || 'STRIKER-01';
              onUpdateCallsign(cleaned);
            }}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-[#0a0e13] font-display font-bold text-xs uppercase tracking-wider cursor-pointer"
          >
            Save
          </button>
        </div>
      </div>

      {/* Career Stats + Weapons Unlocked */}
      <div className="grid grid-cols-2 gap-2">
        <div className="p-2.5 border border-amber-500/30 bg-amber-500/[0.06] col-span-2 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-display uppercase text-amber-300">
              Weapons Unlocked
            </div>
            <div className="font-mono-hud font-bold text-lg text-slate-100">
              {unlockedWeaponsCount} / {WEAPON_STORE_ITEMS.length}
            </div>
          </div>
          <Crosshair className="w-5 h-5 text-amber-400/80" />
        </div>
        <StatBox icon={<Award className="w-3.5 h-3.5 text-amber-400" />} label="Wins" value={profile.wins} />
        <StatBox label="Matches" value={profile.matchesPlayed} />
        <StatBox label="Eliminations" value={profile.totalKills} />
        <StatBox label="Headshots" value={profile.totalHeadshots} />
      </div>
      <div className="p-2.5 border border-white/10 bg-white/[0.03] flex items-center justify-between text-xs">
        <span className="text-slate-400">Career Damage</span>
        <span className="font-mono-hud font-bold text-slate-100">{profile.totalDamage}</span>
      </div>
    </div>
  );
};

const StatBox: React.FC<{ icon?: React.ReactNode; label: string; value: number }> = ({
  icon,
  label,
  value,
}) => (
  <div className="p-2.5 border border-white/10 bg-white/[0.03]">
    <div className="text-[10px] font-display uppercase text-slate-400 flex items-center gap-1">
      {icon}
      {label}
    </div>
    <div className="font-mono-hud font-bold text-lg text-slate-100 mt-0.5">{value}</div>
  </div>
);
