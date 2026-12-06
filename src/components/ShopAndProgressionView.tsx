import { CSSProperties, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Coins,
  FlaskConical,
  Gem,
  Gift,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Ticket,
  Trophy,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  ARTIFACT_DEFS,
  CITY_MAP,
  COSTUMES,
  ELIXIR_DEFS,
  MOVE_DEFS,
  SHIELD_DEFS,
  UPGRADE_DEFS,
  WEAPON_DEFS,
} from '../game/data';
import { getOrCreatePlayerSpriteSheet } from '../game/spriteSheet';
import { computePlayerStats, RewardMachineOutcome } from '../game/storage';
import {
  CostumeDef,
  ElixirId,
  SaveData,
  ScreenState,
  ShieldId,
  WeaponId,
} from '../game/types';

function PixelCostumePreview({ costume }: { costume: CostumeDef }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sheet = getOrCreatePlayerSpriteSheet(costume);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(sheet.canvas, 0, 0, sheet.cellW, sheet.cellH, 0, 0, canvas.width, canvas.height);
  }, [costume]);

  return (
    <canvas
      ref={canvasRef}
      width={120}
      height={104}
      aria-hidden="true"
      className="h-24 w-28 pixel-art"
    />
  );
}

interface ShopAndProgressionViewProps {
  save: SaveData;
  activeTab: 'SHOP' | 'WEAPONS' | 'WARDROBE' | 'CODEX' | 'REWARD_MACHINE' | 'ACHIEVEMENTS';
  onTabChange: (tab: ScreenState) => void;
  onBack: () => void;
  onBuyUpgrade: (key: keyof SaveData['upgrades']) => void;
  onBuyMove: (key: keyof SaveData['moves']) => void;
  onBuyOrEquipWeapon: (weaponId: WeaponId) => void;
  onBuyOrEquipShield: (shieldId: ShieldId) => void;
  onBuyOrEquipElixir: (elixirId: ElixirId, equipOnly?: boolean) => void;
  onBuyOrEquipCostume: (costumeId: string) => void;
  onUnlockCostumeWithTicket: (costumeId: string) => void;
  onSpinRewardMachine: () => RewardMachineOutcome | null;
}

