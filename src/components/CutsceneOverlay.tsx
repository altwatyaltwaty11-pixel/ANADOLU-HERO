import { useEffect, useState } from 'react';
import { ChevronRight, FastForward } from 'lucide-react';
import { sound } from '../game/audio';
import { CutsceneLine } from '../game/types';

interface CutsceneOverlayProps {
  lines: CutsceneLine[];
  index: number;
  onAdvance: () => void;
  onSkip: () => void;
}

function getPortraitPalette(key: string): {
  bg: string;
  armor: string;
  helm: string;
  accent: string;
  skin: string;
  visor: string;
} {
  switch (key) {
    case 'aras':
      return { bg: '#0F172A', armor: '#991B1B', helm: '#DC2626', accent: '#38BDF8', skin: '#E6B89C', visor: '#FACC15' };
    case 'enforcer':
    case 'korsan_demir':
      return { bg: '#1C1917', armor: '#9A3412', helm: '#1E293B', accent: '#F59E0B', skin: '#D9A077', visor: '#FEF08A' };
    case 'sentinel':
    case 'tas_golem':
      return { bg: '#1E1B4B', armor: '#581C87', helm: '#6D28D9', accent: '#EC4899', skin: '#A855F7', visor: '#F5D0FE' };
    case 'harpooner':
    case 'amiral_tayfun':
      return { bg: '#082F49', armor: '#0E7490', helm: '#0F172A', accent: '#38BDF8', skin: '#D9A077', visor: '#BAE6FD' };
    case 'fang':
    case 'bozkurt_komutan':
      return { bg: '#052E16', armor: '#14532D', helm: '#166534', accent: '#4ADE80', skin: '#D9A077', visor: '#BBF7D0' };
    case 'vanguard':
    case 'general_demirci':
      return { bg: '#2A0B0E', armor: '#7F1D1D', helm: '#991B1B', accent: '#EF4444', skin: '#D9A077', visor: '#FACC15' };
    case 'corsair':
    case 'kaptan_barbaros':
      return { bg: '#0C4A6E', armor: '#0369A1', helm: '#1E293B', accent: '#0EA5E9', skin: '#D9A077', visor: '#E0F2FE' };
    case 'colossus':
    case 'kale_sahmar':
      return { bg: '#291B07', armor: '#92400E', helm: '#CA8A04', accent: '#FACC15', skin: '#B45309', visor: '#FEF08A' };
    case 'frostguard':
    case 'buzul_pasa':
      return { bg: '#082F49', armor: '#1D4ED8', helm: '#38BDF8', accent: '#BAE6FD', skin: '#BAE6FD', visor: '#FFFFFF' };
    case 'mamluk':
    case 'malik_al_qahira':
      return { bg: '#2C1808', armor: '#B45309', helm: '#D97706', accent: '#FACC15', skin: '#C68B59', visor: '#FEF08A' };
    case 'stalker':
    case 'sphinx_khafra':
      return { bg: '#2B1F0A', armor: '#A16207', helm: '#EAB308', accent: '#F59E0B', skin: '#92400E', visor: '#FEF08A' };
    case 'anubis':
    case 'priest_imhotep':
      return { bg: '#160D29', armor: '#312E81', helm: '#1E1B4B', accent: '#FACC15', skin: '#1E293B', visor: '#38BDF8' };
    case 'pharos':
    case 'admiral_iskandar':
      return { bg: '#072A40', armor: '#0284C7', helm: '#F8FAFC', accent: '#FACC15', skin: '#D9A077', visor: '#7DD3FC' };
    case 'granite_warden':
    case 'guardian_taharqa':
      return { bg: '#261409', armor: '#7C2D12', helm: '#EA580C', accent: '#FACC15', skin: '#B45309', visor: '#38BDF8' };
    case 'ghassan':
    case 'emir_sayf':
      return { bg: '#0A2218', armor: '#065F46', helm: '#10B981', accent: '#FACC15', skin: '#D9A077', visor: '#A7F3D0' };
    case 'rampart_warden':
    case 'guardian_quds':
      return { bg: '#1F1707', armor: '#92400E', helm: '#F59E0B', accent: '#FEF08A', skin: '#D9A077', visor: '#FFFFFF' };
    case 'cedar_ranger':
    case 'admiral_hiram':
      return { bg: '#07221B', armor: '#0F766E', helm: '#15803D', accent: '#A7F3D0', skin: '#D9A077', visor: '#4ADE80' };
    case 'rival_zayd':
      return { bg: '#240914', armor: '#881337', helm: '#1E293B', accent: '#F43F5E', skin: '#D9A077', visor: '#FACC15' };
    case 'siq_sentinel':
    case 'malik_petra':
      return { bg: '#260814', armor: '#881337', helm: '#FB7185', accent: '#2DD4BF', skin: '#C2415E', visor: '#99F6E4' };
    case 'sanctum_vanguard':
    case 'commander_zayd':
      return { bg: '#1A060E', armor: '#7F1D1D', helm: '#1E293B', accent: '#DC2626', skin: '#D9A077', visor: '#FACC15' };
    case 'archway_lancer':
    case 'al_mansur_cordoba':
      return { bg: '#220916', armor: '#9F1239', helm: '#E11D48', accent: '#FACC15', skin: '#D9A077', visor: '#FEF08A' };
    case 'gilded_corsair':
    case 'admiral_yazid':
      return { bg: '#092236', armor: '#0369A1', helm: '#1E293B', accent: '#FACC15', skin: '#D9A077', visor: '#BAE6FD' };
    case 'tagus_warden':
    case 'blacksmith_qasim':
      return { bg: '#261108', armor: '#7C2D12', helm: '#EA580C', accent: '#FB923C', skin: '#C68B59', visor: '#FEF08A' };
    case 'alhambra_guard':
    case 'sultan_nasr':
      return { bg: '#240712', armor: '#881337', helm: '#BE123C', accent: '#FACC15', skin: '#D9A077', visor: '#FDE047' };
    default:
      return { bg: '#111827', armor: '#334155', helm: '#475569', accent: '#F59E0B', skin: '#D9A077', visor: '#FFFFFF' };
  }
}

