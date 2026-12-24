import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { addDoc, collection, deleteDoc, doc, setDoc } from 'firebase/firestore';
import { Edit2, FolderGit2, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { db } from '../../firebase';
import { sanitizeSafeUrl } from '../../lib/validation';
import type { Locale } from '../../i18n/config';
import {
  fetchShowcaseProjects,
  resolveBilingualText,
  type ProjectRecord,
} from '../../lib/firestore-data';

interface ProjectsTabProps {
  locale: Locale;
  onStatus: (msg: { ok: boolean; text: string } | null) => void;
}

interface ProjectDraft {
  id?: string;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  category: string;
  thumbnail: string;
  techStackText: string;
  liveUrl: string;
  githubUrl: string;
  downloadUrl: string;
  order: number;
}

function emptyDraft(nextOrder: number): ProjectDraft {
  return {
    title: '',
    titleEn: '',
    description: '',
    descriptionEn: '',
    category: 'Web App',
    thumbnail: '/thumbnails/terminal.webp',
    techStackText: '',
    liveUrl: '',
    githubUrl: '',
    downloadUrl: '',
    order: nextOrder,
  };
}

function compressThumbnail(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_error'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('img_error'));
      img.onload = () => {
        const scale = Math.min(1, 800 / Math.max(img.width, img.height, 1));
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
        resolve(canvas.toDataURL('image/webp', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function clearRoomCache() {
  try {
    window.sessionStorage.removeItem('bct_room_firestore_v2_en');
    window.sessionStorage.removeItem('bct_room_firestore_v2_vi');
  } catch {}
}

export default function ProjectsTab({ locale, onStatus }: ProjectsTabProps) {
  const isVi = locale === 'vi';
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<ProjectDraft | null>(null);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const items = await fetchShowcaseProjects();
      setProjects(items);
    } catch {
      onStatus({
        ok: false,
        text: isVi ? 'Không tải được danh sách dự án.' : 'Failed to load projects.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const openEdit = (p: ProjectRecord) => {
    const titleVi = typeof p.title === 'object' ? p.title?.vi || '' : p.title || '';
    const titleEn = p.titleEn || (typeof p.title === 'object' ? p.title?.en || '' : '') || titleVi;
    const descVi = typeof p.description === 'object' ? p.description?.vi || '' : p.description || '';
    const descEn =
      p.descriptionEn || (typeof p.description === 'object' ? p.description?.en || '' : '') || descVi;
    setDraft({
      id: p.id,
      title: titleVi,
      titleEn,
      description: descVi,
      descriptionEn: descEn,
      category: p.category || '',
      thumbnail: p.thumbnail || '',
      techStackText: Array.isArray(p.techStack) ? p.techStack.join(', ') : '',
      liveUrl: p.liveUrl || '',
      githubUrl: p.githubUrl || '',
      downloadUrl: p.downloadUrl || '',
      order: Number(p.order) || 0,
    });
  };

  const handleThumbUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !draft) return;
    try {
      const dataUrl = await compressThumbnail(file);
      setDraft({ ...draft, thumbnail: dataUrl });
    } catch {
      onStatus({ ok: false, text: isVi ? 'Không đọc được ảnh.' : 'Failed to read image.' });
    }
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    onStatus(null);
    const payload = {
      title: draft.title.trim() || draft.titleEn.trim() || 'Untitled',
      titleEn: draft.titleEn.trim() || draft.title.trim() || 'Untitled',
      description: draft.description.trim(),
      descriptionEn: draft.descriptionEn.trim() || draft.description.trim(),
      category: draft.category.trim(),
      thumbnail: draft.thumbnail.trim(),
      techStack: draft.techStackText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      liveUrl: sanitizeSafeUrl(draft.liveUrl, false),
      githubUrl: sanitizeSafeUrl(draft.githubUrl, false),
      downloadUrl: sanitizeSafeUrl(draft.downloadUrl, false),
      order: Number(draft.order) || 0,
    };

    try {
      if (draft.id) {
        await setDoc(doc(db, 'projects', draft.id), payload, { merge: true });
      } else {
        await addDoc(collection(db, 'projects'), payload);
      }
      clearRoomCache();
      setDraft(null);
      await loadProjects();
      onStatus({ ok: true, text: isVi ? 'Đã lưu dự án!' : 'Project saved!' });
    } catch (err) {
      onStatus({
        ok: false,
        text:
          (isVi ? 'Lỗi khi lưu dự án: ' : 'Save failed: ') + (err instanceof Error ? err.message : ''),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: ProjectRecord) => {
    const label = resolveBilingualText(p.title, p.titleEn, locale) || p.id;
    if (!window.confirm(isVi ? `Xóa dự án "${label}"?` : `Delete project "${label}"?`)) return;
    try {
      await deleteDoc(doc(db, 'projects', p.id));
      clearRoomCache();
      await loadProjects();
      onStatus({ ok: true, text: isVi ? 'Đã xóa dự án.' : 'Project deleted.' });
    } catch (err) {
      onStatus({
        ok: false,
        text: (isVi ? 'Lỗi khi xóa: ' : 'Delete failed: ') + (err instanceof Error ? err.message : ''),
      });
    }
  };

  return (
    <section className="rounded-2xl border border-[#e6dcc8] bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-[var(--font-heading)] text-sm font-bold">
          <FolderGit2 size={16} className="text-[#ea580c]" />
          <span>
            {isVi
              ? `Danh sách Dự án (${projects.length} · hiển thị tối đa 9 trên tường)`
              : `Projects (${projects.length} · up to 9 shown on wall)`}
          </span>
        </h2>
        {!draft && (
          <button
            type="button"
            onClick={() => setDraft(emptyDraft(projects.length + 1))}
            className="inline-flex items-center gap-1 rounded-lg bg-[#fff7ed] px-3 py-1.5 text-xs font-bold text-[#c2410c] hover:bg-[#ffedd5]"
          >
            <Plus size={14} />
            <span>{isVi ? 'Thêm dự án' : 'Add Project'}</span>
          </button>
        )}
      </div>

      {draft && (
        <form
          onSubmit={handleSaveProject}
          className="mb-5 space-y-3 rounded-xl border border-[#fed7aa] bg-[#fffaf5] p-4 text-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-[var(--font-heading)] text-sm font-bold text-[#c2410c]">
              {draft.id
                ? isVi
                  ? 'Chỉnh sửa dự án'
                  : 'Edit Project'
                : isVi
                  ? 'Thêm dự án mới'
                  : 'New Project'}
            </h3>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="rounded p-1 text-[#78716c] hover:bg-white"
            >
              <X size={15} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">
                {isVi ? 'Tên dự án (VI)' : 'Title (VI)'}
              </label>
              <input
                type="text"
                required
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="w-full rounded-lg border border-[#d6cfc2] bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">
                {isVi ? 'Tên dự án (EN)' : 'Title (EN)'}
              </label>
              <input
                type="text"
                value={draft.titleEn}
                onChange={(e) => setDraft({ ...draft, titleEn: e.target.value })}
                className="w-full rounded-lg border border-[#d6cfc2] bg-white px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">
                {isVi ? 'Mô tả (VI)' : 'Description (VI)'}
              </label>
              <textarea
                rows={3}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="w-full rounded-lg border border-[#d6cfc2] bg-white p-2.5"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">
                {isVi ? 'Mô tả (EN)' : 'Description (EN)'}
              </label>
              <textarea
                rows={3}
                value={draft.descriptionEn}
                onChange={(e) => setDraft({ ...draft, descriptionEn: e.target.value })}
                className="w-full rounded-lg border border-[#d6cfc2] bg-white p-2.5"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-semibold">{isVi ? 'Danh mục' : 'Category'}</label>
              <input
                type="text"
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                placeholder="Web App / IoT"
                className="w-full rounded-lg border border-[#d6cfc2] bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">{isVi ? 'Thứ tự (order)' : 'Order'}</label>
              <input
                type="number"
                value={draft.order}
                onChange={(e) => setDraft({ ...draft, order: Number(e.target.value) })}
                className="w-full rounded-lg border border-[#d6cfc2] bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Tech Stack</label>
              <input
                type="text"
                value={draft.techStackText}
                onChange={(e) => setDraft({ ...draft, techStackText: e.target.value })}
                placeholder="React, Three.js, Firebase"
                className="w-full rounded-lg border border-[#d6cfc2] bg-white px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold">
              {isVi ? 'Ảnh Thumbnail' : 'Thumbnail URL'}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {draft.thumbnail && (
                <img
                  src={draft.thumbnail.replace(/^\/thumbnails\/(.+)\.png$/i, '/thumbnails/$1.webp')}
                  alt="Preview"
                  className="h-12 w-20 rounded border border-[#d6cfc2] bg-black object-cover"
                />
              )}
              <input
                type="text"
                value={draft.thumbnail}
                onChange={(e) => setDraft({ ...draft, thumbnail: e.target.value })}
                placeholder="/thumbnails/terminal.webp"
                className="min-w-0 flex-1 rounded-lg border border-[#d6cfc2] bg-white px-3 py-2"
              />
              <label className="cursor-pointer rounded-lg border border-[#d6cfc2] bg-white px-3 py-2 font-semibold hover:bg-[#faf7f2]">
                <Upload size={12} className="mr-1 inline" />
                <span>{isVi ? 'Tải ảnh' : 'Upload'}</span>
                <input type="file" accept="image/*" onChange={handleThumbUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-semibold">Live URL</label>
              <input
                type="text"
                value={draft.liveUrl}
                onChange={(e) => setDraft({ ...draft, liveUrl: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-lg border border-[#d6cfc2] bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">GitHub URL</label>
              <input
                type="text"
                value={draft.githubUrl}
                onChange={(e) => setDraft({ ...draft, githubUrl: e.target.value })}
                placeholder="https://github.com/..."
                className="w-full rounded-lg border border-[#d6cfc2] bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Download URL</label>
              <input
                type="text"
                value={draft.downloadUrl}
                onChange={(e) => setDraft({ ...draft, downloadUrl: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-lg border border-[#d6cfc2] bg-white px-3 py-2"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="rounded-lg border border-[#d6cfc2] bg-white px-4 py-2 font-semibold text-[#44403c] hover:bg-[#faf7f2]"
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ea580c] px-4 py-2 font-bold text-white hover:bg-[#c2410c] disabled:opacity-60"
            >
              <Save size={14} />
              <span>
                {saving ? (isVi ? 'Đang lưu...' : 'Saving...') : isVi ? 'Lưu dự án' : 'Save Project'}
              </span>
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="py-6 text-center text-xs text-[#78716c]">{isVi ? 'Đang tải...' : 'Loading...'}</p>
      ) : projects.length === 0 ? (
        <p className="py-6 text-center text-xs text-[#78716c]">
          {isVi ? 'Chưa có dự án nào.' : 'No projects yet.'}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => {
            const name = resolveBilingualText(p.title, p.titleEn, locale) || p.id;
            const thumb = (p.thumbnail || '/thumbnails/terminal.webp').replace(
              /^\/thumbnails\/(.+)\.png$/i,
              '/thumbnails/$1.webp',
            );
            return (
              <div
                key={p.id}
                className="flex flex-col overflow-hidden rounded-xl border border-[#e6dcc8] bg-[#faf7f2]"
              >
                <div className="aspect-[16/9] w-full bg-black">
                  <img src={thumb} alt={name} className="h-full w-full object-cover" />
                </div>
                <div className="flex flex-1 flex-col justify-between p-3 text-xs">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-[var(--font-mono)] text-[10px] font-bold text-[#78716c]">
                        #{p.order ?? 0}
                      </span>
                      {p.category && (
                        <span className="rounded bg-[#ffedd5] px-1.5 py-0.5 text-[10px] font-bold text-[#c2410c]">
                          {p.category}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 line-clamp-1 font-[var(--font-heading)] text-sm font-bold text-[#1c1917]">
                      {name}
                    </h3>
                  </div>

                  <div className="mt-3 flex justify-end gap-1.5 border-t border-[#e6dcc8] pt-2">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#d6cfc2] bg-white px-2.5 py-1 font-semibold text-[#44403c] hover:bg-[#fff7ed]"
                    >
                      <Edit2 size={12} />
                      <span>{isVi ? 'Sửa' : 'Edit'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={12} />
                      <span>{isVi ? 'Xóa' : 'Delete'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
