import { escapeHtml, renderProfileLinks } from './helpers.mjs';
import { GITHUB_PROFILE, SITE_NAME, clampDescription, serializeJsonLd } from './seo.mjs';

export function renderLayout({ title, description, body, base = './', canonicalUrl, ogType = 'website', image, jsonLd = [], noindex = false, bodyClass = '', links = [] }) {
  const assetBase = `${base}assets/`;
  const anchorBase = base === './' ? '' : base;
  const metaDescription = clampDescription(description);
  const seo = [
    `<meta name="description" content="${escapeHtml(metaDescription)}">`,
    noindex ? '<meta name="robots" content="noindex">' : '',
    canonicalUrl ? `<link rel="canonical" href="${escapeHtml(canonicalUrl)}">` : '',
    `<link rel="me" href="${GITHUB_PROFILE}">`,
    `<meta property="og:type" content="${escapeHtml(ogType)}">`,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}">`,
    `<meta property="og:locale" content="it_IT">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(metaDescription)}">`,
    canonicalUrl ? `<meta property="og:url" content="${escapeHtml(canonicalUrl)}">` : '',
    image ? `<meta property="og:image" content="${escapeHtml(image)}">` : '',
    `<meta name="twitter:card" content="summary">`,
    ...jsonLd.map((item) => `<script type="application/ld+json">${serializeJsonLd(item)}</script>`),
  ].filter(Boolean).join('\n  ');
  return `<!doctype html>
<html lang="it" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark light">
  <title>${escapeHtml(title)}</title>
  ${seo}
  <link rel="icon" href="${assetBase}favicon.svg" type="image/svg+xml">
  <script>try{var t=localStorage.getItem("maxeo-portfolio-theme");document.documentElement.dataset.theme=t==="light"||t==="dark"?t:(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark")}catch(e){}</script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Inter:wght@400..800&display=swap">
  <link rel="stylesheet" href="${assetBase}site.css">
  <script defer src="${assetBase}site.js"></script>
</head>
<body${bodyClass ? ` class="${escapeHtml(bodyClass)}"` : ''}>
  <div class="backdrop" aria-hidden="true"><span class="blob blob-1"></span><span class="blob blob-2"></span><span class="blob blob-3"></span></div>
  <div class="scroll-progress" aria-hidden="true"></div>
  <a class="skip-link" href="#contenuto">Salta al contenuto</a>
  <header class="topbar">
    <a class="brand" href="${base}" aria-label="Maxeo, homepage">
      <span class="brand-mark" aria-hidden="true">m.</span>
      <span>maxeo<span class="brand-dot">/</span>portfolio</span>
    </a>
    <nav class="topnav" aria-label="Navigazione principale">
      <a class="nav-hide-sm" href="${anchorBase}#in-evidenza">In evidenza</a><a href="${anchorBase}#progetti">Progetti</a>
      <a class="nav-hide-sm" href="${GITHUB_PROFILE}" rel="me noopener noreferrer" target="_blank">GitHub <span aria-hidden="true">↗</span></a>
      <button class="theme-toggle" type="button" data-theme-toggle aria-label="Cambia tema" aria-pressed="false"><span aria-hidden="true">◐</span></button>
    </nav>
  </header>
  <main id="contenuto">
    ${body}
  </main>
  <footer class="site-footer">
    <div><span class="brand-mark brand-mark-small" aria-hidden="true">m.</span><span>Matteo Burbui · maxeo</span></div>
    <p>${escapeHtml(metaDescription)}</p>
    ${renderProfileLinks(links)}
  </footer>
</body>
</html>
`;
}
