import { useState } from 'react';
import { ArrowLeft, Play, Trash2, Trophy, Video } from 'lucide-react';
import { CITY_MAP, COSTUMES, EXTRA_STAGES, WEAPON_DEFS } from '../game/data';
import { RunReplay, SaveData, ScreenState } from '../game/types';

interface ReplaysViewProps {
  save: SaveData;
  onBack: () => void;
  onWatchReplay: (replay: RunReplay) => void;
  onDeleteReplay: (replayId: string) => void;
  onNavigate: (screen: ScreenState) => void;
}

type ReplayFilter = 'all' | 'story' | 'arena' | 'extra';

export function ReplaysView({ save, onBack, onWatchReplay, onDeleteReplay }: ReplaysViewProps) {
  const [filter, setFilter] = useState<ReplayFilter>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const allReplays = Object.values(save.replays || {}).sort((a, b) => b.score - a.score);
  const filteredReplays = allReplays.filter((rep) => {
    if (filter === 'story') return rep.mode === 'story' || rep.mode === 'time_attack';
    if (filter === 'extra') return rep.mode === 'extra_stage';
    if (filter === 'arena') {
      return (
        rep.mode === 'survival' ||
        rep.mode === 'boss_rush' ||
        rep.mode === 'sub_boss_rush' ||
        rep.mode === 'combo_challenge' ||
        rep.mode === 'score_challenge'
      );
    }
    return true;
  });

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
          Best Performance Replays Gallery
        </h1>
        <div className="flex items-center gap-2 text-xs font-mono-num text-amber-300 shrink-0 whitespace-nowrap">
          <Video className="h-4 w-4 text-rose-400" />
          <span>{allReplays.length} Saved Run{allReplays.length === 1 ? '' : 's'}</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl space-y-6 p-6">
        <div className="pixel-panel flex flex-wrap items-center justify-between gap-4 bg-[#141C2B] p-4">
          <div className="flex items-center gap-3 text-xs sm:text-sm text-slate-300">
            <Trophy className="h-5 w-5 text-amber-400 shrink-0" />
            <span>
              Watch deterministic replays of your top runs at 1×, 2×, or 4× speed with full original loadout &amp; RNG.
            </span>
          </div>

          <div className="pixel-bar-track inline-flex flex-wrap items-center gap-1 bg-[#0B1019] p-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'story', label: 'Campaign' },
                { id: 'arena', label: 'Arena' },
                { id: 'extra', label: 'Extra Stages' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-display font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredReplays.length === 0 ? (
          <div className="pixel-panel flex flex-col items-center justify-center p-12 text-center bg-[#141C2B] space-y-3">
            <Video className="h-12 w-12 text-slate-600" />
            <h2 className="font-display text-lg font-bold text-white">
              {allReplays.length === 0 ? 'No Replays Recorded Yet' : 'No Replays in This Category'}
            </h2>
            <p className="text-xs text-slate-400 max-w-md">
              Complete any Story chapter, Time Attack, Extra Stage, or Arena mode run to automatically archive your highest-scoring sequence.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredReplays.map((rep) => {
              const cityName = CITY_MAP[rep.cityId]?.name ?? rep.cityId;
              const extraTitle =
                rep.mode === 'extra_stage' && rep.extraStageId
                  ? EXTRA_STAGES.find((s) => s.id === rep.extraStageId)?.title
                  : null;
              const displayTitle =
                rep.mode === 'boss_rush'
                  ? 'Four-Realm Champions Gauntlet'
                  : rep.mode === 'sub_boss_rush'
                  ? 'Lieutenant Gauntlet'
                  : extraTitle ?? cityName;
              const weaponName =
                WEAPON_DEFS.find((w) => w.id === rep.loadout?.equippedWeapon)?.name ?? 'Crescent Blade';
              const costumeName =
                COSTUMES.find((c) => c.id === rep.loadout?.costumeId)?.name ?? 'Anatolian Wanderer';
              const isConfirming = confirmDeleteId === rep.id;

              return (
                <div
                  key={rep.id}
                  className="pixel-panel flex flex-col justify-between bg-[#141C2B] p-5 space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono-num text-slate-400">
                      <span className="text-amber-300 font-semibold uppercase">
                        {rep.mode.replace(/_/g, ' ')}
                        {rep.mode === 'survival' && rep.survivalDifficulty
                          ? ` · ${rep.survivalDifficulty.toUpperCase()}`
                          : ''}
                        {rep.difficulty === 'hard' ? ' · HARD' : ''}
                      </span>
                      <span>{rep.dateStr}</span>
                    </div>

                    <h2 className="font-display text-xl font-bold text-white">{displayTitle}</h2>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      <span>{weaponName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{costumeName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{rep.chunks.length} chunks</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 text-xs font-mono-num">
                      <div className="border border-slate-800 bg-[#0B1019] p-2.5">
                        <div className="text-slate-400">Score</div>
                        <div className="text-base font-bold text-amber-400 mt-0.5">{rep.score}</div>
                      </div>
                      <div className="border border-slate-800 bg-[#0B1019] p-2.5">
                        <div className="text-slate-400">Duration</div>
                        <div className="text-base font-bold text-cyan-300 mt-0.5">{rep.elapsedSec.toFixed(1)}s</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onWatchReplay(rep)}
                      className="pixel-btn flex flex-1 items-center justify-center gap-2 border-amber-500 bg-amber-500 px-4 py-3 text-xs font-bold text-slate-950 hover:bg-amber-400 whitespace-nowrap cursor-pointer"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>Watch Replay ({rep.totalTicks} ticks)</span>
                    </button>

                    {!isConfirming ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(rep.id)}
                        aria-label={`Delete replay ${displayTitle}`}
                        className="pixel-btn flex h-[42px] w-[42px] items-center justify-center border-[#334155] bg-[#0E1420] text-slate-400 hover:border-rose-500 hover:text-rose-400 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          onDeleteReplay(rep.id);
                        }}
                        className="pixel-btn border-rose-500 bg-rose-700 px-3 py-3 text-xs font-bold text-white hover:bg-rose-600 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

