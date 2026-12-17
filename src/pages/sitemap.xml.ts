import type { APIRoute } from 'astro';
import { SUPPORTED_LOCALES } from '../i18n/config';

const SITE_URL = 'https://bct0902.top';

const PUBLIC_PATHS = [
  '/',
  '/blog/',
  '/chronicles/',
  '/showcase/',
  '/shortener/',
  '/quiz-maker/',
];

export const GET: APIRoute = () => {
  const urls = PUBLIC_PATHS.flatMap((path) =>
    SUPPORTED_LOCALES.map((lang) => {
      const loc = `${SITE_URL}/${lang}${path === '/' ? '/' : path}`;
      const alternates = SUPPORTED_LOCALES.map(
        (altLang) =>
          `    <xhtml:link rel="alternate" hreflang="${altLang}" href="${SITE_URL}/${altLang}${path === '/' ? '/' : path}" />`,
      ).join('\n');

      return `  <url>\n    <loc>${loc}</loc>\n${alternates}\n    <changefreq>weekly</changefreq>\n    <priority>${path === '/' ? '1.0' : '0.8'}</priority>\n  </url>`;
    }),
  ).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
