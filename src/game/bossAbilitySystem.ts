import { sound } from './audio';
import { BossId } from './types';
import { EnemyEntity, ProjectileEntity, WorldState } from './worldTypes';

export type LevantBossId =
  | 'emir_sayf'
  | 'guardian_quds'
  | 'admiral_hiram'
  | 'malik_petra'
  | 'commander_zayd'
  | 'al_mansur_cordoba'
  | 'admiral_yazid'
  | 'blacksmith_qasim'
  | 'sultan_nasr';

export type FlyingBossId =
  | 'amiral_tayfun'
  | 'bozkurt_komutan'
  | 'buzul_pasa'
  | 'priest_imhotep'
  | 'malik_petra'
  | 'commander_zayd';

export type WingVisualStyle =
  | 'tempest'
  | 'thunder_falcon'
  | 'frost_crystal'
  | 'solar_horus'
  | 'tri_realm'
  | 'crimson_phantom';

export interface FlyingBossProfile {
  id: FlyingBossId;
  wingStyle: WingVisualStyle;
  wingPrimary: string;
  wingSecondary: string;
  auraColor: string;
  projectileColor: string;
  projectileKind: 'harpoon' | 'bolt' | 'ice_spike' | 'missile' | 'blade';
  hazardKind: 'geyser' | 'laser_beam' | 'ice_spike' | 'stalactite';
  maxWingPoise: number;
  baseHoverAlt: number;
  preferredSpacingX: number;
  flightSpeedBase: number;
}

export const FLYING_BOSS_IDS: ReadonlySet<BossId> = new Set<BossId>([
  'amiral_tayfun',
  'bozkurt_komutan',
  'buzul_pasa',
  'priest_imhotep',
  'malik_petra',
  'commander_zayd',
]);

export function isFlyingBossId(bossId?: BossId): bossId is FlyingBossId {
  return Boolean(bossId && FLYING_BOSS_IDS.has(bossId));
}

export const FLYING_BOSS_PROFILES: Record<FlyingBossId, FlyingBossProfile> = {
  amiral_tayfun: {
    id: 'amiral_tayfun',
    wingStyle: 'tempest',
    wingPrimary: '#0EA5E9',
    wingSecondary: '#BAE6FD',
    auraColor: '#38BDF8',
    projectileColor: '#06B6D4',
    projectileKind: 'harpoon',
    hazardKind: 'geyser',
    maxWingPoise: 60,
    baseHoverAlt: 150,
    preferredSpacingX: 215,
    flightSpeedBase: 210,
  },
  bozkurt_komutan: {
    id: 'bozkurt_komutan',
    wingStyle: 'thunder_falcon',
    wingPrimary: '#15803D',
    wingSecondary: '#FACC15',
    auraColor: '#4ADE80',
    projectileColor: '#FACC15',
    projectileKind: 'bolt',
    hazardKind: 'laser_beam',
    maxWingPoise: 65,
    baseHoverAlt: 155,
    preferredSpacingX: 200,
    flightSpeedBase: 230,
  },
  buzul_pasa: {
    id: 'buzul_pasa',
    wingStyle: 'frost_crystal',
    wingPrimary: '#2563EB',
    wingSecondary: '#BAE6FD',
    auraColor: '#7DD3FC',
    projectileColor: '#7DD3FC',
    projectileKind: 'ice_spike',
    hazardKind: 'ice_spike',
    maxWingPoise: 72,
    baseHoverAlt: 165,
    preferredSpacingX: 225,
    flightSpeedBase: 225,
  },
  priest_imhotep: {
    id: 'priest_imhotep',
    wingStyle: 'solar_horus',
    wingPrimary: '#A21CAF',
    wingSecondary: '#FACC15',
    auraColor: '#F472B6',
    projectileColor: '#F59E0B',
    projectileKind: 'missile',
    hazardKind: 'laser_beam',
    maxWingPoise: 68,
    baseHoverAlt: 170,
    preferredSpacingX: 235,
    flightSpeedBase: 215,
  },
  malik_petra: {
    id: 'malik_petra',
    wingStyle: 'tri_realm',
    wingPrimary: '#BE123C',
    wingSecondary: '#2DD4BF',
    auraColor: '#FB7185',
    projectileColor: '#2DD4BF',
    projectileKind: 'harpoon',
    hazardKind: 'ice_spike',
    maxWingPoise: 76,
    baseHoverAlt: 165,
    preferredSpacingX: 220,
    flightSpeedBase: 235,
  },
  commander_zayd: {
    id: 'commander_zayd',
    wingStyle: 'crimson_phantom',
    wingPrimary: '#7F1D1D',
    wingSecondary: '#FACC15',
    auraColor: '#EF4444',
    projectileColor: '#DC2626',
    projectileKind: 'blade',
    hazardKind: 'laser_beam',
    maxWingPoise: 80,
    baseHoverAlt: 160,
    preferredSpacingX: 210,
    flightSpeedBase: 255,
  },
};

export type BossWeakness = 'aerial' | 'heavy' | 'slide' | 'ranged';

export interface BossAbilityCallbacks {
  addShake: (world: WorldState, intensity: number, duration: number) => void;
  spawnParticles: (
    world: WorldState,
    x: number,
    y: number,
    count: number,
    color: string,
    speed?: number,
    shape?: 'circle' | 'spark' | 'ring',
    gravity?: number
  ) => void;
  addFloatingText: (
    world: WorldState,
    x: number,
    y: number,
    text: string,
    color: string,
    size?: number
  ) => void;
  addComboHit: (world: WorldState, amount?: number) => void;
  spawnTelegraph: (
    world: WorldState,
    delaySec: number,
    tx: number,
    ty: number,
    tw: number,
    th: number,
    color: string,
    onExpireSpawn?: NonNullable<ProjectileEntity['onExpireSpawn']>
  ) => void;
  onBossDeath: (world: WorldState, e: EnemyEntity) => void;
}

export interface BossAbilityDef {
  variant: number;
  name: string;
  minPhase: 1 | 2 | 3 | 4;
  maxPhase: 1 | 2 | 3 | 4;
  weight: number;
  windupMult?: number;
  recoverSec: number;
}

interface PhaseShieldProfile {
  maxShieldArmor: number;
  initialWeakness: BossWeakness;
  weaknessRotation: BossWeakness[];
  shieldRegenDelay: number;
  shatterCallout: string;
  windupSec: number;
  cooldownSec: number;
  accentColor: string;
}

interface LevantBossProfile {
  id: LevantBossId;
  phases: Record<1 | 2 | 3 | 4, PhaseShieldProfile>;
  abilities: BossAbilityDef[];
}

