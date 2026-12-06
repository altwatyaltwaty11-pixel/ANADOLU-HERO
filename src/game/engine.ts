import { sound } from './audio';
import {
  ARTIFACT_DEFS,
  CITY_CHAPTERS,
  CITY_MAP,
  COSTUMES,
  ELIXIR_DEFS,
  EXTRA_STAGES,
  getGuardianCutscene,
  getSubBossCutscene,
  getVictoryEpilogueCutscene,
  SHIELD_DEFS,
  SUB_BOSS_ROSTER,
  WEAPON_DEFS,
} from './data';
import {
  BossAbilityCallbacks,
  BossAbilitySystem,
  FLYING_BOSS_PROFILES,
  FlyingBossId,
  isFlyingBossId,
} from './bossAbilitySystem';
import { buildArenaLevel, buildStoryLevel } from './levels';
import { ComputedPlayerStats, getEquippedCostume } from './storage';
import {
  BossId,
  CityId,
  DifficultyMode,
  DynamicObjectSpawn,
  ElixirId,
  EnemyKind,
  ExtraStageId,
  GameMode,
  PlatformRect,
  PropCrate,
  ReplayLoadoutSnapshot,
  RunReplay,
  SaveData,
  SurfaceMaterial,
  SurvivalDifficulty,
  WeaponId,
} from './types';
import {
  DynamicObject,
  EnemyEntity,
  getCitySealColors,
  InputState,
  ProjectileEntity,
  WorldState,
} from './worldTypes';

const BOSS_ABILITY_CALLBACKS: BossAbilityCallbacks = {
  addShake: (...args) => addShake(...args),
  spawnParticles: (...args) => spawnParticles(...args),
  addFloatingText: (...args) => addFloatingText(...args),
  addComboHit: (...args) => addComboHit(...args),
  spawnTelegraph: (...args) => spawnTelegraph(...args),
  onBossDeath: (w, e) => startEnemyDeath(w, e),
};

const GRAVITY = 1550;
const MAX_FALL_SPEED = 940;
const FIXED_PHYSICS_DT = 1 / 60;
const MAX_SUBSTEPS = 4;

function isShieldedSubBossVariant(variant?: string): boolean {
  return (
    variant === 'enforcer' ||
    variant === 'sentinel' ||
    variant === 'vanguard' ||
    variant === 'colossus' ||
    variant === 'mamluk' ||
    variant === 'anubis' ||
    variant === 'granite_warden' ||
    variant === 'rampart_warden' ||
    variant === 'cedar_ranger' ||
    variant === 'siq_sentinel' ||
    variant === 'sanctum_vanguard' ||
    variant === 'tagus_warden' ||
    variant === 'alhambra_guard'
  );
}

export function nextWorldRandom(world: WorldState): number {
  let t = (world.rngState = (world.rngState + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function encodeInputMask(input: InputState): number {
  let mask = 0;
  if (input.left) mask |= 1 << 0;
  if (input.right) mask |= 1 << 1;
  if (input.up) mask |= 1 << 2;
  if (input.down) mask |= 1 << 3;
  if (input.jumpHeld) mask |= 1 << 4;
  if (input.jumpPressed) mask |= 1 << 5;
  if (input.attackPressed) mask |= 1 << 6;
  if (input.heavyPressed) mask |= 1 << 7;
  if (input.slidePressed) mask |= 1 << 8;
  if (input.dodgePressed) mask |= 1 << 9;
  if (input.specialPressed) mask |= 1 << 10;
  if (input.bladePressed) mask |= 1 << 11;
  if (input.elixirPressed) mask |= 1 << 12;
  if (input.interactPressed) mask |= 1 << 13;
  return mask;
}

function decodeInputMask(mask: number): InputState {
  return {
    left: Boolean(mask & (1 << 0)),
    right: Boolean(mask & (1 << 1)),
    up: Boolean(mask & (1 << 2)),
    down: Boolean(mask & (1 << 3)),
    jumpHeld: Boolean(mask & (1 << 4)),
    jumpPressed: Boolean(mask & (1 << 5)),
    attackPressed: Boolean(mask & (1 << 6)),
    heavyPressed: Boolean(mask & (1 << 7)),
    slidePressed: Boolean(mask & (1 << 8)),
    dodgePressed: Boolean(mask & (1 << 9)),
    specialPressed: Boolean(mask & (1 << 10)),
    bladePressed: Boolean(mask & (1 << 11)),
    elixirPressed: Boolean(mask & (1 << 12)),
    interactPressed: Boolean(mask & (1 << 13)),
  };
}

const BOSS_NAMES: Record<BossId, { name: string; title: string; hp: number }> = {
  korsan_demir: { name: 'Korsan Reis Demir', title: 'Raider of the Golden Horn', hp: 620 },
  tas_golem: { name: 'Taş Golem Karakuş', title: 'Obsidian Cavern Warden', hp: 780 },
  amiral_tayfun: { name: 'Amiral Tayfun', title: 'Tempest Fleet Commander', hp: 900 },
  bozkurt_komutan: { name: 'Bozkurt Komutan', title: 'Highland Storm Warlord', hp: 1020 },
  general_demirci: { name: 'General Demirci', title: 'Supreme Citadel Commander', hp: 1200 },
  kaptan_barbaros: { name: 'Kaptan Barbaros', title: 'Corsair Lord of İzmir', hp: 1360 },
  kale_sahmar: { name: 'Kale Şahmar', title: 'Stone Citadel Sentinel', hp: 1520 },
  buzul_pasa: { name: 'Buzul Paşa', title: 'Glacier Peak Sovereign', hp: 1720 },
  malik_al_qahira: { name: 'Malik Al-Qahira', title: 'Sultanate Citadel Commander', hp: 1180 },
  sphinx_khafra: { name: 'Sphinx Guardian Khafra', title: 'Colossus of the Great Sands', hp: 1420 },
  priest_imhotep: { name: 'High Priest Imhotep', title: 'Solar Obelisk Oracle', hp: 1620 },
  admiral_iskandar: { name: 'Admiral Iskandar', title: 'Sovereign of the Pharos Fleet', hp: 1840 },
  guardian_taharqa: { name: 'Guardian Taharqa', title: 'Sovereign of the Nile Cataracts', hp: 1960 },
  emir_sayf: { name: 'Emir Sayf Al-Sham', title: 'Blade Sovereign of Damascus', hp: 1920 },
  guardian_quds: { name: 'Guardian Salah Al-Qudsi', title: 'Sentinel of the Golden Ramparts', hp: 2050 },
  admiral_hiram: { name: 'Admiral Hiram of Byblos', title: 'Commander of the Cedar Armada', hp: 2150 },
  malik_petra: { name: 'Malik Malichus', title: 'Architect of the Tri-Region Seal', hp: 2250 },
  commander_zayd: { name: 'Commander Zaid', title: 'Supreme Envoy of the Crimson Syndicate', hp: 2650 },
  al_mansur_cordoba: { name: 'Al-Mansur of the Mezquita', title: 'Keeper of the Crimson Arches', hp: 2080 },
  admiral_yazid: { name: 'Admiral Yazid', title: 'Corsair Marshal of Torre del Oro', hp: 2200 },
  blacksmith_qasim: { name: 'Master Blacksmith Qasim', title: 'Grand Forgemaster of Toledo Steel', hp: 2350 },
  sultan_nasr: { name: 'Sultan Nasr', title: 'Sovereign of Alhambra Palace', hp: 4200 },
};

export function createWorld(
  mode: GameMode,
  cityId: CityId,
  save: SaveData,
  stats: ComputedPlayerStats,
  options?: {
    difficulty?: DifficultyMode;
    survivalDifficulty?: SurvivalDifficulty;
    extraStageId?: ExtraStageId;
    replay?: RunReplay;
  }
): WorldState {
  const difficulty: DifficultyMode = options?.difficulty ?? 'normal';
  const survivalDifficulty: SurvivalDifficulty = options?.survivalDifficulty ?? 'easy';
  const extraStage =
    mode === 'extra_stage'
      ? EXTRA_STAGES.find((s) => s.id === options?.extraStageId) ?? EXTRA_STAGES[0]
      : null;
  const effectiveCityId = extraStage ? extraStage.cityId : cityId;

  const isArena =
    mode === 'combo_challenge' ||
    mode === 'survival' ||
    mode === 'boss_rush' ||
    mode === 'sub_boss_rush' ||
    mode === 'score_challenge' ||
    mode === 'extra_stage';
  const arenaVariant =
    mode === 'survival' ? 'survival' : mode === 'extra_stage' ? 'extra' : 'standard';
  const blueprint = isArena ? buildArenaLevel(effectiveCityId, arenaVariant) : buildStoryLevel(effectiveCityId);
  const chapter = CITY_MAP[effectiveCityId];
  const replayLoadout = options?.replay?.loadout;
  const effectiveStats: ComputedPlayerStats = replayLoadout ? { ...replayLoadout.stats } : { ...stats };
  const effectiveMoves = replayLoadout ? { ...replayLoadout.moves } : { ...save.moves };
  const costume = replayLoadout
    ? COSTUMES.find((c) => c.id === replayLoadout.costumeId) ?? getEquippedCostume(save)
    : getEquippedCostume(save);
  const effectiveWeaponId = replayLoadout?.equippedWeapon ?? save.equippedWeapon ?? 'crescent_blade';
  const effectiveShieldId = replayLoadout?.equippedShield ?? save.equippedShield ?? 'none';
  const effectiveElixirStock = {
    vital_elixir: replayLoadout?.elixirStock?.vital_elixir ?? save.elixirStock?.vital_elixir ?? 0,
    fury_tonic: replayLoadout?.elixirStock?.fury_tonic ?? save.elixirStock?.fury_tonic ?? 0,
    iron_draught: replayLoadout?.elixirStock?.iron_draught ?? save.elixirStock?.iron_draught ?? 0,
  };
  const effectiveElixirId = replayLoadout?.equippedElixir ?? save.equippedElixir ?? 'vital_elixir';

  const seed =
    options?.replay?.seed ??
    (((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 1);

  const loadoutSnapshot: ReplayLoadoutSnapshot = {
    stats: { ...effectiveStats },
    moves: { ...effectiveMoves },
    costumeId: costume.id,
    equippedWeapon: effectiveWeaponId,
    equippedShield: effectiveShieldId,
    elixirStock: { ...effectiveElixirStock },
    equippedElixir: effectiveElixirId,
  };

  const platforms: PlatformRect[] = blueprint.platforms.map((p) => ({
    ...p,
    waypoints: p.waypoints ? p.waypoints.map((wp) => ({ ...wp })) : undefined,
    originX: p.x,
    originY: p.y,
    vx: 0,
    vy: 0,
    dx: 0,
    dy: 0,
    crumbleTimer: 0,
    respawnTimer: 0,
    fallState: 'idle',
    fallTimer: 0,
    fallVy: 0,
    pathIndex: 0,
    pathForward: true,
    mechProgress: p.activated ? 1 : 0,
    bounceAnim: 0,
  }));

  const dynamicObjects: DynamicObject[] = (blueprint.dynamicObjects ?? []).map((d: DynamicObjectSpawn) => ({
    id: d.id,
    kind: d.kind,
    x: d.x,
    y: d.y,
    w: d.w,
    h: d.h,
    originX: d.x,
    originY: d.y,
    vx: d.initialVx ?? 0,
    vy: 0,
    mass: d.mass ?? (d.kind === 'falling_weight' ? 3.2 : d.kind === 'push_crate' ? 1.4 : 1.0),
    friction: d.kind === 'rolling_barrel' ? 0.992 : 0.78,
    restitution: d.kind === 'rolling_barrel' ? 0.62 : 0.08,
    rotation: 0,
    angularVelocity: 0,
    onGround: false,
    hp: d.kind === 'rolling_barrel' ? 2 : 999,
    broken: false,
    linkedSwitchId: d.linkedSwitchId,
    triggered: false,
    patrolTriggerWidth: d.patrolTriggerWidth ?? 135,
    damage: d.damage ?? 28,
    scrapeTimer: 0,
    fallTimer: 0,
  }));

  const maxBladeAmmo = (effectiveMoves.crescentBlade ? 4 : 2) + effectiveStats.extraBladeAmmo;

  const world: WorldState = {
    mode,
    difficulty,
    survivalDifficulty,
    extraStage,
    extraRoundIndex: 0,
    extraRoundTimer: extraStage?.rounds[0]?.durationSec ?? 0,
    relicBeacon:
      extraStage && extraStage.rounds[0]?.objectiveType === 'protect_relic'
        ? { x: 650, y: 472, w: 60, h: 88, hp: 320, maxHp: 320, flashTimer: 0 }
        : null,
    intermissionBreak: null,
    nearbyMerchantTitle: null,
    equippedWeaponId: effectiveWeaponId,
    tempWeaponId: null,
    equippedShieldId: effectiveShieldId,
    elixirStock: effectiveElixirStock,
    equippedElixirId: effectiveElixirId,
    artifactsFoundRun: [],
    secretRoomsBrokenRun: 0,
    chapter,
    stats: effectiveStats,
    costume,
    moves: effectiveMoves,
    screenShakeEnabled: save.settings.screenShake,
    particleQuality: save.settings.particleQuality,
    isReplay: Boolean(options?.replay),
    seed,
    rngState: seed,
    tickCount: 0,
    loadoutSnapshot,
    recordedChunks: [],
    recordedEvents: [],
    playbackChunks: options?.replay?.chunks,
    playbackChunkIndex: 0,
    playbackChunkOffset: 0,
    playbackEvents: options?.replay?.events,
    playbackEventIndex: 0,
    replayPauseTimer: 0,
    replaySpeed: 1,

    width: blueprint.width,
    height: blueprint.height,
    cameraX: 0,
    cameraY: 0,
    cameraLookAheadX: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    hitstopTimer: 0,
    flashAlpha: 0,
    flashColor: '#FFFFFF',

    player: {
      x: blueprint.spawn.x,
      y: blueprint.spawn.y,
      w: 34,
      h: 60,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: effectiveStats.maxHp,
      maxHp: effectiveStats.maxHp,
      special: mode === 'boss_rush' ? 50 : 25,
      bladeAmmo: maxBladeAmmo,
      maxBladeAmmo,
      bladeRegenTimer: 0,
      onGround: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      dropThroughTimer: 0,
      jumpsUsed: 0,
      onLadder: false,
      ladderRegrabTimer: 0,
      wallSlideDir: 0,
      wallJumpLockTimer: 0,
      landingSquashTimer: 0,
      victoryPoseTimer: 0,
      surfaceMaterial: 'stone',
      stepSoundTimer: 0,
      ledgeGrabTimer: 0,
      ledgeTargetX: blueprint.spawn.x,
      ledgeTargetY: blueprint.spawn.y,
      pushingObjectId: null,
      ridingPlatformIdx: -1,
      scarfTrail: Array.from({ length: 5 }, (_, idx) => ({
        x: blueprint.spawn.x + 12 - idx * 6,
        y: blueprint.spawn.y + 18,
      })),
      invulnTimer: 0,
      hurtTimer: 0,
      slideTimer: 0,
      dodgeTimer: 0,
      dodgeCooldownTimer: 0,
      attackTimer: 0,
      attackDuration: 0,
      attackType: 'none',
      comboStep: 0,
      airComboStep: 0,
      airComboTimer: 0,
      comboWindowTimer: 0,
      queuedAttack: false,
      queuedHeavy: false,
      furyOverdriveTimer: 0,
      atkBuffTimer: 0,
      ironBuffTimer: 0,
      shieldCharge: 100,
      counterWindowTimer: 0,
      attackHitIds: new Set(),
      hitFlashTimer: 0,
      animTime: 0,
      dead: false,
      deathTimer: 0,
      deathDuration: 1.15,
      respawnX: blueprint.spawn.x,
      respawnY: blueprint.spawn.y,
    },

    afterImages: [],
    platforms,
    dynamicObjects,
    activatedSwitches: {},
    ladders: blueprint.ladders.map((l) => ({ ...l })),
    hazards: blueprint.hazards.map((h) => ({ ...h, originX: h.originX ?? h.x })),
    envZones: (blueprint.envZones || []).map((z) => ({ ...z })),
    envLightningTimers: (blueprint.envZones || []).map((_, idx) => 0.9 + (idx % 3) * 0.65),
    shrines: (blueprint.shrines || []).map((s) => ({ ...s })),
    props: blueprint.props.map((p) => ({ ...p })),
    checkpoints: blueprint.checkpoints.map((c) => ({ ...c })),
    enemies: [],
    projectiles: [],
    pickups: [],
    particles: [],
    floatingTexts: [],
    weather: [],
    triggers: (blueprint.triggers || []).map((t) => ({ ...t })),

    elapsedSec: 0,
    timeRemainingSec:
      mode === 'time_attack'
        ? chapter.parTimeSec + 30
        : mode === 'score_challenge'
        ? 120
        : mode === 'combo_challenge'
        ? 90
        : null,
    score: 0,
    coinsRun: 0,
    gemsRun: 0,
    kills: 0,
    damageTaken: 0,
    combo: 0,
    maxCombo: 0,
    comboTimer: 0,
    comboMaxDuration: mode === 'combo_challenge' ? 4.4 : 3.4,
    coinStreak: 0,
    coinStreakTimer: 0,
    chestsFoundIndices: [],

    wave: 1,
    waveSpawnTimer: 0.6,
    bossRushIndex: 0,
    bossRushCities: [...CITY_CHAPTERS],
    subBossArenaX: blueprint.subBossArenaX ?? 999999,
    subBossExitSealX: blueprint.subBossArenaX ? blueprint.subBossArenaX + 1180 : 999999,
    pendingSubBoss: !isArena && blueprint.subBossSpawn ? blueprint.subBossSpawn : null,
    subBossSpawned: false,
    subBossLockedArena: false,
    subBossDefeated: false,
    activeSubBossId: null,
    sealBreakAnimTimer: 0,
    sealBreakEffects: [],
    phase3HazardTimer: 2.2,
    finaleHazardTimer: 1.8,
    finaleDropTimer: 8.5,
    activeCutscene: null,
    cutsceneIndex: 0,
    subBossCutsceneSeen: false,
    bossCutsceneSeen: false,
    bossLockedArena: false,
    arenaMinX: 0,
    arenaMaxX: blueprint.width,
    goalX: blueprint.goalX,
    bossArenaX: blueprint.bossArenaX,

    bannerText:
      mode === 'extra_stage' && extraStage
        ? `${extraStage.title.toUpperCase()} · ${extraStage.rounds[0].title.toUpperCase()}`
        : mode === 'story'
        ? `${chapter.name.toUpperCase()}${difficulty === 'hard' ? ' [HARD]' : ''} · ${chapter.subtitle}`
        : mode === 'time_attack'
        ? `TIME ATTACK · ${chapter.name.toUpperCase()}`
        : mode === 'boss_rush'
        ? `BOSS RUSH · DEFEAT ALL ${CITY_CHAPTERS.length} GUARDIANS`
        : mode === 'sub_boss_rush'
        ? `LIEUTENANT GAUNTLET · DEFEAT ALL ${SUB_BOSS_ROSTER.length} SUB-BOSSES`
        : mode === 'survival'
        ? `SURVIVAL (${survivalDifficulty.toUpperCase()}) · WAVE 1`
        : mode === 'combo_challenge'
        ? 'COMBO CHALLENGE · KEEP THE STREAK!'
        : 'SCORE BLITZ · 120 SECONDS',
    bannerTimer: 2.8,
    bossIntroTimer: 0,
    activeBossId: null,

    finished: false,
    victory: false,
    nextEntityId: 1,
    physicsAccumulator: 0,
    pendingEdgeInput: {
      jumpPressed: false,
      attackPressed: false,
      heavyPressed: false,
      slidePressed: false,
      dodgePressed: false,
      specialPressed: false,
      bladePressed: false,
      elixirPressed: false,
      interactPressed: false,
    },
  };

  // Spawn story enemies (Act II Sub-Boss spawns dynamically upon entering subBossArenaX)
  if (!isArena) {
    for (const sp of blueprint.enemySpawns) {
      spawnEnemy(world, sp.kind, sp.x, sp.y, sp.patrolRange ?? 140, sp.bossId, sp.weakness);
    }
  } else if (mode === 'extra_stage') {
    spawnExtraRound(world, 0);
  } else if (mode === 'boss_rush') {
    const firstBoss = CITY_CHAPTERS[0];
    spawnEnemy(world, 'boss', 980, 490, 200, firstBoss.bossId);
    world.bossIntroTimer = 1.6;
  } else if (mode === 'sub_boss_rush') {
    const firstEntry = SUB_BOSS_ROSTER[0];
    world.chapter = CITY_MAP[firstEntry.cityId];
    const sub = spawnEnemy(world, 'miniboss', 960, 490, 200, undefined, firstEntry.spawn.weakness ?? 'heavy');
    sub.isSubBoss = true;
    sub.subBossVariant = firstEntry.spawn.variant;
    sub.name = firstEntry.spawn.name;
    sub.title = firstEntry.spawn.title;
    sub.hp = 350;
    sub.maxHp = 350;
    sub.shielded = isShieldedSubBossVariant(firstEntry.spawn.variant);
    sub.maxShieldArmor = 3;
    sub.shieldArmor = sub.shielded ? 3 : 0;
    sub.subPhase = 1;
    sub.aiState = 'intro';
    sub.aiTimer = 0.8;
    world.activeSubBossId = sub.id;
    world.bossIntroTimer = 1.6;
  } else {
    spawnArenaWave(world, 1);
  }

  // Init weather drops (seeded deterministically)
  for (let i = 0; i < 65; i++) {
    const weatherType = chapter.theme.weather;
    world.weather.push({
      x: nextWorldRandom(world) * 1400,
      y: nextWorldRandom(world) * 760,
      vx:
        weatherType === 'rain'
          ? -140
          : weatherType === 'snow'
          ? -30 + (nextWorldRandom(world) - 0.5) * 40
          : (nextWorldRandom(world) - 0.5) * 40,
      vy:
        weatherType === 'rain'
          ? 760
          : weatherType === 'embers'
          ? -45
          : weatherType === 'snow'
          ? 75 + nextWorldRandom(world) * 50
          : 35,
      len:
        weatherType === 'rain'
          ? 14 + nextWorldRandom(world) * 10
          : weatherType === 'snow'
          ? 2.5 + nextWorldRandom(world) * 2.5
          : 3 + nextWorldRandom(world) * 3,
      alpha: 0.25 + nextWorldRandom(world) * 0.45,
    });
  }

  return world;
}

function getArenaFloorY(world: WorldState, x: number): number {
  let floorY = world.mode === 'boss_rush' ? 560 : 535;
  let found = false;
  for (const plat of world.platforms) {
    if (plat.type === 'solid' && plat.h >= 80 && x + 16 >= plat.x && x - 16 <= plat.x + plat.w) {
      if (!found || plat.y < floorY) {
        floorY = plat.y;
        found = true;
      }
    }
  }
  return floorY;
}

export function spawnEnemy(
  world: WorldState,
  kind: EnemyKind,
  x: number,
  y: number,
  patrolRange = 140,
  bossId?: BossId,
  weakness: EnemyEntity['weakness'] = 'none'
): EnemyEntity {
  const id = world.nextEntityId++;
  const survStep =
    world.survivalDifficulty === 'hard'
      ? 0.18
      : world.survivalDifficulty === 'medium'
      ? 0.12
      : 0.08;
  const hardMult = world.difficulty === 'hard' ? 1.28 : 1;
  const difficultyScale =
    (1 + (world.chapter.order - 1) * 0.14 + (world.mode === 'survival' ? (world.wave - 1) * survStep : 0)) *
    hardMult;

  let w = 36;
  let h = 58;
  let hp = Math.round(52 * difficultyScale);
  let name = 'Brawler';
  let shielded = false;
  let maxShieldArmor = 0;
  let scoreValue = 120;
  let coinValue = 12;

  if (kind === 'fast') {
    w = 32;
    h = 54;
    hp = Math.round(40 * difficultyScale);
    name = 'Swift Skirmisher';
    scoreValue = 150;
    coinValue = 15;
    weakness = 'slide';
  } else if (kind === 'heavy') {
    w = 46;
    h = 68;
    hp = Math.round(115 * difficultyScale);
    name = 'Shielded Brute';
    shielded = true;
    maxShieldArmor = 2;
    scoreValue = 240;
    coinValue = 24;
    weakness = 'heavy';
  } else if (kind === 'ranged') {
    w = 34;
    h = 56;
    hp = Math.round(46 * difficultyScale);
    name = 'Marksman';
    scoreValue = 180;
    coinValue = 18;
    weakness = 'ranged';
  } else if (kind === 'flying') {
    w = 42;
    h = 34;
    hp = Math.round(42 * difficultyScale);
    name = 'Sky Raider';
    scoreValue = 200;
    coinValue = 18;
    weakness = 'aerial';
  } else if (kind === 'elite') {
    w = 42;
    h = 64;
    hp = Math.round(145 * difficultyScale);
    name = 'Crimson Elite';
    scoreValue = 360;
    coinValue = 35;
  } else if (kind === 'warden') {
    w = 50;
    h = 74;
    hp = Math.round(170 * difficultyScale);
    name = 'Citadel Warden';
    shielded = true;
    maxShieldArmor = 3;
    scoreValue = 390;
    coinValue = 38;
    weakness = weakness === 'none' ? 'heavy' : weakness;
  } else if (kind === 'bomber') {
    w = 38;
    h = 56;
    hp = Math.round(62 * difficultyScale);
    name = 'Sapper Bomber';
    scoreValue = 220;
    coinValue = 22;
    weakness = weakness === 'none' ? 'aerial' : weakness;
  } else if (kind === 'sniper') {
    w = 34;
    h = 58;
    hp = Math.round(54 * difficultyScale);
    name = 'Deadeye Sniper';
    scoreValue = 240;
    coinValue = 24;
    weakness = weakness === 'none' ? 'slide' : weakness;
  } else if (kind === 'miniboss') {
    w = 54;
    h = 76;
    hp = Math.round(290 * difficultyScale);
    name = 'Citadel Warden';
    shielded = true;
    maxShieldArmor = 3;
    scoreValue = 650;
    coinValue = 70;
    weakness = weakness === 'none' ? 'heavy' : weakness;
  } else if (kind === 'boss' && bossId) {
    const info = BOSS_NAMES[bossId];
    w = bossId === 'sultan_nasr' ? 76 : bossId === 'commander_zayd' ? 68 : 64;
    h = bossId === 'sultan_nasr' ? 98 : bossId === 'commander_zayd' ? 88 : 86;
    hp = Math.round(info.hp * (world.difficulty === 'hard' ? 1.24 : 1));
    name = info.name;
    scoreValue = 1800;
    coinValue = 160;
    if (
      bossId === 'tas_golem' ||
      bossId === 'kale_sahmar' ||
      bossId === 'sphinx_khafra' ||
      bossId === 'guardian_taharqa' ||
      bossId === 'guardian_quds' ||
      bossId === 'malik_petra' ||
      bossId === 'commander_zayd'
    ) {
      shielded = true;
      maxShieldArmor = 4;
    } else if (
      bossId === 'buzul_pasa' ||
      bossId === 'admiral_iskandar' ||
      bossId === 'general_demirci' ||
      bossId === 'priest_imhotep' ||
      bossId === 'emir_sayf' ||
      bossId === 'admiral_hiram'
    ) {
      maxShieldArmor = 3;
    } else {
      maxShieldArmor = 3;
    }
    if (weakness === 'none') {
      const bossWeaknesses: Record<BossId, EnemyEntity['weakness']> = {
        korsan_demir: 'heavy',
        tas_golem: 'heavy',
        amiral_tayfun: 'aerial',
        bozkurt_komutan: 'aerial',
        general_demirci: 'slide',
        kaptan_barbaros: 'ranged',
        kale_sahmar: 'heavy',
        buzul_pasa: 'aerial',
        malik_al_qahira: 'heavy',
        sphinx_khafra: 'heavy',
        priest_imhotep: 'aerial',
        admiral_iskandar: 'ranged',
        guardian_taharqa: 'heavy',
        emir_sayf: 'slide',
        guardian_quds: 'ranged',
        admiral_hiram: 'aerial',
        malik_petra: 'heavy',
        commander_zayd: 'slide',
        al_mansur_cordoba: 'slide',
        admiral_yazid: 'aerial',
        blacksmith_qasim: 'heavy',
        sultan_nasr: 'ranged',
      };
      weakness = bossWeaknesses[bossId] ?? 'none';
    }
  }

  let shieldRegenTimer: number | undefined;
  let shieldRegenDuration: number | undefined;
  let activeAbilityName: string | undefined;

  if (BossAbilitySystem.isLevantBoss(bossId)) {
    const setup = BossAbilitySystem.getInitialSetup(bossId);
    shielded = setup.shielded;
    maxShieldArmor = setup.maxShieldArmor;
    if (weakness === 'none') weakness = setup.weakness;
    activeAbilityName = setup.activeAbilityName;
    shieldRegenTimer = 0;
    shieldRegenDuration = BossAbilitySystem.getPhaseProfile(bossId, 1).shieldRegenDelay;
  }

  // Snap ground enemies/bosses cleanly onto supporting platform if overlapping
  const flyingBoss = kind === 'boss' && isFlyingBossId(bossId);
  const flyingProfile = flyingBoss && bossId ? FLYING_BOSS_PROFILES[bossId as FlyingBossId] : undefined;
  let spawnY = y;
  if (kind !== 'flying') {
    for (const plat of world.platforms) {
      if (x + w > plat.x + 2 && x < plat.x + plat.w - 2) {
        if (spawnY + h >= plat.y - 4 && spawnY <= plat.y + 40) {
          spawnY = plat.y - h;
          break;
        }
      }
    }
  }
  let flightHoverY: number | undefined;
  const startAirborneBoss = flyingBoss && flyingProfile && bossId !== 'commander_zayd';
  if (startAirborneBoss && flyingProfile) {
    const floorY = getArenaFloorY(world, x + w * 0.5);
    flightHoverY = Math.max(96, floorY - h - flyingProfile.baseHoverAlt);
    spawnY = flightHoverY;
    activeAbilityName = activeAbilityName ?? 'Aerial Sovereignty';
  } else if (bossId === 'commander_zayd') {
    const floorY = getArenaFloorY(world, x + w * 0.5);
    flightHoverY = Math.max(96, floorY - h - (flyingProfile?.baseHoverAlt ?? 160));
    activeAbilityName = activeAbilityName ?? 'Crimson Stance';
  } else if (bossId === 'sultan_nasr') {
    activeAbilityName = 'Royal Authority';
  }

  const enemyMass =
    kind === 'boss'
      ? bossId === 'sultan_nasr'
        ? 4.0
        : 3.1
      : kind === 'miniboss'
      ? 2.15
      : kind === 'warden'
      ? 1.75
      : kind === 'heavy' || kind === 'elite'
      ? 1.48
      : kind === 'fast' || kind === 'flying' || kind === 'sniper'
      ? 0.78
      : 1.0;

  const enemy: EnemyEntity = {
    id,
    kind,
    bossId,
    name,
    x,
    y: spawnY,
    w,
    h,
    vx: 0,
    vy: 0,
    facing: -1,
    hp,
    maxHp: hp,
    baseX: x,
    patrolRange,
    onGround: false,
    shielded,
    shieldArmor: shielded ? maxShieldArmor : 0,
    maxShieldArmor,
    guardBrokenTimer: 0,
    hurtTimer: 0,
    hitFlashTimer: 0,
    aiState: kind === 'boss' ? 'intro' : 'patrol',
    aiTimer: kind === 'boss' ? 1.4 : 0,
    aiCooldown: 0.4 + nextWorldRandom(world) * 0.5,
    deathTimer: 0,
    deathDuration: 0,
    attackVariant: 0,
    lastAttackVariant: -1,
    phase: 1,
    subPhase: 1,
    targetX: x,
    targetY: spawnY,
    animTime: nextWorldRandom(world) * 10,
    scoreValue,
    coinValue,
    weakness,
    shieldRegenTimer,
    shieldRegenDuration,
    activeAbilityName,
    hasHitPlayerThisSwing: false,
    mass: enemyMass,
    staggerTimer: 0,
    impactBounceCount: 0,
    isFlyingBoss: flyingBoss || undefined,
    flightState: flyingBoss ? (bossId === 'commander_zayd' ? 'grounded' : 'airborne') : undefined,
    flightTimer: flyingBoss ? 0 : undefined,
    flightHoverY,
    wingPoise: flyingProfile ? flyingProfile.maxWingPoise : undefined,
    maxWingPoise: flyingProfile ? flyingProfile.maxWingPoise : undefined,
    groundedTimer: flyingBoss ? 0 : undefined,
    flightTrailTimer: flyingBoss ? 0 : undefined,
    animState: bossId === 'commander_zayd' || bossId === 'sultan_nasr' ? 'idle' : undefined,
    landingSquashTimer: 0,
    phaseTransitionTimer: 0,
    defendTimer: 0,
    wasOnGround: bossId === 'commander_zayd' || bossId === 'sultan_nasr',
  };

  if (kind === 'boss') {
    world.activeBossId = id;
  }

  world.enemies.push(enemy);
  return enemy;
}

function spawnArenaWave(world: WorldState, wave: number) {
  const baseCount =
    world.survivalDifficulty === 'hard'
      ? Math.min(11, 4 + wave)
      : world.survivalDifficulty === 'medium'
      ? Math.min(10, 3 + wave)
      : Math.min(8, 2 + wave);
  const pool: EnemyKind[] =
    wave === 1
      ? ['melee', 'melee', 'fast']
      : wave === 2
      ? ['melee', 'fast', 'ranged', 'flying', 'bomber']
      : wave % 4 === 0
      ? ['miniboss', 'warden', 'bomber', 'sniper', 'flying']
      : ['melee', 'fast', 'heavy', 'ranged', 'flying', 'elite', 'warden', 'bomber', 'sniper'];

  const maxSpanX = world.width - 240;
  for (let i = 0; i < baseCount; i++) {
    const kind = pool[Math.floor(nextWorldRandom(world) * pool.length)];
    const side =
      i % 2 === 0
        ? 100 + nextWorldRandom(world) * 220
        : maxSpanX - nextWorldRandom(world) * 200;
    const y = kind === 'flying' ? 250 + nextWorldRandom(world) * 110 : 480;
    spawnEnemy(world, kind, side, y, 280);
  }

  // Survival Mode Special Bonus Treasure Courier every 3 waves
  if (world.mode === 'survival' && wave % 3 === 0) {
    const courier = spawnEnemy(world, 'fast', 140, 480, 420);
    courier.name = 'Golden Treasure Courier';
    courier.coinValue = 95;
    courier.scoreValue = 550;
    courier.hp = Math.round(courier.hp * 1.4);
    courier.maxHp = courier.hp;
  }
}

export function spawnExtraRound(world: WorldState, roundIndex: number) {
  const stage = world.extraStage;
  if (!stage) return;
  const roundDef = stage.rounds[roundIndex];
  if (!roundDef) return;
  world.extraRoundIndex = roundIndex;
  world.wave = roundDef.round;
  world.extraRoundTimer = roundDef.durationSec ?? 0;

  if (roundDef.objectiveType === 'protect_relic') {
    if (!world.relicBeacon) {
      world.relicBeacon = { x: 650, y: 472, w: 60, h: 88, hp: 320, maxHp: 320, flashTimer: 0 };
    } else {
      world.relicBeacon.hp = Math.min(world.relicBeacon.maxHp, world.relicBeacon.hp + 90);
    }
  } else {
    world.relicBeacon = null;
  }

  const subMeta = SUB_BOSS_ROSTER.find((s) => s.cityId === stage.cityId)?.spawn;
  let spawnCounter = 0;
  for (const wv of roundDef.enemyWaves) {
    for (let i = 0; i < wv.count; i++) {
      const side = spawnCounter % 2 === 0 ? 90 + (spawnCounter % 4) * 55 : world.width - 150 - (spawnCounter % 4) * 55;
      const y = wv.kind === 'flying' ? 255 + (spawnCounter % 3) * 40 : 480;
      const enemy = spawnEnemy(world, wv.kind, side, y, 280);
      if (wv.isSubBoss && subMeta) {
        enemy.isSubBoss = true;
        enemy.subBossVariant = subMeta.variant;
        enemy.name = subMeta.name;
        enemy.title = subMeta.title;
        enemy.weakness = subMeta.weakness ?? 'heavy';
        enemy.shielded = isShieldedSubBossVariant(subMeta.variant);
        enemy.maxShieldArmor = 3;
        enemy.shieldArmor = enemy.shielded ? 3 : 0;
        enemy.subPhase = 1;
        enemy.hp = Math.round(enemy.hp * 1.25);
        enemy.maxHp = enemy.hp;
      }
      spawnCounter++;
    }
  }
  world.bannerText = `${roundDef.title.toUpperCase()} · ${roundDef.objectiveLabel.toUpperCase()}`;
  world.bannerTimer = 2.6;
}

export function continueFromIntermission(world: WorldState) {
  if (!world.intermissionBreak) return;
  if (!world.isReplay) {
    world.recordedEvents.push({ tick: world.tickCount, type: 'intermission_continue' });
  }
  const wasMerchantOnly = world.intermissionBreak.isMerchantOnly;
  world.intermissionBreak = null;
  if (wasMerchantOnly) {
    sound.click();
    return;
  }
  if (world.mode === 'extra_stage') {
    spawnExtraRound(world, world.extraRoundIndex + 1);
  } else if (world.mode === 'survival') {
    world.wave++;
    world.waveSpawnTimer = 0.8;
    spawnArenaWave(world, world.wave);
    world.bannerText = `SURVIVAL WAVE ${world.wave}`;
    world.bannerTimer = 1.8;
  }
  sound.click();
}

export function purchaseInRunMerchantItem(
  world: WorldState,
  item: 'heal' | 'shield_recharge' | 'elixir_vital' | 'elixir_fury' | 'elixir_iron' | WeaponId,
  availableBankCoins: number
): { ok: boolean; cost: number; message: string; spendRunCoins: boolean } {
  const totalFunds = world.coinsRun + availableBankCoins;
  const tryPay = (cost: number) => {
    if (totalFunds < cost) return false;
    if (world.coinsRun >= cost) {
      world.coinsRun -= cost;
      return 'run' as const;
    }
    return 'bank' as const;
  };
  const recordPurchase = () => {
    if (!world.isReplay) {
      world.recordedEvents.push({
        tick: world.tickCount,
        type: 'merchant_buy',
        payload: item,
        bankCoinsAvailable: availableBankCoins,
      });
    }
  };

  if (item === 'heal') {
    const cost = 65;
    if (world.player.hp >= world.player.maxHp) return { ok: false, cost: 0, message: 'HP already full!', spendRunCoins: false };
    const mode = tryPay(cost);
    if (!mode) return { ok: false, cost: 0, message: 'Not enough Akçe!', spendRunCoins: false };
    world.player.hp = Math.min(world.player.maxHp, world.player.hp + 70);
    recordPurchase();
    sound.heal();
    return { ok: true, cost: mode === 'bank' ? cost : 0, message: '+70 HP Restored', spendRunCoins: mode === 'run' };
  }

  if (item === 'shield_recharge') {
    const cost = 55;
    const mode = tryPay(cost);
    if (!mode) return { ok: false, cost: 0, message: 'Not enough Akçe!', spendRunCoins: false };
    world.player.shieldCharge = 100;
    world.player.bladeAmmo = world.player.maxBladeAmmo;
    recordPurchase();
    sound.shrineBlessing();
    return { ok: true, cost: mode === 'bank' ? cost : 0, message: 'Shield & Blade Ammo Full', spendRunCoins: mode === 'run' };
  }

  if (item === 'elixir_vital' || item === 'elixir_fury' || item === 'elixir_iron') {
    const id: ElixirId = item === 'elixir_vital' ? 'vital_elixir' : item === 'elixir_fury' ? 'fury_tonic' : 'iron_draught';
    const def = ELIXIR_DEFS.find((e) => e.id === id)!;
    const mode = tryPay(def.fieldCostCoins);
    if (!mode) return { ok: false, cost: 0, message: 'Not enough Akçe!', spendRunCoins: false };
    world.elixirStock[id] = (world.elixirStock[id] ?? 0) + 1;
    world.equippedElixirId = id;
    recordPurchase();
    sound.chest();
    return { ok: true, cost: mode === 'bank' ? def.fieldCostCoins : 0, message: `+1 ${def.name}`, spendRunCoins: mode === 'run' };
  }

  const wDef = WEAPON_DEFS.find((w) => w.id === item);
  if (wDef) {
    const mode = tryPay(wDef.rentalCoins);
    if (!mode) return { ok: false, cost: 0, message: 'Not enough Akçe!', spendRunCoins: false };
    world.tempWeaponId = wDef.id;
    world.player.bladeAmmo = world.player.maxBladeAmmo;
    recordPurchase();
    sound.chest();
    return { ok: true, cost: mode === 'bank' ? wDef.rentalCoins : 0, message: `Equipped ${wDef.name} for run`, spendRunCoins: mode === 'run' };
  }
  return { ok: false, cost: 0, message: 'Unavailable item', spendRunCoins: false };
}

function addShake(world: WorldState, intensity: number, duration: number) {
  if (!world.screenShakeEnabled) return;
  world.shakeIntensity = Math.max(world.shakeIntensity, intensity);
  world.shakeTimer = Math.max(world.shakeTimer, duration);
}

function spawnParticles(
  world: WorldState,
  x: number,
  y: number,
  count: number,
  color: string,
  speed = 220,
  shape: 'circle' | 'spark' | 'ring' = 'circle',
  gravity = 500
) {
  const scaledCount = world.particleQuality === 'high' ? count : Math.max(2, Math.ceil(count * 0.55));
  if (world.particles.length > 140) {
    world.particles.splice(0, world.particles.length - 140);
  }
  for (let i = 0; i < scaledCount; i++) {
    const angle = nextWorldRandom(world) * Math.PI * 2;
    const mag = (0.35 + nextWorldRandom(world) * 0.75) * speed;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * mag,
      vy: Math.sin(angle) * mag - (shape === 'ring' ? 0 : 60),
      size: shape === 'ring' ? 14 : 3 + nextWorldRandom(world) * 4,
      color,
      alpha: 1,
      life: 0.28 + nextWorldRandom(world) * 0.25,
      maxLife: 0.5,
      gravity,
      shape,
      angle,
    });
  }
}

function triggerEnergySealBreak(
  world: WorldState,
  sealX: number,
  label: string,
  shakeIntensity = 11,
  shakeDuration = 0.36
) {
  if (sealX <= 0 || sealX >= world.width) return;
  const { beamCol, coreCol } = getCitySealColors(world.chapter.id);

  addShake(world, shakeIntensity, shakeDuration);
  world.hitstopTimer = Math.max(world.hitstopTimer, 0.045);
  world.flashAlpha = Math.max(world.flashAlpha, 0.32);
  world.flashColor = coreCol;
  sound.phaseShift();
  sound.hit(true);

  world.sealBreakAnimTimer = Math.max(world.sealBreakAnimTimer, 0.9);
  world.sealBreakEffects.push({
    x: sealX,
    timer: 0.9,
    maxTimer: 0.9,
    beamCol,
    coreCol,
    label,
  });

  const ys = [110, 195, 280, 365, 450, 520];
  for (const sy of ys) {
    spawnParticles(world, sealX, sy, 6, beamCol, 280, 'spark', 160);
    spawnParticles(world, sealX, sy, 4, coreCol, 230, 'circle', 240);
  }
  spawnParticles(world, sealX, 315, 1, coreCol, 34, 'ring', 0);
  spawnParticles(world, sealX, 490, 1, beamCol, 28, 'ring', 0);
  spawnParticles(world, sealX, 315, 8, '#FFFFFF', 320, 'spark', 90);
}

function addFloatingText(world: WorldState, x: number, y: number, text: string, color: string, size = 16) {
  if (world.floatingTexts.length > 40) {
    world.floatingTexts.splice(0, world.floatingTexts.length - 40);
  }
  world.floatingTexts.push({
    x,
    y,
    vy: -65,
    text,
    color,
    size,
    life: 0.85,
    maxLife: 0.85,
  });
}

function addComboHit(world: WorldState, amount = 1) {
  const prevRank = getComboRank(world.combo);
  world.combo += amount;
  if (world.combo > world.maxCombo) world.maxCombo = world.combo;
  world.comboTimer = world.comboMaxDuration;
  const nextRank = getComboRank(world.combo);
  if (nextRank && nextRank !== prevRank) {
    const rankColor =
      nextRank === 'ANATOLIAN LEGEND'
        ? '#F43F5E'
        : nextRank === 'UNSTOPPABLE'
        ? '#F59E0B'
        : nextRank === 'FIERCE'
        ? '#FACC15'
        : '#38BDF8';
    addFloatingText(world, world.player.x + world.player.w * 0.5, world.player.y - 26, `${nextRank}!`, rankColor, 17);
    spawnParticles(world, world.player.x + world.player.w * 0.5, world.player.y + 10, 8, rankColor, 200, 'spark');
    sound.counter();
  }
  if (world.mode === 'time_attack' && world.combo % 10 === 0 && world.timeRemainingSec !== null) {
    world.timeRemainingSec += 2;
    addFloatingText(world, world.player.x + 17, world.player.y - 30, '+2s SPEED!', '#38BDF8', 15);
  }
}

export function getComboRank(combo: number): string {
  if (combo >= 35) return 'ANATOLIAN LEGEND';
  if (combo >= 22) return 'UNSTOPPABLE';
  if (combo >= 12) return 'FIERCE';
  if (combo >= 5) return 'BLITZ';
  return '';
}

function rectOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function spawnTelegraph(
  world: WorldState,
  delaySec: number,
  tx: number,
  ty: number,
  tw: number,
  th: number,
  color: string,
  onExpireSpawn?: NonNullable<ProjectileEntity['onExpireSpawn']>
) {
  world.projectiles.push({
    id: world.nextEntityId++,
    owner: 'enemy',
    kind: 'telegraph',
    x: tx,
    y: ty,
    w: tw,
    h: th,
    vx: 0,
    vy: 0,
    damage: 0,
    life: delaySec,
    maxLife: delaySec,
    pierce: 1,
    hitIds: new Set(),
    rotation: 0,
    warningOnly: true,
    onExpireSpawn,
    color,
  });
}

function spawnOverdriveAuraWave(world: WorldState) {
  const p = world.player;
  const dmg = Math.round(world.stats.attackDmg * 1.15);
  world.projectiles.push({
    id: world.nextEntityId++,
    owner: 'player',
    kind: 'blade',
    x: p.x + (p.facing === 1 ? p.w : -20),
    y: p.y + p.h * 0.25,
    w: 24,
    h: 24,
    vx: p.facing * 760,
    vy: 0,
    damage: dmg,
    life: 0.72,
    maxLife: 0.72,
    pierce: 4,
    hitIds: new Set(),
    rotation: 0,
    color: '#FACC15',
  });
}

export function advanceCutscene(world: WorldState, skip = false) {
  if (!world.activeCutscene) return;
  if (!world.isReplay) {
    world.recordedEvents.push({ tick: world.tickCount, type: skip ? 'cutscene_skip' : 'cutscene_next' });
  }
  if (skip || world.cutsceneIndex + 1 >= world.activeCutscene.length) {
    world.activeCutscene = null;
    world.cutsceneIndex = 0;
    if (world.pendingVictoryAfterCutscene) {
      world.pendingVictoryAfterCutscene = false;
      world.finished = true;
      world.victory = true;
      sound.victory();
    }
  } else {
    world.cutsceneIndex++;
    const line = world.activeCutscene[world.cutsceneIndex];
    sound.dialogueBlip(line?.speaker === 'boss');
  }
}

function isPlatformActive(plat: PlatformRect): boolean {
  if (plat.type === 'crumble' && plat.respawnTimer && plat.respawnTimer > 0) return false;
  if (plat.type === 'falling' && plat.fallState === 'respawning') return false;
  return true;
}

function isSolidBarrierPlatform(plat: PlatformRect): boolean {
  if (!isPlatformActive(plat)) return false;
  if (plat.type === 'solid') return true;
  if (plat.type === 'mechanism' && plat.w <= 64 && plat.h >= 48) return true;
  return false;
}

function isOneWayLikePlatform(plat: PlatformRect): boolean {
  if (plat.type === 'mechanism') return !(plat.w <= 64 && plat.h >= 48);
  return (
    plat.type === 'oneway' ||
    plat.type === 'bouncy' ||
    plat.type === 'crumble' ||
    plat.type === 'moving' ||
    plat.type === 'path' ||
    plat.type === 'swing' ||
    plat.type === 'falling'
  );
}

function getPlatformSurfaceY(plat: PlatformRect, footX: number): number {
  if (plat.type !== 'slope') return plat.y;
  const rise = plat.slopeRise ?? plat.h;
  const t = Math.max(0, Math.min(1, (footX - plat.x) / Math.max(1, plat.w)));
  const bottomY = plat.y + plat.h;
  return plat.slopeDir === 'up_left' ? bottomY - rise + t * rise : bottomY - t * rise;
}

function getSlopeDirectionSign(plat: PlatformRect): number {
  if (plat.type !== 'slope') return 0;
  return plat.slopeDir === 'up_left' ? 1 : -1; // Downhill direction (+1 rolls right, -1 rolls left)
}

function resolveSurfaceMaterial(
  world: WorldState,
  plat: PlatformRect | null,
  x: number,
  yBottom: number,
  w = 30
): SurfaceMaterial {
  for (const z of world.envZones) {
    if (z.type === 'ice' && rectOverlap(x + 2, yBottom - 10, w - 4, 16, z.x, z.y, z.w, z.h)) return 'ice';
    if (z.type === 'quicksand' && rectOverlap(x + 2, yBottom - 10, w - 4, 16, z.x, z.y, z.w, z.h)) return 'sand';
  }
  if (plat?.surface) return plat.surface;
  if (plat) {
    if (plat.type === 'moving' || plat.type === 'mechanism' || plat.type === 'path' || plat.type === 'falling') {
      return 'metal';
    }
    if (plat.type === 'swing' || plat.type === 'oneway' || plat.type === 'bouncy') {
      return 'wood';
    }
  }
  const id = world.chapter.id;
  if (id === 'cairo' || id === 'giza' || id === 'luxor' || id === 'aswan' || id === 'petra') {
    return 'sand';
  }
  return 'stone';
}

function checkSolidOverlapAt(world: WorldState, x: number, y: number, w: number, h: number): boolean {
  for (const plat of world.platforms) {
    if (!isSolidBarrierPlatform(plat)) continue;
    if (rectOverlap(x, y, w, h, plat.x, plat.y, plat.w, plat.h)) return true;
  }
  for (const prop of world.props) {
    if (prop.broken || prop.kind !== 'breakable_wall') continue;
    if (rectOverlap(x, y, w, h, prop.x, prop.y, prop.w, prop.h)) return true;
  }
  return false;
}

export function setReplaySpeed(world: WorldState, speed: 1 | 2 | 4) {
  if (!world.isReplay) return;
  world.replaySpeed = speed;
}

export function stepWorld(world: WorldState, input: InputState, rawDt: number) {
  if (world.finished) return;
  const baseDt = Math.min(0.05, Math.max(0.0005, rawDt));
  const speedMult = world.isReplay ? world.replaySpeed : 1;
  const dt = baseDt * speedMult;

  // Buffer edge inputs for live play so presses between fixed 60Hz ticks are never dropped
  const pe = world.pendingEdgeInput;
  if (!world.isReplay) {
    if (input.jumpPressed) pe.jumpPressed = true;
    if (input.attackPressed) pe.attackPressed = true;
    if (input.heavyPressed) pe.heavyPressed = true;
    if (input.slidePressed) pe.slidePressed = true;
    if (input.dodgePressed) pe.dodgePressed = true;
    if (input.specialPressed) pe.specialPressed = true;
    if (input.bladePressed) pe.bladePressed = true;
    if (input.elixirPressed) pe.elixirPressed = true;
    if (input.interactPressed) pe.interactPressed = true;
  }

  if (world.activeCutscene || world.intermissionBreak) {
    world.physicsAccumulator = 0;
    updateParticlesAndText(world, dt * 0.25);
    updateWeather(world, dt * 0.4);
    if (world.isReplay) {
      const events = world.playbackEvents ?? [];
      while (world.playbackEventIndex < events.length) {
        const ev = events[world.playbackEventIndex];
        if (ev.tick > world.tickCount) break;
        if (ev.type === 'merchant_buy' && ev.payload) {
          purchaseInRunMerchantItem(
            world,
            ev.payload as 'heal' | 'shield_recharge' | 'elixir_vital' | 'elixir_fury' | 'elixir_iron' | WeaponId,
            ev.bankCoinsAvailable ?? 0
          );
          world.playbackEventIndex++;
          continue;
        }
        break;
      }
      world.replayPauseTimer += dt;
      const nextEv = events[world.playbackEventIndex];
      if (nextEv && nextEv.tick <= world.tickCount && world.replayPauseTimer >= 0.45) {
        world.playbackEventIndex++;
        world.replayPauseTimer = 0;
        if (nextEv.type === 'cutscene_skip') advanceCutscene(world, true);
        else if (nextEv.type === 'cutscene_next') advanceCutscene(world, false);
        else if (nextEv.type === 'intermission_continue') continueFromIntermission(world);
      } else if (world.replayPauseTimer >= 1.45) {
        world.replayPauseTimer = 0;
        if (world.activeCutscene) advanceCutscene(world, true);
        else if (world.intermissionBreak) continueFromIntermission(world);
      }
    }
    return;
  }

  // Hitstop freeze for heavy melee punch feel
  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - dt);
    updateParticlesAndText(world, dt * 0.35);
    return;
  }

  // Fixed 60Hz Physics Accumulator with Spiral-of-Death Substep Cap
  world.physicsAccumulator += dt;
  let substeps = 0;
  const maxSubsteps = MAX_SUBSTEPS * speedMult;
  while (world.physicsAccumulator + 1e-6 >= FIXED_PHYSICS_DT && substeps < maxSubsteps) {
    let tickInput: InputState;
    if (world.isReplay && world.playbackChunks) {
      let mask = 0;
      if (world.playbackChunkIndex < world.playbackChunks.length) {
        const chunk = world.playbackChunks[world.playbackChunkIndex];
        mask = chunk[0];
        world.playbackChunkOffset++;
        if (world.playbackChunkOffset >= chunk[1]) {
          world.playbackChunkIndex++;
          world.playbackChunkOffset = 0;
        }
      }
      tickInput = decodeInputMask(mask);
    } else {
      tickInput = {
        left: input.left,
        right: input.right,
        up: input.up,
        down: input.down,
        jumpHeld: input.jumpHeld,
        jumpPressed: pe.jumpPressed,
        attackPressed: pe.attackPressed,
        heavyPressed: pe.heavyPressed,
        slidePressed: pe.slidePressed,
        dodgePressed: pe.dodgePressed,
        specialPressed: pe.specialPressed,
        bladePressed: pe.bladePressed,
        elixirPressed: pe.elixirPressed,
        interactPressed: pe.interactPressed,
      };
      pe.jumpPressed = false;
      pe.attackPressed = false;
      pe.heavyPressed = false;
      pe.slidePressed = false;
      pe.dodgePressed = false;
      pe.specialPressed = false;
      pe.bladePressed = false;
      pe.elixirPressed = false;
      pe.interactPressed = false;

      const mask = encodeInputMask(tickInput);
      const chunks = world.recordedChunks;
      if (chunks.length > 0 && chunks[chunks.length - 1][0] === mask) {
        chunks[chunks.length - 1][1] += 1;
      } else {
        chunks.push([mask, 1]);
      }
    }

    world.tickCount++;
    stepPhysicsTick(world, tickInput, FIXED_PHYSICS_DT);
    world.physicsAccumulator = Math.max(0, world.physicsAccumulator - FIXED_PHYSICS_DT);
    substeps++;
    if (world.finished || world.activeCutscene || world.intermissionBreak) break;
  }
  if (substeps === maxSubsteps && world.physicsAccumulator > FIXED_PHYSICS_DT) {
    world.physicsAccumulator = 0;
  }

  updateWeather(world, dt);
  updateCamera(world, baseDt);
}

function stepPhysicsTick(world: WorldState, input: InputState, dt: number) {
  world.elapsedSec += dt;

  // Countdown modes (pause countdown during player or boss death transition)
  const bossDying = world.enemies.some((e) => e.kind === 'boss' && e.aiState === 'death');
  if (world.timeRemainingSec !== null && !world.player.dead && !bossDying) {
    world.timeRemainingSec -= dt;
    if (world.timeRemainingSec <= 0) {
      world.timeRemainingSec = 0;
      world.finished = true;
      world.victory = world.mode === 'combo_challenge' || world.mode === 'score_challenge';
      if (world.victory) sound.victory();
      else sound.defeat();
      return;
    }
  }

  if (world.relicBeacon && world.relicBeacon.flashTimer > 0) {
    world.relicBeacon.flashTimer = Math.max(0, world.relicBeacon.flashTimer - dt);
  }
  if (world.bannerTimer > 0) {
    world.bannerTimer -= dt;
    if (world.bannerTimer <= 0) world.bannerText = null;
  }
  if (world.bossIntroTimer > 0) {
    world.bossIntroTimer -= dt;
  }
  if (world.sealBreakAnimTimer > 0) {
    world.sealBreakAnimTimer = Math.max(0, world.sealBreakAnimTimer - dt);
  }
  for (let i = world.sealBreakEffects.length - 1; i >= 0; i--) {
    world.sealBreakEffects[i].timer -= dt;
    if (world.sealBreakEffects[i].timer <= 0) {
      world.sealBreakEffects.splice(i, 1);
    }
  }
  if (world.flashAlpha > 0) {
    world.flashAlpha = Math.max(0, world.flashAlpha - dt * 3.2);
  }
  if (world.shakeTimer > 0) {
    world.shakeTimer -= dt;
    if (world.shakeTimer <= 0) world.shakeIntensity = 0;
  }
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  if (world.coinStreakTimer > 0) {
    world.coinStreakTimer -= dt;
    if (world.coinStreakTimer <= 0) world.coinStreak = 0;
  }

  updatePlatforms(world, dt);
  updatePlayer(world, input, dt);
  updateDynamicObjects(world, dt);
  updateEnvZonesAndShrines(world, input, dt);
  updateTriggersAndBossLock(world);
  updateEnemies(world, dt);
  updateProjectiles(world, dt);
  updatePickups(world, dt);
  updateParticlesAndText(world, dt);

  // Extra Stage 3-round progression & intermission breaks
  if (world.mode === 'extra_stage' && world.extraStage && !world.player.dead) {
    const curRound = world.extraStage.rounds[world.extraRoundIndex];
    if (curRound) {
      let roundCleared = false;
      if (curRound.objectiveType === 'timed_survive') {
        if (world.extraRoundTimer > 0) {
          world.extraRoundTimer = Math.max(0, world.extraRoundTimer - dt);
        }
        if (world.extraRoundTimer <= 0 || world.enemies.length === 0) {
          world.enemies = [];
          roundCleared = true;
        }
      } else if (world.enemies.length === 0) {
        roundCleared = true;
      }

      if (roundCleared) {
        const nextRound = world.extraStage.rounds[world.extraRoundIndex + 1];
        if (!nextRound) {
          world.finished = true;
          world.victory = true;
          sound.victory();
        } else {
          world.intermissionBreak = {
            active: true,
            title: `${curRound.title} Cleared!`,
            nextRoundPreview: `${nextRound.title}: ${nextRound.objectiveLabel}`,
            waveOrRound: nextRound.round,
            isMerchantOnly: false,
          };
          sound.shrineBlessing();
        }
      }
    }
  }

  // Arena wave progression
  if (world.mode === 'survival' || world.mode === 'combo_challenge' || world.mode === 'score_challenge') {
    if (world.enemies.length === 0) {
      world.waveSpawnTimer -= dt;
      if (world.waveSpawnTimer <= 0) {
        if (world.mode === 'survival' && world.wave % 3 === 0) {
          world.waveSpawnTimer = 1.0;
          world.intermissionBreak = {
            active: true,
            title: `Wave ${world.wave} Complete · Merchant Break`,
            nextRoundPreview: `Wave ${world.wave + 1} Incoming (${world.survivalDifficulty.toUpperCase()}) · Restock elixirs or rent regional weapons!`,
            waveOrRound: world.wave + 1,
            isMerchantOnly: false,
          };
          sound.shrineBlessing();
          return;
        }
        world.wave++;
        world.waveSpawnTimer = 1.0;
        spawnArenaWave(world, world.wave);
        world.bannerText = `WAVE ${world.wave}`;
        world.bannerTimer = 1.6;
        if (world.wave % 2 === 0 && world.difficulty !== 'hard') {
          world.pickups.push({
            id: world.nextEntityId++,
            kind: 'heal',
            x: 640,
            y: 260,
            vx: 0,
            vy: -80,
            value: 30,
            life: 20,
            bobOffset: 0,
          });
        }
      }
    }
  }
}

function updatePlatforms(world: WorldState, dt: number) {
  for (const p of world.platforms) {
    const prevX = p.x;
    const prevY = p.y;
    p.dx = 0;
    p.dy = 0;

    if (p.bounceAnim && p.bounceAnim > 0) {
      p.bounceAnim = Math.max(0, p.bounceAnim - dt * 4);
    }

    if (p.type === 'moving' && p.originX !== undefined && p.originY !== undefined) {
      const spd = p.moveSpeed ?? 1.5;
      const range = p.moveRange ?? 100;
      const offset = Math.sin(world.elapsedSec * spd) * range;
      if (p.moveAxis === 'x') {
        p.x = p.originX + range * 0.5 + offset * 0.5;
      } else {
        p.y = p.originY + offset * 0.5;
      }
    } else if (p.type === 'path' && p.waypoints && p.waypoints.length >= 2) {
      const pts = p.waypoints;
      const curIdx = p.pathIndex ?? 0;
      const forward = p.pathForward ?? true;
      const nextIdx = forward ? curIdx + 1 : curIdx - 1;
      const target = pts[Math.max(0, Math.min(pts.length - 1, nextIdx))];
      const spd = p.moveSpeed ?? 110;
      const remX = target.x - p.x;
      const remY = target.y - p.y;
      const dist = Math.hypot(remX, remY);
      if (dist <= spd * dt + 0.5) {
        p.x = target.x;
        p.y = target.y;
        if (nextIdx >= pts.length - 1) {
          p.pathIndex = pts.length - 1;
          p.pathForward = false;
        } else if (nextIdx <= 0) {
          p.pathIndex = 0;
          p.pathForward = true;
        } else {
          p.pathIndex = nextIdx;
        }
      } else if (dist > 0) {
        p.x += (remX / dist) * spd * dt;
        p.y += (remY / dist) * spd * dt;
      }
    } else if (p.type === 'swing') {
      const px = p.pivotX ?? (p.originX ?? p.x) + p.w * 0.5;
      const py = p.pivotY ?? (p.originY ?? p.y) - (p.swingLength ?? 130);
      const len = p.swingLength ?? 130;
      const amp = p.swingAmplitude ?? 0.62;
      const spd = p.swingSpeed ?? 1.85;
      const phase = p.swingPhase ?? 0;
      const angle = Math.sin(world.elapsedSec * spd + phase) * amp;
      p.x = px + Math.sin(angle) * len - p.w * 0.5;
      p.y = py + Math.cos(angle) * len;
    } else if (p.type === 'falling') {
      if (p.fallState === 'shaking') {
        p.fallTimer = (p.fallTimer ?? 0) - dt;
        if ((p.fallTimer ?? 0) <= 0) {
          p.fallState = 'falling';
          p.fallVy = 45;
          spawnParticles(world, p.x + p.w * 0.5, p.y + p.h, 8, '#94A3B8', 130);
        }
      } else if (p.fallState === 'falling') {
        p.fallVy = Math.min(820, (p.fallVy ?? 0) + GRAVITY * 0.88 * dt);
        p.y += p.fallVy * dt;
        if (p.y > (p.originY ?? 400) + 270 || p.y > world.height + 40) {
          p.fallState = 'respawning';
          p.respawnTimer = 2.6;
        }
      } else if (p.fallState === 'respawning') {
        p.respawnTimer = Math.max(0, (p.respawnTimer ?? 0) - dt);
        if ((p.respawnTimer ?? 0) <= 0) {
          p.x = p.originX ?? p.x;
          p.y = p.originY ?? p.y;
          p.fallState = 'idle';
          p.fallTimer = 0;
          p.fallVy = 0;
        }
      }
    } else if (p.type === 'mechanism' && p.originX !== undefined && p.originY !== undefined) {
      const isTriggered = Boolean(p.activated || (p.switchId && world.activatedSwitches[p.switchId]));
      p.activated = isTriggered;
      const goalT = isTriggered ? 1 : 0;
      const curT = p.mechProgress ?? 0;
      const nextT =
        curT < goalT
          ? Math.min(1, curT + dt * 1.65)
          : curT > goalT
          ? Math.max(0, curT - dt * 1.65)
          : curT;
      p.mechProgress = nextT;
      const ease = nextT * nextT * (3 - 2 * nextT);
      const tx = p.targetX ?? p.originX;
      const ty = p.targetY ?? p.originY - 120;
      p.x = p.originX + (tx - p.originX) * ease;
      p.y = p.originY + (ty - p.originY) * ease;
    } else if (p.type === 'crumble') {
      if (p.respawnTimer && p.respawnTimer > 0) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          p.respawnTimer = 0;
          p.crumbleTimer = 0;
        }
      } else if (p.crumbleTimer && p.crumbleTimer > 0) {
        p.crumbleTimer -= dt;
        if (p.crumbleTimer <= 0) {
          p.crumbleTimer = 0;
          p.respawnTimer = 2.8;
          spawnParticles(world, p.x + p.w * 0.5, p.y + 10, 12, '#A8A29E', 180);
        }
      }
    }

    p.dx = p.x - prevX;
    p.dy = p.y - prevY;
    p.vx = dt > 0 ? p.dx / dt : 0;
    p.vy = dt > 0 ? p.dy / dt : 0;
  }

  // Oscillate sweeping laser hazards
  for (const haz of world.hazards) {
    if (haz.type === 'sweep_laser' && haz.originX !== undefined) {
      const range = haz.sweepRange ?? 90;
      const speed = haz.sweepSpeed ?? 2.0;
      haz.x = haz.originX + Math.sin(world.elapsedSec * speed) * range;
    }
  }
}

function updateDynamicObjects(world: WorldState, dt: number) {
  if (!world.dynamicObjects.length) return;
  const p = world.player;

  // 1. Evaluate Pressure Plates first so mechanism gates react immediately
  for (const obj of world.dynamicObjects) {
    if (obj.broken || obj.kind !== 'pressure_plate') continue;
    const playerPressing =
      !p.dead &&
      p.x + p.w > obj.x + 2 &&
      p.x < obj.x + obj.w - 2 &&
      Math.abs(p.y + p.h - (obj.y + obj.h)) <= 18;
    const cratePressing = world.dynamicObjects.some(
      (other) =>
        other.id !== obj.id &&
        !other.broken &&
        (other.kind === 'push_crate' || other.kind === 'falling_weight') &&
        other.x + other.w > obj.x + 2 &&
        other.x < obj.x + obj.w - 2 &&
        Math.abs(other.y + other.h - (obj.y + obj.h)) <= 16
    );
    const activeNow = playerPressing || cratePressing;
    if (activeNow && !obj.triggered) {
      obj.triggered = true;
      if (obj.linkedSwitchId && !world.activatedSwitches[obj.linkedSwitchId]) {
        world.activatedSwitches[obj.linkedSwitchId] = true;
        sound.mechanismActivate();
        addShake(world, 4, 0.14);
        spawnParticles(world, obj.x + obj.w * 0.5, obj.y, 12, '#38BDF8', 180, 'spark');
        addFloatingText(world, obj.x + obj.w * 0.5, obj.y - 22, 'MECHANISM ACTIVATED!', '#38BDF8', 15);
      }
    } else if (!cratePressing && !playerPressing && obj.triggered) {
      // Visually raise plate slightly when nothing stands on it, while keeping unlocked gate open
      obj.triggered = false;
    }
  }

  // 2. Simulate push_crate, rolling_barrel, falling_weight
  for (const obj of world.dynamicObjects) {
    if (obj.broken || obj.kind === 'pressure_plate') continue;

    if (obj.scrapeTimer > 0) obj.scrapeTimer = Math.max(0, obj.scrapeTimer - dt);

    if (obj.kind === 'falling_weight') {
      if (!obj.triggered) {
        const nearPlayer =
          !p.dead &&
          Math.abs(p.x + p.w * 0.5 - (obj.x + obj.w * 0.5)) <= (obj.patrolTriggerWidth ?? 135) &&
          p.y >= obj.y - 20;
        const switchActive = Boolean(obj.linkedSwitchId && world.activatedSwitches[obj.linkedSwitchId]);
        if (nearPlayer || switchActive) {
          obj.triggered = true;
          obj.fallTimer = 0.24;
          sound.bossWarn();
        }
        continue;
      }
      if (obj.fallTimer > 0) {
        obj.fallTimer -= dt;
        continue;
      }
      const wasOnGround = obj.onGround;
      const preFallVy = obj.vy;
      obj.vy = Math.min(MAX_FALL_SPEED, obj.vy + GRAVITY * 1.18 * dt);
      const prevBottom = obj.y + obj.h;
      obj.y += obj.vy * dt;
      obj.onGround = false;

      // Crush enemies beneath falling weight
      if (!wasOnGround && obj.vy > 180) {
        for (const e of world.enemies) {
          if (e.aiState === 'death' || e.aiState === 'intro' || e.aiState === 'dropin') continue;
          if (rectOverlap(obj.x, obj.y, obj.w, obj.h, e.x, e.y, e.w, e.h)) {
            damageEnemy(world, e, obj.damage, Math.sign(e.x - obj.x || 1) * 180, -220, true, 'heavy');
          }
        }
        if (
          !p.dead &&
          p.invulnTimer <= 0 &&
          rectOverlap(obj.x + 3, obj.y + obj.h * 0.4, obj.w - 6, obj.h * 0.6, p.x, p.y, p.w, p.h)
        ) {
          damagePlayer(world, 18, (p.x < obj.x ? -1 : 1) * 200, -240, false);
        }
      }

      for (const plat of world.platforms) {
        if (!isPlatformActive(plat)) continue;
        if (obj.x + obj.w > plat.x + 2 && obj.x < plat.x + plat.w - 2) {
          const surfaceY = getPlatformSurfaceY(plat, obj.x + obj.w * 0.5);
          if (obj.vy >= 0 && prevBottom <= surfaceY + 18 && obj.y + obj.h >= surfaceY) {
            obj.y = surfaceY - obj.h;
            if (!wasOnGround && preFallVy > 220) {
              sound.barrelImpact();
              addShake(world, 6, 0.16);
              spawnParticles(world, obj.x + obj.w * 0.5, surfaceY, 12, '#94A3B8', 200);
            }
            obj.vy = 0;
            obj.onGround = true;
          }
        }
      }
      continue;
    }

    // Carry moving platform delta if resting on one
    let onSlopePlat: PlatformRect | null = null;
    if (obj.onGround) {
      for (const plat of world.platforms) {
        if (!isPlatformActive(plat)) continue;
        if (obj.x + obj.w > plat.x + 2 && obj.x < plat.x + plat.w - 2) {
          const sy = getPlatformSurfaceY(plat, obj.x + obj.w * 0.5);
          if (Math.abs(obj.y + obj.h - sy) <= 8) {
            if (plat.dx) obj.x += plat.dx;
            if (plat.dy) obj.y += plat.dy;
            if (plat.type === 'slope') onSlopePlat = plat;
            break;
          }
        }
      }
    }

    // Slope rolling acceleration & friction
    if (obj.kind === 'rolling_barrel') {
      if (onSlopePlat) {
        if (obj.triggered || Math.abs(obj.vx) > 6 || (!p.dead && Math.abs(p.x - obj.x) < 420)) {
          obj.triggered = true;
          obj.vx += getSlopeDirectionSign(onSlopePlat) * 380 * dt;
        }
      }
      const damp = obj.onGround ? Math.pow(obj.friction, dt * 60) : 0.996;
      obj.vx *= damp;
      if (Math.abs(obj.vx) < 6 && !onSlopePlat) obj.vx = 0;
      const radius = Math.max(8, obj.w * 0.5);
      obj.angularVelocity = obj.vx / radius;
      obj.rotation += obj.angularVelocity * dt;
    } else {
      // Pushable crate damping (high ground friction so crate stops cleanly when released)
      const crateDamp = obj.onGround ? Math.pow(0.72, dt * 60) : 0.95;
      obj.vx *= crateDamp;
      if (Math.abs(obj.vx) < 8) obj.vx = 0;
    }

    obj.vy = Math.min(MAX_FALL_SPEED, obj.vy + GRAVITY * dt);

    // Sub-stepped X displacement (anti-tunneling)
    const stepsX = Math.max(1, Math.min(4, Math.ceil((Math.abs(obj.vx) * dt) / 12)));
    const subDtX = dt / stepsX;
    for (let s = 0; s < stepsX; s++) {
      obj.x += obj.vx * subDtX;
      if (obj.x < 8) {
        obj.x = 8;
        obj.vx = obj.kind === 'rolling_barrel' ? Math.abs(obj.vx) * obj.restitution : 0;
      } else if (obj.x + obj.w > world.width - 8) {
        obj.x = world.width - 8 - obj.w;
        obj.vx = obj.kind === 'rolling_barrel' ? -Math.abs(obj.vx) * obj.restitution : 0;
      }
      for (const plat of world.platforms) {
        if (!isSolidBarrierPlatform(plat)) continue;
        if (rectOverlap(obj.x, obj.y + 3, obj.w, Math.max(6, obj.h - 6), plat.x, plat.y, plat.w, plat.h)) {
          if (obj.vx > 0) obj.x = plat.x - obj.w;
          else if (obj.vx < 0) obj.x = plat.x + plat.w;
          if (obj.kind === 'rolling_barrel') {
            if (Math.abs(obj.vx) > 360) {
              obj.broken = true;
              sound.barrelImpact();
              spawnParticles(world, obj.x + obj.w * 0.5, obj.y + obj.h * 0.5, 14, '#D97706', 230);
            } else {
              obj.vx = -obj.vx * obj.restitution;
              sound.crateScrape();
            }
          } else {
            obj.vx = 0;
          }
        }
      }
      for (const prop of world.props) {
        if (prop.broken || prop.kind !== 'breakable_wall') continue;
        if (rectOverlap(obj.x, obj.y + 3, obj.w, Math.max(6, obj.h - 6), prop.x, prop.y, prop.w, prop.h)) {
          if (obj.kind === 'rolling_barrel' && Math.abs(obj.vx) >= 240) {
            breakProp(world, prop);
            obj.vx *= 0.65;
          } else {
            if (obj.vx > 0) obj.x = prop.x - obj.w;
            else if (obj.vx < 0) obj.x = prop.x + prop.w;
            obj.vx = obj.kind === 'rolling_barrel' ? -obj.vx * obj.restitution : 0;
          }
        }
      }
    }

    if (obj.broken) continue;

    // Crate-to-crate separation with stage-bound & solid-wall re-clamping
    const clampDynBounds = (d: DynamicObject) => {
      d.x = Math.max(8, Math.min(world.width - 8 - d.w, d.x));
      for (const plat of world.platforms) {
        if (!isSolidBarrierPlatform(plat)) continue;
        if (rectOverlap(d.x, d.y + 3, d.w, Math.max(6, d.h - 6), plat.x, plat.y, plat.w, plat.h)) {
          if (d.x + d.w * 0.5 < plat.x + plat.w * 0.5) d.x = plat.x - d.w;
          else d.x = plat.x + plat.w;
          d.vx = 0;
        }
      }
      for (const prop of world.props) {
        if (prop.broken || prop.kind !== 'breakable_wall') continue;
        if (rectOverlap(d.x, d.y + 3, d.w, Math.max(6, d.h - 6), prop.x, prop.y, prop.w, prop.h)) {
          if (d.x + d.w * 0.5 < prop.x + prop.w * 0.5) d.x = prop.x - d.w;
          else d.x = prop.x + prop.w;
          d.vx = 0;
        }
      }
    };

    for (const other of world.dynamicObjects) {
      if (other.id <= obj.id || other.broken || other.kind === 'pressure_plate') continue;
      if (rectOverlap(obj.x, obj.y + 2, obj.w, obj.h - 4, other.x, other.y + 2, other.w, other.h - 4)) {
        const cxA = obj.x + obj.w * 0.5;
        const cxB = other.x + other.w * 0.5;
        const overlapX = (obj.w + other.w) * 0.5 - Math.abs(cxA - cxB);
        if (overlapX > 0) {
          const dir = cxA <= cxB ? -1 : 1;
          obj.x += dir * overlapX * 0.5;
          other.x -= dir * overlapX * 0.5;
          obj.vx = 0;
          other.vx = 0;
          clampDynBounds(obj);
          clampDynBounds(other);
        }
      }
    }

    // Vertical Y integration & platform/slope landing
    const prevBottom = obj.y + obj.h;
    const wasOnGround = obj.onGround;
    const preVy = obj.vy;
    obj.y += obj.vy * dt;
    obj.onGround = false;

    for (const plat of world.platforms) {
      if (!isPlatformActive(plat)) continue;
      if (obj.x + obj.w > plat.x + 2 && obj.x < plat.x + plat.w - 2) {
        const surfaceY = getPlatformSurfaceY(plat, obj.x + obj.w * 0.5);
        const snapTol = plat.type === 'slope' ? 18 : 16;
        if (obj.vy >= 0 && prevBottom <= surfaceY + snapTol && obj.y + obj.h >= surfaceY) {
          obj.y = surfaceY - obj.h;
          if (!wasOnGround && preVy > 220) {
            sound.land(preVy > 480, plat.surface ?? 'wood');
            spawnParticles(world, obj.x + obj.w * 0.5, surfaceY, 6, '#CBD5E1', 110);
          }
          if (obj.kind === 'rolling_barrel' && preVy > 180) {
            obj.vy = -preVy * 0.25;
          } else {
            obj.vy = 0;
            obj.onGround = true;
          }
        }
      }
    }

    // Dynamic object vs Enemies (Rolling barrel smash / Falling crate crush)
    if (obj.kind === 'rolling_barrel' && Math.abs(obj.vx) > 95) {
      for (const e of world.enemies) {
        if (e.aiState === 'death' || e.aiState === 'intro' || e.aiState === 'dropin') continue;
        if (rectOverlap(obj.x, obj.y, obj.w, obj.h, e.x, e.y, e.w, e.h)) {
          const hitDmg = Math.round(obj.damage + Math.abs(obj.vx) * 0.05);
          damageEnemy(world, e, hitDmg, Math.sign(obj.vx) * 280, -230, true, 'heavy');
          sound.barrelImpact();
          if (e.kind === 'boss' || e.kind === 'miniboss') {
            obj.broken = true;
            spawnParticles(world, obj.x + obj.w * 0.5, obj.y + obj.h * 0.5, 16, '#F59E0B', 250, 'spark');
            break;
          } else {
            obj.vx = -obj.vx * 0.45;
          }
        }
      }
    } else if (obj.kind === 'push_crate' && obj.vy > 240) {
      for (const e of world.enemies) {
        if (e.aiState === 'death' || e.aiState === 'intro' || e.aiState === 'dropin') continue;
        if (rectOverlap(obj.x, obj.y, obj.w, obj.h, e.x, e.y, e.w, e.h)) {
          damageEnemy(world, e, 28, Math.sign(e.x - obj.x || 1) * 160, -200, true, 'heavy');
        }
      }
    }

    // Reset if dropped out of bounds
    if (obj.y > world.height + 80) {
      obj.x = obj.originX;
      obj.y = obj.originY;
      obj.vx = 0;
      obj.vy = 0;
    }
  }
}

function updatePlayer(world: WorldState, input: InputState, dt: number) {
  const p = world.player;
  if (p.hp > p.maxHp) p.hp = p.maxHp;
  p.animTime += dt;
  const arenaLocked = world.bossLockedArena || world.subBossLockedArena;

  // Player Death State Transition
  if (p.dead) {
    p.deathTimer = Math.max(0, p.deathTimer - dt);
    if (p.hitFlashTimer > 0) p.hitFlashTimer -= dt;
    for (let i = world.afterImages.length - 1; i >= 0; i--) {
      world.afterImages[i].alpha -= dt * 3.8;
      if (world.afterImages[i].alpha <= 0) world.afterImages.splice(i, 1);
    }

    const decel = p.onGround ? 1500 : 120;
    if (Math.abs(p.vx) <= decel * dt) p.vx = 0;
    else p.vx -= Math.sign(p.vx) * decel * dt;
    p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * dt);

    p.x += p.vx * dt;
    const minX = arenaLocked ? world.arenaMinX : 0;
    let maxX = (arenaLocked ? world.arenaMaxX : world.width) - p.w;
    if (
      (world.mode === 'story' || world.mode === 'time_attack') &&
      !world.subBossDefeated &&
      (world.pendingSubBoss !== null || world.activeSubBossId !== null)
    ) {
      maxX = Math.min(maxX, world.subBossExitSealX - p.w);
    }
    p.x = Math.max(minX, Math.min(maxX, p.x));

    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    p.onGround = false;
    for (const plat of world.platforms) {
      if (!isPlatformActive(plat)) continue;
      if (p.x + p.w > plat.x + 2 && p.x < plat.x + plat.w - 2) {
        const surfaceY = getPlatformSurfaceY(plat, p.x + p.w * 0.5);
        const solidSnap = isSolidBarrierPlatform(plat) && p.vy >= 0 && p.y + p.h >= surfaceY && p.y + p.h <= surfaceY + 26;
        const topCross = p.vy >= 0 && prevBottom <= surfaceY + 18 && p.y + p.h >= surfaceY;
        if (solidSnap || topCross) {
          p.y = surfaceY - p.h;
          p.vy = 0;
          p.onGround = true;
        }
      }
    }

    if (p.deathTimer <= 0 && !world.finished) {
      world.finished = true;
      world.victory = false;
      sound.defeat();
    }
    return;
  }

  // Blade regeneration
  if (p.bladeAmmo < p.maxBladeAmmo) {
    p.bladeRegenTimer += dt;
    if (p.bladeRegenTimer >= 2.1 / world.stats.bladeRegenMult) {
      p.bladeRegenTimer = 0;
      p.bladeAmmo++;
    }
  }

  if (p.invulnTimer > 0) p.invulnTimer -= dt;
  if (p.hurtTimer > 0) p.hurtTimer -= dt;
  if (p.hitFlashTimer > 0) p.hitFlashTimer -= dt;
  if (p.dodgeCooldownTimer > 0) p.dodgeCooldownTimer -= dt;
  if (p.counterWindowTimer > 0) p.counterWindowTimer -= dt;
  if (p.ladderRegrabTimer > 0) p.ladderRegrabTimer = Math.max(0, p.ladderRegrabTimer - dt);
  if (p.wallJumpLockTimer > 0) p.wallJumpLockTimer = Math.max(0, p.wallJumpLockTimer - dt);
  if (p.landingSquashTimer > 0) p.landingSquashTimer = Math.max(0, p.landingSquashTimer - dt);
  if (p.victoryPoseTimer > 0) p.victoryPoseTimer = Math.max(0, p.victoryPoseTimer - dt);
  if (p.atkBuffTimer > 0) p.atkBuffTimer = Math.max(0, p.atkBuffTimer - dt);
  if (p.ironBuffTimer > 0) p.ironBuffTimer = Math.max(0, p.ironBuffTimer - dt);
  if (p.shieldCharge < 100) p.shieldCharge = Math.min(100, p.shieldCharge + dt * 12);

  // Use Equipped Elixir (H key or Elixir touch button)
  if (input.elixirPressed && !p.dead) {
    const order: ElixirId[] = [world.equippedElixirId, 'vital_elixir', 'fury_tonic', 'iron_draught'];
    const usable = order.find((eid) => (world.elixirStock[eid] ?? 0) > 0);
    if (usable) {
      world.elixirStock[usable] = Math.max(0, (world.elixirStock[usable] ?? 0) - 1);
      world.equippedElixirId = usable;
      if (usable === 'vital_elixir') {
        p.hp = Math.min(p.maxHp, p.hp + 65);
        p.hurtTimer = 0;
        sound.heal();
        spawnParticles(world, p.x + p.w * 0.5, p.y + p.h * 0.5, 16, '#10B981', 240, 'spark');
        addFloatingText(world, p.x + p.w * 0.5, p.y - 16, '+65 HP · VITAL ELIXIR!', '#10B981', 16);
      } else if (usable === 'fury_tonic') {
        p.atkBuffTimer = Math.max(p.atkBuffTimer, 10);
        p.special = Math.min(100, p.special + 50);
        sound.shrineBlessing();
        spawnParticles(world, p.x + p.w * 0.5, p.y + p.h * 0.5, 18, '#F59E0B', 260, 'spark');
        addFloatingText(world, p.x + p.w * 0.5, p.y - 16, '+45% ATK & +50 FURY!', '#F59E0B', 16);
      } else {
        p.ironBuffTimer = Math.max(p.ironBuffTimer, 12);
        p.shieldCharge = 100;
        sound.shieldCrack();
        spawnParticles(world, p.x + p.w * 0.5, p.y + p.h * 0.5, 18, '#38BDF8', 240, 'spark');
        addFloatingText(world, p.x + p.w * 0.5, p.y - 16, 'IRON DRAUGHT · 50% ARMOR!', '#38BDF8', 16);
      }
    } else {
      sound.guardClang();
      addFloatingText(world, p.x + p.w * 0.5, p.y - 16, 'NO ELIXIRS IN POUCH', '#94A3B8', 14);
    }
  }

  if (p.furyOverdriveTimer > 0) {
    p.furyOverdriveTimer -= dt;
    if (Math.floor(p.furyOverdriveTimer * 22) % 3 === 0) {
      if (world.afterImages.length > 24) world.afterImages.shift();
      world.afterImages.push({
        x: p.x,
        y: p.y,
        w: p.w,
        h: p.h,
        facing: p.facing,
        alpha: 0.42,
        color: '#F59E0B',
      });
    }
  }

  if (p.comboWindowTimer > 0) {
    p.comboWindowTimer -= dt;
    if (p.comboWindowTimer <= 0) p.comboStep = 0;
  }
  if (p.airComboTimer > 0) {
    p.airComboTimer -= dt;
    if (p.airComboTimer <= 0) p.airComboStep = 0;
  }

  // Update afterimages
  for (let i = world.afterImages.length - 1; i >= 0; i--) {
    world.afterImages[i].alpha -= dt * 3.8;
    if (world.afterImages[i].alpha <= 0) world.afterImages.splice(i, 1);
  }

  // Timers for jump buffering, drop-through & coyote
  if (p.dropThroughTimer > 0) p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
  if (input.jumpPressed) p.jumpBufferTimer = 0.13;
  else if (p.jumpBufferTimer > 0) p.jumpBufferTimer -= dt;

  if (p.onGround) {
    p.coyoteTimer = 0.11;
    p.jumpsUsed = 0;
    p.airComboStep = 0;
  } else if (p.coyoteTimer > 0) {
    p.coyoteTimer -= dt;
  }

  // Check ladder overlap
  const nearLadder = world.ladders.find((l) =>
    rectOverlap(p.x + 4, p.y, p.w - 8, p.h, l.x, l.y, l.w, l.h)
  );
  if (nearLadder && p.ladderRegrabTimer <= 0 && (input.up || input.down) && p.slideTimer <= 0 && p.dodgeTimer <= 0) {
    p.onLadder = true;
    p.vx = 0;
    p.vy = 0;
    p.jumpsUsed = 0;
  }
  if (!nearLadder) {
    p.onLadder = false;
  }

  // Dodge Roll (with Perfect Shadow Evade Counter detection!)
  if (input.dodgePressed && p.dodgeCooldownTimer <= 0 && p.dodgeTimer <= 0) {
    p.dodgeTimer = 0.24;
    p.dodgeCooldownTimer = world.stats.dodgeCooldown;
    p.invulnTimer = Math.max(p.invulnTimer, 0.3);
    p.attackTimer = 0;
    p.attackType = 'none';
    p.slideTimer = 0;
    p.queuedAttack = false;
    p.queuedHeavy = false;
    p.onLadder = false;
    const dir = input.left ? -1 : input.right ? 1 : p.facing;
    p.facing = dir;
    p.vx = dir * (world.stats.moveSpeed * 1.98);
    p.vy = Math.min(p.vy, 0);

    // Check Perfect Evade Counter trigger
    const px = p.x + p.w * 0.5;
    const py = p.y + p.h * 0.5;
    const nearAttackingEnemy = world.enemies.some(
      (e) =>
        e.aiState !== 'death' &&
        (e.aiState === 'windup' || e.aiState === 'attack') &&
        Math.hypot(e.x + e.w * 0.5 - px, e.y + e.h * 0.5 - py) < 175
    );
    const nearProjectile = world.projectiles.some(
      (pr) =>
        pr.owner === 'enemy' &&
        !pr.warningOnly &&
        Math.hypot(pr.x + pr.w * 0.5 - px, pr.y + pr.h * 0.5 - py) < 130
    );

    if (nearAttackingEnemy || nearProjectile) {
      p.counterWindowTimer = 1.9 + world.stats.counterWindowBonus;
      p.special = Math.min(100, p.special + 15);
      sound.counter();
      spawnParticles(world, px, py, 12, '#38BDF8', 260, 'spark', 120);
      addFloatingText(world, px, p.y - 16, 'SHADOW EVADE! +15 FURY', '#38BDF8', 15);
    } else {
      sound.dash();
      spawnParticles(world, px, p.y + p.h * 0.7, 8, world.costume.accentGlow, 170);
    }
  }

  // Slide (ground burst — never overrides active ladder climbing)
  if (input.slidePressed && p.onGround && !p.onLadder && p.slideTimer <= 0 && p.dodgeTimer <= 0) {
    p.slideTimer = 0.34;
    p.attackTimer = 0;
    p.attackType = 'none';
    p.queuedAttack = false;
    p.queuedHeavy = false;
    const dir = input.left ? -1 : input.right ? 1 : p.facing;
    p.facing = dir;
    p.vx = dir * (world.stats.moveSpeed * 1.78);
    p.attackHitIds.clear();
    sound.slide();
    spawnParticles(world, p.x + p.w * 0.5, p.y + p.h, 6, '#CBD5E1', 120);
  }

  // Special Fury Activation + Overdrive State
  if (input.specialPressed && p.special >= 100 && p.hurtTimer <= 0) {
    p.special = 0;
    p.invulnTimer = Math.max(p.invulnTimer, 0.75);
    p.furyOverdriveTimer = 6.5;
    p.attackTimer = 0.44;
    p.attackDuration = 0.44;
    p.attackType = 'special';
    p.attackHitIds.clear();
    p.hp = Math.min(p.maxHp, p.hp + 18);
    p.vx = p.facing * 140;
    p.vy = -120;
    world.hitstopTimer = 0.06;
    world.flashAlpha = 0.42;
    world.flashColor = '#F59E0B';
    addShake(world, 10, 0.25);
    sound.special();
    spawnParticles(world, p.x + p.w * 0.5, p.y + p.h * 0.5, 24, '#F59E0B', 420, 'spark', 150);
    addFloatingText(world, p.x + p.w * 0.5, p.y - 18, 'ANATOLIAN FURY OVERDRIVE!', '#FACC15', 19);
  }

  // Regional Throwing Weapon
  if (input.bladePressed && p.bladeAmmo > 0 && p.dodgeTimer <= 0 && p.hurtTimer <= 0) {
    if (input.left && !input.right) p.facing = -1;
    else if (input.right && !input.left) p.facing = 1;
    p.bladeAmmo--;
    p.bladeRegenTimer = 0;
    sound.bladeThrow();
    const isUpgraded = world.moves.crescentBlade;
    const activeWeaponId = world.tempWeaponId ?? world.equippedWeaponId ?? 'crescent_blade';
    const wDef = WEAPON_DEFS.find((w) => w.id === activeWeaponId) ?? WEAPON_DEFS[0];
    const buffMult = p.atkBuffTimer > 0 ? 1.45 : 1;
    const dmg = Math.round(
      world.stats.attackDmg *
        buffMult *
        wDef.damageMult *
        (isUpgraded ? 1.15 : 0.85) *
        world.stats.bladeDmgMult
    );
    const vySpread = wDef.count >= 2 ? [-52, 52] : [0];
    let aimSlope = input.up ? -0.56 : 0;
    const pCx = p.x + p.w * 0.5;
    const pCy = p.y + p.h * 0.35;
    const airBoss = world.enemies.find(
      (en) =>
        en.kind === 'boss' &&
        en.isFlyingBoss &&
        en.aiState !== 'death' &&
        en.aiState !== 'intro' &&
        en.y + en.h * 0.5 < p.y + 12 &&
        (en.x + en.w * 0.5 - pCx) * p.facing > -40 &&
        Math.abs(en.x + en.w * 0.5 - pCx) < 760
    );
    if (airBoss) {
      const dxAim = Math.max(60, Math.abs(airBoss.x + airBoss.w * 0.5 - pCx));
      const dyAim = airBoss.y + airBoss.h * 0.45 - pCy;
      aimSlope = Math.max(-1.25, Math.min(0.12, dyAim / dxAim));
    }
    const aimAngle = Math.atan(aimSlope);
    const launchVx = p.facing * wDef.speed * Math.cos(aimAngle);
    const launchBaseVy = wDef.speed * Math.sin(aimAngle);

    for (const vyVal of vySpread) {
      world.projectiles.push({
        id: world.nextEntityId++,
        owner: 'player',
        kind: 'blade',
        weaponId: wDef.id,
        x: p.x + (p.facing === 1 ? p.w : -20),
        y: p.y + p.h * 0.35,
        w: wDef.id === 'cedar_glaive' ? 30 : wDef.id === 'solar_spear' ? 28 : 22,
        h: wDef.id === 'cedar_glaive' ? 28 : wDef.id === 'solar_spear' ? 12 : 22,
        vx: launchVx,
        vy: launchBaseVy + vyVal * 0.75,
        damage: dmg,
        life: wDef.boomerang ? 1.35 : 1.1,
        maxLife: wDef.boomerang ? 1.35 : 1.1,
        pierce: wDef.pierce + (isUpgraded ? 1 : 0),
        hitIds: new Set(),
        rotation: 0,
        boomerangReturn: Boolean(wDef.boomerang),
        returnTimer: wDef.boomerang ? 0.44 : undefined,
        color: wDef.color,
      });
    }
  }

  // Slide-to-Launcher Uppercut Cancel
  if ((input.attackPressed || input.heavyPressed) && p.slideTimer > 0 && p.dodgeTimer <= 0 && p.hurtTimer <= 0) {
    p.slideTimer = 0;
    p.attackHitIds.clear();
    p.attackType = 'launcher';
    const spdScale = p.furyOverdriveTimer > 0 ? 0.78 : 1;
    p.attackDuration = 0.28 * spdScale;
    p.attackTimer = p.attackDuration;
    p.vy = -440;
    p.vx = p.facing * 200;
    p.onGround = false;
    p.jumpsUsed = Math.max(1, p.jumpsUsed);
    sound.swing(4);
    spawnParticles(world, p.x + p.w * 0.5, p.y + p.h, 8, '#38BDF8', 180, 'spark');
  } else if ((input.attackPressed || input.heavyPressed) && p.dodgeTimer <= 0 && p.hurtTimer <= 0) {
    // Combat Attack Input & Buffering
    const canQueueFrom =
      p.attackType === 'light' ||
      p.attackType === 'air1' ||
      p.attackType === 'air2' ||
      p.attackType === 'launcher';

    if (p.attackTimer > 0.05 && canQueueFrom) {
      if (input.heavyPressed) p.queuedHeavy = true;
      else p.queuedAttack = true;
    } else if (p.attackTimer <= 0.05) {
      triggerPlayerAttack(world, input);
    }
  }

  // Execute queued combo step cleanly
  if (p.attackTimer <= 0 && (p.queuedAttack || p.queuedHeavy)) {
    const useHeavy = p.queuedHeavy;
    p.queuedAttack = false;
    p.queuedHeavy = false;
    triggerPlayerAttack(world, {
      ...input,
      attackPressed: !useHeavy,
      heavyPressed: useHeavy,
    });
  }

  // Snappy Ledge Mantle Interpolation
  if (p.ledgeGrabTimer > 0) {
    p.ledgeGrabTimer = Math.max(0, p.ledgeGrabTimer - dt);
    const t = Math.min(1, dt * 20);
    p.x += (p.ledgeTargetX - p.x) * t;
    p.y += (p.ledgeTargetY - p.y) * t;
    p.vx = 0;
    p.vy = 0;
    if (p.ledgeGrabTimer <= 0) {
      p.x = p.ledgeTargetX;
      p.y = p.ledgeTargetY;
      p.onGround = true;
      p.jumpsUsed = 0;
      p.coyoteTimer = 0.12;
      p.landingSquashTimer = 0.08;
    }
    return;
  }

  // Carry platform velocity delta when riding a moving/path/swinging platform (bounded safely)
  const carryMinX = arenaLocked ? world.arenaMinX : 0;
  let carryMaxX = (arenaLocked ? world.arenaMaxX : world.width) - p.w;
  if (
    (world.mode === 'story' || world.mode === 'time_attack') &&
    !world.subBossDefeated &&
    (world.pendingSubBoss !== null || world.activeSubBossId !== null)
  ) {
    carryMaxX = Math.min(carryMaxX, world.subBossExitSealX - p.w);
  }
  if (p.onGround && p.ridingPlatformIdx >= 0) {
    const ridePlat = world.platforms[p.ridingPlatformIdx];
    if (ridePlat && isPlatformActive(ridePlat)) {
      if (ridePlat.dx) {
        p.x = Math.max(carryMinX, Math.min(carryMaxX, p.x + ridePlat.dx));
        const carryColY = p.slideTimer > 0 ? p.y + p.h - 32 : p.y + 4;
        const carryColH = p.slideTimer > 0 ? 28 : p.h - 8;
        for (const plat of world.platforms) {
          if (!isSolidBarrierPlatform(plat)) continue;
          if (rectOverlap(p.x, carryColY, p.w, carryColH, plat.x, plat.y, plat.w, plat.h)) {
            if (ridePlat.dx > 0) p.x = plat.x - p.w;
            else p.x = plat.x + plat.w;
          }
        }
        for (const prop of world.props) {
          if (prop.broken || prop.kind !== 'breakable_wall') continue;
          if (rectOverlap(p.x, carryColY, p.w, carryColH, prop.x, prop.y, prop.w, prop.h)) {
            if (ridePlat.dx > 0) p.x = prop.x - p.w;
            else p.x = prop.x + prop.w;
          }
        }
      }
      if (ridePlat.dy) {
        p.y += ridePlat.dy;
        if (ridePlat.dy < 0) {
          for (const plat of world.platforms) {
            if (!isSolidBarrierPlatform(plat)) continue;
            if (rectOverlap(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
              p.y = plat.y + plat.h;
            }
          }
        }
      }
    }
  }

  // Active state velocities
  if (p.dodgeTimer > 0) {
    p.dodgeTimer -= dt;
    if (Math.floor(p.dodgeTimer * 40) % 2 === 0) {
      if (world.afterImages.length > 24) world.afterImages.shift();
      world.afterImages.push({
        x: p.x,
        y: p.y,
        w: p.w,
        h: p.h,
        facing: p.facing,
        alpha: 0.55,
        color: p.counterWindowTimer > 0 ? '#38BDF8' : world.costume.accentGlow,
      });
    }
  } else if (p.slideTimer > 0) {
    p.slideTimer -= dt;
    p.vx *= Math.pow(0.955, dt * 60);
    p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * 1.1 * dt);
    const blockedAbove = world.platforms.some(
      (plat) =>
        isSolidBarrierPlatform(plat) &&
        rectOverlap(p.x + 2, p.y + 4, p.w - 4, p.h - 36, plat.x, plat.y, plat.w, plat.h)
    );
    if (p.slideTimer <= 0.08 && blockedAbove) {
      const crawlDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (crawlDir !== 0) {
        p.facing = crawlDir as 1 | -1;
        p.vx = crawlDir * Math.max(120, world.stats.moveSpeed * 0.55);
      } else {
        p.vx *= Math.pow(0.8, dt * 60);
        if (Math.abs(p.vx) < 10) p.vx = 0;
      }
      p.slideTimer = 0.06;
    }
    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0 && !blockedAbove) {
      p.slideTimer = 0;
      p.vy = -world.stats.jumpForce;
      p.onGround = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.jumpsUsed = 1;
      sound.jump(false);
      spawnParticles(world, p.x + p.w * 0.5, p.y + p.h, 6, '#CBD5E1', 120);
    } else if (Math.abs(p.vx) >= 75) {
      const atkMult = p.atkBuffTimer > 0 ? 1.25 : 1;
      const slideDmg = Math.round(world.stats.attackDmg * atkMult * (world.moves.whirlwindKick ? 1.15 : 0.68));
      checkMeleeHitbox(
        world,
        p.x - 6,
        p.y + p.h - 36,
        p.w + 18,
        36,
        slideDmg,
        p.facing * 240,
        -260,
        world.moves.whirlwindKick,
        'slide'
      );
    }
  } else if (p.onLadder) {
    p.vx = 0;
    p.vy = 0;
    if (input.up) p.vy = -225;
    else if (input.down) p.vy = 225;
    if (input.left) p.x -= 120 * dt;
    if (input.right) p.x += 120 * dt;
    if (p.jumpBufferTimer > 0) {
      p.onLadder = false;
      p.ladderRegrabTimer = 0.24;
      p.vy = -world.stats.jumpForce;
      p.jumpBufferTimer = 0;
      p.jumpsUsed = 1;
      sound.jump(false);
    }
  } else {
    const surface = p.surfaceMaterial;
    const onIce =
      surface === 'ice' ||
      (p.onGround &&
        world.envZones.some(
          (z) => z.type === 'ice' && rectOverlap(p.x + 2, p.y + p.h - 10, p.w - 4, 16, z.x, z.y, z.w, z.h)
        ));
    const inQuicksand =
      p.onGround &&
      world.envZones.some(
        (z) => z.type === 'quicksand' && rectOverlap(p.x + 2, p.y + p.h - 10, p.w - 4, 16, z.x, z.y, z.w, z.h)
      );
    const overdriveMoveMult =
      (p.furyOverdriveTimer > 0 ? 1.18 : 1) *
      (onIce ? 1.12 : inQuicksand ? 0.58 : surface === 'sand' ? 0.92 : 1) *
      (p.pushingObjectId !== null ? 0.64 : 1);
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const maxSpd =
      p.attackTimer > 0 && p.onGround
        ? world.stats.moveSpeed * 0.48 * overdriveMoveMult
        : world.stats.moveSpeed * overdriveMoveMult;

    if (p.hurtTimer > 0) {
      p.vx *= Math.max(0, 1 - dt * 4);
    } else if (moveDir !== 0) {
      if (p.wallJumpLockTimer > 0 && moveDir !== p.facing) {
        // Preserve brief outward wall-jump arc before steering back into the wall
      } else {
        if (p.attackTimer <= 0) p.facing = moveDir as 1 | -1;
        const reversing = p.vx !== 0 && Math.sign(p.vx) !== moveDir;
        const turnMult = reversing ? (p.onGround ? 2.25 : 1.5) : 1;
        const baseAccel = p.onGround
          ? onIce
            ? 1250
            : inQuicksand
            ? 1550
            : surface === 'sand'
            ? 2350
            : 2950
          : 2250;
        p.vx += moveDir * baseAccel * turnMult * dt;
        if (Math.abs(p.vx) > maxSpd) {
          // Light momentum decay instead of harsh snap when landing above maxSpd
          const overshoot = Math.abs(p.vx) - maxSpd;
          const capDecay = Math.min(overshoot, (p.onGround ? 2200 : 1200) * dt);
          p.vx = Math.sign(p.vx) * (Math.abs(p.vx) - capDecay);
        }
      }
      if (p.onGround && p.pushingObjectId === null && p.attackTimer <= 0 && Math.abs(p.vx) > 130) {
        p.stepSoundTimer -= dt;
        if (p.stepSoundTimer <= 0) {
          p.stepSoundTimer = onIce ? 0.28 : 0.24;
          sound.footstep(onIce ? 'ice' : surface);
        }
      }
      if (onIce && nextWorldRandom(world) < 0.25) {
        spawnParticles(world, p.x + p.w * 0.5, p.y + p.h, 1, '#BAE6FD', 60, 'circle', 120);
      } else if ((inQuicksand || surface === 'sand') && p.onGround && nextWorldRandom(world) < 0.2) {
        spawnParticles(world, p.x + p.w * 0.5, p.y + p.h, 1, '#F59E0B', 70, 'circle', 240);
      }
    } else {
      const decel = p.onGround
        ? onIce
          ? 360
          : inQuicksand
          ? 3100
          : surface === 'metal'
          ? 2550
          : surface === 'wood'
          ? 2650
          : 2800
        : 960;
      if (Math.abs(p.vx) <= decel * dt) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * decel * dt;
      p.stepSoundTimer = 0.04;
    }

    // Jump, One-Way Drop-Through, Wall-Jump & Double Jump
    if (p.jumpBufferTimer > 0) {
      const standingSolid = world.platforms.some(
        (plat) =>
          !isOneWayLikePlatform(plat) &&
          isPlatformActive(plat) &&
          p.x + p.w > plat.x + 2 &&
          p.x < plat.x + plat.w - 2 &&
          Math.abs(p.y + p.h - getPlatformSurfaceY(plat, p.x + p.w * 0.5)) <= 7
      );
      const standingOneway = world.platforms.some(
        (plat) =>
          plat.type === 'oneway' &&
          p.x + p.w > plat.x + 2 &&
          p.x < plat.x + plat.w - 2 &&
          Math.abs(p.y + p.h - plat.y) <= 7
      );
      if (input.down && standingOneway && !standingSolid && !p.onLadder) {
        p.dropThroughTimer = 0.22;
        p.y += 6;
        p.vy = Math.max(p.vy, 165);
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
      } else if (p.coyoteTimer > 0) {
        p.vy = -world.stats.jumpForce;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.jumpsUsed = 1;
        sound.jump(false);
        spawnParticles(world, p.x + p.w * 0.5, p.y + p.h, 6, '#CBD5E1', 120);
      } else if (p.wallSlideDir !== 0) {
        const kickDir = -p.wallSlideDir as 1 | -1;
        p.vx = kickDir * (world.stats.moveSpeed * 1.18);
        p.vy = -world.stats.jumpForce * 0.96;
        p.facing = kickDir;
        p.wallSlideDir = 0;
        p.wallJumpLockTimer = 0.14;
        p.jumpBufferTimer = 0;
        p.jumpsUsed = 1;
        p.attackTimer = 0;
        p.attackType = 'none';
        sound.wallJump();
        spawnParticles(world, p.x + (kickDir === 1 ? 0 : p.w), p.y + p.h * 0.5, 8, '#E2E8F0', 180, 'spark');
      } else if (p.jumpsUsed < 2) {
        p.vy = -world.stats.jumpForce * 0.94;
        p.jumpBufferTimer = 0;
        p.jumpsUsed = 2;
        p.attackTimer = 0;
        p.attackType = 'none';
        sound.jump(true);
        spawnParticles(world, p.x + p.w * 0.5, p.y + p.h, 1, '#38BDF8', 20, 'ring', 0);
      }
    }

    // Variable jump height cut on early release
    if (!input.jumpHeld && p.vy < -180 && p.attackType !== 'dive' && p.attackType !== 'launcher') {
      p.vy += GRAVITY * 1.6 * dt;
    }

    // Tuned asymmetric jump / apex / fall gravity + wall-slide friction
    if (p.attackType === 'dive') {
      p.vy = 900;
      p.vx *= 0.92;
    } else if ((p.attackType === 'air1' || p.attackType === 'air2' || p.attackType === 'air3') && p.attackTimer > 0) {
      p.vy = Math.min(180, p.vy + GRAVITY * 0.35 * dt);
    } else if (p.wallSlideDir !== 0 && p.vy > 0) {
      p.vy = Math.min(130, p.vy + GRAVITY * 0.25 * dt);
    } else if (Math.abs(p.vy) < 85 && input.jumpHeld && !p.onGround) {
      // Crisp jump apex hang boost for precise platform landings
      p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * 0.68 * dt);
    } else if (p.vy >= 0) {
      // Snappier fall acceleration (eliminates floaty descent)
      p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * 1.24 * dt);
    } else {
      p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * 0.94 * dt);
    }

    // Environmental updraft & wind gust physics
    for (const z of world.envZones) {
      if (!rectOverlap(p.x, p.y, p.w, p.h, z.x, z.y, z.w, z.h)) continue;
      if (z.type === 'updraft') {
        p.vy = Math.max(-520, p.vy - (z.force ?? 1120) * dt);
        p.onGround = false;
        p.jumpsUsed = Math.min(p.jumpsUsed, 1);
      } else if (z.type === 'wind_gust' && p.dodgeTimer <= 0) {
        p.x += (z.force ?? 165) * dt;
      }
    }
  }

  // Active Attack Hitboxes
  if (p.attackTimer > 0) {
    if (p.attackType === 'dive' && !p.onGround) {
      p.attackTimer = Math.max(0.08, p.attackTimer - dt);
    } else {
      p.attackTimer -= dt;
    }
    processActivePlayerAttack(world);
    if (p.attackTimer <= 0) {
      p.attackType = 'none';
    }
  }

  // Sub-stepped X Integration & Collisions (Anti-tunneling + Dynamic Crate Pushing + Wall Slide)
  p.pushingObjectId = null;
  p.wallSlideDir = 0;
  const minX = arenaLocked ? world.arenaMinX : 0;
  let maxX = (arenaLocked ? world.arenaMaxX : world.width) - p.w;
  const exitSealActive =
    (world.mode === 'story' || world.mode === 'time_attack') &&
    !world.subBossDefeated &&
    (world.pendingSubBoss !== null || world.activeSubBossId !== null);
  if (exitSealActive) {
    maxX = Math.min(maxX, world.subBossExitSealX - p.w);
  }

  const moveInputDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const subStepsX = Math.max(1, Math.min(4, Math.ceil((Math.abs(p.vx) * dt) / 12)));
  const stepDtX = dt / subStepsX;
  const colY = p.slideTimer > 0 ? p.y + p.h - 32 : p.y + 4;
  const colH = p.slideTimer > 0 ? 28 : p.h - 8;

  for (let s = 0; s < subStepsX; s++) {
    p.x += p.vx * stepDtX;
    if (p.x < minX) {
      p.x = minX;
      p.vx = 0;
    } else if (p.x > maxX) {
      p.x = maxX;
      p.vx = 0;
    }

    for (const plat of world.platforms) {
      if (!isSolidBarrierPlatform(plat)) continue;
      if (rectOverlap(p.x, colY, p.w, colH, plat.x, plat.y, plat.w, plat.h)) {
        if (p.vx > 0) p.x = plat.x - p.w;
        else if (p.vx < 0) p.x = plat.x + plat.w;
        p.vx = 0;
      }
      if (!p.onGround && !p.onLadder && p.vy > 0 && p.slideTimer <= 0 && plat.h >= 36) {
        const verticalOverlap = p.y + p.h > plat.y + 10 && p.y < plat.y + plat.h - 8;
        if (verticalOverlap) {
          if (input.right && Math.abs(p.x + p.w - plat.x) <= 4) {
            p.wallSlideDir = 1;
            p.facing = 1;
          } else if (input.left && Math.abs(p.x - (plat.x + plat.w)) <= 4) {
            p.wallSlideDir = -1;
            p.facing = -1;
          }
        }
      }
    }

    for (const prop of world.props) {
      if (prop.broken || prop.kind !== 'breakable_wall') continue;
      if (rectOverlap(p.x, colY, p.w, colH, prop.x, prop.y, prop.w, prop.h)) {
        if (p.vx > 0) p.x = prop.x - p.w;
        else if (p.vx < 0) p.x = prop.x + prop.w;
        p.vx = 0;
      }
    }

    // Dynamic objects horizontal contact: Push Crates & Kick Rolling Barrels
    for (const obj of world.dynamicObjects) {
      if (obj.broken || obj.kind === 'pressure_plate') continue;
      if (rectOverlap(p.x, colY, p.w, colH, obj.x, obj.y + 2, obj.w, Math.max(8, obj.h - 4))) {
        if (obj.kind === 'rolling_barrel') {
          const kickDir = p.x + p.w * 0.5 <= obj.x + obj.w * 0.5 ? 1 : -1;
          if (Math.abs(p.vx) > 40 || p.slideTimer > 0) {
            obj.vx = kickDir * Math.max(220, Math.abs(p.vx) * 1.05);
            sound.crateScrape();
          }
        } else {
          // push_crate or falling_weight
          const crateCenter = obj.x + obj.w * 0.5;
          const playerCenter = p.x + p.w * 0.5;
          const onLeft = playerCenter <= crateCenter;
          if (obj.kind === 'push_crate' && p.onGround && moveInputDir !== 0 && ((onLeft && moveInputDir > 0) || (!onLeft && moveInputDir < 0))) {
            const pushSpd = Math.max(85, Math.min(180, (world.stats.moveSpeed * 0.55) / Math.sqrt(obj.mass)));
            obj.vx = moveInputDir * pushSpd;
            p.pushingObjectId = obj.id;
            if (obj.scrapeTimer <= 0) {
              obj.scrapeTimer = 0.22;
              sound.crateScrape();
              spawnParticles(world, onLeft ? obj.x : obj.x + obj.w, obj.y + obj.h, 3, '#D97706', 85);
            }
          }
          if (onLeft) p.x = obj.x - p.w;
          else p.x = obj.x + obj.w;
          p.vx = obj.kind === 'push_crate' && p.pushingObjectId === obj.id ? obj.vx : 0;
        }
      }
    }
  }

  // Fast Ledge Detection & Snappy Mantle onto upper corners
  if (!p.onGround && !p.onLadder && p.slideTimer <= 0 && p.dodgeTimer <= 0 && p.hurtTimer <= 0 && p.vy > -190 && p.vy < 320 && moveInputDir !== 0) {
    for (const plat of world.platforms) {
      if (!isSolidBarrierPlatform(plat) || plat.h < 28 || plat.w < 36) continue;
      const touchingRightFace = moveInputDir === 1 && Math.abs(p.x + p.w - plat.x) <= 7;
      const touchingLeftFace = moveInputDir === -1 && Math.abs(p.x - (plat.x + plat.w)) <= 7;
      if ((touchingRightFace || touchingLeftFace) && Math.abs(p.y - plat.y) <= 18) {
        const targetX = touchingRightFace ? plat.x + 4 : plat.x + plat.w - p.w - 4;
        const targetY = plat.y - p.h;
        if (!checkSolidOverlapAt(world, targetX, targetY, p.w, p.h)) {
          p.ledgeGrabTimer = 0.11;
          p.ledgeTargetX = targetX;
          p.ledgeTargetY = targetY;
          p.vx = 0;
          p.vy = 0;
          p.wallSlideDir = 0;
          p.jumpsUsed = 0;
          sound.ledgeGrab();
          spawnParticles(world, touchingRightFace ? plat.x : plat.x + plat.w, plat.y, 5, '#CBD5E1', 100);
          return;
        }
      }
    }
  }

  if (p.wallSlideDir !== 0) {
    p.jumpsUsed = Math.min(p.jumpsUsed, 1);
    if (nextWorldRandom(world) < 0.35) {
      const wx = p.wallSlideDir === 1 ? p.x + p.w : p.x;
      spawnParticles(world, wx, p.y + p.h * 0.65, 1, '#CBD5E1', 55, 'circle', 120);
    }
  }

  // Sub-stepped Y Integration & Collision (Anti-tunneling, Slopes, Corner-Correction, Moving Carry)
  const prevBottom = p.y + p.h;
  const wasOnGround = p.onGround;
  const preLandVy = p.vy;
  const subStepsY = Math.max(1, Math.min(4, Math.ceil((Math.abs(p.vy) * dt) / 14)));
  const stepDtY = dt / subStepsY;

  p.onGround = false;
  p.ridingPlatformIdx = -1;

  if (!p.onLadder) {
    let bouncedThisTick = false;
    for (let s = 0; s < subStepsY; s++) {
      const subPrevBottom = p.y + p.h;
      p.y += p.vy * stepDtY;

      for (let pIdx = 0; pIdx < world.platforms.length; pIdx++) {
        const plat = world.platforms[pIdx];
        if (!isPlatformActive(plat)) continue;
        const horiz = p.x + p.w > plat.x + 2 && p.x < plat.x + plat.w - 2;
        if (!horiz) continue;

        const isOneWayLike = isOneWayLikePlatform(plat);
        const footX = p.x + p.w * 0.5;
        const surfaceY = getPlatformSurfaceY(plat, footX);
        const isDynamicMover =
          plat.type === 'moving' || plat.type === 'path' || plat.type === 'swing' || plat.type === 'mechanism';
        const snapTol = isDynamicMover
          ? 18 + Math.max(0, (plat.vy ?? 0) * dt + 8)
          : plat.type === 'slope'
          ? 20
          : 14;

        if (
          p.vy >= 0 &&
          subPrevBottom <= surfaceY + snapTol &&
          p.y + p.h >= surfaceY - (isDynamicMover || (wasOnGround && plat.type === 'slope') ? 5 : 0)
        ) {
          if (plat.type === 'oneway' && ((input.down && input.jumpPressed) || p.dropThroughTimer > 0)) {
            continue;
          }
          p.y = surfaceY - p.h;

          if (plat.type === 'bouncy') {
            p.vy = -world.stats.jumpForce * 1.44;
            p.onGround = false;
            p.coyoteTimer = 0;
            p.jumpsUsed = 1;
            plat.bounceAnim = 1;
            sound.jump(true);
            spawnParticles(world, p.x + p.w * 0.5, plat.y, 8, '#F59E0B', 190);
            bouncedThisTick = true;
            break;
          }

          const mat = resolveSurfaceMaterial(world, plat, p.x, surfaceY, p.w);
          p.surfaceMaterial = mat;

          if (!wasOnGround && !p.onGround) {
            if (p.attackType === 'dive') {
              triggerDiveShockwave(world);
              p.landingSquashTimer = 0.14;
              p.attackTimer = 0;
              p.attackType = 'none';
            } else if (preLandVy > 220) {
              p.landingSquashTimer = 0.12;
              const heavyLand = preLandVy > 560;
              sound.land(heavyLand, mat);
              spawnParticles(world, p.x + p.w * 0.5, p.y + p.h, heavyLand ? 10 : 5, '#CBD5E1', heavyLand ? 160 : 95);
            }
          }

          p.vy = 0;
          p.onGround = true;
          p.wallSlideDir = 0;
          if (isDynamicMover) {
            p.ridingPlatformIdx = pIdx;
          }
          if (plat.type === 'crumble' && (!plat.crumbleTimer || plat.crumbleTimer <= 0)) {
            plat.crumbleTimer = 0.65;
          }
          if (plat.type === 'falling' && (!plat.fallState || plat.fallState === 'idle')) {
            plat.fallState = 'shaking';
            plat.fallTimer = plat.fallDelay ?? 0.42;
          }
        } else if (
          !isOneWayLike &&
          plat.type !== 'slope' &&
          p.vy < 0 &&
          rectOverlap(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h) &&
          subPrevBottom - p.h >= plat.y + plat.h - Math.max(22, Math.abs(p.vy * stepDtY) + 12)
        ) {
          // Upward Jump Corner-Correction (nudge past overhang <= 10px instead of ceiling-bonk)
          const leftClip = p.x + p.w - plat.x;
          const rightClip = plat.x + plat.w - p.x;
          if (leftClip > 0 && leftClip <= 10 && !checkSolidOverlapAt(world, plat.x - p.w, p.y, p.w, p.h)) {
            p.x = plat.x - p.w;
          } else if (rightClip > 0 && rightClip <= 10 && !checkSolidOverlapAt(world, plat.x + plat.w, p.y, p.w, p.h)) {
            p.x = plat.x + plat.w;
          } else {
            p.y = plat.y + plat.h;
            p.vy = 0;
          }
        }
      }

      if (bouncedThisTick) break;

      // Downhill slope glue so Aras never bounces when running down slopes
      if (!p.onGround && wasOnGround && p.vy >= 0 && !input.jumpPressed && p.dropThroughTimer <= 0) {
        const footX = p.x + p.w * 0.5;
        for (const plat of world.platforms) {
          if (plat.type !== 'slope' || !isPlatformActive(plat)) continue;
          if (p.x + p.w > plat.x + 2 && p.x < plat.x + plat.w - 2) {
            const surfaceY = getPlatformSurfaceY(plat, footX);
            if (surfaceY >= p.y + p.h && surfaceY - (p.y + p.h) <= 15) {
              p.y = surfaceY - p.h;
              p.vy = 0;
              p.onGround = true;
              p.surfaceMaterial = resolveSurfaceMaterial(world, plat, p.x, surfaceY, p.w);
              break;
            }
          }
        }
      }

      // Climbable tops of push_crate & falling_weight dynamic objects
      for (const obj of world.dynamicObjects) {
        if (obj.broken || (obj.kind !== 'push_crate' && obj.kind !== 'falling_weight')) continue;
        if (p.x + p.w > obj.x + 2 && p.x < obj.x + obj.w - 2) {
          if (p.vy >= 0 && subPrevBottom <= obj.y + 14 && p.y + p.h >= obj.y) {
            p.y = obj.y - p.h;
            if (!wasOnGround && !p.onGround && preLandVy > 220) {
              p.landingSquashTimer = 0.1;
              sound.land(preLandVy > 560, 'wood');
            }
            p.vy = 0;
            p.onGround = true;
            p.surfaceMaterial = obj.kind === 'falling_weight' ? 'stone' : 'wood';
          } else if (p.vy < 0 && rectOverlap(p.x, p.y, p.w, p.h, obj.x, obj.y, obj.w, obj.h)) {
            p.y = obj.y + obj.h;
            p.vy = 0;
          }
        }
      }

      // Vertical collision with unbroken breakable_wall barriers
      for (const prop of world.props) {
        if (prop.broken || prop.kind !== 'breakable_wall') continue;
        if (p.x + p.w > prop.x + 2 && p.x < prop.x + prop.w - 2) {
          if (p.vy >= 0 && subPrevBottom <= prop.y + 14 && p.y + p.h >= prop.y) {
            p.y = prop.y - p.h;
            p.vy = 0;
            p.onGround = true;
            p.surfaceMaterial = 'stone';
          } else if (p.vy < 0 && rectOverlap(p.x, p.y, p.w, p.h, prop.x, prop.y, prop.w, prop.h)) {
            p.y = prop.y + prop.h;
            p.vy = 0;
          }
        }
      }
    }
  } else {
    // Keep unused prevBottom reference satisfied cleanly
    void prevBottom;
  }

  // Update flowing red scarf physics trail
  const anchorX = p.x + p.w * 0.5 - p.facing * 7;
  const anchorY = p.y + (p.slideTimer > 0 ? 30 : 18);
  if (!p.scarfTrail || p.scarfTrail.length < 5) {
    p.scarfTrail = Array.from({ length: 5 }, (_, idx) => ({ x: anchorX - p.facing * idx * 6, y: anchorY }));
  } else {
    p.scarfTrail[0].x = anchorX;
    p.scarfTrail[0].y = anchorY;
    for (let s = 1; s < p.scarfTrail.length; s++) {
      const prev = p.scarfTrail[s - 1];
      const cur = p.scarfTrail[s];
      cur.x -= p.facing * 95 * dt;
      cur.y += (p.vy < -60 ? 75 : p.vy > 120 ? -90 : 28) * dt;
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const dist = Math.hypot(dx, dy) || 1;
      const maxDist = 7;
      if (dist > maxDist) {
        cur.x = prev.x + (dx / dist) * maxDist;
        cur.y = prev.y + (dy / dist) * maxDist;
      }
    }
  }

  // Checkpoints
  for (const cp of world.checkpoints) {
    if (!cp.activated && Math.abs(p.x - cp.x) < 48 && Math.abs(p.y + p.h - cp.y) < 80) {
      cp.activated = true;
      p.respawnX = cp.x;
      p.respawnY = cp.y - p.h - 6;
      p.hp = Math.min(p.maxHp, p.hp + 25);
      sound.heal();
      addFloatingText(world, cp.x, cp.y - 50, 'CHECKPOINT · +25 HP', '#10B981', 16);
      spawnParticles(world, cp.x, cp.y - 30, 14, '#10B981', 200);
    }
  }

  // Hazards
  for (const haz of world.hazards) {
    if (haz.type === 'laser' && haz.cycleSec) {
      const cyclePos = (world.elapsedSec % haz.cycleSec) / haz.cycleSec;
      if (cyclePos > 0.52) continue;
    }
    const hitboxY = p.slideTimer > 0 ? p.y + p.h - 32 : p.y;
    const hitboxH = p.slideTimer > 0 ? 32 : p.h;
    if (rectOverlap(p.x + 4, hitboxY + 4, p.w - 8, hitboxH - 6, haz.x, haz.y, haz.w, haz.h)) {
      const isPitHazard = haz.type === 'water' || haz.type === 'lava_crystal' || haz.y >= world.height - 90;
      if (isPitHazard) {
        damagePlayer(world, haz.damage, 0, -340, true);
        if (p.dead) {
          p.y = Math.min(p.y, world.height - p.h - 28);
          p.vy = -380;
          break;
        }
        if (!world.finished) {
          p.x = p.respawnX;
          p.y = p.respawnY;
          p.vx = 0;
          p.vy = 0;
        }
      } else {
        damagePlayer(world, haz.damage, -p.facing * 220, -340, false);
      }
    }
  }

  // Out of bounds fall rescue
  if (p.y > world.height + 60) {
    damagePlayer(world, 24, 0, -360, true);
    if (p.dead) {
      p.y = world.height - p.h - 24;
      p.vy = -410;
    } else if (!world.finished) {
      p.x = p.respawnX;
      p.y = p.respawnY;
      p.vx = 0;
      p.vy = 0;
    }
  }
}

function triggerPlayerAttack(world: WorldState, input: InputState) {
  const p = world.player;
  p.attackHitIds.clear();
  p.onLadder = false;
  if (input.left && !input.right) p.facing = -1;
  else if (input.right && !input.left) p.facing = 1;

  const overdrive = p.furyOverdriveTimer > 0;
  const spdScale = overdrive ? 0.75 : 1;

  // Mid-air Aerial Juggle Chain & Dive Slam
  if (!p.onGround) {
    if ((input.down || input.heavyPressed) && world.moves.aerialSlam && (input.down || p.airComboStep >= 2)) {
      p.attackType = 'dive';
      p.attackDuration = 0.55;
      p.attackTimer = 0.55;
      p.vy = 780;
      p.airComboStep = 0;
      sound.swing(4);
      return;
    }

    p.airComboStep = input.heavyPressed
      ? 3
      : p.airComboTimer > 0
      ? (p.airComboStep % 3) + 1
      : 1;
    p.airComboTimer = 0.72;

    if (p.airComboStep === 1) {
      p.attackType = 'air1';
      p.attackDuration = 0.2 * spdScale;
      p.vy = Math.min(p.vy, -135);
      sound.swing(2);
    } else if (p.airComboStep === 2) {
      p.attackType = 'air2';
      p.attackDuration = 0.22 * spdScale;
      p.vy = Math.min(p.vy, -155);
      sound.swing(3);
    } else {
      p.attackType = 'air3';
      p.attackDuration = 0.28 * spdScale;
      p.vy = Math.min(p.vy, -90);
      p.vx = p.facing * 230;
      sound.swing(5);
      if (overdrive) spawnOverdriveAuraWave(world);
    }
    p.attackTimer = p.attackDuration;
    return;
  }

  // Up + Attack => Sky Launcher (lifts Aras & enemy for instant air juggle!)
  if (input.up) {
    p.attackType = 'launcher';
    p.attackDuration = 0.28 * spdScale;
    p.attackTimer = p.attackDuration;
    p.vy = -480;
    p.vx = p.facing * 120;
    p.onGround = false;
    p.jumpsUsed = Math.max(1, p.jumpsUsed);
    p.airComboStep = 0;
    p.airComboTimer = 0.75;
    sound.swing(3);
    return;
  }

  // Execution Finisher or Heavy Attack or Light -> Heavy Crescent Cleave Finisher
  if (input.heavyPressed) {
    const pxCenter = p.x + p.w * 0.5;
    const pyCenter = p.y + p.h * 0.5;
    const finisherTarget = world.enemies.find(
      (en) =>
        en.aiState !== 'death' &&
        en.aiState !== 'intro' &&
        en.aiState !== 'dropin' &&
        Math.hypot(en.x + en.w * 0.5 - pxCenter, en.y + en.h * 0.5 - pyCenter) < 95 &&
        (en.aiState === 'stunned' || en.guardBrokenTimer > 0 || (en.kind !== 'boss' && en.hp <= en.maxHp * 0.3))
    );
    if (finisherTarget) {
      p.facing = finisherTarget.x + finisherTarget.w * 0.5 >= pxCenter ? 1 : -1;
      p.attackType = 'finisher';
      p.attackDuration = 0.36 * spdScale;
      p.attackTimer = p.attackDuration;
      p.vx = p.facing * 260;
      p.comboStep = 0;
      p.comboWindowTimer = 0;
      world.hitstopTimer = 0.05;
      sound.finisher();
      addFloatingText(world, pxCenter, p.y - 18, 'EXECUTION!', '#F43F5E', 17);
      spawnParticles(world, pxCenter + p.facing * 26, pyCenter, 12, '#F43F5E', 240, 'spark');
      return;
    }

    if (p.comboWindowTimer > 0 && p.comboStep >= 2) {
      p.attackType = 'cleave';
      p.attackDuration = 0.32 * spdScale;
      p.attackTimer = p.attackDuration;
      p.vx = p.facing * 270;
      p.comboStep = 0;
      p.comboWindowTimer = 0;
      sound.swing(5);
      if (overdrive) spawnOverdriveAuraWave(world);
    } else {
      p.attackType = 'heavy';
      p.attackDuration = 0.32 * spdScale;
      p.attackTimer = p.attackDuration;
      p.vx = p.facing * 195;
      sound.swing(4);
    }
    return;
  }

  // Dash / Sprint Thrust Strike
  const isSprinting = Math.abs(p.vx) >= world.stats.moveSpeed * 0.92;
  if (p.comboStep === 0 && (isSprinting || p.dodgeCooldownTimer > world.stats.dodgeCooldown - 0.14)) {
    p.attackType = 'dash_strike';
    p.attackDuration = 0.24 * spdScale;
    p.attackTimer = p.attackDuration;
    p.comboStep = 1;
    p.comboWindowTimer = 0.6;
    p.vx = p.facing * 390;
    sound.swing(4);
    spawnParticles(world, p.x + p.w * 0.5, p.y + p.h * 0.55, 8, '#2DD4BF', 220, 'spark');
    return;
  }

  // Ground Light Chain: 3-hit base, 5-hit when unlocked
  const maxStep = world.moves.fiveHitCombo ? 5 : 3;
  p.comboStep = p.comboWindowTimer > 0 ? (p.comboStep % maxStep) + 1 : 1;
  p.comboWindowTimer = 0.6;
  p.attackType = 'light';
  p.attackDuration = (p.comboStep === maxStep ? 0.28 : 0.18) * spdScale;
  p.attackTimer = p.attackDuration;
  p.vx = p.facing * (p.comboStep === maxStep ? 260 : 140);
  sound.swing(p.comboStep);
  if (overdrive && p.comboStep === maxStep) {
    spawnOverdriveAuraWave(world);
  }
}

function processActivePlayerAttack(world: WorldState) {
  const p = world.player;
  const base = Math.round(world.stats.attackDmg * (p.atkBuffTimer > 0 ? 1.45 : 1));

  if (p.attackType === 'special') {
    checkMeleeHitbox(
      world,
      p.x - 165,
      p.y - 95,
      p.w + 330,
      p.h + 160,
      Math.round(base * 4.0 * world.stats.specialDmgMult),
      p.facing * 440,
      -420,
      true,
      'special'
    );
    return;
  }

  // Active hit window during middle 75% of swing
  const progress = 1 - p.attackTimer / Math.max(0.01, p.attackDuration);
  if (progress < 0.12 || progress > 0.88) return;

  const isWide =
    p.attackType === 'heavy' ||
    p.attackType === 'cleave' ||
    p.attackType === 'finisher' ||
    p.attackType === 'dash_strike' ||
    p.comboStep >= 3 ||
    p.attackType === 'air3';
  const reach =
    p.attackType === 'cleave' || p.attackType === 'finisher'
      ? 92
      : p.attackType === 'dash_strike'
      ? 86
      : isWide
      ? 72
      : 58;
  const hitX = p.facing === 1 ? p.x + p.w * 0.45 : p.x - reach + p.w * 0.55;
  const isUp = p.attackType === 'uppercut' || p.attackType === 'launcher';
  const hitY = isUp ? p.y - 28 : p.y + 2;
  const hitH = isUp ? p.h + 28 : p.h - 4;

  let mult = 1;
  let kx = p.facing * 150;
  let ky = -120;
  let heavy = false;

  if (p.attackType === 'light') {
    const mults = [0, 1.0, 1.18, 1.48, 1.72, 2.35];
    mult = mults[p.comboStep] ?? 1;
    heavy = p.comboStep >= 3;
    if (p.comboStep === 4) {
      ky = -370;
      kx = p.facing * 120;
    } else if (p.comboStep === 5 || p.comboStep === 3) {
      kx = p.facing * 330;
      ky = -230;
    }
  } else if (p.attackType === 'dash_strike') {
    mult = 1.65;
    kx = p.facing * 290;
    ky = -180;
    heavy = false;
  } else if (p.attackType === 'finisher') {
    mult = 3.25;
    kx = p.facing * 450;
    ky = -320;
    heavy = true;
  } else if (p.attackType === 'heavy') {
    mult = 2.1;
    kx = p.facing * 360;
    ky = -240;
    heavy = true;
  } else if (p.attackType === 'cleave') {
    mult = 2.6;
    kx = p.facing * 410;
    ky = -280;
    heavy = true;
  } else if (p.attackType === 'launcher' || p.attackType === 'uppercut') {
    mult = 1.7;
    kx = p.facing * 95;
    ky = -470;
    heavy = true;
  } else if (p.attackType === 'air' || p.attackType === 'air1') {
    mult = 1.25;
    kx = p.facing * 140;
    ky = -240;
  } else if (p.attackType === 'air2') {
    mult = 1.45;
    kx = p.facing * 155;
    ky = -250;
  } else if (p.attackType === 'air3') {
    mult = 2.15;
    kx = p.facing * 380;
    ky = -200;
    heavy = true;
  } else if (p.attackType === 'dive') {
    mult = 1.55;
    kx = p.facing * 160;
    ky = 120;
    heavy = true;
  }

  checkMeleeHitbox(world, hitX, hitY, reach, hitH, Math.round(base * mult), kx, ky, heavy, p.attackType);
}

function triggerDiveShockwave(world: WorldState) {
  const p = world.player;
  const atkMult = p.atkBuffTimer > 0 ? 1.25 : 1;
  p.attackHitIds.clear();
  addShake(world, 8, 0.2);
  sound.hit(true);
  spawnParticles(world, p.x + p.w * 0.5, p.y + p.h, 16, '#F59E0B', 320, 'spark', 400);
  spawnParticles(world, p.x + p.w * 0.5, p.y + p.h, 1, '#F59E0B', 10, 'ring', 0);
  checkMeleeHitbox(
    world,
    p.x - 95,
    p.y + 10,
    p.w + 190,
    70,
    Math.round(world.stats.attackDmg * atkMult * 2.45),
    p.facing * 290,
    -350,
    true,
    'dive'
  );
}

function checkMeleeHitbox(
  world: WorldState,
  hx: number,
  hy: number,
  hw: number,
  hh: number,
  damage: number,
  kx: number,
  ky: number,
  breaksGuard: boolean,
  source: string
) {
  const p = world.player;

  // Break crates / chests / breakable secret walls (skip merchants & artifact pedestals)
  for (const prop of world.props) {
    if (prop.broken || prop.kind === 'merchant' || prop.kind === 'artifact_pedestal') continue;
    if (rectOverlap(hx, hy, hw, hh, prop.x, prop.y, prop.w, prop.h)) {
      breakProp(world, prop);
    }
  }

  // Launch rolling barrels & nudge push crates on melee hit
  for (const obj of world.dynamicObjects) {
    if (obj.broken || obj.kind === 'pressure_plate' || obj.kind === 'falling_weight') continue;
    if (rectOverlap(hx, hy, hw, hh, obj.x, obj.y, obj.w, obj.h)) {
      const hitDir = Math.sign(kx) || p.facing;
      if (obj.kind === 'rolling_barrel') {
        obj.vx = hitDir * (breaksGuard ? 430 : 320);
        obj.vy = Math.min(obj.vy, -110);
        sound.barrelImpact();
        spawnParticles(world, obj.x + obj.w * 0.5, obj.y + obj.h * 0.5, 8, '#F59E0B', 190, 'spark');
      } else if (obj.kind === 'push_crate') {
        obj.vx = hitDir * (breaksGuard ? 210 : 120);
        sound.crateScrape();
      }
    }
  }

  // Deflect enemy projectiles!
  for (const proj of world.projectiles) {
    if (proj.owner !== 'enemy' || proj.warningOnly) continue;
    if (proj.kind === 'bolt' || proj.kind === 'harpoon' || proj.kind === 'ice_spike') {
      if (rectOverlap(hx, hy, hw, hh, proj.x, proj.y, proj.w, proj.h)) {
        proj.owner = 'player';
        proj.vx = -proj.vx * 1.35;
        proj.vy = -30;
        proj.damage = Math.round(world.stats.attackDmg * 1.5);
        proj.color = '#F59E0B';
        sound.guardClang();
        addFloatingText(world, proj.x, proj.y - 12, 'DEFLECT!', '#38BDF8', 15);
        spawnParticles(world, proj.x, proj.y, 8, '#38BDF8', 220);
      }
    }
  }

  // Hit enemies
  for (let i = world.enemies.length - 1; i >= 0; i--) {
    const e = world.enemies[i];
    if (e.aiState === 'death' || e.aiState === 'intro' || e.aiState === 'dropin') continue;
    if (p.attackHitIds.has(e.id)) continue;
    if (rectOverlap(hx, hy, hw, hh, e.x, e.y, e.w, e.h)) {
      p.attackHitIds.add(e.id);
      damageEnemy(world, e, damage, kx, ky, breaksGuard, source);
    }
  }
}

function damageEnemy(
  world: WorldState,
  e: EnemyEntity,
  rawDamage: number,
  kx: number,
  ky: number,
  breaksGuard: boolean,
  source: string
) {
  const p = world.player;
  if (e.aiState === 'intro' || e.aiState === 'dropin' || e.aiState === 'death') return;
  if ((e.phaseTransitionTimer ?? 0) > 0) {
    e.hitFlashTimer = 0.08;
    sound.guardClang();
    addFloatingText(world, e.x + e.w * 0.5, e.y - 14, 'PHASE SHIFT!', '#FACC15', 14);
    spawnParticles(world, e.x + e.w * 0.5, e.y + e.h * 0.45, 6, '#DC2626', 180, 'spark');
    return;
  }

  let dmg = rawDamage;
  let bonusTag = '';
  const isAerialSource =
    source === 'air' || source === 'air1' || source === 'air2' || source === 'air3' || source === 'dive' || source === 'launcher';

  const matchesWeakness =
    (e.weakness === 'aerial' && isAerialSource) ||
    (e.weakness === 'slide' && source === 'slide') ||
    (e.weakness === 'heavy' && breaksGuard) ||
    (e.weakness === 'ranged' && source === 'ranged');

  // Counter Crit from Perfect Dodge
  let usedCounter = false;
  if (p.counterWindowTimer > 0 && source !== 'ranged') {
    p.counterWindowTimer = 0;
    usedCounter = true;
    dmg = Math.round(dmg * 1.45);
    p.special = Math.min(100, p.special + 8);
    bonusTag = ' COUNTER!';
  } else if (matchesWeakness) {
    dmg = Math.round(dmg * 1.35);
    bonusTag = ' CRIT';
  }

  const isBossOrSub = e.kind === 'boss' || e.kind === 'miniboss';
  const attackingFromFront = (p.x < e.x && e.facing === -1) || (p.x > e.x && e.facing === 1);

  if (BossAbilitySystem.isLevantBoss(e.bossId)) {
    const res = BossAbilitySystem.resolveShieldHit(
      world,
      e,
      dmg,
      usedCounter,
      matchesWeakness,
      breaksGuard,
      BOSS_ABILITY_CALLBACKS
    );
    if (res.handled) {
      if (res.checkPhaseTransition && e.hp > 0) {
        checkBossEscalationTransitions(world, e);
      }
      return;
    }
    dmg = res.finalDamage;
    if (res.bonusTag) bonusTag = `${bonusTag}${res.bonusTag}`;
  } else if (e.shielded && e.shieldArmor > 0 && e.guardBrokenTimer <= 0 && (isBossOrSub || attackingFromFront)) {
    // Multi-Pip Tactical Shield Armor Gauge check
    const armorBreakPower =
      (usedCounter && matchesWeakness
        ? 3
        : matchesWeakness || usedCounter
        ? 2
        : breaksGuard
        ? 1.5
        : isBossOrSub
        ? 0.5
        : 0) + (world.stats.armorBreakBonus > 0 ? world.stats.armorBreakBonus : 0);

    if (armorBreakPower > 0) {
      e.shieldArmor = Math.max(0, e.shieldArmor - armorBreakPower);
      if (e.shieldArmor <= 0) {
        // Shield Shatter Stun + Burst
        e.guardBrokenTimer = e.kind === 'boss' ? 3.6 : 3.2;
        e.aiState = 'stunned';
        e.aiTimer = e.kind === 'boss' ? 1.55 : 1.4;
        world.hitstopTimer = 0.06;
        addShake(world, 9, 0.24);
        sound.shieldCrack();
        addFloatingText(world, e.x + e.w * 0.5, e.y - 22, 'SHIELD SHATTERED!', '#38BDF8', 18);
        spawnParticles(world, e.x + e.w * 0.5, e.y + e.h * 0.4, 18, '#38BDF8', 320, 'spark');
        spawnParticles(world, e.x + e.w * 0.5, e.y + e.h * 0.4, 1, '#FACC15', 30, 'ring', 0);
      } else {
        const chipDmg = Math.max(4, Math.round(dmg * (matchesWeakness || breaksGuard ? 0.55 : 0.35)));
        e.hp -= chipDmg;
        e.hitFlashTimer = 0.1;
        sound.guardClang();
        addFloatingText(
          world,
          e.x + e.w * 0.5,
          e.y - 12,
          `ARMOR ${Math.ceil(e.shieldArmor)}/${e.maxShieldArmor} (-${chipDmg})`,
          '#FBBF24',
          14
        );
        spawnParticles(world, e.x + e.w * 0.5, e.y + e.h * 0.4, 8, '#FBBF24', 200, 'spark');
        addComboHit(world, 1);
        checkBossEscalationTransitions(world, e);
        if (e.hp <= 0) startEnemyDeath(world, e);
        return;
      }
    } else {
      const blockedDmg = Math.max(3, Math.round(dmg * 0.25));
      e.hp -= blockedDmg;
      e.hitFlashTimer = 0.06;
      sound.guardClang();
      addFloatingText(world, e.x + e.w * 0.5, e.y - 10, `BLOCKED (-${blockedDmg})`, '#94A3B8', 13);
      spawnParticles(world, e.x + e.w * 0.5, e.y + e.h * 0.4, 6, '#CBD5E1', 160);
      e.vx = Math.sign(kx) * 60;
      addComboHit(world, 1);
      checkBossEscalationTransitions(world, e);
      if (e.hp <= 0) startEnemyDeath(world, e);
      return;
    }
  }

  // Flying Boss Wing Poise & Hybrid Grounding System
  if (e.isFlyingBoss) {
    const isAirExposed = e.flightState === 'grounded' && (e.aiState === 'stunned' || e.aiState === 'recover');
    if (isAirExposed && !bonusTag.includes('SHATTER')) {
      dmg = Math.round(dmg * 1.22);
      bonusTag = `${bonusTag} EXPOSED`;
    }
    if ((e.flightState === 'airborne' || e.flightState === 'takeoff') && e.aiState !== 'stunned') {
      const poiseHit =
        (source === 'ranged' ? 24 : isAerialSource ? 26 : breaksGuard ? 20 : 12) *
        (matchesWeakness ? 1.5 : 1) *
        (usedCounter ? 1.35 : 1) *
        (1 + world.stats.armorBreakBonus * 0.18);
      e.wingPoise = Math.max(0, (e.wingPoise ?? 0) - poiseHit);
      if (e.wingPoise <= 0) {
        e.wingPoise = 0;
        e.flightState = 'landing';
        e.aiState = 'stunned';
        e.aiTimer = 2.6;
        e.groundedTimer = 3.2;
        e.vx *= 0.25;
        e.vy = Math.max(e.vy, 240);
        e.activeAbilityName = 'Wings Shattered!';
        e.guardBrokenTimer = Math.max(e.guardBrokenTimer, 2.8);
        p.special = Math.min(100, p.special + 15);
        world.hitstopTimer = 0.07;
        addShake(world, 10, 0.26);
        sound.shieldCrack();
        addFloatingText(world, e.x + e.w * 0.5, e.y - 24, 'WINGS BROKEN · GROUNDED!', '#38BDF8', 18);
        spawnParticles(world, e.x + e.w * 0.5, e.y + e.h * 0.5, 22, '#38BDF8', 340, 'spark');
        spawnParticles(world, e.x + e.w * 0.5, e.y + e.h * 0.5, 1, '#FACC15', 34, 'ring', 0);
      }
    }
  }

  e.hp -= dmg;
  e.hitFlashTimer = 0.12;
  const isBoss = e.kind === 'boss' || e.kind === 'miniboss';
  const weightScale = 1 / Math.sqrt(Math.max(0.55, e.mass));

  if (!isBoss || e.aiState === 'stunned' || e.aiState === 'recover') {
    e.vx = isBoss ? kx * 0.28 : kx * weightScale;
    e.vy = isBoss ? (e.isFlyingBoss && e.flightState === 'airborne' ? -24 : 0) : ky * weightScale;
    if (!isBoss && !e.onGround && (source === 'air1' || source === 'air2' || source === 'air')) {
      e.vy = Math.min(e.vy, -225 * weightScale);
    }
    if (e.vy < -150) {
      e.impactBounceCount = 0;
    }
    if (!isBoss && e.aiState !== 'attack') {
      e.hurtTimer = Math.max(e.hurtTimer, 0.22);
      if (breaksGuard || usedCounter) {
        e.staggerTimer = Math.max(e.staggerTimer, 0.32);
      }
    } else if (e.bossId === 'commander_zayd' && e.aiState !== 'attack' && e.aiState !== 'windup') {
      e.hurtTimer = Math.max(e.hurtTimer, 0.14);
    }
  } else if (e.bossId === 'commander_zayd' && e.aiState !== 'attack' && e.aiState !== 'windup') {
    e.hurtTimer = Math.max(e.hurtTimer, 0.12);
  }

  // Special Fury meter gain (extra Fury on aerial/cleave/counter hits!)
  const furyMult = isAerialSource || source === 'cleave' ? 1.35 : 1;
  p.special = Math.min(100, p.special + (breaksGuard ? 11 : 7) * furyMult * world.stats.specialGainMult);

  addComboHit(world, 1);
  const mult = 1 + Math.min(4, Math.floor(world.combo / 6) * 0.5);
  world.score += Math.round(dmg * 2 * mult);

  sound.hit(breaksGuard || usedCounter);
  if (breaksGuard || usedCounter) {
    world.hitstopTimer = 0.04;
    addShake(world, 6, 0.14);
  } else {
    addShake(world, 2.5, 0.07);
  }

  const cx = e.x + e.w * 0.5;
  const cy = e.y + e.h * 0.45;
  spawnParticles(
    world,
    cx,
    cy,
    breaksGuard || usedCounter ? 12 : 7,
    usedCounter ? '#38BDF8' : breaksGuard ? '#F59E0B' : '#EF4444',
    250,
    'spark'
  );
  addFloatingText(
    world,
    cx,
    e.y - 6,
    `${dmg}${bonusTag}`,
    usedCounter ? '#38BDF8' : breaksGuard ? '#FACC15' : '#F8FAFC',
    breaksGuard || usedCounter ? 19 : 15
  );

  // Sub-Boss & Main Boss Escalation Transitions
  checkBossEscalationTransitions(world, e);

  if (e.hp <= 0) {
    startEnemyDeath(world, e);
  }
}

function checkBossEscalationTransitions(world: WorldState, e: EnemyEntity) {
  if (e.hp <= 0 || e.aiState === 'stunned' || e.guardBrokenTimer > 0) return;
  const cx = e.x + e.w * 0.5;
  const cy = e.y + e.h * 0.45;

  // Sub-Boss Phase II Desperation Transition (<50% HP)
  if (e.isSubBoss && e.subPhase === 1 && e.hp <= e.maxHp * 0.5) {
    e.subPhase = 2;
    e.aiState = 'recover';
    e.aiTimer = 0.55;
    e.aiCooldown = 0.2;
    if (e.maxShieldArmor > 0 || e.shielded) {
      e.maxShieldArmor = Math.max(2, e.maxShieldArmor);
      e.shielded = true;
      e.shieldArmor = e.maxShieldArmor;
      e.guardBrokenTimer = 0;
    }
    world.bannerText = `${e.name.toUpperCase()} · PHASE II DESPERATION!`;
    world.bannerTimer = 2.0;
    sound.phaseShift();
    addShake(world, 8, 0.22);
    spawnParticles(world, cx, cy, 22, '#F59E0B', 320, 'spark');
  }

  // Main Boss Escalation Transitions (65% -> Phase II, 30% -> Phase III, 15% -> Phase IV Dual Final Climax)
  if (e.kind === 'boss') {
    const isFinaleBoss =
      e.bossId === 'buzul_pasa' ||
      e.bossId === 'admiral_iskandar' ||
      e.bossId === 'malik_petra' ||
      e.bossId === 'commander_zayd' ||
      e.bossId === 'sultan_nasr';
    const tacticalArmorBoss =
      isFinaleBoss ||
      e.bossId === 'tas_golem' ||
      e.bossId === 'kale_sahmar' ||
      e.bossId === 'sphinx_khafra' ||
      e.bossId === 'general_demirci' ||
      e.bossId === 'priest_imhotep' ||
      e.bossId === 'guardian_taharqa' ||
      e.bossId === 'emir_sayf' ||
      e.bossId === 'guardian_quds';

    if (e.phase === 1 && e.hp <= e.maxHp * 0.65) {
      e.phase = 2;
      e.aiState = 'recover';
      e.aiTimer = 0.72;
      e.aiCooldown = 0.3;
      if (BossAbilitySystem.isLevantBoss(e.bossId)) {
        BossAbilitySystem.onPhaseTransition(world, e, 2, BOSS_ABILITY_CALLBACKS);
      } else if (tacticalArmorBoss) {
        e.maxShieldArmor = Math.max(3, e.maxShieldArmor);
        e.shielded = true;
        e.shieldArmor = e.maxShieldArmor;
        e.guardBrokenTimer = 0;
      }
      if (e.bossId === 'commander_zayd') {
        e.phaseTransitionTimer = 0.85;
        e.defendTimer = 0;
        e.flightState = 'grounded';
        e.vx = 0;
        e.vy = -120;
        e.activeAbilityName = 'Phase II · Crimson Escalation';
      } else if (e.bossId === 'sultan_nasr') {
        e.phaseTransitionTimer = 0.9;
        e.defendTimer = 0;
        e.vx = 0;
        e.vy = -120;
        e.activeAbilityName = "Phase II · Sultan's Wrath";
      } else if (e.isFlyingBoss) {
        e.wingPoise = e.maxWingPoise ?? 65;
        e.groundedTimer = 0;
        e.flightState = 'takeoff';
        e.flightTimer = 0.45;
      }
      world.bannerText =
        e.bossId === 'sultan_nasr'
          ? "SULTAN NASR · PHASE II: SULTAN'S WRATH!"
          : `${e.name.toUpperCase()} · PHASE II ESCALATION!`;
      world.bannerTimer = 2.1;
      if (e.bossId === 'sultan_nasr') {
        sound.nasrPhaseShift(2);
      } else {
        sound.phaseShift();
      }
      addShake(world, 8, 0.22);
      spawnParticles(world, cx, cy, 22, '#F59E0B', 340, 'spark');
      if (e.bossId === 'sultan_nasr' || e.bossId === 'commander_zayd') {
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: cx,
            y: e.y + e.h - 32,
            w: 38,
            h: 32,
            vx: dir * (e.bossId === 'sultan_nasr' ? 560 : 490),
            vy: 0,
            damage: e.bossId === 'sultan_nasr' ? 28 : 22,
            life: 1.7,
            maxLife: 1.7,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: e.bossId === 'commander_zayd' ? '#DC2626' : '#BE123C',
          });
        }
      }
    } else if (e.phase === 2 && e.hp <= e.maxHp * 0.3) {
      e.phase = 3;
      e.aiState = 'recover';
      e.aiTimer = 0.8;
      e.aiCooldown = 0.22;
      if (BossAbilitySystem.isLevantBoss(e.bossId)) {
        BossAbilitySystem.onPhaseTransition(world, e, 3, BOSS_ABILITY_CALLBACKS);
      } else if (tacticalArmorBoss) {
        e.maxShieldArmor = Math.max(3, e.maxShieldArmor);
        e.shielded = true;
        e.shieldArmor = e.maxShieldArmor;
        e.guardBrokenTimer = 0;
      } else {
        e.shielded = false;
      }
      if (e.bossId === 'commander_zayd') {
        e.phaseTransitionTimer = 0.9;
        e.defendTimer = 0;
        e.wingPoise = e.maxWingPoise ?? 80;
        e.flightState = 'grounded';
        e.vx = 0;
        e.vy = -160;
        e.activeAbilityName = 'Phase III · Phantom Awakening';
      } else if (e.bossId === 'sultan_nasr') {
        e.phaseTransitionTimer = 1.0;
        e.defendTimer = 0;
        e.vx = 0;
        e.vy = -170;
        e.activeAbilityName = 'Phase III · Red Eclipse';
      } else if (e.isFlyingBoss) {
        e.wingPoise = e.maxWingPoise ?? 72;
        e.groundedTimer = 0;
        e.flightState = 'takeoff';
        e.flightTimer = 0.45;
      }
      world.bannerText =
        e.bossId === 'sultan_nasr'
          ? 'SULTAN NASR · PHASE III: RED ECLIPSE!'
          : `${e.name.toUpperCase()} · PHASE III ENRAGED!`;
      world.bannerTimer = 2.3;
      world.flashAlpha = 0.28;
      world.flashColor = e.bossId === 'sultan_nasr' ? '#BE123C' : '#EF4444';
      if (e.bossId === 'sultan_nasr') {
        sound.nasrPhaseShift(3);
      } else {
        sound.phaseShift();
      }
      addShake(world, 11, 0.28);
      spawnParticles(world, cx, cy, 30, '#EF4444', 410, 'spark');
      if (e.bossId === 'sultan_nasr' || e.bossId === 'commander_zayd') {
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: cx,
            y: e.y + e.h - 34,
            w: 40,
            h: 34,
            vx: dir * (e.bossId === 'sultan_nasr' ? 640 : 560),
            vy: 0,
            damage: e.bossId === 'sultan_nasr' ? 31 : 25,
            life: 1.8,
            maxLife: 1.8,
            pierce: 2,
            hitIds: new Set(),
            rotation: 0,
            color: '#F59E0B',
          });
        }
      }
    } else if (isFinaleBoss && e.phase === 3 && e.hp <= e.maxHp * 0.15) {
      e.phase = 4;
      e.aiState = 'recover';
      e.aiTimer = 0.7;
      e.aiCooldown = 0.15;
      if (BossAbilitySystem.isLevantBoss(e.bossId)) {
        BossAbilitySystem.onPhaseTransition(world, e, 4, BOSS_ABILITY_CALLBACKS);
      } else {
        e.maxShieldArmor = 4;
        e.shielded = true;
        e.shieldArmor = 4;
        e.guardBrokenTimer = 0;
      }
      if (e.bossId === 'commander_zayd') {
        e.phaseTransitionTimer = 1.0;
        e.defendTimer = 0;
        e.wingPoise = e.maxWingPoise ?? 80;
        e.flightState = 'grounded';
        e.vx = 0;
        e.vy = -190;
        e.activeAbilityName = 'Phase IV · Crimson Cataclysm';
      } else if (e.bossId === 'sultan_nasr') {
        e.phaseTransitionTimer = 1.15;
        e.defendTimer = 0;
        e.vx = 0;
        e.vy = -210;
        e.activeAbilityName = 'Phase IV · Final Dominion';
      } else if (e.isFlyingBoss) {
        e.wingPoise = e.maxWingPoise ?? 80;
        e.groundedTimer = 0;
        e.flightState = 'takeoff';
        e.flightTimer = 0.45;
      }
      world.hitstopTimer = 0.085;
      world.flashAlpha = 0.4;
      world.flashColor =
        e.bossId === 'buzul_pasa'
          ? '#38BDF8'
          : e.bossId === 'malik_petra'
          ? '#FB7185'
          : e.bossId === 'commander_zayd'
          ? '#DC2626'
          : e.bossId === 'sultan_nasr'
          ? '#FACC15'
          : '#FACC15';
      world.bannerText =
        e.bossId === 'buzul_pasa'
          ? 'BUZUL PAŞA · GLACIAL APOCALYPSE CLIMAX!'
          : e.bossId === 'malik_petra'
          ? 'MALIK MALICHUS · TRI-REGION SANCTUM CLIMAX!'
          : e.bossId === 'commander_zayd'
          ? 'COMMANDER ZAID · CRIMSON CONVERGENCE CLIMAX!'
          : e.bossId === 'sultan_nasr'
          ? 'SULTAN NASR · PHASE IV: FINAL DOMINION!'
          : 'ADMIRAL ISKANDAR · PHAROS SOVEREIGN CLIMAX!';
      world.bannerTimer = 2.6;
      if (e.bossId === 'sultan_nasr') {
        sound.nasrPhaseShift(4);
      } else {
        sound.climaxRoar();
      }
      addShake(world, 13, 0.35);
      spawnParticles(
        world,
        cx,
        cy,
        36,
        e.bossId === 'malik_petra'
          ? '#2DD4BF'
          : e.bossId === 'commander_zayd'
          ? '#DC2626'
          : '#FACC15',
        450,
        'spark'
      );
      spawnParticles(
        world,
        cx,
        cy,
        1,
        e.bossId === 'malik_petra'
          ? '#FB7185'
          : e.bossId === 'commander_zayd'
          ? '#FACC15'
          : e.bossId === 'sultan_nasr'
          ? '#BE123C'
          : '#38BDF8',
        36,
        'ring',
        0
      );
      if (e.bossId === 'sultan_nasr') {
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: cx,
            y: e.y + e.h - 36,
            w: 44,
            h: 36,
            vx: dir * 740,
            vy: 0,
            damage: 34,
            life: 1.9,
            maxLife: 1.9,
            pierce: 2,
            hitIds: new Set(),
            rotation: 0,
            color: '#FACC15',
          });
        }
      }
    }
  }
}

function startEnemyDeath(world: WorldState, e: EnemyEntity) {
  if (e.aiState === 'death') return;

  e.hp = 0;
  e.aiState = 'death';
  if (e.isFlyingBoss) {
    e.flightState = 'grounded';
  }
  e.hurtTimer = 0;
  e.hasHitPlayerThisSwing = true;
  e.deathDuration = e.kind === 'boss' ? 1.5 : e.isSubBoss || e.kind === 'miniboss' || e.kind === 'elite' ? 0.85 : 0.55;
  e.deathTimer = e.deathDuration;

  const awayDir = e.x + e.w * 0.5 >= world.player.x + world.player.w * 0.5 ? 1 : -1;
  e.vx = awayDir * (e.kind === 'boss' ? 95 : 155);
  e.vy = e.kind === 'boss' ? -140 : e.kind === 'flying' ? -80 : -210;

  world.kills++;
  const mult = 1 + Math.min(4, Math.floor(world.combo / 5) * 0.5);
  world.score += Math.round(e.scoreValue * mult);

  sound.enemyDefeat();
  spawnParticles(
    world,
    e.x + e.w * 0.5,
    e.y + e.h * 0.5,
    e.kind === 'boss' ? 28 : e.isSubBoss ? 20 : 14,
    '#F59E0B',
    e.kind === 'boss' ? 360 : 260,
    'spark'
  );

  if (e.kind === 'boss') {
    world.hitstopTimer = 0.08;
    addShake(world, 11, 0.38);
    world.flashAlpha = 0.35;
    world.flashColor = '#F59E0B';
    if (
      world.mode === 'story' ||
      world.mode === 'time_attack' ||
      (world.mode === 'boss_rush' && world.bossRushIndex + 1 >= world.bossRushCities.length)
    ) {
      world.player.victoryPoseTimer = 1.5;
    }
    addFloatingText(world, e.x + e.w * 0.5, e.y - 16, 'DEFEATED!', '#FACC15', 22);
  } else if (e.isSubBoss) {
    world.hitstopTimer = 0.06;
    addShake(world, 8, 0.28);
    addFloatingText(world, e.x + e.w * 0.5, e.y - 16, 'SUB-BOSS DEFEATED!', '#FACC15', 19);
  }

  // Drop coins / pickups
  const coinDrops = e.kind === 'boss' ? 8 : e.isSubBoss || e.kind === 'miniboss' ? 6 : e.kind === 'elite' ? 4 : 2;
  for (let i = 0; i < coinDrops; i++) {
    world.pickups.push({
      id: world.nextEntityId++,
      kind: 'coin',
      x: e.x + e.w * 0.5,
      y: e.y + e.h * 0.4,
      vx: (nextWorldRandom(world) - 0.5) * 260,
      vy: -220 - nextWorldRandom(world) * 160,
      value: Math.round((e.coinValue / coinDrops) * world.stats.coinMult),
      life: 16,
      bobOffset: nextWorldRandom(world) * 6,
    });
  }

  if (e.isSubBoss) {
    world.pickups.push({
      id: world.nextEntityId++,
      kind: 'heal',
      x: e.x + e.w * 0.4,
      y: e.y + e.h * 0.3,
      vx: -90,
      vy: -260,
      value: 35,
      life: 22,
      bobOffset: 0,
    });
    world.pickups.push({
      id: world.nextEntityId++,
      kind: 'special',
      x: e.x + e.w * 0.6,
      y: e.y + e.h * 0.3,
      vx: 90,
      vy: -260,
      value: 35,
      life: 22,
      bobOffset: 1,
    });
  } else if (e.kind === 'elite' || e.kind === 'miniboss' || nextWorldRandom(world) < 0.22) {
    world.pickups.push({
      id: world.nextEntityId++,
      kind: nextWorldRandom(world) < 0.65 ? 'heal' : 'special',
      x: e.x + e.w * 0.5,
      y: e.y + e.h * 0.3,
      vx: (nextWorldRandom(world) - 0.5) * 140,
      vy: -260,
      value: 22,
      life: 18,
      bobOffset: 0,
    });
  }
}

function finalizeEnemyDeath(world: WorldState, idx: number) {
  const e = world.enemies[idx];
  if (!e) return;
  world.enemies.splice(idx, 1);

  spawnParticles(world, e.x + e.w * 0.5, e.y + e.h * 0.65, e.kind === 'boss' ? 24 : 8, '#CBD5E1', 200);

  if (e.isSubBoss) {
    if (world.mode === 'sub_boss_rush') {
      world.activeSubBossId = null;
      world.gemsRun += 1;
      world.bossRushIndex++;
      if (world.bossRushIndex >= SUB_BOSS_ROSTER.length) {
        world.finished = true;
        world.victory = true;
        sound.victory();
      } else {
        const nextEntry = SUB_BOSS_ROSTER[world.bossRushIndex];
        world.chapter = CITY_MAP[nextEntry.cityId];
        world.player.hp = Math.min(world.player.maxHp, world.player.hp + 40);
        world.bannerText = `NEXT LIEUTENANT · ${nextEntry.spawn.name.toUpperCase()} (+40 HP)`;
        world.bannerTimer = 2.5;
        const spawnX = world.player.x < world.width * 0.5 ? 980 : 240;
        const nextSub = spawnEnemy(
          world,
          'miniboss',
          spawnX,
          490,
          200,
          undefined,
          nextEntry.spawn.weakness ?? 'heavy'
        );
        nextSub.isSubBoss = true;
        nextSub.subBossVariant = nextEntry.spawn.variant;
        nextSub.name = nextEntry.spawn.name;
        nextSub.title = nextEntry.spawn.title;
        nextSub.hp = 350;
        nextSub.maxHp = 350;
        nextSub.shielded = isShieldedSubBossVariant(nextEntry.spawn.variant);
        nextSub.maxShieldArmor = 3;
        nextSub.shieldArmor = nextSub.shielded ? 3 : 0;
        nextSub.subPhase = 1;
        nextSub.aiState = 'intro';
        nextSub.aiTimer = 0.8;
        world.activeSubBossId = nextSub.id;
        world.bossIntroTimer = 1.6;
        sound.heal();
      }
      return;
    }

    if (world.mode === 'story' || world.mode === 'time_attack') {
      const leftSealX = world.arenaMinX;
      const rightSealX = world.subBossExitSealX;
      world.activeSubBossId = null;
      world.pendingSubBoss = null;
      world.subBossLockedArena = false;
      world.subBossDefeated = true;
      world.arenaMinX = 0;
      world.arenaMaxX = world.width;
      for (const sx of [leftSealX, rightSealX]) {
        triggerEnergySealBreak(world, sx, 'SEAL BROKEN!', 10, 0.32);
      }
      world.bannerText = `${e.name.toUpperCase()} DEFEATED · SEAL BROKEN! ADVANCE TO ACT III!`;
      world.bannerTimer = 2.6;
    }
  }

  if (e.kind === 'boss') {
    world.activeBossId = null;
    world.bossLockedArena = false;
    world.gemsRun += 1;
    world.player.victoryPoseTimer = 1.1;

    if (world.mode === 'boss_rush') {
      world.bossRushIndex++;
      if (world.bossRushIndex >= world.bossRushCities.length) {
        world.finished = true;
        world.victory = true;
        sound.victory();
      } else {
        const nextCity = world.bossRushCities[world.bossRushIndex];
        world.chapter = nextCity;
        world.player.hp = Math.min(world.player.maxHp, world.player.hp + 45);
        world.bannerText = `NEXT GUARDIAN · ${nextCity.bossName.toUpperCase()} (+45 HP)`;
        world.bannerTimer = 2.5;
        const bossSpawnX = world.player.x < world.width * 0.5 ? 980 : 240;
        spawnEnemy(world, 'boss', bossSpawnX, 490, 200, nextCity.bossId);
        world.bossIntroTimer = 1.6;
        sound.heal();
      }
    } else if (world.mode === 'story' || world.mode === 'time_attack') {
      if (world.mode === 'story' && e.bossId === 'commander_zayd') {
        world.activeCutscene = getVictoryEpilogueCutscene();
        world.cutsceneIndex = 0;
        world.pendingVictoryAfterCutscene = true;
        sound.dialogueBlip(true);
      } else {
        world.finished = true;
        world.victory = true;
        sound.victory();
      }
    }
  }
}

function breakProp(world: WorldState, prop: PropCrate) {
  if (prop.kind === 'merchant' || prop.kind === 'artifact_pedestal') return;
  prop.broken = true;
  if (prop.kind === 'breakable_wall') {
    world.secretRoomsBrokenRun++;
    world.score += 350;
    sound.secretFound();
    sound.shieldCrack();
    addShake(world, 7, 0.2);
    spawnParticles(world, prop.x + prop.w * 0.5, prop.y + prop.h * 0.5, 22, '#D97706', 280, 'spark');
    addFloatingText(world, prop.x + prop.w * 0.5, prop.y - 16, 'SECRET WALL SHATTERED!', '#FACC15', 17);
    for (let i = 0; i < 3; i++) {
      world.pickups.push({
        id: world.nextEntityId++,
        kind: 'coin',
        x: prop.x + prop.w * 0.5,
        y: prop.y + prop.h * 0.5,
        vx: (nextWorldRandom(world) - 0.5) * 190,
        vy: -200 - nextWorldRandom(world) * 90,
        value: 20,
        life: 16,
        bobOffset: i,
      });
    }
  } else if (prop.kind === 'chest') {
    sound.chest();
    if (prop.chestIndex !== undefined && !world.chestsFoundIndices.includes(prop.chestIndex)) {
      world.chestsFoundIndices.push(prop.chestIndex);
    }
    world.score += 450;
    world.gemsRun += 1;
    addFloatingText(world, prop.x + 22, prop.y - 16, 'HIDDEN TREASURE! +1 YAKUT', '#FACC15', 17);
    spawnParticles(world, prop.x + 22, prop.y + 20, 20, '#FACC15', 300, 'spark');
    for (let i = 0; i < 6; i++) {
      world.pickups.push({
        id: world.nextEntityId++,
        kind: 'coin',
        x: prop.x + 22,
        y: prop.y + 10,
        vx: (nextWorldRandom(world) - 0.5) * 240,
        vy: -260 - nextWorldRandom(world) * 140,
        value: 20,
        life: 18,
        bobOffset: i,
      });
    }
  } else if (prop.kind === 'rune_switch') {
    sound.shrineBlessing();
    sound.mechanismActivate();
    addShake(world, 6, 0.18);
    world.score += 320;
    if (prop.switchId) {
      world.activatedSwitches[prop.switchId] = true;
    }
    world.platforms.push({
      x: prop.x + 115,
      y: prop.y - 45,
      w: 230,
      h: 20,
      type: 'oneway',
      surface: 'stone',
      originX: prop.x + 115,
      originY: prop.y - 45,
      vx: 0,
      vy: 0,
      dx: 0,
      dy: 0,
    });
    spawnParticles(world, prop.x + 17, prop.y + 18, 22, '#38BDF8', 280, 'spark', 150);
    spawnParticles(world, prop.x + 225, prop.y - 45, 16, '#FACC15', 220, 'spark', 80);
    addFloatingText(world, prop.x + 17, prop.y - 24, 'ANCIENT RUNE ACTIVATED · BRIDGE RAISED!', '#38BDF8', 16);
    world.pickups.push({
      id: world.nextEntityId++,
      kind: 'gem',
      x: prop.x + 215,
      y: prop.y - 82,
      vx: 0,
      vy: -120,
      value: 1,
      life: 24,
      bobOffset: 0,
    });
    for (let i = 0; i < 3; i++) {
      world.pickups.push({
        id: world.nextEntityId++,
        kind: 'coin',
        x: prop.x + 150 + i * 48,
        y: prop.y - 76,
        vx: (i - 1) * 40,
        vy: -150,
        value: 20,
        life: 22,
        bobOffset: i,
      });
    }
  } else {
    sound.hit(false);
    spawnParticles(world, prop.x + 19, prop.y + 20, 10, '#D97706', 200);
    if (prop.drop === 'heal') {
      world.pickups.push({
        id: world.nextEntityId++,
        kind: 'heal',
        x: prop.x + 19,
        y: prop.y + 10,
        vx: 0,
        vy: -220,
        value: 30,
        life: 18,
        bobOffset: 0,
      });
    } else if (prop.drop === 'special') {
      world.pickups.push({
        id: world.nextEntityId++,
        kind: 'special',
        x: prop.x + 19,
        y: prop.y + 10,
        vx: 0,
        vy: -220,
        value: 40,
        life: 18,
        bobOffset: 0,
      });
    } else if (prop.drop === 'gem') {
      world.pickups.push({
        id: world.nextEntityId++,
        kind: 'gem',
        x: prop.x + 19,
        y: prop.y + 10,
        vx: 0,
        vy: -240,
        value: 1,
        life: 20,
        bobOffset: 0,
      });
    } else {
      for (let i = 0; i < 3; i++) {
        world.pickups.push({
          id: world.nextEntityId++,
          kind: 'coin',
          x: prop.x + 19,
          y: prop.y + 10,
          vx: (nextWorldRandom(world) - 0.5) * 180,
          vy: -220 - nextWorldRandom(world) * 80,
          value: 15,
          life: 16,
          bobOffset: i,
        });
      }
    }
  }
}

function updateEnvZonesAndShrines(world: WorldState, input: InputState, dt: number) {
  const p = world.player;

  // Periodic environmental lightning zones & erupting floor vents
  for (let i = 0; i < world.envZones.length; i++) {
    const z = world.envZones[i];
    if (z.type !== 'lightning_zone' && z.type !== 'vent') continue;
    world.envLightningTimers[i] = (world.envLightningTimers[i] ?? 2.5) - dt;
    if (world.envLightningTimers[i] <= 0) {
      if (z.type === 'lightning_zone') {
        world.envLightningTimers[i] = z.cycleSec ?? 3.6;
        const strikeX = z.x + 28 + nextWorldRandom(world) * Math.max(24, z.w - 90);
        spawnTelegraph(world, 0.72, strikeX, z.y, 34, z.h, '#FACC15', {
          kind: 'laser_beam',
          x: strikeX,
          y: z.y,
          w: 34,
          h: z.h,
          vx: 0,
          vy: 0,
          damage: 18,
          life: 0.36,
          color: '#FACC15',
        });
      } else {
        world.envLightningTimers[i] = z.cycleSec ?? 3.0;
        const isCold = world.chapter.id === 'erzurum';
        const col = isCold ? '#7DD3FC' : '#F59E0B';
        if (Math.abs(p.x - z.x) < 760) sound.ventBurst();
        spawnTelegraph(world, 0.55, z.x + 4, z.y, z.w - 8, z.h, col, {
          kind: 'geyser',
          x: z.x + 4,
          y: z.y,
          w: z.w - 8,
          h: z.h,
          vx: 0,
          vy: 0,
          damage: 18,
          life: 0.65,
          color: col,
        });
      }
    }
  }

  // Collect Secret Artifact Pedestals on overlap
  for (const prop of world.props) {
    if (prop.broken || prop.kind !== 'artifact_pedestal') continue;
    if (rectOverlap(p.x, p.y, p.w, p.h, prop.x - 10, prop.y - 10, prop.w + 20, prop.h + 20)) {
      prop.broken = true;
      if (prop.artifactId && !world.artifactsFoundRun.includes(prop.artifactId)) {
        world.artifactsFoundRun.push(prop.artifactId);
      }
      const artDef = ARTIFACT_DEFS.find((a) => a.id === prop.artifactId);
      world.score += 650;
      world.gemsRun += 1;
      sound.secretFound();
      sound.chest();
      spawnParticles(world, prop.x + prop.w * 0.5, prop.y + prop.h * 0.4, 24, artDef?.color ?? '#FACC15', 300, 'spark');
      addFloatingText(
        world,
        prop.x + prop.w * 0.5,
        prop.y - 22,
        `RELIC FOUND: ${artDef?.name.toUpperCase() ?? 'ARTIFACT'}! (+1 YAKUT)`,
        artDef?.color ?? '#FACC15',
        17
      );
    }
  }

  // Detect nearby Bazaar Merchant Stall
  const nearbyMerchant = world.props.find(
    (pr) =>
      pr.kind === 'merchant' &&
      !pr.broken &&
      Math.abs(p.x + p.w * 0.5 - (pr.x + pr.w * 0.5)) < 85 &&
      Math.abs(p.y + p.h - (pr.y + pr.h)) < 85
  );
  world.nearbyMerchantTitle = nearbyMerchant ? nearbyMerchant.merchantTitle ?? 'Bazaar Merchant' : null;

  if (input.interactPressed && !p.dead && nearbyMerchant && !world.intermissionBreak) {
    world.intermissionBreak = {
      active: true,
      title: nearbyMerchant.merchantTitle ?? 'Traveling Bazaar Merchant',
      nextRoundPreview: 'Rent regional throwing weapons, refill elixirs, or restore HP before the next clash!',
      waveOrRound: world.wave,
      isMerchantOnly: true,
    };
    sound.click();
    return;
  }

  // Interactive Anatolian Field Shrines
  if (input.interactPressed && !p.dead) {
    const shrine = world.shrines.find(
      (s) => !s.used && Math.abs(p.x + p.w * 0.5 - s.x) < 76 && Math.abs(p.y + p.h - s.y) < 76
    );
    if (shrine) {
      if (world.coinsRun >= shrine.cost) {
        world.coinsRun -= shrine.cost;
        shrine.used = true;
        p.hp = Math.min(p.maxHp, p.hp + 55);
        p.special = Math.min(100, p.special + 50);
        p.atkBuffTimer = 35;
        sound.shrineBlessing();
        spawnParticles(world, shrine.x, shrine.y - 36, 22, '#FACC15', 260, 'spark', 180);
        spawnParticles(world, shrine.x, shrine.y - 24, 1, '#10B981', 26, 'ring', 0);
        addFloatingText(world, shrine.x, shrine.y - 64, 'SHRINE BLESSING! +HP +FURY +45% ATK', '#FACC15', 16);
      } else {
        sound.guardClang();
        addFloatingText(world, shrine.x, shrine.y - 54, `NEED ${shrine.cost} AKÇE`, '#94A3B8', 15);
      }
    }
  }
}

function updateTriggersAndBossLock(world: WorldState) {
  const p = world.player;
  for (const tr of world.triggers) {
    if (!tr.triggered && p.x >= tr.x) {
      tr.triggered = true;
      world.bannerText = tr.text;
      world.bannerTimer = 3.2;
    }
  }

  // Act II Sub-Boss Entrance Seal Break & Dynamic Drop-In Spawn
  if (
    (world.mode === 'story' || world.mode === 'time_attack') &&
    !world.subBossSpawned &&
    !world.subBossDefeated &&
    world.pendingSubBoss !== null &&
    p.x >= world.subBossArenaX - 18
  ) {
    const sb = world.pendingSubBoss;
    const { beamCol, coreCol } = getCitySealColors(world.chapter.id);
    world.subBossSpawned = true;
    world.subBossLockedArena = true;
    world.arenaMinX = Math.max(0, world.subBossArenaX - 60);
    world.arenaMaxX = Math.min(world.width, world.subBossExitSealX);
    world.bossIntroTimer = 1.65;
    sound.bossWarn();

    // Shatter the Act II entrance energy seal barrier with screen-shake & particles
    triggerEnergySealBreak(world, world.subBossArenaX, `${sb.name.toUpperCase()} ENTERS!`, 11, 0.36);

    const subBoss = spawnEnemy(world, 'miniboss', sb.x, sb.y, 180, undefined, sb.weakness ?? 'heavy');
    const diffScale = 1 + (world.chapter.order - 1) * 0.14;
    const floorTopY = subBoss.y + subBoss.h;
    subBoss.isSubBoss = true;
    subBoss.subBossVariant = sb.variant;
    subBoss.name = sb.name;
    subBoss.title = sb.title;
    subBoss.hp = Math.round(360 * diffScale);
    subBoss.maxHp = subBoss.hp;
    subBoss.shielded = isShieldedSubBossVariant(sb.variant);
    subBoss.maxShieldArmor = 3;
    subBoss.shieldArmor = subBoss.shielded ? 3 : 0;
    subBoss.subPhase = 1;
    subBoss.baseX = sb.x;
    subBoss.targetY = subBoss.y;
    subBoss.y = -90;
    subBoss.vy = 860;
    subBoss.aiState = 'dropin';
    subBoss.aiTimer = 0.85;
    world.activeSubBossId = subBoss.id;

    // Floor drop-in telegraph & perimeter seal ignition sparks
    spawnTelegraph(world, 0.48, sb.x - 10, floorTopY - 120, subBoss.w + 20, 120, beamCol);
    spawnParticles(world, sb.x + subBoss.w * 0.5, floorTopY, 1, beamCol, 26, 'ring', 0);
    spawnParticles(world, world.arenaMinX, 410, 10, coreCol, 180, 'spark', 20);
    spawnParticles(world, world.subBossExitSealX, 410, 10, coreCol, 180, 'spark', 20);

    if (world.mode === 'story' && !world.subBossCutsceneSeen) {
      world.subBossCutsceneSeen = true;
      world.activeCutscene = getSubBossCutscene(world.chapter, sb.name, sb.title, sb.variant);
      world.cutsceneIndex = 0;
      sound.dialogueBlip(false);
    }
  }

  // Main Boss Arena Lock
  if (
    (world.mode === 'story' || world.mode === 'time_attack') &&
    !world.bossLockedArena &&
    world.activeBossId !== null &&
    p.x >= world.bossArenaX
  ) {
    world.subBossLockedArena = false;
    world.bossLockedArena = true;
    world.arenaMinX = world.bossArenaX - 60;
    world.arenaMaxX = world.width;
    world.bossIntroTimer = 1.6;
    sound.bossWarn();
    const boss = world.enemies.find((e) => e.id === world.activeBossId);
    if (boss) {
      boss.aiState = 'chase';
      boss.aiTimer = 0.6;
    }
    if (world.mode === 'story' && !world.bossCutsceneSeen) {
      world.bossCutsceneSeen = true;
      world.activeCutscene = getGuardianCutscene(world.chapter);
      world.cutsceneIndex = 0;
      sound.dialogueBlip(true);
    }
  }
}

function updateEnemies(world: WorldState, dt: number) {
  const p = world.player;
  const px = p.x + p.w * 0.5;
  const py = p.y + p.h * 0.5;
  const arenaLocked = world.bossLockedArena || world.subBossLockedArena;

  for (let i = world.enemies.length - 1; i >= 0; i--) {
    const e = world.enemies[i];
    e.animTime += dt;
    if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
    if (e.landingSquashTimer && e.landingSquashTimer > 0) {
      e.landingSquashTimer = Math.max(0, e.landingSquashTimer - dt);
    }
    if (e.phaseTransitionTimer && e.phaseTransitionTimer > 0) {
      e.phaseTransitionTimer = Math.max(0, e.phaseTransitionTimer - dt);
    }
    if (e.defendTimer && e.defendTimer > 0) {
      e.defendTimer = Math.max(0, e.defendTimer - dt);
    }
    if (e.guardBrokenTimer > 0) {
      e.guardBrokenTimer = Math.max(0, e.guardBrokenTimer - dt);
      if (e.guardBrokenTimer === 0 && e.aiState !== 'stunned') {
        checkBossEscalationTransitions(world, e);
      }
    }
    if (e.aiCooldown > 0) e.aiCooldown -= dt;
    if (e.alertTimer && e.alertTimer > 0) e.alertTimer = Math.max(0, e.alertTimer - dt);

    if (e.aiState === 'death') {
      if (e.bossId === 'commander_zayd' || e.bossId === 'sultan_nasr') e.animState = 'death';
      e.deathTimer -= dt;
      if (e.kind === 'flying') {
        e.vy = Math.min(MAX_FALL_SPEED, e.vy + GRAVITY * 0.7 * dt);
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.vx *= 1 - dt * 2;
        if (nextWorldRandom(world) < 0.35) {
          spawnParticles(world, e.x + e.w * 0.5, e.y + e.h * 0.5, 1, '#94A3B8', 80, 'circle', -40);
        }
      } else {
        e.vx *= 1 - dt * (e.onGround ? 7 : 1.5);
        applyEnemyPhysics(world, e, dt);
        if ((e.kind === 'boss' || e.isSubBoss) && nextWorldRandom(world) < 0.45) {
          spawnParticles(
            world,
            e.x + nextWorldRandom(world) * e.w,
            e.y + nextWorldRandom(world) * e.h,
            2,
            nextWorldRandom(world) < 0.5 ? '#F59E0B' : '#EF4444',
            180,
            'spark'
          );
        }
      }
      if (e.deathTimer <= 0) {
        finalizeEnemyDeath(world, i);
      }
      continue;
    }

    if (e.hurtTimer > 0) {
      e.hurtTimer = Math.max(0, e.hurtTimer - dt);
      applyEnemyPhysics(world, e, dt);
      if (e.bossId === 'commander_zayd') {
        e.animState = resolveCommanderZaidAnimState(e);
      } else if (e.bossId === 'sultan_nasr') {
        e.animState = resolveSultanNasrAnimState(e);
      }
      continue;
    }
    if (e.staggerTimer > 0) {
      e.staggerTimer -= dt;
      e.vx *= Math.pow(0.84, dt * 60);
      applyEnemyPhysics(world, e, dt);
      if (e.bossId === 'commander_zayd') {
        e.animState = resolveCommanderZaidAnimState(e);
      } else if (e.bossId === 'sultan_nasr') {
        e.animState = resolveSultanNasrAnimState(e);
      }
      continue;
    }

    const ex = e.x + e.w * 0.5;
    const ey = e.y + e.h * 0.5;
    const targetBeacon = world.relicBeacon && e.id % 2 === 0;
    const tx = targetBeacon ? world.relicBeacon!.x + world.relicBeacon!.w * 0.5 : px;
    const ty = targetBeacon ? world.relicBeacon!.y + world.relicBeacon!.h * 0.5 : py;
    const dx = tx - ex;
    const dist = Math.abs(dx);
    const dy = ty - ey;

    if (e.kind === 'boss') {
      const prevGround = Boolean(e.onGround);
      updateBossAI(world, e, dx, dy, dist, dt);
      applyEnemyPhysics(world, e, dt);
      if (e.bossId === 'commander_zayd' || e.bossId === 'sultan_nasr') {
        if (!prevGround && e.onGround) {
          e.landingSquashTimer = 0.24;
          spawnParticles(world, e.x + e.w * 0.5, e.y + e.h - 2, 10, '#F59E0B', 190, 'spark');
          sound.land(true, 'stone');
        }
        e.wasOnGround = e.onGround;
        e.animState =
          e.bossId === 'commander_zayd'
            ? resolveCommanderZaidAnimState(e)
            : resolveSultanNasrAnimState(e);
      }
      continue;
    }

    if (e.kind === 'miniboss') {
      updateMinibossAI(world, e, dx, dist, dt);
      applyEnemyPhysics(world, e, dt);
      continue;
    }

    if (e.aiState === 'stunned') {
      e.aiTimer -= dt;
      e.vx *= 0.85;
      if (e.aiTimer <= 0) e.aiState = 'chase';
      applyEnemyPhysics(world, e, dt);
      continue;
    }

    // Standard + Elite Enemy AI
    const aggroRange =
      e.kind === 'sniper'
        ? 680
        : world.mode === 'story' || world.mode === 'time_attack'
        ? 500
        : 1200;

    if (e.kind === 'flying') {
      e.facing = dx >= 0 ? 1 : -1;
      if (e.aiState === 'patrol') {
        e.vx = Math.cos(e.animTime * 1.4) * 95;
        e.vy = Math.sin(e.animTime * 2.5) * 40;
        if (dist < aggroRange) e.aiState = 'chase';
      } else if (e.aiState === 'chase') {
        const hoverTargetY = py - 115 + Math.sin(e.animTime * 3) * 20;
        e.vx = Math.sign(dx) * 155;
        e.vy = Math.max(-160, Math.min(160, (hoverTargetY - e.y) * 2.5));
        if (dist < 210 && e.aiCooldown <= 0) {
          e.aiState = 'windup';
          e.aiTimer = 0.45;
          e.targetX = px;
          e.targetY = py;
          e.vx = 0;
          e.vy = -40;
        }
      } else if (e.aiState === 'windup') {
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) {
          e.aiState = 'attack';
          e.aiTimer = 0.42;
          e.hasHitPlayerThisSwing = false;
          const angle = Math.atan2(e.targetY - ey, e.targetX - ex);
          e.vx = Math.cos(angle) * 390;
          e.vy = Math.sin(angle) * 390;
        }
      } else if (e.aiState === 'attack') {
        e.aiTimer -= dt;
        if (!e.hasHitPlayerThisSwing && rectOverlap(e.x, e.y, e.w, e.h, p.x, p.y, p.w, p.h)) {
          e.hasHitPlayerThisSwing = true;
          damagePlayer(world, 14, Math.sign(dx) * 200, -240, false);
        }
        if (e.aiTimer <= 0) {
          e.aiState = 'chase';
          e.aiCooldown = 1.4;
        }
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      const flyMinX = (arenaLocked ? world.arenaMinX : 0) + 16;
      const flyMaxX = (arenaLocked ? world.arenaMaxX : world.width) - e.w - 16;
      e.x = Math.max(flyMinX, Math.min(flyMaxX, e.x));
      e.y = Math.max(55, Math.min(Math.min(520, world.height - 160), e.y));
      continue;
    }

    if (e.aiState === 'patrol') {
      const targetOffset = Math.sin(e.animTime * 1.1) * e.patrolRange;
      const desiredX = e.baseX + targetOffset;
      e.vx = Math.sign(desiredX - e.x) * 75;
      if (Math.abs(e.vx) > 5) e.facing = e.vx > 0 ? 1 : -1;
      // Keep patrol enemies on supporting platform ledges
      if (e.onGround) {
        const probeX = e.facing === 1 ? e.x + e.w + 10 : e.x - 10;
        const footY = e.y + e.h;
        const hasFloorAhead = world.platforms.some(
          (pl) =>
            !(pl.type === 'crumble' && pl.respawnTimer && pl.respawnTimer > 0) &&
            probeX >= pl.x &&
            probeX <= pl.x + pl.w &&
            Math.abs(pl.y - footY) <= 14
        );
        if (!hasFloorAhead) {
          e.facing = (-e.facing) as 1 | -1;
          e.vx = e.facing * 75;
        }
      }
      if (dist < aggroRange && Math.abs(dy) < 230) {
        e.aiState = 'chase';
        if (!e.alerted) {
          e.alerted = true;
          e.alertTimer = 0.6;
          sound.enemyAlert();
        }
      }
    } else if (e.aiState === 'chase') {
      e.facing = dx >= 0 ? 1 : -1;
      const moveSpeed =
        e.kind === 'fast'
          ? 245
          : e.kind === 'bomber'
          ? 190
          : e.kind === 'heavy' || e.kind === 'warden'
          ? 112
          : e.kind === 'elite'
          ? 185
          : 140;

      if (e.kind === 'ranged' || e.kind === 'sniper' || e.kind === 'bomber') {
        const minPref = e.kind === 'sniper' ? 260 : e.kind === 'bomber' ? 160 : 190;
        const maxPref = e.kind === 'sniper' ? 500 : e.kind === 'bomber' ? 340 : 360;
        if (dist < minPref) e.vx = -e.facing * (e.kind === 'bomber' ? 175 : 130);
        else if (dist > maxPref) e.vx = e.facing * 145;
        else e.vx = 0;

        if (dist < (e.kind === 'sniper' ? 620 : 460) && Math.abs(dy) < 190 && e.aiCooldown <= 0) {
          e.aiState = 'windup';
          e.aiTimer = e.kind === 'sniper' ? 0.68 : e.kind === 'bomber' ? 0.48 : 0.55;
          e.vx = 0;
          if (e.kind === 'sniper') {
            spawnTelegraph(world, 0.56, Math.min(ex, px), e.y + 18, Math.max(40, Math.abs(px - ex)), 10, '#FACC15');
          }
        }
      } else {
        const attackDist = e.kind === 'heavy' || e.kind === 'warden' ? 72 : 56;
        if (dist > attackDist) {
          e.vx = e.facing * moveSpeed;
        } else if (e.aiCooldown <= 0 && Math.abs(dy) < 85) {
          e.aiState = 'windup';
          e.aiTimer = e.kind === 'fast' ? 0.28 : e.kind === 'heavy' || e.kind === 'warden' ? 0.5 : 0.38;
          e.vx = 0;
        } else {
          e.vx = 0;
        }
      }

      // Prevent grounded enemies from walking straight off ledges during pursuit
      if (e.onGround && e.hurtTimer <= 0 && Math.abs(e.vx) > 5) {
        const dir = Math.sign(e.vx);
        const probeX = dir > 0 ? e.x + e.w + 10 : e.x - 10;
        const footY = e.y + e.h;
        const hasFloorAhead = world.platforms.some(
          (pl) =>
            isPlatformActive(pl) &&
            probeX >= pl.x &&
            probeX <= pl.x + pl.w &&
            Math.abs(getPlatformSurfaceY(pl, probeX) - footY) <= 16
        );
        if (!hasFloorAhead) {
          e.vx = 0;
        }
      }
    } else if (e.aiState === 'windup') {
      e.vx *= 0.8;
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.aiState = 'attack';
        e.hasHitPlayerThisSwing = false;
        if (e.kind === 'ranged' || e.kind === 'sniper') {
          e.aiTimer = 0.24;
          const isSniper = e.kind === 'sniper';
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'bolt',
            x: ex + e.facing * 18,
            y: e.y + 20,
            w: isSniper ? 26 : 18,
            h: isSniper ? 10 : 8,
            vx: e.facing * (isSniper ? 650 : 430),
            vy: 0,
            damage: isSniper ? 20 : 14,
            life: 2.2,
            maxLife: 2.2,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: isSniper ? '#FACC15' : '#EF4444',
          });
        } else if (e.kind === 'bomber') {
          e.aiTimer = 0.3;
          e.vx = -e.facing * 140;
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'barrel',
            x: ex + e.facing * 12,
            y: e.y + 6,
            w: 24,
            h: 24,
            vx: e.facing * Math.max(210, Math.min(390, dist * 0.85)),
            vy: -410,
            damage: 19,
            life: 2.2,
            maxLife: 2.2,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#F59E0B',
          });
        } else if (e.kind === 'warden') {
          e.aiTimer = 0.34;
          e.vx = e.facing * 260;
          addShake(world, 5, 0.12);
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: e.y + e.h - 24,
            w: 24,
            h: 24,
            vx: e.facing * 350,
            vy: 0,
            damage: 17,
            life: 1.15,
            maxLife: 1.15,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#38BDF8',
          });
        } else {
          e.aiTimer = 0.24;
          e.vx = e.facing * (e.kind === 'fast' ? 360 : 220);
        }
      }
    } else if (e.aiState === 'attack') {
      e.aiTimer -= dt;
      if (e.kind !== 'ranged' && e.kind !== 'sniper' && e.kind !== 'bomber' && !e.hasHitPlayerThisSwing) {
        const reach = e.kind === 'warden' ? 62 : 54;
        const hx = e.facing === 1 ? e.x + e.w * 0.3 : e.x - reach + e.w * 0.7;
        const hitboxY = p.slideTimer > 0 ? p.y + p.h - 32 : p.y;
        const hitboxH = p.slideTimer > 0 ? 32 : p.h;
        const hardDmgMult = world.difficulty === 'hard' ? 1.25 : 1;
        const dmg = Math.round(
          (e.kind === 'warden' ? 22 : e.kind === 'heavy' ? 20 : e.kind === 'elite' ? 18 : 13) * hardDmgMult
        );
        if (rectOverlap(hx, e.y + 6, reach, e.h - 10, p.x, hitboxY, p.w, hitboxH)) {
          e.hasHitPlayerThisSwing = true;
          damagePlayer(world, dmg, e.facing * 240, -230, false);
        } else if (
          world.relicBeacon &&
          rectOverlap(hx, e.y + 6, reach, e.h - 10, world.relicBeacon.x, world.relicBeacon.y, world.relicBeacon.w, world.relicBeacon.h)
        ) {
          e.hasHitPlayerThisSwing = true;
          world.relicBeacon.hp = Math.max(0, world.relicBeacon.hp - dmg);
          world.relicBeacon.flashTimer = 0.25;
          sound.hit(false);
          spawnParticles(world, world.relicBeacon.x + world.relicBeacon.w * 0.5, world.relicBeacon.y + 30, 8, '#F43F5E', 180);
          addFloatingText(world, world.relicBeacon.x + world.relicBeacon.w * 0.5, world.relicBeacon.y - 12, `RELIC -${dmg}`, '#F43F5E', 15);
          if (world.relicBeacon.hp <= 0 && !world.finished) {
            world.finished = true;
            world.victory = false;
            sound.defeat();
          }
        }
      }
      if (e.aiTimer <= 0) {
        e.aiState = 'recover';
        e.aiTimer = (e.kind === 'fast' ? 0.3 : 0.45) * (world.difficulty === 'hard' ? 0.8 : 1);
        if (e.kind === 'fast') e.vx = -e.facing * 210;
      }
    } else if (e.aiState === 'recover') {
      e.vx *= 0.86;
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.aiState = 'chase';
        const cdMult = world.difficulty === 'hard' ? 0.72 : 1;
        e.aiCooldown =
          (e.kind === 'fast'
            ? 0.65
            : e.kind === 'sniper'
            ? 1.75
            : e.kind === 'bomber'
            ? 1.65
            : e.kind === 'ranged'
            ? 1.55
            : 1.05) * cdMult;
      }
    }

    applyEnemyPhysics(world, e, dt);
  }
}

function updateMinibossAI(
  world: WorldState,
  e: EnemyEntity,
  dx: number,
  dist: number,
  dt: number
) {
  const p = world.player;
  const ex = e.x + e.w * 0.5;
  const ey = e.y + e.h * 0.5;

  if (e.aiState === 'dropin') {
    e.vx = 0;
    e.facing = dx >= 0 ? 1 : -1;
    e.aiTimer -= dt;
    if (e.onGround || e.aiTimer <= 0) {
      const { beamCol, coreCol } = getCitySealColors(world.chapter.id);
      e.aiState = 'chase';
      e.aiCooldown = 0.45;
      addShake(world, 10, 0.28);
      sound.hit(true);
      spawnParticles(world, ex, e.y + e.h, 1, beamCol, 32, 'ring', 0);
      spawnParticles(world, ex, e.y + e.h - 4, 16, coreCol, 260, 'spark', 110);
      addFloatingText(world, ex, e.y - 16, `${e.name.toUpperCase()}!`, beamCol, 17);
    }
    return;
  }

  if (e.aiState === 'intro') {
    e.vx = 0;
    if (world.subBossLockedArena || world.mode === 'sub_boss_rush') {
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) e.aiState = 'chase';
    }
    return;
  }

  if (e.aiState === 'stunned') {
    e.aiTimer -= dt;
    e.vx *= 0.85;
    if (e.aiTimer <= 0) {
      e.aiState = 'chase';
      checkBossEscalationTransitions(world, e);
    }
    return;
  }

  const variant = e.subBossVariant ?? 'enforcer';
  const sp2 = e.subPhase === 2;
  const isRangedStyle =
    variant === 'harpooner' ||
    variant === 'corsair' ||
    variant === 'frostguard' ||
    variant === 'pharos' ||
    variant === 'cedar_ranger' ||
    variant === 'gilded_corsair' ||
    variant === 'alhambra_guard';
  const baseSpeed =
    variant === 'fang' ||
    variant === 'corsair' ||
    variant === 'stalker' ||
    variant === 'cedar_ranger' ||
    variant === 'gilded_corsair' ||
    variant === 'archway_lancer'
      ? 220
      : variant === 'colossus' ||
        variant === 'enforcer' ||
        variant === 'mamluk' ||
        variant === 'granite_warden' ||
        variant === 'tagus_warden'
      ? 148
      : 172;
  const speed = sp2 ? Math.round(baseSpeed * 1.2) : baseSpeed;
  const minA = world.subBossLockedArena ? world.arenaMinX + 32 : 40;
  const maxA = world.subBossLockedArena ? world.arenaMaxX - 64 : world.width - 70;
  const clampA = (x: number) => Math.max(minA, Math.min(maxA, x));

  if (e.aiState === 'chase') {
    e.facing = dx >= 0 ? 1 : -1;
    e.vx = dist > (isRangedStyle ? 200 : 88) ? e.facing * speed : 0;

    if (e.aiCooldown <= 0 && (dist < 480 || world.subBossLockedArena || world.mode === 'sub_boss_rush')) {
      let next = Math.floor(nextWorldRandom(world) * 3);
      if (next === e.lastAttackVariant) next = (next + 1) % 3;
      e.lastAttackVariant = next;
      e.attackVariant = next;
      e.aiState = 'windup';
      const baseWind = variant === 'fang' ? 0.42 : variant === 'corsair' ? 0.46 : 0.54;
      e.aiTimer = sp2 ? baseWind * 0.8 : baseWind;
      e.vx = 0;
      e.targetX = p.x + p.w * 0.5;
    }
  } else if (e.aiState === 'windup') {
    e.facing = dx >= 0 ? 1 : -1;
    e.aiTimer -= dt;
    if (e.aiTimer <= 0) {
      e.aiState = 'attack';
      e.hasHitPlayerThisSwing = false;
      const v = e.attackVariant;
      const floorY = e.y + e.h;

      if (sp2 && v === 0) {
        // Sub-Boss Phase II Desperation extra cross-bolt follow-up
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'shockwave',
          x: ex,
          y: floorY - 24,
          w: 26,
          h: 24,
          vx: e.facing * 420,
          vy: 0,
          damage: 17,
          life: 1.3,
          maxLife: 1.3,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#F59E0B',
        });
      }

      if (variant === 'enforcer') {
        if (v === 0) {
          e.aiTimer = 0.48;
          e.vx = e.facing * 410;
        } else if (v === 1) {
          e.aiTimer = 0.42;
          for (let k = 0; k < 2; k++) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'barrel',
              x: ex + e.facing * 18,
              y: e.y + 8,
              w: 24,
              h: 24,
              vx: e.facing * (330 + k * 120),
              vy: -260 - k * 75,
              damage: 18,
              life: 2.1,
              maxLife: 2.1,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#F59E0B',
            });
          }
        } else {
          e.aiTimer = 0.52;
          e.vy = -340;
          addShake(world, 6, 0.16);
          for (const dir of [-1, 1]) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'shockwave',
              x: ex,
              y: floorY - 24,
              w: 26,
              h: 24,
              vx: dir * 370,
              vy: 0,
              damage: 19,
              life: 1.4,
              maxLife: 1.4,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#F59E0B',
            });
          }
        }
      } else if (variant === 'sentinel') {
        if (v === 0) {
          e.aiTimer = 0.46;
          e.vx = e.facing * 395;
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 24,
            w: 26,
            h: 24,
            vx: e.facing * 390,
            vy: 0,
            damage: 18,
            life: 1.35,
            maxLife: 1.35,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#C084FC',
          });
        } else if (v === 1) {
          e.aiTimer = 0.5;
          for (let i = 0; i < 3; i++) {
            const dropX = clampA(e.targetX - 110 + i * 110);
            spawnTelegraph(world, 0.54, dropX, 75, 26, floorY - 75, '#C084FC', {
              kind: 'stalactite',
              x: dropX,
              y: 65,
              w: 24,
              h: 38,
              vx: 0,
              vy: 490,
              damage: 19,
              life: 2.0,
              color: '#C084FC',
            });
          }
        } else {
          e.aiTimer = 0.5;
          e.vy = -290;
          const gx = clampA(e.targetX - 24);
          spawnTelegraph(world, 0.55, gx, floorY - 135, 48, 135, '#A855F7', {
            kind: 'geyser',
            x: gx,
            y: floorY - 135,
            w: 48,
            h: 135,
            vx: 0,
            vy: 0,
            damage: 21,
            life: 0.72,
            color: '#C084FC',
          });
        }
      } else if (variant === 'harpooner') {
        if (v === 0) {
          e.aiTimer = 0.4;
          for (let k = 0; k < 3; k++) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'harpoon',
              x: ex + e.facing * 18,
              y: e.y + 14 + k * 14,
              w: 24,
              h: 10,
              vx: e.facing * (450 + k * 30),
              vy: (k - 1) * 32,
              damage: 17,
              life: 2.0,
              maxLife: 2.0,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#38BDF8',
            });
          }
        } else if (v === 1) {
          e.aiTimer = 0.48;
          e.vx = e.facing * 385;
          e.vy = -370;
        } else {
          e.aiTimer = 0.5;
          for (const off of [-75, 75]) {
            const gx = clampA(e.targetX + off - 22);
            spawnTelegraph(world, 0.56, gx, floorY - 130, 44, 130, '#38BDF8', {
              kind: 'geyser',
              x: gx,
              y: floorY - 130,
              w: 44,
              h: 130,
              vx: 0,
              vy: 0,
              damage: 20,
              life: 0.75,
              color: '#38BDF8',
            });
          }
        }
      } else if (variant === 'fang') {
        if (v === 0) {
          e.aiTimer = 0.42;
          e.vx = e.facing * 505;
        } else if (v === 1) {
          e.aiTimer = 0.48;
          e.vx = e.facing * 360;
          e.vy = -410;
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 24,
            w: 26,
            h: 24,
            vx: e.facing * 430,
            vy: 0,
            damage: 18,
            life: 1.25,
            maxLife: 1.25,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#4ADE80',
          });
        } else {
          e.aiTimer = 0.5;
          const lx = clampA(e.targetX - 16);
          spawnTelegraph(world, 0.54, lx, 65, 32, floorY - 65, '#4ADE80', {
            kind: 'laser_beam',
            x: lx,
            y: 65,
            w: 32,
            h: floorY - 65,
            vx: 0,
            vy: 0,
            damage: 21,
            life: 0.44,
            color: '#22C55E',
          });
        }
      } else if (variant === 'vanguard') {
        if (v === 0) {
          e.aiTimer = 0.48;
          e.vx = e.facing * 425;
        } else if (v === 1) {
          e.aiTimer = 0.44;
          for (let i = 0; i < 2; i++) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'missile',
              x: ex + e.facing * 16,
              y: ey - 10 + i * 18,
              w: 22,
              h: 12,
              vx: e.facing * (400 + i * 75),
              vy: (i - 0.5) * 30,
              damage: 19,
              life: 2.2,
              maxLife: 2.2,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#EF4444',
            });
          }
        } else {
          e.aiTimer = 0.52;
          for (const off of [-65, 65]) {
            const lx = clampA(e.targetX + off - 15);
            spawnTelegraph(world, 0.56, lx, 65, 30, floorY - 65, '#EF4444', {
              kind: 'laser_beam',
              x: lx,
              y: 65,
              w: 30,
              h: floorY - 65,
              vx: 0,
              vy: 0,
              damage: 21,
              life: 0.44,
              color: '#EF4444',
            });
          }
        }
      } else if (variant === 'corsair') {
        if (v === 0) {
          e.aiTimer = 0.4;
          e.vx = -e.facing * 240;
          for (let k = 0; k < 3; k++) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'harpoon',
              x: ex + e.facing * 18,
              y: e.y + 14 + k * 14,
              w: 24,
              h: 10,
              vx: e.facing * 470,
              vy: (k - 1) * 34,
              damage: 18,
              life: 2.0,
              maxLife: 2.0,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#0EA5E9',
            });
          }
        } else if (v === 1) {
          e.aiTimer = 0.45;
          e.vx = e.facing * 465;
        } else {
          e.aiTimer = 0.52;
          for (let i = 0; i < 3; i++) {
            const tx = clampA(e.targetX - 115 + i * 115);
            spawnTelegraph(world, 0.56, tx, 75, 32, floorY - 75, '#0EA5E9', {
              kind: 'cannonball',
              x: tx + 2,
              y: 45,
              w: 26,
              h: 26,
              vx: 0,
              vy: 150,
              damage: 21,
              life: 2.1,
              color: '#0EA5E9',
            });
          }
        }
      } else if (variant === 'colossus') {
        if (v === 0) {
          e.aiTimer = 0.52;
          e.vy = -320;
          addShake(world, 7, 0.18);
          for (const dir of [-1, 1]) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'shockwave',
              x: ex,
              y: floorY - 26,
              w: 28,
              h: 26,
              vx: dir * 410,
              vy: 0,
              damage: 20,
              life: 1.45,
              maxLife: 1.45,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#D97706',
            });
          }
        } else if (v === 1) {
          e.aiTimer = 0.52;
          for (let i = 0; i < 3; i++) {
            const dropX = clampA(e.targetX - 120 + i * 120);
            spawnTelegraph(world, 0.55, dropX, 70, 28, floorY - 70, '#D97706', {
              kind: 'stalactite',
              x: dropX,
              y: 60,
              w: 26,
              h: 40,
              vx: 0,
              vy: 510,
              damage: 21,
              life: 2.0,
              color: '#D97706',
            });
          }
        } else {
          e.aiTimer = 0.54;
          e.vx = e.facing * 330;
          const lx = clampA(e.targetX - 19);
          spawnTelegraph(world, 0.58, lx, 65, 38, floorY - 65, '#FACC15', {
            kind: 'laser_beam',
            x: lx,
            y: 65,
            w: 38,
            h: floorY - 65,
            vx: 0,
            vy: 0,
            damage: 22,
            life: 0.45,
            color: '#F59E0B',
          });
        }
      } else if (variant === 'frostguard') {
        // frostguard (Erzurum)
        if (v === 0) {
          e.aiTimer = 0.42;
          for (let k = 0; k < 3; k++) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'ice_spike',
              x: ex + e.facing * 18,
              y: e.y + 14 + k * 14,
              w: 24,
              h: 12,
              vx: e.facing * 470,
              vy: (k - 1) * 32,
              damage: 19,
              life: 2.0,
              maxLife: 2.0,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#7DD3FC',
            });
          }
        } else if (v === 1) {
          e.aiTimer = 0.52;
          for (let i = 0; i < 3; i++) {
            const dropX = clampA(e.targetX - 120 + i * 120);
            spawnTelegraph(world, 0.54, dropX, 65, 26, floorY - 65, '#7DD3FC', {
              kind: 'ice_spike',
              x: dropX,
              y: 55,
              w: 24,
              h: 40,
              vx: -10,
              vy: 530,
              damage: 21,
              life: 2.1,
              color: '#7DD3FC',
            });
          }
        } else {
          e.aiTimer = 0.52;
          e.vx = e.facing * 415;
          const gx = clampA(e.targetX - 24);
          spawnTelegraph(world, 0.56, gx, floorY - 135, 48, 135, '#7DD3FC', {
            kind: 'geyser',
            x: gx,
            y: floorY - 135,
            w: 48,
            h: 135,
            vx: 0,
            vy: 0,
            damage: 22,
            life: 0.78,
            color: '#7DD3FC',
          });
        }
      } else if (variant === 'mamluk') {
        if (v === 0) {
          e.aiTimer = 0.46;
          e.vx = e.facing * 440;
        } else if (v === 1) {
          e.aiTimer = 0.44;
          for (let k = 0; k < 2; k++) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'blade',
              x: ex + e.facing * 18,
              y: e.y + 12 + k * 16,
              w: 22,
              h: 22,
              vx: e.facing * (410 + k * 80),
              vy: (k - 0.5) * 35,
              damage: 18,
              life: 2.0,
              maxLife: 2.0,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#F59E0B',
            });
          }
        } else {
          e.aiTimer = 0.52;
          e.vy = -330;
          addShake(world, 6, 0.16);
          for (const dir of [-1, 1]) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'shockwave',
              x: ex,
              y: floorY - 24,
              w: 28,
              h: 24,
              vx: dir * 390,
              vy: 0,
              damage: 19,
              life: 1.4,
              maxLife: 1.4,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#F59E0B',
            });
          }
        }
      } else if (variant === 'stalker') {
        if (v === 0) {
          e.aiTimer = 0.42;
          e.vx = e.facing * 510;
        } else if (v === 1) {
          e.aiTimer = 0.48;
          e.vx = e.facing * 370;
          e.vy = -390;
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 24,
            w: 26,
            h: 24,
            vx: e.facing * 430,
            vy: 0,
            damage: 19,
            life: 1.35,
            maxLife: 1.35,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#EAB308',
          });
        } else {
          e.aiTimer = 0.5;
          for (let i = 0; i < 3; i++) {
            const dropX = clampA(e.targetX - 110 + i * 110);
            spawnTelegraph(world, 0.54, dropX, 75, 26, floorY - 75, '#EAB308', {
              kind: 'stalactite',
              x: dropX,
              y: 65,
              w: 24,
              h: 38,
              vx: 0,
              vy: 500,
              damage: 20,
              life: 2.0,
              color: '#EAB308',
            });
          }
        }
      } else if (variant === 'anubis') {
        if (v === 0) {
          e.aiTimer = 0.5;
          e.vx = e.facing * 390;
          for (const dir of [-1, 1]) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'shockwave',
              x: ex,
              y: floorY - 26,
              w: 28,
              h: 26,
              vx: dir * 400,
              vy: 0,
              damage: 20,
              life: 1.4,
              maxLife: 1.4,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#EC4899',
            });
          }
        } else if (v === 1) {
          e.aiTimer = 0.52;
          for (const off of [-70, 70]) {
            const lx = clampA(e.targetX + off - 15);
            spawnTelegraph(world, 0.56, lx, 65, 30, floorY - 65, '#FACC15', {
              kind: 'laser_beam',
              x: lx,
              y: 65,
              w: 30,
              h: floorY - 65,
              vx: 0,
              vy: 0,
              damage: 22,
              life: 0.44,
              color: '#F59E0B',
            });
          }
        } else {
          e.aiTimer = 0.52;
          const gx = clampA(e.targetX - 24);
          spawnTelegraph(world, 0.55, gx, floorY - 135, 48, 135, '#EC4899', {
            kind: 'geyser',
            x: gx,
            y: floorY - 135,
            w: 48,
            h: 135,
            vx: 0,
            vy: 0,
            damage: 22,
            life: 0.74,
            color: '#EC4899',
          });
        }
      } else if (variant === 'ghassan') {
        // Damascus Caravan Emir Ghassan
        if (v === 0) {
          e.aiTimer = 0.44;
          e.vx = e.facing * 490;
        } else if (v === 1) {
          e.aiTimer = 0.44;
          for (let k = 0; k < 3; k++) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'blade',
              x: ex + e.facing * 18,
              y: e.y + 12 + k * 14,
              w: 22,
              h: 22,
              vx: e.facing * (430 + k * 55),
              vy: (k - 1) * 34,
              damage: 19,
              life: 2.0,
              maxLife: 2.0,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#10B981',
            });
          }
        } else {
          e.aiTimer = 0.48;
          for (let k = 0; k < 2; k++) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'barrel',
              x: ex + e.facing * 16,
              y: e.y + 8,
              w: 24,
              h: 24,
              vx: e.facing * (310 + k * 135),
              vy: -310 - k * 60,
              damage: 20,
              life: 2.1,
              maxLife: 2.1,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#F59E0B',
            });
          }
        }
      } else if (variant === 'rampart_warden') {
        // Jerusalem Rampart Warden Talha
        if (v === 0) {
          e.aiTimer = 0.5;
          e.vx = e.facing * 415;
          for (const dir of [-1, 1]) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'shockwave',
              x: ex,
              y: floorY - 26,
              w: 28,
              h: 26,
              vx: dir * 410,
              vy: 0,
              damage: 20,
              life: 1.4,
              maxLife: 1.4,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#FACC15',
            });
          }
        } else if (v === 1) {
          e.aiTimer = 0.52;
          for (const off of [-75, 75]) {
            const lx = clampA(e.targetX + off - 16);
            spawnTelegraph(world, 0.54, lx, 65, 32, floorY - 65, '#FACC15', {
              kind: 'laser_beam',
              x: lx,
              y: 65,
              w: 32,
              h: floorY - 65,
              vx: 0,
              vy: 0,
              damage: 22,
              life: 0.45,
              color: '#FACC15',
            });
          }
        } else {
          e.aiTimer = 0.46;
          e.vx = -e.facing * 200;
          for (let k = 0; k < 3; k++) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'missile',
              x: ex + e.facing * 16,
              y: e.y + 14 + k * 14,
              w: 24,
              h: 12,
              vx: e.facing * (440 + k * 45),
              vy: (k - 1) * 30,
              damage: 20,
              life: 2.1,
              maxLife: 2.1,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#FACC15',
            });
          }
        }
      } else if (variant === 'siq_sentinel') {
        // Petra Siq Stone Sentinel
        if (v === 0) {
          e.aiTimer = 0.52;
          e.vy = -340;
          addShake(world, 8, 0.2);
          for (const dir of [-1, 1]) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'shockwave',
              x: ex,
              y: floorY - 26,
              w: 30,
              h: 26,
              vx: dir * 435,
              vy: 0,
              damage: 22,
              life: 1.5,
              maxLife: 1.5,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#FB7185',
            });
          }
        } else if (v === 1) {
          e.aiTimer = 0.52;
          for (let i = 0; i < 3; i++) {
            const dropX = clampA(e.targetX - 125 + i * 125);
            spawnTelegraph(world, 0.52, dropX, 70, 28, floorY - 70, '#FB7185', {
              kind: 'stalactite',
              x: dropX,
              y: 60,
              w: 28,
              h: 40,
              vx: 0,
              vy: 540,
              damage: 22,
              life: 2.0,
              color: '#FB7185',
            });
          }
        } else {
          e.aiTimer = 0.54;
          e.vx = e.facing * 360;
          const gx = clampA(e.targetX - 24);
          spawnTelegraph(world, 0.54, gx, floorY - 145, 48, 145, '#2DD4BF', {
            kind: 'geyser',
            x: gx,
            y: floorY - 145,
            w: 48,
            h: 145,
            vx: 0,
            vy: 0,
            damage: 23,
            life: 0.78,
            color: '#2DD4BF',
          });
        }
      } else if (variant === 'sanctum_vanguard') {
        // Chapter 18 Sanctum Crimson Warden
        if (v === 0) {
          e.aiTimer = 0.48;
          e.vx = e.facing * (sp2 ? 500 : 410);
          addShake(world, 8, 0.22);
          for (const dir of [-1, 1]) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'blade',
              x: ex + dir * 16,
              y: e.y + 22,
              w: 22,
              h: 22,
              vx: dir * 450,
              vy: 0,
              damage: 22,
              life: 1.9,
              maxLife: 1.9,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#DC2626',
            });
          }
        } else if (v === 1) {
          e.aiTimer = 0.52;
          const count = sp2 ? 3 : 2;
          for (let i = 0; i < count; i++) {
            const lx = clampA(e.targetX - 95 + i * 95);
            spawnTelegraph(world, 0.52, lx, 65, 34, floorY - 65, '#DC2626', {
              kind: 'laser_beam',
              x: lx,
              y: 65,
              w: 34,
              h: floorY - 65,
              vx: 0,
              vy: 0,
              damage: 23,
              life: 0.46,
              color: '#EF4444',
            });
          }
        } else {
          e.aiTimer = 0.54;
          e.vy = -370;
          e.vx = e.facing * 350;
          for (const dir of [-1, 1]) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'shockwave',
              x: ex,
              y: floorY - 26,
              w: 30,
              h: 26,
              vx: dir * 470,
              vy: 0,
              damage: 23,
              life: 1.5,
              maxLife: 1.5,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#FACC15',
            });
          }
        }
      } else if (variant === 'granite_warden') {
        if (v === 0) {
          e.aiTimer = 0.48;
          e.vx = e.facing * (sp2 ? 430 : 350);
          sound.bossWarn();
        } else if (v === 1) {
          e.aiTimer = 0.56;
          e.vx = 0;
          const count = sp2 ? 3 : 2;
          for (let k = 0; k < count; k++) {
            const tx = clampA(e.targetX + (k - (count - 1) * 0.5) * 95);
            spawnTelegraph(world, 0.52, tx, 60, 28, floorY - 60, '#F59E0B', {
              kind: 'stalactite',
              x: tx,
              y: 55,
              w: 28,
              h: 42,
              vx: 0,
              vy: 560,
              damage: 21,
              life: 2.2,
              color: '#F59E0B',
            });
          }
        } else {
          e.aiTimer = 0.54;
          e.vx = e.facing * 260;
          e.vy = -340;
          const gx = clampA(e.targetX - 24);
          spawnTelegraph(world, 0.52, gx, floorY - 140, 48, 140, '#38BDF8', {
            kind: 'geyser',
            x: gx,
            y: floorY - 140,
            w: 48,
            h: 140,
            vx: 0,
            vy: 0,
            damage: 22,
            life: 0.74,
            color: '#38BDF8',
          });
        }
      } else if (variant === 'cedar_ranger') {
        if (v === 0) {
          e.aiTimer = 0.42;
          e.vx = -e.facing * 250;
          const count = sp2 ? 4 : 3;
          for (let k = 0; k < count; k++) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'harpoon',
              x: ex + e.facing * 18,
              y: e.y + 12 + k * 12,
              w: 24,
              h: 10,
              vx: e.facing * 510,
              vy: (k - (count - 1) * 0.5) * 32,
              damage: 19,
              life: 2.1,
              maxLife: 2.1,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#22C55E',
            });
          }
        } else if (v === 1) {
          e.aiTimer = 0.48;
          e.vx = e.facing * 430;
          e.vy = -410;
        } else {
          e.aiTimer = 0.52;
          const lx = clampA(e.targetX - 18);
          spawnTelegraph(world, 0.54, lx, 65, 36, floorY - 65, '#34D399', {
            kind: 'laser_beam',
            x: lx,
            y: 65,
            w: 36,
            h: floorY - 65,
            vx: 0,
            vy: 0,
            damage: 22,
            life: 0.44,
            color: '#22C55E',
          });
        }
      } else if (variant === 'archway_lancer') {
        if (v === 0) {
          e.aiTimer = 0.44;
          e.vx = e.facing * (sp2 ? 470 : 410);
          sound.swing(2);
        } else if (v === 1) {
          e.aiTimer = 0.48;
          e.vy = -420;
          e.vx = e.facing * 320;
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 24,
            w: 26,
            h: 24,
            vx: e.facing * 430,
            vy: 0,
            damage: 20,
            life: 1.35,
            maxLife: 1.35,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#F59E0B',
          });
        } else {
          e.aiTimer = 0.5;
          const lx = clampA(e.targetX - 18);
          spawnTelegraph(world, 0.5, lx, 70, 36, floorY - 70, '#F59E0B', {
            kind: 'laser_beam',
            x: lx,
            y: 70,
            w: 36,
            h: floorY - 70,
            vx: 0,
            vy: 0,
            damage: 22,
            life: 0.42,
            color: '#D97706',
          });
        }
      } else if (variant === 'gilded_corsair') {
        if (v === 0) {
          e.aiTimer = 0.44;
          e.vx = -e.facing * 220;
          const count = sp2 ? 4 : 3;
          for (let k = 0; k < count; k++) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'harpoon',
              x: ex + e.facing * 18,
              y: e.y + 12 + k * 12,
              w: 24,
              h: 10,
              vx: e.facing * 500,
              vy: (k - (count - 1) * 0.5) * 34,
              damage: 19,
              life: 2.0,
              maxLife: 2.0,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#FACC15',
            });
          }
        } else if (v === 1) {
          e.aiTimer = 0.48;
          e.vy = -410;
          e.vx = e.facing * 420;
        } else {
          e.aiTimer = 0.54;
          e.vx = 0;
          const count = sp2 ? 3 : 2;
          for (let k = 0; k < count; k++) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'cannonball',
              x: ex + e.facing * 14,
              y: e.y + 6,
              w: 22,
              h: 22,
              vx: e.facing * (250 + k * 95),
              vy: -430 - k * 35,
              damage: 22,
              life: 2.2,
              maxLife: 2.2,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#F59E0B',
            });
          }
        }
      } else if (variant === 'tagus_warden') {
        if (v === 0) {
          e.aiTimer = 0.48;
          e.vx = e.facing * (sp2 ? 420 : 350);
          sound.bossWarn();
        } else if (v === 1) {
          e.aiTimer = 0.54;
          e.vx = 0;
          const count = sp2 ? 3 : 2;
          for (let k = 0; k < count; k++) {
            const tx = clampA(e.targetX + (k - (count - 1) * 0.5) * 95);
            spawnTelegraph(world, 0.5, tx, 60, 28, floorY - 60, '#F97316', {
              kind: 'stalactite',
              x: tx,
              y: 55,
              w: 28,
              h: 40,
              vx: 0,
              vy: 560,
              damage: 22,
              life: 2.2,
              color: '#EA580C',
            });
          }
        } else {
          e.aiTimer = 0.54;
          e.vy = -340;
          e.vx = e.facing * 260;
          for (const dir of [-1, 1]) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'shockwave',
              x: ex,
              y: floorY - 26,
              w: 30,
              h: 26,
              vx: dir * 440,
              vy: 0,
              damage: 22,
              life: 1.45,
              maxLife: 1.45,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#F97316',
            });
          }
        }
      } else if (variant === 'alhambra_guard') {
        if (v === 0) {
          e.aiTimer = 0.46;
          e.vx = e.facing * (sp2 ? 460 : 395);
          sound.swing(3);
        } else if (v === 1) {
          e.aiTimer = 0.44;
          e.vx = -e.facing * 210;
          const count = sp2 ? 4 : 3;
          for (let k = 0; k < count; k++) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'bolt',
              x: ex + e.facing * 18,
              y: e.y + 12 + k * 12,
              w: 24,
              h: 10,
              vx: e.facing * 520,
              vy: (k - (count - 1) * 0.5) * 38,
              damage: 20,
              life: 2.0,
              maxLife: 2.0,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#FACC15',
            });
          }
        } else {
          e.aiTimer = 0.52;
          const lx = clampA(e.targetX - 18);
          spawnTelegraph(world, 0.52, lx, 65, 36, floorY - 65, '#FACC15', {
            kind: 'laser_beam',
            x: lx,
            y: 65,
            w: 36,
            h: floorY - 65,
            vx: 0,
            vy: 0,
            damage: 24,
            life: 0.45,
            color: '#EAB308',
          });
        }
      } else {
        // pharos (Alexandria) & fallback
        if (v === 0) {
          e.aiTimer = 0.42;
          e.vx = -e.facing * 230;
          for (let k = 0; k < 3; k++) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'harpoon',
              x: ex + e.facing * 18,
              y: e.y + 14 + k * 14,
              w: 24,
              h: 10,
              vx: e.facing * 475,
              vy: (k - 1) * 34,
              damage: 19,
              life: 2.0,
              maxLife: 2.0,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#06B6D4',
            });
          }
        } else if (v === 1) {
          e.aiTimer = 0.48;
          e.vx = e.facing * 440;
          e.vy = -380;
        } else {
          e.aiTimer = 0.54;
          const lx = clampA(e.targetX - 18);
          spawnTelegraph(world, 0.56, lx, 65, 36, floorY - 65, '#38BDF8', {
            kind: 'laser_beam',
            x: lx,
            y: 65,
            w: 36,
            h: floorY - 65,
            vx: 0,
            vy: 0,
            damage: 22,
            life: 0.46,
            color: '#06B6D4',
          });
        }
      }
    }
  } else if (e.aiState === 'attack') {
    e.aiTimer -= dt;
    if (!e.hasHitPlayerThisSwing && rectOverlap(e.x - 8, e.y + 4, e.w + 16, e.h - 8, p.x, p.y, p.w, p.h)) {
      e.hasHitPlayerThisSwing = true;
      damagePlayer(world, 20, Math.sign(dx || 1) * 260, -240, false);
    }
    if (e.aiTimer <= 0) {
      e.aiState = 'recover';
      e.aiTimer = e.attackVariant === 2 ? 0.95 : 0.55;
      if (e.shielded && e.attackVariant === 2) {
        e.guardBrokenTimer = 1.0;
      }
    }
  } else if (e.aiState === 'recover') {
    e.vx *= 0.85;
    e.aiTimer -= dt;
    if (e.aiTimer <= 0) {
      e.aiState = 'chase';
      e.aiCooldown = e.subPhase === 2 ? 0.52 : 0.85;
    }
  }

  if (e.isSubBoss && world.subBossLockedArena) {
    const minS = world.arenaMinX + 16;
    const maxS = world.arenaMaxX - e.w - 16;
    if (e.x < minS) {
      e.x = minS;
      e.vx = Math.abs(e.vx);
    } else if (e.x > maxS) {
      e.x = maxS;
      e.vx = -Math.abs(e.vx);
    }
  }
}

function updateFlyingBossAI(
  world: WorldState,
  e: EnemyEntity,
  dx: number,
  dy: number,
  dist: number,
  dt: number
) {
  if (!e.bossId || !isFlyingBossId(e.bossId)) return;
  const p = world.player;
  const ex = e.x + e.w * 0.5;
  const ey = e.y + e.h * 0.5;
  const px = p.x + p.w * 0.5;
  const py = p.y + p.h * 0.5;
  const prof = FLYING_BOSS_PROFILES[e.bossId];
  const minB = world.mode === 'boss_rush' ? 32 : world.bossArenaX - 24;
  const maxB = world.width - e.w - 32;
  const floorY = getArenaFloorY(world, ex);
  const minFlyY = 72;
  const maxAirHoverY = Math.max(minFlyY + 24, floorY - e.h - 68);
  const p2p = e.phase >= 2;
  const p3p = e.phase >= 3;
  const p4 = e.phase === 4;

  if (e.aiState === 'intro') {
    e.vx = 0;
    const baseHover = Math.max(minFlyY, Math.min(maxAirHoverY, floorY - e.h - prof.baseHoverAlt));
    e.flightHoverY = baseHover;
    e.vy = (baseHover + Math.sin(e.animTime * 3.2) * 14 - e.y) * 4;
    if (world.mode === 'boss_rush' || world.bossLockedArena) {
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) e.aiState = 'chase';
    }
    return;
  }

  // Wind trail particles during swift movement or diving
  e.flightTrailTimer = (e.flightTrailTimer ?? 0) - dt;
  const spdMag = Math.hypot(e.vx, e.vy);
  if (
    (e.flightState === 'diving' || e.flightState === 'takeoff' || (e.flightState === 'airborne' && spdMag > 185)) &&
    e.flightTrailTimer <= 0
  ) {
    e.flightTrailTimer = 0.065;
    spawnParticles(world, ex - e.facing * 18, ey, 2, prof.auraColor, 95, 'spark', 0);
  }

  // Crash-landing & Staggered Punish Window
  if (e.aiState === 'stunned') {
    e.aiTimer -= dt;
    e.groundedTimer = Math.max(0, (e.groundedTimer ?? 0) - dt);
    if (e.flightState === 'landing' && e.onGround) {
      e.flightState = 'grounded';
      addShake(world, 7, 0.2);
      sound.land(true, 'stone');
      spawnParticles(world, ex, floorY - 4, 14, prof.auraColor, 240, 'spark');
      spawnParticles(world, ex, floorY - 4, 1, prof.wingSecondary, 28, 'ring', 0);
      addFloatingText(world, ex, e.y - 14, 'GROUNDED · PUNISH!', prof.wingSecondary, 16);
    }
    if (e.onGround) {
      e.vx *= Math.pow(0.84, dt * 60);
    }
    if (e.aiTimer <= 0) {
      e.aiState = 'chase';
      checkBossEscalationTransitions(world, e);
    }
    return;
  }

  BossAbilitySystem.tickUpdate(world, e, dt, BOSS_ABILITY_CALLBACKS);

  // Telegraphed Wing-Surge Takeoff back into sky
  if (e.flightState === 'takeoff') {
    e.flightTimer = Math.max(0, (e.flightTimer ?? 0) - dt);
    const targetAscentY = Math.max(minFlyY, Math.min(maxAirHoverY, floorY - e.h - prof.baseHoverAlt));
    e.flightHoverY = targetAscentY;
    e.facing = dx >= 0 ? 1 : -1;
    e.vx = (ex < minB + 90 ? 1 : ex > maxB - 60 ? -1 : 0) * 140;
    e.vy = Math.max(-440, Math.min(-180, (targetAscentY - e.y) * 5.2));
    if (e.flightTimer <= 0 || e.y <= targetAscentY + 12) {
      e.flightState = 'airborne';
      e.wingPoise = e.maxWingPoise ?? prof.maxWingPoise;
      e.aiState = 'chase';
      e.aiCooldown = Math.max(0.42, e.phase >= 3 ? 0.45 : 0.72);
      e.activeAbilityName = p4 ? 'Ascendant Finale' : p3p ? 'Tempest Ascent' : 'Sky Sovereignty';
      spawnParticles(world, ex, e.y + e.h, 12, prof.wingSecondary, 220, 'spark', 60);
    }
    return;
  }

  // Grounded Temporary Combat / Punish Phase
  if (e.flightState === 'grounded') {
    e.groundedTimer = Math.max(0, (e.groundedTimer ?? 0) - dt);
    if (e.aiState === 'chase') {
      e.facing = dx >= 0 ? 1 : -1;
      if (e.groundedTimer <= 0) {
        // Trigger Wing-Surge Takeoff!
        e.flightState = 'takeoff';
        e.flightTimer = 0.46;
        e.vy = -340;
        e.vx = 0;
        e.activeAbilityName = 'Wing-Surge Takeoff';
        sound.dash();
        spawnParticles(world, ex, floorY - 4, 14, prof.auraColor, 260, 'spark', 120);
        spawnParticles(world, ex, floorY - 4, 1, prof.wingSecondary, 30, 'ring', 0);
        return;
      }
      const gSpeed = p3p ? 225 : p2p ? 190 : 155;
      e.vx = dist > 92 ? e.facing * gSpeed : 0;
      if (e.aiCooldown <= 0) {
        e.attackVariant = 4; // Grounded sweeping strike
        e.lastAttackVariant = 4;
        e.aiState = 'windup';
        e.aiTimer = p3p ? 0.44 : 0.56;
        e.vx = 0;
        e.activeAbilityName = 'Grounded Wing Cleave';
        sound.bossWarn();
      }
    } else if (e.aiState === 'windup') {
      e.facing = dx >= 0 ? 1 : -1;
      e.vx *= 0.8;
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.aiState = 'attack';
        e.aiTimer = 0.42;
        e.hasHitPlayerThisSwing = false;
        e.vx = e.facing * (p3p ? 470 : 380);
        addShake(world, 6, 0.16);
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 26,
            w: 28,
            h: 26,
            vx: dir * (p3p ? 460 : 380),
            vy: 0,
            damage: p3p ? 22 : 18,
            life: 1.3,
            maxLife: 1.3,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: prof.projectileColor,
          });
        }
      }
    } else if (e.aiState === 'attack') {
      e.aiTimer -= dt;
      if (!e.hasHitPlayerThisSwing && rectOverlap(e.x - 10, e.y, e.w + 20, e.h, p.x, p.y, p.w, p.h)) {
        e.hasHitPlayerThisSwing = true;
        damagePlayer(world, p3p ? 24 : 19, Math.sign(dx || 1) * 300, -260, false);
      }
      if (e.aiTimer <= 0) {
        e.aiState = 'recover';
        e.aiTimer = p3p ? 0.55 : 0.72;
      }
    } else if (e.aiState === 'recover') {
      e.vx *= Math.pow(0.84, dt * 60);
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.aiState = 'chase';
        e.aiCooldown = p3p ? 0.55 : 0.85;
      }
    }
    return;
  }

  // Airborne / Diving Loop
  const phaseSpeedMult = p4 ? 1.48 : p3p ? 1.32 : p2p ? 1.16 : 1.0;
  const flySpd = prof.flightSpeedBase * phaseSpeedMult;

  if (e.aiState === 'chase') {
    e.facing = dx >= 0 ? 1 : -1;
    // Smart Spacing + Edge Avoidance + Phase Dynamic Altitude
    const desiredAlt =
      e.phase === 1
        ? prof.baseHoverAlt + Math.sin(e.animTime * 2.2) * 20
        : e.phase === 2
        ? (Math.sin(e.animTime * 1.35) > 0 ? 105 : 195) + Math.sin(e.animTime * 3.1) * 22
        : 115 + Math.sin(e.animTime * 2.7) * 78;
    const clampedHover = Math.max(minFlyY, Math.min(maxAirHoverY, floorY - e.h - desiredAlt));
    e.flightHoverY = clampedHover;

    const sideSign = ex > px ? 1 : -1;
    let desiredX = px + sideSign * (p3p ? prof.preferredSpacingX * 0.85 : prof.preferredSpacingX);
    if (p3p) {
      desiredX += Math.sin(e.animTime * 2.1) * 75;
    }
    desiredX = Math.max(minB + 48, Math.min(maxB - 48, desiredX));

    const moveDx = desiredX - ex + e.w * 0.5;
    const targetVx = Math.abs(moveDx) > 14 ? Math.max(-flySpd, Math.min(flySpd, moveDx * 2.4)) : 0;
    const targetVy = Math.max(-230, Math.min(230, (clampedHover - e.y) * 3.8));
    e.vx += (targetVx - e.vx) * (1 - Math.exp(-8 * dt));
    e.vy += (targetVy - e.vy) * (1 - Math.exp(-8 * dt));

    if (e.aiCooldown <= 0) {
      // Non-repetitive variant selection tailored to distance & phase
      const pool: number[] = p2p ? [0, 1, 2, 3] : [0, 1, 2];
      const candidates = pool.filter((v) => v !== e.lastAttackVariant);
      let chosen = candidates[Math.floor(nextWorldRandom(world) * candidates.length)] ?? 0;
      if (dist > 360 && chosen === 1 && candidates.includes(0)) {
        chosen = 0; // Prefer ranged volley from across the arena before diving
      }
      e.lastAttackVariant = chosen;
      e.attackVariant = chosen;
      e.aiState = 'windup';
      e.vx *= 0.25;
      e.vy = -45; // Subtle anticipation lift!
      e.targetX = px;
      e.targetY = py;
      e.diveTargetX = Math.max(minB + e.w * 0.5, Math.min(maxB + e.w * 0.5, px));
      e.diveTargetY = floorY - e.h;

      if (chosen === 0) {
        e.activeAbilityName = 'Aerial Tempest Volley';
        e.aiTimer = p4 ? 0.36 : p3p ? 0.42 : p2p ? 0.5 : 0.6;
      } else if (chosen === 1) {
        e.activeAbilityName = 'Meteor Wing Dive';
        e.aiTimer = p4 ? 0.46 : p3p ? 0.54 : p2p ? 0.62 : 0.72;
        const zoneW = 92;
        const zx = Math.max(minB, Math.min(maxB + e.w - zoneW, (e.diveTargetX ?? px) - zoneW * 0.5));
        spawnTelegraph(world, e.aiTimer, zx, floorY - 36, zoneW, 36, '#EF4444');
      } else if (chosen === 2) {
        e.activeAbilityName = 'Skyline Wing Dash';
        e.aiTimer = p4 ? 0.38 : p3p ? 0.46 : 0.56;
        // Pre-position slightly lower for a sweepable sky pass
        e.vy = Math.max(-180, Math.min(220, (floorY - e.h - 92 - e.y) * 4));
      } else {
        e.activeAbilityName = 'Celestial Hazard Rain';
        e.aiTimer = p4 ? 0.44 : p3p ? 0.52 : 0.6;
        e.vy = -120;
      }
      sound.bossWarn();
    }
  } else if (e.aiState === 'windup') {
    e.facing = dx >= 0 ? 1 : -1;
    e.vx *= Math.pow(0.84, dt * 60);
    if (e.attackVariant === 2) {
      const sweepY = Math.max(minFlyY, floorY - e.h - 86);
      e.vy = (sweepY - e.y) * 4.5;
    } else if (e.attackVariant === 3) {
      const highY = Math.max(minFlyY, floorY - e.h - 205);
      e.vy = (highY - e.y) * 3.5;
    } else {
      e.vy *= Math.pow(0.84, dt * 60);
    }
    e.aiTimer -= dt;
    if (e.aiTimer <= 0) {
      e.aiState = 'attack';
      e.hasHitPlayerThisSwing = false;
      executeFlyingBossAttack(world, e, prof);
    }
  } else if (e.aiState === 'attack') {
    e.aiTimer -= dt;
    // Handle dive slam landing transition!
    if (e.flightState === 'diving') {
      if (!e.hasHitPlayerThisSwing && rectOverlap(e.x - 10, e.y, e.w + 20, e.h, p.x, p.y, p.w, p.h)) {
        e.hasHitPlayerThisSwing = true;
        damagePlayer(world, p3p ? 26 : 21, Math.sign(dx || 1) * 340, -290, false);
      }
      if (e.onGround || e.y + e.h >= floorY - 3 || e.aiTimer <= 0) {
        e.y = floorY - e.h;
        e.vy = 0;
        e.vx *= 0.35;
        e.onGround = true;
        e.flightState = 'grounded';
        e.groundedTimer = p4 ? 1.45 : p3p ? 1.7 : p2p ? 1.95 : 2.25;
        e.aiState = 'recover';
        e.aiTimer = p4 ? 0.95 : p3p ? 1.15 : 1.38;
        addShake(world, 9, 0.24);
        sound.land(true, 'stone');
        spawnParticles(world, ex, floorY - 4, 18, prof.auraColor, 300, 'spark');
        spawnParticles(world, ex, floorY - 4, 1, prof.wingSecondary, 36, 'ring', 0);
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 28,
            w: 32,
            h: 28,
            vx: dir * (p3p ? 490 : 400),
            vy: 0,
            damage: p3p ? 24 : 20,
            life: 1.5,
            maxLife: 1.5,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: prof.projectileColor,
          });
        }
        return;
      }
    } else {
      if (!e.hasHitPlayerThisSwing && rectOverlap(e.x - 8, e.y, e.w + 16, e.h, p.x, p.y, p.w, p.h)) {
        e.hasHitPlayerThisSwing = true;
        damagePlayer(world, p3p ? 24 : 19, Math.sign(dx || 1) * 300, -250, false);
      }
      if (e.aiTimer <= 0) {
        e.aiState = 'recover';
        e.aiTimer = p4 ? 0.45 : p3p ? 0.58 : p2p ? 0.72 : 0.88;
      }
    }
  } else if (e.aiState === 'recover') {
    e.vx *= Math.pow(0.86, dt * 60);
    e.vy *= Math.pow(0.84, dt * 60);
    e.aiTimer -= dt;
    if (e.aiTimer <= 0) {
      e.aiState = 'chase';
      e.aiCooldown = p4 ? 0.38 : p3p ? 0.52 : p2p ? 0.72 : 0.95;
    }
  }
  void dy;
}

function executeFlyingBossAttack(
  world: WorldState,
  e: EnemyEntity,
  prof: (typeof FLYING_BOSS_PROFILES)[FlyingBossId]
) {
  const ex = e.x + e.w * 0.5;
  const ey = e.y + e.h * 0.5;
  const p = world.player;
  const px = p.x + p.w * 0.5;
  const py = p.y + p.h * 0.5;
  const minB = world.mode === 'boss_rush' ? 40 : world.bossArenaX;
  const floorY = getArenaFloorY(world, ex);
  const p2p = e.phase >= 2;
  const p3p = e.phase >= 3;
  const p4 = e.phase === 4;
  const v = e.attackVariant;

  if (v === 0) {
    // Aerial Aimed Fan Volley
    e.aiTimer = 0.42;
    e.vx = -e.facing * 120;
    const baseAngle = Math.atan2(py - ey, px - ex);
    const count = p4 ? 5 : p3p ? 4 : p2p ? 3 : 2;
    const speed = p4 ? 540 : p3p ? 495 : 445;
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) * 0.5) * 0.22;
      const ang = baseAngle + spread;
      world.projectiles.push({
        id: world.nextEntityId++,
        owner: 'enemy',
        kind: prof.projectileKind,
        x: ex + Math.cos(ang) * 20,
        y: ey + Math.sin(ang) * 20,
        w: prof.projectileKind === 'harpoon' ? 28 : 24,
        h: prof.projectileKind === 'harpoon' ? 10 : 14,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        damage: p3p ? 23 : 19,
        life: 2.4,
        maxLife: 2.4,
        pierce: 1,
        hitIds: new Set(),
        rotation: ang,
        color: prof.projectileColor,
      });
    }
  } else if (v === 1) {
    // Meteor Wing Dive toward locked floor point -> lands into Grounded Punish!
    const tx = e.diveTargetX ?? px;
    const ty = e.diveTargetY ?? floorY - e.h;
    const ddx = tx - ex;
    const ddy = ty - e.y;
    const len = Math.max(1, Math.hypot(ddx, ddy));
    const diveSpeed = p4 ? 820 : p3p ? 740 : p2p ? 660 : 580;
    e.flightState = 'diving';
    e.vx = (ddx / len) * diveSpeed;
    e.vy = Math.max(280, (ddy / len) * diveSpeed);
    e.aiTimer = 0.95;
    sound.dash();
  } else if (v === 2) {
    // Low Skyline Wing Dash + Trailing Drops
    e.aiTimer = 0.54;
    const dashDir = dxSign(px - ex);
    e.facing = dashDir;
    e.vx = dashDir * (p4 ? 720 : p3p ? 640 : p2p ? 570 : 500);
    e.vy = 0;
    const dropCount = p3p ? 3 : 2;
    for (let i = 0; i < dropCount; i++) {
      const dropX = Math.max(minB + 45, Math.min(world.width - 70, ex + dashDir * (i * 125)));
      spawnTelegraph(world, 0.58, dropX, e.y + e.h, 28, Math.max(40, floorY - (e.y + e.h)), prof.auraColor, {
        kind: prof.hazardKind === 'geyser' ? 'ice_spike' : 'stalactite',
        x: dropX,
        y: e.y + e.h,
        w: 24,
        h: 36,
        vx: 0,
        vy: 500,
        damage: 21,
        life: 1.8,
        color: prof.projectileColor,
      });
    }
  } else {
    // Celestial Hazard Rain (leaves clear dodge gaps)
    e.aiTimer = 0.55;
    const count = p4 ? 5 : p3p ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const hx = Math.max(minB + 40, Math.min(world.width - 80, px - (count - 1) * 75 + i * 150));
      if (prof.hazardKind === 'geyser') {
        spawnTelegraph(world, 0.6, hx, floorY - 145, 48, 145, prof.auraColor, {
          kind: 'geyser',
          x: hx,
          y: floorY - 145,
          w: 48,
          h: 145,
          vx: 0,
          vy: 0,
          damage: 23,
          life: 0.72,
          color: prof.projectileColor,
        });
      } else if (prof.hazardKind === 'laser_beam') {
        spawnTelegraph(world, 0.58, hx, 64, 34, floorY - 64, prof.auraColor, {
          kind: 'laser_beam',
          x: hx,
          y: 64,
          w: 34,
          h: floorY - 64,
          vx: 0,
          vy: 0,
          damage: 24,
          life: 0.46,
          color: prof.projectileColor,
        });
      } else {
        spawnTelegraph(world, 0.56, hx, 64, 26, floorY - 64, prof.auraColor, {
          kind: 'ice_spike',
          x: hx,
          y: 60,
          w: 24,
          h: 40,
          vx: -10,
          vy: 560,
          damage: 23,
          life: 2.1,
          color: prof.projectileColor,
        });
      }
    }
  }
}

function dxSign(val: number): 1 | -1 {
  return val >= 0 ? 1 : -1;
}

function resolveCommanderZaidAnimState(
  e: EnemyEntity
): NonNullable<EnemyEntity['animState']> {
  if (e.aiState === 'death') return 'death';
  if ((e.phaseTransitionTimer ?? 0) > 0) return 'phase_transition';
  if (
    (e.hurtTimer > 0 || e.hitFlashTimer > 0 || e.aiState === 'stunned') &&
    e.aiState !== 'attack' &&
    e.aiState !== 'windup'
  ) {
    return 'hurt';
  }
  if ((e.defendTimer ?? 0) > 0) return 'defend';
  if (e.aiState === 'attack' || e.aiState === 'windup') {
    if (e.attackVariant === 1 || e.attackVariant === 4) return 'attack_heavy';
    if (e.attackVariant === 2 || e.attackVariant === 3 || e.attackVariant === 5) return 'special';
    return 'attack_basic';
  }
  if ((e.landingSquashTimer ?? 0) > 0) return 'land';
  if (!e.onGround || e.flightState === 'airborne' || e.flightState === 'diving' || e.flightState === 'takeoff') {
    return 'jump';
  }
  const absVx = Math.abs(e.vx);
  if (absVx > 190) return 'run';
  if (absVx > 14) return 'walk';
  return 'idle';
}

function updateCommanderZaidAI(
  world: WorldState,
  e: EnemyEntity,
  dx: number,
  dy: number,
  dist: number,
  dt: number
) {
  const p = world.player;
  const ex = e.x + e.w * 0.5;
  const ey = e.y + e.h * 0.5;
  const px = p.x + p.w * 0.5;
  const minB = world.mode === 'boss_rush' ? 32 : world.bossArenaX - 24;
  const maxB = world.width - e.w - 32;
  const floorY = getArenaFloorY(world, ex);
  const p2p = e.phase >= 2;
  const p3p = e.phase >= 3;
  const p4 = e.phase === 4;

  if (e.aiState === 'intro') {
    e.vx = 0;
    e.flightState = 'grounded';
    if (world.mode === 'boss_rush' || world.bossLockedArena) {
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.aiState = 'chase';
        e.activeAbilityName = 'Crimson Stance';
      }
    }
    return;
  }

  // Dramatic Phase Transition Power-Up Beat
  if ((e.phaseTransitionTimer ?? 0) > 0) {
    e.vx *= Math.pow(0.82, dt * 60);
    if (Math.floor(world.elapsedSec * 20) % 2 === 0) {
      spawnParticles(world, ex, ey, 2, e.phase === 4 ? '#FACC15' : '#DC2626', 180, 'spark', -40);
    }
    if ((e.phaseTransitionTimer ?? 0) <= dt * 1.5) {
      e.flightState = 'grounded';
      e.aiState = 'chase';
      e.aiCooldown = 0.45;
    }
    return;
  }

  // Stunned / Guard Shattered Vulnerability Window
  if (e.aiState === 'stunned') {
    e.aiTimer -= dt;
    e.groundedTimer = Math.max(0, (e.groundedTimer ?? 0) - dt);
    if (e.flightState === 'landing' && e.onGround) {
      e.flightState = 'grounded';
      e.landingSquashTimer = 0.25;
      addShake(world, 7, 0.2);
      sound.land(true, 'stone');
      spawnParticles(world, ex, floorY - 4, 14, '#DC2626', 240, 'spark');
      addFloatingText(world, ex, e.y - 14, 'CRASHED · PUNISH!', '#FACC15', 16);
    }
    if (e.onGround) {
      e.vx *= Math.pow(0.84, dt * 60);
    }
    if (e.aiTimer <= 0) {
      e.aiState = 'chase';
      checkBossEscalationTransitions(world, e);
    }
    return;
  }

  BossAbilitySystem.tickUpdate(world, e, dt, BOSS_ABILITY_CALLBACKS);

  // Temporary Defensive Stance (Crimson Aegis Guard)
  if ((e.defendTimer ?? 0) > 0) {
    e.facing = dx >= 0 ? 1 : -1;
    e.vx = dist > 150 ? e.facing * 75 : 0;
    if ((e.defendTimer ?? 0) <= dt * 1.5) {
      e.defendTimer = 0;
      e.aiState = 'recover';
      e.aiTimer = 0.62;
      e.activeAbilityName = 'Guard Lowered · Strike!';
      addFloatingText(world, ex, e.y - 16, 'OPENING!', '#FACC15', 14);
    }
    return;
  }

  if (e.aiState === 'chase') {
    e.facing = dx >= 0 ? 1 : -1;
    // Alternate smoothly between measured Commander Walk and aggressive Run
    const shouldRun = p3p || dist > 235 || (p2p && Math.sin(e.animTime * 1.6) > 0);
    const walkSpd = p2p ? 145 : 122;
    const runSpd = p4 ? 325 : p3p ? 290 : 250;
    const moveSpd = shouldRun ? runSpd : walkSpd;
    e.vx = dist > 86 ? e.facing * moveSpd : 0;

    // Tactical Jump toward elevated player or over incoming projectiles
    const playerBladeApproaching = world.projectiles.some(
      (pr) => pr.owner === 'player' && Math.abs(pr.x - ex) < 175 && Math.abs(pr.y - ey) < 60
    );
    if (e.onGround && e.aiCooldown > 0.15 && (dy < -110 || (playerBladeApproaching && nextWorldRandom(world) < 0.06))) {
      e.vy = -540;
      e.vx = e.facing * 240;
      e.onGround = false;
      sound.jump();
      spawnParticles(world, ex, floorY - 4, 8, '#DC2626', 170, 'spark', 120);
    }

    if (e.aiCooldown <= 0) {
      // Periodically activate Temporary Defensive Stance when shielded & engaged
      const canGuard = e.shielded && e.shieldArmor > 0 && e.guardBrokenTimer <= 0 && dist < 310;
      if (canGuard && e.lastAttackVariant !== 99 && nextWorldRandom(world) < (p2p ? 0.24 : 0.28)) {
        e.lastAttackVariant = 99;
        e.defendTimer = p3p ? 1.15 : 1.35;
        e.vx = 0;
        e.activeAbilityName = 'Crimson Aegis Guard';
        sound.guardClang();
        addFloatingText(world, ex, e.y - 18, 'AEGIS GUARD · FLANK OR HEAVY!', '#FACC15', 14);
        spawnParticles(world, ex, ey, 10, '#FACC15', 200, 'spark');
        return;
      }

      if (!BossAbilitySystem.selectNextAbility(e, () => nextWorldRandom(world))) {
        e.attackVariant = 0;
        e.aiState = 'windup';
        e.aiTimer = 0.45;
        e.vx = 0;
      }
      e.targetX = px;
      e.targetY = p.y + p.h * 0.5;
      e.diveTargetX = Math.max(minB + e.w * 0.5, Math.min(maxB + e.w * 0.5, px));
      e.diveTargetY = floorY - e.h;

      if (e.attackVariant === 1) {
        // Pre-telegraph heavy vault slam zone
        const zoneW = 104;
        const zx = Math.max(minB, Math.min(maxB + e.w - zoneW, ex + e.facing * 185 - zoneW * 0.5));
        spawnTelegraph(world, e.aiTimer, zx, floorY - 36, zoneW, 36, '#EF4444');
      } else if (e.attackVariant === 4) {
        // Wing Dive ascent & dive target bracket warning
        e.flightState = 'airborne';
        e.vy = -480;
        const zoneW = 94;
        const zx = Math.max(minB, Math.min(maxB + e.w - zoneW, (e.diveTargetX ?? px) - zoneW * 0.5));
        spawnTelegraph(world, e.aiTimer, zx, floorY - 36, zoneW, 36, '#EF4444');
      } else if (e.attackVariant === 5) {
        // Phase 4 Cataclysm levitate anticipation
        e.flightState = 'airborne';
        e.vy = -340;
      }
      sound.bossWarn();
    }
  } else if (e.aiState === 'windup') {
    e.facing = dx >= 0 ? 1 : -1;
    e.vx *= Math.pow(0.84, dt * 60);
    if (e.attackVariant === 4 || e.attackVariant === 5) {
      const hoverY = Math.max(88, floorY - e.h - (e.attackVariant === 4 ? 175 : 130));
      e.vy = Math.max(-280, Math.min(260, (hoverY - e.y) * 4.2));
    }
    e.aiTimer -= dt;
    if (e.aiTimer <= 0) {
      e.aiState = 'attack';
      e.hasHitPlayerThisSwing = false;
      executeBossAttack(world, e);
    }
  } else if (e.aiState === 'attack') {
    e.aiTimer -= dt;
    if (e.flightState === 'diving') {
      if (!e.hasHitPlayerThisSwing && rectOverlap(e.x - 10, e.y, e.w + 20, e.h, p.x, p.y, p.w, p.h)) {
        e.hasHitPlayerThisSwing = true;
        damagePlayer(world, p4 ? 30 : 26, Math.sign(dx || 1) * 340, -290, false);
      }
      if (e.onGround || e.y + e.h >= floorY - 3 || e.aiTimer <= 0) {
        e.y = floorY - e.h;
        e.vy = 0;
        e.vx *= 0.3;
        e.onGround = true;
        e.flightState = 'grounded';
        e.landingSquashTimer = 0.28;
        e.aiState = 'recover';
        e.aiTimer = BossAbilitySystem.getRecoverDuration(e) ?? 0.95;
        e.activeAbilityName = 'Vulnerable · Punish!';
        addShake(world, 10, 0.25);
        sound.land(true, 'stone');
        spawnParticles(world, ex, floorY - 4, 18, '#DC2626', 310, 'spark');
        spawnParticles(world, ex, floorY - 4, 1, '#FACC15', 36, 'ring', 0);
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 28,
            w: 34,
            h: 28,
            vx: dir * (p4 ? 580 : 490),
            vy: 0,
            damage: p4 ? 26 : 23,
            life: 1.5,
            maxLife: 1.5,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#DC2626',
          });
        }
        return;
      }
    } else {
      if (!e.hasHitPlayerThisSwing && rectOverlap(e.x - 12, e.y, e.w + 24, e.h, p.x, p.y, p.w, p.h)) {
        e.hasHitPlayerThisSwing = true;
        const baseHit = e.phase === 4 ? 30 : e.phase === 3 ? 27 : e.phase === 2 ? 23 : 19;
        damagePlayer(world, baseHit + (e.attackVariant === 1 ? 4 : 0), Math.sign(dx || 1) * 320, -280, false);
      }
      if (e.aiTimer <= 0) {
        if (e.flightState === 'airborne') {
          e.flightState = 'grounded';
        }
        e.aiState = 'recover';
        e.aiTimer = BossAbilitySystem.getRecoverDuration(e) ?? 0.65;
        if (e.attackVariant === 1 || e.attackVariant === 5) {
          e.activeAbilityName = 'Exhausted · Punish!';
        }
      }
    }
  } else if (e.aiState === 'recover') {
    e.vx *= Math.pow(0.84, dt * 60);
    e.aiTimer -= dt;
    if (e.aiTimer <= 0) {
      e.aiState = 'chase';
      e.aiCooldown = BossAbilitySystem.getChaseCooldown(e) ?? 0.72;
    }
  }
}

function resolveSultanNasrAnimState(
  e: EnemyEntity
): NonNullable<EnemyEntity['animState']> {
  if (e.aiState === 'death') return 'death';
  if ((e.phaseTransitionTimer ?? 0) > 0) return 'phase_transition';
  if (
    (e.hurtTimer > 0 || e.hitFlashTimer > 0 || e.aiState === 'stunned') &&
    e.aiState !== 'attack' &&
    e.aiState !== 'windup'
  ) {
    return 'hurt';
  }
  if ((e.defendTimer ?? 0) > 0) return 'defend';
  if (e.aiState === 'attack' || e.aiState === 'windup') {
    if (e.attackVariant === 0 || e.attackVariant === 4) return 'attack_heavy';
    if (e.attackVariant === 2 || e.attackVariant === 3 || e.attackVariant === 5) return 'special';
    return 'attack_basic';
  }
  if ((e.landingSquashTimer ?? 0) > 0) return 'land';
  if (!e.onGround) return 'jump';
  const absVx = Math.abs(e.vx);
  if (absVx > 200) return 'run';
  if (absVx > 14) return 'walk';
  return 'idle';
}

function updateSultanNasrAI(
  world: WorldState,
  e: EnemyEntity,
  dx: number,
  dy: number,
  dist: number,
  dt: number
) {
  const p = world.player;
  const ex = e.x + e.w * 0.5;
  const ey = e.y + e.h * 0.5;
  const px = p.x + p.w * 0.5;
  const minB = world.mode === 'boss_rush' ? 32 : world.bossArenaX - 24;
  const maxB = world.width - e.w - 32;
  const floorY = getArenaFloorY(world, ex);
  const p2p = e.phase >= 2;
  const p3p = e.phase >= 3;
  const p4 = e.phase === 4;

  if (e.aiState === 'intro') {
    e.vx = 0;
    if (world.mode === 'boss_rush' || world.bossLockedArena) {
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.aiState = 'chase';
        e.activeAbilityName = 'Royal Authority';
      }
    }
    return;
  }

  // Invulnerable Royal Phase Ascension Transition Beat
  if ((e.phaseTransitionTimer ?? 0) > 0) {
    e.vx *= Math.pow(0.82, dt * 60);
    if (Math.floor(world.elapsedSec * 20) % 2 === 0) {
      spawnParticles(world, ex, ey, 2, e.phase === 4 ? '#FACC15' : '#BE123C', 210, 'spark', -50);
    }
    if ((e.phaseTransitionTimer ?? 0) <= dt * 1.5) {
      e.aiState = 'chase';
      e.aiCooldown = 0.45;
    }
    return;
  }

  if (e.aiState === 'stunned') {
    e.aiTimer -= dt;
    e.vx *= Math.pow(0.84, dt * 60);
    if (e.aiTimer <= 0) {
      e.aiState = 'chase';
      checkBossEscalationTransitions(world, e);
    }
    return;
  }

  BossAbilitySystem.tickUpdate(world, e, dt, BOSS_ABILITY_CALLBACKS);

  // Temporary Multi-Layer Defensive Stance (Imperial Barrier)
  if ((e.defendTimer ?? 0) > 0) {
    e.facing = dx >= 0 ? 1 : -1;
    e.vx = dist > 165 ? e.facing * 70 : 0;
    if ((e.defendTimer ?? 0) <= dt * 1.5) {
      e.defendTimer = 0;
      e.aiState = 'recover';
      e.aiTimer = 0.68;
      e.activeAbilityName = 'Barrier Lowered · Strike!';
      addFloatingText(world, ex, e.y - 18, 'BARRIER OPENING!', '#FACC15', 14);
    }
    return;
  }

  if (e.aiState === 'chase') {
    e.facing = dx >= 0 ? 1 : -1;
    const shouldRun = p3p || dist > 230 || (p2p && Math.sin(e.animTime * 1.5) > 0);
    const walkSpd = p2p ? 155 : 132;
    const runSpd = p4 ? 335 : p3p ? 295 : 260;
    const moveSpd = shouldRun ? runSpd : walkSpd;
    e.vx = dist > 92 ? e.facing * moveSpd : 0;

    // Royal leap onto elevated Alhambra balconies or over projectiles
    const playerBladeNear = world.projectiles.some(
      (pr) => pr.owner === 'player' && Math.abs(pr.x - ex) < 180 && Math.abs(pr.y - ey) < 64
    );
    if (e.onGround && e.aiCooldown > 0.16 && (dy < -115 || (playerBladeNear && nextWorldRandom(world) < 0.055))) {
      e.vy = -560;
      e.vx = e.facing * 245;
      e.onGround = false;
      sound.jump();
      spawnParticles(world, ex, floorY - 4, 10, '#FACC15', 180, 'spark', 120);
    }

    if (e.aiCooldown <= 0) {
      if (!BossAbilitySystem.selectNextAbility(e, () => nextWorldRandom(world))) {
        e.attackVariant = 0;
        e.aiState = 'windup';
        e.aiTimer = 0.48;
        e.vx = 0;
      }
      e.targetX = px;
      e.targetY = p.y + p.h * 0.5;

      if (e.attackVariant === 0) {
        // Pre-telegraph Royal Shockwave impact slam zone
        const zoneW = 112;
        const zx = Math.max(minB, Math.min(maxB + e.w - zoneW, ex - zoneW * 0.5));
        spawnTelegraph(world, e.aiTimer, zx, floorY - 38, zoneW, 38, '#FACC15');
      } else if (e.attackVariant === 2) {
        // Pre-telegraph Imperial Barrier golden aura zone
        spawnTelegraph(world, e.aiTimer, ex - 64, floorY - 108, 128, 108, '#FACC15');
      } else if (e.attackVariant === 5) {
        // Final Dominion regal ascension warning
        e.vy = -310;
      }
      sound.bossWarn();
    }
  } else if (e.aiState === 'windup') {
    e.facing = dx >= 0 ? 1 : -1;
    e.vx *= Math.pow(0.84, dt * 60);
    if (e.attackVariant === 5) {
      const hoverY = Math.max(88, floorY - e.h - 115);
      e.vy = Math.max(-260, Math.min(240, (hoverY - e.y) * 4.0));
    }
    e.aiTimer -= dt;
    if (e.aiTimer <= 0) {
      e.aiState = 'attack';
      e.hasHitPlayerThisSwing = false;
      executeBossAttack(world, e);
    }
  } else if (e.aiState === 'attack') {
    e.aiTimer -= dt;
    if (!e.hasHitPlayerThisSwing && e.attackVariant !== 2 && rectOverlap(e.x - 14, e.y, e.w + 28, e.h, p.x, p.y, p.w, p.h)) {
      e.hasHitPlayerThisSwing = true;
      const baseHit = e.phase === 4 ? 32 : e.phase === 3 ? 29 : e.phase === 2 ? 25 : 21;
      damagePlayer(world, baseHit + (e.attackVariant === 0 ? 4 : 0), Math.sign(dx || 1) * 340, -290, false);
    }
    if (e.aiTimer <= 0) {
      e.aiState = 'recover';
      e.aiTimer = BossAbilitySystem.getRecoverDuration(e) ?? 0.65;
      if (e.attackVariant === 4 || e.attackVariant === 5) {
        e.activeAbilityName = 'Crown Exhausted · Punish!';
      }
    }
  } else if (e.aiState === 'recover') {
    e.vx *= Math.pow(0.84, dt * 60);
    e.aiTimer -= dt;
    if (e.aiTimer <= 0) {
      e.aiState = 'chase';
      e.aiCooldown = BossAbilitySystem.getChaseCooldown(e) ?? 0.72;
    }
  }
}

function updateBossAI(
  world: WorldState,
  e: EnemyEntity,
  dx: number,
  dy: number,
  dist: number,
  dt: number
) {
  const p = world.player;
  const ex = e.x + e.w * 0.5;

  if (e.bossId === 'commander_zayd') {
    updateCommanderZaidAI(world, e, dx, dy, dist, dt);
  } else if (e.bossId === 'sultan_nasr') {
    updateSultanNasrAI(world, e, dx, dy, dist, dt);
  } else if (e.isFlyingBoss && isFlyingBossId(e.bossId)) {
    updateFlyingBossAI(world, e, dx, dy, dist, dt);
  } else {
    if (e.aiState === 'intro') {
      e.vx = 0;
      if (world.mode === 'boss_rush' || world.bossLockedArena) {
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) e.aiState = 'chase';
      }
      return;
    }

    if (e.aiState === 'stunned') {
      e.aiTimer -= dt;
      e.vx *= 0.85;
      if (e.aiTimer <= 0) {
        e.aiState = 'chase';
        checkBossEscalationTransitions(world, e);
      }
      return;
    }

    BossAbilitySystem.tickUpdate(world, e, dt, BOSS_ABILITY_CALLBACKS);

    const spd = e.phase === 4 ? 265 : e.phase === 3 ? 235 : e.phase === 2 ? 195 : 155;

    if (e.aiState === 'chase') {
      e.facing = dx >= 0 ? 1 : -1;
      e.vx = dist > 95 ? e.facing * spd : 0;

      if (e.aiCooldown <= 0) {
        if (!BossAbilitySystem.selectNextAbility(e, () => nextWorldRandom(world))) {
          const movePoolSize = e.phase >= 2 ? 4 : 3;
          let next = Math.floor(nextWorldRandom(world) * movePoolSize);
          if (next === e.lastAttackVariant) next = (next + 1) % movePoolSize;
          e.lastAttackVariant = next;
          e.attackVariant = next;
          e.aiState = 'windup';
          e.aiTimer = e.phase === 4 ? 0.32 : e.phase === 3 ? 0.38 : e.phase === 2 ? 0.48 : 0.6;
          e.vx = 0;
        }
        e.targetX = p.x + p.w * 0.5;
        sound.bossWarn();
      }
    } else if (e.aiState === 'windup') {
      e.facing = dx >= 0 ? 1 : -1;
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.aiState = 'attack';
        e.hasHitPlayerThisSwing = false;
        executeBossAttack(world, e);
      }
    } else if (e.aiState === 'attack') {
      e.aiTimer -= dt;
      if (!e.hasHitPlayerThisSwing && rectOverlap(e.x - 10, e.y, e.w + 20, e.h, p.x, p.y, p.w, p.h)) {
        e.hasHitPlayerThisSwing = true;
        const hitDmg = e.phase === 4 ? 28 : e.phase === 3 ? 26 : e.phase === 2 ? 22 : 18;
        damagePlayer(world, hitDmg, Math.sign(dx || 1) * 320, -280, false);
      }
      if (e.aiTimer <= 0) {
        e.aiState = 'recover';
        const customRecover = BossAbilitySystem.getRecoverDuration(e);
        e.aiTimer =
          customRecover !== null
            ? customRecover
            : e.attackVariant === 2 || e.attackVariant === 3
            ? e.phase === 4
              ? 0.78
              : e.phase === 3
              ? 0.95
              : 1.15
            : e.phase === 4
            ? 0.48
            : 0.6;
        if ((e.bossId === 'tas_golem' || e.bossId === 'kale_sahmar' || e.bossId === 'sphinx_khafra') && e.attackVariant === 2) {
          e.guardBrokenTimer = 1.25;
        }
      }
    } else if (e.aiState === 'recover') {
      e.vx *= 0.84;
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.aiState = 'chase';
        const customCd = BossAbilitySystem.getChaseCooldown(e);
        e.aiCooldown =
          customCd !== null
            ? customCd
            : e.phase === 4
            ? 0.4
            : e.phase === 3
            ? 0.58
            : e.phase === 2
            ? 0.82
            : 1.12;
      }
    }
  }

  // Final Showdown Supply Drops (Erzurum, Alexandria, Petra, Crimson Sanctum & Granada Phase 2+)
  if (
    (e.bossId === 'buzul_pasa' ||
      e.bossId === 'admiral_iskandar' ||
      e.bossId === 'malik_petra' ||
      e.bossId === 'commander_zayd' ||
      e.bossId === 'sultan_nasr') &&
    e.phase >= 2
  ) {
    world.finaleDropTimer -= dt;
    if (world.finaleDropTimer <= 0) {
      world.finaleDropTimer = 10.0;
      const minB = world.mode === 'boss_rush' ? 80 : world.bossArenaX + 80;
      const maxB = world.width - 120;
      const dropX = minB + nextWorldRandom(world) * Math.max(60, maxB - minB);
      const isBladeDrop =
        (e.bossId === 'admiral_iskandar' || p.bladeAmmo < p.maxBladeAmmo) && nextWorldRandom(world) < 0.55;
      world.pickups.push({
        id: world.nextEntityId++,
        kind: isBladeDrop ? 'ammo' : 'heal',
        x: dropX,
        y: 120,
        vx: 0,
        vy: 80,
        value: isBladeDrop ? 2 : 25,
        life: 18,
        bobOffset: 0,
      });
      addFloatingText(world, dropX, 160, isBladeDrop ? 'SUPPLY DROP · BLADES!' : 'SUPPLY DROP · +25 HP', '#38BDF8', 15);
    }
  }

  // Dynamic Phase 3 & Phase 4 Climax Boss Arena Hazards
  if (e.phase >= 3) {
    world.phase3HazardTimer -= dt;
    if (world.phase3HazardTimer <= 0) {
      world.phase3HazardTimer =
        e.bossId === 'sultan_nasr'
          ? e.phase === 4
            ? 1.3
            : 2.2
          : e.phase === 4
          ? 1.85
          : 3.1;
      const minB = world.mode === 'boss_rush' ? 40 : world.bossArenaX;
      const maxB = world.width - 75;
      const targetX = Math.max(minB, Math.min(maxB, p.x + (nextWorldRandom(world) - 0.5) * 90));
      const floorY = e.y + e.h;

      if (
        e.bossId === 'korsan_demir' ||
        e.bossId === 'kaptan_barbaros' ||
        e.bossId === 'admiral_iskandar' ||
        e.bossId === 'admiral_hiram' ||
        e.bossId === 'admiral_yazid'
      ) {
        const salvo = e.phase === 4 && (e.bossId === 'admiral_iskandar' || e.bossId === 'admiral_hiram') ? 2 : 1;
        for (let s = 0; s < salvo; s++) {
          const sx = Math.max(minB, Math.min(maxB, targetX + (s === 0 ? 0 : (nextWorldRandom(world) > 0.5 ? 110 : -110))));
          spawnTelegraph(world, 0.62, sx, 75, 34, floorY - 75, e.bossId === 'admiral_hiram' ? '#22C55E' : e.phase === 4 ? '#38BDF8' : '#F59E0B', {
            kind: 'cannonball',
            x: sx + 3,
            y: 45,
            w: 28,
            h: 28,
            vx: 0,
            vy: e.phase === 4 ? 210 : 170,
            damage: e.phase === 4 ? 24 : 20,
            life: 2.1,
            color: e.bossId === 'admiral_hiram' ? '#22C55E' : e.phase === 4 ? '#06B6D4' : '#F59E0B',
          });
        }
      } else if (e.bossId === 'tas_golem' || e.bossId === 'kale_sahmar' || e.bossId === 'sphinx_khafra' || e.bossId === 'blacksmith_qasim') {
        const col = e.bossId === 'blacksmith_qasim' ? '#F97316' : '#EC4899';
        spawnTelegraph(world, 0.62, targetX, 65, 28, floorY - 65, col, {
          kind: 'stalactite',
          x: targetX,
          y: 60,
          w: 28,
          h: 40,
          vx: 0,
          vy: 520,
          damage: 20,
          life: 2.2,
          color: col,
        });
      } else if (e.bossId === 'amiral_tayfun' || e.bossId === 'guardian_taharqa') {
        const col = e.bossId === 'guardian_taharqa' ? '#F59E0B' : '#38BDF8';
        spawnTelegraph(world, 0.65, targetX - 10, floorY - 140, 48, 140, col, {
          kind: 'geyser',
          x: targetX - 10,
          y: floorY - 140,
          w: 48,
          h: 140,
          vx: 0,
          vy: 0,
          damage: 22,
          life: 0.72,
          color: col,
        });
      } else if (e.bossId === 'buzul_pasa') {
        const spikes = e.phase === 4 ? 2 : 1;
        for (let s = 0; s < spikes; s++) {
          const sx = Math.max(minB, Math.min(maxB, targetX + s * 105));
          spawnTelegraph(world, 0.56, sx, 60, 26, floorY - 60, '#7DD3FC', {
            kind: 'ice_spike',
            x: sx,
            y: 55,
            w: 24,
            h: 40,
            vx: -10,
            vy: e.phase === 4 ? 610 : 560,
            damage: e.phase === 4 ? 25 : 22,
            life: 2.2,
            color: '#7DD3FC',
          });
        }
      } else if (e.bossId === 'sultan_nasr') {
        // Sovereign Apex Multi-Realm Hazards: simultaneous paired strikes
        const cycle = Math.floor(world.elapsedSec) % 3;
        if (cycle === 0) {
          for (const offset of [-85, 85]) {
            const sx = Math.max(minB, Math.min(maxB, targetX + offset));
            spawnTelegraph(world, 0.48, sx, 60, 26, floorY - 60, '#7DD3FC', {
              kind: 'ice_spike',
              x: sx,
              y: 55,
              w: 26,
              h: 42,
              vx: -10,
              vy: e.phase === 4 ? 660 : 590,
              damage: 28,
              life: 2.2,
              color: '#7DD3FC',
            });
          }
        } else if (cycle === 1) {
          const lx = Math.max(minB, Math.min(maxB, targetX));
          spawnTelegraph(world, 0.48, lx, 65, 38, floorY - 65, '#FACC15', {
            kind: 'laser_beam',
            x: lx,
            y: 65,
            w: 38,
            h: floorY - 65,
            vx: 0,
            vy: 0,
            damage: 30,
            life: 0.48,
            color: '#BE123C',
          });
          const fx = Math.max(minB, Math.min(maxB, targetX + (nextWorldRandom(world) > 0.5 ? 115 : -115)));
          spawnTelegraph(world, 0.52, fx, 60, 28, floorY - 60, '#F97316', {
            kind: 'stalactite',
            x: fx,
            y: 55,
            w: 28,
            h: 40,
            vx: 0,
            vy: 600,
            damage: 27,
            life: 2.2,
            color: '#F97316',
          });
        } else {
          for (const offset of e.phase === 4 ? [-110, 110] : [0]) {
            const gx = Math.max(minB + 20, Math.min(maxB - 20, targetX + offset - 14));
            spawnTelegraph(world, 0.5, gx, floorY - 155, 50, 155, '#FACC15', {
              kind: 'geyser',
              x: gx,
              y: floorY - 155,
              w: 50,
              h: 155,
              vx: 0,
              vy: 0,
              damage: 29,
              life: 0.8,
              color: '#BE123C',
            });
          }
        }
      } else if (e.bossId === 'malik_petra') {
        // Multi-Realm Convergence: cycles Frost Spikes, Solar/Forge Beams, and Courtyard Geysers
        const cycle = Math.floor(world.elapsedSec) % 3;
        if (cycle === 0) {
          spawnTelegraph(world, 0.56, targetX, 60, 26, floorY - 60, '#7DD3FC', {
            kind: 'ice_spike',
            x: targetX,
            y: 55,
            w: 24,
            h: 40,
            vx: -10,
            vy: e.phase === 4 ? 620 : 560,
            damage: 24,
            life: 2.2,
            color: '#7DD3FC',
          });
        } else if (cycle === 1) {
          spawnTelegraph(world, 0.56, targetX, 65, 36, floorY - 65, '#FACC15', {
            kind: 'laser_beam',
            x: targetX,
            y: 65,
            w: 36,
            h: floorY - 65,
            vx: 0,
            vy: 0,
            damage: 25,
            life: 0.46,
            color: '#06B6D4',
          });
        } else {
          const gx = Math.max(minB + 20, Math.min(maxB - 20, targetX - 12));
          spawnTelegraph(world, 0.58, gx, floorY - 145, 48, 145, '#FB7185', {
            kind: 'geyser',
            x: gx,
            y: floorY - 145,
            w: 48,
            h: 145,
            vx: 0,
            vy: 0,
            damage: 24,
            life: 0.78,
            color: '#2DD4BF',
          });
        }
      } else if (e.bossId === 'commander_zayd') {
        const beams = e.phase === 4 ? 2 : 1;
        for (let b = 0; b < beams; b++) {
          const lx = Math.max(minB + 30, Math.min(maxB - 30, targetX + (b === 0 ? 0 : 120)));
          spawnTelegraph(world, 0.52, lx, 65, 34, floorY - 65, '#DC2626', {
            kind: 'laser_beam',
            x: lx,
            y: 65,
            w: 34,
            h: floorY - 65,
            vx: 0,
            vy: 0,
            damage: e.phase === 4 ? 26 : 23,
            life: 0.46,
            color: '#EF4444',
          });
        }
      } else if (e.bossId === 'malik_al_qahira' || e.bossId === 'priest_imhotep' || e.bossId === 'guardian_quds') {
        spawnTelegraph(world, 0.62, targetX, 65, 34, floorY - 65, '#FACC15', {
          kind: 'laser_beam',
          x: targetX,
          y: 65,
          w: 34,
          h: floorY - 65,
          vx: 0,
          vy: 0,
          damage: 22,
          life: 0.44,
          color: '#F59E0B',
        });
      } else {
        const col = e.bossId === 'emir_sayf' ? '#10B981' : e.bossId === 'al_mansur_cordoba' ? '#E11D48' : '#EF4444';
        spawnTelegraph(world, 0.65, targetX, 65, 34, floorY - 65, col, {
          kind: 'laser_beam',
          x: targetX,
          y: 65,
          w: 34,
          h: floorY - 65,
          vx: 0,
          vy: 0,
          damage: 22,
          life: 0.42,
          color: col,
        });
      }
    }
  }

  // Keep boss inside arena
  const minB = world.mode === 'boss_rush' ? 20 : world.bossArenaX - 40;
  const maxB = world.width - e.w - 20;
  if (e.x < minB) {
    e.x = minB;
    e.vx = Math.abs(e.vx);
  } else if (e.x > maxB) {
    e.x = maxB;
    e.vx = -Math.abs(e.vx);
  }
  void ex;
}

function executeBossAttack(world: WorldState, e: EnemyEntity) {
  if (BossAbilitySystem.executeAbility(world, e, BOSS_ABILITY_CALLBACKS)) {
    return;
  }

  const ex = e.x + e.w * 0.5;
  const ey = e.y + e.h * 0.5;
  const v = e.attackVariant;
  const p3 = e.phase >= 3;
  const p4 = e.phase === 4;
  const p2p = e.phase >= 2;
  const minX = world.mode === 'boss_rush' ? 40 : world.bossArenaX;

  if (e.bossId === 'korsan_demir') {
    if (v === 0) {
      e.aiTimer = 0.48;
      e.vx = e.facing * (p3 ? 580 : p2p ? 500 : 420);
    } else if (v === 1) {
      e.aiTimer = 0.36;
      const count = p3 ? 3 : p2p ? 2 : 1;
      for (let i = 0; i < count; i++) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'barrel',
          x: ex,
          y: e.y + 10,
          w: 28,
          h: 28,
          vx: e.facing * (270 + i * 120),
          vy: -430,
          damage: 20,
          life: 2.5,
          maxLife: 2.5,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#D97706',
        });
      }
    } else if (v === 2) {
      e.aiTimer = 0.52;
      e.vy = -340;
      addShake(world, 7, 0.2);
      for (const dir of [-1, 1]) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'shockwave',
          x: ex,
          y: e.y + e.h - 24,
          w: 26,
          h: 24,
          vx: dir * (p3 ? 420 : 360),
          vy: 0,
          damage: 19,
          life: 1.5,
          maxLife: 1.5,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#F59E0B',
        });
      }
    } else {
      // Telegraphed Sky Cannonball Barrage
      e.aiTimer = 0.55;
      const count = p3 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        const tx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 130 + i * 110));
        spawnTelegraph(world, 0.6, tx, 80, 34, e.y + e.h - 80, '#F59E0B', {
          kind: 'cannonball',
          x: tx + 3,
          y: 40,
          w: 28,
          h: 28,
          vx: 0,
          vy: 140,
          damage: 24,
          life: 2.0,
          color: '#F59E0B',
        });
      }
    }
  } else if (e.bossId === 'tas_golem') {
    if (v === 0) {
      e.aiTimer = 0.55;
      e.vx = e.facing * (p3 ? 460 : 390);
    } else if (v === 1) {
      e.aiTimer = 0.45;
      const count = p3 ? 5 : p2p ? 4 : 3;
      for (let i = 0; i < count; i++) {
        const dropX = Math.max(minX + 45, Math.min(world.width - 70, world.player.x - 150 + i * 95));
        spawnTelegraph(world, 0.55, dropX, 70, 28, e.y + e.h - 70, '#EC4899', {
          kind: 'stalactite',
          x: dropX,
          y: 60,
          w: 26,
          h: 38,
          vx: 0,
          vy: 500,
          damage: 22,
          life: 2.2,
          color: '#EC4899',
        });
      }
    } else if (v === 2) {
      e.aiTimer = 0.6;
      e.vy = -420;
      addShake(world, 8, 0.22);
      for (const dir of [-1, 1]) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'shockwave',
          x: ex,
          y: e.y + e.h - 26,
          w: 30,
          h: 26,
          vx: dir * (p3 ? 440 : 390),
          vy: 0,
          damage: 21,
          life: 1.5,
          maxLife: 1.5,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#EC4899',
        });
      }
    } else {
      // Crystal Geyser Eruption under player
      e.aiTimer = 0.52;
      const offsets = p3 ? [-95, 0, 95] : [0];
      for (const off of offsets) {
        const gx = Math.max(minX + 30, Math.min(world.width - 70, e.targetX + off - 24));
        spawnTelegraph(world, 0.62, gx, e.y + e.h - 150, 48, 150, '#EC4899', {
          kind: 'geyser',
          x: gx,
          y: e.y + e.h - 150,
          w: 48,
          h: 150,
          vx: 0,
          vy: 0,
          damage: 24,
          life: 0.72,
          color: '#EC4899',
        });
      }
    }
  } else if (e.bossId === 'amiral_tayfun') {
    if (v === 0) {
      e.aiTimer = 0.4;
      const count = p3 ? 4 : p2p ? 3 : 2;
      for (let i = 0; i < count; i++) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'harpoon',
          x: ex + e.facing * 20,
          y: e.y + 16 + i * 16,
          w: 28,
          h: 10,
          vx: e.facing * (490 + i * 30),
          vy: 0,
          damage: 19,
          life: 2.0,
          maxLife: 2.0,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#06B6D4',
        });
      }
    } else if (v === 1) {
      e.aiTimer = 0.5;
      const gx = Math.max(minX + 30, Math.min(world.width - 70, e.targetX - 24));
      spawnTelegraph(world, 0.58, gx, e.y + e.h - 145, 48, 145, '#38BDF8', {
        kind: 'geyser',
        x: gx,
        y: e.y + e.h - 145,
        w: 48,
        h: 145,
        vx: 0,
        vy: 0,
        damage: 24,
        life: 0.75,
        color: '#38BDF8',
      });
    } else if (v === 2) {
      e.aiTimer = 0.55;
      e.vx = e.facing * (p3 ? 600 : 530);
    } else {
      // Tidal Crossfire
      e.aiTimer = 0.5;
      for (const dir of [-1, 1]) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'shockwave',
          x: ex,
          y: e.y + e.h - 26,
          w: 28,
          h: 26,
          vx: dir * 430,
          vy: 0,
          damage: 22,
          life: 1.5,
          maxLife: 1.5,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#38BDF8',
        });
      }
    }
  } else if (e.bossId === 'bozkurt_komutan') {
    if (v === 0) {
      e.aiTimer = 0.6;
      e.vx = e.facing * (p3 ? 480 : 430);
      e.vy = -460;
    } else if (v === 1 && world.enemies.length < 4) {
      e.aiTimer = 0.4;
      spawnEnemy(world, 'flying', ex - e.facing * 90, e.y - 90, 200);
    } else if (v === 2) {
      e.aiTimer = 0.52;
      e.vx = e.facing * (p3 ? 620 : 550);
    } else {
      // Telegraphed Highland Lightning Columns
      e.aiTimer = 0.52;
      const count = p3 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const lx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 70 + i * 125));
        spawnTelegraph(world, 0.6, lx, 60, 32, e.y + e.h - 60, '#FACC15', {
          kind: 'laser_beam',
          x: lx,
          y: 60,
          w: 32,
          h: e.y + e.h - 60,
          vx: 0,
          vy: 0,
          damage: 24,
          life: 0.45,
          color: '#FACC15',
        });
      }
    }
  } else if (e.bossId === 'general_demirci') {
    if (v === 0) {
      e.aiTimer = 0.45;
      const count = p3 ? 4 : p2p ? 3 : 2;
      for (let i = 0; i < count; i++) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'missile',
          x: ex,
          y: ey - 10,
          w: 24,
          h: 12,
          vx: e.facing * (410 + i * 65),
          vy: (i - (count - 1) * 0.5) * 42,
          damage: 22,
          life: 2.4,
          maxLife: 2.4,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#EF4444',
        });
      }
    } else if (v === 1) {
      e.aiTimer = 0.52;
      for (const dir of [-1, 1]) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'shockwave',
          x: ex,
          y: e.y + e.h - 28,
          w: 32,
          h: 28,
          vx: dir * (p3 ? 510 : 460),
          vy: 0,
          damage: 24,
          life: 1.6,
          maxLife: 1.6,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#EF4444',
        });
      }
    } else if (v === 2) {
      e.aiTimer = 0.56;
      e.vx = e.facing * (p3 ? 650 : 590);
    } else {
      // Orbital Citadel Laser Strike
      e.aiTimer = 0.55;
      const count = p3 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const lx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 80 + i * 130));
        spawnTelegraph(world, 0.58, lx, 60, 34, e.y + e.h - 60, '#EF4444', {
          kind: 'laser_beam',
          x: lx,
          y: 60,
          w: 34,
          h: e.y + e.h - 60,
          vx: 0,
          vy: 0,
          damage: 25,
          life: 0.48,
          color: '#EF4444',
        });
      }
    }
  } else if (e.bossId === 'kaptan_barbaros') {
    if (v === 0) {
      e.aiTimer = 0.52;
      e.vx = e.facing * (p3 ? 630 : p2p ? 570 : 490);
    } else if (v === 1) {
      e.aiTimer = 0.42;
      const count = p3 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'harpoon',
          x: ex + e.facing * 18,
          y: e.y + 14 + i * 15,
          w: 28,
          h: 10,
          vx: e.facing * (480 + i * 35),
          vy: (i - (count - 1) * 0.5) * 28,
          damage: 20,
          life: 2.2,
          maxLife: 2.2,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#0EA5E9',
        });
      }
    } else if (v === 2) {
      e.aiTimer = 0.55;
      const gx = Math.max(minX + 30, Math.min(world.width - 70, e.targetX - 26));
      spawnTelegraph(world, 0.56, gx, e.y + e.h - 150, 52, 150, '#38BDF8', {
        kind: 'geyser',
        x: gx,
        y: e.y + e.h - 150,
        w: 52,
        h: 150,
        vx: 0,
        vy: 0,
        damage: 24,
        life: 0.8,
        color: '#38BDF8',
      });
    } else {
      // Broadside Cannonball Barrage
      e.aiTimer = 0.55;
      const count = p3 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        const tx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 140 + i * 110));
        spawnTelegraph(world, 0.58, tx, 75, 34, e.y + e.h - 75, '#0EA5E9', {
          kind: 'cannonball',
          x: tx + 3,
          y: 40,
          w: 28,
          h: 28,
          vx: 0,
          vy: 150,
          damage: 24,
          life: 2.1,
          color: '#0EA5E9',
        });
      }
    }
  } else if (e.bossId === 'kale_sahmar') {
    if (v === 0) {
      e.aiTimer = 0.56;
      e.vx = e.facing * (p3 ? 540 : p2p ? 480 : 410);
    } else if (v === 1) {
      e.aiTimer = 0.48;
      const count = p3 ? 5 : 4;
      for (let i = 0; i < count; i++) {
        const dropX = Math.max(minX + 45, Math.min(world.width - 70, world.player.x - 165 + i * 95));
        spawnTelegraph(world, 0.56, dropX, 65, 28, e.y + e.h - 65, '#D97706', {
          kind: 'stalactite',
          x: dropX,
          y: 60,
          w: 28,
          h: 42,
          vx: 0,
          vy: 500,
          damage: 24,
          life: 2.3,
          color: '#D97706',
        });
      }
    } else if (v === 2) {
      e.aiTimer = 0.6;
      e.vy = -440;
      addShake(world, 9, 0.25);
      for (const dir of [-1, 1]) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'shockwave',
          x: ex,
          y: e.y + e.h - 28,
          w: 32,
          h: 28,
          vx: dir * (p3 ? 490 : 430),
          vy: 0,
          damage: 24,
          life: 1.6,
          maxLife: 1.6,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#F59E0B',
        });
      }
    } else {
      // Golden Citadel Pillar Beam
      e.aiTimer = 0.55;
      const count = p3 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const lx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 85 + i * 135));
        spawnTelegraph(world, 0.6, lx, 60, 34, e.y + e.h - 60, '#F59E0B', {
          kind: 'laser_beam',
          x: lx,
          y: 60,
          w: 34,
          h: e.y + e.h - 60,
          vx: 0,
          vy: 0,
          damage: 25,
          life: 0.48,
          color: '#F59E0B',
        });
      }
    }
  } else if (e.bossId === 'malik_al_qahira') {
    if (v === 0) {
      e.aiTimer = 0.52;
      e.vx = e.facing * (p3 ? 620 : p2p ? 550 : 470);
    } else if (v === 1) {
      e.aiTimer = 0.42;
      const count = p3 ? 4 : p2p ? 3 : 2;
      for (let i = 0; i < count; i++) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'blade',
          x: ex + e.facing * 18,
          y: e.y + 14 + i * 16,
          w: 24,
          h: 24,
          vx: e.facing * (450 + i * 45),
          vy: (i - (count - 1) * 0.5) * 32,
          damage: 20,
          life: 2.1,
          maxLife: 2.1,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#F59E0B',
        });
      }
    } else if (v === 2) {
      e.aiTimer = 0.55;
      e.vy = -380;
      addShake(world, 8, 0.22);
      for (const dir of [-1, 1]) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'shockwave',
          x: ex,
          y: e.y + e.h - 26,
          w: 30,
          h: 26,
          vx: dir * (p3 ? 470 : 410),
          vy: 0,
          damage: 22,
          life: 1.5,
          maxLife: 1.5,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#F59E0B',
        });
      }
    } else {
      // Nile Citadel Cannonball Volley
      e.aiTimer = 0.55;
      const count = p3 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        const tx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 130 + i * 110));
        spawnTelegraph(world, 0.58, tx, 75, 34, e.y + e.h - 75, '#F59E0B', {
          kind: 'cannonball',
          x: tx + 3,
          y: 45,
          w: 28,
          h: 28,
          vx: 0,
          vy: 150,
          damage: 23,
          life: 2.0,
          color: '#F59E0B',
        });
      }
    }
  } else if (e.bossId === 'sphinx_khafra') {
    if (v === 0) {
      e.aiTimer = 0.54;
      e.vx = e.facing * (p3 ? 520 : p2p ? 460 : 400);
    } else if (v === 1) {
      e.aiTimer = 0.48;
      const count = p3 ? 5 : 4;
      for (let i = 0; i < count; i++) {
        const dropX = Math.max(minX + 45, Math.min(world.width - 70, world.player.x - 165 + i * 95));
        spawnTelegraph(world, 0.55, dropX, 65, 28, e.y + e.h - 65, '#EAB308', {
          kind: 'stalactite',
          x: dropX,
          y: 60,
          w: 28,
          h: 40,
          vx: 0,
          vy: 510,
          damage: 23,
          life: 2.2,
          color: '#EAB308',
        });
      }
    } else if (v === 2) {
      e.aiTimer = 0.6;
      e.vy = -440;
      addShake(world, 9, 0.25);
      for (const dir of [-1, 1]) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'shockwave',
          x: ex,
          y: e.y + e.h - 28,
          w: 32,
          h: 28,
          vx: dir * (p3 ? 490 : 430),
          vy: 0,
          damage: 24,
          life: 1.55,
          maxLife: 1.55,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#EAB308',
        });
      }
    } else {
      // Sandstorm Geyser Pillars
      e.aiTimer = 0.55;
      const offsets = p3 ? [-95, 0, 95] : [-50, 50];
      for (const off of offsets) {
        const gx = Math.max(minX + 30, Math.min(world.width - 70, e.targetX + off - 24));
        spawnTelegraph(world, 0.6, gx, e.y + e.h - 145, 48, 145, '#F59E0B', {
          kind: 'geyser',
          x: gx,
          y: e.y + e.h - 145,
          w: 48,
          h: 145,
          vx: 0,
          vy: 0,
          damage: 24,
          life: 0.75,
          color: '#F59E0B',
        });
      }
    }
  } else if (e.bossId === 'priest_imhotep') {
    if (v === 0) {
      e.aiTimer = 0.46;
      const count = p3 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'missile',
          x: ex + e.facing * 16,
          y: ey - 14 + i * 12,
          w: 24,
          h: 12,
          vx: e.facing * (440 + i * 55),
          vy: (i - (count - 1) * 0.5) * 40,
          damage: 22,
          life: 2.3,
          maxLife: 2.3,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#EC4899',
        });
      }
    } else if (v === 1) {
      e.aiTimer = 0.55;
      const count = p3 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const lx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 80 + i * 130));
        spawnTelegraph(world, 0.58, lx, 60, 34, e.y + e.h - 60, '#FACC15', {
          kind: 'laser_beam',
          x: lx,
          y: 60,
          w: 34,
          h: e.y + e.h - 60,
          vx: 0,
          vy: 0,
          damage: 25,
          life: 0.48,
          color: '#F59E0B',
        });
      }
    } else if (v === 2) {
      e.aiTimer = 0.56;
      e.vx = e.facing * (p3 ? 620 : 550);
    } else {
      // Sacred Karnak Eruptions
      e.aiTimer = 0.54;
      const offsets = p3 ? [-110, 0, 110] : [-65, 65];
      for (const off of offsets) {
        const gx = Math.max(minX + 30, Math.min(world.width - 70, e.targetX + off - 24));
        spawnTelegraph(world, 0.58, gx, e.y + e.h - 150, 48, 150, '#EC4899', {
          kind: 'geyser',
          x: gx,
          y: e.y + e.h - 150,
          w: 48,
          h: 150,
          vx: 0,
          vy: 0,
          damage: 25,
          life: 0.78,
          color: '#EC4899',
        });
      }
    }
  } else if (e.bossId === 'admiral_iskandar') {
    if (v === 0) {
      e.aiTimer = 0.52;
      e.vx = e.facing * (p4 ? 710 : p3 ? 650 : p2p ? 590 : 510);
      if (p4) {
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: e.y + e.h - 28,
            w: 32,
            h: 28,
            vx: dir * 500,
            vy: 0,
            damage: 24,
            life: 1.5,
            maxLife: 1.5,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#06B6D4',
          });
        }
      }
    } else if (v === 1) {
      e.aiTimer = 0.42;
      const count = p4 ? 5 : p3 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'harpoon',
          x: ex + e.facing * 18,
          y: e.y + 14 + i * 15,
          w: 28,
          h: 10,
          vx: e.facing * (495 + i * 35),
          vy: (i - (count - 1) * 0.5) * 30,
          damage: 22,
          life: 2.2,
          maxLife: 2.2,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#06B6D4',
        });
      }
    } else if (v === 2) {
      e.aiTimer = 0.56;
      const count = p4 ? 4 : p3 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const lx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 105 + i * 115));
        spawnTelegraph(world, 0.54, lx, 60, 36, e.y + e.h - 60, '#38BDF8', {
          kind: 'laser_beam',
          x: lx,
          y: 60,
          w: 36,
          h: e.y + e.h - 60,
          vx: 0,
          vy: 0,
          damage: 26,
          life: 0.48,
          color: '#06B6D4',
        });
      }
    } else {
      // Pharos Flagship Cannon Barrage
      e.aiTimer = 0.55;
      const count = p4 ? 6 : p3 ? 5 : 3;
      for (let i = 0; i < count; i++) {
        const tx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 175 + i * 85));
        spawnTelegraph(world, 0.56, tx, 75, 34, e.y + e.h - 75, '#06B6D4', {
          kind: 'cannonball',
          x: tx + 3,
          y: 40,
          w: 28,
          h: 28,
          vx: 0,
          vy: p4 ? 190 : 155,
          damage: 25,
          life: 2.1,
          color: '#06B6D4',
        });
      }
    }
  } else if (e.bossId === 'buzul_pasa') {
    // Buzul Paşa (Erzurum Final Anatolia Boss)
    if (v === 0) {
      e.aiTimer = 0.45;
      const count = p4 ? 5 : p3 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'missile',
          x: ex + e.facing * 14,
          y: ey - 16 + i * 10,
          w: 26,
          h: 12,
          vx: e.facing * (450 + i * 55),
          vy: (i - (count - 1) * 0.5) * 42,
          damage: 24,
          life: 2.4,
          maxLife: 2.4,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#38BDF8',
        });
      }
    } else if (v === 1) {
      e.aiTimer = 0.5;
      const count = p4 ? 7 : p3 ? 6 : p2p ? 5 : 4;
      for (let i = 0; i < count; i++) {
        const dropX = Math.max(minX + 45, Math.min(world.width - 70, world.player.x - 190 + i * 80));
        spawnTelegraph(world, 0.52, dropX, 60, 26, e.y + e.h - 60, '#7DD3FC', {
          kind: 'ice_spike',
          x: dropX,
          y: 55,
          w: 24,
          h: 40,
          vx: -15,
          vy: p4 ? 590 : 540,
          damage: 24,
          life: 2.2,
          color: '#7DD3FC',
        });
      }
    } else if (v === 2) {
      e.aiTimer = 0.58;
      e.vx = e.facing * (p4 ? 730 : p3 ? 680 : p2p ? 620 : 560);
      addShake(world, 8, 0.22);
      for (const dir of [-1, 1]) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'shockwave',
          x: ex,
          y: e.y + e.h - 28,
          w: 32,
          h: 28,
          vx: dir * (p4 ? 580 : p3 ? 530 : 480),
          vy: 0,
          damage: 25,
          life: 1.6,
          maxLife: 1.6,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#BAE6FD',
        });
      }
    } else {
      // Glacial Frost Beam Eruption
      e.aiTimer = 0.56;
      const count = p4 ? 4 : p3 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const lx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 105 + i * 115));
        spawnTelegraph(world, 0.54, lx, 60, 36, e.y + e.h - 60, '#7DD3FC', {
          kind: 'laser_beam',
          x: lx,
          y: 60,
          w: 36,
          h: e.y + e.h - 60,
          vx: 0,
          vy: 0,
          damage: 26,
          life: 0.48,
          color: '#38BDF8',
        });
      }
    }
  } else if (e.bossId === 'emir_sayf') {
    // Emir Sayf Al-Sham (Damascus)
    if (v === 0) {
      e.aiTimer = 0.5;
      e.vx = e.facing * (p3 ? 680 : p2p ? 600 : 520);
    } else if (v === 1) {
      e.aiTimer = 0.44;
      const count = p3 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'blade',
          x: ex + e.facing * 18,
          y: ey - 14 + i * 14,
          w: 24,
          h: 24,
          vx: e.facing * (460 + i * 45),
          vy: (i - (count - 1) * 0.5) * 40,
          damage: 23,
          life: 2.2,
          maxLife: 2.2,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#10B981',
        });
      }
    } else if (v === 2) {
      e.aiTimer = 0.56;
      e.vy = -420;
      addShake(world, 9, 0.22);
      for (const dir of [-1, 1]) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'shockwave',
          x: ex,
          y: e.y + e.h - 28,
          w: 32,
          h: 28,
          vx: dir * (p3 ? 520 : 450),
          vy: 0,
          damage: 24,
          life: 1.55,
          maxLife: 1.55,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#10B981',
        });
      }
    } else {
      // Caravan Oil Barrel Salvo
      e.aiTimer = 0.48;
      const count = p3 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'barrel',
          x: ex + e.facing * 16,
          y: e.y + 8,
          w: 26,
          h: 26,
          vx: e.facing * (280 + i * 115),
          vy: -340 - i * 45,
          damage: 24,
          life: 2.2,
          maxLife: 2.2,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#F59E0B',
        });
      }
    }
  } else if (e.bossId === 'guardian_quds') {
    // Guardian Salah Al-Qudsi (Jerusalem)
    if (v === 0) {
      e.aiTimer = 0.54;
      e.vx = e.facing * (p3 ? 620 : p2p ? 550 : 480);
      if (p3) {
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: e.y + e.h - 28,
            w: 32,
            h: 28,
            vx: dir * 480,
            vy: 0,
            damage: 24,
            life: 1.5,
            maxLife: 1.5,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#FACC15',
          });
        }
      }
    } else if (v === 1) {
      e.aiTimer = 0.54;
      const count = p3 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        const lx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 110 + i * 110));
        spawnTelegraph(world, 0.54, lx, 60, 34, e.y + e.h - 60, '#FACC15', {
          kind: 'laser_beam',
          x: lx,
          y: 60,
          w: 34,
          h: e.y + e.h - 60,
          vx: 0,
          vy: 0,
          damage: 25,
          life: 0.48,
          color: '#FACC15',
        });
      }
    } else if (v === 2) {
      e.aiTimer = 0.52;
      e.vy = -440;
      addShake(world, 9, 0.24);
      for (let i = 0; i < (p3 ? 5 : 3); i++) {
        const dropX = Math.max(minX + 45, Math.min(world.width - 70, world.player.x - 160 + i * 95));
        spawnTelegraph(world, 0.54, dropX, 65, 28, e.y + e.h - 65, '#FEF08A', {
          kind: 'stalactite',
          x: dropX,
          y: 60,
          w: 28,
          h: 40,
          vx: 0,
          vy: 540,
          damage: 24,
          life: 2.2,
          color: '#FACC15',
        });
      }
    } else {
      // Sacred Light Volley
      e.aiTimer = 0.46;
      const count = p3 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'missile',
          x: ex + e.facing * 16,
          y: ey - 16 + i * 12,
          w: 26,
          h: 12,
          vx: e.facing * (470 + i * 50),
          vy: (i - (count - 1) * 0.5) * 38,
          damage: 24,
          life: 2.3,
          maxLife: 2.3,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#FACC15',
        });
      }
    }
  } else if (e.bossId === 'malik_petra') {
    // Malik Malichus (Petra Grand Tri-Region Climax Boss)
    if (v === 0) {
      e.aiTimer = 0.52;
      e.vx = e.facing * (p4 ? 750 : p3 ? 670 : p2p ? 600 : 520);
      addShake(world, 9, 0.24);
      if (p2p) {
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: e.y + e.h - 28,
            w: 32,
            h: 28,
            vx: dir * (p4 ? 590 : 510),
            vy: 0,
            damage: 25,
            life: 1.6,
            maxLife: 1.6,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: p4 ? '#2DD4BF' : '#FB7185',
          });
        }
      }
    } else if (v === 1) {
      // Anatolian Frost Storm + Egyptian Pharos Harpoons Convergence
      e.aiTimer = 0.46;
      const count = p4 ? 6 : p3 ? 5 : 4;
      for (let i = 0; i < count; i++) {
        const dropX = Math.max(minX + 45, Math.min(world.width - 70, world.player.x - 185 + i * 82));
        spawnTelegraph(world, 0.5, dropX, 60, 26, e.y + e.h - 60, i % 2 === 0 ? '#7DD3FC' : '#FB7185', {
          kind: i % 2 === 0 ? 'ice_spike' : 'stalactite',
          x: dropX,
          y: 55,
          w: 26,
          h: 40,
          vx: i % 2 === 0 ? -12 : 0,
          vy: p4 ? 610 : 550,
          damage: 25,
          life: 2.2,
          color: i % 2 === 0 ? '#7DD3FC' : '#FB7185',
        });
      }
    } else if (v === 2) {
      // Sanctum Beams + Rose Canyon Geysers
      e.aiTimer = 0.56;
      const count = p4 ? 4 : p3 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const lx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 115 + i * 115));
        spawnTelegraph(world, 0.52, lx, 60, 36, e.y + e.h - 60, '#2DD4BF', {
          kind: 'laser_beam',
          x: lx,
          y: 60,
          w: 36,
          h: e.y + e.h - 60,
          vx: 0,
          vy: 0,
          damage: 26,
          life: 0.48,
          color: '#2DD4BF',
        });
      }
    } else {
      // Tri-Region Volley (Blades & Missiles)
      e.aiTimer = 0.46;
      const count = p4 ? 5 : p3 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: i % 2 === 0 ? 'harpoon' : 'missile',
          x: ex + e.facing * 18,
          y: ey - 16 + i * 12,
          w: 26,
          h: 12,
          vx: e.facing * (485 + i * 42),
          vy: (i - (count - 1) * 0.5) * 38,
          damage: 24,
          life: 2.3,
          maxLife: 2.3,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: p4 ? '#2DD4BF' : '#FB7185',
        });
      }
    }
  } else if (e.bossId === 'guardian_taharqa') {
    const floorY = e.y + e.h;
    if (v === 0) {
      // Cataract Surge Dash
      e.aiTimer = 0.52;
      e.vx = e.facing * (p3 ? 650 : p2p ? 570 : 490);
    } else if (v === 1) {
      // Granite Pillar Drop
      e.aiTimer = 0.56;
      e.vx = 0;
      const pillars = p3 ? 4 : p2p ? 3 : 2;
      for (let i = 0; i < pillars; i++) {
        const px = minX + 90 + i * (p3 ? 255 : 320);
        spawnTelegraph(world, 0.55, px, 60, 30, floorY - 60, '#F59E0B', {
          kind: 'stalactite',
          x: px,
          y: 55,
          w: 30,
          h: 44,
          vx: 0,
          vy: p3 ? 600 : 540,
          damage: 22,
          life: 2.3,
          color: '#F59E0B',
        });
      }
    } else if (v === 2) {
      // Nile Geyser Eruption
      e.aiTimer = 0.62;
      e.vx = e.facing * 260;
      e.vy = -410;
      const geysers = p3 ? 3 : 2;
      const maxGeyserX = (world.bossLockedArena ? world.arenaMaxX : world.width) - 90;
      for (let i = 0; i < geysers; i++) {
        const gx = Math.max(minX + 40, Math.min(maxGeyserX, e.targetX + (i - (geysers - 1) * 0.5) * 150));
        spawnTelegraph(world, 0.54, gx, floorY - 150, 50, 150, '#38BDF8', {
          kind: 'geyser',
          x: gx,
          y: floorY - 150,
          w: 50,
          h: 150,
          vx: 0,
          vy: 0,
          damage: 24,
          life: 0.78,
          color: '#38BDF8',
        });
      }
    } else {
      // Solar Disc Barrage
      e.aiTimer = 0.44;
      e.vx = -e.facing * 180;
      const discs = p3 ? 4 : 3;
      for (let i = 0; i < discs; i++) {
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'missile',
          x: ex + e.facing * 18,
          y: ey - 20 + i * 14,
          w: 24,
          h: 14,
          vx: e.facing * (470 + i * 35),
          vy: (i - (discs - 1) * 0.5) * 40,
          damage: 22,
          life: 2.2,
          maxLife: 2.2,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#FACC15',
        });
      }
    }
  }
}

function applyEnemyPhysics(world: WorldState, e: EnemyEntity, dt: number) {
  const inLockedArena =
    (world.bossLockedArena &&
      (e.kind === 'boss' || (e.x >= world.arenaMinX - 120 && e.x <= world.arenaMaxX + 120))) ||
    (world.subBossLockedArena &&
      (e.isSubBoss || (e.kind !== 'boss' && e.x >= world.arenaMinX - 120 && e.x <= world.arenaMaxX + 120)));
  const minBoundX = (inLockedArena ? world.arenaMinX : 0) + 10;
  const maxBoundX = (inLockedArena ? world.arenaMaxX : world.width) - e.w - 10;

  const isAirborneBoss = Boolean(
    e.isFlyingBoss &&
      e.aiState !== 'death' &&
      (e.flightState === 'airborne' || e.flightState === 'diving' || e.flightState === 'takeoff')
  );

  if (isAirborneBoss) {
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.x < minBoundX) {
      e.x = minBoundX;
      e.vx = Math.abs(e.vx);
    } else if (e.x > maxBoundX) {
      e.x = maxBoundX;
      e.vx = -Math.abs(e.vx);
    }
    const floorY = getArenaFloorY(world, e.x + e.w * 0.5);
    const minY = 64;
    const maxY = floorY - e.h;
    if (e.y < minY) {
      e.y = minY;
      e.vy = Math.max(0, e.vy);
    }
    if (e.y >= maxY) {
      e.y = maxY;
      e.vy = 0;
      e.onGround = true;
    } else {
      e.onGround = false;
    }
    return;
  }

  // Carry moving/path/swing platform delta if standing on one
  if (e.onGround) {
    for (const plat of world.platforms) {
      if (!isPlatformActive(plat)) continue;
      if (e.x + e.w > plat.x + 2 && e.x < plat.x + plat.w - 2) {
        const sy = getPlatformSurfaceY(plat, e.x + e.w * 0.5);
        if (Math.abs(e.y + e.h - sy) <= 8) {
          if (plat.dx) e.x += plat.dx;
          if (plat.dy) e.y += plat.dy;
          break;
        }
      }
    }
  }

  // Gravity & light air-juggle hang damping while hurt
  const gravScale = !e.onGround && e.hurtTimer > 0 && e.vy > -120 ? 0.78 : 1;
  e.vy = Math.min(MAX_FALL_SPEED, e.vy + GRAVITY * gravScale * dt);
  if (e.hurtTimer > 0 && e.onGround) {
    e.vx *= Math.pow(0.76, dt * 60);
  }
  e.x += e.vx * dt;

  // Keep inside active arena / level bounds
  if (e.x < minBoundX) {
    e.x = minBoundX;
    e.vx = Math.abs(e.vx);
  } else if (e.x > maxBoundX) {
    e.x = maxBoundX;
    e.vx = -Math.abs(e.vx);
  }

  // Horizontal solid wall, closed mechanism gate & breakable wall collision for enemies
  for (const plat of world.platforms) {
    if (!isSolidBarrierPlatform(plat)) continue;
    if (rectOverlap(e.x, e.y + 6, e.w, Math.max(8, e.h - 12), plat.x, plat.y, plat.w, plat.h)) {
      if (e.vx > 0) {
        e.x = plat.x - e.w;
        e.vx = -Math.abs(e.vx);
      } else if (e.vx < 0) {
        e.x = plat.x + plat.w;
        e.vx = Math.abs(e.vx);
      }
    }
  }
  for (const prop of world.props) {
    if (prop.broken || prop.kind !== 'breakable_wall') continue;
    if (rectOverlap(e.x, e.y + 6, e.w, Math.max(8, e.h - 12), prop.x, prop.y, prop.w, prop.h)) {
      if (e.vx > 0) {
        e.x = prop.x - e.w;
        e.vx = -Math.abs(e.vx);
      } else if (e.vx < 0) {
        e.x = prop.x + prop.w;
        e.vx = Math.abs(e.vx);
      }
    }
  }

  const prevBottom = e.y + e.h;
  const wasOnGround = e.onGround;
  const preLandVy = e.vy;
  e.y += e.vy * dt;
  e.onGround = false;

  for (const plat of world.platforms) {
    if (!isPlatformActive(plat)) continue;
    if (e.x + e.w > plat.x + 2 && e.x < plat.x + plat.w - 2) {
      const surfaceY = getPlatformSurfaceY(plat, e.x + e.w * 0.5);
      const solidSnap = isSolidBarrierPlatform(plat) && e.vy >= 0 && e.y + e.h >= surfaceY && e.y + e.h <= surfaceY + 26;
      const topCross = e.vy >= 0 && prevBottom <= surfaceY + 18 && e.y + e.h >= surfaceY;
      if (solidSnap || topCross) {
        e.y = surfaceY - e.h;
        if (!wasOnGround && preLandVy > 340 && (e.hurtTimer > 0 || e.staggerTimer > 0) && e.impactBounceCount < 1 && e.kind !== 'boss') {
          e.vy = -preLandVy * 0.28;
          e.impactBounceCount++;
          spawnParticles(world, e.x + e.w * 0.5, surfaceY, 6, '#CBD5E1', 120);
          sound.land(false, resolveSurfaceMaterial(world, plat, e.x, surfaceY, e.w));
        } else {
          e.vy = 0;
          e.onGround = true;
          e.impactBounceCount = 0;
        }
      }
    }
  }

  if (e.y > world.height + 80) {
    if (e.kind === 'boss' || e.isSubBoss) {
      e.x = e.baseX;
      e.y = 420;
      e.vx = 0;
      e.vy = 0;
    } else if (e.aiState !== 'death') {
      startEnemyDeath(world, e);
      e.deathTimer = 0;
    }
  }
}

function updateProjectiles(world: WorldState, dt: number) {
  const p = world.player;
  const pHitY = p.slideTimer > 0 ? p.y + p.h - 32 : p.y;
  const pHitH = p.slideTimer > 0 ? 32 : p.h;

  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const pr = world.projectiles[i];
    pr.life -= dt;
    if (pr.life <= 0) {
      const followUp = pr.onExpireSpawn;
      world.projectiles.splice(i, 1);
      if (followUp) {
        addShake(world, 4, 0.12);
        spawnParticles(world, followUp.x + followUp.w * 0.5, followUp.y + followUp.h * 0.5, 8, followUp.color, 210, 'spark');
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: followUp.kind,
          x: followUp.x,
          y: followUp.y,
          w: followUp.w,
          h: followUp.h,
          vx: followUp.vx,
          vy: followUp.vy,
          damage: followUp.damage,
          life: followUp.life,
          maxLife: followUp.life,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: followUp.color,
        });
      }
      continue;
    }

    if (pr.kind === 'barrel' || pr.kind === 'cannonball') {
      pr.vy += GRAVITY * 0.75 * dt;
    }
    if (pr.boomerangReturn && pr.returnTimer !== undefined) {
      pr.returnTimer -= dt;
      if (pr.returnTimer <= 0) {
        pr.boomerangReturn = false;
        pr.vx = -pr.vx;
        pr.hitIds.clear();
      }
    }
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.rotation += dt * 14;

    if (pr.warningOnly) continue;

    if (pr.y > world.height + 80 || pr.x < -160 || pr.x > world.width + 160) {
      world.projectiles.splice(i, 1);
      continue;
    }

    if (pr.owner === 'player') {
      if (
        pr.returnTimer !== undefined &&
        !pr.boomerangReturn &&
        rectOverlap(pr.x, pr.y, pr.w, pr.h, p.x, p.y, p.w, p.h)
      ) {
        p.bladeAmmo = Math.min(p.maxBladeAmmo, p.bladeAmmo + 1);
        world.projectiles.splice(i, 1);
        continue;
      }
      for (const prop of world.props) {
        if (prop.broken || prop.kind === 'merchant' || prop.kind === 'artifact_pedestal') continue;
        if (rectOverlap(pr.x, pr.y, pr.w, pr.h, prop.x, prop.y, prop.w, prop.h)) {
          breakProp(world, prop);
        }
      }
      for (const obj of world.dynamicObjects) {
        if (obj.broken || obj.kind !== 'rolling_barrel') continue;
        if (rectOverlap(pr.x, pr.y, pr.w, pr.h, obj.x, obj.y, obj.w, obj.h)) {
          obj.vx = Math.sign(pr.vx || 1) * 340;
          obj.vy = Math.min(obj.vy, -85);
          sound.barrelImpact();
        }
      }
      const piercesGuard = pr.weaponId === 'solar_spear' || pr.weaponId === 'cedar_glaive';
      const kxMag = pr.weaponId === 'cedar_glaive' ? 280 : 140;
      const kyMag = pr.weaponId === 'cedar_glaive' ? -190 : -120;
      let destroyedByEnemy = false;
      for (let j = world.enemies.length - 1; j >= 0; j--) {
        const e = world.enemies[j];
        if (e.aiState === 'death' || e.aiState === 'intro' || e.aiState === 'dropin') continue;
        if (pr.hitIds.has(e.id)) continue;
        if (rectOverlap(pr.x, pr.y, pr.w, pr.h, e.x, e.y, e.w, e.h)) {
          pr.hitIds.add(e.id);
          pr.pierce--;
          damageEnemy(world, e, pr.damage, Math.sign(pr.vx) * kxMag, kyMag, piercesGuard, 'ranged');
          if (pr.pierce <= 0) {
            world.projectiles.splice(i, 1);
            destroyedByEnemy = true;
            break;
          }
        }
      }
      if (destroyedByEnemy) continue;
    } else {
      if (rectOverlap(pr.x, pr.y, pr.w, pr.h, p.x + 2, pHitY + 2, p.w - 4, pHitH - 4)) {
        const dmg = Math.round(pr.damage * (world.difficulty === 'hard' ? 1.2 : 1));
        damagePlayer(world, dmg, Math.sign(pr.vx || 1) * 200, -220, false);
        if (pr.kind !== 'geyser' && pr.kind !== 'laser_beam') {
          world.projectiles.splice(i, 1);
          continue;
        }
      } else if (
        world.relicBeacon &&
        !pr.hitIds.has(-999) &&
        rectOverlap(pr.x, pr.y, pr.w, pr.h, world.relicBeacon.x, world.relicBeacon.y, world.relicBeacon.w, world.relicBeacon.h)
      ) {
        pr.hitIds.add(-999);
        world.relicBeacon.hp = Math.max(0, world.relicBeacon.hp - pr.damage);
        world.relicBeacon.flashTimer = 0.25;
        spawnParticles(world, pr.x, pr.y, 8, '#F43F5E', 180);
        addFloatingText(world, world.relicBeacon.x + world.relicBeacon.w * 0.5, world.relicBeacon.y - 12, `RELIC -${pr.damage}`, '#F43F5E', 14);
        if (pr.kind !== 'geyser' && pr.kind !== 'laser_beam') {
          world.projectiles.splice(i, 1);
        }
        if (world.relicBeacon.hp <= 0 && !world.finished) {
          world.finished = true;
          world.victory = false;
          sound.defeat();
        }
        if (pr.kind !== 'geyser' && pr.kind !== 'laser_beam') continue;
      }
    }

    // Solid terrain / barrier collision for physical projectiles (skip shockwave/geyser/laser_beam)
    if (
      pr.kind !== 'shockwave' &&
      pr.kind !== 'geyser' &&
      pr.kind !== 'laser_beam' &&
      pr.kind !== 'telegraph'
    ) {
      let hitWall = false;
      for (const plat of world.platforms) {
        if (!isSolidBarrierPlatform(plat)) continue;
        // Overhead stalactites/cannonballs pass safely down through upper ceiling blocks near y < 140
        if (pr.vy > 0 && pr.y < 140 && plat.y < 160) continue;
        if (rectOverlap(pr.x, pr.y, pr.w, pr.h, plat.x, plat.y, plat.w, plat.h)) {
          hitWall = true;
          break;
        }
      }
      if (!hitWall && pr.owner === 'enemy') {
        for (const prop of world.props) {
          if (prop.broken || prop.kind !== 'breakable_wall') continue;
          if (rectOverlap(pr.x, pr.y, pr.w, pr.h, prop.x, prop.y, prop.w, prop.h)) {
            hitWall = true;
            break;
          }
        }
      }
      if (hitWall) {
        spawnParticles(world, pr.x + pr.w * 0.5, pr.y + pr.h * 0.5, 6, pr.color || '#E2E8F0', 140, 'spark');
        if (pr.owner === 'player' && pr.boomerangReturn) {
          pr.boomerangReturn = false;
          pr.vx = -pr.vx;
          pr.x += Math.sign(pr.vx || -1) * 8;
          pr.hitIds.clear();
          sound.guardClang();
        } else {
          if (pr.kind === 'barrel' || pr.kind === 'cannonball') {
            sound.barrelImpact();
            addShake(world, 3, 0.1);
          }
          world.projectiles.splice(i, 1);
        }
      }
    }
  }
}

function updatePickups(world: WorldState, dt: number) {
  const p = world.player;
  const px = p.x + p.w * 0.5;
  const py = p.y + p.h * 0.5;

  for (let i = world.pickups.length - 1; i >= 0; i--) {
    const pk = world.pickups[i];
    pk.life -= dt;
    if (pk.life <= 0) {
      world.pickups.splice(i, 1);
      continue;
    }

    pk.vy = Math.min(600, pk.vy + GRAVITY * 0.8 * dt);
    pk.x = Math.max(16, Math.min(world.width - 16, pk.x + pk.vx * dt));
    const prevY = pk.y;
    pk.y += pk.vy * dt;
    pk.vx *= 0.96;

    for (const plat of world.platforms) {
      if (!isPlatformActive(plat)) continue;
      if (pk.x > plat.x && pk.x < plat.x + plat.w) {
        const surfaceY = getPlatformSurfaceY(plat, pk.x);
        if (pk.vy >= 0 && prevY <= surfaceY + 8 && pk.y >= surfaceY - 10) {
          pk.y = surfaceY - 10;
          pk.vy = -pk.vy * 0.35;
          if (Math.abs(pk.vy) < 40) pk.vy = 0;
        }
      }
    }

    if (p.dead) continue;
    const dx = px - pk.x;
    const dy = py - pk.y;
    const d = Math.hypot(dx, dy);
    if (d < 130) {
      pk.x += (dx / Math.max(1, d)) * 420 * dt;
      pk.y += (dy / Math.max(1, d)) * 420 * dt;
    }

    if (d < 34) {
      if (pk.kind === 'coin') {
        world.coinsRun += pk.value;
        world.score += pk.value * 2;
        sound.coin(world.coinStreak);
        world.coinStreak = Math.min(12, world.coinStreak + 1);
        world.coinStreakTimer = 1.2;
        addFloatingText(world, pk.x, pk.y - 10, `+${pk.value}`, '#FACC15', 14);
      } else if (pk.kind === 'heal') {
        const healAmt = world.difficulty === 'hard' ? Math.max(10, Math.round(pk.value * 0.6)) : pk.value;
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
        sound.heal();
        addFloatingText(world, pk.x, pk.y - 12, `+${healAmt} HP`, '#10B981', 15);
      } else if (pk.kind === 'special') {
        p.special = Math.min(100, p.special + pk.value);
        sound.heal();
        addFloatingText(world, pk.x, pk.y - 12, `+FURY`, '#F59E0B', 15);
      } else if (pk.kind === 'ammo') {
        p.bladeAmmo = Math.min(p.maxBladeAmmo, p.bladeAmmo + pk.value);
        sound.bladeThrow();
        addFloatingText(world, pk.x, pk.y - 12, `+${pk.value} BLADES`, '#38BDF8', 15);
      } else if (pk.kind === 'gem') {
        world.gemsRun += pk.value;
        world.score += 250;
        sound.chest();
        addFloatingText(world, pk.x, pk.y - 12, `+${pk.value} YAKUT`, '#F43F5E', 16);
      }
      world.pickups.splice(i, 1);
    }
  }
}

function damagePlayer(
  world: WorldState,
  dmg: number,
  kx: number,
  ky: number,
  bypassInvuln: boolean
) {
  const p = world.player;
  if (p.dead || world.finished) return;
  if (!bypassInvuln && p.invulnTimer > 0) return;

  let finalDmg = dmg;
  const shieldDef = SHIELD_DEFS.find((s) => s.id === world.equippedShieldId);
  if (shieldDef && shieldDef.damageReduction > 0 && p.shieldCharge >= 25 && !bypassInvuln) {
    finalDmg = Math.max(2, Math.round(finalDmg * (1 - shieldDef.damageReduction)));
    p.shieldCharge = Math.max(0, p.shieldCharge - 25);
    sound.guardClang();
    spawnParticles(world, p.x + p.w * 0.5, p.y + p.h * 0.5, 8, shieldDef.color, 200, 'spark');
    addFloatingText(world, p.x + p.w * 0.5, p.y - 24, `SHIELD BLOCK!`, shieldDef.color, 14);
    if (shieldDef.parryReflectDmg > 0 && (p.counterWindowTimer > 0 || p.dodgeTimer > 0 || p.slideTimer > 0)) {
      for (const en of world.enemies) {
        if (en.aiState === 'death') continue;
        if (Math.hypot(en.x + en.w * 0.5 - (p.x + p.w * 0.5), en.y + en.h * 0.5 - (p.y + p.h * 0.5)) < 150) {
          damageEnemy(world, en, shieldDef.parryReflectDmg, Math.sign(en.x - p.x) * 220, -160, true, 'heavy');
        }
      }
    }
  }
  if (p.ironBuffTimer > 0) {
    finalDmg = Math.max(1, Math.round(finalDmg * 0.5));
  }

  p.hp = Math.max(0, p.hp - finalDmg);
  p.invulnTimer = 0.85;
  p.hurtTimer = 0.22;
  p.hitFlashTimer = 0.16;
  p.vx = kx;
  p.vy = ky;
  p.attackTimer = 0;
  p.attackType = 'none';
  world.damageTaken += finalDmg;
  world.combo = 0;
  world.comboTimer = 0;
  p.special = Math.min(100, p.special + 8);

  sound.playerHurt();
  addShake(world, 7, 0.18);
  world.flashAlpha = 0.25;
  world.flashColor = '#DC2626';
  spawnParticles(world, p.x + p.w * 0.5, p.y + p.h * 0.5, 10, '#EF4444', 220);
  addFloatingText(world, p.x + p.w * 0.5, p.y - 10, `-${finalDmg}`, '#EF4444', 17);

  if (p.hp <= 0) {
    p.hp = 0;
    p.dead = true;
    p.deathDuration = 1.15;
    p.deathTimer = 1.15;
    p.hurtTimer = 0;
    p.invulnTimer = 0;
    p.slideTimer = 0;
    p.dodgeTimer = 0;
    p.onLadder = false;
    p.queuedAttack = false;
    p.queuedHeavy = false;
    p.vx = kx !== 0 ? Math.sign(kx) * Math.max(120, Math.abs(kx) * 0.65) : -p.facing * 140;
    p.vy = Math.min(ky, -260);
    world.hitstopTimer = 0.08;
    addShake(world, 10, 0.3);
    spawnParticles(world, p.x + p.w * 0.5, p.y + p.h * 0.5, 16, '#DC2626', 260, 'spark');
  }
}

function updateParticlesAndText(world: WorldState, dt: number) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      world.particles.splice(i, 1);
      continue;
    }
    if (pt.shape === 'ring') {
      pt.size += dt * 180;
    } else {
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    pt.alpha = Math.max(0, pt.life / pt.maxLife);
  }

  for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
    const ft = world.floatingTexts[i];
    ft.life -= dt;
    ft.y += ft.vy * dt;
    if (ft.life <= 0) world.floatingTexts.splice(i, 1);
  }
}

function updateWeather(world: WorldState, dt: number) {
  const weather = world.chapter.theme.weather;
  for (const w of world.weather) {
    w.x += w.vx * dt;
    w.y += w.vy * dt;
    if (w.y > 760) {
      w.y = -20;
      w.x = nextWorldRandom(world) * 1400;
    } else if (w.y < -20) {
      w.y = 750;
      w.x = nextWorldRandom(world) * 1400;
    }
    if (w.x < -40) w.x = 1380;
    if (w.x > 1400) w.x = 0;
    if (weather === 'embers') w.vx = Math.sin(world.elapsedSec * 2 + w.y * 0.02) * 35;
    else if (weather === 'snow') w.vx = Math.sin(world.elapsedSec * 1.4 + w.y * 0.015) * 35;
  }
}

function updateCamera(world: WorldState, dt: number) {
  const viewW = 1280;
  const viewH = 720;
  const arenaLocked = world.bossLockedArena || world.subBossLockedArena;
  const desiredLookAhead = arenaLocked
    ? world.player.facing * 24
    : world.player.facing * 72 + Math.max(-65, Math.min(65, world.player.vx * 0.14));
  const lookSmooth = 1 - Math.exp(-4.5 * dt);
  world.cameraLookAheadX += (desiredLookAhead - world.cameraLookAheadX) * lookSmooth;

  let focusX = world.player.x + world.player.w * 0.5;
  let focusY = world.player.y + world.player.h * 0.5;

  if ((world.bossLockedArena || world.mode === 'boss_rush') && world.activeBossId !== null) {
    const boss = world.enemies.find((en) => en.id === world.activeBossId && en.aiState !== 'death');
    if (boss && boss.isFlyingBoss) {
      focusX = focusX * 0.72 + (boss.x + boss.w * 0.5) * 0.28;
      focusY = focusY * 0.64 + (boss.y + boss.h * 0.5) * 0.36;
    }
  }

  const targetX = focusX - viewW * 0.5 + world.cameraLookAheadX;
  const targetY = focusY - viewH * 0.56;

  const minX = arenaLocked ? world.arenaMinX : 0;
  const maxX = Math.max(minX, (arenaLocked ? world.arenaMaxX : world.width) - viewW);
  const clampedX = Math.max(minX, Math.min(maxX, targetX));
  const clampedY = Math.max(0, Math.min(Math.max(0, world.height - viewH), targetY));

  const smooth = 1 - Math.exp(-7.2 * dt);
  world.cameraX += (clampedX - world.cameraX) * smooth;
  world.cameraY += (clampedY - world.cameraY) * smooth;
}
