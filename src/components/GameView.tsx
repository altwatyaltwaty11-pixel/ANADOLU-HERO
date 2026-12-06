import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Coins,
  Crown,
  Flame,
  FlaskConical,
  Gem,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Shield,
  ShoppingBag,
  Skull,
  Sparkles,
  Star,
  Swords,
  Ticket,
  Trophy,
  Zap,
} from 'lucide-react';
import { sound } from '../game/audio';
import {
  CITY_CHAPTERS,
  CITY_MAP,
  ELIXIR_DEFS,
  EXTRA_STAGES,
  SHIELD_DEFS,
  SUB_BOSS_ROSTER,
  WEAPON_DEFS,
} from '../game/data';
import {
  advanceCutscene,
  continueFromIntermission,
  createWorld,
  getComboRank,
  purchaseInRunMerchantItem,
  setReplaySpeed,
  stepWorld,
} from '../game/engine';
import { renderWorld } from '../game/renderer';
import { computePlayerStats } from '../game/storage';
import {
  CityId,
  DifficultyMode,
  ExtraStageId,
  GameMode,
  HudSnapshot,
  RunReplay,
  RunResult,
  SaveData,
  SurvivalDifficulty,
  WeaponId,
} from '../game/types';
import { InputState, WorldState } from '../game/worldTypes';
import { BossHealthBar } from './BossHealthBar';
import { CutsceneOverlay } from './CutsceneOverlay';

interface GameViewProps {
  mode: GameMode;
  cityId: CityId;
  difficulty?: DifficultyMode;
  survivalDifficulty?: SurvivalDifficulty;
  extraStageId?: ExtraStageId;
  activeReplay?: RunReplay | null;
  save: SaveData;
  onRunComplete: (result: RunResult) => RunResult;
  onSpendBankCoins?: (amount: number) => void;
  onExit: () => void;
  onSwitchCity: (cityId: CityId) => void;
  onOpenSettings: () => void;
}

function getMusicIntensity(w: WorldState | null | undefined): 'explore' | 'boss' | 'overdrive' {
  if (!w) return 'explore';
  if (w.player.furyOverdriveTimer > 0) return 'overdrive';
  if (w.bossLockedArena || w.subBossLockedArena || w.mode === 'boss_rush' || w.mode === 'sub_boss_rush') {
    return 'boss';
  }
  return 'explore';
}

