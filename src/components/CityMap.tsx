import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock, Coins, Flame, Lock, Play, ShieldAlert, Sparkles, Star, Timer } from 'lucide-react';
import { ARTIFACT_DEFS, CITY_CHAPTERS } from '../game/data';
import anatoliaMapImg from '../assets/images/anatolia_pixel_map_1795984290657.jpg';
import egyptMapImg from '../assets/images/egypt_pixel_map_1796025995510.jpg';
import { CityId, DifficultyMode, GameMode, RegionId, SaveData } from '../game/types';

interface CityMapProps {
  save: SaveData;
  onBack: () => void;
  onStartGame: (mode: GameMode, cityId: CityId, opts?: { difficulty?: DifficultyMode }) => void;
  onSwitchToEgypt?: () => void;
  onSwitchToLevant?: () => void;
  onSwitchToAndalus?: () => void;
}

export function CityMap({ save, onBack, onStartGame, onSwitchToEgypt, onSwitchToLevant, onSwitchToAndalus }: CityMapProps) {
  const [activeRegion, setActiveRegion] = useState<RegionId>('anatolia');
  const [selectedId, setSelectedId] = useState<CityId>('istanbul');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('normal');

  const regionChapters = CITY_CHAPTERS.filter((c) => c.region === activeRegion);
  const selectedCity =
    regionChapters.find((c) => c.id === selectedId) || regionChapters[0] || CITY_CHAPTERS[0];
  const progress =
    difficulty === 'hard'
      ? save.hardChapters?.[selectedCity.id] ?? save.chapters[selectedCity.id]
      : save.chapters[selectedCity.id];
  const cityArtifact = ARTIFACT_DEFS.find((a) => a.cityId === selectedCity.id);
  const artifactFound = cityArtifact ? save.discoveredArtifacts.includes(cityArtifact.id) : false;
  const selectedRegionOrder = Math.max(1, regionChapters.findIndex((c) => c.id === selectedCity.id) + 1);

  const handleSelectRegion = (nextRegion: RegionId) => {
    if (nextRegion === 'egypt' && onSwitchToEgypt) {
      onSwitchToEgypt();
      return;
    }
    if (nextRegion === 'levant' && onSwitchToLevant) {
      onSwitchToLevant();
      return;
    }
    if (nextRegion === 'andalus' && onSwitchToAndalus) {
      onSwitchToAndalus();
      return;
    }
    setActiveRegion(nextRegion);
    const nextChapters = CITY_CHAPTERS.filter((c) => c.region === nextRegion);
    if (!nextChapters.some((c) => c.id === selectedId) && nextChapters[0]) {
      setSelectedId(nextChapters[0].id);
    }
  };

  const anatoliaCleared = CITY_CHAPTERS.filter((c) => c.region === 'anatolia' && save.chapters[c.id].completed).length;
  const egyptCleared = CITY_CHAPTERS.filter((c) => c.region === 'egypt' && save.chapters[c.id].completed).length;

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-[#0B1019] text-slate-100">
      {/* Header */}
      <header className="flex items-center justify-between gap-4 border-b-2 border-[#1E293B] px-6 py-4 bg-[#0F1522]">
        <button
          onClick={onBack}
          className="pixel-btn inline-flex items-center gap-2 border-[#334155] bg-[#162033] px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-[#1E2B45] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>

        <h1 className="font-display text-base sm:text-xl font-bold text-white text-center min-w-0 truncate">
          Expedition Campaign Map
        </h1>

        <div className="flex items-center gap-2 text-sm font-mono-num text-amber-300 shrink-0">
          <Coins className="h-4 w-4" />
          <span>{save.coins}</span>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 lg:grid-cols-12 gap-6 p-6 items-start">
        {/* Interactive 16-bit Pixel Map Canvas */}
        <div className="lg:col-span-8 space-y-4">
          {/* Region Switcher Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="pixel-bar-track inline-flex flex-wrap items-center gap-1 bg-[#141C2B] p-1">
              <button
                type="button"
                onClick={() => handleSelectRegion('anatolia')}
                className={`px-4 py-2 text-xs sm:text-sm font-display font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeRegion === 'anatolia'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                Anatolia (8)
              </button>
              <button
                type="button"
                onClick={() => handleSelectRegion('egypt')}
                className={`px-4 py-2 text-xs sm:text-sm font-display font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeRegion === 'egypt'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                Egypt (5)
              </button>
              {onSwitchToLevant && (
                <button
                  type="button"
                  onClick={() => handleSelectRegion('levant')}
                  className="px-4 py-2 text-xs sm:text-sm font-display font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Levant &amp; Jordan (5)
                </button>
              )}
              {onSwitchToAndalus && (
                <button
                  type="button"
                  onClick={() => handleSelectRegion('andalus')}
                  className="px-4 py-2 text-xs sm:text-sm font-display font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Al-Andalus (4)
                </button>
              )}
            </div>

            <div className="text-xs font-mono-num text-slate-400">
              {activeRegion === 'anatolia'
                ? `Anatolia Cleared: ${anatoliaCleared}/8`
                : `Egypt Cleared: ${egyptCleared}/5`}
            </div>
          </div>

          <div
            className={`pixel-panel relative aspect-video w-full overflow-hidden ${
              activeRegion === 'egypt'
                ? 'bg-gradient-to-br from-[#2B1F0A] via-[#1C140A] to-[#0B1829]'
                : 'bg-slate-900'
            }`}
          >
            <img
              src={
                activeRegion === 'egypt'
                  ? egyptMapImg
                  : anatoliaMapImg
              }
              alt={
                activeRegion === 'egypt'
                  ? '16-bit pixel art campaign map of Egypt showing Alexandria, Cairo, Giza, and Luxor'
                  : '16-bit pixel art campaign map of Anatolia showing all 8 Turkish city chapters'
              }
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover pixel-art"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/25 pointer-events-none" />
            <div className="absolute inset-0 pixel-scanlines pointer-events-none" />

            {/* Square Pixel City Pins */}
            {regionChapters.map((city, idx) => {
              const cp = difficulty === 'hard' ? save.hardChapters?.[city.id] ?? save.chapters[city.id] : save.chapters[city.id];
              const isSelected = city.id === selectedCity.id;
              const regionNum = idx + 1;
              return (
                <button
                  key={city.id}
                  onClick={() => setSelectedId(city.id)}
                  style={{ left: `${city.mapPos.x}%`, top: `${city.mapPos.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 transition-transform cursor-pointer ${
                    isSelected ? 'scale-110 z-20' : 'hover:scale-105 z-10'
                  }`}
                >
                  <div
                    className={`pixel-btn flex h-11 w-11 items-center justify-center font-display text-sm font-extrabold ${
                      !cp.unlocked
                        ? 'bg-slate-800/95 border-slate-500 text-slate-400'
                        : isSelected
                        ? 'bg-red-600 border-amber-300 text-white'
                        : cp.completed
                        ? 'bg-emerald-600 border-emerald-200 text-white'
                        : difficulty === 'hard'
                        ? 'bg-rose-700 border-rose-300 text-white'
                        : 'bg-amber-500 border-amber-100 text-slate-950'
                    }`}
                  >
                    {!cp.unlocked ? <Lock className="h-4 w-4" /> : regionNum}
                  </div>
                  <span
                    className={`border px-2 py-0.5 font-display text-[11px] font-bold whitespace-nowrap shadow ${
                      isSelected
                        ? 'bg-red-600 border-amber-300 text-white'
                        : 'bg-slate-950/95 border-slate-700 text-slate-100'
                    }`}
                  >
                    {city.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Horizontal Chapter Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {regionChapters.map((city, idx) => {
              const cp = difficulty === 'hard' ? save.hardChapters?.[city.id] ?? save.chapters[city.id] : save.chapters[city.id];
              const isSelected = city.id === selectedCity.id;
              const regionNum = idx + 1;
              return (
                <button
                  key={city.id}
                  onClick={() => setSelectedId(city.id)}
                  className={`flex flex-col items-start p-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'pixel-panel-amber bg-[#1A2438] text-white'
                      : 'pixel-panel bg-[#131B29] text-slate-300 hover:bg-[#192234]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between text-xs text-slate-400">
                    <span>Ch. {regionNum}</span>
                    {!cp.unlocked ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : (
                      <span className="flex items-center gap-0.5 text-amber-400 font-mono-num">
                        <Star className="h-3.5 w-3.5 fill-amber-400" />
                        {cp.stars}/3
                      </span>
                    )}
                  </div>
                  <div className="mt-1 font-display text-sm font-bold truncate w-full">{city.name}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Chapter Briefing Panel */}
        <aside className="pixel-panel lg:col-span-4 bg-[#141C2B] p-6 space-y-5">
          <div>
            <div className="text-xs font-medium text-amber-400">
              {selectedCity.region === 'egypt' ? 'Egypt' : 'Anatolia'} · Chapter {selectedRegionOrder} ·{' '}
              {selectedCity.turkishTitle}
            </div>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-white">{selectedCity.name}</h2>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">{selectedCity.description}</p>
          </div>

          {/* Difficulty Mode Segmented Toggle (Hard Mode unlocked immediately) */}
          <div className="pixel-bar-track grid grid-cols-2 gap-1 bg-[#0B1019] p-1">
            <button
              type="button"
              onClick={() => setDifficulty('normal')}
              className={`py-2 text-xs font-display font-bold transition-colors cursor-pointer ${
                difficulty === 'normal'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Normal Mode
            </button>
            <button
              type="button"
              onClick={() => setDifficulty('hard')}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-display font-bold transition-colors cursor-pointer ${
                difficulty === 'hard'
                  ? 'bg-rose-600 text-white'
                  : 'text-rose-300 hover:text-white'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>Hard Mode</span>
            </button>
          </div>

          {difficulty === 'hard' && (
            <div className="border border-rose-500/40 bg-rose-950/35 px-3 py-2 text-[11px] text-rose-200">
              Hard Mode: Stronger foes, faster enemy reactions, fewer heal drops, and bonus Challenge Tokens!
            </div>
          )}

          {/* Boss Warning */}
          <div className="pixel-panel-rose bg-[#0E1420] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-400">
              <ShieldAlert className="h-4 w-4" />
              <span>City Guardian Boss</span>
            </div>
            <div className="mt-1 font-display text-base font-bold text-white">{selectedCity.bossName}</div>
            <div className="text-xs text-slate-400">{selectedCity.bossTitle}</div>
          </div>

          {/* Regional Secret Artifact Status */}
          {cityArtifact && (
            <div className="border border-slate-700/80 bg-[#0E1420] p-3 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{cityArtifact.name}</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Hidden behind breakable chamber wall</div>
              </div>
              <span
                className={`px-2 py-1 font-display text-[10px] font-bold border shrink-0 ${
                  artifactFound
                    ? 'border-emerald-400/50 bg-emerald-950/60 text-emerald-300'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                {artifactFound ? 'FOUND' : 'HIDDEN'}
              </span>
            </div>
          )}

          {/* Stage Stats */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="pixel-panel bg-[#0E1420] p-2.5">
              <div className="text-xs text-slate-400">Stars</div>
              <div className="mt-1 font-mono-num text-sm font-bold text-amber-400">{progress.stars}/3</div>
            </div>
            <div className="pixel-panel bg-[#0E1420] p-2.5">
              <div className="text-xs text-slate-400">Chests</div>
              <div className="mt-1 font-mono-num text-sm font-bold text-cyan-300">
                {progress.chestsFound.length}/3
              </div>
            </div>
            <div className="pixel-panel bg-[#0E1420] p-2.5">
              <div className="text-xs text-slate-400">Best Time</div>
              <div className="mt-1 font-mono-num text-sm font-bold text-white">
                {progress.bestTimeSec ? `${Math.round(progress.bestTimeSec)}s` : '--'}
              </div>
            </div>
          </div>

          {/* Mission Objectives */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300">Mission Objectives</div>
            <ul className="space-y-2 text-xs text-slate-300">
              {selectedCity.objectives.map((obj, idx) => {
                const done =
                  (idx === 0 && progress.completed) ||
                  (idx === 1 && progress.bestTimeSec !== null && progress.bestTimeSec <= selectedCity.parTimeSec) ||
                  (idx === 2 && progress.chestsFound.length >= 3);
                return (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 mt-0.5 ${done ? 'text-emerald-400' : 'text-slate-600'}`}
                    />
                    <span className={done ? 'text-slate-100' : 'text-slate-400'}>{obj}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Launch Controls */}
          {progress.unlocked ? (
            <div className="space-y-3 pt-2">
              <button
                onClick={() => onStartGame('story', selectedCity.id, { difficulty })}
                className={`pixel-btn flex w-full items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white cursor-pointer ${
                  difficulty === 'hard'
                    ? 'border-rose-400 bg-rose-700 hover:bg-rose-600'
                    : 'border-[#991B1B] bg-[#DC2626] hover:bg-[#EF4444]'
                }`}
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{difficulty === 'hard' ? 'Start Hard Story Chapter' : 'Start Story Chapter'}</span>
              </button>

              <button
                onClick={() => onStartGame('time_attack', selectedCity.id, { difficulty })}
                className="pixel-btn flex w-full items-center justify-center gap-2 border-[#334155] bg-[#162033] px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-[#1E2B45] cursor-pointer"
              >
                <Timer className="h-4 w-4 text-cyan-400" />
                <span>Time Attack · Par {selectedCity.parTimeSec}s</span>
              </button>
            </div>
          ) : (
            <div className="pixel-panel flex items-center gap-2.5 bg-slate-900/90 p-3.5 text-xs text-slate-400">
              <Clock className="h-4 w-4 shrink-0 text-slate-500" />
              <span>Complete the previous chapter in Story Mode to unlock {selectedCity.name}.</span>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
