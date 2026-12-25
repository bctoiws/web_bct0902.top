import type { Locale } from '../i18n/config';
import { pickLocalizedField } from '../i18n/utils';

async function loadFirestoreSdk() {
  const [fs, fb] = await Promise.all([import('firebase/firestore'), import('../firebase')]);
  return { ...fs, db: fb.db };
}

export const FIRESTORE_TIMEOUT_MS = 12_000;

export class FirestoreTimeoutError extends Error {
  constructor() {
    super('FIRESTORE_TIMEOUT');
    this.name = 'FirestoreTimeoutError';
  }
}

export function withTimeout<T>(promise: Promise<T>, timeoutMs = FIRESTORE_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new FirestoreTimeoutError());
    }, timeoutMs);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export interface BlogPostRecord {
  id: string;
  title?: string | Partial<Record<Locale, string>>;
  titleEn?: string;
  excerpt?: string | Partial<Record<Locale, string>>;
  excerptEn?: string;
  summary?: string | Partial<Record<Locale, string>>;
  content?: string | Partial<Record<Locale, string>>;
  contentEn?: string;
  category?: string;
  thumbnail?: string;
  coverImage?: string;
  date?: string;
  published?: boolean;
  timestamp?: { seconds?: number };
  createdAt?: { seconds?: number } | string;
}

export interface ProjectRecord {
  id: string;
  title?: string | Partial<Record<Locale, string>>;
  titleEn?: string;
  description?: string | Partial<Record<Locale, string>>;
  descriptionEn?: string;
  category?: string;
  platform?: string;
  version?: string;
  thumbnail?: string;
  techStack?: string[];
  liveUrl?: string;
  githubUrl?: string;
  downloadUrl?: string;
  views?: number;
  order?: number;
}

export function resolveBilingualText(
  primary: string | Partial<Record<Locale, string>> | undefined,
  englishVariant: string | undefined,
  locale: Locale,
): string {
  if (locale === 'en' && englishVariant) return englishVariant;
  return pickLocalizedField(primary, locale);
}

export async function fetchBlogPosts(): Promise<BlogPostRecord[]> {
  const { collection, getDocs, orderBy, query, where, db } = await loadFirestoreSdk();
  try {
    const q = query(
      collection(db, 'blog_posts'),
      where('published', '==', true),
      orderBy('timestamp', 'desc'),
    );
    const snap = await withTimeout(getDocs(q));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BlogPostRecord, 'id'>) }));
  } catch (err) {
    if (err instanceof FirestoreTimeoutError) throw err;

    const snap = await withTimeout(getDocs(collection(db, 'blog_posts')));
    const items = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<BlogPostRecord, 'id'>) }))
      .filter((item) => item.published !== false);

    items.sort((a, b) => (b.timestamp?.seconds ?? 0) - (a.timestamp?.seconds ?? 0));
    return items;
  }
}

export async function fetchBlogPostById(id: string): Promise<BlogPostRecord | null> {
  if (!id) return null;
  const { doc, getDoc, db } = await loadFirestoreSdk();
  const snap = await withTimeout(getDoc(doc(db, 'blog_posts', id)));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<BlogPostRecord, 'id'>) };
}

function decodeFirestoreRestValue(val: Record<string, unknown> | undefined): unknown {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('arrayValue' in val) {
    const arr = (val.arrayValue as { values?: Array<Record<string, unknown>> })?.values;
    return Array.isArray(arr) ? arr.map(decodeFirestoreRestValue) : [];
  }
  if ('mapValue' in val) {
    const fields = (val.mapValue as { fields?: Record<string, Record<string, unknown>> })?.fields;
    if (!fields) return {};
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreRestValue(v);
    }
    return out;
  }
  return undefined;
}

const FIRESTORE_REST_BASE =
  'https://firestore.googleapis.com/v1/projects/articulate-bot-481502-h0/databases/(default)/documents';

