import { en, enAttr, escapeHtml, renderProfileLinks } from './helpers.mjs';
import { GITHUB_PROFILE, SITE_NAME, absoluteUrl, clampDescription, homePaths, serializeJsonLd } from './seo.mjs';

// Tema e lingua scelti prima del primo disegno: valgono la scelta salvata, altrimenti le preferenze del browser
// (tema del sistema; italiano se la prima lingua del browser è l'italiano, inglese in tutti gli altri casi).
const BOOT_SCRIPT = 'var d=document.documentElement,t,l;'
  + 'try{t=localStorage.getItem("maxeo-portfolio-theme");l=localStorage.getItem("maxeo-portfolio-lang")}catch(e){}'
  + 'd.dataset.theme=t==="light"||t==="dark"?t:(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");'
  + 'if(d.hasAttribute("data-fixed-language"))return;'
  + 'if(l!=="it"&&l!=="en"){l=((navigator.languages&&navigator.languages[0])||navigator.language||"it").toLowerCase().indexOf("it")===0?"it":"en"}'
  + 'd.lang=l;d.dataset.titleIt=document.title;if(l==="en"&&d.dataset.titleEn)document.title=d.dataset.titleEn;';

export function renderLayout({ title, titleEn, description, descriptionEn, body, base = './', assetBase = `${base}assets/`, language, languagePaths = homePaths, canonicalUrl, ogType = 'website', image, jsonLd = [], noindex = false, bodyClass = '', links = [] }) {
  const anchorBase = base === './' ? '' : base;
  const english = language === 'en';
  const otherLanguage = english ? 'it' : 'en';
  const text = (it, en) => english ? en : it;
  const translated = (value) => language ? '' : en(value);
  const translatedAttr = (name, value) => language ? '' : enAttr(name, value);
  const metaDescription = clampDescription(description);
  const seo = [
    `<meta name="description" content="${escapeHtml(metaDescription)}">`,
    noindex ? '<meta name="robots" content="noindex">' : '',
    canonicalUrl ? `<link rel="canonical" href="${escapeHtml(canonicalUrl)}">` : '',
    ...(language ? Object.entries(languagePaths).map(([lang, path]) => `<link rel="alternate" hreflang="${lang}" href="${absoluteUrl(path)}">`) : []),
    `<link rel="me" href="${GITHUB_PROFILE}">`,
    `<meta property="og:type" content="${escapeHtml(ogType)}">`,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}">`,
    `<meta property="og:locale" content="${text('it_IT', 'en_US')}">`,
    `<meta property="og:locale:alternate" content="${text('en_US', 'it_IT')}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(metaDescription)}">`,
    canonicalUrl ? `<meta property="og:url" content="${escapeHtml(canonicalUrl)}">` : '',
    image ? `<meta property="og:image" content="${escapeHtml(image)}">` : '',
    `<meta name="twitter:card" content="summary">`,
    ...jsonLd.map((item) => `<script type="application/ld+json">${serializeJsonLd(item)}</script>`),
  ].filter(Boolean).join('\n  ');
  return `<!doctype html>
<html lang="${language ?? 'it'}" data-theme="dark"${language ? ' data-fixed-language' : ''}${titleEn ? ` data-title-en="${escapeHtml(titleEn)}"` : ''}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark light">
  <title>${escapeHtml(title)}</title>
  ${seo}
  <link rel="icon" href="${assetBase}favicon.svg" type="image/svg+xml">
  <script>(()=>{${BOOT_SCRIPT}})();</script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Inter:wght@400..800&display=swap">
  <link rel="stylesheet" href="${assetBase}site.css">
  <script defer src="${assetBase}site.js"></script>
</head>
<body${bodyClass ? ` class="${escapeHtml(bodyClass)}"` : ''}>
  <div class="backdrop" aria-hidden="true"><span class="blob blob-1"></span><span class="blob blob-2"></span><span class="blob blob-3"></span></div>
  <div class="scroll-progress" aria-hidden="true"></div>
  <a class="skip-link" href="#contenuto"${translated('Skip to content')}>${text('Salta al contenuto', 'Skip to content')}</a>
  <header class="topbar">
    <a class="brand" href="${base}" aria-label="Maxeo, homepage">
      <img class="brand-mark" src="${assetBase}favicon.svg" width="32" height="32" alt="">
      <span>maxeo<span class="brand-dot">/</span>portfolio</span>
    </a>
    <nav class="topnav" aria-label="${text('Navigazione principale', 'Main navigation')}"${translatedAttr('aria-label', 'Main navigation')}>
      <a class="nav-hide-sm" href="${anchorBase}#in-evidenza"${translated('Featured')}>${text('In evidenza', 'Featured')}</a><a href="${anchorBase}#progetti"${translated('Projects')}>${text('Progetti', 'Projects')}</a>
      <a class="nav-hide-sm" href="${GITHUB_PROFILE}" rel="me noopener noreferrer" target="_blank">GitHub <span aria-hidden="true">↗</span></a>
      ${language
        ? `<a class="lang-toggle" data-language-link href="${english ? '../' : './en/'}" hreflang="${otherLanguage}" lang="${otherLanguage}" aria-label="${text('Switch to English', "Passa all’italiano")}">${otherLanguage.toUpperCase()}</a>`
        : '<button class="lang-toggle" type="button" data-lang-toggle><span aria-hidden="true" data-lang-label>EN</span></button>'}
      <button class="theme-toggle" type="button" data-theme-toggle aria-label="${text('Cambia tema', 'Switch theme')}" aria-pressed="false"><span aria-hidden="true">◐</span></button>
    </nav>
  </header>
  <main id="contenuto">
    ${body}
  </main>
  <footer class="site-footer">
    <div><img class="brand-mark" src="${assetBase}favicon.svg" width="26" height="26" alt=""><span>Matteo Burbui · maxeo</span></div>
    <p${descriptionEn ? en(escapeHtml(clampDescription(descriptionEn))) : ''}>${escapeHtml(metaDescription)}</p>
    ${renderProfileLinks(links, { language })}
  </footer>
</body>
</html>
`;
}
