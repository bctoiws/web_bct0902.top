import { useEffect, useState, type ChangeEvent } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Cpu,
  FolderGit2,
  Image as ImageIcon,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Share2,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import ProjectsTab from './ProjectsTab';
import { db } from '../../firebase';
import type { Locale } from '../../i18n/config';
import {
  DEFAULT_SITE_LOGO,
  DEFAULT_SOCIAL_LINKS,
  DEFAULT_TRUSTED_APPS,
  SOCIAL_ICON_OPTIONS,
  getDefaultAboutMe,
  getDefaultTechStack,
  type AboutMeConfig,
  type SocialLinkConfig,
  type TechStackGroupConfig,
  type TrustedAppConfig,
} from '../../lib/site-config';

interface AdminDashboardProps {
  locale: Locale;
  adminEmail: string | null | undefined;
  onLogout: () => Promise<void>;
}

type AdminTab = 'branding' | 'about' | 'tech' | 'projects';

function resizeImageToDataUrl(file: File, maxDim = 128): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_error'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('image_error'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const SOCIAL_SVG_PATHS: Record<string, string> = {
  facebook:
    'M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z',
  github:
    'M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z',
  telegram:
    'M20.665 3.717l-17.73 6.837c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434z',
  youtube:
    'M21.582 6.186a2.506 2.506 0 0 0-1.762-1.77C18.265 4 12 4 12 4s-6.265 0-7.82.416a2.506 2.506 0 0 0-1.762 1.77C2 7.75 2 12 2 12s0 4.25.418 5.814a2.506 2.506 0 0 0 1.762 1.77C5.735 20 12 20 12 20s6.265 0 7.82-.416a2.506 2.506 0 0 0 1.762-1.77C22 16.25 22 12 22 12s0-4.25-.418-5.814zM10 15.464V8.536L16 12l-6 3.464z',
  linkedin:
    'M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z',
  tiktok:
    'M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z',
  x: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  messenger:
    'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z',
  instagram:
    'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm9 9.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z',
  mail: 'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zm18 2l-10 7L2 6',
  globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-10 10h20',
};

function resolveSocialIconKey(icon?: string, name?: string): string {
  const raw = (icon || name || 'globe').toLowerCase().trim();
  if (raw.startsWith('http') || raw.startsWith('/') || raw.startsWith('data:')) return raw;
  for (const key of Object.keys(SOCIAL_SVG_PATHS)) {
    if (raw.includes(key)) return key;
  }
  return 'globe';
}

function SocialLogoBadge({ icon, name }: { icon?: string; name?: string }) {
  const resolved = resolveSocialIconKey(icon, name);
  if (resolved.startsWith('http') || resolved.startsWith('/') || resolved.startsWith('data:')) {
    return (
      <img
        src={resolved}
        alt={name || 'Social'}
        className="h-9 w-9 shrink-0 rounded-full border border-[#d6cfc2] bg-[#1c1917] object-contain p-1.5"
      />
    );
  }
  const path = SOCIAL_SVG_PATHS[resolved] || SOCIAL_SVG_PATHS.globe;
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#d6cfc2] bg-[#1c1917] text-[#fef3c7]">
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
        <path d={path} />
      </svg>
    </div>
  );
}

