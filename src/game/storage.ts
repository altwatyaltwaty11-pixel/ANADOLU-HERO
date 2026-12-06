import {
  ACHIEVEMENTS,
  ARTIFACT_DEFS,
  CITY_CHAPTERS,
  COSTUMES,
  DAILY_QUEST_TEMPLATES,
  ELIXIR_DEFS,
  EXTRA_STAGES,
  SHIELD_DEFS,
  WEAPON_DEFS,
} from './data';
import {
  ChapterProgress,
  CityId,
  ComputedPlayerStats,
  CostumeDef,
  DailyQuestItem,
  DailyQuestsState,
  ElixirDef,
  ElixirId,
  ExtraStageId,
  RunReplay,
  RunResult,
  SaveData,
  ShieldDef,
  ShieldId,
  WeaponDef,
  WeaponId,
} from './types';
export type { ComputedPlayerStats };

const STORAGE_KEY = 'anadolu_hero_save_v1';

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDayDiff(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return 99;
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86400000);
}

export function buildDailyQuestsForDate(dateKey: string): DailyQuestsState {
  const core = DAILY_QUEST_TEMPLATES.filter((t) => t.core);
  const rotatingPool = DAILY_QUEST_TEMPLATES.filter((t) => !t.core);
  const numericSeed = Number(dateKey.replace(/-/g, '')) || 0;
  const rotatingPick = rotatingPool[numericSeed % rotatingPool.length];
  const chosen = [...core, rotatingPick];
  const quests: DailyQuestItem[] = chosen.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    target: t.target,
    progress: 0,
    rewardCoins: t.rewardCoins,
    rewardGems: t.rewardGems,
    claimed: false,
  }));
  return { dateKey, quests };
}

export function computeDailyStreakReward(nextStreak: number): { coins: number; gems: number; isWeeklyMilestone: boolean } {
  const safeStreak = Math.max(1, nextStreak);
  const coins = 100 + Math.min(safeStreak - 1, 13) * 40;
  const isWeeklyMilestone = safeStreak % 7 === 0;
  const gems = isWeeklyMilestone ? 3 : 0;
  return { coins, gems, isWeeklyMilestone };
}

function makeDefaultChapters(allUnlocked = false): Record<CityId, ChapterProgress> {
  const empty = (unlocked = false): ChapterProgress => ({
    unlocked: allUnlocked || unlocked,
    completed: false,
    stars: 0,
    bestScore: 0,
    bestTimeSec: null,
    bestCombo: 0,
    chestsFound: [],
  });
  return {
    istanbul: empty(true),
    cappadocia: empty(false),
    antalya: empty(false),
    trabzon: empty(false),
    ankara: empty(false),
    izmir: empty(false),
    mardin: empty(false),
    erzurum: empty(false),
    cairo: empty(true),
    giza: empty(false),
    luxor: empty(false),
    alexandria: empty(false),
    aswan: empty(false),
    damascus: empty(true),
    jerusalem: empty(false),
    beirut: empty(false),
    petra: empty(false),
    crimson_sanctum: empty(false),
    cordoba: empty(true),
    seville: empty(false),
    toledo: empty(false),
    granada: empty(false),
  };
}