function PixelPortrait({ portraitKey, speaker }: { portraitKey: string; speaker: 'aras' | 'boss' }) {
  const pal = getPortraitPalette(portraitKey);
  const isMasked =
    portraitKey === 'tas_golem' ||
    portraitKey === 'sentinel' ||
    portraitKey === 'kale_sahmar' ||
    portraitKey === 'colossus' ||
    portraitKey === 'buzul_pasa' ||
    portraitKey === 'frostguard' ||
    portraitKey === 'sphinx_khafra' ||
    portraitKey === 'anubis' ||
    portraitKey === 'granite_warden' ||
    portraitKey === 'rival_zayd' ||
    portraitKey === 'siq_sentinel' ||
    portraitKey === 'malik_petra' ||
    portraitKey === 'sanctum_vanguard' ||
    portraitKey === 'commander_zayd' ||
    portraitKey === 'archway_lancer' ||
    portraitKey === 'al_mansur_cordoba' ||
    portraitKey === 'tagus_warden' ||
    portraitKey === 'blacksmith_qasim' ||
    portraitKey === 'alhambra_guard' ||
    portraitKey === 'sultan_nasr';
  const hasNemes =
    portraitKey === 'sphinx_khafra' ||
    portraitKey === 'priest_imhotep' ||
    portraitKey === 'guardian_taharqa';
  const hasJackalEars = portraitKey === 'anubis';

  return (
    <div
      className={`pixel-panel relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden ${
        speaker === 'aras' ? 'border-cyan-400' : 'border-amber-400'
      }`}
      style={{ backgroundColor: pal.bg }}
    >
      <svg
        viewBox="0 0 16 16"
        className="h-full w-full"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        {/* Shoulders / Armor */}
        <rect x="2" y="11" width="12" height="5" fill={pal.armor} />
        <rect x="2" y="11" width="3" height="2" fill={pal.accent} />
        <rect x="11" y="11" width="3" height="2" fill={pal.accent} />
        {speaker === 'aras' && <rect x="5" y="11" width="6" height="3" fill="#DC2626" />}

        {/* Optional Nemes Headdress Flaps */}
        {hasNemes && (
          <>
            <rect x="2" y="3" width="2" height="8" fill={pal.helm} />
            <rect x="12" y="3" width="2" height="8" fill={pal.helm} />
            <rect x="2" y="5" width="2" height="1" fill={pal.accent} />
            <rect x="12" y="5" width="2" height="1" fill={pal.accent} />
            <rect x="2" y="8" width="2" height="1" fill={pal.accent} />
            <rect x="12" y="8" width="2" height="1" fill={pal.accent} />
          </>
        )}

        {/* Optional Jackal Ears */}
        {hasJackalEars && (
          <>
            <rect x="4" y="0" width="2" height="3" fill={pal.helm} />
            <rect x="10" y="0" width="2" height="3" fill={pal.helm} />
            <rect x="5" y="1" width="1" height="1" fill={pal.accent} />
            <rect x="10" y="1" width="1" height="1" fill={pal.accent} />
          </>
        )}

        {/* Commander Zaid Flowing Dark-Red Cape Collar & Twin Gold Horns */}
        {(portraitKey === 'commander_zayd' || portraitKey === 'rival_zayd') && (
          <>
            <rect x="1" y="9" width="2" height="7" fill="#450A0A" />
            <rect x="13" y="9" width="2" height="7" fill="#450A0A" />
            <rect x="2" y="1" width="2" height="3" fill="#FACC15" />
            <rect x="12" y="1" width="2" height="3" fill="#FACC15" />
          </>
        )}

        {/* Sultan Nasr Royal Crimson Cape Collar & Three-Peaked Golden Crown */}
        {(portraitKey === 'sultan_nasr' || portraitKey === 'alhambra_guard') && (
          <>
            <rect x="1" y="8" width="2" height="8" fill="#7F1D1D" />
            <rect x="13" y="8" width="2" height="8" fill="#7F1D1D" />
            <rect x="2" y="10" width="12" height="2" fill="#CA8A04" />
            <rect x="3" y="0" width="2" height="2" fill="#FACC15" />
            <rect x="7" y="0" width="2" height="2" fill="#FEF08A" />
            <rect x="11" y="0" width="2" height="2" fill="#FACC15" />
            <rect x="7" y="1" width="2" height="1" fill="#EF4444" />
          </>
        )}

        {/* Head / Helmet */}
        <rect x="4" y="4" width="8" height="7" fill={pal.skin} />
        <rect x="3" y="2" width="10" height="3" fill={pal.helm} />
        <rect x="5" y="1" width="6" height="1" fill={pal.accent} />

        {/* Scarf / Jaw Guard */}
        {speaker === 'aras' ? (
          <rect x="4" y="9" width="8" height="3" fill="#DC2626" />
        ) : isMasked ? (
          <rect x="4" y="8" width="8" height="3" fill={pal.armor} />
        ) : (
          <rect x="5" y="9" width="6" height="2" fill={pal.helm} />
        )}

        {/* Fierce Eyes */}
        <rect x="5" y="6" width="2" height="2" fill="#090D16" />
        <rect x="9" y="6" width="2" height="2" fill="#090D16" />
        <rect x="6" y="6" width="1" height="1" fill={pal.visor} />
        <rect x="10" y="6" width="1" height="1" fill={pal.visor} />
      </svg>
    </div>
  );
}

