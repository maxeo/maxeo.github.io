import { en, escapeHtml, externalLink, formatDate, kindLabel, kindLabelEn, readmeToHtml, repoDescription, safeExternalUrl, slugify } from './helpers.mjs';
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
  const forkNotice = repository.fork ? `<aside class="fork-notice"><span class="notice-symbol" aria-hidden="true">⑂</span><div><strong${en('This project is a fork.')}>Questo progetto è un fork.</strong><p${en(`This page keeps the link to the original: <span>${upstream || 'upstream not available in the snapshot'}</span>`)}>La pagina mantiene il riferimento all'origine: <span>${upstream || 'upstream non disponibile nello snapshot'}</span></p></div></aside>` : '';
  const demo = repository.demo?.url ? safeExternalUrl(repository.demo.url) : null;
  const isDemo = repository.demo?.label === 'Demo online';
  const demoText = isDemo ? 'Prova online' : `Apri la ${String(repository.demo?.label).toLowerCase()}`;
  const demoTextEn = isDemo ? 'Try it online' : `Open the ${repository.demo?.label === 'Guide interattive' ? 'interactive guides' : 'interactive guide'}`;
  const playIcon = '<span class="play-icon" aria-hidden="true">▶</span>';
  const demoLink = demo ? `<a class="button button-primary button-demo" href="${escapeHtml(demo)}" target="_blank" rel="noopener noreferrer"${en(`${playIcon} ${demoTextEn} ↗`)}>${playIcon} ${escapeHtml(demoText)} ↗</a>` : '';
  const translated = (html, htmlEn) => html.replace(/^<a /, `<a${en(htmlEn)} `);
  const homeLink = homepage && homepage !== demo ? translated(externalLink(homepage, 'Apri il sito del progetto ↗', 'button button-secondary'), 'Open the project website ↗') : '';
  const featureFigure = feature?.image ? `<figure class="project-figure reveal"><img src="../../${escapeHtml(feature.image)}" alt="${escapeHtml(feature.imageAlt || repository.name)}" width="944" height="600" loading="lazy" decoding="async"></figure>` : '';
  const body = `<section class="project-hero reveal">
    <a class="back-link" href="../../#progetti"${en('<span aria-hidden="true">←</span> All projects')}><span aria-hidden="true">←</span> Tutti i progetti</a>
    <div class="project-title-row"><div><p class="eyebrow"${en(`<span class="status-dot ${repository.archived ? 'is-muted' : ''}" aria-hidden="true"></span>${escapeHtml(kindLabelEn(repository))} · public repository`)}><span class="status-dot ${repository.archived ? 'is-muted' : ''}" aria-hidden="true"></span>${escapeHtml(kindLabel(repository))} · repository pubblico</p><h1>${escapeHtml(repository.name)}<span class="heading-mark">.</span></h1></div><span class="project-glyph" aria-hidden="true">${repository.fork ? '⑂' : repository.archived ? '◌' : '{ }'}</span></div>
    <p class="project-lede">${escapeHtml(description)}</p>
    <div class="project-actions">${demoLink}${translated(externalLink(repository.html_url, 'Apri il repository ↗', demo ? 'button button-secondary' : 'button button-primary'), 'Open the repository ↗')}${homeLink}</div>
    ${demo ? `<p class="demo-note"${en('<span class="live-dot" aria-hidden="true"></span>You can try this project right in your browser: it is published on GitHub Pages.')}><span class="live-dot" aria-hidden="true"></span>Questo progetto si prova direttamente nel browser, pubblicato su GitHub Pages.</p>` : ''}
    ${forkNotice}
  </section>
  ${featureFigure}

  <section class="project-layout" aria-label="Dettagli del progetto" data-en-aria-label="Project details">
    <div class="project-main">
      <section class="content-panel" aria-labelledby="context-title"><p class="eyebrow"${en('In short')}>In breve</p><h2 id="context-title"${en('About the project')}>Contesto del progetto</h2><div class="readme">${readmeHtml || `<p>${escapeHtml(description)}</p>`}</div><p class="content-source"${en('Excerpt from the public GitHub README; see the repository for the full, up-to-date text.')}>Estratto dal README pubblico GitHub; consulta il repository per il testo completo e aggiornato.</p>${translated(externalLink(`${repository.html_url}#readme`, 'Leggi il README ↗', 'text-link'), 'Read the README ↗')}</section>
      ${repository.topics?.length ? `<section class="content-panel"><p class="eyebrow"${en('Declared topics')}>Etichette dichiarate</p><div class="topic-list">${renderChips(repository.topics)}</div></section>` : ''}
      ${languages.length ? `<section class="content-panel"><p class="eyebrow"${en('Technologies detected by GitHub')}>Tecnologie rilevate da GitHub</p><div class="language-list">${languages.slice(0, 6).map(([name, bytes]) => `<span class="language-item"><i aria-hidden="true"></i>${escapeHtml(name)}<small>${Math.round((bytes / languages.reduce((sum, item) => sum + item[1], 0)) * 100)}%</small></span>`).join('')}</div></section>` : ''}
    </div>
    <aside class="project-aside" aria-label="Metadati pubblici GitHub" data-en-aria-label="Public GitHub metadata">
      <div class="aside-heading"><span${en('PUBLIC DATA')}>DATI PUBBLICI</span><span aria-hidden="true">↘</span></div>
      <dl class="project-facts"><div><dt${en('Created')}>Creato</dt><dd data-date="${escapeHtml(repository.created_at || '')}">${escapeHtml(formatDate(repository.created_at))}</dd></div><div><dt${en('Last push')}>Ultimo push</dt><dd data-date="${escapeHtml(repository.pushed_at || '')}">${escapeHtml(formatDate(repository.pushed_at))}</dd></div><div><dt${en('Stars')}>Stelle</dt><dd>${Number(repository.stargazers_count || 0).toLocaleString('it-IT')}</dd></div><div><dt>Fork</dt><dd>${Number(repository.forks_count || 0).toLocaleString('it-IT')}</dd></div><div><dt${en('Main language')}>Linguaggio primario</dt><dd${repository.language ? '' : en('Not declared')}>${escapeHtml(repository.language || 'Non dichiarato')}</dd></div><div><dt${en('License')}>Licenza</dt><dd${repository.license ? '' : en('Not specified')}>${escapeHtml(repository.license || 'Non specificata')}</dd></div></dl>
    </aside>
  </section>

  <section class="next-projects"><p class="eyebrow"${en('Keep exploring')}>Continua a esplorare</p><a class="text-link" href="../../#progetti"${en('Back to the full index <span aria-hidden="true">↗</span>')}>Torna all'indice completo <span aria-hidden="true">↗</span></a></section>`;

  const kind = repository.fork ? `fork di ${repository.parent?.full_name || 'un progetto upstream'}` : repository.archived ? 'progetto archiviato' : 'progetto';
  const metaDescription = `${repository.name}, ${kind} di Matteo Burbui (maxeo). ${description}`;
  const kindEn = repository.fork ? `fork of ${repository.parent?.full_name || 'an upstream project'}` : repository.archived ? 'archived project' : 'project';
  const descriptionEn = `${repository.name}, ${kindEn} by Matteo Burbui (maxeo). ${description}`;
  return renderLayout({
    title: `${repository.name} — ${repository.fork ? 'fork' : 'progetto'} di Matteo Burbui (maxeo)`,
    titleEn: `${repository.name} — ${repository.fork ? 'fork' : 'project'} by Matteo Burbui (maxeo)`,
    description: metaDescription,
    descriptionEn,
    body,
    base: '../../',
    canonicalUrl: absoluteUrl(projectPath(repository)),
    ogType: 'article',
    image: profile.avatar_url,
    jsonLd: projectJsonLd({ repository, profile, description }),
    links: profile.links,
  });
}