export function createDefaultSave(): SaveData {
  return {
    version: 2,
    coins: 250,
    gems: 1,
    challengeTokens: 2,
    costumeTickets: 0,
    totalKills: 0,
    totalCoinsCollected: 0,
    totalBossesDefeated: 0,
    highestCombo: 0,
    secretRoomsBroken: 0,
    rewardSpins: 0,
    equippedCostume: 'anatolian_hero',
    unlockedCostumes: ['anatolian_hero'],
    unlockedWeapons: ['crescent_blade'],
    equippedWeapon: 'crescent_blade',
    unlockedShields: ['none'],
    equippedShield: 'none',
    elixirStock: {
      vital_elixir: 1,
      fury_tonic: 0,
      iron_draught: 0,
    },
    equippedElixir: 'vital_elixir',
    discoveredArtifacts: [],
    upgrades: {
      vitality: 0,
      strike: 0,
      agility: 0,
      spirit: 0,
      bladeMastery: 0,
      guardBreaker: 0,
    },
    moves: {
      fiveHitCombo: false,
      aerialSlam: false,
      crescentBlade: false,
      whirlwindKick: false,
    },
    chapters: makeDefaultChapters(false),
    hardChapters: makeDefaultChapters(true),
    extraStageProgress: {
      anatolia_siege: { completed: false, stars: 0, bestScore: 0 },
      cairo_holdout: { completed: false, stars: 0, bestScore: 0 },
      petra_relic_defense: { completed: false, stars: 0, bestScore: 0 },
      elite_bounty: { completed: false, stars: 0, bestScore: 0 },
      twin_wardens: { completed: false, stars: 0, bestScore: 0 },
      tri_region_trial: { completed: false, stars: 0, bestScore: 0 },
      alhambra_gauntlet: { completed: false, stars: 0, bestScore: 0 },
    },
    survivalUnlocks: {
      medium: false,
      hard: false,
    },
    achievements: [],
    replays: {},
    modeRecords: {
      timeAttackBest: {},
      comboChallengeBest: 0,
      survivalBestWave: 0,
      survivalBestScore: 0,
      bossRushBestTime: null,
      subBossRushBestTime: null,
      scoreChallengeBest: 0,
    },
    settings: {
      sfxVolume: 0.75,
      musicVolume: 0.45,
      screenShake: true,
      touchControls: 'auto',
      particleQuality: 'high',
      touchScale: 1,
      touchBottomOffset: 12,
      touchOpacity: 0.92,
    },
    dailyLogin: {
      streak: 0,
      lastClaimDate: null,
      totalClaims: 0,
    },
    dailyQuests: buildDailyQuestsForDate(getLocalDateKey()),
  };
}

