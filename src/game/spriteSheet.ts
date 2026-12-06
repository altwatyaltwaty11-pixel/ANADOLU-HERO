import { CostumeDef } from './types';

export type PlayerAnimRow =
  | 'idle'
  | 'run'
  | 'jump'
  | 'fall'
  | 'slide'
  | 'dodge'
  | 'climb'
  | 'attack'
  | 'hurt'
  | 'death'
  | 'wallslide'
  | 'victory';

export interface PlayerSpriteSheet {
  canvas: HTMLCanvasElement;
  flashCanvas: HTMLCanvasElement;
  cellW: number;
  cellH: number;
  scale: number;
  rows: Record<PlayerAnimRow, { row: number; frames: number }>;
}

// Logical pixel size per sprite cell (upscaled 2x cleanly -> 120x104 world units)
const PX_SCALE = 2;
const PX_W = 60;
const PX_H = 52;
const CELL_W = PX_W * PX_SCALE; // 120
const CELL_H = PX_H * PX_SCALE; // 104
const MAX_COLS = 6;

const ROW_META: Record<PlayerAnimRow, { row: number; frames: number }> = {
  idle: { row: 0, frames: 4 },
  run: { row: 1, frames: 6 },
  jump: { row: 2, frames: 2 },
  fall: { row: 3, frames: 2 },
  slide: { row: 4, frames: 3 },
  dodge: { row: 5, frames: 4 },
  climb: { row: 6, frames: 4 },
  attack: { row: 7, frames: 6 },
  hurt: { row: 8, frames: 2 },
  death: { row: 9, frames: 6 },
  wallslide: { row: 10, frames: 2 },
  victory: { row: 11, frames: 2 },
};

const sheetCache = new Map<string, PlayerSpriteSheet>();

export function getOrCreatePlayerSpriteSheet(costume: CostumeDef): PlayerSpriteSheet {
  const key = `px20:${costume.id}:${costume.tunicColor}:${costume.sashColor}:${costume.trimColor}`;
  const cached = sheetCache.get(key);
  if (cached) return cached;

  const rowCount = Object.keys(ROW_META).length;
  const canvas = document.createElement('canvas');
  canvas.width = MAX_COLS * CELL_W;
  canvas.height = rowCount * CELL_H;

  // Scratch 60x52 low-res pixel canvas for crisp nearest-neighbor pixel art
  const scratch = document.createElement('canvas');
  scratch.width = PX_W;
  scratch.height = PX_H;
  const sctx = scratch.getContext('2d', { willReadFrequently: true });

  const ctx = canvas.getContext('2d');
  if (ctx && sctx) {
    ctx.imageSmoothingEnabled = false;
    sctx.imageSmoothingEnabled = false;

    (Object.keys(ROW_META) as PlayerAnimRow[]).forEach((anim) => {
      const meta = ROW_META[anim];
      for (let f = 0; f < meta.frames; f++) {
        sctx.clearRect(0, 0, PX_W, PX_H);
        drawSpriteCell(sctx, costume, anim, f, meta.frames);
        applyPixelQuantizeAndOutline(sctx, PX_W, PX_H);

        ctx.drawImage(
          scratch,
          0,
          0,
          PX_W,
          PX_H,
          f * CELL_W,
          meta.row * CELL_H,
          CELL_W,
          CELL_H
        );
      }
    });
  }

  // Generate white hit-flash silhouette sheet once per costume
  const flashCanvas = document.createElement('canvas');
  flashCanvas.width = canvas.width;
  flashCanvas.height = canvas.height;
  const fctx = flashCanvas.getContext('2d');
  if (fctx) {
    fctx.imageSmoothingEnabled = false;
    fctx.drawImage(canvas, 0, 0);
    fctx.globalCompositeOperation = 'source-in';
    fctx.fillStyle = '#FFFFFF';
    fctx.fillRect(0, 0, flashCanvas.width, flashCanvas.height);
  }

  const sheet: PlayerSpriteSheet = {
    canvas,
    flashCanvas,
    cellW: CELL_W,
    cellH: CELL_H,
    scale: 1,
    rows: ROW_META,
  };
  sheetCache.set(key, sheet);
  return sheet;
}

