export type RegionId = 'anatolia' | 'egypt' | 'levant' | 'andalus';

export type CityId =
  | 'istanbul'
  | 'cappadocia'
  | 'antalya'
  | 'trabzon'
  | 'ankara'
  | 'izmir'
  | 'mardin'
  | 'erzurum'
  | 'cairo'
  | 'giza'
  | 'luxor'
  | 'alexandria'
  | 'aswan'
  | 'damascus'
  | 'jerusalem'
  | 'beirut'
  | 'petra'
  | 'crimson_sanctum'
  | 'cordoba'
  | 'seville'
  | 'toledo'
  | 'granada';

export type DifficultyMode = 'normal' | 'hard';
export type SurvivalDifficulty = 'easy' | 'medium' | 'hard';

export type ExtraStageId =
  | 'anatolia_siege'
  | 'cairo_holdout'
  | 'petra_relic_defense'
  | 'elite_bounty'
  | 'twin_wardens'
  | 'tri_region_trial'
  | 'alhambra_gauntlet';

export type WeaponId =
  | 'crescent_blade'
  | 'ottoman_chakram'
  | 'damascus_knives'
  | 'solar_spear'
  | 'cedar_glaive';

export type ShieldId =
  | 'none'
  | 'bronze_buckler'
  | 'pharaoh_aegis'
  | 'citadel_bulwark';

export type ElixirId = 'vital_elixir' | 'fury_tonic' | 'iron_draught';

export type GameMode =
  | 'story'
  | 'time_attack'
  | 'combo_challenge'
  | 'survival'
  | 'boss_rush'
  | 'sub_boss_rush'
  | 'score_challenge'
  | 'extra_stage';

export type ScreenState =
  | 'MAIN_MENU'
  | 'CITY_MAP'
  | 'EGYPT_MAP'
  | 'LEVANT_MAP'
  | 'ANDALUS_MAP'
  | 'GAME_MODES'
  | 'SHOP'
  | 'WEAPONS'
  | 'WARDROBE'
  | 'CODEX'
  | 'REWARD_MACHINE'
  | 'ACHIEVEMENTS'
  | 'REPLAYS'
  | 'PLAYING';

export type EnemyKind =
  | 'melee'
  | 'fast'
  | 'heavy'
  | 'ranged'
  | 'flying'
  | 'elite'
  | 'warden'
  | 'bomber'
  | 'sniper'
  | 'miniboss'
  | 'boss';

export type BossId =
  | 'korsan_demir'
  | 'tas_golem'
  | 'amiral_tayfun'
  | 'bozkurt_komutan'
  | 'general_demirci'
  | 'kaptan_barbaros'
  | 'kale_sahmar'
  | 'buzul_pasa'
  | 'malik_al_qahira'
  | 'sphinx_khafra'
  | 'priest_imhotep'
  | 'admiral_iskandar'
  | 'guardian_taharqa'
  | 'emir_sayf'
  | 'guardian_quds'
  | 'admiral_hiram'
  | 'malik_petra'
  | 'commander_zayd'
  | 'al_mansur_cordoba'
  | 'admiral_yazid'
  | 'blacksmith_qasim'
  | 'sultan_nasr';

export interface UpgradeState {
  vitality: number; // 0..5 -> Max HP
  strike: number;   // 0..5 -> Attack Damage
  agility: number;  // 0..5 -> Move speed, jump, dash cooldown
  spirit: number;   // 0..5 -> Special meter gain & special damage
  bladeMastery: number; // 0..5 -> Crescent Blade ammo, regen & damage
  guardBreaker: number; // 0..5 -> Shield break power & counter evade window
}

export interface UnlockedMoves {
  fiveHitCombo: boolean;
  aerialSlam: boolean;
  crescentBlade: boolean;
  whirlwindKick: boolean;
}

export interface ChapterProgress {
  unlocked: boolean;
  completed: boolean;
  stars: number; // 0..3
  bestScore: number;
  bestTimeSec: number | null;
  bestCombo: number;
  chestsFound: number[]; // indices 0..2
}

