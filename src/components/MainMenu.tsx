import {
  Award,
  BookOpen,
  CalendarCheck,
  Check,
  Coins,
  Compass,
  Flame,
  Gem,
  Gift,
  MapPin,
  Play,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Ticket,
  Trophy,
  Video,
} from 'lucide-react';
import { ACHIEVEMENTS, ARTIFACT_DEFS, CITY_CHAPTERS, CITY_MAP, COSTUMES } from '../game/data';
import {
  countTotalChests,
  countTotalStars,
  getEquippedCostume,
  getNextDailyStreakPreview,
  getNextStoryCity,
} from '../game/storage';
import keyArtImg from '../assets/images/anadolu_pixel_keyart_1795984290685.jpg';
import { CityId, GameMode, SaveData, ScreenState } from '../game/types';

interface MainMenuProps {
  save: SaveData;
  onNavigate: (screen: ScreenState) => void;
  onStartGame: (mode: GameMode, cityId: CityId) => void;
  onOpenSettings: () => void;
  onClaimDailyStreak: () => void;
  onClaimDailyQuest: (questId: string) => void;
}

export function MainMenu({
  save,
  onNavigate,
  onStartGame,
  onOpenSettings,
  onClaimDailyStreak,
  onClaimDailyQuest,
}: MainMenuProps) {
  const nextCityId = getNextStoryCity(save);
  const nextCity = CITY_MAP[nextCityId];
  const totalStars = countTotalStars(save);
  const totalChests = countTotalChests(save);
  const costume = getEquippedCostume(save);
  const streakPreview = getNextDailyStreakPreview(save);
  const cycleDay = streakPreview.currentDisplayStreak === 0 ? 0 : ((streakPreview.currentDisplayStreak - 1) % 7) + 1;
  const completedDailyCount = save.dailyQuests.quests.filter((q) => q.claimed).length;

  return (
    <div className="relative h-full w-full overflow-y-auto bg-[#0B1019] text-slate-100">
      {/* Background 16-bit Pixel Key Art with measured contrast scrim */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden bg-[#0B1019]">
        <img
          src={keyArtImg}
          alt="16-bit pixel art of Aras leaping across Istanbul rooftops at golden hour"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-50 pixel-art"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B1019] via-[#0B1019]/85 to-[#0B1019]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1019] via-transparent to-[#0B1019]/75" />
        <div className="absolute inset-0 pixel-scanlines" />
      </div>

      {/* Top Navigation Contract: 3 clean zones */}
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4 border-b border-white/10">
        <span className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
          Anadolu Hero
        </span>

        <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-300">
          <button
            onClick={() => onNavigate('CITY_MAP')}
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            City Map
          </button>
          <button
            onClick={() => onNavigate('GAME_MODES')}
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Game Modes
          </button>
          <button
            onClick={() => onNavigate('WEAPONS')}
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Arsenal
          </button>
          <button
            onClick={() => onNavigate('SHOP')}
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Upgrades
          </button>
          <button
            onClick={() => onNavigate('CODEX')}
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Codex
          </button>
          <button
            onClick={() => onNavigate('REWARD_MACHINE')}
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reward Machine
          </button>
          <button
            onClick={() => onNavigate('ACHIEVEMENTS')}
            className="inline-flex items-center gap-1 hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            <span>Honors</span>
          </button>
          <button
            onClick={() => onNavigate('REPLAYS')}
            className="inline-flex items-center gap-1 hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Video className="h-3.5 w-3.5 text-rose-400" />
            <span>Replays</span>
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-3 text-xs sm:text-sm font-mono-num text-slate-200">
            <span className="flex items-center gap-1">
              <Coins className="h-4 w-4 text-amber-400" />
              {save.coins}
            </span>
            <span className="flex items-center gap-1">
              <Gem className="h-4 w-4 text-rose-400" />
              {save.gems}
            </span>
            <span className="flex items-center gap-1 text-cyan-300">
              <Ticket className="h-4 w-4" />
              {save.challengeTokens}
            </span>
          </div>
          <button
            onClick={onOpenSettings}
            aria-label="Open Settings"
            className="pixel-btn flex h-11 w-11 items-center justify-center border-[#334155] bg-[#162033] text-slate-200 hover:bg-[#1E2B45] hover:text-white cursor-pointer"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Hero Content */}
      <main className="relative z-10 mx-auto flex min-h-[calc(100%-73px)] max-w-7xl flex-col justify-between px-6 py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-auto">
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-amber-300/90">
              <span>بطل الأناضول</span>
              <span aria-hidden="true">·</span>
              <span>Starring Aras</span>
              <span aria-hidden="true">·</span>
              <span>{costume.name}</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.08] max-w-2xl">
              Defend Anatolia, Egypt, the Levant &amp; Al-Andalus
            </h1>

            <p className="max-w-xl text-base text-slate-300 leading-relaxed">
              Chain 5-hit martial combos, slide beneath enemy fire, scale ancient scaffolds, and confront{' '}
              {CITY_CHAPTERS.length} ruthless warlords from Istanbul and Aswan to Damascus, Petra, Córdoba, and the Alhambra.
            </p>

            {/* Primary & Secondary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => onStartGame('story', nextCityId)}
                className="pixel-btn inline-flex items-center gap-2.5 border-[#991B1B] bg-[#DC2626] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#EF4444] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Play {nextCity.name}</span>
              </button>

              <button
                onClick={() => onNavigate('CITY_MAP')}
                className="pixel-btn inline-flex items-center gap-2 border-[#334155] bg-[#162033] px-5 py-3.5 text-sm font-semibold text-slate-100 hover:bg-[#1E2B45] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="h-4 w-4 text-amber-400" />
                <span>Anatolia</span>
              </button>

              <button
                onClick={() => onNavigate('EGYPT_MAP')}
                className="pixel-btn inline-flex items-center gap-2 border-[#92400E] bg-[#24180B] px-5 py-3.5 text-sm font-semibold text-amber-200 hover:bg-[#3A2712] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="h-4 w-4 text-yellow-400" />
                <span>Egypt</span>
              </button>

              <button
                onClick={() => onNavigate('LEVANT_MAP')}
                className="pixel-btn inline-flex items-center gap-2 border-[#881337] bg-[#2B1220] px-5 py-3.5 text-sm font-semibold text-rose-200 hover:bg-[#3F1A2E] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="h-4 w-4 text-rose-400" />
                <span>Levant &amp; Jordan</span>
              </button>

              <button
                onClick={() => onNavigate('ANDALUS_MAP')}
                className="pixel-btn inline-flex items-center gap-2 border-[#9A3412] bg-[#2A160B] px-5 py-3.5 text-sm font-semibold text-amber-200 hover:bg-[#3F2110] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="h-4 w-4 text-amber-400" />
                <span>Al-Andalus</span>
              </button>

              <button
                onClick={() => onNavigate('GAME_MODES')}
                className="pixel-btn inline-flex items-center gap-2 border-[#334155] bg-[#162033] px-5 py-3.5 text-sm font-semibold text-slate-100 hover:bg-[#1E2B45] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Swords className="h-4 w-4 text-cyan-400" />
                <span>All 8 Modes</span>
              </button>
            </div>

            {/* Clean unboxed campaign metrics */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 text-sm text-slate-300 font-mono-num">
              <span>
                {totalStars}/{CITY_CHAPTERS.length * 3} Stars
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                {totalChests}/{CITY_CHAPTERS.length * 3} Chests
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                {save.discoveredArtifacts.length}/{ARTIFACT_DEFS.length} Artifacts
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                {save.achievements.length}/{ACHIEVEMENTS.length} Achievements
              </span>
            </div>
          </div>

          {/* Right Quick Action Grid */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <button
              onClick={() => onNavigate('CITY_MAP')}
              className="pixel-panel group flex flex-col justify-between bg-[#141C2B]/95 p-4 text-left hover:border-amber-400 transition-colors cursor-pointer"
            >
              <MapPin className="h-5 w-5 text-amber-400 mb-2.5" />
              <div>
                <div className="font-display text-sm font-bold text-white">{CITY_CHAPTERS.length} City Chapters</div>
                <div className="text-[11px] text-slate-400 mt-1">Normal &amp; Hard Mode</div>
              </div>
            </button>

            <button
              onClick={() => onNavigate('WEAPONS')}
              className="pixel-panel group flex flex-col justify-between bg-[#141C2B]/95 p-4 text-left hover:border-amber-400 transition-colors cursor-pointer"
            >
              <Swords className="h-5 w-5 text-cyan-400 mb-2.5" />
              <div>
                <div className="font-display text-sm font-bold text-white">Arsenal &amp; Elixirs</div>
                <div className="text-[11px] text-slate-400 mt-1">Weapons, Shields &amp; Tonics</div>
              </div>
            </button>

            <button
              onClick={() => onNavigate('SHOP')}
              className="pixel-panel group flex flex-col justify-between bg-[#141C2B]/95 p-4 text-left hover:border-amber-400 transition-colors cursor-pointer"
            >
              <Sparkles className="h-5 w-5 text-emerald-400 mb-2.5" />
              <div>
                <div className="font-display text-sm font-bold text-white">Upgrade Dojo</div>
                <div className="text-[11px] text-slate-400 mt-1">Stats &amp; combat moves</div>
              </div>
            </button>

            <button
              onClick={() => onNavigate('WARDROBE')}
              className="pixel-panel group flex flex-col justify-between bg-[#141C2B]/95 p-4 text-left hover:border-amber-400 transition-colors cursor-pointer"
            >
              <Shield className="h-5 w-5 text-sky-400 mb-2.5" />
              <div>
                <div className="font-display text-sm font-bold text-white">Aras Wardrobe</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {save.unlockedCostumes.length}/{COSTUMES.length} Costumes
                </div>
              </div>
            </button>

            <button
              onClick={() => onNavigate('CODEX')}
              className="pixel-panel group flex flex-col justify-between bg-[#141C2B]/95 p-4 text-left hover:border-amber-400 transition-colors cursor-pointer"
            >
              <BookOpen className="h-5 w-5 text-amber-300 mb-2.5" />
              <div>
                <div className="font-display text-sm font-bold text-white">Artifact Codex</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {save.discoveredArtifacts.length}/{ARTIFACT_DEFS.length} Relics Found
                </div>
              </div>
            </button>

            <button
              onClick={() => onNavigate('REWARD_MACHINE')}
              className="pixel-panel group flex flex-col justify-between bg-[#141C2B]/95 p-4 text-left hover:border-amber-400 transition-colors cursor-pointer"
            >
              <Gift className="h-5 w-5 text-rose-400 mb-2.5" />
              <div>
                <div className="font-display text-sm font-bold text-white">Reward Machine</div>
                <div className="text-[11px] text-cyan-300 mt-1 font-mono-num">
                  {save.challengeTokens} Token{save.challengeTokens === 1 ? '' : 's'} Ready
                </div>
              </div>
            </button>

            <button
              onClick={() => onNavigate('REPLAYS')}
              className="pixel-panel group flex flex-col justify-between bg-[#141C2B]/95 p-4 text-left hover:border-amber-400 transition-colors cursor-pointer"
            >
              <Video className="h-5 w-5 text-rose-400 mb-2.5" />
              <div>
                <div className="font-display text-sm font-bold text-white">Best Replays</div>
                <div className="text-[11px] text-slate-400 mt-1 font-mono-num">
                  {Object.keys(save.replays || {}).length} Saved Run{Object.keys(save.replays || {}).length === 1 ? '' : 's'}
                </div>
              </div>
            </button>

            <button
              onClick={() => onNavigate('ACHIEVEMENTS')}
              className="pixel-panel group flex flex-col justify-between bg-[#141C2B]/95 p-4 text-left hover:border-amber-400 transition-colors cursor-pointer"
            >
              <Trophy className="h-5 w-5 text-amber-400 mb-2.5" />
              <div>
                <div className="font-display text-sm font-bold text-white">Honors &amp; Feats</div>
                <div className="text-[11px] text-slate-400 mt-1 font-mono-num">
                  {save.achievements.length}/{ACHIEVEMENTS.length} Unlocked
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Daily Login Streak & Daily Quests Section */}
        <section className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Daily Login Streak Card */}
          <div className="pixel-panel lg:col-span-5 flex flex-col justify-between bg-[#141C2B]/95 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
                  <CalendarCheck className="h-4 w-4" />
                  <span>Daily Login Streak</span>
                </div>
                <div className="mt-1 flex items-baseline gap-2.5 font-mono-num">
                  <span className="font-display text-2xl font-extrabold text-white">
                    Day {streakPreview.currentDisplayStreak}
                  </span>
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-amber-400" />
                    Cumulative Bonus
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClaimDailyStreak}
                disabled={!streakPreview.canClaimToday}
                className={`pixel-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0 ${
                  streakPreview.canClaimToday
                    ? 'border-amber-300 bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                    : 'border-slate-700 bg-slate-800/80 text-slate-400 cursor-default'
                }`}
              >
                {streakPreview.canClaimToday ? (
                  <>
                    <Coins className="h-3.5 w-3.5" />
                    <span>Claim +{streakPreview.upcomingReward.coins}</span>
                    {streakPreview.upcomingReward.gems > 0 && (
                      <span className="text-rose-800">+{streakPreview.upcomingReward.gems}G</span>
                    )}
                  </>
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Claimed Today</span>
                  </>
                )}
              </button>
            </div>

            {/* 7-Day Weekly Yakut Milestone Strip */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-300 font-mono-num">
                <span>Weekly Yakut Milestone (Day 7)</span>
                <span className="text-rose-300">+3 Yakut Gems</span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7].map((dayNum) => {
                  const filled = dayNum <= cycleDay;
                  const isNextTarget = streakPreview.canClaimToday && dayNum === (cycleDay % 7) + 1;
                  const isGemDay = dayNum === 7;
                  return (
                    <div
                      key={dayNum}
                      className={`border px-1 py-1.5 text-center font-mono-num text-[11px] font-bold ${
                        filled
                          ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                          : isNextTarget
                          ? 'border-rose-400 bg-rose-500/15 text-rose-200'
                          : 'border-slate-700/80 bg-[#0E1420] text-slate-400'
                      }`}
                    >
                      <div>D{dayNum}</div>
                      <div className="mt-0.5 text-[10px]">
                        {isGemDay ? '+3G' : `+${100 + (dayNum - 1) * 40}`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Daily Quests Board */}
          <div className="pixel-panel lg:col-span-7 bg-[#141C2B]/95 p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Swords className="h-4 w-4 text-cyan-400" />
                <h2 className="font-display text-sm sm:text-base font-bold text-white">Daily Quests</h2>
              </div>
              <div className="text-xs font-mono-num text-slate-400">
                {completedDailyCount}/{save.dailyQuests.quests.length} Claimed Today
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {save.dailyQuests.quests.map((quest) => {
                const pct = Math.min(100, Math.round((quest.progress / Math.max(1, quest.target)) * 100));
                const ready = !quest.claimed && quest.progress >= quest.target;
                return (
                  <div
                    key={quest.id}
                    className="flex flex-col justify-between border border-slate-700/80 bg-[#0E1420] p-3.5 space-y-2.5"
                  >
                    <div>
                      <div className="font-display text-xs font-bold text-white">{quest.title}</div>
                      <div className="mt-1 text-[11px] text-slate-400 leading-snug">{quest.description}</div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-mono-num">
                        <span className="text-slate-300">
                          {quest.progress}/{quest.target}
                        </span>
                        <span className="flex items-center gap-1.5 text-amber-300">
                          <span>+{quest.rewardCoins}</span>
                          {quest.rewardGems > 0 && (
                            <span className="text-rose-400">+{quest.rewardGems}G</span>
                          )}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            quest.claimed
                              ? 'bg-emerald-500'
                              : ready
                              ? 'bg-amber-400'
                              : 'bg-cyan-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onClaimDailyQuest(quest.id)}
                      disabled={!ready}
                      className={`pixel-btn w-full py-1.5 text-[11px] font-bold whitespace-nowrap shrink-0 ${
                        quest.claimed
                          ? 'border-emerald-800 bg-emerald-950/60 text-emerald-400 cursor-default'
                          : ready
                          ? 'border-amber-300 bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                          : 'border-slate-700 bg-slate-800/70 text-slate-500 cursor-default'
                      }`}
                    >
                      {quest.claimed ? 'Claimed' : ready ? 'Claim Reward' : 'In Progress'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom Controls Reference Strip */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-semibold text-slate-200">Controls:</span>
            <span>Move: A/D or Arrows</span>
            <span>·</span>
            <span>Jump / Double Jump: W / Space</span>
            <span>·</span>
            <span>Attack Combo: J / Z</span>
            <span>·</span>
            <span>Heavy / Dive Slam: K / X</span>
            <span>·</span>
            <span>Slide: C / Double-Tap S · Dodge: Shift · Throw/Interact: E · Elixir: H · Fury: Q</span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Award className="h-3.5 w-3.5 text-amber-400" />
            <span>Touch controls enabled on mobile</span>
          </div>
        </div>
      </main>
    </div>
  );
}
