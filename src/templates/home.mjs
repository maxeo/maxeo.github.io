import { escapeHtml, renderProfileLinks } from './helpers.mjs';
import { renderLayout } from './layout.mjs';
import { SITE_URL, homeJsonLd } from './seo.mjs';

// La homepage contiene solo la struttura: progetti, numeri e aree vengono letti da data/portfolio.json
// (rigenerato ogni giorno) e riallineati in tempo reale con l'API pubblica di GitHub da assets/site.js.
export function renderHome({ profile, repositories }) {
  const name = profile.name || 'Matteo Burbui';
  const body = `<section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <p class="eyebrow reveal" style="--d:0"><span class="live-dot" aria-hidden="true"></span><span>${escapeHtml(name)} · maxeo</span></p>
      <h1 id="hero-title" class="hero-title"><span class="line reveal" style="--d:1">Codice che diventa</span> <span class="line line-word reveal" style="--d:2"><span class="hero-rotator" data-rotator aria-live="off"><span class="hero-word">progetti.</span></span></span></h1>
      <p class="hero-lede reveal" style="--d:3">${escapeHtml(name)}: sviluppo .NET e agenti AI, web dal 2010, Home Assistant, stampa 3D e storie da ascoltare. Gioca con il sistema «mx»: muovilo con il cursore, trascinalo o inclina il telefono, e tocca un'area per vedere i suoi progetti.</p>
      <div class="hero-actions reveal" style="--d:4"><a class="button button-primary" href="#progetti">Esplora i progetti <span aria-hidden="true">↓</span></a><a class="button button-ghost" href="https://github.com/maxeo" target="_blank" rel="me noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a></div>
      ${renderProfileLinks(profile.links, { className: 'social-links hero-links reveal' })}
      <a class="demo-pill reveal" style="--d:5" href="#prova" data-demo-pill hidden><span class="play-icon" aria-hidden="true">▶</span><span data-demo-pill-text>Progetti da provare online</span><span aria-hidden="true">→</span></a>
    </div>
    <div class="orbit-stage" data-orbit aria-label="Aree dei progetti">
      <div class="orbit-scene" data-orbit-scene>
        <svg class="orbit-rings" viewBox="-200 -200 400 400" aria-hidden="true"><ellipse class="ring ring-1" rx="182" ry="74"/><ellipse class="ring ring-2" rx="150" ry="118" transform="rotate(-28)"/><ellipse class="ring ring-3" rx="118" ry="168" transform="rotate(36)"/></svg>
        <div class="orbit-core" data-orbit-core aria-hidden="true"><span class="core-glow"></span><span class="core-label">mx</span><span class="core-count" data-core-count></span></div>
        <div class="orbit-nodes" data-orbit-nodes></div>
      </div>
      <button class="motion-button" type="button" data-motion-permission hidden>Attiva il movimento</button>
      <p class="orbit-hint" data-orbit-hint aria-hidden="true">Muovi il cursore · clicca un'area</p>
    </div>
  </section>

  <section class="stats" aria-label="Numeri del portfolio">
    <div class="stat reveal" style="--d:0"><strong data-stat="total">–</strong><span>repository pubblici</span></div>
    <div class="stat reveal" style="--d:1"><strong data-stat="active">–</strong><span>attivi</span></div>
    <div class="stat reveal" style="--d:2"><strong data-stat="archived">–</strong><span>archiviati</span></div>
    <div class="stat reveal" style="--d:3"><strong data-stat="fork">–</strong><span>fork</span></div>
  </section>

  <section class="section" id="in-evidenza" aria-labelledby="featured-title">
    <div class="section-heading reveal"><p class="eyebrow">In evidenza su GitHub</p><h2 id="featured-title">Da dove iniziare<span class="accent-dot">.</span></h2><p>I progetti fissati sul profilo GitHub, con le loro anteprime.</p></div>
    <div class="feature-grid" data-featured><div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div></div>
  </section>

  <section class="section demo-section" id="prova" aria-labelledby="demo-title" hidden>
    <div class="section-heading reveal"><p class="eyebrow"><span class="live-dot" aria-hidden="true"></span>Funzionano nel browser · GitHub Pages</p><h2 id="demo-title">Provali subito<span class="accent-dot">.</span></h2><p>Niente da installare: questi progetti hanno una versione pubblicata su GitHub Pages da aprire e usare. Le anteprime qui sotto sono le pagine vere.</p></div>
    <div class="demo-grid" data-demos></div>
  </section>

  <section class="section" id="progetti" aria-labelledby="projects-title">
    <div class="section-heading reveal"><p class="eyebrow" data-directory-eyebrow>Tutti i repository</p><h2 id="projects-title">Il laboratorio<span class="accent-dot">.</span></h2><p>Filtra per stato o per area, oppure cerca per nome, descrizione, linguaggio e topic.</p></div>
    <div class="directory-tools reveal">
      <label class="search-field"><span aria-hidden="true">⌕</span><span class="sr-only">Cerca tra i progetti</span><input type="search" inputmode="search" autocomplete="off" placeholder="Cerca un progetto…" data-search-input></label>
      <div class="chip-scroller" role="group" aria-label="Filtra per stato" data-status-filters>
        <button type="button" class="filter-chip is-selected" data-status="recent" aria-pressed="true"><span class="recent-icon" aria-hidden="true">↻</span> Ultimi aggiornati <span data-count="recent"></span></button>
        <button type="button" class="filter-chip" data-status="all" aria-pressed="false">Tutti <span data-count="all"></span></button>
        <button type="button" class="filter-chip demo-chip" data-status="demo" aria-pressed="false"><span class="play-icon" aria-hidden="true">▶</span> Provabili online <span data-count="demo"></span></button>
        <button type="button" class="filter-chip" data-status="active" aria-pressed="false">Attivi <span data-count="active"></span></button>
        <button type="button" class="filter-chip" data-status="archived" aria-pressed="false">Archiviati <span data-count="archived"></span></button>
        <button type="button" class="filter-chip" data-status="fork" aria-pressed="false">Fork <span data-count="fork"></span></button>
      </div>
      <div class="chip-scroller area-chips" role="group" aria-label="Filtra per area" data-area-filters></div>
    </div>
    <p class="results-status" data-results-status aria-live="polite">Caricamento dei progetti…</p>
    <div class="repo-grid" data-repository-grid></div>
    <p class="empty-state" data-empty-state hidden>Nessun progetto corrisponde alla ricerca. Prova un altro termine.</p>
    <noscript><p class="empty-state">L'elenco dei progetti richiede JavaScript. Puoi consultarlo direttamente su <a href="https://github.com/maxeo?tab=repositories">GitHub</a>.</p></noscript>
  </section>

  <section class="about reveal" aria-labelledby="about-title">
    <div class="about-symbol" aria-hidden="true">{ }</div>
    <div><p class="eyebrow">Sempre aggiornato</p><h2 id="about-title">Il portfolio si aggiorna da solo.</h2><p>Ogni giorno il sito rilegge i repository pubblici e il profilo GitHub; aprendo la pagina, l'elenco viene anche confrontato in tempo reale con GitHub, così un progetto nuovo compare subito.</p>${renderProfileLinks(profile.links, { className: 'social-links about-links', withLabels: true })}</div>
  </section>`;
  const description = `Portfolio di ${name} (maxeo): ${repositories.length} repository GitHub pubblici tra software, web, automazione, Home Assistant e stampa 3D.`;
  return renderLayout({
    title: `${name} (maxeo) — portfolio dei progetti GitHub`,
    description,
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
