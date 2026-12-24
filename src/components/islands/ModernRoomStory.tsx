import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Locale } from '../../i18n/config';
import { t } from '../../i18n/utils';
import {
  DEFAULT_SHOWCASE_PROJECTS,
  fetchChroniclesImages,
  fetchShowcaseProjects,
  fetchSiteConfig,
  resolveBilingualText,
  type ProjectRecord,
} from '../../lib/firestore-data';
import { STORY_BEATS, sampleStoryCamera } from '../../lib/pc-world/room-story';
import {
  createEmbroideredCurtainMaps,
  type CurtainHitRegion,
} from '../../lib/pc-world/curtain-embroidery';
import { createBrickWallMaps, createTechStackWallTexture } from '../../lib/pc-world/back-wall-tech';
import { SpeakerAudioController } from '../../lib/pc-world/speaker-audio';
import { createHomelabRack } from '../../lib/pc-world/homelab-rack';
import { createDeskProps } from '../../lib/pc-world/desk-props';
import { sanitizeSafeUrl } from '../../lib/validation';
import {
  DEFAULT_SITE_LOGO,
  getDefaultAboutMe,
  type AboutMeConfig,
  type TechStackConfig,
} from '../../lib/site-config';

const ChroniclesAlbumModal = lazy(() => import('../room/ChroniclesAlbumModal'));
const RoomRemoteModal = lazy(() => import('../room/RoomRemoteModal'));
const ProjectDetailModal = lazy(() => import('./ProjectDetailModal'));

interface Props {
  locale: Locale;
}

interface SocialItem {
  name: string;
  url: string;
}

const DEFAULT_SOCIALS: SocialItem[] = [
  { name: 'Facebook', url: 'https://facebook.com/bct0902' },
  { name: 'Github', url: 'https://github.com/bct0902' },
  { name: 'Youtube', url: 'https://youtube.com/@bct0902' },
  { name: 'LinkedIn', url: 'https://linkedin.com/in/bct0902' },
  { name: 'Messenger', url: 'https://m.me/bct0902' },
];

function createCoderWallTexture(
  locale: Locale,
  anisotropy = 8,
  customAboutMe?: AboutMeConfig,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 960;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 1600, 960);

  const titleText = t(locale, 'about.title');
  ctx.textAlign = 'center';
  ctx.font = '700 68px "Chakra Petch", "Outfit", sans-serif';
  ctx.shadowColor = 'rgba(10, 4, 4, 0.92)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#fffbf4';
  ctx.fillText(titleText, 800, 128);

  const titleHalfW = Math.max(170, ctx.measureText(titleText).width * 0.5);
  ctx.shadowBlur = 5;
  ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(800 - titleHalfW, 158);
  ctx.lineTo(800 + titleHalfW, 158);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 245, 232, 0.32)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(790, 218);
  ctx.lineTo(790, 845);
  ctx.stroke();
  ctx.textAlign = 'left';

  const cKeyword = '#fb923c';
  const cVar = '#fde68a';
  const cKey = '#fff7ed';
  const cNum = '#fdba74';
  const cStr = '#a7f3d0';
  const cPunct = 'rgba(255, 247, 237, 0.82)';

  const tokenizeLine = (line: string): Array<{ text: string; color: string }> => {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('//')) {
      return [{ text: line, color: cNum }];
    }
    const tokens: Array<{ text: string; color: string }> = [];
    const regex =
      /('[^']*'|"[^"]*"|\b(?:const|let|var|function|return|true|false|null|undefined)\b|\b\d+(?:\.\d+)?\b|[A-Za-z_$][\w$]*(?=\s*:)|[A-Za-z_$][\w$]*|\s+|[{}[\](),;:=.+/*<>!-]+)/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(line)) !== null) {
      const tok = match[0];
      let color = cPunct;
      if (tok.startsWith("'") || tok.startsWith('"')) {
        color = cStr;
      } else if (/^(const|let|var|function|return)$/.test(tok)) {
        color = cKeyword;
      } else if (/^(true|false|null|undefined|\d+(\.\d+)?)$/.test(tok)) {
        color = cNum;
      } else if (/^[A-Za-z_$][\w$]*$/.test(tok)) {
        const after = line.slice(match.index + tok.length);
        color = /^\s*:/.test(after) ? cKey : cVar;
      }
      tokens.push({ text: tok, color });
    }
    return tokens.length > 0 ? tokens : [{ text: line, color: cPunct }];
  };

  const drawRawCodeColumn = (x: number, y: number, rawCode: string) => {
    const lines = rawCode.replace(/\r\n/g, '\n').split('\n');
    const maxLines = 18;
    const clipped = lines.slice(0, maxLines);
    const lineStep = clipped.length > 13 ? Math.max(32, Math.floor(620 / clipped.length)) : 50;
    const fontSize = clipped.length > 14 ? 22 : 27;

    ctx.shadowColor = 'rgba(10, 4, 4, 0.92)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2.5;

    clipped.forEach((line, lineIdx) => {
      const isComment = line.trimStart().startsWith('//');
      ctx.font = `700 ${isComment ? Math.max(21, fontSize - 2) : fontSize}px "JetBrains Mono", Consolas, monospace`;
      const cy = y + 26 + lineIdx * lineStep;
      let cx = x;
      for (const seg of tokenizeLine(line)) {
        ctx.fillStyle = seg.color;
        ctx.fillText(seg.text, cx, cy);
        cx += ctx.measureText(seg.text).width;
      }
    });
  };

  const defaults = getDefaultAboutMe(locale);
  const leftCode = customAboutMe?.leftCode?.trim() ? customAboutMe.leftCode : defaults.leftCode;
  const rightCode = customAboutMe?.rightCode?.trim() ? customAboutMe.rightCode : defaults.rightCode;

  drawRawCodeColumn(105, 220, leftCode);
  drawRawCodeColumn(835, 220, rightCode);

  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = anisotropy;
  return tex;
}

