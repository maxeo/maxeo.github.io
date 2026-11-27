import { en } from './helpers.mjs';
import { renderLayout } from './layout.mjs';

export function renderNotFound({ profile }) {
  const body = `<section class="project-hero">
    <p class="eyebrow"${en('<span class="status-dot is-muted" aria-hidden="true"></span>Error 404')}><span class="status-dot is-muted" aria-hidden="true"></span>Errore 404</p>
    <div class="project-title-row"><div><h1${en('Page not found<span class="heading-mark">.</span>')}>Pagina non trovata<span class="heading-mark">.</span></h1></div><span class="project-glyph" aria-hidden="true">◌</span></div>
    <p class="project-lede"${en('The requested address does not exist in this portfolio. The full project index is always available from the homepage.')}>L'indirizzo richiesto non esiste in questo portfolio. L'indice completo dei progetti è sempre disponibile dalla homepage.</p>
    <div class="project-actions"><a class="button button-primary" href="/#progetti"${en('Go to the projects <span aria-hidden="true">→</span>')}>Vai ai progetti <span aria-hidden="true">→</span></a><a class="button button-secondary" href="https://github.com/maxeo" rel="me noopener noreferrer" target="_blank"${en('GitHub profile ↗')}>Profilo GitHub ↗</a></div>
  </section>`;
  return renderLayout({
    title: 'Pagina non trovata — portfolio di Matteo Burbui (maxeo)',
    titleEn: 'Page not found — Matteo Burbui (maxeo) portfolio',
    description: 'La pagina richiesta non esiste. Torna alla homepage per consultare tutti i progetti pubblici di Matteo Burbui (maxeo).',
    descriptionEn: 'The requested page does not exist. Go back to the homepage to browse all public projects by Matteo Burbui (maxeo).',
    body,
    base: '/',
    image: profile.avatar_url,
    noindex: true,
    links: profile.links,
  });
}
