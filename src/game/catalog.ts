import {
  CharacterId,
  CharacterSpec,
  EventSpec,
  GameMode,
  GameSettings,
  LoadoutConfig,
  MapId,
  MapSpec,
  MissionSpec,
  ModeSpec,
  PlayerProfile,
  SquadBotSpec,
  StoreItemSpec,
  WeaponId,
  WeaponSpec,
} from './types';

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  mk18: {
    id: 'mk18',
    name: 'MK-18 Carbine',
    category: 'Assault Rifle',
    description:
      'Modular tactical carbine balanced for mid-range urban firefights with crisp burst control.',
    damage: 24,
    headshotMult: 2.1,
    fireRate: 9.2,
    magSize: 30,
    reserveAmmo: 150,
    reloadTime: 1.75,
    range: 130,
    pellets: 1,
    spreadHip: 0.022,
    spreadAds: 0.004,
    recoilPitch: 0.011,
    recoilYaw: 0.0045,
    adsFov: 44,
    auto: true,
    stats: { damage: 64, rate: 74, range: 72, mobility: 68, control: 76 },
  },
  vx9: {
    id: 'vx9',
    name: 'VX-9 SMG',
    category: 'SMG',
    description:
      'Compact high-velocity submachine gun built for aggressive flanking and close-quarters clears.',
    damage: 17,
    headshotMult: 1.85,
    fireRate: 13.5,
    magSize: 36,
    reserveAmmo: 180,
    reloadTime: 1.45,
    range: 75,
    pellets: 1,
    spreadHip: 0.032,
    spreadAds: 0.01,
    recoilPitch: 0.009,
    recoilYaw: 0.007,
    adsFov: 50,
    auto: true,
    stats: { damage: 44, rate: 94, range: 42, mobility: 92, control: 70 },
  },
  m870: {
    id: 'm870',
    name: 'M870 Breacher',
    category: 'Shotgun',
    description:
      'Pump-action tactical shotgun firing an eight-pellet spread capable of clearing corners in one blast.',
    damage: 14,
    headshotMult: 1.5,
    fireRate: 1.45,
    magSize: 8,
    reserveAmmo: 48,
    reloadTime: 2.1,
    range: 36,
    pellets: 8,
    spreadHip: 0.075,
    spreadAds: 0.048,
    recoilPitch: 0.045,
    recoilYaw: 0.016,
    adsFov: 52,
    auto: false,
    stats: { damage: 96, rate: 26, range: 24, mobility: 72, control: 42 },
  },
  sr25: {
    id: 'sr25',
    name: 'SR-25 Marksman',
    category: 'Marksman Rifle',
    description:
      'Precision semi-auto designated marksman rifle fitted with a variable optic for long sightlines.',
    damage: 58,
    headshotMult: 2.4,
    fireRate: 2.4,
    magSize: 10,
    reserveAmmo: 60,
    reloadTime: 2.05,
    range: 180,
    pellets: 1,
    spreadHip: 0.04,
    spreadAds: 0.001,
    recoilPitch: 0.032,
    recoilYaw: 0.006,
    adsFov: 26,
    auto: false,
    stats: { damage: 92, rate: 38, range: 96, mobility: 54, control: 68 },
  },
  m9: {
    id: 'm9',
    name: 'M9 Sidearm',
    category: 'Sidearm',
    description:
      'Reliable tactical backup pistol with fast draw speed when your primary runs dry.',
    damage: 20,
    headshotMult: 2.0,
    fireRate: 5.5,
    magSize: 15,
    reserveAmmo: 90,
    reloadTime: 1.2,
    range: 65,
    pellets: 1,
    spreadHip: 0.025,
    spreadAds: 0.006,
    recoilPitch: 0.016,
    recoilYaw: 0.005,
    adsFov: 52,
    auto: false,
    stats: { damage: 46, rate: 62, range: 38, mobility: 96, control: 82 },
  },
};

export const PRIMARY_WEAPON_IDS: WeaponId[] = ['mk18', 'vx9', 'm870', 'sr25'];
export const SECONDARY_WEAPON_IDS: WeaponId[] = ['m9'];

