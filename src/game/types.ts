export type GameScreen =
  | 'loading'
  | 'menu'
  | 'matchmaking'
  | 'waiting_island'
  | 'airdrop'
  | 'character_loading'
  | 'playing'
  | 'paused'
  | 'ended';

export type MenuPanel =
  | 'home'
  | 'modes'
  | 'maps'
  | 'character'
  | 'inventory'
  | 'weapons'
  | 'store'
  | 'missions'
  | 'events'
  | 'friends'
  | 'profile'
  | 'loadout'
  | 'settings';

export type GameMode = 'br' | 'ranked' | 'classic' | 'tdm' | 'ffa' | 'training' | 'practice';

export type AirdropPhase = 'none' | 'waiting' | 'plane' | 'freefall' | 'parachute' | 'landing';

export type MapId = 'city' | 'industrial' | 'outpost' | 'jungle' | 'alley';

export type QualityLevel = 'low' | 'medium' | 'high' | 'cinematic';

export type WeaponId = 'mk18' | 'vx9' | 'm870' | 'sr25' | 'm9';

export type CharacterId = 'ghost' | 'vanguard' | 'ranger' | 'sentinel' | 'viper' | 'ironclad';

export type CameraViewMode = 'tps' | 'fps';

export type BotDifficulty =
  | 'beginner'
  | 'normal'
  | 'advanced'
  | 'expert'
  | 'elite'
  | 'recruit'
  | 'operator'
  | 'veteran';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  category: 'Assault Rifle' | 'SMG' | 'Shotgun' | 'Marksman Rifle' | 'Sidearm';
  description: string;
  damage: number;
  headshotMult: number;
  fireRate: number; // shots per second
  magSize: number;
  reserveAmmo: number;
  reloadTime: number; // seconds
  range: number;
  pellets: number;
  spreadHip: number; // radians
  spreadAds: number; // radians
  recoilPitch: number; // radians per shot
  recoilYaw: number;
  adsFov: number;
  auto: boolean;
  stats: {
    damage: number;
    rate: number;
    range: number;
    mobility: number;
    control: number;
  };
}

export interface CharacterSpec {
  id: CharacterId;
  name: string;
  role: string;
  description: string;
  armorBonus: number; // max hp delta
  speedMult: number;
  palette: {
    suit: number;
    gear: number;
    accent: number;
    helmet: number;
    boots: number;
    skin: number;
    visor: number;
  };
  helmetStyle: 'tactical' | 'heavy' | 'recon' | 'specops';
}

export interface MapSpec {
  id: MapId;
  name: string;
  subtitle: string;
  description: string;
  timeOfDay: string;
  size: number;
  accentHex: string;
  skyTop: string;
  skyHorizon: string;
}

export interface ModeSpec {
  id: GameMode;
  name: string;
  shortName: string;
  description: string;
  targetScore: number;
  durationSec: number;
  enemyCount: number;
  allyCount: number;
  unlimitedAmmo?: boolean;
}

export interface LoadoutConfig {
  primary: WeaponId;
  secondary: WeaponId;
  character: CharacterId;
  grenades: number; // cosmetic tactical utility stat
  weaponSkinId?: string;
}

export interface StoreItemSpec {
  id: string;
  name: string;
  category: 'operator' | 'skin' | 'bundle';
  description: string;
  priceCredits: number;
  accentHex: string;
  characterId?: CharacterId;
  weaponSkinColor?: number;
  tag: string;
}

export interface MissionSpec {
  id: string;
  title: string;
  description: string;
  metric: 'kills' | 'headshots' | 'matches' | 'damage' | 'wins';
  target: number;
  rewardCredits: number;
  rewardXp: number;
}

export interface EventSpec {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  rewardCredits: number;
  accentHex: string;
  badge: string;
}

export interface SquadBotSpec {
  id: string;
  name: string;
  role: string;
  character: CharacterId;
  rank: string;
  kd: string;
}

export interface WeaponStoreItem {
  id: string;
  baseWeaponId: WeaponId;
  name: string;
  category: WeaponSpec['category'];
  unlockType: 'free' | 'level' | 'credits';
  requiredLevel: number;
  priceCredits: number;
  accentHex: string;
  description: string;
  slot: 'primary' | 'secondary';
  stats: WeaponSpec['stats'];
}

export interface PlayerProfile {
  callsign: string;
  credits: number;
  xp: number;
  level: number;
  rankPoints: number;
  wins: number;
  matchesPlayed: number;
  totalKills: number;
  totalHeadshots: number;
  totalDamage: number;
  ownedItems: string[];
  ownedWeapons?: string[];
  equippedPrimaryId?: string;
  equippedSecondaryId?: string;
  equippedSkinId: string;
  claimedMissions: string[];
  claimedEvents: string[];
  favoriteBots: string[];
}

export type HudElementId =
  | 'joystick'
  | 'fire'
  | 'aim'
  | 'jump'
  | 'crouch'
  | 'reload'
  | 'switch'
  | 'grenade'
  | 'actions'
  | 'minimap';

