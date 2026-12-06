import { ComputedPlayerStats } from './types';
import {
  BossId,
  CheckpointFlag,
  CityChapterDef,
  CityId,
  CostumeDef,
  CutsceneLine,
  DifficultyMode,
  ElixirId,
  EnemyKind,
  EnvZone,
  ExtraStageDef,
  FieldShrine,
  GameMode,
  HazardRect,
  LadderRect,
  PlatformRect,
  PropCrate,
  ReplayEvent,
  ReplayInputChunk,
  ReplayLoadoutSnapshot,
  ShieldId,
  SubBossSpawnDef,
  SurfaceMaterial,
  SurvivalDifficulty,
  UnlockedMoves,
  WeaponId,
} from './types';

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  attackPressed: boolean;
  heavyPressed: boolean;
  slidePressed: boolean;
  dodgePressed: boolean;
  specialPressed: boolean;
  bladePressed: boolean;
  elixirPressed?: boolean;
  interactPressed?: boolean;
}

export interface AfterImage {
  x: number;
  y: number;
  w: number;
  h: number;
  facing: 1 | -1;
  alpha: number;
  color: string;
}

export interface PlayerEntity {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  special: number; // 0..100
  bladeAmmo: number;
  maxBladeAmmo: number;
  bladeRegenTimer: number;
  onGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  dropThroughTimer: number;
  jumpsUsed: number;
  onLadder: boolean;
  ladderRegrabTimer: number;
  wallSlideDir: -1 | 0 | 1;
  wallJumpLockTimer: number;
  landingSquashTimer: number;
  victoryPoseTimer: number;
  surfaceMaterial: SurfaceMaterial;
  stepSoundTimer: number;
  ledgeGrabTimer: number;
  ledgeTargetX: number;
  ledgeTargetY: number;
  pushingObjectId: number | null;
  ridingPlatformIdx: number;
  scarfTrail: { x: number; y: number }[];
  invulnTimer: number;
  hurtTimer: number;
  slideTimer: number;
  dodgeTimer: number;
  dodgeCooldownTimer: number;
  // Combat state
  attackTimer: number;
  attackDuration: number;
  attackType:
    | 'none'
    | 'light'
    | 'heavy'
    | 'cleave'
    | 'launcher'
    | 'air'
    | 'air1'
    | 'air2'
    | 'air3'
    | 'dive'
    | 'special'
    | 'uppercut'
    | 'dash_strike'
    | 'finisher';
  comboStep: number; // 0..5
  airComboStep: number; // 0..3
  airComboTimer: number;
  comboWindowTimer: number;
  queuedAttack: boolean;
  queuedHeavy: boolean;
  furyOverdriveTimer: number;
  atkBuffTimer: number;
  ironBuffTimer: number;
  shieldCharge: number;
  counterWindowTimer: number;
  attackHitIds: Set<number>;
  hitFlashTimer: number;
  animTime: number;
  dead: boolean;
  deathTimer: number;
  deathDuration: number;
  respawnX: number;
  respawnY: number;
}

export interface DynamicObject {
  id: number;
  kind: 'push_crate' | 'rolling_barrel' | 'falling_weight' | 'pressure_plate';
  x: number;
  y: number;
  w: number;
  h: number;
  originX: number;
  originY: number;
  vx: number;
  vy: number;
  mass: number;
  friction: number;
  restitution: number;
  rotation: number;
  angularVelocity: number;
  onGround: boolean;
  hp: number;
  broken: boolean;
  linkedSwitchId?: string;
  triggered?: boolean;
  patrolTriggerWidth?: number;
  damage: number;
  scrapeTimer: number;
  fallTimer: number;
}

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  bossId?: BossId;
  isSubBoss?: boolean;
  subBossVariant?: string;
  name: string;
  title?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  baseX: number;
  patrolRange: number;
  onGround: boolean;
  shielded: boolean;
  shieldArmor: number;
  maxShieldArmor: number;
  guardBrokenTimer: number;
  hurtTimer: number;
  hitFlashTimer: number;
  aiState: 'patrol' | 'chase' | 'windup' | 'attack' | 'recover' | 'stunned' | 'intro' | 'dropin' | 'death';
  aiTimer: number;
  aiCooldown: number;
  deathTimer: number;
  deathDuration: number;
  attackVariant: number;
  lastAttackVariant: number;
  phase: 1 | 2 | 3 | 4;
  subPhase: 1 | 2;
  targetX: number;
  targetY: number;
  animTime: number;
  scoreValue: number;
  coinValue: number;
  weakness?: 'aerial' | 'heavy' | 'slide' | 'ranged' | 'none';
  shieldRegenTimer?: number;
  shieldRegenDuration?: number;
  activeAbilityName?: string;
  hasHitPlayerThisSwing: boolean;
  alerted?: boolean;
  alertTimer?: number;
  mass: number;
  staggerTimer: number;
  impactBounceCount: number;
  isFlyingBoss?: boolean;
  flightState?: 'airborne' | 'diving' | 'landing' | 'grounded' | 'takeoff';
  flightTimer?: number;
  flightHoverY?: number;
  wingPoise?: number;
  maxWingPoise?: number;
  groundedTimer?: number;
  diveTargetX?: number;
  diveTargetY?: number;
  flightTrailTimer?: number;
  animState?:
    | 'idle'
    | 'walk'
    | 'run'
    | 'jump'
    | 'land'
    | 'defend'
    | 'attack_basic'
    | 'attack_heavy'
    | 'special'
    | 'hurt'
    | 'phase_transition'
    | 'death';
  landingSquashTimer?: number;
  phaseTransitionTimer?: number;
  defendTimer?: number;
  wasOnGround?: boolean;
}

