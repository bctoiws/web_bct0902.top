export interface StoryBeat {
  id: 'overview' | 'coder_wall' | 'tech_wall' | 'portrait_wall';
  stop: number;
  cameraPos: { x: number; y: number; z: number };
  mobileCameraPos: { x: number; y: number; z: number };
  lookAt: { x: number; y: number; z: number };
}

// Clockwise circular tour: Front (-X) -> Right (-Z) -> Back (+X) -> Left (+Z)
export const STORY_BEATS: readonly StoryBeat[] = [
  {
    id: 'overview',
    stop: 0.0,
    cameraPos: { x: 6.55, y: 2.08, z: 0.0 },
    mobileCameraPos: { x: 7.2, y: 2.22, z: 0.0 },
    lookAt: { x: 0.4, y: 1.85, z: 0.0 },
  },
  {
    id: 'coder_wall',
    stop: 1 / 3,
    cameraPos: { x: 3.85, y: 2.22, z: -0.45 },
    mobileCameraPos: { x: 3.85, y: 2.22, z: 0.85 },
    lookAt: { x: 3.85, y: 2.22, z: -3.41 },
  },
  {
    id: 'tech_wall',
    stop: 2 / 3,
    cameraPos: { x: 2.55, y: 2.08, z: 0.0 },
    mobileCameraPos: { x: 1.75, y: 2.08, z: 0.0 },
    lookAt: { x: 7.42, y: 2.08, z: 0.0 },
  },
  {
    id: 'portrait_wall',
    stop: 1.0,
    cameraPos: { x: 4.115, y: 2.05, z: 0.15 },
    mobileCameraPos: { x: 4.115, y: 2.05, z: -1.25 },
    lookAt: { x: 4.115, y: 2.085, z: 3.45 },
  },
] as const;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (t: number) => t * t * (3 - 2 * t);

function quadBezier(p0: number, p1: number, p2: number, t: number) {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

export function sampleEntranceCamera(introT: number, isMobile: boolean) {
  const ease = 1 - Math.pow(1 - Math.max(0, Math.min(1, introT)), 3);
  const beat0 = STORY_BEATS[0];
  const endCam = isMobile ? beat0.mobileCameraPos : beat0.cameraPos;
  return {
    x: lerp(7.46, endCam.x, ease),
    y: lerp(2.58, endCam.y, ease),
    z: lerp(0.0, endCam.z, ease),
    fov: lerp(isMobile ? 74 : 62, isMobile ? 64 : 46, ease),
  };
}

export function sampleStoryCamera(progress: number, isMobile: boolean) {
  const p = Math.max(0, Math.min(1, progress));
  const segCount = STORY_BEATS.length - 1;
  const scaled = p * segCount;
  const seg = Math.min(segCount - 1, Math.floor(scaled));
  const a = STORY_BEATS[seg];
  const b = STORY_BEATS[seg + 1];
  const localT = smoothstep(Math.max(0, Math.min(1, (p - a.stop) / (b.stop - a.stop))));
  const camA = isMobile ? a.mobileCameraPos : a.cameraPos;
  const camB = isMobile ? b.mobileCameraPos : b.cameraPos;

  // Sweep camera position & lookAt clockwise around the room center
  const pos =
    seg === 0
      ? {
          x: lerp(camA.x, camB.x, localT),
          y: lerp(camA.y, camB.y, localT),
          z: quadBezier(camA.z, 0.3, camB.z, localT),
        }
      : seg === 1
        ? {
            x: quadBezier(camA.x, 2.8, camB.x, localT),
            y: lerp(camA.y, camB.y, localT),
            z: quadBezier(camA.z, 0.4, camB.z, localT),
          }
        : {
            x: quadBezier(camA.x, 2.8, camB.x, localT),
            y: lerp(camA.y, camB.y, localT),
            z: quadBezier(camA.z, -0.4, camB.z, localT),
          };

  const lookAt =
    seg === 0
      ? {
          x: quadBezier(a.lookAt.x, 0.6, b.lookAt.x, localT),
          y: lerp(a.lookAt.y, b.lookAt.y, localT),
          z: quadBezier(a.lookAt.z, -2.8, b.lookAt.z, localT),
        }
      : seg === 1
        ? {
            x: quadBezier(a.lookAt.x, 7.0, b.lookAt.x, localT),
            y: lerp(a.lookAt.y, b.lookAt.y, localT),
            z: quadBezier(a.lookAt.z, -2.8, b.lookAt.z, localT),
          }
        : {
            x: quadBezier(a.lookAt.x, 7.0, b.lookAt.x, localT),
            y: lerp(a.lookAt.y, b.lookAt.y, localT),
            z: quadBezier(a.lookAt.z, 2.8, b.lookAt.z, localT),
          };

  return {
    pos,
    lookAt,
    activeBeatIndex: Math.min(STORY_BEATS.length - 1, Math.round(p * segCount)),
    portraitReveal: Math.max(0, Math.min(1, (p - 0.72) / 0.24)),
  };
}