const LEVANT_BOSS_PROFILES: Record<LevantBossId, LevantBossProfile> = {
  emir_sayf: {
    id: 'emir_sayf',
    phases: {
      1: {
        maxShieldArmor: 3,
        initialWeakness: 'slide',
        weaknessRotation: ['slide', 'aerial', 'heavy'],
        shieldRegenDelay: 6.5,
        shatterCallout: 'DAMASCUS GUARD BROKEN!',
        windupSec: 0.54,
        cooldownSec: 1.0,
        accentColor: '#10B981',
      },
      2: {
        maxShieldArmor: 4,
        initialWeakness: 'aerial',
        weaknessRotation: ['aerial', 'slide', 'ranged'],
        shieldRegenDelay: 5.5,
        shatterCallout: 'MIRAGE STANCE SHATTERED!',
        windupSec: 0.44,
        cooldownSec: 0.74,
        accentColor: '#34D399',
      },
      3: {
        maxShieldArmor: 4,
        initialWeakness: 'heavy',
        weaknessRotation: ['heavy', 'slide', 'aerial', 'ranged'],
        shieldRegenDelay: 4.8,
        shatterCallout: 'UMAYYAD AEGIS CRACKED!',
        windupSec: 0.36,
        cooldownSec: 0.52,
        accentColor: '#FACC15',
      },
      4: {
        maxShieldArmor: 4,
        initialWeakness: 'heavy',
        weaknessRotation: ['heavy', 'slide', 'aerial', 'ranged'],
        shieldRegenDelay: 4.5,
        shatterCallout: 'UMAYYAD AEGIS CRACKED!',
        windupSec: 0.32,
        cooldownSec: 0.45,
        accentColor: '#FACC15',
      },
    },
    abilities: [
      { variant: 0, name: 'Damascus Crescent Dash', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.55 },
      { variant: 1, name: 'Scimitar Fan', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.58 },
      { variant: 2, name: 'Whirling Sand Leap', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.85 },
      { variant: 3, name: 'Barada Noria Salvo', minPhase: 2, maxPhase: 4, weight: 2, recoverSec: 0.82 },
      { variant: 4, name: 'Cross-Slash Mirage', minPhase: 2, maxPhase: 4, weight: 3, windupMult: 0.9, recoverSec: 0.78 },
      { variant: 5, name: 'Umayyad Whirlwind Cyclone', minPhase: 3, maxPhase: 4, weight: 3, windupMult: 1.05, recoverSec: 0.96 },
    ],
  },

  guardian_quds: {
    id: 'guardian_quds',
    phases: {
      1: {
        maxShieldArmor: 4,
        initialWeakness: 'ranged',
        weaknessRotation: ['ranged', 'heavy', 'aerial'],
        shieldRegenDelay: 6.4,
        shatterCallout: 'RAMPART SHIELD BROKEN!',
        windupSec: 0.56,
        cooldownSec: 1.02,
        accentColor: '#F59E0B',
      },
      2: {
        maxShieldArmor: 4,
        initialWeakness: 'aerial',
        weaknessRotation: ['aerial', 'ranged', 'slide'],
        shieldRegenDelay: 5.4,
        shatterCallout: 'SOLAR PRISM SHATTERED!',
        windupSec: 0.46,
        cooldownSec: 0.76,
        accentColor: '#FACC15',
      },
      3: {
        maxShieldArmor: 5,
        initialWeakness: 'heavy',
        weaknessRotation: ['heavy', 'ranged', 'aerial', 'slide'],
        shieldRegenDelay: 4.8,
        shatterCallout: 'SANCTUM BULWARK BROKEN!',
        windupSec: 0.36,
        cooldownSec: 0.54,
        accentColor: '#FEF08A',
      },
      4: {
        maxShieldArmor: 5,
        initialWeakness: 'heavy',
        weaknessRotation: ['heavy', 'ranged', 'aerial', 'slide'],
        shieldRegenDelay: 4.5,
        shatterCallout: 'SANCTUM BULWARK BROKEN!',
        windupSec: 0.32,
        cooldownSec: 0.45,
        accentColor: '#FEF08A',
      },
    },
    abilities: [
      { variant: 0, name: 'Rampart Shield Charge', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.6 },
      { variant: 1, name: 'Limestone Pillar Drop', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.78 },
      { variant: 2, name: 'Sacred Light Volley', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.58 },
      { variant: 3, name: 'Solar Mirror Grid', minPhase: 2, maxPhase: 4, weight: 3, windupMult: 1.05, recoverSec: 0.92 },
      { variant: 4, name: 'Dome Sanctuary Judgment', minPhase: 3, maxPhase: 4, weight: 3, windupMult: 1.1, recoverSec: 1.02 },
    ],
  },

  admiral_hiram: {
    id: 'admiral_hiram',
    phases: {
      1: {
        maxShieldArmor: 4,
        initialWeakness: 'aerial',
        weaknessRotation: ['aerial', 'slide', 'ranged'],
        shieldRegenDelay: 6.2,
        shatterCallout: 'CEDAR AEGIS SHATTERED!',
        windupSec: 0.52,
        cooldownSec: 0.96,
        accentColor: '#22C55E',
      },
      2: {
        maxShieldArmor: 4,
        initialWeakness: 'slide',
        weaknessRotation: ['slide', 'aerial', 'heavy'],
        shieldRegenDelay: 5.2,
        shatterCallout: 'PHOENICIAN WARD BROKEN!',
        windupSec: 0.42,
        cooldownSec: 0.72,
        accentColor: '#38BDF8',
      },
      3: {
        maxShieldArmor: 5,
        initialWeakness: 'ranged',
        weaknessRotation: ['ranged', 'aerial', 'slide', 'heavy'],
        shieldRegenDelay: 4.6,
        shatterCallout: 'BYBLOS TEMPEST SHATTERED!',
        windupSec: 0.34,
        cooldownSec: 0.5,
        accentColor: '#C084FC',
      },
      4: {
        maxShieldArmor: 5,
        initialWeakness: 'ranged',
        weaknessRotation: ['ranged', 'aerial', 'slide', 'heavy'],
        shieldRegenDelay: 4.3,
        shatterCallout: 'BYBLOS TEMPEST SHATTERED!',
        windupSec: 0.3,
        cooldownSec: 0.44,
        accentColor: '#C084FC',
      },
    },
    abilities: [
      { variant: 0, name: 'Cedar Gale Dash', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.54 },
      { variant: 1, name: 'Phoenician Harpoon Fan', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.56 },
      { variant: 2, name: 'Coastal Cliff Barrage', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.78 },
      { variant: 3, name: 'Byblos Typhoon Surge', minPhase: 2, maxPhase: 4, weight: 3, recoverSec: 0.86 },
      { variant: 4, name: 'Cedar Canopy Storm', minPhase: 3, maxPhase: 4, weight: 3, windupMult: 1.08, recoverSec: 0.95 },
    ],
  },

  malik_petra: {
    id: 'malik_petra',
    phases: {
      1: {
        maxShieldArmor: 4,
        initialWeakness: 'heavy',
        weaknessRotation: ['heavy', 'aerial', 'slide'],
        shieldRegenDelay: 6.2,
        shatterCallout: 'ROSE WARD SHATTERED!',
        windupSec: 0.54,
        cooldownSec: 0.96,
        accentColor: '#FB7185',
      },
      2: {
        maxShieldArmor: 4,
        initialWeakness: 'aerial',
        weaknessRotation: ['aerial', 'slide', 'ranged'],
        shieldRegenDelay: 5.2,
        shatterCallout: 'FROST SEAL CRACKED!',
        windupSec: 0.44,
        cooldownSec: 0.72,
        accentColor: '#7DD3FC',
      },
      3: {
        maxShieldArmor: 5,
        initialWeakness: 'ranged',
        weaknessRotation: ['ranged', 'heavy', 'aerial', 'slide'],
        shieldRegenDelay: 4.6,
        shatterCallout: 'PHAROS SEAL SHATTERED!',
        windupSec: 0.36,
        cooldownSec: 0.52,
        accentColor: '#FACC15',
      },
      4: {
        maxShieldArmor: 5,
        initialWeakness: 'slide',
        weaknessRotation: ['slide', 'heavy', 'aerial', 'ranged'],
        shieldRegenDelay: 4.2,
        shatterCallout: 'TRI-REGION SEAL CRACKED!',
        windupSec: 0.3,
        cooldownSec: 0.38,
        accentColor: '#2DD4BF',
      },
    },
    abilities: [
      { variant: 0, name: 'Siq Canyon Charge', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.58 },
      { variant: 1, name: 'Treasury Pillar Barrage', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.78 },
      { variant: 2, name: 'Erzurum Glacial Storm', minPhase: 2, maxPhase: 4, weight: 3, recoverSec: 0.84 },
      { variant: 3, name: 'Pharos Sovereign Array', minPhase: 3, maxPhase: 4, weight: 3, recoverSec: 0.88 },
      { variant: 4, name: 'Tri-Region Convergence Finale', minPhase: 4, maxPhase: 4, weight: 4, windupMult: 1.1, recoverSec: 0.92 },
    ],
  },

  commander_zayd: {
    id: 'commander_zayd',
    phases: {
      1: {
        maxShieldArmor: 4,
        initialWeakness: 'slide',
        weaknessRotation: ['slide', 'aerial', 'heavy'],
        shieldRegenDelay: 5.6,
        shatterCallout: 'CRIMSON STANCE BROKEN!',
        windupSec: 0.52,
        cooldownSec: 0.92,
        accentColor: '#DC2626',
      },
      2: {
        maxShieldArmor: 5,
        initialWeakness: 'aerial',
        weaknessRotation: ['aerial', 'ranged', 'slide', 'heavy'],
        shieldRegenDelay: 4.8,
        shatterCallout: 'SYNDICATE AEGIS SHATTERED!',
        windupSec: 0.44,
        cooldownSec: 0.7,
        accentColor: '#F59E0B',
      },
      3: {
        maxShieldArmor: 5,
        initialWeakness: 'heavy',
        weaknessRotation: ['heavy', 'slide', 'ranged', 'aerial'],
        shieldRegenDelay: 4.2,
        shatterCallout: 'SHADOW SEAL CRACKED!',
        windupSec: 0.36,
        cooldownSec: 0.52,
        accentColor: '#F43F5E',
      },
      4: {
        maxShieldArmor: 6,
        initialWeakness: 'ranged',
        weaknessRotation: ['ranged', 'heavy', 'slide', 'aerial'],
        shieldRegenDelay: 3.8,
        shatterCallout: 'CRIMSON SOVEREIGN GUARD BROKEN!',
        windupSec: 0.3,
        cooldownSec: 0.4,
        accentColor: '#FACC15',
      },
    },
    abilities: [
      { variant: 0, name: 'Crimson Scimitar Slash', minPhase: 1, maxPhase: 4, weight: 3, windupMult: 0.9, recoverSec: 0.52 },
      { variant: 1, name: 'Obsidian Vault Cleave', minPhase: 1, maxPhase: 4, weight: 3, windupMult: 1.15, recoverSec: 0.88 },
      { variant: 2, name: 'Syndicate Blade Fan', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.58 },
      { variant: 3, name: 'Sanctum Seal Array', minPhase: 2, maxPhase: 4, weight: 3, windupMult: 1.05, recoverSec: 0.84 },
      { variant: 4, name: 'Crimson Wing Dive', minPhase: 3, maxPhase: 4, weight: 3, windupMult: 1.2, recoverSec: 0.98 },
      { variant: 5, name: 'Tri-Region Crimson Cataclysm', minPhase: 4, maxPhase: 4, weight: 4, windupMult: 1.18, recoverSec: 1.05 },
    ],
  },

  al_mansur_cordoba: {
    id: 'al_mansur_cordoba',
    phases: {
      1: {
        maxShieldArmor: 4,
        initialWeakness: 'slide',
        weaknessRotation: ['slide', 'aerial', 'heavy'],
        shieldRegenDelay: 6.2,
        shatterCallout: 'MEZQUITA ARCH GUARD BROKEN!',
        windupSec: 0.52,
        cooldownSec: 0.96,
        accentColor: '#E11D48',
      },
      2: {
        maxShieldArmor: 4,
        initialWeakness: 'aerial',
        weaknessRotation: ['aerial', 'slide', 'ranged'],
        shieldRegenDelay: 5.2,
        shatterCallout: 'COLONNADE WARD SHATTERED!',
        windupSec: 0.42,
        cooldownSec: 0.72,
        accentColor: '#FB7185',
      },
      3: {
        maxShieldArmor: 5,
        initialWeakness: 'heavy',
        weaknessRotation: ['heavy', 'slide', 'aerial', 'ranged'],
        shieldRegenDelay: 4.6,
        shatterCallout: 'CORDOBAN AEGIS BROKEN!',
        windupSec: 0.34,
        cooldownSec: 0.5,
        accentColor: '#FACC15',
      },
      4: {
        maxShieldArmor: 5,
        initialWeakness: 'heavy',
        weaknessRotation: ['heavy', 'slide', 'aerial', 'ranged'],
        shieldRegenDelay: 4.3,
        shatterCallout: 'CORDOBAN AEGIS BROKEN!',
        windupSec: 0.3,
        cooldownSec: 0.44,
        accentColor: '#FACC15',
      },
    },
    abilities: [
      { variant: 0, name: 'Mezquita Archway Charge', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.54 },
      { variant: 1, name: 'Caliphate Crescent Fan', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.56 },
      { variant: 2, name: 'Cordoban Vault Leap', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.82 },
      { variant: 3, name: 'Horseshoe Solar Pillars', minPhase: 2, maxPhase: 4, weight: 3, windupMult: 0.95, recoverSec: 0.8 },
      { variant: 4, name: 'Grand Archway Storm', minPhase: 3, maxPhase: 4, weight: 3, windupMult: 1.05, recoverSec: 0.92 },
    ],
  },

  admiral_yazid: {
    id: 'admiral_yazid',
    phases: {
      1: {
        maxShieldArmor: 4,
        initialWeakness: 'aerial',
        weaknessRotation: ['aerial', 'ranged', 'slide'],
        shieldRegenDelay: 6.0,
        shatterCallout: 'TORRE DEL ORO GUARD BROKEN!',
        windupSec: 0.5,
        cooldownSec: 0.94,
        accentColor: '#F59E0B',
      },
      2: {
        maxShieldArmor: 4,
        initialWeakness: 'slide',
        weaknessRotation: ['slide', 'aerial', 'heavy'],
        shieldRegenDelay: 5.0,
        shatterCallout: 'GILDED ARMADA WARD CRACKED!',
        windupSec: 0.42,
        cooldownSec: 0.7,
        accentColor: '#0EA5E9',
      },
      3: {
        maxShieldArmor: 5,
        initialWeakness: 'ranged',
        weaknessRotation: ['ranged', 'aerial', 'slide', 'heavy'],
        shieldRegenDelay: 4.4,
        shatterCallout: 'SEVILLE BULWARK SHATTERED!',
        windupSec: 0.34,
        cooldownSec: 0.48,
        accentColor: '#FACC15',
      },
      4: {
        maxShieldArmor: 5,
        initialWeakness: 'ranged',
        weaknessRotation: ['ranged', 'aerial', 'slide', 'heavy'],
        shieldRegenDelay: 4.2,
        shatterCallout: 'SEVILLE BULWARK SHATTERED!',
        windupSec: 0.3,
        cooldownSec: 0.42,
        accentColor: '#FACC15',
      },
    },
    abilities: [
      { variant: 0, name: 'Torre del Oro Dash', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.52 },
      { variant: 1, name: 'Guadalquivir Broadside', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.74 },
      { variant: 2, name: 'Gilded Corsair Volley', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.56 },
      { variant: 3, name: 'River Surge Wave', minPhase: 2, maxPhase: 4, weight: 3, recoverSec: 0.84 },
      { variant: 4, name: 'Armada Golden Barrage', minPhase: 3, maxPhase: 4, weight: 3, windupMult: 1.05, recoverSec: 0.94 },
    ],
  },

  blacksmith_qasim: {
    id: 'blacksmith_qasim',
    phases: {
      1: {
        maxShieldArmor: 4,
        initialWeakness: 'heavy',
        weaknessRotation: ['heavy', 'slide', 'aerial'],
        shieldRegenDelay: 6.0,
        shatterCallout: 'TOLEDO STEEL GUARD BROKEN!',
        windupSec: 0.52,
        cooldownSec: 0.94,
        accentColor: '#F97316',
      },
      2: {
        maxShieldArmor: 5,
        initialWeakness: 'slide',
        weaknessRotation: ['slide', 'heavy', 'ranged'],
        shieldRegenDelay: 5.0,
        shatterCallout: 'CRUCIBLE IRON SHATTERED!',
        windupSec: 0.42,
        cooldownSec: 0.7,
        accentColor: '#FB923C',
      },
      3: {
        maxShieldArmor: 5,
        initialWeakness: 'heavy',
        weaknessRotation: ['heavy', 'ranged', 'slide', 'aerial'],
        shieldRegenDelay: 4.4,
        shatterCallout: 'FORGEMASTER AEGIS BROKEN!',
        windupSec: 0.34,
        cooldownSec: 0.48,
        accentColor: '#FACC15',
      },
      4: {
        maxShieldArmor: 5,
        initialWeakness: 'heavy',
        weaknessRotation: ['heavy', 'ranged', 'slide', 'aerial'],
        shieldRegenDelay: 4.2,
        shatterCallout: 'FORGEMASTER AEGIS BROKEN!',
        windupSec: 0.3,
        cooldownSec: 0.42,
        accentColor: '#FACC15',
      },
    },
    abilities: [
      { variant: 0, name: 'Toledo Forge Charge', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.54 },
      { variant: 1, name: 'Crucible Hammer Smash', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.76 },
      { variant: 2, name: 'Tempered Blade Volleys', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.56 },
      { variant: 3, name: 'Molten Quarry Array', minPhase: 2, maxPhase: 4, weight: 3, recoverSec: 0.84 },
      { variant: 4, name: 'Tagus Anvil Quake', minPhase: 3, maxPhase: 4, weight: 3, windupMult: 1.06, recoverSec: 0.92 },
    ],
  },

  sultan_nasr: {
    id: 'sultan_nasr',
    phases: {
      1: {
        maxShieldArmor: 6,
        initialWeakness: 'ranged',
        weaknessRotation: ['ranged', 'slide', 'aerial'],
        shieldRegenDelay: 4.8,
        shatterCallout: 'ROYAL AUTHORITY WARD BROKEN!',
        windupSec: 0.48,
        cooldownSec: 0.72,
        accentColor: '#BE123C',
      },
      2: {
        maxShieldArmor: 6,
        initialWeakness: 'aerial',
        weaknessRotation: ['aerial', 'ranged', 'heavy', 'slide'],
        shieldRegenDelay: 4.1,
        shatterCallout: "SULTAN'S WRATH BULWARK CRACKED!",
        windupSec: 0.42,
        cooldownSec: 0.56,
        accentColor: '#F59E0B',
      },
      3: {
        maxShieldArmor: 9,
        initialWeakness: 'heavy',
        weaknessRotation: ['heavy', 'aerial', 'slide', 'ranged'],
        shieldRegenDelay: 3.5,
        shatterCallout: 'RED ECLIPSE AEGIS SHATTERED!',
        windupSec: 0.36,
        cooldownSec: 0.42,
        accentColor: '#EF4444',
      },
      4: {
        maxShieldArmor: 9,
        initialWeakness: 'slide',
        weaknessRotation: ['slide', 'heavy', 'aerial', 'ranged'],
        shieldRegenDelay: 3.0,
        shatterCallout: 'FINAL DOMINION CROWN SHATTERED!',
        windupSec: 0.32,
        cooldownSec: 0.34,
        accentColor: '#FACC15',
      },
    },
    abilities: [
      { variant: 0, name: 'Royal Shockwave', minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.56 },
      { variant: 1, name: "King's Wrath", minPhase: 1, maxPhase: 4, weight: 2, recoverSec: 0.54 },
      { variant: 2, name: 'Imperial Barrier', minPhase: 1, maxPhase: 4, weight: 2, windupMult: 0.92, recoverSec: 0.68 },
      { variant: 3, name: 'Red Eclipse Decree', minPhase: 2, maxPhase: 4, weight: 3, windupMult: 1.0, recoverSec: 0.74 },
      { variant: 4, name: 'Crimson Judgment', minPhase: 3, maxPhase: 4, weight: 3, windupMult: 1.05, recoverSec: 0.84 },
      { variant: 5, name: 'Final Dominion', minPhase: 4, maxPhase: 4, weight: 4, windupMult: 1.12, recoverSec: 0.96 },
    ],
  },
};