export interface ModeBestRecords {
  timeAttackBest: Partial<Record<CityId, number>>;
  comboChallengeBest: number;
  survivalBestWave: number;
  survivalBestScore: number;
  bossRushBestTime: number | null;
  subBossRushBestTime: number | null;
  scoreChallengeBest: number;
}

export interface GameSettings {
  sfxVolume: number; // 0..1
  musicVolume: number; // 0..1
  screenShake: boolean;
  touchControls: 'auto' | 'always' | 'off';
  particleQuality: 'high' | 'balanced';
  touchScale: number; // 0.8..1.35
  touchBottomOffset: number; // 0..48 px
  touchOpacity: number; // 0.5..1
}

export type DailyQuestId =
  | 'defeat_enemies'
  | 'collect_coins'
  | 'high_combo'
  | 'defeat_bosses'
  | 'clear_chapters';

export interface DailyQuestItem {
  id: DailyQuestId;
  title: string;
  description: string;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardGems: number;
  claimed: boolean;
}

export interface DailyQuestsState {
  dateKey: string;
  quests: DailyQuestItem[];
}

export interface DailyLoginState {
  streak: number;
  lastClaimDate: string | null;
  totalClaims: number;
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  regionLabel: string;
  description: string;
  costCoins: number;
  costGems: number;
  rentalCoins: number;
  damageMult: number;
  speed: number;
  pierce: number;
  count: number;
  boomerang?: boolean;
  color: string;
  accentColor: string;
  behaviorTag: string;
}

export interface ShieldDef {
  id: ShieldId;
  name: string;
  regionLabel: string;
  description: string;
  costCoins: number;
  costGems: number;
  damageReduction: number; // 0..0.75 while dodging/guarding
  parryReflectDmg: number;
  maxCharge: number;
  color: string;
}

export interface ElixirDef {
  id: ElixirId;
  name: string;
  description: string;
  costCoins: number;
  fieldCostCoins: number;
  effectLabel: string;
  color: string;
}

export interface ArtifactDef {
  id: string;
  cityId: CityId;
  region: RegionId;
  name: string;
  era: string;
  description: string;
  bonusText: string;
  color: string;
  glyph: string;
}

export interface ExtraStageRoundDef {
  round: number;
  title: string;
  objectiveType: 'defeat_all' | 'timed_survive' | 'elite_hunt' | 'protect_relic' | 'miniboss_duel';
  objectiveLabel: string;
  durationSec?: number;
  enemyWaves: { kind: EnemyKind; count: number; isSubBoss?: boolean }[];
}

export interface ExtraStageDef {
  id: ExtraStageId;
  title: string;
  subtitle: string;
  cityId: CityId;
  region: RegionId;
  description: string;
  rewardCoins: number;
  rewardTokens: number;
  rounds: ExtraStageRoundDef[];
}

export interface ExtraStageProgress {
  completed: boolean;
  stars: number;
  bestScore: number;
}

export interface ComputedPlayerStats {
  maxHp: number;
  attackDmg: number;
  moveSpeed: number;
  jumpForce: number;
  dodgeCooldown: number;
  specialGainMult: number;
  specialDmgMult: number;
  coinMult: number;
  extraBladeAmmo: number;
  bladeDmgMult: number;
  bladeRegenMult: number;
  armorBreakBonus: number;
  counterWindowBonus: number;
  artifactDmgBonusMult: number;
}

export type ReplayInputChunk = [number, number]; // [inputBitmask, repeatTicks]

export interface ReplayEvent {
  tick: number;
  type: 'cutscene_next' | 'cutscene_skip' | 'intermission_continue' | 'merchant_buy';
  payload?: string;
  bankCoinsAvailable?: number;
}

export interface ReplayLoadoutSnapshot {
  stats: ComputedPlayerStats;
  moves: UnlockedMoves;
  costumeId: string;
  equippedWeapon: WeaponId;
  equippedShield: ShieldId;
  elixirStock: Record<ElixirId, number>;
  equippedElixir: ElixirId;
}