/**
 * Quantizes alpha to crisp binary pixels, adds subtle 16-bit top-rim highlights
 * and bottom-edge shadows, and draws a crisp 1px dark silhouette outline.
 */
function applyPixelQuantizeAndOutline(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  const solid = new Uint8Array(w * h);

  // Pass 1: Hard-threshold alpha & record solid mask
  for (let i = 0; i < w * h; i++) {
    const a = data[i * 4 + 3];
    if (a >= 95) {
      data[i * 4 + 3] = 255;
      solid[i] = 1;
    } else {
      data[i * 4] = 0;
      data[i * 4 + 1] = 0;
      data[i * 4 + 2] = 0;
      data[i * 4 + 3] = 0;
    }
  }

  // Pass 2: 16-bit directional cel-shading + 1px dark outer pixel outline (#090D16)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const p = idx * 4;
      if (solid[idx]) {
        const upEmpty = y > 0 && !solid[(y - 1) * w + x];
        const downEmpty = y < h - 1 && !solid[(y + 1) * w + x];
        if (upEmpty) {
          data[p] = Math.min(255, data[p] + 22);
          data[p + 1] = Math.min(255, data[p + 1] + 22);
          data[p + 2] = Math.min(255, data[p + 2] + 18);
        } else if (downEmpty) {
          data[p] = Math.max(0, data[p] - 26);
          data[p + 1] = Math.max(0, data[p + 1] - 26);
          data[p + 2] = Math.max(0, data[p + 2] - 22);
        }
      } else {
        const touchesSolid =
          (x > 0 && solid[idx - 1]) ||
          (x < w - 1 && solid[idx + 1]) ||
          (y > 0 && solid[idx - w]) ||
          (y < h - 1 && solid[idx + w]);
        if (touchesSolid) {
          data[p] = 9;
          data[p + 1] = 13;
          data[p + 2] = 22;
          data[p + 3] = 255;
        }
      }
    }
  }

  ctx.putImageData(img, 0, 0);
}

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

function pxLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thickness: number,
  color: string
) {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  const half = Math.floor(thickness / 2);

  ctx.fillStyle = color;
  while (true) {
    ctx.fillRect(ix0 - half, iy0 - half, thickness, thickness);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

function pxDisc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  const ir = Math.max(1, Math.round(r));
  ctx.fillStyle = color;
  for (let dy = -ir; dy <= ir; dy++) {
    for (let dx = -ir; dx <= ir; dx++) {
      if (dx * dx + dy * dy <= ir * ir + 0.35) {
        ctx.fillRect(ix + dx, iy + dy, 1, 1);
      }
    }
  }
}

interface RigPose {
  rootX: number;
  rootY: number;
  torsoTilt: number;
  headTilt: number;
  backHip: number;
  backKnee: number;
  frontHip: number;
  frontKnee: number;
  backShoulder: number;
  backElbow: number;
  frontShoulder: number;
  frontElbow: number;
  sashLift: number;
  eyesClosed?: boolean;
  kickExtend?: boolean;
  swordAngle?: number;
}

function drawLimbSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  angle: number,
  len: number,
  width: number,
  color: string
): { x: number; y: number } {
  const x2 = x1 + Math.sin(angle) * len;
  const y2 = y1 + Math.cos(angle) * len;
  pxLine(ctx, x1, y1, x2, y2, Math.max(2, Math.round(width)), color);
  return { x: x2, y: y2 };
}

