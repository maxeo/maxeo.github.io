import { renderLayout } from './layout.mjs';

export function renderNotFound({ profile }) {
  const body = `<section class="project-hero">
    <p class="eyebrow"><span class="status-dot is-muted" aria-hidden="true"></span>Errore 404</p>
    <div class="project-title-row"><div><h1>Pagina non trovata<span class="heading-mark">.</span></h1></div><span class="project-glyph" aria-hidden="true">◌</span></div>
    <p class="project-lede">L'indirizzo richiesto non esiste in questo portfolio. L'indice completo dei progetti è sempre disponibile dalla homepage.</p>
    <div class="project-actions"><a class="button button-primary" href="/#progetti">Vai ai progetti <span aria-hidden="true">→</span></a><a class="button button-secondary" href="https://github.com/maxeo" rel="me noopener noreferrer" target="_blank">Profilo GitHub ↗</a></div>
  </section>`;
  return renderLayout({
    title: 'Pagina non trovata — portfolio di Matteo Burbui (maxeo)',
    description: 'La pagina richiesta non esiste. Torna alla homepage per consultare tutti i progetti pubblici di Matteo Burbui (maxeo).',
    body,
    base: '/',
    image: profile.avatar_url,
    noindex: true,
    links: profile.links,
  });
}