export interface RunReplay {
  id: string;
  cityId: CityId;
  mode: GameMode;
  difficulty: DifficultyMode;
  survivalDifficulty?: SurvivalDifficulty;
  extraStageId?: ExtraStageId;
  seed: number;
  score: number;
  elapsedSec: number;
  dateStr: string;
  totalTicks: number;
  loadout: ReplayLoadoutSnapshot;
  chunks: ReplayInputChunk[];
  events?: ReplayEvent[];
}

export interface SaveData {
  version: number;
  coins: number;
  gems: number;
  challengeTokens: number;
  costumeTickets: number;
  totalKills: number;
  totalCoinsCollected: number;
  totalBossesDefeated: number;
  highestCombo: number;
  secretRoomsBroken: number;
  rewardSpins: number;
  equippedCostume: string;
  unlockedCostumes: string[];
  unlockedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  unlockedShields: ShieldId[];
  equippedShield: ShieldId;
  elixirStock: Record<ElixirId, number>;
  equippedElixir: ElixirId;
  discoveredArtifacts: string[];
  upgrades: UpgradeState;
  moves: UnlockedMoves;
  chapters: Record<CityId, ChapterProgress>;
  hardChapters: Record<CityId, ChapterProgress>;
  extraStageProgress: Record<ExtraStageId, ExtraStageProgress>;
  survivalUnlocks: {
    medium: boolean;
    hard: boolean;
  };
  achievements: string[];
  replays: Record<string, RunReplay>;
  modeRecords: ModeBestRecords;
  settings: GameSettings;
  dailyLogin: DailyLoginState;
  dailyQuests: DailyQuestsState;
}

export interface CostumeDef {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  costCoins: number;
  costGems: number;
  unlockRequirement?: string;
  tunicColor: string;
  trimColor: string;
  sashColor: string;
  skinColor: string;
  hairColor: string;
  accentGlow: string;
  bonusLabel: string;
  bonuses: {
    hpBonus?: number;
    dmgMult?: number;
    speedMult?: number;
    specialMult?: number;
    coinMult?: number;
  };
}

export interface CityChapterDef {
  id: CityId;
  region: RegionId;
  order: number;
  name: string;
  turkishTitle: string;
  subtitle: string;
  description: string;
  bossId: BossId;
  bossName: string;
  bossTitle: string;
  parTimeSec: number;
  targetScore: number;
  mapPos: { x: number; y: number }; // percentage on map
  theme: {
    skyTop: string;
    skyBottom: string;
    horizonGlow: string;
    farBg: string;
    midBg: string;
    platformTop: string;
    platformBody: string;
    accent: string;
    weather: 'sunbeams' | 'embers' | 'sea_spray' | 'rain' | 'searchlights' | 'snow';
  };
  objectives: string[];
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardGems: number;
}

