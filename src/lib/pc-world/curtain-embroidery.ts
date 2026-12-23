import * as THREE from 'three';
import type { Locale } from '../../i18n/config';
import { SUPPORTED_LOCALES } from '../../i18n/config';
import { getLocalizedPath, switchLocalePath, t } from '../../i18n/utils';

export interface SocialItem {
  name: string;
  icon?: string;
  url: string;
}

export interface CurtainHitRegion {
  id: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  action:
    | { type: 'href'; href: string }
    | { type: 'external'; href: string }
    | { type: 'chronicles' }
    | { type: 'beat'; index: number };
}

export interface EmbroideredCurtainResult {
  albedoTex: THREE.CanvasTexture;
  normalTex: THREE.DataTexture;
  roughnessTex: THREE.DataTexture;
  regions: CurtainHitRegion[];
}

// Deterministic PRNG so embroidery stitches stay consistent across redraws
function createRng(seed = 9022026) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

/**
 * Generates high-resolution PBR maps (Albedo, Normal, Roughness) for a sheer linen curtain
 * with physical hand-embroidered relief (backstitch, satin stitch, long-and-short stitch,
 * French knots, seed stitches, needle puncture holes, fabric puckering, and thread sheen).
 */
export function createEmbroideredCurtainMaps(
  locale: Locale,
  socials: SocialItem[],
  currentPathname: string,
  options: { isMobile?: boolean; anisotropy?: number; logoImage?: HTMLImageElement | null } = {},
): EmbroideredCurtainResult {
  const isMobile = Boolean(options.isMobile);
  const scale = isMobile ? 0.5 : 1.0;
  const W = Math.round(2048 * scale);
  const H = Math.round(1024 * scale);
  const rand = createRng(locale === 'vi' ? 10902 : 20902);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = W;
  albedoCanvas.height = H;
  const ctx = albedoCanvas.getContext('2d')!;

  const heightField = new Float32Array(W * H);
  const roughData = new Uint8Array(W * H * 4);

  // 1. Natural Sheer Linen Curtain Base (organic slub weave, NO uniform CSS/pixel grid)
  const baseImg = ctx.createImageData(W, H);
  const bData = baseImg.data;
  for (let y = 0; y < H; y++) {
    const weftWave = Math.sin(y * 0.41 + Math.sin(y * 0.09) * 1.4) * 0.5 + 0.5;
    const weftSlub = (rand() - 0.5) * 8;
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      const p4 = idx * 4;
      const warpWave = Math.sin(x * 0.47 + Math.cos(x * 0.07) * 1.3) * 0.5 + 0.5;
      const weave = (warpWave * 0.55 + weftWave * 0.45) * 0.06;
      const grain = (rand() - 0.5) * 7 + weftSlub * 0.4;

      // Warm charcoal-taupe sheer linen
      bData[p4] = clampByte(34 + weave * 28 + grain);
      bData[p4 + 1] = clampByte(26 + weave * 24 + grain);
      bData[p4 + 2] = clampByte(23 + weave * 20 + grain);
      // Semi-sheer alpha with natural fiber density variation
      bData[p4 + 3] = clampByte(132 + weave * 42 + grain * 0.8);

      heightField[idx] = 0.14 + weave * 0.9 + (rand() - 0.5) * 0.015;
      const rVal = clampByte(226 + (rand() - 0.5) * 14);
      roughData[p4] = rVal;
      roughData[p4 + 1] = rVal;
      roughData[p4 + 2] = rVal;
      roughData[p4 + 3] = 255;
    }
  }
  ctx.putImageData(baseImg, 0, 0);

  // Helper: stamp fabric tension puckering around an embroidery zone into heightField
  const addFabricPuckering = (cx: number, cy: number, rx: number, ry: number, strength = 0.055) => {
    const xMin = Math.max(0, Math.floor(cx - rx * 1.25));
    const xMax = Math.min(W - 1, Math.ceil(cx + rx * 1.25));
    const yMin = Math.max(0, Math.floor(cy - ry * 1.25));
    const yMax = Math.min(H - 1, Math.ceil(cy + ry * 1.25));
    for (let y = yMin; y <= yMax; y++) {
      const dy = (y - cy) / Math.max(ry, 1);
      for (let x = xMin; x <= xMax; x++) {
        const dx = (x - cx) / Math.max(rx, 1);
        const d = Math.hypot(dx, dy);
        if (d > 0.72 && d < 1.25) {
          const ang = Math.atan2(dy, dx);
          const falloff = Math.sin(((d - 0.72) / 0.53) * Math.PI);
          const pucker = Math.sin(ang * 14 + d * 6) * strength * falloff;
          heightField[y * W + x] += pucker;
        }
      }
    }
  };

  // Helper: stamp a single physical 3D embroidery stitch into albedo, heightField & roughData
  const drawPhysicalStitch = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    widthPx: number,
    rgb: [number, number, number],
    peakHeight = 0.78,
    withPinhole = true,
  ) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 0.8) return;

    const nx = -dy / len;
    const ny = dx / len;
    const bow = (rand() - 0.5) * Math.min(len * 0.14, widthPx * 0.7);
    const mx = (x0 + x1) * 0.5 + nx * bow;
    const my = (y0 + y1) * 0.5 + ny * bow;

    // Slight per-stitch thread color variation
    const toneShift = (rand() - 0.5) * 20;
    const tr = clampByte(rgb[0] + toneShift);
    const tg = clampByte(rgb[1] + toneShift * 0.9);
    const tb = clampByte(rgb[2] + toneShift * 0.75);

    // 1. Soft contact shadow on fabric underneath the raised stitch
    const shadowAlpha = widthPx < 1.8 * scale ? 0.24 : 0.38;
    ctx.save();
    ctx.strokeStyle = `rgba(8, 5, 4, ${shadowAlpha})`;
    ctx.lineWidth = widthPx * (widthPx < 1.8 * scale ? 1.12 : 1.28);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0 + 0.8 * scale, y0 + 1.2 * scale);
    ctx.quadraticCurveTo(mx + 0.8 * scale, my + 1.2 * scale, x1 + 0.8 * scale, y1 + 1.2 * scale);
    ctx.stroke();

    // 2. Main thread body (darker edge shading)
    ctx.strokeStyle = `rgb(${clampByte(tr * 0.74)}, ${clampByte(tg * 0.74)}, ${clampByte(tb * 0.74)})`;
    ctx.lineWidth = widthPx;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(mx, my, x1, y1);
    ctx.stroke();

    // 3. Cylindrical silk sheen highlight along center of the thread
    ctx.strokeStyle = `rgb(${clampByte(tr * 1.12)}, ${clampByte(tg * 1.1)}, ${clampByte(tb * 1.06)})`;
    ctx.lineWidth = Math.max(0.7, widthPx * 0.46);
    ctx.beginPath();
    ctx.moveTo(x0 - nx * widthPx * 0.08, y0 - ny * widthPx * 0.08);
    ctx.quadraticCurveTo(mx - nx * widthPx * 0.08, my - ny * widthPx * 0.08, x1 - nx * widthPx * 0.08, y1 - ny * widthPx * 0.08);
    ctx.stroke();

    // 4. Occasional ultra-fine stray fuzz fiber at edge (subtle, never blurry)
    if (rand() < 0.16 && widthPx >= 1.6) {
      const fSide = rand() < 0.5 ? 1 : -1;
      const fx = mx + nx * widthPx * 0.5 * fSide;
      const fy = my + ny * widthPx * 0.5 * fSide;
      ctx.strokeStyle = `rgba(${tr}, ${tg}, ${tb}, 0.45)`;
      ctx.lineWidth = Math.max(0.5, 0.55 * scale);
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + nx * widthPx * 0.8 * fSide + (rand() - 0.5) * 2, fy + ny * widthPx * 0.8 * fSide);
      ctx.stroke();
    }

    // 5. Tiny needle puncture holes at entry/exit points
    if (withPinhole) {
      const holeR = Math.max(0.6, widthPx * 0.28);
      ctx.fillStyle = 'rgba(10, 6, 4, 0.65)';
      ctx.beginPath();
      ctx.arc(x0, y0, holeR, 0, Math.PI * 2);
      ctx.arc(x1, y1, holeR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 6. Stamp raised cylindrical height + glossy silk roughness into heightField & roughData
    const steps = Math.max(4, Math.ceil(len * 1.4));
    const halfW = widthPx * 0.62;
    const rCeil = Math.ceil(halfW + 1);
    for (let s = 0; s <= steps; s++) {
      const tParam = s / steps;
      const inv = 1 - tParam;
      const px = inv * inv * x0 + 2 * inv * tParam * mx + tParam * tParam * x1;
      const py = inv * inv * y0 + 2 * inv * tParam * my + tParam * tParam * y1;
      const endTaper = Math.sin(tParam * Math.PI); // rounded needle-dip taper at ends

      const ix0 = Math.max(0, Math.floor(px - rCeil));
      const ix1 = Math.min(W - 1, Math.ceil(px + rCeil));
      const iy0 = Math.max(0, Math.floor(py - rCeil));
      const iy1 = Math.min(H - 1, Math.ceil(py + rCeil));

      for (let yy = iy0; yy <= iy1; yy++) {
        for (let xx = ix0; xx <= ix1; xx++) {
          const dist = Math.hypot(xx - px, yy - py);
          if (dist <= halfW) {
            const cross = Math.sqrt(Math.max(0, 1 - (dist / halfW) * (dist / halfW)));
            const hVal = 0.22 + (peakHeight - 0.22) * cross * (0.35 + 0.65 * endTaper);
            const idx = yy * W + xx;
            if (hVal > heightField[idx]) {
              heightField[idx] = hVal;
            }
            const p4 = idx * 4;
            const silkRough = clampByte(78 + (1 - cross) * 45);
            roughData[p4] = silkRough;
            roughData[p4 + 1] = silkRough;
            roughData[p4 + 2] = silkRough;
          }
        }
      }
    }

    if (withPinhole) {
      for (const [hx, hy] of [
        [x0, y0],
        [x1, y1],
      ]) {
        const ix = Math.max(0, Math.min(W - 1, Math.round(hx)));
        const iy = Math.max(0, Math.min(H - 1, Math.round(hy)));
        heightField[iy * W + ix] = Math.max(0.02, heightField[iy * W + ix] - 0.14);
      }
    }
  };

  // Backstitch / Couching along an arbitrary polyline
  const drawBackstitchPath = (
    points: Array<[number, number]>,
    stitchLen: number,
    widthPx: number,
    rgb: [number, number, number],
    couching = false,
  ) => {
    for (let i = 0; i < points.length - 1; i++) {
      const [ax, ay] = points[i];
      const [bx, by] = points[i + 1];
      const segLen = Math.hypot(bx - ax, by - ay);
      if (segLen < 0.5) continue;
      const count = Math.max(1, Math.round(segLen / stitchLen));
      for (let k = 0; k < count; k++) {
        const t0 = k / count;
        const t1 = (k + 1) / count;
        const jitter = (rand() - 0.5) * 1.1 * scale;
        const sx0 = ax + (bx - ax) * t0 + jitter;
        const sy0 = ay + (by - ay) * t0 + (rand() - 0.5) * 1.1 * scale;
        const sx1 = ax + (bx - ax) * t1 + (rand() - 0.5) * 1.1 * scale;
        const sy1 = ay + (by - ay) * t1 + jitter;
        drawPhysicalStitch(sx0, sy0, sx1, sy1, widthPx, rgb, 0.82, true);

        if (couching && k % 2 === 1) {
          const mx = (sx0 + sx1) * 0.5;
          const my = (sy0 + sy1) * 0.5;
          const nx = -(sy1 - sy0) / Math.max(Math.hypot(sx1 - sx0, sy1 - sy0), 1);
          const ny = (sx1 - sx0) / Math.max(Math.hypot(sx1 - sx0, sy1 - sy0), 1);
          drawPhysicalStitch(
            mx - nx * widthPx * 0.9,
            my - ny * widthPx * 0.9,
            mx + nx * widthPx * 0.9,
            my + ny * widthPx * 0.9,
            widthPx * 0.65,
            [253, 186, 116],
            0.9,
            false,
          );
        }
      }
    }
  };

  // Rounded-rect polyline generator for backstitched borders
  const sampleRoundedRect = (x: number, y: number, w: number, h: number, r: number): Array<[number, number]> => {
    const rr = Math.min(r, w / 2, h / 2);
    const pts: Array<[number, number]> = [];
    const arc = (cx: number, cy: number, a0: number, a1: number) => {
      const steps = 6;
      for (let i = 0; i <= steps; i++) {
        const a = a0 + ((a1 - a0) * i) / steps;
        pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
      }
    };
    arc(x + w - rr, y + rr, -Math.PI / 2, 0);
    arc(x + w - rr, y + h - rr, 0, Math.PI / 2);
    arc(x + rr, y + h - rr, Math.PI / 2, Math.PI);
    arc(x + rr, y + rr, Math.PI, Math.PI * 1.5);
    pts.push(pts[0]);
    return pts;
  };

  // French Knot (coiled raised dot)
  const drawFrenchKnot = (cx: number, cy: number, radius: number, rgb: [number, number, number]) => {
    for (let i = 0; i < 3; i++) {
      const a0 = (i * Math.PI * 2) / 3 + rand() * 0.3;
      const a1 = a0 + Math.PI * 0.9;
      drawPhysicalStitch(
        cx + Math.cos(a0) * radius * 0.65,
        cy + Math.sin(a0) * radius * 0.65,
        cx + Math.cos(a1) * radius * 0.65,
        cy + Math.sin(a1) * radius * 0.65,
        radius * 0.95,
        rgb,
        0.96,
        false,
      );
    }
  };

  // Long-and-Short / Satin Stitch fill inside an arbitrary alpha mask (with per-region stitch angle!)
  const embroiderMaskRegion = (
    maskCanvas: HTMLCanvasElement,
    boxX: number,
    boxY: number,
    boxW: number,
    boxH: number,
    angleRad: number,
    threadColors: Array<[number, number, number]>,
    stitchWidth: number,
    stitchLen: number,
    spacing: number,
    withOutline = true,
  ) => {
    const mctx = maskCanvas.getContext('2d')!;
    const mData = mctx.getImageData(0, 0, maskCanvas.width, maskCanvas.height).data;
    const mw = maskCanvas.width;
    const mh = maskCanvas.height;

    const isInside = (lx: number, ly: number) => {
      const ix = Math.round(lx);
      const iy = Math.round(ly);
      if (ix < 0 || ix >= mw || iy < 0 || iy >= mh) return false;
      return mData[(iy * mw + ix) * 4 + 3] > 95;
    };

    const dirX = Math.cos(angleRad);
    const dirY = Math.sin(angleRad);
    const perpX = -dirY;
    const perpY = dirX;
    const cx = mw * 0.5;
    const cy = mh * 0.5;
    const diag = Math.hypot(mw, mh) * 0.55;

    addFabricPuckering(boxX + boxW * 0.5, boxY + boxH * 0.5, boxW * 0.52, boxH * 0.58, 0.045);

    // Scan lines perpendicular to stitch direction -> fill interior runs with long-and-short stitches
    for (let u = -diag; u <= diag; u += spacing) {
      let inRun = false;
      let runStart = -diag;
      for (let v = -diag; v <= diag; v += 1.5) {
        const lx = cx + perpX * u + dirX * v;
        const ly = cy + perpY * u + dirY * v;
        const inside = isInside(lx, ly);
        if (inside && !inRun) {
          inRun = true;
          runStart = v;
        } else if ((!inside || v + 1.5 > diag) && inRun) {
          inRun = false;
          const runEnd = v - 1.5;
          const runLen = runEnd - runStart;
          if (runLen >= 1.5) {
            // Break long runs into staggered long-and-short stitches
            let cur = runStart;
            const stagger = (rand() - 0.35) * stitchLen * 0.45;
            while (cur < runEnd) {
              const seg = Math.min(runEnd - cur, stitchLen * (0.65 + rand() * 0.55) + (cur === runStart ? Math.max(0, stagger) : 0));
              const sx0 = boxX + cx + perpX * u + dirX * cur;
              const sy0 = boxY + cy + perpY * u + dirY * cur;
              const sx1 = boxX + cx + perpX * u + dirX * (cur + seg);
              const sy1 = boxY + cy + perpY * u + dirY * (cur + seg);
              // Blend 2-3 thread colors smoothly along position + jitter
              const gradT = Math.max(0, Math.min(0.999, (cur / Math.max(diag, 1) + 0.5) * 0.65 + rand() * 0.25));
              const cIdx = Math.min(threadColors.length - 1, Math.floor(gradT * threadColors.length));
              drawPhysicalStitch(sx0, sy0, sx1, sy1, stitchWidth, threadColors[cIdx], 0.84, false);
              cur += Math.max(1.2, seg * 0.92);
            }
          }
        }
      }
    }

    // Crisp raised backstitch border around edge pixels of the mask
    if (withOutline) {
      const edgeStep = Math.max(2, Math.round(stitchWidth * 1.35));
      for (let ly = 1; ly < mh - 1; ly += edgeStep) {
        for (let lx = 1; lx < mw - 1; lx += edgeStep) {
          if (!isInside(lx, ly)) continue;
          const n4 =
            (isInside(lx + 2, ly) ? 1 : 0) +
            (isInside(lx - 2, ly) ? 1 : 0) +
            (isInside(lx, ly + 2) ? 1 : 0) +
            (isInside(lx, ly - 2) ? 1 : 0);
          if (n4 < 4) {
            const tx = (isInside(lx, ly + 2) ? 1 : 0) - (isInside(lx, ly - 2) ? 1 : 0);
            const ty = -((isInside(lx + 2, ly) ? 1 : 0) - (isInside(lx - 2, ly) ? 1 : 0));
            const tLen = Math.hypot(tx, ty) || 1;
            const stepL = stitchWidth * 1.45;
            drawPhysicalStitch(
              boxX + lx - (tx / tLen) * stepL * 0.5,
              boxY + ly - (ty / tLen) * stepL * 0.5,
              boxX + lx + (tx / tLen) * stepL * 0.5,
              boxY + ly + (ty / tLen) * stepL * 0.5,
              stitchWidth * 0.82,
              threadColors[0],
              0.88,
              false,
            );
          }
        }
      }
    }
  };

  // Helper: Embroider text using real directional satin stitches + backstitch contour
  const drawEmbroideredText = (
    text: string,
    x: number,
    y: number,
    fontPx: number,
    fontFamily: string,
    fontWeight: string,
    threadColors: Array<[number, number, number]>,
    align: CanvasTextAlign = 'center',
    angleRad = 0.88,
  ) => {
    const pad = Math.ceil(fontPx * 0.4);
    const measCanvas = document.createElement('canvas');
    const mctx = measCanvas.getContext('2d')!;
    mctx.font = `${fontWeight} ${fontPx}px ${fontFamily}`;
    const textW = Math.ceil(mctx.measureText(text).width);
    const mw = Math.max(8, textW + pad * 2);
    const mh = Math.max(8, Math.ceil(fontPx * 1.45) + pad * 2);

    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = mw;
    maskCanvas.height = mh;
    const mk = maskCanvas.getContext('2d')!;
    mk.font = `${fontWeight} ${fontPx}px ${fontFamily}`;
    mk.textAlign = 'center';
    mk.textBaseline = 'middle';
    mk.fillStyle = '#ffffff';
    mk.fillText(text, mw / 2, mh / 2);

    const boxX = align === 'left' ? x - pad : align === 'right' ? x - mw + pad : x - mw / 2;
    const boxY = y - mh / 2;
    const isFineText = fontPx <= 42 * scale;
    const stW = isFineText
      ? Math.max(0.9, fontPx * 0.052)
      : Math.min(2.55 * scale, Math.max(1.5 * scale, fontPx * 0.023));
    const spacing = isFineText ? Math.max(0.85, stW * 0.68) : Math.max(1.15 * scale, stW * 0.72);
    const stLen = isFineText
      ? Math.max(2.4, fontPx * 0.22)
      : Math.min(18 * scale, Math.max(5.0, fontPx * 0.18));

    embroiderMaskRegion(
      maskCanvas,
      boxX,
      boxY,
      mw,
      mh,
      angleRad,
      threadColors,
      stW,
      stLen,
      spacing,
      false,
    );
  };

  // --- LAYOUT & REGIONS (1:1 with UV hit-testing in 2048x1024 space) ---
  const regions: CurtainHitRegion[] = [];
  const padX = 150 * scale;
  const creamThreads: Array<[number, number, number]> = [
    [254, 243, 199],
    [245, 224, 172],
    [255, 250, 232],
  ];
  const goldOrangeThreads: Array<[number, number, number]> = [
    [234, 88, 12],
    [245, 158, 11],
    [253, 186, 116],
  ];
  const softGoldThreads: Array<[number, number, number]> = [
    [253, 186, 116],
    [251, 146, 60],
    [254, 215, 170],
  ];

  // Top & bottom couching seams + seed-stitch floral accents
  drawBackstitchPath([[padX, 175 * scale], [W - padX, 175 * scale]], 14 * scale, 2.4 * scale, [254, 243, 199], true);
  drawBackstitchPath([[padX, 770 * scale], [W - padX, 770 * scale]], 14 * scale, 2.4 * scale, [254, 243, 199], true);
  for (let fx = padX + 40 * scale; fx < W - padX; fx += 260 * scale) {
    drawFrenchKnot(fx, 175 * scale, 2.6 * scale, [251, 146, 60]);
    drawFrenchKnot(fx + 110 * scale, 770 * scale, 2.6 * scale, [251, 146, 60]);
  }

  // Brand emblem (left): embroidered hoop + /logobct.png sewn patch + embroidered BCT0902
  const brandPts = sampleRoundedRect(padX, 76 * scale, 236 * scale, 68 * scale, 34 * scale);
  drawBackstitchPath(brandPts, 11 * scale, 2.4 * scale, [253, 186, 116], false);
  addFabricPuckering(padX + 118 * scale, 110 * scale, 130 * scale, 45 * scale, 0.04);

  const avCx = padX + 40 * scale;
  const avCy = 110 * scale;
  const avR = 21 * scale;
  if (options.logoImage) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(avCx, avCy, avR, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(options.logoImage, avCx - avR, avCy - avR, avR * 2, avR * 2);
    ctx.restore();
  }
  const hoopPts: Array<[number, number]> = [];
  for (let a = 0; a <= 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    hoopPts.push([avCx + Math.cos(ang) * avR, avCy + Math.sin(ang) * avR]);
  }
  drawBackstitchPath(hoopPts, 6 * scale, 2.2 * scale, [251, 146, 60], false);

  drawEmbroideredText(
    t(locale, 'ui.brand_name'),
    padX + 74 * scale,
    111 * scale,
    26 * scale,
    '"Chakra Petch", "Outfit", sans-serif',
    '700',
    creamThreads,
    'left',
    0.75,
  );

  // Center Navigation Items removed (all sections now live inside the 3D room)
  const navItems: Array<{ key: string; action: CurtainHitRegion['action'] }> = [];

  ctx.font = `600 ${25 * scale}px "Chakra Petch", "Inter", sans-serif`;
  const navGap = 22 * scale;
  const navWidths = navItems.map((it) => ctx.measureText(t(locale, it.key)).width + 62 * scale);
  const totalNavW = navWidths.reduce((a, b) => a + b, 0) + navGap * (navItems.length - 1);
  let navX = (W - totalNavW) / 2;

  navItems.forEach((item, idx) => {
    const bw = navWidths[idx];
    const bh = 60 * scale;
    const by = 80 * scale;
    drawBackstitchPath(sampleRoundedRect(navX, by, bw, bh, 30 * scale), 10 * scale, 2.3 * scale, [254, 243, 199], false);
    drawEmbroideredText(
      t(locale, item.key),
      navX + bw / 2,
      by + bh / 2 + 1,
      25 * scale,
      '"Chakra Petch", "Inter", sans-serif',
      '600',
      creamThreads,
      'center',
      0.85 + idx * 0.12,
    );
    regions.push({
      id: `nav-${item.key}`,
      x0: navX / scale,
      y0: by / scale,
      x1: (navX + bw) / scale,
      y1: (by + bh) / scale,
      action: item.action,
    });
    navX += bw + navGap;
  });

  // VI / EN Switcher (stitched frame + long-and-short satin embroidered active pill)
  const langBoxW = 156 * scale;
  const langBoxH = 60 * scale;
  const langBoxX = W - padX - langBoxW;
  const langBoxY = 80 * scale;
  drawBackstitchPath(sampleRoundedRect(langBoxX, langBoxY, langBoxW, langBoxH, 30 * scale), 10 * scale, 2.2 * scale, [254, 243, 199], false);

  SUPPORTED_LOCALES.forEach((loc, idx) => {
    const lw = 70 * scale;
    const lh = 48 * scale;
    const lx = langBoxX + (6 + idx * 74) * scale;
    const ly = langBoxY + 6 * scale;
    const isActive = loc === locale;
    if (isActive) {
      drawBackstitchPath(sampleRoundedRect(lx, ly, lw, lh, 24 * scale), 8 * scale, 2.4 * scale, [251, 146, 60], false);
    }
    drawEmbroideredText(
      loc.toUpperCase(),
      lx + lw / 2,
      ly + lh / 2 + 1,
      22 * scale,
      '"Chakra Petch", "Inter", sans-serif',
      '700',
      isActive ? goldOrangeThreads : creamThreads,
      'center',
      0.7,
    );
    regions.push({
      id: `lang-${loc}`,
      x0: lx / scale,
      y0: ly / scale,
      x1: (lx + lw) / scale,
      y1: (ly + lh) / scale,
      action: { type: 'href', href: switchLocalePath(currentPathname, loc) },
    });
  });

  // Center Hero Embroidery
  const greeting = t(locale, 'hero.greeting');
  ctx.font = `600 ${24 * scale}px "Fira Code", ui-monospace, monospace`;
  const greetW = ctx.measureText(greeting).width + 68 * scale;
  const gx = (W - greetW) / 2;
  const gy = 300 * scale;
  drawBackstitchPath(sampleRoundedRect(gx, gy, greetW, 56 * scale, 28 * scale), 10 * scale, 2.2 * scale, [253, 186, 116], false);
  drawFrenchKnot(gx + 18 * scale, gy + 28 * scale, 2.5 * scale, [234, 88, 12]);
  drawFrenchKnot(gx + greetW - 18 * scale, gy + 28 * scale, 2.5 * scale, [234, 88, 12]);
  drawEmbroideredText(
    greeting,
    W / 2,
    329 * scale,
    24 * scale,
    '"Fira Code", ui-monospace, monospace',
    '600',
    softGoldThreads,
    'center',
    1.05,
  );

  // Main Hero Title: thick directional satin-stitched Chakra Petch embroidery
  drawEmbroideredText(
    t(locale, 'hero.title'),
    W / 2,
    470 * scale,
    108 * scale,
    '"Chakra Petch", "Outfit", sans-serif',
    '700',
    creamThreads,
    'center',
    0.82,
  );

  // Subtitle
  drawEmbroideredText(
    t(locale, 'hero.subtitle'),
    W / 2,
    575 * scale,
    36 * scale,
    '"Chakra Petch", "Inter", sans-serif',
    '500',
    creamThreads,
    'center',
    0.96,
  );

  // Social Icons at bottom-left (padX) — embroidered rings + satin-stitched vector emblems
  const visibleSocials = socials.slice(0, 6);
  const socSize = 72 * scale;
  const socGap = 22 * scale;
  let socX = padX;
  const socY = 824 * scale;

  const drawEmbroideredSocialIcon = (name: string, cx: number, cy: number) => {
    const ms = Math.round(48 * scale);
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = ms;
    maskCanvas.height = ms;
    const mctx = maskCanvas.getContext('2d')!;
    mctx.save();
    mctx.translate(ms * 0.5 - 14.4 * scale, ms * 0.5 - 14.4 * scale);
    mctx.scale(1.2 * scale, 1.2 * scale);
    mctx.fillStyle = '#ffffff';
    mctx.strokeStyle = '#ffffff';
    mctx.lineWidth = 2.4;
    mctx.lineCap = 'round';
    mctx.lineJoin = 'round';

    const lower = name.toLowerCase();
    if (lower.includes('facebook')) {
      mctx.fill(new Path2D('M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z'));
    } else if (lower.includes('github')) {
      mctx.fill(new Path2D('M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z'));
    } else if (lower.includes('telegram')) {
      mctx.fill(new Path2D('M20.665 3.717l-17.73 6.837c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434z'));
    } else if (lower.includes('youtube')) {
      mctx.fill(new Path2D('M21.582 6.186a2.506 2.506 0 0 0-1.762-1.77C18.265 4 12 4 12 4s-6.265 0-7.82.416a2.506 2.506 0 0 0-1.762 1.77C2 7.75 2 12 2 12s0 4.25.418 5.814a2.506 2.506 0 0 0 1.762 1.77C5.735 20 12 20 12 20s6.265 0 7.82-.416a2.506 2.506 0 0 0 1.762-1.77C22 16.25 22 12 22 12s0-4.25-.418-5.814zM10 15.464V8.536L16 12l-6 3.464z'));
    } else if (lower.includes('linkedin')) {
      mctx.fill(new Path2D('M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z'));
    } else if (lower.includes('instagram')) {
      mctx.stroke(new Path2D('M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z'));
      mctx.stroke(new Path2D('M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z'));
    } else if (lower.includes('tiktok')) {
      mctx.fill(new Path2D('M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z'));
    } else if (lower === 'x' || lower.includes('twitter')) {
      mctx.fill(new Path2D('M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z'));
    } else if (lower.includes('mail')) {
      mctx.stroke(new Path2D('M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z'));
      mctx.stroke(new Path2D('M22 6l-10 7L2 6'));
    } else if (lower.includes('globe') || lower.includes('web')) {
      mctx.stroke(new Path2D('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z'));
      mctx.stroke(new Path2D('M2 12h20'));
      mctx.stroke(new Path2D('M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z'));
    } else {
      mctx.stroke(new Path2D('M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z'));
    }
    mctx.restore();

    embroiderMaskRegion(
      maskCanvas,
      cx - ms * 0.5,
      cy - ms * 0.5,
      ms,
      ms,
      0.65,
      creamThreads,
      1.9 * scale,
      6.5 * scale,
      1.6 * scale,
      false,
    );
  };

  visibleSocials.forEach((item) => {
    const cx = socX + socSize / 2;
    const cy = socY + socSize / 2;
    const r = socSize / 2;
    const ringPts: Array<[number, number]> = [];
    for (let a = 0; a <= 18; a++) {
      const ang = (a / 18) * Math.PI * 2;
      ringPts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
    }
    drawBackstitchPath(ringPts, 9 * scale, 2.2 * scale, [254, 243, 199], false);
    drawEmbroideredSocialIcon(item.icon || item.name, cx, cy);

    const rawUrl = (item.url || '').trim();
    const safeUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : rawUrl ? `https://${rawUrl}` : '';
    if (safeUrl) {
      regions.push({
        id: `social-${item.name}`,
        x0: socX / scale - 14,
        y0: socY / scale - 14,
        x1: (socX + socSize) / scale + 14,
        y1: (socY + socSize) / scale + 14,
        action: { type: 'external', href: safeUrl },
      });
    }
    socX += socSize + socGap;
  });

  // 2. Compute Tangent-Space Normal Map from physical heightField via Sobel operator
  const normalData = new Uint8Array(W * H * 4);
  const bumpStrength = 6.5;
  for (let y = 0; y < H; y++) {
    const ym1 = Math.max(0, y - 1);
    const yp1 = Math.min(H - 1, y + 1);
    for (let x = 0; x < W; x++) {
      const xm1 = Math.max(0, x - 1);
      const xp1 = Math.min(W - 1, x + 1);

      const hL = heightField[y * W + xm1];
      const hR = heightField[y * W + xp1];
      const hU = heightField[ym1 * W + x];
      const hD = heightField[yp1 * W + x];

      const gx = (hL - hR) * bumpStrength;
      const gy = (hU - hD) * bumpStrength;
      const invLen = 1 / Math.hypot(gx, gy, 1);

      const p4 = (y * W + x) * 4;
      normalData[p4] = clampByte((gx * invLen * 0.5 + 0.5) * 255);
      normalData[p4 + 1] = clampByte((gy * invLen * 0.5 + 0.5) * 255);
      normalData[p4 + 2] = clampByte((invLen * 0.5 + 0.5) * 255);
      normalData[p4 + 3] = 255;
    }
  }

  const albedoTex = new THREE.CanvasTexture(albedoCanvas);
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.minFilter = THREE.LinearFilter;
  albedoTex.magFilter = THREE.LinearFilter;
  albedoTex.anisotropy = options.anisotropy ?? 8;

  const normalTex = new THREE.DataTexture(normalData, W, H, THREE.RGBAFormat);
  normalTex.flipY = true;
  normalTex.minFilter = THREE.LinearFilter;
  normalTex.magFilter = THREE.LinearFilter;
  normalTex.needsUpdate = true;

  const roughnessTex = new THREE.DataTexture(roughData, W, H, THREE.RGBAFormat);
  roughnessTex.flipY = true;
  roughnessTex.minFilter = THREE.LinearFilter;
  roughnessTex.magFilter = THREE.LinearFilter;
  roughnessTex.needsUpdate = true;

  return { albedoTex, normalTex, roughnessTex, regions };
}
