import { slugify } from './helpers.mjs';

export const SITE_URL = 'https://maxeo.net';
export const homePaths = { it: '/', en: '/en/' };
export const GITHUB_PROFILE = 'https://github.com/maxeo';
export const SITE_NAME = 'Matteo Burbui (maxeo) — portfolio';

export function absoluteUrl(path = '/') {
  return new URL(path, `${SITE_URL}/`).href;
}

export function projectPath(repository) {
  return `/progetti/${slugify(repository.name)}/`;
}

export function clampDescription(text, limit = 160) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  return `${clean.slice(0, limit - 1).replace(/\s+\S*$/, '')}…`;
}

export function isoDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? null : date.toISOString().slice(0, 10);
}

export function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function personNode(profile) {
  return {
    '@type': 'Person',
    '@id': `${SITE_URL}/#person`,
    name: profile.name || 'Matteo Burbui',
    alternateName: profile.login || 'maxeo',
    url: `${SITE_URL}/`,
    ...(profile.avatar_url ? { image: profile.avatar_url } : {}),
    sameAs: [GITHUB_PROFILE, ...(profile.links ?? []).map((link) => link.url)],
  };
}

export function homeJsonLd({ profile, repositories, description, language, url }) {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      '@id': `${url}#profilepage`,
      url,
      name: SITE_NAME,
      description,
      inLanguage: language,
      ...(profile.created_at ? { dateCreated: profile.created_at } : {}),
      ...(profile.fetchedAt ? { dateModified: profile.fetchedAt } : {}),
      mainEntity: personNode(profile),
      hasPart: repositories.map((repository) => ({
        '@type': 'SoftwareSourceCode',
        name: repository.name,
        url: absoluteUrl(projectPath(repository)),
        codeRepository: repository.html_url,
      })),
    },
  ];
}

export function projectJsonLd({ repository, profile, description }) {
  const url = absoluteUrl(projectPath(repository));
  const languages = Object.keys(repository.languages ?? {});
  const license = repository.license && repository.license !== 'NOASSERTION'
    ? `https://spdx.org/licenses/${repository.license}.html`
    : null;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareSourceCode',
      '@id': `${url}#code`,
      name: repository.name,
      description,
      url,
      codeRepository: repository.html_url,
      inLanguage: 'it',
      ...(languages.length ? { programmingLanguage: languages.slice(0, 6) } : {}),
      ...(repository.topics?.length ? { keywords: repository.topics.join(', ') } : {}),
      ...(repository.created_at ? { dateCreated: repository.created_at } : {}),
      ...(repository.pushed_at ? { dateModified: repository.pushed_at } : {}),
      ...(license ? { license } : {}),
      ...(repository.fork && repository.parent?.html_url ? { isBasedOn: repository.parent.html_url } : {}),
      author: repository.fork
        ? undefined
        : { '@id': `${SITE_URL}/#person` },
      maintainer: personNode(profile),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Portfolio', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: repository.name, item: url },
      ],
    },
  ];
}

export function renderSitemap(entries) {
  const urls = entries.map(({ path, lastmod }) => `  <url>\n    <loc>${absoluteUrl(path)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}\n  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function renderRobots() {
  return `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`;
}