export function loadSaveData(): SaveData {
  const def = createDefaultSave();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const merged: SaveData = {
      ...def,
      ...parsed,
      upgrades: { ...def.upgrades, ...(parsed.upgrades || {}) },
      moves: { ...def.moves, ...(parsed.moves || {}) },
      chapters: {
        istanbul: { ...def.chapters.istanbul, ...(parsed.chapters?.istanbul || {}) },
        cappadocia: { ...def.chapters.cappadocia, ...(parsed.chapters?.cappadocia || {}) },
        antalya: { ...def.chapters.antalya, ...(parsed.chapters?.antalya || {}) },
        trabzon: { ...def.chapters.trabzon, ...(parsed.chapters?.trabzon || {}) },
        ankara: { ...def.chapters.ankara, ...(parsed.chapters?.ankara || {}) },
        izmir: { ...def.chapters.izmir, ...(parsed.chapters?.izmir || {}) },
        mardin: { ...def.chapters.mardin, ...(parsed.chapters?.mardin || {}) },
        erzurum: { ...def.chapters.erzurum, ...(parsed.chapters?.erzurum || {}) },
        cairo: { ...def.chapters.cairo, ...(parsed.chapters?.cairo || {}) },
        giza: { ...def.chapters.giza, ...(parsed.chapters?.giza || {}) },
        luxor: { ...def.chapters.luxor, ...(parsed.chapters?.luxor || {}) },
        alexandria: { ...def.chapters.alexandria, ...(parsed.chapters?.alexandria || {}) },
        aswan: { ...def.chapters.aswan, ...(parsed.chapters?.aswan || {}) },
        damascus: { ...def.chapters.damascus, ...(parsed.chapters?.damascus || {}) },
        jerusalem: { ...def.chapters.jerusalem, ...(parsed.chapters?.jerusalem || {}) },
        beirut: { ...def.chapters.beirut, ...(parsed.chapters?.beirut || {}) },
        petra: { ...def.chapters.petra, ...(parsed.chapters?.petra || {}) },
        crimson_sanctum: { ...def.chapters.crimson_sanctum, ...(parsed.chapters?.crimson_sanctum || {}) },
        cordoba: { ...def.chapters.cordoba, ...(parsed.chapters?.cordoba || {}) },
        seville: { ...def.chapters.seville, ...(parsed.chapters?.seville || {}) },
        toledo: { ...def.chapters.toledo, ...(parsed.chapters?.toledo || {}) },
        granada: { ...def.chapters.granada, ...(parsed.chapters?.granada || {}) },
      },
      hardChapters: {
        istanbul: { ...def.hardChapters.istanbul, ...(parsed.hardChapters?.istanbul || {}), unlocked: true },
        cappadocia: { ...def.hardChapters.cappadocia, ...(parsed.hardChapters?.cappadocia || {}), unlocked: true },
        antalya: { ...def.hardChapters.antalya, ...(parsed.hardChapters?.antalya || {}), unlocked: true },
        trabzon: { ...def.hardChapters.trabzon, ...(parsed.hardChapters?.trabzon || {}), unlocked: true },
        ankara: { ...def.hardChapters.ankara, ...(parsed.hardChapters?.ankara || {}), unlocked: true },
        izmir: { ...def.hardChapters.izmir, ...(parsed.hardChapters?.izmir || {}), unlocked: true },
        mardin: { ...def.hardChapters.mardin, ...(parsed.hardChapters?.mardin || {}), unlocked: true },
        erzurum: { ...def.hardChapters.erzurum, ...(parsed.hardChapters?.erzurum || {}), unlocked: true },
        cairo: { ...def.hardChapters.cairo, ...(parsed.hardChapters?.cairo || {}), unlocked: true },
        giza: { ...def.hardChapters.giza, ...(parsed.hardChapters?.giza || {}), unlocked: true },
        luxor: { ...def.hardChapters.luxor, ...(parsed.hardChapters?.luxor || {}), unlocked: true },
        alexandria: { ...def.hardChapters.alexandria, ...(parsed.hardChapters?.alexandria || {}), unlocked: true },
        aswan: { ...def.hardChapters.aswan, ...(parsed.hardChapters?.aswan || {}), unlocked: true },
        damascus: { ...def.hardChapters.damascus, ...(parsed.hardChapters?.damascus || {}), unlocked: true },
        jerusalem: { ...def.hardChapters.jerusalem, ...(parsed.hardChapters?.jerusalem || {}), unlocked: true },
        beirut: { ...def.hardChapters.beirut, ...(parsed.hardChapters?.beirut || {}), unlocked: true },
        petra: { ...def.hardChapters.petra, ...(parsed.hardChapters?.petra || {}), unlocked: true },
        crimson_sanctum: { ...def.hardChapters.crimson_sanctum, ...(parsed.hardChapters?.crimson_sanctum || {}), unlocked: true },
        cordoba: { ...def.hardChapters.cordoba, ...(parsed.hardChapters?.cordoba || {}), unlocked: true },
        seville: { ...def.hardChapters.seville, ...(parsed.hardChapters?.seville || {}), unlocked: true },
        toledo: { ...def.hardChapters.toledo, ...(parsed.hardChapters?.toledo || {}), unlocked: true },
        granada: { ...def.hardChapters.granada, ...(parsed.hardChapters?.granada || {}), unlocked: true },
      },
      extraStageProgress: {
        ...def.extraStageProgress,
        ...(parsed.extraStageProgress || {}),
      },
      survivalUnlocks: {
        ...def.survivalUnlocks,
        ...(parsed.survivalUnlocks || {}),
      },
      elixirStock: {
        ...def.elixirStock,
        ...(parsed.elixirStock || {}),
      },
      unlockedWeapons:
        Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
          ? Array.from(new Set(['crescent_blade', ...parsed.unlockedWeapons])) as WeaponId[]
          : def.unlockedWeapons,
      unlockedShields:
        Array.isArray(parsed.unlockedShields) && parsed.unlockedShields.length > 0
          ? Array.from(new Set(['none', ...parsed.unlockedShields])) as ShieldId[]
          : def.unlockedShields,
      discoveredArtifacts: Array.isArray(parsed.discoveredArtifacts) ? parsed.discoveredArtifacts : [],
      modeRecords: {
        ...def.modeRecords,
        ...(parsed.modeRecords || {}),
        timeAttackBest: {
          ...def.modeRecords.timeAttackBest,
          ...(parsed.modeRecords?.timeAttackBest || {}),
        },
      },
      settings: { ...def.settings, ...(parsed.settings || {}) },
      dailyLogin: {
        ...def.dailyLogin,
        ...(parsed.dailyLogin || {}),
      },
      dailyQuests:
        parsed.dailyQuests &&
        parsed.dailyQuests.dateKey === getLocalDateKey() &&
        Array.isArray(parsed.dailyQuests.quests) &&
        parsed.dailyQuests.quests.length > 0
          ? parsed.dailyQuests
          : buildDailyQuestsForDate(getLocalDateKey()),
      unlockedCostumes:
        Array.isArray(parsed.unlockedCostumes) && parsed.unlockedCostumes.length > 0
          ? Array.from(new Set(['anatolian_hero', ...parsed.unlockedCostumes]))
          : def.unlockedCostumes,
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      replays: (() => {
        const clean: Record<string, RunReplay> = {};
        if (parsed.replays && typeof parsed.replays === 'object') {
          for (const [k, rep] of Object.entries(parsed.replays)) {
            if (
              rep &&
              typeof rep === 'object' &&
              typeof rep.id === 'string' &&
              typeof rep.cityId === 'string' &&
              typeof rep.mode === 'string' &&
              typeof rep.seed === 'number' &&
              rep.loadout &&
              Array.isArray(rep.chunks) &&
              rep.chunks.length > 0
            ) {
              clean[k] = rep;
            }
          }
        }
        return clean;
      })(),
    };
    merged.chapters.istanbul.unlocked = true;
    merged.chapters.cairo.unlocked = true;
    merged.chapters.damascus.unlocked = true;
    merged.chapters.cordoba.unlocked = true;
    // Preserve prior Petra unlock / progress on older saves when inserting Beirut before Petra
    if (merged.chapters.jerusalem.completed || merged.chapters.petra.unlocked || merged.chapters.petra.completed) {
      merged.chapters.beirut.unlocked = true;
    }
    // Preserve sequential chapter unlock continuity per region
    for (const region of ['anatolia', 'egypt', 'levant', 'andalus'] as const) {
      const regionChapters = CITY_CHAPTERS.filter((c) => c.region === region);
      for (let i = 0; i + 1 < regionChapters.length; i++) {
        const curId = regionChapters[i].id;
        const nextId = regionChapters[i + 1].id;
        if (merged.chapters[curId].completed) {
          merged.chapters[nextId].unlocked = true;
        }
      }
    }
    return syncDailyStateForToday(merged);
  } catch {
    return def;
  }
}