export function GameView({
  mode,
  cityId,
  difficulty = 'normal',
  survivalDifficulty = 'easy',
  extraStageId = 'anatolia_siege',
  activeReplay = null,
  save,
  onRunComplete,
  onSpendBankCoins,
  onExit,
  onSwitchCity,
  onOpenSettings,
}: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<WorldState | null>(null);
  const pausedRef = useRef(false);
  const completedSentRef = useRef(false);
  const finalHudSyncedRef = useRef(false);
  const saveRef = useRef(save);
  const onRunCompleteRef = useRef(onRunComplete);
  saveRef.current = save;
  onRunCompleteRef.current = onRunComplete;

  const keysHeldRef = useRef<Record<string, boolean>>({});
  const edgePressRef = useRef({
    jump: false,
    attack: false,
    heavy: false,
    slide: false,
    dodge: false,
    special: false,
    blade: false,
    elixir: false,
    interact: false,
  });
  const touchHeldRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
  });

  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [merchantFeedback, setMerchantFeedback] = useState<string | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>({
    hp: 120,
    maxHp: 120,
    special: 25,
    overdriveSec: 0,
    atkBuffSec: 0,
    ironBuffSec: 0,
    bladeAmmo: 2,
    maxBladeAmmo: 2,
    equippedWeaponId: save.equippedWeapon ?? 'crescent_blade',
    equippedWeaponName: 'Crescent Blade',
    equippedShieldId: save.equippedShield ?? 'none',
    equippedShieldName: 'Agile Cloak',
    shieldCharge: 100,
    equippedElixirId: save.equippedElixir ?? 'vital_elixir',
    equippedElixirName: 'Vital Elixir',
    elixirCount: 0,
    difficulty,
    survivalDifficulty,
    coinsRun: 0,
    gemsRun: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    comboRank: '',
    elapsedSec: 0,
    timeRemainingSec: null,
    enemiesRemaining: 0,
    wave: 1,
    chestsOpened: 0,
    totalChests: 3,
    artifactsFoundCount: 0,
    stageProgressPct: 0,
    subBossPct: 45,
    bossPct: 90,
    subBossDefeated: false,
    objectiveText: '',
    intermissionBreak: null,
    nearbyShrine: null,
    nearbyMerchant: null,
    cutscene: null,
    boss: null,
    bannerText: null,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => {
      setIsTouchDevice(mq.matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0);
    };
    update();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  const syncHudFromWorld = useCallback((world: WorldState) => {
    const bossEntity =
      (world.activeBossId ? world.enemies.find((e) => e.id === world.activeBossId) : undefined) ??
      world.enemies.find((e) => e.kind === 'boss') ??
      null;
    const bossInViewport = bossEntity
      ? bossEntity.x + bossEntity.w >= world.cameraX - 120 && bossEntity.x <= world.cameraX + 1400
      : false;
    const showBossBar =
      Boolean(bossEntity) &&
      (world.mode === 'boss_rush' ||
        world.bossLockedArena ||
        bossInViewport ||
        world.player.x > world.bossArenaX - 280);

    const subBossEntity =
      world.activeSubBossId ? world.enemies.find((e) => e.id === world.activeSubBossId) ?? null : null;
    const subBossInViewport = subBossEntity
      ? subBossEntity.x + subBossEntity.w >= world.cameraX - 100 && subBossEntity.x <= world.cameraX + 1400
      : false;
    const showSubBossBar =
      !showBossBar &&
      Boolean(subBossEntity) &&
      (world.mode === 'sub_boss_rush' ||
        world.subBossLockedArena ||
        subBossInViewport ||
        world.player.x > world.subBossArenaX - 240);

    const activeBarEntity = showBossBar ? bossEntity : showSubBossBar ? subBossEntity : null;
    const stageProgressPct =
      world.mode === 'story' || world.mode === 'time_attack'
        ? Math.max(0, Math.min(100, Math.round((world.player.x / Math.max(1, world.goalX)) * 100)))
        : 0;
    const subBossPct =
      world.goalX > 0 && world.subBossArenaX < world.goalX
        ? Math.max(10, Math.min(85, Math.round((world.subBossArenaX / world.goalX) * 100)))
        : 45;
    const bossPct =
      world.goalX > 0
        ? Math.max(60, Math.min(98, Math.round((world.bossArenaX / world.goalX) * 100)))
        : 90;

    const shrineNear = world.shrines.find(
      (s) =>
        !s.used &&
        Math.abs(world.player.x + world.player.w * 0.5 - s.x) < 76 &&
        Math.abs(world.player.y + world.player.h - s.y) < 76
    );

    const activeWeaponId = world.tempWeaponId ?? world.equippedWeaponId;
    const weaponDef = WEAPON_DEFS.find((w) => w.id === activeWeaponId) || WEAPON_DEFS[0];
    const shieldDef = SHIELD_DEFS.find((s) => s.id === world.equippedShieldId) || SHIELD_DEFS[0];
    const elixirDef = ELIXIR_DEFS.find((e) => e.id === world.equippedElixirId) || ELIXIR_DEFS[0];
    const curExtraRound = world.extraStage?.rounds[world.extraRoundIndex];

    const nextHud: HudSnapshot = {
      hp: Math.min(world.player.maxHp, Math.max(0, Math.ceil(world.player.hp))),
      maxHp: world.player.maxHp,
      special: Math.floor(world.player.special),
      overdriveSec: Math.round(Math.max(0, world.player.furyOverdriveTimer) * 10) / 10,
      atkBuffSec: Math.ceil(Math.max(0, world.player.atkBuffTimer)),
      ironBuffSec: Math.ceil(Math.max(0, world.player.ironBuffTimer)),
      bladeAmmo: world.player.bladeAmmo,
      maxBladeAmmo: world.player.maxBladeAmmo,
      equippedWeaponId: weaponDef.id,
      equippedWeaponName: weaponDef.name,
      equippedShieldId: shieldDef.id,
      equippedShieldName: shieldDef.name,
      shieldCharge: Math.round(world.player.shieldCharge),
      equippedElixirId: elixirDef.id,
      equippedElixirName: elixirDef.name,
      elixirCount: world.elixirStock[elixirDef.id] ?? 0,
      difficulty: world.difficulty,
      survivalDifficulty: world.survivalDifficulty,
      coinsRun: world.coinsRun,
      gemsRun: world.gemsRun,
      score: world.score,
      combo: world.combo,
      comboTimer: Math.round((world.comboTimer / Math.max(0.1, world.comboMaxDuration)) * 100) / 100,
      comboRank: getComboRank(world.combo),
      elapsedSec: Math.round(world.elapsedSec * 10) / 10,
      timeRemainingSec:
        world.mode === 'extra_stage' && curExtraRound?.objectiveType === 'timed_survive'
          ? Math.round(world.extraRoundTimer * 10) / 10
          : world.timeRemainingSec !== null
          ? Math.round(world.timeRemainingSec * 10) / 10
          : null,
      enemiesRemaining: world.enemies.filter((e) => e.aiState !== 'death').length,
      wave: world.wave,
      chestsOpened: world.chestsFoundIndices.length,
      totalChests: 3,
      artifactsFoundCount: world.artifactsFoundRun.length,
      stageProgressPct,
      subBossPct,
      bossPct,
      subBossDefeated: world.subBossDefeated,
      objectiveText:
        world.mode === 'extra_stage' && curExtraRound
          ? `${curExtraRound.title} · ${curExtraRound.objectiveLabel}`
          : world.mode === 'story'
          ? `${world.chapter.name}${world.difficulty === 'hard' ? ' [HARD]' : ''} · Defeat ${world.chapter.bossName}`
          : world.mode === 'time_attack'
          ? `Beat ${world.chapter.parTimeSec}s Par`
          : world.mode === 'boss_rush'
          ? `Guardian ${world.bossRushIndex + 1}/${world.bossRushCities.length}`
          : world.mode === 'sub_boss_rush'
          ? `Lieutenant ${world.bossRushIndex + 1}/${SUB_BOSS_ROSTER.length}`
          : world.mode === 'survival'
          ? `Wave ${world.wave} · ${world.survivalDifficulty.toUpperCase()}`
          : world.mode === 'combo_challenge'
          ? 'Chain Non-Stop Combos'
          : '2-Minute Score Blitz',
      extraRoundInfo:
        world.mode === 'extra_stage' && world.extraStage && curExtraRound
          ? {
              round: curExtraRound.round,
              totalRounds: world.extraStage.rounds.length,
              title: curExtraRound.title,
              objectiveType: curExtraRound.objectiveType,
              objectiveLabel: curExtraRound.objectiveLabel,
              relicHp: world.relicBeacon ? Math.max(0, Math.ceil(world.relicBeacon.hp)) : undefined,
              relicMaxHp: world.relicBeacon?.maxHp,
            }
          : undefined,
      intermissionBreak: world.intermissionBreak ? { ...world.intermissionBreak } : null,
      nearbyShrine: shrineNear
        ? {
            cost: shrineNear.cost,
            canAfford: world.coinsRun >= shrineNear.cost,
            title: shrineNear.title,
          }
        : null,
      nearbyMerchant: world.nearbyMerchantTitle ? { title: world.nearbyMerchantTitle } : null,
      cutscene: world.activeCutscene
        ? {
            lines: world.activeCutscene,
            index: world.cutsceneIndex,
          }
        : null,
      boss: activeBarEntity
        ? {
            active: true,
            isSubBoss: Boolean(activeBarEntity.isSubBoss),
            isFinalBoss:
              activeBarEntity.bossId === 'buzul_pasa' ||
              activeBarEntity.bossId === 'admiral_iskandar' ||
              activeBarEntity.bossId === 'malik_petra' ||
              activeBarEntity.bossId === 'commander_zayd' ||
              activeBarEntity.bossId === 'sultan_nasr',
            name: activeBarEntity.name || world.chapter.bossName,
            title: activeBarEntity.title || world.chapter.bossTitle,
            hp: Math.max(0, Math.ceil(activeBarEntity.hp)),
            maxHp: activeBarEntity.maxHp,
            phase: activeBarEntity.phase,
            phaseName:
              activeBarEntity.bossId === 'sultan_nasr'
                ? activeBarEntity.phase >= 4
                  ? 'Final Dominion'
                  : activeBarEntity.phase === 3
                  ? 'Red Eclipse'
                  : activeBarEntity.phase === 2
                  ? "Sultan's Wrath"
                  : 'Royal Authority'
                : undefined,
            subPhase: activeBarEntity.subPhase,
            introTimer: Math.round(world.bossIntroTimer * 10) / 10,
            vulnerable: activeBarEntity.guardBrokenTimer > 0 || activeBarEntity.aiState === 'stunned',
            shielded:
              activeBarEntity.shielded &&
              activeBarEntity.shieldArmor > 0 &&
              activeBarEntity.guardBrokenTimer <= 0,
            shieldArmor: activeBarEntity.shieldArmor,
            maxShieldArmor: activeBarEntity.maxShieldArmor,
            shieldLayers:
              activeBarEntity.bossId === 'sultan_nasr'
                ? Math.max(0, Math.ceil(activeBarEntity.shieldArmor / 3))
                : undefined,
            maxShieldLayers:
              activeBarEntity.bossId === 'sultan_nasr'
                ? Math.max(1, Math.ceil(activeBarEntity.maxShieldArmor / 3))
                : undefined,
            weakness: activeBarEntity.weakness,
            activeAbilityName: activeBarEntity.activeAbilityName,
            shieldRegenPct:
              activeBarEntity.shieldRegenDuration && activeBarEntity.shieldRegenTimer !== undefined
                ? Math.round(
                    Math.max(
                      0,
                      Math.min(1, 1 - activeBarEntity.shieldRegenTimer / activeBarEntity.shieldRegenDuration)
                    ) * 100
                  ) / 100
                : undefined,
            isFlyingBoss: Boolean(activeBarEntity.isFlyingBoss),
            flightState: activeBarEntity.flightState,
            wingPoise: activeBarEntity.wingPoise !== undefined ? Math.ceil(activeBarEntity.wingPoise) : undefined,
            maxWingPoise: activeBarEntity.maxWingPoise,
            defending: Boolean(activeBarEntity.defendTimer && activeBarEntity.defendTimer > 0),
            phaseTransition: Boolean(activeBarEntity.phaseTransitionTimer && activeBarEntity.phaseTransitionTimer > 0),
            defeated: activeBarEntity.aiState === 'death' || activeBarEntity.hp <= 0,
          }
        : null,
      bannerText: world.bannerText,
      replayProgress: world.isReplay
        ? {
            currentTick: world.tickCount,
            totalTicks: activeReplay?.totalTicks ?? world.tickCount,
            speed: world.replaySpeed,
          }
        : undefined,
    };

    setHud((prev) => {
      if (
        prev.hp === nextHud.hp &&
        prev.maxHp === nextHud.maxHp &&
        prev.special === nextHud.special &&
        prev.overdriveSec === nextHud.overdriveSec &&
        prev.atkBuffSec === nextHud.atkBuffSec &&
        prev.ironBuffSec === nextHud.ironBuffSec &&
        prev.bladeAmmo === nextHud.bladeAmmo &&
        prev.shieldCharge === nextHud.shieldCharge &&
        prev.elixirCount === nextHud.elixirCount &&
        prev.equippedWeaponId === nextHud.equippedWeaponId &&
        prev.equippedShieldId === nextHud.equippedShieldId &&
        prev.equippedElixirId === nextHud.equippedElixirId &&
        prev.coinsRun === nextHud.coinsRun &&
        prev.gemsRun === nextHud.gemsRun &&
        prev.score === nextHud.score &&
        prev.combo === nextHud.combo &&
        prev.comboTimer === nextHud.comboTimer &&
        prev.elapsedSec === nextHud.elapsedSec &&
        prev.timeRemainingSec === nextHud.timeRemainingSec &&
        prev.enemiesRemaining === nextHud.enemiesRemaining &&
        prev.wave === nextHud.wave &&
        prev.chestsOpened === nextHud.chestsOpened &&
        prev.artifactsFoundCount === nextHud.artifactsFoundCount &&
        prev.stageProgressPct === nextHud.stageProgressPct &&
        prev.subBossDefeated === nextHud.subBossDefeated &&
        prev.bannerText === nextHud.bannerText &&
        prev.replayProgress?.currentTick === nextHud.replayProgress?.currentTick &&
        prev.replayProgress?.speed === nextHud.replayProgress?.speed &&
        prev.nearbyMerchant?.title === nextHud.nearbyMerchant?.title &&
        prev.nearbyShrine?.title === nextHud.nearbyShrine?.title &&
        prev.nearbyShrine?.canAfford === nextHud.nearbyShrine?.canAfford &&
        prev.intermissionBreak?.active === nextHud.intermissionBreak?.active &&
        prev.intermissionBreak?.waveOrRound === nextHud.intermissionBreak?.waveOrRound &&
        prev.cutscene?.index === nextHud.cutscene?.index &&
        Boolean(prev.cutscene) === Boolean(nextHud.cutscene) &&
        prev.extraRoundInfo?.round === nextHud.extraRoundInfo?.round &&
        prev.extraRoundInfo?.relicHp === nextHud.extraRoundInfo?.relicHp &&
        prev.boss?.hp === nextHud.boss?.hp &&
        prev.boss?.phase === nextHud.boss?.phase &&
        prev.boss?.phaseName === nextHud.boss?.phaseName &&
        prev.boss?.subPhase === nextHud.boss?.subPhase &&
        prev.boss?.shieldArmor === nextHud.boss?.shieldArmor &&
        prev.boss?.maxShieldArmor === nextHud.boss?.maxShieldArmor &&
        prev.boss?.shieldLayers === nextHud.boss?.shieldLayers &&
        prev.boss?.maxShieldLayers === nextHud.boss?.maxShieldLayers &&
        prev.boss?.shielded === nextHud.boss?.shielded &&
        prev.boss?.vulnerable === nextHud.boss?.vulnerable &&
        prev.boss?.defending === nextHud.boss?.defending &&
        prev.boss?.phaseTransition === nextHud.boss?.phaseTransition &&
        prev.boss?.weakness === nextHud.boss?.weakness &&
        prev.boss?.defeated === nextHud.boss?.defeated &&
        prev.boss?.activeAbilityName === nextHud.boss?.activeAbilityName &&
        prev.boss?.shieldRegenPct === nextHud.boss?.shieldRegenPct &&
        prev.boss?.isFlyingBoss === nextHud.boss?.isFlyingBoss &&
        prev.boss?.flightState === nextHud.boss?.flightState &&
        prev.boss?.wingPoise === nextHud.boss?.wingPoise &&
        prev.boss?.introTimer === nextHud.boss?.introTimer &&
        Boolean(prev.boss) === Boolean(nextHud.boss)
      ) {
        return prev;
      }
      return nextHud;
    });
  }, [activeReplay]);

  const initRun = useCallback(() => {
    const latestSave = saveRef.current;
    const stats = computePlayerStats(latestSave);

    keysHeldRef.current = {};
    edgePressRef.current = {
      jump: false,
      attack: false,
      heavy: false,
      slide: false,
      dodge: false,
      special: false,
      blade: false,
      elixir: false,
      interact: false,
    };
    touchHeldRef.current = {
      left: false,
      right: false,
      up: false,
      down: false,
      jump: false,
    };

    const freshWorld = createWorld(mode, cityId, latestSave, stats, {
      difficulty,
      survivalDifficulty,
      extraStageId,
      replay: activeReplay ?? undefined,
    });
    freshWorld.finished = false;
    freshWorld.victory = false;
    worldRef.current = freshWorld;

    pausedRef.current = false;
    completedSentRef.current = false;
    finalHudSyncedRef.current = false;
    setPaused(false);
    setResult(null);
    setMerchantFeedback(null);
    syncHudFromWorld(freshWorld);

    sound.startAmbientPulse(
      freshWorld.chapter.id,
      freshWorld.mode === 'boss_rush' || freshWorld.mode === 'sub_boss_rush' ? 'boss' : 'explore'
    );
  }, [mode, cityId, difficulty, survivalDifficulty, extraStageId, activeReplay, syncHudFromWorld]);

  useEffect(() => {
    initRun();
    return () => {
      worldRef.current = null;
      sound.stopAmbientPulse();
    };
  }, [initRun]);

  useEffect(() => {
    if (worldRef.current) {
      worldRef.current.screenShakeEnabled = save.settings.screenShake;
      worldRef.current.particleQuality = save.settings.particleQuality;
    }
  }, [save.settings]);

  useEffect(() => {
    let lastDownTap = 0;

    const clearInputs = () => {
      keysHeldRef.current = {};
      touchHeldRef.current = { left: false, right: false, up: false, down: false, jump: false };
      edgePressRef.current = {
        jump: false,
        attack: false,
        heavy: false,
        slide: false,
        dodge: false,
        special: false,
        blade: false,
        elixir: false,
        interact: false,
      };
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.repeat) return;

      if (e.code === 'Escape' && worldRef.current?.activeCutscene && !pausedRef.current && !activeReplay) {
        advanceCutscene(worldRef.current, true);
        syncHudFromWorld(worldRef.current);
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!worldRef.current?.finished && !worldRef.current?.player.dead) {
          pausedRef.current = !pausedRef.current;
          setPaused(pausedRef.current);
          clearInputs();
          if (pausedRef.current) sound.stopAmbientPulse();
          else sound.startAmbientPulse(worldRef.current?.chapter.id, getMusicIntensity(worldRef.current));
        }
        return;
      }

      if (activeReplay) return;

      if (worldRef.current?.activeCutscene && !pausedRef.current) {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyJ') {
          advanceCutscene(worldRef.current, false);
          syncHudFromWorld(worldRef.current);
          return;
        }
        return;
      }

      keysHeldRef.current[e.code] = true;

      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        edgePressRef.current.jump = true;
      }
      if (e.code === 'KeyJ' || e.code === 'KeyZ') {
        edgePressRef.current.attack = true;
      }
      if (e.code === 'KeyK' || e.code === 'KeyX') {
        edgePressRef.current.heavy = true;
      }
      if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
        edgePressRef.current.slide = true;
      }
      if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        const now = performance.now();
        if (now - lastDownTap < 260) {
          edgePressRef.current.slide = true;
          lastDownTap = 0;
        } else {
          lastDownTap = now;
        }
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        edgePressRef.current.dodge = true;
      }
      if (e.code === 'KeyQ' || e.code === 'KeyU') {
        edgePressRef.current.special = true;
      }
      if (e.code === 'KeyH') {
        edgePressRef.current.elixir = true;
      }
      if (e.code === 'KeyF') {
        edgePressRef.current.interact = true;
      }
      if (e.code === 'KeyE' || e.code === 'KeyR' || e.code === 'KeyL') {
        const w = worldRef.current;
        const nearShrineOrMerchant =
          e.code === 'KeyE' &&
          w &&
          (Boolean(w.nearbyMerchantTitle) ||
            w.shrines.some(
              (s) =>
                !s.used &&
                Math.abs(w.player.x + w.player.w * 0.5 - s.x) < 76 &&
                Math.abs(w.player.y + w.player.h - s.y) < 76
            ));
        if (nearShrineOrMerchant) {
          edgePressRef.current.interact = true;
        } else {
          edgePressRef.current.blade = true;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current[e.code] = false;
    };

    const onVisibility = () => {
      if (document.hidden) clearInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [activeReplay, syncHudFromWorld]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudTick = 0;

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const world = worldRef.current;
      const canvas = canvasRef.current;

      if (world && canvas) {
        if (!pausedRef.current && !world.finished && !completedSentRef.current) {
          const k = keysHeldRef.current;
          const t = touchHeldRef.current;
          const ep = edgePressRef.current;

          const input: InputState = {
            left: Boolean(k.ArrowLeft || k.KeyA || t.left),
            right: Boolean(k.ArrowRight || k.KeyD || t.right),
            up: Boolean(k.ArrowUp || k.KeyW || t.up),
            down: Boolean(k.ArrowDown || k.KeyS || t.down),
            jumpHeld: Boolean(k.Space || k.KeyW || k.ArrowUp || t.jump),
            jumpPressed: ep.jump,
            attackPressed: ep.attack,
            heavyPressed: ep.heavy,
            slidePressed: ep.slide,
            dodgePressed: ep.dodge,
            specialPressed: ep.special,
            bladePressed: ep.blade,
            elixirPressed: ep.elixir,
            interactPressed: ep.interact,
          };

          ep.jump = false;
          ep.attack = false;
          ep.heavy = false;
          ep.slide = false;
          ep.dodge = false;
          ep.special = false;
          ep.blade = false;
          ep.elixir = false;
          ep.interact = false;

          stepWorld(world, input, dt);
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderWorld(ctx, world);
        }

        if (world.finished && !completedSentRef.current) {
          completedSentRef.current = true;
          sound.stopAmbientPulse();

          let stars = 0;
          if (world.victory && world.mode === 'story') {
            stars = 1;
            if (world.elapsedSec <= world.chapter.parTimeSec || world.score >= world.chapter.targetScore) stars++;
            if (world.chestsFoundIndices.length >= 2 || world.artifactsFoundRun.length >= 1 || world.damageTaken <= 60) {
              stars++;
            }
          } else if (world.victory && world.mode === 'extra_stage') {
            stars = 1;
            if (world.damageTaken <= 140) stars++;
            if (
              (!world.relicBeacon || world.relicBeacon.hp >= world.relicBeacon.maxHp * 0.6) &&
              world.score >= 2200
            ) {
              stars++;
            }
          }

          let tokensEarned = 0;
          if (world.victory && world.mode === 'story') {
            tokensEarned = (stars >= 3 ? 1 : 0) + (world.difficulty === 'hard' ? 1 : 0);
          } else if (world.victory && world.mode === 'extra_stage') {
            tokensEarned = world.extraStage?.rewardTokens ?? 2;
          } else if (world.mode === 'survival') {
            tokensEarned = Math.floor(world.wave / 3);
          } else if (world.victory && world.mode === 'time_attack' && world.difficulty === 'hard') {
            tokensEarned = 1;
          }

          const victoryCoins = world.victory
            ? world.mode === 'extra_stage' && world.extraStage
              ? world.extraStage.rewardCoins
              : Math.round(120 * world.chapter.order * (world.difficulty === 'hard' ? 1.35 : 1))
            : Math.floor(world.score * 0.02);

          const rawResult: RunResult = {
            victory: world.victory,
            mode: world.mode,
            cityId: world.chapter.id,
            difficulty: world.difficulty,
            survivalDifficulty: world.survivalDifficulty,
            extraStageId: world.extraStage?.id,
            score: world.score,
            elapsedSec: world.elapsedSec,
            maxCombo: world.maxCombo,
            kills: world.kills,
            coinsEarned: world.isReplay ? 0 : world.coinsRun + victoryCoins,
            gemsEarned: world.isReplay
              ? 0
              : world.gemsRun +
                (world.victory && (world.mode === 'boss_rush' || world.mode === 'sub_boss_rush') ? 3 : 0),
            tokensEarned: world.isReplay ? 0 : tokensEarned,
            chestsFoundIndices: world.chestsFoundIndices,
            artifactsFoundIds: [...world.artifactsFoundRun],
            secretRoomsBroken: world.secretRoomsBrokenRun,
            stars,
            damageTaken: world.damageTaken,
            waveReached: world.wave,
            bossesDefeated:
              world.mode === 'boss_rush'
                ? world.victory
                  ? world.bossRushCities.length
                  : world.bossRushIndex
                : world.mode === 'sub_boss_rush'
                ? world.victory
                  ? SUB_BOSS_ROSTER.length
                  : world.bossRushIndex
                : world.victory && (world.mode === 'story' || world.mode === 'time_attack' || world.mode === 'extra_stage')
                ? 1
                : 0,
            newlyUnlockedAchievements: [],
            isNewBest: false,
            remainingElixirStock: { ...world.elixirStock },
            remainingEquippedElixir: world.equippedElixirId,
            isReplay: world.isReplay,
            seed: world.seed,
            totalTicks: world.tickCount,
            loadoutSnapshot: world.loadoutSnapshot,
            replayChunks: world.recordedChunks,
            replayEvents: world.recordedEvents,
          };

          const finalized = onRunCompleteRef.current(rawResult);
          setResult(finalized);
        }

        if (!pausedRef.current) {
          if (!world.finished) {
            hudTick += Math.min(0.05, Math.max(0, dt));
            if (hudTick >= 0.065) {
              hudTick = 0;
              const activeNasrOverdrive = world.enemies.some(
                (en) => en.kind === 'boss' && en.bossId === 'sultan_nasr' && en.hp > 0 && en.phase >= 3 && (world.bossLockedArena || world.mode === 'boss_rush')
              );
              const musicIntensity =
                world.player.furyOverdriveTimer > 0 || activeNasrOverdrive
                  ? 'overdrive'
                  : world.bossLockedArena ||
                    world.subBossLockedArena ||
                    world.mode === 'boss_rush' ||
                    world.mode === 'sub_boss_rush'
                  ? 'boss'
                  : 'explore';
              sound.setMusicContext(world.chapter.id, musicIntensity);
              syncHudFromWorld(world);
            }
          } else if (!finalHudSyncedRef.current) {
            finalHudSyncedRef.current = true;
            syncHudFromWorld(world);
          }
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [syncHudFromWorld]);

  const showTouch =
    save.settings.touchControls === 'always' ||
    (save.settings.touchControls === 'auto' && isTouchDevice);

  const touchControlsVisible =
    showTouch &&
    !activeReplay &&
    !hud.cutscene &&
    !hud.intermissionBreak?.active &&
    !paused &&
    !result &&
    hud.hp > 0;

  useEffect(() => {
    if (!touchControlsVisible) {
      touchHeldRef.current = { left: false, right: false, up: false, down: false, jump: false };
      keysHeldRef.current = {};
      edgePressRef.current = {
        jump: false,
        attack: false,
        heavy: false,
        slide: false,
        dodge: false,
        special: false,
        blade: false,
        elixir: false,
        interact: false,
      };
    }
  }, [touchControlsVisible]);

  const togglePause = () => {
    if (result || worldRef.current?.player.dead) return;
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    keysHeldRef.current = {};
    touchHeldRef.current = { left: false, right: false, up: false, down: false, jump: false };
    edgePressRef.current = {
      jump: false,
      attack: false,
      heavy: false,
      slide: false,
      dodge: false,
      special: false,
      blade: false,
      elixir: false,
      interact: false,
    };
    if (pausedRef.current) sound.stopAmbientPulse();
    else sound.startAmbientPulse(worldRef.current?.chapter.id, getMusicIntensity(worldRef.current));
  };

  const handleMerchantPurchase = (
    item: 'heal' | 'shield_recharge' | 'elixir_vital' | 'elixir_fury' | 'elixir_iron' | WeaponId
  ) => {
    if (activeReplay) return;
    const w = worldRef.current;
    if (!w) return;
    const res = purchaseInRunMerchantItem(w, item, saveRef.current.coins);
    setMerchantFeedback(res.message);
    if (res.ok && res.cost > 0) {
      onSpendBankCoins?.(res.cost);
    }
    syncHudFromWorld(w);
  };

  const handleContinueIntermission = () => {
    if (activeReplay) return;
    const w = worldRef.current;
    if (!w) return;
    setMerchantFeedback(null);
    continueFromIntermission(w);
    syncHudFromWorld(w);
  };

  const currentChapter = CITY_MAP[cityId];
  const globalChapterIdx = CITY_CHAPTERS.findIndex((c) => c.id === cityId);
  const nextChapter =
    globalChapterIdx >= 0 && globalChapterIdx + 1 < CITY_CHAPTERS.length
      ? CITY_CHAPTERS[globalChapterIdx + 1]
      : null;
  const activeExtraStage = EXTRA_STAGES.find((s) => s.id === extraStageId);

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#06090F] overflow-hidden select-none">
      {/* Main Responsive Game Viewport */}
      <div className="relative flex h-full w-full items-center justify-center">
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          className="max-h-full max-w-full aspect-video object-contain bg-slate-950 shadow-2xl pixel-art"
        />

        {/* Top Unobtrusive Pixel HUD */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-1.5 sm:gap-3 p-1.5 sm:p-3.5">
          {/* Left: Compact Health, Fury, Weapon, Shield, Elixir & Coins */}
          <div className="pixel-panel w-36 sm:w-60 space-y-1 sm:space-y-1.5 bg-[#0B1019]/92 p-1.5 sm:p-2.5">
            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[10px] sm:text-xs font-mono-num">
                <span className="flex items-center gap-1 font-display font-bold text-white">
                  <span>ARAS</span>
                  {hud.difficulty === 'hard' && (
                    <span className="border border-rose-400 bg-rose-700 px-1 py-0.5 text-[8px] leading-none text-white">
                      HARD
                    </span>
                  )}
                </span>
                <span className="text-emerald-300 font-semibold">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>
              <div className="pixel-bar-track h-2 sm:h-2.5 w-full overflow-hidden bg-slate-950">
                <div
                  className="h-full bg-emerald-500 transition-all duration-100"
                  style={{ width: `${Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100))}%` }}
                />
              </div>
            </div>

            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[9px] sm:text-[11px] font-mono-num">
                <span className={`font-display font-semibold ${hud.overdriveSec > 0 ? 'text-rose-400 animate-pulse' : 'text-amber-300'}`}>
                  {hud.overdriveSec > 0 ? 'OVERDRIVE' : 'FURY'}
                </span>
                <span className={hud.overdriveSec > 0 ? 'text-rose-300 font-bold' : hud.special >= 100 ? 'text-amber-300 font-bold' : 'text-slate-400'}>
                  {hud.overdriveSec > 0 ? `${hud.overdriveSec.toFixed(1)}s` : hud.special >= 100 ? 'READY' : `${hud.special}%`}
                </span>
              </div>
              <div className="pixel-bar-track h-1.5 sm:h-2 w-full overflow-hidden bg-slate-950">
                <div
                  className={`h-full transition-all duration-100 ${
                    hud.overdriveSec > 0 ? 'bg-rose-500' : hud.special >= 100 ? 'bg-amber-400' : 'bg-amber-600'
                  }`}
                  style={{
                    width: `${
                      hud.overdriveSec > 0
                        ? Math.max(0, Math.min(100, (hud.overdriveSec / 6.5) * 100))
                        : hud.special
                    }%`,
                  }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-[9px] sm:text-[11px] font-mono-num text-slate-200 pt-0.5">
              <span className="flex items-center gap-1 text-amber-300">
                <Coins className="h-3 w-3" />
                {hud.coinsRun}
              </span>
              <span className="text-cyan-300">
                {hud.bladeAmmo}/{hud.maxBladeAmmo}
              </span>
              <span className="text-emerald-300 flex items-center gap-0.5">
                <FlaskConical className="h-3 w-3" />
                {hud.elixirCount}
              </span>
            </div>

            <div className="hidden sm:flex items-center justify-between text-[10px] font-mono-num text-slate-300 border-t border-slate-800/90 pt-1">
              <span className="truncate text-sky-300">{hud.equippedWeaponName}</span>
              {hud.equippedShieldId !== 'none' && (
                <span className="text-amber-300 shrink-0">SHD {hud.shieldCharge}%</span>
              )}
            </div>

            {(hud.atkBuffSec > 0 || hud.ironBuffSec > 0) && (
              <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-mono-num font-bold">
                {hud.atkBuffSec > 0 && <span className="text-amber-300">+ATK {Math.ceil(hud.atkBuffSec)}s</span>}
                {hud.ironBuffSec > 0 && <span className="text-cyan-300">IRON {Math.ceil(hud.ironBuffSec)}s</span>}
              </div>
            )}
          </div>

          {/* Center: Slim Objective, Timer, Relic HP & Segmented Act I / II / III Tracker */}
          <div className="flex flex-col items-center gap-1 max-w-sm flex-1 min-w-0">
            <div
              className={`pixel-panel bg-[#0B1019]/92 px-2 sm:px-3 py-1 text-center max-w-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                hud.boss?.active && !result ? 'md:translate-y-[4.5rem]' : 'translate-y-0'
              }`}
            >
              {activeReplay && (
                <div className="mb-0.5 inline-block border border-cyan-400/70 bg-cyan-950/90 px-2 py-0.5 text-[9px] font-bold tracking-wider text-cyan-200">
                  REPLAY PLAYBACK
                </div>
              )}
              <div className="text-[9px] sm:text-[11px] font-medium text-slate-300 truncate">{hud.objectiveText}</div>
              <div className="flex items-center justify-center gap-2 font-mono-num text-[11px] sm:text-xs font-bold text-white">
                <span>
                  {hud.timeRemainingSec !== null
                    ? `TIME ${hud.timeRemainingSec.toFixed(1)}s`
                    : `${hud.elapsedSec.toFixed(1)}s`}
                </span>
                {(mode === 'story' || mode === 'time_attack') && (
                  <span className="text-[10px] text-amber-300">
                    · ACT {hud.stageProgressPct >= hud.bossPct ? 'III' : hud.stageProgressPct >= hud.subBossPct ? 'II' : 'I'}
                  </span>
                )}
                {mode === 'extra_stage' && hud.extraRoundInfo && (
                  <span className="text-[10px] text-cyan-300">
                    · R{hud.extraRoundInfo.round}/{hud.extraRoundInfo.totalRounds}
                  </span>
                )}
              </div>

              {hud.extraRoundInfo?.relicMaxHp !== undefined && hud.extraRoundInfo.relicHp !== undefined && (
                <div className="mt-1 space-y-0.5">
                  <div className="flex justify-between text-[9px] font-mono-num text-cyan-300">
                    <span>RELIC</span>
                    <span>
                      {hud.extraRoundInfo.relicHp}/{hud.extraRoundInfo.relicMaxHp}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-950 border border-cyan-500/50">
                    <div
                      className="h-full bg-cyan-400 transition-all duration-150"
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(100, (hud.extraRoundInfo.relicHp / Math.max(1, hud.extraRoundInfo.relicMaxHp)) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {(mode === 'story' || mode === 'time_attack') && (
                <div className="mt-1 hidden sm:flex items-center gap-2">
                  <div className="relative h-1.5 flex-1 bg-slate-950 border border-slate-700/80">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 via-amber-400 to-rose-500 transition-all duration-150"
                      style={{ width: `${hud.stageProgressPct}%` }}
                    />
                    <div
                      title="Act II Sub-Boss"
                      className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-3 w-3 items-center justify-center border ${
                        hud.subBossDefeated
                          ? 'border-emerald-300 bg-emerald-600 text-white'
                          : 'border-amber-300 bg-slate-900 text-amber-300'
                      }`}
                      style={{ left: `${hud.subBossPct}%` }}
                    >
                      {hud.subBossDefeated ? <Check className="h-2 w-2" /> : <Skull className="h-2 w-2" />}
                    </div>
                    <div
                      title="Act III City Guardian"
                      className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-3 w-3 items-center justify-center border border-rose-300 bg-slate-900 text-rose-300"
                      style={{ left: `${hud.bossPct}%` }}
                    >
                      <Crown className="h-2 w-2" />
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0" title="Secret Chests">
                    {[0, 1, 2].map((idx) => (
                      <Gem
                        key={idx}
                        className={`h-2.5 w-2.5 ${
                          idx < hud.chestsOpened ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Score, Combo Counter & Pause */}
          <div className="flex items-start gap-1.5 sm:gap-2 shrink-0">
            <div className="pixel-panel text-right bg-[#0B1019]/92 px-2 sm:px-3 py-1 sm:py-2">
              <div className="font-display text-[9px] sm:text-[10px] text-slate-400">SCORE</div>
              <div className="font-mono-num text-xs sm:text-base font-bold text-white">{hud.score}</div>
              {hud.combo > 1 && (
                <div className="mt-0.5 space-y-0.5">
                  <div className="font-display text-[10px] sm:text-xs font-extrabold text-amber-400 whitespace-nowrap">
                    {hud.combo} HITS {hud.comboRank ? `· ${hud.comboRank}` : ''}
                  </div>
                  <div className="pixel-bar-track h-1 w-full bg-slate-950 overflow-hidden">
                    <div
                      className="h-full bg-amber-400"
                      style={{ width: `${Math.max(0, Math.min(100, hud.comboTimer * 100))}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={togglePause}
              aria-label="Pause Game"
              className="pixel-btn pointer-events-auto flex h-11 w-11 items-center justify-center border-[#334155] bg-[#141C2B]/95 text-white hover:bg-[#1E2B45] cursor-pointer"
            >
              <Pause className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Dynamic Slide-Down Boss Health Bar */}
        <BossHealthBar boss={hud.boss} hidden={Boolean(result)} />

        {/* Story / Boss Intro Banner */}
        {(hud.bannerText || (hud.boss && hud.boss.introTimer > 0)) &&
          !hud.cutscene &&
          !hud.intermissionBreak?.active &&
          !paused &&
          !result && (
            <div
              className={`pixel-panel-amber pointer-events-none absolute left-1/2 -translate-x-1/2 z-10 bg-[#0B1019]/95 px-5 py-2 text-center transition-all duration-300 ${
                hud.boss?.active ? 'top-44 sm:top-40' : 'top-28 sm:top-32'
              }`}
            >
              <div className="font-display text-sm sm:text-base font-bold text-amber-300 whitespace-nowrap">
                {hud.boss && hud.boss.introTimer > 0
                  ? `${hud.boss.name} — ${hud.boss.title}`
                  : hud.bannerText}
              </div>
            </div>
          )}

        {/* Interactive Field Merchant or Shrine Prompt */}
        {!activeReplay &&
          (hud.nearbyMerchant || hud.nearbyShrine) &&
          !hud.cutscene &&
          !hud.intermissionBreak?.active &&
          !paused &&
          !result &&
          hud.hp > 0 && (
            <div
              className={`absolute left-1/2 -translate-x-1/2 z-20 ${
                showTouch ? 'bottom-44 sm:bottom-10' : 'bottom-24 sm:bottom-8'
              }`}
            >
              {hud.nearbyMerchant ? (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    edgePressRef.current.interact = true;
                  }}
                  className="pixel-btn flex items-center gap-2 border-amber-300 bg-amber-600/95 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-500 cursor-pointer"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>{hud.nearbyMerchant.title} · Open Stall [E]</span>
                </button>
              ) : (
                hud.nearbyShrine && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      edgePressRef.current.interact = true;
                    }}
                    className={`pixel-btn flex items-center gap-2 px-4 py-2 text-xs font-bold cursor-pointer ${
                      hud.nearbyShrine.canAfford
                        ? 'border-emerald-400 bg-emerald-900/95 text-amber-200 hover:bg-emerald-800'
                        : 'border-slate-600 bg-slate-900/90 text-slate-400'
                    }`}
                  >
                    <Sparkles className="h-4 w-4 text-amber-300" />
                    <span>
                      {hud.nearbyShrine.title}:{' '}
                      {hud.nearbyShrine.canAfford
                        ? `Offer ${hud.nearbyShrine.cost} Akçe [E]`
                        : `Need ${hud.nearbyShrine.cost} Akçe`}
                    </span>
                  </button>
                )
              )}
            </div>
          )}

        {/* Pre-Boss 16-Bit Portrait Cutscene Dialogue */}
        {hud.cutscene && !paused && !result && (
          <CutsceneOverlay
            lines={hud.cutscene.lines}
            index={hud.cutscene.index}
            onAdvance={() => {
              if (!activeReplay && worldRef.current) {
                advanceCutscene(worldRef.current, false);
                syncHudFromWorld(worldRef.current);
              }
            }}
            onSkip={() => {
              if (!activeReplay && worldRef.current) {
                advanceCutscene(worldRef.current, true);
                syncHudFromWorld(worldRef.current);
              }
            }}
          />
        )}

        {/* Ergonomic Customizable Multi-Touch Controls Overlay */}
        {touchControlsVisible && (
          <div
            className="pointer-events-none absolute inset-x-0 z-20 flex items-end justify-between gap-2 px-2.5 sm:px-5"
            style={{
              bottom: `${save.settings.touchBottomOffset ?? 12}px`,
              opacity: save.settings.touchOpacity ?? 0.92,
            }}
          >
            {/* Left Directional Pad */}
            <div
              className="pointer-events-auto grid grid-cols-3 gap-1 sm:gap-1.5 origin-bottom-left"
              style={{ transform: `scale(${save.settings.touchScale ?? 1})` }}
            >
              <div />
              <TouchHoldBtn
                label="Up"
                sizeClass="h-11 w-11 sm:h-12 sm:w-12"
                onChange={(v) => (touchHeldRef.current.up = v)}
                icon={<ArrowUp className="h-5 w-5" />}
              />
              <div />
              <TouchHoldBtn
                label="Left"
                sizeClass="h-12 w-11 sm:h-14 sm:w-13"
                onChange={(v) => (touchHeldRef.current.left = v)}
                icon={<ArrowLeft className="h-5 w-5 sm:h-6 sm:w-6" />}
              />
              <TouchHoldBtn
                label="Down"
                sizeClass="h-12 w-10 sm:h-14 sm:w-12"
                onChange={(v) => (touchHeldRef.current.down = v)}
                icon={<ArrowDown className="h-5 w-5" />}
              />
              <TouchHoldBtn
                label="Right"
                sizeClass="h-12 w-11 sm:h-14 sm:w-13"
                onChange={(v) => (touchHeldRef.current.right = v)}
                icon={<ArrowRight className="h-5 w-5 sm:h-6 sm:w-6" />}
              />
            </div>

            {/* Right Thumb-Ergonomic Combat Cluster */}
            <div
              className="pointer-events-auto flex flex-col items-end gap-1 sm:gap-1.5 origin-bottom-right"
              style={{ transform: `scale(${save.settings.touchScale ?? 1})` }}
            >
              {/* Top Secondary Tactical Row (wraps cleanly on narrow phones so left & right never collide) */}
              <div className="flex flex-wrap justify-end gap-1 sm:gap-1.5 max-w-[144px] sm:max-w-none">
                <TouchTapBtn
                  label="Elixir"
                  text={`ELIX ${hud.elixirCount}`}
                  sizeClass="h-10 w-11 sm:h-11 sm:w-12"
                  color={
                    hud.elixirCount > 0
                      ? 'bg-emerald-800/90 border-emerald-400/70'
                      : 'bg-slate-800/65 border-white/15 opacity-55'
                  }
                  onTap={() => (edgePressRef.current.elixir = true)}
                  icon={<FlaskConical className="h-3.5 w-3.5" />}
                />
                <TouchTapBtn
                  label="Blade"
                  text="BLADE"
                  sizeClass="h-10 w-11 sm:h-11 sm:w-12"
                  color="bg-cyan-700/85 border-cyan-400/60"
                  onTap={() => (edgePressRef.current.blade = true)}
                />
                <TouchTapBtn
                  label="Slide"
                  text="SLIDE"
                  sizeClass="h-10 w-11 sm:h-11 sm:w-12"
                  color="bg-slate-800/90 border-white/25"
                  onTap={() => (edgePressRef.current.slide = true)}
                />
                <TouchTapBtn
                  label="Dodge"
                  text="DODGE"
                  sizeClass="h-10 w-11 sm:h-11 sm:w-12"
                  color="bg-slate-800/90 border-white/25"
                  onTap={() => (edgePressRef.current.dodge = true)}
                  icon={<Shield className="h-3.5 w-3.5" />}
                />
                <TouchTapBtn
                  label="Special Fury"
                  text="FURY"
                  sizeClass="h-10 w-11 sm:h-11 sm:w-12"
                  color={
                    hud.special >= 100
                      ? 'bg-amber-500 text-slate-950 border-amber-200 animate-pulse'
                      : 'bg-slate-800/75 border-white/15 opacity-60'
                  }
                  onTap={() => (edgePressRef.current.special = true)}
                  icon={<Flame className="h-4 w-4" />}
                />
              </div>

              {/* Bottom Primary Thumb Row: Heavy + Primary Attack + Primary Jump */}
              <div className="flex items-end gap-1.5 sm:gap-2">
                <TouchTapBtn
                  label="Heavy"
                  text="HEAVY"
                  sizeClass="h-11 w-12 sm:h-12 sm:w-14"
                  color="bg-amber-700/90 border-amber-400/70"
                  onTap={() => (edgePressRef.current.heavy = true)}
                  icon={<Zap className="h-4 w-4" />}
                />
                <TouchTapBtn
                  label="Attack"
                  text="HIT"
                  sizeClass="h-13 w-14 sm:h-14 sm:w-16"
                  color="bg-red-600/95 border-red-300/80 shadow-lg"
                  onTap={() => (edgePressRef.current.attack = true)}
                  icon={<Swords className="h-5 w-5" />}
                />
                <TouchTapBtn
                  label="Jump"
                  text="JUMP"
                  sizeClass="h-13 w-14 sm:h-14 sm:w-16"
                  color="bg-emerald-600/90 border-emerald-300/75 shadow-lg"
                  onTap={() => (edgePressRef.current.jump = true)}
                  onHoldChange={(v) => (touchHeldRef.current.jump = v)}
                />
              </div>
            </div>
          </div>
        )}
        {/* Replay Playback Control Bar */}
        {activeReplay && hud.replayProgress && !result && (
          <div className="pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-lg">
            <div className="pixel-panel flex items-center justify-between gap-3 bg-[#0B1019]/95 px-3 py-2 text-xs">
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={togglePause}
                  aria-label={paused ? 'Resume Replay' : 'Pause Replay'}
                  className="pixel-btn flex h-8 w-8 items-center justify-center border-[#334155] bg-[#162033] text-white hover:bg-[#1E2B45] cursor-pointer"
                >
                  {paused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={initRun}
                  aria-label="Restart Replay"
                  className="pixel-btn flex h-8 w-8 items-center justify-center border-[#334155] bg-[#162033] text-slate-200 hover:bg-[#1E2B45] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between font-mono-num text-[10px] text-cyan-200">
                  <span>REPLAY TIMELINE</span>
                  <span>
                    {Math.min(
                      100,
                      Math.round(
                        (hud.replayProgress.currentTick / Math.max(1, hud.replayProgress.totalTicks)) * 100
                      )
                    )}
                    %
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-900 border border-slate-700 overflow-hidden">
                  <div
                    className="h-full bg-cyan-400 transition-all duration-100"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (hud.replayProgress.currentTick / Math.max(1, hud.replayProgress.totalTicks)) * 100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="pixel-bar-track flex items-center gap-1 bg-[#06090F] p-0.5 shrink-0">
                {([1, 2, 4] as const).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => {
                      if (worldRef.current) {
                        setReplaySpeed(worldRef.current, spd);
                        syncHudFromWorld(worldRef.current);
                      }
                    }}
                    className={`px-2 py-1 text-[11px] font-mono-num font-bold cursor-pointer ${
                      hud.replayProgress?.speed === spd
                        ? 'bg-cyan-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {spd}×
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Intermission & In-Run Bazaar Merchant Modal */}
      {hud.intermissionBreak?.active && !paused && !result && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/85 p-4">
          <div className="pixel-panel-amber w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#141C2B] p-6 space-y-4 text-slate-100">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
                  <ShoppingBag className="h-4 w-4" />
                  <span>{hud.intermissionBreak.title}</span>
                </div>
                <div className="mt-1 text-sm text-slate-200">{hud.intermissionBreak.nextRoundPreview}</div>
              </div>
              <div className="text-right font-mono-num text-xs">
                <div className="text-amber-300">Run Akçe: {hud.coinsRun}</div>
                <div className="text-slate-400">Bank Akçe: {save.coins}</div>
                <div className="text-emerald-300">
                  HP: {hud.hp}/{hud.maxHp}
                </div>
              </div>
            </div>

            {activeReplay && (
              <div className="border border-cyan-500/50 bg-cyan-950/50 px-3 py-2 text-xs font-semibold text-cyan-200">
                REPLAY PLAYBACK · Recorded bazaar purchases and break timing play automatically.
              </div>
            )}

            {merchantFeedback && (
              <div className="border border-emerald-400/50 bg-emerald-950/50 px-3 py-2 text-xs font-semibold text-emerald-200">
                {merchantFeedback}
              </div>
            )}

            <div className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs ${activeReplay ? 'pointer-events-none opacity-80' : ''}`}>
              <button
                type="button"
                onClick={() => handleMerchantPurchase('heal')}
                className="pixel-panel flex items-center justify-between bg-[#0E1420] p-3 text-left hover:border-emerald-400 cursor-pointer"
              >
                <div>
                  <div className="font-display font-bold text-white">Field Surgeon Heal</div>
                  <div className="text-slate-400">Restore +70 HP immediately</div>
                </div>
                <span className="font-mono-num font-bold text-amber-300 shrink-0">65 Akçe</span>
              </button>

              <button
                type="button"
                onClick={() => handleMerchantPurchase('shield_recharge')}
                className="pixel-panel flex items-center justify-between bg-[#0E1420] p-3 text-left hover:border-cyan-400 cursor-pointer"
              >
                <div>
                  <div className="font-display font-bold text-white">Refill Shield &amp; Blades</div>
                  <div className="text-slate-400">100% Shield + Max Throwing Ammo</div>
                </div>
                <span className="font-mono-num font-bold text-amber-300 shrink-0">55 Akçe</span>
              </button>

              <button
                type="button"
                onClick={() => handleMerchantPurchase('elixir_vital')}
                className="pixel-panel flex items-center justify-between bg-[#0E1420] p-3 text-left hover:border-emerald-400 cursor-pointer"
              >
                <div>
                  <div className="font-display font-bold text-emerald-300">+1 Vital Elixir</div>
                  <div className="text-slate-400">+65 HP emergency tonic [Key H]</div>
                </div>
                <span className="font-mono-num font-bold text-amber-300 shrink-0">75 Akçe</span>
              </button>

              <button
                type="button"
                onClick={() => handleMerchantPurchase('elixir_fury')}
                className="pixel-panel flex items-center justify-between bg-[#0E1420] p-3 text-left hover:border-amber-400 cursor-pointer"
              >
                <div>
                  <div className="font-display font-bold text-amber-300">+1 Fury Tonic</div>
                  <div className="text-slate-400">+45% ATK &amp; +50 Fury [Key H]</div>
                </div>
                <span className="font-mono-num font-bold text-amber-300 shrink-0">110 Akçe</span>
              </button>

              <button
                type="button"
                onClick={() => handleMerchantPurchase('elixir_iron')}
                className="pixel-panel flex items-center justify-between bg-[#0E1420] p-3 text-left hover:border-sky-400 cursor-pointer"
              >
                <div>
                  <div className="font-display font-bold text-sky-300">+1 Iron Draught</div>
                  <div className="text-slate-400">50% Armor for 12s [Key H]</div>
                </div>
                <span className="font-mono-num font-bold text-amber-300 shrink-0">95 Akçe</span>
              </button>

              {WEAPON_DEFS.filter((w) => w.id !== 'crescent_blade').map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => handleMerchantPurchase(w.id)}
                  className="pixel-panel flex items-center justify-between bg-[#0E1420] p-3 text-left hover:border-amber-400 cursor-pointer"
                >
                  <div>
                    <div className="font-display font-bold" style={{ color: w.color }}>
                      Rent {w.name}
                    </div>
                    <div className="text-slate-400">{w.behaviorTag} (Current Run)</div>
                  </div>
                  <span className="font-mono-num font-bold text-amber-300 shrink-0">{w.rentalCoins} Akçe</span>
                </button>
              ))}
            </div>

            {!activeReplay && (
              <button
                type="button"
                onClick={handleContinueIntermission}
                className="pixel-btn flex w-full items-center justify-center gap-2 border-emerald-400 bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-500 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{hud.intermissionBreak.isMerchantOnly ? 'Return to Battle' : 'Continue Next Round'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {paused && !result && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
          <div className="pixel-panel w-full max-w-sm max-h-[90vh] overflow-y-auto bg-[#141C2B] p-6 text-center space-y-4">
            <h2 className="font-display text-2xl font-extrabold text-white">
              {activeReplay ? 'Replay Paused' : 'Game Paused'}
            </h2>
            <div className="text-xs text-slate-400">
              {mode === 'extra_stage' && activeExtraStage ? activeExtraStage.title : currentChapter.name} ·{' '}
              {hud.objectiveText}
            </div>

            {!activeReplay && (
              <div className="border border-slate-800 bg-[#0B1019] p-3 text-left text-[11px] text-slate-300 space-y-1">
                <div className="font-display text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Combat Techniques
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono-num text-[10px]">
                  <span>J / Z: 5-Hit Combo</span>
                  <span>K / X: Heavy / Execute</span>
                  <span>W+J: Sky Launcher</span>
                  <span>Slide+J: Uppercut</span>
                  <span>Shift: Shadow Evade</span>
                  <span>E / H / Q: Blade / Elixir / Fury</span>
                </div>
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              <button
                onClick={togglePause}
                className="pixel-btn flex w-full items-center justify-center gap-2 border-[#991B1B] bg-[#DC2626] px-5 py-3 text-sm font-bold text-white hover:bg-[#EF4444] cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Resume</span>
              </button>

              <button
                onClick={initRun}
                className="pixel-btn flex w-full items-center justify-center gap-2 border-[#334155] bg-[#162033] px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-[#1E2B45] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{activeReplay ? 'Restart Replay' : 'Restart Stage'}</span>
              </button>

              <button
                onClick={onOpenSettings}
                className="pixel-btn flex w-full items-center justify-center gap-2 border-[#334155] bg-[#162033] px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-[#1E2B45] cursor-pointer"
              >
                <Settings className="h-4 w-4" />
                <span>Settings</span>
              </button>

              <button
                onClick={onExit}
                className="pixel-btn flex w-full items-center justify-center gap-2 border-[#1E293B] bg-[#0F1522] px-5 py-2.5 text-sm font-medium text-slate-300 hover:text-white cursor-pointer"
              >
                <span>{activeReplay ? 'Back to Replays' : 'Exit to Menu'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stage Results / Victory / Defeat Modal */}
      {result && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-4">
          <div className="pixel-panel w-full max-w-md max-h-[90vh] overflow-y-auto bg-[#141C2B] p-6 text-slate-100 space-y-5">
            <div className="text-center space-y-2">
              <div className="text-xs font-semibold text-amber-400">
                {mode === 'boss_rush'
                  ? 'Four-Realm Champions Gauntlet'
                  : mode === 'sub_boss_rush'
                  ? 'Lieutenant Gauntlet'
                  : mode === 'extra_stage' && activeExtraStage
                  ? activeExtraStage.title
                  : currentChapter.name}{' '}
                · {mode.replace(/_/g, ' ').toUpperCase()}
                {result.difficulty === 'hard' ? ' [HARD]' : ''}
              </div>
              <h2 className="font-display text-3xl font-extrabold text-white">
                {result.isReplay
                  ? 'Replay Complete'
                  : result.victory
                  ? mode === 'story' && cityId === 'crimson_sanctum'
                    ? 'Tri-Region Finale Victory!'
                    : mode === 'story' && cityId === 'granada'
                    ? 'Alhambra Crown Victory!'
                    : 'Victory!'
                  : mode === 'survival' || mode === 'combo_challenge' || mode === 'score_challenge'
                  ? `Run Complete · Wave ${result.waveReached}`
                  : 'Defeated'}
              </h2>

              {(mode === 'story' || mode === 'extra_stage') && (
                <div className="flex items-center justify-center gap-2 pt-1">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`h-8 w-8 ${
                        s <= result.stars ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="pixel-panel bg-[#0E1420] p-3">
                <div className="text-xs text-slate-400">Final Score</div>
                <div className="font-mono-num text-lg font-bold text-white">{result.score}</div>
              </div>
              <div className="pixel-panel bg-[#0E1420] p-3">
                <div className="text-xs text-slate-400">Time</div>
                <div className="font-mono-num text-lg font-bold text-cyan-300">
                  {result.elapsedSec.toFixed(1)}s
                </div>
              </div>
              <div className="pixel-panel bg-[#0E1420] p-3">
                <div className="text-xs text-slate-400">Max Combo</div>
                <div className="font-mono-num text-lg font-bold text-amber-300">
                  {result.maxCombo} Hits
                </div>
              </div>
              <div className="pixel-panel bg-[#0E1420] p-3">
                <div className="text-xs text-slate-400">
                  {result.isReplay ? 'Playback Mode' : 'Rewards Earned'}
                </div>
                {result.isReplay ? (
                  <div className="font-mono-num text-xs font-bold text-cyan-300 pt-1">
                    Archive Playback (No Rewards)
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2.5 font-mono-num text-sm font-bold pt-1">
                    <span className="flex items-center gap-1 text-amber-300">
                      <Coins className="h-4 w-4" />+{result.coinsEarned}
                    </span>
                    {result.gemsEarned > 0 && (
                      <span className="flex items-center gap-1 text-rose-400">
                        <Gem className="h-4 w-4" />+{result.gemsEarned}
                      </span>
                    )}
                    {result.tokensEarned > 0 && (
                      <span className="flex items-center gap-1 text-cyan-300">
                        <Ticket className="h-4 w-4" />+{result.tokensEarned}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {(result.artifactsFoundIds.length > 0 || result.secretRoomsBroken > 0) && (
              <div className="border border-cyan-500/40 bg-cyan-950/35 px-3 py-2 text-xs text-cyan-200 flex items-center justify-between">
                <span>Secret Walls Shattered: {result.secretRoomsBroken}</span>
                <span>Relics Discovered: {result.artifactsFoundIds.length}</span>
              </div>
            )}

            {result.newlyUnlockedAchievements.length > 0 && (
              <div className="pixel-panel-amber bg-amber-500/10 p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <Trophy className="h-4 w-4" />
                  <span>New Achievements Unlocked!</span>
                </div>
                {result.newlyUnlockedAchievements.map((a) => (
                  <div key={a.id} className="text-xs text-slate-200 flex items-center gap-1.5">
                    <Sparkles className="h-3 w-3 text-amber-400 shrink-0" />
                    <span>{a.title}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-2.5">
              {!result.isReplay && result.victory && mode === 'story' && nextChapter && (
                <button
                  onClick={() => onSwitchCity(nextChapter.id)}
                  className="pixel-btn flex w-full items-center justify-center gap-2 border-emerald-400 bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Next Chapter · {nextChapter.name}</span>
                </button>
              )}

              <button
                onClick={initRun}
                className="pixel-btn flex w-full items-center justify-center gap-2 border-[#991B1B] bg-[#DC2626] px-5 py-3 text-sm font-bold text-white hover:bg-[#EF4444] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{result.isReplay ? 'Watch Replay Again' : 'Play Again'}</span>
              </button>

              <button
                onClick={onExit}
                className="pixel-btn flex w-full items-center justify-center gap-2 border-[#334155] bg-[#162033] px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-[#1E2B45] cursor-pointer"
              >
                <span>{result.isReplay ? 'Back to Replays' : 'Back to Menu'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TouchHoldBtn({
  label,
  icon,
  sizeClass = 'h-12 w-12',
  onChange,
}: {
  label: string;
  icon: React.ReactNode;
  sizeClass?: string;
  onChange: (active: boolean) => void;
}) {
  return (
    <button
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        onChange(true);
      }}
      onPointerUp={(e) => {
        e.currentTarget.releasePointerCapture?.(e.pointerId);
        onChange(false);
      }}
      onPointerCancel={() => onChange(false)}
      onLostPointerCapture={() => onChange(false)}
      className={`pixel-btn flex ${sizeClass} items-center justify-center border-[#334155] bg-slate-900/90 text-white active:scale-95 active:bg-amber-500 active:text-slate-950 touch-none transition-transform`}
    >
      {icon}
    </button>
  );
}

function TouchTapBtn({
  label,
  text,
  icon,
  color = 'bg-slate-900/90 border-[#334155]',
  sizeClass = 'h-12 w-12 sm:w-14',
  onTap,
  onHoldChange,
}: {
  label: string;
  text?: string;
  icon?: React.ReactNode;
  color?: string;
  sizeClass?: string;
  onTap: () => void;
  onHoldChange?: (active: boolean) => void;
}) {
  return (
    <button
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        onTap();
        onHoldChange?.(true);
      }}
      onPointerUp={(e) => {
        e.currentTarget.releasePointerCapture?.(e.pointerId);
        onHoldChange?.(false);
      }}
      onPointerCancel={() => onHoldChange?.(false)}
      onLostPointerCapture={() => onHoldChange?.(false)}
      className={`pixel-btn flex ${sizeClass} flex-col items-center justify-center text-white active:scale-95 active:brightness-125 touch-none transition-transform ${color}`}
    >
      {icon}
      {text && <span className="font-display text-[9px] font-bold leading-none mt-0.5">{text}</span>}
    </button>
  );
}
