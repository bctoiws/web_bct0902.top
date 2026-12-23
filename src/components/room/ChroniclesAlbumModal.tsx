import { useEffect, useRef } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Briefcase, GraduationCap, School, Star, X } from 'lucide-react';
import type { Locale } from '../../i18n/config';
import { t, tRaw } from '../../i18n/utils';

interface ChroniclesAlbumModalProps {
  open: boolean;
  locale: Locale;
  images?: string[];
  onClose: () => void;
}

const MILESTONE_ICONS = [School, School, School, GraduationCap, Star, Briefcase];

/**
 * Chronicles Timeline Modal combining AutoLogin-Portable's warm sand/ivory & antique-gold
 * aesthetic with the original PersonalChronicles alternating curvy-path timeline.
 */
export default function ChroniclesAlbumModal({
  open,
  locale,
  images = [],
  onClose,
}: ChroniclesAlbumModalProps) {
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const timelineWrapRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    container: scrollBodyRef,
    target: timelineWrapRef,
    offset: ['start start', 'end end'],
  });
  const pathLength = useSpring(scrollYProgress, { stiffness: 110, damping: 28 });

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const milestones = Array.from({ length: 6 }, (_, idx) => {
    const num = idx + 1;
    const rawAch = tRaw<string[]>(locale, `chronicles.m${num}.achievements`);
    return {
      year: t(locale, `chronicles.m${num}.year`),
      title: t(locale, `chronicles.m${num}.title`),
      desc: t(locale, `chronicles.m${num}.desc`),
      achievements: Array.isArray(rawAch) ? rawAch : [],
      image: images[idx],
      Icon: MILESTONE_ICONS[idx] ?? Star,
    };
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(locale, 'chronicles.title')}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f1b16]/55 p-2 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#d9c7a3] bg-[#faf8f4] text-[#1f1b16] shadow-[0_24px_64px_rgba(31,27,22,0.32)]">
        {/* AutoLogin-Portable style Topbar */}
        <header className="flex items-center justify-between gap-3 border-b border-[#d9c7a3] bg-[#f1ebe0] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/logobct.png"
              alt="BCT0902"
              className="h-9 w-9 rounded-[10px] border border-[#d9c7a3] object-cover shadow-[0_4px_12px_rgba(184,137,45,0.22)]"
            />
            <div className="min-w-0">
              <b className="block truncate text-sm font-bold tracking-tight text-[#1f1b16] sm:text-[15px]">
                {t(locale, 'chronicles.title')}
              </b>
              <small className="block truncate text-[11px] font-medium text-[#6f6659]">
                {t(locale, 'chronicles.subtitle')}
              </small>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t(locale, 'chronicles.close_album')}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#d9c7a3] bg-white text-[#6f6659] transition-colors hover:border-[#b8892d] hover:text-[#9f731f]"
          >
            <X size={17} />
          </button>
        </header>

        {/* Scrollable Timeline Body */}
        <div ref={scrollBodyRef} className="overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
          <div ref={timelineWrapRef} className="relative mx-auto max-w-4xl pb-6">
            {/* Desktop Center Curvy SVG Path */}
            <svg
              width="100%"
              height="100%"
              viewBox="0 0 100 1000"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
            >
              <path
                d="M50,0 C70,100 30,200 50,300 C70,400 30,500 50,600 C70,700 30,800 50,900 C70,950 50,1000 50,1000"
                fill="none"
                stroke="#e9e1d2"
                strokeWidth="0.6"
              />
              <motion.path
                d="M50,0 C70,100 30,200 50,300 C70,400 30,500 50,600 C70,700 30,800 50,900 C70,950 50,1000 50,1000"
                fill="none"
                stroke="#b8892d"
                strokeWidth="1.4"
                style={{ pathLength }}
              />
            </svg>

            {/* Mobile Left Vertical Rail */}
            <div
              className="absolute bottom-4 left-3.5 top-2 w-[2px] bg-gradient-to-b from-[#b8892d] via-[#d9c7a3] to-transparent md:hidden"
              aria-hidden="true"
            />

            <div className="flex flex-col gap-8 md:gap-14">
              {milestones.map((item, idx) => {
                const Icon = item.Icon;
                const isEven = idx % 2 === 0;
                return (
                  <div
                    key={idx}
                    className={`relative flex pl-10 md:pl-0 ${
                      isEven ? 'md:justify-start md:pr-[5%]' : 'md:justify-end md:pl-[5%]'
                    }`}
                  >
                    {/* Timeline Node */}
                    <div
                      aria-hidden="true"
                      className="absolute left-3.5 top-6 z-10 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full border-2 border-[#faf8f4] bg-[#b8892d] shadow-[0_0_0_4px_#f6eedb] md:left-1/2 md:top-8 md:h-6 md:w-6"
                    >
                      <span className="h-2 w-2 rounded-full bg-white" />
                    </div>

                    {/* Milestone Card */}
                    <article className="relative w-full overflow-hidden rounded-2xl border border-[#e9e1d2] bg-white p-5 shadow-[0_8px_24px_rgba(130,102,42,0.07)] transition-colors hover:border-[#d9c7a3] md:w-[45%] md:p-6">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded-full border border-[#d9c7a3] bg-[#f6eedb] px-3 py-0.5 font-[var(--font-mono)] text-xs font-bold text-[#9f731f]">
                          {item.year}
                        </span>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#e9e1d2] bg-[#fdfbf7] text-[#b8892d]">
                          <Icon size={16} />
                        </span>
                      </div>

                      <h3 className="mt-3 font-[var(--font-heading)] text-lg font-bold text-[#1f1b16]">
                        {item.title}
                      </h3>
                        <p className="mt-1.5 font-[var(--font-sans)] text-sm leading-relaxed text-[#6f6659]">{item.desc}</p>

                        {item.achievements.length > 0 && (
                          <ul className="mt-3.5 flex flex-col gap-1.5 border-l-2 border-[#d9c7a3] pl-3 font-[var(--font-sans)]">
                          {item.achievements.map((ach, aIdx) => (
                            <li
                              key={aIdx}
                              className="flex items-start gap-2 text-xs leading-relaxed text-[#1f1b16] sm:text-[13px]"
                            >
                              <span
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#b8892d]"
                                aria-hidden="true"
                              />
                              <span>{ach}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {item.image && (
                        <div className="mt-4 overflow-hidden rounded-xl border border-[#e9e1d2]">
                          <img
                            src={item.image}
                            alt={item.title}
                            loading="lazy"
                            className="h-44 w-full object-cover sm:h-48"
                          />
                        </div>
                      )}

                      {/* Watermark Icon */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-4 -right-4 -rotate-12 text-[#b8892d] opacity-[0.06]"
                      >
                        <Icon size={116} />
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