export const CHARACTERS: Record<CharacterId, CharacterSpec> = {
  ghost: {
    id: 'ghost',
    name: 'Specter',
    role: 'Covert Recon',
    description:
      'Low-profile urban infiltrator wearing matte charcoal armor plates and polarized amber optics.',
    armorBonus: 0,
    speedMult: 1.04,
    palette: {
      suit: 0x262d35,
      gear: 0x1a1f24,
      accent: 0xc27d2e,
      helmet: 0x232930,
      boots: 0x17191c,
      skin: 0xb98a6c,
      visor: 0x1d2530,
    },
    helmetStyle: 'specops',
  },
  vanguard: {
    id: 'vanguard',
    name: 'Vanguard',
    role: 'Assault Lead',
    description:
      'Frontline desert breacher equipped with khaki ballistic vest and desert-tan helmet rig.',
    armorBonus: 15,
    speedMult: 1.0,
    palette: {
      suit: 0x766752,
      gear: 0x4b4235,
      accent: 0x9c824a,
      helmet: 0x6b5d47,
      boots: 0x2c241b,
      skin: 0xc79875,
      visor: 0x262119,
    },
    helmetStyle: 'tactical',
  },
  ranger: {
    id: 'ranger',
    name: 'Ranger',
    role: 'Field Marksman',
    description:
      'Long-range scout clad in weathered olive woodland fatigues with dual-band comms headset.',
    armorBonus: 0,
    speedMult: 1.08,
    palette: {
      suit: 0x3f4c3a,
      gear: 0x2b3326,
      accent: 0x8b6f47,
      helmet: 0x354030,
      boots: 0x201d18,
      skin: 0x8d5e42,
      visor: 0x1e241b,
    },
    helmetStyle: 'recon',
  },
  sentinel: {
    id: 'sentinel',
    name: 'Sentinel',
    role: 'Heavy Support',
    description:
      'Reinforced urban specialist outfitted with layered slate shoulder armor and heavy chest rig.',
    armorBonus: 35,
    speedMult: 0.94,
    palette: {
      suit: 0x363d47,
      gear: 0x242830,
      accent: 0x9a4d32,
      helmet: 0x2f3540,
      boots: 0x181b20,
      skin: 0xd0a486,
      visor: 0x18202c,
    },
    helmetStyle: 'heavy',
  },
  viper: {
    id: 'viper',
    name: 'Viper',
    role: 'Jungle Recon',
    description:
      'Stealth specialist wrapped in moss-toned ghillie scrim and dark leaf-camo armor built for deep foliage ambushes.',
    armorBonus: 5,
    speedMult: 1.07,
    palette: {
      suit: 0x2f432b,
      gear: 0x1e2c1b,
      accent: 0x5c7a3d,
      helmet: 0x283823,
      boots: 0x1b1a14,
      skin: 0xa47858,
      visor: 0x182b18,
    },
    helmetStyle: 'recon',
  },
  ironclad: {
    id: 'ironclad',
    name: 'Ironclad',
    role: 'Iron Juggernaut',
    description:
      'Armored assault unit encased in brushed riveted steel plate with heavy jaw-shield helmet and high ballistic rating.',
    armorBonus: 45,
    speedMult: 0.91,
    palette: {
      suit: 0x454c54,
      gear: 0x2b3036,
      accent: 0x8f98a3,
      helmet: 0x4c545e,
      boots: 0x1c1f24,
      skin: 0xc29373,
      visor: 0x1f2833,
    },
    helmetStyle: 'heavy',
  },
};

export const CHARACTER_IDS: CharacterId[] = [
  'ghost',
  'vanguard',
  'ranger',
  'sentinel',
  'viper',
  'ironclad',
];