export function ShopAndProgressionView({
  save,
  activeTab,
  onTabChange,
  onBack,
  onBuyUpgrade,
  onBuyMove,
  onBuyOrEquipWeapon,
  onBuyOrEquipShield,
  onBuyOrEquipElixir,
  onBuyOrEquipCostume,
  onUnlockCostumeWithTicket,
  onSpinRewardMachine,
}: ShopAndProgressionViewProps) {
  const stats = computePlayerStats(save);
  const [spinning, setSpinning] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<RewardMachineOutcome | null>(null);
  const spinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) {
        window.clearTimeout(spinTimerRef.current);
      }
    };
  }, []);

  const handleSpinClick = () => {
    if (spinning || save.challengeTokens < 1) return;
    setSpinning(true);
    spinTimerRef.current = window.setTimeout(() => {
      spinTimerRef.current = null;
      const outcome = onSpinRewardMachine();
      setLastOutcome(outcome);
      setSpinning(false);
    }, 520);
  };

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-[#0B1019] text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#1E293B] px-6 py-4 bg-[#0F1522]">
        <button
          onClick={onBack}
          className="pixel-btn inline-flex items-center gap-2 border-[#334155] bg-[#162033] px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-[#1E2B45] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>

        {/* Segmented Tab Bar */}
        <div className="pixel-bar-track flex flex-wrap items-center gap-1 bg-[#0B1019] p-1">
          {(
            [
              { id: 'SHOP', label: 'Upgrades & Moves' },
              { id: 'WEAPONS', label: 'Arsenal & Elixirs' },
              { id: 'WARDROBE', label: 'Costumes' },
              { id: 'CODEX', label: `Codex (${save.discoveredArtifacts.length}/${ARTIFACT_DEFS.length})` },
              { id: 'REWARD_MACHINE', label: 'Reward Machine' },
              { id: 'ACHIEVEMENTS', label: 'Achievements' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 text-sm font-mono-num shrink-0">
          <span className="flex items-center gap-1.5 text-amber-300">
            <Coins className="h-4 w-4" />
            {save.coins}
          </span>
          <span className="flex items-center gap-1.5 text-rose-400">
            <Gem className="h-4 w-4" />
            {save.gems}
          </span>
          <span className="flex items-center gap-1.5 text-cyan-300">
            <Ticket className="h-4 w-4" />
            {save.challengeTokens}
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-8 p-6">
        {/* Live Computed Stats Bar */}
        <section className="pixel-panel grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#141C2B] p-4 text-center">
          <div>
            <div className="text-xs text-slate-400">Max Health</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-emerald-400">{stats.maxHp} HP</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Base Strike</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-amber-400">{stats.attackDmg} DMG</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Run Speed</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-cyan-300">{stats.moveSpeed}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Fury &amp; Relic Bonus</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-rose-400">
              {Math.round(stats.specialDmgMult * 100)}%
            </div>
          </div>
        </section>

        {activeTab === 'SHOP' && (
          <>
            {/* Attribute Upgrades */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-400" />
                <h2 className="font-display text-xl font-bold text-white">Hero Attribute Training</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {UPGRADE_DEFS.map((up) => {
                  const lvl = save.upgrades[up.key];
                  const isMax = lvl >= 5;
                  const cost = isMax ? 0 : up.costs[lvl];
                  const canAfford = !isMax && save.coins >= cost;
                  return (
                    <div
                      key={up.key}
                      className="pixel-panel flex flex-col justify-between bg-[#141C2B] p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-base font-bold text-white">{up.name}</h3>
                          <span className="font-mono-num text-xs text-amber-300">Rank {lvl}/5</span>
                        </div>
                        <p className="mt-1 text-sm text-slate-300">{up.subtitle}</p>
                        <div className="mt-1 text-xs text-slate-400">{up.perLevelText}</div>

                        {/* Pixel Rank Bars */}
                        <div className="mt-4 flex gap-1.5">
                          {[0, 1, 2, 3, 4].map((idx) => (
                            <div
                              key={idx}
                              className={`h-2.5 flex-1 border ${
                                idx < lvl
                                  ? 'border-amber-200 bg-amber-400'
                                  : 'border-[#1E293B] bg-slate-900'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="mt-5">
                        <button
                          disabled={isMax || !canAfford}
                          onClick={() => onBuyUpgrade(up.key)}
                          className={`pixel-btn flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold ${
                            isMax
                              ? 'border-emerald-500/40 bg-emerald-900/50 text-emerald-300 cursor-default'
                              : canAfford
                              ? 'border-amber-700 bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                              : 'border-[#334155] bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {isMax ? (
                            <>
                              <Check className="h-4 w-4" />
                              <span>Max Rank Reached</span>
                            </>
                          ) : (
                            <>
                              <Coins className="h-4 w-4" />
                              <span>Upgrade · {cost} Akçe</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Combat Moves */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Swords className="h-5 w-5 text-rose-400" />
                <h2 className="font-display text-xl font-bold text-white">Anatolian Combat Techniques</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {MOVE_DEFS.map((mv) => {
                  const unlocked = save.moves[mv.key];
                  const canAfford = save.coins >= mv.costCoins && save.gems >= mv.costGems;
                  return (
                    <div
                      key={mv.key}
                      className="pixel-panel flex flex-col justify-between bg-[#141C2B] p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-base font-bold text-white">{mv.name}</h3>
                          <span className="text-xs text-cyan-300">{mv.controlsHint}</span>
                        </div>
                        <p className="mt-2 text-sm text-slate-300 leading-relaxed">{mv.description}</p>
                      </div>

                      <div className="mt-5">
                        <button
                          disabled={unlocked || !canAfford}
                          onClick={() => onBuyMove(mv.key)}
                          className={`pixel-btn flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold ${
                            unlocked
                              ? 'border-emerald-500/40 bg-emerald-900/50 text-emerald-300 cursor-default'
                              : canAfford
                              ? 'border-[#991B1B] bg-[#DC2626] text-white hover:bg-[#EF4444] cursor-pointer'
                              : 'border-[#334155] bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {unlocked ? (
                            <>
                              <Check className="h-4 w-4" />
                              <span>Technique Learned</span>
                            </>
                          ) : (
                            <span>
                              Learn · {mv.costCoins} Akçe
                              {mv.costGems > 0 ? ` + ${mv.costGems} Yakut` : ''}
                            </span>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {activeTab === 'WEAPONS' && (
          <div className="space-y-8">
            {/* Regional Throwing Weapons */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Swords className="h-5 w-5 text-amber-400" />
                <h2 className="font-display text-xl font-bold text-white">Regional Throwing Weapons [E]</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {WEAPON_DEFS.map((w) => {
                  const unlocked = save.unlockedWeapons.includes(w.id);
                  const equipped = save.equippedWeapon === w.id;
                  const canAfford = save.coins >= w.costCoins && save.gems >= w.costGems;
                  return (
                    <div
                      key={w.id}
                      className={`flex flex-col justify-between p-5 ${
                        equipped ? 'pixel-panel-amber bg-[#182336]' : 'pixel-panel bg-[#141C2B]'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-amber-300">{w.regionLabel}</span>
                          <span
                            className="border px-2 py-0.5 font-display text-[10px] font-bold"
                            style={{ borderColor: w.color, color: w.color }}
                          >
                            {w.behaviorTag}
                          </span>
                        </div>
                        <h3 className="font-display text-base font-bold text-white">{w.name}</h3>
                        <p className="text-xs text-slate-300 leading-relaxed">{w.description}</p>
                        <div className="grid grid-cols-3 gap-2 pt-2 text-center font-mono-num text-[11px] text-slate-300">
                          <div className="border border-slate-800 bg-[#0B1019] py-1">
                            DMG {Math.round(w.damageMult * 100)}%
                          </div>
                          <div className="border border-slate-800 bg-[#0B1019] py-1">
                            Pierce {w.pierce}
                          </div>
                          <div className="border border-slate-800 bg-[#0B1019] py-1">
                            Count {w.count}x
                          </div>
                        </div>
                      </div>

                      <div className="mt-4">
                        <button
                          disabled={!unlocked && !canAfford}
                          onClick={() => onBuyOrEquipWeapon(w.id)}
                          className={`pixel-btn flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold ${
                            equipped
                              ? 'border-emerald-400 bg-emerald-600 text-white cursor-default'
                              : unlocked
                              ? 'border-[#334155] bg-slate-700 text-white hover:bg-slate-600 cursor-pointer'
                              : canAfford
                              ? 'border-amber-700 bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                              : 'border-[#334155] bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <Check className="h-4 w-4" />
                              <span>Equipped</span>
                            </>
                          ) : unlocked ? (
                            <span>Equip Weapon</span>
                          ) : (
                            <span>
                              Unlock · {w.costCoins} Akçe{w.costGems > 0 ? ` + ${w.costGems} Yakut` : ''}
                            </span>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Defensive Shields */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-cyan-400" />
                <h2 className="font-display text-xl font-bold text-white">Defensive Shields &amp; Parry Aegis</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {SHIELD_DEFS.map((sh) => {
                  const unlocked = save.unlockedShields.includes(sh.id);
                  const equipped = save.equippedShield === sh.id;
                  const canAfford = save.coins >= sh.costCoins && save.gems >= sh.costGems;
                  return (
                    <div
                      key={sh.id}
                      className={`flex flex-col justify-between p-4 ${
                        equipped ? 'pixel-panel-amber bg-[#182336]' : 'pixel-panel bg-[#141C2B]'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="text-[11px] font-semibold text-cyan-300">{sh.regionLabel}</div>
                        <h3 className="font-display text-sm font-bold text-white">{sh.name}</h3>
                        <p className="text-xs text-slate-300 leading-relaxed">{sh.description}</p>
                        <div className="flex justify-between text-[11px] font-mono-num text-amber-300 pt-1">
                          <span>Guard {Math.round(sh.damageReduction * 100)}%</span>
                          <span>Parry {sh.parryReflectDmg} DMG</span>
                        </div>
                      </div>

                      <div className="mt-4">
                        <button
                          disabled={!unlocked && !canAfford}
                          onClick={() => onBuyOrEquipShield(sh.id)}
                          className={`pixel-btn flex w-full items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold ${
                            equipped
                              ? 'border-emerald-400 bg-emerald-600 text-white cursor-default'
                              : unlocked
                              ? 'border-[#334155] bg-slate-700 text-white hover:bg-slate-600 cursor-pointer'
                              : canAfford
                              ? 'border-amber-700 bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                              : 'border-[#334155] bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {equipped ? 'Equipped' : unlocked ? 'Equip Shield' : `Unlock · ${sh.costCoins} Akçe${sh.costGems > 0 ? ` + ${sh.costGems}G` : ''}`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Combat Elixirs */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-5 w-5 text-emerald-400" />
                <h2 className="font-display text-xl font-bold text-white">Combat Elixirs [Key H]</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {ELIXIR_DEFS.map((el) => {
                  const stock = save.elixirStock?.[el.id] ?? 0;
                  const equipped = save.equippedElixir === el.id;
                  const canAfford = save.coins >= el.costCoins;
                  return (
                    <div
                      key={el.id}
                      className={`flex flex-col justify-between p-5 ${
                        equipped ? 'pixel-panel-amber bg-[#182336]' : 'pixel-panel bg-[#141C2B]'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-mono-num">
                          <span style={{ color: el.color }} className="font-bold">
                            {el.effectLabel}
                          </span>
                          <span className="text-slate-300">Owned: {stock}x</span>
                        </div>
                        <h3 className="font-display text-base font-bold text-white">{el.name}</h3>
                        <p className="text-xs text-slate-300 leading-relaxed">{el.description}</p>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <button
                          disabled={!canAfford}
                          onClick={() => onBuyOrEquipElixir(el.id, false)}
                          className={`pixel-btn px-3 py-2 text-xs font-bold ${
                            canAfford
                              ? 'border-amber-700 bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                              : 'border-[#334155] bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          Buy +1 · {el.costCoins} Akçe
                        </button>
                        <button
                          onClick={() => onBuyOrEquipElixir(el.id, true)}
                          className={`pixel-btn px-3 py-2 text-xs font-bold ${
                            equipped
                              ? 'border-emerald-400 bg-emerald-600 text-white cursor-default'
                              : 'border-[#334155] bg-slate-700 text-white hover:bg-slate-600 cursor-pointer'
                          }`}
                        >
                          {equipped ? 'Active Pouch' : 'Equip Pouch'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'WARDROBE' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-cyan-400" />
                <h2 className="font-display text-xl font-bold text-white">Aras Costume Wardrobe</h2>
              </div>
              {save.costumeTickets > 0 && (
                <div className="border border-pink-400/50 bg-pink-950/40 px-3 py-1.5 text-xs font-bold text-pink-200 flex items-center gap-1.5">
                  <Ticket className="h-4 w-4 text-pink-400" />
                  <span>{save.costumeTickets} Costume Ticket(s) Available — Redeem on any locked costume!</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {COSTUMES.map((c) => {
                const isUnlocked = save.unlockedCostumes.includes(c.id);
                const isEquipped = save.equippedCostume === c.id;
                const canAfford = save.coins >= c.costCoins && save.gems >= c.costGems;
                return (
                  <div
                    key={c.id}
                    className={`flex flex-col justify-between p-5 ${
                      isEquipped
                        ? 'pixel-panel-amber bg-[#182336]'
                        : 'pixel-panel bg-[#141C2B]'
                    }`}
                  >
                    <div>
                      <div className="pixel-bar-track mb-4 flex items-center justify-center bg-[#0B1019] py-3">
                        <PixelCostumePreview costume={c} />
                      </div>

                      <div className="text-xs font-medium text-amber-300">{c.bonusLabel}</div>
                      <h3 className="mt-1 font-display text-lg font-bold text-white">{c.name}</h3>
                      <div className="text-xs text-slate-400">{c.subtitle}</div>
                      <p className="mt-2 text-sm text-slate-300 leading-relaxed">{c.description}</p>
                    </div>

                    <div className="mt-5 space-y-2">
                      <button
                        disabled={!isUnlocked && !canAfford}
                        onClick={() => onBuyOrEquipCostume(c.id)}
                        className={`pixel-btn flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold ${
                          isEquipped
                            ? 'border-emerald-400 bg-emerald-600 text-white cursor-default'
                            : isUnlocked
                            ? 'border-[#334155] bg-slate-700 text-white hover:bg-slate-600 cursor-pointer'
                            : canAfford
                            ? 'border-amber-700 bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                            : 'border-[#334155] bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {isEquipped ? (
                          <>
                            <Check className="h-4 w-4" />
                            <span>Equipped</span>
                          </>
                        ) : isUnlocked ? (
                          <span>Equip Costume</span>
                        ) : (
                          <>
                            <Lock className="h-4 w-4" />
                            <span>
                              Unlock · {c.costCoins} Akçe
                              {c.costGems > 0 ? ` + ${c.costGems} Yakut` : ''}
                            </span>
                          </>
                        )}
                      </button>

                      {!isUnlocked && save.costumeTickets > 0 && (
                        <button
                          onClick={() => onUnlockCostumeWithTicket(c.id)}
                          className="pixel-btn flex w-full items-center justify-center gap-1.5 border-pink-400 bg-pink-700 px-3 py-2 text-xs font-bold text-white hover:bg-pink-600 cursor-pointer"
                        >
                          <Ticket className="h-3.5 w-3.5" />
                          <span>Redeem 1 Costume Ticket</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {activeTab === 'CODEX' && (
          <section className="space-y-6">
            <div className="pixel-panel flex flex-wrap items-center justify-between gap-4 bg-[#141C2B] p-5">
              <div className="flex items-center gap-3">
                <BookOpen className="h-6 w-6 text-amber-400" />
                <div>
                  <h2 className="font-display text-xl font-bold text-white">Four-Realm Artifact Codex</h2>
                  <div className="text-xs text-slate-300">
                    Shatter cracked chamber walls inside Story Chapters or spin the Reward Machine to uncover ancient relics.
                  </div>
                </div>
              </div>
              <div className="text-right font-mono-num">
                <div className="text-sm font-bold text-amber-300">
                  {save.discoveredArtifacts.length} / {ARTIFACT_DEFS.length} Discovered
                </div>
                <div className="text-xs text-emerald-400">
                  Prestige Bonus: +{save.discoveredArtifacts.length * 2}% ATK &amp; Fury
                </div>
              </div>
            </div>

            {(['anatolia', 'egypt', 'levant', 'andalus'] as const).map((region, regionIdx) => {
              const items = ARTIFACT_DEFS.filter((a) => a.region === region);
              return (
                <div key={region} className="space-y-3">
                  <h3 className="font-display text-base font-bold uppercase tracking-wider text-amber-300">
                    {region === 'anatolia'
                      ? 'Anatolia Relics (8)'
                      : region === 'egypt'
                      ? 'Egypt Relics (5)'
                      : region === 'levant'
                      ? 'Levant & Jordan Relics (5)'
                      : 'Al-Andalus Relics (4)'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {items.map((art, itemIdx) => {
                      const found = save.discoveredArtifacts.includes(art.id);
                      const cityName = CITY_MAP[art.cityId]?.name ?? art.cityId;
                      const delayMs = Math.min((regionIdx * 4 + itemIdx) * 42, 420);
                      return (
                        <div
                          key={art.id}
                          style={
                            {
                              '--codex-delay': `${delayMs}ms`,
                              '--artifact-border': found ? art.color : '#2A3954',
                              '--artifact-glow': found ? `${art.color}66` : 'transparent',
                            } as CSSProperties
                          }
                          className={`codex-card-enter p-4 space-y-2 ${
                            found
                              ? 'pixel-panel-amber codex-artifact-glow bg-[#172235]'
                              : 'pixel-panel bg-[#101622] opacity-80'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className="flex h-9 w-9 items-center justify-center border text-lg font-bold transition-transform duration-200"
                              style={{
                                borderColor: found ? art.color : '#334155',
                                color: found ? art.color : '#475569',
                                backgroundColor: '#0B1019',
                                boxShadow: found ? `0 0 12px ${art.color}55` : undefined,
                              }}
                            >
                              {found ? art.glyph : '?'}
                            </span>
                            <span className="text-[11px] font-mono-num text-slate-400">{cityName}</span>
                          </div>
                          <div className="font-display text-sm font-bold text-white">
                            {found ? art.name : 'Undiscovered Relic'}
                          </div>
                          <div className="text-[11px] text-amber-300/90">
                            {found ? art.era : `Hidden behind secret wall in ${cityName}`}
                          </div>
                          <p className="text-xs text-slate-300 leading-snug">
                            {found ? art.description : 'Strike cracked glowing masonry walls during Story Mode.'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {activeTab === 'REWARD_MACHINE' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="pixel-panel-amber lg:col-span-7 bg-[#141C2B] p-6 space-y-6 text-center">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
                  <Gift className="h-4 w-4" />
                  <span>Grand Bazaar Capsule Machine</span>
                </div>
                <h2 className="font-display text-2xl font-extrabold text-white">
                  Challenge Token Reward Machine
                </h2>
                <p className="text-xs text-slate-300">
                  100% Earned Through Gameplay · Spend Challenge Tokens from 3-Star Clears, Daily Quests, Extra Stages &amp; Survival!
                </p>
              </div>

              {/* Pixel Capsule Drum */}
              <div className="mx-auto max-w-sm border-4 border-amber-500/80 bg-[#0B1019] p-6 space-y-4">
                <div
                  className={`mx-auto flex h-24 w-24 items-center justify-center border-4 border-amber-300 bg-[#172235] transition-transform duration-300 ${
                    spinning ? 'scale-110 animate-pulse' : ''
                  }`}
                >
                  <Gift className="h-12 w-12 text-amber-400" />
                </div>

                {lastOutcome ? (
                  <div className="border border-slate-700 bg-[#141C2B] p-3 space-y-1">
                    <div className="text-[11px] uppercase tracking-wider text-slate-400">Latest Prize</div>
                    <div className="font-display text-lg font-extrabold" style={{ color: lastOutcome.color }}>
                      {lastOutcome.label}
                    </div>
                    <div className="text-xs text-slate-300">{lastOutcome.detail}</div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400">
                    Insert 1 Challenge Token to draw a random Bazaar reward!
                  </div>
                )}

                <button
                  disabled={spinning || save.challengeTokens < 1}
                  onClick={handleSpinClick}
                  className={`pixel-btn flex w-full items-center justify-center gap-2 px-5 py-3.5 text-sm font-bold ${
                    spinning
                      ? 'border-amber-400 bg-amber-600 text-white cursor-wait'
                      : save.challengeTokens >= 1
                      ? 'border-amber-300 bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                      : 'border-[#334155] bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Ticket className="h-4 w-4" />
                  <span>
                    {spinning
                      ? 'Drawing Capsule...'
                      : save.challengeTokens >= 1
                      ? `Spin Machine (1 Token · ${save.challengeTokens} Left)`
                      : 'No Tokens Left — Play Modes or Daily Quests'}
                  </span>
                </button>
              </div>
            </div>

            <div className="pixel-panel lg:col-span-5 bg-[#141C2B] p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-white">Capsule Prize Pool</h3>
              <ul className="space-y-2.5 text-xs text-slate-300">
                <li className="border border-slate-800 bg-[#0B1019] p-3 flex justify-between">
                  <span className="font-bold text-amber-300">Undiscovered Relic Artifact</span>
                  <span className="font-mono-num text-slate-400">22%</span>
                </li>
                <li className="border border-slate-800 bg-[#0B1019] p-3 flex justify-between">
                  <span className="font-bold text-pink-300">Costume Ticket (Any Outfit)</span>
                  <span className="font-mono-num text-slate-400">18%</span>
                </li>
                <li className="border border-slate-800 bg-[#0B1019] p-3 flex justify-between">
                  <span className="font-bold text-emerald-300">2x Combat Elixirs Pack</span>
                  <span className="font-mono-num text-slate-400">22%</span>
                </li>
                <li className="border border-slate-800 bg-[#0B1019] p-3 flex justify-between">
                  <span className="font-bold text-rose-400">+2 Yakut Gems</span>
                  <span className="font-mono-num text-slate-400">18%</span>
                </li>
                <li className="border border-slate-800 bg-[#0B1019] p-3 flex justify-between">
                  <span className="font-bold text-amber-400">220–360 Akçe Jackpot</span>
                  <span className="font-mono-num text-slate-400">20%</span>
                </li>
              </ul>
              <div className="text-[11px] text-slate-400 pt-1">
                Total Spins Completed: <span className="font-mono-num text-white">{save.rewardSpins ?? 0}</span>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'ACHIEVEMENTS' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-amber-400" />
                <h2 className="font-display text-xl font-bold text-white">Anatolian Honors &amp; Achievements</h2>
              </div>
              <span className="font-mono-num text-sm text-slate-300">
                {save.achievements.length} / {ACHIEVEMENTS.length} Unlocked
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = save.achievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`flex items-center justify-between gap-4 p-4 ${
                      unlocked
                        ? 'pixel-panel-amber bg-[#172235]'
                        : 'pixel-panel bg-[#121926] opacity-80'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-base font-bold text-white">{ach.title}</span>
                        {unlocked && <Check className="h-4 w-4 text-emerald-400" />}
                      </div>
                      <p className="text-xs text-slate-300">{ach.description}</p>
                    </div>

                    <div className="text-right font-mono-num text-xs shrink-0">
                      <div className="text-amber-300">+{ach.rewardCoins} Akçe</div>
                      <div className="text-rose-400">+{ach.rewardGems} Yakut</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
