import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AABB,
  AirdropPhase,
  CameraViewMode,
  DamagePopup,
  EnemyBar,
  GameMode,
  GameSettings,
  HudSnapshot,
  KillFeedItem,
  KillMedal,
  LoadoutConfig,
  MapId,
  MatchResult,
  MenuPanel,
  MinimapBlip,
  QualityLevel,
  ShotBanner,
  WeaponId,
} from './types';
import {
  CHARACTERS,
  CHARACTER_IDS,
  getAiProfile,
  isBattleRoyaleMode,
  MODES,
  WEAPONS,
} from './catalog';
import {
  createProceduralTextures,
  createSkyDomeTexture,
  ProceduralTextureSet,
} from './textures';
import {
  AirplaneRig,
  attachWeaponToRig,
  buildFpsViewModel,
  buildGrenadeMesh,
  buildOperatorModel,
  buildParachuteRig,
  buildPickupModel,
  buildPracticeTarget,
  buildTransportAirplane,
  buildVolumetricCloudCluster,
  buildWaitingIsland,
  CharacterRig,
  FpsViewModel,
  ParachuteRig,
  PracticeTarget,
  updateCharacterAnimation,
} from './models';
import { ArenaData, buildArena } from './maps';
import { TacticalAudio } from './audio';

interface Tracer {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface PuffParticle {
  sprite: THREE.Sprite;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  grow: number;
  startScale: number;
}

interface ShellCasing {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  bounced: boolean;
}

interface ThrownGrenade {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  fuse: number;
  owner: Actor;
  bounces: number;
}

interface SupplyPickup {
  kind: 'medkit' | 'ammo';
  mesh: THREE.Group;
  pos: THREE.Vector3;
  active: boolean;
  respawnTimer: number;
}

interface FloatingDamageInternal {
  id: number;
  amount: number;
  headshot: boolean;
  kill: boolean;
  worldPos: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface ImpactDecal {
  mesh: THREE.Mesh;
  life: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface DebrisChunk {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
}

interface SmokeEmitter {
  pos: THREE.Vector3;
  accum: number;
}

interface Actor {
  id: string;
  name: string;
  isPlayer: boolean;
  team: 'alpha' | 'bravo' | 'ffa';
  rig: CharacterRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  pitch: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  grounded: boolean;
  coyoteTimer: number;
  alive: boolean;
  respawnTimer: number;
  weaponId: WeaponId;
  ammo: number;
  reserve: number;
  reloading: boolean;
  reloadTimer: number;
  fireCooldown: number;
  switching: boolean;
  switchTimer: number;
  firingVisualTimer: number;
  // AI specific
  aiState: 'patrol' | 'chase' | 'combat' | 'cover' | 'flank' | 'retreat';
  aiTargetPos: THREE.Vector3;
  aiStrafeDir: number;
  aiStrafeTimer: number;
  aiBurstCooldown: number;
  aiLookTimer: number;
  aiWaypointIdx: number;
  lastDamagedTimer: number;
  aiReactionTimer: number;
  aiCrouching: boolean;
  aiThinkTimer: number;
  aiAlertPos: THREE.Vector3;
  aiAlertTimer: number;
  aiCoverPos: THREE.Vector3 | null;
  aiStuckTimer: number;
  chute?: ParachuteRig;
  airdropping?: boolean;
  airdropDelay?: number;
  airdropDeployed?: boolean;
}

const BOT_NAMES_ALPHA = ['Valkyrie', 'Nomad', 'Crossbow', 'Atlas', 'Orion', 'Spartan'];
const BOT_NAMES_BRAVO = [
  'Kestrel', 'Jackal', 'Cinder', 'Rook', 'Viper', 'Specter-2', 'Talon', 'Wraith',
  'Mantis', 'Havoc', 'Reaper', 'Cobalt', 'Shadow-4', 'Raptor', 'Kodiak', 'Phantom',
  'Sabre', 'Banshee', 'Onyx', 'Stryker', 'Jaguar', 'Ares', 'Vector', 'Tempest',
  'Apex', 'Kraken', 'Scorpion', 'Blaze', 'Cyclops', 'Titan',
];

// Reusable module-scope math helpers (zero GC inside game loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMatchEnd: (result: MatchResult) => void;
  onContextLost: (lost: boolean) => void;
}

export class ShadowStrikeEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private audio: TacticalAudio;
  private isSoftwareGl: boolean;

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private skyMesh: THREE.Mesh | null = null;
  private dustPoints: THREE.Points | null = null;
  private playerLight: THREE.PointLight;

  private arena: ArenaData | null = null;
  private currentMapId: MapId = 'city';
  private currentMode: GameMode = 'tdm';
  private settings: GameSettings;
  private loadout: LoadoutConfig;

  private menuRig: CharacterRig | null = null;
  private menuYaw = 0.28;
  private menuPanel: MenuPanel = 'home';

  private phase: 'menu' | 'waiting_island' | 'airdrop' | 'playing' | 'paused' | 'ended' = 'menu';
  private matchOutcome: 'victory' | 'defeat' | 'complete' = 'victory';
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private hudEmitAccum = 0;
  private hitstopTimer = 0;
  private shakeAmp = 0;
  private recoilKickPitch = 0;
  private recoilKickYaw = 0;
  private footstepAccum = 0;

  // Battle Royale Waiting Island / Airplane Drop / Parachute state
  private airdropPhase: AirdropPhase = 'none';
  private waitingIslandGroup: THREE.Group | null = null;
  private waitingWaterMesh: THREE.Mesh | null = null;
  private waitingCountdown = 15;
  private waitingLastTick = 15;
  private airplane: AirplaneRig | null = null;
  private airdropClouds: THREE.Group | null = null;
  private planeProgress = 0;
  private planeCameraInterior = false;
  private planeAudioAccum = 0;
  private windAudioAccum = 0;
  private playerChute: ParachuteRig | null = null;

  // Chargeable Grenade Trajectory Preview state
  private grenadeCharging = false;
  private grenadeCharge = 0;
  private playerThrowTimer = 0;
  private arcDots: THREE.Mesh[] = [];
  private arcRing: THREE.Mesh | null = null;

  // Match state
  private actors: Actor[] = [];
  private player: Actor | null = null;
  private targets: PracticeTarget[] = [];
  private matchTimeRemaining = 240;
  private matchElapsed = 0;
  private score = 0;
  private teamAlphaScore = 0;
  private teamBravoScore = 0;
  private kills = 0;
  private deaths = 0;
  private headshots = 0;
  private shotsFired = 0;
  private shotsHit = 0;
  private damageDealt = 0;
  private grenadesRemaining = 2;
  private heartbeatAccum = 0;
  private wave = 1;
  private combo = 0;
  private bestCombo = 0;
  private comboTimer = 0;
  private streak = 0;
  private statusBanner = '';
  private statusBannerTimer = 0;
  private killFeed: KillFeedItem[] = [];
  private nextKillId = 1;
  private nextPopupId = 1;
  private floatingDamages: FloatingDamageInternal[] = [];
  private shotBadgeState: {
    id: number;
    kind: 'headshot' | 'body' | 'kill' | 'pickup';
    amount: number;
    label: string;
    timeLeft: number;
    maxTime: number;
  } | null = null;
  private medalState: {
    id: number;
    label: string;
    kind: 'double' | 'triple' | 'streak' | 'headshot' | 'blast';
    timeLeft: number;
    maxTime: number;
  } | null = null;
  private rapidKillCount = 0;
  private rapidKillTimer = 0;
  private slideTimer = 0;
  private slideDirX = 0;
  private slideDirZ = 0;
  private slideDustAccum = 0;

  // Ammo tracking per slot for player
  private primaryAmmo = 30;
  private primaryReserve = 150;
  private secondaryAmmo = 15;
  private secondaryReserve = 90;
  private activeSlot: 'primary' | 'secondary' = 'primary';

  // Visual feedback
  private hitMarker: 'none' | 'hit' | 'headshot' | 'kill' = 'none';
  private hitMarkerTimer = 0;
  private targetLocked = false;
  private lockPoint = new THREE.Vector3();
  private damageFlash = 0;
  private damageAngle = 0;
  private crosshairSpread = 6;
  private stamina = 100;
  private cameraView: CameraViewMode = 'tps';

  // First-person 3D weapon viewmodel & tactical laser sight
  private fpsView: FpsViewModel | null = null;
  private fpsBobPhase = 0;
  private fpsRecoilKick = 0;
  private fpsSwitchDrop = 0;
  private laserBeam: THREE.Mesh | null = null;
  private laserDot: THREE.Mesh | null = null;

  // Pooled FX & dynamic combat items
  private tracers: Tracer[] = [];
  private puffs: PuffParticle[] = [];
  private shells: ShellCasing[] = [];
  private decals: ImpactDecal[] = [];
  private decalCursor = 0;
  private shockwaves: ShockwaveRing[] = [];
  private debris: DebrisChunk[] = [];
  private smokeEmitters: SmokeEmitter[] = [];
  private thrownGrenades: ThrownGrenade[] = [];
  private pickups: SupplyPickup[] = [];
  private raycaster = new THREE.Raycaster();

  // Inputs (separated continuous held vs edge-triggered)
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private touchFire = false;
  private touchAim = false;
  private touchCrouch = false;
  private mouseFire = false;
  private mouseAim = false;
  private jumpQueued = false;
  private reloadQueued = false;
  private switchQueued = false;
  private cameraLookDamp = new THREE.Vector2(0, 0);
  private pointerLocked = false;
  private pointerDragActive = false;
  private lastDragX = 0;
  private lastDragY = 0;

  // Pause & pro shooter / BR state
  private phaseBeforePause: 'menu' | 'waiting_island' | 'airdrop' | 'playing' = 'playing';
  private medkits = 2;
  private healTimer = 0;
  private readonly healDuration = 2.0;
  private autoRun = false;

  // 3D Tactical World Ping beacon
  private pingGroup: THREE.Group | null = null;
  private pingPos: THREE.Vector3 | null = null;
  private pingTimer = 0;

  // Battle Royale shrinking Safe Zone / Blue Storm Ring
  private zoneActive = false;
  private zonePhase = 0;
  private zoneRadius = 155;
  private zoneStartRadius = 155;
  private zoneNextRadius = 92;
  private zoneCenter = new THREE.Vector2(0, 0);
  private zoneStartCenter = new THREE.Vector2(0, 0);
  private zoneNextCenter = new THREE.Vector2(0, 0);
  private zoneTimer = 0;
  private zoneShrinking = false;
  private zoneDmgAccum = 0;
  private zoneWallMesh: THREE.Mesh | null = null;
  private zoneFloorRing: THREE.Mesh | null = null;
  private zoneWarnPlayed = false;

  // Bound event listeners
  private onResizeBound: () => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onBlurBound: () => void;
  private onMouseDownBound: (e: MouseEvent) => void;
  private onMouseMoveBound: (e: MouseEvent) => void;
  private onMouseUpBound: () => void;
  private onPointerLockChangeBound: () => void;
  private onContextMenuBound: (e: MouseEvent) => void;
  private onWebGLContextLostBound: (e: Event) => void;
  private onWebGLContextRestoredBound: () => void;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    initialLoadout: LoadoutConfig,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.loadout = { ...initialLoadout };
    this.cameraView = initialSettings.cameraView;
    this.callbacks = callbacks;

    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.applyQuality(this.settings.quality);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    // Mandatory RoomEnvironment PBR reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.06, 1650);
    this.scene.add(this.camera);

    // 3-point balanced lighting rig
    this.keyLight = new THREE.DirectionalLight(0xffd09b, 2.3);
    this.keyLight.position.set(38, 48, 28);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(
      this.getShadowSize(this.settings.quality),
      this.getShadowSize(this.settings.quality)
    );
    const sd = 48;
    this.keyLight.shadow.camera.left = -sd;
    this.keyLight.shadow.camera.right = sd;
    this.keyLight.shadow.camera.top = sd;
    this.keyLight.shadow.camera.bottom = -sd;
    this.keyLight.shadow.camera.near = 4;
    this.keyLight.shadow.camera.far = 140;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    this.hemiLight = new THREE.HemisphereLight(0x7898c0, 0x4b4034, 0.9);
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(0x98b4d8, 0.55);
    this.rimLight.position.set(-36, 22, -32);
    this.scene.add(this.rimLight);

    // Short dynamic muzzle point light (no shadow)
    this.playerLight = new THREE.PointLight(0xffb55c, 0, 8, 2);
    this.scene.add(this.playerLight);

    this.textures = createProceduralTextures(this.renderer);
    this.audio = new TacticalAudio();
    this.audio.setVolume(this.settings.masterVolume, this.settings.muted);