export const MAPS: Record<MapId, MapSpec> = {
  city: {
    id: 'city',
    name: 'Sector 04 — Abandoned City',
    subtitle: 'Urban Crossroads',
    description:
      'Dusk settles across a derelict downtown intersection lined with concrete barriers, abandoned sedans, and multi-story offices.',
    timeOfDay: 'Golden Dusk',
    size: 84,
    accentHex: '#F59E0B',
    skyTop: '#24344c',
    skyHorizon: '#c88c5c',
  },
  industrial: {
    id: 'industrial',
    name: 'Yard 09 — Industrial Depot',
    subtitle: 'Warehouses & Containers',
    description:
      'Tight steel lanes between corrugated warehouses, stacked freight containers, fuel tanks, and parked cargo trucks.',
    timeOfDay: 'Overcast Amber',
    size: 88,
    accentHex: '#E07A3C',
    skyTop: '#2c3944',
    skyHorizon: '#9ea5ab',
  },
  outpost: {
    id: 'outpost',
    name: 'FOB Kestrel — Military Outpost',
    subtitle: 'Tactical Compound',
    description:
      'Open-range highland base anchored by watchtowers, sandbag bunkers, radar arrays, and a central landing pad.',
    timeOfDay: 'Late Afternoon',
    size: 92,
    accentHex: '#B68A4C',
    skyTop: '#2b4d78',
    skyHorizon: '#d9b589',
  },
  jungle: {
    id: 'jungle',
    name: 'Emerald Gorge — Deep Jungle',
    subtitle: 'Foliage, Bunkers & Tractor',
    description:
      'Dense mossy canopy hiding ruined concrete bunkers, wooden watchtower, sandbag trails, and an abandoned utility tractor.',
    timeOfDay: 'Misty Morning',
    size: 90,
    accentHex: '#4ADE80',
    skyTop: '#24453c',
    skyHorizon: '#9fc0a4',
  },
  alley: {
    id: 'alley',
    name: 'Old Quarter — Narrow Gali',
    subtitle: 'Brick Alleys & Iron Shutters',
    description:
      'Tight close-quarters gali streets framed by weathered brick walls, rolled iron shutters, hanging cables, balconies, and market stalls.',
    timeOfDay: 'Amber Dusk',
    size: 76,
    accentHex: '#F97316',
    skyTop: '#262d3d',
    skyHorizon: '#d4844a',
  },
};

export const MAP_IDS: MapId[] = ['city', 'industrial', 'outpost', 'jungle', 'alley'];

export const MODES: Record<GameMode, ModeSpec> = {
  br: {
    id: 'br',
    name: 'Battle Royale',
    shortName: 'BR · 30',
    description:
      'Board the realistic C-130 Hercules, drop across a ~1 km battlefield, and outlast 29 AI operators.',
    targetScore: 30,
    durationSec: 480,
    enemyCount: 29,
    allyCount: 0,
  },
  ranked: {
    id: 'ranked',
    name: 'Ranked Match',
    shortName: 'RNK · 30',
    description:
      'High-stakes 30-operator competitive Battle Royale airdrop against veteran AI. Earn RP to climb tiers.',
    targetScore: 30,
    durationSec: 480,
    enemyCount: 29,
    allyCount: 0,
  },
  classic: {
    id: 'classic',
    name: 'Classic Match',
    shortName: 'CLS · 30',
    description:
      'Full 30-operator island wait, C-130 drop, and parachute deployment with 5 AI squadmates across the 1 km valley.',
    targetScore: 30,
    durationSec: 540,
    enemyCount: 24,
    allyCount: 5,
  },
  tdm: {
    id: 'tdm',
    name: 'Team Deathmatch',
    shortName: 'TDM 4v4',
    description:
      'Fight alongside 3 AI squadmates against 4 hostile operators. First squad to 25 eliminations wins.',
    targetScore: 25,
    durationSec: 240,
    enemyCount: 4,
    allyCount: 3,
  },
  ffa: {
    id: 'ffa',
    name: 'Free For All',
    shortName: 'FFA',
    description:
      'No allies. Every AI operator is a target. Reach 15 eliminations before the timer expires.',
    targetScore: 15,
    durationSec: 210,
    enemyCount: 5,
    allyCount: 0,
  },
  training: {
    id: 'training',
    name: 'Training Arena',
    shortName: 'Training',
    description:
      'Practice movement, cover, ADS aiming, and recoil against respawning tactical AI with unlimited reserve ammo.',
    targetScore: 50,
    durationSec: 600,
    enemyCount: 3,
    allyCount: 0,
    unlimitedAmmo: true,
  },
  practice: {
    id: 'practice',
    name: 'Target Practice',
    shortName: 'Range',
    description:
      'Clear escalating waves of reactive steel silhouettes and build hit streaks before the 90-second clock runs out.',
    targetScore: 30,
    durationSec: 90,
    enemyCount: 0,
    allyCount: 0,
    unlimitedAmmo: true,
  },
};

