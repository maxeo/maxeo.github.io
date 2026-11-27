import { en, enAttr, escapeHtml, renderProfileLinks } from './helpers.mjs';
import { renderLayout } from './layout.mjs';
import { SITE_URL, homeJsonLd } from './seo.mjs';

// La homepage contiene solo la struttura: progetti, numeri e aree vengono letti da data/portfolio.json
// (rigenerato ogni giorno) e riallineati in tempo reale con l'API pubblica di GitHub da assets/site.js.
// I testi sono in italiano con la traduzione inglese in data-en (vedi helpers.en).
export function renderHome({ profile, repositories }) {
  const name = profile.name || 'Matteo Burbui';
  const safeName = escapeHtml(name);
  const body = `<section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <p class="eyebrow reveal" style="--d:0"><span class="live-dot" aria-hidden="true"></span><span>${safeName} · maxeo</span></p>
      <h1 id="hero-title" class="hero-title"><span class="line reveal" style="--d:1"${en('Code that turns into')}>Codice che diventa</span> <span class="line line-word reveal" style="--d:2"><span class="hero-rotator" data-rotator aria-live="off"><span class="hero-word" data-rotator-first${en('projects.')}>progetti.</span></span></span></h1>
      <p class="hero-lede reveal" style="--d:3"${en(`${safeName}: .NET development and AI agents, building for the web since 2010, Home Assistant, 3D printing and stories to listen to. Play with the «mx» system: move it with your cursor, drag it or tilt your phone, and tap an area to see its projects.`)}>${safeName}: sviluppo .NET e agenti AI, web dal 2010, Home Assistant, stampa 3D e storie da ascoltare. Gioca con il sistema «mx»: muovilo con il cursore, trascinalo o inclina il telefono, e tocca un'area per vedere i suoi progetti.</p>
      <div class="hero-actions reveal" style="--d:4"><a class="button button-primary" href="#progetti"${en('Explore the projects <span aria-hidden="true">↓</span>')}>Esplora i progetti <span aria-hidden="true">↓</span></a><a class="button button-ghost" href="https://github.com/maxeo" target="_blank" rel="me noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a></div>
      ${renderProfileLinks(profile.links, { className: 'social-links hero-links reveal' })}
      <a class="demo-pill reveal" style="--d:5" href="#prova" data-demo-pill hidden><span class="play-icon" aria-hidden="true">▶</span><span data-demo-pill-text>Progetti da provare online</span><span aria-hidden="true">→</span></a>
    </div>
    <div class="orbit-stage" data-orbit aria-label="Aree dei progetti"${enAttr('aria-label', 'Project areas')}>
      <div class="orbit-scene" data-orbit-scene>
        <svg class="orbit-rings" viewBox="-200 -200 400 400" aria-hidden="true"><ellipse class="ring ring-1" rx="182" ry="74"/><ellipse class="ring ring-2" rx="150" ry="118" transform="rotate(-28)"/><ellipse class="ring ring-3" rx="118" ry="168" transform="rotate(36)"/></svg>
        <div class="orbit-core" data-orbit-core aria-hidden="true"><span class="core-glow"></span><span class="core-label">mx</span><span class="core-count" data-core-count></span></div>
        <div class="orbit-nodes" data-orbit-nodes></div>
      </div>
      <button class="motion-button" type="button" data-motion-permission hidden${en('Enable motion')}>Attiva il movimento</button>
      <p class="orbit-hint" data-orbit-hint aria-hidden="true">Muovi il cursore · clicca un'area</p>
    </div>
  </section>

  <section class="stats" aria-label="Numeri del portfolio"${enAttr('aria-label', 'Portfolio in numbers')}>
    <div class="stat reveal" style="--d:0"><strong data-stat="total">–</strong><span${en('public repositories')}>repository pubblici</span></div>
    <div class="stat reveal" style="--d:1"><strong data-stat="active">–</strong><span${en('active')}>attivi</span></div>
    <div class="stat reveal" style="--d:2"><strong data-stat="archived">–</strong><span${en('archived')}>archiviati</span></div>
    <div class="stat reveal" style="--d:3"><strong data-stat="fork">–</strong><span>fork</span></div>
  </section>

  <section class="section" id="in-evidenza" aria-labelledby="featured-title">
    <div class="section-heading reveal"><p class="eyebrow"${en('Featured on GitHub')}>In evidenza su GitHub</p><h2 id="featured-title"${en('Where to start<span class="accent-dot">.</span>')}>Da dove iniziare<span class="accent-dot">.</span></h2><p${en('The projects pinned on my GitHub profile, with their previews.')}>I progetti fissati sul profilo GitHub, con le loro anteprime.</p></div>
    <div class="feature-grid" data-featured><div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div></div>
  </section>

  <section class="section demo-section" id="prova" aria-labelledby="demo-title" hidden>
    <div class="section-heading reveal"><p class="eyebrow"${en('<span class="live-dot" aria-hidden="true"></span>Running in the browser · GitHub Pages')}><span class="live-dot" aria-hidden="true"></span>Funzionano nel browser · GitHub Pages</p><h2 id="demo-title"${en('Try them now<span class="accent-dot">.</span>')}>Provali subito<span class="accent-dot">.</span></h2><p${en('Nothing to install: these projects have a version published on GitHub Pages that you can open and use. The previews below are the real pages.')}>Niente da installare: questi progetti hanno una versione pubblicata su GitHub Pages da aprire e usare. Le anteprime qui sotto sono le pagine vere.</p></div>
    <div class="demo-grid" data-demos></div>
  </section>

  <section class="section" id="progetti" aria-labelledby="projects-title">
    <div class="section-heading reveal"><p class="eyebrow" data-directory-eyebrow${en('All repositories')}>Tutti i repository</p><h2 id="projects-title"${en('The lab<span class="accent-dot">.</span>')}>Il laboratorio<span class="accent-dot">.</span></h2><p${en('Filter by status or area, or search by name, description, language and topic.')}>Filtra per stato o per area, oppure cerca per nome, descrizione, linguaggio e topic.</p></div>
    <div class="directory-tools reveal">
      <label class="search-field"><span aria-hidden="true">⌕</span><span class="sr-only"${en('Search the projects')}>Cerca tra i progetti</span><input type="search" inputmode="search" autocomplete="off" placeholder="Cerca un progetto…"${enAttr('placeholder', 'Search for a project…')} data-search-input></label>
      <div class="chip-scroller" role="group" aria-label="Filtra per stato"${enAttr('aria-label', 'Filter by status')} data-status-filters>
        <button type="button" class="filter-chip is-selected" data-status="recent" aria-pressed="true"${en('<span class="recent-icon" aria-hidden="true">↻</span> Recently updated <span data-count="recent"></span>')}><span class="recent-icon" aria-hidden="true">↻</span> Ultimi aggiornati <span data-count="recent"></span></button>
        <button type="button" class="filter-chip" data-status="all" aria-pressed="false"${en('All <span data-count="all"></span>')}>Tutti <span data-count="all"></span></button>
        <button type="button" class="filter-chip demo-chip" data-status="demo" aria-pressed="false"${en('<span class="play-icon" aria-hidden="true">▶</span> Try online <span data-count="demo"></span>')}><span class="play-icon" aria-hidden="true">▶</span> Provabili online <span data-count="demo"></span></button>
        <button type="button" class="filter-chip" data-status="active" aria-pressed="false"${en('Active <span data-count="active"></span>')}>Attivi <span data-count="active"></span></button>
        <button type="button" class="filter-chip" data-status="archived" aria-pressed="false"${en('Archived <span data-count="archived"></span>')}>Archiviati <span data-count="archived"></span></button>
        <button type="button" class="filter-chip" data-status="fork" aria-pressed="false">Fork <span data-count="fork"></span></button>
      </div>
      <div class="chip-scroller area-chips" role="group" aria-label="Filtra per area"${enAttr('aria-label', 'Filter by area')} data-area-filters></div>
    </div>
    <p class="results-status" data-results-status aria-live="polite">Caricamento dei progetti…</p>
    <div class="repo-grid" data-repository-grid></div>
    <p class="empty-state" data-empty-state hidden${en('No project matches your search. Try another term.')}>Nessun progetto corrisponde alla ricerca. Prova un altro termine.</p>
    <noscript><p class="empty-state">L'elenco dei progetti richiede JavaScript. Puoi consultarlo direttamente su <a href="https://github.com/maxeo?tab=repositories">GitHub</a>.</p></noscript>
  </section>

  <section class="about reveal" aria-labelledby="about-title">
    <div class="about-symbol" aria-hidden="true">{ }</div>
    <div><p class="eyebrow"${en('Always up to date')}>Sempre aggiornato</p><h2 id="about-title"${en('This portfolio updates itself.')}>Il portfolio si aggiorna da solo.</h2><p${en('Every day the site re-reads the public repositories and the GitHub profile; when you open the page, the list is also checked live against GitHub, so a new project shows up right away.')}>Ogni giorno il sito rilegge i repository pubblici e il profilo GitHub; aprendo la pagina, l'elenco viene anche confrontato in tempo reale con GitHub, così un progetto nuovo compare subito.</p>${renderProfileLinks(profile.links, { className: 'social-links about-links', withLabels: true })}</div>
  </section>`;
  const description = `Portfolio di ${name} (maxeo): ${repositories.length} repository GitHub pubblici tra software, web, automazione, Home Assistant e stampa 3D.`;
  const descriptionEn = `Portfolio of ${name} (maxeo): ${repositories.length} public GitHub repositories spanning software, web, automation, Home Assistant and 3D printing.`;
  return renderLayout({
    title: `${name} (maxeo) — portfolio dei progetti GitHub`,
    titleEn: `${name} (maxeo) — GitHub projects portfolio`,
    description,
    descriptionEn,
    body,
    base: './',
    canonicalUrl: `${SITE_URL}/`,
    ogType: 'profile',
    image: profile.avatar_url,
    jsonLd: homeJsonLd({ profile, repositories, description }),
    bodyClass: 'is-home',
    links: profile.links,
  });
}