export interface ProjectileEntity {
  id: number;
  owner: 'player' | 'enemy';
  kind:
    | 'blade'
    | 'bolt'
    | 'barrel'
    | 'harpoon'
    | 'missile'
    | 'stalactite'
    | 'geyser'
    | 'shockwave'
    | 'cannonball'
    | 'laser_beam'
    | 'ice_spike'
    | 'telegraph';
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
  maxLife: number;
  pierce: number;
  hitIds: Set<number>;
  rotation: number;
  weaponId?: WeaponId;
  boomerangReturn?: boolean;
  returnTimer?: number;
  warningOnly?: boolean;
  onExpireSpawn?: {
    kind: ProjectileEntity['kind'];
    x: number;
    y: number;
    w: number;
    h: number;
    vx: number;
    vy: number;
    damage: number;
    life: number;
    color: string;
  };
  color: string;
}

export interface PickupEntity {
  id: number;
  kind: 'coin' | 'gem' | 'heal' | 'special' | 'ammo';
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  life: number;
  bobOffset: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'circle' | 'spark' | 'ring' | 'slash';
  angle?: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface WeatherDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  alpha: number;
}

export interface SealBreakEffect {
  x: number;
  timer: number;
  maxTimer: number;
  beamCol: string;
  coreCol: string;
  label: string;
}

export function getCitySealColors(cityId: CityId): { beamCol: string; coreCol: string } {
  switch (cityId) {
    case 'istanbul':
      return { beamCol: '#F59E0B', coreCol: '#FEF08A' };
    case 'cappadocia':
      return { beamCol: '#A855F7', coreCol: '#F5D0FE' };
    case 'antalya':
      return { beamCol: '#0EA5E9', coreCol: '#E0F2FE' };
    case 'trabzon':
      return { beamCol: '#22C55E', coreCol: '#DCFCE7' };
    case 'ankara':
      return { beamCol: '#EF4444', coreCol: '#FEE2E2' };
    case 'izmir':
      return { beamCol: '#38BDF8', coreCol: '#F0F9FF' };
    case 'mardin':
      return { beamCol: '#D97706', coreCol: '#FEF3C7' };
    case 'erzurum':
      return { beamCol: '#7DD3FC', coreCol: '#F8FAFC' };
    case 'cairo':
      return { beamCol: '#F59E0B', coreCol: '#FEF3C7' };
    case 'giza':
      return { beamCol: '#EAB308', coreCol: '#FEF9C3' };
    case 'luxor':
      return { beamCol: '#EC4899', coreCol: '#FCE7F3' };
    case 'alexandria':
      return { beamCol: '#06B6D4', coreCol: '#CFFAFE' };
    case 'aswan':
      return { beamCol: '#F97316', coreCol: '#FEF08A' };
    case 'damascus':
      return { beamCol: '#10B981', coreCol: '#D1FAE5' };
    case 'jerusalem':
      return { beamCol: '#FACC15', coreCol: '#FEF9C3' };
    case 'beirut':
      return { beamCol: '#22C55E', coreCol: '#E0F2FE' };
    case 'petra':
      return { beamCol: '#F43F5E', coreCol: '#2DD4BF' };
    case 'crimson_sanctum':
      return { beamCol: '#DC2626', coreCol: '#FACC15' };
    case 'cordoba':
      return { beamCol: '#E11D48', coreCol: '#FEF3C7' };
    case 'seville':
      return { beamCol: '#F59E0B', coreCol: '#BAE6FD' };
    case 'toledo':
      return { beamCol: '#F97316', coreCol: '#FDE68A' };
    case 'granada':
      return { beamCol: '#BE123C', coreCol: '#FACC15' };
    default:
      return { beamCol: '#F59E0B', coreCol: '#FEF08A' };
  }
}

