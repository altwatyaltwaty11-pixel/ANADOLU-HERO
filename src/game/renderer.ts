import { FLYING_BOSS_PROFILES, FlyingBossProfile, isFlyingBossId } from './bossAbilitySystem';
import { ARTIFACT_DEFS, SHIELD_DEFS, WEAPON_DEFS } from './data';
import { getOrCreatePlayerSpriteSheet, PlayerAnimRow } from './spriteSheet';
import { EnemyEntity, getCitySealColors, PlayerEntity, WorldState } from './worldTypes';

const PX = 2; // 2x2 pixel grid inside 1280x720 (640x360 logical 16-bit canvas)
const OUTLINE = '#090D16';

function snap(v: number): number {
  return Math.round(v / PX) * PX;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbStr(r: number, g: number, b: number): string {
  return `rgb(${Math.max(0, Math.min(255, Math.round(r)))},${Math.max(0, Math.min(255, Math.round(g)))},${Math.max(0, Math.min(255, Math.round(b)))})`;
}

function lerpColor(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbStr(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

function shadeHex(hex: string, delta: number): string {
  const [r, g, b] = hexToRgb(hex);
  return rgbStr(r + delta, g + delta, b + delta);
}

function pxRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(snap(x), snap(y), Math.max(PX, snap(w)), Math.max(PX, snap(h)));
}

function pxBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = OUTLINE
) {
  const sx = snap(x);
  const sy = snap(y);
  const sw = Math.max(PX * 2, snap(w));
  const sh = Math.max(PX * 2, snap(h));
  ctx.fillStyle = outline;
  ctx.fillRect(sx - PX, sy - PX, sw + PX * 2, sh + PX * 2);
  ctx.fillStyle = fill;
  ctx.fillRect(sx, sy, sw, sh);
}

export function renderWorld(ctx: CanvasRenderingContext2D, world: WorldState) {
  const viewW = 1280;
  const viewH = 720;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Pixel-snapped screen shake offset
  let shakeX = 0;
  let shakeY = 0;
  if (world.shakeTimer > 0 && world.shakeIntensity > 0) {
    shakeX = snap((Math.random() - 0.5) * 2 * world.shakeIntensity);
    shakeY = snap((Math.random() - 0.5) * 2 * world.shakeIntensity);
  }

  // 1. 16-bit Dithered Sky & City Parallax Backdrop
  drawBackdrop(ctx, world, viewW, viewH);

  ctx.translate(snap(-world.cameraX + shakeX), snap(-world.cameraY + shakeY));
  const camLeft = world.cameraX - 140;
  const camRight = world.cameraX + viewW + 140;

  // 1.5 Alhambra Court of the Lions Royal Final Arena Architecture (Granada Stage 22)
  if (world.chapter.id === 'granada' && camRight >= world.bossArenaX - 160) {
    drawAlhambraCourtBackdrop(ctx, world, camLeft, camRight);
  }

  // 2. Ladders
  for (const l of world.ladders) {
    if (l.x + l.w < camLeft || l.x > camRight) continue;
    drawLadder(ctx, l.x, l.y, l.w, l.h);
  }

  // 3. Textured Pixel Platforms
  for (const p of world.platforms) {
    if (p.x + p.w < camLeft || p.x > camRight) continue;
    if (
      (p.type === 'crumble' && p.respawnTimer && p.respawnTimer > 0) ||
      (p.type === 'falling' && p.fallState === 'respawning')
    ) {
      ctx.save();
      ctx.fillStyle = p.type === 'falling' ? 'rgba(251, 191, 36, 0.25)' : 'rgba(255,255,255,0.22)';
      const gx = snap(p.x);
      const gy = snap(p.y);
      for (let dx = 0; dx < p.w; dx += 12) {
        ctx.fillRect(gx + dx, gy, 6, PX);
        ctx.fillRect(gx + dx, gy + snap(p.h) - PX, 6, PX);
      }
      ctx.restore();
      continue;
    }
    drawPlatform(ctx, world, p);
  }

  // 4. Hazards
  for (const h of world.hazards) {
    if (h.x + h.w < camLeft || h.x > camRight) continue;
    drawHazard(ctx, world, h);
  }

  // 5. Checkpoints, Environmental Zones, Field Shrines & Act II Gatekeeper Energy Seals
  for (const cp of world.checkpoints) {
    if (cp.x < camLeft || cp.x > camRight) continue;
    drawCheckpoint(ctx, cp.x, cp.y, cp.activated, world.elapsedSec);
  }
  drawEnvZones(ctx, world);
  drawShrines(ctx, world);
  drawEnergySeals(ctx, world);

  // 5.5 Relic Defense Beacon (Protect the Relic objective)
  if (world.relicBeacon) {
    drawRelicBeacon(ctx, world);
  }

  // 5.8 Dynamic Physics Objects (pressure plates first, then crates/barrels/weights)
  for (const obj of world.dynamicObjects) {
    if (!obj.broken && obj.kind === 'pressure_plate') {
      if (obj.x + obj.w < camLeft || obj.x > camRight) continue;
      drawDynamicObject(ctx, world, obj);
    }
  }
  for (const obj of world.dynamicObjects) {
    if (!obj.broken && obj.kind !== 'pressure_plate') {
      if (obj.x + obj.w < camLeft || obj.x > camRight) continue;
      drawDynamicObject(ctx, world, obj);
    }
  }

  // 6. Props, Secret Walls, Artifact Pedestals & Merchant Stalls
  for (const prop of world.props) {
    if (!prop.broken) {
      if (prop.x + prop.w < camLeft || prop.x > camRight) continue;
      drawProp(
        ctx,
        prop.x,
        prop.y,
        prop.w,
        prop.h,
        prop.kind,
        world.elapsedSec,
        prop.artifactId,
        prop.merchantTitle,
        world.player,
        prop
      );
    }
  }

  // 7. Pixel Pickups
  for (const pk of world.pickups) {
    if (pk.x + 24 < camLeft || pk.x - 24 > camRight) continue;
    const bob = snap(Math.sin(world.elapsedSec * 5 + pk.bobOffset) * 4);
    const px = snap(pk.x);
    const py = snap(pk.y + bob);
    if (pk.kind === 'coin') {
      const spinW = Math.max(4, snap(Math.abs(Math.cos(world.elapsedSec * 6 + pk.bobOffset)) * 12 + 4));
      pxBox(ctx, px - spinW * 0.5, py - 8, spinW, 16, '#EAB308');
      pxRect(ctx, px - spinW * 0.5 + 2, py - 6, Math.max(2, spinW - 4), 12, '#FACC15');
      pxRect(ctx, px - 2, py - 4, 2, 8, '#FEF9C3');
    } else if (pk.kind === 'heal') {
      pxBox(ctx, px - 10, py - 10, 20, 20, '#059669');
      pxRect(ctx, px - 8, py - 8, 16, 4, '#34D399');
      pxRect(ctx, px - 2, py - 6, 4, 12, '#FFFFFF');
      pxRect(ctx, px - 6, py - 2, 12, 4, '#FFFFFF');
    } else if (pk.kind === 'ammo') {
      // Crescent Blade Supply Pickup
      pxBox(ctx, px - 9, py - 9, 18, 18, '#0284C7');
      pxRect(ctx, px - 6, py - 6, 12, 4, '#38BDF8');
      pxRect(ctx, px - 4, py - 2, 10, 4, '#E0F2FE');
      pxRect(ctx, px - 6, py + 2, 8, 4, '#7DD3FC');
    } else if (pk.kind === 'gem') {
      // Ruby Yakut Gem Pickup
      pxBox(ctx, px - 9, py - 9, 18, 18, '#9F1239');
      pxRect(ctx, px - 6, py - 6, 12, 12, '#F43F5E');
      pxRect(ctx, px - 4, py - 4, 4, 4, '#FECDD3');
    } else {
      // Fury Orb pixel diamond
      pxBox(ctx, px - 8, py - 8, 16, 16, '#D97706');
      pxRect(ctx, px - 6, py - 6, 12, 12, '#F59E0B');
      pxRect(ctx, px - 4, py - 4, 4, 4, '#FEF08A');
    }
  }

  // 8. Pixel Dash / Dodge Afterimages
  for (const ai of world.afterImages) {
    if (ai.x + ai.w < camLeft || ai.x > camRight) continue;
    ctx.save();
    ctx.globalAlpha = ai.alpha * 0.5;
    pxRect(ctx, ai.x, ai.y, ai.w, ai.h, ai.color);
    pxRect(ctx, ai.x + 4, ai.y + 4, ai.w - 8, 6, '#FFFFFF');
    ctx.restore();
  }

  // 9. Enemies & Bosses
  for (const e of world.enemies) {
    if (e.kind !== 'boss' && !e.isSubBoss && (e.x + e.w < camLeft - 100 || e.x > camRight + 100)) continue;
    drawEnemy(ctx, world, e);
  }

  // 10. Player (Aras)
  drawPlayer(ctx, world, world.player);

  // 11. Pixel Projectiles
  for (const pr of world.projectiles) {
    if (pr.x + pr.w < camLeft || pr.x > camRight) continue;
    const px = snap(pr.x);
    const py = snap(pr.y);
    const pw = snap(pr.w);
    const ph = snap(pr.h);
    if (pr.kind === 'telegraph') {
      const pulse = Math.floor(world.elapsedSec * 18) % 2 === 0;
      ctx.save();
      ctx.globalAlpha = pulse ? 0.42 : 0.22;
      ctx.fillStyle = pr.color;
      ctx.fillRect(px, py, pw, ph);
      ctx.globalAlpha = 0.9;
      pxRect(ctx, px, py, pw, 4, pr.color);
      pxRect(ctx, px, py + ph - 4, pw, 4, pr.color);
      for (let dy = py + 12; dy < py + ph - 12; dy += 20) {
        ctx.fillRect(px + snap(pw * 0.5) - 2, dy, 4, 10);
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 18px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', px + snap(pw * 0.5), Math.max(44, py + 24));
      ctx.restore();
    } else if (pr.kind === 'blade') {
      const spinPhase = Math.floor(world.elapsedSec * 16) % 4;
      if (pr.weaponId === 'ottoman_chakram') {
        pxBox(ctx, px, py, 20, 20, '#B45309');
        pxRect(ctx, px + 2, py + 2, 16, 16, '#F59E0B');
        pxRect(ctx, px + 6, py + 6, 8, 8, '#090D16');
        ctx.fillStyle = '#FEF08A';
        if (spinPhase % 2 === 0) {
          ctx.fillRect(px + 2, py + 8, 4, 4);
          ctx.fillRect(px + 14, py + 8, 4, 4);
        } else {
          ctx.fillRect(px + 8, py + 2, 4, 4);
          ctx.fillRect(px + 8, py + 14, 4, 4);
        }
      } else if (pr.weaponId === 'damascus_knives') {
        const dir = pr.vx >= 0 ? 1 : -1;
        pxBox(ctx, px, py + 6, 20, 6, '#059669');
        pxRect(ctx, px + (dir > 0 ? 4 : 0), py + 7, 16, 4, '#D1FAE5');
        pxRect(ctx, px + (dir > 0 ? 0 : 16), py + 5, 4, 8, '#F59E0B');
      } else if (pr.weaponId === 'solar_spear') {
        const dir = pr.vx >= 0 ? 1 : -1;
        pxBox(ctx, px, py + 2, 28, 8, '#D97706');
        pxRect(ctx, px + 2, py + 4, 24, 4, '#FEF08A');
        pxRect(ctx, px + (dir > 0 ? 22 : 0), py + 1, 6, 10, '#FFFFFF');
      } else if (pr.weaponId === 'cedar_glaive') {
        pxBox(ctx, px, py, 26, 26, '#9F1239');
        pxRect(ctx, px + 4, py + 4, 18, 18, '#F43F5E');
        ctx.fillStyle = '#FFE4E6';
        if (spinPhase === 0) ctx.fillRect(px + 2, py + 2, 22, 6);
        else if (spinPhase === 1) ctx.fillRect(px + 18, py + 2, 6, 22);
        else if (spinPhase === 2) ctx.fillRect(px + 2, py + 18, 22, 6);
        else ctx.fillRect(px + 2, py + 2, 6, 22);
      } else {
        pxBox(ctx, px, py, 16, 16, pr.color);
        ctx.fillStyle = '#FFFFFF';
        if (spinPhase === 0) ctx.fillRect(px + 2, py + 2, 12, 4);
        else if (spinPhase === 1) ctx.fillRect(px + 10, py + 2, 4, 12);
        else if (spinPhase === 2) ctx.fillRect(px + 2, py + 10, 12, 4);
        else ctx.fillRect(px + 2, py + 2, 4, 12);
      }
    } else if (pr.kind === 'cannonball') {
      pxBox(ctx, px, py, pw, ph, '#1E293B');
      pxRect(ctx, px + 4, py + 4, 8, 8, '#64748B');
      pxRect(ctx, px + snap(pw * 0.5) - 2, py - 6, 4, 6, '#F59E0B');
      pxRect(ctx, px + snap(pw * 0.5) - 2, py - 8, 4, 4, '#FEF08A');
    } else if (pr.kind === 'laser_beam') {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pr.life * 3.5);
      pxRect(ctx, px, py, pw, ph, pr.color);
      pxRect(ctx, px + 6, py, Math.max(4, pw - 12), ph, '#FFFFFF');
      ctx.restore();
    } else if (pr.kind === 'ice_spike') {
      pxBox(ctx, px, py, pw, ph, '#0284C7');
      pxRect(ctx, px + 4, py + 2, Math.max(4, pw - 8), Math.max(6, ph - 8), '#7DD3FC');
      pxRect(ctx, px + snap(pw * 0.5) - 2, py + ph - 10, 4, 10, '#F0F9FF');
    } else if (pr.kind === 'geyser') {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pr.life * 2);
      pxBox(ctx, px, py, pw, ph, '#0284C7');
      pxRect(ctx, px + 6, py + 2, pw - 12, ph - 4, '#38BDF8');
      pxRect(ctx, px + 12, py + 2, Math.max(4, pw - 24), ph - 4, '#E0F2FE');
      pxRect(ctx, px - 4, py, pw + 8, 8, '#F0F9FF');
      ctx.restore();
    } else if (pr.kind === 'barrel') {
      pxBox(ctx, px, py, 24, 24, '#92400E');
      pxRect(ctx, px + 2, py + 4, 20, 4, '#F59E0B');
      pxRect(ctx, px + 2, py + 16, 20, 4, '#F59E0B');
      pxRect(ctx, px + 8, py + 8, 8, 8, '#B45309');
    } else if (pr.kind === 'shockwave') {
      const steps = 4;
      for (let s = 0; s < steps; s++) {
        const sw = Math.max(4, snap((pw * (steps - s)) / steps));
        const sh = snap(ph / steps);
        pxRect(ctx, px + (pw - sw) * 0.5, py + ph - (s + 1) * sh, sw, sh, s >= 2 ? '#FEF08A' : pr.color);
      }
    } else if (pr.kind === 'stalactite') {
      pxBox(ctx, px, py, 24, 16, pr.color);
      pxBox(ctx, px + 4, py + 16, 16, 12, pr.color);
      pxBox(ctx, px + 8, py + 28, 8, 10, '#FFFFFF');
    } else {
      pxBox(ctx, px, py, pw, ph, pr.color);
      pxRect(ctx, px + 2, py + 2, Math.max(4, pw - 6), 4, '#FFFFFF');
    }
  }

  // 12. Crisp Pixel Particles
  for (const pt of world.particles) {
    if (pt.x + 40 < camLeft || pt.x - 40 > camRight) continue;
    ctx.save();
    ctx.globalAlpha = pt.alpha;
    const psize = Math.max(PX, snap(pt.size * 1.4));
    if (pt.shape === 'ring') {
      const rx = snap(pt.x - pt.size);
      const ry = snap(pt.y - pt.size * 0.35);
      const rw = Math.max(8, snap(pt.size * 2));
      const rh = Math.max(4, snap(pt.size * 0.7));
      ctx.fillStyle = pt.color;
      ctx.fillRect(rx, ry, rw, PX);
      ctx.fillRect(rx, ry + rh, rw, PX);
    } else if (pt.shape === 'spark') {
      pxRect(ctx, pt.x - psize * 0.5, pt.y - psize * 0.5, psize * 1.5, PX * 2, pt.color);
      pxRect(ctx, pt.x - PX, pt.y - PX, PX * 2, PX * 2, '#FFFFFF');
    } else {
      pxRect(ctx, pt.x - psize * 0.5, pt.y - psize * 0.5, psize, psize, pt.color);
    }
    ctx.restore();
  }

  // 13. Pixel Floating Combat Numbers
  for (const ft of world.floatingTexts) {
    if (ft.x + 120 < camLeft || ft.x - 120 > camRight) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, ft.life / (ft.maxLife * 0.4));
    ctx.font = `700 ${Math.max(12, Math.round(ft.size * 0.85))}px "Silkscreen", monospace`;
    ctx.textAlign = 'center';
    const fx = snap(ft.x);
    const fy = snap(ft.y);
    ctx.fillStyle = OUTLINE;
    ctx.fillText(ft.text, fx + 2, fy + 2);
    ctx.fillText(ft.text, fx - 2, fy);
    ctx.fillText(ft.text, fx, fy - 2);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, fx, fy);
    ctx.restore();
  }

  ctx.restore();

  // 14. Foreground Pixel Weather & Screen Flash
  drawWeather(ctx, world, viewW, viewH);

  if (world.flashAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = world.flashAlpha;
    ctx.fillStyle = world.flashColor;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }
}

