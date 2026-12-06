import { useCallback, useEffect, useRef, useState } from 'react';
import { AndalusMap } from './components/AndalusMap';
import { CityMap } from './components/CityMap';
import { EgyptMap } from './components/EgyptMap';
import { GameModesView } from './components/GameModesView';
import { GameView } from './components/GameView';
import { LevantMap } from './components/LevantMap';
import { MainMenu } from './components/MainMenu';
import { ReplaysView } from './components/ReplaysView';
import { SettingsModal } from './components/SettingsModal';
import { ShopAndProgressionView } from './components/ShopAndProgressionView';
import { sound } from './game/audio';
import {
  CITY_CHAPTERS,
  CITY_MAP,
  COSTUMES,
  ELIXIR_DEFS,
  MOVE_DEFS,
  SHIELD_DEFS,
  UPGRADE_DEFS,
  WEAPON_DEFS,
} from './game/data';
import {
  claimDailyLoginStreak,
  claimDailyQuest,
  createDefaultSave,
  evaluateAchievements,
  loadSaveData,
  persistSaveData,
  recordDailyQuestProgress,
  RewardMachineOutcome,
  spinRewardMachine,
  syncDailyStateForToday,
} from './game/storage';
import {
  CityId,
  DifficultyMode,
  ElixirId,
  ExtraStageId,
  GameMode,
  GameSettings,
  RunReplay,
  RunResult,
  SaveData,
  ScreenState,
  ShieldId,
  SurvivalDifficulty,
  WeaponId,
} from './game/types';

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const saveRef = useRef(save);
  saveRef.current = save;
  const [screen, setScreen] = useState<ScreenState>('MAIN_MENU');
  const [activeMode, setActiveMode] = useState<GameMode>('story');
  const [activeCity, setActiveCity] = useState<CityId>('istanbul');
  const [activeDifficulty, setActiveDifficulty] = useState<DifficultyMode>('normal');
  const [activeSurvivalDifficulty, setActiveSurvivalDifficulty] = useState<SurvivalDifficulty>('easy');
  const [activeExtraStageId, setActiveExtraStageId] = useState<ExtraStageId>('anatolia_siege');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeReplay, setActiveReplay] = useState<RunReplay | null>(null);

  const handleWatchReplay = useCallback((replay: RunReplay) => {
    sound.click();
    setActiveReplay(replay);
    setActiveMode(replay.mode);
    setActiveCity(replay.cityId);
    setActiveDifficulty(replay.difficulty);
    setActiveSurvivalDifficulty(replay.survivalDifficulty ?? 'easy');
    setActiveExtraStageId(replay.extraStageId ?? 'anatolia_siege');
    setScreen('PLAYING');
  }, []);

  const handleDeleteReplay = useCallback((replayId: string) => {
    sound.click();
    setSave((prev) => {
      if (!prev.replays?.[replayId]) return prev;
      const nextReplays = { ...prev.replays };
      delete nextReplays[replayId];
      const updated = { ...prev, replays: nextReplays };
      saveRef.current = updated;
      return updated;
    });
  }, []);

  useEffect(() => {
    setSave((prev) => {
      const synced = syncDailyStateForToday(prev);
      saveRef.current = synced;
      return synced;
    });
  }, []);

  useEffect(() => {
    sound.setVolumes(save.settings.sfxVolume, save.settings.musicVolume);
    persistSaveData(save);
  }, [save]);

  const handleStartGame = useCallback(
    (
      mode: GameMode,
      cityId: CityId,
      opts?: {
        difficulty?: DifficultyMode;
        survivalDifficulty?: SurvivalDifficulty;
        extraStageId?: ExtraStageId;
      }
    ) => {
      sound.click();
      setActiveReplay(null);
      setActiveMode(mode);
      setActiveCity(cityId);
      setActiveDifficulty(opts?.difficulty ?? 'normal');
      setActiveSurvivalDifficulty(opts?.survivalDifficulty ?? 'easy');
      setActiveExtraStageId(opts?.extraStageId ?? 'anatolia_siege');
      setScreen('PLAYING');
    },
    []
  );

  const handleNavigate = useCallback((next: ScreenState) => {
    sound.click();
    setScreen(next);
  }, []);

  const handleBuyUpgrade = useCallback((key: keyof SaveData['upgrades']) => {
    setSave((prev) => {
      const def = UPGRADE_DEFS.find((u) => u.key === key);
      if (!def) return prev;
      const lvl = prev.upgrades[key];
      if (lvl >= 5) return prev;
      const cost = def.costs[lvl];
      if (prev.coins < cost) return prev;
      sound.chest();
      return {
        ...prev,
        coins: prev.coins - cost,
        upgrades: {
          ...prev.upgrades,
          [key]: lvl + 1,
        },
      };
    });
  }, []);

  const handleBuyMove = useCallback((key: keyof SaveData['moves']) => {
    setSave((prev) => {
      const def = MOVE_DEFS.find((m) => m.key === key);
      if (!def || prev.moves[key]) return prev;
      if (prev.coins < def.costCoins || prev.gems < def.costGems) return prev;
      sound.chest();
      return {
        ...prev,
        coins: prev.coins - def.costCoins,
        gems: prev.gems - def.costGems,
        moves: {
          ...prev.moves,
          [key]: true,
        },
      };
    });
  }, []);

  const handleBuyOrEquipWeapon = useCallback((weaponId: WeaponId) => {
    setSave((prev) => {
      const def = WEAPON_DEFS.find((w) => w.id === weaponId);
      if (!def) return prev;
      if (prev.unlockedWeapons.includes(weaponId)) {
        sound.click();
        return { ...prev, equippedWeapon: weaponId };
      }
      if (prev.coins < def.costCoins || prev.gems < def.costGems) return prev;
      sound.chest();
      return {
        ...prev,
        coins: prev.coins - def.costCoins,
        gems: prev.gems - def.costGems,
        unlockedWeapons: [...prev.unlockedWeapons, weaponId],
        equippedWeapon: weaponId,
      };
    });
  }, []);

  const handleBuyOrEquipShield = useCallback((shieldId: ShieldId) => {
    setSave((prev) => {
      const def = SHIELD_DEFS.find((s) => s.id === shieldId);
      if (!def) return prev;
      if (prev.unlockedShields.includes(shieldId)) {
        sound.click();
        return { ...prev, equippedShield: shieldId };
      }
      if (prev.coins < def.costCoins || prev.gems < def.costGems) return prev;
      sound.chest();
      return {
        ...prev,
        coins: prev.coins - def.costCoins,
        gems: prev.gems - def.costGems,
        unlockedShields: [...prev.unlockedShields, shieldId],
        equippedShield: shieldId,
      };
    });
  }, []);

  const handleBuyOrEquipElixir = useCallback((elixirId: ElixirId, equipOnly = false) => {
    setSave((prev) => {
      const def = ELIXIR_DEFS.find((e) => e.id === elixirId);
      if (!def) return prev;
      if (equipOnly) {
        sound.click();
        return { ...prev, equippedElixir: elixirId };
      }
      if (prev.coins < def.costCoins) return prev;
      sound.chest();
      return {
        ...prev,
        coins: prev.coins - def.costCoins,
        elixirStock: {
          ...prev.elixirStock,
          [elixirId]: (prev.elixirStock[elixirId] ?? 0) + 1,
        },
        equippedElixir: elixirId,
      };
    });
  }, []);

  const handleClaimDailyStreak = useCallback(() => {
    setSave((prev) => {
      const updated = claimDailyLoginStreak(prev);
      if (updated !== prev) {
        sound.chest();
      }
      return updated;
    });
  }, []);

  const handleClaimDailyQuest = useCallback((questId: string) => {
    setSave((prev) => {
      const updated = claimDailyQuest(prev, questId);
      if (updated !== prev) {
        sound.chest();
      }
      return updated;
    });
  }, []);

  const handleBuyOrEquipCostume = useCallback((costumeId: string) => {
    setSave((prev) => {
      const c = COSTUMES.find((item) => item.id === costumeId);
      if (!c) return prev;
      if (prev.unlockedCostumes.includes(costumeId)) {
        sound.click();
        return { ...prev, equippedCostume: costumeId };
      }
      if (prev.coins < c.costCoins || prev.gems < c.costGems) return prev;
      sound.chest();
      return {
        ...prev,
        coins: prev.coins - c.costCoins,
        gems: prev.gems - c.costGems,
        unlockedCostumes: [...prev.unlockedCostumes, costumeId],
        equippedCostume: costumeId,
      };
    });
  }, []);

  const handleUnlockCostumeWithTicket = useCallback((costumeId: string) => {
    setSave((prev) => {
      if (prev.costumeTickets < 1 || prev.unlockedCostumes.includes(costumeId)) return prev;
      const c = COSTUMES.find((item) => item.id === costumeId);
      if (!c) return prev;
      sound.chest();
      return {
        ...prev,
        costumeTickets: prev.costumeTickets - 1,
        unlockedCostumes: [...prev.unlockedCostumes, costumeId],
        equippedCostume: costumeId,
      };
    });
  }, []);

  const handleSpinRewardMachine = useCallback((): RewardMachineOutcome | null => {
    const { updatedSave, outcome } = spinRewardMachine(saveRef.current);
    if (!outcome) return null;
    sound.chest();
    const achEval = evaluateAchievements(updatedSave, false);
    saveRef.current = achEval.updatedSave;
    setSave(achEval.updatedSave);
    return outcome;
  }, []);

  const handleSpendBankCoins = useCallback((amount: number) => {
    if (amount <= 0) return;
    setSave((prev) => {
      const updated = {
        ...prev,
        coins: Math.max(0, prev.coins - amount),
      };
      saveRef.current = updated;
      return updated;
    });
  }, []);

  const handleRunComplete = useCallback(
    (rawResult: RunResult): RunResult => {
      if (rawResult.isReplay) {
        return {
          ...rawResult,
          newlyUnlockedAchievements: [],
          isNewBest: false,
        };
      }

      let finalizedResult: RunResult = { ...rawResult };
      const prev = saveRef.current;

      const mergedArtifacts = Array.from(
        new Set([...(prev.discoveredArtifacts ?? []), ...(rawResult.artifactsFoundIds ?? [])])
      );

      const replayKey =
        rawResult.mode === 'extra_stage' && rawResult.extraStageId
          ? `${rawResult.extraStageId}_extra_stage_${rawResult.difficulty}`
          : rawResult.mode === 'survival'
          ? `survival_${rawResult.survivalDifficulty ?? 'easy'}`
          : rawResult.mode === 'boss_rush' || rawResult.mode === 'sub_boss_rush'
          ? rawResult.mode
          : `${rawResult.cityId}_${rawResult.mode}_${rawResult.difficulty}`;

      const requiresVictory =
        rawResult.mode === 'story' ||
        rawResult.mode === 'time_attack' ||
        rawResult.mode === 'boss_rush' ||
        rawResult.mode === 'sub_boss_rush' ||
        rawResult.mode === 'extra_stage';
      const replayEligible = !requiresVictory || rawResult.victory;

      const existingReplay = prev.replays?.[replayKey];
      const updatedReplays = { ...(prev.replays ?? {}) };
      if (
        replayEligible &&
        (!existingReplay || rawResult.score > existingReplay.score) &&
        rawResult.replayChunks &&
        rawResult.replayChunks.length > 0 &&
        rawResult.loadoutSnapshot
      ) {
        updatedReplays[replayKey] = {
          id: replayKey,
          cityId: rawResult.cityId,
          mode: rawResult.mode,
          difficulty: rawResult.difficulty,
          survivalDifficulty: rawResult.survivalDifficulty,
          extraStageId: rawResult.extraStageId,
          seed: rawResult.seed ?? 1,
          score: rawResult.score,
          elapsedSec: rawResult.elapsedSec,
          dateStr: new Date().toLocaleDateString(),
          totalTicks: rawResult.totalTicks ?? 0,
          loadout: rawResult.loadoutSnapshot,
          chunks: rawResult.replayChunks,
          events: rawResult.replayEvents,
        };
      }

      const next: SaveData = {
        ...prev,
        coins: prev.coins + rawResult.coinsEarned,
        gems: prev.gems + rawResult.gemsEarned,
        challengeTokens: (prev.challengeTokens ?? 0) + (rawResult.tokensEarned ?? 0),
        totalKills: prev.totalKills + rawResult.kills,
        totalCoinsCollected: prev.totalCoinsCollected + rawResult.coinsEarned,
        totalBossesDefeated: prev.totalBossesDefeated + rawResult.bossesDefeated,
        highestCombo: Math.max(prev.highestCombo, rawResult.maxCombo),
        secretRoomsBroken: (prev.secretRoomsBroken ?? 0) + (rawResult.secretRoomsBroken ?? 0),
        discoveredArtifacts: mergedArtifacts,
        elixirStock: rawResult.remainingElixirStock ? { ...rawResult.remainingElixirStock } : prev.elixirStock,
        equippedElixir: rawResult.remainingEquippedElixir ?? prev.equippedElixir,
        chapters: { ...prev.chapters },
        hardChapters: { ...prev.hardChapters },
        extraStageProgress: { ...prev.extraStageProgress },
        survivalUnlocks: { ...prev.survivalUnlocks },
        replays: updatedReplays,
        modeRecords: {
          ...prev.modeRecords,
          timeAttackBest: { ...prev.modeRecords.timeAttackBest },
        },
      };

      if (rawResult.difficulty === 'hard' && rawResult.mode === 'story') {
        const hch = { ...next.hardChapters[rawResult.cityId] };
        hch.chestsFound = Array.from(new Set([...hch.chestsFound, ...rawResult.chestsFoundIndices]));
        hch.bestScore = Math.max(hch.bestScore, rawResult.score);
        hch.bestCombo = Math.max(hch.bestCombo, rawResult.maxCombo);
        if (rawResult.victory) {
          hch.completed = true;
          hch.stars = Math.max(hch.stars, rawResult.stars);
          if (hch.bestTimeSec === null || rawResult.elapsedSec < hch.bestTimeSec) {
            hch.bestTimeSec = rawResult.elapsedSec;
          }
        }
        next.hardChapters[rawResult.cityId] = hch;
      } else if (rawResult.mode === 'story') {
        const ch = { ...next.chapters[rawResult.cityId] };
        ch.chestsFound = Array.from(new Set([...ch.chestsFound, ...rawResult.chestsFoundIndices]));
        ch.bestScore = Math.max(ch.bestScore, rawResult.score);
        ch.bestCombo = Math.max(ch.bestCombo, rawResult.maxCombo);

        if (rawResult.victory) {
          ch.completed = true;
          ch.stars = Math.max(ch.stars, rawResult.stars);
          if (ch.bestTimeSec === null || rawResult.elapsedSec < ch.bestTimeSec) {
            ch.bestTimeSec = rawResult.elapsedSec;
          }
          const globalIdx = CITY_CHAPTERS.findIndex((c) => c.id === rawResult.cityId);
          if (globalIdx >= 0 && globalIdx + 1 < CITY_CHAPTERS.length) {
            const globalNextId = CITY_CHAPTERS[globalIdx + 1].id;
            next.chapters[globalNextId] = {
              ...next.chapters[globalNextId],
              unlocked: true,
            };
          }
          const completedDef = CITY_CHAPTERS.find((c) => c.id === rawResult.cityId);
          const regionChapters = completedDef
            ? CITY_CHAPTERS.filter((c) => c.region === completedDef.region)
            : [];
          const curIdx = regionChapters.findIndex((c) => c.id === rawResult.cityId);
          if (curIdx >= 0 && curIdx + 1 < regionChapters.length) {
            const nextCityId = regionChapters[curIdx + 1].id;
            next.chapters[nextCityId] = {
              ...next.chapters[nextCityId],
              unlocked: true,
            };
          }
        }
        next.chapters[rawResult.cityId] = ch;
      }

      if (rawResult.mode === 'extra_stage' && rawResult.extraStageId) {
        const prevProg = next.extraStageProgress[rawResult.extraStageId];
        next.extraStageProgress[rawResult.extraStageId] = {
          completed: prevProg.completed || rawResult.victory,
          stars: Math.max(prevProg.stars, rawResult.stars),
          bestScore: Math.max(prevProg.bestScore, rawResult.score),
        };
      }

      if (rawResult.mode === 'time_attack' && rawResult.victory) {
        const prevBest = next.modeRecords.timeAttackBest[rawResult.cityId];
        if (prevBest === undefined || rawResult.elapsedSec < prevBest) {
          next.modeRecords.timeAttackBest[rawResult.cityId] = rawResult.elapsedSec;
          finalizedResult.isNewBest = true;
        }
      } else if (rawResult.mode === 'combo_challenge') {
        if (rawResult.maxCombo > next.modeRecords.comboChallengeBest) {
          next.modeRecords.comboChallengeBest = rawResult.maxCombo;
          finalizedResult.isNewBest = true;
        }
      } else if (rawResult.mode === 'survival') {
        if (rawResult.waveReached > next.modeRecords.survivalBestWave) {
          next.modeRecords.survivalBestWave = rawResult.waveReached;
        }
        if (rawResult.score > next.modeRecords.survivalBestScore) {
          next.modeRecords.survivalBestScore = rawResult.score;
          finalizedResult.isNewBest = true;
        }
        if ((rawResult.survivalDifficulty ?? 'easy') === 'easy' && rawResult.waveReached >= 5) {
          next.survivalUnlocks.medium = true;
        }
        if (rawResult.survivalDifficulty === 'medium' && rawResult.waveReached >= 8) {
          next.survivalUnlocks.hard = true;
        }
      } else if (rawResult.mode === 'boss_rush' && rawResult.victory) {
        const prevBest = next.modeRecords.bossRushBestTime;
        if (prevBest === null || rawResult.elapsedSec < prevBest) {
          next.modeRecords.bossRushBestTime = rawResult.elapsedSec;
          finalizedResult.isNewBest = true;
        }
      } else if (rawResult.mode === 'sub_boss_rush' && rawResult.victory) {
        const prevBest = next.modeRecords.subBossRushBestTime;
        if (prevBest === null || rawResult.elapsedSec < prevBest) {
          next.modeRecords.subBossRushBestTime = rawResult.elapsedSec;
          finalizedResult.isNewBest = true;
        }
      } else if (rawResult.mode === 'score_challenge') {
        if (rawResult.score > next.modeRecords.scoreChallengeBest) {
          next.modeRecords.scoreChallengeBest = rawResult.score;
          finalizedResult.isNewBest = true;
        }
      }

      const achEval = evaluateAchievements(
        next,
        rawResult.mode === 'boss_rush' && rawResult.victory
      );
      finalizedResult = {
        ...finalizedResult,
        newlyUnlockedAchievements: achEval.newlyUnlocked,
      };

      const withQuests = recordDailyQuestProgress(achEval.updatedSave, finalizedResult);
      persistSaveData(withQuests);
      saveRef.current = withQuests;
      setSave(withQuests);
      return finalizedResult;
    },
    []
  );

  const handleUpdateSettings = useCallback((nextSettings: GameSettings) => {
    setSave((prev) => ({ ...prev, settings: nextSettings }));
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = createDefaultSave();
    saveRef.current = fresh;
    setSave(fresh);
    persistSaveData(fresh);
    setScreen('MAIN_MENU');
  }, []);

  return (
    <div className="h-full w-full bg-[#0B1019]">
      {screen === 'MAIN_MENU' && (
        <MainMenu
          save={save}
          onNavigate={handleNavigate}
          onStartGame={handleStartGame}
          onOpenSettings={() => setSettingsOpen(true)}
          onClaimDailyStreak={handleClaimDailyStreak}
          onClaimDailyQuest={handleClaimDailyQuest}
        />
      )}

      {screen === 'CITY_MAP' && (
        <CityMap
          save={save}
          onBack={() => handleNavigate('MAIN_MENU')}
          onStartGame={handleStartGame}
          onSwitchToEgypt={() => handleNavigate('EGYPT_MAP')}
          onSwitchToLevant={() => handleNavigate('LEVANT_MAP')}
          onSwitchToAndalus={() => handleNavigate('ANDALUS_MAP')}
        />
      )}

      {screen === 'EGYPT_MAP' && (
        <EgyptMap
          save={save}
          onBack={() => handleNavigate('MAIN_MENU')}
          onStartGame={handleStartGame}
          onSwitchToAnatolia={() => handleNavigate('CITY_MAP')}
          onSwitchToLevant={() => handleNavigate('LEVANT_MAP')}
          onSwitchToAndalus={() => handleNavigate('ANDALUS_MAP')}
        />
      )}

      {screen === 'LEVANT_MAP' && (
        <LevantMap
          save={save}
          onBack={() => handleNavigate('MAIN_MENU')}
          onStartGame={handleStartGame}
          onSwitchToAnatolia={() => handleNavigate('CITY_MAP')}
          onSwitchToEgypt={() => handleNavigate('EGYPT_MAP')}
          onSwitchToAndalus={() => handleNavigate('ANDALUS_MAP')}
        />
      )}

      {screen === 'ANDALUS_MAP' && (
        <AndalusMap
          save={save}
          onBack={() => handleNavigate('MAIN_MENU')}
          onStartGame={handleStartGame}
          onSwitchToAnatolia={() => handleNavigate('CITY_MAP')}
          onSwitchToEgypt={() => handleNavigate('EGYPT_MAP')}
          onSwitchToLevant={() => handleNavigate('LEVANT_MAP')}
        />
      )}

      {screen === 'GAME_MODES' && (
        <GameModesView
          save={save}
          onBack={() => handleNavigate('MAIN_MENU')}
          onStartGame={handleStartGame}
        />
      )}

      {(screen === 'SHOP' ||
        screen === 'WEAPONS' ||
        screen === 'WARDROBE' ||
        screen === 'CODEX' ||
        screen === 'REWARD_MACHINE' ||
        screen === 'ACHIEVEMENTS') && (
        <ShopAndProgressionView
          save={save}
          activeTab={screen}
          onTabChange={handleNavigate}
          onBack={() => handleNavigate('MAIN_MENU')}
          onBuyUpgrade={handleBuyUpgrade}
          onBuyMove={handleBuyMove}
          onBuyOrEquipWeapon={handleBuyOrEquipWeapon}
          onBuyOrEquipShield={handleBuyOrEquipShield}
          onBuyOrEquipElixir={handleBuyOrEquipElixir}
          onBuyOrEquipCostume={handleBuyOrEquipCostume}
          onUnlockCostumeWithTicket={handleUnlockCostumeWithTicket}
          onSpinRewardMachine={handleSpinRewardMachine}
        />
      )}

      {screen === 'REPLAYS' && (
        <ReplaysView
          save={save}
          onBack={() => handleNavigate('MAIN_MENU')}
          onWatchReplay={handleWatchReplay}
          onDeleteReplay={handleDeleteReplay}
          onNavigate={handleNavigate}
        />
      )}

      {screen === 'PLAYING' && (
        <GameView
          key={`${activeMode}-${activeCity}-${activeDifficulty}-${activeSurvivalDifficulty}-${activeExtraStageId}-${activeReplay?.id ?? 'live'}`}
          mode={activeMode}
          cityId={activeCity}
          difficulty={activeDifficulty}
          survivalDifficulty={activeSurvivalDifficulty}
          extraStageId={activeExtraStageId}
          activeReplay={activeReplay}
          save={save}
          onRunComplete={handleRunComplete}
          onSpendBankCoins={handleSpendBankCoins}
          onExit={() => {
            const wasReplay = Boolean(activeReplay);
            setActiveReplay(null);
            handleNavigate(
              wasReplay
                ? 'REPLAYS'
                : activeMode === 'story'
                ? CITY_MAP[activeCity].region === 'egypt'
                  ? 'EGYPT_MAP'
                  : CITY_MAP[activeCity].region === 'levant'
                  ? 'LEVANT_MAP'
                  : CITY_MAP[activeCity].region === 'andalus'
                  ? 'ANDALUS_MAP'
                  : 'CITY_MAP'
                : 'MAIN_MENU'
            );
          }}
          onSwitchCity={(nextCityId) => {
            setActiveReplay(null);
            setActiveCity(nextCityId);
          }}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={save.settings}
          onUpdate={handleUpdateSettings}
          onResetProgress={handleResetProgress}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