export interface CutsceneLine {
  speaker: 'aras' | 'boss';
  speakerName: string;
  speakerTitle: string;
  portraitKey: string;
  text: string;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  special: number; // 0..100
  overdriveSec: number;
  atkBuffSec: number;
  ironBuffSec: number;
  bladeAmmo: number;
  maxBladeAmmo: number;
  equippedWeaponId: WeaponId;
  equippedWeaponName: string;
  equippedShieldId: ShieldId;
  equippedShieldName: string;
  shieldCharge: number;
  equippedElixirId: ElixirId;
  equippedElixirName: string;
  elixirCount: number;
  difficulty: DifficultyMode;
  survivalDifficulty?: SurvivalDifficulty;
  coinsRun: number;
  gemsRun: number;
  score: number;
  combo: number;
  comboTimer: number; // 0..1
  comboRank: string;
  elapsedSec: number;
  timeRemainingSec: number | null;
  enemiesRemaining: number;
  wave: number;
  chestsOpened: number;
  totalChests: number;
  artifactsFoundCount: number;
  stageProgressPct: number;
  subBossPct: number;
  bossPct: number;
  subBossDefeated: boolean;
  objectiveText: string;
  extraRoundInfo?: {
    round: number;
    totalRounds: number;
    title: string;
    objectiveType: ExtraStageRoundDef['objectiveType'];
    objectiveLabel: string;
    relicHp?: number;
    relicMaxHp?: number;
  };
  intermissionBreak: {
    active: boolean;
    title: string;
    nextRoundPreview: string;
    waveOrRound: number;
    isMerchantOnly?: boolean;
  } | null;
  nearbyShrine: {
    cost: number;
    canAfford: boolean;
    title: string;
  } | null;
  nearbyMerchant: {
    title: string;
  } | null;
  cutscene: {
    lines: CutsceneLine[];
    index: number;
  } | null;
  boss: {
    active: boolean;
    isSubBoss?: boolean;
    isFinalBoss?: boolean;
    name: string;
    title: string;
    hp: number;
    maxHp: number;
    phase: number;
    subPhase?: number;
    introTimer: number;
    vulnerable: boolean;
    shielded?: boolean;
    shieldArmor?: number;
    maxShieldArmor?: number;
    weakness?: 'aerial' | 'heavy' | 'slide' | 'ranged' | 'none';
    activeAbilityName?: string;
    shieldRegenPct?: number;
    defeated?: boolean;
    isFlyingBoss?: boolean;
    flightState?: 'airborne' | 'diving' | 'landing' | 'grounded' | 'takeoff';
    wingPoise?: number;
    maxWingPoise?: number;
    defending?: boolean;
    phaseTransition?: boolean;
    phaseName?: string;
    shieldLayers?: number;
    maxShieldLayers?: number;
  } | null;
  bannerText: string | null;
  replayProgress?: {
    currentTick: number;
    totalTicks: number;
    speed: 1 | 2 | 4;
  };
}

export interface RunResult {
  victory: boolean;
  mode: GameMode;
  cityId: CityId;
  difficulty: DifficultyMode;
  survivalDifficulty?: SurvivalDifficulty;
  extraStageId?: ExtraStageId;
  score: number;
  elapsedSec: number;
  maxCombo: number;
  kills: number;
  coinsEarned: number;
  gemsEarned: number;
  tokensEarned: number;
  chestsFoundIndices: number[];
  artifactsFoundIds: string[];
  secretRoomsBroken: number;
  stars: number; // 0..3 for story / extra_stage
  damageTaken: number;
  waveReached: number;
  bossesDefeated: number;
  newlyUnlockedAchievements: AchievementDef[];
  isNewBest: boolean;
  remainingElixirStock?: Record<ElixirId, number>;
  remainingEquippedElixir?: ElixirId;
  isReplay?: boolean;
  seed?: number;
  totalTicks?: number;
  loadoutSnapshot?: ReplayLoadoutSnapshot;
  replayChunks?: ReplayInputChunk[];
  replayEvents?: ReplayEvent[];
}

export type SurfaceMaterial = 'stone' | 'wood' | 'metal' | 'ice' | 'sand';

export interface PlatformRect {
  x: number;
  y: number;
  w: number;
  h: number;
  type: 'solid' | 'oneway' | 'bouncy' | 'crumble' | 'moving' | 'path' | 'swing' | 'falling' | 'mechanism' | 'slope';
  surface?: SurfaceMaterial;
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  // Waypoint path platform
  waypoints?: { x: number; y: number }[];
  // Swinging pendulum platform
  pivotX?: number;
  pivotY?: number;
  swingLength?: number;
  swingAmplitude?: number; // radians
  swingSpeed?: number;
  swingPhase?: number;
  // Slope geometry
  slopeDir?: 'up_right' | 'up_left';
  slopeRise?: number;
  // Mechanism gate / bridge
  switchId?: string;
  targetX?: number;
  targetY?: number;
  activated?: boolean;
  // Falling block tuning
  fallDelay?: number;
  // runtime state
  originX?: number;
  originY?: number;
  vx?: number;
  vy?: number;
  dx?: number;
  dy?: number;
  crumbleTimer?: number; // > 0 when shaking
  respawnTimer?: number; // > 0 when broken
  fallState?: 'idle' | 'shaking' | 'falling' | 'respawning';
  fallTimer?: number;
  fallVy?: number;
  pathIndex?: number;
  pathForward?: boolean;
  mechProgress?: number;
  bounceAnim?: number;
}

