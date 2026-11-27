import { escapeHtml, externalLink, formatDate, kindLabel, readmeToHtml, repoDescription, safeExternalUrl, slugify } from './helpers.mjs';
import { renderLayout } from './layout.mjs';
import { absoluteUrl, projectJsonLd, projectPath } from './seo.mjs';

function renderChips(values = [], className = 'topic-chip') {
  return values.map((value) => `<span class="${className}">${escapeHtml(value)}</span>`).join('');
}

export function renderProjectPage({ repository, profile, overrides, feature }) {
  const description = repoDescription(repository, overrides);
  const readmeHtml = readmeToHtml(repository.readme, { title: repository.name });
  const languages = Object.entries(repository.languages ?? {}).sort((a, b) => b[1] - a[1]);
  const upstream = repository.parent?.html_url ? externalLink(repository.parent.html_url, escapeHtml(repository.parent.full_name)) : '';
  const homepage = safeExternalUrl(repository.homepage) || safeExternalUrl(overrides.pages?.[repository.name]);
  const forkNotice = repository.fork ? `<aside class="fork-notice"><span class="notice-symbol" aria-hidden="true">⑂</span><div><strong>Questo progetto è un fork.</strong><p>La pagina mantiene il riferimento all'origine: <span>${upstream || 'upstream non disponibile nello snapshot'}</span></p></div></aside>` : '';
  const demo = repository.demo?.url ? safeExternalUrl(repository.demo.url) : null;
  const demoLink = demo ? `<a class="button button-primary button-demo" href="${escapeHtml(demo)}" target="_blank" rel="noopener noreferrer"><span class="play-icon" aria-hidden="true">▶</span> ${escapeHtml(repository.demo.label === 'Demo online' ? 'Prova online' : `Apri la ${repository.demo.label.toLowerCase()}`)} ↗</a>` : '';
  const homeLink = homepage && homepage !== demo ? externalLink(homepage, 'Apri il sito del progetto ↗', 'button button-secondary') : '';
  const featureFigure = feature?.image ? `<figure class="project-figure reveal"><img src="../../${escapeHtml(feature.image)}" alt="${escapeHtml(feature.imageAlt || repository.name)}" width="944" height="600" loading="lazy" decoding="async"></figure>` : '';
  const body = `<section class="project-hero reveal">
    <a class="back-link" href="../../#progetti"><span aria-hidden="true">←</span> Tutti i progetti</a>
    <div class="project-title-row"><div><p class="eyebrow"><span class="status-dot ${repository.archived ? 'is-muted' : ''}" aria-hidden="true"></span>${escapeHtml(kindLabel(repository))} · repository pubblico</p><h1>${escapeHtml(repository.name)}<span class="heading-mark">.</span></h1></div><span class="project-glyph" aria-hidden="true">${repository.fork ? '⑂' : repository.archived ? '◌' : '{ }'}</span></div>
    <p class="project-lede">${escapeHtml(description)}</p>
    <div class="project-actions">${demoLink}${externalLink(repository.html_url, 'Apri il repository ↗', demo ? 'button button-secondary' : 'button button-primary')}${homeLink}</div>
    ${demo ? `<p class="demo-note"><span class="live-dot" aria-hidden="true"></span>Questo progetto si prova direttamente nel browser, pubblicato su GitHub Pages.</p>` : ''}
    ${forkNotice}
  </section>
  ${featureFigure}

  <section class="project-layout" aria-label="Dettagli del progetto">
    <div class="project-main">
      <section class="content-panel" aria-labelledby="context-title"><p class="eyebrow">In breve</p><h2 id="context-title">Contesto del progetto</h2><div class="readme">${readmeHtml || `<p>${escapeHtml(description)}</p>`}</div><p class="content-source">Estratto dal README pubblico GitHub; consulta il repository per il testo completo e aggiornato.</p>${externalLink(`${repository.html_url}#readme`, 'Leggi il README ↗', 'text-link')}</section>
      ${repository.topics?.length ? `<section class="content-panel"><p class="eyebrow">Etichette dichiarate</p><div class="topic-list">${renderChips(repository.topics)}</div></section>` : ''}
      ${languages.length ? `<section class="content-panel"><p class="eyebrow">Tecnologie rilevate da GitHub</p><div class="language-list">${languages.slice(0, 6).map(([name, bytes]) => `<span class="language-item"><i aria-hidden="true"></i>${escapeHtml(name)}<small>${Math.round((bytes / languages.reduce((sum, item) => sum + item[1], 0)) * 100)}%</small></span>`).join('')}</div></section>` : ''}
    </div>
    <aside class="project-aside" aria-label="Metadati pubblici GitHub">
      <div class="aside-heading"><span>DATI PUBBLICI</span><span aria-hidden="true">↘</span></div>
      <dl class="project-facts"><div><dt>Creato</dt><dd>${escapeHtml(formatDate(repository.created_at))}</dd></div><div><dt>Ultimo push</dt><dd>${escapeHtml(formatDate(repository.pushed_at))}</dd></div><div><dt>Stelle</dt><dd>${Number(repository.stargazers_count || 0).toLocaleString('it-IT')}</dd></div><div><dt>Fork</dt><dd>${Number(repository.forks_count || 0).toLocaleString('it-IT')}</dd></div><div><dt>Linguaggio primario</dt><dd>${escapeHtml(repository.language || 'Non dichiarato')}</dd></div><div><dt>Licenza</dt><dd>${escapeHtml(repository.license || 'Non specificata')}</dd></div></dl>
    </aside>
  </section>

  <section class="next-projects"><p class="eyebrow">Continua a esplorare</p><a class="text-link" href="../../#progetti">Torna all'indice completo <span aria-hidden="true">↗</span></a></section>`;

  const kind = repository.fork ? `fork di ${repository.parent?.full_name || 'un progetto upstream'}` : repository.archived ? 'progetto archiviato' : 'progetto';
  const metaDescription = `${repository.name}, ${kind} di Matteo Burbui (maxeo). ${description}`;
  return renderLayout({
    title: `${repository.name} — ${repository.fork ? 'fork' : 'progetto'} di Matteo Burbui (maxeo)`,
    description: metaDescription,
    body,
    base: '../../',
    canonicalUrl: absoluteUrl(projectPath(repository)),
    ogType: 'article',
    image: profile.avatar_url,
    jsonLd: projectJsonLd({ repository, profile, description }),
    links: profile.links,
  });
}