    this.initPools();
    this.initDustMotes();
    this.loadMap(this.currentMapId);
    this.rebuildMenuShowcase();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.onResizeBound = this.handleResize.bind(this);
    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onBlurBound = this.handleBlur.bind(this);
    this.onMouseDownBound = this.handleMouseDown.bind(this);
    this.onMouseMoveBound = this.handleMouseMove.bind(this);
    this.onMouseUpBound = this.handleMouseUp.bind(this);
    this.onPointerLockChangeBound = this.handlePointerLockChange.bind(this);
    this.onContextMenuBound = (e) => e.preventDefault();
    this.onWebGLContextLostBound = (e) => {
      e.preventDefault();
      this.callbacks.onContextLost(true);
    };
    this.onWebGLContextRestoredBound = () => {
      this.callbacks.onContextLost(false);
    };

    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onBlurBound);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDownBound);
    window.addEventListener('mousemove', this.onMouseMoveBound);
    window.addEventListener('mouseup', this.onMouseUpBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenuBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onWebGLContextLostBound);
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.onWebGLContextRestoredBound
    );

    this.lastTime = performance.now();
    this.scheduleNextTick();
  }

  private getShadowSize(q: QualityLevel): number {
    if (this.isSoftwareGl) return 512;
    if (q === 'low') return 512;
    if (q === 'medium') return 1024;
    if (q === 'high') return 2048;
    return 2048;
  }

  private applyQuality(q: QualityLevel): void {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    if (q === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (q === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.25));
      this.renderer.shadowMap.enabled = true;
    } else if (q === 'high') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.65));
      this.renderer.shadowMap.enabled = true;
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 2));
      this.renderer.shadowMap.enabled = true;
    }
    if (this.keyLight) {
      this.keyLight.castShadow = this.renderer.shadowMap.enabled;
      const sz = this.getShadowSize(q);
      if (this.keyLight.shadow.mapSize.x !== sz) {
        this.keyLight.shadow.mapSize.set(sz, sz);
        this.keyLight.shadow.map?.dispose();
        this.keyLight.shadow.map = null;
      }
    }
  }

  private initPools(): void {
    // Tracer pool
    const tracerGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 5);
    tracerGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffd27d,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(tracerGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.tracers.push({ mesh, life: 0, maxLife: 0.1 });
    }

    // Impact dust/spark puff pool
    for (let i = 0; i < 64; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.dustPuffMap,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.scene.add(sprite);
      this.puffs.push({
        sprite,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.4,
        grow: 1.5,
        startScale: 0.25,
      });
    }

    // Ejecting spinning brass shell casing pool
    const shellGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.044, 6);
    shellGeo.rotateZ(Math.PI / 2);
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0xdca93c,
      roughness: 0.24,
      metalness: 0.92,
    });
    for (let i = 0; i < 22; i++) {
      const mesh = new THREE.Mesh(shellGeo, shellMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.shells.push({
        mesh,
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        life: 0,
        bounced: false,
      });
    }

    // Bullet impact hole & blast scorch crater decals pool
    const decalGeo = new THREE.CircleGeometry(0.085, 10);
    for (let i = 0; i < 44; i++) {
      const dMat = new THREE.MeshBasicMaterial({
        color: 0x161412,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const mesh = new THREE.Mesh(decalGeo, dMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.decals.push({ mesh, life: 0 });
    }

    // Expanding explosion shockwave rings pool
    const ringGeo = new THREE.RingGeometry(0.75, 1.0, 28);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xffb347,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, rMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.shockwaves.push({ mesh, life: 0, maxLife: 0.45 });
    }

    // Bouncing explosion debris chunks pool
    const chunkGeo = new THREE.BoxGeometry(0.14, 0.1, 0.16);
    const chunkMat = new THREE.MeshStandardMaterial({
      color: 0x2b2926,
      roughness: 0.88,
      metalness: 0.25,
    });
    for (let i = 0; i < 28; i++) {
      const mesh = new THREE.Mesh(chunkGeo, chunkMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.debris.push({
        mesh,
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        life: 0,
      });
    }

    // Chargeable grenade 3D parabolic trajectory arc dots & landing blast-radius ring
    const arcDotGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const arcDotMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    for (let i = 0; i < 18; i++) {
      const dot = new THREE.Mesh(arcDotGeo, arcDotMat);
      dot.visible = false;
      this.scene.add(dot);
      this.arcDots.push(dot);
    }
    const arcRingGeo = new THREE.RingGeometry(0.92, 1.0, 32);
    arcRingGeo.rotateX(-Math.PI / 2);
    const arcRingMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const arcRing = new THREE.Mesh(arcRingGeo, arcRingMat);
    arcRing.scale.setScalar(8.5);
    arcRing.visible = false;
    this.scene.add(arcRing);
    this.arcRing = arcRing;

    // Tactical green laser sight beam + impact dot
    const beamGeo = new THREE.CylinderGeometry(0.004, 0.004, 1, 4);
    beamGeo.rotateX(Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.laserBeam = new THREE.Mesh(beamGeo, beamMat);
    this.laserBeam.visible = false;
    this.scene.add(this.laserBeam);

    const dotMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.laserDot = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), dotMat);
    this.laserDot.visible = false;
    this.scene.add(this.laserDot);

    // Subtle battlefield distant rising smoke plumes for atmosphere
    this.smokeEmitters = [
      { pos: new THREE.Vector3(-18, 0.6, -22), accum: 0 },
      { pos: new THREE.Vector3(21, 0.6, -15), accum: 0.35 },
      { pos: new THREE.Vector3(-10, 0.6, 18), accum: 0.7 },
    ];
  }

  private initDustMotes(): void {
    const count = 180;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 76;
      pos[i * 3 + 1] = 0.5 + Math.random() * 14;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 76;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffe4b8,
      size: 0.16,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(geo, mat);
    this.scene.add(this.dustPoints);
  }

  public loadMap(mapId: MapId): void {
    if (this.arena) {
      this.scene.remove(this.arena.group);
      this.arena = null;
    }
    if (this.skyMesh) {
      this.scene.remove(this.skyMesh);
      this.skyMesh = null;
    }

    this.currentMapId = mapId;
    const arena = buildArena(mapId, this.textures);
    this.arena = arena;
    this.scene.add(arena.group);

    // Apply sky dome & atmospheric lighting
    const lc = arena.lightConfig;
    const skyTex = createSkyDomeTexture(lc.skyTop, lc.skyHorizon);
    this.skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(950, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    this.scene.add(this.skyMesh);

    this.scene.background = new THREE.Color(lc.fogColor);
    this.scene.fog = new THREE.FogExp2(lc.fogColor, Math.min(lc.fogDensity, 0.0021));

    this.keyLight.color.setHex(lc.keyColor);
    this.keyLight.intensity = lc.keyIntensity;
    this.keyLight.position.set(...lc.keyPos);
    this.hemiLight.color.setHex(lc.hemiSky);
    this.hemiLight.groundColor.setHex(lc.hemiGround);
    this.hemiLight.intensity = lc.hemiIntensity;
    this.rimLight.color.setHex(lc.rimColor);
    this.rimLight.intensity = lc.rimIntensity;

    if (this.phase === 'menu' && this.menuRig) {
      this.menuRig.root.position.copy(arena.menuShowcasePos);
    }
  }

  public rebuildMenuShowcase(): void {
    if (this.menuRig) {
      this.scene.remove(this.menuRig.root);
      this.menuRig = null;
    }
    const spec = CHARACTERS[this.loadout.character];
    const rig = buildOperatorModel(spec, this.textures);
    attachWeaponToRig(rig, this.loadout.primary, this.textures);
    if (this.arena) {
      rig.root.position.copy(this.arena.menuShowcasePos);
    }
    rig.root.rotation.y = this.menuYaw;
    rig.root.visible = this.phase === 'menu';
    this.scene.add(rig.root);
    this.menuRig = rig;
  }

  public setMenuPanel(panel: MenuPanel): void {
    this.menuPanel = panel;
    this.audio.unlock();
    this.audio.playUiClick();
  }

  public updateLoadout(loadout: LoadoutConfig): void {
    this.loadout = { ...loadout };
    this.rebuildMenuShowcase();
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.cameraView = settings.cameraView;
    this.audio.setVolume(settings.masterVolume, settings.muted);
    this.applyQuality(settings.quality);
  }

  public playUiSound(): void {
    this.audio.unlock();
    this.audio.playUiClick();
  }

  public unlockAudio(): void {
    this.audio.unlock();
  }

  public startMatch(mode: GameMode, mapId: MapId): void {
    this.audio.unlock();
    this.audio.playMatchStart();
    if (mapId !== this.currentMapId) {
      this.loadMap(mapId);
    }
    this.currentMode = mode;
    this.clearMatchEntities();

    if (this.menuRig) {
      this.menuRig.root.visible = false;
    }

    const modeSpec = MODES[mode];
    this.matchTimeRemaining = modeSpec.durationSec;
    this.matchElapsed = 0;
    this.score = 0;
    this.teamAlphaScore = 0;
    this.teamBravoScore = 0;
    this.kills = 0;
    this.deaths = 0;
    this.headshots = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.damageDealt = 0;
    this.grenadesRemaining = Math.max(2, this.loadout.grenades || 2);
    this.heartbeatAccum = 0;
    this.floatingDamages = [];
    this.shotBadgeState = null;
    this.medalState = null;
    this.rapidKillCount = 0;
    this.rapidKillTimer = 0;
    this.slideTimer = 0;
    this.fpsRecoilKick = 0;
    this.fpsSwitchDrop = 0;
    this.wave = 1;
    this.combo = 0;
    this.bestCombo = 0;
    this.comboTimer = 0;
    this.streak = 0;
    this.killFeed = [];
    this.damageFlash = 0;
    this.hitMarker = 'none';
    this.hitMarkerTimer = 0;
    this.targetLocked = false;
    this.recoilKickPitch = 0;
    this.recoilKickYaw = 0;
    this.shakeAmp = 0;
    this.stamina = 100;
    this.medkits = 2;
    this.healTimer = 0;
    this.autoRun = false;
    this.pingTimer = 0;
    this.pingPos = null;
    if (this.pingGroup) this.pingGroup.visible = false;
    this.initSafeZone(mode);
    this.statusBanner = modeSpec.name;
    this.statusBannerTimer = 2.6;

    const pSpec = WEAPONS[this.loadout.primary];
    const sSpec = WEAPONS[this.loadout.secondary];
    this.primaryAmmo = pSpec.magSize;
    this.primaryReserve = pSpec.reserveAmmo;
    this.secondaryAmmo = sSpec.magSize;
    this.secondaryReserve = sSpec.reserveAmmo;
    this.activeSlot = 'primary';

    // Spawn player
    const arena = this.arena!;
    const pSpawn =
      mode === 'practice'
        ? arena.menuShowcasePos.clone().set(0, 0, 26)
        : mode === 'ffa'
          ? arena.ffaSpawns[0].clone()
          : arena.alphaSpawns[0].clone();

    const charSpec = CHARACTERS[this.loadout.character];
    const pRig = buildOperatorModel(
      charSpec,
      this.textures,
      mode === 'tdm' ? 'alpha' : undefined
    );
    attachWeaponToRig(pRig, this.loadout.primary, this.textures);
    this.scene.add(pRig.root);

    const maxHp = 100 + charSpec.armorBonus;
    const player: Actor = {
      id: 'player',
      name: 'You',
      isPlayer: true,
      team: mode === 'ffa' ? 'ffa' : 'alpha',
      rig: pRig,
      pos: pSpawn,
      vel: new THREE.Vector3(),
      yaw: 0,
      pitch: 0,
      hp: maxHp,
      maxHp,
      armor: 50,
      maxArmor: 50,
      grounded: true,
      coyoteTimer: 0,
      alive: true,
      respawnTimer: 0,
      weaponId: this.loadout.primary,
      ammo: pSpec.magSize,
      reserve: pSpec.reserveAmmo,
      reloading: false,
      reloadTimer: 0,
      fireCooldown: 0,
      switching: false,
      switchTimer: 0,
      firingVisualTimer: 0,
      aiState: 'patrol',
      aiTargetPos: new THREE.Vector3(),
      aiStrafeDir: 1,
      aiStrafeTimer: 1,
      aiBurstCooldown: 0,
      aiLookTimer: 0,
      aiWaypointIdx: 0,
      lastDamagedTimer: 0,
      aiReactionTimer: 0,
      aiCrouching: false,
      aiThinkTimer: 0,
      aiAlertPos: new THREE.Vector3(),
      aiAlertTimer: 0,
      aiCoverPos: null,
      aiStuckTimer: 0,
    };
    this.player = player;
    this.actors.push(player);

    // Spawn allies (TDM)
    for (let i = 0; i < modeSpec.allyCount; i++) {
      const sp = arena.alphaSpawns[(i + 1) % arena.alphaSpawns.length].clone();
      this.spawnBot(
        `ally_${i}`,
        BOT_NAMES_ALPHA[i % BOT_NAMES_ALPHA.length],
        'alpha',
        sp,
        i % 2 === 0 ? 'mk18' : 'vx9'
      );
    }

    // Spawn enemies (spread across outer outposts in 30-player Battle Royale modes)
    const isBr = isBattleRoyaleMode(mode);
    for (let i = 0; i < modeSpec.enemyCount; i++) {
      let sp: THREE.Vector3;
      if (isBr) {
        const ang = (i / Math.max(1, modeSpec.enemyCount)) * Math.PI * 2 + Math.random() * 0.18;
        const rad = i < 8 ? 22 + (i % 3) * 10 : 54 + (i % 4) * 24;
        sp = new THREE.Vector3(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
      } else {
        sp =
          mode === 'ffa'
            ? arena.ffaSpawns[(i + 1) % arena.ffaSpawns.length].clone()
            : arena.bravoSpawns[i % arena.bravoSpawns.length].clone();
      }
      const weps: WeaponId[] = ['mk18', 'vx9', 'sr25', 'm870'];
      this.spawnBot(
        `enemy_${i}`,
        BOT_NAMES_BRAVO[i % BOT_NAMES_BRAVO.length],
        mode === 'ffa' ? 'ffa' : 'bravo',
        sp,
        weps[i % weps.length]
      );
    }

    // Target practice mode spawns reactive steel targets
    if (mode === 'practice') {
      this.spawnTargetWave();
    } else {
      this.spawnArenaPickups();
    }

    this.phase = 'playing';
    this.cameraView = this.settings.cameraView;
    this.rebuildFpsViewModel(this.loadout.primary);
    this.emitHud();
  }

  private spawnBot(
    id: string,
    name: string,
    team: 'alpha' | 'bravo' | 'ffa',
    pos: THREE.Vector3,
    weaponId: WeaponId
  ): void {
    const cId =
      team === 'bravo'
        ? CHARACTER_IDS[Math.floor(Math.random() * CHARACTER_IDS.length)]
        : CHARACTER_IDS[(id.length + 1) % CHARACTER_IDS.length];
    const rig = buildOperatorModel(CHARACTERS[cId], this.textures, team);
    attachWeaponToRig(rig, weaponId, this.textures);
    rig.root.position.copy(pos);
    this.scene.add(rig.root);

    const wSpec = WEAPONS[weaponId];
    const diffHp =
      this.settings.botDifficulty === 'beginner' || this.settings.botDifficulty === 'recruit'
        ? 80
        : this.settings.botDifficulty === 'normal' || this.settings.botDifficulty === 'operator'
          ? 95
          : this.settings.botDifficulty === 'advanced'
            ? 105
            : this.settings.botDifficulty === 'expert' || this.settings.botDifficulty === 'veteran'
              ? 120
              : 135;

    this.actors.push({
      id,
      name,
      isPlayer: false,
      team,
      rig,
      pos: pos.clone(),
      vel: new THREE.Vector3(),
      yaw: team === 'bravo' ? Math.PI : 0,
      pitch: 0,
      hp: diffHp,
      maxHp: diffHp,
      armor: 0,
      maxArmor: 0,
      grounded: true,
      coyoteTimer: 0,
      alive: true,
      respawnTimer: 0,
      weaponId,
      ammo: wSpec.magSize,
      reserve: 999,
      reloading: false,
      reloadTimer: 0,
      fireCooldown: 0.4 + Math.random() * 0.6,
      switching: false,
      switchTimer: 0,
      firingVisualTimer: 0,
      aiState: 'patrol',
      aiTargetPos: this.pickPatrolPoint(),
      aiStrafeDir: Math.random() > 0.5 ? 1 : -1,
      aiStrafeTimer: 1.5,
      aiBurstCooldown: 0.3,
      aiLookTimer: 0,
      aiWaypointIdx: Math.floor(Math.random() * 6),
      lastDamagedTimer: 0,
      aiReactionTimer: 0,
      aiCrouching: false,
      aiThinkTimer: Math.random() * 0.12,
      aiAlertPos: new THREE.Vector3(),
      aiAlertTimer: 0,
      aiCoverPos: null,
      aiStuckTimer: 0,
    });
  }

  private spawnArenaPickups(): void {
    const pts = this.arena?.patrolPoints || [];
    const fallback: THREE.Vector3[] = [
      new THREE.Vector3(-14, 0, 8),
      new THREE.Vector3(14, 0, -8),
      new THREE.Vector3(-12, 0, -14),
      new THREE.Vector3(12, 0, 14),
    ];
    const half = this.arena?.halfSize || 42;
    const totalPickups = isBattleRoyaleMode(this.currentMode) ? 16 : 6;
    for (let i = 0; i < totalPickups; i++) {
      const kind: 'medkit' | 'ammo' = i % 2 === 0 ? 'medkit' : 'ammo';
      let base: THREE.Vector3;
      if (i < 6) {
        base = (pts[i % Math.max(1, pts.length)] || fallback[i % fallback.length]).clone();
      } else {
        const ang = ((i - 6) / Math.max(1, totalPickups - 6)) * Math.PI * 2 + 0.35;
        const rad = Math.min(half * 0.78, 34 + (i % 3) * 32);
        base = new THREE.Vector3(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
      }
      base.y = 0;
      const mesh = buildPickupModel(kind);
      mesh.position.copy(base);
      this.scene.add(mesh);
      this.pickups.push({
        kind,
        mesh,
        pos: base,
        active: true,
        respawnTimer: 0,
      });
    }
  }

  private spawnLootDrop(pos: THREE.Vector3): void {
    const dropPos = pos.clone();
    dropPos.y = 0;
    const kind: 'medkit' | 'ammo' = Math.random() > 0.4 ? 'medkit' : 'ammo';
    const mesh = buildPickupModel(kind);
    mesh.position.copy(dropPos);
    mesh.scale.setScalar(1.18);
    this.scene.add(mesh);
    this.pickups.push({
      kind,
      mesh,
      pos: dropPos,
      active: true,
      respawnTimer: 9999,
    });
  }

  private spawnTargetWave(): void {
    for (const t of this.targets) {
      this.scene.remove(t.group);
    }
    this.targets = [];
    const slots = this.arena?.targetSlots || [];
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      const target = buildPracticeTarget(s.pos, s.rotY);
      this.scene.add(target.group);
      this.targets.push(target);
    }
  }

  private clearMatchEntities(): void {
    for (const a of this.actors) {
      this.scene.remove(a.rig.root);
    }
    this.actors = [];
    this.player = null;
    for (const t of this.targets) {
      this.scene.remove(t.group);
    }
    this.targets = [];
    for (const g of this.thrownGrenades) {
      this.scene.remove(g.mesh);
    }
    this.thrownGrenades = [];
    for (const pk of this.pickups) {
      this.scene.remove(pk.mesh);
    }
    this.pickups = [];
    for (const d of this.decals) {
      d.life = 0;
      d.mesh.visible = false;
    }
    for (const sw of this.shockwaves) {
      sw.life = 0;
      sw.mesh.visible = false;
    }
    for (const ch of this.debris) {
      ch.life = 0;
      ch.mesh.visible = false;
    }
    if (this.fpsView) {
      this.camera.remove(this.fpsView.root);
      this.fpsView = null;
    }
    if (this.waitingIslandGroup) {
      this.scene.remove(this.waitingIslandGroup);
      this.waitingIslandGroup = null;
      this.waitingWaterMesh = null;
    }
    if (this.airplane) {
      this.scene.remove(this.airplane.group);
      this.airplane = null;
    }
    if (this.airdropClouds) {
      this.scene.remove(this.airdropClouds);
      this.airdropClouds = null;
    }
    if (this.playerChute) {
      this.playerChute.root.parent?.remove(this.playerChute.root);
      this.playerChute = null;
    }
    this.hideGrenadeArc();
    this.grenadeCharging = false;
    this.grenadeCharge = 0;
    this.airdropPhase = 'none';
    if (this.laserBeam) this.laserBeam.visible = false;
    if (this.laserDot) this.laserDot.visible = false;
    this.floatingDamages = [];
    this.shotBadgeState = null;
    this.medalState = null;
    this.healTimer = 0;
    this.autoRun = false;
    this.pingTimer = 0;
    this.pingPos = null;
    if (this.pingGroup) {
      this.scene.remove(this.pingGroup);
      this.pingGroup = null;
    }
    this.zoneActive = false;
    this.zoneShrinking = false;
    if (this.zoneWallMesh) {
      this.scene.remove(this.zoneWallMesh);
      this.zoneWallMesh = null;
    }
    if (this.zoneFloorRing) {
      this.scene.remove(this.zoneFloorRing);
      this.zoneFloorRing = null;
    }
  }

  public startWaitingIsland(mode: GameMode, mapId: MapId): void {
    this.audio.unlock();
    this.audio.playMatchFound();
    this.currentMode = mode;
    this.currentMapId = mapId;
    this.clearMatchEntities();

    if (this.menuRig) this.menuRig.root.visible = false;
    if (this.arena) this.arena.group.visible = false;

    const island = buildWaitingIsland(this.textures);
    this.waitingIslandGroup = island.group;
    this.waitingWaterMesh = island.waterMesh;
    this.scene.add(island.group);

    this.waitingCountdown = 15;
    this.waitingLastTick = 15;
    this.airdropPhase = 'waiting';
    this.phase = 'waiting_island';

    // Warm crisp island daylight sky & fog
    if (this.skyMesh) {
      const mat = this.skyMesh.material as THREE.MeshBasicMaterial;
      mat.map?.dispose();
      mat.map = createSkyDomeTexture('#286491', '#b9d6dc');
      mat.needsUpdate = true;
    }
    this.scene.fog = new THREE.FogExp2(0x9fc2c9, 0.0055);
    this.keyLight.color.setHex(0xffe6c2);
    this.keyLight.intensity = 2.6;
    this.hemiLight.intensity = 1.05;

    const charSpec = CHARACTERS[this.loadout.character];
    const pRig = buildOperatorModel(charSpec, this.textures);
    attachWeaponToRig(pRig, this.loadout.primary, this.textures);
    this.scene.add(pRig.root);
    const pSpec = WEAPONS[this.loadout.primary];

    const player: Actor = {
      id: 'player',
      name: 'You',
      isPlayer: true,
      team: 'alpha',
      rig: pRig,
      pos: new THREE.Vector3(0, 0, 8),
      vel: new THREE.Vector3(),
      yaw: 0,
      pitch: 0,
      hp: 100 + charSpec.armorBonus,
      maxHp: 100 + charSpec.armorBonus,
      armor: 50,
      maxArmor: 50,
      grounded: true,
      coyoteTimer: 0,
      alive: true,
      respawnTimer: 0,
      weaponId: this.loadout.primary,
      ammo: pSpec.magSize,
      reserve: pSpec.reserveAmmo,
      reloading: false,
      reloadTimer: 0,
      fireCooldown: 0,
      switching: false,
      switchTimer: 0,
      firingVisualTimer: 0,
      aiState: 'patrol',
      aiTargetPos: new THREE.Vector3(),
      aiStrafeDir: 1,
      aiStrafeTimer: 1,
      aiBurstCooldown: 0,
      aiLookTimer: 0,
      aiWaypointIdx: 0,
      lastDamagedTimer: 0,
      aiReactionTimer: 0,
      aiCrouching: false,
      aiThinkTimer: 0,
      aiAlertPos: new THREE.Vector3(),
      aiAlertTimer: 0,
      aiCoverPos: null,
      aiStuckTimer: 0,
    };
    this.player = player;
    this.actors.push(player);

    // Spawn 29 AI operators roaming, sprinting & jumping on the waiting island (30 total)
    const waitBots = Math.max(11, MODES[this.currentMode].enemyCount + MODES[this.currentMode].allyCount);
    for (let i = 0; i < waitBots; i++) {
      const ang = (i / waitBots) * Math.PI * 2;
      const dist = 7 + (i % 4) * 6;
      const cid = CHARACTER_IDS[i % CHARACTER_IDS.length];
      const rig = buildOperatorModel(CHARACTERS[cid], this.textures);
      attachWeaponToRig(rig, i % 2 === 0 ? 'mk18' : 'vx9', this.textures);
      this.scene.add(rig.root);
      const pos = new THREE.Vector3(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
      rig.root.position.copy(pos);
      this.actors.push({
        id: `wait_bot_${i}`,
        name: BOT_NAMES_BRAVO[i % BOT_NAMES_BRAVO.length],
        isPlayer: false,
        team: 'bravo',
        rig,
        pos,
        vel: new THREE.Vector3(),
        yaw: ang + Math.PI,
        pitch: 0,
        hp: 100,
        maxHp: 100,
        armor: 50,
        maxArmor: 50,
        grounded: true,
        coyoteTimer: 0,
        alive: true,
        respawnTimer: 0,
        weaponId: i % 2 === 0 ? 'mk18' : 'vx9',
        ammo: 30,
        reserve: 120,
        reloading: false,
        reloadTimer: 0,
        fireCooldown: 0,
        switching: false,
        switchTimer: 0,
        firingVisualTimer: 0,
        aiState: 'patrol',
        aiTargetPos: new THREE.Vector3(
          (Math.random() - 0.5) * 32,
          0,
          (Math.random() - 0.5) * 32
        ),
        aiStrafeDir: 1,
        aiStrafeTimer: 1,
        aiBurstCooldown: 0,
        aiLookTimer: 0,
        aiWaypointIdx: 0,
        lastDamagedTimer: 0,
        aiReactionTimer: 0,
        aiCrouching: false,
        aiThinkTimer: 0,
        aiAlertPos: new THREE.Vector3(),
        aiAlertTimer: 0,
        aiCoverPos: null,
        aiStuckTimer: 0,
      });
    }
    this.emitHud();
  }

  public startAirplaneDrop(): void {
    this.audio.unlock();
    this.audio.playPlanePulse();
    // Load target battlefield & initialize combat match entities, then put everyone on the airplane!
    this.startMatch(this.currentMode, this.currentMapId);
    if (this.arena) this.arena.group.visible = true;

    this.phase = 'airdrop';
    this.airdropPhase = 'plane';
    this.planeProgress = 0;
    this.planeCameraInterior = false;
    this.planeAudioAccum = 0;
    this.windAudioAccum = 0;

    // Build realistic military C-130 Hercules flying across the ~1 km skyline
    const plane = buildTransportAirplane(this.textures);
    plane.group.position.set(-420, 155, -240);
    plane.group.lookAt(420, 155, 240);
    plane.group.rotateY(Math.PI); // nose is built along local -Z
    this.scene.add(plane.group);
    this.airplane = plane;

    // Clearer high-altitude visibility so the full 1 km battlefield & horizon shine below
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = 0.0009;
    }

    // Volumetric layered 3D clouds drifting across the 1 km sky below the flight path
    const clouds = buildVolumetricCloudCluster(28, 108, 420);
    this.scene.add(clouds);
    this.airdropClouds = clouds;

    // Attach tactical parachute rig to player & AI operators for airdrop
    const p = this.player!;
    p.pos.copy(plane.group.position);
    p.vel.set(0, 0, 0);
    p.rig.root.visible = false;
    const pChute = buildParachuteRig(0xf59e0b);
    p.rig.root.add(pChute.root);
    this.playerChute = pChute;

    // Stage bots aboard airplane with staggered automatic drop times
    for (const a of this.actors) {
      if (a.isPlayer) continue;
      a.airdropping = true;
      a.airdropDeployed = false;
      a.airdropDelay = 0.14 + Math.random() * 0.62;
      a.rig.root.visible = false;
      const bChute = buildParachuteRig(a.team === 'alpha' ? 0x38bdf8 : 0xef4444);
      a.rig.root.add(bChute.root);
      a.chute = bChute;
    }

    this.statusBanner = 'Aboard Transport · Select Drop Zone';
    this.statusBannerTimer = 2.8;
    this.emitHud();
  }

  public togglePlaneCamera(): void {
    this.planeCameraInterior = !this.planeCameraInterior;
    this.audio.playUiClick();
  }

  public jumpFromPlane(): void {
    if (this.phase !== 'airdrop' || this.airdropPhase !== 'plane' || !this.player || !this.airplane) {
      return;
    }
    this.audio.unlock();
    this.audio.playWindWhoosh(0.85);
    const p = this.player;
    p.pos.copy(this.airplane.group.position);
    p.pos.y -= 2.2;
    p.vel.set(0, -8, 0);
    if (Math.hypot(p.pos.x, p.pos.z) > 10) {
      p.yaw = Math.atan2(p.pos.x, p.pos.z);
    }
    this.cameraLookDamp.set(0, 0);
    p.rig.root.visible = true;
    p.grounded = false;
    this.airdropPhase = 'freefall';
    this.statusBanner = 'Freefall · Steer & Deploy Chute';
    this.statusBannerTimer = 2.6;
    this.emitHud();
  }

  public deployParachute(): void {
    if (this.phase !== 'airdrop' || this.airdropPhase !== 'freefall' || !this.player) return;
    if (this.player.pos.y > 165) return;
    this.audio.unlock();
    this.audio.playChuteOpen();
    this.airdropPhase = 'parachute';
    if (this.playerChute) {
      this.playerChute.root.visible = true;
      this.playerChute.deployProgress = 0.08;
    }
    this.statusBanner = 'Canopy Deployed · Glide to Cover';
    this.statusBannerTimer = 2.0;
    this.emitHud();
  }

  public skipAirdropToGround(): void {
    if (this.phase !== 'airdrop' || !this.player) return;
    const p = this.player;
    const arena = this.arena;
    if (arena) {
      p.pos.copy(arena.alphaSpawns[0]);
    } else {
      p.pos.set(0, 0, 18);
    }
    p.vel.set(0, 0, 0);
    p.grounded = true;
    p.rig.root.visible = this.cameraView === 'tps';
    this.finishAirdropLanding();
  }

  private rebuildFpsViewModel(weaponId: WeaponId): void {
    if (this.fpsView) {
      this.camera.remove(this.fpsView.root);
      this.fpsView = null;
    }
    const spec = CHARACTERS[this.loadout.character];
    const vm = buildFpsViewModel(weaponId, spec, this.textures);
    vm.root.position.set(0.24, -0.22, -0.44);
    vm.root.visible = this.phase === 'playing' && this.cameraView === 'fps';
    this.camera.add(vm.root);
    this.fpsView = vm;
  }

  public setPaused(paused: boolean): void {
    if (this.phase === 'ended' || this.phase === 'menu') return;
    if (paused) {
      this.phaseBeforePause =
        this.phase === 'waiting_island' || this.phase === 'airdrop' ? this.phase : 'playing';
      this.phase = 'paused';
    } else {
      this.phase = this.phaseBeforePause || 'playing';
    }
    this.clearInputs();
    if (paused && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }

  public startHeal(): void {
    if (this.phase !== 'playing' || !this.player || !this.player.alive) return;
    if (this.healTimer > 0) return;
    if (this.medkits <= 0) {
      this.statusBanner = 'No Medkits';
      this.statusBannerTimer = 1.2;
      return;
    }
    if (this.player.hp >= this.player.maxHp && this.player.armor >= this.player.maxArmor) {
      return;
    }
    this.healTimer = this.healDuration;
    this.player.reloading = false;
    this.audio.playUiClick();
  }

  public toggleAutoRun(): void {
    if (this.phase !== 'playing') return;
    this.autoRun = !this.autoRun;
    this.audio.playUiClick();
  }

  public placePing(): void {
    if (this.phase !== 'playing' || !this.player || !this.arena) return;
    this.camera.getWorldPosition(_v1);
    this.camera.getWorldDirection(_dir);
    this.raycaster.set(_v1, _dir);
    this.raycaster.near = 1.2;
    this.raycaster.far = 260;
    const hits = this.raycaster.intersectObjects(this.arena.raycastMeshes, false);
    const pt =
      hits.length > 0
        ? hits[0].point.clone()
        : _v1.clone().addScaledVector(_dir, 60);
    pt.y = Math.max(0, pt.y);
    this.pingPos = pt;
    this.pingTimer = 12;
    if (!this.pingGroup) {
      const g = new THREE.Group();
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.22, 26, 8, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      beam.position.y = 13;
      g.add(beam);
      const diamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
      );
      diamond.position.y = 2.4;
      g.add(diamond);
      this.scene.add(g);
      this.pingGroup = g;
    }
    this.pingGroup.position.set(pt.x, pt.y, pt.z);
    this.pingGroup.visible = true;
    this.audio.playPing();
  }

  public returnToMenu(): void {
    this.clearMatchEntities();
    this.clearInputs();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    if (this.arena) {
      this.arena.group.visible = true;
    }
    this.loadMap(this.currentMapId);
    this.phase = 'menu';
    this.rebuildMenuShowcase();
  }

  public toggleViewMode(): CameraViewMode {
    this.cameraView = this.cameraView === 'tps' ? 'fps' : 'tps';
    this.audio.playUiClick();
    return this.cameraView;
  }

  // Mobile / UI control bridge
  public setVirtualJoystick(x: number, y: number): void {
    this.joyX = Math.max(-1, Math.min(1, x));
    this.joyY = Math.max(-1, Math.min(1, y));
  }

  public addLookDelta(dx: number, dy: number): void {
    if (this.phase === 'menu') {
      this.menuYaw += dx * 0.009;
      return;
    }
    if (this.phase !== 'playing' && this.phase !== 'waiting_island' && this.phase !== 'airdrop') {
      return;
    }
    const isAim = this.phase === 'playing' && this.isPlayerAiming();
    const sens =
      (isAim ? this.settings.adsSensitivity : this.settings.sensitivity) * 0.0042;
    const inv = this.settings.invertY ? -1 : 1;
    this.cameraLookDamp.x -= dx * sens;
    this.cameraLookDamp.y -= dy * sens * inv;
  }

  public setTouchFire(active: boolean): void {
    this.audio.unlock();
    this.touchFire = active;
  }

  public setTouchAim(active: boolean): void {
    this.touchAim = active;
  }

  public toggleTouchCrouch(): void {
    if (this.tryStartSlide()) return;
    this.touchCrouch = !this.touchCrouch;
  }

  private tryStartSlide(): boolean {
    const p = this.player;
    if (!p || !p.alive || !p.grounded || this.slideTimer > 0 || this.stamina < 22) return false;
    const hSpd = Math.hypot(p.vel.x, p.vel.z);
    if (hSpd < 6.1) return false;
    this.slideTimer = 0.52;
    this.slideDirX = p.vel.x / hSpd;
    this.slideDirZ = p.vel.z / hSpd;
    this.stamina = Math.max(0, this.stamina - 22);
    this.touchCrouch = false;
    this.audio.playSlide();
    return true;
  }

  public triggerJump(): void {
    this.jumpQueued = true;
  }

  public triggerReload(): void {
    this.reloadQueued = true;
  }

  public triggerSwitchWeapon(): void {
    this.switchQueued = true;
  }

  public startGrenadeCharge(): void {
    if (this.phase !== 'playing' || !this.player || !this.player.alive) return;
    if (this.grenadeCharging) return;
    if (this.grenadesRemaining <= 0) {
      this.audio.playEmptyClick();
      return;
    }
    this.audio.unlock();
    this.audio.playPinPull();
    this.grenadeCharging = true;
    this.grenadeCharge = 0.1;
  }

  public releaseGrenadeCharge(): void {
    if (!this.grenadeCharging) return;
    const power = Math.max(0.08, Math.min(1, this.grenadeCharge));
    this.grenadeCharging = false;
    this.grenadeCharge = 0;
    this.hideGrenadeArc();

    if (this.phase !== 'playing' || !this.player || !this.player.alive) return;
    if (this.grenadesRemaining <= 0) return;
    this.grenadesRemaining--;
    this.playerThrowTimer = 0.42;

    const p = this.player;
    const mesh = buildGrenadeMesh();
    const { pos, vel } = this.computeGrenadeLaunch(p, power);
    pos.addScaledVector(vel, 0.045);
    mesh.position.copy(pos);
    this.scene.add(mesh);
    this.thrownGrenades.push({
      mesh,
      pos,
      vel,
      fuse: 1.55,
      owner: p,
      bounces: 0,
    });
    this.audio.playWeaponSwitch();
  }

  public triggerGrenade(): void {
    this.startGrenadeCharge();
    this.grenadeCharge = 0.58;
    this.releaseGrenadeCharge();
  }

  private computeGrenadeLaunch(p: Actor, charge: number): { pos: THREE.Vector3; vel: THREE.Vector3 } {
    const pos = new THREE.Vector3(p.pos.x, p.pos.y + 1.52, p.pos.z);
    const cosP = Math.cos(p.pitch);
    const fwdX = -Math.sin(p.yaw) * cosP;
    const fwdY = Math.sin(p.pitch) + 0.28 + charge * 0.14;
    const fwdZ = -Math.cos(p.yaw) * cosP;
    const speed = 8.5 + charge * 16.5; // Short toss (8.5 m/s) up to long heave (25 m/s)
    const vel = new THREE.Vector3(fwdX, fwdY, fwdZ).normalize().multiplyScalar(speed);
    return { pos, vel };
  }

  private hideGrenadeArc(): void {
    for (const d of this.arcDots) d.visible = false;
    if (this.arcRing) this.arcRing.visible = false;
  }

  private updateGrenadeArcPreview(p: Actor): void {
    const { pos, vel } = this.computeGrenadeLaunch(p, this.grenadeCharge);
    const simPos = pos.clone();
    const simVel = vel.clone();
    const stepDt = 0.068;
    let landed = false;
    const landingPos = simPos.clone();

    for (let i = 0; i < this.arcDots.length; i++) {
      const dot = this.arcDots[i];
      if (landed) {
        dot.visible = false;
        continue;
      }
      simVel.y -= 19.2 * stepDt;
      simPos.addScaledVector(simVel, stepDt);
      if (simPos.y <= 0.12) {
        simPos.y = 0.12;
        landingPos.copy(simPos);
        landed = true;
      } else {
        landingPos.copy(simPos);
      }
      dot.position.copy(simPos);
      dot.scale.setScalar(0.75 + (1 - i / this.arcDots.length) * 0.55);
      dot.visible = true;
    }

    if (this.arcRing) {
      this.arcRing.position.set(landingPos.x, 0.08, landingPos.z);
      const pulse = 1 + Math.sin(this.elapsed * 9) * 0.04;
      this.arcRing.scale.setScalar(6.5 * pulse);
      this.arcRing.visible = true;
    }
  }

  private clearInputs(): void {
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.touchFire = false;
    this.touchAim = false;
    this.mouseFire = false;
    this.mouseAim = false;
    this.jumpQueued = false;
    this.reloadQueued = false;
    this.switchQueued = false;
    this.grenadeCharging = false;
    this.grenadeCharge = 0;
    this.hideGrenadeArc();
  }

  private isPlayerAiming(): boolean {
    return this.touchAim || this.mouseAim || this.keys.has('KeyQ');
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.phase === 'airdrop') {
      if (e.code === 'Space' || e.code === 'KeyF') {
        e.preventDefault();
        if (this.airdropPhase === 'plane') this.jumpFromPlane();
        else if (this.airdropPhase === 'freefall') this.deployParachute();
      } else if (e.code === 'KeyV' && this.airdropPhase === 'plane') {
        this.togglePlaneCamera();
      }
      this.keys.add(e.code);
      return;
    }
    if (this.phase === 'waiting_island') {
      this.keys.add(e.code);
      if (e.code === 'Space') {
        e.preventDefault();
        this.jumpQueued = true;
      }
      return;
    }
    if (this.phase !== 'playing') return;
    this.keys.add(e.code);
    if (e.code === 'Space') {
      e.preventDefault();
      this.jumpQueued = true;
    } else if (e.code === 'KeyR') {
      this.reloadQueued = true;
    } else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'KeyF') {
      this.switchQueued = true;
    } else if (e.code === 'KeyV') {
      this.toggleViewMode();
    } else if (e.code === 'KeyC') {
      if (!this.tryStartSlide()) {
        this.touchCrouch = !this.touchCrouch;
      }
    } else if (e.code === 'KeyG' && !e.repeat) {
      this.startGrenadeCharge();
    } else if (e.code === 'KeyH') {
      this.startHeal();
    } else if (e.code === 'KeyX') {
      this.toggleAutoRun();
    } else if (e.code === 'KeyZ') {
      this.placePing();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
    if (e.code === 'KeyG') {
      this.releaseGrenadeCharge();
    }
  }

  private handleBlur(): void {
    this.clearInputs();
  }

  private handleMouseDown(e: MouseEvent): void {
    this.audio.unlock();
    if (this.phase === 'menu') {
      this.pointerDragActive = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      return;
    }
    if (this.phase !== 'playing') return;
    if (e.button === 0) {
      this.mouseFire = true;
      this.pointerDragActive = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
    } else if (e.button === 2) {
      this.mouseAim = true;
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (this.phase === 'menu' && this.pointerDragActive) {
      const dx = e.clientX - this.lastDragX;
      this.lastDragX = e.clientX;
      this.menuYaw += dx * 0.01;
      return;
    }
    if (this.phase !== 'playing') return;
    if (this.pointerLocked) {
      this.addLookDelta(e.movementX, e.movementY);
    } else if (this.pointerDragActive) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.addLookDelta(dx * 1.15, dy * 1.15);
    }
  }

  private handleMouseUp(): void {
    this.mouseFire = false;
    this.mouseAim = false;
    this.pointerDragActive = false;
  }

  private handlePointerLockChange(): void {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
  }

  public requestPointerLock(): void {
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // mobile / iframe safe fallback
    }
  }

  // Loop pacing respecting software WebGL rule
  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    // Gentle floating battlefield dust motes
    if (this.dustPoints) {
      this.dustPoints.rotation.y += dt * 0.012;
      this.dustPoints.position.y = Math.sin(this.elapsed * 0.35) * 0.25;
    }

    if (this.phase === 'menu') {
      this.updateMenuShowcase(dt);
    } else if (this.phase === 'waiting_island') {
      this.updateWaitingIsland(dt);
    } else if (this.phase === 'airdrop') {
      this.updateAirdropSequence(dt);
    } else if (this.phase === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.updateMatch(dt);
      }
    } else if (this.phase === 'ended' && this.player) {
      updateCharacterAnimation(
        this.player.rig,
        {
          speed: 0,
          maxSpeed: 5,
          sprinting: false,
          crouching: false,
          aiming: false,
          grounded: true,
          verticalVel: 0,
          reloading: false,
          reloadProgress: 0,
          switching: false,
          victory: this.matchOutcome !== 'defeat',
          defeated: this.matchOutcome === 'defeat',
          lookPitch: 0,
        },
        dt,
        this.elapsed
      );
      const p = this.player.pos;
      const a = this.elapsed * 0.38;
      _camPos.set(p.x + Math.sin(a) * 4.4, p.y + 1.85, p.z + Math.cos(a) * 4.4);
      this.camera.position.lerp(_camPos, 1 - Math.exp(-3 * dt));
      this.camera.lookAt(p.x, p.y + 1.3, p.z);
    }

    this.updateFx(dt);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  }

  private updateMenuShowcase(dt: number): void {
    const rig = this.menuRig;
    if (!rig || !this.arena) return;

    const basePos = this.arena.menuShowcasePos;
    rig.root.position.copy(basePos);
    rig.root.rotation.y = THREE.MathUtils.lerp(
      rig.root.rotation.y,
      this.menuYaw,
      1 - Math.exp(-10 * dt)
    );

    updateCharacterAnimation(
      rig,
      {
        speed: 0,
        maxSpeed: 5,
        sprinting: false,
        crouching: false,
        aiming: this.menuPanel === 'weapons',
        grounded: true,
        verticalVel: 0,
        reloading: false,
        reloadProgress: 0,
        switching: false,
        victory: false,
        defeated: false,
        lookPitch: 0,
      },
      dt,
      this.elapsed
    );

    // Smooth camera framing depending on active menu panel
    let targetDist = 4.6;
    let targetHeight = 1.65;
    let targetOffsetX = -0.95; // leaves right/left space for clean UI
    let lookHeight = 1.28;
    let orbitAmp = 0.14;

    if (this.menuPanel === 'character') {
      targetDist = 3.2;
      targetHeight = 1.45;
      targetOffsetX = 0.72;
      lookHeight = 1.08;
      orbitAmp = 0.04;
    } else if (this.menuPanel === 'weapons' || this.menuPanel === 'loadout' || this.menuPanel === 'inventory') {
      targetDist = 2.25;
      targetHeight = 1.42;
      targetOffsetX = 0.56;
      lookHeight = 1.24;
      orbitAmp = 0.05;
    } else if (this.menuPanel === 'maps') {
      targetDist = 14.5;
      targetHeight = 9.5;
      targetOffsetX = 0;
      lookHeight = 1.5;
      orbitAmp = 0.35;
    } else if (
      this.menuPanel === 'modes' ||
      this.menuPanel === 'settings' ||
      this.menuPanel === 'store' ||
      this.menuPanel === 'missions' ||
      this.menuPanel === 'events' ||
      this.menuPanel === 'friends' ||
      this.menuPanel === 'profile'
    ) {
      targetDist = 5.1;
      targetHeight = 1.75;
      targetOffsetX = 1.05;
      lookHeight = 1.22;
      orbitAmp = 0.08;
    }

    const drift = Math.sin(this.elapsed * 0.25) * orbitAmp;
    _camPos.set(
      basePos.x + targetOffsetX + Math.sin(drift) * targetDist,
      basePos.y + targetHeight,
      basePos.z + Math.cos(drift) * targetDist
    );
    _camLook.set(basePos.x + targetOffsetX * 0.65, basePos.y + lookHeight, basePos.z);

    this.camera.position.lerp(_camPos, 1 - Math.exp(-4.5 * dt));
    this.camera.lookAt(_camLook);
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 48, 1 - Math.exp(-5 * dt));
    this.camera.updateProjectionMatrix();
  }

  private updateMatch(dt: number): void {
    this.matchElapsed += dt;
    this.matchTimeRemaining = Math.max(0, this.matchTimeRemaining - dt);
    if (this.statusBannerTimer > 0) {
      this.statusBannerTimer = Math.max(0, this.statusBannerTimer - dt);
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.hitMarkerTimer > 0) {
      this.hitMarkerTimer -= dt;
      if (this.hitMarkerTimer <= 0) this.hitMarker = 'none';
    }
    this.damageFlash = Math.max(0, this.damageFlash - dt * 1.9);
    this.shakeAmp = Math.max(0, this.shakeAmp - dt * 4.5);

    // Update kill feed lifetimes
    for (let i = this.killFeed.length - 1; i >= 0; i--) {
      this.killFeed[i].timeLeft -= dt;
      if (this.killFeed[i].timeLeft <= 0) this.killFeed.splice(i, 1);
    }

    // Update floating damage popup lifetimes
    for (let i = this.floatingDamages.length - 1; i >= 0; i--) {
      const fd = this.floatingDamages[i];
      fd.life -= dt;
      fd.worldPos.y += dt * 1.15;
      if (fd.life <= 0) this.floatingDamages.splice(i, 1);
    }
    if (this.shotBadgeState) {
      this.shotBadgeState.timeLeft -= dt;
      if (this.shotBadgeState.timeLeft <= 0) this.shotBadgeState = null;
    }
    if (this.medalState) {
      this.medalState.timeLeft -= dt;
      if (this.medalState.timeLeft <= 0) this.medalState = null;
    }
    if (this.rapidKillTimer > 0) {
      this.rapidKillTimer -= dt;
      if (this.rapidKillTimer <= 0) this.rapidKillCount = 0;
    }

    // Subtle rising battlefield smoke plumes
    for (const em of this.smokeEmitters) {
      em.accum += dt;
      if (em.accum >= 0.48) {
        em.accum = 0;
        const p = this.puffs.find((x) => x.life <= 0);
        if (p) {
          p.sprite.position.set(
            em.pos.x + (Math.random() - 0.5) * 0.7,
            em.pos.y,
            em.pos.z + (Math.random() - 0.5) * 0.7
          );
          p.vel.set(0.35 + (Math.random() - 0.5) * 0.4, 1.8 + Math.random() * 0.8, 0.25);
          const mat = p.sprite.material as THREE.SpriteMaterial;
          mat.color.setHex(0x4b4742);
          mat.opacity = 0.28;
          p.startScale = 0.9;
          p.grow = 3.2;
          p.sprite.scale.setScalar(0.9);
          p.sprite.visible = true;
          p.maxLife = 2.6;
          p.life = p.maxLife;
        }
      }
    }

    // Low health heartbeat SFX loop
    if (this.player && this.player.alive && this.player.hp < 35) {
      this.heartbeatAccum -= dt;
      if (this.heartbeatAccum <= 0) {
        this.heartbeatAccum = this.player.hp < 18 ? 0.68 : 1.05;
        this.audio.playHeartbeat();
      }
    } else {
      this.heartbeatAccum = 0.2;
    }

    // Update player
    if (this.player) {
      this.updatePlayer(this.player, dt);
    }

    // Update AI bots
    for (const actor of this.actors) {
      if (actor.lastDamagedTimer > 0) {
        actor.lastDamagedTimer = Math.max(0, actor.lastDamagedTimer - dt);
      }
      if (!actor.isPlayer) {
        this.updateBot(actor, dt);
      }
    }

    // Update thrown frag grenades
    this.updateGrenades(dt);

    // Update supply pickups (medkits & ammo crates)
    this.updatePickups(dt);

    // Update Battle Royale shrinking safe zone & world ping beacon
    this.updateSafeZone(dt);
    if (this.pingTimer > 0 && this.pingGroup) {
      this.pingTimer -= dt;
      this.pingGroup.children[1].rotation.y += dt * 3.2;
      this.pingGroup.children[1].position.y = 2.4 + Math.sin(this.elapsed * 4.5) * 0.25;
      if (this.pingTimer <= 0) {
        this.pingGroup.visible = false;
        this.pingPos = null;
      }
    }

    // Update target practice targets
    if (this.currentMode === 'practice') {
      let aliveCount = 0;
      for (const t of this.targets) {
        if (t.alive) {
          aliveCount++;
          t.downAngle = THREE.MathUtils.lerp(t.downAngle, 0, 1 - Math.exp(-10 * dt));
        } else {
          t.downAngle = THREE.MathUtils.lerp(t.downAngle, Math.PI * 0.48, 1 - Math.exp(-12 * dt));
        }
        t.hinge.rotation.x = -t.downAngle;
        if (t.flashTimer > 0) {
          t.flashTimer = Math.max(0, t.flashTimer - dt);
          t.plateMat.emissive.setHex(0xff9b2f);
          t.plateMat.emissiveIntensity = t.flashTimer * 4;
        } else {
          t.plateMat.emissiveIntensity = 0;
        }
      }
      if (aliveCount === 0 && this.targets.length > 0) {
        this.wave++;
        this.statusBanner = `Wave ${this.wave}`;
        this.statusBannerTimer = 2.0;
        this.audio.playMatchStart();
        this.spawnTargetWave();
      }
    }

    // Check match completion conditions
    this.checkMatchEnd();

    // Update camera + FPS 3D viewmodel + tactical laser sight
    if (this.player) {
      this.updateCombatCamera(this.player, dt);
      this.updateFpsViewModel(this.player, dt);
      this.updateLaserSight(this.player);
    }

    // Decay dynamic point light
    this.playerLight.intensity = Math.max(0, this.playerLight.intensity - dt * 28);

    // Throttled HUD emitter (~18Hz)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.055) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updatePlayer(p: Actor, dt: number): void {
    // Handle respawn if eliminated
    if (!p.alive) {
      p.respawnTimer -= dt;
      updateCharacterAnimation(
        p.rig,
        {
          speed: 0,
          maxSpeed: 6,
          sprinting: false,
          crouching: false,
          aiming: false,
          grounded: true,
          verticalVel: 0,
          reloading: false,
          reloadProgress: 0,
          switching: false,
          victory: false,
          defeated: true,
          lookPitch: 0,
        },
        dt,
        this.elapsed
      );
      if (p.respawnTimer <= 0) {
        this.respawnActor(p);
      }
      return;
    }

    // Apply queued look deltas + recoil recovery
    const manualLookMag = Math.hypot(this.cameraLookDamp.x, this.cameraLookDamp.y);
    const aiming = this.isPlayerAiming();
    const wantsFire = this.touchFire || this.mouseFire;

    // Suppress random recoil drift while auto-aim is actively locked onto a body
    const recoilScale = this.settings.autoAimAssist && this.targetLocked && (aiming || wantsFire) ? 0.15 : 1;
    p.yaw += this.cameraLookDamp.x + this.recoilKickYaw * dt * 10 * recoilScale;
    p.pitch = THREE.MathUtils.clamp(
      p.pitch + this.cameraLookDamp.y + this.recoilKickPitch * dt * 10 * recoilScale,
      -1.05,
      0.85
    );
    this.cameraLookDamp.set(0, 0);
    this.recoilKickPitch = THREE.MathUtils.lerp(this.recoilKickPitch, 0, 1 - Math.exp(-14 * dt));
    this.recoilKickYaw = THREE.MathUtils.lerp(this.recoilKickYaw, 0, 1 - Math.exp(-14 * dt));

    // Auto-Aim Body Lock: smoothly snaps/tracks nearest visible enemy torso
    this.updateBodyAutoAim(p, dt, manualLookMag, aiming, wantsFire);

    // Movement input vector (with mobile Auto-Run sprint lock support)
    if (this.joyY < -0.25 || this.keys.has('KeyS') || this.keys.has('ArrowDown')) {
      this.autoRun = false;
    }
    let ix = this.joyX;
    let iz = -this.joyY; // joyY > 0 is forward (-Z)
    if (this.autoRun && Math.abs(iz) < 0.15) iz = -1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz += 1;

    const inputLen = Math.hypot(ix, iz);
    if (inputLen > 1) {
      ix /= inputLen;
      iz /= inputLen;
    }

    const crouching = this.touchCrouch || this.keys.has('ControlLeft');
    const wantsSprint =
      !aiming &&
      !crouching &&
      (this.autoRun || this.keys.has('ShiftLeft') || this.joyY > 0.85) &&
      inputLen > 0.4 &&
      this.stamina > 8;

    if (wantsSprint) {
      this.stamina = Math.max(0, this.stamina - dt * 18);
    } else {
      this.stamina = Math.min(100, this.stamina + dt * 22);
    }

    const charSpeedMult = CHARACTERS[this.loadout.character].speedMult;
    const baseSpeed = aiming ? 3.5 : crouching ? 3.2 : wantsSprint ? 8.6 : 6.0;
    const moveSpeed = baseSpeed * charSpeedMult;

    // Transform input by player yaw (-Z is forward)
    const sinY = Math.sin(p.yaw);
    const cosY = Math.cos(p.yaw);
    const worldX = ix * cosY + iz * sinY;
    const worldZ = -ix * sinY + iz * cosY;

    const accel = p.grounded ? 16 : 6;
    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
      const slideSpd = 9.8 * (0.45 + 0.55 * (this.slideTimer / 0.52));
      p.vel.x = this.slideDirX * slideSpd;
      p.vel.z = this.slideDirZ * slideSpd;
      this.slideDustAccum += dt;
      if (this.slideDustAccum > 0.065) {
        this.slideDustAccum = 0;
        this.spawnImpactPuff(p.pos, _up, false);
      }
    } else {
      p.vel.x = THREE.MathUtils.lerp(p.vel.x, worldX * moveSpeed, 1 - Math.exp(-accel * dt));
      p.vel.z = THREE.MathUtils.lerp(p.vel.z, worldZ * moveSpeed, 1 - Math.exp(-accel * dt));
    }

    // Jump & coyote time
    if (p.grounded) {
      p.coyoteTimer = 0.12;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (this.jumpQueued) {
      this.jumpQueued = false;
      if (p.coyoteTimer > 0) {
        p.vel.y = 7.4;
        p.grounded = false;
        p.coyoteTimer = 0;
        this.touchCrouch = false;
      }
    }

    // Gravity
    p.vel.y -= 19.8 * dt;

    // Integrate & collide
    this.moveAndCollide(p, dt);

    // Footstep sound
    const horizSpeed = Math.hypot(p.vel.x, p.vel.z);
    if (p.grounded && horizSpeed > 1.2) {
      this.footstepAccum += dt * (wantsSprint ? 3.3 : crouching ? 1.5 : 2.3);
      if (this.footstepAccum >= 1) {
        this.footstepAccum = 0;
        this.audio.playFootstep(wantsSprint);
      }
    }

    // Weapon switching
    if (this.switchQueued && !p.switching) {
      this.switchQueued = false;
      // Save current slot ammo
      if (this.activeSlot === 'primary') {
        this.primaryAmmo = p.ammo;
        this.primaryReserve = p.reserve;
        this.activeSlot = 'secondary';
        p.weaponId = this.loadout.secondary;
        p.ammo = this.secondaryAmmo;
        p.reserve = this.secondaryReserve;
      } else {
        this.secondaryAmmo = p.ammo;
        this.secondaryReserve = p.reserve;
        this.activeSlot = 'primary';
        p.weaponId = this.loadout.primary;
        p.ammo = this.primaryAmmo;
        p.reserve = this.primaryReserve;
      }
      p.reloading = false;
      p.reloadTimer = 0;
      p.switching = true;
      p.switchTimer = 0.34;
      attachWeaponToRig(p.rig, p.weaponId, this.textures);
      this.rebuildFpsViewModel(p.weaponId);
      this.audio.playWeaponSwitch();
    }
    if (p.switching) {
      p.switchTimer -= dt;
      if (p.switchTimer <= 0) p.switching = false;
    }

    // Reloading
    const wSpec = WEAPONS[p.weaponId];
    if (
      this.reloadQueued &&
      !p.reloading &&
      !p.switching &&
      p.ammo < wSpec.magSize &&
      (p.reserve > 0 || MODES[this.currentMode].unlimitedAmmo)
    ) {
      this.reloadQueued = false;
      p.reloading = true;
      p.reloadTimer = wSpec.reloadTime;
      this.audio.playReload('start');
    } else {
      this.reloadQueued = false;
    }

    if (p.reloading) {
      p.reloadTimer -= dt;
      if (p.reloadTimer <= 0) {
        p.reloading = false;
        const needed = wSpec.magSize - p.ammo;
        if (MODES[this.currentMode].unlimitedAmmo) {
          p.ammo = wSpec.magSize;
        } else {
          const take = Math.min(needed, p.reserve);
          p.ammo += take;
          p.reserve -= take;
        }
        this.audio.playReload('complete');
      }
    }

    // Active carryable Medkit quick-heal timer (cancels if firing or sprinting)
    if (this.healTimer > 0) {
      if (wantsFire || wantsSprint) {
        this.healTimer = 0;
      } else {
        this.healTimer -= dt;
        if (this.healTimer <= 0) {
          this.healTimer = 0;
          if (this.medkits > 0) {
            this.medkits--;
            p.hp = Math.min(p.maxHp, p.hp + 55);
            p.armor = Math.min(p.maxArmor, p.armor + 25);
            this.audio.playHealComplete();
            this.setShotBadge('pickup', 55, '+55 HP / +25 ARMOR');
          }
        }
      }
    }

    // Firing
    p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    if (wantsFire && !p.reloading && !p.switching && p.fireCooldown <= 0) {
      if (p.ammo > 0) {
        this.fireActorWeapon(p, aiming);
      } else {
        this.audio.playEmptyClick();
        p.fireCooldown = 0.32;
        if (p.reserve > 0 || MODES[this.currentMode].unlimitedAmmo) {
          p.reloading = true;
          p.reloadTimer = wSpec.reloadTime;
          this.audio.playReload('start');
        }
      }
    }

    // Dynamic crosshair spread readout
    const baseSpread = aiming ? 4 : crouching ? 8 : wantsSprint ? 22 : 12;
    this.crosshairSpread = THREE.MathUtils.lerp(
      this.crosshairSpread,
      baseSpread + p.rig.recoilAmount * 14 + horizSpeed * 1.1,
      1 - Math.exp(-16 * dt)
    );

    // Sync mesh & animate
    p.rig.root.position.copy(p.pos);
    p.rig.root.rotation.y = p.yaw;
    p.rig.root.visible = this.cameraView === 'tps';

    if (this.playerThrowTimer > 0) {
      this.playerThrowTimer = Math.max(0, this.playerThrowTimer - dt);
    }
    if (this.grenadeCharging) {
      this.grenadeCharge = Math.min(1, this.grenadeCharge + dt * 0.92);
      this.updateGrenadeArcPreview(p);
    } else {
      this.hideGrenadeArc();
    }

    updateCharacterAnimation(
      p.rig,
      {
        speed: horizSpeed,
        maxSpeed: 8.6,
        sprinting: wantsSprint,
        crouching,
        aiming,
        grounded: p.grounded,
        verticalVel: p.vel.y,
        reloading: p.reloading,
        reloadProgress: p.reloading ? 1 - p.reloadTimer / wSpec.reloadTime : 0,
        switching: p.switching,
        victory: false,
        defeated: false,
        lookPitch: p.pitch,
        throwing: this.playerThrowTimer > 0,
        throwCharge: this.grenadeCharging ? this.grenadeCharge : 0,
      },
      dt,
      this.elapsed
    );

    // Passive shield regen out of combat
    if (this.damageFlash <= 0 && p.armor < p.maxArmor) {
      p.armor = Math.min(p.maxArmor, p.armor + dt * 3.5);
    }
  }

  private updateBodyAutoAim(
    p: Actor,
    dt: number,
    manualLookMag: number,
    aiming: boolean,
    wantsFire: boolean
  ): void {
    if (!this.settings.autoAimAssist) {
      this.targetLocked = false;
      return;
    }

    // Allow player to break off target if strongly dragging camera manually
    if (manualLookMag > 0.085 && !wantsFire) {
      this.targetLocked = false;
      return;
    }

    const crouchOffset = p.rig.crouchBlend * 0.42;
    const rightX = Math.cos(p.yaw);
    const rightZ = -Math.sin(p.yaw);
    const shoulderOffset =
      this.cameraView === 'fps' ? 0 : aiming ? 0.68 : 0.88;
    const eyeX = p.pos.x + rightX * shoulderOffset;
    const eyeY = p.pos.y + (this.cameraView === 'fps' ? 1.56 : 1.62) - crouchOffset;
    const eyeZ = p.pos.z + rightZ * shoulderOffset;

    const maxRange = Math.min(70, WEAPONS[p.weaponId].range);
    const maxConeRad = aiming || wantsFire ? 1.25 : 0.68; // wide lock cone when aiming/firing (~72°)

    let bestScore = Infinity;
    let found = false;
    let bestYaw = p.yaw;
    let bestPitch = p.pitch;

    const considerPoint = (tx: number, ty: number, tz: number, dist: number, rawTargetPos: THREE.Vector3) => {
      if (dist > maxRange || dist < 0.8) return;
      const dx = tx - eyeX;
      const dy = ty - eyeY;
      const dz = tz - eyeZ;
      const horiz = Math.hypot(dx, dz);
      const tYaw = Math.atan2(-dx, -dz);
      const tPitch = THREE.MathUtils.clamp(Math.atan2(dy, Math.max(0.1, horiz)), -1.0, 0.8);

      let dYaw = ((tYaw - p.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (dYaw < -Math.PI) dYaw += Math.PI * 2;
      const dPitch = tPitch - p.pitch;
      const angDist = Math.hypot(dYaw, dPitch);

      // When actively firing/aiming, allow locking onto close visible enemies even slightly wider
      const effectiveCone = (aiming || wantsFire) && dist < 24 ? 1.75 : maxConeRad;
      if (angDist > effectiveCone) return;

      if (!this.checkLineOfSight(p.pos, rawTargetPos)) return;

      // Prioritize angular closeness to crosshair, slightly favoring nearer threats
      const score = angDist * 2.2 + (dist / maxRange) * 0.45;
      if (score < bestScore) {
        bestScore = score;
        bestYaw = tYaw;
        bestPitch = tPitch;
        this.lockPoint.set(tx, ty, tz);
        found = true;
      }
    };

    if (this.currentMode === 'practice') {
      for (const t of this.targets) {
        if (!t.alive) continue;
        const dist = p.pos.distanceTo(t.basePos);
        considerPoint(t.basePos.x, t.basePos.y + 1.15, t.basePos.z, dist, t.basePos);
      }
    } else {
      for (const other of this.actors) {
        if (other === p || !other.alive) continue;
        if (p.team !== 'ffa' && other.team === p.team) continue;
        const dist = p.pos.distanceTo(other.pos);
        // Lock precisely onto enemy torso / armored chest center
        considerPoint(other.pos.x, other.pos.y + 1.24, other.pos.z, dist, other.pos);
      }
    }

    this.targetLocked = found;
    if (!found) return;

    // Fast, crisp lock when aiming or firing; smooth body tracking while moving
    const lockSpeed = aiming || wantsFire ? 24 : 11;
    const alpha = 1 - Math.exp(-lockSpeed * dt);
    p.yaw = lerpAngle(p.yaw, bestYaw, alpha);
    p.pitch = THREE.MathUtils.lerp(p.pitch, bestPitch, alpha);
  }

  private fireActorWeapon(actor: Actor, aiming: boolean): void {
    const wSpec = WEAPONS[actor.weaponId];
    actor.ammo = Math.max(0, actor.ammo - 1);
    actor.fireCooldown = 1 / wSpec.fireRate;
    actor.rig.recoilAmount = Math.min(1.5, actor.rig.recoilAmount + 0.55);
    actor.firingVisualTimer = 0.28;

    if (actor.rig.activeWeapon) {
      actor.rig.activeWeapon.flashTimer = 0.065;
    }

    if (actor.isPlayer) {
      this.shotsFired++;
      this.recoilKickPitch += wSpec.recoilPitch * (aiming ? 0.65 : 1);
      this.recoilKickYaw += (Math.random() - 0.5) * wSpec.recoilYaw * 2;
      this.shakeAmp = Math.min(0.45, this.shakeAmp + (wSpec.id === 'm870' ? 0.22 : 0.08));
      this.fpsRecoilKick = Math.min(1.4, this.fpsRecoilKick + (wSpec.id === 'm870' ? 1.15 : 0.52));
      if (this.fpsView) {
        this.fpsView.weapon.flashTimer = 0.065;
      }
      this.audio.playGunshot(wSpec.id, 1);

      if (actor.rig.activeWeapon) {
        actor.rig.activeWeapon.muzzlePoint.getWorldPosition(_v1);
        this.playerLight.position.copy(_v1);
        this.playerLight.intensity = 6;
        this.spawnShellCasing(actor);
        // Subtle rising gunpowder muzzle smoke wisp
        const smoke = this.puffs.find((x) => x.life <= 0);
        if (smoke) {
          smoke.sprite.position.copy(_v1);
          smoke.vel.set((Math.random() - 0.5) * 0.4, 0.9 + Math.random() * 0.4, (Math.random() - 0.5) * 0.4);
          const sm = smoke.sprite.material as THREE.SpriteMaterial;
          sm.color.setHex(0xcbd5e1);
          sm.opacity = 0.28;
          smoke.startScale = 0.14;
          smoke.grow = 0.52;
          smoke.sprite.scale.setScalar(0.14);
          smoke.sprite.visible = true;
          smoke.maxLife = 0.34;
          smoke.life = 0.34;
        }
      }
    } else if (this.player) {
      const dist = actor.pos.distanceTo(this.player.pos);
      this.audio.playGunshot(wSpec.id, Math.max(0.08, 1 - dist / 65));
      if (actor.rig.activeWeapon && dist < 24) {
        this.spawnShellCasing(actor);
      }
    }

    // Muzzle world origin for tracers
    const muzzleOrigin = _v2;
    if (actor.rig.activeWeapon && !(actor.isPlayer && this.cameraView === 'fps')) {
      actor.rig.activeWeapon.muzzlePoint.getWorldPosition(muzzleOrigin);
    } else {
      muzzleOrigin.copy(actor.pos).add(_v1.set(0, 1.45, 0));
    }

    // Perform raycast shots
    for (let p = 0; p < wSpec.pellets; p++) {
      let origin = _v1;
      let dir = _dir;

      if (actor.isPlayer) {
        // Shoot directly through camera center crosshair
        this.camera.getWorldPosition(origin);
        this.camera.getWorldDirection(dir);
      } else {
        origin.set(actor.pos.x, actor.pos.y + 1.48, actor.pos.z);
        dir.set(-Math.sin(actor.yaw), Math.sin(actor.pitch), -Math.cos(actor.yaw)).normalize();
      }

      const baseSpread = actor.isPlayer
        ? aiming
          ? wSpec.spreadAds
          : wSpec.spreadHip
        : 0.044 * getAiProfile(this.settings.botDifficulty).spreadMult;
      const spread =
        actor.isPlayer && this.settings.autoAimAssist && this.targetLocked
          ? baseSpread * 0.25
          : baseSpread;

      dir.x += (Math.random() - 0.5) * spread;
      dir.y += (Math.random() - 0.5) * spread;
      dir.z += (Math.random() - 0.5) * spread;
      dir.normalize();

      this.raycaster.set(origin, dir);
      this.raycaster.near = actor.isPlayer && this.cameraView === 'tps' ? 1.8 : 0.2;
      this.raycaster.far = wSpec.range;

      // Build hit candidates: world proxies + enemy actors + practice targets
      let bestDist = wSpec.range;
      let hitPoint: THREE.Vector3 | null = null;
      let hitNormal: THREE.Vector3 | null = null;
      let hitActor: Actor | null = null;
      let hitHead = false;
      let hitTarget: PracticeTarget | null = null;

      // World geometry
      if (this.arena) {
        const wHits = this.raycaster.intersectObjects(this.arena.raycastMeshes, false);
        if (wHits.length > 0 && wHits[0].distance < bestDist) {
          bestDist = wHits[0].distance;
          hitPoint = wHits[0].point.clone();
          hitNormal = wHits[0].face?.normal?.clone() || new THREE.Vector3(0, 1, 0);
        }
      }

      // Actors
      for (const other of this.actors) {
        if (other === actor || !other.alive) continue;
        if (actor.team !== 'ffa' && other.team === actor.team) continue;

        const hHits = this.raycaster.intersectObject(other.rig.headHitMesh, false);
        if (hHits.length > 0 && hHits[0].distance < bestDist) {
          bestDist = hHits[0].distance;
          hitPoint = hHits[0].point.clone();
          hitActor = other;
          hitHead = true;
          hitTarget = null;
          continue;
        }
        const bHits = this.raycaster.intersectObjects(other.rig.hitMeshes, false);
        if (bHits.length > 0 && bHits[0].distance < bestDist) {
          bestDist = bHits[0].distance;
          hitPoint = bHits[0].point.clone();
          hitActor = other;
          hitHead = false;
          hitTarget = null;
        }
      }

      // Reactive targets
      if (actor.isPlayer && this.currentMode === 'practice') {
        for (const t of this.targets) {
          if (!t.alive) continue;
          const th = this.raycaster.intersectObject(t.headHit, false);
          if (th.length > 0 && th[0].distance < bestDist) {
            bestDist = th[0].distance;
            hitPoint = th[0].point.clone();
            hitTarget = t;
            hitHead = true;
            hitActor = null;
            continue;
          }
          const tb = this.raycaster.intersectObject(t.bodyHit, false);
          if (tb.length > 0 && tb[0].distance < bestDist) {
            bestDist = tb[0].distance;
            hitPoint = tb[0].point.clone();
            hitTarget = t;
            hitHead = false;
            hitActor = null;
          }
        }
      }

      const endPoint =
        hitPoint || origin.clone().addScaledVector(dir, Math.min(wSpec.range, 90));
      this.spawnTracer(muzzleOrigin, endPoint, actor.isPlayer ? 0xffd77e : 0xff8f5e);

      if (hitTarget && actor.isPlayer) {
        const dmg = hitHead ? 100 : 50;
        this.shotsHit++;
        this.damageDealt += dmg;
        hitTarget.alive = false;
        hitTarget.flashTimer = 0.25;
        this.combo++;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        this.comboTimer = 3.5;
        this.kills++;
        if (hitHead) this.headshots++;
        this.score += (hitHead ? 150 : 100) + this.combo * 15;
        this.hitMarker = hitHead ? 'headshot' : 'hit';
        this.hitMarkerTimer = 0.24;
        this.pushDamagePopup(endPoint, dmg, hitHead, true);
        this.setShotBadge(hitHead ? 'headshot' : 'body', dmg, hitHead ? 'HEADSHOT' : 'BODY HIT');
        if (hitHead) this.audio.playHeadshotCrunch();
        this.audio.playTargetClang();
        this.spawnImpactPuff(endPoint, hitNormal || _up, true);
      } else if (hitActor && hitPoint) {
        const dmg = Math.round(wSpec.damage * (hitHead ? wSpec.headshotMult : 1));
        this.applyDamage(hitActor, actor, dmg, hitHead, wSpec.name, hitPoint);
        this.spawnImpactPuff(hitPoint, hitNormal || _up, true);
      } else if (hitPoint && hitNormal) {
        this.spawnImpactPuff(hitPoint, hitNormal, false);
        this.spawnImpactDecal(hitPoint, hitNormal, 0.085);
        // Bullet near-miss whiz sound when enemy round snaps close past the player
        if (!actor.isPlayer && this.player && this.player.alive) {
          const dClose = hitPoint.distanceTo(this.player.pos);
          if (dClose < 4.5) this.audio.playBulletWhiz();
        }
      }
    }
  }

  private pushDamagePopup(
    worldPos: THREE.Vector3,
    amount: number,
    headshot: boolean,
    kill: boolean
  ): void {
    const pos = worldPos.clone();
    pos.x += (Math.random() - 0.5) * 0.26;
    pos.y += 0.22;
    pos.z += (Math.random() - 0.5) * 0.26;
    this.floatingDamages.push({
      id: this.nextPopupId++,
      amount,
      headshot,
      kill,
      worldPos: pos,
      life: 0.92,
      maxLife: 0.92,
    });
    if (this.floatingDamages.length > 18) this.floatingDamages.shift();
  }

  private setShotBadge(
    kind: 'headshot' | 'body' | 'kill' | 'pickup',
    amount: number,
    label: string
  ): void {
    const dur = kind === 'headshot' || kind === 'kill' ? 0.95 : 0.62;
    this.shotBadgeState = {
      id: this.nextPopupId++,
      kind,
      amount,
      label,
      timeLeft: dur,
      maxTime: dur,
    };
  }

  private applyDamage(
    victim: Actor,
    attacker: Actor,
    amount: number,
    headshot: boolean,
    weaponName: string,
    hitWorldPos?: THREE.Vector3
  ): void {
    if (!victim.alive) return;
    victim.rig.hitFlash = 1.0;
    victim.rig.hitFlashHead = headshot;
    victim.rig.flinchAmount = headshot ? 1.25 : 0.78;
    victim.rig.flinchSide = Math.random() > 0.5 ? 1 : -1;
    victim.lastDamagedTimer = 3.5;

    const prevArmor = victim.armor;
    let rem = amount;
    if (victim.armor > 0) {
      const absorbed = Math.min(victim.armor, Math.round(rem * 0.5));
      victim.armor -= absorbed;
      rem -= absorbed;
    }
    victim.hp = Math.max(0, victim.hp - rem);

    if (victim.isPlayer) {
      this.damageFlash = Math.min(1, this.damageFlash + 0.55);
      const dx = attacker.pos.x - victim.pos.x;
      const dz = attacker.pos.z - victim.pos.z;
      this.damageAngle = Math.atan2(-dx, -dz) - victim.yaw;
      this.shakeAmp = Math.min(0.45, this.shakeAmp + 0.14);
      if (prevArmor > 0 && victim.armor <= 0) {
        this.audio.playArmorBreak();
      } else {
        this.audio.playPlayerDamage();
      }
    }

    if (attacker.isPlayer) {
      this.shotsHit++;
      this.damageDealt += amount;
      const pPos =
        hitWorldPos ||
        new THREE.Vector3(
          victim.pos.x,
          victim.pos.y + (headshot ? 1.78 : 1.28),
          victim.pos.z
        );
      this.pushDamagePopup(pPos, amount, headshot, victim.hp <= 0);
    }

    if (victim.hp <= 0) {
      victim.alive = false;
      victim.respawnTimer = victim.isPlayer ? 2.6 : 3.2;

      if (!victim.isPlayer && isBattleRoyaleMode(this.currentMode)) {
        this.spawnLootDrop(victim.pos);
      }

      if (attacker.team === 'alpha') this.teamAlphaScore++;
      else if (attacker.team === 'bravo') this.teamBravoScore++;

      if (attacker.isPlayer) {
        this.kills++;
        this.streak++;
        this.combo++;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        this.comboTimer = 5.0;
        if (headshot) this.headshots++;
        this.score += headshot ? 150 : 100;
        this.hitMarker = headshot ? 'headshot' : 'kill';
        this.hitMarkerTimer = 0.3;
        this.hitstopTimer = 0.04;
        this.setShotBadge(
          headshot ? 'headshot' : 'kill',
          amount,
          headshot ? 'HEADSHOT KILL' : 'ELIMINATED'
        );
        if (headshot) this.audio.playHeadshotCrunch();
        this.audio.playHitMarker(headshot ? 'headshot' : 'kill');

        // Rapid kill & special kill medals
        this.rapidKillCount = this.rapidKillTimer > 0 ? this.rapidKillCount + 1 : 1;
        this.rapidKillTimer = 4.6;
        if (weaponName === 'Frag Grenade') {
          this.awardMedal('BLAST KILL', 'blast');
        } else if (this.rapidKillCount >= 3) {
          this.awardMedal('TRIPLE KILL', 'triple');
        } else if (this.rapidKillCount === 2) {
          this.awardMedal('DOUBLE KILL', 'double');
        } else if (headshot) {
          this.awardMedal('HEADSHOT ACE', 'headshot');
        } else if (this.streak >= 3) {
          this.awardMedal(`${this.streak}x RAMPAGE`, 'streak');
        }

        if (this.streak >= 3) {
          this.statusBanner = `${this.streak} Kill Streak`;
          this.statusBannerTimer = 1.8;
        }
      } else if (attacker.team === 'ffa') {
        // FFA bot scoring tracked separately
      }

      if (victim.isPlayer) {
        this.deaths++;
        this.streak = 0;
        this.statusBanner = `Eliminated by ${attacker.name}`;
        this.statusBannerTimer = 2.4;
      }

      this.killFeed.unshift({
        id: this.nextKillId++,
        killer: attacker.name,
        victim: victim.name,
        weapon: weaponName,
        headshot,
        killerTeam: attacker.team,
        timeLeft: 4.5,
      });
      if (this.killFeed.length > 4) this.killFeed.pop();
    } else if (attacker.isPlayer) {
      this.hitMarker = headshot ? 'headshot' : 'hit';
      this.hitMarkerTimer = 0.18;
      this.setShotBadge(
        headshot ? 'headshot' : 'body',
        amount,
        headshot ? 'HEADSHOT' : 'BODY SHOT'
      );
      if (headshot) this.audio.playHeadshotCrunch();
      else this.audio.playHitMarker('hit');
    }
  }

  private respawnActor(a: Actor): void {
    const arena = this.arena!;
    const pool =
      this.currentMode === 'ffa'
        ? arena.ffaSpawns
        : a.team === 'alpha'
          ? arena.alphaSpawns
          : arena.bravoSpawns;
    const sp = pool[Math.floor(Math.random() * pool.length)];
    a.pos.copy(sp);
    a.vel.set(0, 0, 0);
    a.hp = a.maxHp;
    a.armor = a.maxArmor;
    a.alive = true;
    a.reloading = false;
    a.ammo = WEAPONS[a.weaponId].magSize;
    a.reserve = WEAPONS[a.weaponId].reserveAmmo;
    a.rig.defeatTime = 0;
    a.rig.hips.rotation.set(0, 0, 0);
    a.rig.hips.position.y = 0.94;
    if (a.isPlayer) {
      this.primaryAmmo = WEAPONS[this.loadout.primary].magSize;
      this.primaryReserve = WEAPONS[this.loadout.primary].reserveAmmo;
      this.secondaryAmmo = WEAPONS[this.loadout.secondary].magSize;
      this.secondaryReserve = WEAPONS[this.loadout.secondary].reserveAmmo;
      a.ammo =
        this.activeSlot === 'primary' ? this.primaryAmmo : this.secondaryAmmo;
      a.reserve =
        this.activeSlot === 'primary' ? this.primaryReserve : this.secondaryReserve;
    }
  }

  private updateWaitingIsland(dt: number): void {
    this.waitingCountdown = Math.max(0, this.waitingCountdown - dt);
    const tick = Math.ceil(this.waitingCountdown);
    if (tick < this.waitingLastTick && tick > 0 && tick <= 5) {
      this.audio.playCountdownTick(tick <= 3);
    }
    this.waitingLastTick = tick;

    if (this.waitingWaterMesh) {
      this.waitingWaterMesh.position.y = -1.6 + Math.sin(this.elapsed * 1.4) * 0.14;
    }

    const p = this.player;
    if (p) {
      p.yaw += this.cameraLookDamp.x;
      this.cameraLookDamp.set(0, 0);
      const f =
        (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
        (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
        this.joyY; // joyY > 0 is forward
      const r =
        (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
        this.joyX;
      const sinY = Math.sin(p.yaw);
      const cosY = Math.cos(p.yaw);
      let mx = -sinY * f + cosY * r;
      let mz = -cosY * f - sinY * r;
      const ml = Math.hypot(mx, mz);
      if (ml > 1) {
        mx /= ml;
        mz /= ml;
      }
      const spd = 6.2;
      p.vel.x = THREE.MathUtils.lerp(p.vel.x, mx * spd, 1 - Math.exp(-10 * dt));
      p.vel.z = THREE.MathUtils.lerp(p.vel.z, mz * spd, 1 - Math.exp(-10 * dt));
      if (this.jumpQueued && p.grounded) {
        p.vel.y = 8.4;
        p.grounded = false;
      }
      this.jumpQueued = false;
      p.vel.y -= 19.8 * dt;
      p.pos.addScaledVector(p.vel, dt);
      if (p.pos.y <= 0) {
        p.pos.y = 0;
        p.vel.y = 0;
        p.grounded = true;
      }
      const dist = Math.hypot(p.pos.x, p.pos.z);
      if (dist > 34) {
        p.pos.x = (p.pos.x / dist) * 34;
        p.pos.z = (p.pos.z / dist) * 34;
      }
      p.rig.root.position.copy(p.pos);
      p.rig.root.rotation.y = p.yaw;
      const hs = Math.hypot(p.vel.x, p.vel.z);
      updateCharacterAnimation(
        p.rig,
        {
          speed: hs,
          maxSpeed: spd,
          sprinting: hs > 4.5,
          crouching: false,
          aiming: false,
          grounded: p.grounded,
          verticalVel: p.vel.y,
          reloading: false,
          reloadProgress: 0,
          switching: false,
          victory: false,
          defeated: false,
          lookPitch: p.pitch,
        },
        dt,
        this.elapsed
      );

      // Orbit third-person island camera
      const backX = Math.sin(p.yaw);
      const backZ = Math.cos(p.yaw);
      _camPos.set(p.pos.x + backX * 4.4, p.pos.y + 2.1, p.pos.z + backZ * 4.4);
      this.camera.position.lerp(_camPos, 1 - Math.exp(-14 * dt));
      this.camera.lookAt(p.pos.x, p.pos.y + 1.35, p.pos.z);
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 58, 1 - Math.exp(-6 * dt));
      this.camera.updateProjectionMatrix();
    }

    // Roaming AI bots on waiting island
    for (const a of this.actors) {
      if (a.isPlayer) continue;
      const dx = a.aiTargetPos.x - a.pos.x;
      const dz = a.aiTargetPos.z - a.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 2.4) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 4 + Math.random() * 24;
        a.aiTargetPos.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
      } else {
        a.yaw = lerpAngle(a.yaw, Math.atan2(-dx, -dz), 1 - Math.exp(-5 * dt));
        a.pos.x += (dx / d) * 3.8 * dt;
        a.pos.z += (dz / d) * 3.8 * dt;
      }
      if (Math.random() < dt * 0.14 && a.grounded) {
        a.vel.y = 7.4;
        a.grounded = false;
      }
      a.vel.y -= 19.8 * dt;
      a.pos.y += a.vel.y * dt;
      if (a.pos.y <= 0) {
        a.pos.y = 0;
        a.vel.y = 0;
        a.grounded = true;
      }
      a.rig.root.position.copy(a.pos);
      a.rig.root.rotation.y = a.yaw;
      updateCharacterAnimation(
        a.rig,
        {
          speed: 3.8,
          maxSpeed: 5,
          sprinting: true,
          crouching: false,
          aiming: false,
          grounded: a.grounded,
          verticalVel: a.vel.y,
          reloading: false,
          reloadProgress: 0,
          switching: false,
          victory: false,
          defeated: false,
          lookPitch: 0,
        },
        dt,
        this.elapsed
      );
    }

    if (this.waitingCountdown <= 0) {
      this.startAirplaneDrop();
      return;
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateAirdropSequence(dt: number): void {
    const plane = this.airplane;
    const p = this.player;
    if (!plane || !p) return;

    // Spin turboprops, blink anti-collision strobes, shimmer contrails & drift clouds
    for (const prop of plane.propellers) {
      prop.rotation.z += dt * 42;
    }
    const strobeOn = Math.sin(this.elapsed * 9.5) > 0.72;
    for (const st of plane.strobes) {
      st.visible = strobeOn;
    }
    for (const tr of plane.contrails) {
      const m = tr.material as THREE.MeshBasicMaterial;
      m.opacity = 0.2 + Math.sin(this.elapsed * 6 + tr.position.x) * 0.05;
    }
    const rampMat = plane.rampLight.material as THREE.MeshBasicMaterial;
    rampMat.color.setHex(this.planeProgress > 0.16 ? 0x22c55e : 0xffb347);
    if (this.airdropClouds) {
      this.airdropClouds.rotation.y += dt * 0.004;
    }

    // Advance C-130 Hercules flight path across the full ~1 km valley
    this.planeProgress = Math.min(1, this.planeProgress + dt * 0.044);
    const px = THREE.MathUtils.lerp(-420, 420, this.planeProgress);
    const pz = THREE.MathUtils.lerp(-240, 240, this.planeProgress);
    plane.group.position.set(px, 155 + Math.sin(this.elapsed * 0.85) * 1.1, pz);
    plane.group.lookAt(420, 155, 240);
    plane.group.rotateY(Math.PI); // keep nose aligned strictly forward
    plane.group.rotateZ(Math.sin(this.elapsed * 0.7) * 0.028); // subtle atmospheric banking

    this.planeAudioAccum -= dt;
    if (this.airdropPhase === 'plane' && this.planeAudioAccum <= 0) {
      this.audio.playPlanePulse();
      this.planeAudioAccum = 0.62;
    }

    // 29 AI bots auto-drop along flight path with visible billowing parachutes across the 1 km map
    const arenaHalf = this.arena ? this.arena.halfSize - 10 : 140;
    for (const a of this.actors) {
      if (a.isPlayer || !a.airdropping) continue;
      if (this.planeProgress >= (a.airdropDelay ?? 0.35) && !a.rig.root.visible) {
        const dropScatter = (Math.random() - 0.5) * 95;
        a.pos.set(
          THREE.MathUtils.clamp(px + dropScatter, -arenaHalf, arenaHalf),
          148,
          THREE.MathUtils.clamp(pz + (Math.random() - 0.5) * 95, -arenaHalf, arenaHalf)
        );
        a.vel.set((Math.random() - 0.5) * 8, -12, (Math.random() - 0.5) * 8);
        a.rig.root.visible = true;
      }
      if (a.rig.root.visible && a.airdropping) {
        if (!a.airdropDeployed && a.pos.y < 68) {
          a.airdropDeployed = true;
          if (a.chute) a.chute.root.visible = true;
        }
        const termY = a.airdropDeployed ? -9.5 : -28;
        a.vel.y = THREE.MathUtils.lerp(a.vel.y, termY, 1 - Math.exp(-3 * dt));
        a.pos.addScaledVector(a.vel, dt);
        a.pos.x = THREE.MathUtils.clamp(a.pos.x, -arenaHalf, arenaHalf);
        a.pos.z = THREE.MathUtils.clamp(a.pos.z, -arenaHalf, arenaHalf);
        if (a.chute && a.airdropDeployed) {
          a.chute.deployProgress = Math.min(1, a.chute.deployProgress + dt * 2.2);
          const sc = 0.35 + a.chute.deployProgress * 0.65;
          a.chute.canopy.scale.set(sc, sc, sc);
          a.chute.canopy.rotation.z = Math.sin(this.elapsed * 2.4 + a.pos.x) * 0.08;
        }
        if (a.pos.y <= 0) {
          a.pos.y = 0;
          a.vel.set(0, 0, 0);
          a.airdropping = false;
          if (a.chute) a.chute.root.visible = false;
        }
        a.rig.root.position.copy(a.pos);
        a.rig.root.rotation.y = a.yaw;
      }
    }

    if (this.airdropPhase === 'plane') {
      this.cameraLookDamp.set(0, 0);
      p.pos.copy(plane.group.position);
      if (this.planeCameraInterior) {
        const anchorWorld = new THREE.Vector3();
        plane.interiorCamAnchor.getWorldPosition(anchorWorld);
        this.camera.position.lerp(anchorWorld, 1 - Math.exp(-8 * dt));
        const lookBack = new THREE.Vector3();
        plane.rampLight.getWorldPosition(lookBack);
        lookBack.y -= 0.8;
        this.camera.lookAt(lookBack);
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 64, 1 - Math.exp(-5 * dt));
      } else {
        const extPos = new THREE.Vector3();
        plane.exteriorCamAnchor.getWorldPosition(extPos);
        this.camera.position.lerp(extPos, 1 - Math.exp(-4.5 * dt));
        this.camera.lookAt(plane.group.position.x, plane.group.position.y - 4, plane.group.position.z);
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 56, 1 - Math.exp(-5 * dt));
      }
      this.camera.updateProjectionMatrix();
      if (this.planeProgress >= 0.96) {
        this.jumpFromPlane();
      }
    } else if (this.airdropPhase === 'freefall' || this.airdropPhase === 'parachute') {
      p.yaw += this.cameraLookDamp.x;
      this.cameraLookDamp.set(0, 0);

      const isChute = this.airdropPhase === 'parachute';
      let fwdIn =
        (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
        (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
        this.joyY; // joyY > 0 glides forward
      let rightIn =
        (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
        this.joyX;
      const steerLen = Math.hypot(fwdIn, rightIn);
      if (steerLen > 1) {
        fwdIn /= steerLen;
        rightIn /= steerLen;
      }

      const sinY = Math.sin(p.yaw);
      const cosY = Math.cos(p.yaw);
      const glideSpeed = isChute ? 13.5 : 17.5;
      const targetVx = (-sinY * fwdIn + cosY * rightIn) * glideSpeed;
      const targetVz = (-cosY * fwdIn - sinY * rightIn) * glideSpeed;
      const targetVy = isChute ? -8.2 : -29.0;

      p.vel.x = THREE.MathUtils.lerp(p.vel.x, targetVx, 1 - Math.exp(-4.5 * dt));
      p.vel.z = THREE.MathUtils.lerp(p.vel.z, targetVz, 1 - Math.exp(-4.5 * dt));
      p.vel.y = THREE.MathUtils.lerp(p.vel.y, targetVy, 1 - Math.exp((isChute ? -4.5 : -1.8) * dt));
      p.pos.addScaledVector(p.vel, dt);

      // Keep landing inside the playable map arena
      const b = this.arena ? this.arena.halfSize - 3.5 : 32;
      p.pos.x = THREE.MathUtils.clamp(p.pos.x, -b, b);
      p.pos.z = THREE.MathUtils.clamp(p.pos.z, -b, b);

      // Auto-deploy safety parachute at 35m so nobody splats
      if (!isChute && p.pos.y <= 35) {
        this.deployParachute();
      }

      // Wind whistle audio pulse during fast descent
      this.windAudioAccum -= dt;
      if (this.windAudioAccum <= 0) {
        this.audio.playWindWhoosh(isChute ? 0.35 : 0.9);
        this.windAudioAccum = isChute ? 0.85 : 0.42;
      }

      // Animate realistic operator skydiving / parachute canopy sway & billow
      // (-rotation.x pitches forward along -Z; +rotation.x flares backward along +Z)
      p.rig.root.position.copy(p.pos);
      p.rig.root.rotation.y = p.yaw;
      p.rig.root.rotation.x = THREE.MathUtils.lerp(
        p.rig.root.rotation.x,
        isChute ? -fwdIn * 0.2 : -0.95 - fwdIn * 0.25,
        1 - Math.exp(-5 * dt)
      );
      p.rig.root.rotation.z = THREE.MathUtils.lerp(
        p.rig.root.rotation.z,
        -rightIn * (isChute ? 0.22 : 0.28),
        1 - Math.exp(-5 * dt)
      );

      if (this.playerChute && isChute) {
        this.playerChute.deployProgress = Math.min(1, this.playerChute.deployProgress + dt * 2.6);
        const dp = this.playerChute.deployProgress;
        const spring = 1 - Math.pow(1 - dp, 3);
        this.playerChute.canopy.scale.set(0.2 + spring * 0.8, 0.4 + spring * 0.6, 0.2 + spring * 0.8);
        this.playerChute.canopy.rotation.z =
          Math.sin(this.elapsed * 2.6) * 0.05 - rightIn * 0.18;
        this.playerChute.canopy.rotation.x = -fwdIn * 0.16 + Math.cos(this.elapsed * 1.9) * 0.03;
      }

      // Smooth aerial third-person chase camera with subtle forward surge feedback
      const camDist = (isChute ? 9.2 : 7.8) + fwdIn * (isChute ? 0.75 : 0.5);
      const camElev = isChute ? 3.8 : 4.6;
      _camPos.set(
        p.pos.x + Math.sin(p.yaw) * camDist,
        p.pos.y + camElev,
        p.pos.z + Math.cos(p.yaw) * camDist
      );
      this.camera.position.lerp(_camPos, 1 - Math.exp(-8 * dt));
      this.camera.lookAt(p.pos.x, p.pos.y + (isChute ? 1.8 : 0.2), p.pos.z);
      this.camera.fov = THREE.MathUtils.lerp(
        this.camera.fov,
        (isChute ? 62 : 74) + Math.max(0, fwdIn) * 3,
        1 - Math.exp(-4 * dt)
      );
      this.camera.updateProjectionMatrix();

      // Ground touch down → crisp landing transition into full combat!
      if (p.pos.y <= 0) {
        p.pos.y = 0;
        p.vel.set(0, 0, 0);
        p.grounded = true;
        this.finishAirdropLanding();
        return;
      }
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.06) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private finishAirdropLanding(): void {
    const p = this.player!;
    p.rig.root.rotation.set(0, p.yaw, 0);
    p.rig.landSquash = 1.0;
    p.rig.root.visible = this.cameraView === 'tps';
    if (this.playerChute) {
      p.rig.root.remove(this.playerChute.root);
      this.playerChute = null;
    }
    if (this.airplane) {
      this.scene.remove(this.airplane.group);
      this.airplane = null;
    }
    if (this.airdropClouds) {
      this.scene.remove(this.airdropClouds);
      this.airdropClouds = null;
    }
    // Snap any still-descending AI bots safely onto the ground
    for (const a of this.actors) {
      if (a.airdropping) {
        a.pos.y = 0;
        a.vel.set(0, 0, 0);
        a.airdropping = false;
        a.rig.root.visible = true;
        a.rig.root.position.copy(a.pos);
        if (a.chute) a.chute.root.visible = false;
      }
    }
    this.joyX = 0;
    this.joyY = 0;
    this.cameraLookDamp.set(0, 0);
    this.shakeAmp = 0.28;
    this.audio.playFootstep(true);
    this.airdropPhase = 'none';
    this.phase = 'playing';
    this.statusBanner = `${MODES[this.currentMode].name} · LIVE`;
    this.statusBannerTimer = 2.4;
    this.emitHud();
  }

  private findNearbyCover(bot: Actor, threat: THREE.Vector3): THREE.Vector3 | null {
    if (!this.arena) return null;
    let best: THREE.Vector3 | null = null;
    let bestScore = Infinity;
    for (const box of this.arena.colliders) {
      if (box.maxY < 1.0) continue;
      const cx = (box.minX + box.maxX) * 0.5;
      const cz = (box.minZ + box.maxZ) * 0.5;
      const distBot = Math.hypot(cx - bot.pos.x, cz - bot.pos.z);
      if (distBot > 18 || distBot < 1.2) continue;
      // Compute spot on far side of collider away from threat
      const dx = cx - threat.x;
      const dz = cz - threat.z;
      const len = Math.max(0.01, Math.hypot(dx, dz));
      const pad = Math.max(box.maxX - box.minX, box.maxZ - box.minZ) * 0.5 + 1.15;
      const coverX = cx + (dx / len) * pad;
      const coverZ = cz + (dz / len) * pad;
      const dToCover = Math.hypot(coverX - bot.pos.x, coverZ - bot.pos.z);
      if (dToCover < bestScore) {
        bestScore = dToCover;
        best = new THREE.Vector3(coverX, 0, coverZ);
      }
    }
    return best;
  }

  private updateBot(b: Actor, dt: number): void {
    if (!b.alive) {
      b.respawnTimer -= dt;
      updateCharacterAnimation(
        b.rig,
        {
          speed: 0,
          maxSpeed: 5,
          sprinting: false,
          crouching: false,
          aiming: false,
          grounded: true,
          verticalVel: 0,
          reloading: false,
          reloadProgress: 0,
          switching: false,
          victory: false,
          defeated: true,
          lookPitch: 0,
        },
        dt,
        this.elapsed
      );
      // No respawns in Battle Royale / Ranked / Classic last-standing modes!
      if (!isBattleRoyaleMode(this.currentMode) && b.respawnTimer <= 0) {
        this.respawnActor(b);
      }
      return;
    }

    const prof = getAiProfile(this.settings.botDifficulty);
    b.fireCooldown = Math.max(0, b.fireCooldown - dt);
    b.firingVisualTimer = Math.max(0, b.firingVisualTimer - dt);
    b.aiAlertTimer = Math.max(0, b.aiAlertTimer - dt);

    // Distance-based LOD think throttling for silky mobile FPS
    const distToPlayer = this.player ? b.pos.distanceTo(this.player.pos) : 15;
    b.aiThinkTimer -= dt;
    let target: Actor | null = null;
    let bestDist = prof.sightRange;
    let hasLos = false;

    for (const other of this.actors) {
      if (other === b || !other.alive) continue;
      if (b.team !== 'ffa' && other.team === b.team) continue;
      const d = b.pos.distanceTo(other.pos);
      const heardFiring = other.firingVisualTimer > 0 && d < prof.hearingRange;
      if (d < bestDist || heardFiring) {
        const los = d < prof.sightRange && this.checkLineOfSight(b.pos, other.pos);
        if (los || (heardFiring && !hasLos) || (!hasLos && d < bestDist * 0.72)) {
          if (los) hasLos = true;
          bestDist = d;
          target = other;
        }
      }
    }

    // Team coordination: alert nearby squadmates to active threat!
    if (target && hasLos && b.team !== 'ffa' && b.aiThinkTimer <= 0) {
      for (const ally of this.actors) {
        if (ally === b || ally.isPlayer || !ally.alive || ally.team !== b.team) continue;
        if (ally.pos.distanceTo(b.pos) < 28 && ally.aiAlertTimer <= 0) {
          ally.aiAlertPos.copy(target.pos);
          ally.aiAlertTimer = 3.2;
        }
      }
    }
    if (b.aiThinkTimer <= 0) {
      b.aiThinkTimer = distToPlayer > 36 ? 0.35 : 0.14;
    }

    let moveX = 0;
    let moveZ = 0;
    let aiming = false;
    let crouching = false;
    let evadingGrenade = false;
    const hpRatio = b.hp / Math.max(1, b.maxHp);
    const needsCover = (hpRatio < 0.48 || b.reloading) && Math.random() < prof.coverChance;

    // Advanced AI Threat 1: Evade live incoming frag grenades immediately
    for (const g of this.thrownGrenades) {
      const gx = b.pos.x - g.pos.x;
      const gz = b.pos.z - g.pos.z;
      const gd = Math.hypot(gx, gz);
      if (gd < 10.5 && Math.abs(b.pos.y - g.pos.y) < 5.5) {
        const inv = gd > 0.05 ? 1 / gd : 1;
        moveX = gx * inv * 1.15;
        moveZ = gz * inv * 1.15;
        b.yaw = lerpAngle(b.yaw, Math.atan2(-moveX, -moveZ), 1 - Math.exp(-10 * dt));
        b.aiState = 'retreat';
        evadingGrenade = true;
        if (gd < 5.8 && b.grounded && Math.random() < 0.35) {
          b.vel.y = 7.9;
          b.grounded = false;
        }
        break;
      }
    }

    // Battle Royale storm awareness: rotate safely inward when outside shrinking zone
    if (!evadingGrenade && this.zoneActive) {
      const distZone = Math.hypot(b.pos.x - this.zoneCenter.x, b.pos.z - this.zoneCenter.y);
      if (distZone > this.zoneRadius * 0.94) {
        const dxz = this.zoneNextCenter.x - b.pos.x;
        const dzz = this.zoneNextCenter.y - b.pos.z;
        const len = Math.max(0.01, Math.hypot(dxz, dzz));
        moveX = dxz / len;
        moveZ = dzz / len;
        b.yaw = lerpAngle(b.yaw, Math.atan2(-moveX, -moveZ), 1 - Math.exp(-8 * dt));
        b.aiState = 'retreat';
        evadingGrenade = true;
      }
    }

    if (!evadingGrenade && target && hasLos && bestDist < prof.sightRange) {
      // Subtle predictive target lead for higher AI tiers
      const leadScale =
        this.settings.botDifficulty === 'elite'
          ? 0.22
          : this.settings.botDifficulty === 'expert'
            ? 0.14
            : this.settings.botDifficulty === 'advanced'
              ? 0.08
              : 0;
      const tx = target.pos.x + target.vel.x * leadScale;
      const tz = target.pos.z + target.vel.z * leadScale;
      const dx = tx - b.pos.x;
      const dz = tz - b.pos.z;
      const targetYaw = Math.atan2(-dx, -dz);
      const turnRate =
        this.settings.botDifficulty === 'elite'
          ? 13
          : this.settings.botDifficulty === 'expert'
            ? 10.5
            : 8;
      b.yaw = lerpAngle(b.yaw, targetYaw, 1 - Math.exp(-turnRate * dt));
      b.pitch = THREE.MathUtils.clamp((target.pos.y - b.pos.y) / Math.max(4, bestDist), -0.35, 0.35);

      // Adaptive state choice: Cover retreat when hurt/reloading, Flank on high-skill AI, or Combat strafe
      if ((b.reloading || hpRatio < 0.42) && b.aiCoverPos === null && needsCover) {
        b.aiCoverPos = this.findNearbyCover(b, target.pos);
      }
      if (b.aiCoverPos && (b.reloading || hpRatio < 0.45)) {
        b.aiState = hpRatio < 0.38 ? 'retreat' : 'cover';
        const cdx = b.aiCoverPos.x - b.pos.x;
        const cdz = b.aiCoverPos.z - b.pos.z;
        const cd = Math.hypot(cdx, cdz);
        if (cd > 1.2) {
          moveX = cdx / cd;
          moveZ = cdz / cd;
        } else {
          crouching = prof.crouchCover;
          // Field med-kit recovery behind cover if not firing
          if (hpRatio < 0.65 && !b.reloading && prof.crouchCover) {
            b.hp = Math.min(b.maxHp, b.hp + dt * 9.5);
          }
        }
      } else {
        b.aiCoverPos = null;
        const flanking =
          prof.flankChance > 0.3 &&
          bestDist > 11 &&
          Math.sin(this.elapsed * 0.65 + b.aiWaypointIdx) > 0.18;
        b.aiState = flanking ? 'flank' : 'combat';
        aiming = true;

        b.aiStrafeTimer -= dt;
        if (b.aiStrafeTimer <= 0) {
          b.aiStrafeTimer = 0.78 + Math.random() * 1.35;
          b.aiStrafeDir *= -1;
          if (Math.random() < prof.jumpChance && b.grounded) {
            b.vel.y = 7.7;
            b.grounded = false;
          }
        }
        const strafeYaw = b.yaw + Math.PI / 2;
        const strafeAmp = flanking ? 1.0 : 0.76;
        moveX = Math.sin(strafeYaw) * b.aiStrafeDir * strafeAmp;
        moveZ = Math.cos(strafeYaw) * b.aiStrafeDir * strafeAmp;

        if (bestDist > 19) {
          moveX += -Math.sin(b.yaw) * 0.56;
          moveZ += -Math.cos(b.yaw) * 0.56;
        } else if (bestDist < 8) {
          moveX += Math.sin(b.yaw) * 0.52;
          moveZ += Math.cos(b.yaw) * 0.52;
        }
        // Tactical crouch-peek rhythm during firefights for skilled bots
        if (prof.crouchCover && bestDist > 13 && Math.sin(this.elapsed * 1.9 + b.aiWaypointIdx) > 0.55) {
          crouching = true;
        }
      }

      // Burst firing with real reaction speed & adaptive burst pauses
      b.aiReactionTimer += dt;
      b.aiBurstCooldown -= dt;
      if (b.aiReactionTimer >= prof.reactionSec && b.fireCooldown <= 0 && b.aiBurstCooldown <= 0 && !b.reloading) {
        if (b.ammo > 0) {
          this.fireActorWeapon(b, true);
          b.fireCooldown *= prof.fireIntervalScale;
          if (Math.random() < 0.22) b.aiBurstCooldown = 0.36 + Math.random() * 0.48;
        } else {
          b.reloading = true;
          b.reloadTimer = WEAPONS[b.weaponId].reloadTime;
          b.aiCoverPos = this.findNearbyCover(b, target.pos);
        }
      }
    } else if (!evadingGrenade) {
      b.aiReactionTimer = 0;
      const goal = target
        ? target.pos
        : b.aiAlertTimer > 0
          ? b.aiAlertPos
          : b.aiTargetPos;
      b.aiState = target || b.aiAlertTimer > 0 ? 'chase' : 'patrol';
      const dx = goal.x - b.pos.x;
      const dz = goal.z - b.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 2.4) {
        b.aiTargetPos = this.pickPatrolPoint();
        b.aiAlertTimer = 0;
      } else {
        const dirX = dx / d;
        const dirZ = dz / d;
        b.yaw = lerpAngle(b.yaw, Math.atan2(-dirX, -dirZ), 1 - Math.exp(-6.5 * dt));
        moveX = dirX;
        moveZ = dirZ;
      }
    }

    // Personal-space separation so AI squadmates fan out naturally instead of clumping
    for (const ally of this.actors) {
      if (ally === b || !ally.alive || ally.isPlayer) continue;
      const sx = b.pos.x - ally.pos.x;
      const sz = b.pos.z - ally.pos.z;
      const sd = Math.hypot(sx, sz);
      if (sd > 0.05 && sd < 2.6) {
        const push = (2.6 - sd) * 0.35;
        moveX += (sx / sd) * push;
        moveZ += (sz / sd) * push;
      }
    }

    b.aiCrouching = crouching;

    if (b.reloading) {
      b.reloadTimer -= dt;
      if (b.reloadTimer <= 0) {
        b.reloading = false;
        b.ammo = WEAPONS[b.weaponId].magSize;
        b.aiCoverPos = null;
      }
    }

    const activeSpd = crouching ? prof.speed * 0.62 : prof.speed;
    b.vel.x = THREE.MathUtils.lerp(b.vel.x, moveX * activeSpd, 1 - Math.exp(-8.5 * dt));
    b.vel.z = THREE.MathUtils.lerp(b.vel.z, moveZ * activeSpd, 1 - Math.exp(-8.5 * dt));
    b.vel.y -= 19.8 * dt;

    const prevX = b.pos.x;
    const prevZ = b.pos.z;
    this.moveAndCollide(b, dt);

    // Smart obstacle avoidance: hop over low obstacles or pick alternate flanking waypoint
    if (Math.hypot(b.pos.x - prevX, b.pos.z - prevZ) < activeSpd * dt * 0.14 && b.aiState !== 'combat' && !crouching) {
      b.aiStuckTimer += dt;
      if (b.aiStuckTimer > 0.25 && b.grounded && Math.random() < prof.jumpChance) {
        b.vel.y = 7.9;
        b.grounded = false;
      }
      if (b.aiStuckTimer > 0.55) {
        b.aiTargetPos = this.pickPatrolPoint();
        b.aiCoverPos = null;
        b.aiStuckTimer = 0;
      }
    } else {
      b.aiStuckTimer = 0;
    }

    b.rig.root.position.copy(b.pos);
    b.rig.root.rotation.y = b.yaw;
    const horizSpeed = Math.hypot(b.vel.x, b.vel.z);

    // Distant skeletal animation LOD keeps 30 active AI operators silky smooth on mobile
    if (distToPlayer < 65 || Math.floor(this.elapsed * 30 + b.aiWaypointIdx) % 3 === 0) {
      updateCharacterAnimation(
        b.rig,
        {
          speed: horizSpeed,
          maxSpeed: prof.speed * 1.15,
          sprinting: !aiming && !crouching && horizSpeed > 3.6,
          crouching,
          aiming,
          grounded: b.grounded,
          verticalVel: b.vel.y,
          reloading: b.reloading,
          reloadProgress: b.reloading ? 1 - b.reloadTimer / WEAPONS[b.weaponId].reloadTime : 0,
          switching: false,
          victory: false,
          defeated: false,
          lookPitch: b.pitch,
        },
        dt,
        this.elapsed
      );
    }
  }

  private checkLineOfSight(a: THREE.Vector3, b: THREE.Vector3): boolean {
    if (!this.arena) return true;
    _v1.set(a.x, a.y + 1.45, a.z);
    _v2.set(b.x, b.y + 1.45, b.z);
    const dist = _v1.distanceTo(_v2);
    _dir.subVectors(_v2, _v1).normalize();
    this.raycaster.set(_v1, _dir);
    this.raycaster.near = 0.2;
    this.raycaster.far = dist - 0.3;
    const hits = this.raycaster.intersectObjects(this.arena.raycastMeshes, false);
    return hits.length === 0;
  }

  private pickPatrolPoint(): THREE.Vector3 {
    const pts = this.arena?.patrolPoints || [];
    if (pts.length === 0) return new THREE.Vector3();
    return pts[Math.floor(Math.random() * pts.length)].clone();
  }

  private moveAndCollide(a: Actor, dt: number): void {
    const r = 0.44;
    const wasGrounded = a.grounded;
    a.pos.x += a.vel.x * dt;
    a.pos.z += a.vel.z * dt;

    // Arena perimeter clamp
    const bound = this.arena ? this.arena.halfSize : 40;
    a.pos.x = THREE.MathUtils.clamp(a.pos.x, -bound, bound);
    a.pos.z = THREE.MathUtils.clamp(a.pos.z, -bound, bound);

    // Circle vs AABB horizontal push-out
    const colliders = this.arena?.colliders || [];
    for (const box of colliders) {
      if (a.pos.y + 1.6 <= box.minY || a.pos.y >= box.maxY - 0.25) continue;
      const closestX = THREE.MathUtils.clamp(a.pos.x, box.minX, box.maxX);
      const closestZ = THREE.MathUtils.clamp(a.pos.z, box.minZ, box.maxZ);
      const dx = a.pos.x - closestX;
      const dz = a.pos.z - closestZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < r * r) {
        const d = Math.sqrt(dSq);
        if (d > 0.0001) {
          const push = r - d;
          a.pos.x += (dx / d) * push;
          a.pos.z += (dz / d) * push;
        } else {
          // Inside box edge fallback
          const dl = Math.abs(a.pos.x - box.minX);
          const dr = Math.abs(box.maxX - a.pos.x);
          const dtz = Math.abs(a.pos.z - box.minZ);
          const db = Math.abs(box.maxZ - a.pos.z);
          const minD = Math.min(dl, dr, dtz, db);
          if (minD === dl) a.pos.x = box.minX - r;
          else if (minD === dr) a.pos.x = box.maxX + r;
          else if (minD === dtz) a.pos.z = box.minZ - r;
          else a.pos.z = box.maxZ + r;
        }
      }
    }

    // Vertical gravity & ground/cover top check
    a.pos.y += a.vel.y * dt;
    let groundY = 0;
    for (const box of colliders) {
      if (
        a.pos.x + r * 0.6 > box.minX &&
        a.pos.x - r * 0.6 < box.maxX &&
        a.pos.z + r * 0.6 > box.minZ &&
        a.pos.z - r * 0.6 < box.maxZ
      ) {
        if (a.pos.y >= box.maxY - 0.55 && a.vel.y <= 0.1) {
          groundY = Math.max(groundY, box.maxY);
        }
      }
    }

    if (a.pos.y <= groundY) {
      if (!wasGrounded && a.vel.y < -3.5) {
        a.rig.landSquash = Math.min(1, Math.abs(a.vel.y) / 10);
      }
      a.pos.y = groundY;
      a.vel.y = 0;
      a.grounded = true;
    } else {
      a.grounded = false;
    }
  }

  private updateCombatCamera(p: Actor, dt: number): void {
    const aiming = this.isPlayerAiming();
    const slideDrop = this.slideTimer > 0 ? 0.54 : 0;
    const crouchOffset = Math.max(p.rig.crouchBlend * 0.42, slideDrop);
    const wSpec = WEAPONS[p.weaponId];

    // Smooth FOV zoom
    const targetFov = aiming
      ? wSpec.adsFov
      : this.slideTimer > 0
        ? 72
        : this.keys.has('ShiftLeft') && Math.hypot(p.vel.x, p.vel.z) > 6.5
          ? 68
          : 62;
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 1 - Math.exp(-12 * dt));
    this.camera.updateProjectionMatrix();

    // Forward direction vector from yaw & pitch
    const cosP = Math.cos(p.pitch);
    const fwdX = -Math.sin(p.yaw) * cosP;
    const fwdY = Math.sin(p.pitch);
    const fwdZ = -Math.cos(p.yaw) * cosP;
    const rightX = Math.cos(p.yaw);
    const rightZ = -Math.sin(p.yaw);

    const shakeX = (Math.random() - 0.5) * this.shakeAmp * 0.18;
    const shakeY = (Math.random() - 0.5) * this.shakeAmp * 0.18;

    if (this.cameraView === 'fps') {
      _camPos.set(
        p.pos.x + shakeX * 0.4,
        p.pos.y + 1.56 - crouchOffset + shakeY * 0.4,
        p.pos.z
      );
      _camLook.set(
        _camPos.x + fwdX * 40,
        _camPos.y + fwdY * 40,
        _camPos.z + fwdZ * 40
      );
      this.camera.position.copy(_camPos);
      this.camera.lookAt(_camLook);
    } else {
      // Third-person over-the-shoulder with wall-clip raycast pull-in
      const shoulderOffset = aiming ? 0.68 : 0.88;
      const dist = aiming ? 2.15 : 3.85;
      const pivotX = p.pos.x + rightX * shoulderOffset;
      const pivotY = p.pos.y + 1.62 - crouchOffset;
      const pivotZ = p.pos.z + rightZ * shoulderOffset;

      _v1.set(pivotX, pivotY, pivotZ);
      _dir.set(-fwdX, -fwdY, -fwdZ).normalize();
      let safeDist = dist;
      if (this.arena) {
        this.raycaster.set(_v1, _dir);
        this.raycaster.near = 0.15;
        this.raycaster.far = dist;
        const hits = this.raycaster.intersectObjects(this.arena.raycastMeshes, false);
        if (hits.length > 0) {
          safeDist = Math.max(0.55, hits[0].distance - 0.25);
        }
      }

      _camPos.set(
        pivotX - fwdX * safeDist + shakeX,
        pivotY - fwdY * safeDist + 0.15 + shakeY,
        pivotZ - fwdZ * safeDist
      );
      this.camera.position.lerp(_camPos, 1 - Math.exp(-20 * dt));

      _camLook.set(pivotX + fwdX * 36, pivotY + fwdY * 36, pivotZ + fwdZ * 36);
      this.camera.lookAt(_camLook);
    }
  }

  private spawnTracer(start: THREE.Vector3, end: THREE.Vector3, colorHex: number): void {
    const t = this.tracers.find((x) => x.life <= 0);
    if (!t) return;
    const dist = start.distanceTo(end);
    if (dist < 0.4) return;
    t.mesh.position.copy(start).lerp(end, 0.5);
    t.mesh.lookAt(end);
    t.mesh.scale.set(1, 1, Math.min(dist, 42));
    const mat = t.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(colorHex);
    mat.opacity = 0.85;
    t.mesh.visible = true;
    t.maxLife = 0.085;
    t.life = t.maxLife;
  }

  private spawnImpactPuff(pos: THREE.Vector3, normal: THREE.Vector3, warmSpark: boolean): void {
    const count = warmSpark ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const p = this.puffs.find((x) => x.life <= 0);
      if (!p) break;
      p.sprite.position.copy(pos);
      p.vel.set(
        normal.x * 2 + (Math.random() - 0.5) * 3.2,
        Math.abs(normal.y) * 1.5 + Math.random() * 2.4,
        normal.z * 2 + (Math.random() - 0.5) * 3.2
      );
      const mat = p.sprite.material as THREE.SpriteMaterial;
      mat.color.setHex(warmSpark ? 0xffb347 : 0xcfc6b8);
      mat.opacity = warmSpark ? 0.9 : 0.6;
      p.startScale = warmSpark ? 0.2 : 0.34;
      p.grow = warmSpark ? 0.6 : 1.9;
      p.sprite.scale.setScalar(p.startScale);
      p.sprite.visible = true;
      p.maxLife = warmSpark ? 0.22 : 0.48;
      p.life = p.maxLife;
    }
  }

  private spawnShellCasing(actor: Actor): void {
    const s = this.shells.find((x) => x.life <= 0);
    if (!s || !actor.rig.activeWeapon) return;
    actor.rig.activeWeapon.shellEjectPoint.getWorldPosition(s.mesh.position);
    const rightX = Math.cos(actor.yaw);
    const rightZ = -Math.sin(actor.yaw);
    const spd = 2.2 + Math.random() * 1.3;
    s.vel.set(
      rightX * spd + (Math.random() - 0.5) * 0.6,
      2.2 + Math.random() * 1.1,
      rightZ * spd + (Math.random() - 0.5) * 0.6
    );
    s.rotVel.set(
      (Math.random() - 0.5) * 18,
      (Math.random() - 0.5) * 18,
      (Math.random() - 0.5) * 18
    );
    s.mesh.visible = true;
    s.bounced = false;
    s.life = 1.15;
  }

  private updateGrenades(dt: number): void {
    for (let i = this.thrownGrenades.length - 1; i >= 0; i--) {
      const g = this.thrownGrenades[i];
      g.fuse -= dt;
      g.vel.y -= 19.2 * dt;
      g.pos.addScaledVector(g.vel, dt);

      if (g.pos.y <= 0.11) {
        g.pos.y = 0.11;
        if (Math.abs(g.vel.y) > 1.2) {
          g.vel.y *= -0.44;
          g.vel.x *= 0.72;
          g.vel.z *= 0.72;
          if (g.bounces < 3) {
            this.audio.playGrenadeBounce();
            g.bounces++;
          }
        } else {
          g.vel.y = 0;
          g.vel.x *= 0.88;
          g.vel.z *= 0.88;
        }
      }

      const bound = this.arena ? this.arena.halfSize - 0.3 : 39;
      if (Math.abs(g.pos.x) > bound) {
        g.pos.x = Math.sign(g.pos.x) * bound;
        g.vel.x *= -0.5;
      }
      if (Math.abs(g.pos.z) > bound) {
        g.pos.z = Math.sign(g.pos.z) * bound;
        g.vel.z *= -0.5;
      }

      g.mesh.position.copy(g.pos);
      g.mesh.rotation.x += g.vel.length() * dt * 1.4;
      g.mesh.rotation.z += g.vel.length() * dt * 0.9;

      if (g.fuse <= 0) {
        this.detonateGrenade(g);
        this.scene.remove(g.mesh);
        this.thrownGrenades.splice(i, 1);
      }
    }
  }

  private detonateGrenade(g: ThrownGrenade): void {
    const pos = g.pos;
    const distToPlayer = this.player ? this.player.pos.distanceTo(pos) : 12;
    this.audio.playExplosion(Math.max(0.2, 1 - distToPlayer / 55));
    this.shakeAmp = Math.min(0.65, this.shakeAmp + Math.max(0.08, 0.55 - distToPlayer * 0.02));
    this.playerLight.position.set(pos.x, pos.y + 1.2, pos.z);
    this.playerLight.intensity = 18;

    // Fiery blast + heavy smoke puffs
    for (let i = 0; i < 18; i++) {
      const p = this.puffs.find((x) => x.life <= 0);
      if (!p) break;
      const fire = i < 8;
      p.sprite.position.set(
        pos.x + (Math.random() - 0.5) * 1.4,
        pos.y + 0.35 + Math.random() * 0.8,
        pos.z + (Math.random() - 0.5) * 1.4
      );
      p.vel.set(
        (Math.random() - 0.5) * (fire ? 9 : 5.5),
        (fire ? 4.5 : 3.2) + Math.random() * 5,
        (Math.random() - 0.5) * (fire ? 9 : 5.5)
      );
      const mat = p.sprite.material as THREE.SpriteMaterial;
      mat.color.setHex(fire ? 0xff7b24 : 0x524b42);
      mat.opacity = fire ? 0.95 : 0.72;
      p.startScale = fire ? 0.85 : 1.1;
      p.grow = fire ? 2.4 : 4.2;
      p.sprite.scale.setScalar(p.startScale);
      p.sprite.visible = true;
      p.maxLife = fire ? 0.42 : 0.95;
      p.life = p.maxLife;
    }

    // Expanding ground shockwave ring
    const sw = this.shockwaves.find((x) => x.life <= 0);
    if (sw) {
      sw.mesh.position.set(pos.x, 0.08, pos.z);
      sw.mesh.scale.setScalar(0.5);
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = 0.9;
      sw.mesh.visible = true;
      sw.maxLife = 0.48;
      sw.life = 0.48;
    }

    // Ground scorch blast mark decal
    this.spawnImpactDecal(new THREE.Vector3(pos.x, 0.03, pos.z), _up, 2.15);

    // Flying bouncing debris chunks
    for (let i = 0; i < 14; i++) {
      const ch = this.debris.find((x) => x.life <= 0);
      if (!ch) break;
      ch.mesh.position.set(pos.x, pos.y + 0.3, pos.z);
      const ang = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 8;
      ch.vel.set(Math.cos(ang) * spd, 5 + Math.random() * 7, Math.sin(ang) * spd);
      ch.rotVel.set(
        (Math.random() - 0.5) * 16,
        (Math.random() - 0.5) * 16,
        (Math.random() - 0.5) * 16
      );
      ch.mesh.scale.setScalar(0.7 + Math.random() * 0.9);
      ch.mesh.visible = true;
      ch.life = 1.65;
    }

    // Area splash damage against enemies (and practice targets)
    const radius = 8.5;
    if (this.currentMode === 'practice') {
      for (const t of this.targets) {
        if (!t.alive) continue;
        const d = t.basePos.distanceTo(pos);
        if (d < radius) {
          t.alive = false;
          t.flashTimer = 0.3;
          this.kills++;
          this.damageDealt += 100;
          this.score += 120;
          this.pushDamagePopup(t.basePos.clone().add(_v3.set(0, 1.4, 0)), 100, false, true);
        }
      }
    } else {
      for (const a of this.actors) {
        if (!a.alive) continue;
        if (a !== g.owner && g.owner.team !== 'ffa' && a.team === g.owner.team) continue;
        const d = a.pos.distanceTo(pos);
        if (d < radius) {
          const dmg = Math.round((1 - d / radius) * (a.isPlayer ? 45 : 125));
          // Explosive shock/stagger reaction animation + radial knockback impulse!
          const kdX = a.pos.x - pos.x;
          const kdZ = a.pos.z - pos.z;
          const kdL = Math.max(0.1, Math.hypot(kdX, kdZ));
          const push = (1 - d / radius) * 11;
          a.vel.x += (kdX / kdL) * push;
          a.vel.z += (kdZ / kdL) * push;
          if (a.grounded && d < radius * 0.72) {
            a.vel.y = 4.2 * (1 - d / radius);
            a.grounded = false;
          }
          a.rig.flinchAmount = 1.65;
          a.rig.flinchSide = Math.random() > 0.5 ? 1 : -1;

          if (dmg > 6) {
            this.applyDamage(
              a,
              g.owner,
              dmg,
              false,
              'Frag Grenade',
              new THREE.Vector3(a.pos.x, a.pos.y + 1.45, a.pos.z)
            );
          }
        }
      }
    }
  }

  private updatePickups(dt: number): void {
    const p = this.player;
    for (const pk of this.pickups) {
      if (!pk.active) {
        pk.respawnTimer -= dt;
        if (pk.respawnTimer <= 0) {
          pk.active = true;
          pk.mesh.visible = true;
        }
        continue;
      }
      pk.mesh.rotation.y += dt * 1.4;
      pk.mesh.position.y = Math.sin(this.elapsed * 2.8 + pk.pos.x) * 0.08;

      if (p && p.alive && p.pos.distanceTo(pk.pos) < 1.95) {
        const needsMed =
          pk.kind === 'medkit' &&
          (p.hp < p.maxHp || p.armor < p.maxArmor || this.medkits < 4);
        const wSpec = WEAPONS[p.weaponId];
        const needsAmmo =
          pk.kind === 'ammo' &&
          (p.reserve < wSpec.reserveAmmo || this.grenadesRemaining < 3);

        if (needsMed || needsAmmo) {
          pk.active = false;
          pk.respawnTimer = 24;
          pk.mesh.visible = false;
          this.audio.playPickup(pk.kind);
          if (pk.kind === 'medkit') {
            p.hp = Math.min(p.maxHp, p.hp + 30);
            p.armor = Math.min(p.maxArmor, p.armor + 25);
            this.medkits = Math.min(4, this.medkits + 1);
            this.setShotBadge('pickup', 30, '+1 MEDKIT / +25 ARMOR');
          } else {
            p.reserve = Math.min(wSpec.reserveAmmo * 2, p.reserve + wSpec.magSize * 2);
            this.grenadesRemaining = Math.min(3, this.grenadesRemaining + 1);
            this.setShotBadge('pickup', wSpec.magSize * 2, 'AMMO & +1 FRAG');
          }
        }
      }
    }
  }

  private initSafeZone(mode: GameMode): void {
    this.zoneActive = isBattleRoyaleMode(mode);
    if (this.zoneWallMesh) {
      this.scene.remove(this.zoneWallMesh);
      this.zoneWallMesh = null;
    }
    if (this.zoneFloorRing) {
      this.scene.remove(this.zoneFloorRing);
      this.zoneFloorRing = null;
    }
    if (!this.zoneActive) return;

    const half = this.arena?.halfSize || 162;
    this.zonePhase = 1;
    this.zoneRadius = half * 0.96;
    this.zoneStartRadius = this.zoneRadius;
    this.zoneNextRadius = half * 0.56;
    this.zoneCenter.set(0, 0);
    this.zoneStartCenter.set(0, 0);
    const maxShift = half * 0.24;
    this.zoneNextCenter.set((Math.random() - 0.5) * 2 * maxShift, (Math.random() - 0.5) * 2 * maxShift);
    this.zoneTimer = 42;
    this.zoneShrinking = false;
    this.zoneDmgAccum = 0;
    this.zoneWarnPlayed = false;

    const wallGeo = new THREE.CylinderGeometry(1, 1, 90, 48, 1, true);
    const wallMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.zoneWallMesh = new THREE.Mesh(wallGeo, wallMat);
    this.zoneWallMesh.position.set(0, 45, 0);
    this.zoneWallMesh.scale.set(this.zoneRadius, 1, this.zoneRadius);
    this.scene.add(this.zoneWallMesh);

    const ringGeo = new THREE.RingGeometry(0.985, 1.0, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.zoneFloorRing = new THREE.Mesh(ringGeo, ringMat);
    this.zoneFloorRing.position.set(0, 0.22, 0);
    this.zoneFloorRing.scale.set(this.zoneRadius, 1, this.zoneRadius);
    this.scene.add(this.zoneFloorRing);
  }

  private updateSafeZone(dt: number): void {
    if (!this.zoneActive || this.phase !== 'playing') return;

    this.zoneTimer -= dt;
    if (!this.zoneShrinking && this.zoneTimer <= 5 && !this.zoneWarnPlayed) {
      this.zoneWarnPlayed = true;
      this.audio.playZoneWarn();
      this.statusBanner = `Safe Zone Closing · Phase ${this.zonePhase}`;
      this.statusBannerTimer = 2.6;
    }

    if (this.zoneTimer <= 0) {
      if (!this.zoneShrinking) {
        this.zoneShrinking = true;
        this.zoneStartRadius = this.zoneRadius;
        this.zoneStartCenter.copy(this.zoneCenter);
        this.zoneTimer = this.zonePhase === 1 ? 36 : this.zonePhase === 2 ? 30 : 24;
      } else {
        this.zoneShrinking = false;
        this.zoneRadius = this.zoneNextRadius;
        this.zoneCenter.copy(this.zoneNextCenter);
        this.zonePhase++;
        this.zoneWarnPlayed = false;
        const targets = [92, 48, 22, 8];
        const nextR = targets[Math.min(targets.length - 1, this.zonePhase - 1)];
        const shift = Math.max(0, this.zoneRadius - nextR) * 0.65;
        this.zoneNextRadius = nextR;
        this.zoneNextCenter.set(
          this.zoneCenter.x + (Math.random() - 0.5) * shift,
          this.zoneCenter.y + (Math.random() - 0.5) * shift
        );
        this.zoneTimer = this.zonePhase <= 3 ? 28 : 20;
      }
    }

    if (this.zoneShrinking) {
      const total = this.zonePhase === 1 ? 36 : this.zonePhase === 2 ? 30 : 24;
      const t = Math.max(0, Math.min(1, 1 - this.zoneTimer / total));
      this.zoneRadius = THREE.MathUtils.lerp(this.zoneStartRadius, this.zoneNextRadius, t);
      this.zoneCenter.lerpVectors(this.zoneStartCenter, this.zoneNextCenter, t);
    }

    if (this.zoneWallMesh) {
      this.zoneWallMesh.position.set(this.zoneCenter.x, 45, this.zoneCenter.y);
      this.zoneWallMesh.scale.set(this.zoneRadius, 1, this.zoneRadius);
      (this.zoneWallMesh.material as THREE.MeshBasicMaterial).opacity =
        0.14 + Math.sin(this.elapsed * 2.8) * 0.035;
    }
    if (this.zoneFloorRing) {
      this.zoneFloorRing.position.set(this.zoneCenter.x, 0.22, this.zoneCenter.y);
      this.zoneFloorRing.scale.set(this.zoneRadius, 1, this.zoneRadius);
    }

    // Apply storm damage once per second to any operator outside the zone
    this.zoneDmgAccum += dt;
    if (this.zoneDmgAccum >= 1.0) {
      this.zoneDmgAccum = 0;
      const dmg = 3 + this.zonePhase * 2;
      for (const a of this.actors) {
        if (!a.alive) continue;
        const d = Math.hypot(a.pos.x - this.zoneCenter.x, a.pos.z - this.zoneCenter.y);
        if (d > this.zoneRadius) {
          a.hp = Math.max(0, a.hp - dmg);
          if (a.isPlayer) {
            this.damageFlash = Math.max(this.damageFlash, 0.26);
          }
          if (a.hp <= 0) {
            a.alive = false;
            if (a.isPlayer) {
              this.deaths++;
              this.statusBanner = 'Eliminated by Storm';
              this.statusBannerTimer = 2.4;
            }
            this.killFeed.unshift({
              id: this.nextKillId++,
              killer: 'STORM',
              victim: a.name,
              weapon: 'Zone',
              headshot: false,
              killerTeam: 'ffa',
              timeLeft: 4.5,
            });
            if (this.killFeed.length > 4) this.killFeed.pop();
          }
        }
      }
    }
  }

  private updateFx(dt: number): void {
    for (const t of this.tracers) {
      if (t.life > 0) {
        t.life -= dt;
        const mat = t.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, (t.life / t.maxLife) * 0.85);
        if (t.life <= 0) t.mesh.visible = false;
      }
    }

    for (const p of this.puffs) {
      if (p.life > 0) {
        p.life -= dt;
        p.sprite.position.addScaledVector(p.vel, dt);
        p.vel.y -= 4.2 * dt;
        const ratio = Math.max(0, p.life / p.maxLife);
        const sc = p.startScale + (1 - ratio) * p.grow;
        p.sprite.scale.setScalar(sc);
        (p.sprite.material as THREE.SpriteMaterial).opacity = ratio * 0.72;
        if (p.life <= 0) p.sprite.visible = false;
      }
    }

    for (const s of this.shells) {
      if (s.life > 0) {
        s.life -= dt;
        s.vel.y -= 17.5 * dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        s.mesh.rotation.x += s.rotVel.x * dt;
        s.mesh.rotation.y += s.rotVel.y * dt;
        s.mesh.rotation.z += s.rotVel.z * dt;
        if (s.mesh.position.y <= 0.025) {
          s.mesh.position.y = 0.025;
          if (!s.bounced) {
            s.bounced = true;
            s.vel.y = Math.abs(s.vel.y) * 0.38;
            s.vel.x *= 0.48;
            s.vel.z *= 0.48;
            s.rotVel.multiplyScalar(0.5);
            this.audio.playShellClink();
          } else {
            s.vel.set(0, 0, 0);
            s.rotVel.set(0, 0, 0);
          }
        }
        if (s.life <= 0) s.mesh.visible = false;
      }
    }

    for (const sw of this.shockwaves) {
      if (sw.life > 0) {
        sw.life -= dt;
        const r = 1 - Math.max(0, sw.life / sw.maxLife);
        sw.mesh.scale.setScalar(0.5 + r * 9.5);
        (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - r) * 0.85;
        if (sw.life <= 0) sw.mesh.visible = false;
      }
    }

    for (const ch of this.debris) {
      if (ch.life > 0) {
        ch.life -= dt;
        ch.vel.y -= 19.5 * dt;
        ch.mesh.position.addScaledVector(ch.vel, dt);
        ch.mesh.rotation.x += ch.rotVel.x * dt;
        ch.mesh.rotation.y += ch.rotVel.y * dt;
        ch.mesh.rotation.z += ch.rotVel.z * dt;
        if (ch.mesh.position.y <= 0.06) {
          ch.mesh.position.y = 0.06;
          ch.vel.y = Math.abs(ch.vel.y) * 0.35;
          ch.vel.x *= 0.65;
          ch.vel.z *= 0.65;
          ch.rotVel.multiplyScalar(0.6);
        }
        if (ch.life <= 0) ch.mesh.visible = false;
      }
    }

    for (const d of this.decals) {
      if (d.life > 0) {
        d.life -= dt;
        if (d.life < 2) {
          (d.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (d.life / 2) * 0.78);
        }
        if (d.life <= 0) d.mesh.visible = false;
      }
    }
  }

  private awardMedal(
    label: string,
    kind: 'double' | 'triple' | 'streak' | 'headshot' | 'blast'
  ): void {
    this.medalState = {
      id: this.nextPopupId++,
      label,
      kind,
      timeLeft: 2.1,
      maxTime: 2.1,
    };
    this.audio.playMedalChime();
  }

  private spawnImpactDecal(pos: THREE.Vector3, normal: THREE.Vector3, radius: number): void {
    if (this.decals.length === 0) return;
    const d = this.decals[this.decalCursor % this.decals.length];
    this.decalCursor++;
    d.mesh.position.copy(pos).addScaledVector(normal, 0.016);
    _v3.copy(d.mesh.position).add(normal);
    d.mesh.lookAt(_v3);
    d.mesh.scale.setScalar(radius / 0.085);
    (d.mesh.material as THREE.MeshBasicMaterial).opacity = radius > 0.5 ? 0.68 : 0.78;
    d.mesh.visible = true;
    d.life = radius > 0.5 ? 24 : 14;
  }

  private updateFpsViewModel(p: Actor, dt: number): void {
    const vm = this.fpsView;
    if (!vm) return;
    const show = this.phase === 'playing' && this.cameraView === 'fps' && p.alive;
    vm.root.visible = show;
    if (!show) return;

    const aiming = this.isPlayerAiming();
    const wSpec = WEAPONS[p.weaponId];
    const hSpd = Math.hypot(p.vel.x, p.vel.z);
    if (hSpd > 0.4 && p.grounded) {
      this.fpsBobPhase += dt * (hSpd > 6.5 ? 12.5 : 8.5);
    }
    this.fpsRecoilKick = Math.max(0, this.fpsRecoilKick - dt * 10);
    this.fpsSwitchDrop = THREE.MathUtils.lerp(this.fpsSwitchDrop, p.switching ? 1 : 0, 1 - Math.exp(-16 * dt));

    const bobX = Math.cos(this.fpsBobPhase) * 0.014 * Math.min(1, hSpd / 6) * (aiming ? 0.25 : 1);
    const bobY = Math.abs(Math.sin(this.fpsBobPhase)) * 0.012 * Math.min(1, hSpd / 6) * (aiming ? 0.25 : 1);
    const reloadWave = p.reloading ? Math.sin((1 - p.reloadTimer / wSpec.reloadTime) * Math.PI) : 0;

    // Smooth blend from hip-right stance to center ADS optic alignment
    const targetX = aiming ? 0.0 : 0.24;
    const targetY = aiming
      ? p.weaponId === 'sr25'
        ? -0.145
        : p.weaponId === 'm9'
          ? -0.095
          : -0.132
      : -0.225;
    const targetZ = aiming ? -0.36 : -0.44;
    const dampK = 1 - Math.exp(-18 * dt);

    vm.root.position.x = THREE.MathUtils.lerp(vm.root.position.x, targetX + bobX, dampK);
    vm.root.position.y = THREE.MathUtils.lerp(
      vm.root.position.y,
      targetY - bobY - reloadWave * 0.14 - this.fpsSwitchDrop * 0.28,
      dampK
    );
    vm.root.position.z = THREE.MathUtils.lerp(
      vm.root.position.z,
      targetZ + this.fpsRecoilKick * 0.068,
      dampK
    );

    const slideTilt = this.slideTimer > 0 ? 0.36 : 0;
    const sprintTilt = !aiming && hSpd > 6.5 && !p.reloading ? 0.28 : 0;
    vm.root.rotation.x = THREE.MathUtils.lerp(
      vm.root.rotation.x,
      this.fpsRecoilKick * 0.085 - reloadWave * 0.45,
      dampK
    );
    vm.root.rotation.z = THREE.MathUtils.lerp(
      vm.root.rotation.z,
      slideTilt + sprintTilt + reloadWave * 0.32,
      dampK
    );
    vm.root.rotation.y = THREE.MathUtils.lerp(vm.root.rotation.y, sprintTilt * -0.45, dampK);

    // Muzzle flash sprite + mag drop animation on FPS weapon
    if (vm.weapon.flashTimer > 0) {
      vm.weapon.flashTimer = Math.max(0, vm.weapon.flashTimer - dt);
      const mat = vm.weapon.muzzleFlash.material as THREE.SpriteMaterial;
      mat.opacity = Math.min(1, vm.weapon.flashTimer / 0.055);
      mat.rotation = Math.random() * Math.PI * 2;
    } else {
      (vm.weapon.muzzleFlash.material as THREE.SpriteMaterial).opacity = 0;
    }
    const baseMagY =
      vm.weapon.id === 'm870' ? -0.012 : vm.weapon.id === 'vx9' ? -0.11 : -0.095;
    vm.weapon.magMesh.position.y =
      vm.weapon.id === 'm870' ? -0.012 : baseMagY - reloadWave * 0.17;
  }

  private updateLaserSight(p: Actor): void {
    if (!this.laserBeam || !this.laserDot) return;
    const active =
      this.phase === 'playing' &&
      p.alive &&
      (this.isPlayerAiming() || this.targetLocked) &&
      !p.reloading;
    if (!active) {
      this.laserBeam.visible = false;
      this.laserDot.visible = false;
      return;
    }

    // Laser origin from active weapon (FPS viewmodel or TPS rig)
    const origin = _v1;
    if (this.cameraView === 'fps' && this.fpsView) {
      this.fpsView.weapon.muzzlePoint.getWorldPosition(origin);
    } else if (p.rig.activeWeapon) {
      p.rig.activeWeapon.muzzlePoint.getWorldPosition(origin);
    } else {
      origin.set(p.pos.x, p.pos.y + 1.45, p.pos.z);
    }

    this.camera.getWorldPosition(_v2);
    this.camera.getWorldDirection(_dir);
    let endPt = _v3.copy(_v2).addScaledVector(_dir, 28);
    if (this.targetLocked) {
      endPt.copy(this.lockPoint);
    } else if (this.arena) {
      this.raycaster.set(_v2, _dir);
      this.raycaster.near = this.cameraView === 'tps' ? 2.0 : 0.3;
      this.raycaster.far = 42;
      const hits = this.raycaster.intersectObjects(this.arena.raycastMeshes, false);
      if (hits.length > 0) {
        endPt.copy(hits[0].point);
      }
    }

    const dist = origin.distanceTo(endPt);
    if (dist < 0.5) {
      this.laserBeam.visible = false;
      this.laserDot.visible = false;
      return;
    }
    this.laserBeam.position.copy(origin).lerp(endPt, 0.5);
    this.laserBeam.lookAt(endPt);
    this.laserBeam.scale.set(1, 1, dist);
    this.laserBeam.visible = true;

    this.laserDot.position.copy(endPt);
    const dotMat = this.laserDot.material as THREE.MeshBasicMaterial;
    const beamMat = this.laserBeam.material as THREE.MeshBasicMaterial;
    const lockedCol = this.targetLocked ? 0xf59e0b : 0x22c55e;
    dotMat.color.setHex(lockedCol);
    beamMat.color.setHex(lockedCol);
    this.laserDot.visible = true;
  }

  private checkMatchEnd(): void {
    const modeSpec = MODES[this.currentMode];
    let finished = false;
    let outcome: 'victory' | 'defeat' | 'complete' = 'victory';

    if (isBattleRoyaleMode(this.currentMode)) {
      const aliveHostiles = this.actors.filter(
        (a) => a.alive && !a.isPlayer && (this.currentMode === 'classic' ? a.team !== 'alpha' : true)
      ).length;
      if (aliveHostiles === 0 && this.player?.alive) {
        finished = true;
        outcome = 'victory';
      } else if (this.player && !this.player.alive) {
        finished = true;
        outcome = 'defeat';
      } else if (this.matchTimeRemaining <= 0) {
        finished = true;
        outcome = this.player?.alive ? 'victory' : 'defeat';
      }
    } else if (this.currentMode === 'tdm') {
      if (this.teamAlphaScore >= modeSpec.targetScore) {
        finished = true;
        outcome = 'victory';
      } else if (this.teamBravoScore >= modeSpec.targetScore) {
        finished = true;
        outcome = 'defeat';
      } else if (this.matchTimeRemaining <= 0) {
        finished = true;
        outcome = this.teamAlphaScore >= this.teamBravoScore ? 'victory' : 'defeat';
      }
    } else if (this.currentMode === 'ffa') {
      if (this.kills >= modeSpec.targetScore) {
        finished = true;
        outcome = 'victory';
      } else if (this.matchTimeRemaining <= 0) {
        finished = true;
        outcome = this.kills >= 5 ? 'victory' : 'defeat';
      }
    } else if (this.currentMode === 'practice') {
      if (this.matchTimeRemaining <= 0) {
        finished = true;
        outcome = 'complete';
      }
    } else if (this.currentMode === 'training') {
      if (this.matchTimeRemaining <= 0) {
        finished = true;
        outcome = 'complete';
      }
    }

    if (finished) {
      this.phase = 'ended';
      this.matchOutcome = outcome;
      this.clearInputs();
      if (document.pointerLockElement) document.exitPointerLock?.();
      this.audio.playVictory(outcome !== 'defeat');
      this.emitHud();
      this.callbacks.onMatchEnd({
        outcome,
        mode: this.currentMode,
        map: this.currentMapId,
        score: this.score,
        teamAlphaScore: this.teamAlphaScore,
        teamBravoScore: this.teamBravoScore,
        kills: this.kills,
        deaths: this.deaths,
        headshots: this.headshots,
        accuracy:
          this.shotsFired > 0
            ? Math.min(100, Math.round((this.shotsHit / this.shotsFired) * 100))
            : 0,
        durationSec: Math.round(this.matchElapsed),
        bestCombo: this.bestCombo,
        damageDealt: this.damageDealt,
      });
    }
  }

  private emitHud(): void {
    const p = this.player;
    if (!p) return;
    const wSpec = WEAPONS[p.weaponId];
    const modeSpec = MODES[this.currentMode];

    const enemies = this.actors.filter(
      (a) => !a.isPlayer && (a.team === 'ffa' || a.team !== p.team)
    );
    const enemiesAlive = enemies.filter((a) => a.alive).length;
    const blips: MinimapBlip[] = [];

    for (const a of this.actors) {
      if (!a.alive) continue;
      if (a.isPlayer) {
        blips.push({ x: a.pos.x, z: a.pos.z, kind: 'player', yaw: a.yaw });
      } else if (a.team !== 'ffa' && a.team === p.team) {
        blips.push({ x: a.pos.x, z: a.pos.z, kind: 'ally' });
      } else {
        blips.push({
          x: a.pos.x,
          z: a.pos.z,
          kind: 'enemy',
          firing: a.firingVisualTimer > 0,
        });
      }
    }
    for (const t of this.targets) {
      if (t.alive) {
        blips.push({ x: t.basePos.x, z: t.basePos.z, kind: 'target' });
      }
    }
    for (const pk of this.pickups) {
      if (pk.active) {
        blips.push({ x: pk.pos.x, z: pk.pos.z, kind: 'pickup' });
      }
    }

    // Project 3D floating damage popups into viewport % coords
    const damagePopups: DamagePopup[] = [];
    for (const fd of this.floatingDamages) {
      _v1.copy(fd.worldPos).project(this.camera);
      if (_v1.z < -1 || _v1.z > 1) continue;
      const sx = (_v1.x * 0.5 + 0.5) * 100;
      const sy = (-_v1.y * 0.5 + 0.5) * 100;
      if (sx < -4 || sx > 104 || sy < -4 || sy > 104) continue;
      damagePopups.push({
        id: fd.id,
        amount: fd.amount,
        headshot: fd.headshot,
        kill: fd.kill,
        screenX: sx,
        screenY: sy,
        life: fd.life,
        maxLife: fd.maxLife,
      });
    }

    // Project floating enemy health bars above recently damaged visible hostiles
    const enemyBars: EnemyBar[] = [];
    for (const a of enemies) {
      if (!a.alive || a.lastDamagedTimer <= 0) continue;
      _v1.set(a.pos.x, a.pos.y + 2.08, a.pos.z).project(this.camera);
      if (_v1.z < -1 || _v1.z > 1) continue;
      const sx = (_v1.x * 0.5 + 0.5) * 100;
      const sy = (-_v1.y * 0.5 + 0.5) * 100;
      if (sx < 2 || sx > 98 || sy < 4 || sy > 96) continue;
      enemyBars.push({
        id: a.id,
        name: a.name,
        hp: Math.ceil(a.hp),
        maxHp: a.maxHp,
        screenX: sx,
        screenY: sy,
      });
    }

    const shotBadge: ShotBanner | null = this.shotBadgeState
      ? {
          id: this.shotBadgeState.id,
          kind: this.shotBadgeState.kind,
          amount: this.shotBadgeState.amount,
          label: this.shotBadgeState.label,
          progress: Math.max(0, this.shotBadgeState.timeLeft / this.shotBadgeState.maxTime),
        }
      : null;

    const horizSpeed = Math.hypot(p.vel.x, p.vel.z);
    const crouching = this.touchCrouch || this.keys.has('ControlLeft');
    const sprinting = !this.isPlayerAiming() && !crouching && horizSpeed > 6.5;

    this.callbacks.onHudUpdate({
      hp: Math.ceil(p.hp),
      maxHp: p.maxHp,
      armor: Math.ceil(p.armor),
      maxArmor: p.maxArmor,
      stamina: Math.round(this.stamina),
      score: this.score,
      teamAlphaScore: this.teamAlphaScore,
      teamBravoScore: this.teamBravoScore,
      targetScore: modeSpec.targetScore,
      kills: this.kills,
      deaths: this.deaths,
      headshots: this.headshots,
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      enemiesAlive,
      enemiesTotal: enemies.length,
      targetsRemaining: this.targets.filter((t) => t.alive).length,
      wave: this.wave,
      combo: this.combo,
      timeRemaining: Math.ceil(this.matchTimeRemaining),
      activeSlot: this.activeSlot,
      weaponId: p.weaponId,
      weaponName: wSpec.name,
      ammo: p.ammo,
      magSize: wSpec.magSize,
      reserve: modeSpec.unlimitedAmmo ? 999 : p.reserve,
      reloading: p.reloading,
      reloadProgress: p.reloading ? Math.min(1, 1 - p.reloadTimer / wSpec.reloadTime) : 0,
      switching: p.switching,
      aiming: this.isPlayerAiming(),
      crouching,
      sprinting,
      grounded: p.grounded,
      cameraView: this.cameraView,
      hitMarker: this.hitMarker,
      damageFlash: this.damageFlash,
      damageAngle: this.damageAngle,
      crosshairSpread: this.crosshairSpread,
      playerState: !p.alive
        ? 'Respawning'
        : p.reloading
          ? 'Reloading'
          : crouching
            ? 'Crouched'
            : sprinting
              ? 'Sprinting'
              : 'Ready',
      killFeed: [...this.killFeed],
      minimapBlips: blips,
      playerYaw: p.yaw,
      arenaSize: (this.arena?.halfSize || 42) * 2,
      streak: this.streak,
      statusBanner: this.statusBannerTimer > 0 ? this.statusBanner : '',
      targetLocked: this.targetLocked,
      damageDealt: this.damageDealt,
      grenades: this.grenadesRemaining,
      grenadeCharging: this.grenadeCharging,
      grenadeCharge: this.grenadeCharge,
      damagePopups,
      enemyBars,
      shotBadge,
      lowHealthPulse: p.alive && p.hp < 35,
      sliding: this.slideTimer > 0,
      medal: this.medalState
        ? {
            id: this.medalState.id,
            label: this.medalState.label,
            kind: this.medalState.kind,
            progress: Math.max(0, this.medalState.timeLeft / this.medalState.maxTime),
          }
        : null,
      airdropPhase: this.airdropPhase,
      waitingCountdown: this.waitingCountdown,
      waitingPlayerCount: this.actors.length,
      planeProgress: this.planeProgress,
      altitude: Math.max(0, Math.round(p.pos.y)),
      verticalSpeed: Math.round(Math.abs(p.vel.y)),
      canDeployChute: this.airdropPhase === 'freefall' && p.pos.y <= 165,
      chuteDeployed: this.airdropPhase === 'parachute',
      planeCameraInterior: this.planeCameraInterior,
      aliveTotal: this.actors.filter((a) => a.alive).length,
      medkits: this.medkits,
      healing: this.healTimer > 0,
      healProgress: this.healTimer > 0 ? Math.min(1, 1 - this.healTimer / this.healDuration) : 0,
      autoRun: this.autoRun,
      zoneActive: this.zoneActive,
      zonePhase: this.zonePhase,
      zoneRadius: this.zoneRadius,
      zoneCenterX: this.zoneCenter.x,
      zoneCenterZ: this.zoneCenter.y,
      zoneNextRadius: this.zoneNextRadius,
      zoneNextCenterX: this.zoneNextCenter.x,
      zoneNextCenterZ: this.zoneNextCenter.y,
      zoneTimer: Math.max(0, Math.ceil(this.zoneTimer)),
      zoneShrinking: this.zoneShrinking,
      outsideZone:
        this.zoneActive &&
        Math.hypot(p.pos.x - this.zoneCenter.x, p.pos.z - this.zoneCenter.y) > this.zoneRadius,
      pingMarker: (() => {
        if (!this.pingPos || this.pingTimer <= 0) return null;
        _v1.set(this.pingPos.x, this.pingPos.y + 2.6, this.pingPos.z).project(this.camera);
        const visible = _v1.z >= -1 && _v1.z <= 1;
        return {
          x: this.pingPos.x,
          z: this.pingPos.z,
          screenX: (_v1.x * 0.5 + 0.5) * 100,
          screenY: (-_v1.y * 0.5 + 0.5) * 100,
          dist: Math.round(p.pos.distanceTo(this.pingPos)),
          visible,
        };
      })(),
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onBlurBound);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDownBound);
    window.removeEventListener('mousemove', this.onMouseMoveBound);
    window.removeEventListener('mouseup', this.onMouseUpBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenuBound);
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.onWebGLContextLostBound
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.onWebGLContextRestoredBound
    );

    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