export interface DynamicObjectSpawn {
  id: number;
  kind: 'push_crate' | 'rolling_barrel' | 'falling_weight' | 'pressure_plate';
  x: number;
  y: number;
  w: number;
  h: number;
  mass?: number;
  linkedSwitchId?: string;
  initialVx?: number;
  patrolTriggerWidth?: number;
  damage?: number;
}

export interface LadderRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface HazardRect {
  x: number;
  y: number;
  w: number;
  h: number;
  type: 'spikes' | 'water' | 'laser' | 'lava_crystal' | 'sweep_laser';
  cycleSec?: number; // for pulsing lasers
  sweepRange?: number; // horizontal oscillation range for sweep_laser
  sweepSpeed?: number;
  originX?: number;
  damage: number;
}

export interface PropCrate {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'crate' | 'vase' | 'barrel' | 'chest' | 'rune_switch' | 'breakable_wall' | 'artifact_pedestal' | 'merchant';
  chestIndex?: number;
  artifactId?: string;
  merchantTitle?: string;
  switchId?: string;
  hp: number;
  broken: boolean;
  drop: 'coins' | 'heal' | 'special' | 'gem' | 'treasure' | 'artifact';
}

export interface CheckpointFlag {
  x: number;
  y: number;
  activated: boolean;
}

export interface SubBossSpawnDef {
  x: number;
  y: number;
  name: string;
  title: string;
  variant:
    | 'enforcer'
    | 'sentinel'
    | 'harpooner'
    | 'fang'
    | 'vanguard'
    | 'corsair'
    | 'colossus'
    | 'frostguard'
    | 'mamluk'
    | 'stalker'
    | 'anubis'
    | 'pharos'
    | 'granite_warden'
    | 'ghassan'
    | 'rampart_warden'
    | 'cedar_ranger'
    | 'siq_sentinel'
    | 'sanctum_vanguard'
    | 'archway_lancer'
    | 'gilded_corsair'
    | 'tagus_warden'
    | 'alhambra_guard';
  weakness?: 'aerial' | 'heavy' | 'slide' | 'ranged' | 'none';
}

export interface EnvZone {
  x: number;
  y: number;
  w: number;
  h: number;
  type: 'updraft' | 'ice' | 'wind_gust' | 'lightning_zone' | 'quicksand' | 'vent';
  force?: number; // vertical lift or horizontal push
  cycleSec?: number;
}

export interface FieldShrine {
  id: number;
  x: number;
  y: number; // floor Y
  cost: number;
  title: string;
  used: boolean;
}

export interface LevelBlueprint {
  cityId: CityId;
  width: number;
  height: number;
  spawn: { x: number; y: number };
  goalX: number;
  subBossArenaX?: number;
  subBossSpawn?: SubBossSpawnDef;
  bossArenaX: number;
  platforms: PlatformRect[];
  dynamicObjects?: DynamicObjectSpawn[];
  ladders: LadderRect[];
  hazards: HazardRect[];
  envZones?: EnvZone[];
  shrines?: FieldShrine[];
  props: PropCrate[];
  checkpoints: CheckpointFlag[];
  enemySpawns: {
    x: number;
    y: number;
    kind: EnemyKind;
    bossId?: BossId;
    patrolRange?: number;
    weakness?: 'aerial' | 'heavy' | 'slide' | 'ranged' | 'none';
  }[];
  triggers?: {
    x: number;
    text: string;
    triggered?: boolean;
  }[];
}