export const MODE_IDS: GameMode[] = ['br', 'ranked', 'classic', 'tdm', 'ffa', 'training', 'practice'];

export const DEFAULT_LOADOUT: LoadoutConfig = {
  primary: 'mk18',
  secondary: 'm9',
  character: 'ghost',
  grenades: 2,
};

export const DEFAULT_SETTINGS: GameSettings = {
  sensitivity: 1.0,
  adsSensitivity: 0.65,
  quality: 'high',
  masterVolume: 0.7,
  muted: false,
  invertY: false,
  autoAimAssist: true,
  cameraView: 'tps',
  showTouchControls: 'always',
  botDifficulty: 'advanced',
};

export const AI_DIFFICULTY_IDS = ['beginner', 'normal', 'advanced', 'expert', 'elite'] as const;

export interface AiDifficultyProfile {
  label: string;
  speed: number;
  sightRange: number;
  hearingRange: number;
  fireIntervalScale: number;
  reactionSec: number;
  coverChance: number;
  flankChance: number;
  jumpChance: number;
  crouchCover: boolean;
  spreadMult: number;
}

export const AI_PROFILES: Record<string, AiDifficultyProfile> = {
  beginner: {
    label: 'Beginner AI',
    speed: 3.1,
    sightRange: 26,
    hearingRange: 14,
    fireIntervalScale: 2.1,
    reactionSec: 0.72,
    coverChance: 0.15,
    flankChance: 0.08,
    jumpChance: 0.05,
    crouchCover: false,
    spreadMult: 2.4,
  },
  normal: {
    label: 'Normal AI',
    speed: 3.8,
    sightRange: 34,
    hearingRange: 22,
    fireIntervalScale: 1.55,
    reactionSec: 0.48,
    coverChance: 0.35,
    flankChance: 0.25,
    jumpChance: 0.14,
    crouchCover: false,
    spreadMult: 1.8,
  },
  advanced: {
    label: 'Advanced AI',
    speed: 4.35,
    sightRange: 44,
    hearingRange: 30,
    fireIntervalScale: 1.25,
    reactionSec: 0.3,
    coverChance: 0.58,
    flankChance: 0.5,
    jumpChance: 0.26,
    crouchCover: true,
    spreadMult: 1.35,
  },
  expert: {
    label: 'Expert AI',
    speed: 4.85,
    sightRange: 54,
    hearingRange: 38,
    fireIntervalScale: 1.02,
    reactionSec: 0.18,
    coverChance: 0.74,
    flankChance: 0.72,
    jumpChance: 0.38,
    crouchCover: true,
    spreadMult: 1.0,
  },
  elite: {
    label: 'Elite AI',
    speed: 5.25,
    sightRange: 64,
    hearingRange: 48,
    fireIntervalScale: 0.85,
    reactionSec: 0.1,
    coverChance: 0.88,
    flankChance: 0.86,
    jumpChance: 0.48,
    crouchCover: true,
    spreadMult: 0.75,
  },
};

export function getAiProfile(diff: string): AiDifficultyProfile {
  if (diff === 'recruit') return AI_PROFILES.beginner;
  if (diff === 'operator') return AI_PROFILES.normal;
  if (diff === 'veteran') return AI_PROFILES.expert;
  return AI_PROFILES[diff] || AI_PROFILES.advanced;
}

