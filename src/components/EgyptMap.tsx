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
import egyptMapImg from '../assets/images/egypt_pixel_map_1796025995510.jpg';
import { CityId, DifficultyMode, GameMode, SaveData } from '../game/types';

interface EgyptMapProps {
  save: SaveData;
  onBack: () => void;
  onStartGame: (mode: GameMode, cityId: CityId, opts?: { difficulty?: DifficultyMode }) => void;
  onSwitchToAnatolia?: () => void;
  onSwitchToLevant?: () => void;
  onSwitchToAndalus?: () => void;
}

type EgyptCityId = 'cairo' | 'giza' | 'luxor' | 'alexandria' | 'aswan';

function EgyptLandmarkIllustration({
  cityId,
  compact = false,
}: {
  cityId: CityId;
  compact?: boolean;
}) {
  const id = (cityId as EgyptCityId) || 'cairo';

  if (id === 'cairo') {
    return (
      <svg
        viewBox="0 0 96 48"
        shapeRendering="crispEdges"
        className={`w-full ${compact ? 'h-12' : 'h-24'} block pixel-art`}
        aria-hidden="true"
      >
        <rect width="96" height="48" fill="#1A1438" />
        <rect y="22" width="96" height="16" fill="#5A2A3B" />
        <rect y="32" width="96" height="8" fill="#D97736" />
        {/* Warm Twilight Sun */}
        <rect x="68" y="10" width="12" height="12" fill="#FBBF24" />
        <rect x="70" y="12" width="8" height="8" fill="#FEF08A" />
        {/* Saladin Citadel & Twin Minarets */}
        <rect x="14" y="20" width="38" height="18" fill="#3B2340" />
        <rect x="14" y="17" width="4" height="3" fill="#3B2340" />
        <rect x="22" y="17" width="4" height="3" fill="#3B2340" />
        <rect x="30" y="17" width="4" height="3" fill="#3B2340" />
        <rect x="38" y="17" width="4" height="3" fill="#3B2340" />
        <rect x="46" y="17" width="4" height="3" fill="#3B2340" />
        {/* Central Dome */}
        <rect x="26" y="13" width="14" height="7" fill="#573B26" />
        <rect x="29" y="10" width="8" height="3" fill="#78350F" />
        <rect x="32" y="7" width="2" height="3" fill="#FACC15" />
        {/* Left & Right Minarets */}
        <rect x="18" y="6" width="4" height="14" fill="#78350F" />
        <rect x="19" y="3" width="2" height="3" fill="#FACC15" />
        <rect x="44" y="8" width="4" height="12" fill="#78350F" />
        <rect x="45" y="5" width="2" height="3" fill="#FACC15" />
        {/* Lantern Windows */}
        <rect x="20" y="25" width="3" height="4" fill="#FBBF24" />
        <rect x="31" y="24" width="4" height="5" fill="#FBBF24" />
        <rect x="42" y="25" width="3" height="4" fill="#FBBF24" />
        {/* Nile Water & Felucca Sail */}
        <rect y="38" width="96" height="10" fill="#0F2942" />
        <rect x="6" y="41" width="16" height="2" fill="#38BDF8" />
        <rect x="42" y="43" width="22" height="2" fill="#F59E0B" />
        <rect x="70" y="36" width="14" height="4" fill="#451A03" />
        <polygon points="75,35 75,21 85,35" fill="#FEF3C7" />
      </svg>
    );
  }

  if (id === 'giza') {
    return (
      <svg
        viewBox="0 0 96 48"
        shapeRendering="crispEdges"
        className={`w-full ${compact ? 'h-12' : 'h-24'} block pixel-art`}
        aria-hidden="true"
      >
        <rect width="96" height="48" fill="#241409" />
        <rect y="18" width="96" height="18" fill="#9A3412" />
        <rect y="28" width="96" height="10" fill="#EA580C" />
        {/* Desert Sun */}
        <rect x="12" y="8" width="10" height="10" fill="#FDE047" />
        {/* Great Pyramid of Khufu */}
        <polygon points="18,38 42,10 66,38" fill="#B45309" />
        <polygon points="42,10 66,38 44,38" fill="#D97706" />
        <rect x="40" y="10" width="4" height="3" fill="#FACC15" />
        {/* Khafre Pyramid */}
        <polygon points="52,38 72,15 92,38" fill="#92400E" />
        <polygon points="72,15 92,38 74,38" fill="#B45309" />
        {/* Great Sphinx Silhouette */}
        <rect x="8" y="31" width="22" height="7" fill="#78350F" />
        <rect x="6" y="34" width="6" height="4" fill="#92400E" />
        <rect x="22" y="23" width="8" height="9" fill="#92400E" />
        <rect x="21" y="22" width="10" height="3" fill="#FACC15" />
        {/* Golden Sands */}
        <rect y="38" width="96" height="10" fill="#CA8A04" />
        <rect x="10" y="42" width="28" height="2" fill="#FDE047" />
        <rect x="54" y="41" width="32" height="2" fill="#FACC15" />
      </svg>
    );
  }

  if (id === 'luxor') {
    return (
      <svg
        viewBox="0 0 96 48"
        shapeRendering="crispEdges"
        className={`w-full ${compact ? 'h-12' : 'h-24'} block pixel-art`}
        aria-hidden="true"
      >
        <rect width="96" height="48" fill="#1E0D26" />
        <rect y="18" width="96" height="20" fill="#6D1D4A" />
        <rect y="30" width="96" height="8" fill="#BE185D" />
        {/* Solar Obelisk Beam */}
        <rect x="46" y="0" width="4" height="12" fill="#FDE047" />
        {/* Twin Karnak Temple Pylons */}
        <polygon points="10,38 14,16 32,16 36,38" fill="#4A2533" />
        <polygon points="60,38 64,16 82,16 86,38" fill="#4A2533" />
        <rect x="14" y="16" width="18" height="3" fill="#F59E0B" />
        <rect x="64" y="16" width="18" height="3" fill="#F59E0B" />
        {/* Central Hypostyle Columns */}
        <rect x="38" y="24" width="4" height="14" fill="#78350F" />
        <rect x="54" y="24" width="4" height="14" fill="#78350F" />
        {/* Sacred Solar Obelisk */}
        <rect x="45" y="12" width="6" height="26" fill="#92400E" />
        <polygon points="45,12 48,7 51,12" fill="#FACC15" />
        <rect x="47" y="16" width="2" height="16" fill="#F59E0B" />
        {/* Pink Torchlight & Temple Stone Floor */}
        <rect x="22" y="28" width="3" height="10" fill="#EC4899" />
        <rect x="71" y="28" width="3" height="10" fill="#EC4899" />
        <rect y="38" width="96" height="10" fill="#3B182C" />
        <rect y="38" width="96" height="2" fill="#F59E0B" />
      </svg>
    );
  }

  if (id === 'aswan') {
    return (
      <svg
        viewBox="0 0 96 48"
        shapeRendering="crispEdges"
        className={`w-full ${compact ? 'h-12' : 'h-24'} block pixel-art`}
        aria-hidden="true"
      >
        <rect width="96" height="48" fill="#1E152A" />
        <rect y="18" width="96" height="20" fill="#573642" />
        <rect y="28" width="96" height="10" fill="#D97706" />
        {/* Desert Horizon Sun */}
        <rect x="74" y="8" width="11" height="11" fill="#FDE047" />
        {/* Philae Island Temple Pylons & Obelisk */}
        <polygon points="10,38 14,18 28,18 32,38" fill="#432818" />
        <rect x="14" y="18" width="14" height="3" fill="#FBBF24" />
        <rect x="38" y="12" width="5" height="26" fill="#9A3412" />
        <polygon points="38,12 40.5,7 43,12" fill="#FACC15" />
        {/* Nile Cataract Granite Boulders */}
        <rect x="48" y="32" width="16" height="8" fill="#78350F" />
        <rect x="52" y="29" width="8" height="3" fill="#9A3412" />
        {/* Nile Rapids & Felucca Sail */}
        <rect y="38" width="96" height="10" fill="#0C4A6E" />
        <rect x="8" y="41" width="18" height="2" fill="#7DD3FC" />
        <rect x="48" y="43" width="24" height="2" fill="#38BDF8" />
        <rect x="68" y="35" width="14" height="4" fill="#451A03" />
        <polygon points="73,34 73,19 84,34" fill="#FEF3C7" />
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
      <rect width="96" height="48" fill="#071E3D" />
      <rect y="20" width="96" height="16" fill="#0C356A" />
      <rect y="30" width="96" height="8" fill="#0EA5E9" />
      {/* Lighthouse Searchlight Beams */}
      <polygon points="50,10 96,4 96,16" fill="#A5F3FC" opacity="0.35" />
      <polygon points="44,10 0,6 0,15" fill="#A5F3FC" opacity="0.22" />
      {/* Harbor Library Colonnade */}
      <rect x="8" y="26" width="26" height="12" fill="#1E3A5F" />
      <rect x="11" y="29" width="3" height="9" fill="#E2E8F0" />
      <rect x="17" y="29" width="3" height="9" fill="#E2E8F0" />
      <rect x="23" y="29" width="3" height="9" fill="#E2E8F0" />
      <rect x="29" y="29" width="3" height="9" fill="#E2E8F0" />
      {/* Three-Tiered Pharos Lighthouse */}
      <rect x="38" y="22" width="18" height="16" fill="#CBD5E1" />
      <rect x="41" y="14" width="12" height="8" fill="#E2E8F0" />
      <rect x="44" y="8" width="6" height="6" fill="#F8FAFC" />
      <rect x="45" y="9" width="4" height="4" fill="#FACC15" />
      <rect x="46" y="4" width="2" height="4" fill="#FACC15" />
      {/* Mediterranean Harbor Waves */}
      <rect y="38" width="96" height="10" fill="#082F49" />
      <rect x="12" y="41" width="18" height="2" fill="#38BDF8" />
      <rect x="52" y="43" width="24" height="2" fill="#7DD3FC" />
    </svg>
  );
}

export function EgyptMap({ save, onBack, onStartGame, onSwitchToAnatolia, onSwitchToLevant, onSwitchToAndalus }: EgyptMapProps) {
  const egyptChapters = CITY_CHAPTERS.filter((c) => c.region === 'egypt');
  const [selectedId, setSelectedId] = useState<CityId>(egyptChapters[0]?.id ?? 'cairo');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('normal');

  const selectedCity = egyptChapters.find((c) => c.id === selectedId) || egyptChapters[0];
  const progress =
    difficulty === 'hard'
      ? save.hardChapters?.[selectedCity.id] ?? save.chapters[selectedCity.id]
      : save.chapters[selectedCity.id];
  const cityArtifact = ARTIFACT_DEFS.find((a) => a.cityId === selectedCity.id);
  const artifactFound = cityArtifact ? save.discoveredArtifacts.includes(cityArtifact.id) : false;
  const selectedOrder = Math.max(1, egyptChapters.findIndex((c) => c.id === selectedCity.id) + 1);
  const egyptCleared = egyptChapters.filter((c) => save.chapters[c.id].completed).length;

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
          Egypt Campaign Map
        </h1>

        <div className="flex items-center gap-2 text-sm font-mono-num text-amber-300 shrink-0">
          <Coins className="h-4 w-4" />
          <span>{save.coins}</span>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 lg:grid-cols-12 gap-6 p-6 items-start">
        {/* Interactive 16-bit Egypt Pixel Map & 4-City Grid */}
        <div className="lg:col-span-8 space-y-4">
          {/* Region Switcher & Progress */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {onSwitchToAnatolia || onSwitchToLevant || onSwitchToAndalus ? (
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
                <button
                  type="button"
                  aria-current="page"
                  className="px-4 py-2 text-xs sm:text-sm font-display font-bold bg-amber-500 text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Egypt (5)
                </button>
                {onSwitchToLevant && (
                  <button
                    type="button"
                    onClick={onSwitchToLevant}
                    className="px-4 py-2 text-xs sm:text-sm font-display font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Levant &amp; Jordan (5)
                  </button>
                )}
                {onSwitchToAndalus && (
                  <button
                    type="button"
                    onClick={onSwitchToAndalus}
                    className="px-4 py-2 text-xs sm:text-sm font-display font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Al-Andalus (4)
                  </button>
                )}
              </div>
            ) : (
              <div className="text-xs font-medium text-amber-300">
                Nile &amp; Desert Expedition · 5 Chapters
              </div>
            )}

            <div className="text-xs font-mono-num text-slate-400">
              Egypt Cleared: {egyptCleared}/{egyptChapters.length}
            </div>
          </div>

          {/* 16-bit Egypt Pixel Map Canvas */}
          <div className="pixel-panel relative aspect-video w-full overflow-hidden bg-gradient-to-br from-[#2B1F0A] via-[#1C140A] to-[#0B1829]">
            <img
              src={egyptMapImg}
              alt="16-bit pixel art campaign map of Egypt featuring Cairo, Giza, Luxor, Alexandria, and Aswan"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover pixel-art"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/25 pointer-events-none" />
            <div className="absolute inset-0 pixel-scanlines pointer-events-none" />

            {/* Subtle Dashed Expedition Route Connecting Cairo -> Giza -> Luxor -> Alexandria */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full pointer-events-none"
              aria-hidden="true"
            >
              <polyline
                points={egyptChapters.map((c) => `${c.mapPos.x},${c.mapPos.y}`).join(' ')}
                fill="none"
                stroke="#FACC15"
                strokeWidth="0.65"
                strokeDasharray="1.8 1.4"
                strokeOpacity="0.7"
              />
            </svg>

            {/* Square Pixel City Pins */}
            {egyptChapters.map((city, idx) => {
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

          {/* 5-City Visual Landmark Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {egyptChapters.map((city, idx) => {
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
                    <EgyptLandmarkIllustration cityId={city.id} compact />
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
            <EgyptLandmarkIllustration cityId={selectedCity.id} />
          </div>

          <div>
            <div className="text-xs font-medium text-amber-400">
              Egypt · Chapter {selectedOrder} · {selectedCity.turkishTitle}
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
