import * as THREE from 'three';
import type { Locale } from '../../i18n/config';
import { getDefaultTechStack, type TechStackConfig } from '../site-config';

export interface BrickWallMaps {
  albedoTex: THREE.Texture;
  normalTex: THREE.Texture;
  roughnessTex: THREE.Texture;
}

const logoImageCache = new Map<string, HTMLImageElement>();

export function createBrickWallMaps(maxAnisotropy = 4): BrickWallMaps {
  const loader = new THREE.TextureLoader();

  const configure = (url: string, isColor: boolean): THREE.Texture => {
    const tex = loader.load(url);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.2, 2.0);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  return {
    albedoTex: configure('/textures/brick_albedo.webp', true),
    normalTex: configure('/textures/brick_normal.webp', false),
    roughnessTex: configure('/textures/brick_roughness.webp', false),
  };
}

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

    ctx.shadowColor = 'rgba(15, 8, 6, 0.78)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 3;

    const heading = locale === 'vi' ? '< Công_Nghệ />' : '< Tech_Stack />';
    const subtitle =
      locale === 'vi' ? 'KỸ NĂNG CỐT LÕI & ỨNG DỤNG TIN DÙNG' : 'CORE SKILLS & TRUSTED WORKFLOW APPS';

    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = '700 72px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#faf6ee';
    ctx.fillText(heading, 96, 68);

    ctx.font = '600 22px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#f5c26b';
    ctx.fillText(subtitle, 100, 154);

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
        ctx.drawImage(cached, centerX - dw / 2, topY + (iconSize - dh) / 2, dw, dh);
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

  if (typeof Image !== 'undefined') {
    for (const app of trustedApps) {
      if (!app.src) continue;
      if (!logoImageCache.has(app.src)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => drawContent();
        img.src = app.src === '/Linux.svg' ? '/Linux.webp' : app.src;
        logoImageCache.set(app.src, img);
      }
    }
  }

  drawContent();
  return tex;
}