export function syncDailyStateForToday(save: SaveData, date = new Date()): SaveData {
  const today = getLocalDateKey(date);
  let nextLogin = save.dailyLogin ?? { streak: 0, lastClaimDate: null, totalClaims: 0 };
  if (nextLogin.lastClaimDate) {
    const diff = getDayDiff(nextLogin.lastClaimDate, today);
    if (diff > 1 && nextLogin.streak !== 0) {
      nextLogin = { ...nextLogin, streak: 0 };
    }
  }
  const nextQuests =
    save.dailyQuests && save.dailyQuests.dateKey === today && save.dailyQuests.quests.length > 0
      ? save.dailyQuests
      : buildDailyQuestsForDate(today);
  if (nextLogin === save.dailyLogin && nextQuests === save.dailyQuests) {
    return save;
  }
  return {
    ...save,
    dailyLogin: nextLogin,
    dailyQuests: nextQuests,
  };
}

export function getNextDailyStreakPreview(save: SaveData, date = new Date()): {
  canClaimToday: boolean;
  currentDisplayStreak: number;
  upcomingStreak: number;
  upcomingReward: { coins: number; gems: number; isWeeklyMilestone: boolean };
} {
  const today = getLocalDateKey(date);
  const last = save.dailyLogin.lastClaimDate;
  const diff = last ? getDayDiff(last, today) : 99;
  const canClaimToday = last !== today;
  const effectiveCurrent = last === today || diff === 1 ? save.dailyLogin.streak : 0;
  const upcomingStreak = canClaimToday ? effectiveCurrent + 1 : effectiveCurrent;
  return {
    canClaimToday,
    currentDisplayStreak: effectiveCurrent,
    upcomingStreak,
    upcomingReward: computeDailyStreakReward(canClaimToday ? upcomingStreak : Math.max(1, effectiveCurrent)),
  };
}

export function claimDailyLoginStreak(save: SaveData, date = new Date()): SaveData {
  const synced = syncDailyStateForToday(save, date);
  const today = getLocalDateKey(date);
  if (synced.dailyLogin.lastClaimDate === today) {
    return synced;
  }
  const prevLast = synced.dailyLogin.lastClaimDate;
  const diff = prevLast ? getDayDiff(prevLast, today) : 99;
  const nextStreak = diff === 1 ? synced.dailyLogin.streak + 1 : 1;
  const reward = computeDailyStreakReward(nextStreak);
  return {
    ...synced,
    coins: synced.coins + reward.coins,
    gems: synced.gems + reward.gems,
    totalCoinsCollected: synced.totalCoinsCollected + reward.coins,
    dailyLogin: {
      streak: nextStreak,
      lastClaimDate: today,
      totalClaims: synced.dailyLogin.totalClaims + 1,
    },
  };
}

