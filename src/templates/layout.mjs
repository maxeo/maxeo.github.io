import { en, enAttr, escapeHtml, renderProfileLinks } from './helpers.mjs';
import { GITHUB_PROFILE, SITE_NAME, clampDescription, serializeJsonLd } from './seo.mjs';

// Tema e lingua scelti prima del primo disegno: valgono la scelta salvata, altrimenti le preferenze del browser
// (tema del sistema; italiano se la prima lingua del browser è l'italiano, inglese in tutti gli altri casi).
const BOOT_SCRIPT = 'var d=document.documentElement,t,l;'
  + 'try{t=localStorage.getItem("maxeo-portfolio-theme");l=localStorage.getItem("maxeo-portfolio-lang")}catch(e){}'
  + 'd.dataset.theme=t==="light"||t==="dark"?t:(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");'
  + 'if(l!=="it"&&l!=="en"){l=((navigator.languages&&navigator.languages[0])||navigator.language||"it").toLowerCase().indexOf("it")===0?"it":"en"}'
  + 'd.lang=l;d.dataset.titleIt=document.title;if(l==="en"&&d.dataset.titleEn)document.title=d.dataset.titleEn;';

export function renderLayout({ title, titleEn, description, descriptionEn, body, base = './', canonicalUrl, ogType = 'website', image, jsonLd = [], noindex = false, bodyClass = '', links = [] }) {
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
    `<meta property="og:locale:alternate" content="en_US">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(metaDescription)}">`,
    canonicalUrl ? `<meta property="og:url" content="${escapeHtml(canonicalUrl)}">` : '',
    image ? `<meta property="og:image" content="${escapeHtml(image)}">` : '',
    `<meta name="twitter:card" content="summary">`,
    ...jsonLd.map((item) => `<script type="application/ld+json">${serializeJsonLd(item)}</script>`),
  ].filter(Boolean).join('\n  ');
  return `<!doctype html>
<html lang="it" data-theme="dark"${titleEn ? ` data-title-en="${escapeHtml(titleEn)}"` : ''}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark light">
  <title>${escapeHtml(title)}</title>
  ${seo}
  <link rel="icon" href="${assetBase}favicon.svg" type="image/svg+xml">
  <script>${BOOT_SCRIPT}</script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Inter:wght@400..800&display=swap">
  <link rel="stylesheet" href="${assetBase}site.css">
  <script defer src="${assetBase}site.js"></script>
</head>
<body${bodyClass ? ` class="${escapeHtml(bodyClass)}"` : ''}>
  <div class="backdrop" aria-hidden="true"><span class="blob blob-1"></span><span class="blob blob-2"></span><span class="blob blob-3"></span></div>
  <div class="scroll-progress" aria-hidden="true"></div>
  <a class="skip-link" href="#contenuto"${en('Skip to content')}>Salta al contenuto</a>
  <header class="topbar">
    <a class="brand" href="${base}" aria-label="Maxeo, homepage">
      <span class="brand-mark" aria-hidden="true">m.</span>
      <span>maxeo<span class="brand-dot">/</span>portfolio</span>
    </a>
    <nav class="topnav" aria-label="Navigazione principale"${enAttr('aria-label', 'Main navigation')}>
      <a class="nav-hide-sm" href="${anchorBase}#in-evidenza"${en('Featured')}>In evidenza</a><a href="${anchorBase}#progetti"${en('Projects')}>Progetti</a>
      <a class="nav-hide-sm" href="${GITHUB_PROFILE}" rel="me noopener noreferrer" target="_blank">GitHub <span aria-hidden="true">↗</span></a>
      <button class="lang-toggle" type="button" data-lang-toggle><span aria-hidden="true" data-lang-label>EN</span></button>
      <button class="theme-toggle" type="button" data-theme-toggle aria-label="Cambia tema" aria-pressed="false"><span aria-hidden="true">◐</span></button>
    </nav>
  </header>
  <main id="contenuto">
    ${body}
  </main>
  <footer class="site-footer">
    <div><span class="brand-mark brand-mark-small" aria-hidden="true">m.</span><span>Matteo Burbui · maxeo</span></div>
    <p${descriptionEn ? en(escapeHtml(clampDescription(descriptionEn))) : ''}>${escapeHtml(metaDescription)}</p>
    ${renderProfileLinks(links)}
  </footer>
</body>
</html>
`;
}