function decodeFirestoreRestDoc(d: {
  name: string;
  fields?: Record<string, Record<string, unknown>>;
}): Record<string, unknown> {
  const id = d.name.split('/').pop() || d.name;
  const raw: Record<string, unknown> = { id };
  if (d.fields) {
    for (const [k, v] of Object.entries(d.fields)) {
      raw[k] = decodeFirestoreRestValue(v);
    }
  }
  return raw;
}

async function fetchDocViaRest(
  collectionName: string,
  docId: string,
): Promise<Record<string, unknown> | null> {
  const res = await withTimeout(
    fetch(`${FIRESTORE_REST_BASE}/${collectionName}/${docId}`, { cache: 'no-store' }),
    5000,
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`REST_${res.status}`);
  const json = (await res.json()) as {
    name?: string;
    fields?: Record<string, Record<string, unknown>>;
  };
  if (!json.fields) return null;
  return decodeFirestoreRestDoc({ name: json.name || docId, fields: json.fields });
}

async function fetchCollectionViaRest(collectionName: string): Promise<Array<Record<string, unknown>>> {
  const res = await withTimeout(
    fetch(`${FIRESTORE_REST_BASE}/${collectionName}?pageSize=50`, { cache: 'no-store' }),
    6000,
  );
  if (!res.ok) throw new Error(`REST_${res.status}`);
  const json = (await res.json()) as {
    documents?: Array<{ name: string; fields?: Record<string, Record<string, unknown>> }>;
  };
  const docs = Array.isArray(json.documents) ? json.documents : [];
  return docs.map(decodeFirestoreRestDoc);
}