function drawBackdrop(ctx: CanvasRenderingContext2D, world: WorldState, w: number, h: number) {
  const th = world.chapter.theme;

  // 16-bit Stepped Sky Bands with Bayer Checkerboard Dithering Seams
  const bands = 8;
  const bandH = Math.ceil(h / bands);
  for (let b = 0; b < bands; b++) {
    const colA = lerpColor(th.skyTop, th.skyBottom, b / (bands - 1));
    ctx.fillStyle = colA;
    ctx.fillRect(0, b * bandH, w, bandH);

    if (b < bands - 1) {
      const colB = lerpColor(th.skyTop, th.skyBottom, (b + 1) / (bands - 1));
      ctx.fillStyle = colB;
      const seamY = (b + 1) * bandH - 8;
      for (let x = 0; x < w; x += 8) {
        ctx.fillRect(x, seamY, 4, 4);
        ctx.fillRect(x + 4, seamY + 4, 4, 4);
      }
    }
  }

  // Pixel Stars in Upper Sky
  const starScroll = snap(world.cameraX * 0.04);
  for (let i = 0; i < 28; i++) {
    const sx = snap(((i * 197 + 40 - starScroll) % w + w) % w);
    const sy = snap(24 + ((i * 83) % 210));
    const twinkle = Math.sin(world.elapsedSec * 2.5 + i * 1.7) > -0.2;
    if (twinkle) {
      ctx.fillStyle = i % 4 === 0 ? th.horizonGlow : 'rgba(248, 250, 252, 0.72)';
      ctx.fillRect(sx, sy, i % 5 === 0 ? 4 : 2, i % 5 === 0 ? 4 : 2);
    }
  }

  // Pixel-Stepped Sun / Moon Disc with Concentric Pixel Halo (Red Eclipse during Sultan Nasr Phase 3–4!)
  const activeNasr =
    world.chapter.id === 'granada'
      ? world.enemies.find((en) => en.bossId === 'sultan_nasr' && en.aiState !== 'death')
      : undefined;
  const isRedEclipse = Boolean(activeNasr && activeNasr.phase >= 3);
  const sunX = snap(w * 0.78 - world.cameraX * 0.03);
  const sunY = snap(h * 0.24);
  ctx.save();
  ctx.globalAlpha = isRedEclipse ? 0.3 : 0.2;
  drawPixelCircle(ctx, sunX, sunY, 84, isRedEclipse ? '#BE123C' : th.horizonGlow);
  ctx.globalAlpha = isRedEclipse ? 0.55 : 0.42;
  drawPixelCircle(ctx, sunX, sunY, 62, isRedEclipse ? '#EF4444' : th.horizonGlow);
  ctx.globalAlpha = isRedEclipse ? 0.92 : 0.7;
  drawPixelCircle(ctx, sunX, sunY, 42, isRedEclipse ? '#FACC15' : '#FEF3C7');
  if (isRedEclipse) {
    drawPixelCircle(ctx, sunX, sunY, 34, '#450A0A');
  }
  ctx.restore();

  const city = world.chapter.id;

  // Far 16-bit Parallax Skyline
  const farScroll = snap((world.cameraX * 0.14) % 400);
  const farLight = th.horizonGlow;
  const farDark = shadeHex(th.farBg, -14);

  for (let i = -1; i < 5; i++) {
    const bx = snap(i * 400 - farScroll);
    ctx.fillStyle = th.farBg;

    if (city === 'istanbul') {
      // Stepped Ottoman Mosque Dome & Twin Minarets + Pixel Windows
      pxRect(ctx, bx + 44, h - 220, 312, 220, th.farBg);
      pxRect(ctx, bx + 132, h - 260, 136, 40, th.farBg);
      pxRect(ctx, bx + 152, h - 284, 96, 24, th.farBg);
      pxRect(ctx, bx + 174, h - 300, 52, 16, th.farBg);
      pxRect(ctx, bx + 198, h - 318, 4, 18, farLight);
      // Minarets
      pxRect(ctx, bx + 96, h - 324, 16, 104, th.farBg);
      pxRect(ctx, bx + 92, h - 276, 24, 6, farLight);
      pxRect(ctx, bx + 288, h - 324, 16, 104, th.farBg);
      pxRect(ctx, bx + 284, h - 276, 24, 6, farLight);
      // Warm arched pixel windows
      for (let wx = 68; wx <= 324; wx += 36) {
        pxRect(ctx, bx + wx, h - 190, 10, 18, farLight);
      }
    } else if (city === 'cappadocia') {
      // Stepped Fairy Chimneys & Pixel Hot Air Balloons
      drawPixelCone(ctx, bx + 86, h, 112, 260, th.farBg, farDark);
      drawPixelCone(ctx, bx + 256, h, 136, 310, th.farBg, farDark);
      // Pixel Balloon
      const by = snap(140 + Math.sin(world.elapsedSec + i) * 14);
      const bColor = i % 2 === 0 ? '#F4A261' : '#EC4899';
      pxBox(ctx, bx + 294, by - 18, 32, 30, bColor);
      pxRect(ctx, bx + 302, by - 18, 8, 30, '#FEF08A');
      pxRect(ctx, bx + 306, by + 14, 2, 10, '#94A3B8');
      pxRect(ctx, bx + 312, by + 14, 2, 10, '#94A3B8');
      pxBox(ctx, bx + 302, by + 24, 16, 10, '#78350F');
    } else if (city === 'antalya') {
      // Stepped Coastal Cliffs & Harbor Masts
      pxRect(ctx, bx, h - 148, 400, 148, th.farBg);
      pxRect(ctx, bx + 64, h - 186, 220, 38, th.farBg);
      pxRect(ctx, bx + 116, h - 224, 128, 38, th.farBg);
      pxRect(ctx, bx + 148, h - 242, 64, 18, th.farBg);
      // Distant ship mast & sail pixels
      pxRect(ctx, bx + 332, h - 210, 4, 62, farDark);
      pxRect(ctx, bx + 314, h - 198, 22, 34, farLight);
    } else if (city === 'trabzon') {
      // Stepped Pine Mountain Peaks
      drawPixelCone(ctx, bx + 128, h, 260, 290, th.farBg, farDark);
      drawPixelCone(ctx, bx + 330, h, 220, 320, th.farBg, farDark);
      // Misty dither stripe
      ctx.fillStyle = 'rgba(209, 250, 229, 0.14)';
      for (let mx = 0; mx < 400; mx += 12) {
        ctx.fillRect(bx + mx, h - 150, 8, 4);
      }
    } else if (city === 'izmir') {
      // Pixel Lighthouse with Beacon Glow & Clock Tower
      pxRect(ctx, bx + 56, h - 250, 32, 250, th.farBg);
      pxRect(ctx, bx + 60, h - 270, 24, 20, farLight);
      pxRect(ctx, bx + 190, h - 294, 44, 294, th.farBg);
      pxRect(ctx, bx + 198, h - 314, 28, 20, th.farBg);
      pxRect(ctx, bx + 206, h - 272, 12, 12, '#FEF08A');
      pxRect(ctx, bx + 296, h - 180, 68, 180, th.farBg);
      pxRect(ctx, bx + 312, h - 160, 10, 14, farLight);
    } else if (city === 'mardin') {
      // Stepped Golden Mesopotamian Terraces & Arched Lantern Windows
      pxRect(ctx, bx + 20, h - 190, 150, 190, th.farBg);
      pxRect(ctx, bx + 90, h - 250, 130, 250, th.farBg);
      pxRect(ctx, bx + 230, h - 296, 110, 296, th.farBg);
      pxRect(ctx, bx + 250, h - 314, 70, 18, farDark);
      pxRect(ctx, bx + 114, h - 220, 16, 26, farLight);
      pxRect(ctx, bx + 266, h - 258, 20, 34, farLight);
      pxRect(ctx, bx + 52, h - 156, 12, 20, farLight);
    } else if (city === 'erzurum') {
      // Snowy Twin Pixel Peaks with Faceted Ice Caps
      drawPixelCone(ctx, bx + 120, h, 240, 330, th.farBg, farDark);
      drawPixelCone(ctx, bx + 316, h, 230, 350, th.farBg, farDark);
      // Pixel snow caps
      drawPixelCone(ctx, bx + 120, h - 238, 72, 92, '#E0F2FE', '#BAE6FD');
      drawPixelCone(ctx, bx + 316, h - 252, 74, 98, '#E0F2FE', '#BAE6FD');
    } else if (city === 'cairo') {
      // Cairo Citadel Domes, Twin Slender Minarets & Nile Felucca Sails
      pxRect(ctx, bx + 28, h - 200, 220, 200, th.farBg);
      pxRect(ctx, bx + 84, h - 246, 108, 46, th.farBg);
      pxRect(ctx, bx + 106, h - 274, 64, 28, th.farBg);
      pxRect(ctx, bx + 136, h - 294, 4, 20, farLight);
      // Slender Mamluk Minarets
      pxRect(ctx, bx + 48, h - 330, 14, 130, th.farBg);
      pxRect(ctx, bx + 44, h - 278, 22, 6, farLight);
      pxRect(ctx, bx + 216, h - 320, 14, 120, th.farBg);
      pxRect(ctx, bx + 212, h - 270, 22, 6, farLight);
      // Warm arched bazaar windows & Felucca sail on Nile
      for (let wx = 44; wx <= 220; wx += 32) {
        pxRect(ctx, bx + wx, h - 170, 10, 16, farLight);
      }
      pxRect(ctx, bx + 312, h - 130, 4, 70, farDark);
      pxRect(ctx, bx + 292, h - 120, 22, 36, farLight);
    } else if (city === 'giza') {
      // Stepped Great Pyramids & Sphinx Silhouette
      drawPixelCone(ctx, bx + 110, h - 40, 230, 255, th.farBg, farDark);
      drawPixelCone(ctx, bx + 285, h - 40, 190, 210, th.farBg, farDark);
      pxRect(ctx, bx, h - 76, 400, 76, farDark);
      // Distant Sphinx contour
      pxRect(ctx, bx + 318, h - 122, 54, 46, th.farBg);
      pxRect(ctx, bx + 332, h - 150, 28, 30, th.farBg);
      pxRect(ctx, bx + 328, h - 154, 36, 8, farLight);
    } else if (city === 'luxor') {
      // Karnak Temple Pylons & Tall Solar Obelisks
      pxRect(ctx, bx + 40, h - 245, 76, 245, th.farBg);
      pxRect(ctx, bx + 150, h - 245, 76, 245, th.farBg);
      pxRect(ctx, bx + 106, h - 190, 54, 190, farDark);
      // Twin Obelisks with glowing golden pyramidions
      pxRect(ctx, bx + 276, h - 315, 24, 315, th.farBg);
      pxRect(ctx, bx + 280, h - 335, 16, 20, farLight);
      pxRect(ctx, bx + 336, h - 285, 22, 285, th.farBg);
      pxRect(ctx, bx + 340, h - 303, 14, 18, farLight);
      pxRect(ctx, bx + 62, h - 210, 12, 20, farLight);
      pxRect(ctx, bx + 186, h - 210, 12, 20, farLight);
    } else if (city === 'alexandria') {
      // Towering Stepped Pharos Lighthouse with Beacon & Harbor Masts
      pxRect(ctx, bx + 44, h - 180, 92, 180, th.farBg);
      pxRect(ctx, bx + 58, h - 260, 64, 80, th.farBg);
      pxRect(ctx, bx + 70, h - 320, 40, 60, th.farBg);
      pxRect(ctx, bx + 78, h - 342, 24, 22, '#FEF08A');
      // Lighthouse rotating pixel light sweep
      const beamOff = snap(Math.sin(world.elapsedSec * 1.4 + i) * 32);
      ctx.save();
      ctx.globalAlpha = 0.22;
      pxRect(ctx, bx + 102, h - 340 + beamOff * 0.2, 110, 18, '#A5F3FC');
      ctx.restore();
      // Library colonnade & ship masts
      pxRect(ctx, bx + 204, h - 175, 130, 175, th.farBg);
      for (let cx = 216; cx <= 312; cx += 24) {
        pxRect(ctx, bx + cx, h - 165, 8, 56, farLight);
      }
      pxRect(ctx, bx + 362, h - 215, 4, 72, farDark);
      pxRect(ctx, bx + 344, h - 200, 20, 32, farLight);
    } else if (city === 'damascus') {
      // Umayyad Mosque Courtyard, Triple Arches, Minaret & Barada Waterwheel
      pxRect(ctx, bx + 36, h - 200, 236, 200, th.farBg);
      pxRect(ctx, bx + 112, h - 246, 84, 46, th.farBg);
      pxRect(ctx, bx + 130, h - 270, 48, 24, th.farBg);
      pxRect(ctx, bx + 152, h - 288, 4, 18, farLight);
      // Tall Bride Minaret & Steel Citadel Tower
      pxRect(ctx, bx + 52, h - 324, 16, 124, th.farBg);
      pxRect(ctx, bx + 48, h - 272, 24, 6, farLight);
      pxRect(ctx, bx + 236, h - 312, 16, 112, th.farBg);
      pxRect(ctx, bx + 232, h - 264, 24, 6, farLight);
      for (let wx = 64; wx <= 228; wx += 34) {
        pxRect(ctx, bx + wx, h - 172, 12, 22, farLight);
      }
      // Barada Waterwheel Silhouette
      drawPixelCircle(ctx, bx + 332, h - 118, 42, farDark);
      drawPixelCircle(ctx, bx + 332, h - 118, 28, th.farBg);
      pxRect(ctx, bx + 328, h - 164, 8, 92, farLight);
      pxRect(ctx, bx + 286, h - 122, 92, 8, farLight);
    } else if (city === 'jerusalem') {
      // Golden Dome Sanctuary, Limestone Walls & Arched Gateways
      pxRect(ctx, bx + 20, h - 165, 360, 165, th.farBg);
      for (let cx = 24; cx < 368; cx += 28) {
        pxRect(ctx, bx + cx, h - 180, 14, 15, th.farBg);
      }
      // Octagonal Sanctuary Drum & Golden Dome
      pxRect(ctx, bx + 132, h - 246, 136, 81, farDark);
      pxRect(ctx, bx + 152, h - 286, 96, 40, '#CA8A04');
      pxRect(ctx, bx + 168, h - 310, 64, 24, '#FACC15');
      pxRect(ctx, bx + 198, h - 332, 4, 22, '#FEF08A');
      for (let wx = 148; wx <= 240; wx += 24) {
        pxRect(ctx, bx + wx, h - 224, 10, 18, farLight);
      }
      pxRect(ctx, bx + 54, h - 135, 22, 34, farLight);
      pxRect(ctx, bx + 318, h - 135, 22, 34, farLight);
    } else if (city === 'petra') {
      // Rose-Red Siq Canyon Walls & Carved Al-Khazneh Treasury Facade
      pxRect(ctx, bx, h - 300, 96, 300, th.farBg);
      pxRect(ctx, bx + 304, h - 310, 96, 310, th.farBg);
      // Carved Treasury Temple Pediment & Columns
      pxRect(ctx, bx + 108, h - 245, 184, 245, farDark);
      pxRect(ctx, bx + 124, h - 275, 152, 30, th.farBg);
      pxRect(ctx, bx + 186, h - 314, 28, 39, '#FB7185');
      pxRect(ctx, bx + 194, h - 326, 12, 12, '#2DD4BF');
      for (let cx = 124; cx <= 264; cx += 28) {
        pxRect(ctx, bx + cx, h - 230, 10, 130, '#9F1239');
        pxRect(ctx, bx + cx + 2, h - 230, 4, 130, farLight);
      }
      // Sanctuary Door Glow
      pxRect(ctx, bx + 186, h - 170, 28, 70, '#2DD4BF');
    } else if (city === 'aswan') {
      // Aswan Granite Cataract Isles, Philae Temple Pylons & Felucca Sailboats
      pxRect(ctx, bx + 20, h - 190, 96, 190, th.farBg);
      pxRect(ctx, bx + 240, h - 220, 110, 220, th.farBg);
      pxRect(ctx, bx + 24, h - 210, 22, 20, farLight);
      pxRect(ctx, bx + 90, h - 210, 22, 20, farLight);
      // Philae Obelisk & Cataract Boulders
      pxRect(ctx, bx + 168, h - 255, 16, 155, '#F59E0B');
      pxRect(ctx, bx + 172, h - 269, 8, 14, '#FDE047');
      // Felucca Sailboat Silhouette
      pxRect(ctx, bx + 310, h - 108, 46, 10, farDark);
      pxRect(ctx, bx + 328, h - 165, 4, 57, '#FEF3C7');
      pxRect(ctx, bx + 332, h - 160, 18, 42, '#FDE68A');
    } else if (city === 'beirut') {
      // Lebanese Cedar Highlands & Phoenician Coastal Arches
      pxRect(ctx, bx + 12, h - 250, 110, 250, th.farBg);
      pxRect(ctx, bx + 250, h - 270, 120, 270, th.farBg);
      // Snow-tipped Mount Lebanon Ridge
      pxRect(ctx, bx + 256, h - 270, 108, 16, '#E0F2FE');
      // Tiered Cedar Trees
      for (const tx of [145, 205]) {
        pxRect(ctx, bx + tx + 16, h - 190, 8, 90, '#451A03');
        pxRect(ctx, bx + tx, h - 205, 40, 14, '#15803D');
        pxRect(ctx, bx + tx + 4, h - 224, 32, 14, '#16A34A');
        pxRect(ctx, bx + tx + 10, h - 242, 20, 14, '#4ADE80');
      }
      // Byblos Harbor Lighthouse Flame
      pxRect(ctx, bx + 300, h - 210, 16, 110, farLight);
      pxRect(ctx, bx + 303, h - 224, 10, 10, '#A7F3D0');
    } else if (city === 'crimson_sanctum') {
      // Crimson Convergence Sanctum Obsidian Arches & Three Regional Banners
      pxRect(ctx, bx + 16, h - 290, 96, 290, th.farBg);
      pxRect(ctx, bx + 288, h - 290, 96, 290, th.farBg);
      pxRect(ctx, bx + 112, h - 250, 176, 26, '#881337');
      // Three Regional Standard Banners (Anatolia Crimson, Egypt Gold, Levant Emerald)
      pxRect(ctx, bx + 132, h - 224, 22, 74, '#DC2626');
      pxRect(ctx, bx + 189, h - 224, 22, 84, '#F59E0B');
      pxRect(ctx, bx + 246, h - 224, 22, 74, '#10B981');
      pxRect(ctx, bx + 184, h - 304, 32, 54, farDark);
      pxRect(ctx, bx + 194, h - 322, 12, 18, '#FACC15');
    } else if (city === 'cordoba') {
      // Córdoba Mezquita Courtyard, Striped Horseshoe Arches & Orange Grove
      pxRect(ctx, bx + 18, h - 220, 364, 220, th.farBg);
      pxRect(ctx, bx + 168, h - 318, 54, 98, farDark);
      pxRect(ctx, bx + 178, h - 338, 34, 20, '#F59E0B');
      pxRect(ctx, bx + 191, h - 354, 8, 16, '#FACC15');
      for (let ax = 42; ax <= 316; ax += 66) {
        pxRect(ctx, bx + ax, h - 186, 42, 86, farDark);
        pxRect(ctx, bx + ax, h - 196, 21, 10, '#E11D48');
        pxRect(ctx, bx + ax + 21, h - 196, 21, 10, '#FEF3C7');
        pxRect(ctx, bx + ax + 10, h - 166, 22, 66, '#0F172A');
      }
    } else if (city === 'seville') {
      // Seville Octagonal Torre del Oro, Giralda Spire & Guadalquivir Sailboats
      pxRect(ctx, bx + 18, h - 188, 140, 188, th.farBg);
      pxRect(ctx, bx + 204, h - 296, 78, 296, farDark);
      pxRect(ctx, bx + 216, h - 328, 54, 32, '#F59E0B');
      pxRect(ctx, bx + 234, h - 350, 18, 22, '#FDE047');
      pxRect(ctx, bx + 226, h - 266, 14, 26, farLight);
      pxRect(ctx, bx + 248, h - 266, 14, 26, farLight);
      // Guadalquivir Galleon Hull & Gold Sail
      pxRect(ctx, bx + 46, h - 116, 86, 18, '#78350F');
      pxRect(ctx, bx + 86, h - 184, 6, 68, '#FEF3C7');
      pxRect(ctx, bx + 92, h - 178, 34, 50, 'rgba(250, 204, 21, 0.36)');
    } else if (city === 'toledo') {
      // Toledo Alcázar Quad Towers, Alcántara Bridge Arches & Steel Forge Chimneys
      pxRect(ctx, bx + 46, h - 268, 290, 268, th.farBg);
      pxRect(ctx, bx + 38, h - 314, 42, 46, farDark);
      pxRect(ctx, bx + 300, h - 314, 42, 46, farDark);
      pxRect(ctx, bx + 46, h - 328, 26, 14, '#F97316');
      pxRect(ctx, bx + 308, h - 328, 26, 14, '#F97316');
      // Tagus Forge Chimneys & Glowing Crucible Windows
      pxRect(ctx, bx + 150, h - 304, 22, 36, farDark);
      pxRect(ctx, bx + 210, h - 304, 22, 36, farDark);
      pxRect(ctx, bx + 154, h - 318, 14, 14, '#FB923C');
      pxRect(ctx, bx + 114, h - 190, 150, 90, '#0F172A');
      pxRect(ctx, bx + 148, h - 170, 82, 70, '#7C2D12');
    } else if (city === 'granada') {
      // Granada Snow-Crowned Sierra Nevada Peaks & Towering Red-Ochre Alhambra Palace of Comares
      drawPixelCone(ctx, bx + 64, h - 40, 146, 250, th.farBg, farDark);
      drawPixelCone(ctx, bx + 64, h - 220, 62, 72, '#E0F2FE', '#BAE6FD');
      drawPixelCone(ctx, bx + 318, h - 40, 152, 270, th.farBg, farDark);
      drawPixelCone(ctx, bx + 318, h - 235, 68, 76, '#E0F2FE', '#BAE6FD');
      // Alhambra Royal Red-Clay Citadel, Tower of Comares & Nasrid Crenellations
      pxRect(ctx, bx + 110, h - 246, 166, 156, '#881337');
      pxRect(ctx, bx + 124, h - 278, 42, 32, '#9F1239');
      pxRect(ctx, bx + 218, h - 278, 42, 32, '#9F1239');
      pxRect(ctx, bx + 168, h - 266, 48, 20, '#BE123C');
      pxRect(ctx, bx + 186, h - 282, 12, 16, '#FACC15');
      for (let cx = 116; cx < 270; cx += 18) {
        pxRect(ctx, bx + cx, h - 254, 10, 8, '#F59E0B');
      }
      for (let wx = 132; wx <= 246; wx += 24) {
        pxRect(ctx, bx + wx, h - 216, 12, 26, '#FDE047');
        pxRect(ctx, bx + wx + 2, h - 222, 8, 6, '#FACC15');
      }
    } else {
      // Ankara Citadel Crenelated Towers
      pxRect(ctx, bx + 30, h - 260, 92, 260, th.farBg);
      pxRect(ctx, bx + 160, h - 200, 180, 200, th.farBg);
      pxRect(ctx, bx + 34, h - 280, 20, 20, th.farBg);
      pxRect(ctx, bx + 98, h - 280, 20, 20, th.farBg);
      pxRect(ctx, bx + 68, h - 220, 12, 24, farLight);
      pxRect(ctx, bx + 220, h - 170, 16, 18, farLight);
    }
  }

  // Layer 2.5: Regional Mid-Ground Architecture (0.26x scroll)
  const regionScroll = snap((world.cameraX * 0.26) % 360);
  const regionMidCol = shadeHex(th.midBg, 8);
  const regionDarkCol = shadeHex(th.midBg, -14);
  for (let i = -1; i < 5; i++) {
    const rx = snap(i * 360 - regionScroll);
    if (city === 'istanbul' || city === 'cairo' || city === 'damascus') {
      // Historic Bazaar Market Roofs, Striped Canopies & Hanging Lanterns
      pxRect(ctx, rx + 18, h - 188, 146, 188, regionDarkCol);
      pxRect(ctx, rx + 204, h - 172, 134, 172, regionDarkCol);
      for (let ax = 0; ax < 144; ax += 16) {
        pxRect(ctx, rx + 20 + ax, h - 146, 14, 10, (ax / 16) % 2 === 0 ? th.accent : '#FEF3C7');
      }
      for (let ax = 0; ax < 128; ax += 16) {
        pxRect(ctx, rx + 208 + ax, h - 134, 14, 10, (ax / 16) % 2 === 0 ? '#DC2626' : '#FACC15');
      }
      // Archways & lantern dots
      pxRect(ctx, rx + 56, h - 118, 28, 42, th.farBg);
      pxRect(ctx, rx + 104, h - 118, 28, 42, th.farBg);
      pxRect(ctx, rx + 68, h - 132, 6, 8, '#FDE047');
      pxRect(ctx, rx + 268, h - 122, 6, 8, '#FDE047');
    } else if (city === 'cappadocia' || city === 'petra') {
      // Rock-Cut Cave Arches, Canyon Cliffs & Carved Alcoves
      pxRect(ctx, rx + 10, h - 220, 150, 220, regionDarkCol);
      pxRect(ctx, rx + 190, h - 240, 156, 240, regionDarkCol);
      pxRect(ctx, rx + 42, h - 178, 32, 48, '#0B1019');
      pxRect(ctx, rx + 98, h - 156, 28, 40, '#0B1019');
      pxRect(ctx, rx + 236, h - 190, 40, 56, '#0B1019');
      pxRect(ctx, rx + 54, h - 166, 8, 10, th.accent);
      pxRect(ctx, rx + 252, h - 174, 8, 12, th.accent);
    } else if (city === 'antalya' || city === 'izmir' || city === 'alexandria' || city === 'beirut') {
      // Harbor Cranes, Pier Pilings, & Coastal Boat Silhouettes
      pxRect(ctx, rx, h - 116, 360, 116, regionDarkCol);
      pxRect(ctx, rx + 36, h - 216, 14, 100, regionMidCol);
      pxRect(ctx, rx + 36, h - 216, 78, 10, regionMidCol);
      pxRect(ctx, rx + 102, h - 206, 4, 48, th.accent);
      // Docked Boat Hull + Mast
      pxRect(ctx, rx + 188, h - 140, 116, 26, regionMidCol);
      pxRect(ctx, rx + 202, h - 150, 88, 10, th.accent);
      pxRect(ctx, rx + 244, h - 228, 6, 78, regionMidCol);
      pxRect(ctx, rx + 250, h - 220, 44, 48, 'rgba(248, 250, 252, 0.22)');
    } else if (city === 'trabzon' || city === 'erzurum') {
      // Dense Alpine Pine Ridges & Watchtower Cabins
      for (let tx = 14; tx < 340; tx += 54) {
        drawPixelCone(ctx, rx + tx + 18, h - 76, 44, 128 + ((tx * 7) % 36), regionDarkCol, shadeHex(th.midBg, -22));
      }
      if (city === 'erzurum') {
        for (let tx = 14; tx < 340; tx += 54) {
          drawPixelCone(ctx, rx + tx + 18, h - 164, 18, 28, '#E0F2FE', '#BAE6FD');
        }
      }
    } else if (city === 'ankara' || city === 'crimson_sanctum') {
      // Modern Syndicate Towers & Armored Monoliths with Warning Beacons
      pxRect(ctx, rx + 24, h - 256, 86, 256, regionDarkCol);
      pxRect(ctx, rx + 140, h - 210, 96, 210, regionMidCol);
      pxRect(ctx, rx + 258, h - 278, 84, 278, regionDarkCol);
      pxRect(ctx, rx + 62, h - 268, 8, 12, '#EF4444');
      pxRect(ctx, rx + 296, h - 290, 8, 12, '#EF4444');
      for (let wy = h - 230; wy < h - 110; wy += 24) {
        pxRect(ctx, rx + 40, wy, 52, 6, th.accent);
        pxRect(ctx, rx + 274, wy, 52, 6, 'rgba(248, 113, 113, 0.45)');
      }
    } else if (city === 'giza' || city === 'luxor' || city === 'aswan') {
      // Egyptian Temple Colonnades, Obelisks & Desert Palms
      for (let cx = 24; cx < 340; cx += 68) {
        pxRect(ctx, rx + cx, h - 208, 22, 208, regionDarkCol);
        pxRect(ctx, rx + cx - 4, h - 216, 30, 10, th.accent);
        pxRect(ctx, rx + cx + 4, h - 188, 14, 12, '#FDE047');
      }
      pxRect(ctx, rx + 18, h - 224, 326, 12, regionMidCol);
    } else if (city === 'cordoba' || city === 'granada') {
      // Striped Moorish Double-Arches, Marble Colonnades, Cypress Silhouettes & Nasrid Courtyards
      pxRect(ctx, rx + 14, h - 214, 152, 214, regionDarkCol);
      pxRect(ctx, rx + 190, h - 226, 152, 226, regionDarkCol);
      for (let ax = 0; ax < 140; ax += 28) {
        pxRect(ctx, rx + 20 + ax, h - 166, 22, 46, th.farBg);
        pxRect(ctx, rx + 20 + ax, h - 174, 11, 8, '#E11D48');
        pxRect(ctx, rx + 31 + ax, h - 174, 11, 8, '#FEF3C7');
      }
      if (city === 'granada') {
        // Golden Moorish geometric filigree & courtyard hanging lanterns
        pxRect(ctx, rx + 16, h - 218, 148, 4, '#FACC15');
        pxRect(ctx, rx + 192, h - 230, 148, 4, '#FACC15');
        pxRect(ctx, rx + 82, h - 188, 8, 12, '#FDE047');
        pxRect(ctx, rx + 260, h - 196, 8, 12, '#FDE047');
      }
      pxRect(ctx, rx + 244, h - 176, 40, 62, th.farBg);
      pxRect(ctx, rx + 260, h - 194, 8, 10, '#FACC15');
    } else if (city === 'seville' || city === 'toledo') {
      // Guadalquivir River Arches / Tagus Alcántara Stone Bridge & Forge Terraces
      pxRect(ctx, rx + 10, h - 180, 340, 180, regionDarkCol);
      pxRect(ctx, rx + 38, h - 138, 62, 62, '#0B1019');
      pxRect(ctx, rx + 148, h - 138, 62, 62, '#0B1019');
      pxRect(ctx, rx + 258, h - 138, 62, 62, '#0B1019');
      pxRect(ctx, rx + 22, h - 192, 316, 12, th.accent);
      pxRect(ctx, rx + 64, h - 154, 10, 10, '#FACC15');
      pxRect(ctx, rx + 284, h - 154, 10, 10, '#FACC15');
    } else {
      // Mardin & Jerusalem Stone Terrace Arches & Ramparts
      pxRect(ctx, rx + 16, h - 196, 148, 196, regionDarkCol);
      pxRect(ctx, rx + 188, h - 212, 148, 212, regionDarkCol);
      pxRect(ctx, rx + 52, h - 156, 34, 54, th.farBg);
      pxRect(ctx, rx + 236, h - 168, 38, 58, th.farBg);
      pxRect(ctx, rx + 66, h - 174, 8, 10, '#FACC15');
      pxRect(ctx, rx + 252, h - 186, 8, 10, '#FACC15');
    }
  }

  // Layer 3: Near-Mid 16-bit Parallax Battlements & Lit Rooftop Windows (0.42x scroll)
  const midScroll = snap((world.cameraX * 0.42) % 320);
  const midShade = shadeHex(th.midBg, -12);
  for (let i = -1; i < 6; i++) {
    const mx = snap(i * 320 - midScroll);
    pxRect(ctx, mx + 20, h - 120, 132, 120, th.midBg);
    pxRect(ctx, mx + 20, h - 130, 28, 10, th.midBg);
    pxRect(ctx, mx + 72, h - 130, 28, 10, th.midBg);
    pxRect(ctx, mx + 124, h - 130, 28, 10, th.midBg);
    pxRect(ctx, mx + 170, h - 152, 116, 152, midShade);
    pxRect(ctx, mx + 170, h - 162, 24, 10, midShade);
    pxRect(ctx, mx + 216, h - 162, 24, 10, midShade);
    pxRect(ctx, mx + 262, h - 162, 24, 10, midShade);

    // Subtle pixel window glints
    ctx.fillStyle = th.accent;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(mx + 44, h - 98, 8, 12);
    ctx.fillRect(mx + 100, h - 98, 8, 12);
    ctx.fillRect(mx + 196, h - 124, 10, 14);
    ctx.fillRect(mx + 240, h - 124, 10, 14);
    ctx.globalAlpha = 1;
  }
}

