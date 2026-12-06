import { useEffect, useRef, useState } from 'react';
import { Feather, Flame, Shield, ShieldAlert, Skull } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface BossHealthBarProps {
  boss: HudSnapshot['boss'];
  hidden?: boolean;
}

export function BossHealthBar({ boss, hidden = false }: BossHealthBarProps) {
  const isVisible = Boolean(boss && boss.active && !hidden);

  // Retain the last active boss snapshot so the exit slide-up animation stays populated
  const [renderedBoss, setRenderedBoss] = useState<NonNullable<HudSnapshot['boss']> | null>(
    boss && boss.active ? boss : null
  );
  const [trailPct, setTrailPct] = useState(100);
  const [hitPulse, setHitPulse] = useState(false);

  const prevHpRef = useRef<number | null>(null);
  const prevNameRef = useRef<string | null>(null);
  const trailTimeoutRef = useRef<number | null>(null);
  const pulseTimeoutRef = useRef<number | null>(null);

  const bossActive = Boolean(boss && boss.active);
  const bossName = boss?.name ?? null;
  const bossTitle = boss?.title ?? null;
  const bossHp = boss?.hp ?? 0;
  const bossMaxHp = boss?.maxHp ?? 1;
  const bossPhase = boss?.phase ?? 1;
  const bossPhaseName = boss?.phaseName ?? '';
  const bossSubPhase = boss?.subPhase ?? 1;
  const bossShielded = Boolean(boss?.shielded);
  const bossShieldArmor = boss?.shieldArmor ?? 0;
  const bossMaxShieldArmor = boss?.maxShieldArmor ?? 0;
  const bossShieldLayers = boss?.shieldLayers ?? 0;
  const bossMaxShieldLayers = boss?.maxShieldLayers ?? 0;
  const bossVulnerable = Boolean(boss?.vulnerable);
  const bossDefeated = Boolean(boss?.defeated);
  const bossAbility = boss?.activeAbilityName ?? '';
  const bossWeakness = boss?.weakness ?? 'none';
  const bossShieldRegenPct = boss?.shieldRegenPct ?? -1;
  const bossIsFlying = Boolean(boss?.isFlyingBoss);
  const bossFlightState = boss?.flightState ?? 'grounded';
  const bossWingPoise = boss?.wingPoise ?? 0;
  const bossMaxWingPoise = boss?.maxWingPoise ?? 0;
  const bossDefending = Boolean(boss?.defending);
  const bossPhaseTransition = Boolean(boss?.phaseTransition);

  const latestBossRef = useRef(boss);
  latestBossRef.current = boss;

  useEffect(() => {
    const currentBoss = latestBossRef.current;
    if (!bossActive || !currentBoss || !bossName) return;

    setRenderedBoss((prev) => {
      if (
        prev &&
        prev.name === bossName &&
        prev.title === bossTitle &&
        prev.hp === bossHp &&
        prev.maxHp === bossMaxHp &&
        prev.phase === bossPhase &&
        (prev.phaseName ?? '') === bossPhaseName &&
        (prev.subPhase ?? 1) === bossSubPhase &&
        Boolean(prev.shielded) === bossShielded &&
        (prev.shieldArmor ?? 0) === bossShieldArmor &&
        (prev.maxShieldArmor ?? 0) === bossMaxShieldArmor &&
        (prev.shieldLayers ?? 0) === bossShieldLayers &&
        (prev.maxShieldLayers ?? 0) === bossMaxShieldLayers &&
        Boolean(prev.vulnerable) === bossVulnerable &&
        Boolean(prev.defeated) === bossDefeated &&
        (prev.activeAbilityName ?? '') === bossAbility &&
        (prev.weakness ?? 'none') === bossWeakness &&
        (prev.shieldRegenPct ?? -1) === bossShieldRegenPct &&
        Boolean(prev.isFlyingBoss) === bossIsFlying &&
        (prev.flightState ?? 'grounded') === bossFlightState &&
        (prev.wingPoise ?? 0) === bossWingPoise &&
        (prev.maxWingPoise ?? 0) === bossMaxWingPoise &&
        Boolean(prev.defending) === bossDefending &&
        Boolean(prev.phaseTransition) === bossPhaseTransition
      ) {
        return prev;
      }
      return currentBoss;
    });

    const nextPct = Math.max(0, Math.min(100, (bossHp / Math.max(1, bossMaxHp)) * 100));
    const isNewBoss = prevNameRef.current !== bossName;

    if (isNewBoss) {
      prevNameRef.current = bossName;
      prevHpRef.current = bossHp;
      setTrailPct(nextPct);
      setHitPulse(false);
      return;
    }

    if (prevHpRef.current !== null && bossHp < prevHpRef.current) {
      setHitPulse(true);
      if (pulseTimeoutRef.current !== null) window.clearTimeout(pulseTimeoutRef.current);
      pulseTimeoutRef.current = window.setTimeout(() => setHitPulse(false), 180);

      if (trailTimeoutRef.current !== null) window.clearTimeout(trailTimeoutRef.current);
      trailTimeoutRef.current = window.setTimeout(() => {
        setTrailPct(nextPct);
      }, 240);
    } else if (prevHpRef.current !== null && bossHp > prevHpRef.current) {
      setTrailPct(nextPct);
    }

    prevHpRef.current = bossHp;
  }, [
    bossActive,
    bossName,
    bossTitle,
    bossHp,
    bossMaxHp,
    bossPhase,
    bossPhaseName,
    bossSubPhase,
    bossShielded,
    bossShieldArmor,
    bossMaxShieldArmor,
    bossShieldLayers,
    bossMaxShieldLayers,
    bossVulnerable,
    bossDefeated,
    bossAbility,
    bossWeakness,
    bossShieldRegenPct,
    bossIsFlying,
    bossFlightState,
    bossWingPoise,
    bossMaxWingPoise,
    bossDefending,
    bossPhaseTransition,
  ]);

  useEffect(() => {
    if (!isVisible) {
      prevHpRef.current = null;
      prevNameRef.current = null;
    }
  }, [isVisible]);

  useEffect(() => {
    return () => {
      if (trailTimeoutRef.current !== null) window.clearTimeout(trailTimeoutRef.current);
      if (pulseTimeoutRef.current !== null) window.clearTimeout(pulseTimeoutRef.current);
    };
  }, []);

  const data = isVisible && boss ? boss : renderedBoss;
  const hpPct = data ? Math.max(0, Math.min(100, (data.hp / Math.max(1, data.maxHp)) * 100)) : 0;
  const isPhaseTwo = Boolean(data && data.phase === 2 && !data.defeated);
  const isPhaseThree = Boolean(data && data.phase === 3 && !data.defeated);
  const isPhaseFour = Boolean(data && data.phase >= 4 && !data.defeated);
  const isSubPhaseTwo = Boolean(data && data.isSubBoss && (data.subPhase ?? 1) >= 2 && !data.defeated);
  const maxShield = data?.maxShieldArmor ?? 0;
  const shieldVal = Math.max(0, data?.shieldArmor ?? 0);
  const shieldPct = maxShield > 0 ? Math.min(100, (shieldVal / maxShield) * 100) : 0;
  const maxWing = data?.maxWingPoise ?? 0;
  const wingVal = Math.max(0, data?.wingPoise ?? 0);
  const wingPct = maxWing > 0 ? Math.min(100, (wingVal / maxWing) * 100) : 0;
  const flightLabel =
    data?.flightState === 'diving'
      ? 'DIVING!'
      : data?.flightState === 'grounded' || data?.flightState === 'landing'
      ? data?.vulnerable
        ? 'CRASHED · PUNISH!'
        : 'GROUNDED · PUNISH!'
      : data?.flightState === 'takeoff'
      ? 'ASCENDING'
      : 'AIRBORNE';

  return (
    <div
      aria-hidden={!isVisible}
      className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center px-3 sm:px-6"
    >
      <div
        role="region"
        aria-label={data ? `${data.name} Health` : 'Boss Health'}
        className={`w-full max-w-md bg-[#0B1019]/95 px-3 py-2 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isVisible
            ? 'translate-y-[5.4rem] md:translate-y-3.5 opacity-100'
            : '-translate-y-[160%] opacity-0'
        } ${
          data?.defeated
            ? 'pixel-panel border-slate-500'
            : hitPulse || data?.vulnerable || data?.isSubBoss || isPhaseFour
            ? 'pixel-panel-amber'
            : 'pixel-panel-rose'
        }`}
      >
        {data && (
          <div className="space-y-1.5">
            {/* Boss Identity & Combat State Row */}
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                {data.defeated ? (
                  <Skull className="h-4 w-4 shrink-0 text-slate-400" />
                ) : isPhaseFour || isPhaseThree || isPhaseTwo || isSubPhaseTwo ? (
                  <Flame
                    className={`h-4 w-4 shrink-0 ${
                      isPhaseFour
                        ? 'text-cyan-300 animate-pulse'
                        : isPhaseThree
                        ? 'text-red-400 animate-pulse'
                        : 'text-amber-400'
                    }`}
                  />
                ) : (
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display text-xs sm:text-sm font-extrabold tracking-wide text-white truncate">
                      {data.name}
                    </span>
                    {data.isSubBoss ? (
                      <span
                        className={`font-mono-num text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                          isSubPhaseTwo ? 'text-red-300' : 'text-amber-300'
                        }`}
                      >
                        SUB-BOSS{isSubPhaseTwo ? ' · P2 SURGE' : ''}
                      </span>
                    ) : (
                      <span
                        className={`font-mono-num text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                          isPhaseFour
                            ? 'text-cyan-300'
                            : isPhaseThree
                            ? 'text-red-300'
                            : isPhaseTwo
                            ? 'text-amber-300'
                            : 'text-rose-300'
                        }`}
                      >
                        P{data.phase}
                        {data.phaseName
                          ? ` · ${data.phaseName.toUpperCase()}`
                          : isPhaseFour
                          ? ' · CLIMAX'
                          : isPhaseThree
                          ? ' · ENRAGED'
                          : ''}
                      </span>
                    )}
                    {!data.defeated && data.weakness && data.weakness !== 'none' && (
                      <span className="border border-cyan-500/40 bg-cyan-950/70 px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase tracking-wider text-cyan-300 shrink-0">
                        WEAK: {data.weakness === 'ranged' ? 'BLADE' : data.weakness.toUpperCase()}
                      </span>
                    )}
                    {!data.defeated && data.isFlyingBoss && (
                      <span
                        className={`inline-flex items-center gap-1 border px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase tracking-wider shrink-0 ${
                          data.flightState === 'diving'
                            ? 'border-red-400/60 bg-red-950/70 text-red-300 animate-pulse'
                            : data.flightState === 'grounded' || data.flightState === 'landing'
                            ? 'border-amber-400/60 bg-amber-950/70 text-amber-300'
                            : 'border-sky-400/50 bg-sky-950/70 text-sky-300'
                        }`}
                      >
                        <Feather className="h-2.5 w-2.5" />
                        {flightLabel}
                      </span>
                    )}
                  </div>
                  <div className="hidden sm:block text-[10px] text-slate-400 truncate leading-tight">
                    {data.activeAbilityName && !data.defeated ? `${data.title} · ${data.activeAbilityName}` : data.title}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-[11px] sm:text-xs font-mono-num">
                {data.defeated ? (
                  <span className="font-bold uppercase tracking-wider text-slate-400">Defeated</span>
                ) : data.phaseTransition ? (
                  <span className="font-bold uppercase tracking-wider text-amber-300 animate-pulse">Phase Shift</span>
                ) : data.vulnerable ? (
                  <span className="font-bold uppercase tracking-wider text-cyan-300">Vulnerable</span>
                ) : data.defending ? (
                  <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-amber-300">
                    <Shield className="h-3 w-3" />
                    Guarding
                  </span>
                ) : data.shielded ? (
                  <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-amber-400">
                    <Shield className="h-3 w-3" />
                    Shielded
                  </span>
                ) : null}
                <span className={hitPulse ? 'font-bold text-white' : 'text-rose-200 font-semibold'}>
                  {data.hp}/{data.maxHp}
                </span>
              </div>
            </div>

            {/* Segmented Pixel Health Gauge with Delayed Damage Trail & Threshold Markers */}
            <div className="pixel-bar-track relative h-3 sm:h-3.5 w-full overflow-hidden bg-slate-950">
              {/* Trailing Damage Ghost */}
              <div
                className="absolute inset-y-0 left-0 bg-amber-200/85 transition-all duration-200 ease-linear"
                style={{ width: `${Math.max(hpPct, trailPct)}%` }}
              />

              {/* Active HP Fill */}
              <div
                className={`absolute inset-y-0 left-0 transition-all duration-100 ease-linear ${
                  data.defeated
                    ? 'bg-slate-600'
                    : data.vulnerable
                    ? 'bg-amber-400'
                    : data.isSubBoss
                    ? isSubPhaseTwo
                      ? 'bg-orange-500'
                      : 'bg-amber-500'
                    : isPhaseFour
                    ? 'bg-cyan-400'
                    : isPhaseThree
                    ? 'bg-rose-500'
                    : isPhaseTwo
                    ? 'bg-orange-500'
                    : 'bg-red-600'
                }`}
                style={{ width: `${hpPct}%` }}
              />

              {/* 16-bit Pixel Highlight Strip */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-white/30" />

              {/* Phase 2 (65%), Phase 3 (30%) & Final Climax (15%) Threshold Notches */}
              {!data.isSubBoss && (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-[65%] w-[2px] -translate-x-1/2 bg-[#0B1019]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-[30%] w-[2px] -translate-x-1/2 bg-[#0B1019]"
                  />
                  {data.isFinalBoss && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-[15%] w-[2px] -translate-x-1/2 bg-cyan-300/90"
                    />
                  )}
                </>
              )}
            </div>

            {/* Wing Poise Gauge for Flying Bosses */}
            {!data.defeated && data.isFlyingBoss && maxWing > 0 && (
              <div className="flex items-center gap-2 pt-0.5">
                <span className="font-mono-num text-[9px] font-bold uppercase tracking-wider text-sky-300 shrink-0">
                  {data.flightState === 'grounded' || data.flightState === 'landing'
                    ? 'WINGS DOWN'
                    : `WING POISE ${wingVal}/${maxWing}`}
                </span>
                <div className="relative h-1.5 flex-1 overflow-hidden bg-slate-900 border border-slate-700/80">
                  <div
                    className={`absolute inset-y-0 left-0 transition-all duration-150 ${
                      data.flightState === 'grounded' || data.flightState === 'landing'
                        ? 'bg-amber-400'
                        : 'bg-sky-400'
                    }`}
                    style={{
                      width: `${
                        data.flightState === 'grounded' || data.flightState === 'landing' ? 0 : wingPct
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Tactical Shield Armor Gauge & Dynamic Re-Forge Indicator */}
            {!data.defeated && maxShield > 0 && (data.shielded || data.vulnerable || data.shieldRegenPct !== undefined) && (
              <div className="flex items-center gap-2 pt-0.5">
                <span className="font-mono-num text-[9px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                  {data.vulnerable
                    ? 'SHATTERED'
                    : data.shielded && shieldVal > 0
                    ? data.maxShieldLayers && data.maxShieldLayers > 1
                      ? `WARD ${data.shieldLayers ?? 0}/${data.maxShieldLayers} · ${Math.ceil(shieldVal)}/${maxShield}`
                      : `ARMOR ${Math.ceil(shieldVal)}/${maxShield}`
                    : 'RE-FORGING'}
                </span>
                <div className="relative h-1.5 flex-1 overflow-hidden bg-slate-900 border border-slate-700/80">
                  <div
                    className={`absolute inset-y-0 left-0 transition-all duration-150 ${
                      data.vulnerable
                        ? 'bg-cyan-300/40'
                        : data.shielded && shieldVal > 0
                        ? data.maxShieldLayers && data.maxShieldLayers > 1
                          ? 'bg-amber-400'
                          : 'bg-cyan-400'
                        : 'bg-amber-400/75'
                    }`}
                    style={{
                      width: `${
                        data.vulnerable
                          ? 0
                          : data.shielded && shieldVal > 0
                          ? shieldPct
                          : Math.round((data.shieldRegenPct ?? 0) * 100)
                      }%`,
                    }}
                  />
                  {data.maxShieldLayers && data.maxShieldLayers > 1 &&
                    Array.from({ length: data.maxShieldLayers - 1 }, (_, idx) => (
                      <div
                        key={idx}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 bg-[#0B1019]"
                        style={{ left: `${((idx + 1) / data.maxShieldLayers!) * 100}%` }}
                      />
                    ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