export interface HudElementTransform {
  x: number; // viewport % (0..100), center anchor
  y: number; // viewport % (0..100), center anchor
  scale: number; // 0.65..1.55
  opacity: number; // 0.3..1.0
}

export type HudLayout = Record<HudElementId, HudElementTransform>;

export interface GameSettings {
  sensitivity: number; // 0.3 to 2.0
  adsSensitivity: number; // 0.3 to 1.5
  quality: QualityLevel;
  masterVolume: number; // 0 to 1
  muted: boolean;
  invertY: boolean;
  autoAimAssist: boolean;
  cameraView: CameraViewMode;
  showTouchControls: 'auto' | 'always' | 'off';
  botDifficulty: BotDifficulty;
  hudLayout?: HudLayout;
}

export interface AABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  kind?: 'solid' | 'cover' | 'building' | 'vehicle';
}

export interface KillFeedItem {
  id: number;
  killer: string;
  victim: string;
  weapon: string;
  headshot: boolean;
  killerTeam: 'alpha' | 'bravo' | 'ffa';
  timeLeft: number;
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind: 'player' | 'ally' | 'enemy' | 'target' | 'pickup';
  yaw?: number;
  firing?: boolean;
}

export interface DamagePopup {
  id: number;
  amount: number;
  headshot: boolean;
  kill: boolean;
  screenX: number; // 0..100%
  screenY: number; // 0..100%
  life: number;
  maxLife: number;
}

export interface EnemyBar {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  screenX: number; // 0..100%
  screenY: number; // 0..100%
}

export interface ShotBanner {
  id: number;
  kind: 'headshot' | 'body' | 'kill' | 'pickup';
  amount: number;
  label: string;
  progress: number; // 0..1 remaining ratio
}

export interface KillMedal {
  id: number;
  label: string;
  kind: 'double' | 'triple' | 'streak' | 'headshot' | 'blast';
  progress: number; // 0..1 remaining ratio
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  stamina: number;
  score: number;
  teamAlphaScore: number;
  teamBravoScore: number;
  targetScore: number;
  kills: number;
  deaths: number;
  headshots: number;
  shotsFired: number;
  shotsHit: number;
  enemiesAlive: number;
  enemiesTotal: number;
  targetsRemaining: number;
  wave: number;
  combo: number;
  timeRemaining: number;
  activeSlot: 'primary' | 'secondary';
  weaponId: WeaponId;
  weaponName: string;
  ammo: number;
  magSize: number;
  reserve: number;
  reloading: boolean;
  reloadProgress: number; // 0 to 1
  switching: boolean;
  aiming: boolean;
  crouching: boolean;
  sprinting: boolean;
  grounded: boolean;
  cameraView: CameraViewMode;
  hitMarker: 'none' | 'hit' | 'headshot' | 'kill';
  damageFlash: number; // 0 to 1
  damageAngle: number; // radians relative to player forward
  crosshairSpread: number; // px
  playerState: string;
  killFeed: KillFeedItem[];
  minimapBlips: MinimapBlip[];
  playerYaw: number;
  arenaSize: number;
  streak: number;
  statusBanner: string;
  targetLocked: boolean;
  damageDealt: number;
  grenades: number;
  grenadeCharging: boolean;
  grenadeCharge: number; // 0 to 1
  damagePopups: DamagePopup[];
  enemyBars: EnemyBar[];
  shotBadge: ShotBanner | null;
  lowHealthPulse: boolean;
  sliding: boolean;
  medal: KillMedal | null;
  airdropPhase: AirdropPhase;
  waitingCountdown: number;
  waitingPlayerCount: number;
  planeProgress: number; // 0..1 across map
  altitude: number; // meters above ground
  verticalSpeed: number; // m/s
  canDeployChute: boolean;
  chuteDeployed: boolean;
  planeCameraInterior: boolean;
  aliveTotal: number;
  medkits: number;
  healing: boolean;
  healProgress: number; // 0..1
  autoRun: boolean;
  zoneActive: boolean;
  zonePhase: number;
  zoneRadius: number;
  zoneCenterX: number;
  zoneCenterZ: number;
  zoneNextRadius: number;
  zoneNextCenterX: number;
  zoneNextCenterZ: number;
  zoneTimer: number;
  zoneShrinking: boolean;
  outsideZone: boolean;
  pingMarker: {
    x: number;
    z: number;
    screenX: number;
    screenY: number;
    dist: number;
    visible: boolean;
  } | null;
}

export interface MatchResult {
  outcome: 'victory' | 'defeat' | 'complete';
  mode: GameMode;
  map: MapId;
  score: number;
  teamAlphaScore: number;
  teamBravoScore: number;
  kills: number;
  deaths: number;
  headshots: number;
  accuracy: number;
  durationSec: number;
  bestCombo: number;
  damageDealt: number;
}