export function CutsceneOverlay({ lines, index, onAdvance, onSkip }: CutsceneOverlayProps) {
  const line = lines[index];
  const [charCount, setCharCount] = useState(0);

  const lineText = line?.text ?? '';
  const lineSpeaker = line?.speaker ?? 'aras';

  useEffect(() => {
    setCharCount(0);
  }, [index, lineText]);

  useEffect(() => {
    if (!lineText || charCount >= lineText.length) return;
    const id = window.setTimeout(() => {
      const next = charCount + 2;
      setCharCount(next);
      if (next % 6 === 0) {
        sound.dialogueBlip(lineSpeaker === 'boss');
      }
    }, 22);
    return () => window.clearTimeout(id);
  }, [charCount, lineText, lineSpeaker]);

  if (!line) return null;

  const isTyping = charCount < line.text.length;
  const visibleText = isTyping ? line.text.slice(0, charCount) : line.text;
  const isLast = index + 1 >= lines.length;

  const handlePrimaryAction = () => {
    if (isTyping) {
      setCharCount(line.text.length);
    } else {
      onAdvance();
    }
  };

  return (
    <div
      className="absolute inset-x-0 bottom-0 z-30 flex justify-center bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3 sm:p-6"
      role="dialog"
      aria-label="Pre-battle confrontation"
    >
      <div className="pixel-panel w-full max-w-3xl bg-[#0B1019]/95 p-3.5 sm:p-5 text-slate-100">
        <div className="flex items-start gap-3.5 sm:gap-5">
          {line.speaker === 'aras' && (
            <PixelPortrait portraitKey={line.portraitKey} speaker="aras" />
          )}

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-2 min-w-0">
                <span
                  className={`font-display text-sm sm:text-base font-extrabold tracking-wide ${
                    line.speaker === 'aras' ? 'text-cyan-300' : 'text-amber-300'
                  }`}
                >
                  {line.speakerName}
                </span>
                <span className="text-[11px] font-medium text-slate-400 truncate">
                  {line.speakerTitle}
                </span>
              </div>
              <span className="font-mono-num text-[10px] text-slate-400">
                {index + 1}/{lines.length}
              </span>
            </div>

            <p className="min-h-[3.25rem] text-sm sm:text-base leading-relaxed text-slate-100">
              {visibleText}
            </p>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onSkip}
                className="pixel-btn inline-flex items-center gap-1.5 border-[#334155] bg-[#141C2B] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-[#1E2B45] cursor-pointer"
              >
                <FastForward className="h-3.5 w-3.5" />
                <span>Skip [Esc]</span>
              </button>
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="pixel-btn inline-flex items-center gap-1.5 border-[#B45309] bg-amber-500 px-4 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                <span>{isTyping ? 'Reveal' : isLast ? 'Fight!' : 'Next [Space]'}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {line.speaker === 'boss' && (
            <PixelPortrait portraitKey={line.portraitKey} speaker="boss" />
          )}
        </div>
      </div>
    </div>
  );
}