function formatWeaknessLabel(w: BossWeakness): string {
  return w === 'ranged' ? 'BLADE' : w.toUpperCase();
}

export class BossAbilitySystem {
  static isLevantBoss(bossId?: BossId): bossId is LevantBossId {
    return (
      bossId === 'emir_sayf' ||
      bossId === 'guardian_quds' ||
      bossId === 'admiral_hiram' ||
      bossId === 'malik_petra' ||
      bossId === 'commander_zayd' ||
      bossId === 'al_mansur_cordoba' ||
      bossId === 'admiral_yazid' ||
      bossId === 'blacksmith_qasim' ||
      bossId === 'sultan_nasr'
    );
  }

  static getInitialSetup(bossId: LevantBossId): {
    shielded: boolean;
    maxShieldArmor: number;
    weakness: BossWeakness;
    activeAbilityName: string;
  } {
    const p1 = LEVANT_BOSS_PROFILES[bossId].phases[1];
    return {
      shielded: true,
      maxShieldArmor: p1.maxShieldArmor,
      weakness: p1.initialWeakness,
      activeAbilityName: LEVANT_BOSS_PROFILES[bossId].abilities[0]?.name ?? 'Guardian Stance',
    };
  }

  static getPhaseProfile(bossId: LevantBossId, phase: 1 | 2 | 3 | 4): PhaseShieldProfile {
    return LEVANT_BOSS_PROFILES[bossId].phases[phase];
  }