function createBedAlbumTexture(locale: Locale): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 640);
  grad.addColorStop(0, '#8c3617');
  grad.addColorStop(1, '#5c200b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 640);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 32, 448, 576);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(44, 44, 424, 552);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.fillRect(106, 150, 300, 210);
  ctx.strokeStyle = '#fcd34d';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(106, 150, 300, 210);

  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.arc(325, 210, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.moveTo(126, 340);
  ctx.lineTo(220, 235);
  ctx.lineTo(295, 310);
  ctx.lineTo(340, 265);
  ctx.lineTo(386, 340);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef3c7';
  ctx.font = '700 38px "Chakra Petch", "Outfit", sans-serif';
  ctx.fillText(locale === 'vi' ? 'HÀNH TRÌNH' : 'CHRONICLES', 256, 445);

  ctx.fillStyle = '#fcd34d';
  ctx.font = '700 20px "JetBrains Mono", Consolas, monospace';
  ctx.fillText('BCT0902 · 2006 — NOW', 256, 495);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function ModernRoomStory({ locale }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const coderMeshMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [webglLost, setWebglLost] = useState(false);
  const [socials, setSocials] = useState<SocialItem[]>(DEFAULT_SOCIALS);
  const [siteLogoUrl, setSiteLogoUrl] = useState<string>(DEFAULT_SITE_LOGO);
  const [aboutMeConfig, setAboutMeConfig] = useState<AboutMeConfig | undefined>(undefined);
  const [techStackConfig, setTechStackConfig] = useState<TechStackConfig | undefined>(undefined);
  const [projects, setProjects] = useState<ProjectRecord[]>(DEFAULT_SHOWCASE_PROJECTS);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [chroniclesImages, setChroniclesImages] = useState<string[]>([]);
  const [albumHovered, setAlbumHovered] = useState(false);
  const [remoteHovered, setRemoteHovered] = useState(false);
  const [chroniclesOpen, setChroniclesOpen] = useState(false);
  const [remoteOpen, setRemoteOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectRecord | null>(null);
  const [ceilingLightOn, setCeilingLightOn] = useState(true);
  const [floorLampOn, setFloorLampOn] = useState(true);
  const [curtainRolled, setCurtainRolled] = useState(false);
  const [speakerPlaying, setSpeakerPlaying] = useState(false);
  const ceilingLightOnRef = useRef(true);
  ceilingLightOnRef.current = ceilingLightOn;
  const floorLampOnRef = useRef(true);
  floorLampOnRef.current = floorLampOn;
  const curtainRolledRef = useRef(false);
  curtainRolledRef.current = curtainRolled;
  const speakerPlayingRef = useRef(false);
  speakerPlayingRef.current = speakerPlaying;
  const speakerAudioRef = useRef<SpeakerAudioController | null>(null);
  const modalOpenRef = useRef(false);
  modalOpenRef.current = chroniclesOpen || remoteOpen || Boolean(selectedProject);
  const [projectsPortalTarget, setProjectsPortalTarget] = useState<HTMLDivElement | null>(null);
  const [albumHotspotTarget, setAlbumHotspotTarget] = useState<HTMLDivElement | null>(null);
  const [remoteHotspotTarget, setRemoteHotspotTarget] = useState<HTMLDivElement | null>(null);
  const [speakerHotspotTarget, setSpeakerHotspotTarget] = useState<HTMLDivElement | null>(null);
  const albumCoverMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const curtainMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const techBoardMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const curtainRegionsRef = useRef<CurtainHitRegion[]>([]);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const jumpToBeatRef = useRef<(idx: number) => void>(() => {});
  const chroniclesOpenRef = useRef(false);
  chroniclesOpenRef.current = chroniclesOpen;

  useEffect(() => {
    let active = true;
    const CACHE_KEY = `bct_room_firestore_v2_${locale}`;
    const CACHE_TTL_MS = 5 * 60 * 1000;

    let cachedFresh = false;
    try {
      const raw = window.sessionStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          ts?: number;
          siteLogoUrl?: string;
          socials?: SocialItem[];
          aboutMe?: AboutMeConfig;
          techStack?: TechStackConfig;
          chroniclesImages?: string[];
          projects?: ProjectRecord[];
        };
        if (typeof parsed.siteLogoUrl === 'string' && parsed.siteLogoUrl.trim()) {
          setSiteLogoUrl(parsed.siteLogoUrl.trim());
        }
        if (Array.isArray(parsed.socials) && parsed.socials.length > 0) {
          setSocials(parsed.socials);
        }
        if (parsed.aboutMe) {
          setAboutMeConfig(parsed.aboutMe);
        }
        if (parsed.techStack) {
          setTechStackConfig(parsed.techStack);
        }
        if (Array.isArray(parsed.chroniclesImages) && parsed.chroniclesImages.length > 0) {
          setChroniclesImages(parsed.chroniclesImages);
        }
        if (Array.isArray(parsed.projects) && parsed.projects.length > 0) {
          setProjects(parsed.projects);
          setProjectsLoading(false);
          if (typeof parsed.ts === 'number' && Date.now() - parsed.ts < CACHE_TTL_MS) {
            cachedFresh = true;
          }
        }
      }
    } catch {}

    if (cachedFresh) {
      return () => {
        active = false;
      };
    }

    const writeCache = (patch: {
      siteLogoUrl?: string;
      socials?: SocialItem[];
      aboutMe?: AboutMeConfig;
      techStack?: TechStackConfig;
      chroniclesImages?: string[];
      projects?: ProjectRecord[];
    }) => {
      try {
        const existingRaw = window.sessionStorage.getItem(CACHE_KEY);
        const existing = existingRaw ? (JSON.parse(existingRaw) as Record<string, unknown>) : {};
        window.sessionStorage.setItem(
          CACHE_KEY,
          JSON.stringify({ ...existing, ...patch, ts: Date.now() }),
        );
      } catch {}
    };

    fetchSiteConfig()
      .then((data) => {
        if (!active || !data) return;
        const aboutMeMap = data.aboutMeByLocale as Record<string, AboutMeConfig> | undefined;
        const techByLocale = data.techStackByLocale as
          Record<string, { groups?: TechStackConfig['groups'] }> | undefined;
        const techObj = data.techStack as
          | { groups?: TechStackConfig['groups']; trustedApps?: TechStackConfig['trustedApps'] }
          | undefined;
        const contentObj = data.content as { filmStripImages?: unknown[] } | undefined;
        if (typeof data.siteLogoUrl === 'string' && data.siteLogoUrl.trim()) {
          const logoUrl = data.siteLogoUrl.trim();
          setSiteLogoUrl(logoUrl);
          writeCache({ siteLogoUrl: logoUrl });
        }
        if (aboutMeMap?.[locale]) {
          setAboutMeConfig(aboutMeMap[locale]);
          writeCache({ aboutMe: aboutMeMap[locale] });
        } else if (data.aboutMe && typeof data.aboutMe === 'object' && locale === 'en') {
          setAboutMeConfig(data.aboutMe as AboutMeConfig);
          writeCache({ aboutMe: data.aboutMe as AboutMeConfig });
        }
        const sharedApps = Array.isArray(techObj?.trustedApps) ? techObj.trustedApps : undefined;
        if (techByLocale?.[locale]?.groups) {
          const localizedTech: TechStackConfig = {
            groups: techByLocale[locale].groups!,
            trustedApps: sharedApps || [],
          };
          setTechStackConfig(localizedTech);
          writeCache({ techStack: localizedTech });
        } else if (techObj && (locale === 'en' || sharedApps)) {
          const fallbackTech: TechStackConfig = {
            groups: locale === 'en' && Array.isArray(techObj.groups) ? techObj.groups : [],
            trustedApps: sharedApps || [],
          };
          setTechStackConfig(fallbackTech);
          writeCache({ techStack: fallbackTech });
        }
        if (Array.isArray(data.social_links) && data.social_links.length > 0) {
          const visible = (
            data.social_links as Array<{
              isVisible?: boolean;
              url?: string;
              name?: string;
              icon?: string;
            }>
          )
            .filter((s) => {
              const u = typeof s.url === 'string' ? s.url.trim() : '';
              return s.isVisible !== false && Boolean(u) && u !== '#';
            })
            .map((s) => {
              const raw = s.url!.trim();
              const normalized = sanitizeSafeUrl(
                /^https?:\/\//i.test(raw) ? raw : raw.includes(':') ? raw : `https://${raw}`,
                false,
              );
              return { name: s.name || 'Link', icon: s.icon, url: normalized };
            })
            .filter((s) => Boolean(s.url));
          if (visible.length > 0) {
            setSocials(visible);
            writeCache({ socials: visible });
          }
        }
        if (Array.isArray(contentObj?.filmStripImages) && contentObj.filmStripImages.length > 0) {
          const fallbackUrls = contentObj.filmStripImages.filter(
            (u): u is string => typeof u === 'string',
          );
          if (fallbackUrls.length > 0) {
            setChroniclesImages((prev) => (prev.length > 0 ? prev : fallbackUrls));
          }
        }
      })
      .catch(() => {});

    fetchShowcaseProjects()
      .then((items) => {
        if (active && items.length > 0) {
          const sliced = items.slice(0, 9);
          setProjects(sliced);
          writeCache({ projects: sliced });
        }
      })
      .finally(() => {
        if (active) setProjectsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!chroniclesOpen || chroniclesImages.length > 0) return;
    let active = true;
    fetchChroniclesImages()
      .then((urls) => {
        if (!active || urls.length === 0) return;
        setChroniclesImages(urls);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [chroniclesOpen, chroniclesImages.length]);

  const jumpToBeat = (idx: number) => {
    jumpToBeatRef.current(idx);
  };

  useEffect(() => {
    const mat = coderMeshMatRef.current;
    if (mat) {
      const nextTex = createCoderWallTexture(locale, 8, aboutMeConfig);
      mat.map?.dispose();
      mat.map = nextTex;
      mat.needsUpdate = true;
    }
    const albumMat = albumCoverMatRef.current;
    if (albumMat) {
      const nextAlbumTex = createBedAlbumTexture(locale);
      albumMat.map?.dispose();
      albumMat.map = nextAlbumTex;
      albumMat.needsUpdate = true;
    }
    const redrawTechBoard = () => {
      const techMat = techBoardMatRef.current;
      if (!techMat) return;
      const nextTechTex = createTechStackWallTexture(locale, 4, techStackConfig);
      techMat.map?.dispose();
      techMat.map = nextTechTex;
      techMat.needsUpdate = true;
    };
    redrawTechBoard();
    const redrawCurtain = () => {
      const curtainMat = curtainMatRef.current;
      if (!curtainMat) return;
      const pathNow = typeof window !== 'undefined' ? window.location.pathname : `/${locale}/`;
      const isMob = typeof window !== 'undefined' ? window.innerWidth < 768 : false;
      const emb = createEmbroideredCurtainMaps(locale, socials, pathNow, {
        isMobile: isMob,
        logoImage: logoImgRef.current,
      });
      curtainMat.map?.dispose();
      curtainMat.normalMap?.dispose();
      curtainMat.roughnessMap?.dispose();
      curtainMat.map = emb.albedoTex;
      curtainMat.normalMap = emb.normalTex;
      curtainMat.roughnessMap = emb.roughnessTex;
      curtainMat.needsUpdate = true;
      curtainRegionsRef.current = emb.regions;
    };
    let cancelled = false;
    if (typeof document !== 'undefined') {
      const iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (iconLink && siteLogoUrl) {
        iconLink.href = siteLogoUrl;
      }
    }
    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        logoImgRef.current = img;
        if (!cancelled) redrawCurtain();
      };
      img.src = siteLogoUrl || DEFAULT_SITE_LOGO;
    }
    redrawCurtain();
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          redrawCurtain();
          redrawTechBoard();
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [locale, socials, siteLogoUrl, aboutMeConfig, techStackConfig]);

  useEffect(() => {
    const host = hostRef.current;
    const container = containerRef.current;
    if (!host || !container) return;

    const testCanvas = document.createElement('canvas');
    const hasWebgl = Boolean(
      testCanvas.getContext('webgl2') ||
      testCanvas.getContext('webgl') ||
      testCanvas.getContext('experimental-webgl'),
    );
    if (!hasWebgl) {
      setWebglLost(true);
      setLoaded(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglLost(true);
      setLoaded(true);
      return;
    }

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);
    const isMobile = window.innerWidth < 768;
    const glCtx = renderer.getContext();
    const debugExt = glCtx.getExtension('WEBGL_debug_renderer_info');
    const glRendererName = debugExt
      ? String(glCtx.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const isLowGpu =
      /swiftshader|llvmpipe|software|microsoft basic render/i.test(glRendererName) ||
      (typeof navigator !== 'undefined' && (navigator.hardwareConcurrency || 8) <= 4);
    renderer.setPixelRatio(isLowGpu ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(host.clientWidth, Math.max(host.clientHeight, 1));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = !isLowGpu;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = !isLowGpu;
    host.appendChild(renderer.domElement);

    const cssRenderer = new CSS3DRenderer();
    cssRenderer.setSize(host.clientWidth, Math.max(host.clientHeight, 1));
    cssRenderer.domElement.style.position = 'absolute';
    cssRenderer.domElement.style.inset = '0';
    cssRenderer.domElement.style.pointerEvents = 'none';
    host.appendChild(cssRenderer.domElement);

    const cssScene = new THREE.Scene();

    const projectsEl = document.createElement('div');
    projectsEl.style.width = '960px';
    projectsEl.style.height = '556px';
    projectsEl.style.pointerEvents = 'auto';
    const projectsObj = new CSS3DObject(projectsEl);
    projectsObj.position.set(4.115, 2.085, 3.435);
    projectsObj.rotation.y = Math.PI;
    projectsObj.scale.setScalar(0.0041);
    cssScene.add(projectsObj);
    setProjectsPortalTarget(projectsEl);

    const albumPinEl = document.createElement('div');
    albumPinEl.style.pointerEvents = 'auto';
    const albumPinObj = new CSS3DObject(albumPinEl);
    albumPinObj.position.set(2.35, 1.12, -0.34);
    albumPinObj.rotation.y = Math.PI / 2;
    albumPinObj.scale.setScalar(0.0022);
    cssScene.add(albumPinObj);
    setAlbumHotspotTarget(albumPinEl);

    const remotePinEl = document.createElement('div');
    remotePinEl.style.pointerEvents = 'auto';
    const remotePinObj = new CSS3DObject(remotePinEl);
    remotePinObj.position.set(2.55, 1.09, 0.38);
    remotePinObj.rotation.y = Math.PI / 2;
    remotePinObj.scale.setScalar(0.0022);
    cssScene.add(remotePinObj);
    setRemoteHotspotTarget(remotePinEl);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f5f9);

    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    if (!isLowGpu) {
      pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
    }

    const startState = sampleStoryCamera(0, isMobile);
    const camera = new THREE.PerspectiveCamera(
      isMobile ? 64 : 46,
      host.clientWidth / Math.max(host.clientHeight, 1),
      0.1,
      50,
    );
    camera.position.set(startState.pos.x, startState.pos.y, startState.pos.z);
    camera.lookAt(startState.lookAt.x, startState.lookAt.y, startState.lookAt.z);

    const hemi = new THREE.HemisphereLight(0xffedd5, 0x31102f, 1.35);
    scene.add(hemi);

    const deskKey = new THREE.DirectionalLight(0xfff7ed, 1.45);
    deskKey.position.set(5.5, 3.4, 0.2);
    deskKey.castShadow = true;
    scene.add(deskKey);

    const wallSoftLight = new THREE.PointLight(0xfff1e6, 2.4, 8.5);
    wallSoftLight.position.set(3.45, 2.55, -2.5);
    scene.add(wallSoftLight);

    const framePoint = new THREE.PointLight(0xfdba74, 3.8, 8.5);
    framePoint.position.set(4.115, 2.4, 2.4);
    scene.add(framePoint);

    const disposables: Array<{ dispose: () => void }> = [];

    const sharedBrickMaps = createBrickWallMaps(renderer.capabilities.getMaxAnisotropy());
    const backWallGroup = new THREE.Group();
    backWallGroup.position.set(7.42, 0, 0);

    const backWallGeo = new THREE.PlaneGeometry(7.2, 3.45);
    const backWallMat = new THREE.MeshStandardMaterial({
      map: sharedBrickMaps.albedoTex,
      normalMap: sharedBrickMaps.normalTex,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: sharedBrickMaps.roughnessTex,
      roughness: 0.95,
      metalness: 0.03,
      side: THREE.FrontSide,
    });
    const backWallMesh = new THREE.Mesh(backWallGeo, backWallMat);
    backWallMesh.position.set(0, 2.08, 0);
    backWallMesh.rotation.y = -Math.PI / 2;
    backWallMesh.receiveShadow = true;
    backWallGroup.add(backWallMesh);

    const techBoardTex = createTechStackWallTexture(locale, renderer.capabilities.getMaxAnisotropy());
    const techBoardGeo = new THREE.PlaneGeometry(4.65, 2.62);
    const techBoardMat = new THREE.MeshStandardMaterial({
      map: techBoardTex,
      transparent: true,
      roughness: 0.85,
      metalness: 0.0,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    techBoardMatRef.current = techBoardMat;
    const techBoardMesh = new THREE.Mesh(techBoardGeo, techBoardMat);
    techBoardMesh.position.set(-0.008, 2.08, 0);
    techBoardMesh.rotation.y = -Math.PI / 2;
    backWallGroup.add(techBoardMesh);

    const backWallLight = new THREE.PointLight(0xfff5e6, 2.0, 6.5);
    backWallLight.position.set(-1.35, 2.65, 0);
    backWallGroup.add(backWallLight);

    scene.add(backWallGroup);
    disposables.push(
      sharedBrickMaps.albedoTex,
      sharedBrickMaps.normalTex,
      sharedBrickMaps.roughnessTex,
      backWallGeo,
      backWallMat,
      techBoardTex,
      techBoardGeo,
      techBoardMat,
    );

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);
    gltfLoader.setMeshoptDecoder(MeshoptDecoder);

    let isDisposed = false;
    let shadowTimer = 0;
    let deskPropsRequested = false;
    let loadDeskProps: (() => void) | null = null;
    let pendingModels = 9;
    let revealed = false;

    const finishReveal = () => {
      if (isDisposed || revealed) return;
      revealed = true;
      try {
        renderer.compile(scene, camera);
      } catch {}
      if (!isLowGpu) renderer.shadowMap.needsUpdate = true;
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          if (!isDisposed) setLoaded(true);
        });
      });
    };

    const revealTimeout = window.setTimeout(finishReveal, 12000);

    const markModelDone = () => {
      if (isDisposed || revealed) return;
      pendingModels -= 1;
      if (pendingModels <= 0) {
        window.clearTimeout(revealTimeout);
        finishReveal();
      }
    };

    const scheduleShadowUpdate = () => {
      if (isDisposed || shadowTimer || !revealed) return;
      shadowTimer = window.setTimeout(() => {
        shadowTimer = 0;
        if (!isDisposed && !isLowGpu) renderer.shadowMap.needsUpdate = true;
      }, 80);
    };

    const scheduleDeskProps = () => {
      if (deskPropsRequested || isDisposed) return;
      deskPropsRequested = true;
      if (loadDeskProps)
        queueMicrotask(() => {
          if (!isDisposed && loadDeskProps) loadDeskProps();
        });
    };

    gltfLoader.load(
      '/models/room/modern_bedroom.glb',
      (gltf) => {
        const room = gltf.scene;
        room.updateMatrixWorld(true);
        const tmpPos = new THREE.Vector3();
        room.traverse((child) => {
          if (!(child as THREE.Mesh).isMesh) return;
          const mesh = child as THREE.Mesh;
          const normName = mesh.name.replace(/\s+/g, '_');
          const origMat = mesh.material as THREE.MeshStandardMaterial;
          if (normName.includes('Drawer') || origMat?.name === 'Drawer') {
            const dBox = new THREE.Box3().setFromObject(mesh);
            if (Number.isFinite(dBox.min.y)) {
              const dCenter = dBox.getCenter(new THREE.Vector3());
              homelabRack.group.position.set(Math.max(dCenter.x, 6.45), dBox.min.y, -3.09);
            }
            mesh.visible = false;
            return;
          }
          if (
            normName.includes('Material_0') ||
            origMat?.name === 'Material' ||
            normName.includes('FloorLamp') ||
            origMat?.name === 'FloorLamp' ||
            normName.includes('FloorLight') ||
            origMat?.name === 'FloorLight' ||
            normName.includes('Trim.001') ||
            origMat?.name === 'Trim.001' ||
            normName.includes('Fireplace') ||
            origMat?.name === 'Fireplace' ||
            normName.includes('Fire_0') ||
            origMat?.name === 'Fire'
          ) {
            mesh.visible = false;
            return;
          }
          if (normName.includes('Trim_0') || origMat?.name === 'Trim') {
            const geom = mesh.geometry;
            const posAttr = geom.getAttribute('position');
            const index = geom.getIndex();
            if (posAttr && index) {
              const arr = index.array;
              const kept: number[] = [];
              for (let i = 0; i < arr.length; i += 3) {
                const a = arr[i];
                const b = arr[i + 1];
                const c = arr[i + 2];
                const ya = tmpPos.fromBufferAttribute(posAttr, a).applyMatrix4(mesh.matrixWorld).y;
                const yb = tmpPos.fromBufferAttribute(posAttr, b).applyMatrix4(mesh.matrixWorld).y;
                const yc = tmpPos.fromBufferAttribute(posAttr, c).applyMatrix4(mesh.matrixWorld).y;
                if (ya < 2.2 && yb < 2.2 && yc < 2.2) {
                  kept.push(a, b, c);
                }
              }
              geom.setIndex(kept);
              geom.computeBoundingBox();
              geom.computeBoundingSphere();
            }
          }
          if (normName.includes('Backdrop') || origMat?.name === 'Backdrop') {
            if (origMat?.map) {
              origMat.map.wrapS = THREE.MirroredRepeatWrapping;
              origMat.map.offset.x = -0.15;
              origMat.map.needsUpdate = true;
            }
            return;
          }
          if (normName.includes('Window_0') || origMat?.name === 'Window') {
            const cleanGlassMat = new THREE.MeshStandardMaterial({
              color: 0x1e1b2e,
              transparent: true,
              opacity: 0.18,
              roughness: 0.15,
              metalness: 0.1,
            });
            mesh.material = cleanGlassMat;
            disposables.push(cleanGlassMat);
            return;
          }
          if (normName.includes('Painting_0') || origMat?.name === 'Painting') {
            const singleDarkMat = new THREE.MeshStandardMaterial({
              color: 0x111015,
              roughness: 0.92,
              metalness: 0.05,
            });
            mesh.material = singleDarkMat;
            disposables.push(singleDarkMat);
            return;
          }
          if ((normName.includes('Walls') || origMat?.name === 'Walls') && origMat) {
            origMat.map?.dispose();
            const sideAlbedo = sharedBrickMaps.albedoTex.clone();
            const sideNormal = sharedBrickMaps.normalTex.clone();
            const sideRough = sharedBrickMaps.roughnessTex.clone();
            for (const st of [sideAlbedo, sideNormal, sideRough]) {
              st.rotation = Math.PI / 2;
              st.center.set(0.5, 0.5);
              st.repeat.set(2.2, 2.0);
              st.needsUpdate = true;
              disposables.push(st);
            }
            origMat.map = sideAlbedo;
            origMat.normalMap = sideNormal;
            origMat.normalScale = new THREE.Vector2(0.75, 0.75);
            origMat.roughnessMap = sideRough;
            origMat.roughness = 0.95;
            origMat.metalness = 0.03;
            origMat.needsUpdate = true;
          }
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          if (normName.includes('Mattress') || origMat?.name === 'Mattress') {
            const mBox = new THREE.Box3().setFromObject(mesh);
            const mCenter = mBox.getCenter(new THREE.Vector3());
            const mSize = mBox.getSize(new THREE.Vector3());
            albumBasePos.set(mBox.min.x + mSize.x * 0.66, mBox.max.y + 0.002, mCenter.z - 0.34);
            albumGroup.position.copy(albumBasePos);
            albumPinObj.position.set(albumBasePos.x, albumBasePos.y + 0.19, albumBasePos.z);
            remoteBasePos.set(mBox.min.x + mSize.x * 0.72, mBox.max.y + 0.002, mCenter.z + 0.38);
            remoteGroup.position.copy(remoteBasePos);
            remotePinObj.position.set(remoteBasePos.x, remoteBasePos.y + 0.17, remoteBasePos.z);
          }
        });
        if (isDisposed) return;
        const roomBox = new THREE.Box3().setFromObject(room);
        if (Number.isFinite(roomBox.max.x)) {
          backWallGroup.position.x = roomBox.max.x - 0.015;
        }
        scene.add(room);
        scheduleDeskProps();
        markModelDone();
      },
      undefined,
      () => {
        if (isDisposed) return;
        scheduleDeskProps();
        markModelDone();
      },
    );

    const lampPivot = new THREE.Group();
    lampPivot.position.set(1.03, 0.46, 2.74);

    const lampBaseGeo = new THREE.CylinderGeometry(0.22, 0.23, 0.045, 36);
    const lampPoleMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.45,
      metalness: 0.6,
    });
    const lampBase = new THREE.Mesh(lampBaseGeo, lampPoleMat);
    lampBase.position.y = 0.0225;
    lampBase.castShadow = true;
    lampBase.receiveShadow = true;
    lampPivot.add(lampBase);

    const lampPoleGeo = new THREE.CylinderGeometry(0.018, 0.018, 1.62, 16);
    const lampPole = new THREE.Mesh(lampPoleGeo, lampPoleMat);
    lampPole.position.y = 0.85;
    lampPole.castShadow = true;
    lampPivot.add(lampPole);

    const spiralPoints: THREE.Vector3[] = [];
    const spiralSteps = 72;
    for (let i = 0; i <= spiralSteps; i++) {
      const tNorm = i / spiralSteps;
      const angle = tNorm * Math.PI * 3.1;
      const radius = 0.075 * Math.sin(tNorm * Math.PI);
      const y = 0.08 + tNorm * 1.62;
      spiralPoints.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }
    const spiralCurve = new THREE.CatmullRomCurve3(spiralPoints);
    const spiralGeo = new THREE.TubeGeometry(spiralCurve, 96, 0.016, 12, false);
    const spiralLedMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 1.85,
      roughness: 0.25,
      toneMapped: false,
    });
    const spiralLedMesh = new THREE.Mesh(spiralGeo, spiralLedMat);
    lampPivot.add(spiralLedMesh);
    scene.add(lampPivot);

    const lampLedMats: THREE.MeshStandardMaterial[] = [spiralLedMat];

    const padGeo = new THREE.CylinderGeometry(0.28, 0.3, 0.012, 32);
    const padMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.2 });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(1.03, 0.466, 2.74);
    pad.receiveShadow = true;
    scene.add(pad);

    const floorLampLight = new THREE.PointLight(0xffffff, 2.8, 6.2);
    floorLampLight.position.set(1.22, 1.55, 2.55);
    scene.add(floorLampLight);

    disposables.push(lampBaseGeo, lampPoleGeo, lampPoleMat, spiralGeo, spiralLedMat, padGeo, padMat);

    const ceilingLampGroup = new THREE.Group();
    ceilingLampGroup.position.set(2.45, 3.695, 0.0);

    const cFrameMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.4,
      metalness: 0.55,
    });
    const cLedMat = new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xfff7ed,
      emissiveIntensity: 1.5,
      roughness: 0.3,
      toneMapped: false,
    });

    const addCeilingModule = (
      w: number,
      d: number,
      h: number,
      ox: number,
      oz: number,
      yDrop: number,
    ) => {
      const outerGeo = new THREE.BoxGeometry(w, h, d);
      const outer = new THREE.Mesh(outerGeo, cFrameMat);
      outer.position.set(ox, -h / 2 - yDrop, oz);
      ceilingLampGroup.add(outer);

      const innerGeo = new THREE.BoxGeometry(w - 0.08, 0.015, d - 0.08);
      const inner = new THREE.Mesh(innerGeo, cLedMat);
      inner.position.set(ox, -h - yDrop - 0.002, oz);
      ceilingLampGroup.add(inner);
      disposables.push(outerGeo, innerGeo);
    };

    addCeilingModule(0.95, 1.15, 0.045, 0.0, 0.0, 0.0);
    addCeilingModule(0.62, 0.72, 0.04, 0.14, 0.24, 0.025);
    addCeilingModule(0.46, 0.52, 0.035, -0.16, -0.26, 0.045);

    scene.add(ceilingLampGroup);
    disposables.push(cFrameMat, cLedMat);

    const ceilingPoint = new THREE.PointLight(0xfff7ed, 2.8, 8.5);
    ceilingPoint.position.set(2.45, 3.25, 0.0);
    scene.add(ceilingPoint);

    const deskGroup = new THREE.Group();
    const DESK_X = 1.2;
    const DESK_Y = 0.46;
    const DESK_Z = -3.05;
    const DESK_W = 1.48;
    const DESK_H = 0.76;
    const DESK_D = 0.72;
    const SLAB_T = 0.055;

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x3b2e28,
      roughness: 0.72,
      metalness: 0.05,
    });

    const legShape = new THREE.Shape();
    const hw = DESK_D / 2;
    const rOuter = 0.05;
    legShape.moveTo(-hw, 0);
    legShape.lineTo(hw, 0);
    legShape.lineTo(hw, DESK_H - rOuter);
    legShape.quadraticCurveTo(hw, DESK_H, hw - rOuter, DESK_H);
    legShape.lineTo(-hw + rOuter, DESK_H);
    legShape.quadraticCurveTo(-hw, DESK_H, -hw, DESK_H - rOuter);
    legShape.closePath();

    const holePath = new THREE.Path();
    const hhW = 0.2;
    const holeBot = 0.11;
    const holeTop = 0.56;
    const hr = 0.035;
    holePath.moveTo(-hhW + hr, holeBot);
    holePath.lineTo(hhW - hr, holeBot);
    holePath.quadraticCurveTo(hhW, holeBot, hhW, holeBot + hr);
    holePath.lineTo(hhW, holeTop - hr);
    holePath.quadraticCurveTo(hhW, holeTop, hhW - hr, holeTop);
    holePath.lineTo(-hhW + hr, holeTop);
    holePath.quadraticCurveTo(-hhW, holeTop, -hhW, holeTop - hr);
    holePath.lineTo(-hhW, holeBot + hr);
    holePath.quadraticCurveTo(-hhW, holeBot, -hhW + hr, holeBot);
    legShape.holes.push(holePath);

    const legGeo = new THREE.ExtrudeGeometry(legShape, {
      depth: SLAB_T,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 4,
    });
    legGeo.rotateY(Math.PI / 2);

    const leftLeg = new THREE.Mesh(legGeo, woodMat);
    leftLeg.position.set(DESK_X - DESK_W / 2, DESK_Y, DESK_Z);
    leftLeg.castShadow = true;
    leftLeg.receiveShadow = true;
    deskGroup.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, woodMat);
    rightLeg.position.set(DESK_X + DESK_W / 2 - SLAB_T, DESK_Y, DESK_Z);
    rightLeg.castShadow = true;
    rightLeg.receiveShadow = true;
    deskGroup.add(rightLeg);

    const topGeo = new THREE.BoxGeometry(DESK_W + 0.016, SLAB_T, DESK_D + 0.016);
    const topMesh = new THREE.Mesh(topGeo, woodMat);
    topMesh.position.set(DESK_X, DESK_Y + DESK_H - SLAB_T / 2, DESK_Z);
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    deskGroup.add(topMesh);

    const matGeo = new THREE.BoxGeometry(0.72, 0.004, 0.36);
    const matMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 });
    const deskMat = new THREE.Mesh(matGeo, matMat);
    deskMat.position.set(DESK_X - 0.14, DESK_Y + DESK_H + 0.002, DESK_Z + 0.04);
    deskMat.receiveShadow = true;
    deskGroup.add(deskMat);
    scene.add(deskGroup);

    const deskTopY = DESK_Y + DESK_H;
    const deskProps = createDeskProps({ deskX: DESK_X, deskTopY, deskZ: DESK_Z });
    deskGroup.add(deskProps.group);
    disposables.push(...deskProps.disposables);
    const placeDeskItem = (
      url: string,
      targetMaxSize: number,
      pos: { x: number; y: number; z: number },
      rotY = 0,
    ) => {
      gltfLoader.load(url, (gltf) => {
        const obj = gltf.scene;
        const b = new THREE.Box3().setFromObject(obj);
        const s = b.getSize(new THREE.Vector3());
        const m = Math.max(s.x, s.y, s.z, 0.001);
        obj.scale.setScalar(targetMaxSize / m);
        obj.rotation.y = rotY;
        obj.updateMatrixWorld(true);
        const sb = new THREE.Box3().setFromObject(obj);
        const c = sb.getCenter(new THREE.Vector3());
        obj.position.set(pos.x - c.x, pos.y - sb.min.y, pos.z - c.z);
        obj.traverse((ch) => {
          if ((ch as THREE.Mesh).isMesh) {
            ch.castShadow = true;
            ch.receiveShadow = true;
          }
        });
        scene.add(obj);
        scheduleShadowUpdate();
        markModelDone();
      },
      undefined,
      markModelDone);
    };

    const speakerGroup = new THREE.Group();
    const speakerPos = { x: DESK_X - 0.54, y: deskTopY, z: DESK_Z - 0.14 };
    speakerGroup.position.set(speakerPos.x, speakerPos.y, speakerPos.z);
    speakerGroup.rotation.y = 0.28;
    scene.add(speakerGroup);

    const speakerPinDiv = document.createElement('div');
    speakerPinDiv.className = 'pointer-events-auto select-none';
    const speakerPinObj = new CSS3DObject(speakerPinDiv);
    speakerPinObj.position.set(speakerPos.x, speakerPos.y + 0.22, speakerPos.z);
    speakerPinObj.scale.setScalar(0.0022);
    cssScene.add(speakerPinObj);
    setSpeakerHotspotTarget(speakerPinDiv);

    const speakerAudio = new SpeakerAudioController();
    speakerAudioRef.current = speakerAudio;

    loadDeskProps = () => {
      placeDeskItem(
        '/models/room/chair.glb',
        0.78,
        { x: DESK_X - 0.14, y: DESK_Y, z: DESK_Z + 0.78 },
        Math.PI,
      );
      placeDeskItem(
        '/models/room/laptop.glb',
        0.42,
        { x: DESK_X - 0.14, y: deskTopY + 0.004, z: DESK_Z - 0.12 },
        0.05,
      );
      placeDeskItem(
        '/models/room/keyboard.glb',
        0.33,
        { x: DESK_X - 0.14, y: deskTopY + 0.004, z: DESK_Z + 0.14 },
        0,
      );
      placeDeskItem(
        '/models/room/soldering.glb',
        0.25,
        { x: DESK_X + 0.42, y: deskTopY, z: DESK_Z - 0.08 },
        -0.35,
      );
      placeDeskItem(
        '/models/room/esp32.glb',
        0.075,
        { x: DESK_X + 0.36, y: deskTopY, z: DESK_Z + 0.16 },
        0.25,
      );

      gltfLoader.load('/models/room/retro_speaker.glb', (gltf) => {
        if (isDisposed) return;
        const spk = gltf.scene;
        const b = new THREE.Box3().setFromObject(spk);
        const s = b.getSize(new THREE.Vector3());
        const m = Math.max(s.x, s.y, s.z, 0.001);
        spk.scale.setScalar(0.185 / m);
        const b2 = new THREE.Box3().setFromObject(spk);
        const c2 = b2.getCenter(new THREE.Vector3());
        spk.position.set(-c2.x, -b2.min.y, -c2.z);
        spk.traverse((ch) => {
          if ((ch as THREE.Mesh).isMesh) {
            const m = ch as THREE.Mesh;
            m.castShadow = true;
            m.receiveShadow = true;
            const mat = m.material as THREE.MeshStandardMaterial | undefined;
            if (mat && 'envMapIntensity' in mat) {
              mat.envMapIntensity = 0.28;
              mat.needsUpdate = true;
            }
          }
        });
        speakerGroup.add(spk);
        scheduleShadowUpdate();
        markModelDone();
      },
      undefined,
      markModelDone);

      gltfLoader.load('/models/room/rack_plant.glb', (gltf) => {
        if (isDisposed) return;
        const plant = gltf.scene;
        const b = new THREE.Box3().setFromObject(plant);
        const s = b.getSize(new THREE.Vector3());
        const m = Math.max(s.x, s.y, s.z, 0.001);
        plant.scale.setScalar(0.66 / m);
        const b2 = new THREE.Box3().setFromObject(plant);
        const c2 = b2.getCenter(new THREE.Vector3());
        plant.position.set(-c2.x + 0.02, 1.78 - b2.min.y, -c2.z + 0.02);
        plant.rotation.y = -0.35;
        plant.traverse((ch) => {
          if ((ch as THREE.Mesh).isMesh) {
            const mesh = ch as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
            if (mat && 'envMapIntensity' in mat) {
              mat.envMapIntensity = 0.35;
              mat.needsUpdate = true;
            }
          }
        });
        homelabRack.group.add(plant);
        scheduleShadowUpdate();
        markModelDone();
      },
      undefined,
      markModelDone);

      gltfLoader.load('/models/room/corner_palm.glb', (gltf) => {
        if (isDisposed) return;
        const palm = gltf.scene;
        const b = new THREE.Box3().setFromObject(palm);
        const s = b.getSize(new THREE.Vector3());
        const m = Math.max(s.x, s.y, s.z, 0.001);
        palm.scale.setScalar(1.32 / m);
        palm.rotation.y = -2.35;
        palm.updateMatrixWorld(true);
        const b2 = new THREE.Box3().setFromObject(palm);
        const c2 = b2.getCenter(new THREE.Vector3());
        const targetX = backWallGroup.position.x - (b2.max.x - c2.x) - 0.02;
        const targetZ = 3.44 - (b2.max.z - c2.z) - 0.02;
        palm.position.set(targetX - c2.x, 0.46 - b2.min.y, targetZ - c2.z);
        palm.traverse((ch) => {
          if ((ch as THREE.Mesh).isMesh) {
            const mesh = ch as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
            if (mat && 'envMapIntensity' in mat) {
              mat.envMapIntensity = 0.35;
              mat.needsUpdate = true;
            }
          }
        });
        scene.add(palm);
        scheduleShadowUpdate();
        markModelDone();
      },
      undefined,
      markModelDone);
    };
    if (deskPropsRequested) {
      scheduleDeskProps();
    }

    const deskSpotLight = new THREE.PointLight(0xfff7ed, 2.2, 4.5);
    deskSpotLight.position.set(DESK_X, deskTopY + 0.75, DESK_Z + 0.25);
    scene.add(deskSpotLight);

    disposables.push(woodMat, legGeo, topGeo, matGeo, matMat);

    const homelabRack = createHomelabRack();
    homelabRack.group.position.set(6.45, 0.46, -3.09);
    scene.add(homelabRack.group);
    disposables.push(...homelabRack.disposables);

    const coderTex = createCoderWallTexture(locale, renderer.capabilities.getMaxAnisotropy());
    const coderMat = new THREE.MeshBasicMaterial({
      map: coderTex,
      transparent: true,
      toneMapped: false,
    });
    coderMeshMatRef.current = coderMat;
    const coderGeo = new THREE.PlaneGeometry(3.95, 2.25);
    const coderMesh = new THREE.Mesh(coderGeo, coderMat);
    coderMesh.position.set(3.85, 2.25, -3.41);
    coderMesh.rotation.y = 0;
    scene.add(coderMesh);
    disposables.push(coderTex, coderMat, coderGeo);

    const initPath = typeof window !== 'undefined' ? window.location.pathname : `/${locale}/`;
    const embroidered = createEmbroideredCurtainMaps(locale, socials, initPath, {
      isMobile,
      anisotropy: renderer.capabilities.getMaxAnisotropy(),
      logoImage: logoImgRef.current,
    });
    curtainRegionsRef.current = embroidered.regions;

    const curtainGeo = new THREE.PlaneGeometry(5.55, 2.82, 36, 18);
    const curtainPosAttr = curtainGeo.getAttribute('position') as THREE.BufferAttribute;
    const curtainUvAttr = curtainGeo.getAttribute('uv') as THREE.BufferAttribute;
    const curtainBasePos = new Float32Array(curtainPosAttr.array);
    const curtainMat = new THREE.MeshStandardMaterial({
      map: embroidered.albedoTex,
      normalMap: embroidered.normalTex,
      normalScale: new THREE.Vector2(1.45, 1.45),
      roughnessMap: embroidered.roughnessTex,
      roughness: 1.0,
      metalness: 0.04,
      transparent: true,
      opacity: 0.96,
      alphaTest: 0.02,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    curtainMatRef.current = curtainMat;
    const curtainMesh = new THREE.Mesh(curtainGeo, curtainMat);
    curtainMesh.position.set(0.62, 2.08, 0.0);
    curtainMesh.rotation.y = Math.PI / 2;
    scene.add(curtainMesh);

    const sunsetBackLight = new THREE.PointLight(0xfb923c, 2.2, 6.5);
    sunsetBackLight.position.set(0.25, 2.15, 0.0);
    scene.add(sunsetBackLight);

    const curtainRodGeo = new THREE.CylinderGeometry(0.016, 0.016, 5.75, 16);
    const curtainRodMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.7,
    });
    const curtainRod = new THREE.Mesh(curtainRodGeo, curtainRodMat);
    curtainRod.rotation.x = Math.PI / 2;
    curtainRod.position.set(0.62, 3.5, 0.0);
    scene.add(curtainRod);

    const curtainRollerGeo = new THREE.CylinderGeometry(0.022, 0.022, 5.56, 18);
    const curtainRollerMat = new THREE.MeshStandardMaterial({
      color: 0xc8bca8,
      roughness: 0.85,
      metalness: 0.04,
    });
    const curtainRoller = new THREE.Mesh(curtainRollerGeo, curtainRollerMat);
    curtainRoller.rotation.x = Math.PI / 2;
    curtainRoller.position.set(0.62, 3.49, 0.0);
    scene.add(curtainRoller);
    disposables.push(
      curtainRollerGeo,
      curtainRollerMat,
      embroidered.albedoTex,
      embroidered.normalTex,
      embroidered.roughnessTex,
      curtainGeo,
      curtainMat,
      curtainRodGeo,
      curtainRodMat,
    );

    const albumBasePos = new THREE.Vector3(2.35, 0.92, -0.34);
    const albumGroup = new THREE.Group();
    albumGroup.position.copy(albumBasePos);
    albumGroup.rotation.y = 0.36;

    const albumCoverTex = createBedAlbumTexture(locale);
    const albumCoverMat = new THREE.MeshStandardMaterial({
      map: albumCoverTex,
      roughness: 0.58,
      metalness: 0.08,
      emissive: new THREE.Color(0xf97316),
      emissiveIntensity: 0,
    });
    albumCoverMatRef.current = albumCoverMat;
    const albumLeatherMat = new THREE.MeshStandardMaterial({
      color: 0x6b2710,
      roughness: 0.65,
      metalness: 0.08,
    });
    const albumPagesMat = new THREE.MeshStandardMaterial({
      color: 0xf5efe4,
      roughness: 0.9,
      metalness: 0.0,
    });
    const albumRibbonMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.5,
    });

    const bottomCoverGeo = new THREE.BoxGeometry(0.34, 0.006, 0.44);
    const bottomCover = new THREE.Mesh(bottomCoverGeo, albumLeatherMat);
    bottomCover.position.y = 0.003;
    bottomCover.castShadow = true;
    bottomCover.receiveShadow = true;
    albumGroup.add(bottomCover);

    const pagesGeo = new THREE.BoxGeometry(0.315, 0.024, 0.415);
    const pagesMesh = new THREE.Mesh(pagesGeo, albumPagesMat);
    pagesMesh.position.set(0.006, 0.018, 0);
    pagesMesh.castShadow = true;
    albumGroup.add(pagesMesh);

    const spineGeo = new THREE.BoxGeometry(0.02, 0.036, 0.442);
    const spineMesh = new THREE.Mesh(spineGeo, albumLeatherMat);
    spineMesh.position.set(-0.165, 0.018, 0);
    spineMesh.castShadow = true;
    albumGroup.add(spineMesh);

    const topCoverGeo = new THREE.BoxGeometry(0.34, 0.007, 0.44);
    const topCoverMats = [
      albumLeatherMat,
      albumLeatherMat,
      albumCoverMat,
      albumLeatherMat,
      albumLeatherMat,
      albumLeatherMat,
    ];
    const topCover = new THREE.Mesh(topCoverGeo, topCoverMats);
    topCover.position.y = 0.0335;
    topCover.castShadow = true;
    topCover.receiveShadow = true;
    albumGroup.add(topCover);

    const ribbonGeo = new THREE.BoxGeometry(0.018, 0.002, 0.07);
    const ribbonMesh = new THREE.Mesh(ribbonGeo, albumRibbonMat);
    ribbonMesh.position.set(0.06, 0.005, 0.245);
    ribbonMesh.rotation.y = 0.14;
    albumGroup.add(ribbonMesh);

    scene.add(albumGroup);
    disposables.push(
      albumCoverTex,
      albumCoverMat,
      albumLeatherMat,
      albumPagesMat,
      albumRibbonMat,
      bottomCoverGeo,
      pagesGeo,
      spineGeo,
      topCoverGeo,
      ribbonGeo,
    );

    const remoteBasePos = new THREE.Vector3(2.55, 0.92, 0.38);
    const remoteGroup = new THREE.Group();
    remoteGroup.position.copy(remoteBasePos);
    remoteGroup.rotation.y = -0.28;

    const remoteBodyMat = new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      roughness: 0.42,
      metalness: 0.22,
      emissive: new THREE.Color(0xf97316),
      emissiveIntensity: 0,
    });
    const remoteWellMat = new THREE.MeshStandardMaterial({
      color: 0x0c0a09,
      roughness: 0.6,
      metalness: 0.1,
    });
    const remoteBtnMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.35,
      metalness: 0.15,
      emissive: new THREE.Color(0xf97316),
      emissiveIntensity: 0.5,
    });

    const remoteBodyGeo = new THREE.BoxGeometry(0.088, 0.022, 0.21);
    const remoteBody = new THREE.Mesh(remoteBodyGeo, remoteBodyMat);
    remoteBody.position.y = 0.011;
    remoteBody.castShadow = true;
    remoteBody.receiveShadow = true;
    remoteGroup.add(remoteBody);

    const remoteWellGeo = new THREE.BoxGeometry(0.064, 0.004, 0.08);
    const remoteWell = new THREE.Mesh(remoteWellGeo, remoteWellMat);
    remoteWell.position.set(0, 0.023, -0.025);
    remoteGroup.add(remoteWell);

    const remoteBtnGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.008, 24);
    const remoteBtn = new THREE.Mesh(remoteBtnGeo, remoteBtnMat);
    remoteBtn.position.set(0, 0.027, -0.025);
    remoteGroup.add(remoteBtn);

    const remoteIrGeo = new THREE.SphereGeometry(0.005, 12, 12);
    const remoteIr = new THREE.Mesh(remoteIrGeo, remoteBtnMat);
    remoteIr.position.set(-0.022, 0.024, -0.085);
    remoteGroup.add(remoteIr);

    scene.add(remoteGroup);
    disposables.push(
      remoteBodyMat,
      remoteWellMat,
      remoteBtnMat,
      remoteBodyGeo,
      remoteWellGeo,
      remoteBtnGeo,
      remoteIrGeo,
    );

    let targetProgress = 0;
    let currentProgress = 0;
    let lastReportedBeat = 0;

    let isDragging = false;
    let isPanning = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragStartYaw = 0;
    let dragStartPitch = 0;
    let panStartX = 0;
    let panStartY = 0;
    const targetPan = new THREE.Vector3();
    const smoothPan = new THREE.Vector3();
    const panStartVec = new THREE.Vector3();
    const panRightVec = new THREE.Vector3();
    const panUpVec = new THREE.Vector3();
    let targetYaw = 0;
    let targetPitch = 0;
    let smoothYaw = 0;
    let smoothPitch = 0;
    let targetZoom = 0;
    let smoothZoom = 0;
    let isAlbumHovered = false;
    let isRemoteHovered = false;
    let isSpeakerHovered = false;
    let isLightHovered = false;
    let isRackHovered = false;
    let albumHoverMix = 0;
    let remoteHoverMix = 0;
    let pointerDownClientX = 0;
    let pointerDownClientY = 0;
    const curtainTrails: Array<{ u: number; v: number; strength: number; age: number }> = [];
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    jumpToBeatRef.current = (idx: number) => {
      const beat = STORY_BEATS[idx];
      if (!beat) return;
      targetProgress = beat.stop;
      targetZoom = 0;
      targetPan.set(0, 0, 0);
      const twoPi = Math.PI * 2;
      const wrapped = ((((targetYaw + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
      smoothYaw = ((((smoothYaw + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
      targetYaw = wrapped * 0.0;
      targetPitch = 0;
    };

    const hitTestAlbum = (clientX: number, clientY: number) => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.intersectObjects(albumGroup.children, false).length > 0;
    };

    const hitTestRemote = (clientX: number, clientY: number) => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.intersectObjects(remoteGroup.children, false).length > 0;
    };

    const hitTestSpeaker = (clientX: number, clientY: number): boolean => {
      if (speakerGroup.children.length === 0) return false;
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.intersectObjects(speakerGroup.children, true).length > 0;
    };

    const hitTestFloorLamp = (clientX: number, clientY: number): boolean => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.intersectObjects(lampPivot.children, true).length > 0;
    };

    const hitTestCeilingLamp = (clientX: number, clientY: number): boolean => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.intersectObjects(ceilingLampGroup.children, true).length > 0;
    };

    const hitTestRack = (clientX: number, clientY: number): boolean => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.intersectObjects(homelabRack.doorMeshes, true).length > 0;
    };

    let isCurtainBtnHovered = false;

    const hitTestCurtain = (
      clientX: number,
      clientY: number,
      emitRipple = true,
    ): CurtainHitRegion | null => {
      if (!curtainMesh.visible || curtainRolledRef.current) return null;
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(curtainMesh, false);
      if (hits.length > 0 && hits[0].uv) {
        const u = hits[0].uv.x;
        const v = hits[0].uv.y;
        if (emitRipple) {
          const last = curtainTrails[curtainTrails.length - 1];
          if (!last || Math.hypot(u - last.u, v - last.v) > 0.02 || last.age > 0.08) {
            curtainTrails.push({ u, v, strength: 1.0, age: 0 });
            if (curtainTrails.length > 8) curtainTrails.shift();
          } else {
            last.u = u;
            last.v = v;
            last.strength = 1.0;
            last.age = 0;
          }
        }
        const px = u * 2048;
        const py = (1 - v) * 1024;
        for (const r of curtainRegionsRef.current) {
          if (px >= r.x0 && px <= r.x1 && py >= r.y0 && py <= r.y1) {
            return r;
          }
        }
      }
      return null;
    };

    host.style.cursor = 'grab';
    host.style.touchAction = 'none';
    host.style.userSelect = 'none';
    host.style.webkitUserSelect = 'none';

    let touchScrollActive = false;
    let touchLastY = 0;
    let pinchStartDist = 0;
    let pinchStartZoom = 0;

    const getTouchDist = (t: TouchList) =>
      Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

    const onTouchStart = (e: TouchEvent) => {
      if (modalOpenRef.current || isInteractiveTarget(e.target)) return;
      if (e.touches.length === 2) {
        touchScrollActive = false;
        pinchStartDist = getTouchDist(e.touches);
        pinchStartZoom = targetZoom;
      } else if (e.touches.length === 1) {
        touchScrollActive = true;
        touchLastY = e.touches[0].clientY;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (modalOpenRef.current) return;
      if (e.touches.length === 2 && pinchStartDist > 0) {
        e.preventDefault();
        const dist = getTouchDist(e.touches);
        targetZoom = Math.max(-3.2, Math.min(4.2, pinchStartZoom + (dist - pinchStartDist) * 0.012));
      } else if (e.touches.length === 1 && touchScrollActive) {
        e.preventDefault();
        const y = e.touches[0].clientY;
        const dy = touchLastY - y;
        touchLastY = y;

        targetProgress = Math.max(0, Math.min(1, targetProgress + dy * 0.0014));
        targetYaw = 0;
        targetPitch = 0;
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) pinchStartDist = 0;
      if (e.touches.length === 0) touchScrollActive = false;
    };

    const isInteractiveTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false;
      return Boolean(target.closest('a, button, input, textarea, select, [role="button"]'));
    };

    const onDragStart = (e: DragEvent) => {
      e.preventDefault();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        pointerDownClientX = e.clientX;
        pointerDownClientY = e.clientY;
        isDragging = true;
        return;
      }
      if (isInteractiveTarget(e.target)) return;
      if (e.button === 1) {
        e.preventDefault();
        isPanning = true;
        panStartX = e.clientX;
        panStartY = e.clientY;
        panStartVec.copy(targetPan);
        host.style.cursor = 'move';
        try {
          host.setPointerCapture(e.pointerId);
        } catch {}
        return;
      }
      if (e.button !== 0) return;
      e.preventDefault();
      isDragging = true;
      pointerDownClientX = e.clientX;
      pointerDownClientY = e.clientY;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragStartYaw = targetYaw;
      dragStartPitch = targetPitch;
      host.style.cursor = 'grabbing';
      try {
        host.setPointerCapture(e.pointerId);
      } catch {}
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isPanning) {
        if ((e.buttons & 4) === 0 && e.pointerType === 'mouse') {
          isPanning = false;
          host.style.cursor = 'grab';
          return;
        }
        const dx = e.clientX - panStartX;
        const dy = e.clientY - panStartY;
        panRightVec.crossVectors(forwardVec, worldUp).normalize();
        panUpVec.crossVectors(panRightVec, forwardVec).normalize();
        targetPan
          .copy(panStartVec)
          .addScaledVector(panRightVec, -dx * 0.0042)
          .addScaledVector(panUpVec, dy * 0.0042);
        targetPan.x = Math.max(-2.8, Math.min(2.8, targetPan.x));
        targetPan.y = Math.max(-1.0, Math.min(1.0, targetPan.y));
        targetPan.z = Math.max(-2.8, Math.min(2.8, targetPan.z));
        return;
      }
      if (!isDragging || e.pointerType === 'touch') {
        const curtainHit = !isInteractiveTarget(e.target)
          ? hitTestCurtain(e.clientX, e.clientY, true)
          : null;
        const albumHit = !isInteractiveTarget(e.target) && hitTestAlbum(e.clientX, e.clientY);
        const remoteHit = !isInteractiveTarget(e.target) && hitTestRemote(e.clientX, e.clientY);
        const speakerHit = !isInteractiveTarget(e.target) && hitTestSpeaker(e.clientX, e.clientY);
        const lightHit =
          !isInteractiveTarget(e.target) &&
          (hitTestFloorLamp(e.clientX, e.clientY) || hitTestCeilingLamp(e.clientX, e.clientY));
        const rackHit = !isInteractiveTarget(e.target) && hitTestRack(e.clientX, e.clientY);
        const btnHit = Boolean(curtainHit);
        if (
          albumHit !== isAlbumHovered ||
          remoteHit !== isRemoteHovered ||
          speakerHit !== isSpeakerHovered ||
          lightHit !== isLightHovered ||
          rackHit !== isRackHovered ||
          btnHit !== isCurtainBtnHovered
        ) {
          isAlbumHovered = albumHit;
          isRemoteHovered = remoteHit;
          isSpeakerHovered = speakerHit;
          isLightHovered = lightHit;
          isRackHovered = rackHit;
          isCurtainBtnHovered = btnHit;
          setAlbumHovered(albumHit);
          setRemoteHovered(remoteHit);
          host.style.cursor =
            albumHit || remoteHit || speakerHit || lightHit || rackHit || btnHit ? 'pointer' : 'grab';
        }
        return;
      }

      if ((e.buttons & 1) === 0 && e.pointerType === 'mouse') {
        isDragging = false;
        host.style.cursor =
          isAlbumHovered || isRemoteHovered || isSpeakerHovered || isLightHovered || isRackHovered
            ? 'pointer'
            : 'grab';
        return;
      }
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      const yawSens = 2.6 / Math.max(window.innerWidth, 480);
      const pitchSens = 1.6 / Math.max(window.innerHeight, 480);

      targetYaw = dragStartYaw - dx * yawSens;
      targetPitch = Math.max(-0.95, Math.min(0.95, dragStartPitch + dy * pitchSens));
    };

    const onPointerUp = (e?: PointerEvent) => {
      if (isPanning) {
        isPanning = false;
        host.style.cursor = 'grab';
        return;
      }
      if (!isDragging) return;
      isDragging = false;
      const distMoved = e
        ? Math.hypot(e.clientX - pointerDownClientX, e.clientY - pointerDownClientY)
        : 999;
      if (e && distMoved < 6) {
        const curtainHit = hitTestCurtain(e.clientX, e.clientY, false);
        if (hitTestAlbum(e.clientX, e.clientY)) {
          setChroniclesOpen(true);
        } else if (hitTestRemote(e.clientX, e.clientY)) {
          setRemoteOpen(true);
        } else if (hitTestSpeaker(e.clientX, e.clientY)) {
          const nextPlaying = speakerAudio.toggle();
          setSpeakerPlaying(nextPlaying);
        } else if (hitTestFloorLamp(e.clientX, e.clientY)) {
          setFloorLampOn((prev) => !prev);
        } else if (hitTestCeilingLamp(e.clientX, e.clientY)) {
          setCeilingLightOn((prev) => !prev);
        } else if (hitTestRack(e.clientX, e.clientY)) {
          homelabRack.toggleDoor();
          shadowDirtyFrames = 45;
        } else if (curtainHit) {
          const act = curtainHit.action;
          if (act.type === 'chronicles') {
            setChroniclesOpen(true);
          } else if (act.type === 'beat') {
            jumpToBeatRef.current(act.index);
          } else if (act.type === 'external') {
            const safeHref = sanitizeSafeUrl(act.href, false);
            if (safeHref) window.open(safeHref, '_blank', 'noopener,noreferrer');
          } else if (act.type === 'href') {
            const safeNav = sanitizeSafeUrl(act.href, true);
            if (safeNav) window.location.assign(safeNav);
          }
        } else {
          const rect = host.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(pointerNdc, camera);
            if (raycaster.intersectObject(coderMesh, false).length > 0) {
              jumpToBeatRef.current(1);
            }
          }
        }
      }
      host.style.cursor = isAlbumHovered || isCurtainBtnHovered ? 'pointer' : 'grab';
      if (e) {
        try {
          if (host.hasPointerCapture(e.pointerId)) {
            host.releasePointerCapture(e.pointerId);
          }
        } catch {}
      }
    };

    const onWheelZoom = (e: WheelEvent) => {
      if (modalOpenRef.current) return;
      e.preventDefault();
      targetZoom = Math.max(-3.2, Math.min(4.2, targetZoom - e.deltaY * 0.0028));
    };

    const onWindowBlur = () => {
      onPointerUp();
    };

    host.addEventListener('dragstart', onDragStart);
    host.addEventListener('pointerdown', onPointerDown);
    host.addEventListener('touchstart', onTouchStart, { passive: true });
    host.addEventListener('touchmove', onTouchMove, { passive: false });
    host.addEventListener('touchend', onTouchEnd, { passive: true });
    host.addEventListener('wheel', onWheelZoom, { passive: false });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('blur', onWindowBlur);

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth;
      const h = Math.max(host.clientHeight, 1);
      const mobileNow = window.innerWidth < 768;
      camera.fov = mobileNow ? 58 : 46;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      cssRenderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    const clock = new THREE.Clock();
    const lookTarget = new THREE.Vector3();
    const forwardVec = new THREE.Vector3();
    const rightVec = new THREE.Vector3();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const coolWhiteColor = new THREE.Color(0xffffff);
    const warmAmberColor = new THREE.Color(0xfbbf24);
    const offLampColor = new THREE.Color(0x3f3f46);
    const currentLampColor = new THREE.Color();
    let introElapsed = 0;
    let lampColorTime = 0;
    let ceilingMix = ceilingLightOnRef.current ? 1 : 0;
    let floorLampMix = floorLampOnRef.current ? 1 : 0;
    let curtainRollMix = curtainRolledRef.current ? 1 : 0;
    let shadowDirtyFrames = 10;
    let lastReportedProgress = -1;
    let curtainAccum = 1;
    let cssRenderCountdown = 4;
    const prevCamMatrix = new THREE.Matrix4();

    const animate = () => {
      raf = window.requestAnimationFrame(animate);
      if (typeof document !== 'undefined' && document.hidden) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      introElapsed += dt;
      currentProgress += (targetProgress - currentProgress) * (1 - Math.exp(-8 * dt));

      ceilingMix += ((ceilingLightOnRef.current ? 1 : 0) - ceilingMix) * (1 - Math.exp(-6 * dt));
      if (!ceilingLightOnRef.current && ceilingMix < 0.002) ceilingMix = 0;
      floorLampMix += ((floorLampOnRef.current ? 1 : 0) - floorLampMix) * (1 - Math.exp(-6 * dt));
      if (!floorLampOnRef.current && floorLampMix < 0.002) floorLampMix = 0;

      const ambientMix = Math.max(ceilingMix, floorLampMix * 0.35);
      hemi.intensity = 0.22 + (1.35 - 0.22) * ambientMix;
      deskKey.intensity = 0.12 + (1.45 - 0.12) * ceilingMix;
      wallSoftLight.intensity = 2.4 * ceilingMix;
      framePoint.intensity = 0.35 + (3.8 - 0.35) * ceilingMix;
      ceilingPoint.intensity = 2.8 * ceilingMix;
      deskSpotLight.intensity = 2.2 * ceilingMix;
      backWallLight.intensity = 2.0 * ceilingMix;
      cLedMat.emissiveIntensity = 1.5 * ceilingMix;
      scene.environmentIntensity = 0.25 + 0.75 * ambientMix;

      if (lampPivot && floorLampMix > 0) {
        lampPivot.rotation.y += dt * 0.42 * floorLampMix;
      }
      lampColorTime += dt * floorLampMix;
      const warmMix = 0.5 + 0.5 * Math.sin(lampColorTime * 1.15);
      currentLampColor.lerpColors(coolWhiteColor, warmAmberColor, warmMix);
      if (floorLampLight) {
        floorLampLight.color.copy(currentLampColor);
        floorLampLight.intensity = 2.8 * floorLampMix;
      }
      for (const ledMat of lampLedMats) {
        ledMat.color.lerpColors(offLampColor, currentLampColor, floorLampMix);
        ledMat.emissive.copy(currentLampColor);
        ledMat.emissiveIntensity = 1.85 * floorLampMix;
      }

      albumHoverMix += ((isAlbumHovered ? 1 : 0) - albumHoverMix) * (1 - Math.exp(-10 * dt));
      albumGroup.position.y = albumBasePos.y + albumHoverMix * 0.018;
      albumPinObj.position.y = albumBasePos.y + 0.19 + albumHoverMix * 0.018;
      albumCoverMat.emissiveIntensity = albumHoverMix * 0.24;

      remoteHoverMix += ((isRemoteHovered ? 1 : 0) - remoteHoverMix) * (1 - Math.exp(-10 * dt));
      remoteGroup.position.y = remoteBasePos.y + remoteHoverMix * 0.014;
      remotePinObj.position.y = remoteBasePos.y + 0.17 + remoteHoverMix * 0.014;
      remoteBodyMat.emissiveIntensity = remoteHoverMix * 0.22;
      remoteBtnMat.emissiveIntensity = ceilingLightOnRef.current || floorLampOnRef.current ? 0.65 : 0.08;

      homelabRack.updateAnimation(dt, introElapsed, ceilingMix);
      if (shadowDirtyFrames > 0) {
        renderer.shadowMap.needsUpdate = true;
        shadowDirtyFrames -= 1;
      }

      if (speakerPlayingRef.current) {
        const beatPulse = 1 + 0.015 * Math.sin(introElapsed * 15);
        speakerGroup.scale.set(beatPulse, 1 + 0.01 * Math.cos(introElapsed * 15), beatPulse);
      } else {
        speakerGroup.scale.set(1, 1, 1);
      }

      const targetRoll = curtainRolledRef.current ? 1 : 0;
      if (curtainRollMix < targetRoll) {
        curtainRollMix = Math.min(targetRoll, curtainRollMix + dt * 0.52);
      } else if (curtainRollMix > targetRoll) {
        curtainRollMix = Math.max(targetRoll, curtainRollMix - dt * 0.52);
      }
      const rollerThickness = 1 + curtainRollMix * 0.95;
      curtainRoller.scale.set(rollerThickness, 1, rollerThickness);

      if (curtainRollMix >= 0.999) {
        curtainMesh.visible = false;
        if (curtainTrails.length > 0) curtainTrails.length = 0;
      } else {
        curtainMesh.visible = true;
        for (let tIdx = curtainTrails.length - 1; tIdx >= 0; tIdx--) {
          curtainTrails[tIdx].age += dt;
          curtainTrails[tIdx].strength *= Math.exp(-2.2 * dt);
          if (curtainTrails[tIdx].strength < 0.02) {
            curtainTrails.splice(tIdx, 1);
          }
        }
        curtainAccum += dt;
        const isRolling = Math.abs(curtainRollMix - targetRoll) > 0.002;
        if (curtainAccum >= 1 / 30 || isRolling || curtainTrails.length > 0) {
          curtainAccum = 0;
          const CURTAIN_H = 2.82;
          const TOP_Y = 1.41;
          const rollWaveScale = 1 - curtainRollMix * 0.35;
          for (let i = 0; i < curtainPosAttr.count; i++) {
            const u = curtainUvAttr.getX(i);
            const v = curtainUvAttr.getY(i);
            const baseY = curtainBasePos[i * 3 + 1];
            const liftedY = baseY + curtainRollMix * CURTAIN_H;
            const clampedY = liftedY > TOP_Y ? TOP_Y : liftedY;
            const tuck = liftedY > TOP_Y ? 0 : 1;

            const pin = 1 - v * v;
            const pleat = Math.sin(u * 30) * 0.032 * (0.25 + 0.75 * pin);
            const breeze =
              (Math.sin(u * 5.2 + introElapsed * 1.45) * 0.048 +
                Math.cos(u * 9.0 - introElapsed * 2.1) * 0.022) *
              pin;
            let touchWave = 0;
            for (let tIdx = 0; tIdx < curtainTrails.length; tIdx++) {
              const tr = curtainTrails[tIdx];
              const du = (u - tr.u) * 1.9;
              const dv = v - tr.v;
              const d2 = du * du + dv * dv;
              const d = Math.sqrt(d2);
              touchWave += Math.exp(-d2 * 14) * Math.cos(d * 18 - tr.age * 11) * 0.16 * tr.strength;
            }
            curtainPosAttr.setY(i, clampedY);
            curtainPosAttr.setZ(
              i,
              curtainBasePos[i * 3 + 2] + (pleat + breeze + touchWave * pin) * tuck * rollWaveScale,
            );
          }
          curtainPosAttr.needsUpdate = true;
          curtainGeo.computeVertexNormals();
        }
      }

      const mobileNow = window.innerWidth < 768;
      const state = sampleStoryCamera(currentProgress, mobileNow);
      const targetFov = mobileNow ? 64 : 46;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
      camera.position.set(state.pos.x, state.pos.y, state.pos.z);

      const lookDamp = 1 - Math.exp(-12 * dt);
      smoothYaw += (targetYaw - smoothYaw) * lookDamp;
      smoothPitch += (targetPitch - smoothPitch) * lookDamp;
      smoothZoom += (targetZoom - smoothZoom) * (1 - Math.exp(-10 * dt));
      smoothPan.lerp(targetPan, lookDamp);

      lookTarget.set(state.lookAt.x, state.lookAt.y, state.lookAt.z);
      forwardVec.subVectors(lookTarget, camera.position);
      const dist = Math.max(forwardVec.length(), 0.5);
      forwardVec.normalize();
      if (Math.abs(smoothYaw) > 0.0005 || Math.abs(smoothPitch) > 0.0005) {
        forwardVec.applyAxisAngle(worldUp, -smoothYaw);
        rightVec.crossVectors(forwardVec, worldUp).normalize();
        forwardVec.applyAxisAngle(rightVec, smoothPitch);
      }

      if (Math.abs(smoothZoom) > 0.001 || smoothPan.lengthSq() > 0.000001) {
        camera.position.addScaledVector(forwardVec, smoothZoom);
        camera.position.add(smoothPan);
        camera.position.x = Math.max(1.15, Math.min(8.4, camera.position.x));
        camera.position.y = Math.max(0.85, Math.min(3.35, camera.position.y));
        camera.position.z = Math.max(-3.1, Math.min(3.1, camera.position.z));
      }
      lookTarget.copy(camera.position).addScaledVector(forwardVec, dist);
      camera.lookAt(lookTarget);

      if (state.activeBeatIndex !== lastReportedBeat) {
        lastReportedBeat = state.activeBeatIndex;
        setActiveIndex(state.activeBeatIndex);
      }
      if (Math.abs(currentProgress - lastReportedProgress) > 0.002) {
        lastReportedProgress = currentProgress;
        setProgress(currentProgress);
      }

      renderer.render(scene, camera);
      camera.updateMatrixWorld();
      const camChanged = !prevCamMatrix.equals(camera.matrixWorld);
      if (camChanged || cssRenderCountdown > 0) {
        prevCamMatrix.copy(camera.matrixWorld);
        if (cssRenderCountdown > 0) cssRenderCountdown -= 1;
        cssRenderer.render(cssScene, camera);
      }
    };
    animate();

    return () => {
      isDisposed = true;
      window.clearTimeout(revealTimeout);
      if (shadowTimer) window.clearTimeout(shadowTimer);
      window.cancelAnimationFrame(raf);
      host.removeEventListener('dragstart', onDragStart);
      host.removeEventListener('pointerdown', onPointerDown);
      host.removeEventListener('touchstart', onTouchStart);
      host.removeEventListener('touchmove', onTouchMove);
      host.removeEventListener('touchend', onTouchEnd);
      host.removeEventListener('wheel', onWheelZoom);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('resize', onResize);
      setProjectsPortalTarget(null);
      setAlbumHotspotTarget(null);
      setRemoteHotspotTarget(null);
      setSpeakerHotspotTarget(null);
      speakerAudio.dispose();
      speakerAudioRef.current = null;
      dracoLoader.dispose();
      disposables.forEach((d) => d.dispose());
      envTarget?.dispose();
      pmrem?.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      renderer.dispose();
      renderer.domElement.remove();
      cssRenderer.domElement.remove();
    };
  }, []);

  return (
    <section
      ref={containerRef}
      className="relative h-[100dvh] w-full overflow-hidden bg-[var(--bg-primary)]"
    >
      {albumHotspotTarget &&
        activeIndex === 0 &&
        !chroniclesOpen &&
        !remoteOpen &&
        createPortal(
          <button
            type="button"
            onClick={() => setChroniclesOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-[#d9c7a3] bg-[#FFFDF9] px-3.5 py-1.5 font-[var(--font-heading)] text-xs font-bold text-[#9f731f] shadow-[0_8px_20px_rgba(31,27,22,0.28)] transition-transform hover:scale-105 hover:border-[#b8892d]"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#f59e0b] opacity-85" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#f59e0b]" />
            </span>
            <span>{t(locale, 'nav.chronicles')}</span>
          </button>,
          albumHotspotTarget,
        )}
      {remoteHotspotTarget &&
        activeIndex === 0 &&
        !chroniclesOpen &&
        !remoteOpen &&
        createPortal(
          <button
            type="button"
            onClick={() => setRemoteOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-[#d9c7a3] bg-[#FFFDF9] px-3.5 py-1.5 font-[var(--font-heading)] text-xs font-bold text-[#9f731f] shadow-[0_8px_20px_rgba(31,27,22,0.28)] transition-transform hover:scale-105 hover:border-[#b8892d]"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#f59e0b] opacity-85" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#f59e0b]" />
            </span>
            <span>{t(locale, 'pc_world.story.remote_short')}</span>
          </button>,
          remoteHotspotTarget,
        )}
      {speakerHotspotTarget &&
        (activeIndex === 0 || activeIndex === 1) &&
        !chroniclesOpen &&
        !remoteOpen &&
        createPortal(
          <button
            type="button"
            onClick={() => {
              const controller = speakerAudioRef.current;
              if (!controller) return;
              setSpeakerPlaying(controller.toggle());
            }}
            className="inline-flex items-center gap-2 rounded-full border border-[#d9c7a3] bg-[#FFFDF9] px-3 py-1.5 font-[var(--font-heading)] text-xs font-bold text-[#9f731f] shadow-[0_8px_20px_rgba(31,27,22,0.28)] transition-transform hover:scale-105 hover:border-[#b8892d]"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span
                className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-85 ${
                  speakerPlaying ? 'bg-[#16a34a]' : 'bg-[#f59e0b]'
                }`}
              />
              <span
                className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                  speakerPlaying ? 'bg-[#16a34a]' : 'bg-[#f59e0b]'
                }`}
              />
            </span>
            <span>
              {t(
                locale,
                speakerPlaying ? 'pc_world.story.speaker_playing' : 'pc_world.story.speaker_play',
              )}
            </span>
          </button>,
          speakerHotspotTarget,
        )}
      {projectsPortalTarget &&
        createPortal(
          <div className="flex h-full w-full items-start justify-center overflow-y-auto bg-transparent px-8 pb-6 pt-7">
            {projectsLoading ? (
              <div className="flex h-full w-full items-center justify-center font-[var(--font-heading)] text-sm font-semibold tracking-wider text-stone-300">
                {t(locale, 'showcase.loading')}
              </div>
            ) : projects.length === 0 ? (
              <div className="flex h-full w-full items-center justify-center font-[var(--font-heading)] text-sm font-semibold tracking-wider text-stone-400">
                {t(locale, 'showcase.empty')}
              </div>
            ) : (
              <div className="grid w-full grid-cols-3 gap-6">
                {projects.slice(0, 9).map((proj) => {
                  const projTitle = resolveBilingualText(proj.title, proj.titleEn, locale) || proj.id;
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => setSelectedProject(proj)}
                      className="group flex flex-col items-center text-left transition-transform duration-300 hover:-translate-y-1.5"
                    >
                      <div className="w-full overflow-hidden rounded-sm border-[6px] border-[#e7e2da] bg-[#0b090c] p-1.5 shadow-[0_14px_30px_rgba(0,0,0,0.75)] ring-1 ring-white/15 transition-all group-hover:ring-2 group-hover:ring-amber-200/80">
                        <div className="aspect-[16/10] w-full overflow-hidden bg-black">
                          <img
                            src={(proj.thumbnail || '/thumbnails/terminal.webp').replace(
                              /^\/thumbnails\/(.+)\.png$/i,
                              '/thumbnails/$1.webp',
                            )}
                            alt={projTitle}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                      </div>
                      <span className="mt-2.5 line-clamp-1 text-center font-[var(--font-heading)] text-xs font-bold tracking-wider text-[#fffbf4] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] transition-colors group-hover:text-amber-200">
                        {projTitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>,
          projectsPortalTarget,
        )}
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden">
        <div ref={hostRef} className="absolute inset-0 h-full w-full" />

        {webglLost && (
          <div className="fixed inset-0 z-40 overflow-y-auto bg-[#faf7f2] px-4 py-8 text-[#1c1917]">
            <div className="mx-auto max-w-3xl space-y-6">
              <div className="rounded-2xl border border-[#e6dcc8] bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-[var(--font-mono)] text-xs font-bold text-[#ea580c]">
                      {t(locale, 'hero.greeting')}
                    </p>
                    <h1 className="mt-1 font-[var(--font-heading)] text-2xl font-bold">
                      {t(locale, 'hero.title')}
                    </h1>
                    <p className="mt-1 text-sm text-[#57534e]">{t(locale, 'hero.subtitle')}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="rounded-lg bg-[#ea580c] px-4 py-2 font-[var(--font-heading)] text-xs font-bold text-white hover:bg-[#c2410c]"
                  >
                    {locale === 'vi' ? 'Thử tải lại phòng 3D' : 'Retry 3D Room'}
                  </button>
                </div>
                <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {locale === 'vi'
                    ? 'Trình duyệt hoặc thiết bị hiện đang tắt WebGL / thiếu tài nguyên GPU nên đã chuyển sang chế độ xem 2D nhẹ.'
                    : 'WebGL is unavailable or GPU context was lost on this device, so a lightweight 2D view is shown.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setChroniclesOpen(true)}
                    className="rounded-lg border border-[#d6cfc2] bg-[#faf7f2] px-3 py-1.5 text-xs font-semibold hover:bg-[#ffedd5]"
                  >
                    {t(locale, 'nav.chronicles')}
                  </button>
                  {socials.map((s) => {
                    const safeUrl = sanitizeSafeUrl(s.url, false);
                    if (!safeUrl) return null;
                    return (
                      <a
                        key={s.name}
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-[#d6cfc2] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-[#faf7f2]"
                      >
                        {s.name}
                      </a>
                    );
                  })}
                </div>
              </div>

              {projects.length > 0 && (
                <div className="rounded-2xl border border-[#e6dcc8] bg-white p-6 shadow-sm">
                  <h2 className="mb-4 font-[var(--font-heading)] text-base font-bold">
                    {locale === 'vi' ? 'Dự án nổi bật' : 'Featured Projects'}
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {projects.slice(0, 9).map((proj) => {
                      const projTitle =
                        resolveBilingualText(proj.title, proj.titleEn, locale) || proj.id;
                      return (
                        <button
                          key={proj.id}
                          type="button"
                          onClick={() => setSelectedProject(proj)}
                          className="overflow-hidden rounded-xl border border-[#e6dcc8] bg-[#faf7f2] text-left hover:border-[#ea580c]"
                        >
                          <img
                            src={(proj.thumbnail || '/thumbnails/terminal.webp').replace(
                              /^\/thumbnails\/(.+)\.png$/i,
                              '/thumbnails/$1.webp',
                            )}
                            alt={projTitle}
                            className="aspect-[16/10] w-full bg-black object-cover"
                          />
                          <div className="p-2.5 font-[var(--font-heading)] text-xs font-bold">
                            {projTitle}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div
          className={`pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#faf7f2] transition-opacity duration-300 ${
            loaded ? 'opacity-0' : 'opacity-100'
          }`}
          aria-hidden={loaded}
        >
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#e6dcc8] border-t-[#ea580c]" />
          <p className="mt-3 font-[var(--font-mono)] text-xs font-semibold tracking-wider text-[#57534e]">
            {t(locale, 'pc_world.story.loading')}
          </p>
        </div>

        {albumHovered && !chroniclesOpen && !remoteOpen && (
          <div className="pointer-events-none fixed bottom-14 left-1/2 z-30 -translate-x-1/2 rounded-full border border-[#fed7aa] bg-[#FFFDF9] px-4 py-1.5 font-[var(--font-heading)] text-xs font-bold text-[#ea580c] shadow-[0_8px_24px_rgba(15,23,42,0.18)]">
            {t(locale, 'chronicles.album_hint')}
          </div>
        )}

        {remoteHovered && !remoteOpen && !chroniclesOpen && (
          <div className="pointer-events-none fixed bottom-14 left-1/2 z-30 -translate-x-1/2 rounded-full border border-[#44403c] bg-[#1c1917] px-4 py-1.5 font-[var(--font-heading)] text-xs font-bold text-[#fdba74] shadow-[0_8px_24px_rgba(0,0,0,0.4)]">
            {t(locale, 'pc_world.story.remote_hint')}
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-1 bg-black/5">
          <div
            className="h-full bg-[var(--accent-primary)] transition-[width] duration-75"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center px-3 sm:bottom-4">
          <div className="pointer-events-auto inline-flex items-center gap-3">
            <nav aria-label="Story Beats" className="flex items-center gap-1">
              {STORY_BEATS.map((beat, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={beat.id}
                    type="button"
                    onClick={() => jumpToBeat(idx)}
                    className={`rounded px-1.5 py-0.5 font-[var(--font-mono)] text-[11px] font-bold transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    0{idx + 1}
                  </button>
                );
              })}
            </nav>

            <span className="text-white/40">·</span>

            <span className="hidden text-[11px] font-medium tracking-wide text-white/85 sm:inline">
              ↓ {t(locale, 'pc_world.story.scroll_hint')}
            </span>
            <span className="text-[11px] font-medium tracking-wide text-white/85 sm:hidden">
              ↓ {t(locale, 'pc_world.story.mobile_scroll_hint')}
            </span>
          </div>
        </div>
      </div>

      <Suspense fallback={null}>
        {chroniclesOpen && (
          <ChroniclesAlbumModal
            open={chroniclesOpen}
            locale={locale}
            images={chroniclesImages}
            onClose={() => setChroniclesOpen(false)}
          />
        )}
        {remoteOpen && (
          <RoomRemoteModal
            open={remoteOpen}
            locale={locale}
            ceilingLightOn={ceilingLightOn}
            floorLampOn={floorLampOn}
            curtainRolled={curtainRolled}
            onToggleCeilingLight={() => setCeilingLightOn((prev) => !prev)}
            onToggleFloorLamp={() => setFloorLampOn((prev) => !prev)}
            onToggleCurtain={() => setCurtainRolled((prev) => !prev)}
            onClose={() => setRemoteOpen(false)}
          />
        )}
        {selectedProject && (
          <ProjectDetailModal
            project={selectedProject}
            locale={locale}
            onClose={() => setSelectedProject(null)}
          />
        )}
      </Suspense>
    </section>
  );
}
