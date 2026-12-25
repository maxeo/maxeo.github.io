import { escapeHtml } from './helpers.mjs';
import { renderLayout } from './layout.mjs';
import { absoluteUrl } from './seo.mjs';

export const casadocPrivacyPaths = { it: '/casadoc/privacy/', en: '/casadoc/privacy/en/' };

const DESCRIPTIONS = {
  it: 'Informativa sulla privacy dell’app Android CasaDoc: a che cosa accede, che cosa resta sul telefono e quando si collega alla rete.',
  en: 'Privacy policy of the CasaDoc Android app: what it accesses, what stays on the phone and when it connects to the network.',
};

// I testi arrivano dall'informativa dell'app: src/content/casadoc-privacy.json non si modifica a mano.
export function renderCasadocPrivacy({ policy, profile, language }) {
  const english = language === 'en';
  const root = english ? '../../../' : '../../';
  const [summary, ...sections] = policy.sections;
  const table = (html) => html.replaceAll('<table>', '<div class="policy-table"><table>').replaceAll('</table>', '</table></div>');
  const body = `<section class="project-hero reveal">
    <a class="back-link" href="${english ? '../../' : '../'}"><span aria-hidden="true">←</span> CasaDoc</a>
    <p class="eyebrow"><span class="status-dot" aria-hidden="true"></span>${escapeHtml(policy.date)}</p>
    <h1 class="policy-title">${escapeHtml(policy.title)}<span class="heading-mark">.</span></h1>
    <div class="project-lede">${policy.intro}</div>
  </section>
  <section class="about policy-summary reveal" aria-labelledby="${summary.id}">
    <img class="app-privacy-mark" src="${root}assets/casadoc/icon.svg" width="96" height="96" alt="">
    <div><h2 id="${summary.id}">${escapeHtml(summary.title)}</h2>${summary.html}</div>
  </section>
  <div class="policy-layout">
    <nav class="project-aside policy-index" aria-labelledby="policy-index"><p class="aside-heading" id="policy-index">${english ? 'CONTENTS' : 'INDICE'}</p><ol>${sections.map(({ id, title }) => `<li><a href="#${id}">${escapeHtml(title)}</a></li>`).join('')}</ol></nav>
    <article class="project-main">${sections.map(({ id, title, html }) => `<section class="content-panel readme policy-section" aria-labelledby="${id}"><h2 id="${id}">${escapeHtml(title)}</h2>${table(html)}</section>`).join('')}</article>
  </div>`;
  return renderLayout({
    title: policy.title,
    description: DESCRIPTIONS[language],
    body,
    base: english ? `${root}en/` : root,
    assetBase: `${root}assets/`,
    language,
    languagePaths: casadocPrivacyPaths,
    canonicalUrl: absoluteUrl(casadocPrivacyPaths[language]),
    image: profile.avatar_url,
    links: profile.links,
  });
}