  static resolveShieldHit(
    world: WorldState,
    e: EnemyEntity,
    dmg: number,
    usedCounter: boolean,
    matchesWeakness: boolean,
    breaksGuard: boolean,
    cb: BossAbilityCallbacks
  ): { handled: boolean; finalDamage: number; bonusTag: string; checkPhaseTransition?: boolean } {
    if (!this.isLevantBoss(e.bossId)) {
      return { handled: false, finalDamage: dmg, bonusTag: '' };
    }

    const profile = this.getPhaseProfile(e.bossId, e.phase);
    if (!(e.shielded && e.shieldArmor > 0 && e.guardBrokenTimer <= 0)) {
      // Staggered bonus damage during shield-broken window
      if (e.guardBrokenTimer > 0) {
        return {
          handled: false,
          finalDamage: Math.round(dmg * 1.25),
          bonusTag: ' SHATTERED!',
        };
      }
      return { handled: false, finalDamage: dmg, bonusTag: '' };
    }
    // Flying bosses remain meaningfully damageable mid-air even while their ward is active
    if (e.isFlyingBoss && e.flightState === 'airborne') {
      e.shieldArmor = Math.max(0, e.shieldArmor - (matchesWeakness || usedCounter ? 1.6 : 0.65));
      if (e.shieldArmor <= 0) {
        e.guardBrokenTimer = 2.6;
        e.shieldRegenDuration = profile.shieldRegenDelay;
        e.shieldRegenTimer = profile.shieldRegenDelay;
        cb.addFloatingText(world, e.x + e.w * 0.5, e.y - 20, profile.shatterCallout, profile.accentColor, 16);
      }
      return {
        handled: false,
        finalDamage: Math.max(8, Math.round(dmg * (matchesWeakness ? 0.92 : 0.68))),
        bonusTag: matchesWeakness ? ' WING PIERCE' : '',
      };
    }

    const isActivelyDefending = Boolean(
      (e.bossId === 'commander_zayd' || e.bossId === 'sultan_nasr') && (e.defendTimer ?? 0) > 0
    );
    const playerCenter = world.player.x + world.player.w * 0.5;
    const bossCenter = e.x + e.w * 0.5;
    const attackingFromFront = (playerCenter < bossCenter && e.facing === -1) || (playerCenter > bossCenter && e.facing === 1);

    // Flank hits behind active shield stance bypass the defensive guard!
    if (isActivelyDefending && !attackingFromFront) {
      e.defendTimer = 0;
      e.shieldArmor = Math.max(0, e.shieldArmor - 1.5);
      e.activeAbilityName = e.bossId === 'sultan_nasr' ? 'Barrier Flanked!' : 'Guard Flanked!';
      return {
        handled: false,
        finalDamage: Math.round(dmg * 1.3),
        bonusTag: ' FLANK!',
      };
    }

    // Dynamic armor break power: Counter + Weakness shatters a full shield layer (or whole shield for standard Levant bosses)!
    const stanceMult = isActivelyDefending ? (matchesWeakness || breaksGuard || usedCounter ? 1.35 : 0.7) : 1;
    const armorBreakPower =
      ((usedCounter && matchesWeakness
        ? e.bossId === 'sultan_nasr'
          ? Math.min(e.shieldArmor, 3.15)
          : e.shieldArmor
        : matchesWeakness || usedCounter
        ? 2.5
        : breaksGuard
        ? 1.5
        : 0.45) + world.stats.armorBreakBonus) * stanceMult;

    const prevArmor = e.shieldArmor;
    e.shieldArmor = Math.max(0, e.shieldArmor - armorBreakPower);

    // Sultan Nasr Multi-Layer Shield Crack (every 3 pips forms a sacred ward layer)
    if (e.bossId === 'sultan_nasr' && e.shieldArmor > 0) {
      const prevLayer = Math.ceil(prevArmor / 3);
      const nextLayer = Math.ceil(e.shieldArmor / 3);
      const maxLayers = Math.max(1, Math.ceil(e.maxShieldArmor / 3));
      if (nextLayer < prevLayer) {
        const rot = profile.weaknessRotation;
        const curIdx = rot.indexOf((e.weakness as BossWeakness) || profile.initialWeakness);
        const nextWeakness = rot[(curIdx + 1) % rot.length] ?? profile.initialWeakness;
        e.weakness = nextWeakness;
        e.defendTimer = 0;
        e.hurtTimer = Math.max(e.hurtTimer, 0.14);
        world.hitstopTimer = 0.045;
        sound.shieldCrack();
        cb.addShake(world, 7, 0.18);
        cb.spawnParticles(world, bossCenter, e.y + e.h * 0.4, 1, '#FACC15', 30, 'ring', 0);
        cb.spawnParticles(world, bossCenter, e.y + e.h * 0.4, 14, profile.accentColor, 260, 'spark');
        cb.addFloatingText(
          world,
          bossCenter,
          e.y - 22,
          `LAYER ${nextLayer}/${maxLayers} LEFT · WEAK: ${formatWeaknessLabel(nextWeakness)}`,
          '#FACC15',
          15
        );
      }
    }

    if (e.shieldArmor <= 0) {
      // Shield Shatter Payoff!
      const shatterBurst = Math.min(110, Math.max(45, Math.round(e.maxHp * 0.04)));
      e.hp = Math.max(0, e.hp - shatterBurst);
      e.guardBrokenTimer = 3.8;
      e.defendTimer = 0;
      e.shieldRegenDuration = profile.shieldRegenDelay;
      e.shieldRegenTimer = profile.shieldRegenDelay;
      e.aiState = 'stunned';
      e.aiTimer = 1.65;
      e.activeAbilityName = e.bossId === 'sultan_nasr' ? 'All Layers Shattered · Punish!' : 'Guard Shattered · Punish!';

      world.player.special = Math.min(100, world.player.special + 18);
      world.hitstopTimer = 0.075;
      cb.addShake(world, 11, 0.28);
      sound.shieldCrack();
      cb.addFloatingText(
        world,
        e.x + e.w * 0.5,
        e.y - 26,
        `${profile.shatterCallout} (-${shatterBurst})`,
        profile.accentColor,
        18
      );
      cb.spawnParticles(world, e.x + e.w * 0.5, e.y + e.h * 0.4, 24, profile.accentColor, 360, 'spark');
      cb.spawnParticles(world, e.x + e.w * 0.5, e.y + e.h * 0.4, 1, '#FACC15', 34, 'ring', 0);

      if (e.hp <= 0) {
        cb.onBossDeath(world, e);
        return { handled: true, finalDamage: 0, bonusTag: '' };
      }

      return { handled: false, finalDamage: dmg, bonusTag: ' SHATTER!' };
    }

    // Shield absorbed partial hit and took armor pip damage
    const chipScale = isActivelyDefending
      ? matchesWeakness || breaksGuard
        ? 0.45
        : 0.2
      : matchesWeakness || breaksGuard
      ? 0.58
      : 0.32;
    const chipDmg = Math.max(4, Math.round(dmg * chipScale));
    e.hp -= chipDmg;
    e.hitFlashTimer = 0.1;
    sound.guardClang();
    cb.addFloatingText(
      world,
      e.x + e.w * 0.5,
      e.y - 12,
      isActivelyDefending
        ? e.bossId === 'sultan_nasr'
          ? `IMPERIAL BARRIER ${Math.ceil(e.shieldArmor)}/${e.maxShieldArmor} (-${chipDmg})`
          : `AEGIS DEFLECT ${Math.ceil(e.shieldArmor)}/${e.maxShieldArmor} (-${chipDmg})`
        : `GUARD ${Math.ceil(e.shieldArmor)}/${e.maxShieldArmor} (-${chipDmg})`,
      profile.accentColor,
      14
    );
    cb.spawnParticles(world, e.x + e.w * 0.5, e.y + e.h * 0.4, isActivelyDefending ? 14 : 9, '#FACC15', 240, 'spark');
    cb.addComboHit(world, 1);
    if (e.hp <= 0) {
      cb.onBossDeath(world, e);
      return { handled: true, finalDamage: chipDmg, bonusTag: '' };
    }
    return { handled: true, finalDamage: chipDmg, bonusTag: '', checkPhaseTransition: true };
  }

  static onPhaseTransition(
    world: WorldState,
    e: EnemyEntity,
    newPhase: 2 | 3 | 4,
    cb: BossAbilityCallbacks
  ) {
    if (!this.isLevantBoss(e.bossId)) return;
    const profile = this.getPhaseProfile(e.bossId, newPhase);
    e.maxShieldArmor = profile.maxShieldArmor;
    e.shielded = true;
    e.shieldArmor = profile.maxShieldArmor;
    e.guardBrokenTimer = 0;
    e.shieldRegenTimer = 0;
    e.shieldRegenDuration = profile.shieldRegenDelay;
    e.weakness = profile.initialWeakness;
    e.activeAbilityName = `Phase ${newPhase} Stance`;

    cb.addFloatingText(
      world,
      e.x + e.w * 0.5,
      e.y - 32,
      `SHIELD RE-FORGED · WEAK: ${formatWeaknessLabel(profile.initialWeakness)}`,
      profile.accentColor,
      16
    );
  }

  static tickUpdate(world: WorldState, e: EnemyEntity, dt: number, cb: BossAbilityCallbacks) {
    if (!this.isLevantBoss(e.bossId)) return;
    if (e.aiState === 'intro' || e.aiState === 'death') return;

    const profile = this.getPhaseProfile(e.bossId, e.phase);

    // Dynamic Shield Re-Forge after stagger window ends
    if ((!e.shielded || e.shieldArmor <= 0) && e.guardBrokenTimer <= 0) {
      if (e.shieldRegenTimer === undefined || e.shieldRegenTimer <= 0) {
        e.shieldRegenDuration = profile.shieldRegenDelay;
        e.shieldRegenTimer = profile.shieldRegenDelay;
      } else {
        const prev = e.shieldRegenTimer;
        e.shieldRegenTimer = Math.max(0, e.shieldRegenTimer - dt);

        if (prev > 1.2 && e.shieldRegenTimer <= 1.2) {
          cb.addFloatingText(world, e.x + e.w * 0.5, e.y - 20, 'RE-FORGING WARD...', profile.accentColor, 14);
          cb.spawnParticles(world, e.x + e.w * 0.5, e.y + e.h * 0.45, 10, profile.accentColor, 180, 'spark');
        }

        if (e.shieldRegenTimer <= 0 && (e.aiState === 'chase' || e.aiState === 'recover')) {
          const rot = profile.weaknessRotation;
          const curIdx = rot.indexOf((e.weakness as BossWeakness) || profile.initialWeakness);
          const nextWeakness = rot[(curIdx + 1) % rot.length] ?? profile.initialWeakness;

          e.maxShieldArmor = profile.maxShieldArmor;
          e.shielded = true;
          e.shieldArmor = profile.maxShieldArmor;
          e.weakness = nextWeakness;
          e.activeAbilityName = 'Ward Re-Forged';

          sound.guardClang();
          cb.addShake(world, 6, 0.18);
          cb.spawnParticles(world, e.x + e.w * 0.5, e.y + e.h * 0.45, 1, profile.accentColor, 32, 'ring', 0);
          cb.spawnParticles(world, e.x + e.w * 0.5, e.y + e.h * 0.45, 14, profile.accentColor, 260, 'spark');
          cb.addFloatingText(
            world,
            e.x + e.w * 0.5,
            e.y - 26,
            `WARD RE-FORGED · WEAK: ${formatWeaknessLabel(nextWeakness)}`,
            profile.accentColor,
            15
          );
        }
      }
    }
  }

  static selectNextAbility(e: EnemyEntity, randFn: () => number = Math.random): boolean {
    if (!this.isLevantBoss(e.bossId)) return false;

    const bossProfile = LEVANT_BOSS_PROFILES[e.bossId];
    const phaseProfile = bossProfile.phases[e.phase];
    const pool = bossProfile.abilities.filter(
      (ab) => e.phase >= ab.minPhase && e.phase <= ab.maxPhase
    );
    if (pool.length === 0) return false;

    const filtered = pool.length > 1 ? pool.filter((ab) => ab.variant !== e.lastAttackVariant) : pool;
    const totalWeight = filtered.reduce((acc, ab) => acc + ab.weight, 0);
    let roll = randFn() * totalWeight;
    let chosen = filtered[0];
    for (const ab of filtered) {
      roll -= ab.weight;
      if (roll <= 0) {
        chosen = ab;
        break;
      }
    }

    e.lastAttackVariant = chosen.variant;
    e.attackVariant = chosen.variant;
    e.activeAbilityName = chosen.name;
    e.aiState = 'windup';
    e.aiTimer = phaseProfile.windupSec * (chosen.windupMult ?? 1);
    e.vx = 0;
    return true;
  }