function drawPixelCircle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.fillStyle = color;
  const step = 4;
  for (let dy = -r; dy <= r; dy += step) {
    const halfW = snap(Math.sqrt(Math.max(0, r * r - dy * dy)));
    if (halfW > 0) {
      ctx.fillRect(snap(cx - halfW), snap(cy + dy), halfW * 2, step);
    }
  }
}

function drawPixelCone(
  ctx: CanvasRenderingContext2D,
  peakX: number,
  baseY: number,
  baseW: number,
  height: number,
  color: string,
  shadowColor: string
) {
  const stepH = 10;
  const rows = Math.ceil(height / stepH);
  for (let r = 0; r < rows; r++) {
    const t = (r + 1) / rows;
    const w = Math.max(8, snap(baseW * t));
    const y = snap(baseY - height + r * stepH);
    const x = snap(peakX - w * 0.5);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, stepH);
    ctx.fillStyle = shadowColor;
    ctx.fillRect(snap(peakX + 4), y, Math.max(4, snap(w * 0.5 - 4)), stepH);
  }
}

function drawPlatform(ctx: CanvasRenderingContext2D, world: WorldState, p: WorldState['platforms'][number]) {
  const th = world.chapter.theme;
  const isShaking = (p.crumbleTimer && p.crumbleTimer > 0) || (p.type === 'falling' && p.fallState === 'shaking');
  const shakeOffset = isShaking ? Math.sin(world.elapsedSec * 55) * 4 : 0;
  const px = snap(p.x + shakeOffset);
  const py = snap(p.y + (p.bounceAnim ? Math.sin(p.bounceAnim * Math.PI) * 6 : 0));
  const pw = snap(p.w);
  const ph = snap(p.h);

  if (p.type === 'slope') {
    const rise = p.slopeRise ?? p.h;
    const bottomY = snap(p.y + p.h);
    const bodyCol = p.surface === 'sand' ? '#B45309' : p.surface === 'wood' ? '#78350F' : th.platformBody;
    const topCol = p.surface === 'sand' ? '#F59E0B' : p.surface === 'wood' ? '#D97706' : th.platformTop;
    const hiCol = shadeHex(topCol, 28);
    const sliceW = 6;
    for (let dx = 0; dx < pw; dx += sliceW) {
      const colW = Math.min(sliceW, pw - dx);
      const t = Math.max(0, Math.min(1, (dx + colW * 0.5) / Math.max(1, pw)));
      const sy = snap(p.slopeDir === 'up_left' ? bottomY - rise + t * rise : bottomY - t * rise);
      const colH = Math.max(6, bottomY - sy);
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(px + dx - 2, sy - 2, colW + 4, colH + 4);
      ctx.fillStyle = bodyCol;
      ctx.fillRect(px + dx, sy, colW, colH);
      ctx.fillStyle = topCol;
      ctx.fillRect(px + dx, sy, colW, Math.min(10, colH));
      ctx.fillStyle = hiCol;
      ctx.fillRect(px + dx, sy, colW, 4);
    }
    return;
  }

  if (p.type === 'swing') {
    const pivotX = snap(p.pivotX ?? (p.originX ?? p.x) + p.w * 0.5);
    const pivotY = snap(p.pivotY ?? (p.originY ?? p.y) - (p.swingLength ?? 130));
    const midX = px + snap(pw * 0.5);
    const links = 10;
    for (let i = 0; i <= links; i++) {
      const t = i / links;
      const lx = snap(pivotX + (midX - pivotX) * t);
      const ly = snap(pivotY + (py - pivotY) * t);
      pxBox(ctx, lx - 2, ly - 2, 4, 4, i % 2 === 0 ? '#D97706' : '#F59E0B');
    }
    pxBox(ctx, pivotX - 6, pivotY - 6, 12, 12, '#475569');
    pxRect(ctx, pivotX - 3, pivotY - 3, 6, 6, '#FACC15');

    pxBox(ctx, px, py, pw, ph, '#78350F');
    pxRect(ctx, px + 2, py + 2, pw - 4, 6, '#D97706');
    pxRect(ctx, px + 4, py + 2, pw - 8, 2, '#FEF08A');
    pxRect(ctx, px + 6, py + ph - 6, 8, 4, '#334155');
    pxRect(ctx, px + pw - 14, py + ph - 6, 8, 4, '#334155');
    return;
  }

  if (p.type === 'path') {
    if (p.waypoints && p.waypoints.length >= 2) {
      ctx.save();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
      for (let i = 0; i < p.waypoints.length - 1; i++) {
        const a = p.waypoints[i];
        const b = p.waypoints[i + 1];
        const ax = a.x + pw * 0.5;
        const ay = a.y + ph * 0.5;
        const bx = b.x + pw * 0.5;
        const by = b.y + ph * 0.5;
        const steps = Math.max(4, Math.floor(Math.hypot(bx - ax, by - ay) / 22));
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          ctx.fillRect(snap(ax + (bx - ax) * t) - 2, snap(ay + (by - ay) * t) - 2, 4, 4);
        }
      }
      ctx.restore();
    }
    pxBox(ctx, px, py, pw, ph, '#1E293B');
    pxRect(ctx, px + 4, py + 2, pw - 8, 4, '#38BDF8');
    pxRect(ctx, px + 6, py + ph - 6, pw - 12, 4, '#0F172A');
    pxRect(ctx, px + 8, py + 8, 6, 6, '#FACC15');
    pxRect(ctx, px + pw - 14, py + 8, 6, 6, '#FACC15');
    return;
  }

  if (p.type === 'falling') {
    const warn = p.fallState === 'shaking' && Math.floor(world.elapsedSec * 20) % 2 === 0;
    pxBox(ctx, px, py, pw, ph, warn ? '#9A3412' : '#57534E');
    pxRect(ctx, px, py, pw, 4, warn ? '#FDE047' : '#D97706');
    for (let sx = px + 8; sx < px + pw - 10; sx += 24) {
      pxRect(ctx, sx, py + 6, 12, 4, warn ? '#FACC15' : '#92400E');
    }
    pxRect(ctx, px + pw * 0.45, py + 4, 4, ph - 8, '#292524');
    return;
  }

  if (p.type === 'mechanism') {
    const active = Boolean(p.activated || (p.switchId && world.activatedSwitches[p.switchId]));
    const isGate = pw <= 64 && ph >= 48;
    pxBox(ctx, px, py, pw, ph, isGate ? '#334155' : '#1E293B');
    const indicator = active ? '#22D3EE' : '#F59E0B';
    if (isGate) {
      pxRect(ctx, px + 4, py + 4, pw - 8, ph - 8, '#475569');
      for (let ry = py + 10; ry < py + ph - 10; ry += 18) {
        pxRect(ctx, px + 6, ry, pw - 12, 4, indicator);
      }
      pxRect(ctx, px + Math.round(pw * 0.5) - 4, py + 6, 8, 8, active ? '#67E8F9' : '#EF4444');
    } else {
      pxRect(ctx, px + 4, py + 3, pw - 8, 4, indicator);
      pxRect(ctx, px + 6, py + ph - 6, pw - 12, 4, '#0F172A');
      pxRect(ctx, px + 10, py + 7, 6, 4, active ? '#34D399' : '#F59E0B');
      pxRect(ctx, px + pw - 16, py + 7, 6, 4, active ? '#34D399' : '#F59E0B');
    }
    return;
  }

  if (p.type === 'bouncy') {
    pxBox(ctx, px, py, pw, ph, '#F59E0B');
    for (let sx = px + 8; sx < px + pw - 10; sx += 20) {
      pxRect(ctx, sx, py, 10, ph, '#DC2626');
    }
    pxRect(ctx, px, py, pw, 4, '#FEF08A');
    // Pixel fringe tassels
    for (let tx = px + 4; tx < px + pw - 4; tx += 12) {
      pxRect(ctx, tx, py + ph, 4, 4, '#F59E0B');
    }
    return;
  }

  if (p.type === 'moving') {
    pxBox(ctx, px, py, pw, ph, '#334155');
    pxRect(ctx, px + 4, py + 4, pw - 8, 4, th.accent);
    pxRect(ctx, px + 4, py + ph - 6, pw - 8, 4, '#1E293B');
    pxRect(ctx, px + 6, py + 6, 4, 4, '#94A3B8');
    pxRect(ctx, px + pw - 10, py + 6, 4, 4, '#94A3B8');
    return;
  }

  if (p.type === 'crumble') {
    pxBox(ctx, px, py, pw, ph, '#78716C');
    pxRect(ctx, px, py, pw, 4, '#A8A29E');
    // Pixel fissure cracks
    pxRect(ctx, px + pw * 0.34, py + 2, 4, 8, '#292524');
    pxRect(ctx, px + pw * 0.34 + 4, py + 8, 4, ph - 10, '#292524');
    pxRect(ctx, px + pw * 0.72, py + 2, 4, 10, '#292524');
    pxRect(ctx, px + pw * 0.72 - 4, py + 10, 4, ph - 12, '#292524');
    return;
  }

  // Solid or Oneway 16-bit Platform with optional surface material cue
  const isWood = p.surface === 'wood';
  const isIce = p.surface === 'ice';
  const isMetal = p.surface === 'metal';
  const bodyColor = isWood ? '#78350F' : isMetal ? '#334155' : isIce ? '#0369A1' : th.platformBody;
  const topColor = isWood ? '#B45309' : isMetal ? '#64748B' : isIce ? '#7DD3FC' : th.platformTop;
  const brickDark = shadeHex(bodyColor, -18);
  const topHi = shadeHex(topColor, 28);
  pxBox(ctx, px, py, pw, ph, bodyColor);

  // Staggered Brick / Wood / Metal Texture
  ctx.fillStyle = brickDark;
  for (let by = py + 14; by < py + ph - 4; by += 16) {
    ctx.fillRect(px, by, pw, 2);
    const offset = ((by - py) / 16) % 2 === 0 ? 0 : 16;
    for (let bx = px + offset; bx < px + pw - 4; bx += 32) {
      ctx.fillRect(bx, by, 2, Math.min(16, py + ph - by));
    }
  }

  // Top Rim Cap
  const capH = Math.min(12, ph);
  pxRect(ctx, px, py, pw, capH, topColor);
  pxRect(ctx, px, py, pw, 4, topHi);
  // Pixelated trim teeth along cap bottom
  for (let tx = px + 4; tx < px + pw - 8; tx += 24) {
    pxRect(ctx, tx, py + capH, 8, 4, topColor);
  }
}

function drawDynamicObject(ctx: CanvasRenderingContext2D, world: WorldState, obj: WorldState['dynamicObjects'][number]) {
  const ox = snap(obj.x);
  const oy = snap(obj.y);
  const ow = snap(obj.w);
  const oh = snap(obj.h);

  if (obj.kind === 'pressure_plate') {
    const active = Boolean(obj.triggered || (obj.linkedSwitchId && world.activatedSwitches[obj.linkedSwitchId]));
    pxBox(ctx, ox, oy + 4, ow, Math.max(8, oh - 4), '#1E293B');
    const padY = active ? oy + 6 : oy + 1;
    pxRect(ctx, ox + 4, padY, ow - 8, 6, active ? '#22D3EE' : '#F59E0B');
    pxRect(ctx, ox + 8, padY + 2, ow - 16, 2, active ? '#ECFEFF' : '#FEF08A');
    return;
  }

  if (obj.kind === 'push_crate') {
    pxBox(ctx, ox, oy, ow, oh, '#92400E');
    pxRect(ctx, ox + 3, oy + 3, ow - 6, oh - 6, '#B45309');
    // Iron corner brackets & diagonal brace feel
    pxRect(ctx, ox, oy, 8, 8, '#475569');
    pxRect(ctx, ox + ow - 8, oy, 8, 8, '#475569');
    pxRect(ctx, ox, oy + oh - 8, 8, 8, '#475569');
    pxRect(ctx, ox + ow - 8, oy + oh - 8, 8, 8, '#475569');
    pxRect(ctx, ox + 6, oy + snap(oh * 0.5) - 3, ow - 12, 6, '#78350F');
    pxRect(ctx, ox + 8, oy + 4, ow - 16, 4, '#F59E0B');
    // Side push handles
    pxRect(ctx, ox - 2, oy + snap(oh * 0.5) - 6, 4, 12, '#94A3B8');
    pxRect(ctx, ox + ow - 2, oy + snap(oh * 0.5) - 6, 4, 12, '#94A3B8');
    return;
  }

  if (obj.kind === 'rolling_barrel') {
    const cx = snap(obj.x + obj.w * 0.5);
    const cy = snap(obj.y + obj.h * 0.5);
    const r = Math.max(12, Math.round(obj.w * 0.5));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(obj.rotation);
    pxBox(ctx, -r, -r, r * 2, r * 2, '#9A3412');
    pxRect(ctx, -r + 3, -r + 3, r * 2 - 6, r * 2 - 6, '#C2410C');
    // Iron hoop & cross spoke so rotation is unmistakable
    pxRect(ctx, -r, -4, r * 2, 8, '#334155');
    pxRect(ctx, -4, -r, 8, r * 2, '#334155');
    pxRect(ctx, -5, -5, 10, 10, '#F59E0B');
    pxRect(ctx, -2, -2, 4, 4, '#FEF08A');
    ctx.restore();
    return;
  }

  if (obj.kind === 'falling_weight') {
    const shakeX = obj.triggered && obj.fallTimer > 0 ? snap(Math.sin(world.elapsedSec * 65) * 3) : 0;
    const wx = ox + shakeX;
    if (!obj.triggered || obj.fallTimer > 0) {
      const chainTop = Math.max(0, snap(obj.originY - 120));
      const chainX = snap(obj.originX + obj.w * 0.5) - 2;
      pxRect(ctx, chainX, chainTop, 4, Math.max(8, oy - chainTop), '#64748B');
      pxRect(ctx, chainX - 4, chainTop, 12, 6, '#334155');
    }
    pxBox(ctx, wx, oy, ow, oh, '#1E293B');
    pxRect(ctx, wx + 4, oy + 4, ow - 8, oh - 10, '#334155');
    pxRect(ctx, wx + 4, oy + 4, ow - 8, 6, obj.triggered ? '#EF4444' : '#F59E0B');
    // Bottom iron spikes
    for (let sx = wx + 4; sx < wx + ow - 6; sx += 10) {
      pxRect(ctx, sx, oy + oh, 6, 6, '#94A3B8');
    }
  }
}

function drawLadder(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const sx = snap(x);
  const sy = snap(y);
  const sw = snap(w);
  const sh = snap(h);
  pxRect(ctx, sx + 2, sy, 6, sh, OUTLINE);
  pxRect(ctx, sx + 4, sy, 4, sh, '#B45309');
  pxRect(ctx, sx + sw - 8, sy, 6, sh, OUTLINE);
  pxRect(ctx, sx + sw - 6, sy, 4, sh, '#B45309');
  for (let ry = sy + 12; ry < sy + sh - 6; ry += 20) {
    pxRect(ctx, sx + 4, ry - 2, sw - 8, 8, OUTLINE);
    pxRect(ctx, sx + 4, ry, sw - 8, 4, '#F59E0B');
    pxRect(ctx, sx + 6, ry, sw - 12, 2, '#FEF08A');
  }
}

function drawHazard(ctx: CanvasRenderingContext2D, world: WorldState, h: WorldState['hazards'][number]) {
  const hx = snap(h.x);
  const hy = snap(h.y);
  const hw = snap(h.w);
  const hh = snap(h.h);

  if (h.type === 'water') {
    const waveOffset = snap(Math.sin(world.elapsedSec * 4) * 4);
    ctx.fillStyle = 'rgba(14, 165, 233, 0.78)';
    ctx.fillRect(hx, hy + waveOffset, hw, hh);
    for (let wx = hx; wx < hx + hw - 8; wx += 16) {
      const crest = ((wx / 16 + Math.floor(world.elapsedSec * 5)) % 2) * 2;
      pxRect(ctx, wx, hy + waveOffset + crest, 10, 4, '#E0F2FE');
    }
  } else if (h.type === 'lava_crystal') {
    pxRect(ctx, hx, hy + 4, hw, hh - 4, '#9D174D');
    for (let cx = hx + 4; cx < hx + hw - 10; cx += 18) {
      pxBox(ctx, cx, hy - 4, 10, 14, '#EC4899');
      pxRect(ctx, cx + 2, hy - 2, 4, 8, '#FBCFE8');
    }
  } else if (h.type === 'sweep_laser') {
    const ox = snap(h.originX ?? h.x);
    const range = snap(h.sweepRange ?? 90);
    // Emitter overhead rail
    pxRect(ctx, ox - range, hy - 8, range * 2 + hw, 4, '#334155');
    pxBox(ctx, hx - 2, hy - 10, hw + 4, 10, '#1E293B');
    pxBox(ctx, hx - 2, hy + hh - 2, hw + 4, 8, '#1E293B');
    const isPharos = world.chapter.id === 'alexandria';
    const isPetra = world.chapter.id === 'petra';
    const isQuds = world.chapter.id === 'jerusalem';
    const beamOuter = isPharos ? '#06B6D4' : isPetra ? '#FB7185' : isQuds ? '#F59E0B' : '#EF4444';
    const beamCore = isPharos ? '#CFFAFE' : isPetra ? '#FFE4E6' : isQuds ? '#FEF08A' : '#FECACA';
    pxRect(ctx, hx + 4, hy, Math.max(4, hw - 8), hh, beamOuter);
    pxRect(ctx, hx + 8, hy, Math.max(2, hw - 16), hh, beamCore);
  } else if (h.type === 'laser') {
    const cyclePos = h.cycleSec ? (world.elapsedSec % h.cycleSec) / h.cycleSec : 0;
    const active = cyclePos <= 0.52;
    pxBox(ctx, hx, hy - 6, hw, 8, '#475569');
    pxBox(ctx, hx, hy + hh - 2, hw, 8, '#475569');
    if (active) {
      pxRect(ctx, hx + 4, hy, Math.max(4, hw - 8), hh, '#EF4444');
      pxRect(ctx, hx + 8, hy, Math.max(2, hw - 16), hh, '#FECACA');
    } else {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
      for (let ly = hy; ly < hy + hh; ly += 10) {
        ctx.fillRect(hx + snap(hw * 0.5) - 2, ly, 4, 4);
      }
    }
  } else {
    // 16-bit Pixel Iron Spikes
    const count = Math.max(1, Math.floor(hw / 16));
    const step = Math.max(12, snap(hw / count));
    for (let i = 0; i < count; i++) {
      const sx = hx + i * step;
      pxBox(ctx, sx + 2, hy + hh - 8, step - 4, 8, '#64748B');
      pxBox(ctx, sx + 4, hy + 4, Math.max(4, step - 8), hh - 10, '#94A3B8');
      pxRect(ctx, sx + snap(step * 0.5) - 2, hy, 4, 6, '#F8FAFC');
    }
  }
}

function drawCheckpoint(ctx: CanvasRenderingContext2D, x: number, y: number, active: boolean, t: number) {
  const sx = snap(x);
  const sy = snap(y);
  // Atmospheric torch halo behind active checkpoint
  if (active) {
    ctx.save();
    ctx.globalAlpha = 0.16 + Math.sin(t * 6) * 0.04;
    drawPixelCircle(ctx, sx, sy - 44, 34, '#10B981');
    ctx.restore();
  }
  pxBox(ctx, sx - 2, sy - 56, 4, 56, '#94A3B8');
  pxBox(ctx, sx - 4, sy - 62, 8, 6, '#F59E0B');

  const flagCol = active ? '#10B981' : '#EF4444';
  const flagDark = active ? '#047857' : '#991B1B';
  for (let col = 0; col < 5; col++) {
    const wave = snap(Math.sin(t * 6 + col * 0.9) * 2);
    const h = 22 - col * 3;
    pxBox(ctx, sx + 4 + col * 6, sy - 54 + wave + col, 6, h, col % 2 === 0 ? flagCol : flagDark);
  }
}

function drawProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: string,
  t: number,
  artifactId?: string,
  merchantTitle?: string,
  player?: PlayerEntity,
  rawProp?: WorldState['props'][number]
) {
  const px = snap(x);
  const py = snap(y);
  const pw = snap(w);
  const ph = snap(h);

  if (kind === 'breakable_wall') {
    pxBox(ctx, px, py, pw, ph, '#57534E');
    pxRect(ctx, px + 2, py + 2, pw - 4, 6, '#78716C');
    // Staggered stone cracks + pulsing amber seam hint
    for (let row = 12; row < ph - 6; row += 16) {
      pxRect(ctx, px + 2, py + row, pw - 4, 2, '#292524');
    }
    const pulse = Math.sin(t * 4) > 0;
    const crackCol = pulse ? '#FACC15' : '#D97706';
    pxRect(ctx, px + snap(pw * 0.4), py + 6, 4, 14, crackCol);
    pxRect(ctx, px + snap(pw * 0.4) + 4, py + 18, 4, 16, crackCol);
    pxRect(ctx, px + snap(pw * 0.4) - 2, py + 32, 6, 16, crackCol);
    pxRect(ctx, px + snap(pw * 0.4) + 2, py + 46, 4, Math.max(6, ph - 52), crackCol);
  } else if (kind === 'artifact_pedestal') {
    const art = artifactId ? ARTIFACT_DEFS.find((a) => a.id === artifactId) : undefined;
    const col = art?.color ?? '#FACC15';
    const bob = snap(Math.sin(t * 4.5) * 4);
    pxBox(ctx, px, py + ph - 16, pw, 16, '#334155');
    pxRect(ctx, px + 4, py + ph - 14, pw - 8, 4, '#64748B');
    // Floating glowing Relic orb/emblem
    pxBox(ctx, px + snap(pw * 0.5) - 9, py + 2 + bob, 18, 18, '#78350F');
    pxRect(ctx, px + snap(pw * 0.5) - 7, py + 4 + bob, 14, 14, col);
    pxRect(ctx, px + snap(pw * 0.5) - 3, py + 7 + bob, 6, 6, '#FFFFFF');
    if (Math.sin(t * 6) > 0) {
      pxRect(ctx, px + snap(pw * 0.5) - 13, py + 8 + bob, 3, 3, '#FEF08A');
      pxRect(ctx, px + snap(pw * 0.5) + 10, py + 4 + bob, 3, 3, '#FEF08A');
    }
  } else if (kind === 'merchant') {
    // Striped Bazaar Canopy Stall
    pxBox(ctx, px, py + ph - 22, pw, 22, '#78350F');
    pxRect(ctx, px + 2, py + ph - 20, pw - 4, 4, '#D97706');
    // Canopy Posts
    pxRect(ctx, px + 4, py + 12, 4, ph - 34, '#92400E');
    pxRect(ctx, px + pw - 8, py + 12, 4, ph - 34, '#92400E');
    // Hooded Shopkeeper inside stall
    const wave = Math.sin(t * 3.5) > 0 ? -2 : 0;
    pxBox(ctx, px + snap(pw * 0.5) - 7, py + 18 + wave, 14, 14, '#1E293B');
    pxRect(ctx, px + snap(pw * 0.5) - 4, py + 22 + wave, 8, 6, '#FDBA74');
    // Striped Awning Roof
    for (let sx = 0; sx < pw; sx += 8) {
      pxBox(ctx, px + sx - 2, py, 10, 12, (sx / 8) % 2 === 0 ? '#DC2626' : '#FACC15');
    }
    // Glowing Lantern & Vial on Counter
    pxRect(ctx, px + 10, py + ph - 28, 6, 6, '#10B981');
    pxRect(ctx, px + pw - 16, py + ph - 28, 6, 6, '#38BDF8');

    if (
      player &&
      rawProp &&
      Math.abs(player.x + player.w * 0.5 - (rawProp.x + rawProp.w * 0.5)) < 85 &&
      Math.abs(player.y + player.h - (rawProp.y + rawProp.h)) < 85
    ) {
      pxBox(ctx, px - 28, py - 26, pw + 56, 18, '#090D16');
      pxRect(ctx, px - 26, py - 24, pw + 52, 2, '#FACC15');
      ctx.save();
      ctx.fillStyle = '#FACC15';
      ctx.font = '700 10px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('[E] ' + (merchantTitle ?? 'BAZAAR SHOP').toUpperCase().slice(0, 16), snap(px + pw * 0.5), snap(py - 13));
      ctx.restore();
    }
  } else if (kind === 'chest') {
    pxBox(ctx, px, py + 8, pw, ph - 8, '#78350F');
    pxRect(ctx, px, py + 8, pw, 8, '#D97706');
    pxRect(ctx, px, py + 10, pw, 2, '#FEF08A');
    pxRect(ctx, px + 4, py + 16, 4, ph - 16, '#F59E0B');
    pxRect(ctx, px + pw - 8, py + 16, 4, ph - 16, '#F59E0B');
    pxRect(ctx, px + snap(pw * 0.5) - 4, py + 14, 8, 10, '#FACC15');
    // Pixel sparkle glint
    if (Math.sin(t * 5) > 0) {
      pxRect(ctx, px + pw - 4, py + 2, 4, 4, '#FEF08A');
    }
  } else if (kind === 'vase') {
    pxBox(ctx, px + 4, py + 10, pw - 8, ph - 12, '#B45309');
    pxRect(ctx, px + 6, py + 14, 4, ph - 20, '#F59E0B');
    pxBox(ctx, px + 6, py + 4, pw - 12, 6, '#D97706');
  } else if (kind === 'rune_switch') {
    // Ancient Pedestal with pulsing cyan/gold crystal rune
    const pulse = Math.sin(t * 7) > 0;
    pxBox(ctx, px + 2, py + 14, pw - 4, ph - 14, '#334155');
    pxRect(ctx, px + 6, py + 18, pw - 12, 4, '#64748B');
    pxBox(ctx, px + 9, py + 2, pw - 18, 14, pulse ? '#38BDF8' : '#0EA5E9');
    pxRect(ctx, px + 13, py + 5, pw - 26, 6, '#FEF08A');
  } else {
    pxBox(ctx, px, py, pw, ph, '#78350F');
    pxRect(ctx, px + 2, py + 2, pw - 4, 4, '#B45309');
    pxRect(ctx, px + 2, py + ph - 6, pw - 4, 4, '#B45309');
    pxRect(ctx, px + 4, py + 6, 4, ph - 12, '#92400E');
    pxRect(ctx, px + pw - 8, py + 6, 4, ph - 12, '#92400E');
    // Diagonal plank pixel steps
    for (let s = 6; s < pw - 10; s += 6) {
      pxRect(ctx, px + s, py + s, 4, 4, '#B45309');
    }
  }
}

function drawRelicBeacon(ctx: CanvasRenderingContext2D, world: WorldState) {
  const rb = world.relicBeacon;
  if (!rb) return;
  const rx = snap(rb.x);
  const ry = snap(rb.y);
  const rw = snap(rb.w);
  const rh = snap(rb.h);
  const flash = rb.flashTimer > 0;
  const bob = snap(Math.sin(world.elapsedSec * 4) * 3);

  // Pedestal base & emerald obelisk spire
  pxBox(ctx, rx, ry + rh - 24, rw, 24, flash ? '#EF4444' : '#334155');
  pxBox(ctx, rx + 8, ry + 26, rw - 16, rh - 50, flash ? '#FCA5A5' : '#0F766E');
  pxRect(ctx, rx + 14, ry + 32, rw - 28, rh - 60, '#10B981');
  // Floating glowing beacon crystal
  pxBox(ctx, rx + snap(rw * 0.5) - 12, ry + 2 + bob, 24, 24, '#F59E0B');
  pxRect(ctx, rx + snap(rw * 0.5) - 8, ry + 6 + bob, 16, 16, '#2DD4BF');
  pxRect(ctx, rx + snap(rw * 0.5) - 4, ry + 10 + bob, 8, 8, '#FFFFFF');

  // Beacon HP Bar
  const pct = Math.max(0, Math.min(1, rb.hp / rb.maxHp));
  pxBox(ctx, rx - 14, ry - 20, rw + 28, 10, '#090D16');
  pxRect(ctx, rx - 12, ry - 18, snap((rw + 24) * pct), 6, pct > 0.4 ? '#10B981' : '#EF4444');
  ctx.save();
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 9px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`RELIC ${rb.hp}`, snap(rx + rw * 0.5), snap(ry - 24));
  ctx.restore();
}

function selectPlayerAnim(p: PlayerEntity): { anim: PlayerAnimRow; frame: number } {
  if (p.dead) {
    const progress = Math.max(0, Math.min(0.999, 1 - p.deathTimer / Math.max(0.01, p.deathDuration)));
    return { anim: 'death', frame: Math.min(5, Math.floor(progress * 6)) };
  }
  if (p.victoryPoseTimer > 0) {
    return { anim: 'victory', frame: Math.floor(p.animTime * 4) % 2 };
  }
  if (p.hurtTimer > 0) {
    return { anim: 'hurt', frame: Math.floor(p.animTime * 12) % 2 };
  }
  if (p.dodgeTimer > 0) {
    const prog = Math.max(0, Math.min(0.999, 1 - p.dodgeTimer / 0.24));
    return { anim: 'dodge', frame: Math.min(3, Math.floor(prog * 4)) };
  }
  if (p.slideTimer > 0) {
    const prog = Math.max(0, Math.min(0.999, 1 - p.slideTimer / 0.34));
    return { anim: 'slide', frame: Math.min(2, Math.floor(prog * 3)) };
  }
  if (p.attackTimer > 0) {
    if (p.attackType === 'special') return { anim: 'attack', frame: 5 };
    if (
      p.attackType === 'heavy' ||
      p.attackType === 'cleave' ||
      p.attackType === 'dive' ||
      p.attackType === 'air3' ||
      p.attackType === 'finisher' ||
      p.attackType === 'dash_strike'
    ) {
      return { anim: 'attack', frame: 4 };
    }
    if (p.attackType === 'uppercut' || p.attackType === 'launcher') return { anim: 'attack', frame: 3 };
    if (p.attackType === 'air' || p.attackType === 'air2') return { anim: 'attack', frame: 2 };
    if (p.attackType === 'air1') return { anim: 'attack', frame: 1 };
    if (p.comboStep === 3 || p.comboStep === 5) return { anim: 'attack', frame: 2 };
    return { anim: 'attack', frame: p.comboStep % 2 === 0 ? 1 : 0 };
  }
  if (p.onLadder) {
    return { anim: 'climb', frame: Math.floor(Math.abs(p.y) * 0.08) % 4 };
  }
  if (!p.onGround && p.wallSlideDir !== 0) {
    return { anim: 'wallslide', frame: Math.floor(p.animTime * 6) % 2 };
  }
  if (!p.onGround) {
    return { anim: p.vy < 40 ? 'jump' : 'fall', frame: Math.floor(p.animTime * 8) % 2 };
  }
  if (p.pushingObjectId !== null) {
    return { anim: 'run', frame: Math.floor(p.animTime * 7) % 6 };
  }
  if (Math.abs(p.vx) > 25) {
    return { anim: 'run', frame: Math.floor(p.animTime * 13) % 6 };
  }
  return { anim: 'idle', frame: Math.floor(p.animTime * 5) % 4 };
}

function drawDynamicScarf(ctx: CanvasRenderingContext2D, world: WorldState, p: PlayerEntity) {
  if (p.dead || !p.scarfTrail || p.scarfTrail.length < 2) return;
  const sashBase = p.hitFlashTimer > 0 ? '#FFFFFF' : world.costume.sashColor;
  const sashHi = p.hitFlashTimer > 0 ? '#FFFFFF' : shadeHex(world.costume.sashColor, 32);

  ctx.save();
  if (!p.dead && p.invulnTimer > 0 && Math.floor(p.invulnTimer * 24) % 2 === 0 && p.dodgeTimer <= 0) {
    ctx.globalAlpha = 0.45;
  }
  for (let i = p.scarfTrail.length - 1; i >= 1; i--) {
    const a = p.scarfTrail[i];
    const b = p.scarfTrail[i - 1];
    const t = i / (p.scarfTrail.length - 1);
    const wave = Math.sin(world.elapsedSec * 12 + i * 1.1) * (Math.abs(p.vx) > 40 ? 2.5 : 1.2);
    const segW = Math.max(4, Math.round(10 - t * 5));
    const segH = Math.max(4, Math.round(8 - t * 3));
    const mx = snap((a.x + b.x) * 0.5 - segW * 0.5);
    const my = snap((a.y + b.y) * 0.5 + wave - segH * 0.5);
    pxBox(ctx, mx, my, segW, segH, sashBase);
    if (i <= 2) {
      pxRect(ctx, mx + 2, my + 2, Math.max(2, segW - 4), 2, sashHi);
    }
  }
  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, world: WorldState, p: PlayerEntity) {
  const sheet = getOrCreatePlayerSpriteSheet(world.costume);
  const { anim, frame } = selectPlayerAnim(p);
  const rowInfo = sheet.rows[anim];
  const clampedFrame = Math.max(0, Math.min(rowInfo.frames - 1, frame));

  const cx = snap(p.x + p.w * 0.5);
  const footY = snap(p.y + p.h);
  const flicker = !p.dead && p.invulnTimer > 0 && Math.floor(p.invulnTimer * 24) % 2 === 0;
  const deathProgress = p.dead ? 1 - p.deathTimer / Math.max(0.01, p.deathDuration) : 0;

  // Ground Pixel Shadow
  if (p.onGround || p.dead) {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 7, 13, 0.42)';
    const shW = p.dead && clampedFrame >= 3 ? 48 : p.slideTimer > 0 ? 44 : 28;
    ctx.fillRect(cx - snap(shW * 0.5), footY - 2, shW, 4);
    ctx.restore();
  }

  // Flowing Red Scarf / Sash trailing behind Aras
  drawDynamicScarf(ctx, world, p);

  // Overdrive, Shrine Blessing, Iron Draught, Shield & Shadow Evade Counter Auras
  if (
    !p.dead &&
    (p.furyOverdriveTimer > 0 ||
      p.counterWindowTimer > 0 ||
      p.atkBuffTimer > 0 ||
      p.ironBuffTimer > 0 ||
      world.equippedShieldId !== 'none')
  ) {
    ctx.save();
    const pulse = Math.floor(world.elapsedSec * 14) % 2 === 0;
    if (world.equippedShieldId !== 'none' && p.shieldCharge >= 25) {
      const sh = SHIELD_DEFS.find((s) => s.id === world.equippedShieldId);
      if (sh) {
        ctx.globalAlpha = p.ironBuffTimer > 0 ? 0.65 : 0.35;
        pxRect(ctx, p.facing === 1 ? p.x + p.w : p.x - 4, p.y + 10, 4, 34, sh.color);
      }
    }
    if (p.ironBuffTimer > 0) {
      ctx.globalAlpha = pulse ? 0.45 : 0.28;
      pxRect(ctx, p.x - 3, p.y - 3, p.w + 6, 3, '#38BDF8');
      pxRect(ctx, p.x - 3, p.y + p.h - 2, p.w + 6, 3, '#38BDF8');
    }
    if (p.atkBuffTimer > 0 && p.furyOverdriveTimer <= 0) {
      ctx.globalAlpha = pulse ? 0.38 : 0.2;
      pxRect(ctx, p.x - 2, p.y - 2, p.w + 4, 2, '#10B981');
      pxRect(ctx, p.x - 2, p.y + p.h - 4, p.w + 4, 2, '#FACC15');
    }
    if (p.furyOverdriveTimer > 0) {
      ctx.globalAlpha = pulse ? 0.45 : 0.25;
      pxRect(ctx, p.x - 4, p.y - 4, p.w + 8, 4, '#F59E0B');
      pxRect(ctx, p.x - 4, p.y, 4, p.h, '#EF4444');
      pxRect(ctx, p.x + p.w, p.y, 4, p.h, '#EF4444');
    }
    if (p.counterWindowTimer > 0) {
      ctx.globalAlpha = 0.75;
      pxRect(ctx, p.x - 6, p.y - 8, p.w + 12, 2, '#38BDF8');
      pxRect(ctx, cx - 2, p.y - 14, 4, 4, '#E0F2FE');
    }
    ctx.restore();
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (flicker && p.dodgeTimer <= 0) ctx.globalAlpha = 0.45;
  else if (p.dead && deathProgress > 0.8) {
    ctx.globalAlpha = Math.max(0.25, 1 - (deathProgress - 0.8) * 3.5);
  }

  ctx.translate(cx, footY);
  // Subtle landing squash & stretch
  const squashT = p.landingSquashTimer > 0 ? Math.min(1, p.landingSquashTimer / 0.12) : 0;
  const scaleX = p.facing * (1 + squashT * 0.14);
  const scaleY = 1 - squashT * 0.14;
  ctx.scale(scaleX, scaleY);

  const sx = clampedFrame * sheet.cellW * sheet.scale;
  const sy = rowInfo.row * sheet.cellH * sheet.scale;
  const sw = sheet.cellW * sheet.scale;
  const sh = sheet.cellH * sheet.scale;

  const drawX = -sheet.cellW * 0.5;
  const drawY = -(sheet.cellH - 12);

  const sourceImg = p.hitFlashTimer > 0 ? sheet.flashCanvas : sheet.canvas;
  ctx.drawImage(sourceImg, sx, sy, sw, sh, drawX, drawY, sheet.cellW, sheet.cellH);

  // 16-bit Pixel Slash Wave FX
  if (!p.dead && p.attackTimer > 0) {
    const prog = 1 - p.attackTimer / Math.max(0.01, p.attackDuration);
    const isHeavyArc =
      p.attackType === 'heavy' ||
      p.attackType === 'cleave' ||
      p.attackType === 'air3' ||
      p.attackType === 'dash_strike' ||
      p.attackType === 'finisher' ||
      p.comboStep >= 4 ||
      p.furyOverdriveTimer > 0;
    const activeWeaponId = world.tempWeaponId ?? world.equippedWeaponId ?? 'crescent_blade';
    const activeWeaponColor = WEAPON_DEFS.find((w) => w.id === activeWeaponId)?.color;
    const slashCol =
      p.attackType === 'finisher'
        ? '#F43F5E'
        : p.attackType === 'dash_strike'
        ? '#2DD4BF'
        : p.attackType === 'cleave' || p.attackType === 'air3'
        ? activeWeaponColor ?? '#F97316'
        : isHeavyArc
        ? activeWeaponColor ?? '#FACC15'
        : activeWeaponId !== 'crescent_blade' && activeWeaponColor
        ? activeWeaponColor
        : '#38BDF8';
    ctx.globalAlpha = Math.max(0.25, 1 - prog);
    if (p.attackType === 'special') {
      const r = snap(46 + prog * 172);
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * Math.PI * 2;
        pxRect(ctx, Math.cos(ang) * r, -30 + Math.sin(ang) * r, 8, 8, a % 2 === 0 ? '#FACC15' : '#FFFFFF');
      }
    } else if (p.attackType === 'finisher') {
      const rad = 58;
      for (let s = 0; s < 11; s++) {
        const ang = -Math.PI * 0.72 + s * 0.22;
        pxRect(ctx, 16 + Math.cos(ang) * rad, -32 + Math.sin(ang) * rad, 10, 10, '#F43F5E');
        pxRect(ctx, 16 + Math.cos(ang) * (rad - 8), -32 + Math.sin(ang) * (rad - 8), 6, 6, '#FEF08A');
      }
    } else if (p.attackType === 'dash_strike') {
      // Long horizontal piercing crescent thrust
      for (let d = 0; d < 6; d++) {
        pxRect(ctx, 18 + d * 10, -34 + (d % 2) * 2, 12, 8, '#2DD4BF');
        pxRect(ctx, 20 + d * 10, -32, 8, 4, '#FFFFFF');
      }
    } else if (p.attackType === 'uppercut' || p.attackType === 'launcher') {
      for (let s = 0; s < 7; s++) {
        const ang = -Math.PI * 0.9 + s * 0.3;
        pxRect(ctx, 12 + Math.cos(ang) * 36, -34 + Math.sin(ang) * 36, 6, 6, '#38BDF8');
        pxRect(ctx, 12 + Math.cos(ang) * 30, -34 + Math.sin(ang) * 30, 4, 4, '#FFFFFF');
      }
    } else if (p.attackType === 'cleave') {
      const rad = 52;
      for (let s = 0; s < 9; s++) {
        const ang = -Math.PI * 0.65 + s * 0.24;
        pxRect(ctx, 14 + Math.cos(ang) * rad, -30 + Math.sin(ang) * rad, 8, 8, slashCol);
        pxRect(ctx, 14 + Math.cos(ang) * (rad - 6), -30 + Math.sin(ang) * (rad - 6), 4, 4, '#FEF08A');
      }
    } else {
      const rad = p.attackType === 'heavy' || p.attackType === 'air3' ? 44 : 34;
      const offsetAng = p.attackType === 'air2' ? 0.35 : 0;
      for (let s = 0; s < 7; s++) {
        const ang = -Math.PI * 0.45 + s * 0.25 + offsetAng;
        pxRect(ctx, 14 + Math.cos(ang) * rad, -32 + Math.sin(ang) * rad, 6, 6, slashCol);
        pxRect(ctx, 14 + Math.cos(ang) * (rad - 4), -32 + Math.sin(ang) * (rad - 4), 4, 4, '#FFFFFF');
      }
    }
  }

  ctx.restore();
}

function getFloorYUnder(world: WorldState, x: number, minY: number): number {
  let bestY = world.mode === 'boss_rush' ? 560 : 535;
  for (const p of world.platforms) {
    if (p.type === 'moving' || p.type === 'solid' || p.type === 'oneway' || p.type === 'bouncy') {
      if ((p.respawnTimer ?? 0) > 0) continue;
      if (x >= p.x - 8 && x <= p.x + p.w + 8 && p.y >= minY - 12 && p.y < bestY) {
        bestY = p.y;
      }
    }
  }
  return bestY;
}