export function isBattleRoyaleMode(mode: GameMode): boolean {
  return mode === 'br' || mode === 'ranked' || mode === 'classic';
}

const STORAGE_KEY_SETTINGS = 'shadow_strike_settings_v1';
const STORAGE_KEY_LOADOUT = 'shadow_strike_loadout_v1';

export function loadSavedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  } catch {
    // ignore quota errors
  }
}

export function loadSavedLoadout(): LoadoutConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LOADOUT);
    if (!raw) return { ...DEFAULT_LOADOUT };
    const parsed = JSON.parse(raw) as Partial<LoadoutConfig>;
    return {
      primary: parsed.primary && WEAPONS[parsed.primary] ? parsed.primary : 'mk18',
      secondary: parsed.secondary && WEAPONS[parsed.secondary] ? parsed.secondary : 'm9',
      character:
        parsed.character && CHARACTERS[parsed.character] ? parsed.character : 'ghost',
      grenades: typeof parsed.grenades === 'number' ? parsed.grenades : 2,
    };
  } catch {
    return { ...DEFAULT_LOADOUT };
  }
}

export function saveLoadout(loadout: LoadoutConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY_LOADOUT, JSON.stringify(loadout));
  } catch {
    // ignore quota errors
  }
}

export const STORE_ITEMS: StoreItemSpec[] = [
  {
    id: 'skin_amber_gold',
    name: 'Amber Gold Finish',
    category: 'skin',
    description: 'Brushed gold-anodized receiver finish with matte obsidian polymer grips.',
    priceCredits: 350,
    accentHex: '#F59E0B',
    weaponSkinColor: 0xb8842a,
    tag: 'Weapon Skin',
  },
  {
    id: 'skin_arctic_steel',
    name: 'Arctic Titanium',
    category: 'skin',
    description: 'Frost-coated tactical steel finish engineered for crisp urban silhouette contrast.',
    priceCredits: 400,
    accentHex: '#38BDF8',
    weaponSkinColor: 0x8ea4b8,
    tag: 'Weapon Skin',
  },
  {
    id: 'skin_jungle_od',
    name: 'Emerald Viper Finish',
    category: 'skin',
    description: 'Deep matte olive-drab anodized finish designed for jungle reconnaissance.',
    priceCredits: 300,
    accentHex: '#4ADE80',
    weaponSkinColor: 0x3b5832,
    tag: 'Weapon Skin',
  },
  {
    id: 'skin_crimson_ops',
    name: 'Crimson Spec-Ops',
    category: 'skin',
    description: 'Dark gunmetal body accented with scorched crimson tactical plating.',
    priceCredits: 550,
    accentHex: '#EF4444',
    weaponSkinColor: 0x7a2323,
    tag: 'Rare Skin',
  },
  {
    id: 'op_viper_kit',
    name: 'Viper Ghillie Pack',
    category: 'operator',
    description: 'Unlocks Viper Jungle Recon tactical badge and equips the ghillie operator.',
    priceCredits: 500,
    accentHex: '#4ADE80',
    characterId: 'viper',
    tag: 'Operator Pack',
  },
  {
    id: 'op_ironclad_kit',
    name: 'Ironclad Juggernaut Pack',
    category: 'operator',
    description: 'Heavy riveted iron plate loadout kit with armored visor silhouette.',
    priceCredits: 650,
    accentHex: '#94A3B8',
    characterId: 'ironclad',
    tag: 'Heavy Pack',
  },
];

