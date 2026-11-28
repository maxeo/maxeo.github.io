import { escapeHtml, renderProfileLinks } from './helpers.mjs';
import { renderLayout } from './layout.mjs';
import { absoluteUrl, homePaths, homeJsonLd } from './seo.mjs';

// La homepage contiene solo la struttura: progetti, numeri e aree vengono letti da data/portfolio.json
// (rigenerato ogni giorno) e riallineati in tempo reale con l'API pubblica di GitHub da assets/site.js.
export function renderHome({ profile, repositories, language = 'it' }) {
  const t = (it, en) => language === 'en' ? en : it;
  const assetBase = t('./assets/', '../assets/');
  const name = profile.name || 'Matteo Burbui';
  const safeName = escapeHtml(name);
  const body = `<section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <p class="eyebrow reveal" style="--d:0"><span class="live-dot" aria-hidden="true"></span><span>${safeName} · maxeo</span></p>
      <h1 id="hero-title" class="hero-title"><span class="line reveal" style="--d:1">${t(`Codice che diventa`, `I build`)}</span> <span class="line line-word reveal" style="--d:2"><span class="hero-rotator" data-rotator aria-live="off"><span class="hero-word" data-rotator-first>${t(`progetti.`, `projects.`)}</span></span></span></h1>
      <p class="hero-lede reveal" style="--d:3">${t('Sviluppo .NET, agenti AI e progetti web dal 2010. Nel portfolio trovi anche integrazioni per Home Assistant, oggetti stampati in 3D e storie da ascoltare.', 'I’ve built for the web since 2010. My projects span .NET, AI agents, Home Assistant integrations, 3D printing and audio stories.')}</p>
      <div class="hero-actions reveal" style="--d:4"><a class="button button-primary" href="#progetti">${t(`Esplora i progetti <span aria-hidden="true">↓</span>`, `Explore the projects <span aria-hidden="true">↓</span>`)}</a><a class="button button-ghost" href="https://github.com/maxeo" target="_blank" rel="me noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a></div>
      ${renderProfileLinks(profile.links, { language, className: 'social-links hero-links reveal' })}
      <a class="demo-pill reveal" style="--d:5" href="#prova" data-demo-pill hidden><span class="play-icon" aria-hidden="true">▶</span><span data-demo-pill-text>${t('Progetti da provare online', 'Projects to try online')}</span><span aria-hidden="true">→</span></a>
    </div>
    <div class="orbit-stage" data-orbit aria-label="${t(`Aree dei progetti`, `Project areas`)}">
      <div class="orbit-scene" data-orbit-scene>
        <svg class="orbit-rings" viewBox="-200 -200 400 400" aria-hidden="true"><ellipse class="ring ring-1" rx="182" ry="74"/><ellipse class="ring ring-2" rx="150" ry="118" transform="rotate(-28)"/><ellipse class="ring ring-3" rx="118" ry="168" transform="rotate(36)"/></svg>
        <div class="orbit-core" data-orbit-core aria-hidden="true"><span class="core-glow"></span><img class="core-mark" src="${assetBase}favicon.svg" width="64" height="64" alt=""><span class="core-count" data-core-count></span></div>
        <div class="orbit-nodes" data-orbit-nodes></div>
      </div>
      <button class="motion-button" type="button" data-motion-permission hidden>${t(`Attiva il movimento`, `Enable motion`)}</button>
      <p class="orbit-hint" data-orbit-hint aria-hidden="true">${t("Muovi il cursore · clicca un'area", 'Move the cursor · click an area')}</p>
    </div>
  </section>

  <section class="stats" aria-label="${t(`Numeri del portfolio`, `Portfolio in numbers`)}">
    <div class="stat reveal" style="--d:0"><strong data-stat="total">–</strong><span>${t(`repository pubblici`, `public repositories`)}</span></div>
    <div class="stat reveal" style="--d:1"><strong data-stat="active">–</strong><span>${t(`attivi`, `active`)}</span></div>
    <div class="stat reveal" style="--d:2"><strong data-stat="archived">–</strong><span>${t(`archiviati`, `archived`)}</span></div>
    <div class="stat reveal" style="--d:3"><strong data-stat="fork">–</strong><span>fork</span></div>
  </section>

  <section class="section" id="in-evidenza" aria-labelledby="featured-title">
    <div class="section-heading reveal"><p class="eyebrow">${t(`In evidenza su GitHub`, `Featured on GitHub`)}</p><h2 id="featured-title">${t(`Da dove iniziare<span class="accent-dot">.</span>`, `Where to start<span class="accent-dot">.</span>`)}</h2><p>${t(`I progetti fissati sul profilo GitHub, con le loro anteprime.`, `The projects pinned on my GitHub profile, with their previews.`)}</p></div>
    <div class="feature-grid" data-featured><div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div></div>
  </section>

  <section class="section demo-section" id="prova" aria-labelledby="demo-title" hidden>
    <div class="section-heading reveal"><p class="eyebrow">${t(`<span class="live-dot" aria-hidden="true"></span>Funzionano nel browser · GitHub Pages`, `<span class="live-dot" aria-hidden="true"></span>Running in the browser · GitHub Pages`)}</p><h2 id="demo-title">${t(`Provali subito<span class="accent-dot">.</span>`, `Try them now<span class="accent-dot">.</span>`)}</h2><p>${t(`Niente da installare: questi progetti hanno una versione pubblicata su GitHub Pages da aprire e usare. Le anteprime qui sotto sono le pagine vere.`, `Nothing to install: these projects have a version published on GitHub Pages that you can open and use. The previews below are the real pages.`)}</p></div>
    <div class="demo-grid" data-demos></div>
  </section>

  <section class="section" id="progetti" aria-labelledby="projects-title">
    <div class="section-heading reveal"><p class="eyebrow" data-directory-eyebrow>${t(`Tutti i repository`, `All repositories`)}</p><h2 id="projects-title">${t(`Il laboratorio<span class="accent-dot">.</span>`, `The lab<span class="accent-dot">.</span>`)}</h2><p>${t(`Filtra per stato, area o tecnologia, oppure cerca per nome, descrizione, linguaggio e topic.`, `Filter by status, area or technology, or search by name, description, language and topic.`)}</p></div>
    <div class="directory-tools reveal">
      <label class="search-field"><span aria-hidden="true">⌕</span><span class="sr-only">${t(`Cerca tra i progetti`, `Search the projects`)}</span><input type="search" inputmode="search" autocomplete="off" placeholder="${t(`Cerca un progetto…`, `Search for a project…`)}" data-search-input></label>
      <div class="chip-scroller" role="group" aria-label="${t(`Filtra per stato`, `Filter by status`)}" data-status-filters>
        <button type="button" class="filter-chip is-selected" data-status="recent" aria-pressed="true">${t(`<span class="recent-icon" aria-hidden="true">↻</span> Ultimi aggiornati <span data-count="recent"></span>`, `<span class="recent-icon" aria-hidden="true">↻</span> Recently updated <span data-count="recent"></span>`)}</button>
        <button type="button" class="filter-chip" data-status="all" aria-pressed="false">${t(`Tutti <span data-count="all"></span>`, `All <span data-count="all"></span>`)}</button>
        <button type="button" class="filter-chip demo-chip" data-status="demo" aria-pressed="false">${t(`<span class="play-icon" aria-hidden="true">▶</span> Provabili online <span data-count="demo"></span>`, `<span class="play-icon" aria-hidden="true">▶</span> Try online <span data-count="demo"></span>`)}</button>
        <button type="button" class="filter-chip" data-status="active" aria-pressed="false">${t(`Attivi <span data-count="active"></span>`, `Active <span data-count="active"></span>`)}</button>
        <button type="button" class="filter-chip" data-status="archived" aria-pressed="false">${t(`Archiviati <span data-count="archived"></span>`, `Archived <span data-count="archived"></span>`)}</button>
        <button type="button" class="filter-chip" data-status="fork" aria-pressed="false">Fork <span data-count="fork"></span></button>
      </div>
      <div class="chip-scroller area-chips" role="group" aria-label="${t(`Filtra per area`, `Filter by area`)}" data-area-filters></div>
      <div class="technology-filters" role="group" aria-label="${t('Filtra per tecnologia', 'Filter by technology')}" data-technology-filters>
        <div class="technology-primary" data-technology-primary></div>
        <select class="filter-chip technology-chip" aria-label="${t('Altre tecnologie', 'More technologies')}" data-technology-more hidden></select>
      </div>
    </div>
    <p class="results-status" data-results-status aria-live="polite">${t('Caricamento dei progetti…', 'Loading projects…')}</p>
    <div class="repo-grid" data-repository-grid></div>
    <p class="empty-state" data-empty-state hidden>${t(`Nessun progetto corrisponde alla ricerca. Prova un altro termine.`, `No project matches your search. Try another term.`)}</p>
    <noscript><p class="empty-state">${t("L'elenco dei progetti richiede JavaScript. Puoi consultarlo direttamente su", 'The project list requires JavaScript. You can browse it directly on')} <a href="https://github.com/maxeo?tab=repositories">GitHub</a>.</p></noscript>
  </section>

  <section class="about reveal" aria-labelledby="about-title">
    <div class="about-symbol" aria-hidden="true">{ }</div>
    <div><p class="eyebrow">${t(`Sempre aggiornato`, `Always up to date`)}</p><h2 id="about-title">${t(`Il portfolio si aggiorna da solo.`, `This portfolio updates itself.`)}</h2><p>${t(`Ogni giorno il sito rilegge i repository pubblici e il profilo GitHub; aprendo la pagina, l'elenco viene anche confrontato in tempo reale con GitHub, così un progetto nuovo compare subito.`, `Every day the site re-reads the public repositories and the GitHub profile; when you open the page, the list is also checked live against GitHub, so a new project shows up right away.`)}</p>${renderProfileLinks(profile.links, { className: 'social-links about-links', withLabels: true })}</div>
  </section>`;
  const description = t(
    `Portfolio di ${name} (maxeo): ${repositories.length} repository GitHub pubblici tra software, web, automazione, Home Assistant e stampa 3D.`,
    `Portfolio of ${name} (maxeo): ${repositories.length} public GitHub repositories spanning software, web, automation, Home Assistant and 3D printing.`,
  );
  const canonicalUrl = absoluteUrl(homePaths[language]);
  return renderLayout({
    title: t(`${name} (maxeo) — portfolio dei progetti GitHub`, `${name} (maxeo) — GitHub projects portfolio`),
    description,
    body,
    assetBase,
    language,
    canonicalUrl,
    ogType: 'profile',
    image: profile.avatar_url,
    jsonLd: homeJsonLd({ profile, repositories, description, language, url: canonicalUrl }),
    bodyClass: 'is-home',
    links: profile.links,
  });
}