function drawFlyingBossWingsAndAura(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  e: EnemyEntity,
  prof: FlyingBossProfile
) {
  const isStunned = e.aiState === 'stunned';
  const isDiving = e.flightState === 'diving';
  const isGrounded = e.flightState === 'grounded' || e.flightState === 'landing' || isStunned;

  const beatSpeed = e.phase >= 3 ? 13.5 : e.flightState === 'takeoff' ? 16 : 9.5;
  const beat = Math.sin(e.animTime * beatSpeed);
  const lift = isDiving ? -18 : isGrounded ? 10 : snap(beat * 15);
  const wingBaseY = snap(-e.h + 24);
  const spanScale = isDiving ? 0.68 : isGrounded ? 0.54 : 1.0;

  ctx.save();

  // Pulsing Flight Aura when airborne/diving/taking off
  if (!isGrounded) {
    const auraPulse = Math.floor(world.elapsedSec * 14) % 2 === 0;
    ctx.globalAlpha = auraPulse ? 0.34 : 0.2;
    pxRect(ctx, snap(-e.w * 0.72), snap(-e.h - 4), 4, snap(e.h * 0.75), prof.auraColor);
    pxRect(ctx, snap(e.w * 0.72) - 4, snap(-e.h - 4), 4, snap(e.h * 0.75), prof.auraColor);
    // Floating orbital wind sparks around wings
    const sparkOff = snap(Math.sin(world.elapsedSec * 7) * 8);
    pxRect(ctx, snap(-e.w * 0.9), wingBaseY - 12 + sparkOff, 6, 4, prof.wingSecondary);
    pxRect(ctx, snap(e.w * 0.9) - 6, wingBaseY - 10 - sparkOff, 6, 4, prof.wingSecondary);
  }

  ctx.globalAlpha = isStunned ? 0.62 : 1;

  // Draw left & right articulated Pixel Art wings behind the torso
  for (const side of [-1, 1] as const) {
    const innerX = side * snap(e.w * 0.26);
    const tier1W = snap(26 * spanScale);
    const tier2W = snap(24 * spanScale);
    const tipW = snap(14 * spanScale);

    const y1 = wingBaseY + snap(lift * 0.35);
    const y2 = wingBaseY + snap(lift * 0.75) - (isDiving ? 8 : 6);
    const yTip = wingBaseY + lift - (isDiving ? 16 : 12);

    const x1 = side === -1 ? innerX - tier1W : innerX;
    const x2 = side === -1 ? x1 - tier2W + 4 : innerX + tier1W - 4;
    const xTip = side === -1 ? x2 - tipW + 4 : x2 + tier2W - 4;

    if (prof.wingStyle === 'frost_crystal') {
      // Faceted crystalline ice wings
      pxBox(ctx, x1, y1 - 6, tier1W, 14, prof.wingPrimary);
      pxBox(ctx, x2, y2 - 4, tier2W, 12, shadeHex(prof.wingPrimary, 26));
      pxBox(ctx, xTip, yTip - 2, tipW, 10, prof.wingSecondary);
      // Ice shard spikes along top ridge
      pxRect(ctx, x2 + (side === -1 ? 4 : 8), y2 - 10, 6, 6, '#FFFFFF');
      pxRect(ctx, xTip + (side === -1 ? 2 : 4), yTip - 8, 4, 6, prof.auraColor);
    } else if (prof.wingStyle === 'solar_horus' || prof.wingStyle === 'tri_realm') {
      // Stepped royal feathered wings
      pxBox(ctx, x1, y1 - 6, tier1W, 14, prof.wingPrimary);
      pxRect(ctx, x1 + 2, y1 - 4, tier1W - 4, 4, prof.wingSecondary);
      pxBox(ctx, x2, y2 - 4, tier2W, 14, shadeHex(prof.wingPrimary, 20));
      pxRect(ctx, x2 + 2, y2 + 4, tier2W - 4, 4, prof.wingSecondary);
      pxBox(ctx, xTip, yTip, tipW, 10, prof.wingSecondary);
    } else if (prof.wingStyle === 'crimson_phantom') {
      // Razor-edged crimson battle-wings with gold ribs
      pxBox(ctx, x1, y1 - 8, tier1W, 14, prof.wingPrimary);
      pxRect(ctx, x1 + 2, y1 - 8, tier1W - 4, 4, prof.wingSecondary);
      pxBox(ctx, x2, y2 - 6, tier2W, 12, '#991B1B');
      pxBox(ctx, xTip, yTip - 4, tipW, 12, '#EF4444');
      pxRect(ctx, xTip + (side === -1 ? 0 : tipW - 6), yTip - 8, 6, 4, '#FACC15');
    } else {
      // Tempest & Thunder Falcon feathered pinions
      pxBox(ctx, x1, y1 - 6, tier1W, 14, prof.wingPrimary);
      pxBox(ctx, x2, y2 - 4, tier2W, 12, shadeHex(prof.wingPrimary, 22));
      pxBox(ctx, xTip, yTip - 2, tipW, 10, prof.wingSecondary);
      // Feather pinion notches
      pxRect(ctx, x1 + 4, y1 + 8, 6, 6, prof.wingSecondary);
      pxRect(ctx, x2 + 4, y2 + 8, 6, 6, prof.auraColor);
    }
  }

  // Diving wind-streak trail above shoulders
  if (isDiving) {
    ctx.globalAlpha = 0.72;
    pxRect(ctx, -snap(e.w * 0.45), -e.h - 24, 4, 22, prof.wingSecondary);
    pxRect(ctx, snap(e.w * 0.45) - 4, -e.h - 24, 4, 22, prof.wingSecondary);
    pxRect(ctx, -2, -e.h - 32, 4, 24, '#FFFFFF');
  }

  ctx.restore();
}

function drawCommanderZaid(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  e: EnemyEntity,
  isDead: boolean,
  deathProgress: number
) {
  const anim = e.animState ?? (isDead ? 'death' : 'idle');
  const flash = e.hitFlashTimer > 0;
  const t = e.animTime;
  const p = e.phase;

  // Crimson-armored commander with obsidian black & gold trim + flowing dark-red cape
  const armorCrimson = flash ? '#FFFFFF' : p >= 4 ? '#991B1B' : '#7F1D1D';
  const armorBright = flash ? '#FFFFFF' : '#DC2626';
  const obsidian = flash ? '#FFFFFF' : '#0F172A';
  const darkSteel = flash ? '#FFFFFF' : '#1E293B';
  const gold = flash ? '#FFFFFF' : '#FACC15';
  const goldTrim = flash ? '#FFFFFF' : '#F59E0B';
  const capeDark = flash ? '#FFFFFF' : '#450A0A';
  const capeMid = flash ? '#FFFFFF' : '#7F1D1D';
  const capeRim = flash ? '#FFFFFF' : '#BE123C';

  // Phase aura & transformation pillar
  if (!isDead && (p >= 2 || anim === 'phase_transition' || anim === 'special')) {
    const pulse = Math.floor(world.elapsedSec * (p >= 4 ? 22 : p >= 3 ? 16 : 11)) % 2 === 0;
    const auraCol = anim === 'phase_transition'
      ? pulse ? '#FACC15' : '#EF4444'
      : p === 4
      ? pulse ? 'rgba(250, 204, 21, 0.72)' : 'rgba(220, 38, 38, 0.72)'
      : p === 3
      ? pulse ? 'rgba(239, 68, 68, 0.56)' : 'rgba(250, 204, 21, 0.42)'
      : 'rgba(220, 38, 38, 0.34)';

    ctx.save();
    if (anim === 'phase_transition') {
      ctx.globalAlpha = 0.65;
      pxRect(ctx, -snap(e.w * 0.78), -e.h - 40, snap(e.w * 1.56), 6, gold);
      pxRect(ctx, -snap(e.w * 0.66), -e.h - 24, 6, e.h + 24, auraCol);
      pxRect(ctx, snap(e.w * 0.66) - 6, -e.h - 24, 6, e.h + 24, auraCol);
      const ringR = snap(28 + ((world.elapsedSec * 140) % 56));
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        pxRect(ctx, Math.cos(ang) * ringR, -e.h * 0.5 + Math.sin(ang) * ringR, 6, 6, a % 2 === 0 ? gold : '#EF4444');
      }
    } else {
      ctx.fillStyle = auraCol;
      ctx.fillRect(snap(-e.w * 0.56), snap(-e.h - 6), snap(e.w * 1.12), 5);
      ctx.fillRect(snap(-e.w * 0.56), snap(-e.h), 5, snap(e.h));
      ctx.fillRect(snap(e.w * 0.56) - 5, snap(-e.h), 5, snap(e.h));
    }
    ctx.restore();
  }

  // Crimson Phantom Wings when airborne / Phase 3+ / phase transition / special
  if (
    !isDead &&
    e.bossId === 'commander_zayd' &&
    isFlyingBossId(e.bossId) &&
    (e.flightState === 'airborne' ||
      e.flightState === 'diving' ||
      e.flightState === 'takeoff' ||
      anim === 'phase_transition' ||
      (p >= 3 && anim === 'special'))
  ) {
    drawFlyingBossWingsAndAura(ctx, world, e, FLYING_BOSS_PROFILES[e.bossId]);
  }

  // Multi-stage Defeat transform & fade
  ctx.save();
  if (isDead) {
    if (deathProgress > 0.76) {
      ctx.globalAlpha = Math.max(0, 1 - (deathProgress - 0.76) / 0.24);
    }
    if (deathProgress < 0.45) {
      const k = deathProgress / 0.45;
      ctx.translate(snap(-k * 6), snap(k * 16));
      ctx.rotate(-k * 0.18);
    } else {
      const slump = Math.min(1, (deathProgress - 0.45) / 0.35);
      ctx.translate(snap(-6 - slump * 12), snap(16 + slump * 8));
      ctx.rotate(-0.18 - slump * 1.12);
    }
  }

  // Pose computation across all 12 animation states
  let scaleX = 1;
  let scaleY = 1;
  let tiltRad = 0;
  let torsoOffX = 0;
  let bodyDropY = 0;
  let leftLegX = -16;
  let rightLegX = 6;
  let leftLegY = -20;
  let rightLegY = -20;
  let legH = 20;
  let capeStreamX = -22;
  let capeDropY = 10;
  let capeBillow = snap(Math.sin(t * 5) * 4);
  let armAngle = 0.1;
  let armLiftY = 0;
  let swordLen = 32;

  if (anim === 'idle') {
    const breath = Math.sin(t * 3.8);
    bodyDropY = snap(breath * 1.5);
    capeStreamX = -22;
    capeBillow = snap(Math.sin(t * 4.5) * 4);
    armAngle = 0.12 + breath * 0.05;
  } else if (anim === 'walk') {
    const step = Math.sin(t * 9.5);
    const lift = Math.abs(Math.cos(t * 9.5));
    leftLegX = -16 - snap(step * 8);
    rightLegX = 6 + snap(step * 8);
    leftLegY = -20 - (step > 0 ? snap(lift * 4) : 0);
    rightLegY = -20 - (step < 0 ? snap(lift * 4) : 0);
    bodyDropY = -snap(lift * 3);
    torsoOffX = 2;
    capeStreamX = -28;
    capeBillow = snap(Math.sin(t * 9.5) * 6);
    armAngle = 0.18 - step * 0.15;
  } else if (anim === 'run') {
    const stride = Math.sin(t * 17);
    const knee = Math.abs(Math.cos(t * 17));
    tiltRad = 0.14;
    torsoOffX = 6;
    leftLegX = -18 - snap(stride * 13);
    rightLegX = 6 + snap(stride * 13);
    leftLegY = -20 - (stride > 0 ? snap(knee * 7) : 0);
    rightLegY = -20 - (stride < 0 ? snap(knee * 7) : 0);
    bodyDropY = -snap(knee * 4);
    capeStreamX = -40;
    capeDropY = -6;
    capeBillow = snap(Math.sin(t * 18) * 7);
    armAngle = -0.35 + stride * 0.2;
  } else if (anim === 'jump') {
    scaleX = 0.94;
    scaleY = 1.07;
    tiltRad = e.vy < 0 ? -0.06 : 0.1;
    leftLegX = -18;
    rightLegX = 8;
    leftLegY = -24;
    rightLegY = -16;
    legH = 16;
    bodyDropY = -4;
    capeStreamX = -32;
    capeDropY = 18;
    capeBillow = snap(Math.sin(t * 14) * 6);
    armAngle = e.vy < 0 ? -0.75 : 0.35;
    armLiftY = -8;
  } else if (anim === 'land') {
    scaleX = 1.14;
    scaleY = 0.85;
    bodyDropY = 10;
    leftLegX = -22;
    rightLegX = 12;
    leftLegY = -15;
    rightLegY = -15;
    legH = 15;
    capeStreamX = -36;
    capeDropY = 4;
    capeBillow = 8;
    armAngle = 0.55;
    armLiftY = 6;
  } else if (anim === 'defend') {
    bodyDropY = 4;
    torsoOffX = -3;
    leftLegX = -20;
    rightLegX = 10;
    capeStreamX = -18;
    capeDropY = 12;
    armAngle = -0.3;
  } else if (anim === 'attack_basic') {
    if (e.aiState === 'windup') {
      tiltRad = -0.14;
      torsoOffX = -7;
      capeStreamX = -30;
      armAngle = -1.35;
      armLiftY = -10;
    } else {
      tiltRad = 0.2;
      torsoOffX = 10;
      leftLegX = -22;
      rightLegX = 14;
      capeStreamX = -42;
      capeBillow = 10;
      armAngle = 0.45;
      swordLen = 38;
    }
  } else if (anim === 'attack_heavy') {
    if (e.aiState === 'windup') {
      scaleX = 0.96;
      scaleY = 1.06;
      tiltRad = -0.22;
      torsoOffX = -8;
      bodyDropY = -4;
      capeStreamX = -28;
      armAngle = -2.25;
      armLiftY = -18;
      swordLen = 40;
    } else {
      scaleX = 1.1;
      scaleY = 0.92;
      tiltRad = 0.26;
      torsoOffX = 12;
      bodyDropY = 6;
      leftLegX = -22;
      rightLegX = 14;
      capeStreamX = -44;
      armAngle = 0.95;
      armLiftY = 8;
      swordLen = 42;
    }
  } else if (anim === 'special') {
    bodyDropY = -6 + snap(Math.sin(t * 14) * 3);
    leftLegX = -18;
    rightLegX = 8;
    capeStreamX = -34;
    capeDropY = 16;
    capeBillow = snap(Math.sin(t * 16) * 8);
    armAngle = e.aiState === 'windup' ? -1.8 : -0.95;
    armLiftY = -14;
  } else if (anim === 'hurt') {
    tiltRad = -0.18;
    torsoOffX = -6;
    bodyDropY = 4;
    capeStreamX = -16;
    armAngle = 0.65;
  } else if (anim === 'phase_transition') {
    bodyDropY = -6 + snap(Math.sin(t * 20) * 3);
    scaleX = 1.06;
    scaleY = 1.04;
    capeStreamX = -38;
    capeDropY = 18;
    capeBillow = snap(Math.sin(t * 22) * 10);
    armAngle = -1.65;
    armLiftY = -14;
  } else if (anim === 'death') {
    bodyDropY = 6;
    capeStreamX = -26;
    capeDropY = 16;
    armAngle = 1.1;
    armLiftY = 10;
  }

  ctx.scale(scaleX, scaleY);
  if (tiltRad !== 0) {
    ctx.translate(0, -e.h * 0.4);
    ctx.rotate(tiltRad);
    ctx.translate(0, e.h * 0.4);
  }

  const torsoW = 50;
  const torsoH = 44;
  const torsoY = snap(-e.h + 22 + bodyDropY);

  // Flowing Dark-Red Cape behind Zaid (multi-segment pixel drape)
  pxBox(ctx, snap(capeStreamX * 0.55) + torsoOffX, torsoY + 4, 24, torsoH + 10, capeDark);
  pxRect(ctx, snap(capeStreamX * 0.55) + 4 + torsoOffX, torsoY + 6, 6, torsoH + 6, capeRim);
  pxBox(ctx, snap(capeStreamX) + torsoOffX, torsoY + 14 + snap(capeDropY * 0.35), 22, 28 + snap(capeDropY * 0.35), capeMid);
  pxRect(ctx, snap(capeStreamX - 6) + torsoOffX, torsoY + 28 + capeBillow, 16, 16, capeRim);
  pxRect(ctx, snap(capeStreamX - 2) + torsoOffX, torsoY + 40 + capeBillow, 10, 4, goldTrim);

  // Articulated Armored Greaves & Gold Knee Guards
  pxBox(ctx, leftLegX, leftLegY, 12, legH, obsidian);
  pxBox(ctx, rightLegX, rightLegY, 12, legH, darkSteel);
  pxRect(ctx, leftLegX + 2, leftLegY + 2, 8, 5, armorCrimson);
  pxRect(ctx, rightLegX + 2, rightLegY + 2, 8, 5, armorBright);
  pxRect(ctx, leftLegX - 1, -5, 14, 5, goldTrim);
  pxRect(ctx, rightLegX - 1, -5, 14, 5, gold);

  // Heavy Crimson-Plated Chest & Black-Gold Belt
  pxBox(ctx, -torsoW * 0.5 + torsoOffX, torsoY, torsoW, torsoH, armorCrimson);
  pxRect(ctx, -torsoW * 0.5 + 3 + torsoOffX, torsoY + 2, torsoW - 6, 8, armorBright);
  // Black under-ribs & Syndicate Gold Emblem
  pxRect(ctx, -torsoW * 0.5 + torsoOffX, torsoY + torsoH - 12, torsoW, 10, obsidian);
  pxRect(ctx, -torsoW * 0.5 + torsoOffX, torsoY + torsoH - 10, torsoW, 5, gold);
  pxRect(ctx, -8 + torsoOffX, torsoY + 13, 16, 14, obsidian);
  pxRect(ctx, -5 + torsoOffX, torsoY + 15, 10, 10, gold);
  pxRect(ctx, -2 + torsoOffX, torsoY + 17, 4, 6, armorBright);

  // Ornate Black & Gold Commander Pauldrons + Cape Clasps
  pxBox(ctx, -torsoW * 0.5 - 8 + torsoOffX, torsoY - 4, 16, 15, obsidian);
  pxRect(ctx, -torsoW * 0.5 - 6 + torsoOffX, torsoY - 2, 12, 4, gold);
  pxRect(ctx, -torsoW * 0.5 - 6 + torsoOffX, torsoY + 5, 10, 4, armorBright);
  pxBox(ctx, torsoW * 0.5 - 8 + torsoOffX, torsoY - 4, 16, 15, obsidian);
  pxRect(ctx, torsoW * 0.5 - 6 + torsoOffX, torsoY - 2, 12, 4, gold);
  pxRect(ctx, torsoW * 0.5 - 4 + torsoOffX, torsoY + 5, 10, 4, armorBright);

  // Horned Black-Gold Commander Helmet & Glowing Visor
  const headS = 24;
  const headY = torsoY - headS + 2;
  pxBox(ctx, -headS * 0.5 + torsoOffX, headY, headS, headS, obsidian);
  pxBox(ctx, -headS * 0.5 - 3 + torsoOffX, headY - 4, headS + 6, 8, armorBright);
  pxRect(ctx, -6 + torsoOffX, headY - 10, 12, 6, gold);
  // Twin Crimson-Gold Commander Horns
  pxRect(ctx, -headS * 0.5 - 5 + torsoOffX, headY - 16, 5, 13, gold);
  pxRect(ctx, headS * 0.5 + torsoOffX, headY - 16, 5, 13, gold);
  pxRect(ctx, -headS * 0.5 - 3 + torsoOffX, headY - 14, 3, 8, armorBright);
  pxRect(ctx, headS * 0.5 + 2 + torsoOffX, headY - 14, 3, 8, armorBright);
  // Visor Slits
  if (isDead) {
    pxRect(ctx, 1 + torsoOffX, headY + 7, 8, 2, OUTLINE);
  } else {
    pxRect(ctx, 1 + torsoOffX, headY + 6, 8, 5, '#090D16');
    pxRect(ctx, 3 + torsoOffX, headY + 7, 5, 3, anim === 'hurt' ? '#FFFFFF' : gold);
  }

  // Off-hand Special Rune Spark when casting
  if (!isDead && (anim === 'special' || anim === 'phase_transition')) {
    const pulse = Math.floor(world.elapsedSec * 18) % 2 === 0;
    pxBox(ctx, -torsoW * 0.5 - 10 + torsoOffX, torsoY - 6, 12, 10, armorCrimson);
    pxRect(ctx, -torsoW * 0.5 - 12 + torsoOffX, torsoY - 10, 8, 8, pulse ? gold : '#EF4444');
  }

  // Weapon Arm & Curved Crimson-Gold Syndicate Scimitar
  if (!isDead || deathProgress < 0.55) {
    ctx.save();
    const shoulderX = snap(torsoW * 0.28 + torsoOffX);
    const shoulderY = snap(torsoY + 12 + armLiftY);
    ctx.translate(shoulderX, shoulderY);
    ctx.rotate(armAngle);
    pxBox(ctx, -4, -5, 16, 10, armorCrimson);
    pxRect(ctx, 8, -4, 7, 8, gold);
    // Curved War Blade
    pxBox(ctx, 14, -3, swordLen, 5, '#E2E8F0');
    pxRect(ctx, 14, -5, 5, 9, goldTrim);
    pxRect(ctx, 18, -2, swordLen - 6, 2, armorBright);
    pxRect(ctx, 14 + swordLen - 6, -6, 6, 4, gold);
    ctx.restore();
  }

  // Pixel Slash Crescent Arcs during Basic & Heavy Attacks
  if (!isDead && e.aiState === 'attack' && (anim === 'attack_basic' || anim === 'attack_heavy')) {
    const isHeavy = anim === 'attack_heavy';
    const arcR = isHeavy ? 54 : 42;
    const steps = isHeavy ? 10 : 7;
    ctx.save();
    ctx.globalAlpha = 0.85;
    for (let s = 0; s < steps; s++) {
      const ang = (isHeavy ? -Math.PI * 0.72 : -Math.PI * 0.48) + s * 0.22;
      const sx = snap(14 + Math.cos(ang) * arcR);
      const sy = snap(torsoY + 16 + Math.sin(ang) * arcR);
      pxRect(ctx, sx, sy, isHeavy ? 9 : 7, isHeavy ? 9 : 7, isHeavy ? '#EF4444' : '#DC2626');
      pxRect(ctx, sx + 2, sy + 2, 4, 4, '#FEF08A');
    }
    ctx.restore();
  }

  // Crimson Aegis Tower Shield & Hex Barrier (Defensive Stance OR active Shield Armor)
  const showActiveGuard = !isDead && anim === 'defend';
  const showPassiveShield = !isDead && e.shielded && e.shieldArmor > 0 && e.guardBrokenTimer <= 0;
  if (showActiveGuard || showPassiveShield) {
    const sx = showActiveGuard ? snap(e.w * 0.34) : snap(e.w * 0.42);
    const shW = showActiveGuard ? 14 : 10;
    const shH = showActiveGuard ? torsoH + 16 : torsoH + 8;
    const sy = torsoY - (showActiveGuard ? 8 : 2);
    pxBox(ctx, sx, sy, shW, shH, showActiveGuard ? obsidian : '#DC2626');
    pxRect(ctx, sx + 2, sy + 3, shW - 4, shH - 6, showActiveGuard ? '#DC2626' : gold);
    pxRect(ctx, sx + 4, sy + 8, Math.max(2, shW - 8), shH - 16, gold);
    if (showActiveGuard) {
      const flicker = Math.floor(world.elapsedSec * 16) % 2 === 0;
      ctx.save();
      ctx.globalAlpha = flicker ? 0.55 : 0.32;
      pxRect(ctx, sx + shW + 2, sy - 6, 4, shH + 12, gold);
      pxRect(ctx, sx + shW + 6, sy + 4, 3, shH - 8, '#EF4444');
      ctx.restore();
    }
  } else if (
    !isDead &&
    e.guardBrokenTimer <= 0 &&
    e.shieldRegenTimer !== undefined &&
    e.shieldRegenTimer > 0 &&
    e.shieldRegenTimer <= 1.2
  ) {
    if (Math.floor(world.elapsedSec * 16) % 2 === 0) {
      pxRect(ctx, snap(-e.w * 0.56), torsoY - 8, 4, torsoH + 14, '#DC2626');
      pxRect(ctx, snap(e.w * 0.56) - 4, torsoY - 8, 4, torsoH + 14, '#DC2626');
    }
  }

  ctx.restore();
}