function drawSpriteCell(
  ctx: CanvasRenderingContext2D,
  c: CostumeDef,
  anim: PlayerAnimRow,
  frame: number,
  totalFrames: number
) {
  // All coordinates operate in native 60x52 pixel units (0.5x world size)
  const anchorX = PX_W * 0.5;
  const anchorY = PX_H - 6;

  const tunicShadow = shadeHex(c.tunicColor, -28);
  const tunicHi = shadeHex(c.tunicColor, 26);
  const sashShadow = shadeHex(c.sashColor, -26);

  ctx.save();
  ctx.translate(anchorX, anchorY);

  // Dodge uses a crisp 16-bit somersault spin ball
  if (anim === 'dodge') {
    const rollAngle = (frame / totalFrames) * Math.PI * 2;
    const rx = Math.round(Math.cos(rollAngle) * 4);
    const ry = Math.round(Math.sin(rollAngle) * 4);
    pxDisc(ctx, 0, -12, 8, tunicShadow);
    pxDisc(ctx, -1, -13, 6, c.tunicColor);
    pxDisc(ctx, rx, -12 + ry, 4, c.sashColor);
    pxDisc(ctx, Math.round(Math.sin(rollAngle) * 4), -12 - Math.round(Math.cos(rollAngle) * 4), 3, c.skinColor);
    ctx.restore();
    return;
  }

  const pose = computePoseForFrame(anim, frame, totalFrames);

  ctx.translate(Math.round(pose.rootX * 0.5), Math.round(pose.rootY * 0.5));

  const hipY = -13;
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(pose.torsoTilt);

  // 1. Flowing Pixel Sash Tail
  const sashWiggle = Math.round(Math.sin(frame * 1.4) * 1.5);
  pxLine(ctx, -3, -1, -14, 1 + sashWiggle + pose.sashLift * 0.45, 3, sashShadow);
  pxLine(ctx, -3, -2, -13, 0 + sashWiggle + pose.sashLift * 0.45, 2, c.sashColor);

  // 2. Back Arm
  const bElbow = drawLimbSegment(ctx, -2, -10, pose.backShoulder, 6, 3, tunicShadow);
  const bHand = drawLimbSegment(ctx, bElbow.x, bElbow.y, pose.backShoulder + pose.backElbow, 5.5, 2.5, c.skinColor);
  ctx.fillStyle = c.trimColor;
  ctx.fillRect(Math.round(bHand.x) - 1, Math.round(bHand.y) - 1, 2, 2);

  // 3. Back Leg + Boot
  const bKnee = drawLimbSegment(ctx, -2, 0, pose.backHip, 6.5, 3, '#0F172A');
  const bFoot = drawLimbSegment(ctx, bKnee.x, bKnee.y, pose.backHip + pose.backKnee, 6.5, 3, '#1E293B');
  ctx.fillStyle = c.trimColor;
  ctx.fillRect(Math.round(bFoot.x) - 1, Math.round(bFoot.y), 4, 2);

  // 4. Front Leg + Boot
  const fKnee = drawLimbSegment(ctx, 2, 0, pose.frontHip, 6.5, 3.5, '#1E293B');
  const fFoot = drawLimbSegment(ctx, fKnee.x, fKnee.y, pose.frontHip + pose.frontKnee, 6.5, 3, '#334155');
  ctx.fillStyle = c.trimColor;
  ctx.fillRect(Math.round(fFoot.x) - 1, Math.round(fFoot.y), pose.kickExtend ? 5 : 4, 2);

  // 5. Shaded 16-bit Tapered Tunic Torso
  ctx.fillStyle = tunicShadow;
  ctx.fillRect(-5, -12, 11, 13);
  ctx.fillStyle = c.tunicColor;
  ctx.fillRect(-4, -12, 9, 12);
  ctx.fillStyle = tunicHi;
  ctx.fillRect(-3, -12, 4, 6);

  // Collar V-trim
  ctx.fillStyle = c.trimColor;
  ctx.fillRect(-2, -12, 1, 2);
  ctx.fillRect(2, -12, 1, 2);
  ctx.fillRect(-1, -10, 3, 2);

  // Waist Belt & Sash
  ctx.fillStyle = c.sashColor;
  ctx.fillRect(-5, -3, 11, 3);
  ctx.fillStyle = c.trimColor;
  ctx.fillRect(-5, 0, 11, 1);

  // 6. Head + Hair + Headband + Eyes
  ctx.save();
  ctx.translate(1, -17);
  ctx.rotate(pose.headTilt);

  // Neck
  ctx.fillStyle = c.skinColor;
  ctx.fillRect(-2, 2, 4, 3);

  // Head Pixel Cluster
  pxDisc(ctx, 0, 0, 5, c.skinColor);
  // Subtle cheek shadow
  ctx.fillStyle = shadeHex(c.skinColor, -22);
  ctx.fillRect(-4, 1, 3, 3);

  // Hair Pixel Crown
  ctx.fillStyle = c.hairColor;
  ctx.fillRect(-5, -5, 10, 3);
  ctx.fillRect(-4, -6, 8, 2);
  ctx.fillRect(-5, -3, 3, 3);

  // Headband + Trailing Ribbon
  ctx.fillStyle = c.sashColor;
  ctx.fillRect(-5, -2, 10, 2);
  pxLine(ctx, -5, -2, -10, -3 + pose.sashLift * 0.25, 2, c.sashColor);

  // Eyes (2px focused pixel eye vs 3px closed death slit)
  ctx.fillStyle = '#0F172A';
  if (pose.eyesClosed) {
    ctx.fillRect(1, 0, 3, 1);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(1, -1, 3, 2);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(2, -1, 2, 2);
  }
  ctx.restore();

  // 7. Front Arm + Wrapped Fist + Anatolian Curved Blade
  const fElbow = drawLimbSegment(ctx, 2.5, -10, pose.frontShoulder, 6, 3.2, c.tunicColor);
  const fHand = drawLimbSegment(ctx, fElbow.x, fElbow.y, pose.frontShoulder + pose.frontElbow, 5.5, 2.6, c.skinColor);
  ctx.fillStyle = c.trimColor;
  ctx.fillRect(Math.round(fHand.x) - 1, Math.round(fHand.y) - 1, 3, 3);

  if (pose.swordAngle !== undefined) {
    const ang = pose.swordAngle;
    const tipX = fHand.x + Math.sin(ang) * 14;
    const tipY = fHand.y + Math.cos(ang) * 14;
    const midX = fHand.x + Math.sin(ang - 0.14) * 8;
    const midY = fHand.y + Math.cos(ang - 0.14) * 8;
    // Golden hilt & crossguard
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(Math.round(fHand.x) - 2, Math.round(fHand.y) - 2, 4, 4);
    // Steel curved scimitar spine + bright edge
    pxLine(ctx, fHand.x, fHand.y, midX, midY, 2, '#CBD5E1');
    pxLine(ctx, midX, midY, tipX, tipY, 2, '#F8FAFC');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(Math.round(tipX), Math.round(tipY), 2, 2);
  }

  ctx.restore(); // torso pivot
  ctx.restore(); // cell anchor
}

