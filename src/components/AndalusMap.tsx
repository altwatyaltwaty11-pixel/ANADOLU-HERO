import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Coins,
  Flame,
  Lock,
  Play,
  ShieldAlert,
  Sparkles,
  Star,
  Timer,
} from 'lucide-react';
import { ARTIFACT_DEFS, CITY_CHAPTERS } from '../game/data';
import andalusMapImg from '../assets/images/andalus_pixel_map_1796220576884.jpg';
import { CityId, DifficultyMode, GameMode, SaveData } from '../game/types';

interface AndalusMapProps {
  save: SaveData;
  onBack: () => void;
  onStartGame: (mode: GameMode, cityId: CityId, opts?: { difficulty?: DifficultyMode }) => void;
  onSwitchToAnatolia?: () => void;
  onSwitchToEgypt?: () => void;
  onSwitchToLevant?: () => void;
}

type AndalusCityId = 'cordoba' | 'seville' | 'toledo' | 'granada';

function AndalusLandmarkIllustration({
  cityId,
  compact = false,
}: {
  cityId: CityId;
  compact?: boolean;
}) {
  const id = (cityId as AndalusCityId) || 'cordoba';

  if (id === 'cordoba') {
    return (
      <svg
        viewBox="0 0 96 48"
        shapeRendering="crispEdges"
        className={`w-full ${compact ? 'h-12' : 'h-24'} block pixel-art`}
        aria-hidden="true"
      >
        <rect width="96" height="48" fill="#1C1022" />
        <rect y="18" width="96" height="20" fill="#5B1E36" />
        <rect y="28" width="96" height="10" fill="#D97706" />
        {/* Golden Horizon Sun */}
        <rect x="74" y="8" width="11" height="11" fill="#FDE047" />
        {/* Mezquita Minaret Bell Tower */}
        <rect x="42" y="4" width="12" height="34" fill="#78350F" />
        <rect x="44" y="2" width="8" height="3" fill="#F59E0B" />
        <rect x="47" y="0" width="2" height="2" fill="#FDE047" />
        {/* Striped Crimson & Cream Horseshoe Arches */}
        <rect x="8" y="21" width="80" height="17" fill="#3B1222" />
        {[12, 26, 56, 70].map((ax) => (
          <g key={ax}>
            <rect x={ax} y="23" width="10" height="4" fill="#E11D48" />
            <rect x={ax + 5} y="23" width="5" height="4" fill="#FEF3C7" />
            <rect x={ax + 2} y="27" width="6" height="11" fill="#0F172A" />
          </g>
        ))}
        {/* Orange Courtyard & River Reflection */}
        <rect y="38" width="96" height="10" fill="#29121B" />
        <rect y="38" width="96" height="2" fill="#F59E0B" />
        <rect x="14" y="42" width="18" height="2" fill="#FBBF24" />
        <rect x="64" y="42" width="20" height="2" fill="#E11D48" />
      </svg>
    );
  }

  if (id === 'seville') {
    return (
      <svg
        viewBox="0 0 96 48"
        shapeRendering="crispEdges"
        className={`w-full ${compact ? 'h-12' : 'h-24'} block pixel-art`}
        aria-hidden="true"
      >
        <rect width="96" height="48" fill="#0A1E33" />
        <rect y="18" width="96" height="20" fill="#134263" />
        <rect y="28" width="96" height="10" fill="#0EA5E9" />
        {/* Golden Sunset */}
        <rect x="12" y="9" width="11" height="11" fill="#FDE047" />
        {/* Torre del Oro Watchtower */}
        <rect x="40" y="10" width="16" height="28" fill="#B45309" />
        <rect x="43" y="5" width="10" height="5" fill="#F59E0B" />
        <rect x="46" y="2" width="4" height="3" fill="#FEF08A" />
        <rect x="44" y="15" width="3" height="6" fill="#082F49" />
        <rect x="49" y="15" width="3" height="6" fill="#082F49" />
        {/* Gilded Armada Galleon */}
        <rect x="62" y="31" width="24" height="7" fill="#78350F" />
        <rect x="72" y="16" width="2" height="15" fill="#FEF3C7" />
        <polygon points="74,17 85,28 74,28" fill="#FACC15" />
        {/* Guadalquivir River */}
        <rect y="38" width="96" height="10" fill="#082F49" />
        <rect x="10" y="41" width="22" height="2" fill="#38BDF8" />
        <rect x="52" y="43" width="24" height="2" fill="#FACC15" />
      </svg>
    );
  }

  if (id === 'toledo') {
    return (
      <svg
        viewBox="0 0 96 48"
        shapeRendering="crispEdges"
        className={`w-full ${compact ? 'h-12' : 'h-24'} block pixel-art`}
        aria-hidden="true"
      >
        <rect width="96" height="48" fill="#19131C" />
        <rect y="18" width="96" height="20" fill="#431E18" />
        <rect y="28" width="96" height="10" fill="#9A3412" />
        {/* Alcazar Fortress Quad Towers */}
        <rect x="18" y="14" width="60" height="24" fill="#334155" />
        <rect x="16" y="6" width="8" height="8" fill="#475569" />
        <rect x="72" y="6" width="8" height="8" fill="#475569" />
        <rect x="18" y="3" width="4" height="3" fill="#F97316" />
        <rect x="74" y="3" width="4" height="3" fill="#F97316" />
        {/* Forge Crucible Glow & Alcantara Arches */}
        <rect x="42" y="21" width="12" height="17" fill="#0F172A" />
        <rect x="45" y="24" width="6" height="14" fill="#FB923C" />
        <rect x="24" y="27" width="8" height="11" fill="#0F172A" />
        <rect x="64" y="27" width="8" height="11" fill="#0F172A" />
        {/* Tagus Gorge */}
        <rect y="38" width="96" height="10" fill="#1E293B" />
        <rect y="38" width="96" height="2" fill="#F97316" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 96 48"
      shapeRendering="crispEdges"
      className={`w-full ${compact ? 'h-12' : 'h-24'} block pixel-art`}
      aria-hidden="true"
    >
      <rect width="96" height="48" fill="#190B1A" />
      <rect y="18" width="96" height="20" fill="#4C152B" />
      <rect y="28" width="96" height="10" fill="#9F1239" />
      {/* Sierra Nevada Snow Peaks */}
      <polygon points="4,38 22,10 40,38" fill="#1E293B" />
      <polygon points="16,18 22,10 28,18" fill="#E0F2FE" />
      <polygon points="58,38 78,8 96,38" fill="#1E293B" />
      <polygon points="72,17 78,8 84,17" fill="#E0F2FE" />
      {/* Alhambra Red-Ochre Citadel & Nasrid Crown Arch */}
      <rect x="24" y="17" width="48" height="21" fill="#881337" />
      <rect x="28" y="11" width="10" height="6" fill="#BE123C" />
      <rect x="58" y="11" width="10" height="6" fill="#BE123C" />
      <rect x="41" y="13" width="14" height="4" fill="#FACC15" />
      <rect x="33" y="24" width="6" height="14" fill="#FDE047" />
      <rect x="45" y="23" width="6" height="15" fill="#FDE047" />
      <rect x="57" y="24" width="6" height="14" fill="#FDE047" />
      {/* Courtyard Floor */}
      <rect y="38" width="96" height="10" fill="#3B0B1E" />
      <rect y="38" width="96" height="2" fill="#FACC15" />
    </svg>
  );
}

export function AndalusMap({
  save,
  onBack,
  onStartGame,
  onSwitchToAnatolia,
  onSwitchToEgypt,
  onSwitchToLevant,
}: AndalusMapProps) {
  const andalusChapters = CITY_CHAPTERS.filter((c) => c.region === 'andalus');
  const [selectedId, setSelectedId] = useState<CityId>(andalusChapters[0]?.id ?? 'cordoba');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('normal');

  const selectedCity = andalusChapters.find((c) => c.id === selectedId) || andalusChapters[0];
  const progress =
    difficulty === 'hard'
      ? save.hardChapters?.[selectedCity.id] ?? save.chapters[selectedCity.id]
      : save.chapters[selectedCity.id];
  const cityArtifact = ARTIFACT_DEFS.find((a) => a.cityId === selectedCity.id);
  const artifactFound = cityArtifact ? save.discoveredArtifacts.includes(cityArtifact.id) : false;
  const selectedOrder = Math.max(1, andalusChapters.findIndex((c) => c.id === selectedCity.id) + 1);

  const anatoliaCleared = CITY_CHAPTERS.filter(
    (c) => c.region === 'anatolia' && save.chapters[c.id].completed
  ).length;
  const egyptCleared = CITY_CHAPTERS.filter(
    (c) => c.region === 'egypt' && save.chapters[c.id].completed
  ).length;
  const levantCleared = CITY_CHAPTERS.filter(
    (c) => c.region === 'levant' && save.chapters[c.id].completed
  ).length;
  const andalusCleared = andalusChapters.filter((c) => save.chapters[c.id].completed).length;

  const alhambraConquered = Boolean(save.chapters.granada?.completed);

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
          Al-Andalus Campaign Map
        </h1>

        <div className="flex items-center gap-2 text-sm font-mono-num text-amber-300 shrink-0">
          <Coins className="h-4 w-4" />
          <span>{save.coins}</span>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 lg:grid-cols-12 gap-6 p-6 items-start">
        {/* Interactive 16-bit Al-Andalus Pixel Map & 4-City Grid */}
        <div className="lg:col-span-8 space-y-4">
          {/* Region Switcher & Progress */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="pixel-bar-track inline-flex flex-wrap items-center gap-1 bg-[#141C2B] p-1">
              {onSwitchToAnatolia && (
                <button
                  type="button"
                  onClick={onSwitchToAnatolia}
                  className="px-4 py-2 text-xs sm:text-sm font-display font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Anatolia (8)
                </button>
              )}
              {onSwitchToEgypt && (
                <button
                  type="button"
                  onClick={onSwitchToEgypt}
                  className="px-4 py-2 text-xs sm:text-sm font-display font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Egypt (5)
                </button>
              )}
              {onSwitchToLevant && (
                <button
                  type="button"
                  onClick={onSwitchToLevant}
                  className="px-4 py-2 text-xs sm:text-sm font-display font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Levant &amp; Jordan (5)
                </button>
              )}
              <button
                type="button"
                aria-current="page"
                className="px-4 py-2 text-xs sm:text-sm font-display font-bold bg-amber-500 text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Al-Andalus ({andalusChapters.length})
              </button>
            </div>

            <div className="text-xs font-mono-num text-slate-400">
              Al-Andalus Cleared: {andalusCleared}/{andalusChapters.length}
            </div>
          </div>

          {/* Al-Andalus Expedition Chronicle Strip */}
          <div className="pixel-panel flex flex-wrap items-center justify-between gap-3 bg-[#141C2B] px-4 py-3 text-xs">
            <div className="space-y-0.5">
              <div className="font-display text-sm font-bold text-amber-300">
                Andalusian Crown Chronicle · رحلة الأندلس
              </div>
              <div className="text-slate-300">
                {alhambraConquered
                  ? 'Sultan Nasr humbled at the Alhambra — all four realms stand illuminated in harmony.'
                  : 'Journey across Córdoba, Seville, and Toledo to challenge Sultan Nasr inside Granada’s Alhambra.'}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 font-mono-num text-slate-200 shrink-0">
              <span>Anatolia {anatoliaCleared}/8</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>Egypt {egyptCleared}/5</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>Levant {levantCleared}/5</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-amber-300">Al-Andalus {andalusCleared}/{andalusChapters.length}</span>
            </div>
          </div>

          {/* 16-bit Al-Andalus Pixel Map Canvas */}
          <div className="pixel-panel relative aspect-video w-full overflow-hidden bg-gradient-to-br from-[#2B1220] via-[#1C141E] to-[#0B1829]">
            <img
              src={andalusMapImg}
              alt="16-bit pixel art campaign map of Al-Andalus featuring Córdoba, Seville, Toledo, and Granada"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover pixel-art"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/25 pointer-events-none" />
            <div className="absolute inset-0 pixel-scanlines pointer-events-none" />

            {/* Dashed Expedition Trail Connecting Córdoba -> Seville -> Toledo -> Granada */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full pointer-events-none"
              aria-hidden="true"
            >
              <polyline
                points={andalusChapters.map((c) => `${c.mapPos.x},${c.mapPos.y}`).join(' ')}
                fill="none"
                stroke="#FACC15"
                strokeWidth="0.7"
                strokeDasharray="1.8 1.4"
                strokeOpacity="0.82"
              />
            </svg>

            {/* Square Pixel City Pins */}
            {andalusChapters.map((city, idx) => {
              const cp = difficulty === 'hard' ? save.hardChapters?.[city.id] ?? save.chapters[city.id] : save.chapters[city.id];
              const isSelected = city.id === selectedCity.id;
              const regionNum = idx + 1;
              return (
                <button
                  key={city.id}
                  type="button"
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

          {/* 4-City Visual Landmark Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {andalusChapters.map((city, idx) => {
              const cp = difficulty === 'hard' ? save.hardChapters?.[city.id] ?? save.chapters[city.id] : save.chapters[city.id];
              const isSelected = city.id === selectedCity.id;
              const regionNum = idx + 1;
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => setSelectedId(city.id)}
                  className={`flex flex-col items-start overflow-hidden text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'pixel-panel-amber bg-[#1A2438] text-white'
                      : 'pixel-panel bg-[#131B29] text-slate-300 hover:bg-[#192234]'
                  }`}
                >
                  <div className="w-full overflow-hidden border-b border-white/10">
                    <AndalusLandmarkIllustration cityId={city.id} compact />
                  </div>
                  <div className="w-full p-2.5">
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
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Chapter Briefing Panel */}
        <aside className="pixel-panel lg:col-span-4 bg-[#141C2B] p-6 space-y-5">
          <div className="overflow-hidden border border-white/10">
            <AndalusLandmarkIllustration cityId={selectedCity.id} />
          </div>

          <div>
            <div className="text-xs font-medium text-amber-300">
              Al-Andalus · Chapter {selectedOrder} · {selectedCity.turkishTitle}
            </div>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-white">{selectedCity.name}</h2>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">{selectedCity.description}</p>
          </div>

          {/* Difficulty Mode Segmented Toggle */}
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
              Hard Mode: Stronger foes, faster reactions, reduced heals, and Challenge Token rewards!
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
