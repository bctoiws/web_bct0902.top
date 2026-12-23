import * as THREE from 'three';
import type { Locale } from '../../i18n/config';
import { getDefaultTechStack, type TechStackConfig } from '../site-config';

export interface BrickWallMaps {
  albedoTex: THREE.CanvasTexture;
  normalTex: THREE.CanvasTexture;
  roughnessTex: THREE.CanvasTexture;
}

const logoImageCache = new Map<string, HTMLImageElement>();

function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Generates realistic kiln-fired red-brown brick PBR maps (albedo + Sobel normal + roughness)
 * shared across all 3 brick walls (left, right, and +X back wall) so color, grain, and mortar depth match 100%.
 */
export function createBrickWallMaps(maxAnisotropy = 4): BrickWallMaps {
  const W = 1024;
  const H = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = W;
  albedoCanvas.height = H;
  const actx = albedoCanvas.getContext('2d');

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = W;
  normalCanvas.height = H;
  const nctx = normalCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = W;
  roughCanvas.height = H;
  const rctx = roughCanvas.getContext('2d');

  const heightBuf = new Float32Array(W * H);

  if (actx && nctx && rctx) {
    const albedoImg = actx.createImageData(W, H);
    const roughImg = rctx.createImageData(W, H);
    const ad = albedoImg.data;
    const rd = roughImg.data;

    const rows = 16;
    const cols = 10;
    const rowH = H / rows;
    const colW = W / cols;
    const mortarHalf = 2.6;
    const bevelW = 3.8;

    // Realistic earthy kiln-fired terracotta palette [r, g, b]
    const palette: Array<[number, number, number]> = [
      [132, 58, 48],
      [118, 50, 42],
      [140, 64, 52],
      [108, 46, 39],
      [126, 55, 45],
      [136, 61, 50],
    ];

    for (let y = 0; y < H; y++) {
      const rIdx = Math.floor(y / rowH);
      const localY = y - rIdx * rowH;
      const offsetX = rIdx % 2 === 0 ? 0 : colW * 0.5;

      for (let x = 0; x < W; x++) {
        const shiftedX = (x + offsetX) % W;
        const cIdx = Math.floor(shiftedX / colW);
        const localX = shiftedX - cIdx * colW;

        const distY = Math.min(localY, rowH - localY);
        const distX = Math.min(localX, colW - localX);
        const edgeDist = Math.min(distX, distY);

        const fineNoise = hash2D(x * 0.85, y * 0.85);
        const coarseNoise = hash2D(Math.floor(x / 4), Math.floor(y / 4));
        const streak = hash2D(Math.floor(x / 12), y);

        const idx = (y * W + x) * 4;
        const hIdx = y * W + x;

        if (edgeDist < mortarHalf) {
          // Recessed dark warm-umber mortar so white/cream wall text stays crisp
          const grit = (fineNoise - 0.5) * 12 + (coarseNoise - 0.5) * 8;
          ad[idx] = Math.max(0, Math.min(255, 64 + grit));
          ad[idx + 1] = Math.max(0, Math.min(255, 38 + grit * 0.8));
          ad[idx + 2] = Math.max(0, Math.min(255, 33 + grit * 0.7));
          ad[idx + 3] = 255;

          const rough = Math.max(210, Math.min(255, 240 + (fineNoise - 0.5) * 16));
          rd[idx] = rough;
          rd[idx + 1] = rough;
          rd[idx + 2] = rough;
          rd[idx + 3] = 255;

          heightBuf[hIdx] = 0.14 + fineNoise * 0.08;
        } else {
          // Brick face with natural firing variation & clay grain
          const brickSeed = hash2D(cIdx + rIdx * 31, rIdx * 17);
          const pal = palette[Math.floor(brickSeed * palette.length) % palette.length];
          const shade = 0.9 + brickSeed * 0.18;
          const clayGrain = (fineNoise - 0.5) * 14 + (coarseNoise - 0.5) * 10 + (streak - 0.5) * 8;
          const bevelT = Math.min(1, (edgeDist - mortarHalf) / bevelW);
          const seamAO = 0.84 + 0.16 * bevelT;

          ad[idx] = Math.max(0, Math.min(255, pal[0] * shade * seamAO + clayGrain));
          ad[idx + 1] = Math.max(0, Math.min(255, pal[1] * shade * seamAO + clayGrain * 0.65));
          ad[idx + 2] = Math.max(0, Math.min(255, pal[2] * shade * seamAO + clayGrain * 0.55));
          ad[idx + 3] = 255;

          const rough = Math.max(175, Math.min(242, 210 + (fineNoise - 0.5) * 24));
          rd[idx] = rough;
          rd[idx + 1] = rough;
          rd[idx + 2] = rough;
          rd[idx + 3] = 255;

          heightBuf[hIdx] =
            0.22 + 0.64 * bevelT + (fineNoise - 0.5) * 0.09 + (coarseNoise - 0.5) * 0.06;
        }
      }
    }

    actx.putImageData(albedoImg, 0, 0);
    rctx.putImageData(roughImg, 0, 0);

    // Sobel tangent-space normal map from heightBuf
    const normalImg = nctx.createImageData(W, H);
    const nd = normalImg.data;
    const strength = 2.6;
    const sampleH = (sx: number, sy: number) => {
      const wx = ((sx % W) + W) % W;
      const wy = ((sy % H) + H) % H;
      return heightBuf[wy * W + wx];
    };

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const tl = sampleH(x - 1, y - 1);
        const t = sampleH(x, y - 1);
        const tr = sampleH(x + 1, y - 1);
        const l = sampleH(x - 1, y);
        const r = sampleH(x + 1, y);
        const bl = sampleH(x - 1, y + 1);
        const b = sampleH(x, y + 1);
        const br = sampleH(x + 1, y + 1);

        const dX = tr + 2 * r + br - (tl + 2 * l + bl);
        const dY = bl + 2 * b + br - (tl + 2 * t + tr);
        let nx = -dX * strength;
        let ny = -dY * strength;
        let nz = 1.0;
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;

        const idx = (y * W + x) * 4;
        nd[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        nd[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        nd[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        nd[idx + 3] = 255;
      }
    }
    nctx.putImageData(normalImg, 0, 0);
  }

  const albedoTex = new THREE.CanvasTexture(albedoCanvas);
  albedoTex.wrapS = THREE.RepeatWrapping;
  albedoTex.wrapT = THREE.RepeatWrapping;
  albedoTex.repeat.set(2.2, 2.0);
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.anisotropy = maxAnisotropy;
  albedoTex.needsUpdate = true;

  const normalTex = new THREE.CanvasTexture(normalCanvas);
  normalTex.wrapS = THREE.RepeatWrapping;
  normalTex.wrapT = THREE.RepeatWrapping;
  normalTex.repeat.set(2.2, 2.0);
  normalTex.anisotropy = maxAnisotropy;
  normalTex.needsUpdate = true;

  const roughnessTex = new THREE.CanvasTexture(roughCanvas);
  roughnessTex.wrapS = THREE.RepeatWrapping;
  roughnessTex.wrapT = THREE.RepeatWrapping;
  roughnessTex.repeat.set(2.2, 2.0);
  roughnessTex.anisotropy = maxAnisotropy;
  roughnessTex.needsUpdate = true;

  return { albedoTex, normalTex, roughnessTex };
}

/**
 * Renders < Tech_Stack /> typography and real SVG app logos directly onto a transparent
 * canvas so it sits naturally on the brick back wall without layered boards or card boxes.
 */
export function createTechStackWallTexture(
  locale: Locale,
  maxAnisotropy = 4,
  customTechStack?: TechStackConfig,
): THREE.CanvasTexture {
  const W = 2048;
  const H = 1152;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;

  const localizedDefaults = getDefaultTechStack(locale);
  const groups = (
    customTechStack?.groups?.length ? customTechStack.groups : localizedDefaults.groups
  ).slice(0, 3);
  const trustedApps = (
    customTechStack?.trustedApps?.length ? customTechStack.trustedApps : localizedDefaults.trustedApps
  ).slice(0, 14);

  const drawContent = () => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);

    // Soft wall-paint shadow so text & logos pop directly over textured brick
    ctx.shadowColor = 'rgba(15, 8, 6, 0.78)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 3;

    const heading = locale === 'vi' ? '< Công_Nghệ />' : '< Tech_Stack />';
    const subtitle =
      locale === 'vi'
        ? 'KỸ NĂNG CỐT LÕI & ỨNG DỤNG TIN DÙNG'
        : 'CORE SKILLS & TRUSTED WORKFLOW APPS';

    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = '700 72px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#faf6ee';
    ctx.fillText(heading, 96, 68);

    ctx.font = '600 22px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#f5c26b';
    ctx.fillText(subtitle, 100, 154);

    // Clean painted accent line
    ctx.strokeStyle = 'rgba(245, 194, 107, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(96, 198);
    ctx.lineTo(W - 96, 198);
    ctx.stroke();

    const colGap = 56;
    const marginX = 96;
    const colW = (W - marginX * 2 - colGap * 2) / 3;
    const colY = 242;

    groups.forEach((group, idx) => {
      const cx = marginX + idx * (colW + colGap);

      // Painted accent bar (no card box)
      ctx.fillStyle = group.accent || '#fb923c';
      ctx.fillRect(cx, colY, 64, 5);

      const colTitle = locale === 'vi' && group.titleVi ? group.titleVi : group.title;
      ctx.font = '700 36px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#faf6ee';
      ctx.fillText(colTitle, cx, colY + 22);

      ctx.font = '600 26px "Inter", "Chakra Petch", sans-serif';
      ctx.fillStyle = '#f1e7d6';
      group.items.slice(0, 4).forEach((line, lIdx) => {
        ctx.fillText(line, cx, colY + 86 + lIdx * 54);
      });
    });

    // Bottom section: Real App Logos painted directly on brick
    const logosHeaderY = 560;
    ctx.strokeStyle = 'rgba(250, 246, 238, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(marginX, logosHeaderY);
    ctx.lineTo(W - marginX, logosHeaderY);
    ctx.stroke();

    ctx.font = '700 24px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#f5c26b';
    ctx.fillText(
      locale === 'vi' ? 'ỨNG DỤNG & CÔNG CỤ TIN DÙNG' : 'TRUSTED WORKFLOW APPS',
      marginX,
      logosHeaderY + 26,
    );

    const colsPerRow = 7;
    const rowStartY = logosHeaderY + 92;
    const rowStepY = 195;
    const cellW = (W - marginX * 2) / colsPerRow;
    const iconSize = 84;

    trustedApps.forEach((app, idx) => {
      const row = Math.floor(idx / colsPerRow);
      const col = idx % colsPerRow;
      const centerX = marginX + col * cellW + cellW / 2;
      const topY = rowStartY + row * rowStepY;

      const cached = logoImageCache.get(app.src);
      if (cached && cached.complete && cached.naturalWidth > 0) {
        const aspect = cached.naturalWidth / cached.naturalHeight || 1;
        let dw = iconSize;
        let dh = iconSize;
        if (aspect > 1) {
          dh = iconSize / aspect;
        } else if (aspect < 1) {
          dw = iconSize * aspect;
        }
        ctx.save();
        if (app.invertToLight) {
          ctx.filter = 'brightness(0) invert(0.96)';
        }
        ctx.drawImage(
          cached,
          centerX - dw / 2,
          topY + (iconSize - dh) / 2,
          dw,
          dh,
        );
        ctx.restore();
      }

      ctx.font = '600 22px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#faf6ee';
      ctx.textAlign = 'center';
      ctx.fillText(app.name, centerX, topY + iconSize + 18);
      ctx.textAlign = 'left';
    });

    tex.needsUpdate = true;
  };

  // Preload SVG/image logos and redraw as they finish
  if (typeof Image !== 'undefined') {
    for (const app of trustedApps) {
      if (!app.src) continue;
      if (!logoImageCache.has(app.src)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => drawContent();
        img.src = app.src;
        logoImageCache.set(app.src, img);
      }
    }
  }

  drawContent();
  return tex;
}