  static getRecoverDuration(e: EnemyEntity): number | null {
    if (!this.isLevantBoss(e.bossId)) return null;
    const def = LEVANT_BOSS_PROFILES[e.bossId].abilities.find((ab) => ab.variant === e.attackVariant);
    const base = def?.recoverSec ?? 0.65;
    const phaseScale = e.phase === 4 ? 0.72 : e.phase === 3 ? 0.82 : e.phase === 2 ? 0.92 : 1;
    return base * phaseScale;
  }

  static getChaseCooldown(e: EnemyEntity): number | null {
    if (!this.isLevantBoss(e.bossId)) return null;
    return this.getPhaseProfile(e.bossId, e.phase).cooldownSec;
  }

  static executeAbility(world: WorldState, e: EnemyEntity, cb: BossAbilityCallbacks): boolean {
    if (!this.isLevantBoss(e.bossId)) return false;

    const ex = e.x + e.w * 0.5;
    const ey = e.y + e.h * 0.5;
    const v = e.attackVariant;
    const p2p = e.phase >= 2;
    const p3 = e.phase >= 3;
    const p4 = e.phase === 4;
    const minX = world.mode === 'boss_rush' ? 40 : world.bossArenaX;
    const floorY = e.y + e.h;

    if (e.bossId === 'emir_sayf') {
      if (v === 0) {
        // Damascus Crescent Dash
        e.aiTimer = 0.5;
        e.vx = e.facing * (p3 ? 710 : p2p ? 620 : 530);
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'blade',
          x: ex + e.facing * 20,
          y: ey - 8,
          w: 24,
          h: 24,
          vx: e.facing * 490,
          vy: 0,
          damage: 22,
          life: 2.0,
          maxLife: 2.0,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#10B981',
        });
      } else if (v === 1) {
        // Scimitar Fan
        e.aiTimer = 0.44;
        const count = p3 ? 5 : p2p ? 4 : 3;
        for (let i = 0; i < count; i++) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'blade',
            x: ex + e.facing * 18,
            y: ey - 16 + i * 13,
            w: 24,
            h: 24,
            vx: e.facing * (450 + i * 42),
            vy: (i - (count - 1) * 0.5) * 44,
            damage: 23,
            life: 2.2,
            maxLife: 2.2,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#10B981',
          });
        }
      } else if (v === 2) {
        // Whirling Sand Leap
        e.aiTimer = 0.56;
        e.vy = -440;
        cb.addShake(world, 9, 0.22);
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 28,
            w: 32,
            h: 28,
            vx: dir * (p3 ? 540 : 460),
            vy: 0,
            damage: 24,
            life: 1.55,
            maxLife: 1.55,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#10B981',
          });
        }
      } else if (v === 3) {
        // Barada Noria Salvo
        e.aiTimer = 0.48;
        const count = p3 ? 4 : 3;
        for (let i = 0; i < count; i++) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'barrel',
            x: ex + e.facing * 16,
            y: e.y + 8,
            w: 26,
            h: 26,
            vx: e.facing * (270 + i * 115),
            vy: -340 - i * 45,
            damage: 24,
            life: 2.2,
            maxLife: 2.2,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#F59E0B',
          });
        }
      } else if (v === 4) {
        // Cross-Slash Mirage (Dash + Saffron Sunbeam Pillars)
        e.aiTimer = 0.52;
        e.vx = e.facing * 640;
        const beams = p3 ? 3 : 2;
        for (let i = 0; i < beams; i++) {
          const lx = Math.max(minX + 50, Math.min(world.width - 70, world.player.x - 90 + i * 130));
          cb.spawnTelegraph(world, 0.54, lx, 60, 34, floorY - 60, '#10B981', {
            kind: 'laser_beam',
            x: lx,
            y: 60,
            w: 34,
            h: floorY - 60,
            vx: 0,
            vy: 0,
            damage: 25,
            life: 0.45,
            color: '#10B981',
          });
        }
      } else {
        // Umayyad Whirlwind Cyclone (P3 Signature)
        e.aiTimer = 0.58;
        cb.addShake(world, 11, 0.28);
        for (const dir of [-1, 1] as const) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 28,
            w: 34,
            h: 28,
            vx: dir * 560,
            vy: 0,
            damage: 25,
            life: 1.65,
            maxLife: 1.65,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#34D399',
          });
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'blade',
            x: ex + dir * 18,
            y: ey - 14,
            w: 24,
            h: 24,
            vx: dir * 480,
            vy: -30,
            damage: 23,
            life: 2.0,
            maxLife: 2.0,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#FACC15',
          });
        }
      }
      return true;
    }

    if (e.bossId === 'guardian_quds') {
      if (v === 0) {
        // Rampart Shield Charge
        e.aiTimer = 0.54;
        e.vx = e.facing * (p3 ? 640 : p2p ? 560 : 490);
        if (p2p) {
          for (const dir of [-1, 1]) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'shockwave',
              x: ex,
              y: floorY - 28,
              w: 32,
              h: 28,
              vx: dir * 490,
              vy: 0,
              damage: 24,
              life: 1.5,
              maxLife: 1.5,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: '#FACC15',
            });
          }
        }
      } else if (v === 1) {
        // Limestone Pillar Drop
        e.aiTimer = 0.52;
        e.vy = -420;
        cb.addShake(world, 9, 0.24);
        const count = p3 ? 5 : p2p ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const dropX = Math.max(minX + 45, Math.min(world.width - 70, world.player.x - 160 + i * 95));
          cb.spawnTelegraph(world, 0.54, dropX, 65, 28, floorY - 65, '#FEF08A', {
            kind: 'stalactite',
            x: dropX,
            y: 60,
            w: 28,
            h: 40,
            vx: 0,
            vy: 540,
            damage: 24,
            life: 2.2,
            color: '#FACC15',
          });
        }
      } else if (v === 2) {
        // Sacred Light Volley
        e.aiTimer = 0.46;
        const count = p3 ? 4 : 3;
        for (let i = 0; i < count; i++) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'missile',
            x: ex + e.facing * 16,
            y: ey - 16 + i * 12,
            w: 26,
            h: 12,
            vx: e.facing * (470 + i * 50),
            vy: (i - (count - 1) * 0.5) * 38,
            damage: 24,
            life: 2.3,
            maxLife: 2.3,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#FACC15',
          });
        }
      } else if (v === 3) {
        // Solar Mirror Grid (P2+)
        e.aiTimer = 0.56;
        const count = p3 ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const lx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 130 + i * 115));
          cb.spawnTelegraph(world, 0.56, lx, 60, 34, floorY - 60, '#FACC15', {
            kind: 'laser_beam',
            x: lx,
            y: 60,
            w: 34,
            h: floorY - 60,
            vx: 0,
            vy: 0,
            damage: 25,
            life: 0.48,
            color: '#FACC15',
          });
        }
      } else {
        // Dome Sanctuary Judgment (P3 Signature)
        e.aiTimer = 0.6;
        cb.addShake(world, 11, 0.28);
        for (const offset of [-130, 0, 130]) {
          const lx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x + offset));
          cb.spawnTelegraph(world, 0.55, lx, 60, 34, floorY - 60, '#FEF08A', {
            kind: 'laser_beam',
            x: lx,
            y: 60,
            w: 34,
            h: floorY - 60,
            vx: 0,
            vy: 0,
            damage: 26,
            life: 0.5,
            color: '#F59E0B',
          });
        }
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 28,
            w: 34,
            h: 28,
            vx: dir * 530,
            vy: 0,
            damage: 25,
            life: 1.6,
            maxLife: 1.6,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#FACC15',
          });
        }
      }
      return true;
    }

    if (e.bossId === 'admiral_hiram') {
      if (v === 0) {
        // Cedar Gale Dash
        e.aiTimer = 0.5;
        e.vx = e.facing * (p3 ? 720 : p2p ? 630 : 540);
        world.projectiles.push({
          id: world.nextEntityId++,
          owner: 'enemy',
          kind: 'harpoon',
          x: ex + e.facing * 20,
          y: ey - 8,
          w: 28,
          h: 10,
          vx: e.facing * 510,
          vy: 0,
          damage: 23,
          life: 2.0,
          maxLife: 2.0,
          pierce: 1,
          hitIds: new Set(),
          rotation: 0,
          color: '#22C55E',
        });
      } else if (v === 1) {
        // Phoenician Harpoon Fan
        e.aiTimer = 0.44;
        const count = p3 ? 5 : p2p ? 4 : 3;
        for (let i = 0; i < count; i++) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'harpoon',
            x: ex + e.facing * 18,
            y: ey - 16 + i * 13,
            w: 28,
            h: 10,
            vx: e.facing * (485 + i * 40),
            vy: (i - (count - 1) * 0.5) * 40,
            damage: 23,
            life: 2.2,
            maxLife: 2.2,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#C084FC',
          });
        }
      } else if (v === 2) {
        // Coastal Cliff Barrage
        e.aiTimer = 0.54;
        const count = p3 ? 5 : p2p ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const tx = Math.max(minX + 45, Math.min(world.width - 70, world.player.x - 165 + i * 85));
          cb.spawnTelegraph(world, 0.52, tx, 75, 34, floorY - 75, '#22C55E', {
            kind: 'cannonball',
            x: tx + 3,
            y: 40,
            w: 28,
            h: 28,
            vx: 0,
            vy: p3 ? 195 : 165,
            damage: 24,
            life: 2.1,
            color: '#C084FC',
          });
        }
      } else if (v === 3) {
        // Byblos Typhoon Surge (P2+)
        e.aiTimer = 0.56;
        e.vy = -420;
        cb.addShake(world, 10, 0.24);
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 28,
            w: 32,
            h: 28,
            vx: dir * (p3 ? 560 : 490),
            vy: 0,
            damage: 25,
            life: 1.6,
            maxLife: 1.6,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#38BDF8',
          });
        }
      } else {
        // Cedar Canopy Storm (P3 Signature)
        e.aiTimer = 0.58;
        cb.addShake(world, 12, 0.28);
        for (const offset of [-130, 0, 130]) {
          const gx = Math.max(minX + 45, Math.min(world.width - 90, world.player.x + offset));
          cb.spawnTelegraph(world, 0.52, gx, floorY - 145, 48, 145, '#38BDF8', {
            kind: 'geyser',
            x: gx,
            y: floorY - 145,
            w: 48,
            h: 145,
            vx: 0,
            vy: 0,
            damage: 25,
            life: 0.78,
            color: '#22C55E',
          });
        }
      }
      return true;
    }

    if (e.bossId === 'malik_petra') {
      // malik_petra: Petra 4-Phase Tri-Region Climax
      if (v === 0) {
        // Siq Canyon Charge
        e.aiTimer = 0.52;
        e.vx = e.facing * (p4 ? 760 : p3 ? 670 : p2p ? 600 : 520);
        cb.addShake(world, 9, 0.24);
        if (p2p) {
          for (const dir of [-1, 1]) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'shockwave',
              x: ex,
              y: floorY - 28,
              w: 32,
              h: 28,
              vx: dir * (p4 ? 600 : 510),
              vy: 0,
              damage: 25,
              life: 1.6,
              maxLife: 1.6,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: p4 ? '#2DD4BF' : '#FB7185',
            });
          }
        }
      } else if (v === 1) {
        // Treasury Pillar Barrage
        e.aiTimer = 0.48;
        const count = p4 ? 5 : p3 ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const dropX = Math.max(minX + 45, Math.min(world.width - 70, world.player.x - 165 + i * 85));
          cb.spawnTelegraph(world, 0.5, dropX, 60, 26, floorY - 60, '#FB7185', {
            kind: 'stalactite',
            x: dropX,
            y: 55,
            w: 26,
            h: 40,
            vx: 0,
            vy: p4 ? 600 : 545,
            damage: 25,
            life: 2.2,
            color: '#FB7185',
          });
        }
      } else if (v === 2) {
        // Erzurum Glacial Storm (P2+)
        e.aiTimer = 0.5;
        const count = p4 ? 6 : p3 ? 5 : 4;
        for (let i = 0; i < count; i++) {
          const dropX = Math.max(minX + 45, Math.min(world.width - 70, world.player.x - 185 + i * 80));
          cb.spawnTelegraph(world, 0.5, dropX, 60, 26, floorY - 60, '#7DD3FC', {
            kind: 'ice_spike',
            x: dropX,
            y: 55,
            w: 24,
            h: 40,
            vx: -12,
            vy: p4 ? 620 : 560,
            damage: 25,
            life: 2.2,
            color: '#7DD3FC',
          });
        }
      } else if (v === 3) {
        // Pharos Sovereign Array (P3+)
        e.aiTimer = 0.54;
        const beams = p4 ? 4 : 3;
        for (let i = 0; i < beams; i++) {
          const lx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 125 + i * 115));
          cb.spawnTelegraph(world, 0.52, lx, 60, 36, floorY - 60, '#06B6D4', {
            kind: 'laser_beam',
            x: lx,
            y: 60,
            w: 36,
            h: floorY - 60,
            vx: 0,
            vy: 0,
            damage: 26,
            life: 0.48,
            color: '#06B6D4',
          });
        }
        const harpoons = p4 ? 4 : 3;
        for (let i = 0; i < harpoons; i++) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'harpoon',
            x: ex + e.facing * 18,
            y: ey - 14 + i * 12,
            w: 26,
            h: 10,
            vx: e.facing * (490 + i * 38),
            vy: (i - (harpoons - 1) * 0.5) * 34,
            damage: 24,
            life: 2.2,
            maxLife: 2.2,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#38BDF8',
          });
        }
      } else {
        // Tri-Region Convergence Finale (P4 <= 15% HP)
        e.aiTimer = 0.62;
        cb.addShake(world, 13, 0.34);
        for (const offset of [-140, 140]) {
          const sx = Math.max(minX + 45, Math.min(world.width - 70, world.player.x + offset));
          cb.spawnTelegraph(world, 0.5, sx, 60, 26, floorY - 60, '#7DD3FC', {
            kind: 'ice_spike',
            x: sx,
            y: 55,
            w: 24,
            h: 40,
            vx: 0,
            vy: 620,
            damage: 25,
            life: 2.2,
            color: '#7DD3FC',
          });
        }
        const beamX = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 18));
        cb.spawnTelegraph(world, 0.54, beamX, 60, 36, floorY - 60, '#2DD4BF', {
          kind: 'laser_beam',
          x: beamX,
          y: 60,
          w: 36,
          h: floorY - 60,
          vx: 0,
          vy: 0,
          damage: 26,
          life: 0.48,
          color: '#2DD4BF',
        });
        const geyserX = Math.max(minX + 55, Math.min(world.width - 95, ex - 24));
        cb.spawnTelegraph(world, 0.52, geyserX, floorY - 145, 48, 145, '#FB7185', {
          kind: 'geyser',
          x: geyserX,
          y: floorY - 145,
          w: 48,
          h: 145,
          vx: 0,
          vy: 0,
          damage: 25,
          life: 0.78,
          color: '#FB7185',
        });
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 28,
            w: 34,
            h: 28,
            vx: dir * 610,
            vy: 0,
            damage: 26,
            life: 1.65,
            maxLife: 1.65,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#2DD4BF',
          });
        }
      }
      return true;
    }

    if (e.bossId === 'commander_zayd') {
      // commander_zayd: Stage 18 Crimson Syndicate Fortress Supreme Commander
      if (v === 0) {
        // Basic Attack: Crimson Scimitar Slash / Phase 2+ Mirage Dash
        e.aiTimer = 0.46;
        e.vx = e.facing * (p4 ? 790 : p3 ? 700 : p2p ? 610 : 490);
        sound.swing(3);
        cb.addShake(world, p2p ? 7 : 5, 0.18);
        const dirs = p2p ? [-1, 1] : [e.facing];
        for (const dir of dirs) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'blade',
            x: ex + dir * 20,
            y: ey - 6,
            w: 24,
            h: 24,
            vx: dir * (p3 ? 520 : 450),
            vy: 0,
            damage: p3 ? 25 : 21,
            life: 1.9,
            maxLife: 1.9,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#DC2626',
          });
        }
      } else if (v === 1) {
        // Heavy Attack: Obsidian Vault Cleave (jump slam -> shockwave + clear punish window)
        e.aiTimer = 0.64;
        e.vy = -490;
        e.vx = e.facing * (p4 ? 460 : p3 ? 410 : 350);
        sound.dash();
        cb.spawnParticles(world, ex, floorY - 4, 14, '#DC2626', 240, 'spark', 120);
        const impactX = Math.max(minX + 55, Math.min(world.width - 75, ex + e.facing * 205));
        cb.spawnTelegraph(world, 0.5, impactX - 48, floorY - 38, 96, 38, '#EF4444');
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 30,
            w: 34,
            h: 30,
            vx: dir * (p4 ? 590 : p3 ? 510 : 430),
            vy: 0,
            damage: p3 ? 27 : 23,
            life: 1.55,
            maxLife: 1.55,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: p3 ? '#FACC15' : '#DC2626',
          });
        }
      } else if (v === 2) {
        // Special Ability: Syndicate Blade Fan (aimed crimson crescent salvo)
        e.aiTimer = 0.48;
        e.vx = -e.facing * 120;
        const count = p4 ? 5 : p3 ? 4 : 3;
        const px = world.player.x + world.player.w * 0.5;
        const py = world.player.y + world.player.h * 0.5;
        const baseAng = Math.atan2(py - ey, px - ex);
        sound.bladeThrow();
        for (let i = 0; i < count; i++) {
          const ang = baseAng + (i - (count - 1) * 0.5) * 0.2;
          const spd = 480 + i * 28;
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'blade',
            x: ex + e.facing * 18,
            y: ey - 14 + i * 8,
            w: 24,
            h: 24,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            damage: p3 ? 25 : 22,
            life: 2.1,
            maxLife: 2.1,
            pierce: 1,
            hitIds: new Set(),
            rotation: ang,
            color: i % 2 === 0 ? '#DC2626' : '#FACC15',
          });
        }
      } else if (v === 3) {
        // Special Ability (P2+): Sanctum Seal Array (telegraphed vertical crimson pillars)
        e.aiTimer = 0.56;
        const beams = p4 ? 5 : p3 ? 4 : 3;
        for (let i = 0; i < beams; i++) {
          const lx = Math.max(minX + 45, Math.min(world.width - 75, world.player.x - ((beams - 1) * 65) + i * 130));
          cb.spawnTelegraph(world, 0.52, lx, 60, 34, floorY - 60, '#DC2626', {
            kind: 'laser_beam',
            x: lx,
            y: 60,
            w: 34,
            h: floorY - 60,
            vx: 0,
            vy: 0,
            damage: p3 ? 27 : 24,
            life: 0.48,
            color: '#EF4444',
          });
        }
      } else if (v === 4) {
        // Heavy/Aerial Special (P3+): Crimson Wing Dive toward locked floor point -> Grounded Punish!
        const tx = e.diveTargetX ?? world.player.x + world.player.w * 0.5;
        const ty = e.diveTargetY ?? floorY - e.h;
        const ddx = tx - ex;
        const ddy = ty - e.y;
        const len = Math.max(1, Math.hypot(ddx, ddy));
        const diveSpeed = p4 ? 820 : 730;
        e.flightState = 'diving';
        e.vx = (ddx / len) * diveSpeed;
        e.vy = Math.max(290, (ddy / len) * diveSpeed);
        e.aiTimer = 0.92;
        sound.dash();
        cb.addShake(world, 8, 0.22);
      } else {
        // Ultimate Special Ability (P4 <= 15% HP): Tri-Region Crimson Cataclysm
        e.aiTimer = 0.64;
        e.vy = -120;
        cb.addShake(world, 14, 0.36);
        sound.climaxRoar();
        for (const offset of [-165, 0, 165]) {
          const sx = Math.max(minX + 45, Math.min(world.width - 70, world.player.x + offset));
          cb.spawnTelegraph(world, 0.54, sx, 60, 28, floorY - 60, '#FACC15', {
            kind: offset === 0 ? 'laser_beam' : 'ice_spike',
            x: sx,
            y: 55,
            w: offset === 0 ? 36 : 24,
            h: offset === 0 ? floorY - 55 : 40,
            vx: 0,
            vy: offset === 0 ? 0 : 630,
            damage: 28,
            life: offset === 0 ? 0.5 : 2.2,
            color: offset === 0 ? '#DC2626' : '#7DD3FC',
          });
        }
        const geyserX = Math.max(minX + 55, Math.min(world.width - 95, world.player.x - 24));
        cb.spawnTelegraph(world, 0.56, geyserX, floorY - 150, 50, 150, '#FACC15', {
          kind: 'geyser',
          x: geyserX,
          y: floorY - 150,
          w: 50,
          h: 150,
          vx: 0,
          vy: 0,
          damage: 27,
          life: 0.78,
          color: '#DC2626',
        });
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'blade',
            x: ex + dir * 20,
            y: ey - 10,
            w: 26,
            h: 26,
            vx: dir * 600,
            vy: -15,
            damage: 27,
            life: 2.0,
            maxLife: 2.0,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#FACC15',
          });
        }
      }
      return true;
    }

    if (e.bossId === 'al_mansur_cordoba') {
      // Chapter 19 Córdoba: Mezquita Archways & Crescent Blades
      if (v === 0) {
        // Mezquita Archway Charge
        e.aiTimer = 0.5;
        e.vx = e.facing * (p3 ? 690 : p2p ? 600 : 520);
        cb.addShake(world, 8, 0.2);
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 26,
            w: 30,
            h: 26,
            vx: dir * (p3 ? 520 : 440),
            vy: 0,
            damage: 22,
            life: 1.5,
            maxLife: 1.5,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#E11D48',
          });
        }
      } else if (v === 1) {
        // Caliphate Crescent Fan
        e.aiTimer = 0.46;
        const count = p3 ? 5 : p2p ? 4 : 3;
        for (let i = 0; i < count; i++) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'blade',
            x: ex + e.facing * 20,
            y: ey - 18 + i * 12,
            w: 24,
            h: 24,
            vx: e.facing * (480 + i * 38),
            vy: (i - (count - 1) * 0.5) * 42,
            damage: 22,
            life: 2.0,
            maxLife: 2.0,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#FACC15',
          });
        }
      } else if (v === 2) {
        // Cordoban Vault Leap
        e.aiTimer = 0.52;
        e.vy = -520;
        e.vx = e.facing * 410;
        cb.addShake(world, 8, 0.22);
        const dropX = Math.max(minX + 55, Math.min(world.width - 95, world.player.x - 20));
        cb.spawnTelegraph(world, 0.5, dropX, floorY - 140, 44, 140, '#E11D48', {
          kind: 'geyser',
          x: dropX,
          y: floorY - 140,
          w: 44,
          h: 140,
          vx: 0,
          vy: 0,
          damage: 24,
          life: 0.72,
          color: '#FB7185',
        });
      } else if (v === 3) {
        // Horseshoe Solar Pillars (P2+)
        e.aiTimer = 0.52;
        const beams = p3 ? 4 : 3;
        for (let i = 0; i < beams; i++) {
          const lx = Math.max(minX + 45, Math.min(world.width - 75, world.player.x - 145 + i * 115));
          cb.spawnTelegraph(world, 0.5, lx, 60, 34, floorY - 60, '#FB7185', {
            kind: 'laser_beam',
            x: lx,
            y: 60,
            w: 34,
            h: floorY - 60,
            vx: 0,
            vy: 0,
            damage: 24,
            life: 0.45,
            color: '#E11D48',
          });
        }
      } else {
        // Grand Archway Storm (P3+)
        e.aiTimer = 0.58;
        cb.addShake(world, 11, 0.28);
        for (let i = 0; i < 4; i++) {
          const sx = Math.max(minX + 50, Math.min(world.width - 80, world.player.x - 160 + i * 105));
          cb.spawnTelegraph(world, 0.52, sx, 60, 26, floorY - 60, '#FACC15', {
            kind: 'stalactite',
            x: sx,
            y: 55,
            w: 26,
            h: 40,
            vx: 0,
            vy: 560,
            damage: 25,
            life: 2.2,
            color: '#F59E0B',
          });
        }
      }
      return true;
    }

    if (e.bossId === 'admiral_yazid') {
      // Chapter 20 Seville: Guadalquivir Armada & Torre del Oro
      if (v === 0) {
        // Torre del Oro Dash
        e.aiTimer = 0.5;
        e.vx = e.facing * (p3 ? 710 : p2p ? 620 : 540);
        cb.addShake(world, 8, 0.22);
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 26,
            w: 32,
            h: 26,
            vx: dir * (p3 ? 540 : 460),
            vy: 0,
            damage: 23,
            life: 1.55,
            maxLife: 1.55,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#0EA5E9',
          });
        }
      } else if (v === 1) {
        // Guadalquivir Broadside
        e.aiTimer = 0.52;
        const shots = p3 ? 4 : 3;
        for (let i = 0; i < shots; i++) {
          const dropX = Math.max(minX + 45, Math.min(world.width - 75, world.player.x - 135 + i * 95));
          cb.spawnTelegraph(world, 0.5, dropX, 60, 28, floorY - 60, '#F59E0B', {
            kind: 'cannonball',
            x: dropX,
            y: 55,
            w: 26,
            h: 26,
            vx: (i % 2 === 0 ? -1 : 1) * 38,
            vy: p3 ? 520 : 460,
            damage: 24,
            life: 2.4,
            color: '#F59E0B',
          });
        }
      } else if (v === 2) {
        // Gilded Corsair Volley
        e.aiTimer = 0.46;
        const count = p3 ? 4 : 3;
        for (let i = 0; i < count; i++) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'harpoon',
            x: ex + e.facing * 20,
            y: ey - 16 + i * 12,
            w: 26,
            h: 10,
            vx: e.facing * (485 + i * 40),
            vy: (i - (count - 1) * 0.5) * 34,
            damage: 22,
            life: 2.1,
            maxLife: 2.1,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#FACC15',
          });
        }
      } else if (v === 3) {
        // River Surge Wave (P2+)
        e.aiTimer = 0.54;
        cb.addShake(world, 10, 0.24);
        for (const offset of [-115, 0, 115]) {
          const gx = Math.max(minX + 45, Math.min(world.width - 90, world.player.x + offset));
          cb.spawnTelegraph(world, 0.52, gx, floorY - 145, 48, 145, '#0EA5E9', {
            kind: 'geyser',
            x: gx,
            y: floorY - 145,
            w: 48,
            h: 145,
            vx: 0,
            vy: 0,
            damage: 25,
            life: 0.78,
            color: '#38BDF8',
          });
        }
      } else {
        // Armada Golden Barrage (P3+)
        e.aiTimer = 0.58;
        cb.addShake(world, 11, 0.28);
        for (let i = 0; i < 4; i++) {
          const lx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 150 + i * 105));
          cb.spawnTelegraph(world, 0.5, lx, 60, 32, floorY - 60, '#FACC15', {
            kind: 'laser_beam',
            x: lx,
            y: 60,
            w: 32,
            h: floorY - 60,
            vx: 0,
            vy: 0,
            damage: 25,
            life: 0.45,
            color: '#F59E0B',
          });
        }
      }
      return true;
    }

    if (e.bossId === 'blacksmith_qasim') {
      // Chapter 21 Toledo: Tagus Steel Forge & Crucible Anvil
      if (v === 0) {
        // Toledo Forge Charge
        e.aiTimer = 0.5;
        e.vx = e.facing * (p3 ? 720 : p2p ? 640 : 560);
        cb.addShake(world, 9, 0.22);
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 28,
            w: 34,
            h: 28,
            vx: dir * (p3 ? 560 : 480),
            vy: 0,
            damage: 24,
            life: 1.6,
            maxLife: 1.6,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#F97316',
          });
        }
      } else if (v === 1) {
        // Crucible Hammer Smash
        e.aiTimer = 0.54;
        e.vy = -440;
        cb.addShake(world, 11, 0.26);
        for (const offset of [-110, 110]) {
          const gx = Math.max(minX + 45, Math.min(world.width - 90, ex + offset));
          cb.spawnTelegraph(world, 0.5, gx, floorY - 145, 48, 145, '#F97316', {
            kind: 'geyser',
            x: gx,
            y: floorY - 145,
            w: 48,
            h: 145,
            vx: 0,
            vy: 0,
            damage: 25,
            life: 0.78,
            color: '#FB923C',
          });
        }
      } else if (v === 2) {
        // Tempered Blade Volleys
        e.aiTimer = 0.46;
        const count = p3 ? 5 : p2p ? 4 : 3;
        for (let i = 0; i < count; i++) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'blade',
            x: ex + e.facing * 20,
            y: ey - 20 + i * 12,
            w: 24,
            h: 24,
            vx: e.facing * (510 + i * 36),
            vy: (i - (count - 1) * 0.5) * 40,
            damage: 23,
            life: 2.1,
            maxLife: 2.1,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#E2E8F0',
          });
        }
      } else if (v === 3) {
        // Molten Quarry Array (P2+)
        e.aiTimer = 0.52;
        const count = p3 ? 5 : 4;
        for (let i = 0; i < count; i++) {
          const sx = Math.max(minX + 45, Math.min(world.width - 75, world.player.x - 160 + i * 85));
          cb.spawnTelegraph(world, 0.5, sx, 60, 26, floorY - 60, '#FB923C', {
            kind: 'stalactite',
            x: sx,
            y: 55,
            w: 26,
            h: 40,
            vx: 0,
            vy: 580,
            damage: 25,
            life: 2.2,
            color: '#F97316',
          });
        }
      } else {
        // Tagus Anvil Quake (P3+)
        e.aiTimer = 0.58;
        cb.addShake(world, 12, 0.3);
        for (let i = 0; i < 4; i++) {
          const lx = Math.max(minX + 40, Math.min(world.width - 70, world.player.x - 145 + i * 100));
          cb.spawnTelegraph(world, 0.5, lx, 60, 34, floorY - 60, '#FACC15', {
            kind: 'laser_beam',
            x: lx,
            y: 60,
            w: 34,
            h: floorY - 60,
            vx: 0,
            vy: 0,
            damage: 26,
            life: 0.46,
            color: '#F97316',
          });
        }
      }
      return true;
    }

    if (e.bossId === 'sultan_nasr') {
      // Stage 22 Alhambra Palace: Sultan Nasr 4-Phase Sovereign Finale
      if (v === 0) {
        // 1. Royal Shockwave: Sovereign leap-cleave into sweeping dual shockwaves + Phase 2+ trailing fissures
        e.aiTimer = 0.52;
        e.vy = -260;
        e.vx = e.facing * (p4 ? 540 : p3 ? 470 : 390);
        sound.swing(3);
        cb.addShake(world, 11, 0.25);
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 34,
            w: 40,
            h: 34,
            vx: dir * (p4 ? 720 : p3 ? 640 : p2p ? 570 : 500),
            vy: 0,
            damage: p4 ? 32 : p3 ? 29 : 26,
            life: 1.85,
            maxLife: 1.85,
            pierce: 2,
            hitIds: new Set(),
            rotation: 0,
            color: p4 ? '#FACC15' : '#BE123C',
          });
        }
        if (p2p) {
          const trailCount = p4 ? 3 : 2;
          for (let i = 0; i < trailCount; i++) {
            const gx = Math.max(minX + 45, Math.min(world.width - 90, ex + e.facing * (85 + i * 125) - 24));
            cb.spawnTelegraph(world, 0.54 + i * 0.08, gx, floorY - 145, 48, 145, '#FACC15', {
              kind: 'geyser',
              x: gx,
              y: floorY - 145,
              w: 48,
              h: 145,
              vx: 0,
              vy: 0,
              damage: p4 ? 30 : 26,
              life: 0.72,
              color: '#BE123C',
            });
          }
        }
      } else if (v === 1) {
        // 2. King's Wrath: Aggressive Nasrid blitz slash + fanned crescent blades (boomerangs in Phase 3+)
        e.aiTimer = 0.5;
        e.vx = e.facing * (p4 ? 860 : p3 ? 760 : p2p ? 680 : 590);
        sound.bladeThrow();
        cb.addShake(world, 9, 0.22);
        const count = p4 ? 6 : p3 ? 5 : p2p ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const isBoomerang = p3 && (i === 0 || i === count - 1);
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'blade',
            x: ex + e.facing * 24,
            y: ey - 22 + i * 12,
            w: 26,
            h: 26,
            vx: e.facing * (510 + i * 36),
            vy: (i - (count - 1) * 0.5) * 44,
            damage: p4 ? 30 : p3 ? 27 : 24,
            life: 2.25,
            maxLife: 2.25,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            boomerangReturn: isBoomerang,
            returnTimer: isBoomerang ? 0.65 : undefined,
            color: i % 2 === 0 ? '#FACC15' : '#FB7185',
          });
        }
      } else if (v === 2) {
        // 3. Imperial Barrier: Multi-layer shield fortification + telegraphed counter-ring + active defensive stance
        e.defendTimer = p4 ? 1.15 : p3 ? 1.25 : 1.45;
        if (e.shielded && e.shieldArmor > 0 && e.guardBrokenTimer <= 0) {
          e.shieldArmor = Math.min(e.maxShieldArmor, e.shieldArmor + 2);
        } else if (e.guardBrokenTimer <= 0) {
          e.shielded = true;
          e.shieldArmor = Math.max(3, Math.ceil(e.maxShieldArmor * 0.5));
        }
        e.vx = 0;
        e.aiTimer = 0.42;
        sound.nasrBarrier();
        cb.spawnParticles(world, ex, ey, 1, '#FACC15', 38, 'ring', 0);
        cb.spawnParticles(world, ex, ey, 18, '#FACC15', 260, 'spark');
        cb.addFloatingText(world, ex, e.y - 22, 'IMPERIAL BARRIER · FLANK OR HEAVY!', '#FACC15', 14);
        // Short-range warning repulse wave on cast completion
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex + dir * 24,
            y: floorY - 26,
            w: 30,
            h: 26,
            vx: dir * 360,
            vy: 0,
            damage: 20,
            life: 0.72,
            maxLife: 0.72,
            pierce: 1,
            hitIds: new Set(),
            rotation: 0,
            color: '#FACC15',
          });
        }
      } else if (v === 3) {
        // 4. Red Eclipse Decree (Phase 2+): Vertical Crimson Eclipse pillars with safe jump gaps + Sierra frost shards
        e.aiTimer = 0.56;
        e.vx = 0;
        sound.nasrEclipse();
        cb.addShake(world, 11, 0.28);
        cb.spawnParticles(world, ex, e.y - 16, 20, '#BE123C', 320, 'spark');
        const beams = p4 ? 6 : p3 ? 5 : 4;
        const gapStep = 148;
        const startX = world.player.x - ((beams - 1) * gapStep) * 0.5;
        for (let i = 0; i < beams; i++) {
          const lx = Math.max(minX + 40, Math.min(world.width - 75, startX + i * gapStep));
          cb.spawnTelegraph(world, 0.52, lx, 55, 36, floorY - 55, '#BE123C', {
            kind: 'laser_beam',
            x: lx,
            y: 55,
            w: 36,
            h: floorY - 55,
            vx: 0,
            vy: 0,
            damage: p4 ? 32 : p3 ? 29 : 26,
            life: 0.52,
            color: '#EF4444',
          });
        }
        // Accompanying Sierra Nevada Frost Shards offset inside the corridors
        const frostCount = p4 ? 4 : 3;
        for (let i = 0; i < frostCount; i++) {
          const sx = Math.max(minX + 45, Math.min(world.width - 75, world.player.x + (i - (frostCount - 1) * 0.5) * 155));
          cb.spawnTelegraph(world, 0.58, sx, 60, 26, floorY - 60, '#7DD3FC', {
            kind: 'ice_spike',
            x: sx,
            y: 55,
            w: 26,
            h: 40,
            vx: -10,
            vy: p4 ? 640 : 580,
            damage: 25,
            life: 2.1,
            color: '#7DD3FC',
          });
        }
      } else if (v === 4) {
        // 5. Crimson Judgment (Phase 3+): Royal sky-seal lock + sweeping Judgment Pillar + twin geysers + aimed blades
        e.aiTimer = 0.62;
        e.vy = -340;
        sound.nasrEclipse();
        cb.addShake(world, 14, 0.34);
        cb.spawnParticles(world, ex, ey, 24, '#FACC15', 350, 'spark');

        const lockX = Math.max(minX + 50, Math.min(world.width - 90, world.player.x - 10));
        cb.spawnTelegraph(world, 0.54, lockX - 6, 55, 50, floorY - 55, '#FACC15', {
          kind: 'laser_beam',
          x: lockX - 6,
          y: 55,
          w: 50,
          h: floorY - 55,
          vx: 0,
          vy: 0,
          damage: p4 ? 35 : 31,
          life: 0.54,
          color: '#BE123C',
        });
        for (const gOff of [-145, 145]) {
          const gx = Math.max(minX + 45, Math.min(world.width - 90, lockX + gOff));
          cb.spawnTelegraph(world, 0.56, gx, floorY - 155, 48, 155, '#FACC15', {
            kind: 'geyser',
            x: gx,
            y: floorY - 155,
            w: 48,
            h: 155,
            vx: 0,
            vy: 0,
            damage: 29,
            life: 0.78,
            color: '#BE123C',
          });
        }
        const px = world.player.x + world.player.w * 0.5;
        const py = world.player.y + world.player.h * 0.5;
        const baseAng = Math.atan2(py - ey, px - ex);
        for (let i = -1; i <= 1; i++) {
          const ang = baseAng + i * 0.24;
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'blade',
            x: ex + e.facing * 20,
            y: ey - 10,
            w: 26,
            h: 26,
            vx: Math.cos(ang) * 560,
            vy: Math.sin(ang) * 560,
            damage: 27,
            life: 2.1,
            maxLife: 2.1,
            pierce: 1,
            hitIds: new Set(),
            rotation: ang,
            color: '#FACC15',
          });
        }
      } else {
        // 6. Final Dominion (Phase 4 Ultimate): Levitating Nasrid Decree combining Solar/Eclipse Pillars, Shockwaves & Starburst
        e.aiTimer = 0.68;
        e.vy = -420;
        sound.nasrDominion();
        cb.addShake(world, 16, 0.42);
        cb.spawnParticles(world, ex, ey, 32, '#FACC15', 420, 'spark');
        cb.spawnParticles(world, ex, floorY - 8, 1, '#BE123C', 44, 'ring', 0);

        // Balanced alternating Solar / Eclipse beams across the arena (wide 120px safe lanes)
        for (const offset of [-230, -110, 0, 110, 230]) {
          const sx = Math.max(minX + 45, Math.min(world.width - 80, world.player.x + offset));
          const isSolar = Math.abs(offset) === 110;
          cb.spawnTelegraph(world, 0.6, sx, 55, isSolar ? 36 : 38, floorY - 55, isSolar ? '#FACC15' : '#EF4444', {
            kind: isSolar ? 'ice_spike' : 'laser_beam',
            x: sx,
            y: 55,
            w: isSolar ? 28 : 38,
            h: isSolar ? 44 : floorY - 55,
            vx: 0,
            vy: isSolar ? 650 : 0,
            damage: 33,
            life: isSolar ? 2.2 : 0.56,
            color: isSolar ? '#7DD3FC' : '#BE123C',
          });
        }

        // Dual Royal Shockwaves + 6-Blade Nasrid Crown Starburst
        for (const dir of [-1, 1]) {
          world.projectiles.push({
            id: world.nextEntityId++,
            owner: 'enemy',
            kind: 'shockwave',
            x: ex,
            y: floorY - 36,
            w: 44,
            h: 36,
            vx: dir * 720,
            vy: 0,
            damage: 33,
            life: 1.9,
            maxLife: 1.9,
            pierce: 2,
            hitIds: new Set(),
            rotation: 0,
            color: '#FACC15',
          });
          for (const vyArc of [-135, -45, 35]) {
            world.projectiles.push({
              id: world.nextEntityId++,
              owner: 'enemy',
              kind: 'blade',
              x: ex + dir * 24,
              y: ey - 14,
              w: 26,
              h: 26,
              vx: dir * 560,
              vy: vyArc,
              damage: 29,
              life: 2.2,
              maxLife: 2.2,
              pierce: 1,
              hitIds: new Set(),
              rotation: 0,
              color: vyArc === -45 ? '#FACC15' : '#BE123C',
            });
          }
        }
      }
      return true;
    }

    return false;
  }
}
