import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Flame,
  Lock,
  Play,
  Shield,
  ShieldAlert,
  Skull,
  Sparkles,
  Star,
  Swords,
  Ticket,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { CITY_CHAPTERS, EXTRA_STAGES, GAME_MODE_DEFS } from '../game/data';
import {
  CityId,
  DifficultyMode,
  ExtraStageId,
  GameMode,
  SaveData,
  SurvivalDifficulty,
} from '../game/types';

interface GameModesViewProps {
  save: SaveData;
  onBack: () => void;
  onStartGame: (
    mode: GameMode,
    cityId: CityId,
    opts?: {
      difficulty?: DifficultyMode;
      survivalDifficulty?: SurvivalDifficulty;
      extraStageId?: ExtraStageId;
    }
  ) => void;
}

const MODE_ICONS: Record<GameMode, typeof Swords> = {
  story: Swords,
  time_attack: Timer,
  combo_challenge: Zap,
  survival: Shield,
  boss_rush: Skull,
  sub_boss_rush: ShieldAlert,
  score_challenge: Flame,
  extra_stage: Trophy,
};

export function GameModesView({ save, onBack, onStartGame }: GameModesViewProps) {
  const [selectedCity, setSelectedCity] = useState<CityId>('istanbul');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('normal');
  const [survivalDifficulty, setSurvivalDifficulty] = useState<SurvivalDifficulty>('easy');

  const getRecordLabel = (mode: GameMode) => {
    switch (mode) {
      case 'story':
        return `${CITY_CHAPTERS.filter((c) => save.chapters[c.id].completed).length}/${CITY_CHAPTERS.length} Cities Cleared`;
      case 'time_attack': {
        const best = save.modeRecords.timeAttackBest[selectedCity];
        return best ? `Best (${selectedCity}): ${best.toFixed(1)}s` : 'No time record yet';
      }
      case 'combo_challenge':
        return `Best Combo: ${save.modeRecords.comboChallengeBest} Hits`;
      case 'survival':
        return `Best Wave: ${save.modeRecords.survivalBestWave} · Score: ${save.modeRecords.survivalBestScore}`;
      case 'boss_rush':
        return save.modeRecords.bossRushBestTime
          ? `Best Clear: ${save.modeRecords.bossRushBestTime.toFixed(1)}s`
          : 'Not cleared yet';
      case 'sub_boss_rush':
        return save.modeRecords.subBossRushBestTime
          ? `Best Clear: ${save.modeRecords.subBossRushBestTime.toFixed(1)}s`
          : 'Not cleared yet';
      case 'score_challenge':
        return `High Score: ${save.modeRecords.scoreChallengeBest}`;
      case 'extra_stage': {
        const cleared = EXTRA_STAGES.filter((s) => save.extraStageProgress?.[s.id]?.completed).length;
        return `${cleared}/${EXTRA_STAGES.length} Stages Cleared`;
      }
    }
  };

  const handleLaunchMode = (mode: GameMode) => {
    if (mode === 'extra_stage') {
      onStartGame('extra_stage', EXTRA_STAGES[0].cityId, {
        difficulty,
        extraStageId: EXTRA_STAGES[0].id,
      });
      return;
    }
    if (mode === 'survival') {
      onStartGame('survival', selectedCity, { difficulty, survivalDifficulty });
      return;
    }
    onStartGame(mode, selectedCity, { difficulty });
  };

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-[#0B1019] text-slate-100">
      <header className="flex items-center justify-between gap-6 border-b-2 border-[#1E293B] px-6 py-4 bg-[#0F1522]">
        <button
          onClick={onBack}
          className="pixel-btn inline-flex items-center gap-2 border-[#334155] bg-[#162033] px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-[#1E2B45] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>
        <h1 className="font-display text-base sm:text-xl font-bold text-white text-center min-w-0 truncate">
          All 8 Game Modes &amp; Extra Stages
        </h1>
        <div className="flex items-center gap-2 text-xs font-mono-num text-cyan-300 shrink-0">
          <Ticket className="h-4 w-4" />
          <span>{save.challengeTokens} Tokens</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-6 p-6">
        {/* Arena / City Backdrop + Difficulty & Survival Tier Controls */}
        <section className="pixel-panel space-y-4 bg-[#141C2B] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-display text-sm font-bold text-white">Arena Backdrop &amp; Combat Rules</div>
              <div className="text-xs text-slate-400">
                Choose any city skyline, toggle Normal/Hard Mode (unlocked immediately), and set Survival tier
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="pixel-bar-track inline-flex items-center gap-1 bg-[#0B1019] p-1">
                <button
                  type="button"
                  onClick={() => setDifficulty('normal')}
                  className={`px-3 py-1.5 text-xs font-display font-bold cursor-pointer ${
                    difficulty === 'normal'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Normal
                </button>
                <button
                  type="button"
                  onClick={() => setDifficulty('hard')}
                  className={`flex items-center gap-1 px-3 py-1.5 text-xs font-display font-bold cursor-pointer ${
                    difficulty === 'hard'
                      ? 'bg-rose-600 text-white'
                      : 'text-rose-300 hover:text-white'
                  }`}
                >
                  <Flame className="h-3 w-3" />
                  <span>Hard Mode</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-display font-semibold text-slate-400 uppercase tracking-wider">
                Anatolia
              </div>
              <div className="pixel-bar-track flex flex-wrap items-center gap-1 bg-[#0B1019] p-1">
                {CITY_CHAPTERS.filter((c) => c.region === 'anatolia').map((city) => (
                  <button
                    key={city.id}
                    onClick={() => setSelectedCity(city.id)}
                    className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCity === city.id
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {city.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-display font-semibold text-amber-400/90 uppercase tracking-wider">
                Egypt
              </div>
              <div className="pixel-bar-track flex flex-wrap items-center gap-1 bg-[#0B1019] p-1">
                {CITY_CHAPTERS.filter((c) => c.region === 'egypt').map((city) => (
                  <button
                    key={city.id}
                    onClick={() => setSelectedCity(city.id)}
                    className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCity === city.id
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {city.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-display font-semibold text-rose-400/90 uppercase tracking-wider">
                Levant &amp; Jordan
              </div>
              <div className="pixel-bar-track flex flex-wrap items-center gap-1 bg-[#0B1019] p-1">
                {CITY_CHAPTERS.filter((c) => c.region === 'levant').map((city) => (
                  <button
                    key={city.id}
                    onClick={() => setSelectedCity(city.id)}
                    className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCity === city.id
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {city.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-display font-semibold text-amber-300/90 uppercase tracking-wider">
                Al-Andalus
              </div>
              <div className="pixel-bar-track flex flex-wrap items-center gap-1 bg-[#0B1019] p-1">
                {CITY_CHAPTERS.filter((c) => c.region === 'andalus').map((city) => (
                  <button
                    key={city.id}
                    onClick={() => setSelectedCity(city.id)}
                    className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCity === city.id
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {city.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Endless Survival Tier Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
            <div className="text-xs text-slate-300">
              <span className="font-display font-bold text-cyan-300">Endless Survival Tier:</span>{' '}
              <span className="text-slate-400">
                Merchant break every 3 waves · Medium unlocks at Wave 5 Easy · Hard unlocks at Wave 8 Medium
              </span>
            </div>
            <div className="pixel-bar-track inline-flex items-center gap-1 bg-[#0B1019] p-1">
              {(
                [
                  { id: 'easy', label: 'Easy', unlocked: true },
                  { id: 'medium', label: 'Medium', unlocked: Boolean(save.survivalUnlocks?.medium) },
                  { id: 'hard', label: 'Hard', unlocked: Boolean(save.survivalUnlocks?.hard) },
                ] as const
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  disabled={!tier.unlocked}
                  onClick={() => setSurvivalDifficulty(tier.id)}
                  className={`flex items-center gap-1 px-3 py-1.5 text-xs font-display font-bold whitespace-nowrap ${
                    !tier.unlocked
                      ? 'text-slate-600 cursor-not-allowed'
                      : survivalDifficulty === tier.id
                      ? 'bg-cyan-500 text-slate-950 cursor-pointer'
                      : 'text-slate-300 hover:text-white cursor-pointer'
                  }`}
                >
                  {!tier.unlocked && <Lock className="h-3 w-3" />}
                  <span>{tier.label}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 8 Modes Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {GAME_MODE_DEFS.map((m) => {
            const Icon = MODE_ICONS[m.id];
            const isLockedStory =
              difficulty === 'normal' &&
              (m.id === 'story' || m.id === 'time_attack') &&
              !save.chapters[selectedCity].unlocked;
            return (
              <div
                key={m.id}
                className="pixel-panel flex flex-col justify-between bg-[#141C2B] p-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Icon className="h-5 w-5 text-amber-400 shrink-0" />
                    <span className="text-[11px] font-mono-num text-slate-400 text-right">{getRecordLabel(m.id)}</span>
                  </div>

                  <div>
                    <h2 className="font-display text-base font-bold text-white">{m.title}</h2>
                    <div className="text-[11px] text-amber-300/90 mt-0.5">{m.tagline}</div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{m.description}</p>
                </div>

                <div className="mt-4 space-y-2.5 border-t-2 border-[#1E293B] pt-3">
                  <div className="text-[11px] text-slate-400">{m.rewardNote}</div>
                  <button
                    disabled={isLockedStory}
                    onClick={() => handleLaunchMode(m.id)}
                    className={`pixel-btn flex w-full items-center justify-center gap-2 px-3 py-2.5 text-xs font-bold whitespace-nowrap ${
                      isLockedStory
                        ? 'border-[#334155] bg-slate-800 text-slate-500 cursor-not-allowed'
                        : difficulty === 'hard'
                        ? 'border-rose-400 bg-rose-700 text-white hover:bg-rose-600 cursor-pointer'
                        : 'border-[#991B1B] bg-[#DC2626] text-white hover:bg-[#EF4444] cursor-pointer'
                    }`}
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>
                      {isLockedStory
                        ? `Unlock ${selectedCity}`
                        : m.id === 'survival'
                        ? `Survival (${survivalDifficulty.toUpperCase()})`
                        : `Launch ${m.title}`}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* Dedicated Extra Arena Stages (6 Curated 3-Round Stages) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-400" />
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                Extra Arena Stages · 3-Round Combat Trials
              </h2>
            </div>
            <div className="text-xs text-slate-400">
              Includes Merchant &amp; Loadout breaks between every round
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {EXTRA_STAGES.map((stage) => {
              const prog = save.extraStageProgress?.[stage.id] ?? {
                completed: false,
                stars: 0,
                bestScore: 0,
              };
              return (
                <div
                  key={stage.id}
                  className={`flex flex-col justify-between p-5 ${
                    prog.completed ? 'pixel-panel-amber bg-[#172133]' : 'pixel-panel bg-[#141C2B]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-cyan-300">
                          {stage.subtitle}
                        </div>
                        <h3 className="font-display text-base font-bold text-white mt-0.5">{stage.title}</h3>
                      </div>
                      {prog.completed ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                      ) : (
                        <Trophy className="h-5 w-5 text-amber-400 shrink-0" />
                      )}
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{stage.description}</p>

                    <div className="space-y-1 border-t border-slate-800 pt-2.5">
                      {stage.rounds.map((r) => (
                        <div key={r.round} className="flex items-center justify-between text-[11px] text-slate-400">
                          <span className="truncate pr-2">{r.title}</span>
                          <span className="font-mono-num text-amber-300/90 shrink-0">
                            {r.objectiveType.replace('_', ' ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 space-y-3 border-t-2 border-[#1E293B] pt-3">
                    <div className="flex items-center justify-between text-xs font-mono-num">
                      <span className="flex items-center gap-2 text-amber-300">
                        <Coins className="h-3.5 w-3.5" />+{stage.rewardCoins} Akçe
                        <span className="text-cyan-300">+{stage.rewardTokens} Tokens</span>
                      </span>
                      <span className="flex items-center gap-0.5 text-amber-400">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s <= prog.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-700'
                            }`}
                          />
                        ))}
                      </span>
                    </div>

                    <button
                      onClick={() =>
                        onStartGame('extra_stage', stage.cityId, {
                          difficulty,
                          extraStageId: stage.id,
                        })
                      }
                      className="pixel-btn flex w-full items-center justify-center gap-2 border-amber-500 bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Play {stage.title}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