function computePoseForFrame(anim: PlayerAnimRow, frame: number, totalFrames: number): RigPose {
  const base: RigPose = {
    rootX: 0,
    rootY: 0,
    torsoTilt: 0.06,
    headTilt: 0,
    backHip: -0.22,
    backKnee: 0.25,
    frontHip: 0.24,
    frontKnee: -0.1,
    backShoulder: -0.35,
    backElbow: 1.1,
    frontShoulder: 0.45,
    frontElbow: 1.25,
    sashLift: 0,
  };

  if (anim === 'idle') {
    const phase = (frame / totalFrames) * Math.PI * 2;
    const breath = Math.sin(phase) * 1.4;
    return {
      ...base,
      rootY: breath,
      frontShoulder: 0.55 + Math.sin(phase) * 0.08,
      backShoulder: -0.25 - Math.sin(phase) * 0.06,
      sashLift: Math.sin(phase) * 2.5,
    };
  }

  if (anim === 'run') {
    const t = (frame / totalFrames) * Math.PI * 2;
    const legSwing = Math.sin(t) * 0.88;
    const oppSwing = Math.sin(t + Math.PI) * 0.88;
    return {
      ...base,
      rootY: -Math.abs(Math.cos(t)) * 3.5,
      torsoTilt: 0.26,
      headTilt: -0.14,
      frontHip: legSwing,
      frontKnee: legSwing > 0 ? -0.45 : -0.95,
      backHip: oppSwing,
      backKnee: oppSwing > 0 ? -0.45 : -0.95,
      frontShoulder: oppSwing * 0.85,
      frontElbow: 1.35,
      backShoulder: legSwing * 0.85,
      backElbow: 1.35,
      sashLift: -4 + Math.sin(t * 2) * 3,
    };
  }

  if (anim === 'jump') {
    return {
      ...base,
      rootY: -4,
      torsoTilt: 0.14,
      frontHip: 0.85,
      frontKnee: -1.35,
      backHip: -0.35,
      backKnee: -0.5,
      frontShoulder: 2.35,
      frontElbow: 0.4,
      backShoulder: -0.7,
      backElbow: 0.9,
      sashLift: 6,
    };
  }

  if (anim === 'fall') {
    const f = frame === 0 ? 0.1 : -0.1;
    return {
      ...base,
      rootY: -2,
      torsoTilt: -0.08,
      frontHip: 0.45 + f,
      frontKnee: -0.75,
      backHip: -0.25 - f,
      backKnee: -0.45,
      frontShoulder: 1.85,
      frontElbow: 0.3,
      backShoulder: -1.5,
      backElbow: 0.35,
      sashLift: -10,
    };
  }

  if (anim === 'slide') {
    const settle = frame * 1.5;
    return {
      ...base,
      rootX: -4,
      rootY: 16 - settle * 0.5,
      torsoTilt: -0.75,
      headTilt: 0.45,
      frontHip: 1.52,
      frontKnee: -0.12,
      backHip: 0.65,
      backKnee: -1.45,
      frontShoulder: 0.5,
      frontElbow: 0.9,
      backShoulder: -1.1,
      backElbow: 0.25,
      sashLift: -8,
      kickExtend: true,
    };
  }

  if (anim === 'climb') {
    const step = frame % 2 === 0 ? 1 : -1;
    const alt = frame < 2 ? 1 : -1;
    return {
      ...base,
      rootY: step * -2,
      torsoTilt: 0.04,
      frontHip: alt > 0 ? 0.85 : 0.1,
      frontKnee: alt > 0 ? -1.25 : -0.2,
      backHip: alt < 0 ? 0.85 : 0.1,
      backKnee: alt < 0 ? -1.25 : -0.2,
      frontShoulder: alt < 0 ? 2.55 : 1.15,
      frontElbow: 0.45,
      backShoulder: alt > 0 ? 2.55 : 1.15,
      backElbow: 0.45,
      sashLift: 2,
    };
  }

  if (anim === 'attack') {
    if (frame === 0) {
      return {
        ...base,
        rootX: 4,
        torsoTilt: 0.22,
        frontShoulder: 1.55,
        frontElbow: 0.05,
        backShoulder: -0.45,
        backElbow: 1.35,
        frontHip: 0.45,
        backHip: -0.45,
        swordAngle: 1.55,
      };
    }
    if (frame === 1) {
      return {
        ...base,
        rootX: 6,
        torsoTilt: 0.34,
        backShoulder: 1.65,
        backElbow: 0.1,
        frontShoulder: -0.5,
        frontElbow: 1.2,
        frontHip: 0.55,
        backHip: -0.55,
        swordAngle: 1.2,
      };
    }
    if (frame === 2) {
      return {
        ...base,
        rootX: 4,
        rootY: -4,
        torsoTilt: -0.35,
        headTilt: 0.25,
        frontHip: 1.85,
        frontKnee: -0.05,
        backHip: -0.1,
        backKnee: 0.1,
        frontShoulder: -0.8,
        frontElbow: 0.9,
        backShoulder: 0.85,
        backElbow: 0.8,
        kickExtend: true,
        swordAngle: 2.1,
      };
    }
    if (frame === 3) {
      return {
        ...base,
        rootY: -6,
        torsoTilt: -0.12,
        frontShoulder: 2.85,
        frontElbow: 0.25,
        backShoulder: -0.6,
        backElbow: 1.2,
        frontHip: 0.9,
        frontKnee: -1.3,
        backHip: -0.3,
        swordAngle: 2.95,
      };
    }
    if (frame === 4) {
      return {
        ...base,
        rootX: 6,
        torsoTilt: 0.45,
        frontShoulder: 1.15,
        frontElbow: 0.12,
        backShoulder: 1.05,
        backElbow: 0.2,
        frontHip: 0.65,
        frontKnee: -0.35,
        backHip: -0.55,
        swordAngle: 1.35,
      };
    }
    return {
      ...base,
      rootY: -5,
      torsoTilt: -0.15,
      frontShoulder: 2.35,
      frontElbow: 0.15,
      backShoulder: -2.25,
      backElbow: -0.15,
      frontHip: 0.45,
      backHip: -0.45,
      sashLift: -12,
      swordAngle: 2.55,
    };
  }

  if (anim === 'wallslide') {
    const shift = frame === 0 ? 0 : 1;
    return {
      ...base,
      rootX: 2,
      rootY: shift,
      torsoTilt: -0.12,
      headTilt: 0.08,
      frontHip: 0.65,
      frontKnee: -1.1,
      backHip: -0.1,
      backKnee: -0.45,
      frontShoulder: 2.45,
      frontElbow: 0.35,
      backShoulder: -0.85,
      backElbow: 0.65,
      sashLift: -9,
    };
  }

  if (anim === 'victory') {
    const raise = frame === 0 ? 0 : -2;
    return {
      ...base,
      rootY: raise,
      torsoTilt: -0.05,
      headTilt: -0.08,
      frontHip: 0.3,
      frontKnee: -0.12,
      backHip: -0.25,
      backKnee: 0.15,
      frontShoulder: 2.9,
      frontElbow: 0.12,
      backShoulder: -0.55,
      backElbow: 1.15,
      sashLift: 4 + frame * 2,
      swordAngle: Math.PI,
    };
  }

  if (anim === 'hurt') {
    const dir = frame === 0 ? 1 : 0.6;
    return {
      ...base,
      rootX: -4 * dir,
      torsoTilt: -0.38 * dir,
      headTilt: -0.25 * dir,
      frontShoulder: 1.1,
      frontElbow: 0.4,
      backShoulder: -1.1,
      backElbow: 0.4,
      frontHip: 0.2,
      backHip: -0.35,
    };
  }

  // 'death': 6-frame explicit collapse transition
  const deathFrames: RigPose[] = [
    {
      ...base,
      rootX: -4,
      rootY: 2,
      torsoTilt: -0.38,
      headTilt: -0.32,
      frontHip: 0.35,
      frontKnee: -0.45,
      backHip: -0.3,
      backKnee: -0.25,
      frontShoulder: 1.45,
      frontElbow: 0.3,
      backShoulder: -1.25,
      backElbow: 0.35,
      sashLift: -6,
    },
    {
      ...base,
      rootX: -8,
      rootY: 9,
      torsoTilt: -0.82,
      headTilt: -0.25,
      frontHip: 0.72,
      frontKnee: -1.1,
      backHip: 0.15,
      backKnee: -0.85,
      frontShoulder: 1.9,
      frontElbow: 0.2,
      backShoulder: -1.4,
      backElbow: 0.25,
      sashLift: -10,
      eyesClosed: true,
    },
    {
      ...base,
      rootX: -12,
      rootY: 16,
      torsoTilt: -1.26,
      headTilt: -0.12,
      frontHip: 0.35,
      frontKnee: -0.55,
      backHip: 0.05,
      backKnee: -0.35,
      frontShoulder: 2.25,
      frontElbow: 0.15,
      backShoulder: -0.95,
      backElbow: 0.35,
      sashLift: -12,
      eyesClosed: true,
    },
    {
      ...base,
      rootX: -14,
      rootY: 20,
      torsoTilt: -1.52,
      headTilt: 0.14,
      frontHip: 0.22,
      frontKnee: -0.3,
      backHip: -0.05,
      backKnee: -0.18,
      frontShoulder: 1.7,
      frontElbow: 0.45,
      backShoulder: -0.6,
      backElbow: 0.55,
      sashLift: -4,
      eyesClosed: true,
    },
    {
      ...base,
      rootX: -14,
      rootY: 22,
      torsoTilt: -1.57,
      headTilt: 0.05,
      frontHip: 0.12,
      frontKnee: -0.15,
      backHip: -0.05,
      backKnee: -0.1,
      frontShoulder: 0.65,
      frontElbow: 0.3,
      backShoulder: -0.25,
      backElbow: 0.3,
      sashLift: 2,
      eyesClosed: true,
    },
    {
      ...base,
      rootX: -14,
      rootY: 22,
      torsoTilt: -1.57,
      headTilt: 0,
      frontHip: 0.06,
      frontKnee: -0.08,
      backHip: -0.04,
      backKnee: -0.06,
      frontShoulder: 0.35,
      frontElbow: 0.2,
      backShoulder: -0.18,
      backElbow: 0.2,
      sashLift: 3,
      eyesClosed: true,
    },
  ];

  return deathFrames[Math.min(deathFrames.length - 1, frame)];
}