export async function fetchSiteConfig(): Promise<Record<string, unknown> | null> {
  try {
    return await fetchDocViaRest('site_config', 'main_config');
  } catch {
    try {
      const { doc, getDoc, db } = await loadFirestoreSdk();
      const snap = await withTimeout(getDoc(doc(db, 'site_config', 'main_config')), 5000);
      return snap.exists() ? (snap.data() as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  }
}

export async function fetchChroniclesImages(): Promise<string[]> {
  try {
    const colDocs = await fetchCollectionViaRest('memories');
    colDocs.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
    const urls = colDocs
      .map((d) => d.url)
      .filter((u): u is string => typeof u === 'string' && u.length > 0);
    if (urls.length > 0) return urls;
    const sysDoc = await fetchDocViaRest('system', 'memories');
    if (sysDoc && Array.isArray(sysDoc.filmStripImages)) {
      return sysDoc.filmStripImages.filter((u): u is string => typeof u === 'string' && u.length > 0);
    }
    return [];
  } catch {
    try {
      const { collection, doc, getDoc, getDocs, orderBy, query, db } = await loadFirestoreSdk();
      const [memoriesColSnap, memoriesDocSnap] = await withTimeout(
        Promise.all([
          getDocs(query(collection(db, 'memories'), orderBy('order', 'asc'))),
          getDoc(doc(db, 'system', 'memories')),
        ]),
        5000,
      );
      if (!memoriesColSnap.empty) {
        const urls = memoriesColSnap.docs
          .map((d) => d.data()?.url)
          .filter((u): u is string => typeof u === 'string' && u.length > 0);
        if (urls.length > 0) return urls;
      }
      if (memoriesDocSnap.exists()) {
        const arr = memoriesDocSnap.data()?.filmStripImages;
        if (Array.isArray(arr)) {
          return arr.filter((u): u is string => typeof u === 'string' && u.length > 0);
        }
      }
      return [];
    } catch {
      return [];
    }
  }
}

async function fetchProjectsViaRest(): Promise<ProjectRecord[]> {
  const docs = await fetchCollectionViaRest('projects');
  const items = docs as unknown as ProjectRecord[];
  items.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  return items;
}

export const DEFAULT_SHOWCASE_PROJECTS: ProjectRecord[] = [
  {
    id: 'aesl0213-eink-ble',
    title: 'AESL0213 E-Ink BLE',
    titleEn: 'AESL0213 E-Ink BLE',
    description:
      'Ứng dụng web điều khiển và nạp ảnh 3 màu (Đen, Trắng, Đỏ) lên màn hình mực điện tử AESL0213 qua giao thức Bluetooth Low Energy (Web BLE).',
    descriptionEn:
      'A web-based application to control and upload 3-color images (Black, White, Red) to the AESL0213 E-Ink display via the Web Bluetooth Low Energy (Web BLE) protocol.',
    category: 'IoT / Web Bluetooth',
    platform: 'Web Browser (Web BLE)',
    version: 'v1.0.0',
    thumbnail:
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=1200',
    liveUrl: 'https://bctoiws0902.github.io/sent_pic_to_eink/',
    githubUrl: 'https://github.com/BCToiws0902/sent_pic_to_eink',
    downloadUrl: '',
    order: 1,
  },
  {
    id: 'bctweaks-repo',
    title: 'BCTweaksRepo',
    titleEn: 'BCTweaksRepo',
    description:
      'Kho lưu trữ (Repository) tinh chỉnh và Tweak iOS dành cho các thiết bị Jailbreak (iOS 12+), tích hợp sẵn các gói .deb tối ưu hóa hệ thống, giao diện và chức năng cho Cydia, Sileo, Zebra.',
    descriptionEn:
      'An iOS tweak and customization repository (APT Repo) for jailbroken devices (iOS 12+), providing curated .deb packages to optimize system performance, interface, and features for Cydia, Sileo, and Zebra.',
    category: 'iOS Jailbreak / APT Repository',
    platform: 'iOS 12+ (Jailbroken)',
    version: 'v1.0.0',
    thumbnail:
      'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&q=80&w=1200',
    liveUrl: 'https://bctoiws0902.github.io/tweak_for_ios12/',
    githubUrl: 'https://github.com/BCToiws0902/tweak_for_ios12',
    downloadUrl: '',
    order: 2,
  },
  {
    id: 'ptz-controller-portable',
    title: 'PTZ Controller Portable',
    titleEn: 'PTZ Controller Portable',
    description:
      'Ứng dụng Windows portable điều khiển camera hội nghị PTZ qua giao thức VISCA Serial (USB COM port), hỗ trợ remote các loại camera chỉ dùng điều khiển từ xa',
    descriptionEn:
      'A portable Windows application to control PTZ conference cameras via the VISCA Serial protocol (USB COM port), enabling software control for cameras that traditionally only rely on handheld IR remote controls.',
    category: 'Camera Tool / Hardware Utility',
    platform: 'Windows 10/11 x64',
    version: 'v1.0.0',
    thumbnail: '/thumbnails/ptz_controller.svg',
    liveUrl: '',
    githubUrl: 'https://github.com/BCToiws0902/PTZ-Controller-Portable',
    downloadUrl:
      'https://github.com/BCToiws0902/PTZ-Controller-Portable/releases/download/v1.0.0/CameraPtzController.App.exe',
    order: 3,
  },
];

export async function fetchShowcaseProjects(): Promise<ProjectRecord[]> {
  try {
    return await fetchProjectsViaRest();
  } catch {
    try {
      const { collection, getDocs, db } = await loadFirestoreSdk();
      const snap = await withTimeout(getDocs(collection(db, 'projects')), 5000);
      const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectRecord, 'id'>) }));
      items.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
      return items;
    } catch {
      return DEFAULT_SHOWCASE_PROJECTS;
    }
  }
}

export async function fetchProjectById(id: string): Promise<ProjectRecord | null> {
  if (!id) return null;
  const { doc, getDoc, db } = await loadFirestoreSdk();
  const snap = await withTimeout(getDoc(doc(db, 'projects', id)));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<ProjectRecord, 'id'>) };
}