export const MISSIONS: MissionSpec[] = [
  {
    id: 'm_first_drop',
    title: 'First Deployment',
    description: 'Complete 1 combat or Battle Royale drop match.',
    metric: 'matches',
    target: 1,
    rewardCredits: 250,
    rewardXp: 150,
  },
  {
    id: 'm_elims_5',
    title: 'Field Sweeper',
    description: 'Score 5 eliminations across any mode.',
    metric: 'kills',
    target: 5,
    rewardCredits: 350,
    rewardXp: 240,
  },
  {
    id: 'm_headshots_3',
    title: 'Precision Marksman',
    description: 'Land 3 headshots in live combat.',
    metric: 'headshots',
    target: 3,
    rewardCredits: 400,
    rewardXp: 300,
  },
  {
    id: 'm_damage_1000',
    title: 'Heavy Impact',
    description: 'Deal 1,000 total damage with weapons or frag grenades.',
    metric: 'damage',
    target: 1000,
    rewardCredits: 450,
    rewardXp: 320,
  },
  {
    id: 'm_victory_1',
    title: 'Last Operator Standing',
    description: 'Win 1 Battle Royale, Ranked, or TDM match.',
    metric: 'wins',
    target: 1,
    rewardCredits: 700,
    rewardXp: 500,
  },
];

export const EVENTS: EventSpec[] = [
  {
    id: 'ev_welcome_drop',
    title: 'Airborne Supply Grant',
    subtitle: 'Season 04 · Live',
    description: 'Claim your tactical welcome crate loaded with 500 Credits for the Armory Store.',
    rewardCredits: 500,
    accentHex: '#F59E0B',
    badge: 'Supply Drop',
  },
  {
    id: 'ev_jungle_recon',
    title: 'Emerald Gorge Recon',
    subtitle: 'New Map Showcase',
    description: 'Deploy into the new dense Jungle map featuring bunkers and heavy tractor cover.',
    rewardCredits: 350,
    accentHex: '#4ADE80',
    badge: 'Map Event',
  },
  {
    id: 'ev_alley_brawl',
    title: 'Old Quarter Gali Brawl',
    subtitle: 'Close-Quarters',
    description: 'Claim bonus credits for taking on brick alley ambushes and iron shutter lanes.',
    rewardCredits: 350,
    accentHex: '#F97316',
    badge: 'Bonus Crate',
  },
];

export const SQUAD_BOTS: SquadBotSpec[] = [
  { id: 'bot_kestrel', name: 'Kestrel-AI', role: 'Pointman', character: 'ghost', rank: 'Platinum II', kd: '2.4' },
  { id: 'bot_nomad', name: 'Nomad-AI', role: 'Breacher', character: 'vanguard', rank: 'Diamond I', kd: '2.9' },
  { id: 'bot_moss', name: 'Moss-AI', role: 'Jungle Scout', character: 'viper', rank: 'Gold III', kd: '1.8' },
  { id: 'bot_anvil', name: 'Anvil-AI', role: 'Heavy Iron', character: 'ironclad', rank: 'Platinum I', kd: '2.2' },
  { id: 'bot_hawk', name: 'Hawk-AI', role: 'Marksman', character: 'ranger', rank: 'Master III', kd: '3.1' },
];

export function getRankTier(rp: number): { label: string; color: string } {
  if (rp >= 2200) return { label: 'ACE', color: '#F59E0B' };
  if (rp >= 1800) return { label: 'DIAMOND', color: '#38BDF8' };
  if (rp >= 1450) return { label: 'PLATINUM', color: '#5EEAD4' };
  if (rp >= 1150) return { label: 'GOLD', color: '#FACC15' };
  return { label: 'BRONZE', color: '#C28A5A' };
}

export const DEFAULT_PROFILE: PlayerProfile = {
  callsign: 'STRIKER-01',
  credits: 800,
  xp: 120,
  level: 1,
  rankPoints: 1200,
  wins: 0,
  matchesPlayed: 0,
  totalKills: 0,
  totalHeadshots: 0,
  totalDamage: 0,
  ownedItems: ['skin_default'],
  equippedSkinId: 'skin_default',
  claimedMissions: [],
  claimedEvents: [],
  favoriteBots: ['bot_kestrel', 'bot_moss'],
};

const STORAGE_KEY_PROFILE = 'shadow_strike_profile_v1';

export function loadSavedProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROFILE);
    if (!raw) return { ...DEFAULT_PROFILE };
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
  } catch {
    // ignore quota errors
  }
}
