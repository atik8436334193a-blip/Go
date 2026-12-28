import React from 'react';
import {
  Backpack,
  CalendarDays,
  ChevronLeft,
  Coins,
  Crosshair,
  MapPin,
  Play,
  Settings,
  Shield,
  ShoppingBag,
  Sliders,
  Swords,
  Target,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AI_DIFFICULTY_IDS,
  AI_PROFILES,
  CHARACTER_IDS,
  CHARACTERS,
  getRankTier,
  MAP_IDS,
  MAPS,
  MISSIONS,
  MODE_IDS,
  MODES,
  PRIMARY_WEAPON_IDS,
  SECONDARY_WEAPON_IDS,
  WEAPONS,
} from '../game/catalog';
import {
  BotDifficulty,
  GameMode,
  GameSettings,
  LoadoutConfig,
  MapId,
  MenuPanel,
  PlayerProfile,
  QualityLevel,
  WeaponId,
} from '../game/types';
import {
  EventsPanel,
  FriendsPanel,
  InventoryPanel,
  MissionsPanel,
  ProfilePanel,
  StorePanel,
} from './LobbyModals';

interface MainMenuProps {
  panel: MenuPanel;
  selectedMode: GameMode;
  selectedMap: MapId;
  loadout: LoadoutConfig;
  settings: GameSettings;
  profile: PlayerProfile;
  onPanelChange: (panel: MenuPanel) => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectMap: (map: MapId) => void;
  onUpdateLoadout: (loadout: LoadoutConfig) => void;
  onUpdateSettings: (settings: GameSettings) => void;
  onPlay: () => void;
  onBuyItem: (itemId: string) => void;
  onEquipItem: (itemId: string) => void;
  onBuyWeapon: (weaponItemId: string) => void;
  onEquipWeapon: (weaponItemId: string) => void;
  onEquipSkin: (skinId: string) => void;
  onClaimMission: (missionId: string) => void;
  onClaimEvent: (eventId: string) => void;
  onToggleFavoriteBot: (botId: string) => void;
  onUpdateCallsign: (callsign: string) => void;
  onOpenHudCustomizer: () => void;
}

const STAT_LABELS: { key: keyof typeof WEAPONS.mk18.stats; label: string }[] = [
  { key: 'damage', label: 'Damage' },
  { key: 'rate', label: 'Fire Rate' },
  { key: 'range', label: 'Range' },
  { key: 'mobility', label: 'Mobility' },
  { key: 'control', label: 'Control' },
];