function drawAlhambraCourtBackdrop(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  camLeft: number,
  camRight: number
) {
  const arenaStart = Math.max(world.bossArenaX - 60, 11880);
  const arenaEnd = world.width;
  const floorY = 535;
  const activeNasr = world.enemies.find((en) => en.bossId === 'sultan_nasr' && en.aiState !== 'death');
  const p3Plus = Boolean(activeNasr && activeNasr.phase >= 3);
  const p4 = Boolean(activeNasr && activeNasr.phase >= 4);

  ctx.save();
  // Atmospheric Crimson-Gold Courtyard Halo (intensifies during Red Eclipse & Final Dominion)
  ctx.globalAlpha = p4 ? 0.24 : p3Plus ? 0.18 : 0.11;
  pxRect(ctx, arenaStart, 80, arenaEnd - arenaStart, floorY - 80, p3Plus ? '#881337' : '#4C1D34');

  // Repeating Marble Moorish Colonnade Arches & Crimson Royal Banners
  for (let colX = arenaStart + 40; colX < arenaEnd - 80; colX += 180) {
    if (colX + 160 < camLeft || colX > camRight) continue;
    ctx.globalAlpha = 0.72;
    // Marble column shafts + gilded bases & capitals
    pxRect(ctx, colX, 175, 20, floorY - 175, '#441A24');
    pxRect(ctx, colX + 4, 180, 12, floorY - 185, '#9F1239');
    pxRect(ctx, colX - 4, floorY - 14, 28, 14, '#F59E0B');
    pxRect(ctx, colX - 6, 165, 32, 12, '#FACC15');
    // Arch lintel with striped crimson-gold voussoirs
    pxRect(ctx, colX + 16, 152, 148, 22, '#29122E');
    for (let vx = 0; vx < 144; vx += 18) {
      pxRect(ctx, colX + 18 + vx, 156, 10, 14, (vx / 18) % 2 === 0 ? '#BE123C' : '#FDE68A');
    }
    // Royal Crimson Banner hanging between columns
    const sway = snap(Math.sin(world.elapsedSec * 2.4 + colX) * 3);
    pxRect(ctx, colX + 76, 176, 32, 68, '#7F1D1D');
    pxRect(ctx, colX + 80 + sway * 0.4, 182, 24, 52, '#BE123C');
    pxRect(ctx, colX + 88 + sway * 0.4, 198, 8, 12, '#FACC15');

    // Flickering Golden Courtyard Torchlight Brazier
    const flicker = Math.floor(world.elapsedSec * 14 + colX) % 2 === 0;
    pxRect(ctx, colX + 2, floorY - 46, 16, 10, '#78350F');
    pxRect(ctx, colX + 4, floorY - 58 - (flicker ? 4 : 0), 12, 12, flicker ? '#FEF08A' : '#F59E0B');
    ctx.globalAlpha = flicker ? 0.2 : 0.12;
    drawPixelCircle(ctx, colX + 10, floorY - 56, 46, p3Plus ? '#EF4444' : '#FACC15');
  }

  // Centerpiece Fountain of the Lions Monument (centered in the Alhambra Court duel arena)
  const fx = Math.round((arenaStart + arenaEnd) * 0.5) - 80;
  if (fx + 220 >= camLeft && fx - 40 <= camRight) {
    ctx.globalAlpha = 0.85;
    // Stepped Alabaster Octagon Basin
    pxRect(ctx, fx, floorY - 18, 160, 18, '#CBD5E1');
    pxRect(ctx, fx + 12, floorY - 34, 136, 16, '#E2E8F0');
    pxRect(ctx, fx + 24, floorY - 42, 112, 8, '#FACC15');
    // Flanking Golden Marble Lions + Crimson Glowing Water Jets
    pxRect(ctx, fx + 22, floorY - 62, 24, 20, '#FDE68A');
    pxRect(ctx, fx + 114, floorY - 62, 24, 20, '#FDE68A');
    pxRect(ctx, fx + 62, floorY - 82, 36, 40, '#E2E8F0');
    pxRect(ctx, fx + 54, floorY - 94, 52, 12, '#FACC15');
    const jetCol = p3Plus ? '#FB7185' : '#7DD3FC';
    const splash = snap(Math.sin(world.elapsedSec * 9) * 4);
    pxRect(ctx, fx + 74, floorY - 114 + splash, 12, 20, jetCol);
    pxRect(ctx, fx + 64, floorY - 104 - splash * 0.5, 32, 6, '#FFFFFF');
  }
  ctx.restore();
}