export function recordDailyQuestProgress(save: SaveData, result: RunResult, date = new Date()): SaveData {
  const synced = syncDailyStateForToday(save, date);
  const nextQuests = synced.dailyQuests.quests.map((q) => {
    if (q.claimed) return q;
    let nextProgress = q.progress;
    if (q.id === 'defeat_enemies') {
      nextProgress = Math.min(q.target, q.progress + Math.max(0, result.kills));
    } else if (q.id === 'collect_coins') {
      nextProgress = Math.min(q.target, q.progress + Math.max(0, result.coinsEarned));
    } else if (q.id === 'high_combo') {
      nextProgress = Math.min(q.target, Math.max(q.progress, result.maxCombo));
    } else if (q.id === 'defeat_bosses') {
      nextProgress = Math.min(q.target, q.progress + Math.max(0, result.bossesDefeated));
    } else if (q.id === 'clear_chapters') {
      const cleared = result.victory && (result.mode === 'story' || result.mode === 'time_attack') ? 1 : 0;
      nextProgress = Math.min(q.target, q.progress + cleared);
    }
    return nextProgress === q.progress ? q : { ...q, progress: nextProgress };
  });
  return {
    ...synced,
    dailyQuests: {
      ...synced.dailyQuests,
      quests: nextQuests,
    },
  };
}

export function claimDailyQuest(save: SaveData, questId: string, date = new Date()): SaveData {
  const synced = syncDailyStateForToday(save, date);
  const targetQuest = synced.dailyQuests.quests.find((q) => q.id === questId);
  if (!targetQuest || targetQuest.claimed || targetQuest.progress < targetQuest.target) {
    return synced;
  }
  return {
    ...synced,
    coins: synced.coins + targetQuest.rewardCoins,
    gems: synced.gems + targetQuest.rewardGems,
    challengeTokens: synced.challengeTokens + 1,
    totalCoinsCollected: synced.totalCoinsCollected + targetQuest.rewardCoins,
    dailyQuests: {
      ...synced.dailyQuests,
      quests: synced.dailyQuests.quests.map((q) =>
        q.id === questId ? { ...q, claimed: true } : q
      ),
    },
  };
}