export default function AdminDashboard({ locale, adminEmail, onLogout }: AdminDashboardProps) {
  const isVi = locale === 'vi';
  const [tab, setTab] = useState<AdminTab>('branding');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editingSocialLogoIdx, setEditingSocialLogoIdx] = useState<number | null>(null);

  const [siteLogoUrl, setSiteLogoUrl] = useState(DEFAULT_SITE_LOGO);
  const [socialLinks, setSocialLinks] = useState<SocialLinkConfig[]>(DEFAULT_SOCIAL_LINKS);
  const [editLang, setEditLang] = useState<Locale>(locale);
  const [aboutMeByLocale, setAboutMeByLocale] = useState<Record<Locale, AboutMeConfig>>(() => ({
    en: getDefaultAboutMe('en'),
    vi: getDefaultAboutMe('vi'),
  }));
  const [techGroupsByLocale, setTechGroupsByLocale] = useState<Record<Locale, TechStackGroupConfig[]>>(
    () => ({
      en: getDefaultTechStack('en').groups,
      vi: getDefaultTechStack('vi').groups,
    }),
  );
  const [trustedApps, setTrustedApps] = useState<TrustedAppConfig[]>(DEFAULT_TRUSTED_APPS);

  useEffect(() => {
    let active = true;
    getDoc(doc(db, 'site_config', 'main_config'))
      .then((snap) => {
        if (!active || !snap.exists()) return;
        const data = snap.data();
        if (typeof data.siteLogoUrl === 'string' && data.siteLogoUrl.trim()) {
          setSiteLogoUrl(data.siteLogoUrl.trim());
        }
        if (Array.isArray(data.social_links) && data.social_links.length > 0) {
          setSocialLinks(
            data.social_links
              .filter((s: SocialLinkConfig) => s.isVisible !== false)
              .map((s: SocialLinkConfig) => ({
                name: s.name || 'Link',
                icon: resolveSocialIconKey(s.icon, s.name),
                url: s.url || '',
                isVisible: true,
              })),
          );
        }
        const defEnAbout = getDefaultAboutMe('en');
        const defViAbout = getDefaultAboutMe('vi');
        const amLoc = data.aboutMeByLocale as
          Partial<Record<Locale, Partial<AboutMeConfig>>> | undefined;
        const legacyAm = data.aboutMe as Partial<AboutMeConfig> | undefined;
        setAboutMeByLocale({
          en: {
            leftCode: amLoc?.en?.leftCode?.trim() || legacyAm?.leftCode?.trim() || defEnAbout.leftCode,
            rightCode:
              amLoc?.en?.rightCode?.trim() || legacyAm?.rightCode?.trim() || defEnAbout.rightCode,
          },
          vi: {
            leftCode: amLoc?.vi?.leftCode?.trim() || defViAbout.leftCode,
            rightCode: amLoc?.vi?.rightCode?.trim() || defViAbout.rightCode,
          },
        });

        const defEnGroups = getDefaultTechStack('en').groups;
        const defViGroups = getDefaultTechStack('vi').groups;
        const tsLoc = data.techStackByLocale as
          Partial<Record<Locale, { groups?: TechStackGroupConfig[] }>> | undefined;
        const legacyTs = data.techStack as
          { groups?: TechStackGroupConfig[]; trustedApps?: TrustedAppConfig[] } | undefined;
        setTechGroupsByLocale({
          en: tsLoc?.en?.groups?.length
            ? tsLoc.en.groups
            : legacyTs?.groups?.length
              ? legacyTs.groups
              : defEnGroups,
          vi: tsLoc?.vi?.groups?.length ? tsLoc.vi.groups : defViGroups,
        });
        if (Array.isArray(legacyTs?.trustedApps) && legacyTs.trustedApps.length > 0) {
          setTrustedApps(legacyTs.trustedApps);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [locale]);

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      await setDoc(
        doc(db, 'site_config', 'main_config'),
        {
          siteLogoUrl: siteLogoUrl.trim() || DEFAULT_SITE_LOGO,
          social_links: socialLinks.map((s) => ({
            name: s.name.trim() || 'Link',
            icon: resolveSocialIconKey(s.icon, s.name),
            url: s.url.trim(),
            isVisible: true,
          })),
          aboutMe: aboutMeByLocale.en,
          aboutMeByLocale,
          techStack: {
            groups: techGroupsByLocale.en,
            trustedApps,
          },
          techStackByLocale: {
            en: { groups: techGroupsByLocale.en },
            vi: { groups: techGroupsByLocale.vi },
          },
        },
        { merge: true },
      );
      try {
        window.sessionStorage.removeItem('bct_room_firestore_v2_en');
        window.sessionStorage.removeItem('bct_room_firestore_v2_vi');
      } catch {}
      setStatusMsg({
        ok: true,
        text: isVi ? 'Đã lưu cấu hình lên Firestore!' : 'Configuration saved to Firestore!',
      });
    } catch (err) {
      setStatusMsg({
        ok: false,
        text:
          (isVi ? 'Lỗi khi lưu: ' : 'Save failed: ') +
          (err instanceof Error ? err.message : 'Unknown error'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file, 128);
      setSiteLogoUrl(dataUrl);
    } catch {
      setStatusMsg({
        ok: false,
        text: isVi ? 'Không đọc được file ảnh.' : 'Failed to read image file.',
      });
    }
  };

  const handleSocialLogoUpload = async (idx: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file, 64);
      setSocialLinks((prev) => {
        const next = [...prev];
        next[idx] = { ...next[idx], icon: dataUrl };
        return next;
      });
    } catch {
      setStatusMsg({ ok: false, text: isVi ? 'Không đọc được icon.' : 'Failed to read icon.' });
    }
  };

  const handleAppIconUpload = async (idx: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file, 96);
      setTrustedApps((prev) => {
        const next = [...prev];
        next[idx] = { ...next[idx], src: dataUrl };
        return next;
      });
    } catch {
      setStatusMsg({ ok: false, text: isVi ? 'Không đọc được icon.' : 'Failed to read icon file.' });
    }
  };

  const moveApp = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= trustedApps.length) return;
    const next = [...trustedApps];
    [next[idx], next[target]] = [next[target], next[idx]];
    setTrustedApps(next);
  };

  return (
    <main className="min-h-dvh bg-[#faf7f2] px-4 py-6 text-[#1c1917] sm:px-6">
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e6dcc8] bg-white px-5 py-4 shadow-sm">
          <div className="flex items-center gap-3">
            <a
              href={`/${locale}/`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6cfc2] px-3 py-1.5 text-xs font-semibold text-[#44403c] transition-colors hover:bg-[#faf7f2]"
            >
              <ArrowLeft size={14} />
              <span>{isVi ? 'Về phòng 3D' : 'Back to Room'}</span>
            </a>
            <div>
              <h1 className="font-[var(--font-heading)] text-lg font-bold tracking-tight">
                {isVi ? 'Quản trị Phòng 3D' : '3D Room Admin'}
              </h1>
              <p className="text-[11px] text-[#78716c]">{adminEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ea580c] px-4 py-2 font-[var(--font-heading)] text-xs font-bold text-white transition-colors hover:bg-[#c2410c] disabled:opacity-60"
            >
              <Save size={14} />
              <span>
                {saving ? (isVi ? 'Đang lưu...' : 'Saving...') : isVi ? 'Lưu thay đổi' : 'Save Changes'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onLogout()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6cfc2] bg-white px-3 py-2 text-xs font-semibold text-[#44403c] hover:bg-[#faf7f2]"
            >
              <LogOut size={14} />
              <span>{isVi ? 'Đăng xuất' : 'Sign Out'}</span>
            </button>
          </div>
        </header>

        {statusMsg && (
          <div
            className={`mt-4 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
              statusMsg.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        <nav className="mt-4 flex flex-wrap gap-2">
          {[
            {
              id: 'branding' as AdminTab,
              icon: Share2,
              label: isVi ? 'Logo & Social Links' : 'Logo & Social Links',
            },
            { id: 'about' as AdminTab, icon: User, label: 'About Me' },
            {
              id: 'tech' as AdminTab,
              icon: Cpu,
              label: isVi ? 'Tech Stack & Ứng dụng' : 'Tech Stack & Apps',
            },
            { id: 'projects' as AdminTab, icon: FolderGit2, label: isVi ? 'Dự án' : 'Projects' },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 font-[var(--font-heading)] text-xs font-bold transition-colors ${
                  active
                    ? 'border-[#ea580c] bg-[#ea580c] text-white'
                    : 'border-[#e6dcc8] bg-white text-[#44403c] hover:bg-[#fff7ed]'
                }`}
              >
                <Icon size={14} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {loading ? (
          <div className="mt-6 rounded-2xl border border-[#e6dcc8] bg-white p-8 text-center text-sm text-[#78716c]">
            {isVi ? 'Đang tải cấu hình...' : 'Loading configuration...'}
          </div>
        ) : (
          <div className="mt-4 space-y-5">
            {tab === 'branding' && (
              <>
                <section className="rounded-2xl border border-[#e6dcc8] bg-white p-5 shadow-sm">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 font-[var(--font-heading)] text-sm font-bold">
                      <ImageIcon size={15} className="text-[#ea580c]" />
                      <span>
                        {isVi
                          ? 'Logo trang web (trên rèm & favicon)'
                          : 'Website Logo (Curtain & Favicon)'}
                      </span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSiteLogoUrl(DEFAULT_SITE_LOGO)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#78716c] hover:text-[#1c1917]"
                    >
                      <RotateCcw size={12} />
                      <span>{isVi ? 'Mặc định' : 'Reset'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <img
                      src={siteLogoUrl || DEFAULT_SITE_LOGO}
                      alt="Site Logo"
                      className="h-16 w-16 rounded-full border border-[#e6dcc8] bg-[#faf7f2] object-cover"
                    />
                    <div className="flex-1 space-y-2">
                      <input
                        type="text"
                        value={siteLogoUrl}
                        onChange={(e) => setSiteLogoUrl(e.target.value)}
                        placeholder="/logobct.png"
                        className="w-full rounded-lg border border-[#d6cfc2] bg-[#faf7f2] px-3 py-2 text-xs outline-none focus:border-[#ea580c] focus:bg-white"
                      />
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#d6cfc2] bg-white px-3 py-1.5 text-xs font-semibold text-[#44403c] hover:bg-[#faf7f2]">
                        <Upload size={13} />
                        <span>{isVi ? 'Tải ảnh logo từ máy' : 'Upload logo image'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-[#e6dcc8] bg-white p-5 shadow-sm">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-[var(--font-heading)] text-sm font-bold">
                      {isVi
                        ? 'Liên kết Mạng xã hội (tối đa 6 nút hiển thị trên rèm)'
                        : 'Social Links (up to 6 visible on curtain)'}
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        setSocialLinks((prev) => [
                          ...prev,
                          { name: 'Link', icon: 'globe', url: 'https://', isVisible: true },
                        ])
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-[#fff7ed] px-3 py-1.5 text-xs font-bold text-[#c2410c] hover:bg-[#ffedd5]"
                    >
                      <Plus size={13} />
                      <span>{isVi ? 'Thêm Social' : 'Add Social'}</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {socialLinks.map((item, idx) => (
                      <div key={idx} className="rounded-xl border border-[#e6dcc8] bg-[#faf7f2] p-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingSocialLogoIdx(editingSocialLogoIdx === idx ? null : idx)
                            }
                            title={isVi ? 'Bấm để đổi logo' : 'Click to change logo'}
                            className="group relative rounded-full transition-transform hover:scale-105"
                          >
                            <SocialLogoBadge icon={item.icon} name={item.name} />
                          </button>

                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => {
                              const next = [...socialLinks];
                              next[idx] = { ...next[idx], name: e.target.value };
                              setSocialLinks(next);
                            }}
                            placeholder="Name"
                            className="w-32 rounded-lg border border-[#d6cfc2] bg-white px-2.5 py-1.5 text-xs font-semibold"
                          />
                          <input
                            type="text"
                            value={item.url}
                            onChange={(e) => {
                              const next = [...socialLinks];
                              next[idx] = { ...next[idx], url: e.target.value };
                              setSocialLinks(next);
                            }}
                            placeholder="https://..."
                            className="min-w-0 flex-1 rounded-lg border border-[#d6cfc2] bg-white px-2.5 py-1.5 text-xs"
                          />
                          <label
                            className="cursor-pointer rounded-lg border border-[#d6cfc2] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#44403c] hover:bg-[#fff7ed]"
                            title={isVi ? 'Tải logo riêng' : 'Upload custom logo'}
                          >
                            <Upload size={12} className="inline mr-1" />
                            <span>{isVi ? 'Đổi logo' : 'Logo'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleSocialLogoUpload(idx, e)}
                              className="hidden"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setSocialLinks((prev) => prev.filter((_, i) => i !== idx))}
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                            title={isVi ? 'Xóa' : 'Delete'}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        {editingSocialLogoIdx === idx && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#e6dcc8] pt-2.5">
                            {SOCIAL_ICON_OPTIONS.map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  const next = [...socialLinks];
                                  next[idx] = { ...next[idx], icon: opt.id };
                                  setSocialLinks(next);
                                  setEditingSocialLogoIdx(null);
                                }}
                                title={opt.label}
                                className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                                  item.icon === opt.id
                                    ? 'border-[#ea580c] bg-[#fff7ed] text-[#c2410c]'
                                    : 'border-[#d6cfc2] bg-white text-[#44403c] hover:bg-[#faf7f2]'
                                }`}
                              >
                                <span>{opt.label}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {tab === 'about' && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e6dcc8] bg-white px-5 py-3 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="inline-flex rounded-lg border border-[#d6cfc2] bg-[#faf7f2] p-0.5 text-xs font-bold">
                      {(['en', 'vi'] as Locale[]).map((l) => (
                        <button
                          key={l}
                          type="button"
                          onClick={() => setEditLang(l)}
                          className={`rounded-md px-2.5 py-1 uppercase transition-colors ${
                            editLang === l
                              ? 'bg-[#ea580c] text-white'
                              : 'text-[#57534e] hover:text-[#1c1917]'
                          }`}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-[#57534e]">
                      {isVi
                        ? 'Tự do chỉnh sửa toàn bộ nội dung 2 cột code theo từng ngôn ngữ (EN / VI).'
                        : 'Freely edit both code columns per language (EN / VI).'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setAboutMeByLocale((prev) => ({
                        ...prev,
                        [editLang]: getDefaultAboutMe(editLang),
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#d6cfc2] px-2.5 py-1.5 text-xs font-semibold text-[#78716c] hover:bg-[#faf7f2]"
                  >
                    <RotateCcw size={12} />
                    <span>{isVi ? 'Khôi phục mặc định' : 'Reset'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-[#e6dcc8] bg-white p-4 shadow-sm">
                    <label className="mb-2 block font-[var(--font-heading)] text-xs font-bold text-[#ea580c]">
                      {isVi
                        ? `Cột bên trái (${editLang.toUpperCase()})`
                        : `Left Column (${editLang.toUpperCase()})`}
                    </label>
                    <textarea
                      rows={15}
                      spellCheck={false}
                      value={aboutMeByLocale[editLang].leftCode}
                      onChange={(e) =>
                        setAboutMeByLocale((prev) => ({
                          ...prev,
                          [editLang]: { ...prev[editLang], leftCode: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl border border-[#d6cfc2] bg-[#1c1917] p-3 font-[var(--font-mono)] text-xs leading-relaxed text-[#faf7f2] outline-none focus:border-[#ea580c]"
                    />
                  </div>

                  <div className="rounded-2xl border border-[#e6dcc8] bg-white p-4 shadow-sm">
                    <label className="mb-2 block font-[var(--font-heading)] text-xs font-bold text-[#ea580c]">
                      {isVi
                        ? `Cột bên phải (${editLang.toUpperCase()})`
                        : `Right Column (${editLang.toUpperCase()})`}
                    </label>
                    <textarea
                      rows={15}
                      spellCheck={false}
                      value={aboutMeByLocale[editLang].rightCode}
                      onChange={(e) =>
                        setAboutMeByLocale((prev) => ({
                          ...prev,
                          [editLang]: { ...prev[editLang], rightCode: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl border border-[#d6cfc2] bg-[#1c1917] p-3 font-[var(--font-mono)] text-xs leading-relaxed text-[#faf7f2] outline-none focus:border-[#ea580c]"
                    />
                  </div>
                </div>
              </section>
            )}

            {tab === 'tech' && (
              <>
                <section className="rounded-2xl border border-[#e6dcc8] bg-white p-5 shadow-sm">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-[var(--font-heading)] text-sm font-bold">
                      {isVi
                        ? `3 Cột Kỹ năng (${editLang.toUpperCase()})`
                        : `3 Skill Columns (${editLang.toUpperCase()})`}
                    </h2>
                    <div className="flex items-center gap-2">
                      <div className="inline-flex rounded-lg border border-[#d6cfc2] bg-[#faf7f2] p-0.5 text-xs font-bold">
                        {(['en', 'vi'] as Locale[]).map((l) => (
                          <button
                            key={l}
                            type="button"
                            onClick={() => setEditLang(l)}
                            className={`rounded-md px-2.5 py-1 uppercase transition-colors ${
                              editLang === l
                                ? 'bg-[#ea580c] text-white'
                                : 'text-[#57534e] hover:text-[#1c1917]'
                            }`}
                          >
                            {l}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setTechGroupsByLocale((prev) => ({
                            ...prev,
                            [editLang]: getDefaultTechStack(editLang).groups,
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#d6cfc2] px-2.5 py-1.5 text-xs font-semibold text-[#78716c] hover:bg-[#faf7f2]"
                      >
                        <RotateCcw size={12} />
                        <span>{isVi ? 'Mặc định' : 'Reset'}</span>
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {techGroupsByLocale[editLang].map((grp, gIdx) => (
                      <div
                        key={gIdx}
                        className="space-y-2 rounded-xl border border-[#e6dcc8] bg-[#faf7f2] p-3 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={grp.accent}
                            onChange={(e) => {
                              setTechGroupsByLocale((prev) => {
                                const next = [...prev[editLang]];
                                next[gIdx] = { ...next[gIdx], accent: e.target.value };
                                return { ...prev, [editLang]: next };
                              });
                            }}
                            className="h-7 w-8 cursor-pointer rounded border border-[#d6cfc2]"
                          />
                          <input
                            type="text"
                            value={grp.title}
                            onChange={(e) => {
                              setTechGroupsByLocale((prev) => {
                                const next = [...prev[editLang]];
                                next[gIdx] = { ...next[gIdx], title: e.target.value };
                                return { ...prev, [editLang]: next };
                              });
                            }}
                            placeholder={isVi ? 'Tiêu đề cột' : 'Column title'}
                            className="flex-1 rounded-lg border border-[#d6cfc2] bg-white px-2.5 py-1.5 font-bold"
                          />
                        </div>
                        <label className="block font-semibold text-[#78716c]">
                          {isVi ? 'Các dòng (mỗi dòng 1 mục):' : 'Lines (one per line):'}
                        </label>
                        <textarea
                          rows={4}
                          value={grp.items.join('\n')}
                          onChange={(e) => {
                            setTechGroupsByLocale((prev) => {
                              const next = [...prev[editLang]];
                              next[gIdx] = {
                                ...next[gIdx],
                                items: e.target.value.split('\n').slice(0, 4),
                              };
                              return { ...prev, [editLang]: next };
                            });
                          }}
                          className="w-full rounded-lg border border-[#d6cfc2] bg-white p-2 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-[#e6dcc8] bg-white p-5 shadow-sm">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-[var(--font-heading)] text-sm font-bold">
                      {isVi
                        ? 'Ứng dụng tin dùng (tối đa 14 ứng dụng)'
                        : 'Trusted Workflow Apps (max 14)'}
                    </h2>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setTrustedApps(DEFAULT_TRUSTED_APPS)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#d6cfc2] px-2.5 py-1.5 text-xs font-semibold text-[#78716c] hover:bg-[#faf7f2]"
                      >
                        <RotateCcw size={12} />
                        <span>{isVi ? 'Khôi phục mặc định' : 'Reset Apps'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTrustedApps((prev) =>
                            [
                              ...prev,
                              { name: 'New App', src: '/favicon.svg', invertToLight: false },
                            ].slice(0, 14),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#fff7ed] px-3 py-1.5 text-xs font-bold text-[#c2410c] hover:bg-[#ffedd5]"
                      >
                        <Plus size={13} />
                        <span>{isVi ? 'Thêm ứng dụng' : 'Add App'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {trustedApps.map((app, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2.5 rounded-xl border border-[#e6dcc8] bg-[#faf7f2] p-2.5 text-xs"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1c1917] p-1.5">
                          <img
                            src={app.src}
                            alt={app.name}
                            className={`max-h-full max-w-full object-contain ${
                              app.invertToLight ? 'brightness-0 invert' : ''
                            }`}
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <input
                            type="text"
                            value={app.name}
                            onChange={(e) => {
                              const next = [...trustedApps];
                              next[idx] = { ...next[idx], name: e.target.value };
                              setTrustedApps(next);
                            }}
                            placeholder="App name"
                            className="w-full rounded border border-[#d6cfc2] bg-white px-2 py-1 font-semibold"
                          />
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={app.src}
                              onChange={(e) => {
                                const next = [...trustedApps];
                                next[idx] = { ...next[idx], src: e.target.value };
                                setTrustedApps(next);
                              }}
                              placeholder="/icon.svg or URL"
                              className="min-w-0 flex-1 rounded border border-[#d6cfc2] bg-white px-2 py-1 text-[11px]"
                            />
                            <label
                              className="cursor-pointer rounded border border-[#d6cfc2] bg-white p-1 hover:bg-[#fff7ed]"
                              title={isVi ? 'Tải icon' : 'Upload icon'}
                            >
                              <Upload size={12} />
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleAppIconUpload(idx, e)}
                                className="hidden"
                              />
                            </label>
                          </div>
                          <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-[#57534e]">
                            <input
                              type="checkbox"
                              checked={Boolean(app.invertToLight)}
                              onChange={(e) => {
                                const next = [...trustedApps];
                                next[idx] = { ...next[idx], invertToLight: e.target.checked };
                                setTrustedApps(next);
                              }}
                            />
                            <span>{isVi ? 'Đảo màu sáng (cho icon đen)' : 'Invert to light'}</span>
                          </label>
                        </div>
                        <div className="flex flex-col gap-1">
                          <button
                            type="button"
                            onClick={() => moveApp(idx, -1)}
                            className="rounded p-1 text-[#78716c] hover:bg-white"
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveApp(idx, 1)}
                            className="rounded p-1 text-[#78716c] hover:bg-white"
                          >
                            <ArrowDown size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setTrustedApps((prev) => prev.filter((_, i) => i !== idx))}
                            className="rounded p-1 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {tab === 'projects' && <ProjectsTab locale={locale} onStatus={setStatusMsg} />}
          </div>
        )}
      </div>
    </main>
  );
}
