import { ARTIFACT_DEFS, CITY_MAP } from './data';
import { CityId, EnvZone, FieldShrine, HazardRect, LevelBlueprint } from './types';

export function buildStoryLevel(cityId: CityId): LevelBlueprint {
  return decorateCityExpedition(extendCityExpedition(buildRawStoryLevel(cityId)));
}

function extendCityExpedition(bp: LevelBlueprint): LevelBlueprint {
  // Expand every campaign map with a +2,400px Siege Frontier & Secret Skyway block right before the Boss Deck
  const EXT = 2400;
  const solidDecks = bp.platforms.filter((p) => p.type === 'solid').sort((a, b) => a.x - b.x);
  const bossDeck =
    solidDecks.find((p) => p.x <= bp.bossArenaX + 40 && p.x + p.w >= bp.bossArenaX + 200) ??
    solidDecks[solidDecks.length - 1];
  if (!bossDeck) return bp;

  const shiftFromX = bossDeck.x - 10;
  const frontierStart = bossDeck.x;
  const baseY = bossDeck.y;
  const pitY = bp.height - 62;
  const city = CITY_MAP[bp.cityId];
  const isWaterCity =
    bp.cityId === 'istanbul' ||
    bp.cityId === 'antalya' ||
    bp.cityId === 'izmir' ||
    bp.cityId === 'alexandria' ||
    bp.cityId === 'aswan' ||
    bp.cityId === 'beirut' ||
    bp.cityId === 'seville';
  const hazardType = isWaterCity
    ? 'water'
    : bp.cityId === 'cappadocia' || bp.cityId === 'petra' || bp.cityId === 'crimson_sanctum' || bp.cityId === 'toledo'
    ? 'lava_crystal'
    : 'spikes';

  const shiftX = (x: number) => (x >= shiftFromX ? x + EXT : x);

  const shiftedPlatforms: LevelBlueprint['platforms'] = bp.platforms.map((p) => ({
    ...p,
    x: shiftX(p.x),
    waypoints: p.waypoints ? p.waypoints.map((wp) => ({ ...wp, x: shiftX(wp.x) })) : undefined,
    pivotX: p.pivotX !== undefined ? shiftX(p.pivotX) : undefined,
    targetX: p.targetX !== undefined ? shiftX(p.targetX) : undefined,
  }));
  const shiftedHazards: HazardRect[] = bp.hazards.map((h) => ({
    ...h,
    x: shiftX(h.x),
    originX: h.originX !== undefined ? shiftX(h.originX) : undefined,
  }));
  const shiftedLadders = bp.ladders.map((l) => ({
    ...l,
    x: shiftX(l.x),
  }));
  const shiftedProps = bp.props.map((pr) => ({
    ...pr,
    x: shiftX(pr.x),
  }));
  const shiftedCheckpoints = bp.checkpoints.map((cp) => ({
    ...cp,
    x: shiftX(cp.x),
  }));
  const shiftedSpawns = bp.enemySpawns.map((sp) => ({
    ...sp,
    x: shiftX(sp.x),
  }));
  const shiftedTriggers = (bp.triggers ?? []).map((tr) => ({
    ...tr,
    x: shiftX(tr.x),
  }));
  const shiftedDynamicObjects = (bp.dynamicObjects ?? []).map((obj) => ({
    ...obj,
    x: shiftX(obj.x),
  }));

  let nextPropId = shiftedProps.reduce((m, p) => Math.max(m, p.id), 0) + 1;
  let nextDynId = shiftedDynamicObjects.reduce((m, d) => Math.max(m, d.id), 0) + 1;

  // Frontier & Siege Ascent Platforms (frontierStart .. frontierStart + 2400)
  shiftedPlatforms.push(
    // 1. Siege Bastion Gatehouse + Rolling-Barrel Rampart Slope
    { x: frontierStart, y: baseY, w: 760, h: bp.height - baseY, type: 'solid' },
    {
      x: frontierStart + 24,
      y: baseY - 44,
      w: 145,
      h: 44,
      type: 'slope',
      slopeDir: 'up_left',
      slopeRise: 44,
      surface: 'stone',
    },
    { x: frontierStart + 220, y: baseY - 130, w: 220, h: 22, type: 'oneway', surface: 'wood' },
    { x: frontierStart + 630, y: baseY - 22, w: 105, h: 22, type: 'bouncy' },
    { x: frontierStart + 470, y: baseY - 255, w: 210, h: 20, type: 'oneway', surface: 'wood' },
    // 2. Chasm Crossing (crumble + pendulum swing + falling block + moving shuttle)
    { x: frontierStart + 845, y: baseY - 25, w: 135, h: 22, type: 'crumble' },
    {
      x: frontierStart + 995,
      y: baseY - 78,
      w: 120,
      h: 20,
      type: 'swing',
      pivotX: frontierStart + 1055,
      pivotY: baseY - 216,
      swingLength: 138,
      swingAmplitude: 0.44,
      swingSpeed: 1.65,
      surface: 'wood',
    },
    {
      x: frontierStart + 1145,
      y: baseY - 30,
      w: 118,
      h: 22,
      type: 'falling',
      surface: 'metal',
    },
    {
      x: frontierStart + 1280,
      y: baseY - 42,
      w: 135,
      h: 22,
      type: 'moving',
      moveAxis: 'x',
      moveRange: 80,
      moveSpeed: 1.75,
      surface: 'metal',
    },
    // 3. Upper Rampart Gauntlet
    { x: frontierStart + 1440, y: baseY - 12, w: 720, h: bp.height - (baseY - 12), type: 'solid' },
    { x: frontierStart + 1700, y: baseY - 148, w: 230, h: 22, type: 'oneway', surface: 'wood' },
    // 4. Final Approach Waypoint Shuttle into Boss Deck
    {
      x: frontierStart + 2195,
      y: baseY - 28,
      w: 145,
      h: 22,
      type: 'path',
      moveSpeed: 92,
      surface: 'metal',
      waypoints: [
        { x: frontierStart + 2195, y: baseY - 28 },
        { x: frontierStart + 2245, y: baseY - 62 },
      ],
    }
  );

  shiftedDynamicObjects.push(
    {
      id: nextDynId++,
      kind: 'rolling_barrel',
      x: frontierStart + 36,
      y: baseY - 82,
      w: 36,
      h: 36,
      mass: 1.0,
    },
    {
      id: nextDynId++,
      kind: 'falling_weight',
      x: frontierStart + 1628,
      y: baseY - 242,
      w: 46,
      h: 46,
      mass: 3.2,
      patrolTriggerWidth: 115,
      damage: 30,
    }
  );

  shiftedLadders.push({
    x: frontierStart + 250,
    y: baseY - 130,
    w: 40,
    h: 130,
  });

  shiftedHazards.push(
    { x: frontierStart + 760, y: pitY, w: 680, h: 62, type: hazardType, damage: 24 },
    { x: frontierStart + 2160, y: pitY, w: 240, h: 62, type: hazardType, damage: 24 }
  );

  shiftedProps.push(
    { id: nextPropId++, x: frontierStart + 540, y: baseY - 295, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'gem' },
    { id: nextPropId++, x: frontierStart + 1540, y: baseY - 52, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
    { id: nextPropId++, x: frontierStart + 1820, y: baseY - 188, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' }
  );

  // Add frontier checkpoint before the pre-boss checkpoint (which remains last for Citadel War Shrine)
  const lastCp = shiftedCheckpoints.pop();
  shiftedCheckpoints.push({ x: frontierStart + 1495, y: baseY - 12, activated: false });
  if (lastCp) shiftedCheckpoints.push(lastCp);

  // Insert Frontier elites/guards right before any boss spawn at the tail
  const bossIdx = shiftedSpawns.findIndex((sp) => sp.kind === 'boss');
  const frontierSpawns = [
    { x: frontierStart + 340, y: baseY - 72, kind: 'warden' as const, patrolRange: 130, weakness: 'heavy' as const },
    { x: frontierStart + 590, y: baseY - 70, kind: 'fast' as const, patrolRange: 130, weakness: 'slide' as const },
    { x: frontierStart + 1650, y: baseY - 76, kind: 'elite' as const, patrolRange: 150 },
    { x: frontierStart + 1800, y: baseY - 208, kind: 'sniper' as const, patrolRange: 95, weakness: 'ranged' as const },
    { x: frontierStart + 1960, y: baseY - 72, kind: 'bomber' as const, patrolRange: 120 },
  ];
  if (bossIdx >= 0) {
    shiftedSpawns.splice(bossIdx, 0, ...frontierSpawns);
  } else {
    shiftedSpawns.push(...frontierSpawns);
  }

  shiftedTriggers.push({
    x: frontierStart + 40,
    text: `Siege Frontier · Breach the final defenses before ${city?.bossName ?? 'the Guardian'}!`,
  });

  return {
    ...bp,
    width: bp.width + EXT,
    goalX: bp.goalX + EXT,
    bossArenaX: bp.bossArenaX + EXT,
    platforms: shiftedPlatforms,
    dynamicObjects: shiftedDynamicObjects,
    ladders: shiftedLadders,
    hazards: shiftedHazards,
    props: shiftedProps,
    checkpoints: shiftedCheckpoints,
    enemySpawns: shiftedSpawns,
    triggers: shiftedTriggers,
  };
}

function buildRawStoryLevel(cityId: CityId): LevelBlueprint {
  switch (cityId) {
    case 'istanbul':
      return {
        cityId: 'istanbul',
        width: 9200,
        height: 760,
        spawn: { x: 110, y: 460 },
        goalX: 9120,
        subBossArenaX: 4380,
        subBossSpawn: {
          x: 5180,
          y: 460,
          name: 'Bazaar Enforcer',
          title: 'Grand Bazaar Iron Guard',
          variant: 'enforcer',
          weakness: 'heavy',
        },
        bossArenaX: 8040,
        platforms: [
          // ACT I: Grand Bazaar Rooftops & Alleys (0 -> 3900)
          { x: 0, y: 540, w: 760, h: 220, type: 'solid' },
          { x: 240, y: 518, w: 110, h: 22, type: 'bouncy' },
          { x: 380, y: 395, w: 200, h: 20, type: 'oneway' },
          { x: 600, y: 295, w: 190, h: 20, type: 'oneway' },

          { x: 890, y: 540, w: 720, h: 220, type: 'solid' },
          { x: 980, y: 425, w: 130, h: 20, type: 'bouncy' },
          { x: 1140, y: 300, w: 340, h: 22, type: 'oneway' },

          { x: 1730, y: 490, w: 580, h: 270, type: 'solid' },
          { x: 1860, y: 365, w: 240, h: 20, type: 'oneway' },

          { x: 2430, y: 550, w: 660, h: 210, type: 'solid' },
          { x: 2530, y: 425, w: 210, h: 20, type: 'oneway' },
          { x: 2780, y: 325, w: 220, h: 20, type: 'oneway' },

          {
            x: 3170,
            y: 500,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 140,
            moveSpeed: 1.5,
          },
          { x: 3500, y: 540, w: 520, h: 220, type: 'solid' },
          { x: 3660, y: 415, w: 200, h: 20, type: 'oneway' },

          // ACT II: Spice Docks & Sub-Boss Arena (4140 -> 6650)
          { x: 4140, y: 515, w: 150, h: 22, type: 'crumble' },
          // Sub-Boss Courtyard (4320..5660)
          { x: 4320, y: 540, w: 1340, h: 220, type: 'solid' },
          { x: 4520, y: 405, w: 180, h: 20, type: 'oneway' },
          { x: 5220, y: 405, w: 180, h: 20, type: 'oneway' },

          { x: 5790, y: 520, w: 680, h: 240, type: 'solid' },
          { x: 5900, y: 498, w: 110, h: 22, type: 'bouncy' },
          { x: 6040, y: 350, w: 260, h: 22, type: 'oneway' },
          { x: 6340, y: 250, w: 200, h: 22, type: 'oneway' },

          // ACT III: Golden Horn Warehouses & Pier Approach (6600 -> 9200)
          {
            x: 6560,
            y: 495,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 95,
            moveSpeed: 1.7,
          },
          { x: 6840, y: 540, w: 640, h: 220, type: 'solid' },
          { x: 6980, y: 410, w: 220, h: 20, type: 'oneway' },
          { x: 7590, y: 505, w: 150, h: 22, type: 'crumble' },
          { x: 7810, y: 540, w: 1390, h: 220, type: 'solid' },
          // Final Boss Pier Flanking Decks
          { x: 8180, y: 405, w: 170, h: 20, type: 'oneway' },
          { x: 8850, y: 405, w: 170, h: 20, type: 'oneway' },
        ],
        ladders: [
          { x: 1890, y: 365, w: 40, h: 125 },
          { x: 2570, y: 425, w: 40, h: 125 },
          { x: 7020, y: 410, w: 40, h: 130 },
        ],
        hazards: [
          { x: 760, y: 710, w: 130, h: 50, type: 'water', damage: 24 },
          { x: 1610, y: 710, w: 120, h: 50, type: 'water', damage: 24 },
          { x: 2310, y: 710, w: 120, h: 50, type: 'water', damage: 24 },
          { x: 3090, y: 710, w: 410, h: 50, type: 'water', damage: 24 },
          { x: 4020, y: 710, w: 300, h: 50, type: 'water', damage: 24 },
          { x: 5660, y: 710, w: 130, h: 50, type: 'water', damage: 24 },
          { x: 6470, y: 710, w: 370, h: 50, type: 'water', damage: 24 },
          { x: 7480, y: 710, w: 330, h: 50, type: 'water', damage: 24 },
        ],
        props: [
          { id: 1, x: 440, y: 500, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 660, y: 255, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 1080, y: 500, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 2120, y: 450, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 5, x: 3740, y: 375, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 6, x: 5810, y: 480, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
          { id: 7, x: 6410, y: 210, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 8, x: 7180, y: 500, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 9, x: 7340, y: 500, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 10, x: 7920, y: 500, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 1780, y: 490, activated: false },
          { x: 3560, y: 540, activated: false },
          { x: 5840, y: 520, activated: false },
          { x: 7870, y: 540, activated: false },
        ],
        enemySpawns: [
          { x: 540, y: 500, kind: 'melee', patrolRange: 140 },
          { x: 1040, y: 500, kind: 'melee', patrolRange: 150 },
          { x: 1320, y: 500, kind: 'fast', patrolRange: 160, weakness: 'slide' },
          { x: 1410, y: 250, kind: 'ranged', patrolRange: 90 },
          { x: 1980, y: 440, kind: 'melee', patrolRange: 140 },
          { x: 2140, y: 340, kind: 'flying', patrolRange: 160, weakness: 'aerial' },
          { x: 2660, y: 500, kind: 'heavy', patrolRange: 130, weakness: 'heavy' },
          { x: 2880, y: 270, kind: 'ranged', patrolRange: 90 },
          { x: 3740, y: 490, kind: 'fast', patrolRange: 150, weakness: 'slide' },
          { x: 3890, y: 490, kind: 'elite', patrolRange: 130 },
          { x: 6120, y: 470, kind: 'heavy', patrolRange: 140, weakness: 'heavy' },
          { x: 6260, y: 300, kind: 'ranged', patrolRange: 110 },
          { x: 7020, y: 490, kind: 'elite', patrolRange: 160 },
          { x: 7220, y: 360, kind: 'flying', patrolRange: 180, weakness: 'aerial' },
          { x: 7320, y: 490, kind: 'fast', patrolRange: 140 },
          { x: 8740, y: 460, kind: 'boss', bossId: 'korsan_demir' },
        ],
        triggers: [
          { x: 160, text: 'Act I · Grand Bazaar — Launch enemies with Up+Attack for Air Combos!' },
          { x: 2450, text: 'Dodge incoming strikes to trigger a Shadow Evade Counter!' },
          { x: 4320, text: 'Act II · Bazaar Enforcer blocks the Spice Docks!' },
          { x: 6850, text: 'Act III · Golden Horn Warehouses — Final stretch to the Pier!' },
          { x: 8000, text: 'Bosphorus Pier · Korsan Reis Demir awaits!' },
        ],
      };

    case 'cappadocia':
      return {
        cityId: 'cappadocia',
        width: 9600,
        height: 800,
        spawn: { x: 110, y: 440 },
        goalX: 9520,
        subBossArenaX: 4620,
        subBossSpawn: {
          x: 5460,
          y: 460,
          name: 'Tuff Sentinel',
          title: 'Cavern Gatekeeper',
          variant: 'sentinel',
          weakness: 'heavy',
        },
        bossArenaX: 8420,
        platforms: [
          // ACT I: Fairy Chimneys & Crumbling Bridges
          { x: 0, y: 520, w: 720, h: 280, type: 'solid' },
          { x: 420, y: 395, w: 190, h: 22, type: 'oneway' },
          { x: 810, y: 500, w: 150, h: 22, type: 'crumble' },
          { x: 1040, y: 470, w: 150, h: 22, type: 'crumble' },
          { x: 1270, y: 490, w: 640, h: 310, type: 'solid' },
          { x: 1400, y: 360, w: 250, h: 22, type: 'oneway' },
          { x: 1560, y: 245, w: 200, h: 22, type: 'oneway' },
          { x: 2020, y: 600, w: 940, h: 200, type: 'solid' },
          { x: 2150, y: 470, w: 180, h: 22, type: 'oneway' },
          { x: 2430, y: 385, w: 200, h: 22, type: 'oneway' },
          { x: 2740, y: 578, w: 120, h: 22, type: 'bouncy' },
          { x: 3040, y: 490, w: 740, h: 310, type: 'solid' },
          { x: 3200, y: 360, w: 200, h: 22, type: 'oneway' },

          // ACT II: Subterranean Geyser Chasm & Sub-Boss Arena
          {
            x: 3870,
            y: 500,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 145,
            moveSpeed: 1.7,
          },
          { x: 4200, y: 510, w: 260, h: 290, type: 'solid' },
          { x: 4560, y: 520, w: 1340, h: 280, type: 'solid' },
          { x: 4760, y: 390, w: 180, h: 22, type: 'oneway' },
          { x: 5480, y: 390, w: 180, h: 22, type: 'oneway' },

          // ACT III: Obsidian Mines & Lava Spires
          { x: 6000, y: 520, w: 680, h: 280, type: 'solid' },
          { x: 6160, y: 390, w: 200, h: 22, type: 'oneway' },
          { x: 6420, y: 275, w: 180, h: 22, type: 'oneway' },
          { x: 6780, y: 495, w: 150, h: 22, type: 'crumble' },
          { x: 7020, y: 465, w: 150, h: 22, type: 'crumble' },
          { x: 7260, y: 540, w: 680, h: 260, type: 'solid' },
          { x: 7450, y: 518, w: 120, h: 22, type: 'bouncy' },
          {
            x: 8030,
            y: 500,
            w: 150,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 105,
            moveSpeed: 1.9,
          },
          { x: 8280, y: 540, w: 1320, h: 260, type: 'solid' },
          { x: 8540, y: 405, w: 170, h: 22, type: 'oneway' },
          { x: 9160, y: 405, w: 170, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1440, y: 360, w: 40, h: 130 },
          { x: 2190, y: 470, w: 40, h: 130 },
          { x: 6200, y: 390, w: 40, h: 130 },
        ],
        hazards: [
          { x: 720, y: 740, w: 550, h: 60, type: 'lava_crystal', damage: 26 },
          { x: 1910, y: 740, w: 110, h: 60, type: 'spikes', damage: 22 },
          { x: 2340, y: 582, w: 150, h: 18, type: 'spikes', damage: 18 },
          { x: 2960, y: 740, w: 80, h: 60, type: 'spikes', damage: 22 },
          { x: 3780, y: 740, w: 420, h: 60, type: 'lava_crystal', damage: 26 },
          { x: 4460, y: 740, w: 100, h: 60, type: 'spikes', damage: 22 },
          { x: 5900, y: 740, w: 100, h: 60, type: 'spikes', damage: 22 },
          { x: 6680, y: 740, w: 580, h: 60, type: 'lava_crystal', damage: 28 },
          { x: 7940, y: 740, w: 340, h: 60, type: 'lava_crystal', damage: 28 },
        ],
        props: [
          { id: 1, x: 520, y: 480, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 1620, y: 205, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 2240, y: 560, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 3260, y: 320, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 5, x: 4280, y: 470, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 6, x: 6480, y: 235, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 7680, y: 500, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 8, x: 8340, y: 500, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2060, y: 600, activated: false },
          { x: 4240, y: 510, activated: false },
          { x: 6050, y: 520, activated: false },
          { x: 8320, y: 540, activated: false },
        ],
        enemySpawns: [
          { x: 500, y: 460, kind: 'fast', patrolRange: 140 },
          { x: 1480, y: 440, kind: 'heavy', patrolRange: 130, weakness: 'heavy' },
          { x: 1640, y: 340, kind: 'flying', patrolRange: 180, weakness: 'aerial' },
          { x: 2180, y: 550, kind: 'melee', patrolRange: 150 },
          { x: 2540, y: 550, kind: 'ranged', patrolRange: 110 },
          { x: 3360, y: 440, kind: 'elite', patrolRange: 150 },
          { x: 3560, y: 350, kind: 'flying', patrolRange: 170 },
          { x: 6260, y: 460, kind: 'heavy', patrolRange: 130, weakness: 'heavy' },
          { x: 6520, y: 460, kind: 'ranged', patrolRange: 110 },
          { x: 7420, y: 490, kind: 'elite', patrolRange: 150 },
          { x: 7740, y: 390, kind: 'flying', patrolRange: 180, weakness: 'aerial' },
          { x: 9040, y: 460, kind: 'boss', bossId: 'tas_golem' },
        ],
        triggers: [
          { x: 180, text: 'Act I · Fairy Chimneys — Crumbling tuff bridges lie ahead!' },
          { x: 2080, text: 'Subterranean Caverns — Crystal geysers launch you upward!' },
          { x: 4580, text: 'Act II · Tuff Sentinel guards the Cavern Vault!' },
          { x: 6040, text: 'Act III · Obsidian Mines — Ascend toward the Golem Sanctum!' },
          { x: 8380, text: 'Obsidian Sanctum · Taş Golem Karakuş awakens!' },
        ],
      };

    case 'antalya':
      return {
        cityId: 'antalya',
        width: 9800,
        height: 760,
        spawn: { x: 110, y: 440 },
        goalX: 9720,
        subBossArenaX: 4720,
        subBossSpawn: {
          x: 5560,
          y: 440,
          name: 'Harbor Harpooner',
          title: 'Sea Bastion Lieutenant',
          variant: 'harpooner',
          weakness: 'slide',
        },
        bossArenaX: 8620,
        platforms: [
          // ACT I: Sunlit Marble Ruins & Piers
          { x: 0, y: 520, w: 740, h: 240, type: 'solid' },
          { x: 360, y: 395, w: 190, h: 22, type: 'oneway' },
          { x: 840, y: 520, w: 280, h: 22, type: 'oneway' },
          {
            x: 1200,
            y: 490,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 140,
            moveSpeed: 1.7,
          },
          { x: 1500, y: 520, w: 620, h: 240, type: 'solid' },
          { x: 1640, y: 390, w: 180, h: 22, type: 'oneway' },
          { x: 1840, y: 275, w: 180, h: 22, type: 'oneway' },
          { x: 2240, y: 500, w: 680, h: 260, type: 'solid' },
          { x: 2400, y: 478, w: 120, h: 22, type: 'bouncy' },
          { x: 2560, y: 330, w: 240, h: 22, type: 'oneway' },
          { x: 3030, y: 520, w: 200, h: 22, type: 'crumble' },
          { x: 3320, y: 490, w: 240, h: 22, type: 'oneway' },
          { x: 3650, y: 520, w: 620, h: 240, type: 'solid' },

          // ACT II: Sea Bastion & Sub-Boss Pier
          { x: 4380, y: 505, w: 170, h: 22, type: 'oneway' },
          { x: 4660, y: 520, w: 1340, h: 240, type: 'solid' },
          { x: 4860, y: 390, w: 170, h: 22, type: 'oneway' },
          { x: 5600, y: 390, w: 170, h: 22, type: 'oneway' },

          // ACT III: Tempest Breakwater & Flagship Approach
          { x: 6120, y: 510, w: 720, h: 250, type: 'solid' },
          { x: 6320, y: 375, w: 220, h: 22, type: 'oneway' },
          { x: 6600, y: 265, w: 200, h: 22, type: 'oneway' },
          {
            x: 6930,
            y: 490,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 150,
            moveSpeed: 1.9,
          },
          { x: 7280, y: 520, w: 640, h: 240, type: 'solid' },
          { x: 7420, y: 498, w: 120, h: 22, type: 'bouncy' },
          { x: 7620, y: 345, w: 220, h: 22, type: 'oneway' },
          { x: 8020, y: 505, w: 170, h: 22, type: 'crumble' },
          { x: 8280, y: 530, w: 1520, h: 230, type: 'solid' },
          { x: 8645, y: 508, w: 88, h: 22, type: 'bouncy' },
          { x: 9540, y: 508, w: 88, h: 22, type: 'bouncy' },
          { x: 8740, y: 400, w: 170, h: 22, type: 'oneway' },
          { x: 9360, y: 400, w: 170, h: 22, type: 'oneway' },
          { x: 9010, y: 278, w: 240, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1670, y: 390, w: 40, h: 130 },
          { x: 2580, y: 330, w: 40, h: 170 },
          { x: 6360, y: 375, w: 40, h: 135 },
        ],
        hazards: [
          { x: 740, y: 690, w: 760, h: 70, type: 'water', damage: 25 },
          { x: 2120, y: 690, w: 120, h: 70, type: 'water', damage: 25 },
          { x: 2920, y: 690, w: 730, h: 70, type: 'water', damage: 25 },
          { x: 4270, y: 690, w: 390, h: 70, type: 'water', damage: 25 },
          { x: 6000, y: 690, w: 120, h: 70, type: 'water', damage: 25 },
          { x: 6840, y: 690, w: 440, h: 70, type: 'water', damage: 25 },
          { x: 7920, y: 690, w: 360, h: 70, type: 'water', damage: 25 },
        ],
        props: [
          { id: 1, x: 460, y: 480, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 1900, y: 235, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 1720, y: 480, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 2680, y: 290, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 3940, y: 480, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'special' },
          { id: 6, x: 6680, y: 225, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 7740, y: 480, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
          { id: 8, x: 8460, y: 490, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 1550, y: 520, activated: false },
          { x: 3720, y: 520, activated: false },
          { x: 6180, y: 510, activated: false },
          { x: 8420, y: 530, activated: false },
        ],
        enemySpawns: [
          { x: 520, y: 470, kind: 'fast', patrolRange: 130 },
          { x: 960, y: 460, kind: 'ranged', patrolRange: 90 },
          { x: 1680, y: 470, kind: 'heavy', patrolRange: 130, weakness: 'heavy' },
          { x: 1860, y: 340, kind: 'flying', patrolRange: 170, weakness: 'aerial' },
          { x: 2480, y: 450, kind: 'elite', patrolRange: 150 },
          { x: 2700, y: 450, kind: 'ranged', patrolRange: 110 },
          { x: 3420, y: 430, kind: 'flying', patrolRange: 170 },
          { x: 3920, y: 460, kind: 'fast', patrolRange: 140 },
          { x: 6420, y: 450, kind: 'elite', patrolRange: 150 },
          { x: 6640, y: 350, kind: 'flying', patrolRange: 180 },
          { x: 7520, y: 460, kind: 'heavy', patrolRange: 140, weakness: 'heavy' },
          { x: 7760, y: 290, kind: 'ranged', patrolRange: 100 },
          { x: 9240, y: 450, kind: 'boss', bossId: 'amiral_tayfun' },
        ],
        triggers: [
          { x: 170, text: 'Act I · Antalya Harbor — Ride cargo barges across the turquoise bay!' },
          { x: 4680, text: 'Act II · Harbor Harpooner guards the Sea Bastion!' },
          { x: 6140, text: 'Act III · Storm Breakwater — Final push to the Flagship!' },
          { x: 8580, text: 'Flagship Deck · Amiral Tayfun commands the tempest!' },
        ],
      };

    case 'trabzon':
      return {
        cityId: 'trabzon',
        width: 10100,
        height: 800,
        spawn: { x: 110, y: 460 },
        goalX: 10020,
        subBossArenaX: 4900,
        subBossSpawn: {
          x: 5760,
          y: 450,
          name: 'Ridge Fang',
          title: 'Highland Wolf Captain',
          variant: 'fang',
          weakness: 'aerial',
        },
        bossArenaX: 8920,
        platforms: [
          // ACT I: Rainy Forest Trail & Watchtowers
          { x: 0, y: 540, w: 740, h: 260, type: 'solid' },
          { x: 380, y: 410, w: 190, h: 22, type: 'oneway' },
          { x: 860, y: 540, w: 560, h: 260, type: 'solid' },
          { x: 980, y: 410, w: 230, h: 22, type: 'oneway' },
          { x: 1040, y: 280, w: 230, h: 22, type: 'oneway' },
          { x: 1530, y: 485, w: 150, h: 22, type: 'crumble' },
          { x: 1770, y: 455, w: 150, h: 22, type: 'crumble' },
          { x: 2020, y: 500, w: 680, h: 300, type: 'solid' },
          { x: 2170, y: 370, w: 210, h: 22, type: 'oneway' },
          { x: 2420, y: 255, w: 190, h: 22, type: 'oneway' },
          { x: 2820, y: 540, w: 640, h: 260, type: 'solid' },
          { x: 2960, y: 518, w: 120, h: 22, type: 'bouncy' },
          {
            x: 3560,
            y: 475,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 105,
            moveSpeed: 1.9,
          },
          { x: 3820, y: 520, w: 640, h: 280, type: 'solid' },

          // ACT II: Storm Ridge Crossing & Sub-Boss Arena
          { x: 4580, y: 505, w: 160, h: 22, type: 'crumble' },
          { x: 4840, y: 530, w: 1360, h: 270, type: 'solid' },
          { x: 5040, y: 395, w: 180, h: 22, type: 'oneway' },
          { x: 5780, y: 395, w: 180, h: 22, type: 'oneway' },

          // ACT III: Monastery Cliffs & Boss Bridge
          { x: 6320, y: 520, w: 720, h: 280, type: 'solid' },
          { x: 6500, y: 390, w: 210, h: 22, type: 'oneway' },
          { x: 6760, y: 265, w: 200, h: 22, type: 'oneway' },
          {
            x: 7130,
            y: 495,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 150,
            moveSpeed: 2.0,
          },
          { x: 7480, y: 530, w: 740, h: 270, type: 'solid' },
          { x: 7640, y: 508, w: 120, h: 22, type: 'bouncy' },
          { x: 7860, y: 350, w: 220, h: 22, type: 'oneway' },
          { x: 8330, y: 505, w: 160, h: 22, type: 'crumble' },
          { x: 8580, y: 530, w: 1520, h: 270, type: 'solid' },
          { x: 8945, y: 508, w: 88, h: 22, type: 'bouncy' },
          { x: 9840, y: 508, w: 88, h: 22, type: 'bouncy' },
          { x: 9040, y: 400, w: 170, h: 22, type: 'oneway' },
          { x: 9660, y: 400, w: 170, h: 22, type: 'oneway' },
          { x: 9310, y: 278, w: 240, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1010, y: 410, w: 40, h: 130 },
          { x: 1080, y: 280, w: 40, h: 130 },
          { x: 2210, y: 370, w: 40, h: 130 },
          { x: 6540, y: 390, w: 40, h: 130 },
        ],
        hazards: [
          { x: 740, y: 740, w: 120, h: 60, type: 'spikes', damage: 24 },
          { x: 1420, y: 740, w: 600, h: 60, type: 'water', damage: 26 },
          { x: 2700, y: 740, w: 120, h: 60, type: 'spikes', damage: 24 },
          { x: 3460, y: 740, w: 360, h: 60, type: 'water', damage: 26 },
          { x: 4460, y: 740, w: 380, h: 60, type: 'water', damage: 26 },
          { x: 6200, y: 740, w: 120, h: 60, type: 'spikes', damage: 24 },
          { x: 7040, y: 740, w: 440, h: 60, type: 'water', damage: 26 },
          { x: 8220, y: 740, w: 360, h: 60, type: 'water', damage: 26 },
        ],
        props: [
          { id: 1, x: 460, y: 500, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 1180, y: 240, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 2100, y: 460, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 2500, y: 215, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 4120, y: 480, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
          { id: 6, x: 6840, y: 225, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 7940, y: 490, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'special' },
          { id: 8, x: 8740, y: 490, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2060, y: 500, activated: false },
          { x: 3880, y: 520, activated: false },
          { x: 6380, y: 520, activated: false },
          { x: 8700, y: 530, activated: false },
        ],
        enemySpawns: [
          { x: 520, y: 490, kind: 'fast', patrolRange: 140 },
          { x: 1100, y: 490, kind: 'heavy', patrolRange: 130 },
          { x: 1120, y: 352, kind: 'ranged', patrolRange: 80 },
          { x: 1680, y: 350, kind: 'flying', patrolRange: 180, weakness: 'aerial' },
          { x: 2340, y: 450, kind: 'elite', patrolRange: 150 },
          { x: 2540, y: 450, kind: 'fast', patrolRange: 130 },
          { x: 3180, y: 490, kind: 'heavy', patrolRange: 140 },
          { x: 4120, y: 470, kind: 'ranged', patrolRange: 110 },
          { x: 6620, y: 460, kind: 'elite', patrolRange: 150 },
          { x: 6860, y: 340, kind: 'flying', patrolRange: 180, weakness: 'aerial' },
          { x: 7780, y: 470, kind: 'heavy', patrolRange: 140 },
          { x: 7960, y: 295, kind: 'ranged', patrolRange: 100 },
          { x: 9540, y: 460, kind: 'boss', bossId: 'bozkurt_komutan' },
        ],
        triggers: [
          { x: 180, text: 'Act I · Black Sea Highlands — Ascend the misty watchtowers!' },
          { x: 4860, text: 'Act II · Ridge Fang ambushes the Highland Pass!' },
          { x: 6340, text: 'Act III · Monastery Ridge — Final climb through the storm!' },
          { x: 8880, text: 'Storm Ridge · Bozkurt Komutan enters the fray!' },
        ],
      };

    case 'ankara':
      return {
        cityId: 'ankara',
        width: 10500,
        height: 800,
        spawn: { x: 110, y: 460 },
        goalX: 10420,
        subBossArenaX: 5100,
        subBossSpawn: {
          x: 5980,
          y: 450,
          name: 'Citadel Vanguard',
          title: 'Armored Command Captain',
          variant: 'vanguard',
          weakness: 'heavy',
        },
        bossArenaX: 9320,
        platforms: [
          // ACT I: Outer Citadel & Laser Corridors
          { x: 0, y: 540, w: 760, h: 260, type: 'solid' },
          { x: 440, y: 415, w: 190, h: 22, type: 'oneway' },
          { x: 870, y: 540, w: 880, h: 260, type: 'solid' },
          { x: 1040, y: 410, w: 190, h: 22, type: 'oneway' },
          { x: 1360, y: 305, w: 220, h: 22, type: 'oneway' },
          {
            x: 1860,
            y: 510,
            w: 150,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 145,
            moveSpeed: 2.0,
          },
          { x: 2180, y: 495, w: 760, h: 305, type: 'solid' },
          { x: 2340, y: 365, w: 220, h: 22, type: 'oneway' },
          { x: 3060, y: 520, w: 820, h: 280, type: 'solid' },
          { x: 3180, y: 498, w: 120, h: 22, type: 'bouncy' },
          { x: 3380, y: 340, w: 240, h: 22, type: 'oneway' },

          // ACT II: Inner Bastion & Sub-Boss Command Deck
          {
            x: 3980,
            y: 520,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 95,
            moveSpeed: 2.0,
          },
          { x: 4240, y: 520, w: 660, h: 280, type: 'solid' },
          { x: 5040, y: 530, w: 1360, h: 270, type: 'solid' },
          { x: 5240, y: 400, w: 180, h: 22, type: 'oneway' },
          { x: 5980, y: 400, w: 180, h: 22, type: 'oneway' },

          // ACT III: High Security Gauntlet & Supreme Headquarters
          { x: 6520, y: 520, w: 860, h: 280, type: 'solid' },
          { x: 6720, y: 385, w: 220, h: 22, type: 'oneway' },
          { x: 7020, y: 275, w: 210, h: 22, type: 'oneway' },
          { x: 7490, y: 500, w: 150, h: 22, type: 'crumble' },
          { x: 7740, y: 475, w: 150, h: 22, type: 'crumble' },
          { x: 7990, y: 520, w: 720, h: 280, type: 'solid' },
          { x: 8200, y: 390, w: 220, h: 22, type: 'oneway' },
          {
            x: 8790,
            y: 505,
            w: 150,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 90,
            moveSpeed: 2.1,
          },
          { x: 9060, y: 540, w: 1440, h: 260, type: 'solid' },
          { x: 9440, y: 405, w: 170, h: 22, type: 'oneway' },
          { x: 10060, y: 405, w: 170, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1080, y: 410, w: 40, h: 130 },
          { x: 2380, y: 365, w: 40, h: 130 },
          { x: 6760, y: 385, w: 40, h: 135 },
        ],
        hazards: [
          { x: 760, y: 740, w: 110, h: 60, type: 'spikes', damage: 25 },
          { x: 1180, y: 440, w: 24, h: 100, type: 'laser', cycleSec: 2.4, damage: 24 },
          { x: 1520, y: 440, w: 24, h: 100, type: 'laser', cycleSec: 2.0, damage: 24 },
          { x: 1750, y: 740, w: 430, h: 60, type: 'spikes', damage: 26 },
          { x: 2940, y: 740, w: 120, h: 60, type: 'spikes', damage: 26 },
          { x: 3540, y: 420, w: 24, h: 100, type: 'laser', cycleSec: 2.2, damage: 24 },
          { x: 3880, y: 740, w: 360, h: 60, type: 'spikes', damage: 26 },
          { x: 4900, y: 740, w: 140, h: 60, type: 'spikes', damage: 26 },
          { x: 6400, y: 740, w: 120, h: 60, type: 'spikes', damage: 26 },
          { x: 6900, y: 420, w: 24, h: 100, type: 'laser', cycleSec: 2.0, damage: 24 },
          { x: 7380, y: 740, w: 610, h: 60, type: 'spikes', damage: 26 },
          { x: 8710, y: 740, w: 350, h: 60, type: 'spikes', damage: 26 },
        ],
        props: [
          { id: 1, x: 520, y: 500, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 1450, y: 265, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 2250, y: 455, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 3480, y: 300, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 4680, y: 480, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 6, x: 7100, y: 235, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 8140, y: 480, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 8, x: 9160, y: 500, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2220, y: 495, activated: false },
          { x: 4300, y: 520, activated: false },
          { x: 6580, y: 520, activated: false },
          { x: 9120, y: 540, activated: false },
        ],
        enemySpawns: [
          { x: 520, y: 490, kind: 'heavy', patrolRange: 140 },
          { x: 980, y: 490, kind: 'fast', patrolRange: 120 },
          { x: 1320, y: 490, kind: 'ranged', patrolRange: 110 },
          { x: 1620, y: 360, kind: 'flying', patrolRange: 170 },
          { x: 2520, y: 440, kind: 'elite', patrolRange: 150 },
          { x: 2700, y: 440, kind: 'ranged', patrolRange: 100 },
          { x: 3340, y: 470, kind: 'heavy', patrolRange: 150 },
          { x: 4480, y: 460, kind: 'elite', patrolRange: 140 },
          { x: 6820, y: 460, kind: 'elite', patrolRange: 150 },
          { x: 7060, y: 350, kind: 'flying', patrolRange: 180, weakness: 'aerial' },
          { x: 8220, y: 460, kind: 'heavy', patrolRange: 140 },
          { x: 8480, y: 460, kind: 'ranged', patrolRange: 110 },
          { x: 9920, y: 460, kind: 'boss', bossId: 'general_demirci' },
        ],
        triggers: [
          { x: 180, text: 'Act I · Ankara Citadel — Slide & Dodge through the laser corridors!' },
          { x: 5060, text: 'Act II · Citadel Vanguard blocks the Inner Command Deck!' },
          { x: 6540, text: 'Act III · Security Gauntlet — Breach the Supreme Headquarters!' },
          { x: 9280, text: 'Supreme Headquarters · General Demirci awaits!' },
        ],
      };

    case 'izmir':
      return {
        cityId: 'izmir',
        width: 10800,
        height: 780,
        spawn: { x: 110, y: 450 },
        goalX: 10720,
        subBossArenaX: 5240,
        subBossSpawn: {
          x: 6100,
          y: 440,
          name: 'Dockside Corsair',
          title: 'Aegean Privateer Ace',
          variant: 'corsair',
          weakness: 'slide',
        },
        bossArenaX: 9620,
        platforms: [
          // ACT I: Konak Clock Plaza & Harbor Pier
          { x: 0, y: 530, w: 760, h: 250, type: 'solid' },
          { x: 350, y: 405, w: 180, h: 22, type: 'oneway' },
          { x: 560, y: 295, w: 170, h: 22, type: 'oneway' },
          { x: 860, y: 530, w: 660, h: 250, type: 'solid' },
          { x: 1180, y: 508, w: 110, h: 22, type: 'bouncy' },
          { x: 1240, y: 340, w: 220, h: 22, type: 'oneway' },
          {
            x: 1600,
            y: 490,
            w: 150,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 145,
            moveSpeed: 1.9,
          },
          { x: 1960, y: 510, w: 760, h: 270, type: 'solid' },
          { x: 2180, y: 380, w: 220, h: 22, type: 'oneway' },
          { x: 2300, y: 255, w: 200, h: 22, type: 'oneway' },
          { x: 2820, y: 500, w: 160, h: 22, type: 'crumble' },
          { x: 3070, y: 470, w: 160, h: 22, type: 'crumble' },
          { x: 3330, y: 520, w: 740, h: 260, type: 'solid' },
          { x: 3550, y: 385, w: 220, h: 22, type: 'oneway' },

          // ACT II: Shipyard Cranes & Corsair Sub-Boss Pier
          {
            x: 4160,
            y: 500,
            w: 150,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 95,
            moveSpeed: 2.0,
          },
          { x: 4410, y: 520, w: 640, h: 260, type: 'solid' },
          { x: 5180, y: 525, w: 1360, h: 255, type: 'solid' },
          { x: 5380, y: 390, w: 180, h: 22, type: 'oneway' },
          { x: 6140, y: 390, w: 180, h: 22, type: 'oneway' },

          // ACT III: Lighthouse Causeway & Barbaros Pier
          { x: 6660, y: 510, w: 720, h: 270, type: 'solid' },
          { x: 6880, y: 375, w: 220, h: 22, type: 'oneway' },
          { x: 7160, y: 260, w: 200, h: 22, type: 'oneway' },
          { x: 7490, y: 495, w: 160, h: 22, type: 'crumble' },
          {
            x: 7740,
            y: 495,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 145,
            moveSpeed: 2.1,
          },
          { x: 8100, y: 520, w: 760, h: 260, type: 'solid' },
          { x: 8300, y: 498, w: 120, h: 22, type: 'bouncy' },
          { x: 8480, y: 350, w: 230, h: 22, type: 'oneway' },
          { x: 8970, y: 500, w: 160, h: 22, type: 'crumble' },
          { x: 9240, y: 530, w: 1560, h: 250, type: 'solid' },
          { x: 9740, y: 395, w: 170, h: 22, type: 'oneway' },
          { x: 10360, y: 395, w: 170, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 2210, y: 380, w: 40, h: 130 },
          { x: 2330, y: 255, w: 40, h: 125 },
          { x: 6910, y: 375, w: 40, h: 135 },
        ],
        hazards: [
          { x: 760, y: 710, w: 100, h: 70, type: 'water', damage: 26 },
          { x: 1520, y: 710, w: 440, h: 70, type: 'water', damage: 26 },
          { x: 2720, y: 710, w: 610, h: 70, type: 'water', damage: 26 },
          { x: 4070, y: 710, w: 340, h: 70, type: 'water', damage: 26 },
          { x: 5050, y: 710, w: 130, h: 70, type: 'water', damage: 26 },
          { x: 6540, y: 710, w: 120, h: 70, type: 'water', damage: 26 },
          { x: 7380, y: 710, w: 720, h: 70, type: 'water', damage: 26 },
          { x: 8860, y: 710, w: 380, h: 70, type: 'water', damage: 26 },
        ],
        props: [
          { id: 1, x: 440, y: 490, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 618, y: 255, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 1020, y: 490, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 2425, y: 215, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 4720, y: 480, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
          { id: 6, x: 7240, y: 220, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 8560, y: 480, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'special' },
          { id: 8, x: 9420, y: 490, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2010, y: 510, activated: false },
          { x: 4460, y: 520, activated: false },
          { x: 6720, y: 510, activated: false },
          { x: 9360, y: 530, activated: false },
        ],
        enemySpawns: [
          { x: 510, y: 470, kind: 'fast', patrolRange: 140 },
          { x: 980, y: 470, kind: 'heavy', patrolRange: 130, weakness: 'heavy' },
          { x: 1330, y: 280, kind: 'ranged', patrolRange: 80 },
          { x: 1750, y: 340, kind: 'flying', patrolRange: 170, weakness: 'aerial' },
          { x: 2120, y: 450, kind: 'elite', patrolRange: 150 },
          { x: 2540, y: 450, kind: 'ranged', patrolRange: 100 },
          { x: 3560, y: 460, kind: 'heavy', patrolRange: 150 },
          { x: 4680, y: 460, kind: 'fast', patrolRange: 150 },
          { x: 6940, y: 450, kind: 'elite', patrolRange: 150 },
          { x: 7180, y: 350, kind: 'flying', patrolRange: 180 },
          { x: 8420, y: 460, kind: 'heavy', patrolRange: 140, weakness: 'heavy' },
          { x: 8600, y: 295, kind: 'ranged', patrolRange: 100 },
          { x: 10240, y: 444, kind: 'boss', bossId: 'kaptan_barbaros' },
        ],
        triggers: [
          { x: 170, text: 'Act I · İzmir Clock Plaza — Board the harbor cranes!' },
          { x: 5200, text: 'Act II · Dockside Corsair challenges you on the Breakwater!' },
          { x: 6680, text: 'Act III · Lighthouse Causeway — Storm the Corsair Pier!' },
          { x: 9580, text: 'Corsair Flagship Pier · Kaptan Barbaros guards the Aegean!' },
        ],
      };

    case 'mardin':
      return {
        cityId: 'mardin',
        width: 11100,
        height: 800,
        spawn: { x: 110, y: 460 },
        goalX: 11020,
        subBossArenaX: 5400,
        subBossSpawn: {
          x: 6260,
          y: 440,
          name: 'Sandstone Colossus',
          title: 'Mesopotamian Wall Warden',
          variant: 'colossus',
          weakness: 'heavy',
        },
        bossArenaX: 9920,
        platforms: [
          // ACT I: Golden Stone Terraces & Sandstone Arches
          { x: 0, y: 540, w: 780, h: 260, type: 'solid' },
          { x: 430, y: 410, w: 200, h: 22, type: 'oneway' },
          { x: 870, y: 510, w: 140, h: 22, type: 'crumble' },
          { x: 1090, y: 480, w: 140, h: 22, type: 'crumble' },
          { x: 1310, y: 520, w: 800, h: 280, type: 'solid' },
          { x: 1460, y: 390, w: 220, h: 22, type: 'oneway' },
          { x: 1620, y: 265, w: 190, h: 22, type: 'oneway' },
          { x: 2210, y: 610, w: 960, h: 190, type: 'solid' },
          { x: 2580, y: 440, w: 200, h: 22, type: 'oneway' },
          { x: 2990, y: 588, w: 120, h: 22, type: 'bouncy' },
          { x: 3250, y: 495, w: 820, h: 305, type: 'solid' },
          { x: 3520, y: 360, w: 220, h: 22, type: 'oneway' },

          // ACT II: Fortress Vaults & Sandstone Sub-Boss Courtyard
          {
            x: 4160,
            y: 500,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 140,
            moveSpeed: 2.0,
          },
          { x: 4480, y: 520, w: 720, h: 280, type: 'solid' },
          { x: 5340, y: 530, w: 1360, h: 270, type: 'solid' },
          { x: 5540, y: 395, w: 180, h: 22, type: 'oneway' },
          { x: 6300, y: 395, w: 180, h: 22, type: 'oneway' },

          // ACT III: Ancient Citadel Ramparts & Golden Hall
          { x: 6820, y: 520, w: 780, h: 280, type: 'solid' },
          { x: 7040, y: 385, w: 220, h: 22, type: 'oneway' },
          { x: 7300, y: 265, w: 200, h: 22, type: 'oneway' },
          { x: 7700, y: 500, w: 150, h: 22, type: 'crumble' },
          { x: 7940, y: 470, w: 150, h: 22, type: 'crumble' },
          { x: 8180, y: 520, w: 840, h: 280, type: 'solid' },
          { x: 8420, y: 498, w: 120, h: 22, type: 'bouncy' },
          { x: 8620, y: 350, w: 240, h: 22, type: 'oneway' },
          {
            x: 9100,
            y: 505,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 145,
            moveSpeed: 2.1,
          },
          { x: 9440, y: 540, w: 1660, h: 260, type: 'solid' },
          { x: 10040, y: 405, w: 170, h: 22, type: 'oneway' },
          { x: 10660, y: 405, w: 170, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1490, y: 390, w: 40, h: 130 },
          { x: 2600, y: 440, w: 40, h: 170 },
          { x: 7080, y: 385, w: 40, h: 135 },
        ],
        hazards: [
          { x: 780, y: 740, w: 530, h: 60, type: 'lava_crystal', damage: 28 },
          { x: 2110, y: 740, w: 100, h: 60, type: 'spikes', damage: 24 },
          { x: 2500, y: 510, w: 24, h: 100, type: 'laser', cycleSec: 2.3, damage: 24 },
          { x: 2800, y: 510, w: 24, h: 100, type: 'laser', cycleSec: 2.0, damage: 24 },
          { x: 3170, y: 740, w: 80, h: 60, type: 'spikes', damage: 24 },
          { x: 4070, y: 740, w: 410, h: 60, type: 'lava_crystal', damage: 28 },
          { x: 5200, y: 740, w: 140, h: 60, type: 'spikes', damage: 25 },
          { x: 6700, y: 740, w: 120, h: 60, type: 'spikes', damage: 25 },
          { x: 7600, y: 740, w: 580, h: 60, type: 'lava_crystal', damage: 28 },
          { x: 8740, y: 420, w: 24, h: 100, type: 'laser', cycleSec: 2.0, damage: 25 },
          { x: 9020, y: 740, w: 420, h: 60, type: 'lava_crystal', damage: 28 },
        ],
        props: [
          { id: 1, x: 500, y: 500, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 1700, y: 225, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 2320, y: 570, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 3600, y: 320, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 4860, y: 480, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
          { id: 6, x: 7380, y: 225, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 8320, y: 480, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'special' },
          { id: 8, x: 9660, y: 500, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2260, y: 610, activated: false },
          { x: 4540, y: 520, activated: false },
          { x: 6880, y: 520, activated: false },
          { x: 9540, y: 540, activated: false },
        ],
        enemySpawns: [
          { x: 520, y: 480, kind: 'heavy', patrolRange: 130, weakness: 'heavy' },
          { x: 1420, y: 460, kind: 'fast', patrolRange: 140 },
          { x: 1820, y: 460, kind: 'elite', patrolRange: 150 },
          { x: 1920, y: 350, kind: 'flying', patrolRange: 170 },
          { x: 2380, y: 550, kind: 'ranged', patrolRange: 110 },
          { x: 2880, y: 550, kind: 'heavy', patrolRange: 120 },
          { x: 3440, y: 430, kind: 'elite', patrolRange: 150 },
          { x: 4720, y: 460, kind: 'fast', patrolRange: 150 },
          { x: 7140, y: 450, kind: 'heavy', patrolRange: 140, weakness: 'heavy' },
          { x: 7360, y: 350, kind: 'flying', patrolRange: 180, weakness: 'aerial' },
          { x: 8480, y: 460, kind: 'elite', patrolRange: 150 },
          { x: 8700, y: 295, kind: 'ranged', patrolRange: 110 },
          { x: 10540, y: 454, kind: 'boss', bossId: 'kale_sahmar' },
        ],
        triggers: [
          { x: 180, text: 'Act I · Mardin Terraces — Sprint over the golden sandstone arches!' },
          { x: 5360, text: 'Act II · Sandstone Colossus bars the Fortress Courtyard!' },
          { x: 6840, text: 'Act III · Citadel Ramparts — Navigate the ancient vault traps!' },
          { x: 9880, text: 'Golden Citadel Hall · Kale Muhafızı Şahmar stands guard!' },
        ],
      };

    case 'erzurum':
      return {
        cityId: 'erzurum',
        width: 11400,
        height: 800,
        spawn: { x: 110, y: 460 },
        goalX: 11320,
        subBossArenaX: 5560,
        subBossSpawn: {
          x: 6420,
          y: 440,
          name: 'Frost Vanguard',
          title: 'Glacial Storm Commander',
          variant: 'frostguard',
          weakness: 'aerial',
        },
        bossArenaX: 10220,
        platforms: [
          // ACT I: Snowy Pass & Alpine Outpost
          { x: 0, y: 540, w: 780, h: 260, type: 'solid' },
          { x: 440, y: 410, w: 190, h: 22, type: 'oneway' },
          { x: 870, y: 510, w: 140, h: 22, type: 'crumble' },
          { x: 1090, y: 475, w: 140, h: 22, type: 'crumble' },
          {
            x: 1300,
            y: 480,
            w: 150,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 105,
            moveSpeed: 2.1,
          },
          { x: 1540, y: 500, w: 780, h: 300, type: 'solid' },
          { x: 1760, y: 370, w: 220, h: 22, type: 'oneway' },
          { x: 1940, y: 245, w: 190, h: 22, type: 'oneway' },
          { x: 2420, y: 550, w: 780, h: 250, type: 'solid' },
          { x: 2580, y: 528, w: 120, h: 22, type: 'bouncy' },
          { x: 2720, y: 375, w: 220, h: 22, type: 'oneway' },
          { x: 3310, y: 510, w: 800, h: 290, type: 'solid' },
          { x: 3560, y: 380, w: 220, h: 22, type: 'oneway' },

          // ACT II: Blizzard Cableway & Frost Vanguard Arena
          {
            x: 4200,
            y: 500,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 145,
            moveSpeed: 2.15,
          },
          { x: 4540, y: 515, w: 740, h: 285, type: 'solid' },
          { x: 5420, y: 525, w: 1420, h: 275, type: 'solid' },
          { x: 5660, y: 390, w: 180, h: 22, type: 'oneway' },
          { x: 6420, y: 390, w: 180, h: 22, type: 'oneway' },

          // ACT III: Glacial Summit Ascent & Buzul Paşa Citadel
          { x: 6960, y: 520, w: 820, h: 280, type: 'solid' },
          { x: 7180, y: 385, w: 220, h: 22, type: 'oneway' },
          { x: 7440, y: 260, w: 200, h: 22, type: 'oneway' },
          { x: 7880, y: 495, w: 150, h: 22, type: 'crumble' },
          { x: 8120, y: 465, w: 150, h: 22, type: 'crumble' },
          { x: 8360, y: 530, w: 860, h: 270, type: 'solid' },
          { x: 8580, y: 508, w: 120, h: 22, type: 'bouncy' },
          { x: 8780, y: 350, w: 230, h: 22, type: 'oneway' },
          {
            x: 9320,
            y: 500,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 150,
            moveSpeed: 2.2,
          },
          { x: 9680, y: 530, w: 1720, h: 270, type: 'solid' },
          { x: 10235, y: 508, w: 88, h: 22, type: 'bouncy' },
          { x: 11145, y: 508, w: 88, h: 22, type: 'bouncy' },
          { x: 10340, y: 395, w: 185, h: 22, type: 'oneway' },
          { x: 10945, y: 395, w: 185, h: 22, type: 'oneway' },
          { x: 10630, y: 275, w: 230, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1790, y: 370, w: 40, h: 130 },
          { x: 7220, y: 385, w: 40, h: 135 },
        ],
        hazards: [
          { x: 780, y: 740, w: 760, h: 60, type: 'water', damage: 28 },
          { x: 2320, y: 740, w: 100, h: 60, type: 'spikes', damage: 26 },
          { x: 2960, y: 450, w: 24, h: 100, type: 'laser', cycleSec: 2.0, damage: 25 },
          { x: 3200, y: 740, w: 110, h: 60, type: 'spikes', damage: 26 },
          { x: 4110, y: 740, w: 430, h: 60, type: 'water', damage: 28 },
          { x: 5280, y: 740, w: 140, h: 60, type: 'spikes', damage: 26 },
          { x: 6840, y: 740, w: 120, h: 60, type: 'spikes', damage: 26 },
          { x: 7780, y: 740, w: 580, h: 60, type: 'water', damage: 28 },
          { x: 8940, y: 430, w: 24, h: 100, type: 'laser', cycleSec: 1.9, damage: 25 },
          { x: 9220, y: 740, w: 460, h: 60, type: 'water', damage: 28 },
        ],
        props: [
          { id: 1, x: 520, y: 500, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 2010, y: 205, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 2500, y: 510, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 3640, y: 340, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 4920, y: 475, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 6, x: 7520, y: 220, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 8500, y: 490, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 8, x: 9920, y: 490, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 9, x: 10720, y: 235, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 10, x: 11220, y: 490, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 1590, y: 500, activated: false },
          { x: 4600, y: 515, activated: false },
          { x: 7020, y: 520, activated: false },
          { x: 9800, y: 530, activated: false },
        ],
        enemySpawns: [
          { x: 520, y: 480, kind: 'elite', patrolRange: 140 },
          { x: 1700, y: 440, kind: 'warden', patrolRange: 120, weakness: 'heavy' },
          { x: 2060, y: 440, kind: 'bomber', patrolRange: 140 },
          { x: 2180, y: 350, kind: 'flying', patrolRange: 170, weakness: 'aerial' },
          { x: 2800, y: 490, kind: 'sniper', patrolRange: 90, weakness: 'slide' },
          { x: 3520, y: 450, kind: 'elite', patrolRange: 150 },
          { x: 3800, y: 450, kind: 'warden', patrolRange: 140, weakness: 'heavy' },
          { x: 4820, y: 455, kind: 'bomber', patrolRange: 150 },
          { x: 7300, y: 455, kind: 'warden', patrolRange: 150, weakness: 'heavy' },
          { x: 7540, y: 340, kind: 'flying', patrolRange: 180, weakness: 'aerial' },
          { x: 8660, y: 465, kind: 'bomber', patrolRange: 140 },
          { x: 8880, y: 295, kind: 'sniper', patrolRange: 95, weakness: 'ranged' },
          { x: 10840, y: 444, kind: 'boss', bossId: 'buzul_pasa' },
        ],
        triggers: [
          { x: 180, text: 'Act I · Erzurum Peaks — Cross the crumbling ice bridges!' },
          { x: 5520, text: 'Act II · Frost Vanguard blocks the Glacial Cableway!' },
          { x: 7000, text: 'Act III · Summit Ascent — Final climb to Buzul Paşa!' },
          { x: 10180, text: 'Summit Citadel · Buzul Paşa awaits the ultimate showdown!' },
        ],
      };

    case 'cairo':
      return {
        cityId: 'cairo',
        width: 9600,
        height: 780,
        spawn: { x: 110, y: 450 },
        goalX: 9520,
        subBossArenaX: 4620,
        subBossSpawn: {
          x: 5460,
          y: 450,
          name: 'Mamluk Blade',
          title: 'Citadel Gate Captain',
          variant: 'mamluk',
          weakness: 'heavy',
        },
        bossArenaX: 8420,
        platforms: [
          // ACT I: Khan el-Khalili Lantern Rooftops & Alleys
          { x: 0, y: 530, w: 760, h: 250, type: 'solid' },
          { x: 250, y: 508, w: 110, h: 22, type: 'bouncy' },
          { x: 400, y: 385, w: 200, h: 20, type: 'oneway' },
          { x: 610, y: 275, w: 180, h: 20, type: 'oneway' },

          { x: 890, y: 530, w: 720, h: 250, type: 'solid' },
          { x: 1030, y: 400, w: 200, h: 20, type: 'oneway' },
          { x: 1290, y: 290, w: 210, h: 20, type: 'oneway' },

          { x: 1730, y: 495, w: 620, h: 285, type: 'solid' },
          { x: 1880, y: 365, w: 220, h: 20, type: 'oneway' },

          { x: 2470, y: 540, w: 660, h: 240, type: 'solid' },
          { x: 2620, y: 410, w: 200, h: 20, type: 'oneway' },
          {
            x: 3220,
            y: 500,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 145,
            moveSpeed: 1.7,
          },
          { x: 3560, y: 530, w: 600, h: 250, type: 'solid' },
          { x: 3740, y: 400, w: 200, h: 20, type: 'oneway' },

          // ACT II: Nile Quay Bridges & Mamluk Citadel Courtyard
          { x: 4280, y: 510, w: 160, h: 22, type: 'crumble' },
          { x: 4560, y: 530, w: 1340, h: 250, type: 'solid' },
          { x: 4760, y: 395, w: 180, h: 20, type: 'oneway' },
          { x: 5480, y: 395, w: 180, h: 20, type: 'oneway' },

          // ACT III: Citadel Ramparts & Sultanate Courtyard
          { x: 6020, y: 520, w: 720, h: 260, type: 'solid' },
          { x: 6160, y: 498, w: 110, h: 22, type: 'bouncy' },
          { x: 6320, y: 350, w: 240, h: 22, type: 'oneway' },
          { x: 6600, y: 245, w: 200, h: 22, type: 'oneway' },
          {
            x: 6850,
            y: 495,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 95,
            moveSpeed: 1.85,
          },
          { x: 7130, y: 530, w: 680, h: 250, type: 'solid' },
          { x: 7300, y: 400, w: 220, h: 20, type: 'oneway' },
          { x: 7920, y: 505, w: 160, h: 22, type: 'crumble' },
          { x: 8180, y: 530, w: 1420, h: 250, type: 'solid' },
          { x: 8540, y: 395, w: 170, h: 20, type: 'oneway' },
          { x: 9160, y: 395, w: 170, h: 20, type: 'oneway' },
        ],
        ladders: [
          { x: 1060, y: 400, w: 40, h: 130 },
          { x: 1920, y: 365, w: 40, h: 130 },
          { x: 7340, y: 400, w: 40, h: 130 },
        ],
        hazards: [
          { x: 760, y: 710, w: 130, h: 70, type: 'water', damage: 24 },
          { x: 1610, y: 710, w: 120, h: 70, type: 'water', damage: 24 },
          { x: 2350, y: 710, w: 120, h: 70, type: 'spikes', damage: 24 },
          { x: 3130, y: 710, w: 430, h: 70, type: 'water', damage: 25 },
          { x: 4160, y: 710, w: 400, h: 70, type: 'water', damage: 25 },
          { x: 5900, y: 710, w: 120, h: 70, type: 'spikes', damage: 24 },
          { x: 6740, y: 710, w: 390, h: 70, type: 'water', damage: 25 },
          { x: 7810, y: 710, w: 370, h: 70, type: 'water', damage: 25 },
        ],
        props: [
          { id: 1, x: 440, y: 490, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 660, y: 235, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 1180, y: 490, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 2140, y: 455, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 5, x: 3820, y: 360, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 6, x: 6670, y: 205, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 7580, y: 490, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 8, x: 8300, y: 490, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 1780, y: 495, activated: false },
          { x: 3620, y: 530, activated: false },
          { x: 6080, y: 520, activated: false },
          { x: 8250, y: 530, activated: false },
        ],
        enemySpawns: [
          { x: 540, y: 480, kind: 'melee', patrolRange: 140 },
          { x: 1080, y: 480, kind: 'fast', patrolRange: 150, weakness: 'slide' },
          { x: 1380, y: 245, kind: 'ranged', patrolRange: 90 },
          { x: 1960, y: 445, kind: 'heavy', patrolRange: 130, weakness: 'heavy' },
          { x: 2120, y: 335, kind: 'flying', patrolRange: 165, weakness: 'aerial' },
          { x: 2680, y: 485, kind: 'elite', patrolRange: 150 },
          { x: 2900, y: 485, kind: 'ranged', patrolRange: 110 },
          { x: 3840, y: 480, kind: 'fast', patrolRange: 140 },
          { x: 6380, y: 465, kind: 'heavy', patrolRange: 140, weakness: 'heavy' },
          { x: 6640, y: 330, kind: 'flying', patrolRange: 170, weakness: 'aerial' },
          { x: 7340, y: 475, kind: 'elite', patrolRange: 150 },
          { x: 7600, y: 475, kind: 'fast', patrolRange: 140 },
          { x: 9040, y: 444, kind: 'boss', bossId: 'malik_al_qahira' },
        ],
        triggers: [
          { x: 160, text: 'Act I · Khan el-Khalili — Ride warm desert updrafts over Cairo’s domes!' },
          { x: 4580, text: 'Act II · Mamluk Blade seals the Nile Citadel Gate!' },
          { x: 6040, text: 'Act III · Citadel Ramparts — Advance to the Sultanate Terrace!' },
          { x: 8380, text: 'Cairo Citadel · Malik Al-Qahira draws his scimitar!' },
        ],
      };

    case 'giza':
      return {
        cityId: 'giza',
        width: 10000,
        height: 800,
        spawn: { x: 110, y: 450 },
        goalX: 9920,
        subBossArenaX: 4820,
        subBossSpawn: {
          x: 5680,
          y: 450,
          name: 'Sphinx Stalker',
          title: 'Dune Sentinel Assassin',
          variant: 'stalker',
          weakness: 'slide',
        },
        bossArenaX: 8820,
        platforms: [
          // ACT I: Pyramid Steps & Shifting Quicksand Basins
          { x: 0, y: 540, w: 780, h: 260, type: 'solid' },
          { x: 420, y: 410, w: 190, h: 22, type: 'oneway' },
          { x: 890, y: 520, w: 150, h: 22, type: 'crumble' },
          { x: 1130, y: 490, w: 150, h: 22, type: 'crumble' },
          { x: 1380, y: 540, w: 760, h: 260, type: 'solid' },
          { x: 1550, y: 405, w: 230, h: 22, type: 'oneway' },
          { x: 1730, y: 275, w: 200, h: 22, type: 'oneway' },
          { x: 2260, y: 570, w: 860, h: 230, type: 'solid' },
          { x: 2560, y: 430, w: 210, h: 22, type: 'oneway' },
          { x: 2880, y: 548, w: 120, h: 22, type: 'bouncy' },
          { x: 3220, y: 510, w: 740, h: 290, type: 'solid' },
          { x: 3440, y: 380, w: 220, h: 22, type: 'oneway' },

          // ACT II: Great Sphinx Causeway & Stalker Arena
          {
            x: 4060,
            y: 505,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 145,
            moveSpeed: 1.85,
          },
          { x: 4400, y: 525, w: 280, h: 275, type: 'solid' },
          { x: 4760, y: 530, w: 1360, h: 270, type: 'solid' },
          { x: 4960, y: 395, w: 180, h: 22, type: 'oneway' },
          { x: 5720, y: 395, w: 180, h: 22, type: 'oneway' },

          // ACT III: Royal Tomb Chambers & Sphinx Plateau
          { x: 6240, y: 525, w: 780, h: 275, type: 'solid' },
          { x: 6440, y: 390, w: 220, h: 22, type: 'oneway' },
          { x: 6720, y: 265, w: 200, h: 22, type: 'oneway' },
          { x: 7130, y: 500, w: 150, h: 22, type: 'crumble' },
          { x: 7370, y: 475, w: 150, h: 22, type: 'crumble' },
          { x: 7620, y: 540, w: 740, h: 260, type: 'solid' },
          { x: 7820, y: 518, w: 120, h: 22, type: 'bouncy' },
          {
            x: 8440,
            y: 505,
            w: 150,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 100,
            moveSpeed: 2.0,
          },
          { x: 8680, y: 540, w: 1320, h: 260, type: 'solid' },
          { x: 8940, y: 405, w: 170, h: 22, type: 'oneway' },
          { x: 9560, y: 405, w: 170, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1590, y: 405, w: 40, h: 135 },
          { x: 2600, y: 430, w: 40, h: 140 },
          { x: 6480, y: 390, w: 40, h: 135 },
        ],
        hazards: [
          { x: 780, y: 740, w: 600, h: 60, type: 'spikes', damage: 25 },
          { x: 2140, y: 740, w: 120, h: 60, type: 'spikes', damage: 25 },
          { x: 3120, y: 740, w: 100, h: 60, type: 'spikes', damage: 25 },
          { x: 3960, y: 740, w: 440, h: 60, type: 'spikes', damage: 26 },
          { x: 4680, y: 740, w: 80, h: 60, type: 'spikes', damage: 26 },
          { x: 6120, y: 740, w: 120, h: 60, type: 'spikes', damage: 26 },
          { x: 7020, y: 740, w: 600, h: 60, type: 'spikes', damage: 26 },
          { x: 8360, y: 740, w: 320, h: 60, type: 'spikes', damage: 26 },
        ],
        props: [
          { id: 1, x: 500, y: 500, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 1810, y: 235, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 2440, y: 530, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 3520, y: 340, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 4480, y: 485, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
          { id: 6, x: 6800, y: 225, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 8060, y: 500, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'special' },
          { id: 8, x: 8740, y: 500, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2300, y: 570, activated: false },
          { x: 4440, y: 525, activated: false },
          { x: 6300, y: 525, activated: false },
          { x: 8730, y: 540, activated: false },
        ],
        enemySpawns: [
          { x: 520, y: 480, kind: 'fast', patrolRange: 140 },
          { x: 1580, y: 480, kind: 'heavy', patrolRange: 130, weakness: 'heavy' },
          { x: 1780, y: 340, kind: 'flying', patrolRange: 175, weakness: 'aerial' },
          { x: 2480, y: 515, kind: 'elite', patrolRange: 150 },
          { x: 2740, y: 515, kind: 'ranged', patrolRange: 110 },
          { x: 3460, y: 450, kind: 'heavy', patrolRange: 140 },
          { x: 3740, y: 350, kind: 'flying', patrolRange: 175 },
          { x: 6500, y: 465, kind: 'elite', patrolRange: 150 },
          { x: 6780, y: 465, kind: 'ranged', patrolRange: 110 },
          { x: 7880, y: 480, kind: 'heavy', patrolRange: 140, weakness: 'heavy' },
          { x: 8100, y: 360, kind: 'flying', patrolRange: 180, weakness: 'aerial' },
          { x: 9440, y: 454, kind: 'boss', bossId: 'sphinx_khafra' },
        ],
        triggers: [
          { x: 160, text: 'Act I · Giza Plateau — Watch out for shifting quicksand dunes!' },
          { x: 4780, text: 'Act II · Sphinx Stalker ambushes the Limestone Causeway!' },
          { x: 6260, text: 'Act III · Tomb Chambers — Ascend toward the Great Sphinx!' },
          { x: 8780, text: 'Great Sphinx · Sphinx Guardian Khafra awakens!' },
        ],
      };

    case 'luxor':
      return {
        cityId: 'luxor',
        width: 10500,
        height: 800,
        spawn: { x: 110, y: 460 },
        goalX: 10420,
        subBossArenaX: 5060,
        subBossSpawn: {
          x: 5940,
          y: 450,
          name: 'Anubis Warden',
          title: 'Karnak Temple Keeper',
          variant: 'anubis',
          weakness: 'heavy',
        },
        bossArenaX: 9320,
        platforms: [
          // ACT I: Karnak Hypostyle Hall & Solar Obelisks
          { x: 0, y: 540, w: 760, h: 260, type: 'solid' },
          { x: 430, y: 410, w: 190, h: 22, type: 'oneway' },
          { x: 870, y: 540, w: 860, h: 260, type: 'solid' },
          { x: 1050, y: 410, w: 200, h: 22, type: 'oneway' },
          { x: 1360, y: 295, w: 210, h: 22, type: 'oneway' },
          {
            x: 1840,
            y: 505,
            w: 150,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 145,
            moveSpeed: 2.0,
          },
          { x: 2180, y: 500, w: 780, h: 300, type: 'solid' },
          { x: 2360, y: 370, w: 220, h: 22, type: 'oneway' },
          { x: 3070, y: 525, w: 820, h: 275, type: 'solid' },
          { x: 3200, y: 503, w: 120, h: 22, type: 'bouncy' },
          { x: 3420, y: 340, w: 230, h: 22, type: 'oneway' },

          // ACT II: Sacred Lake Bridge & Anubis Arena
          {
            x: 3990,
            y: 515,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 95,
            moveSpeed: 2.0,
          },
          { x: 4260, y: 520, w: 660, h: 280, type: 'solid' },
          { x: 5000, y: 530, w: 1380, h: 270, type: 'solid' },
          { x: 5220, y: 400, w: 180, h: 22, type: 'oneway' },
          { x: 5980, y: 400, w: 180, h: 22, type: 'oneway' },

          // ACT III: Valley of Kings & Solar Sanctum
          { x: 6500, y: 520, w: 860, h: 280, type: 'solid' },
          { x: 6720, y: 385, w: 220, h: 22, type: 'oneway' },
          { x: 7020, y: 270, w: 210, h: 22, type: 'oneway' },
          { x: 7480, y: 500, w: 150, h: 22, type: 'crumble' },
          { x: 7730, y: 475, w: 150, h: 22, type: 'crumble' },
          { x: 7980, y: 525, w: 740, h: 275, type: 'solid' },
          { x: 8220, y: 390, w: 220, h: 22, type: 'oneway' },
          {
            x: 8800,
            y: 505,
            w: 150,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 95,
            moveSpeed: 2.1,
          },
          { x: 9060, y: 540, w: 1440, h: 260, type: 'solid' },
          { x: 9345, y: 518, w: 88, h: 22, type: 'bouncy' },
          { x: 10240, y: 518, w: 88, h: 22, type: 'bouncy' },
          { x: 9440, y: 405, w: 170, h: 22, type: 'oneway' },
          { x: 10060, y: 405, w: 170, h: 22, type: 'oneway' },
          { x: 9710, y: 280, w: 240, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1090, y: 410, w: 40, h: 130 },
          { x: 2400, y: 370, w: 40, h: 130 },
          { x: 6760, y: 385, w: 40, h: 135 },
        ],
        hazards: [
          { x: 760, y: 740, w: 110, h: 60, type: 'lava_crystal', damage: 26 },
          { x: 1200, y: 440, w: 24, h: 100, type: 'laser', cycleSec: 2.3, damage: 24 },
          { x: 1730, y: 740, w: 450, h: 60, type: 'lava_crystal', damage: 26 },
          { x: 2960, y: 740, w: 110, h: 60, type: 'spikes', damage: 25 },
          { x: 3560, y: 425, w: 24, h: 100, type: 'laser', cycleSec: 2.1, damage: 25 },
          { x: 3890, y: 740, w: 370, h: 60, type: 'lava_crystal', damage: 26 },
          { x: 4920, y: 740, w: 80, h: 60, type: 'spikes', damage: 25 },
          { x: 6380, y: 740, w: 120, h: 60, type: 'spikes', damage: 26 },
          { x: 6900, y: 420, w: 24, h: 100, type: 'laser', cycleSec: 2.0, damage: 25 },
          { x: 7360, y: 740, w: 620, h: 60, type: 'lava_crystal', damage: 28 },
          { x: 8720, y: 740, w: 340, h: 60, type: 'lava_crystal', damage: 28 },
        ],
        props: [
          { id: 1, x: 510, y: 500, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 1450, y: 255, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 2260, y: 460, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 3500, y: 300, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 4640, y: 480, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
          { id: 6, x: 7100, y: 230, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 8140, y: 485, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 8, x: 9160, y: 500, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2220, y: 500, activated: false },
          { x: 4320, y: 520, activated: false },
          { x: 6560, y: 520, activated: false },
          { x: 9120, y: 540, activated: false },
        ],
        enemySpawns: [
          { x: 520, y: 480, kind: 'heavy', patrolRange: 140, weakness: 'heavy' },
          { x: 990, y: 480, kind: 'fast', patrolRange: 130 },
          { x: 1340, y: 480, kind: 'ranged', patrolRange: 110 },
          { x: 1620, y: 355, kind: 'flying', patrolRange: 170, weakness: 'aerial' },
          { x: 2520, y: 440, kind: 'elite', patrolRange: 150 },
          { x: 2700, y: 440, kind: 'ranged', patrolRange: 100 },
          { x: 3340, y: 470, kind: 'heavy', patrolRange: 150 },
          { x: 4520, y: 460, kind: 'elite', patrolRange: 140 },
          { x: 6820, y: 460, kind: 'elite', patrolRange: 150 },
          { x: 7060, y: 345, kind: 'flying', patrolRange: 180, weakness: 'aerial' },
          { x: 8220, y: 465, kind: 'heavy', patrolRange: 140, weakness: 'heavy' },
          { x: 8480, y: 465, kind: 'ranged', patrolRange: 110 },
          { x: 9920, y: 454, kind: 'boss', bossId: 'priest_imhotep' },
        ],
        triggers: [
          { x: 170, text: 'Act I · Karnak Temple — Dash past solar obelisk beams and quicksand!' },
          { x: 5020, text: 'Act II · Anubis Warden bars the Sacred Lake Gate!' },
          { x: 6520, text: 'Act III · Valley of Kings — Ascend to the Solar Sanctum!' },
          { x: 9280, text: 'Solar Sanctum · High Priest Imhotep summons Ra’s wrath!' },
        ],
      };

    case 'alexandria':
      return {
        cityId: 'alexandria',
        width: 11000,
        height: 800,
        spawn: { x: 110, y: 450 },
        goalX: 10920,
        subBossArenaX: 5340,
        subBossSpawn: {
          x: 6220,
          y: 440,
          name: 'Pharos Corsair',
          title: 'Lighthouse Harbor Raider',
          variant: 'pharos',
          weakness: 'aerial',
        },
        bossArenaX: 9820,
        platforms: [
          // ACT I: Great Harbor Docks & Royal Library Steps
          { x: 0, y: 530, w: 780, h: 270, type: 'solid' },
          { x: 380, y: 405, w: 190, h: 22, type: 'oneway' },
          { x: 600, y: 290, w: 170, h: 22, type: 'oneway' },
          { x: 880, y: 530, w: 680, h: 270, type: 'solid' },
          { x: 1200, y: 508, w: 110, h: 22, type: 'bouncy' },
          { x: 1280, y: 340, w: 220, h: 22, type: 'oneway' },
          {
            x: 1650,
            y: 495,
            w: 150,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 145,
            moveSpeed: 2.0,
          },
          { x: 2020, y: 510, w: 780, h: 290, type: 'solid' },
          { x: 2220, y: 380, w: 220, h: 22, type: 'oneway' },
          { x: 2360, y: 255, w: 200, h: 22, type: 'oneway' },
          { x: 2900, y: 500, w: 160, h: 22, type: 'crumble' },
          { x: 3150, y: 470, w: 160, h: 22, type: 'crumble' },
          { x: 3420, y: 520, w: 740, h: 280, type: 'solid' },
          { x: 3640, y: 385, w: 220, h: 22, type: 'oneway' },

          // ACT II: Pharos Causeway & Corsair Gatekeeper Deck
          {
            x: 4250,
            y: 500,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 95,
            moveSpeed: 2.05,
          },
          { x: 4520, y: 520, w: 660, h: 280, type: 'solid' },
          { x: 5280, y: 525, w: 1400, h: 275, type: 'solid' },
          { x: 5480, y: 390, w: 180, h: 22, type: 'oneway' },
          { x: 6260, y: 390, w: 180, h: 22, type: 'oneway' },

          // ACT III: Pharos Lighthouse Ascent & Admiral Flagship Pier
          { x: 6800, y: 515, w: 760, h: 285, type: 'solid' },
          { x: 7020, y: 380, w: 220, h: 22, type: 'oneway' },
          { x: 7300, y: 260, w: 200, h: 22, type: 'oneway' },
          { x: 7670, y: 495, w: 160, h: 22, type: 'crumble' },
          {
            x: 7920,
            y: 495,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 150,
            moveSpeed: 2.15,
          },
          { x: 8280, y: 525, w: 780, h: 275, type: 'solid' },
          { x: 8480, y: 503, w: 120, h: 22, type: 'bouncy' },
          { x: 8680, y: 350, w: 230, h: 22, type: 'oneway' },
          { x: 9170, y: 500, w: 160, h: 22, type: 'crumble' },
          { x: 9440, y: 530, w: 1560, h: 270, type: 'solid' },
          { x: 9940, y: 395, w: 185, h: 22, type: 'oneway' },
          { x: 10545, y: 395, w: 185, h: 22, type: 'oneway' },
          { x: 10225, y: 275, w: 230, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 2250, y: 380, w: 40, h: 130 },
          { x: 2390, y: 255, w: 40, h: 125 },
          { x: 7050, y: 380, w: 40, h: 135 },
        ],
        hazards: [
          { x: 780, y: 730, w: 100, h: 70, type: 'water', damage: 26 },
          { x: 1560, y: 730, w: 460, h: 70, type: 'water', damage: 26 },
          { x: 2800, y: 730, w: 620, h: 70, type: 'water', damage: 26 },
          { x: 4160, y: 730, w: 360, h: 70, type: 'water', damage: 26 },
          { x: 5180, y: 730, w: 100, h: 70, type: 'water', damage: 26 },
          { x: 6680, y: 730, w: 120, h: 70, type: 'water', damage: 26 },
          { x: 7560, y: 730, w: 720, h: 70, type: 'water', damage: 28 },
          { x: 9060, y: 730, w: 380, h: 70, type: 'water', damage: 28 },
        ],
        props: [
          { id: 1, x: 460, y: 490, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 660, y: 250, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 1040, y: 490, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 2450, y: 215, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 4820, y: 480, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
          { id: 6, x: 7380, y: 220, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 8740, y: 485, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'special' },
          { id: 8, x: 9640, y: 490, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
          { id: 9, x: 10320, y: 235, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 10, x: 10840, y: 490, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2070, y: 510, activated: false },
          { x: 4580, y: 520, activated: false },
          { x: 6860, y: 515, activated: false },
          { x: 9560, y: 530, activated: false },
        ],
        enemySpawns: [
          { x: 520, y: 470, kind: 'fast', patrolRange: 140 },
          { x: 1020, y: 470, kind: 'warden', patrolRange: 120, weakness: 'heavy' },
          { x: 1370, y: 280, kind: 'sniper', patrolRange: 80, weakness: 'ranged' },
          { x: 1800, y: 340, kind: 'flying', patrolRange: 175, weakness: 'aerial' },
          { x: 2180, y: 450, kind: 'bomber', patrolRange: 150 },
          { x: 2580, y: 450, kind: 'ranged', patrolRange: 100 },
          { x: 3640, y: 460, kind: 'warden', patrolRange: 140, weakness: 'heavy' },
          { x: 4760, y: 460, kind: 'bomber', patrolRange: 150 },
          { x: 7080, y: 455, kind: 'warden', patrolRange: 150, weakness: 'heavy' },
          { x: 7340, y: 345, kind: 'flying', patrolRange: 180, weakness: 'aerial' },
          { x: 8580, y: 465, kind: 'bomber', patrolRange: 140 },
          { x: 8780, y: 295, kind: 'sniper', patrolRange: 95, weakness: 'ranged' },
          { x: 10440, y: 444, kind: 'boss', bossId: 'admiral_iskandar' },
        ],
        triggers: [
          { x: 170, text: 'Act I · Alexandria Harbor — Ride sea gusts beneath the Great Library!' },
          { x: 5300, text: 'Act II · Pharos Corsair blocks the Lighthouse Causeway!' },
          { x: 6820, text: 'Act III · Beacon Pier — Storm Admiral Iskandar’s Flagship!' },
          { x: 9780, text: 'Pharos Lighthouse · Admiral Iskandar commands the fleet!' },
        ],
      };

    case 'aswan':
      return {
        cityId: 'aswan',
        width: 11600,
        height: 800,
        spawn: { x: 110, y: 440 },
        goalX: 11520,
        subBossArenaX: 5280,
        subBossSpawn: {
          x: 6160,
          y: 440,
          name: 'Nile Granite Warden',
          title: 'First Cataract Gatekeeper',
          variant: 'granite_warden',
          weakness: 'heavy',
        },
        bossArenaX: 10200,
        platforms: [
          { x: 0, y: 530, w: 1080, h: 270, type: 'solid' },
          { x: 380, y: 405, w: 220, h: 22, type: 'oneway' },
          { x: 740, y: 315, w: 230, h: 22, type: 'oneway' },
          { x: 1150, y: 485, w: 190, h: 24, type: 'bouncy' },
          { x: 1460, y: 520, w: 900, h: 280, type: 'solid' },
          { x: 1620, y: 390, w: 240, h: 22, type: 'oneway' },
          { x: 1980, y: 295, w: 230, h: 22, type: 'oneway' },
          { x: 2430, y: 465, w: 240, h: 22, type: 'moving', moveAxis: 'x', moveRange: 130, moveSpeed: 1.55 },
          { x: 2840, y: 525, w: 820, h: 275, type: 'solid' },
          { x: 3040, y: 395, w: 220, h: 22, type: 'oneway' },
          { x: 3320, y: 285, w: 220, h: 22, type: 'oneway' },
          { x: 3730, y: 485, w: 195, h: 24, type: 'bouncy' },
          { x: 4080, y: 520, w: 920, h: 280, type: 'solid' },
          { x: 4320, y: 385, w: 250, h: 22, type: 'oneway' },
          { x: 5200, y: 530, w: 1480, h: 270, type: 'solid' },
          { x: 5460, y: 390, w: 230, h: 22, type: 'oneway' },
          { x: 6180, y: 390, w: 230, h: 22, type: 'oneway' },
          { x: 6720, y: 470, w: 190, h: 22, type: 'moving', moveAxis: 'y', moveRange: 95, moveSpeed: 1.75 },
          { x: 6960, y: 520, w: 1060, h: 280, type: 'solid' },
          { x: 7260, y: 390, w: 250, h: 22, type: 'oneway' },
          { x: 7600, y: 285, w: 240, h: 22, type: 'oneway' },
          { x: 8100, y: 480, w: 205, h: 24, type: 'bouncy' },
          { x: 8440, y: 525, w: 1040, h: 275, type: 'solid' },
          { x: 8680, y: 395, w: 240, h: 22, type: 'oneway' },
          { x: 9060, y: 295, w: 230, h: 22, type: 'oneway' },
          { x: 9560, y: 465, w: 220, h: 22, type: 'moving', moveAxis: 'x', moveRange: 120, moveSpeed: 1.85 },
          { x: 9880, y: 530, w: 1720, h: 270, type: 'solid' },
          { x: 10440, y: 395, w: 220, h: 22, type: 'oneway' },
          { x: 11060, y: 395, w: 220, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1680, y: 390, w: 32, h: 130 },
          { x: 7320, y: 390, w: 32, h: 130 },
        ],
        hazards: [
          { x: 1080, y: 730, w: 380, h: 70, type: 'water', damage: 26 },
          { x: 2360, y: 730, w: 480, h: 70, type: 'water', damage: 26 },
          { x: 3660, y: 730, w: 420, h: 70, type: 'water', damage: 26 },
          { x: 5000, y: 730, w: 200, h: 70, type: 'water', damage: 26 },
          { x: 6680, y: 730, w: 280, h: 70, type: 'water', damage: 28 },
          { x: 8020, y: 730, w: 420, h: 70, type: 'water', damage: 28 },
          { x: 8880, y: 415, w: 22, h: 110, type: 'laser', cycleSec: 2.05, damage: 24 },
          { x: 9480, y: 730, w: 400, h: 70, type: 'water', damage: 28 },
        ],
        props: [
          { id: 1, x: 480, y: 490, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 820, y: 275, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 1580, y: 480, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 3390, y: 245, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 4720, y: 480, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 6, x: 7690, y: 245, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 8580, y: 485, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 8, x: 9160, y: 255, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 9, x: 10520, y: 355, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 10, x: 11140, y: 355, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
        ],
        checkpoints: [
          { x: 2060, y: 520, activated: false },
          { x: 4660, y: 520, activated: false },
          { x: 7060, y: 520, activated: false },
          { x: 9980, y: 530, activated: false },
        ],
        enemySpawns: [
          { x: 560, y: 470, kind: 'fast', patrolRange: 140 },
          { x: 920, y: 470, kind: 'warden', patrolRange: 115, weakness: 'heavy' },
          { x: 1740, y: 460, kind: 'ranged', patrolRange: 110 },
          { x: 2080, y: 235, kind: 'sniper', patrolRange: 90, weakness: 'ranged' },
          { x: 3060, y: 465, kind: 'bomber', patrolRange: 140 },
          { x: 3420, y: 335, kind: 'flying', patrolRange: 185, weakness: 'aerial' },
          { x: 4380, y: 460, kind: 'warden', patrolRange: 135, weakness: 'heavy' },
          { x: 7340, y: 460, kind: 'elite', patrolRange: 155 },
          { x: 7660, y: 340, kind: 'flying', patrolRange: 185, weakness: 'aerial' },
          { x: 8660, y: 465, kind: 'bomber', patrolRange: 150 },
          { x: 9120, y: 235, kind: 'sniper', patrolRange: 90, weakness: 'ranged' },
          { x: 10940, y: 444, kind: 'boss', bossId: 'guardian_taharqa' },
        ],
        triggers: [
          { x: 170, text: 'Act I · Nile Cataracts — Bounce across feluccas & strike Ancient Runes!' },
          { x: 5280, text: 'Act II · Commander Zaid unleashes the Nile Granite Warden!' },
          { x: 7020, text: 'Act III · Philae Temple Isles — Breach Taharqa’s Granite Sanctuary!' },
          { x: 10200, text: 'Philae Shrine · Guardian Taharqa commands the Cataract Surge!' },
        ],
      };

    case 'damascus':
      return {
        cityId: 'damascus',
        width: 12400,
        height: 800,
        spawn: { x: 110, y: 450 },
        goalX: 12320,
        subBossArenaX: 5560,
        subBossSpawn: {
          x: 6420,
          y: 440,
          name: 'Caravan Emir Ghassan',
          title: 'Umayyad Souk Gatekeeper',
          variant: 'ghassan',
          weakness: 'slide',
        },
        bossArenaX: 11060,
        platforms: [
          // ACT I: Extended Spice Souk Rooftops & Barada Waterwheels (0 -> 5200)
          { x: 0, y: 535, w: 800, h: 265, type: 'solid' },
          { x: 340, y: 405, w: 200, h: 22, type: 'oneway' },
          { x: 580, y: 285, w: 190, h: 22, type: 'oneway' },
          { x: 910, y: 535, w: 760, h: 265, type: 'solid' },
          { x: 1080, y: 513, w: 115, h: 22, type: 'bouncy' },
          { x: 1220, y: 345, w: 240, h: 22, type: 'oneway' },
          {
            x: 1780,
            y: 500,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 155,
            moveSpeed: 1.95,
          },
          { x: 2140, y: 515, w: 820, h: 285, type: 'solid' },
          { x: 2340, y: 380, w: 220, h: 22, type: 'oneway' },
          { x: 2600, y: 255, w: 210, h: 22, type: 'oneway' },
          { x: 3060, y: 500, w: 155, h: 22, type: 'crumble' },
          { x: 3300, y: 475, w: 155, h: 22, type: 'crumble' },
          { x: 3560, y: 530, w: 820, h: 270, type: 'solid' },
          { x: 3780, y: 395, w: 220, h: 22, type: 'oneway' },
          { x: 4100, y: 295, w: 200, h: 22, type: 'oneway' },
          { x: 4480, y: 515, w: 720, h: 285, type: 'solid' },
          { x: 4720, y: 385, w: 210, h: 22, type: 'oneway' },

          // ACT II: Barada Gate Courtyard & Ghassan Arena (5300 -> 6920)
          { x: 5280, y: 495, w: 155, h: 22, type: 'crumble' },
          { x: 5500, y: 530, w: 1420, h: 270, type: 'solid' },
          { x: 5720, y: 395, w: 190, h: 22, type: 'oneway' },
          { x: 6460, y: 395, w: 190, h: 22, type: 'oneway' },

          // ACT III: Umayyad Steel Citadel & Waterwheel Spans (7040 -> 12400)
          { x: 7040, y: 520, w: 820, h: 280, type: 'solid' },
          { x: 7220, y: 498, w: 115, h: 22, type: 'bouncy' },
          { x: 7380, y: 345, w: 240, h: 22, type: 'oneway' },
          { x: 7660, y: 245, w: 200, h: 22, type: 'oneway' },
          {
            x: 7980,
            y: 495,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 100,
            moveSpeed: 2.05,
          },
          { x: 8260, y: 530, w: 860, h: 270, type: 'solid' },
          { x: 8500, y: 395, w: 240, h: 22, type: 'oneway' },
          { x: 9230, y: 505, w: 155, h: 22, type: 'crumble' },
          {
            x: 9490,
            y: 495,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 155,
            moveSpeed: 2.1,
          },
          { x: 9850, y: 520, w: 820, h: 280, type: 'solid' },
          { x: 10080, y: 385, w: 220, h: 22, type: 'oneway' },
          { x: 10770, y: 500, w: 155, h: 22, type: 'crumble' },

          // Final Damascus Citadel Arena
          { x: 10980, y: 530, w: 1420, h: 270, type: 'solid' },
          { x: 11200, y: 395, w: 185, h: 22, type: 'oneway' },
          { x: 11880, y: 395, w: 185, h: 22, type: 'oneway' },
          { x: 11520, y: 280, w: 220, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 2380, y: 380, w: 40, h: 135 },
          { x: 3820, y: 395, w: 40, h: 135 },
          { x: 8540, y: 395, w: 40, h: 135 },
        ],
        hazards: [
          { x: 800, y: 740, w: 110, h: 60, type: 'water', damage: 25 },
          { x: 1670, y: 740, w: 470, h: 60, type: 'water', damage: 26 },
          { x: 2960, y: 740, w: 600, h: 60, type: 'spikes', damage: 26 },
          { x: 4380, y: 740, w: 100, h: 60, type: 'water', damage: 26 },
          { x: 5200, y: 740, w: 300, h: 60, type: 'water', damage: 26 },
          { x: 6920, y: 740, w: 120, h: 60, type: 'spikes', damage: 26 },
          { x: 7860, y: 740, w: 400, h: 60, type: 'water', damage: 27 },
          { x: 9120, y: 740, w: 730, h: 60, type: 'water', damage: 27 },
          { x: 10670, y: 740, w: 310, h: 60, type: 'spikes', damage: 28 },
        ],
        props: [
          { id: 1, x: 460, y: 495, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 650, y: 245, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 1380, y: 495, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 2680, y: 215, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 4160, y: 255, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 6, x: 4860, y: 475, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 7, x: 7740, y: 205, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 8, x: 8740, y: 490, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 9, x: 10240, y: 480, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
          { id: 10, x: 11600, y: 240, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 11, x: 12180, y: 490, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2190, y: 515, activated: false },
          { x: 4540, y: 515, activated: false },
          { x: 7100, y: 520, activated: false },
          { x: 9910, y: 520, activated: false },
        ],
        enemySpawns: [
          { x: 540, y: 475, kind: 'fast', patrolRange: 140, weakness: 'slide' },
          { x: 1140, y: 475, kind: 'warden', patrolRange: 130, weakness: 'heavy' },
          { x: 1420, y: 300, kind: 'sniper', patrolRange: 90, weakness: 'ranged' },
          { x: 2360, y: 455, kind: 'bomber', patrolRange: 145 },
          { x: 2660, y: 340, kind: 'flying', patrolRange: 180, weakness: 'aerial' },
          { x: 3760, y: 470, kind: 'elite', patrolRange: 160 },
          { x: 4040, y: 470, kind: 'ranged', patrolRange: 110 },
          { x: 4720, y: 455, kind: 'warden', patrolRange: 135, weakness: 'heavy' },
          { x: 7340, y: 460, kind: 'bomber', patrolRange: 145 },
          { x: 7660, y: 330, kind: 'flying', patrolRange: 185, weakness: 'aerial' },
          { x: 8480, y: 465, kind: 'warden', patrolRange: 145, weakness: 'heavy' },
          { x: 8820, y: 465, kind: 'sniper', patrolRange: 100, weakness: 'ranged' },
          { x: 10140, y: 460, kind: 'elite', patrolRange: 155 },
          { x: 10210, y: 327, kind: 'sniper', patrolRange: 85, weakness: 'ranged' },
          { x: 11720, y: 444, kind: 'boss', bossId: 'emir_sayf' },
        ],
        triggers: [
          { x: 170, text: 'Act I · Damascus Spice Souk — Aleppo’s caravan trail leads into the Umayyad Gate!' },
          { x: 5520, text: 'Act II · Caravan Emir Ghassan bars the Barada Waterwheel Courtyard!' },
          { x: 7060, text: 'Act III · Steel Citadel — Ascend the high bazaar aqueducts!' },
          { x: 11020, text: 'Umayyad Citadel · Emir Sayf Al-Sham draws twin Damascus blades!' },
        ],
      };

    case 'jerusalem':
      return {
        cityId: 'jerusalem',
        width: 12900,
        height: 820,
        spawn: { x: 110, y: 450 },
        goalX: 12820,
        subBossArenaX: 5820,
        subBossSpawn: {
          x: 6680,
          y: 440,
          name: 'Rampart Warden Talha',
          title: 'Golden Gate Shieldmaster',
          variant: 'rampart_warden',
          weakness: 'ranged',
        },
        bossArenaX: 11540,
        platforms: [
          // ACT I: Golden Limestone Walls & Solar Aqueducts (0 -> 5450)
          { x: 0, y: 540, w: 820, h: 280, type: 'solid' },
          { x: 400, y: 410, w: 200, h: 22, type: 'oneway' },
          { x: 640, y: 285, w: 185, h: 22, type: 'oneway' },
          { x: 930, y: 515, w: 155, h: 22, type: 'crumble' },
          { x: 1180, y: 540, w: 800, h: 280, type: 'solid' },
          { x: 1360, y: 405, w: 230, h: 22, type: 'oneway' },
          { x: 1640, y: 280, w: 210, h: 22, type: 'oneway' },
          {
            x: 2090,
            y: 500,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 160,
            moveSpeed: 2.05,
          },
          { x: 2460, y: 510, w: 860, h: 310, type: 'solid' },
          { x: 2660, y: 375, w: 230, h: 22, type: 'oneway' },
          { x: 3020, y: 488, w: 120, h: 22, type: 'bouncy' },
          { x: 3440, y: 525, w: 840, h: 295, type: 'solid' },
          { x: 3680, y: 390, w: 220, h: 22, type: 'oneway' },
          { x: 3980, y: 270, w: 200, h: 22, type: 'oneway' },
          { x: 4390, y: 500, w: 155, h: 22, type: 'crumble' },
          { x: 4660, y: 530, w: 780, h: 290, type: 'solid' },
          { x: 4920, y: 395, w: 210, h: 22, type: 'oneway' },

          // ACT II: Golden Gate Courtyard & Warden Talha Arena (5560 -> 7180)
          {
            x: 5540,
            y: 505,
            w: 155,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 95,
            moveSpeed: 2.1,
          },
          { x: 5760, y: 535, w: 1420, h: 285, type: 'solid' },
          { x: 5980, y: 400, w: 190, h: 22, type: 'oneway' },
          { x: 6720, y: 400, w: 190, h: 22, type: 'oneway' },

          // ACT III: Sunlit Aqueducts & Dome Courtyard Ascent (7300 -> 12900)
          { x: 7300, y: 520, w: 840, h: 300, type: 'solid' },
          { x: 7500, y: 385, w: 230, h: 22, type: 'oneway' },
          { x: 7820, y: 265, w: 210, h: 22, type: 'oneway' },
          { x: 8250, y: 495, w: 155, h: 22, type: 'crumble' },
          { x: 8510, y: 470, w: 155, h: 22, type: 'crumble' },
          { x: 8780, y: 525, w: 860, h: 295, type: 'solid' },
          { x: 9020, y: 390, w: 230, h: 22, type: 'oneway' },
          {
            x: 9750,
            y: 500,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 160,
            moveSpeed: 2.15,
          },
          { x: 10120, y: 525, w: 860, h: 295, type: 'solid' },
          { x: 10340, y: 503, w: 120, h: 22, type: 'bouncy' },
          { x: 10540, y: 350, w: 230, h: 22, type: 'oneway' },
          { x: 11100, y: 500, w: 155, h: 22, type: 'crumble' },

          // Final Jerusalem Dome Ramparts Arena
          { x: 11380, y: 535, w: 1520, h: 285, type: 'solid' },
          { x: 11680, y: 400, w: 190, h: 22, type: 'oneway' },
          { x: 12400, y: 400, w: 190, h: 22, type: 'oneway' },
          { x: 12020, y: 280, w: 230, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1400, y: 405, w: 40, h: 135 },
          { x: 2700, y: 375, w: 40, h: 135 },
          { x: 7540, y: 385, w: 40, h: 135 },
        ],
        hazards: [
          { x: 820, y: 750, w: 360, h: 70, type: 'spikes', damage: 26 },
          { x: 1580, y: 435, w: 24, h: 105, type: 'laser', cycleSec: 2.1, damage: 24 },
          { x: 1980, y: 750, w: 480, h: 70, type: 'spikes', damage: 27 },
          { x: 3320, y: 750, w: 120, h: 70, type: 'spikes', damage: 26 },
          { x: 3860, y: 420, w: 24, h: 105, type: 'laser', cycleSec: 2.0, damage: 25 },
          { x: 4280, y: 750, w: 380, h: 70, type: 'spikes', damage: 27 },
          { x: 5440, y: 750, w: 320, h: 70, type: 'spikes', damage: 27 },
          { x: 7180, y: 750, w: 120, h: 70, type: 'spikes', damage: 27 },
          { x: 8140, y: 750, w: 640, h: 70, type: 'lava_crystal', damage: 28 },
          { x: 9260, y: 420, w: 24, h: 105, type: 'laser', cycleSec: 1.95, damage: 26 },
          { x: 9640, y: 750, w: 480, h: 70, type: 'spikes', damage: 28 },
          { x: 10980, y: 750, w: 400, h: 70, type: 'spikes', damage: 28 },
        ],
        props: [
          { id: 1, x: 480, y: 500, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 1720, y: 240, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 2560, y: 470, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 4060, y: 230, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 5040, y: 490, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 6, x: 7900, y: 225, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 9120, y: 485, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 8, x: 10620, y: 310, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 9, x: 12110, y: 240, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'special' },
          { id: 10, x: 12660, y: 495, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2510, y: 510, activated: false },
          { x: 4720, y: 530, activated: false },
          { x: 7360, y: 520, activated: false },
          { x: 10180, y: 525, activated: false },
        ],
        enemySpawns: [
          { x: 540, y: 480, kind: 'warden', patrolRange: 130, weakness: 'heavy' },
          { x: 1380, y: 480, kind: 'fast', patrolRange: 145, weakness: 'slide' },
          { x: 1720, y: 222, kind: 'sniper', patrolRange: 85, weakness: 'ranged' },
          { x: 2700, y: 450, kind: 'bomber', patrolRange: 150 },
          { x: 2960, y: 335, kind: 'flying', patrolRange: 185, weakness: 'aerial' },
          { x: 3720, y: 465, kind: 'warden', patrolRange: 140, weakness: 'heavy' },
          { x: 4940, y: 470, kind: 'elite', patrolRange: 155 },
          { x: 7560, y: 460, kind: 'bomber', patrolRange: 150 },
          { x: 7840, y: 330, kind: 'flying', patrolRange: 185, weakness: 'aerial' },
          { x: 9040, y: 465, kind: 'warden', patrolRange: 145, weakness: 'heavy' },
          { x: 9440, y: 465, kind: 'sniper', patrolRange: 95, weakness: 'ranged' },
          { x: 10460, y: 465, kind: 'elite', patrolRange: 160 },
          { x: 10680, y: 300, kind: 'sniper', patrolRange: 95, weakness: 'ranged' },
          { x: 12220, y: 449, kind: 'boss', bossId: 'guardian_quds' },
        ],
        triggers: [
          { x: 170, text: 'Act I · Jerusalem Ramparts — Dash past solar mirror beams along the stone wall!' },
          { x: 5780, text: 'Act II · Rampart Warden Talha locks the Golden Gate!' },
          { x: 7320, text: 'Act III · Aqueduct Bridges — Ascend to the Dome Courtyard!' },
          { x: 11500, text: 'Golden Ramparts · Guardian Salah Al-Qudsi raises the Sun Shield!' },
        ],
      };

    case 'beirut':
      return {
        cityId: 'beirut',
        width: 13200,
        height: 820,
        spawn: { x: 110, y: 450 },
        goalX: 13120,
        subBossArenaX: 5900,
        subBossSpawn: {
          x: 6780,
          y: 450,
          name: 'Cedar Highland Ranger',
          title: 'Mount Lebanon Marksman',
          variant: 'cedar_ranger',
          weakness: 'aerial',
        },
        bossArenaX: 11700,
        platforms: [
          { x: 0, y: 540, w: 1140, h: 280, type: 'solid' },
          { x: 420, y: 415, w: 230, h: 22, type: 'oneway' },
          { x: 780, y: 315, w: 230, h: 22, type: 'oneway' },
          { x: 1220, y: 490, w: 220, h: 24, type: 'bouncy' },
          { x: 1580, y: 525, w: 1160, h: 295, type: 'solid' },
          { x: 1780, y: 390, w: 240, h: 22, type: 'oneway' },
          { x: 2140, y: 290, w: 240, h: 22, type: 'oneway' },
          { x: 2840, y: 485, w: 200, h: 22, type: 'crumble' },
          { x: 3100, y: 455, w: 130, h: 22, type: 'moving', moveAxis: 'y', moveRange: 80, moveSpeed: 1.6 },
          { x: 3280, y: 530, w: 1200, h: 290, type: 'solid' },
          { x: 3560, y: 395, w: 250, h: 22, type: 'oneway' },
          { x: 3960, y: 290, w: 240, h: 22, type: 'oneway' },
          { x: 4560, y: 485, w: 220, h: 24, type: 'bouncy' },
          { x: 4880, y: 530, w: 840, h: 290, type: 'solid' },
          { x: 5820, y: 535, w: 1540, h: 285, type: 'solid' },
          { x: 6140, y: 395, w: 230, h: 22, type: 'oneway' },
          { x: 6820, y: 395, w: 230, h: 22, type: 'oneway' },
          { x: 7460, y: 480, w: 210, h: 22, type: 'crumble' },
          { x: 7780, y: 525, w: 1300, h: 295, type: 'solid' },
          { x: 8040, y: 390, w: 250, h: 22, type: 'oneway' },
          { x: 8420, y: 285, w: 240, h: 22, type: 'oneway' },
          { x: 9180, y: 485, w: 220, h: 24, type: 'bouncy' },
          { x: 9520, y: 530, w: 1360, h: 290, type: 'solid' },
          { x: 9780, y: 395, w: 240, h: 22, type: 'oneway' },
          { x: 10220, y: 295, w: 240, h: 22, type: 'oneway' },
          { x: 10980, y: 480, w: 210, h: 22, type: 'crumble' },
          { x: 11280, y: 535, w: 1920, h: 285, type: 'solid' },
          { x: 11920, y: 395, w: 230, h: 22, type: 'oneway' },
          { x: 12620, y: 395, w: 230, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1840, y: 390, w: 32, h: 135 },
          { x: 8100, y: 390, w: 32, h: 135 },
        ],
        hazards: [
          { x: 1140, y: 750, w: 440, h: 70, type: 'water', damage: 26 },
          { x: 2740, y: 750, w: 540, h: 70, type: 'water', damage: 27 },
          { x: 3860, y: 420, w: 24, h: 110, type: 'laser', cycleSec: 1.9, damage: 24 },
          { x: 4480, y: 750, w: 400, h: 70, type: 'spikes', damage: 27 },
          { x: 5720, y: 750, w: 100, h: 70, type: 'water', damage: 27 },
          { x: 7360, y: 750, w: 420, h: 70, type: 'water', damage: 28 },
          { x: 9080, y: 750, w: 440, h: 70, type: 'spikes', damage: 28 },
          { x: 10180, y: 420, w: 24, h: 110, type: 'laser', cycleSec: 1.85, damage: 26 },
          { x: 10880, y: 750, w: 400, h: 70, type: 'water', damage: 28 },
        ],
        props: [
          { id: 1, x: 480, y: 500, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 860, y: 275, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 2220, y: 250, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 4040, y: 250, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 5040, y: 490, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 6, x: 8500, y: 245, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 9660, y: 490, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 8, x: 10300, y: 255, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 9, x: 11990, y: 355, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 10, x: 12690, y: 355, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
        ],
        checkpoints: [
          { x: 2420, y: 525, activated: false },
          { x: 5140, y: 530, activated: false },
          { x: 7920, y: 525, activated: false },
          { x: 11420, y: 535, activated: false },
        ],
        enemySpawns: [
          { x: 540, y: 480, kind: 'fast', patrolRange: 145, weakness: 'slide' },
          { x: 940, y: 480, kind: 'warden', patrolRange: 120, weakness: 'heavy' },
          { x: 1840, y: 465, kind: 'bomber', patrolRange: 140 },
          { x: 2220, y: 230, kind: 'sniper', patrolRange: 95, weakness: 'ranged' },
          { x: 3620, y: 470, kind: 'elite', patrolRange: 155 },
          { x: 3980, y: 335, kind: 'flying', patrolRange: 190, weakness: 'aerial' },
          { x: 5040, y: 470, kind: 'warden', patrolRange: 140, weakness: 'heavy' },
          { x: 8160, y: 465, kind: 'bomber', patrolRange: 150 },
          { x: 8480, y: 335, kind: 'flying', patrolRange: 190, weakness: 'aerial' },
          { x: 9740, y: 470, kind: 'elite', patrolRange: 165 },
          { x: 10280, y: 235, kind: 'sniper', patrolRange: 95, weakness: 'ranged' },
          { x: 12460, y: 449, kind: 'boss', bossId: 'admiral_hiram' },
        ],
        triggers: [
          { x: 170, text: 'Act I · Cedar Highlands — Bounce across pine canopies above Byblos!' },
          { x: 5900, text: 'Act II · Commander Zaid blocks the cliffside with the Cedar Ranger!' },
          { x: 7860, text: 'Act III · Phoenician Sea Arches — Storm Admiral Hiram’s Cedar Fleet!' },
          { x: 11700, text: 'Byblos Harbor · Admiral Hiram commands the Cedar Tempest!' },
        ],
      };

    case 'petra':
      return {
        cityId: 'petra',
        width: 13600,
        height: 820,
        spawn: { x: 110, y: 450 },
        goalX: 13520,
        subBossArenaX: 6180,
        subBossSpawn: {
          x: 7060,
          y: 440,
          name: 'Siq Stone Sentinel',
          title: 'Rose Canyon Colossus',
          variant: 'siq_sentinel',
          weakness: 'heavy',
        },
        bossArenaX: 12220,
        platforms: [
          // ACT I: Narrow Rose-Red Siq Canyon & High Cliff Shelves (0 -> 5850)
          { x: 0, y: 545, w: 820, h: 275, type: 'solid' },
          { x: 420, y: 415, w: 195, h: 22, type: 'oneway' },
          { x: 640, y: 290, w: 185, h: 22, type: 'oneway' },
          { x: 940, y: 520, w: 155, h: 22, type: 'crumble' },
          { x: 1180, y: 495, w: 155, h: 22, type: 'crumble' },
          { x: 1440, y: 540, w: 820, h: 280, type: 'solid' },
          { x: 1620, y: 405, w: 230, h: 22, type: 'oneway' },
          { x: 1910, y: 275, w: 210, h: 22, type: 'oneway' },
          {
            x: 2360,
            y: 500,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 165,
            moveSpeed: 2.1,
          },
          { x: 2740, y: 515, w: 880, h: 305, type: 'solid' },
          { x: 2940, y: 380, w: 230, h: 22, type: 'oneway' },
          { x: 3300, y: 493, w: 125, h: 22, type: 'bouncy' },
          { x: 3740, y: 525, w: 860, h: 295, type: 'solid' },
          { x: 3980, y: 390, w: 230, h: 22, type: 'oneway' },
          { x: 4280, y: 265, w: 210, h: 22, type: 'oneway' },
          { x: 4720, y: 500, w: 155, h: 22, type: 'crumble' },
          { x: 4990, y: 530, w: 820, h: 290, type: 'solid' },
          { x: 5240, y: 395, w: 220, h: 22, type: 'oneway' },

          // ACT II: Canyon Gate & Siq Stone Sentinel Arena (5920 -> 7540)
          {
            x: 5900,
            y: 505,
            w: 155,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 100,
            moveSpeed: 2.15,
          },
          { x: 6120, y: 535, w: 1420, h: 285, type: 'solid' },
          { x: 6340, y: 400, w: 195, h: 22, type: 'oneway' },
          { x: 7090, y: 400, w: 195, h: 22, type: 'oneway' },

          // ACT III: Carved Treasury Gorge & Tri-Region Convergence Altar (7660 -> 13600)
          { x: 7660, y: 520, w: 880, h: 300, type: 'solid' },
          { x: 7880, y: 385, w: 230, h: 22, type: 'oneway' },
          { x: 8200, y: 260, w: 210, h: 22, type: 'oneway' },
          { x: 8660, y: 495, w: 155, h: 22, type: 'crumble' },
          { x: 8920, y: 470, w: 155, h: 22, type: 'crumble' },
          { x: 9200, y: 525, w: 880, h: 295, type: 'solid' },
          { x: 9460, y: 390, w: 230, h: 22, type: 'oneway' },
          {
            x: 10200,
            y: 500,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 165,
            moveSpeed: 2.2,
          },
          { x: 10580, y: 525, w: 900, h: 295, type: 'solid' },
          { x: 10820, y: 503, w: 125, h: 22, type: 'bouncy' },
          { x: 11040, y: 350, w: 240, h: 22, type: 'oneway' },
          { x: 11600, y: 495, w: 155, h: 22, type: 'crumble' },

          // Grand Tri-Region Convergence Altar Arena (Multi-tier + High Central Altar Bridge)
          { x: 11880, y: 535, w: 1720, h: 285, type: 'solid' },
          { x: 12235, y: 513, w: 88, h: 22, type: 'bouncy' },
          { x: 13315, y: 513, w: 88, h: 22, type: 'bouncy' },
          { x: 12360, y: 400, w: 200, h: 22, type: 'oneway' },
          { x: 13100, y: 400, w: 200, h: 22, type: 'oneway' },
          { x: 12710, y: 270, w: 240, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1660, y: 405, w: 40, h: 135 },
          { x: 2980, y: 380, w: 40, h: 135 },
          { x: 7920, y: 385, w: 40, h: 135 },
        ],
        hazards: [
          { x: 820, y: 750, w: 620, h: 70, type: 'lava_crystal', damage: 28 },
          { x: 2260, y: 750, w: 480, h: 70, type: 'lava_crystal', damage: 28 },
          { x: 3620, y: 750, w: 120, h: 70, type: 'spikes', damage: 27 },
          { x: 4600, y: 750, w: 390, h: 70, type: 'lava_crystal', damage: 28 },
          { x: 5810, y: 750, w: 310, h: 70, type: 'spikes', damage: 27 },
          { x: 7540, y: 750, w: 120, h: 70, type: 'spikes', damage: 28 },
          { x: 8540, y: 750, w: 660, h: 70, type: 'lava_crystal', damage: 29 },
          { x: 10080, y: 750, w: 500, h: 70, type: 'lava_crystal', damage: 29 },
          { x: 11480, y: 750, w: 400, h: 70, type: 'lava_crystal', damage: 29 },
        ],
        props: [
          { id: 1, x: 480, y: 505, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 1990, y: 235, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 2840, y: 475, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 4360, y: 225, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 5400, y: 490, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 6, x: 8280, y: 220, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 9600, y: 485, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 8, x: 11140, y: 310, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 9, x: 12060, y: 495, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 10, x: 12810, y: 230, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 11, x: 13380, y: 495, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2790, y: 515, activated: false },
          { x: 5050, y: 530, activated: false },
          { x: 7720, y: 520, activated: false },
          { x: 10640, y: 525, activated: false },
        ],
        enemySpawns: [
          { x: 560, y: 480, kind: 'fast', patrolRange: 140, weakness: 'slide' },
          { x: 1640, y: 480, kind: 'warden', patrolRange: 135, weakness: 'heavy' },
          { x: 1960, y: 217, kind: 'sniper', patrolRange: 85, weakness: 'ranged' },
          { x: 2940, y: 455, kind: 'bomber', patrolRange: 150 },
          { x: 3260, y: 335, kind: 'flying', patrolRange: 190, weakness: 'aerial' },
          { x: 4020, y: 465, kind: 'warden', patrolRange: 145, weakness: 'heavy' },
          { x: 5260, y: 470, kind: 'elite', patrolRange: 160 },
          { x: 7920, y: 460, kind: 'bomber', patrolRange: 155 },
          { x: 8220, y: 330, kind: 'flying', patrolRange: 190, weakness: 'aerial' },
          { x: 9480, y: 465, kind: 'warden', patrolRange: 150, weakness: 'heavy' },
          { x: 9880, y: 465, kind: 'sniper', patrolRange: 95, weakness: 'ranged' },
          { x: 10960, y: 465, kind: 'elite', patrolRange: 160 },
          { x: 11180, y: 300, kind: 'sniper', patrolRange: 95, weakness: 'ranged' },
          { x: 12920, y: 449, kind: 'boss', bossId: 'malik_petra' },
        ],
        triggers: [
          { x: 170, text: 'Act I · Petra Siq Canyon — Echoes of Anatolia & Egypt stir in the rose cliffs!' },
          { x: 6140, text: 'Act II · Siq Stone Sentinel awakens before the Treasury!' },
          { x: 7680, text: 'Act III · Treasury Gorge — Break through to the Tri-Region Altar!' },
          { x: 12180, text: 'Petra Treasury Altar · Malik Malichus unleashes the Tri-Region Seal!' },
        ],
      };

    case 'crimson_sanctum':
      return {
        cityId: 'crimson_sanctum',
        width: 14200,
        height: 820,
        spawn: { x: 110, y: 450 },
        goalX: 14120,
        subBossArenaX: 6460,
        subBossSpawn: {
          x: 7340,
          y: 440,
          name: 'Sanctum Crimson Warden',
          title: 'Syndicate Inner Gatekeeper',
          variant: 'sanctum_vanguard',
          weakness: 'heavy',
        },
        bossArenaX: 12780,
        platforms: [
          // ACT I: Syndicate Outer Obsidian Causeway (0 -> 6150)
          { x: 0, y: 545, w: 860, h: 275, type: 'solid' },
          { x: 430, y: 410, w: 205, h: 22, type: 'oneway' },
          { x: 670, y: 285, w: 195, h: 22, type: 'oneway' },
          { x: 980, y: 520, w: 155, h: 22, type: 'crumble' },
          { x: 1220, y: 495, w: 155, h: 22, type: 'crumble' },
          { x: 1490, y: 540, w: 860, h: 280, type: 'solid' },
          { x: 1680, y: 405, w: 235, h: 22, type: 'oneway' },
          { x: 1980, y: 275, w: 220, h: 22, type: 'oneway' },
          {
            x: 2450,
            y: 500,
            w: 165,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 170,
            moveSpeed: 2.15,
          },
          { x: 2840, y: 520, w: 900, h: 300, type: 'solid' },
          { x: 3040, y: 385, w: 235, h: 22, type: 'oneway' },
          { x: 3420, y: 498, w: 125, h: 22, type: 'bouncy' },
          { x: 3880, y: 525, w: 880, h: 295, type: 'solid' },
          { x: 4100, y: 390, w: 235, h: 22, type: 'oneway' },
          { x: 4410, y: 265, w: 215, h: 22, type: 'oneway' },
          { x: 4880, y: 500, w: 155, h: 22, type: 'crumble' },
          { x: 5160, y: 530, w: 860, h: 290, type: 'solid' },
          { x: 5420, y: 395, w: 225, h: 22, type: 'oneway' },

          // ACT II: Inner Gate & Sanctum Crimson Warden Arena (6140 -> 7840)
          {
            x: 6140,
            y: 505,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 105,
            moveSpeed: 2.2,
          },
          { x: 6400, y: 535, w: 1440, h: 285, type: 'solid' },
          { x: 6630, y: 400, w: 205, h: 22, type: 'oneway' },
          { x: 7380, y: 400, w: 205, h: 22, type: 'oneway' },

          // ACT III: Crimson Vault Galleries & Zayd's Convergence Throne (7960 -> 14200)
          { x: 7960, y: 520, w: 920, h: 300, type: 'solid' },
          { x: 8180, y: 385, w: 235, h: 22, type: 'oneway' },
          { x: 8510, y: 260, w: 220, h: 22, type: 'oneway' },
          { x: 9000, y: 495, w: 155, h: 22, type: 'crumble' },
          { x: 9260, y: 470, w: 155, h: 22, type: 'crumble' },
          { x: 9540, y: 525, w: 920, h: 295, type: 'solid' },
          { x: 9810, y: 390, w: 235, h: 22, type: 'oneway' },
          {
            x: 10580,
            y: 500,
            w: 165,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 170,
            moveSpeed: 2.25,
          },
          { x: 10980, y: 525, w: 940, h: 295, type: 'solid' },
          { x: 11220, y: 503, w: 125, h: 22, type: 'bouncy' },
          { x: 11460, y: 350, w: 245, h: 22, type: 'oneway' },
          { x: 12040, y: 495, w: 155, h: 22, type: 'crumble' },

          // Supreme Throne Deck (Multi-tier + High Crown Catwalk)
          { x: 12360, y: 535, w: 1840, h: 285, type: 'solid' },
          { x: 12795, y: 513, w: 88, h: 22, type: 'bouncy' },
          { x: 13905, y: 513, w: 88, h: 22, type: 'bouncy' },
          { x: 12880, y: 400, w: 210, h: 22, type: 'oneway' },
          { x: 13680, y: 400, w: 210, h: 22, type: 'oneway' },
          { x: 13260, y: 268, w: 250, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1720, y: 405, w: 40, h: 135 },
          { x: 3080, y: 385, w: 40, h: 135 },
          { x: 8220, y: 385, w: 40, h: 135 },
        ],
        hazards: [
          { x: 860, y: 750, w: 630, h: 70, type: 'lava_crystal', damage: 29 },
          { x: 2350, y: 750, w: 490, h: 70, type: 'lava_crystal', damage: 29 },
          { x: 3740, y: 750, w: 140, h: 70, type: 'spikes', damage: 28 },
          { x: 4760, y: 750, w: 400, h: 70, type: 'lava_crystal', damage: 29 },
          { x: 6020, y: 750, w: 380, h: 70, type: 'spikes', damage: 28 },
          { x: 7840, y: 750, w: 120, h: 70, type: 'spikes', damage: 28 },
          { x: 8880, y: 750, w: 660, h: 70, type: 'lava_crystal', damage: 30 },
          { x: 10460, y: 750, w: 520, h: 70, type: 'lava_crystal', damage: 30 },
          { x: 11920, y: 750, w: 440, h: 70, type: 'lava_crystal', damage: 30 },
        ],
        props: [
          { id: 1, x: 500, y: 505, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 2060, y: 235, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 2940, y: 480, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 4490, y: 225, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 5580, y: 490, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 6, x: 8590, y: 220, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 9960, y: 485, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 8, x: 11560, y: 310, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 9, x: 12520, y: 495, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 10, x: 13360, y: 228, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 11, x: 13960, y: 495, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2890, y: 520, activated: false },
          { x: 5220, y: 530, activated: false },
          { x: 8020, y: 520, activated: false },
          { x: 12440, y: 535, activated: false },
        ],
        enemySpawns: [
          { x: 580, y: 480, kind: 'fast', patrolRange: 145, weakness: 'slide' },
          { x: 1700, y: 480, kind: 'warden', patrolRange: 140, weakness: 'heavy' },
          { x: 2040, y: 217, kind: 'sniper', patrolRange: 85, weakness: 'ranged' },
          { x: 3040, y: 455, kind: 'bomber', patrolRange: 155 },
          { x: 3360, y: 335, kind: 'flying', patrolRange: 195, weakness: 'aerial' },
          { x: 4140, y: 465, kind: 'warden', patrolRange: 150, weakness: 'heavy' },
          { x: 5440, y: 470, kind: 'elite', patrolRange: 165 },
          { x: 8220, y: 460, kind: 'bomber', patrolRange: 155 },
          { x: 8530, y: 330, kind: 'flying', patrolRange: 195, weakness: 'aerial' },
          { x: 9830, y: 465, kind: 'warden', patrolRange: 155, weakness: 'heavy' },
          { x: 10240, y: 465, kind: 'sniper', patrolRange: 95, weakness: 'ranged' },
          { x: 11380, y: 465, kind: 'elite', patrolRange: 165 },
          { x: 11600, y: 300, kind: 'sniper', patrolRange: 95, weakness: 'ranged' },
          { x: 13520, y: 449, kind: 'boss', bossId: 'commander_zayd' },
        ],
        triggers: [
          { x: 170, text: 'Act I · Crimson Sanctum — Breach Commander Zaid’s hidden stronghold!' },
          { x: 6420, text: 'Act II · Sanctum Crimson Warden seals the inner gate!' },
          { x: 7980, text: 'Act III · Syndicate Vaults — Ascend toward Commander Zaid’s Throne!' },
          { x: 12740, text: 'Syndicate Throne · Commander Zaid awaits the decisive duel!' },
        ],
      };

    case 'cordoba':
      return {
        cityId: 'cordoba',
        width: 11800,
        height: 820,
        spawn: { x: 110, y: 450 },
        goalX: 11720,
        subBossArenaX: 5400,
        subBossSpawn: {
          x: 6260,
          y: 440,
          name: 'Archway Lancer Tariq',
          title: 'Mezquita Colonnade Keeper',
          variant: 'archway_lancer',
          weakness: 'slide',
        },
        bossArenaX: 10540,
        platforms: [
          // ACT I: Mezquita Arches & Roman Bridge of Córdoba
          { x: 0, y: 540, w: 860, h: 280, type: 'solid' },
          { x: 380, y: 410, w: 205, h: 22, type: 'oneway' },
          { x: 620, y: 285, w: 195, h: 22, type: 'oneway' },
          { x: 970, y: 515, w: 155, h: 22, type: 'crumble' },
          { x: 1210, y: 540, w: 840, h: 280, type: 'solid' },
          { x: 1410, y: 405, w: 230, h: 22, type: 'oneway' },
          { x: 1720, y: 280, w: 210, h: 22, type: 'oneway' },
          {
            x: 2160,
            y: 500,
            w: 165,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 150,
            moveSpeed: 1.95,
          },
          { x: 2520, y: 520, w: 860, h: 300, type: 'solid' },
          { x: 2740, y: 385, w: 230, h: 22, type: 'oneway' },
          { x: 3120, y: 498, w: 120, h: 22, type: 'bouncy' },
          { x: 3520, y: 530, w: 860, h: 290, type: 'solid' },
          { x: 3760, y: 395, w: 230, h: 22, type: 'oneway' },
          { x: 4070, y: 270, w: 210, h: 22, type: 'oneway' },
          { x: 4490, y: 505, w: 155, h: 22, type: 'crumble' },
          { x: 4750, y: 535, w: 500, h: 285, type: 'solid' },

          // ACT II: Patio of Oranges & Archway Lancer Arena
          { x: 5360, y: 535, w: 1460, h: 285, type: 'solid' },
          { x: 5600, y: 400, w: 195, h: 22, type: 'oneway' },
          { x: 6360, y: 400, w: 195, h: 22, type: 'oneway' },

          // ACT III: Roman Bridge Arches & Mezquita Dome Courtyard
          { x: 6940, y: 520, w: 860, h: 300, type: 'solid' },
          { x: 7160, y: 385, w: 230, h: 22, type: 'oneway' },
          { x: 7470, y: 265, w: 210, h: 22, type: 'oneway' },
          {
            x: 7910,
            y: 500,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 95,
            moveSpeed: 2.0,
          },
          { x: 8220, y: 525, w: 880, h: 295, type: 'solid' },
          { x: 8460, y: 390, w: 235, h: 22, type: 'oneway' },
          { x: 8820, y: 503, w: 120, h: 22, type: 'bouncy' },
          { x: 9220, y: 500, w: 155, h: 22, type: 'crumble' },
          { x: 9480, y: 525, w: 720, h: 295, type: 'solid' },
          { x: 9700, y: 390, w: 225, h: 22, type: 'oneway' },

          // Final Mezquita Courtyard Arena
          { x: 10320, y: 535, w: 1480, h: 285, type: 'solid' },
          { x: 10680, y: 400, w: 200, h: 22, type: 'oneway' },
          { x: 11340, y: 400, w: 200, h: 22, type: 'oneway' },
          { x: 11000, y: 275, w: 230, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1450, y: 405, w: 40, h: 135 },
          { x: 2780, y: 385, w: 40, h: 135 },
          { x: 7200, y: 385, w: 40, h: 135 },
        ],
        hazards: [
          { x: 860, y: 750, w: 350, h: 70, type: 'spikes', damage: 26 },
          { x: 2050, y: 750, w: 470, h: 70, type: 'spikes', damage: 26 },
          { x: 3380, y: 750, w: 140, h: 70, type: 'spikes', damage: 26 },
          { x: 4380, y: 750, w: 370, h: 70, type: 'spikes', damage: 27 },
          { x: 5250, y: 750, w: 110, h: 70, type: 'spikes', damage: 27 },
          { x: 6820, y: 750, w: 120, h: 70, type: 'spikes', damage: 27 },
          { x: 7800, y: 750, w: 420, h: 70, type: 'spikes', damage: 27 },
          { x: 9100, y: 750, w: 380, h: 70, type: 'spikes', damage: 28 },
          { x: 10200, y: 750, w: 120, h: 70, type: 'spikes', damage: 28 },
        ],
        props: [
          { id: 1, x: 460, y: 500, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 700, y: 245, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 2640, y: 480, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 4140, y: 230, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 4920, y: 495, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 6, x: 7540, y: 225, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 8620, y: 485, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'heal' },
          { id: 8, x: 9780, y: 485, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'special' },
          { id: 9, x: 11080, y: 235, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 10, x: 11580, y: 495, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2580, y: 520, activated: false },
          { x: 4820, y: 535, activated: false },
          { x: 7000, y: 520, activated: false },
          { x: 10390, y: 535, activated: false },
        ],
        enemySpawns: [
          { x: 520, y: 480, kind: 'fast', patrolRange: 140, weakness: 'slide' },
          { x: 1460, y: 480, kind: 'warden', patrolRange: 130, weakness: 'heavy' },
          { x: 1780, y: 222, kind: 'sniper', patrolRange: 85, weakness: 'ranged' },
          { x: 2800, y: 460, kind: 'bomber', patrolRange: 140 },
          { x: 3060, y: 340, kind: 'flying', patrolRange: 180, weakness: 'aerial' },
          { x: 3820, y: 470, kind: 'elite', patrolRange: 155 },
          { x: 4120, y: 470, kind: 'ranged', patrolRange: 110 },
          { x: 7220, y: 460, kind: 'warden', patrolRange: 140, weakness: 'heavy' },
          { x: 7540, y: 330, kind: 'flying', patrolRange: 185, weakness: 'aerial' },
          { x: 8500, y: 465, kind: 'bomber', patrolRange: 145 },
          { x: 9680, y: 465, kind: 'elite', patrolRange: 150 },
          { x: 9800, y: 332, kind: 'sniper', patrolRange: 85, weakness: 'ranged' },
          { x: 11120, y: 449, kind: 'boss', bossId: 'al_mansur_cordoba' },
        ],
        triggers: [
          { x: 170, text: 'Act I · Córdoba Mezquita — Cross the crimson-striped arches of Al-Andalus!' },
          { x: 5380, text: 'Act II · Archway Lancer Tariq seals the Patio of Oranges!' },
          { x: 6960, text: 'Act III · Roman Bridge — Storm Al-Mansur’s Inner Colonnade!' },
          { x: 10520, text: 'Mezquita Sanctum · Al-Mansur draws the Crescent Halberd!' },
        ],
      };

    case 'seville':
      return {
        cityId: 'seville',
        width: 12200,
        height: 820,
        spawn: { x: 110, y: 450 },
        goalX: 12120,
        subBossArenaX: 5580,
        subBossSpawn: {
          x: 6440,
          y: 440,
          name: 'Gilded Galleon Corsair',
          title: 'Torre del Oro Privateer',
          variant: 'gilded_corsair',
          weakness: 'aerial',
        },
        bossArenaX: 10880,
        platforms: [
          // ACT I: Guadalquivir Riverfront & Triana Galleon Quays
          { x: 0, y: 535, w: 880, h: 285, type: 'solid' },
          { x: 380, y: 405, w: 205, h: 22, type: 'oneway' },
          { x: 640, y: 285, w: 195, h: 22, type: 'oneway' },
          { x: 980, y: 513, w: 115, h: 22, type: 'bouncy' },
          { x: 1240, y: 530, w: 860, h: 290, type: 'solid' },
          { x: 1460, y: 395, w: 230, h: 22, type: 'oneway' },
          { x: 1780, y: 270, w: 210, h: 22, type: 'oneway' },
          {
            x: 2220,
            y: 500,
            w: 165,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 160,
            moveSpeed: 2.0,
          },
          { x: 2600, y: 520, w: 860, h: 300, type: 'solid' },
          { x: 2820, y: 385, w: 230, h: 22, type: 'oneway' },
          { x: 3570, y: 500, w: 155, h: 22, type: 'crumble' },
          { x: 3820, y: 475, w: 155, h: 22, type: 'crumble' },
          { x: 4080, y: 530, w: 860, h: 290, type: 'solid' },
          { x: 4320, y: 395, w: 230, h: 22, type: 'oneway' },
          { x: 4640, y: 275, w: 210, h: 22, type: 'oneway' },
          {
            x: 5060,
            y: 505,
            w: 160,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 90,
            moveSpeed: 2.05,
          },

          // ACT II: Alcázar Docks & Gilded Corsair Arena
          { x: 5420, y: 535, w: 1520, h: 285, type: 'solid' },
          { x: 5680, y: 400, w: 200, h: 22, type: 'oneway' },
          { x: 6440, y: 400, w: 200, h: 22, type: 'oneway' },

          // ACT III: Flagship Masts & Torre del Oro River Pier
          { x: 7060, y: 520, w: 860, h: 300, type: 'solid' },
          { x: 7280, y: 385, w: 230, h: 22, type: 'oneway' },
          { x: 7600, y: 265, w: 210, h: 22, type: 'oneway' },
          { x: 8040, y: 498, w: 120, h: 22, type: 'bouncy' },
          { x: 8300, y: 525, w: 880, h: 295, type: 'solid' },
          { x: 8560, y: 390, w: 235, h: 22, type: 'oneway' },
          {
            x: 9290,
            y: 500,
            w: 165,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 155,
            moveSpeed: 2.1,
          },
          { x: 9660, y: 525, w: 820, h: 295, type: 'solid' },
          { x: 9880, y: 390, w: 225, h: 22, type: 'oneway' },

          // Final Torre del Oro Pier Arena
          { x: 10620, y: 535, w: 1580, h: 285, type: 'solid' },
          { x: 10980, y: 400, w: 205, h: 22, type: 'oneway' },
          { x: 11720, y: 400, w: 205, h: 22, type: 'oneway' },
          { x: 11340, y: 275, w: 235, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1500, y: 395, w: 40, h: 135 },
          { x: 2860, y: 385, w: 40, h: 135 },
          { x: 7320, y: 385, w: 40, h: 135 },
        ],
        hazards: [
          { x: 880, y: 740, w: 360, h: 80, type: 'water', damage: 27 },
          { x: 2100, y: 740, w: 500, h: 80, type: 'water', damage: 27 },
          { x: 3460, y: 740, w: 620, h: 80, type: 'water', damage: 27 },
          { x: 4940, y: 740, w: 480, h: 80, type: 'water', damage: 28 },
          { x: 6940, y: 740, w: 120, h: 80, type: 'water', damage: 28 },
          { x: 7920, y: 740, w: 380, h: 80, type: 'water', damage: 28 },
          { x: 9180, y: 740, w: 480, h: 80, type: 'water', damage: 28 },
          { x: 10480, y: 740, w: 140, h: 80, type: 'water', damage: 28 },
        ],
        props: [
          { id: 1, x: 460, y: 495, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 710, y: 245, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 2720, y: 480, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 4720, y: 235, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 5500, y: 495, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 6, x: 7680, y: 225, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 8740, y: 485, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 8, x: 9960, y: 485, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 9, x: 11420, y: 235, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 10, x: 11960, y: 495, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2660, y: 520, activated: false },
          { x: 5490, y: 535, activated: false },
          { x: 7120, y: 520, activated: false },
          { x: 10720, y: 535, activated: false },
        ],
        enemySpawns: [
          { x: 540, y: 475, kind: 'fast', patrolRange: 140, weakness: 'slide' },
          { x: 1520, y: 470, kind: 'warden', patrolRange: 130, weakness: 'heavy' },
          { x: 1840, y: 212, kind: 'sniper', patrolRange: 85, weakness: 'ranged' },
          { x: 2880, y: 460, kind: 'bomber', patrolRange: 145 },
          { x: 3140, y: 340, kind: 'flying', patrolRange: 185, weakness: 'aerial' },
          { x: 4340, y: 470, kind: 'elite', patrolRange: 155 },
          { x: 4660, y: 470, kind: 'ranged', patrolRange: 110 },
          { x: 7340, y: 460, kind: 'warden', patrolRange: 145, weakness: 'heavy' },
          { x: 7660, y: 330, kind: 'flying', patrolRange: 190, weakness: 'aerial' },
          { x: 8620, y: 465, kind: 'bomber', patrolRange: 150 },
          { x: 9880, y: 465, kind: 'elite', patrolRange: 155 },
          { x: 9950, y: 332, kind: 'sniper', patrolRange: 85, weakness: 'ranged' },
          { x: 11480, y: 449, kind: 'boss', bossId: 'admiral_yazid' },
        ],
        triggers: [
          { x: 170, text: 'Act I · Seville Quays — Ride river winds past the Guadalquivir fleet!' },
          { x: 5560, text: 'Act II · Gilded Galleon Corsair blocks the Alcázar Pier!' },
          { x: 7080, text: 'Act III · Flagship Span — Ascend toward Torre del Oro!' },
          { x: 10860, text: 'Torre del Oro · Admiral Yazid commands the Golden Armada!' },
        ],
      };

    case 'toledo':
      return {
        cityId: 'toledo',
        width: 12600,
        height: 820,
        spawn: { x: 110, y: 450 },
        goalX: 12520,
        subBossArenaX: 5760,
        subBossSpawn: {
          x: 6620,
          y: 440,
          name: 'Tagus Forge Warden',
          title: 'Alcántara Crucible Guard',
          variant: 'tagus_warden',
          weakness: 'heavy',
        },
        bossArenaX: 11220,
        platforms: [
          // ACT I: Tagus Gorge & Foundry Spans
          { x: 0, y: 540, w: 860, h: 280, type: 'solid' },
          { x: 400, y: 410, w: 205, h: 22, type: 'oneway' },
          { x: 650, y: 285, w: 195, h: 22, type: 'oneway' },
          { x: 970, y: 515, w: 155, h: 22, type: 'crumble' },
          { x: 1210, y: 490, w: 155, h: 22, type: 'crumble' },
          { x: 1470, y: 535, w: 880, h: 285, type: 'solid' },
          { x: 1680, y: 400, w: 230, h: 22, type: 'oneway' },
          { x: 1990, y: 270, w: 215, h: 22, type: 'oneway' },
          {
            x: 2470,
            y: 500,
            w: 165,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 165,
            moveSpeed: 2.1,
          },
          { x: 2850, y: 520, w: 900, h: 300, type: 'solid' },
          { x: 3070, y: 385, w: 235, h: 22, type: 'oneway' },
          { x: 3440, y: 498, w: 125, h: 22, type: 'bouncy' },
          { x: 3880, y: 530, w: 880, h: 290, type: 'solid' },
          { x: 4120, y: 395, w: 235, h: 22, type: 'oneway' },
          { x: 4440, y: 270, w: 215, h: 22, type: 'oneway' },
          { x: 4880, y: 500, w: 155, h: 22, type: 'crumble' },
          { x: 5150, y: 535, w: 480, h: 285, type: 'solid' },

          // ACT II: Alcántara Steel Bridge & Forge Warden Arena
          { x: 5720, y: 535, w: 1480, h: 285, type: 'solid' },
          { x: 5960, y: 400, w: 205, h: 22, type: 'oneway' },
          { x: 6720, y: 400, w: 205, h: 22, type: 'oneway' },

          // ACT III: Molten Crucible Halls & Forgemaster Anvil
          { x: 7320, y: 520, w: 900, h: 300, type: 'solid' },
          { x: 7540, y: 385, w: 235, h: 22, type: 'oneway' },
          { x: 7860, y: 265, w: 215, h: 22, type: 'oneway' },
          {
            x: 8340,
            y: 500,
            w: 165,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 100,
            moveSpeed: 2.15,
          },
          { x: 8660, y: 525, w: 900, h: 295, type: 'solid' },
          { x: 8920, y: 390, w: 235, h: 22, type: 'oneway' },
          { x: 9280, y: 503, w: 125, h: 22, type: 'bouncy' },
          { x: 9690, y: 495, w: 155, h: 22, type: 'crumble' },
          { x: 9960, y: 525, w: 860, h: 295, type: 'solid' },
          { x: 10200, y: 390, w: 230, h: 22, type: 'oneway' },

          // Final Toledo Forge Arena
          { x: 10940, y: 535, w: 1660, h: 285, type: 'solid' },
          { x: 11340, y: 400, w: 210, h: 22, type: 'oneway' },
          { x: 12080, y: 400, w: 210, h: 22, type: 'oneway' },
          { x: 11700, y: 270, w: 240, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1720, y: 400, w: 40, h: 135 },
          { x: 3110, y: 385, w: 40, h: 135 },
          { x: 7580, y: 385, w: 40, h: 135 },
        ],
        hazards: [
          { x: 860, y: 750, w: 610, h: 70, type: 'lava_crystal', damage: 28 },
          { x: 1880, y: 430, w: 24, h: 105, type: 'laser', cycleSec: 2.0, damage: 25 },
          { x: 2350, y: 750, w: 500, h: 70, type: 'lava_crystal', damage: 28 },
          { x: 3750, y: 750, w: 130, h: 70, type: 'spikes', damage: 27 },
          { x: 4320, y: 425, w: 24, h: 105, type: 'laser', cycleSec: 1.95, damage: 26 },
          { x: 4760, y: 750, w: 390, h: 70, type: 'lava_crystal', damage: 29 },
          { x: 5630, y: 750, w: 90, h: 70, type: 'spikes', damage: 27 },
          { x: 7200, y: 750, w: 120, h: 70, type: 'spikes', damage: 28 },
          { x: 8220, y: 750, w: 440, h: 70, type: 'lava_crystal', damage: 29 },
          { x: 9560, y: 750, w: 400, h: 70, type: 'lava_crystal', damage: 29 },
          { x: 10820, y: 750, w: 120, h: 70, type: 'spikes', damage: 29 },
        ],
        props: [
          { id: 1, x: 480, y: 500, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 720, y: 245, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 2980, y: 480, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 4510, y: 230, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 5280, y: 495, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 6, x: 7940, y: 225, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 9060, y: 485, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 8, x: 10280, y: 485, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 9, x: 11790, y: 230, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 10, x: 12360, y: 495, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2910, y: 520, activated: false },
          { x: 5220, y: 535, activated: false },
          { x: 7380, y: 520, activated: false },
          { x: 11020, y: 535, activated: false },
        ],
        enemySpawns: [
          { x: 540, y: 480, kind: 'fast', patrolRange: 145, weakness: 'slide' },
          { x: 1720, y: 475, kind: 'warden', patrolRange: 135, weakness: 'heavy' },
          { x: 2050, y: 212, kind: 'sniper', patrolRange: 85, weakness: 'ranged' },
          { x: 3120, y: 460, kind: 'bomber', patrolRange: 150 },
          { x: 3380, y: 340, kind: 'flying', patrolRange: 190, weakness: 'aerial' },
          { x: 4180, y: 470, kind: 'warden', patrolRange: 145, weakness: 'heavy' },
          { x: 4480, y: 470, kind: 'ranged', patrolRange: 110 },
          { x: 7600, y: 460, kind: 'elite', patrolRange: 160 },
          { x: 7920, y: 330, kind: 'flying', patrolRange: 190, weakness: 'aerial' },
          { x: 8960, y: 465, kind: 'bomber', patrolRange: 155 },
          { x: 10180, y: 465, kind: 'warden', patrolRange: 150, weakness: 'heavy' },
          { x: 10280, y: 332, kind: 'sniper', patrolRange: 85, weakness: 'ranged' },
          { x: 11840, y: 449, kind: 'boss', bossId: 'blacksmith_qasim' },
        ],
        triggers: [
          { x: 170, text: 'Act I · Toledo Gorge — Leap clear of molten steel crucibles & lasers!' },
          { x: 5740, text: 'Act II · Tagus Forge Warden bars Alcántara Steel Bridge!' },
          { x: 7340, text: 'Act III · Grand Foundry — Ascend to Master Qasim’s Crucible!' },
          { x: 11200, text: 'Toledo Foundry · Master Blacksmith Qasim swings the Molten Hammer!' },
        ],
      };

    case 'granada':
      return {
        cityId: 'granada',
        width: 13400,
        height: 820,
        spawn: { x: 110, y: 450 },
        goalX: 13320,
        subBossArenaX: 6080,
        subBossSpawn: {
          x: 6960,
          y: 440,
          name: 'Alhambra Lion Guard',
          title: 'Nasrid Royal Champion',
          variant: 'alhambra_guard',
          weakness: 'ranged',
        },
        bossArenaX: 12040,
        platforms: [
          // ACT I: Albaicín Terraces & Sierra Nevada Snow Approaches
          { x: 0, y: 545, w: 880, h: 275, type: 'solid' },
          { x: 420, y: 410, w: 205, h: 22, type: 'oneway' },
          { x: 670, y: 285, w: 195, h: 22, type: 'oneway' },
          { x: 990, y: 520, w: 155, h: 22, type: 'crumble' },
          { x: 1240, y: 495, w: 155, h: 22, type: 'crumble' },
          { x: 1510, y: 540, w: 880, h: 280, type: 'solid' },
          { x: 1710, y: 405, w: 235, h: 22, type: 'oneway' },
          { x: 2020, y: 275, w: 220, h: 22, type: 'oneway' },
          {
            x: 2510,
            y: 500,
            w: 165,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 165,
            moveSpeed: 2.15,
          },
          { x: 2900, y: 520, w: 920, h: 300, type: 'solid' },
          { x: 3120, y: 385, w: 235, h: 22, type: 'oneway' },
          { x: 3500, y: 498, w: 125, h: 22, type: 'bouncy' },
          { x: 3960, y: 525, w: 900, h: 295, type: 'solid' },
          { x: 4200, y: 390, w: 235, h: 22, type: 'oneway' },
          { x: 4520, y: 265, w: 215, h: 22, type: 'oneway' },
          { x: 4980, y: 500, w: 155, h: 22, type: 'crumble' },
          { x: 5260, y: 530, w: 620, h: 290, type: 'solid' },
          { x: 5460, y: 395, w: 225, h: 22, type: 'oneway' },

          // ACT II: Gate of Pomegranates & Alhambra Lion Guard Arena
          { x: 6000, y: 535, w: 1500, h: 285, type: 'solid' },
          { x: 6260, y: 400, w: 205, h: 22, type: 'oneway' },
          { x: 7020, y: 400, w: 205, h: 22, type: 'oneway' },

          // ACT III: Red Bastions & Court of the Lions Final Showdown
          { x: 7620, y: 520, w: 920, h: 300, type: 'solid' },
          { x: 7860, y: 385, w: 235, h: 22, type: 'oneway' },
          { x: 8190, y: 260, w: 220, h: 22, type: 'oneway' },
          {
            x: 8660,
            y: 500,
            w: 165,
            h: 22,
            type: 'moving',
            moveAxis: 'y',
            moveRange: 105,
            moveSpeed: 2.2,
          },
          { x: 8980, y: 525, w: 920, h: 295, type: 'solid' },
          { x: 9260, y: 390, w: 235, h: 22, type: 'oneway' },
          {
            x: 10020,
            y: 500,
            w: 165,
            h: 22,
            type: 'moving',
            moveAxis: 'x',
            moveRange: 165,
            moveSpeed: 2.2,
          },
          { x: 10420, y: 525, w: 920, h: 295, type: 'solid' },
          { x: 10660, y: 503, w: 125, h: 22, type: 'bouncy' },
          { x: 10900, y: 350, w: 245, h: 22, type: 'oneway' },
          { x: 11460, y: 495, w: 155, h: 22, type: 'crumble' },

          // Final Court of the Lions Arena
          { x: 11720, y: 535, w: 1680, h: 285, type: 'solid' },
          { x: 12160, y: 400, w: 210, h: 22, type: 'oneway' },
          { x: 12920, y: 400, w: 210, h: 22, type: 'oneway' },
          { x: 12520, y: 268, w: 250, h: 22, type: 'oneway' },
        ],
        ladders: [
          { x: 1750, y: 405, w: 40, h: 135 },
          { x: 3160, y: 385, w: 40, h: 135 },
          { x: 7900, y: 385, w: 40, h: 135 },
        ],
        hazards: [
          { x: 880, y: 750, w: 630, h: 70, type: 'spikes', damage: 29 },
          { x: 2390, y: 750, w: 510, h: 70, type: 'spikes', damage: 29 },
          { x: 3820, y: 750, w: 140, h: 70, type: 'spikes', damage: 29 },
          { x: 4860, y: 750, w: 400, h: 70, type: 'spikes', damage: 29 },
          { x: 5880, y: 750, w: 120, h: 70, type: 'spikes', damage: 29 },
          { x: 7500, y: 750, w: 120, h: 70, type: 'spikes', damage: 29 },
          { x: 8540, y: 750, w: 440, h: 70, type: 'spikes', damage: 30 },
          { x: 9900, y: 750, w: 520, h: 70, type: 'spikes', damage: 30 },
          { x: 11340, y: 750, w: 380, h: 70, type: 'spikes', damage: 30 },
        ],
        props: [
          { id: 1, x: 500, y: 505, w: 36, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'coins' },
          { id: 2, x: 740, y: 245, w: 44, h: 40, kind: 'chest', chestIndex: 0, hp: 1, broken: false, drop: 'treasure' },
          { id: 3, x: 3000, y: 480, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 4, x: 4590, y: 225, w: 44, h: 40, kind: 'chest', chestIndex: 1, hp: 1, broken: false, drop: 'treasure' },
          { id: 5, x: 5620, y: 490, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'special' },
          { id: 6, x: 8260, y: 220, w: 44, h: 40, kind: 'chest', chestIndex: 2, hp: 1, broken: false, drop: 'treasure' },
          { id: 7, x: 9380, y: 485, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 8, x: 10980, y: 310, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 9, x: 11840, y: 495, w: 38, h: 40, kind: 'crate', hp: 1, broken: false, drop: 'heal' },
          { id: 10, x: 12620, y: 228, w: 38, h: 40, kind: 'vase', hp: 1, broken: false, drop: 'special' },
          { id: 11, x: 13160, y: 495, w: 38, h: 40, kind: 'barrel', hp: 1, broken: false, drop: 'heal' },
        ],
        checkpoints: [
          { x: 2950, y: 520, activated: false },
          { x: 5320, y: 530, activated: false },
          { x: 7680, y: 520, activated: false },
          { x: 11800, y: 535, activated: false },
        ],
        enemySpawns: [
          { x: 580, y: 480, kind: 'fast', patrolRange: 145, weakness: 'slide' },
          { x: 1740, y: 480, kind: 'warden', patrolRange: 140, weakness: 'heavy' },
          { x: 2080, y: 217, kind: 'sniper', patrolRange: 85, weakness: 'ranged' },
          { x: 3100, y: 455, kind: 'bomber', patrolRange: 155 },
          { x: 3440, y: 335, kind: 'flying', patrolRange: 195, weakness: 'aerial' },
          { x: 4220, y: 465, kind: 'warden', patrolRange: 150, weakness: 'heavy' },
          { x: 5520, y: 470, kind: 'elite', patrolRange: 165 },
          { x: 7900, y: 460, kind: 'bomber', patrolRange: 155 },
          { x: 8220, y: 330, kind: 'flying', patrolRange: 195, weakness: 'aerial' },
          { x: 9280, y: 465, kind: 'warden', patrolRange: 155, weakness: 'heavy' },
          { x: 9600, y: 465, kind: 'sniper', patrolRange: 95, weakness: 'ranged' },
          { x: 10820, y: 465, kind: 'elite', patrolRange: 165 },
          { x: 11020, y: 300, kind: 'sniper', patrolRange: 95, weakness: 'ranged' },
          { x: 12740, y: 449, kind: 'boss', bossId: 'sultan_nasr' },
        ],
        triggers: [
          { x: 170, text: 'Act I · Granada & Sierra Nevada — Ascend the crimson palace ramparts!' },
          { x: 6040, text: 'Act II · Alhambra Lion Guard seals the Gate of Pomegranates!' },
          { x: 7640, text: 'Act III · Nasrid Bastions — March toward the Court of the Lions!' },
          { x: 12000, text: 'Court of the Lions · Sultan Nasr unleashes the Four-Realm Finale!' },
        ],
      };
  }
}

function decorateCityExpedition(bp: LevelBlueprint): LevelBlueprint {
  const envZones: EnvZone[] = [];
  const shrines: FieldShrine[] = [];
  const extraPlatforms = [...bp.platforms];
  const extraHazards: HazardRect[] = [...bp.hazards];
  const extraProps = [...bp.props];
  const extraSpawns = [...bp.enemySpawns];
  const extraDynamicObjects = [...(bp.dynamicObjects ?? [])];
  let nextPropId = extraProps.reduce((m, p) => Math.max(m, p.id), 0) + 1;
  let nextDynId = extraDynamicObjects.reduce((m, d) => Math.max(m, d.id), 0) + 1;
  const chapterOrder = CITY_MAP[bp.cityId]?.order ?? 1;

  // 1. Place Anatolian Field Shrines cleanly on solid platforms before Act II & Act III boss arenas
  const cpPreSub = bp.checkpoints[1];
  if (cpPreSub) {
    shrines.push({
      id: 1,
      x: cpPreSub.x + 88,
      y: cpPreSub.y,
      cost: 50,
      title: 'Act II Field Shrine',
      used: false,
    });
  }
  const cpPreBoss = bp.checkpoints[bp.checkpoints.length - 1];
  if (cpPreBoss) {
    shrines.push({
      id: 2,
      x: cpPreBoss.x + 88,
      y: cpPreBoss.y,
      cost: 60,
      title: 'Citadel War Shrine',
      used: false,
    });
    const cpPlat = bp.platforms.find(
      (p) =>
        p.type === 'solid' &&
        cpPreBoss.x >= p.x &&
        cpPreBoss.x <= p.x + p.w &&
        Math.abs(p.y - cpPreBoss.y) <= 24
    );
    const merchantX =
      cpPlat && cpPreBoss.x - 95 >= cpPlat.x + 12
        ? cpPreBoss.x - 95
        : cpPlat && cpPreBoss.x + 165 + 56 <= cpPlat.x + cpPlat.w - 12
        ? cpPreBoss.x + 165
        : cpPlat
        ? Math.max(cpPlat.x + 14, Math.min(cpPlat.x + cpPlat.w - 70, cpPreBoss.x - 95))
        : cpPreBoss.x - 95;
    extraProps.push({
      id: nextPropId++,
      x: merchantX,
      y: cpPreBoss.y - 52,
      w: 56,
      h: 52,
      kind: 'merchant',
      hp: 999,
      broken: false,
      drop: 'special',
    });
  }

  // 2. Find Act I & Act III solid platforms for city-specific envZones, dynamic traps & Secret Sky Vaults
  const solidDecks = bp.platforms.filter((p) => p.type === 'solid' && p.w >= 480);
  const act1Deck = solidDecks[1] ?? solidDecks[0];
  const act1MidDeck = solidDecks[2] ?? act1Deck;
  const act3Deck =
    solidDecks.find((p) => p.x > (bp.subBossArenaX ?? 4000) + 1400 && p.x < bp.bossArenaX - 600) ??
    solidDecks[solidDecks.length - 2];

  // 1b. Secret Breakable-Wall Chamber with Regional Artifact Pedestal & Treasure Crate (overlap-safe)
  const artifactDef = ARTIFACT_DEFS.find((a) => a.cityId === bp.cityId);
  let placedChamberRect: { x: number; y: number; w: number; h: number } | null = null;
  if (act1MidDeck && artifactDef) {
    const subLimitX = bp.subBossArenaX ?? bp.bossArenaX - 800;
    const candidateDecks = [
      act1MidDeck,
      act1Deck,
      ...solidDecks.filter((d) => d !== act1MidDeck && d !== act1Deck && d.x + d.w <= subLimitX),
    ].filter((d): d is LevelBlueprint['platforms'][number] => Boolean(d));

    const overlapsRect = (
      ax: number,
      ay: number,
      aw: number,
      ah: number,
      bx: number,
      by: number,
      bw: number,
      bh: number
    ) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

    const isChamberSpotFree = (deck: LevelBlueprint['platforms'][number], cx: number, cy: number) => {
      const boxX = cx - 8;
      const boxY = cy - 122;
      const boxW = 246;
      const boxH = 152;
      const stepX = cx - 94;
      const stepY = deck.y - 90;
      const stepW = 100;
      const stepH = 34;

      for (const pr of extraProps) {
        if (
          overlapsRect(boxX - 10, boxY - 10, boxW + 20, boxH + 20, pr.x, pr.y, pr.w, pr.h) ||
          overlapsRect(stepX, stepY, stepW, stepH, pr.x, pr.y, pr.w, pr.h)
        ) {
          return false;
        }
      }
      for (const pl of extraPlatforms) {
        if (
          overlapsRect(boxX, boxY, boxW, boxH, pl.x, pl.y, pl.w, pl.h) ||
          overlapsRect(stepX + 4, stepY + 4, stepW - 8, stepH - 8, pl.x, pl.y, pl.w, pl.h)
        ) {
          return false;
        }
      }
      for (const hz of extraHazards) {
        if (
          overlapsRect(boxX, boxY, boxW, boxH, hz.x, hz.y, hz.w, hz.h) ||
          overlapsRect(stepX, stepY, stepW, stepH, hz.x, hz.y, hz.w, hz.h)
        ) {
          return false;
        }
      }
      return true;
    };

    let chosenDeck = act1MidDeck;
    let chamberX = act1MidDeck.x + Math.max(220, Math.round(act1MidDeck.w * 0.62));
    let chamberY = Math.max(150, act1MidDeck.y - 165);
    let foundSpot = false;

    for (const deck of candidateDecks) {
      const minCx = deck.x + 110;
      const maxCx = deck.x + deck.w - 235;
      if (maxCx < minCx) continue;
      const preferredCx = Math.max(minCx, Math.min(maxCx, deck.x + Math.round(deck.w * 0.62)));
      const xCandidates: number[] = [preferredCx];
      for (let cx = minCx; cx <= maxCx; cx += 28) {
        xCandidates.push(cx);
      }
      const yCandidates = [
        Math.max(150, deck.y - 165),
        Math.max(140, deck.y - 220),
        Math.max(135, deck.y - 275),
      ];
      for (const cy of yCandidates) {
        for (const cx of xCandidates) {
          if (isChamberSpotFree(deck, cx, cy)) {
            chosenDeck = deck;
            chamberX = cx;
            chamberY = cy;
            foundSpot = true;
            break;
          }
        }
        if (foundSpot) break;
      }
      if (foundSpot) break;
    }

    placedChamberRect = { x: chamberX - 96, y: chamberY - 122, w: 334, h: Math.max(152, chosenDeck.y - (chamberY - 122)) };
    extraPlatforms.push({ x: chamberX, y: chamberY, w: 230, h: 22, type: 'oneway' });
    extraPlatforms.push({ x: chamberX, y: chamberY - 114, w: 230, h: 22, type: 'solid' });
    extraPlatforms.push({ x: chamberX + 206, y: chamberY - 92, w: 24, h: 92, type: 'solid' });
    extraPlatforms.push({ x: chamberX - 90, y: chosenDeck.y - 82, w: 92, h: 18, type: 'oneway' });
    extraProps.push(
      {
        id: nextPropId++,
        x: chamberX + 14,
        y: chamberY - 92,
        w: 42,
        h: 92,
        kind: 'breakable_wall',
        hp: 2,
        broken: false,
        drop: 'coins',
      },
      {
        id: nextPropId++,
        x: chamberX + 94,
        y: chamberY - 46,
        w: 38,
        h: 46,
        kind: 'artifact_pedestal',
        artifactId: artifactDef.id,
        hp: 1,
        broken: false,
        drop: 'artifact',
      },
      {
        id: nextPropId++,
        x: chamberX + 160,
        y: chamberY - 40,
        w: 38,
        h: 40,
        kind: 'crate',
        hp: 1,
        broken: false,
        drop: 'gem',
      }
    );
  }

  if (act1Deck) {
    const ux = act1Deck.x + Math.min(220, Math.round(act1Deck.w * 0.35));
    envZones.push({
      x: ux,
      y: act1Deck.y - 260,
      w: 84,
      h: 260,
      type: 'updraft',
      force: 1080,
    });
    // Secret high sky vault platform above the Act I updraft (reward + barricade crate)
    const secretX = ux + 105;
    const secretY = Math.max(135, act1Deck.y - 265);
    extraPlatforms.push({ x: secretX, y: secretY, w: 210, h: 20, type: 'oneway' });
    extraProps.push(
      {
        id: nextPropId++,
        x: secretX + 26,
        y: secretY - 40,
        w: 38,
        h: 40,
        kind: 'crate',
        hp: 1,
        broken: false,
        drop: 'coins',
      },
      {
        id: nextPropId++,
        x: secretX + 115,
        y: secretY - 40,
        w: 38,
        h: 40,
        kind: 'barrel',
        hp: 1,
        broken: false,
        drop: 'special',
      }
    );

    // Timed erupting thermal/steam/sand vent on Act I mid deck (placed clear of chamber props)
    if (act1MidDeck) {
      let ventX = act1MidDeck.x + Math.round(act1MidDeck.w * 0.56);
      if (
        placedChamberRect &&
        ventX < placedChamberRect.x + placedChamberRect.w &&
        ventX + 52 > placedChamberRect.x
      ) {
        ventX = act1MidDeck.x + Math.round(act1MidDeck.w * 0.36);
      }
      envZones.push({
        x: ventX,
        y: act1MidDeck.y - 145,
        w: 52,
        h: 145,
        type: 'vent',
        cycleSec: 3.1,
      });

      // Ancient Puzzle Rune Switch in Egypt & Levant ruins: strike or throw a blade to raise a Vault Bridge!
      if (
        bp.cityId === 'giza' ||
        bp.cityId === 'luxor' ||
        bp.cityId === 'aswan' ||
        bp.cityId === 'damascus' ||
        bp.cityId === 'jerusalem' ||
        bp.cityId === 'beirut' ||
        bp.cityId === 'petra' ||
        bp.cityId === 'crimson_sanctum' ||
        bp.cityId === 'cordoba' ||
        bp.cityId === 'seville' ||
        bp.cityId === 'toledo' ||
        bp.cityId === 'granada'
      ) {
        extraProps.push({
          id: nextPropId++,
          x: act1MidDeck.x + Math.round(act1MidDeck.w * 0.25),
          y: act1MidDeck.y - 42,
          w: 34,
          h: 42,
          kind: 'rune_switch',
          hp: 1,
          broken: false,
          drop: 'special',
        });
      }
    }
  }

  if (act3Deck) {
    const ux3 = act3Deck.x + Math.round(act3Deck.w * 0.45);
    envZones.push({
      x: ux3,
      y: act3Deck.y - 250,
      w: 84,
      h: 250,
      type: 'updraft',
      force: 1100,
    });

    // Act III Secret Sky Vault (guarded by high perch + bonus Yakut gem crate)
    const secret3X = ux3 + 110;
    const secret3Y = Math.max(125, act3Deck.y - 265);
    extraPlatforms.push({ x: secret3X, y: secret3Y, w: 220, h: 20, type: 'oneway' });
    extraProps.push(
      {
        id: nextPropId++,
        x: secret3X + 36,
        y: secret3Y - 40,
        w: 36,
        h: 40,
        kind: 'vase',
        hp: 1,
        broken: false,
        drop: 'heal',
      },
      {
        id: nextPropId++,
        x: secret3X + 135,
        y: secret3Y - 40,
        w: 38,
        h: 40,
        kind: 'crate',
        hp: 1,
        broken: false,
        drop: 'gem',
      }
    );

    // Act III timed floor vent + oscillating sweep laser patrol hazard
    envZones.push({
      x: act3Deck.x + Math.round(act3Deck.w * 0.25),
      y: act3Deck.y - 150,
      w: 54,
      h: 150,
      type: 'vent',
      cycleSec: 2.85,
    });
    const sweepOrigin = act3Deck.x + Math.round(act3Deck.w * 0.68);
    extraHazards.push({
      x: sweepOrigin,
      originX: sweepOrigin,
      y: act3Deck.y - 115,
      w: 22,
      h: 115,
      type: 'sweep_laser',
      sweepRange: 95,
      sweepSpeed: 2.0 + chapterOrder * 0.12,
      damage: 20,
    });
  }

  // 3. Inject progressive new elite archetypes (bomber, sniper, warden) into Act I & Act III
  // (Erzurum & Alexandria already place them manually with tailored positions)
  if (bp.cityId !== 'erzurum' && bp.cityId !== 'alexandria') {
    if (act1MidDeck && chapterOrder >= 2) {
      extraSpawns.push({
        x: act1MidDeck.x + Math.round(act1MidDeck.w * 0.42),
        y: act1MidDeck.y - 70,
        kind: 'bomber',
        patrolRange: 130,
      });
    }
    if (act3Deck) {
      extraSpawns.push({
        x: act3Deck.x + Math.round(act3Deck.w * 0.78),
        y: act3Deck.y - 70,
        kind: 'sniper',
        patrolRange: 95,
        weakness: 'ranged',
      });
      if (chapterOrder >= 3) {
        extraSpawns.push({
          x: act3Deck.x + Math.round(act3Deck.w * 0.34),
          y: act3Deck.y - 76,
          kind: 'warden',
          patrolRange: 120,
          weakness: 'heavy',
        });
      }
    }
  }

  // 4. City-specific environmental mechanics + Final Arena thermal/wind lifts
  if (
    bp.cityId === 'istanbul' ||
    bp.cityId === 'antalya' ||
    bp.cityId === 'izmir' ||
    bp.cityId === 'cairo' ||
    bp.cityId === 'alexandria'
  ) {
    if (act1Deck) {
      envZones.push({
        x: act1Deck.x + act1Deck.w - 40,
        y: act1Deck.y - 190,
        w: 220,
        h: 190,
        type: 'wind_gust',
        force: bp.cityId === 'istanbul' || bp.cityId === 'cairo' ? 230 : -190,
      });
    }
    if (act3Deck) {
      envZones.push({
        x: act3Deck.x + 60,
        y: act3Deck.y - 170,
        w: 240,
        h: 170,
        type: 'wind_gust',
        force: bp.cityId === 'alexandria' ? -210 : 220,
      });
    }
    if (bp.cityId === 'antalya') {
      envZones.push({
        x: bp.bossArenaX + 465,
        y: 260,
        w: 90,
        h: 270,
        type: 'updraft',
        force: 1120,
      });
    }
    if (bp.cityId === 'alexandria') {
      // Pharos Flagship central sea-wind updraft + sweeping lighthouse searchlight beam
      envZones.push({
        x: bp.bossArenaX + 445,
        y: 270,
        w: 90,
        h: 260,
        type: 'updraft',
        force: 1140,
      });
      extraHazards.push({
        x: bp.bossArenaX + 490,
        originX: bp.bossArenaX + 490,
        y: 395,
        w: 24,
        h: 135,
        type: 'sweep_laser',
        sweepRange: 190,
        sweepSpeed: 1.65,
        damage: 20,
      });
    }
  } else if (bp.cityId === 'giza') {
    for (const deck of [act1Deck, act3Deck]) {
      if (!deck) continue;
      envZones.push({
        x: deck.x + 60,
        y: deck.y - 18,
        w: Math.max(200, Math.round(deck.w * 0.44)),
        h: 28,
        type: 'quicksand',
      });
      envZones.push({
        x: deck.x + 140,
        y: deck.y - 190,
        w: 230,
        h: 170,
        type: 'wind_gust',
        force: -210,
      });
    }
  } else if (bp.cityId === 'luxor') {
    if (act1Deck) {
      envZones.push({
        x: act1Deck.x + 70,
        y: act1Deck.y - 18,
        w: 210,
        h: 28,
        type: 'quicksand',
      });
      envZones.push({
        x: act1Deck.x + Math.round(act1Deck.w * 0.62),
        y: 80,
        w: 110,
        h: act1Deck.y - 80,
        type: 'lightning_zone',
        cycleSec: 3.1,
      });
    }
    if (act3Deck) {
      envZones.push({
        x: act3Deck.x + Math.round(act3Deck.w * 0.58),
        y: 80,
        w: 110,
        h: act3Deck.y - 80,
        type: 'lightning_zone',
        cycleSec: 2.9,
      });
    }
    envZones.push({
      x: bp.bossArenaX + 465,
      y: 265,
      w: 90,
      h: 275,
      type: 'updraft',
      force: 1130,
    });
  } else if (bp.cityId === 'trabzon' || bp.cityId === 'ankara') {
    if (act1Deck) {
      envZones.push({
        x: act1Deck.x + Math.round(act1Deck.w * 0.62),
        y: 80,
        w: 110,
        h: act1Deck.y - 80,
        type: 'lightning_zone',
        cycleSec: 3.4,
      });
    }
    if (act3Deck) {
      envZones.push({
        x: act3Deck.x + Math.round(act3Deck.w * 0.65),
        y: 80,
        w: 110,
        h: act3Deck.y - 80,
        type: 'lightning_zone',
        cycleSec: 3.1,
      });
    }
    if (bp.cityId === 'trabzon') {
      envZones.push({
        x: bp.bossArenaX + 465,
        y: 260,
        w: 90,
        h: 270,
        type: 'updraft',
        force: 1140,
      });
    }
  } else if (bp.cityId === 'erzurum') {
    for (const deck of [act1Deck, act3Deck]) {
      if (!deck) continue;
      envZones.push({
        x: deck.x + 40,
        y: deck.y - 18,
        w: Math.max(220, deck.w - 100),
        h: 28,
        type: 'ice',
      });
      envZones.push({
        x: deck.x + 120,
        y: deck.y - 190,
        w: 240,
        h: 170,
        type: 'wind_gust',
        force: -230,
      });
    }
    // Erzurum Summit Citadel central thermal updraft + glacial frost vent
    envZones.push({
      x: bp.bossArenaX + 540,
      y: 270,
      w: 90,
      h: 260,
      type: 'updraft',
      force: 1140,
    });
    envZones.push({
      x: bp.bossArenaX + 350,
      y: 385,
      w: 54,
      h: 145,
      type: 'vent',
      cycleSec: 3.6,
    });
  } else if (bp.cityId === 'damascus') {
    if (act1Deck) {
      envZones.push({
        x: act1Deck.x + act1Deck.w - 30,
        y: act1Deck.y - 190,
        w: 220,
        h: 190,
        type: 'wind_gust',
        force: 220,
      });
    }
    if (act3Deck) {
      envZones.push({
        x: act3Deck.x + 80,
        y: act3Deck.y - 180,
        w: 240,
        h: 180,
        type: 'wind_gust',
        force: -205,
      });
    }
  } else if (bp.cityId === 'jerusalem') {
    for (const deck of [act1Deck, act3Deck]) {
      if (!deck) continue;
      envZones.push({
        x: deck.x + Math.round(deck.w * 0.62),
        y: 80,
        w: 110,
        h: deck.y - 80,
        type: 'lightning_zone',
        cycleSec: 2.85,
      });
      envZones.push({
        x: deck.x + 110,
        y: deck.y - 180,
        w: 210,
        h: 180,
        type: 'wind_gust',
        force: -215,
      });
    }
  } else if (bp.cityId === 'petra') {
    for (const deck of [act1Deck, act3Deck]) {
      if (!deck) continue;
      envZones.push({
        x: deck.x + 70,
        y: deck.y - 18,
        w: Math.max(210, Math.round(deck.w * 0.4)),
        h: 28,
        type: 'quicksand',
      });
      envZones.push({
        x: deck.x + 150,
        y: deck.y - 195,
        w: 240,
        h: 195,
        type: 'wind_gust',
        force: -225,
      });
    }
    // Petra Tri-Region Convergence Altar central updraft, rose canyon vent & sweeping solar beam
    envZones.push({
      x: bp.bossArenaX + 565,
      y: 265,
      w: 92,
      h: 270,
      type: 'updraft',
      force: 1160,
    });
    envZones.push({
      x: bp.bossArenaX + 335,
      y: 390,
      w: 54,
      h: 145,
      type: 'vent',
      cycleSec: 3.3,
    });
    extraHazards.push({
      x: bp.bossArenaX + 620,
      originX: bp.bossArenaX + 620,
      y: 400,
      w: 24,
      h: 135,
      type: 'sweep_laser',
      sweepRange: 210,
      sweepSpeed: 1.75,
      damage: 22,
    });
  } else if (bp.cityId === 'crimson_sanctum') {
    for (const deck of [act1Deck, act3Deck]) {
      if (!deck) continue;
      envZones.push({
        x: deck.x + 80,
        y: deck.y - 18,
        w: Math.max(220, Math.round(deck.w * 0.38)),
        h: 28,
        type: 'quicksand',
      });
      envZones.push({
        x: deck.x + Math.round(deck.w * 0.62),
        y: 80,
        w: 110,
        h: deck.y - 80,
        type: 'lightning_zone',
        cycleSec: 2.75,
      });
    }
    envZones.push({
      x: bp.bossArenaX + 560,
      y: 265,
      w: 94,
      h: 270,
      type: 'updraft',
      force: 1180,
    });
    envZones.push({
      x: bp.bossArenaX + 340,
      y: 390,
      w: 54,
      h: 145,
      type: 'vent',
      cycleSec: 3.1,
    });
    extraHazards.push({
      x: bp.bossArenaX + 640,
      originX: bp.bossArenaX + 640,
      y: 398,
      w: 24,
      h: 137,
      type: 'sweep_laser',
      sweepRange: 220,
      sweepSpeed: 1.85,
      damage: 23,
    });
  } else if (bp.cityId === 'aswan') {
    for (const deck of [act1Deck, act3Deck]) {
      if (!deck) continue;
      envZones.push({
        x: deck.x + 90,
        y: deck.y - 185,
        w: 220,
        h: 185,
        type: 'wind_gust',
        force: -205,
      });
      envZones.push({
        x: deck.x + Math.round(deck.w * 0.65),
        y: deck.y - 150,
        w: 54,
        h: 150,
        type: 'vent',
        cycleSec: 3.2,
      });
    }
    envZones.push({
      x: bp.bossArenaX + 500,
      y: 265,
      w: 90,
      h: 265,
      type: 'updraft',
      force: 1140,
    });
  } else if (bp.cityId === 'beirut') {
    for (const deck of [act1Deck, act3Deck]) {
      if (!deck) continue;
      envZones.push({
        x: deck.x + 110,
        y: deck.y - 190,
        w: 235,
        h: 190,
        type: 'wind_gust',
        force: 225,
      });
    }
    envZones.push({
      x: bp.bossArenaX + 520,
      y: 265,
      w: 92,
      h: 270,
      type: 'updraft',
      force: 1150,
    });
    extraHazards.push({
      x: bp.bossArenaX + 580,
      originX: bp.bossArenaX + 580,
      y: 395,
      w: 24,
      h: 140,
      type: 'sweep_laser',
      sweepRange: 195,
      sweepSpeed: 1.7,
      damage: 21,
    });
  } else if (bp.cityId === 'cordoba') {
    for (const deck of [act1Deck, act3Deck]) {
      if (!deck) continue;
      envZones.push({
        x: deck.x + 120,
        y: deck.y - 185,
        w: 230,
        h: 185,
        type: 'wind_gust',
        force: 220,
      });
    }
  } else if (bp.cityId === 'seville') {
    for (const deck of [act1Deck, act3Deck]) {
      if (!deck) continue;
      envZones.push({
        x: deck.x + 90,
        y: deck.y - 185,
        w: 225,
        h: 185,
        type: 'wind_gust',
        force: -215,
      });
    }
    envZones.push({
      x: bp.bossArenaX + 490,
      y: 265,
      w: 90,
      h: 270,
      type: 'updraft',
      force: 1140,
    });
  } else if (bp.cityId === 'toledo') {
    for (const deck of [act1Deck, act3Deck]) {
      if (!deck) continue;
      envZones.push({
        x: deck.x + Math.round(deck.w * 0.6),
        y: deck.y - 155,
        w: 54,
        h: 155,
        type: 'vent',
        cycleSec: 2.95,
      });
    }
    envZones.push({
      x: bp.bossArenaX + 520,
      y: 265,
      w: 92,
      h: 270,
      type: 'updraft',
      force: 1160,
    });
  } else if (bp.cityId === 'granada') {
    for (const deck of [act1Deck, act3Deck]) {
      if (!deck) continue;
      envZones.push({
        x: deck.x + 60,
        y: deck.y - 18,
        w: Math.max(220, Math.round(deck.w * 0.42)),
        h: 28,
        type: 'ice',
      });
      envZones.push({
        x: deck.x + 140,
        y: deck.y - 190,
        w: 235,
        h: 190,
        type: 'wind_gust',
        force: -225,
      });
    }
    envZones.push({
      x: bp.bossArenaX + 545,
      y: 265,
      w: 94,
      h: 270,
      type: 'updraft',
      force: 1180,
    });
    envZones.push({
      x: bp.bossArenaX + 340,
      y: 390,
      w: 54,
      h: 145,
      type: 'vent',
      cycleSec: 3.1,
    });
    extraHazards.push({
      x: bp.bossArenaX + 630,
      originX: bp.bossArenaX + 630,
      y: 398,
      w: 24,
      h: 137,
      type: 'sweep_laser',
      sweepRange: 215,
      sweepSpeed: 1.85,
      damage: 23,
    });
  }

  // 5. Act I Physics Vault Puzzle (Push Crate + Pressure Plate -> Mechanism Sky Bridge) & Regional Surface Materials
  const findClearDeckSpot = (deck: (typeof extraPlatforms)[number], neededW: number): number | null => {
    for (let x = deck.x + 28; x <= deck.x + deck.w - neededW - 28; x += 28) {
      const blockedByProp = extraProps.some(
        (pr) => pr.x < x + neededW + 12 && pr.x + pr.w > x - 12 && Math.abs(pr.y + pr.h - deck.y) <= 24
      );
      const blockedByPlat = extraPlatforms.some(
        (pl) =>
          pl !== deck &&
          pl.y >= deck.y - 54 &&
          pl.y <= deck.y + 8 &&
          pl.x < x + neededW + 12 &&
          pl.x + pl.w > x - 12
      );
      const blockedByEnv = envZones.some(
        (z) => z.x < x + neededW + 12 && z.x + z.w > x - 12 && z.y + z.h >= deck.y - 24 && z.y <= deck.y + 12
      );
      const blockedByCp = bp.checkpoints.some((cp) => Math.abs(cp.x - (x + neededW * 0.5)) < neededW * 0.6 + 50);
      const blockedByShrine = shrines.some((sh) => Math.abs(sh.x - (x + neededW * 0.5)) < neededW * 0.6 + 60);
      const blockedBySpawn = extraSpawns.some(
        (sp) => sp.x < x + neededW + 25 && sp.x + 48 > x - 25 && Math.abs(sp.y - deck.y) < 95
      );
      if (!blockedByProp && !blockedByPlat && !blockedByEnv && !blockedByCp && !blockedByShrine && !blockedBySpawn) {
        return x;
      }
    }
    return null;
  };

  if (act1Deck) {
    const ux = act1Deck.x + Math.min(220, Math.round(act1Deck.w * 0.35));
    const secretX = ux + 105;
    const secretY = Math.max(135, act1Deck.y - 265);
    const puzzleSpot = findClearDeckSpot(act1Deck, 165);
    const switchId = 'act1_sky_bridge';

    if (puzzleSpot !== null) {
      extraDynamicObjects.push(
        {
          id: nextDynId++,
          kind: 'push_crate',
          x: puzzleSpot + 6,
          y: act1Deck.y - 40,
          w: 40,
          h: 40,
          mass: 1.4,
        },
        {
          id: nextDynId++,
          kind: 'pressure_plate',
          x: puzzleSpot + 104,
          y: act1Deck.y - 12,
          w: 50,
          h: 12,
          linkedSwitchId: switchId,
        }
      );
    } else {
      const shelfX = act1Deck.x + 24;
      const shelfY = act1Deck.y - 118;
      extraPlatforms.push({ x: shelfX, y: shelfY, w: 205, h: 20, type: 'oneway', surface: 'stone' });
      extraDynamicObjects.push(
        { id: nextDynId++, kind: 'push_crate', x: shelfX + 12, y: shelfY - 40, w: 40, h: 40, mass: 1.4 },
        { id: nextDynId++, kind: 'pressure_plate', x: shelfX + 128, y: shelfY - 12, w: 50, h: 12, linkedSwitchId: switchId }
      );
    }

    // Mechanism Sky-Bridge beside Act I Secret Vault + Bonus Yakut Gem Crate
    const vaultBridgeX = secretX + 225;
    extraPlatforms.push(
      {
        x: vaultBridgeX,
        y: secretY + 66,
        w: 135,
        h: 20,
        type: 'mechanism',
        switchId,
        targetX: vaultBridgeX,
        targetY: secretY,
        activated: false,
        surface: 'metal',
      },
      {
        x: vaultBridgeX + 145,
        y: secretY,
        w: 110,
        h: 20,
        type: 'oneway',
        surface: 'wood',
      }
    );
    extraProps.push({
      id: nextPropId++,
      x: vaultBridgeX + 178,
      y: secretY - 40,
      w: 38,
      h: 40,
      kind: 'crate',
      hp: 1,
      broken: false,
      drop: 'gem',
    });
  }

  if (act3Deck) {
    const slopeSpot = findClearDeckSpot(act3Deck, 180);
    if (slopeSpot !== null) {
      extraPlatforms.push({
        x: slopeSpot,
        y: act3Deck.y - 42,
        w: 145,
        h: 42,
        type: 'slope',
        slopeDir: 'up_left',
        slopeRise: 42,
        surface: 'stone',
      });
      extraDynamicObjects.push({
        id: nextDynId++,
        kind: 'rolling_barrel',
        x: slopeSpot + 12,
        y: act3Deck.y - 80,
        w: 36,
        h: 36,
        mass: 1.0,
      });
    }
  }

  const regionalGroundSurface =
    bp.cityId === 'erzurum' || bp.cityId === 'granada'
      ? 'ice'
      : bp.cityId === 'cairo' ||
        bp.cityId === 'giza' ||
        bp.cityId === 'luxor' ||
        bp.cityId === 'aswan' ||
        bp.cityId === 'petra'
      ? 'sand'
      : bp.cityId === 'istanbul' ||
        bp.cityId === 'antalya' ||
        bp.cityId === 'izmir' ||
        bp.cityId === 'alexandria' ||
        bp.cityId === 'beirut' ||
        bp.cityId === 'seville'
      ? 'wood'
      : 'stone';

  for (const plat of extraPlatforms) {
    if (!plat.surface) {
      if (plat.type === 'oneway' || plat.type === 'swing') {
        plat.surface = 'wood';
      } else if (plat.type === 'moving' || plat.type === 'path' || plat.type === 'mechanism' || plat.type === 'falling') {
        plat.surface = 'metal';
      } else if (plat.type === 'solid') {
        plat.surface = regionalGroundSurface === 'ice' ? 'stone' : regionalGroundSurface;
      }
    }
  }

  return {
    ...bp,
    platforms: extraPlatforms,
    dynamicObjects: extraDynamicObjects,
    hazards: extraHazards,
    props: extraProps,
    enemySpawns: extraSpawns,
    envZones,
    shrines,
  };
}

export function buildArenaLevel(
  cityId: CityId,
  variant: 'standard' | 'survival' | 'extra' = 'standard'
): LevelBlueprint {
  if (variant === 'survival') {
    return {
      cityId,
      width: 1440,
      height: 720,
      spawn: { x: 720, y: 480 },
      goalX: 9999,
      bossArenaX: 0,
      platforms: [
        { x: 0, y: 560, w: 1440, h: 160, type: 'solid' },
        { x: 110, y: 428, w: 250, h: 22, type: 'oneway' },
        { x: 1080, y: 428, w: 250, h: 22, type: 'oneway' },
        { x: 480, y: 390, w: 480, h: 22, type: 'oneway' },
        { x: 260, y: 268, w: 220, h: 20, type: 'oneway' },
        { x: 960, y: 268, w: 220, h: 20, type: 'oneway' },
        { x: 44, y: 538, w: 96, h: 22, type: 'bouncy' },
        { x: 1300, y: 538, w: 96, h: 22, type: 'bouncy' },
      ],
      ladders: [
        { x: 492, y: 390, w: 40, h: 170 },
        { x: 908, y: 390, w: 40, h: 170 },
      ],
      hazards: [
        { x: 180, y: 550, w: 68, h: 12, type: 'spikes', damage: 14 },
        { x: 1192, y: 550, w: 68, h: 12, type: 'spikes', damage: 14 },
      ],
      envZones: [
        { x: 675, y: 210, w: 90, h: 180, type: 'updraft', force: 960 },
      ],
      props: [
        { id: 9001, x: 700, y: 508, w: 56, h: 52, kind: 'merchant', hp: 999, broken: false, drop: 'special' },
      ],
      checkpoints: [],
      enemySpawns: [],
    };
  }

  if (variant === 'extra') {
    return {
      cityId,
      width: 1360,
      height: 720,
      spawn: { x: 420, y: 480 },
      goalX: 9999,
      bossArenaX: 0,
      platforms: [
        { x: 0, y: 560, w: 1360, h: 160, type: 'solid' },
        { x: 120, y: 428, w: 240, h: 22, type: 'oneway' },
        { x: 1000, y: 428, w: 240, h: 22, type: 'oneway' },
        { x: 520, y: 345, w: 320, h: 22, type: 'oneway' },
        { x: 40, y: 538, w: 95, h: 22, type: 'bouncy' },
        { x: 1225, y: 538, w: 95, h: 22, type: 'bouncy' },
      ],
      ladders: [
        { x: 530, y: 345, w: 40, h: 215 },
        { x: 790, y: 345, w: 40, h: 215 },
      ],
      hazards: [],
      props: [],
      checkpoints: [],
      enemySpawns: [],
    };
  }

  return {
    cityId,
    width: 1280,
    height: 720,
    spawn: { x: 640, y: 480 },
    goalX: 9999,
    bossArenaX: 0,
    platforms: [
      { x: 0, y: 560, w: 1280, h: 160, type: 'solid' },
      { x: 140, y: 430, w: 220, h: 22, type: 'oneway' },
      { x: 920, y: 430, w: 220, h: 22, type: 'oneway' },
      { x: 520, y: 330, w: 240, h: 22, type: 'oneway' },
      { x: 250, y: 268, w: 170, h: 20, type: 'oneway' },
      { x: 860, y: 268, w: 170, h: 20, type: 'oneway' },
      { x: 40, y: 538, w: 95, h: 22, type: 'bouncy' },
      { x: 1145, y: 538, w: 95, h: 22, type: 'bouncy' },
    ],
    ladders: [],
    hazards: [],
    envZones: [
      { x: 594, y: 210, w: 92, h: 350, type: 'updraft', force: 1120 },
    ],
    props: [],
    checkpoints: [],
    enemySpawns: [],
  };
}