export const MainMenu: React.FC<MainMenuProps> = ({
  panel,
  selectedMode,
  selectedMap,
  loadout,
  settings,
  profile,
  onPanelChange,
  onSelectMode,
  onSelectMap,
  onUpdateLoadout,
  onUpdateSettings,
  onPlay,
  onBuyItem,
  onEquipItem,
  onBuyWeapon,
  onEquipWeapon,
  onEquipSkin,
  onClaimMission,
  onClaimEvent,
  onToggleFavoriteBot,
  onUpdateCallsign,
  onOpenHudCustomizer,
}) => {
  const activeMode = MODES[selectedMode];
  const activeMap = MAPS[selectedMap];
  const activeChar = CHARACTERS[loadout.character];
  const activeWeapon = WEAPONS[loadout.primary];
  const tier = getRankTier(profile.rankPoints);

  const toggleMute = () => {
    onUpdateSettings({ ...settings, muted: !settings.muted });
  };

  const quickSelectMode = (mode: GameMode) => {
    onSelectMode(mode);
  };

  const activeAiDiff = AI_PROFILES[settings.botDifficulty]
    ? settings.botDifficulty
    : settings.botDifficulty === 'recruit'
      ? 'beginner'
      : settings.botDifficulty === 'operator'
        ? 'normal'
        : settings.botDifficulty === 'veteran'
          ? 'expert'
          : 'advanced';

  const claimableMissionsCount = MISSIONS.filter((m) => {
    if (profile.claimedMissions.includes(m.id)) return false;
    const val =
      m.metric === 'matches'
        ? profile.matchesPlayed
        : m.metric === 'kills'
          ? profile.totalKills
          : m.metric === 'headshots'
            ? profile.totalHeadshots
            : m.metric === 'damage'
              ? profile.totalDamage
              : profile.wins;
    return val >= m.target;
  }).length;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Subtle top/bottom gradient scrims for crisp readability without blurring 3D scene */}
      <div className="fixed inset-x-0 top-0 h-28 bg-gradient-to-b from-[#06090f]/86 to-transparent pointer-events-none -z-10" />
      <div className="fixed inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#06090f]/88 to-transparent pointer-events-none -z-10" />

      {/* Subtle corner tactical framing brackets around live 3D showcase */}
      {panel === 'home' && (
        <div className="fixed inset-2 sm:inset-3 pointer-events-none -z-10 opacity-45">
          <div className="absolute top-0 left-0 w-7 h-7 border-t-2 border-l-2 border-amber-400/75" />
          <div className="absolute top-0 right-0 w-7 h-7 border-t-2 border-r-2 border-amber-400/75" />
          <div className="absolute bottom-0 left-0 w-7 h-7 border-b-2 border-l-2 border-amber-400/55" />
          <div className="absolute bottom-0 right-0 w-7 h-7 border-b-2 border-r-2 border-amber-400/55" />
        </div>
      )}

      {/* Header bar: Brand left · Operator Rank Crest & Credits right */}
      <div className="flex items-center justify-between gap-3 pointer-events-auto">
        <div className="flex items-center gap-2.5 min-w-0">
          {panel !== 'home' ? (
            <button
              onClick={() => onPanelChange('home')}
              className="ss-cut-sm flex items-center gap-1.5 px-3.5 py-2 border border-amber-500/45 hover:border-amber-400 text-slate-100 text-xs font-display font-bold tracking-[0.14em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                background: 'linear-gradient(135deg, rgba(16,24,34,0.94) 0%, rgba(10,14,20,0.94) 100%)',
              }}
            >
              <ChevronLeft className="w-4 h-4 text-amber-400" />
              Lobby
            </button>
          ) : null}
          <svg
            viewBox="0 0 360 54"
            className="h-7 sm:h-9 w-auto shrink-0 drop-shadow-[0_2px_10px_rgba(245,158,11,0.22)]"
            aria-label="Shadow Strike"
          >
            <path d="M4 44 L16 10 L27 10 L15 44 Z" fill="#F59E0B" />
            <path d="M22 44 L34 10 L40 10 L28 44 Z" fill="#F1F5F9" opacity="0.95" />
            <text
              x="52"
              y="36"
              fill="#F8FAFC"
              fontFamily="Chakra Petch, sans-serif"
              fontSize="30"
              fontWeight="700"
              letterSpacing="3"
            >
              SHADOW
            </text>
            <text
              x="196"
              y="36"
              fill="#F59E0B"
              fontFamily="Chakra Petch, sans-serif"
              fontSize="30"
              fontWeight="700"
              letterSpacing="3"
            >
              STRIKE
            </text>
          </svg>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onPanelChange('profile')}
            className="hidden sm:flex items-center gap-2.5 pl-2 pr-3.5 py-1.5 border hover:border-amber-400 text-left cursor-pointer transition-all ss-cut-sm"
            style={{
              background: 'linear-gradient(135deg, rgba(16,24,34,0.92) 0%, rgba(9,13,19,0.92) 100%)',
              borderColor: `${tier.color}66`,
            }}
          >
            <svg viewBox="0 0 28 28" className="w-7 h-7 shrink-0" aria-hidden="true">
              <polygon
                points="14,2 25,8 25,20 14,26 3,20 3,8"
                fill={`${tier.color}22`}
                stroke={tier.color}
                strokeWidth="1.8"
              />
              <polygon points="14,7 19,14 14,21 9,14" fill={tier.color} />
            </svg>
            <div>
              <div className="text-[11px] font-display font-bold uppercase tracking-wider text-slate-100 leading-none">
                {profile.callsign}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] mt-1 leading-none">
                <span className="font-display font-bold" style={{ color: tier.color }}>
                  {tier.label}
                </span>
                <span className="text-slate-500">·</span>
                <span className="font-mono-hud text-slate-300">LVL {profile.level}</span>
              </div>
              <div className="w-20 h-1 bg-white/10 mt-1 overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.round(((profile.xp % 500) / 500) * 100)}%`,
                    backgroundColor: tier.color,
                  }}
                />
              </div>
            </div>
          </button>

          <button
            onClick={() => onPanelChange('store')}
            className="ss-cut-sm flex items-center gap-1.5 px-3 py-2 border border-amber-400/55 hover:border-amber-300 text-amber-300 font-mono-hud font-bold text-xs cursor-pointer transition-colors"
            style={{
              background: 'linear-gradient(135deg, rgba(46,30,8,0.88) 0%, rgba(16,13,9,0.92) 100%)',
            }}
            aria-label="Open store"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            {profile.credits}
          </button>

          <button
            onClick={toggleMute}
            className="ss-cut-sm p-2.5 border border-white/18 hover:border-amber-400 text-slate-200 cursor-pointer transition-colors"
            style={{ background: 'rgba(11,16,23,0.90)' }}
            aria-label={settings.muted ? 'Unmute audio' : 'Mute audio'}
          >
            {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Lobby Content */}
      <div className="flex-1 flex items-center justify-between gap-3 my-2 min-h-0 relative">
        {panel === 'home' ? (
          <>
            {/* Left Unique Tactical Command Rail */}
            <div className="pointer-events-auto flex flex-col gap-2 w-[224px] sm:w-[272px]">
              {/* Signature Chamfered Metallic START MATCH Button */}
              <button
                onClick={onPlay}
                className="relative overflow-hidden ss-cut w-full px-4 py-4 sm:px-5 sm:py-4.5 text-left active:scale-[0.985] cursor-pointer transition-transform group"
                style={{
                  background: 'linear-gradient(115deg, #fcd34d 0%, #f59e0b 48%, #c26408 100%)',
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.65), inset 0 -2px 0 rgba(64,28,0,0.45), 0 8px 26px rgba(245,158,11,0.34)',
                }}
              >
                {/* Decorative diagonal sheen bars */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-4 -top-4 w-14 h-24 bg-white/18 rotate-12 group-hover:translate-x-2 transition-transform"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 bottom-0 h-[3px] w-full bg-[#1a0d02]/30"
                />
                <div className="relative flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 ss-cut-sm bg-[#160c02] flex items-center justify-center shrink-0">
                      <Play className="w-4 h-4 fill-amber-400 text-amber-400 ml-0.5" />
                    </span>
                    <div>
                      <div className="font-display font-extrabold text-base sm:text-lg uppercase tracking-[0.14em] text-[#140b02] leading-none">
                        Start Match
                      </div>
                      <div className="text-[10px] font-display font-bold uppercase tracking-wider text-[#2f1804]/85 mt-1 leading-none">
                        {activeMode.name} · {activeMap.subtitle}
                      </div>
                    </div>
                  </div>
                  <span className="px-1.5 py-0.5 bg-[#140b02]/90 text-amber-300 font-mono-hud font-bold text-[10px] shrink-0">
                    {activeMode.shortName}
                  </span>
                </div>
              </button>

              {/* Color-Coded Unique Mode Selector Cards */}
              <div className="grid grid-cols-1 gap-1.5">
                <ModeQuickButton
                  icon={<Shield className="w-3.5 h-3.5" />}
                  label="Battle Royale"
                  meta="30 OPS"
                  accent="#F59E0B"
                  active={selectedMode === 'br'}
                  onClick={() => quickSelectMode('br')}
                />
                <ModeQuickButton
                  icon={<Trophy className="w-3.5 h-3.5" />}
                  label="Ranked Match"
                  meta="TIER RP"
                  accent="#38BDF8"
                  active={selectedMode === 'ranked'}
                  onClick={() => quickSelectMode('ranked')}
                />
                <ModeQuickButton
                  icon={<Swords className="w-3.5 h-3.5" />}
                  label="Classic Match"
                  meta="SQUAD"
                  accent="#34D399"
                  active={selectedMode === 'classic'}
                  onClick={() => quickSelectMode('classic')}
                />
              </div>

              {/* Compact 2x2 Unique Icon Tile Strip for Loadout & Maps */}
              <div className="grid grid-cols-2 gap-1.5 mt-0.5">
                <TileNavButton
                  icon={<User className="w-4 h-4" />}
                  label="Character"
                  meta={activeChar.name}
                  accent="#F59E0B"
                  onClick={() => onPanelChange('character')}
                />
                <TileNavButton
                  icon={<Backpack className="w-4 h-4" />}
                  label="Inventory"
                  meta={`${profile.ownedItems.length} Items`}
                  accent="#38BDF8"
                  onClick={() => onPanelChange('inventory')}
                />
                <TileNavButton
                  icon={<Crosshair className="w-4 h-4" />}
                  label="Weapons"
                  meta={activeWeapon.name}
                  accent="#F97316"
                  onClick={() => onPanelChange('weapons')}
                />
                <TileNavButton
                  icon={<MapPin className="w-4 h-4" />}
                  label="Battle Map"
                  meta={activeMap.subtitle}
                  accent="#34D399"
                  onClick={() => onPanelChange('maps')}
                />
              </div>
            </div>

            {/* Quiet Center-Bottom Pedestal Nameplate below live 3D operator */}
            <div className="hidden lg:flex flex-col items-center self-end mb-2 pointer-events-none select-none">
              <div
                className="ss-cut-sm px-5 py-1.5 border flex items-center gap-3"
                style={{
                  background: 'linear-gradient(90deg, rgba(8,12,18,0.18) 0%, rgba(10,15,22,0.86) 24%, rgba(10,15,22,0.86) 76%, rgba(8,12,18,0.18) 100%)',
                  borderColor: 'rgba(245,158,11,0.35)',
                }}
              >
                <span className="font-display font-extrabold text-sm uppercase tracking-[0.22em] text-amber-400">
                  {activeChar.name}
                </span>
                <span className="w-1 h-1 rotate-45 bg-amber-400/70" />
                <span className="font-mono-hud text-xs text-slate-200">{activeWeapon.name}</span>
                <span className="w-1 h-1 rotate-45 bg-white/35" />
                <span className="text-[11px] font-display uppercase tracking-wider text-slate-300">
                  {activeMap.timeOfDay}
                </span>
              </div>
              <div className="text-[10px] text-slate-400/80 mt-1 tracking-wider uppercase font-display">
                Drag backdrop to rotate operator
              </div>
            </div>

            {/* Right Unique Metallic Utility Dock */}
            <div className="pointer-events-auto flex flex-col gap-1.5 w-[178px] sm:w-[208px] items-end self-center">
              <div className="w-full grid grid-cols-1 gap-1.5">
                <MenuNavButton
                  icon={<ShoppingBag className="w-3.5 h-3.5" />}
                  label="Store"
                  meta="Skins"
                  accent="#F59E0B"
                  onClick={() => onPanelChange('store')}
                />
                <MenuNavButton
                  icon={<Target className="w-3.5 h-3.5" />}
                  label="Missions"
                  meta={claimableMissionsCount > 0 ? `${claimableMissionsCount} New` : `${profile.claimedMissions.length}/5`}
                  accent="#F43F5E"
                  onClick={() => onPanelChange('missions')}
                />
                <MenuNavButton
                  icon={<CalendarDays className="w-3.5 h-3.5" />}
                  label="Events"
                  meta={`${profile.claimedEvents.length}/3`}
                  accent="#34D399"
                  onClick={() => onPanelChange('events')}
                />
                <MenuNavButton
                  icon={<Users className="w-3.5 h-3.5" />}
                  label="Friends"
                  meta="AI Squad"
                  accent="#38BDF8"
                  onClick={() => onPanelChange('friends')}
                />
                <MenuNavButton
                  icon={<User className="w-3.5 h-3.5" />}
                  label="Profile"
                  meta={tier.label}
                  accent={tier.color}
                  onClick={() => onPanelChange('profile')}
                />
                <MenuNavButton
                  icon={<Swords className="w-3.5 h-3.5" />}
                  label="All Modes"
                  meta={activeMode.shortName}
                  accent="#A78BFA"
                  onClick={() => onPanelChange('modes')}
                />
                <MenuNavButton
                  icon={<Settings className="w-3.5 h-3.5" />}
                  label="Settings"
                  meta={AI_PROFILES[activeAiDiff].label.replace(' AI', '')}
                  accent="#94A3B8"
                  onClick={() => onPanelChange('settings')}
                />
              </div>
            </div>
          </>
        ) : (
          /* Translucent smoked obsidian drawer pinned to left so 3D operator stays visible right */
          <div
            className="pointer-events-auto w-full max-w-[430px] max-h-full flex flex-col border border-white/15 overflow-hidden ss-cut"
            style={{ background: 'rgba(10, 14, 18, 0.90)' }}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0">
              <h2 className="font-display font-bold text-sm sm:text-base tracking-[0.14em] uppercase text-amber-400">
                {panel === 'modes' && 'Game Modes'}
                {panel === 'maps' && 'Select Battlefield'}
                {panel === 'character' && 'Select Operator'}
                {panel === 'inventory' && 'Inventory'}
                {panel === 'weapons' && 'Armory'}
                {panel === 'loadout' && 'Tactical Loadout'}
                {panel === 'store' && 'Armory Store'}
                {panel === 'missions' && 'Combat Missions'}
                {panel === 'events' && 'Live Events'}
                {panel === 'friends' && 'Friends & AI Squad'}
                {panel === 'profile' && 'Operator Profile'}
                {panel === 'settings' && 'Settings'}
              </h2>
              <span className="text-[11px] text-slate-400">
                {panel === 'character' && activeChar.role}
                {panel === 'weapons' && activeWeapon.category}
                {panel === 'maps' && activeMap.timeOfDay}
                {panel === 'store' && `${profile.credits} Cr`}
                {panel === 'settings' && AI_PROFILES[activeAiDiff].label}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto ss-scroll p-3.5 space-y-3">
              {panel === 'modes' && (
                <>
                  {MODE_IDS.map((mId) => {
                    const m = MODES[mId];
                    const selected = mId === selectedMode;
                    return (
                      <button
                        key={mId}
                        onClick={() => onSelectMode(mId)}
                        className={`w-full text-left p-3 border cursor-pointer transition-colors ${
                          selected
                            ? 'bg-amber-500/15 border-amber-500 text-slate-100'
                            : 'bg-white/[0.03] border-white/10 hover:border-white/30 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="font-display font-bold text-sm uppercase tracking-wider">
                            {m.name}
                          </span>
                          <span className="font-mono-hud text-xs text-amber-400">
                            {m.shortName}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300/85 leading-relaxed">
                          {m.description}
                        </p>
                      </button>
                    );
                  })}
                  <button
                    onClick={() => onPanelChange('maps')}
                    className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-[#0a0e13] font-display font-bold text-xs tracking-[0.14em] uppercase cursor-pointer transition-colors"
                  >
                    Next: Select Map
                  </button>
                </>
              )}

              {panel === 'maps' && (
                <>
                  {MAP_IDS.map((mapId) => {
                    const m = MAPS[mapId];
                    const selected = mapId === selectedMap;
                    return (
                      <button
                        key={mapId}
                        onClick={() => onSelectMap(mapId)}
                        className={`w-full text-left p-3 border cursor-pointer transition-colors ${
                          selected
                            ? 'bg-amber-500/15 border-amber-500 text-slate-100'
                            : 'bg-white/[0.03] border-white/10 hover:border-white/30 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span className="font-display font-bold text-sm uppercase tracking-wide">
                            {m.name}
                          </span>
                          <span className="text-[10px] text-slate-400 whitespace-nowrap">
                            {m.timeOfDay}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300/85 leading-relaxed">
                          {m.description}
                        </p>
                      </button>
                    );
                  })}
                  <button
                    onClick={onPlay}
                    className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-[#0a0e13] font-display font-bold text-xs tracking-[0.14em] uppercase cursor-pointer transition-colors flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Start Match
                  </button>
                </>
              )}

              {panel === 'character' && (
                <div className="space-y-2">
                  {CHARACTER_IDS.map((cid) => {
                    const c = CHARACTERS[cid];
                    const selected = cid === loadout.character;
                    return (
                      <button
                        key={cid}
                        onClick={() =>
                          onUpdateLoadout({ ...loadout, character: cid })
                        }
                        className={`w-full text-left p-3 border cursor-pointer transition-colors ${
                          selected
                            ? 'bg-amber-500/15 border-amber-500'
                            : 'bg-white/[0.03] border-white/10 hover:border-white/30'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="font-display font-bold text-sm uppercase tracking-wider text-slate-100">
                            {c.name}
                          </span>
                          <span className="text-[11px] text-amber-400">
                            {c.role} · {100 + c.armorBonus} HP
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300/85 leading-relaxed">
                          {c.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              {panel === 'inventory' && (
                <InventoryPanel
                  profile={profile}
                  loadout={loadout}
                  onEquipSkin={onEquipSkin}
                  onOpenStore={() => onPanelChange('store')}
                />
              )}

              {panel === 'store' && (
                <StorePanel
                  profile={profile}
                  loadout={loadout}
                  onBuyItem={onBuyItem}
                  onEquipItem={onEquipItem}
                  onBuyWeapon={onBuyWeapon}
                  onEquipWeapon={onEquipWeapon}
                />
              )}

              {panel === 'missions' && (
                <MissionsPanel
                  profile={profile}
                  onClaimMission={onClaimMission}
                />
              )}

              {panel === 'events' && (
                <EventsPanel
                  profile={profile}
                  onClaimEvent={onClaimEvent}
                />
              )}

              {panel === 'friends' && (
                <FriendsPanel
                  profile={profile}
                  onToggleFavoriteBot={onToggleFavoriteBot}
                />
              )}

              {panel === 'profile' && (
                <ProfilePanel
                  profile={profile}
                  onUpdateCallsign={onUpdateCallsign}
                />
              )}

              {panel === 'weapons' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {PRIMARY_WEAPON_IDS.map((wid) => {
                      const w = WEAPONS[wid];
                      const selected = wid === loadout.primary;
                      return (
                        <button
                          key={wid}
                          onClick={() =>
                            onUpdateLoadout({ ...loadout, primary: wid })
                          }
                          className={`p-2.5 border text-left cursor-pointer transition-colors ${
                            selected
                              ? 'bg-amber-500/15 border-amber-500'
                              : 'bg-white/[0.03] border-white/10 hover:border-white/30'
                          }`}
                        >
                          <div className="font-display font-bold text-xs uppercase tracking-wider text-slate-100">
                            {w.name}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {w.category}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {activeWeapon.description}
                    </p>
                    <div className="space-y-1.5 pt-1">
                      {STAT_LABELS.map(({ key, label }) => (
                        <div key={key} className="flex items-center gap-3 text-xs">
                          <span className="w-20 text-slate-400">{label}</span>
                          <div className="flex-1 h-1.5 bg-white/10">
                            <div
                              className="h-full bg-amber-500 transition-[width] duration-200"
                              style={{ width: `${activeWeapon.stats[key]}%` }}
                            />
                          </div>
                          <span className="w-7 text-right font-mono-hud text-slate-200">
                            {activeWeapon.stats[key]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {panel === 'loadout' && (
                <div className="space-y-4">
                  <div>
                    <div className="text-xs text-slate-400 mb-2">Primary Weapon</div>
                    <div className="grid grid-cols-2 gap-2">
                      {PRIMARY_WEAPON_IDS.map((wid: WeaponId) => {
                        const w = WEAPONS[wid];
                        const selected = wid === loadout.primary;
                        return (
                          <button
                            key={wid}
                            onClick={() =>
                              onUpdateLoadout({ ...loadout, primary: wid })
                            }
                            className={`px-3 py-2 border text-left text-xs font-display font-semibold uppercase tracking-wide cursor-pointer ${
                              selected
                                ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                                : 'bg-white/[0.03] border-white/10 text-slate-200 hover:border-white/30'
                            }`}
                          >
                            {w.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-slate-400 mb-2">Secondary Weapon</div>
                    <div className="grid grid-cols-2 gap-2">
                      {SECONDARY_WEAPON_IDS.map((wid: WeaponId) => {
                        const w = WEAPONS[wid];
                        return (
                          <div
                            key={wid}
                            className="px-3 py-2 border border-amber-500/60 bg-amber-500/10 text-xs font-display font-semibold uppercase tracking-wide text-amber-300"
                          >
                            {w.name}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {panel === 'settings' && (
                <div className="space-y-3.5">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-300 flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-amber-400" />
                        Look Sensitivity
                      </span>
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
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-300">ADS Aim Sensitivity</span>
                      <span className="font-mono-hud text-amber-400">
                        {settings.adsSensitivity.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={1.5}
                      step={0.05}
                      value={settings.adsSensitivity}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...settings,
                          adsSensitivity: parseFloat(e.target.value),
                        })
                      }
                      className="w-full ss-range"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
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
                    <div className="text-xs text-slate-300 mb-1.5">AI Difficulty (5 Tiers)</div>
                    <div className="grid grid-cols-5 gap-1">
                      {AI_DIFFICULTY_IDS.map((d) => (
                        <button
                          key={d}
                          onClick={() =>
                            onUpdateSettings({ ...settings, botDifficulty: d as BotDifficulty })
                          }
                          className={`py-2 px-0.5 text-[10px] font-display font-bold uppercase border cursor-pointer truncate ${
                            activeAiDiff === d
                              ? 'bg-amber-500 text-[#0a0e13] border-amber-500'
                              : 'bg-white/[0.03] text-slate-300 border-white/15 hover:border-white/35'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-slate-300 mb-1.5">Graphics Quality</div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['low', 'medium', 'high', 'cinematic'] as QualityLevel[]).map(
                        (q) => (
                          <button
                            key={q}
                            onClick={() =>
                              onUpdateSettings({ ...settings, quality: q })
                            }
                            className={`py-2 text-xs font-display font-semibold uppercase tracking-wide border cursor-pointer ${
                              settings.quality === q
                                ? 'bg-amber-500 text-[#0a0e13] border-amber-500'
                                : 'bg-white/[0.03] text-slate-300 border-white/15 hover:border-white/35'
                            }`}
                          >
                            {q}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-xs text-slate-300 mb-1.5">Camera</div>
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          onClick={() => onUpdateSettings({ ...settings, cameraView: 'tps' })}
                          className={`py-1.5 text-[11px] font-display font-semibold uppercase border cursor-pointer ${
                            settings.cameraView === 'tps'
                              ? 'bg-amber-500 text-[#0a0e13] border-amber-500'
                              : 'bg-white/[0.03] text-slate-300 border-white/15'
                          }`}
                        >
                          TPS
                        </button>
                        <button
                          onClick={() => onUpdateSettings({ ...settings, cameraView: 'fps' })}
                          className={`py-1.5 text-[11px] font-display font-semibold uppercase border cursor-pointer ${
                            settings.cameraView === 'fps'
                              ? 'bg-amber-500 text-[#0a0e13] border-amber-500'
                              : 'bg-white/[0.03] text-slate-300 border-white/15'
                          }`}
                        >
                          FPS
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-slate-300 mb-1.5">Auto-Aim Lock</div>
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          onClick={() => onUpdateSettings({ ...settings, autoAimAssist: true })}
                          className={`py-1.5 text-[11px] font-display font-semibold uppercase border cursor-pointer ${
                            settings.autoAimAssist
                              ? 'bg-amber-500 text-[#0a0e13] border-amber-500'
                              : 'bg-white/[0.03] text-slate-300 border-white/15'
                          }`}
                        >
                          On
                        </button>
                        <button
                          onClick={() => onUpdateSettings({ ...settings, autoAimAssist: false })}
                          className={`py-1.5 text-[11px] font-display font-semibold uppercase border cursor-pointer ${
                            !settings.autoAimAssist
                              ? 'bg-amber-500 text-[#0a0e13] border-amber-500'
                              : 'bg-white/[0.03] text-slate-300 border-white/15'
                          }`}
                        >
                          Off
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-slate-300 mb-1.5">Touch Controls</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['auto', 'always', 'off'] as const).map((mode) => (
                        <button
                          key={mode}
                          onClick={() =>
                            onUpdateSettings({
                              ...settings,
                              showTouchControls: mode,
                            })
                          }
                          className={`py-1.5 text-xs font-display font-semibold uppercase border cursor-pointer ${
                            settings.showTouchControls === mode
                              ? 'bg-amber-500 text-[#0a0e13] border-amber-500'
                              : 'bg-white/[0.03] text-slate-300 border-white/15 hover:border-white/35'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={onOpenHudCustomizer}
                    className="w-full py-2.5 px-3 bg-amber-500/18 hover:bg-amber-500/30 border border-amber-400/70 text-amber-300 font-display font-bold text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 ss-cut-sm cursor-pointer transition-colors"
                  >
                    <Sliders className="w-4 h-4" />
                    Customize HUD Layout
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom status strip */}
      <div className="flex items-center justify-between text-[11px] text-slate-300/80 pointer-events-none gap-2">
        <span className="truncate">
          {activeMode.name} · {activeMap.name} · {AI_PROFILES[activeAiDiff].label}
        </span>
        <span className="hidden md:inline whitespace-nowrap">
          WASD Move · Hold G Grenade Arc · R Reload · V Camera · Space Jump
        </span>
      </div>
    </div>
  );
};

const ModeQuickButton: React.FC<{
  icon: React.ReactNode;
  label: string;
  meta: string;
  accent: string;
  active: boolean;
  onClick: () => void;
}> = ({ icon, label, meta, accent, active, onClick }) => (
  <button
    onClick={onClick}
    className="relative overflow-hidden ss-cut-sm w-full flex items-center justify-between px-3 py-2.5 border cursor-pointer transition-all whitespace-nowrap active:scale-[0.99]"
    style={{
      background: active
        ? `linear-gradient(90deg, ${accent}33 0%, rgba(14,20,28,0.92) 72%)`
        : 'linear-gradient(90deg, rgba(14,20,28,0.90) 0%, rgba(9,13,19,0.88) 100%)',
      borderColor: active ? accent : 'rgba(255,255,255,0.14)',
      boxShadow: active ? `inset 3px 0 0 ${accent}, 0 0 14px ${accent}22` : `inset 2px 0 0 ${accent}66`,
    }}
  >
    <span className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-[0.09em]">
      <span
        className="w-6 h-6 flex items-center justify-center shrink-0"
        style={{
          color: active ? '#0b0f15' : accent,
          backgroundColor: active ? accent : `${accent}1e`,
        }}
      >
        {icon}
      </span>
      <span className={active ? 'text-white' : 'text-slate-100'}>{label}</span>
    </span>
    <span
      className="text-[10px] font-mono-hud font-bold px-1.5 py-0.5"
      style={{
        color: active ? accent : '#94a3b8',
        backgroundColor: active ? `${accent}18` : 'rgba(255,255,255,0.05)',
      }}
    >
      {meta}
    </span>
  </button>
);

const TileNavButton: React.FC<{
  icon: React.ReactNode;
  label: string;
  meta: string;
  accent: string;
  onClick: () => void;
}> = ({ icon, label, meta, accent, onClick }) => (
  <button
    onClick={onClick}
    className="ss-cut-sm flex flex-col items-start gap-1.5 p-2.5 border border-white/14 hover:border-amber-400/65 cursor-pointer transition-all active:scale-[0.98] text-left group"
    style={{
      background: 'linear-gradient(145deg, rgba(17,24,34,0.92) 0%, rgba(9,13,19,0.90) 100%)',
      boxShadow: `inset 0 2px 0 ${accent}55`,
    }}
  >
    <div className="w-full flex items-center justify-between">
      <span
        className="w-7 h-7 flex items-center justify-center"
        style={{ color: accent, backgroundColor: `${accent}1e` }}
      >
        {icon}
      </span>
      <span className="w-1.5 h-1.5 rotate-45 opacity-60 group-hover:opacity-100" style={{ backgroundColor: accent }} />
    </div>
    <div className="min-w-0 w-full">
      <div className="text-[11px] font-display font-bold uppercase tracking-[0.08em] text-slate-100 leading-none truncate">
        {label}
      </div>
      <div className="text-[10px] text-slate-400 mt-1 leading-none truncate">{meta}</div>
    </div>
  </button>
);

const MenuNavButton: React.FC<{
  icon: React.ReactNode;
  label: string;
  meta: string;
  accent: string;
  onClick: () => void;
}> = ({ icon, label, meta, accent, onClick }) => (
  <button
    onClick={onClick}
    className="ss-cut-sm w-full flex items-center justify-between px-2.5 py-2 border border-white/12 hover:border-amber-400/60 text-slate-100 cursor-pointer transition-all active:scale-[0.99] whitespace-nowrap group"
    style={{
      background: 'linear-gradient(270deg, rgba(18,25,36,0.92) 0%, rgba(9,13,19,0.88) 100%)',
      boxShadow: `inset -2px 0 0 ${accent}88`,
    }}
  >
    <span className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-[0.08em]">
      <span
        className="w-6 h-6 flex items-center justify-center shrink-0"
        style={{ color: accent, backgroundColor: `${accent}1c` }}
      >
        {icon}
      </span>
      {label}
    </span>
    <span className="text-[10px] font-mono-hud text-slate-400 group-hover:text-slate-200 truncate max-w-[76px]">
      {meta}
    </span>
  </button>
);

