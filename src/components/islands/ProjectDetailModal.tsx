import { useEffect } from 'react';
import { Code2, Download, ExternalLink, X } from 'lucide-react';
import type { Locale } from '../../i18n/config';
import { formatNumber, t } from '../../i18n/utils';
import { resolveBilingualText, type ProjectRecord } from '../../lib/firestore-data';
import { sanitizeSafeUrl } from '../../lib/validation';

interface Props {
  project: ProjectRecord | null;
  locale: Locale;
  onClose: () => void;
}

export default function ProjectDetailModal({ project, locale, onClose }: Props) {
  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const title = resolveBilingualText(project.title, project.titleEn, locale) || project.id;
  const description = resolveBilingualText(project.description, project.descriptionEn, locale);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181410]/70 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#e2d8c5] bg-[#FFFDF9] text-[#1f1b16] shadow-[0_24px_60px_rgba(15,23,42,0.35)]">
        <header className="flex items-center justify-between gap-4 border-b border-[#ece3d2] bg-[#faf5ea] px-5 py-4 sm:px-7">
          <div className="min-w-0">
            {project.category && (
              <span className="inline-block rounded-md bg-[#efe3c8] px-2.5 py-0.5 font-[var(--font-heading)] text-[11px] font-bold uppercase tracking-wider text-[#9f731f]">
                {project.category}
              </span>
            )}
            <h2 className="mt-1 truncate font-[var(--font-heading)] text-xl font-extrabold text-[#1f1b16] sm:text-2xl">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#dfd3bc] bg-white text-[#4b4338] transition-colors hover:border-[#b8892d] hover:text-[#1f1b16]"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="overflow-y-auto p-5 sm:p-7">
          {project.thumbnail && (
            <div className="overflow-hidden rounded-xl border border-[#e6dcc8] bg-[#141115]">
              <img
                src={project.thumbnail.replace(/^\/thumbnails\/(.+)\.png$/i, '/thumbnails/$1.webp')}
                alt={title}
                className="max-h-80 w-full object-cover"
              />
            </div>
          )}

          {description && (
            <p className="mt-5 whitespace-pre-line font-[var(--font-body)] text-sm leading-relaxed text-[#4b4338] sm:text-base">
              {description}
            </p>
          )}

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {Array.isArray(project.techStack) && project.techStack.length > 0 && (
              <div className="rounded-xl border border-[#ebe2d0] bg-[#faf7f0] p-4">
                <h3 className="font-[var(--font-heading)] text-xs font-bold uppercase tracking-wider text-[#786c5a]">
                  {t(locale, 'project.tech_used')}
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {project.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg border border-[#e2d8c5] bg-white px-2.5 py-1 font-[var(--font-heading)] text-xs font-semibold text-[#2d261e]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-[#ebe2d0] bg-[#faf7f0] p-4">
              <h3 className="font-[var(--font-heading)] text-xs font-bold uppercase tracking-wider text-[#786c5a]">
                {t(locale, 'project.specs')}
              </h3>
              <dl className="mt-3 space-y-2 text-sm">
                {project.category && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#786c5a]">{t(locale, 'project.category')}</dt>
                    <dd className="font-semibold text-[#1f1b16]">{project.category}</dd>
                  </div>
                )}
                {project.platform && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#786c5a]">{t(locale, 'project.platform')}</dt>
                    <dd className="font-semibold text-[#1f1b16]">{project.platform}</dd>
                  </div>
                )}
                {project.version && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#786c5a]">{t(locale, 'project.version')}</dt>
                    <dd className="font-semibold text-[#1f1b16]">{project.version}</dd>
                  </div>
                )}
                {typeof project.views === 'number' && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#786c5a]">{t(locale, 'project.views')}</dt>
                    <dd className="font-semibold text-[#1f1b16]">
                      {formatNumber(locale, project.views)}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          {(() => {
            const safeLiveUrl = sanitizeSafeUrl(project.liveUrl, false);
            const safeDownloadUrl = sanitizeSafeUrl(project.downloadUrl, false);
            const safeGithubUrl = sanitizeSafeUrl(project.githubUrl, false);
            if (!safeLiveUrl && !safeDownloadUrl && !safeGithubUrl) return null;
            return (
              <div className="mt-6 flex flex-wrap gap-3 border-t border-[#ece3d2] pt-5">
                {safeLiveUrl && (
                  <a
                    href={safeLiveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#b8892d] px-4 py-2 font-[var(--font-heading)] text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#9f731f]"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>{t(locale, 'project.live_demo')}</span>
                  </a>
                )}
                {safeDownloadUrl && (
                  <a
                    href={safeDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#dfd3bc] bg-white px-4 py-2 font-[var(--font-heading)] text-xs font-bold uppercase tracking-wider text-[#1f1b16] transition-colors hover:border-[#b8892d] hover:text-[#9f731f]"
                  >
                    <Download className="h-4 w-4" />
                    <span>{t(locale, 'project.download_action')}</span>
                  </a>
                )}
                {safeGithubUrl && (
                  <a
                    href={safeGithubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#dfd3bc] bg-white px-4 py-2 font-[var(--font-heading)] text-xs font-bold uppercase tracking-wider text-[#1f1b16] transition-colors hover:border-[#b8892d] hover:text-[#9f731f]"
                  >
                    <Code2 className="h-4 w-4" />
                    <span>{t(locale, 'project.view_github')}</span>
                  </a>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
