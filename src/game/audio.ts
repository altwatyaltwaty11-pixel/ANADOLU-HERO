import { CityId } from './types';

type MusicIntensity = 'explore' | 'boss' | 'overdrive';

const CITY_SCALES: Record<CityId, { notes: number[]; bassPattern: number[]; leadPattern: number[]; wave: OscillatorType; tempoMs: number }> = {
  istanbul: {
    notes: [146.83, 155.56, 185.0, 196.0, 220.0, 233.08, 293.66], // Hijaz
    bassPattern: [0, 0, 3, 2, 0, 4, 3, 1],
    leadPattern: [4, -1, 5, 4, 2, -1, 3, 1],
    wave: 'triangle',
    tempoMs: 260,
  },
  cappadocia: {
    notes: [130.81, 146.83, 155.56, 185.0, 196.0, 207.65, 246.94], // Nikriz
    bassPattern: [0, 2, 0, 4, 1, 3, 2, 0],
    leadPattern: [5, 4, -1, 3, 2, 4, -1, 1],
    wave: 'sine',
    tempoMs: 280,
  },
  antalya: {
    notes: [164.81, 174.61, 196.0, 220.0, 246.94, 261.63, 329.63], // Kurdi
    bassPattern: [0, 2, 4, 2, 0, 3, 4, 1],
    leadPattern: [6, 4, 5, -1, 3, 4, 2, -1],
    wave: 'triangle',
    tempoMs: 245,
  },
  trabzon: {
    notes: [146.83, 164.81, 174.61, 196.0, 220.0, 246.94, 293.66], // Huseyni
    bassPattern: [0, 0, 4, 3, 2, 4, 5, 3],
    leadPattern: [4, 5, 6, 4, 3, 2, 4, -1],
    wave: 'square',
    tempoMs: 225,
  },
  ankara: {
    notes: [110.0, 123.47, 130.81, 164.81, 174.61, 196.0, 220.0], // Armored Citadel Minor
    bassPattern: [0, 0, 2, 0, 3, 2, 4, 1],
    leadPattern: [3, -1, 4, 3, 2, -1, 5, 4],
    wave: 'sawtooth',
    tempoMs: 230,
  },
  izmir: {
    notes: [174.61, 196.0, 220.0, 233.08, 261.63, 293.66, 349.23], // Aegean Breeze
    bassPattern: [0, 2, 4, 5, 4, 2, 1, 0],
    leadPattern: [4, 6, 5, 4, -1, 3, 4, 2],
    wave: 'triangle',
    tempoMs: 240,
  },
  mardin: {
    notes: [138.59, 146.83, 174.61, 185.0, 207.65, 220.0, 261.63], // Mesopotamia Hijazkar
    bassPattern: [0, 1, 3, 2, 0, 4, 3, 1],
    leadPattern: [5, -1, 4, 3, 6, 5, -1, 2],
    wave: 'sawtooth',
    tempoMs: 255,
  },
  erzurum: {
    notes: [123.47, 138.59, 146.83, 185.0, 196.0, 220.0, 246.94], // Glacial Summit
    bassPattern: [0, 0, 3, 4, 0, 5, 4, 2],
    leadPattern: [6, 5, 4, -1, 3, 4, 5, 2],
    wave: 'square',
    tempoMs: 220,
  },
  cairo: {
    notes: [146.83, 155.56, 185.0, 196.0, 220.0, 233.08, 277.18], // Hijaz-Kar Cairo Citadel
    bassPattern: [0, 2, 0, 4, 3, 2, 1, 0],
    leadPattern: [6, -1, 5, 4, 2, 3, 4, -1],
    wave: 'triangle',
    tempoMs: 245,
  },
  giza: {
    notes: [130.81, 138.59, 164.81, 174.61, 196.0, 207.65, 246.94], // Saba / Phrygian Pyramid Dunes
    bassPattern: [0, 0, 2, 3, 0, 4, 2, 1],
    leadPattern: [4, 5, -1, 3, 2, 1, -1, 4],
    wave: 'sawtooth',
    tempoMs: 260,
  },
  luxor: {
    notes: [146.83, 160.0, 174.61, 196.0, 220.0, 233.08, 293.66], // Bayati Mystic Karnak Temple
    bassPattern: [0, 3, 0, 4, 2, 3, 5, 1],
    leadPattern: [5, 4, 3, -1, 2, 4, 6, -1],
    wave: 'sine',
    tempoMs: 250,
  },
  alexandria: {
    notes: [164.81, 185.0, 196.0, 220.0, 246.94, 261.63, 311.13], // Nahawand Mediterranean Pharos Breeze
    bassPattern: [0, 2, 4, 3, 0, 5, 4, 2],
    leadPattern: [4, 6, 5, 3, 4, -1, 2, 1],
    wave: 'triangle',
    tempoMs: 235,
  },
  aswan: {
    notes: [146.83, 164.81, 196.0, 220.0, 246.94, 293.66, 329.63], // Nubian Pentatonic / Nile Cataracts
    bassPattern: [0, 2, 0, 3, 4, 2, 1, 0],
    leadPattern: [5, -1, 6, 4, 3, 2, -1, 4],
    wave: 'triangle',
    tempoMs: 245,
  },
  damascus: {
    notes: [146.83, 155.56, 185.0, 196.0, 220.0, 233.08, 293.66], // Damascus Umayyad Hijaz-Nahawand
    bassPattern: [0, 2, 3, 2, 0, 4, 5, 2],
    leadPattern: [5, 4, 6, -1, 3, 4, 2, 1],
    wave: 'triangle',
    tempoMs: 235,
  },
  jerusalem: {
    notes: [130.81, 146.83, 160.0, 174.61, 196.0, 215.0, 261.63], // Jerusalem Maqam Rast Ramparts
    bassPattern: [0, 0, 4, 2, 0, 3, 4, 1],
    leadPattern: [4, 5, -1, 6, 4, 3, 2, -1],
    wave: 'sine',
    tempoMs: 245,
  },
  beirut: {
    notes: [164.81, 174.61, 207.65, 220.0, 246.94, 261.63, 329.63], // Byblos Cedar Coastal Hijaz
    bassPattern: [0, 2, 4, 2, 0, 5, 3, 1],
    leadPattern: [6, 5, 4, -1, 3, 5, 4, 2],
    wave: 'triangle',
    tempoMs: 230,
  },
  petra: {
    notes: [138.59, 146.83, 174.61, 185.0, 207.65, 220.0, 277.18], // Petra Hijaz-Kar Rose Canyon Finale
    bassPattern: [0, 0, 3, 4, 0, 5, 4, 2],
    leadPattern: [6, 5, 4, 6, 3, -1, 4, 2],
    wave: 'sawtooth',
    tempoMs: 215,
  },
  crimson_sanctum: {
    notes: [130.81, 138.59, 164.81, 174.61, 196.0, 207.65, 261.63], // Crimson Sanctum Phrygian Convergence
    bassPattern: [0, 0, 1, 4, 0, 3, 5, 1],
    leadPattern: [6, 5, 4, 2, 5, 4, 1, 0],
    wave: 'sawtooth',
    tempoMs: 200,
  },
  cordoba: {
    notes: [146.83, 155.56, 185.0, 196.0, 220.0, 233.08, 293.66], // Cordoba Andalusian Flamenco Phrygian
    bassPattern: [0, 1, 3, 2, 0, 4, 3, 1],
    leadPattern: [4, 5, 4, 2, 3, 1, -1, 0],
    wave: 'triangle',
    tempoMs: 225,
  },
  seville: {
    notes: [164.81, 174.61, 207.65, 220.0, 246.94, 261.63, 329.63], // Seville Guadalquivir Harbour Waltz
    bassPattern: [0, 2, 4, 3, 0, 5, 4, 1],
    leadPattern: [6, 5, 4, 2, 3, 4, -1, 1],
    wave: 'triangle',
    tempoMs: 230,
  },
  toledo: {
    notes: [123.47, 130.81, 155.56, 164.81, 185.0, 196.0, 246.94], // Toledo Steel Forge Locrian-Hijaz
    bassPattern: [0, 0, 3, 1, 0, 4, 3, 2],
    leadPattern: [5, -1, 4, 3, 6, 4, 2, 1],
    wave: 'sawtooth',
    tempoMs: 215,
  },
  granada: {
    notes: [138.59, 146.83, 174.61, 185.0, 207.65, 220.0, 277.18], // Alhambra Royal Finale Hijaz-Kar
    bassPattern: [0, 0, 4, 3, 0, 5, 4, 1],
    leadPattern: [6, 5, 4, 3, 5, 4, 2, 0],
    wave: 'sawtooth',
    tempoMs: 205,
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private cueLastMs: Record<string, number> = {};
  private sfxVol = 0.75;
  private musicVol = 0.45;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private activeCity: CityId = 'istanbul';
  private activeIntensity: MusicIntensity = 'explore';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const sampleCount = Math.floor(ctx.sampleRate * 1.0);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private canTriggerCue(key: string, minIntervalMs: number): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const last = this.cueLastMs[key] ?? 0;
    if (now - last < minIntervalMs) return false;
    this.cueLastMs[key] = now;
    return true;
  }

  setVolumes(sfx: number, music: number) {
    this.sfxVol = Math.max(0, Math.min(1, sfx));
    this.musicVol = Math.max(0, Math.min(1, music));
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0
  ) {
    if (this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak * this.sfxVol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, gainPeak: number) {
    if (this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    src.loop = duration > 1.0;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;

    const gain = ctx.createGain();
    const peak = Math.max(0.0002, gainPeak * this.sfxVol);
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.02, duration));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.015);
  }

  click() {
    this.playTone(540, 720, 0.06, 'triangle', 0.14);
  }

  dialogueBlip(isBoss = false) {
    if (!this.canTriggerCue('dialogue', 45)) return;
    this.playTone(isBoss ? 190 : 520, isBoss ? 150 : 620, 0.04, isBoss ? 'sawtooth' : 'square', 0.065);
  }

  shrineBlessing() {
    this.playTone(392, 587, 0.16, 'triangle', 0.18, 0);
    this.playTone(587, 784, 0.2, 'sine', 0.18, 0.09);
    this.playTone(784, 1174, 0.28, 'triangle', 0.16, 0.18);
  }

  jump(doubleJump = false) {
    if (doubleJump) {
      this.playTone(340, 760, 0.14, 'sine', 0.18);
      this.playTone(520, 960, 0.1, 'triangle', 0.1, 0.03);
    } else {
      this.playTone(210, 480, 0.12, 'triangle', 0.16);
    }
  }

  slide() {
    this.playNoise(0.16, 850, 0.18);
    this.playTone(180, 95, 0.15, 'sawtooth', 0.08);
  }

  dash() {
    this.playNoise(0.12, 1400, 0.18);
    this.playTone(420, 200, 0.1, 'triangle', 0.12);
  }

  swing(comboStep: number) {
    if (!this.canTriggerCue('swing', 55)) return;
    const base = 240 + comboStep * 45;
    this.playNoise(0.08, 1200 + comboStep * 200, 0.16);
    this.playTone(base, base * 0.55, 0.08, 'triangle', 0.12);
  }

  hit(heavy = false) {
    if (!this.canTriggerCue('hit', 40)) return;
    if (heavy) {
      this.playNoise(0.14, 420, 0.32);
      this.playTone(150, 45, 0.18, 'sawtooth', 0.28);
    } else {
      this.playNoise(0.07, 700, 0.22);
      this.playTone(210, 75, 0.09, 'square', 0.15);
    }
  }

  guardClang() {
    if (!this.canTriggerCue('clang', 55)) return;
    this.playTone(920, 620, 0.12, 'square', 0.16);
    this.playTone(1380, 980, 0.1, 'triangle', 0.12, 0.02);
  }

  playerHurt() {
    if (!this.canTriggerCue('hurt', 80)) return;
    this.playTone(200, 70, 0.2, 'sawtooth', 0.24);
    this.playNoise(0.12, 500, 0.2);
  }

  coin(streak = 0) {
    if (!this.canTriggerCue('coin', 45)) return;
    const pitch = Math.min(1500, 860 + streak * 45);
    this.playTone(pitch, pitch * 1.45, 0.1, 'sine', 0.16);
  }

  heal() {
    this.playTone(440, 660, 0.12, 'sine', 0.18);
    this.playTone(660, 880, 0.16, 'sine', 0.18, 0.08);
  }

  chest() {
    this.playTone(523, 659, 0.12, 'triangle', 0.2);
    this.playTone(659, 784, 0.14, 'triangle', 0.2, 0.09);
    this.playTone(784, 1046, 0.24, 'sine', 0.22, 0.18);
  }

  special() {
    this.playTone(160, 640, 0.28, 'sawtooth', 0.26);
    this.playTone(320, 980, 0.35, 'triangle', 0.22, 0.04);
    this.playNoise(0.28, 900, 0.26);
  }

  bladeThrow() {
    if (!this.canTriggerCue('blade', 55)) return;
    this.playTone(760, 420, 0.09, 'triangle', 0.14);
    this.playNoise(0.06, 2200, 0.12);
  }

  bossWarn() {
    if (!this.canTriggerCue('bossWarn', 180)) return;
    this.playTone(260, 190, 0.14, 'sawtooth', 0.2);
    this.playTone(260, 190, 0.14, 'sawtooth', 0.2, 0.16);
  }

  phaseShift() {
    this.playTone(180, 520, 0.22, 'sawtooth', 0.22);
    this.playTone(360, 720, 0.28, 'square', 0.16, 0.06);
  }

  shieldCrack() {
    this.playTone(980, 320, 0.14, 'square', 0.22);
    this.playTone(620, 180, 0.18, 'sawtooth', 0.18, 0.04);
    this.playNoise(0.16, 1600, 0.24);
  }

  ventBurst() {
    if (!this.canTriggerCue('vent', 160)) return;
    this.playNoise(0.24, 650, 0.2);
    this.playTone(160, 340, 0.16, 'triangle', 0.14);
  }

  climaxRoar() {
    this.playTone(110, 220, 0.26, 'sawtooth', 0.26, 0);
    this.playTone(220, 440, 0.3, 'square', 0.22, 0.08);
    this.playTone(440, 880, 0.36, 'sawtooth', 0.2, 0.18);
    this.playNoise(0.32, 800, 0.25);
  }

  nasrBarrier() {
    this.playTone(587.33, 880, 0.14, 'triangle', 0.2, 0);
    this.playTone(880, 1174.66, 0.18, 'sine', 0.18, 0.05);
    this.playTone(293.66, 440, 0.2, 'square', 0.12, 0.02);
  }

  nasrEclipse() {
    this.playTone(220, 110, 0.38, 'sawtooth', 0.24, 0);
    this.playTone(440, 277.18, 0.34, 'triangle', 0.18, 0.06);
    this.playNoise(0.28, 720, 0.2);
  }

  nasrDominion() {
    this.playTone(138.59, 277.18, 0.26, 'sawtooth', 0.25, 0);
    this.playTone(277.18, 554.37, 0.3, 'square', 0.2, 0.07);
    this.playTone(554.37, 1108.73, 0.38, 'triangle', 0.2, 0.15);
    this.playNoise(0.36, 950, 0.26);
  }

  nasrPhaseShift(phase: 2 | 3 | 4) {
    if (phase === 2) {
      this.playTone(185, 370, 0.22, 'sawtooth', 0.22, 0);
      this.playTone(370, 554.37, 0.26, 'triangle', 0.2, 0.07);
    } else if (phase === 3) {
      this.nasrEclipse();
      this.playTone(554.37, 830.61, 0.32, 'square', 0.16, 0.1);
    } else {
      this.nasrDominion();
    }
  }

  counter() {
    this.playTone(720, 1240, 0.1, 'triangle', 0.2);
    this.playTone(1040, 1520, 0.14, 'sine', 0.16, 0.04);
  }

  enemyDefeat() {
    if (!this.canTriggerCue('defeat', 55)) return;
    this.playTone(280, 95, 0.16, 'square', 0.14);
  }

  land(heavy = false, surface: 'stone' | 'wood' | 'metal' | 'ice' | 'sand' = 'stone') {
    if (!this.canTriggerCue('land', 55)) return;
    const pitchMap = {
      stone: 145,
      wood: 115,
      metal: 230,
      ice: 280,
      sand: 95,
    };
    const noiseMap = {
      stone: 460,
      wood: 340,
      metal: 920,
      ice: 1350,
      sand: 260,
    };
    const baseFreq = pitchMap[surface] ?? 145;
    const bandFreq = noiseMap[surface] ?? 460;
    if (heavy) {
      this.playNoise(0.11, bandFreq * 0.85, 0.24);
      this.playTone(baseFreq, Math.max(40, baseFreq * 0.42), 0.14, surface === 'metal' ? 'square' : 'triangle', 0.18);
    } else {
      this.playNoise(0.05, bandFreq, 0.1);
      this.playTone(baseFreq * 1.1, Math.max(55, baseFreq * 0.58), 0.06, 'triangle', 0.085);
    }
  }

  footstep(surface: 'stone' | 'wood' | 'metal' | 'ice' | 'sand' = 'stone') {
    if (!this.canTriggerCue('step', 90)) return;
    const freqMap = {
      stone: 190,
      wood: 135,
      metal: 320,
      ice: 420,
      sand: 110,
    };
    const bandMap = {
      stone: 580,
      wood: 410,
      metal: 1150,
      ice: 1600,
      sand: 320,
    };
    this.playNoise(0.028, bandMap[surface] ?? 580, 0.05);
    this.playTone(freqMap[surface] ?? 190, 85, 0.035, surface === 'metal' ? 'square' : 'triangle', 0.045);
  }

  ledgeGrab() {
    this.playNoise(0.045, 760, 0.1);
    this.playTone(230, 380, 0.08, 'triangle', 0.1);
  }

  crateScrape() {
    if (!this.canTriggerCue('scrape', 110)) return;
    this.playNoise(0.06, 310, 0.075);
  }

  barrelImpact() {
    if (!this.canTriggerCue('barrel', 70)) return;
    this.playNoise(0.11, 380, 0.22);
    this.playTone(135, 65, 0.13, 'triangle', 0.17);
  }

  mechanismActivate() {
    this.playTone(220, 330, 0.14, 'square', 0.14);
    this.playTone(330, 495, 0.18, 'triangle', 0.14, 0.08);
  }

  wallJump() {
    this.playNoise(0.06, 1100, 0.12);
    this.playTone(280, 620, 0.11, 'triangle', 0.16);
  }

  finisher() {
    this.playTone(240, 680, 0.14, 'sawtooth', 0.24);
    this.playTone(480, 1120, 0.18, 'triangle', 0.22, 0.05);
    this.playNoise(0.18, 1200, 0.28);
  }

  secretFound() {
    this.playTone(440, 554, 0.11, 'triangle', 0.18, 0);
    this.playTone(554, 659, 0.12, 'triangle', 0.18, 0.08);
    this.playTone(659, 880, 0.22, 'sine', 0.2, 0.16);
  }

  enemyAlert() {
    this.playTone(660, 880, 0.08, 'square', 0.09);
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.22, 'triangle', 0.2, idx * 0.11);
    });
  }

  defeat() {
    this.playTone(330, 260, 0.22, 'sawtooth', 0.18, 0);
    this.playTone(260, 180, 0.25, 'sawtooth', 0.18, 0.2);
    this.playTone(180, 95, 0.4, 'sawtooth', 0.2, 0.42);
  }

  setMusicContext(cityId: CityId, intensity: MusicIntensity) {
    if (this.activeCity === cityId && this.activeIntensity === intensity && this.musicTimer !== null) {
      return;
    }
    this.activeCity = cityId;
    this.activeIntensity = intensity;
    if (this.musicTimer !== null) {
      this.startAmbientPulse(cityId, intensity);
    }
  }

  startAmbientPulse(cityId: CityId = this.activeCity, intensity: MusicIntensity = this.activeIntensity) {
    this.stopAmbientPulse();
    if (typeof window === 'undefined') return;
    this.activeCity = cityId;
    this.activeIntensity = intensity;
    this.musicStep = 0;

    const cfg = CITY_SCALES[cityId] ?? CITY_SCALES.istanbul;
    const stepMs =
      intensity === 'overdrive'
        ? Math.round(cfg.tempoMs * 0.72)
        : intensity === 'boss'
        ? Math.round(cfg.tempoMs * 0.82)
        : cfg.tempoMs;

    this.musicTimer = window.setInterval(() => {
      if (this.musicVol <= 0.01) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const curCfg = CITY_SCALES[this.activeCity] ?? CITY_SCALES.istanbul;
      const bassIdx = curCfg.bassPattern[this.musicStep % curCfg.bassPattern.length];
      const leadIdx = curCfg.leadPattern[this.musicStep % curCfg.leadPattern.length];
      const bassFreq = curCfg.notes[bassIdx];
      const now = ctx.currentTime;

      // Bass Voice
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = this.activeIntensity === 'explore' ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(bassFreq, now);
      const peak = (this.activeIntensity === 'explore' ? 0.055 : 0.068) * this.musicVol;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);

      // Lead Melody Voice (double octave during boss/overdrive)
      if (leadIdx >= 0 && (this.activeIntensity !== 'explore' || this.musicStep % 2 === 0)) {
        const leadFreq = curCfg.notes[leadIdx] * (this.activeIntensity === 'overdrive' ? 2 : 1.5);
        const lOsc = ctx.createOscillator();
        const lGain = ctx.createGain();
        lOsc.type = this.activeIntensity === 'overdrive' ? 'square' : curCfg.wave;
        lOsc.frequency.setValueAtTime(leadFreq, now);
        const lPeak = (this.activeIntensity === 'explore' ? 0.028 : 0.042) * this.musicVol;
        lGain.gain.setValueAtTime(0.0001, now);
        lGain.gain.linearRampToValueAtTime(lPeak, now + 0.014);
        lGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
        lOsc.connect(lGain);
        lGain.connect(ctx.destination);
        lOsc.start(now);
        lOsc.stop(now + 0.19);
      }

      // Original Alhambra Final Boss Orchestral Layer (Sultan Nasr Boss & Overdrive)
      if (this.activeCity === 'granada' && this.activeIntensity !== 'explore') {
        const isFinalPhase = this.activeIntensity === 'overdrive';
        // Harmonic Hijaz-Kar arpeggiated royal fanfare voice
        const arpPattern = [0, 3, 4, 6, 4, 3, 2, 1];
        const arpNote = curCfg.notes[arpPattern[this.musicStep % arpPattern.length]];
        const cOsc = ctx.createOscillator();
        const cGain = ctx.createGain();
        cOsc.type = isFinalPhase ? 'sawtooth' : 'triangle';
        cOsc.frequency.setValueAtTime(arpNote * (isFinalPhase ? 3 : 2), now + 0.025);
        const cPeak = (isFinalPhase ? 0.032 : 0.024) * this.musicVol;
        cGain.gain.setValueAtTime(0.0001, now + 0.025);
        cGain.gain.linearRampToValueAtTime(cPeak, now + 0.04);
        cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        cOsc.connect(cGain);
        cGain.connect(ctx.destination);
        cOsc.start(now + 0.025);
        cOsc.stop(now + 0.2);

        // Andalusian Frame Drum & Rim Percussion Pulse
        if (this.musicStep % 2 === 0 || isFinalPhase) {
          this.playNoise(
            0.055,
            this.musicStep % 4 === 0 ? 320 : 1450,
            (this.musicStep % 4 === 0 ? 0.075 : 0.04) * this.musicVol
          );
        }
      }

      this.musicStep++;
    }, stepMs);
  }

  stopAmbientPulse() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const sound = new SoundEngine();