function drawSultanNasr(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  e: EnemyEntity,
  isDead: boolean,
  deathProgress: number
) {
  const anim = e.animState ?? (isDead ? 'death' : 'idle');
  const flash = e.hitFlashTimer > 0;
  const t = e.animTime;
  const p = e.phase;

  // Regal crimson & gold Alhambra royal armor palette
  const armorRoyal = flash ? '#FFFFFF' : p >= 4 ? '#9F1239' : '#881337';
  const armorCrimson = flash ? '#FFFFFF' : '#BE123C';
  const armorBright = flash ? '#FFFFFF' : '#F43F5E';
  const obsidian = flash ? '#FFFFFF' : '#0F172A';
  const darkSteel = flash ? '#FFFFFF' : '#1E293B';
  const gold = flash ? '#FFFFFF' : '#FACC15';
  const goldLight = flash ? '#FFFFFF' : '#FEF08A';
  const goldDeep = flash ? '#FFFFFF' : '#D97706';
  const capeDark = flash ? '#FFFFFF' : '#4C0519';
  const capeMid = flash ? '#FFFFFF' : '#881337';
  const capeBright = flash ? '#FFFFFF' : '#E11D48';

  // Phase 3 Red Eclipse Moon & Phase 4 Final Dominion Crown Halo behind Sultan Nasr
  if (!isDead && (p >= 2 || anim === 'phase_transition' || anim === 'special')) {
    const pulse = Math.floor(world.elapsedSec * (p >= 4 ? 22 : p >= 3 ? 16 : 11)) % 2 === 0;
    ctx.save();
    if (p >= 3) {
      // Looming Red Eclipse Halo behind crown
      ctx.globalAlpha = p >= 4 ? 0.58 : 0.44;
      drawPixelCircle(ctx, 0, -e.h - 6, p >= 4 ? 40 : 32, pulse ? '#BE123C' : '#EF4444');
      drawPixelCircle(ctx, 0, -e.h - 6, p >= 4 ? 26 : 20, '#FACC15');
      drawPixelCircle(ctx, 0, -e.h - 6, p >= 4 ? 18 : 14, '#290512');
    }
    if (anim === 'phase_transition') {
      ctx.globalAlpha = 0.72;
      pxRect(ctx, -snap(e.w * 0.85), -e.h - 46, snap(e.w * 1.7), 6, gold);
      pxRect(ctx, -snap(e.w * 0.72), -e.h - 28, 6, e.h + 28, p >= 3 ? '#EF4444' : gold);
      pxRect(ctx, snap(e.w * 0.72) - 6, -e.h - 28, 6, e.h + 28, p >= 3 ? '#EF4444' : gold);
      const ringR = snap(32 + ((world.elapsedSec * 150) % 60));
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        pxRect(ctx, Math.cos(ang) * ringR, -e.h * 0.5 + Math.sin(ang) * ringR, 6, 6, a % 2 === 0 ? gold : '#BE123C');
      }
    } else if (p >= 2) {
      ctx.fillStyle = p >= 4 ? (pulse ? 'rgba(250, 204, 21, 0.72)' : 'rgba(225, 29, 72, 0.65)') : 'rgba(245, 158, 11, 0.36)';
      ctx.fillRect(snap(-e.w * 0.58), snap(-e.h - 6), snap(e.w * 1.16), 5);
      ctx.fillRect(snap(-e.w * 0.58), snap(-e.h), 5, snap(e.h));
      ctx.fillRect(snap(e.w * 0.58) - 5, snap(-e.h), 5, snap(e.h));
    }
    ctx.restore();
  }

  // Dramatic royal defeat collapse
  ctx.save();
  if (isDead) {
    if (deathProgress > 0.76) {
      ctx.globalAlpha = Math.max(0, 1 - (deathProgress - 0.76) / 0.24);
    }
    if (deathProgress < 0.45) {
      const k = deathProgress / 0.45;
      ctx.translate(snap(-k * 6), snap(k * 16));
      ctx.rotate(-k * 0.16);
    } else {
      const slump = Math.min(1, (deathProgress - 0.45) / 0.35);
      ctx.translate(snap(-6 - slump * 14), snap(16 + slump * 10));
      ctx.rotate(-0.16 - slump * 1.16);
    }
  }

  // Pose articulation across all combat & movement states
  let scaleX = 1;
  let scaleY = 1;
  let tiltRad = 0;
  let torsoOffX = 0;
  let bodyDropY = 0;
  let leftLegX = -18;
  let rightLegX = 8;
  let leftLegY = -22;
  let rightLegY = -22;
  let legH = 22;
  let capeStreamX = -26;
  let capeDropY = 14;
  let capeBillow = snap(Math.sin(t * 4.5) * 5);
  let armAngle = 0.08;
  let armLiftY = 0;
  let swordLen = 36;

  if (anim === 'idle') {
    const breath = Math.sin(t * 3.4);
    bodyDropY = snap(breath * 1.5);
    capeStreamX = -26;
    capeBillow = snap(Math.sin(t * 4.2) * 5);
    armAngle = 0.1 + breath * 0.04;
  } else if (anim === 'walk') {
    const step = Math.sin(t * 9);
    const lift = Math.abs(Math.cos(t * 9));
    leftLegX = -18 - snap(step * 8);
    rightLegX = 8 + snap(step * 8);
    leftLegY = -22 - (step > 0 ? snap(lift * 4) : 0);
    rightLegY = -22 - (step < 0 ? snap(lift * 4) : 0);
    bodyDropY = -snap(lift * 2.5);
    torsoOffX = 2;
    capeStreamX = -32;
    capeBillow = snap(Math.sin(t * 9) * 6);
    armAngle = 0.15 - step * 0.14;
  } else if (anim === 'run') {
    const stride = Math.sin(t * 16.5);
    const knee = Math.abs(Math.cos(t * 16.5));
    tiltRad = 0.12;
    torsoOffX = 6;
    leftLegX = -20 - snap(stride * 13);
    rightLegX = 8 + snap(stride * 13);
    leftLegY = -22 - (stride > 0 ? snap(knee * 7) : 0);
    rightLegY = -22 - (stride < 0 ? snap(knee * 7) : 0);
    bodyDropY = -snap(knee * 4);
    capeStreamX = -46;
    capeDropY = -4;
    capeBillow = snap(Math.sin(t * 17) * 8);
    armAngle = -0.32 + stride * 0.18;
  } else if (anim === 'jump') {
    scaleX = 0.94;
    scaleY = 1.07;
    tiltRad = e.vy < 0 ? -0.06 : 0.08;
    leftLegX = -20;
    rightLegX = 10;
    leftLegY = -26;
    rightLegY = -18;
    legH = 18;
    bodyDropY = -5;
    capeStreamX = -36;
    capeDropY = 20;
    capeBillow = snap(Math.sin(t * 13) * 7);
    armAngle = e.vy < 0 ? -0.82 : 0.3;
    armLiftY = -8;
  } else if (anim === 'land') {
    scaleX = 1.14;
    scaleY = 0.85;
    bodyDropY = 10;
    leftLegX = -24;
    rightLegX = 14;
    leftLegY = -16;
    rightLegY = -16;
    legH = 16;
    capeStreamX = -40;
    capeDropY = 6;
    capeBillow = 10;
    armAngle = 0.55;
    armLiftY = 6;
  } else if (anim === 'defend') {
    bodyDropY = 4;
    torsoOffX = -3;
    leftLegX = -22;
    rightLegX = 12;
    capeStreamX = -22;
    capeDropY = 14;
    armAngle = -0.35;
  } else if (anim === 'attack_basic') {
    if (e.aiState === 'windup') {
      tiltRad = -0.14;
      torsoOffX = -7;
      capeStreamX = -34;
      armAngle = -1.4;
      armLiftY = -10;
    } else {
      tiltRad = 0.2;
      torsoOffX = 10;
      leftLegX = -24;
      rightLegX = 16;
      capeStreamX = -48;
      capeBillow = 10;
      armAngle = 0.42;
      swordLen = 42;
    }
  } else if (anim === 'attack_heavy') {
    if (e.aiState === 'windup') {
      scaleX = 0.96;
      scaleY = 1.06;
      tiltRad = -0.22;
      torsoOffX = -8;
      bodyDropY = -4;
      capeStreamX = -32;
      armAngle = -2.28;
      armLiftY = -18;
      swordLen = 44;
    } else {
      scaleX = 1.1;
      scaleY = 0.92;
      tiltRad = 0.25;
      torsoOffX = 12;
      bodyDropY = 6;
      leftLegX = -24;
      rightLegX = 16;
      capeStreamX = -50;
      armAngle = 0.9;
      armLiftY = 8;
      swordLen = 46;
    }
  } else if (anim === 'special') {
    bodyDropY = -7 + snap(Math.sin(t * 14) * 3);
    leftLegX = -20;
    rightLegX = 10;
    capeStreamX = -40;
    capeDropY = 18;
    capeBillow = snap(Math.sin(t * 16) * 9);
    armAngle = e.aiState === 'windup' ? -1.85 : -1.0;
    armLiftY = -14;
  } else if (anim === 'hurt') {
    tiltRad = -0.18;
    torsoOffX = -6;
    bodyDropY = 4;
    capeStreamX = -18;
    armAngle = 0.65;
  } else if (anim === 'phase_transition') {
    bodyDropY = -8 + snap(Math.sin(t * 20) * 3);
    scaleX = 1.07;
    scaleY = 1.05;
    capeStreamX = -44;
    capeDropY = 20;
    capeBillow = snap(Math.sin(t * 22) * 11);
    armAngle = -1.72;
    armLiftY = -16;
  } else if (anim === 'death') {
    bodyDropY = 6;
    capeStreamX = -28;
    capeDropY = 18;
    armAngle = 1.1;
    armLiftY = 10;
  }

  ctx.scale(scaleX, scaleY);
  if (tiltRad !== 0) {
    ctx.translate(0, -e.h * 0.4);
    ctx.rotate(tiltRad);
    ctx.translate(0, e.h * 0.4);
  }

  const torsoW = 56;
  const torsoH = 48;
  const torsoY = snap(-e.h + 24 + bodyDropY);

  // Flowing Royal Crimson Cape with Gold Brocade Hem (multi-segment dynamic drape)
  pxBox(ctx, snap(capeStreamX * 0.55) + torsoOffX, torsoY + 2, 28, torsoH + 14, capeDark);
  pxRect(ctx, snap(capeStreamX * 0.55) + 4 + torsoOffX, torsoY + 4, 7, torsoH + 10, capeBright);
  pxBox(ctx, snap(capeStreamX) + torsoOffX, torsoY + 14 + snap(capeDropY * 0.35), 26, 32 + snap(capeDropY * 0.35), capeMid);
  pxRect(ctx, snap(capeStreamX - 7) + torsoOffX, torsoY + 30 + capeBillow, 18, 18, capeBright);
  pxRect(ctx, snap(capeStreamX - 3) + torsoOffX, torsoY + 44 + capeBillow, 14, 5, gold);

  // Articulated Royal Greaves & Golden Sabatons
  pxBox(ctx, leftLegX, leftLegY, 13, legH, obsidian);
  pxBox(ctx, rightLegX, rightLegY, 13, legH, darkSteel);
  pxRect(ctx, leftLegX + 2, leftLegY + 2, 9, 6, armorRoyal);
  pxRect(ctx, rightLegX + 2, rightLegY + 2, 9, 6, armorCrimson);
  pxRect(ctx, leftLegX - 1, -6, 15, 6, goldDeep);
  pxRect(ctx, rightLegX - 1, -6, 15, 6, gold);

  // Elaborate Red & Gold Royal Armor Chestpiece & Nasrid Sash
  pxBox(ctx, -torsoW * 0.5 + torsoOffX, torsoY, torsoW, torsoH, armorRoyal);
  pxRect(ctx, -torsoW * 0.5 + 3 + torsoOffX, torsoY + 2, torsoW - 6, 9, armorCrimson);
  // Gilded royal filigree breastplate + Alhambra Lion Crest medallion
  pxRect(ctx, -torsoW * 0.5 + 6 + torsoOffX, torsoY + 12, torsoW - 12, 4, goldDeep);
  pxRect(ctx, -torsoW * 0.5 + torsoOffX, torsoY + torsoH - 12, torsoW, 10, obsidian);
  pxRect(ctx, -torsoW * 0.5 + torsoOffX, torsoY + torsoH - 10, torsoW, 6, gold);
  pxRect(ctx, -9 + torsoOffX, torsoY + 14, 18, 16, goldDeep);
  pxRect(ctx, -6 + torsoOffX, torsoY + 16, 12, 12, gold);
  pxRect(ctx, -3 + torsoOffX, torsoY + 19, 6, 6, armorBright);

  // Towering Royal Gold-and-Ruby Shoulder Pauldrons
  pxBox(ctx, -torsoW * 0.5 - 9 + torsoOffX, torsoY - 5, 18, 17, goldDeep);
  pxRect(ctx, -torsoW * 0.5 - 7 + torsoOffX, torsoY - 3, 14, 5, goldLight);
  pxRect(ctx, -torsoW * 0.5 - 5 + torsoOffX, torsoY + 5, 10, 5, armorCrimson);
  pxBox(ctx, torsoW * 0.5 - 9 + torsoOffX, torsoY - 5, 18, 17, goldDeep);
  pxRect(ctx, torsoW * 0.5 - 7 + torsoOffX, torsoY - 3, 14, 5, goldLight);
  pxRect(ctx, torsoW * 0.5 - 5 + torsoOffX, torsoY + 5, 10, 5, armorCrimson);

  // Majestic Royal Helm & Three-Peaked Golden Crown
  const headS = 26;
  const headY = torsoY - headS + 2;
  pxBox(ctx, -headS * 0.5 + torsoOffX, headY, headS, headS, armorCrimson);
  pxRect(ctx, -headS * 0.5 + 2 + torsoOffX, headY + 11, headS - 4, 12, armorRoyal);
  // Crown base diadem
  pxBox(ctx, -headS * 0.5 - 4 + torsoOffX, headY - 6, headS + 8, 9, goldDeep);
  pxRect(ctx, -headS * 0.5 - 2 + torsoOffX, headY - 4, headS + 4, 5, gold);
  // Three-peaked golden crown spires (tall central spire + flanking regal peaks)
  pxRect(ctx, -headS * 0.5 - 4 + torsoOffX, headY - 19, 6, 14, gold);
  pxRect(ctx, -headS * 0.5 - 3 + torsoOffX, headY - 22, 4, 4, goldLight);
  pxRect(ctx, -4 + torsoOffX, headY - 26, 8, 21, gold);
  pxRect(ctx, -2 + torsoOffX, headY - 30, 4, 5, goldLight);
  pxRect(ctx, headS * 0.5 - 2 + torsoOffX, headY - 19, 6, 14, gold);
  pxRect(ctx, headS * 0.5 - 1 + torsoOffX, headY - 22, 4, 4, goldLight);
  // Crown crimson ruby centerpiece
  pxRect(ctx, -3 + torsoOffX, headY - 12, 6, 6, '#EF4444');
  pxRect(ctx, -1 + torsoOffX, headY - 11, 2, 2, '#FFE4E6');

  // Sovereign Glowing Visor Eyes
  if (isDead) {
    pxRect(ctx, 2 + torsoOffX, headY + 7, 8, 2, OUTLINE);
  } else {
    pxRect(ctx, 1 + torsoOffX, headY + 6, 9, 5, '#090D16');
    pxRect(ctx, 3 + torsoOffX, headY + 7, 5, 3, anim === 'hurt' ? '#FFFFFF' : goldLight);
  }

  // Off-hand Red Eclipse Orb when casting specials or transitioning phases
  if (!isDead && (anim === 'special' || anim === 'phase_transition')) {
    const pulse = Math.floor(world.elapsedSec * 18) % 2 === 0;
    pxBox(ctx, -torsoW * 0.5 - 12 + torsoOffX, torsoY - 8, 12, 10, armorCrimson);
    drawPixelCircle(ctx, -torsoW * 0.5 - 8 + torsoOffX, torsoY - 16, pulse ? 9 : 7, pulse ? gold : '#BE123C');
    pxRect(ctx, -torsoW * 0.5 - 10 + torsoOffX, torsoY - 18, 4, 4, '#FEF08A');
  }

  // Royal Weapon Arm & Ceremonial Nasrid Shamshir
  if (!isDead || deathProgress < 0.55) {
    ctx.save();
    const shoulderX = snap(torsoW * 0.28 + torsoOffX);
    const shoulderY = snap(torsoY + 12 + armLiftY);
    ctx.translate(shoulderX, shoulderY);
    ctx.rotate(armAngle);
    pxBox(ctx, -4, -5, 17, 11, armorRoyal);
    pxRect(ctx, 8, -4, 8, 9, gold);
    // Gilded Crescent Royal Shamshir
    pxBox(ctx, 15, -3, swordLen, 6, '#F8FAFC');
    pxRect(ctx, 15, -6, 6, 12, gold);
    pxRect(ctx, 20, -1, swordLen - 6, 2, armorCrimson);
    pxRect(ctx, 15 + swordLen - 8, -7, 8, 5, goldLight);
    ctx.restore();
  }

  // Sweeping Royal Crimson-Gold Slash Arcs during Basic & Heavy Strikes
  if (!isDead && e.aiState === 'attack' && (anim === 'attack_basic' || anim === 'attack_heavy')) {
    const isHeavy = anim === 'attack_heavy';
    const arcR = isHeavy ? 60 : 46;
    const steps = isHeavy ? 11 : 8;
    ctx.save();
    ctx.globalAlpha = 0.88;
    for (let s = 0; s < steps; s++) {
      const ang = (isHeavy ? -Math.PI * 0.74 : -Math.PI * 0.5) + s * 0.21;
      const sx = snap(16 + Math.cos(ang) * arcR);
      const sy = snap(torsoY + 18 + Math.sin(ang) * arcR);
      pxRect(ctx, sx, sy, isHeavy ? 10 : 8, isHeavy ? 10 : 8, isHeavy ? '#BE123C' : '#F43F5E');
      pxRect(ctx, sx + 2, sy + 2, 4, 4, '#FEF08A');
    }
    ctx.restore();
  }

  // Multi-Layer Imperial Barrier Visuals (renders nested shield rings by remaining layer count)
  const showActiveBarrier = !isDead && anim === 'defend';
  const showPassiveLayers = !isDead && e.shielded && e.shieldArmor > 0 && e.guardBrokenTimer <= 0;
  if (showActiveBarrier || showPassiveLayers) {
    const remLayers = Math.max(1, Math.ceil(Math.max(0.1, e.shieldArmor) / 3));
    const sx = showActiveBarrier ? snap(e.w * 0.36) : snap(e.w * 0.44);
    const shW = showActiveBarrier ? 15 : 10;
    const shH = showActiveBarrier ? torsoH + 18 : torsoH + 10;
    const sy = torsoY - (showActiveBarrier ? 8 : 2);
    pxBox(ctx, sx, sy, shW, shH, showActiveBarrier ? goldDeep : '#BE123C');
    pxRect(ctx, sx + 2, sy + 3, shW - 4, shH - 6, showActiveBarrier ? gold : '#FACC15');
    pxRect(ctx, sx + 4, sy + 8, Math.max(2, shW - 8), shH - 16, '#BE123C');

    // Orbiting multi-layer octagonal shield shimmer
    ctx.save();
    const flicker = Math.floor(world.elapsedSec * 14) % 2 === 0;
    for (let layer = 0; layer < remLayers; layer++) {
      const pad = 6 + layer * 8;
      ctx.globalAlpha = showActiveBarrier ? (flicker ? 0.52 : 0.34) : 0.24;
      const layerCol = layer === 0 ? '#FACC15' : layer === 1 ? '#FB7185' : '#FFFFFF';
      pxRect(ctx, snap(-e.w * 0.5) - pad, torsoY - pad, 4, torsoH + pad * 2, layerCol);
      pxRect(ctx, snap(e.w * 0.5) + pad - 4, torsoY - pad, 4, torsoH + pad * 2, layerCol);
      pxRect(ctx, snap(-e.w * 0.45), torsoY - pad - 4, snap(e.w * 0.9), 3, layerCol);
    }
    ctx.restore();
  } else if (
    !isDead &&
    e.guardBrokenTimer <= 0 &&
    e.shieldRegenTimer !== undefined &&
    e.shieldRegenTimer > 0 &&
    e.shieldRegenTimer <= 1.2
  ) {
    if (Math.floor(world.elapsedSec * 16) % 2 === 0) {
      pxRect(ctx, snap(-e.w * 0.58), torsoY - 8, 4, torsoH + 16, gold);
      pxRect(ctx, snap(e.w * 0.58) - 4, torsoY - 8, 4, torsoH + 16, '#BE123C');
    }
  }

  ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, world: WorldState, e: EnemyEntity) {
  ctx.save();
  const cx = snap(e.x + e.w * 0.5);
  const footY = snap(e.y + e.h);
  const isBoss = e.kind === 'boss';
  const isDead = e.aiState === 'death';
  const deathProgress = isDead
    ? Math.max(0, Math.min(1, 1 - e.deathTimer / Math.max(0.01, e.deathDuration)))
    : 0;

  // Altitude-Scaled Ground Shadow & Dive Trajectory Telegraphs (world coordinates, pre-flip)
  if (e.isFlyingBoss && e.bossId && isFlyingBossId(e.bossId)) {
    const prof = FLYING_BOSS_PROFILES[e.bossId];
    const groundY = getFloorYUnder(world, cx, footY);
    const altitude = Math.max(0, groundY - footY);
    const shadowRatio = Math.max(0.32, 1 - altitude / 280);
    const shadowW = snap(e.w * 1.18 * shadowRatio);
    const shadowH = altitude < 24 ? 8 : 6;
    const shadowX = snap(cx - shadowW * 0.5);
    const shadowY = snap(groundY - shadowH * 0.5);

    ctx.save();
    ctx.globalAlpha = isDead ? 0.16 : 0.48 * shadowRatio;
    pxRect(ctx, shadowX, shadowY, shadowW, shadowH, '#090D16');
    ctx.globalAlpha = isDead ? 0.1 : 0.28 * shadowRatio;
    pxRect(ctx, shadowX + 6, shadowY - 2, Math.max(8, shadowW - 12), 2, prof.auraColor);

    if (!isDead && (e.flightState === 'diving' || e.flightState === 'landing')) {
      ctx.globalAlpha = 0.72;
      pxRect(ctx, shadowX - 6, groundY - 4, shadowW + 12, 4, prof.wingSecondary);
    }

    // Clear Dive Trajectory Line & Ground Impact Target Brackets during dive windup
    const diveTx = e.diveTargetX;
    const isDiveWindup =
      !isDead &&
      e.aiState === 'windup' &&
      (e.bossId === 'commander_zayd' ? e.attackVariant === 4 : e.attackVariant === 1) &&
      diveTx !== undefined;
    if (isDiveWindup && diveTx !== undefined) {
      const targetX = snap(diveTx);
      const targetGroundY = snap(e.diveTargetY ?? getFloorYUnder(world, targetX, footY));
      const startX = cx;
      const startY = snap(e.y + e.h * 0.5);
      const flicker = Math.floor(world.elapsedSec * 20) % 2 === 0;
      const steps = 11;

      ctx.globalAlpha = 0.88;
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const px = snap(startX + (targetX - startX) * t);
        const py = snap(startY + (targetGroundY - startY) * t);
        pxRect(ctx, px - 3, py - 3, 6, 6, (i + (flicker ? 1 : 0)) % 2 === 0 ? '#EF4444' : '#FEF08A');
      }

      // Ground Impact Zone Warning Brackets
      const zoneW = 76;
      const zoneLeft = snap(targetX - zoneW * 0.5);
      ctx.globalAlpha = flicker ? 0.92 : 0.55;
      pxRect(ctx, zoneLeft, targetGroundY - 6, zoneW, 6, '#EF4444');
      pxRect(ctx, zoneLeft, targetGroundY - 18, 6, 16, '#FACC15');
      pxRect(ctx, zoneLeft + zoneW - 6, targetGroundY - 18, 6, 16, '#FACC15');
      pxRect(ctx, targetX - 4, targetGroundY - 14, 8, 8, '#FFFFFF');
    }
    ctx.restore();
  }

  ctx.translate(cx, footY);
  ctx.scale(e.facing, 1);

  if (e.bossId === 'commander_zayd' || e.bossId === 'sultan_nasr') {
    if (e.bossId === 'sultan_nasr') {
      drawSultanNasr(ctx, world, e, isDead, deathProgress);
    } else {
      drawCommanderZaid(ctx, world, e, isDead, deathProgress);
    }
    ctx.restore();

    if (isDead) return;
    if (e.aiState === 'windup') {
      ctx.save();
      ctx.fillStyle = OUTLINE;
      ctx.font = '700 20px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', cx + 2, snap(e.y - 12));
      ctx.fillStyle = e.bossId === 'sultan_nasr' ? '#FACC15' : '#EF4444';
      ctx.fillText('!', cx, snap(e.y - 14));
      ctx.restore();
    } else if (e.aiState === 'stunned') {
      ctx.save();
      ctx.fillStyle = '#FACC15';
      ctx.font = '700 11px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('VULNERABLE!', cx, snap(e.y - 12));
      ctx.restore();
    } else if ((e.defendTimer ?? 0) > 0) {
      ctx.save();
      ctx.fillStyle = '#FACC15';
      ctx.font = '700 10px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(e.bossId === 'sultan_nasr' ? 'IMPERIAL BARRIER' : 'AEGIS GUARD', cx, snap(e.y - 12));
      ctx.restore();
    }
    return;
  }

  if (isDead) {
    const fadeStart = isBoss ? 0.72 : 0.62;
    if (deathProgress > fadeStart) {
      ctx.globalAlpha = Math.max(0, 1 - (deathProgress - fadeStart) / (1 - fadeStart));
    }
    if (e.kind === 'flying') {
      ctx.translate(0, snap(-e.h * 0.5));
      ctx.rotate(deathProgress * Math.PI * 2.4);
      ctx.translate(0, snap(e.h * 0.5));
    } else {
      const collapseCurve = Math.min(1, deathProgress / 0.62);
      const tilt = -collapseCurve * (Math.PI * 0.48);
      ctx.translate(snap(-collapseCurve * 8), snap(collapseCurve * 3));
      ctx.rotate(tilt);
    }
  }

  const flash = e.hitFlashTimer > 0;

  // Phase 2, Phase 3 & Phase 4 Climax Pixel Boss Aura
  if (isBoss && e.phase >= 2 && !isDead) {
    const pulse = Math.floor(world.elapsedSec * (e.phase === 4 ? 22 : e.phase === 3 ? 16 : 10)) % 2 === 0;
    ctx.fillStyle =
      e.phase === 4
        ? pulse
          ? 'rgba(56, 189, 248, 0.7)'
          : 'rgba(250, 204, 21, 0.65)'
        : e.phase === 3
        ? pulse
          ? 'rgba(239, 68, 68, 0.55)'
          : 'rgba(250, 204, 21, 0.45)'
        : pulse
        ? 'rgba(245, 158, 11, 0.35)'
        : 'rgba(249, 115, 22, 0.28)';
    ctx.fillRect(snap(-e.w * 0.58), snap(-e.h - 6), snap(e.w * 1.16), 6);
    ctx.fillRect(snap(-e.w * 0.58), snap(-e.h), 6, snap(e.h));
    ctx.fillRect(snap(e.w * 0.58) - 6, snap(-e.h), 6, snap(e.h));
  }

  // Drop-In Vertical Arrival Streak
  if (e.aiState === 'dropin' && !isDead) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    pxRect(ctx, -snap(e.w * 0.3), -e.h - 76, 6, 72, '#FACC15');
    pxRect(ctx, 0, -e.h - 94, 4, 88, '#FFFFFF');
    pxRect(ctx, snap(e.w * 0.25), -e.h - 68, 6, 64, '#38BDF8');
    ctx.restore();
  }

  if (e.kind === 'flying') {
    // 16-bit Sky Raider Pixel Drone
    pxBox(ctx, -18, -e.h + 4, 36, 22, flash ? '#FFFFFF' : isDead ? '#1E293B' : '#334155');
    pxRect(ctx, -14, -e.h + 6, 28, 4, flash ? '#FFFFFF' : '#64748B');
    pxRect(ctx, 4, -e.h + 12, 8, 8, isDead ? '#475569' : '#EF4444');
    pxRect(ctx, 6, -e.h + 14, 4, 4, '#FEF08A');
    // Pixel Rotor Blades
    const rotorW = isDead ? 10 : Math.floor(world.elapsedSec * 24) % 2 === 0 ? 28 : 14;
    pxRect(ctx, -rotorW, -e.h - 2, rotorW * 2, 4, '#CBD5E1');
    pxRect(ctx, -4, -e.h, 8, 4, OUTLINE);
  } else {
    // Draw Animated Pixel Art Wings & Flight Aura behind humanoid torso for Flying Bosses
    if (!isDead && e.isFlyingBoss && e.bossId && isFlyingBossId(e.bossId)) {
      drawFlyingBossWingsAndAura(ctx, world, e, FLYING_BOSS_PROFILES[e.bossId]);
    }

    const subBodyCol =
      e.subBossVariant === 'enforcer'
        ? '#B45309'
        : e.subBossVariant === 'sentinel'
        ? '#6D28D9'
        : e.subBossVariant === 'harpooner'
        ? '#0E7490'
        : e.subBossVariant === 'fang'
        ? '#15803D'
        : e.subBossVariant === 'vanguard'
        ? '#991B1B'
        : e.subBossVariant === 'corsair'
        ? '#0369A1'
        : e.subBossVariant === 'colossus'
        ? '#A16207'
        : e.subBossVariant === 'frostguard'
        ? '#1D4ED8'
        : e.subBossVariant === 'mamluk'
        ? '#B45309'
        : e.subBossVariant === 'stalker'
        ? '#92400E'
        : e.subBossVariant === 'anubis'
        ? '#312E81'
        : e.subBossVariant === 'pharos'
        ? '#0E7490'
        : e.subBossVariant === 'granite_warden'
        ? '#B45309'
        : e.subBossVariant === 'ghassan'
        ? '#065F46'
        : e.subBossVariant === 'rampart_warden'
        ? '#B45309'
        : e.subBossVariant === 'cedar_ranger'
        ? '#15803D'
        : e.subBossVariant === 'siq_sentinel'
        ? '#9F1239'
        : e.subBossVariant === 'sanctum_vanguard'
        ? '#7F1D1D'
        : e.subBossVariant === 'archway_lancer'
        ? '#BE123C'
        : e.subBossVariant === 'gilded_corsair'
        ? '#0369A1'
        : e.subBossVariant === 'tagus_warden'
        ? '#C2410C'
        : e.subBossVariant === 'alhambra_guard'
        ? '#9F1239'
        : '#B45309';

    const bodyColor = flash
      ? '#FFFFFF'
      : e.kind === 'fast'
      ? '#7C3AED'
      : e.kind === 'heavy'
      ? '#475569'
      : e.kind === 'warden'
      ? '#1E3A8A'
      : e.kind === 'bomber'
      ? '#B91C1C'
      : e.kind === 'sniper'
      ? '#1E293B'
      : e.kind === 'ranged'
      ? '#0F766E'
      : e.kind === 'elite'
      ? '#991B1B'
      : e.kind === 'miniboss'
      ? subBodyCol
      : isBoss
      ? e.bossId === 'tas_golem'
        ? '#581C87'
        : e.bossId === 'amiral_tayfun'
        ? '#0E7490'
        : e.bossId === 'bozkurt_komutan'
        ? '#14532D'
        : e.bossId === 'general_demirci'
        ? '#7F1D1D'
        : e.bossId === 'kaptan_barbaros'
        ? '#0369A1'
        : e.bossId === 'kale_sahmar'
        ? '#92400E'
        : e.bossId === 'buzul_pasa'
        ? '#1D4ED8'
        : e.bossId === 'malik_al_qahira'
        ? '#9A3412'
        : e.bossId === 'sphinx_khafra'
        ? '#A16207'
        : e.bossId === 'priest_imhotep'
        ? '#701A75'
        : e.bossId === 'admiral_iskandar'
        ? '#0C4A6E'
        : e.bossId === 'guardian_taharqa'
        ? '#7C2D12'
        : e.bossId === 'emir_sayf'
        ? '#065F46'
        : e.bossId === 'guardian_quds'
        ? '#92400E'
        : e.bossId === 'admiral_hiram'
        ? '#0F766E'
        : e.bossId === 'malik_petra'
        ? '#881337'
        : e.bossId === 'al_mansur_cordoba'
        ? '#9F1239'
        : e.bossId === 'admiral_yazid'
        ? '#0369A1'
        : e.bossId === 'blacksmith_qasim'
        ? '#7C2D12'
        : '#9A3412'
      : '#374151';

    const bodyHi = flash ? '#FFFFFF' : shadeHex(bodyColor, 28);
    const moving = !isDead && Math.abs(e.vx) > 15;
    const stride = moving ? snap(Math.sin(e.animTime * 11) * (isBoss ? 8 : 6)) : 0;
    const bob = moving ? snap(Math.abs(Math.sin(e.animTime * 11)) * 2.5) : 0;

    const torsoOffsetX = !isDead && e.aiState === 'attack' ? 4 : !isDead && e.aiState === 'windup' ? -4 : 0;
    const torsoW = snap(e.w * 0.8);
    const torsoH = snap(e.h - 34);
    const torsoY = snap(-e.h + 18 - bob);

    // 16-bit Pixel Legs & Boots
    pxBox(ctx, -snap(e.w * 0.25) - stride, -18, 10, 18, '#0F172A');
    pxBox(ctx, snap(e.w * 0.08) + stride, -18, 10, 18, '#1E293B');
    pxRect(ctx, -snap(e.w * 0.25) - stride, -4, 12, 4, '#475569');
    pxRect(ctx, snap(e.w * 0.08) + stride, -4, 12, 4, '#64748B');

    // Armored Torso with 16-bit Rim Highlight & Belt
    pxBox(ctx, -torsoW * 0.5 + torsoOffsetX, torsoY, torsoW, torsoH, bodyColor);
    pxRect(ctx, -torsoW * 0.5 + torsoOffsetX, torsoY, torsoW - 4, 6, bodyHi);
    pxRect(ctx, -torsoW * 0.5 + torsoOffsetX, torsoY + torsoH - 8, torsoW, 6, '#F59E0B');

    // Boss & Sub-Boss Unique Shoulder Pauldrons & Core
    if (isBoss || e.isSubBoss) {
      const pauldronCol = isBoss
        ? e.bossId === 'priest_imhotep'
          ? '#EC4899'
          : e.bossId === 'admiral_iskandar'
          ? '#06B6D4'
          : e.bossId === 'guardian_taharqa'
          ? '#F97316'
          : e.bossId === 'emir_sayf'
          ? '#10B981'
          : e.bossId === 'admiral_hiram'
          ? '#22C55E'
          : e.bossId === 'malik_petra'
          ? '#2DD4BF'
          : e.bossId === 'al_mansur_cordoba'
          ? '#E11D48'
          : e.bossId === 'admiral_yazid'
          ? '#0EA5E9'
          : e.bossId === 'blacksmith_qasim'
          ? '#F97316'
          : '#F59E0B'
        : e.subBossVariant === 'sentinel'
        ? '#C084FC'
        : e.subBossVariant === 'fang' || e.subBossVariant === 'ghassan' || e.subBossVariant === 'cedar_ranger'
        ? '#4ADE80'
        : e.subBossVariant === 'vanguard' || e.subBossVariant === 'sanctum_vanguard' || e.subBossVariant === 'archway_lancer' || e.subBossVariant === 'alhambra_guard'
        ? '#EF4444'
        : e.subBossVariant === 'colossus' ||
          e.subBossVariant === 'mamluk' ||
          e.subBossVariant === 'stalker' ||
          e.subBossVariant === 'granite_warden' ||
          e.subBossVariant === 'rampart_warden' ||
          e.subBossVariant === 'gilded_corsair'
        ? '#FACC15'
        : e.subBossVariant === 'tagus_warden'
        ? '#FB923C'
        : e.subBossVariant === 'anubis'
        ? '#EC4899'
        : e.subBossVariant === 'siq_sentinel'
        ? '#FB7185'
        : '#38BDF8';
      pxBox(ctx, -torsoW * 0.5 - 6 + torsoOffsetX, torsoY - 2, 12, 12, pauldronCol);
      pxBox(ctx, torsoW * 0.5 - 6 + torsoOffsetX, torsoY - 2, 12, 12, pauldronCol);
      if (e.bossId === 'tas_golem' || e.subBossVariant === 'sentinel') {
        pxRect(ctx, -6 + torsoOffsetX, torsoY + 12, 12, 12, '#EC4899');
      } else if (e.bossId === 'buzul_pasa' || e.subBossVariant === 'frostguard') {
        pxRect(ctx, -6 + torsoOffsetX, torsoY + 12, 12, 12, '#7DD3FC');
      } else if (e.subBossVariant === 'fang' || e.bossId === 'emir_sayf' || e.bossId === 'admiral_hiram' || e.subBossVariant === 'cedar_ranger') {
        pxRect(ctx, -6 + torsoOffsetX, torsoY + 12, 12, 12, '#4ADE80');
      } else if (e.subBossVariant === 'vanguard' || e.bossId === 'al_mansur_cordoba' || e.subBossVariant === 'archway_lancer') {
        pxRect(ctx, -6 + torsoOffsetX, torsoY + 12, 12, 12, '#FACC15');
      } else if (
        e.subBossVariant === 'colossus' ||
        e.bossId === 'sphinx_khafra' ||
        e.bossId === 'guardian_taharqa' ||
        e.subBossVariant === 'granite_warden' ||
        e.bossId === 'guardian_quds' ||
        e.subBossVariant === 'rampart_warden' ||
        e.bossId === 'admiral_yazid' ||
        e.subBossVariant === 'gilded_corsair'
      ) {
        pxRect(ctx, -6 + torsoOffsetX, torsoY + 12, 12, 12, '#FEF08A');
      } else if (e.bossId === 'priest_imhotep' || e.subBossVariant === 'anubis') {
        pxRect(ctx, -6 + torsoOffsetX, torsoY + 12, 12, 12, '#FACC15');
      } else if (e.bossId === 'malik_petra' || e.subBossVariant === 'siq_sentinel') {
        pxRect(ctx, -6 + torsoOffsetX, torsoY + 12, 12, 12, '#2DD4BF');
      } else if (e.bossId === 'blacksmith_qasim' || e.subBossVariant === 'tagus_warden') {
        pxRect(ctx, -6 + torsoOffsetX, torsoY + 12, 12, 12, '#FB923C');
      } else if (e.subBossVariant === 'sanctum_vanguard' || e.subBossVariant === 'alhambra_guard') {
        pxRect(ctx, -6 + torsoOffsetX, torsoY + 12, 12, 12, '#FACC15');
      }
    }

    // Pixel Head
    const headColor = flash
      ? '#FFFFFF'
      : e.bossId === 'tas_golem' || e.subBossVariant === 'sentinel'
      ? '#A855F7'
      : e.bossId === 'kale_sahmar' || e.bossId === 'sphinx_khafra' || e.bossId === 'guardian_taharqa' || e.subBossVariant === 'colossus' || e.subBossVariant === 'granite_warden'
      ? '#CA8A04'
      : e.bossId === 'buzul_pasa' || e.subBossVariant === 'frostguard'
      ? '#BAE6FD'
      : e.subBossVariant === 'anubis'
      ? '#1E1B4B'
      : e.subBossVariant === 'siq_sentinel' || e.subBossVariant === 'sanctum_vanguard' || e.subBossVariant === 'alhambra_guard' || e.bossId === 'al_mansur_cordoba'
      ? '#BE123C'
      : '#D9A077';
    const headS = isBoss ? 24 : 18;
    const headY = torsoY - headS + 2;
    pxBox(ctx, -headS * 0.5 + torsoOffsetX, headY, headS, headS, headColor);

    // Eyes
    if (isDead) {
      pxRect(ctx, 2 + torsoOffsetX, headY + 6, 6, 2, OUTLINE);
    } else {
      const eyeGlow =
        e.subBossVariant === 'anubis' || e.subBossVariant === 'sanctum_vanguard' || e.subBossVariant === 'alhambra_guard'
          ? '#FACC15'
          : e.bossId === 'malik_petra' || e.subBossVariant === 'siq_sentinel'
          ? '#2DD4BF'
          : e.bossId === 'admiral_hiram' || e.subBossVariant === 'cedar_ranger'
          ? '#86EFAC'
          : '#FFFFFF';
      pxRect(ctx, 2 + torsoOffsetX, headY + 6, 4, 4, eyeGlow);
      pxRect(ctx, 4 + torsoOffsetX, headY + 6, 2, 4, OUTLINE);
    }

    // Distinct 16-bit Headgear / Crown / Nemes / Helmet
    if (isBoss) {
      const helmCol =
        e.bossId === 'buzul_pasa'
          ? '#38BDF8'
          : e.bossId === 'korsan_demir' || e.bossId === 'kaptan_barbaros' || e.bossId === 'admiral_iskandar' || e.bossId === 'admiral_yazid'
          ? '#1E293B'
          : e.bossId === 'priest_imhotep'
          ? '#EC4899'
          : e.bossId === 'guardian_taharqa' || e.bossId === 'blacksmith_qasim'
          ? '#EA580C'
          : e.bossId === 'emir_sayf' || e.bossId === 'admiral_hiram'
          ? '#10B981'
          : e.bossId === 'malik_petra' || e.bossId === 'al_mansur_cordoba'
          ? '#E11D48'
          : '#F59E0B';
      pxBox(ctx, -headS * 0.5 - 4 + torsoOffsetX, headY - 4, headS + 8, 8, helmCol);
      pxRect(ctx, -6 + torsoOffsetX, headY - 10, 12, 6, e.bossId === 'malik_petra' ? '#2DD4BF' : '#FACC15');
      // Nemes headdress side flaps for Giza/Luxor/Aswan bosses or Climax horns for Petra
      if (e.bossId === 'sphinx_khafra' || e.bossId === 'priest_imhotep' || e.bossId === 'guardian_taharqa') {
        pxRect(ctx, -headS * 0.5 - 6 + torsoOffsetX, headY + 2, 6, 16, '#FACC15');
        pxRect(ctx, headS * 0.5 + torsoOffsetX, headY + 2, 6, 16, '#FACC15');
      } else if (e.bossId === 'malik_petra') {
        pxRect(ctx, -headS * 0.5 - 4 + torsoOffsetX, headY - 14, 4, 12, '#FACC15');
        pxRect(ctx, headS * 0.5 + torsoOffsetX, headY - 14, 4, 12, '#FACC15');
      }
    } else if (e.isSubBoss) {
      const subHelmCol =
        e.subBossVariant === 'sentinel'
          ? '#A855F7'
          : e.subBossVariant === 'harpooner' || e.subBossVariant === 'corsair' || e.subBossVariant === 'pharos' || e.subBossVariant === 'gilded_corsair'
          ? '#0F172A'
          : e.subBossVariant === 'fang' || e.subBossVariant === 'ghassan' || e.subBossVariant === 'cedar_ranger'
          ? '#166534'
          : e.subBossVariant === 'vanguard' || e.subBossVariant === 'archway_lancer'
          ? '#E11D48'
          : e.subBossVariant === 'frostguard'
          ? '#38BDF8'
          : e.subBossVariant === 'anubis'
          ? '#F59E0B'
          : e.subBossVariant === 'siq_sentinel'
          ? '#FB7185'
          : e.subBossVariant === 'tagus_warden'
          ? '#EA580C'
          : e.subBossVariant === 'sanctum_vanguard' || e.subBossVariant === 'alhambra_guard'
          ? '#DC2626'
          : '#D97706';
      pxBox(ctx, -headS * 0.5 - 2 + torsoOffsetX, headY - 4, headS + 4, 6, subHelmCol);
      if (
        e.subBossVariant === 'enforcer' ||
        e.subBossVariant === 'colossus' ||
        e.subBossVariant === 'mamluk' ||
        e.subBossVariant === 'granite_warden' ||
        e.subBossVariant === 'rampart_warden' ||
        e.subBossVariant === 'sanctum_vanguard' ||
        e.subBossVariant === 'tagus_warden' ||
        e.subBossVariant === 'alhambra_guard'
      ) {
        pxRect(ctx, -headS * 0.5 - 4 + torsoOffsetX, headY - 10, 4, 8, '#FACC15');
        pxRect(ctx, headS * 0.5 + torsoOffsetX, headY - 10, 4, 8, '#FACC15');
      } else if (e.subBossVariant === 'anubis') {
        // Tall Jackal Ears
        pxRect(ctx, -headS * 0.5 + torsoOffsetX, headY - 14, 4, 10, '#1E1B4B');
        pxRect(ctx, headS * 0.5 - 4 + torsoOffsetX, headY - 14, 4, 10, '#1E1B4B');
      } else if (
        e.subBossVariant === 'sentinel' ||
        e.subBossVariant === 'frostguard' ||
        e.subBossVariant === 'siq_sentinel'
      ) {
        pxRect(
          ctx,
          -4 + torsoOffsetX,
          headY - 10,
          8,
          6,
          e.subBossVariant === 'frostguard'
            ? '#E0F2FE'
            : e.subBossVariant === 'siq_sentinel'
            ? '#2DD4BF'
            : '#F472B6'
        );
      } else if (e.subBossVariant === 'harpooner' || e.subBossVariant === 'corsair' || e.subBossVariant === 'pharos' || e.subBossVariant === 'gilded_corsair') {
        pxRect(ctx, -headS * 0.5 - 6 + torsoOffsetX, headY - 2, headS + 12, 4, '#334155');
        pxRect(ctx, -4 + torsoOffsetX, headY - 8, 8, 4, e.subBossVariant === 'gilded_corsair' ? '#FACC15' : '#38BDF8');
      } else if (
        e.subBossVariant === 'fang' ||
        e.subBossVariant === 'vanguard' ||
        e.subBossVariant === 'stalker' ||
        e.subBossVariant === 'ghassan' ||
        e.subBossVariant === 'cedar_ranger' ||
        e.subBossVariant === 'archway_lancer'
      ) {
        pxRect(
          ctx,
          -8 + torsoOffsetX,
          headY - 10,
          10,
          6,
          e.subBossVariant === 'fang' || e.subBossVariant === 'ghassan' || e.subBossVariant === 'cedar_ranger'
            ? '#4ADE80'
            : '#FACC15'
        );
      }
    } else {
      const helmCol =
        e.kind === 'fast'
          ? '#A855F7'
          : e.kind === 'warden'
          ? '#38BDF8'
          : e.kind === 'bomber'
          ? '#F59E0B'
          : e.kind === 'sniper'
          ? '#0F766E'
          : '#DC2626';
      pxBox(ctx, -headS * 0.5 + torsoOffsetX, headY - 2, headS, 6, helmCol);
      if (e.kind === 'sniper') {
        pxRect(ctx, 4 + torsoOffsetX, headY + 4, 6, 4, '#FACC15');
      } else if (e.kind === 'bomber') {
        pxBox(ctx, -torsoW * 0.5 - 6 + torsoOffsetX, torsoY + 4, 8, 16, '#F59E0B');
      } else if (e.kind === 'warden') {
        pxBox(ctx, -torsoW * 0.5 - 4 + torsoOffsetX, torsoY - 2, 10, 10, '#38BDF8');
        pxBox(ctx, torsoW * 0.5 - 6 + torsoOffsetX, torsoY - 2, 10, 10, '#38BDF8');
      }
    }

    // Articulated Pixel Arm, Gauntlet & Distinct Archetype Weapons
    if (!isDead) {
      const armX = e.aiState === 'attack' ? snap(torsoW * 0.45) : e.aiState === 'windup' ? -4 : snap(torsoW * 0.25);
      const armY = e.aiState === 'windup' ? torsoY - 4 : torsoY + 10;
      pxBox(ctx, armX + torsoOffsetX, armY, 14, 10, bodyColor);
      pxRect(ctx, armX + 10 + torsoOffsetX, armY + 2, 6, 6, headColor);
      if (e.kind === 'sniper') {
        pxBox(ctx, armX + 8 + torsoOffsetX, armY + 2, 22, 4, '#334155');
        pxRect(ctx, armX + 14 + torsoOffsetX, armY - 2, 8, 4, '#FACC15');
      } else if (e.kind === 'ranged') {
        // Recurve pixel bow
        pxRect(ctx, armX + 12 + torsoOffsetX, armY - 10, 4, 24, '#B45309');
        pxRect(ctx, armX + 16 + torsoOffsetX, armY - 8, 2, 20, '#E2E8F0');
      } else if (e.kind === 'melee' || e.kind === 'elite' || isBoss || e.isSubBoss) {
        // Curved Scimitar or Heavy Greatsword
        const swordLen = isBoss ? 26 : e.isSubBoss || e.kind === 'elite' ? 20 : 14;
        const swordY = e.aiState === 'windup' ? armY - 14 : armY + 2;
        const swordCol = isBoss ? '#FACC15' : e.kind === 'elite' ? '#FCA5A5' : '#E2E8F0';
        pxBox(ctx, armX + 12 + torsoOffsetX, swordY, swordLen, 4, swordCol);
        pxRect(ctx, armX + 10 + torsoOffsetX, swordY - 2, 4, 8, '#F59E0B');
      } else if (e.kind === 'fast') {
        // Twin assassin dagger + fluttering bandana tail
        pxBox(ctx, armX + 12 + torsoOffsetX, armY + 2, 12, 3, '#C084FC');
        pxRect(ctx, -headS * 0.5 - 10 + torsoOffsetX, headY, 10, 4, '#A855F7');
      } else if (e.kind === 'heavy' || e.kind === 'warden') {
        // Flanged war mace / shock halberd
        pxBox(ctx, armX + 12 + torsoOffsetX, armY - 10, 4, 22, '#64748B');
        pxBox(ctx, armX + 9 + torsoOffsetX, armY - 16, 10, 8, e.kind === 'warden' ? '#38BDF8' : '#94A3B8');
      } else if (e.kind === 'bomber') {
        // Sputtering spark fuse on backpack
        const fuseSpark = Math.floor(world.elapsedSec * 20) % 2 === 0;
        pxRect(ctx, -torsoW * 0.5 - 4 + torsoOffsetX, torsoY - 2, 4, 6, fuseSpark ? '#FEF08A' : '#EF4444');
      }
    }

    // Pixel Tower Shield Indicator (scales with remaining Shield Armor pips)
    if (e.shielded && e.shieldArmor > 0 && e.guardBrokenTimer <= 0 && !isDead) {
      const shieldCol =
        e.bossId === 'emir_sayf'
          ? '#10B981'
          : e.bossId === 'admiral_hiram'
          ? '#22C55E'
          : e.bossId === 'guardian_quds' || e.bossId === 'guardian_taharqa'
          ? '#FACC15'
          : e.bossId === 'malik_petra'
          ? e.phase >= 4
            ? '#2DD4BF'
            : '#FB7185'
          : e.bossId === 'al_mansur_cordoba'
          ? '#E11D48'
          : e.bossId === 'admiral_yazid'
          ? '#0EA5E9'
          : e.bossId === 'blacksmith_qasim'
          ? '#F97316'
          : e.kind === 'warden'
          ? '#38BDF8'
          : '#F59E0B';
      const shieldCore =
        e.bossId === 'emir_sayf'
          ? '#A7F3D0'
          : e.bossId === 'admiral_hiram'
          ? '#DCFCE7'
          : e.bossId === 'guardian_quds' || e.bossId === 'guardian_taharqa' || e.bossId === 'admiral_yazid'
          ? '#FEF9C3'
          : e.bossId === 'malik_petra'
          ? '#E0F2FE'
          : e.bossId === 'al_mansur_cordoba'
          ? '#FFE4E6'
          : e.bossId === 'blacksmith_qasim'
          ? '#FFEDD5'
          : e.kind === 'warden'
          ? '#E0F2FE'
          : '#FEF08A';
      pxBox(ctx, snap(e.w * 0.36), torsoY - 2, 10, torsoH + 8, shieldCol);
      pxRect(ctx, snap(e.w * 0.36) + 2, torsoY + 2, 4, torsoH, shieldCore);
    } else if (
      (e.bossId === 'emir_sayf' ||
        e.bossId === 'guardian_quds' ||
        e.bossId === 'admiral_hiram' ||
        e.bossId === 'malik_petra' ||
        e.bossId === 'al_mansur_cordoba' ||
        e.bossId === 'admiral_yazid' ||
        e.bossId === 'blacksmith_qasim') &&
      !isDead &&
      e.guardBrokenTimer <= 0 &&
      e.shieldRegenTimer !== undefined &&
      e.shieldRegenTimer > 0 &&
      e.shieldRegenTimer <= 1.2
    ) {
      const blink = Math.floor(world.elapsedSec * 16) % 2 === 0;
      if (blink) {
        const reCol =
          e.bossId === 'emir_sayf'
            ? '#10B981'
            : e.bossId === 'admiral_hiram'
            ? '#22C55E'
            : e.bossId === 'guardian_quds'
            ? '#FACC15'
            : e.bossId === 'al_mansur_cordoba'
            ? '#E11D48'
            : e.bossId === 'admiral_yazid'
            ? '#0EA5E9'
            : e.bossId === 'blacksmith_qasim'
            ? '#F97316'
            : '#2DD4BF';
        pxRect(ctx, snap(-e.w * 0.56), torsoY - 8, 4, torsoH + 14, reCol);
        pxRect(ctx, snap(e.w * 0.56) - 4, torsoY - 8, 4, torsoH + 14, reCol);
      }
    }

    // Ranged & Sniper Pixel Aim Laser Dots
    if ((e.kind === 'ranged' || e.kind === 'sniper') && e.aiState === 'windup') {
      ctx.fillStyle = e.kind === 'sniper' ? 'rgba(250, 204, 21, 0.9)' : 'rgba(239, 68, 68, 0.85)';
      for (let lx = 18; lx < (e.kind === 'sniper' ? 520 : 360); lx += 14) {
        ctx.fillRect(lx, torsoY + 12, 8, 2);
      }
    }
  }

  ctx.restore();

  if (isDead) return;

  // Pixel Telegraph Warning '!', Detection Alert '?'/'!' & Stunned Badge
  if (e.aiState === 'windup') {
    ctx.save();
    ctx.fillStyle = OUTLINE;
    ctx.font = '700 20px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('!', cx + 2, snap(e.y - 10));
    ctx.fillStyle = '#EF4444';
    ctx.fillText('!', cx, snap(e.y - 12));
    ctx.restore();
  } else if (e.aiState === 'stunned') {
    ctx.save();
    ctx.fillStyle = '#FACC15';
    ctx.font = '700 11px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('STUNNED', cx, snap(e.y - 10));
    ctx.restore();
  } else if (e.alertTimer && e.alertTimer > 0) {
    ctx.save();
    ctx.fillStyle = OUTLINE;
    ctx.font = '700 16px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('!', cx + 2, snap(e.y - 14));
    ctx.fillStyle = '#FACC15';
    ctx.fillText('!', cx, snap(e.y - 16));
    ctx.restore();
  }

  if (e.kind !== 'boss' && !e.isSubBoss && (e.hp < e.maxHp || (e.shielded && e.shieldArmor > 0))) {
    const bw = snap(e.w + 8);
    const bx = snap(cx - bw * 0.5);
    const by = snap(e.y - 10);
    pxBox(ctx, bx, by, bw, 6, '#0F172A');
    const fillW = snap(bw * Math.max(0, e.hp / e.maxHp));
    if (fillW > 0) {
      pxRect(ctx, bx, by, fillW, 6, e.kind === 'miniboss' ? '#F59E0B' : '#EF4444');
    }
    if (e.shielded && e.maxShieldArmor > 0 && e.shieldArmor > 0 && e.guardBrokenTimer <= 0) {
      const shW = snap(bw * Math.max(0, e.shieldArmor / e.maxShieldArmor));
      pxRect(ctx, bx, by - 4, shW, 3, '#38BDF8');
    }
  }
}