export function persistSaveData(save: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getEquippedCostume(save: SaveData): CostumeDef {
  return COSTUMES.find((c) => c.id === save.equippedCostume) || COSTUMES[0];
}

export function getEquippedWeapon(save: SaveData, overrideId?: WeaponId): WeaponDef {
  const id = overrideId || save.equippedWeapon || 'crescent_blade';
  return WEAPON_DEFS.find((w) => w.id === id) || WEAPON_DEFS[0];
}

export function getEquippedShield(save: SaveData): ShieldDef {
  return SHIELD_DEFS.find((s) => s.id === save.equippedShield) || SHIELD_DEFS[0];
}

export function getEquippedElixir(save: SaveData): ElixirDef {
  return ELIXIR_DEFS.find((e) => e.id === save.equippedElixir) || ELIXIR_DEFS[0];
}

export interface RewardMachineOutcome {
  id: string;
  label: string;
  category: 'coins' | 'gems' | 'elixir' | 'ticket' | 'artifact';
  detail: string;
  color: string;
}

export function spinRewardMachine(save: SaveData): {
  updatedSave: SaveData;
  outcome: RewardMachineOutcome | null;
} {
  if (save.challengeTokens < 1) {
    return { updatedSave: save, outcome: null };
  }
  const missingArtifacts = ARTIFACT_DEFS.filter((a) => !save.discoveredArtifacts.includes(a.id));
  const lockedCostumes = COSTUMES.filter((c) => !save.unlockedCostumes.includes(c.id));
  const roll = Math.random();

  let nextSave: SaveData = {
    ...save,
    challengeTokens: save.challengeTokens - 1,
    rewardSpins: (save.rewardSpins ?? 0) + 1,
    elixirStock: { ...save.elixirStock },
  };
  let outcome: RewardMachineOutcome;

  if (roll < 0.22 && missingArtifacts.length > 0) {
    const pick = missingArtifacts[Math.floor(Math.random() * missingArtifacts.length)];
    nextSave.discoveredArtifacts = [...save.discoveredArtifacts, pick.id];
    outcome = {
      id: pick.id,
      label: pick.name,
      category: 'artifact',
      detail: `Added to Artifact Codex (${pick.era})`,
      color: pick.color,
    };
  } else if (roll < 0.4 && lockedCostumes.length > 0) {
    nextSave.costumeTickets = (save.costumeTickets ?? 0) + 1;
    outcome = {
      id: 'ticket',
      label: '1x Costume Ticket',
      category: 'ticket',
      detail: 'Redeem in Wardrobe to unlock any costume!',
      color: '#EC4899',
    };
  } else if (roll < 0.62) {
    const pickElixir = ELIXIR_DEFS[Math.floor(Math.random() * ELIXIR_DEFS.length)];
    nextSave.elixirStock[pickElixir.id] = (nextSave.elixirStock[pickElixir.id] ?? 0) + 2;
    outcome = {
      id: pickElixir.id,
      label: `2x ${pickElixir.name}`,
      category: 'elixir',
      detail: pickElixir.effectLabel,
      color: pickElixir.color,
    };
  } else if (roll < 0.8) {
    nextSave.gems += 2;
    outcome = {
      id: 'gems_2',
      label: '+2 Yakut Gems',
      category: 'gems',
      detail: 'Added to your treasury for elite gear & moves.',
      color: '#F43F5E',
    };
  } else {
    const bonusCoins = 220 + Math.floor(Math.random() * 140);
    nextSave.coins += bonusCoins;
    nextSave.totalCoinsCollected += bonusCoins;
    outcome = {
      id: 'coins_jackpot',
      label: `+${bonusCoins} Akçe Coins`,
      category: 'coins',
      detail: 'Grand Bazaar treasury payout.',
      color: '#F59E0B',
    };
  }

  return { updatedSave: nextSave, outcome };
}

export function computePlayerStats(save: SaveData): ComputedPlayerStats {
  const costume = getEquippedCostume(save);
  const b = costume.bonuses;
  const bladeLvl = save.upgrades.bladeMastery ?? 0;
  const guardLvl = save.upgrades.guardBreaker ?? 0;
  const artifactCount = save.discoveredArtifacts?.length ?? 0;
  const artifactDmgBonusMult = 1 + Math.min(22, artifactCount) * 0.02;
  return {
    maxHp: 120 + save.upgrades.vitality * 20 + (b.hpBonus ?? 0),
    attackDmg: Math.round((20 + save.upgrades.strike * 3.4) * (b.dmgMult ?? 1) * artifactDmgBonusMult),
    moveSpeed: Math.round((310 + save.upgrades.agility * 18) * (b.speedMult ?? 1)),
    jumpForce: 620 + save.upgrades.agility * 12,
    dodgeCooldown: Math.max(0.32, 0.58 - save.upgrades.agility * 0.045),
    specialGainMult: (1 + save.upgrades.spirit * 0.18) * (b.specialMult ?? 1),
    specialDmgMult: (1 + save.upgrades.spirit * 0.2) * artifactDmgBonusMult,
    coinMult: b.coinMult ?? 1,
    extraBladeAmmo: Math.floor(bladeLvl / 2),
    bladeDmgMult: (1 + bladeLvl * 0.14) * artifactDmgBonusMult,
    bladeRegenMult: 1 + bladeLvl * 0.16,
    armorBreakBonus: guardLvl * 0.35,
    counterWindowBonus: guardLvl * 0.25,
    artifactDmgBonusMult,
  };
}

export function countTotalChests(save: SaveData): number {
  return CITY_CHAPTERS.reduce(
    (sum, c) => sum + (save.chapters[c.id]?.chestsFound.length || 0),
    0
  );
}

export function countTotalStars(save: SaveData): number {
  return CITY_CHAPTERS.reduce((sum, c) => sum + (save.chapters[c.id]?.stars || 0), 0);
}

export function getNextStoryCity(save: SaveData): CityId {
  for (const ch of CITY_CHAPTERS) {
    if (save.chapters[ch.id].unlocked && !save.chapters[ch.id].completed) {
      return ch.id;
    }
  }
  return 'istanbul';
}

export function evaluateAchievements(save: SaveData, bossRushCleared = false): {
  updatedSave: SaveData;
  newlyUnlocked: typeof ACHIEVEMENTS;
} {
  const unlockedSet = new Set(save.achievements);
  const newlyUnlocked: typeof ACHIEVEMENTS = [];
  const totalChests = countTotalChests(save);
  const hasThreeStars = CITY_CHAPTERS.some((c) => save.chapters[c.id].stars >= 3);

  const checks: [string, boolean][] = [
    ['first_blood', save.totalKills >= 15],
    ['combo_15', save.highestCombo >= 15],
    ['combo_35', save.highestCombo >= 35],
    ['istanbul_clear', save.chapters.istanbul.completed],
    ['cappadocia_clear', save.chapters.cappadocia.completed],
    ['antalya_clear', save.chapters.antalya.completed],
    ['trabzon_clear', save.chapters.trabzon.completed],
    ['ankara_clear', save.chapters.ankara.completed],
    ['three_star_chapter', hasThreeStars],
    ['treasure_hunter', totalChests >= 6],
    ['survival_wave_5', save.modeRecords.survivalBestWave >= 5],
    ['boss_rush_clear', bossRushCleared || save.modeRecords.bossRushBestTime !== null],
    ['collector_2000', save.totalCoinsCollected >= 2000],
    ['century_slayer', save.totalKills >= 150],
    ['izmir_clear', save.chapters.izmir.completed],
    ['mardin_clear', save.chapters.mardin.completed],
    ['erzurum_clear', save.chapters.erzurum.completed],
    ['relic_master', totalChests >= 15],
    ['cairo_clear', save.chapters.cairo.completed],
    ['giza_clear', save.chapters.giza.completed],
    ['luxor_clear', save.chapters.luxor.completed],
    ['alexandria_clear', save.chapters.alexandria.completed],
    ['aswan_clear', save.chapters.aswan.completed],
    ['damascus_clear', save.chapters.damascus.completed],
    ['jerusalem_clear', save.chapters.jerusalem.completed],
    ['beirut_clear', save.chapters.beirut.completed],
    ['petra_clear', save.chapters.petra.completed],
    ['crimson_sanctum_clear', save.chapters.crimson_sanctum.completed],
    ['syndicate_breaker', save.chapters.crimson_sanctum.completed],
    ['cordoba_clear', save.chapters.cordoba.completed],
    ['seville_clear', save.chapters.seville.completed],
    ['toledo_clear', save.chapters.toledo.completed],
    ['granada_clear', save.chapters.granada.completed],
    [
      'andalus_sovereign',
      save.chapters.cordoba.completed &&
        save.chapters.seville.completed &&
        save.chapters.toledo.completed &&
        save.chapters.granada.completed,
    ],
    [
      'tri_region_sovereign',
      save.chapters.erzurum.completed && save.chapters.alexandria.completed && save.chapters.petra.completed,
    ],
    [
      'grand_atlas_clear',
      CITY_CHAPTERS.every((c) => save.chapters[c.id].completed),
    ],
    [
      'hard_mode_first',
      CITY_CHAPTERS.some((c) => save.hardChapters?.[c.id]?.completed),
    ],
    ['secret_wall_breaker', (save.secretRoomsBroken ?? 0) >= 1],
    ['artifact_collector_6', (save.discoveredArtifacts?.length ?? 0) >= 6],
    ['artifact_master_18', (save.discoveredArtifacts?.length ?? 0) >= 18],
    ['artifact_master_22', (save.discoveredArtifacts?.length ?? 0) >= 22],
    [
      'extra_stage_clear',
      EXTRA_STAGES.some((st) => save.extraStageProgress?.[st.id]?.completed),
    ],
    ['survival_medium_unlock', Boolean(save.survivalUnlocks?.medium)],
    ['survival_hard_unlock', Boolean(save.survivalUnlocks?.hard)],
    ['reward_spinner', (save.rewardSpins ?? 0) >= 5],
  ];

  let bonusCoins = 0;
  let bonusGems = 0;
  let bonusTokens = 0;
  for (const [id, ok] of checks) {
    if (ok && !unlockedSet.has(id)) {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) {
        unlockedSet.add(id);
        newlyUnlocked.push(def);
        bonusCoins += def.rewardCoins;
        bonusGems += def.rewardGems;
        bonusTokens += 1;
      }
    }
  }

  if (newlyUnlocked.length === 0) {
    return { updatedSave: save, newlyUnlocked };
  }

  return {
    updatedSave: {
      ...save,
      coins: save.coins + bonusCoins,
      gems: save.gems + bonusGems,
      challengeTokens: (save.challengeTokens ?? 0) + bonusTokens,
      achievements: Array.from(unlockedSet),
    },
    newlyUnlocked,
  };
}