export interface WorldState {
  mode: GameMode;
  difficulty: DifficultyMode;
  survivalDifficulty: SurvivalDifficulty;
  extraStage: ExtraStageDef | null;
  extraRoundIndex: number;
  extraRoundTimer: number;
  relicBeacon: {
    x: number;
    y: number;
    w: number;
    h: number;
    hp: number;
    maxHp: number;
    flashTimer: number;
  } | null;
  intermissionBreak: {
    active: boolean;
    title: string;
    nextRoundPreview: string;
    waveOrRound: number;
    isMerchantOnly?: boolean;
  } | null;
  nearbyMerchantTitle: string | null;
  equippedWeaponId: WeaponId;
  tempWeaponId: WeaponId | null;
  equippedShieldId: ShieldId;
  elixirStock: Record<ElixirId, number>;
  equippedElixirId: ElixirId;
  artifactsFoundRun: string[];
  secretRoomsBrokenRun: number;
  chapter: CityChapterDef;
  stats: ComputedPlayerStats;
  costume: CostumeDef;
  moves: UnlockedMoves;
  screenShakeEnabled: boolean;
  particleQuality: 'high' | 'balanced';
  isReplay: boolean;
  seed: number;
  rngState: number;
  tickCount: number;
  loadoutSnapshot: ReplayLoadoutSnapshot;
  recordedChunks: ReplayInputChunk[];
  recordedEvents: ReplayEvent[];
  playbackChunks?: ReplayInputChunk[];
  playbackChunkIndex: number;
  playbackChunkOffset: number;
  playbackEvents?: ReplayEvent[];
  playbackEventIndex: number;
  replayPauseTimer: number;
  replaySpeed: 1 | 2 | 4;

  width: number;
  height: number;
  cameraX: number;
  cameraY: number;
  cameraLookAheadX: number;
  shakeTimer: number;
  shakeIntensity: number;
  hitstopTimer: number;
  flashAlpha: number;
  flashColor: string;

  player: PlayerEntity;
  afterImages: AfterImage[];
  platforms: PlatformRect[];
  dynamicObjects: DynamicObject[];
  activatedSwitches: Record<string, boolean>;
  ladders: LadderRect[];
  hazards: HazardRect[];
  envZones: EnvZone[];
  envLightningTimers: number[];
  shrines: FieldShrine[];
  props: PropCrate[];
  checkpoints: CheckpointFlag[];
  enemies: EnemyEntity[];
  projectiles: ProjectileEntity[];
  pickups: PickupEntity[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  weather: WeatherDrop[];
  triggers: { x: number; text: string; triggered?: boolean }[];

  // Run telemetry & scoring
  elapsedSec: number;
  timeRemainingSec: number | null;
  score: number;
  coinsRun: number;
  gemsRun: number;
  kills: number;
  damageTaken: number;
  combo: number;
  maxCombo: number;
  comboTimer: number;
  comboMaxDuration: number;
  coinStreak: number;
  coinStreakTimer: number;
  chestsFoundIndices: number[];

  // Mode-specific state
  wave: number;
  waveSpawnTimer: number;
  bossRushIndex: number;
  bossRushCities: CityChapterDef[];
  pendingSubBoss: SubBossSpawnDef | null;
  subBossSpawned: boolean;
  subBossArenaX: number;
  subBossExitSealX: number;
  subBossLockedArena: boolean;
  subBossDefeated: boolean;
  activeSubBossId: number | null;
  sealBreakAnimTimer: number;
  sealBreakEffects: SealBreakEffect[];
  phase3HazardTimer: number;
  finaleHazardTimer: number;
  finaleDropTimer: number;
  activeCutscene: CutsceneLine[] | null;
  cutsceneIndex: number;
  pendingVictoryAfterCutscene?: boolean;
  subBossCutsceneSeen: boolean;
  bossCutsceneSeen: boolean;
  bossLockedArena: boolean;
  arenaMinX: number;
  arenaMaxX: number;
  goalX: number;
  bossArenaX: number;

  bannerText: string | null;
  bannerTimer: number;
  bossIntroTimer: number;
  activeBossId: number | null;

  finished: boolean;
  victory: boolean;
  nextEntityId: number;
  physicsAccumulator: number;
  pendingEdgeInput: {
    jumpPressed: boolean;
    attackPressed: boolean;
    heavyPressed: boolean;
    slidePressed: boolean;
    dodgePressed: boolean;
    specialPressed: boolean;
    bladePressed: boolean;
    elixirPressed: boolean;
    interactPressed: boolean;
  };
}