function drawWeather(ctx: CanvasRenderingContext2D, world: WorldState, w: number, h: number) {
  const type = world.chapter.theme.weather;
  ctx.save();

  if (type === 'searchlights') {
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = '#EF4444';
    for (let i = 0; i < 2; i++) {
      const swing = snap(Math.sin(world.elapsedSec * 0.9 + i * 2) * 260);
      ctx.beginPath();
      ctx.moveTo(w * (0.25 + i * 0.5), h);
      ctx.lineTo(w * (0.25 + i * 0.5) + swing - 110, 0);
      ctx.lineTo(w * (0.25 + i * 0.5) + swing + 110, 0);
      ctx.closePath();
      ctx.fill();
    }
  }

  for (const drop of world.weather) {
    ctx.globalAlpha = drop.alpha;
    const dx = snap(drop.x);
    const dy = snap(drop.y);
    if (type === 'rain') {
      ctx.fillStyle = '#93C5FD';
      const steps = 3;
      const segLen = Math.max(4, snap(drop.len / steps));
      for (let s = 0; s < steps; s++) {
        ctx.fillRect(dx - s * 2, dy + s * segLen, 2, segLen);
      }
    } else if (type === 'embers') {
      ctx.fillStyle = '#FB923C';
      const s = Math.max(2, snap(drop.len));
      ctx.fillRect(dx, dy, s, s);
    } else if (type === 'sea_spray') {
      ctx.fillStyle = '#BAE6FD';
      const s = Math.max(2, snap(drop.len * 0.8));
      ctx.fillRect(dx, dy, s, s);
    } else if (type === 'snow') {
      ctx.fillStyle = '#F8FAFC';
      const s = Math.max(2, snap(drop.len * 1.2));
      ctx.fillRect(dx, dy, s, s);
    }
  }
  ctx.restore();
}

function drawEnergySeals(ctx: CanvasRenderingContext2D, world: WorldState) {
  if (world.mode !== 'story' && world.mode !== 'time_attack') return;

  const { beamCol, coreCol } = getCitySealColors(world.chapter.id);
  const topY = 86;
  const botY = 536;
  const sealH = botY - topY;

  // 1. Render active threshold & locked perimeter energy seals
  if (!world.subBossDefeated && (world.pendingSubBoss || world.activeSubBossId)) {
    const sealsToDraw: { x: number; badge: string }[] = [];

    if (!world.subBossSpawned && world.subBossArenaX < world.width) {
      sealsToDraw.push({ x: world.subBossArenaX, badge: 'WARD' });
    }
    if (world.subBossLockedArena && world.arenaMinX > 0) {
      sealsToDraw.push({ x: world.arenaMinX, badge: 'SEALED' });
    }
    if (world.subBossExitSealX < world.width) {
      sealsToDraw.push({ x: world.subBossExitSealX, badge: 'SEALED' });
    }

    const pulse = Math.floor(world.elapsedSec * 12) % 2 === 0;
    const runeScroll = Math.floor(world.elapsedSec * 48) % 32;

    for (const seal of sealsToDraw) {
      const sx = seal.x;
      if (sx < world.cameraX - 80 || sx > world.cameraX + 1360) continue;

      ctx.save();
      ctx.globalAlpha = pulse ? 0.3 : 0.2;
      pxRect(ctx, sx - 12, topY, 24, sealH, beamCol);

      ctx.globalAlpha = 0.88;
      pxRect(ctx, sx - 5, topY, 10, sealH, beamCol);
      pxRect(ctx, sx - 2, topY, 4, sealH, coreCol);

      for (let ry = topY + 20 + runeScroll; ry < botY - 24; ry += 32) {
        pxRect(ctx, sx - 10, ry, 4, 4, coreCol);
        pxRect(ctx, sx + 6, ry, 4, 4, coreCol);
        pxRect(ctx, sx - 6, ry + 6, 12, 4, beamCol);
      }

      ctx.globalAlpha = 1;
      pxBox(ctx, sx - 16, topY - 12, 32, 16, '#1E293B');
      pxRect(ctx, sx - 12, topY - 8, 24, 4, beamCol);
      pxBox(ctx, sx - 18, botY - 8, 36, 14, '#0F172A');
      pxRect(ctx, sx - 14, botY - 6, 28, 4, beamCol);

      const badgeY = topY + 34;
      pxBox(ctx, sx - 32, badgeY, 64, 18, '#090D16');
      pxRect(ctx, sx - 30, badgeY + 2, 60, 2, beamCol);
      ctx.fillStyle = coreCol;
      ctx.font = '700 10px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(seal.badge, snap(sx), snap(badgeY + 13));
      ctx.restore();
    }
  }

  // 2. Render shattering fragment animations for any broken seals (entrance or exit)
  for (const fx of world.sealBreakEffects) {
    if (fx.x < world.cameraX - 140 || fx.x > world.cameraX + 1420) continue;
    const t = 1 - Math.max(0, fx.timer) / Math.max(0.01, fx.maxTimer);
    const alpha = Math.max(0, 1 - t);
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 12; i++) {
      const yPos = topY + (i / 12) * sealH;
      const spread = snap((i % 2 === 0 ? 1 : -1) * (10 + t * 76));
      const drop = snap(t * t * 38);
      pxBox(ctx, fx.x - 6 + spread, yPos + drop, 10, 10, i % 2 === 0 ? fx.beamCol : fx.coreCol);
    }
    ctx.fillStyle = fx.coreCol;
    ctx.font = '700 12px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(fx.label, snap(fx.x), snap(topY + 42 - t * 28));
    ctx.restore();
  }
}

function drawEnvZones(ctx: CanvasRenderingContext2D, world: WorldState) {
  for (let i = 0; i < world.envZones.length; i++) {
    const z = world.envZones[i];
    if (z.x + z.w < world.cameraX - 80 || z.x > world.cameraX + 1360) continue;

    ctx.save();
    if (z.type === 'updraft') {
      // Base stone vent grate
      const grateY = z.y + z.h - 10;
      pxBox(ctx, z.x + 6, grateY, z.w - 12, 10, '#1E293B');
      pxRect(ctx, z.x + 12, grateY + 2, z.w - 24, 4, '#38BDF8');

      // Subtle vertical air column
      ctx.globalAlpha = 0.14;
      pxRect(ctx, z.x + 8, z.y, z.w - 16, z.h - 10, '#7DD3FC');

      // Rising pixel chevrons
      ctx.globalAlpha = 0.75;
      const scroll = (world.elapsedSec * 95) % 44;
      for (let cy = z.y + z.h - 24 - scroll; cy > z.y + 12; cy -= 44) {
        const cx = snap(z.x + z.w * 0.5);
        pxRect(ctx, cx - 10, cy + 4, 6, 4, '#BAE6FD');
        pxRect(ctx, cx - 4, cy, 8, 4, '#F0F9FF');
        pxRect(ctx, cx + 4, cy + 4, 6, 4, '#BAE6FD');
      }
    } else if (z.type === 'ice') {
      // Frosted glacial floor sheen
      ctx.globalAlpha = 0.85;
      pxRect(ctx, z.x, z.y, z.w, 6, '#7DD3FC');
      pxRect(ctx, z.x, z.y + 6, z.w, 4, '#0284C7');
      for (let ix = z.x + 14; ix < z.x + z.w - 18; ix += 36) {
        pxRect(ctx, ix, z.y - 4, 6, 4, '#E0F2FE');
        pxRect(ctx, ix + 16, z.y + 2, 10, 2, '#FFFFFF');
      }
    } else if (z.type === 'wind_gust') {
      const dir = (z.force ?? 160) >= 0 ? 1 : -1;
      ctx.globalAlpha = 0.45;
      const offset = ((world.elapsedSec * 160 * dir) % 90 + 90) % 90;
      for (let ry = z.y + 18; ry < z.y + z.h - 16; ry += 32) {
        for (let rx = z.x + offset; rx < z.x + z.w - 24; rx += 90) {
          pxRect(ctx, rx, ry, 24, 2, '#E2E8F0');
          pxRect(ctx, dir > 0 ? rx + 18 : rx, ry - 2, 6, 6, '#BAE6FD');
        }
      }
    } else if (z.type === 'quicksand') {
      // Rippling Desert Quicksand Trap
      ctx.globalAlpha = 0.88;
      pxRect(ctx, z.x, z.y, z.w, 6, '#F59E0B');
      pxRect(ctx, z.x, z.y + 6, z.w, 6, '#B45309');
      const shift = snap(((world.elapsedSec * 28) % 24 + 24) % 24);
      for (let qx = z.x + shift; qx < z.x + z.w - 14; qx += 24) {
        pxRect(ctx, qx, z.y - 2, 10, 4, '#FDE047');
        pxRect(ctx, qx + 6, z.y + 4, 8, 2, '#78350F');
      }
    } else if (z.type === 'lightning_zone') {
      const nextStrike = world.envLightningTimers[i] ?? 2;
      const charging = nextStrike < 0.75;
      const isSolar = world.chapter.id === 'luxor';
      pxBox(ctx, z.x + 12, z.y, z.w - 24, 10, isSolar ? '#78350F' : '#1E293B');
      pxRect(ctx, z.x + 16, z.y + 2, z.w - 32, 4, charging ? '#FACC15' : isSolar ? '#F59E0B' : '#38BDF8');
      ctx.globalAlpha = charging ? 0.28 : 0.08;
      pxRect(ctx, z.x + 14, z.y + 10, z.w - 28, z.h - 10, charging ? '#FACC15' : isSolar ? '#B45309' : '#64748B');
    } else if (z.type === 'vent') {
      const nextBurst = world.envLightningTimers[i] ?? 2;
      const charging = nextBurst < 0.75;
      const isCold = world.chapter.id === 'erzurum';
      const baseY = z.y + z.h - 10;
      pxBox(ctx, z.x + 4, baseY, z.w - 8, 10, '#1E293B');
      pxRect(
        ctx,
        z.x + 10,
        baseY + 2,
        z.w - 20,
        4,
        charging ? '#FACC15' : isCold ? '#7DD3FC' : '#F97316'
      );
      if (charging) {
        ctx.globalAlpha = 0.26;
        pxRect(ctx, z.x + 10, z.y + 12, z.w - 20, z.h - 22, isCold ? '#7DD3FC' : '#F59E0B');
      }
    }
    ctx.restore();
  }
}

function drawShrines(ctx: CanvasRenderingContext2D, world: WorldState) {
  const p = world.player;
  for (const s of world.shrines) {
    if (s.x < world.cameraX - 80 || s.x > world.cameraX + 1360) continue;
    const bx = snap(s.x - 18);
    const by = snap(s.y - 52);

    // Carved Anatolian Stone Pillar Altar
    pxBox(ctx, bx - 4, s.y - 10, 44, 10, '#334155');
    pxBox(ctx, bx + 4, by + 16, 28, 28, '#475569');
    pxBox(ctx, bx, by + 10, 36, 8, '#64748B');
    pxRect(ctx, bx + 10, by + 20, 16, 16, s.used ? '#1E293B' : '#0F766E');

    // Floating Relic Flame
    if (!s.used) {
      const bob = snap(Math.sin(world.elapsedSec * 4.5 + s.id) * 4);
      pxBox(ctx, s.x - 7, by - 12 + bob, 14, 14, '#10B981');
      pxRect(ctx, s.x - 4, by - 9 + bob, 8, 8, '#FACC15');
      pxRect(ctx, s.x - 2, by - 7 + bob, 4, 4, '#FFFFFF');
    } else {
      pxRect(ctx, s.x - 4, by + 2, 8, 4, '#475569');
    }

    // In-world prompt when Aras is nearby
    const near = !s.used && Math.abs(p.x + p.w * 0.5 - s.x) < 76 && Math.abs(p.y + p.h - s.y) < 76;
    if (near) {
      const label = world.coinsRun >= s.cost ? `[E] OFFER ${s.cost} AKCE` : `NEED ${s.cost} AKCE`;
      const col = world.coinsRun >= s.cost ? '#FACC15' : '#94A3B8';
      pxBox(ctx, s.x - 66, by - 42, 132, 20, '#090D16');
      pxRect(ctx, s.x - 64, by - 40, 128, 2, col);
      ctx.save();
      ctx.fillStyle = col;
      ctx.font = '700 10px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, snap(s.x), snap(by - 28));
      ctx.restore();
    }
  }
}


