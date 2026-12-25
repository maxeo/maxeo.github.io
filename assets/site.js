const root = document.documentElement;
const scriptUrl = document.currentScript?.src || location.href;
const siteBase = new URL('../', scriptUrl);
const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;
const THEME_KEY = 'maxeo-portfolio-theme';
const LANG_KEY = 'maxeo-portfolio-lang';
const LIVE_KEY = 'maxeo-portfolio-live-v1';
const LIVE_TTL = 15 * 60 * 1000;
const RECENT_COUNT = 6;

/* ---------- Lingua ----------
   La pagina è scritta in italiano; la traduzione inglese è negli attributi data-en (contenuto) e
   data-en-<attributo>. La lingua iniziale la sceglie lo script nell'head (scelta salvata o lingua del browser). */
const isEnglish = () => root.lang === 'en';
const tr = (it, en) => (isEnglish() ? en : it);
const descriptionOf = (repo) => tr(repo.description, repo.descriptionEn ?? repo.description);
const TRANSLATED_ATTRIBUTES = ['alt', 'aria-label', 'placeholder', 'title', 'href', 'src'];
const originalContent = new WeakMap();
const originalAttributes = new WeakMap();
const originalTitle = root.dataset.titleIt || document.title;
function applyLanguage() {
  const english = isEnglish();
  for (const element of document.querySelectorAll('[data-en]')) {
    if (!originalContent.has(element)) originalContent.set(element, element.innerHTML);
    element.innerHTML = english ? element.dataset.en : originalContent.get(element);
  }
  for (const element of document.querySelectorAll(TRANSLATED_ATTRIBUTES.map((name) => `[data-en-${name}]`).join(','))) {
    if (!originalAttributes.has(element)) originalAttributes.set(element, Object.fromEntries(TRANSLATED_ATTRIBUTES.map((name) => [name, element.getAttribute(name)])));
    for (const name of TRANSLATED_ATTRIBUTES) {
      const value = element.getAttribute(`data-en-${name}`);
      if (value === null) continue;
      element.setAttribute(name, english ? value : originalAttributes.get(element)[name]);
    }
  }
  const dateFormat = new Intl.DateTimeFormat(english ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  for (const element of document.querySelectorAll('[data-date]')) {
    const date = new Date(element.dataset.date);
    if (element.dataset.date && !Number.isNaN(date.valueOf())) element.textContent = dateFormat.format(date);
  }
  document.title = english && root.dataset.titleEn ? root.dataset.titleEn : originalTitle;
  updateThemeButton();
  updateLanguageButton();
}
const languageButton = document.querySelector('[data-lang-toggle]');
document.querySelector('[data-language-link]')?.addEventListener('click', ({ currentTarget }) => {
  try { localStorage.setItem(LANG_KEY, currentTarget.hreflang); } catch { /* lingua solo per la sessione */ }
});
function updateLanguageButton() {
  if (!languageButton) return;
  const label = languageButton.querySelector('[data-lang-label]');
  if (label) label.textContent = isEnglish() ? 'IT' : 'EN';
  languageButton.setAttribute('aria-label', isEnglish() ? "Passa all'italiano" : 'Switch to English');
  languageButton.title = languageButton.getAttribute('aria-label');
  languageButton.lang = isEnglish() ? 'it' : 'en';
}
languageButton?.addEventListener('click', () => {
  const apply = () => {
    root.lang = isEnglish() ? 'it' : 'en';
    try { localStorage.setItem(LANG_KEY, root.lang); } catch { /* lingua solo per la sessione */ }
    applyLanguage();
    document.dispatchEvent(new CustomEvent('maxeo:language'));
  };
  if (document.startViewTransition && !reduceMotion) document.startViewTransition(apply);
  else apply();
});

/* ---------- Tema ---------- */
const themeButton = document.querySelector('[data-theme-toggle]');
function updateLogoTheme() {
  for (const logo of document.querySelectorAll('.brand-mark, .core-mark, link[rel="icon"]')) {
    const attribute = logo.tagName === 'LINK' ? 'href' : 'src';
    const url = logo.getAttribute(attribute).split('#')[0];
    logo.setAttribute(attribute, url + '#' + root.dataset.theme);
  }
}
updateLogoTheme();
function updateThemeButton() {
  if (!themeButton) return;
  const isLight = root.dataset.theme === 'light';
  themeButton.setAttribute('aria-pressed', String(isLight));
  themeButton.setAttribute('aria-label', isLight ? tr('Attiva tema scuro', 'Switch to dark theme') : tr('Attiva tema chiaro', 'Switch to light theme'));
}
themeButton?.addEventListener('click', () => {
  const apply = () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    updateLogoTheme();
    try { localStorage.setItem(THEME_KEY, root.dataset.theme); } catch { /* tema solo per la sessione */ }
    updateThemeButton();
  };
  if (document.startViewTransition && !reduceMotion) document.startViewTransition(apply);
  else apply();
});
applyLanguage();
root.classList.add('i18n-ready');

/* ---------- Informativa in una finestra ----------
   Il collegamento resta quello della pagina intera: Ctrl+clic, tasto centrale e «apri in un'altra scheda» funzionano da soli,
   e se il testo non si carica si va lì. */
document.querySelector('[data-policy-link]')?.addEventListener('click', async (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !window.HTMLDialogElement) return;
  event.preventDefault();
  const link = event.currentTarget;
  if (link.ariaBusy === 'true') return;
  const url = link.href;
  link.ariaBusy = 'true';
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(String(response.status));
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const dialog = document.createElement('dialog');
    dialog.className = 'policy-dialog';
    dialog.setAttribute('aria-labelledby', 'policy-dialog-title');
    dialog.innerHTML = `<header><h2 id="policy-dialog-title"></h2><button type="button" class="policy-close" aria-label="${tr('Chiudi', 'Close')}"><span aria-hidden="true">✕</span></button></header>
      <div class="policy-dialog-body" tabindex="0"></div>
      <footer><a class="text-link" href="${url}">${tr('Apri a tutta pagina', 'Open as a full page')} <span aria-hidden="true">→</span></a></footer>`;
    dialog.querySelector('h2').textContent = page.querySelector('.policy-title').textContent.replace(/\.$/, '');
    const content = dialog.querySelector('.policy-dialog-body');
    content.append(page.querySelector('.project-hero .eyebrow'), ...page.querySelector('.project-lede').childNodes);
    const summary = document.createElement('section');
    summary.className = 'policy-section readme';
    summary.append(...page.querySelector('.policy-summary > div').childNodes);
    content.append(summary);
    for (const section of page.querySelectorAll('.policy-section')) { section.classList.remove('content-panel'); content.append(section); }
    dialog.querySelector('.policy-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', ({ target }) => { if (target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => { root.classList.remove('has-dialog'); dialog.remove(); link.focus({ preventScroll: true }); });
    document.body.append(dialog);
    root.classList.add('has-dialog');
    dialog.showModal();
    content.focus({ preventScroll: true });
  } catch {
    location.assign(url);
  } finally {
    link.ariaBusy = null;
  }
});

/* ---------- Barra di avanzamento e comparsa allo scroll ---------- */
let progressQueued = false;
function updateProgress() {
  progressQueued = false;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  root.style.setProperty('--progress', max > 0 ? String(Math.min(1, window.scrollY / max)) : '0');
  root.classList.toggle('is-scrolled', window.scrollY > 8);
}
window.addEventListener('scroll', () => {
  if (!progressQueued) { progressQueued = true; requestAnimationFrame(updateProgress); }
}, { passive: true });
updateProgress();

const revealObserver = 'IntersectionObserver' in window && !reduceMotion
  ? new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })
  : null;
function reveal(elements) {
  for (const element of elements) {
    if (revealObserver) revealObserver.observe(element);
    else element.classList.add('is-visible');
  }
}
root.classList.add('js');
reveal(document.querySelectorAll('.reveal'));

/* ---------- Effetto luce che segue il puntatore sulle card ---------- */
document.addEventListener('pointermove', (event) => {
  const card = event.target.closest?.('.repo-card, .feature-card');
  if (!card) return;
  const rect = card.getBoundingClientRect();
  card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
  card.style.setProperty('--my', `${event.clientY - rect.top}px`);
  if (finePointer && !reduceMotion && card.classList.contains('feature-card')) {
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty('--tilt-x', `${(-y * 7).toFixed(2)}deg`);
    card.style.setProperty('--tilt-y', `${(x * 9).toFixed(2)}deg`);
  }
}, { passive: true });
document.addEventListener('pointerout', (event) => {
  const card = event.target.closest?.('.feature-card');
  if (card && !card.contains(event.relatedTarget)) {
    card.style.setProperty('--tilt-x', '0deg');
    card.style.setProperty('--tilt-y', '0deg');
  }
});

/* ---------- Utilità ---------- */
function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}
function normalize(value = '') {
  return String(value).normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('it');
}
function timeAgo(value) {
  const relativeFormat = new Intl.RelativeTimeFormat(root.lang || 'it', { numeric: 'always' });
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return '';
  const seconds = (date - Date.now()) / 1000;
  const steps = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [unit, size] of steps) {
    if (Math.abs(seconds) >= size || unit === 'minute') return relativeFormat.format(Math.round(seconds / size), unit);
  }
  return '';
}
function countUp(element, target, duration = 1100) {
  if (!element) return;
  if (reduceMotion) { element.textContent = String(target); return; }
  const from = Number(element.dataset.value || 0);
  element.dataset.value = String(target);
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - (1 - t) ** 3;
    element.textContent = String(Math.round(from + (target - from) * eased));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const LANGUAGE_COLORS = {
  HTML: '#e34c26', JavaScript: '#f1e05a', TypeScript: '#3178c6', PHP: '#4f5d95', Python: '#3572a5', Go: '#00add8',
  'C#': '#178600', Ruby: '#701516', CSS: '#563d7c', Shell: '#89e051', Vue: '#41b883', Kotlin: '#a97bff', Java: '#b07219',
};

// Aree mostrate nel sistema "mx" e nei filtri: ogni repository può appartenere a più aree.
function projectText(repo) {
  return normalize([repo.name, repo.description, repo.excerpt, ...(repo.topics ?? [])].join(' '));
}
const AREAS = [
  { id: 'web', label: 'Web', en: 'Web', test: (repo, text) => !/3dprint|3d-printing/.test(text) && (['HTML', 'JavaScript', 'TypeScript', 'PHP', 'CSS', 'Vue', 'Ruby'].includes(repo.language) || /\bweb\b|javascript|php|symfony|jquery|\bvue\b/.test(text)) },
  { id: '3d', label: 'Stampa 3D', en: '3D printing', test: (repo, text) => /3dprint|3d-printing|stampat[oa] in 3d|blender/.test(text) },
  { id: 'ha', label: 'Home Assistant', en: 'Home Assistant', test: (repo, text) => /home.?assistant|\bha-/.test(text) },
  { id: 'ai', label: 'AI', en: 'AI', test: (repo, text) => /\bai\b|agent|\bllm\b|voice assistant|modelli ai/.test(text) },
  { id: 'net', label: '.NET', en: '.NET', test: (repo, text) => repo.language === 'C#' || /\.net\b|blazor/.test(text) },
  { id: 'stories', label: 'Storie', en: 'Stories', test: (repo, text) => /audiolibr|romanzo|narrativ/.test(text) },
  { id: 'tools', label: 'Strumenti', en: 'Tools', test: (repo, text) => ['Go', 'Shell'].includes(repo.language) || /docker|deploy|container|apps script|\bcli\b/.test(text) },
];
function areaLabel(id) {
  const area = AREAS.find((item) => item.id === id);
  return area ? tr(area.label, area.en) : '';
}
// Le etichette delle demo arrivano in italiano da fetch-data.mjs.
function demoLabel(label) {
  return tr(label, { 'Demo online': 'Live demo', 'Guida interattiva': 'Interactive guide', 'Guide interattive': 'Interactive guides' }[label] || label);
}
function areasOf(repo) {
  const text = projectText(repo);
  return AREAS.filter((area) => area.test(repo, text)).map((area) => area.id);
}
function statusOf(repo) {
  if (repo.fork) return 'fork';
  return repo.archived ? 'archived' : 'active';
}
function statusLabel(repo) {
  if (repo.fork && repo.archived) return tr('Fork · archiviato', 'Fork · archived');
  if (repo.fork) return 'Fork';
  return repo.archived ? tr('Archiviato', 'Archived') : tr('Attivo', 'Active');
}

/* ---------- Dati: snapshot giornaliero + allineamento in tempo reale con GitHub ---------- */
async function loadSnapshot() {
  const response = await fetch(new URL('../data/portfolio.json', scriptUrl), { cache: 'no-cache' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function loadLive(login) {
  try {
    const cached = JSON.parse(sessionStorage.getItem(LIVE_KEY) || 'null');
    if (cached && Date.now() - cached.at < LIVE_TTL) return cached.repos;
  } catch { /* cache non disponibile */ }
  const repos = [];
  for (let page = 1; page <= 5; page += 1) {
    const response = await fetch(`https://api.github.com/users/${encodeURIComponent(login)}/repos?per_page=100&type=owner&page=${page}`, {
      headers: { accept: 'application/vnd.github+json' },
    });
    if (!response.ok) throw new Error(`GitHub ${response.status}`);
    const batch = await response.json();
    repos.push(...batch.filter((repo) => repo.private === false));
    if (batch.length < 100) break;
  }
  try { sessionStorage.setItem(LIVE_KEY, JSON.stringify({ at: Date.now(), repos })); } catch { /* cache non disponibile */ }
  return repos;
}

function mergeLive(snapshotRepos, liveRepos) {
  const byName = new Map(snapshotRepos.map((repo) => [repo.name.toLowerCase(), repo]));
  return liveRepos.map((live) => {
    const known = byName.get(live.name.toLowerCase());
    const updates = {
      html_url: live.html_url,
      language: live.language,
      stars: live.stargazers_count,
      forks: live.forks_count,
      archived: live.archived,
      fork: live.fork,
      pushed_at: live.pushed_at,
      topics: live.topics ?? known?.topics ?? [],
      demo: known?.demo ?? (live.has_pages ? { url: `https://${live.owner.login}.github.io/${live.name}/`, label: 'Demo online' } : null),
    };
    if (known) return { ...known, ...updates };
    return {
      ...updates,
      name: live.name,
      slug: null,
      description: live.description || tr('Nuovo repository: i dettagli arriveranno con il prossimo aggiornamento.', 'New repository: details will arrive with the next update.'),
      excerpt: '',
      homepage: live.homepage || null,
      languages: live.language ? [live.language] : [],
      parent: null,
      created_at: live.created_at,
      isNew: true,
    };
  });
}

/* ---------- Homepage ---------- */
if (document.body.classList.contains('is-home')) initHome();

async function initHome() {
  const state = { repos: [], featured: [], status: 'recent', area: null, technology: null, query: '', featuredOrder: [], counts: {}, areaCounts: [], failed: false };
  const grid = document.querySelector('[data-repository-grid]');
  const statusText = document.querySelector('[data-results-status]');
  const emptyState = document.querySelector('[data-empty-state]');
  const searchInput = document.querySelector('[data-search-input]');
  const areaFilters = document.querySelector('[data-area-filters]');
  const technologyFilters = document.querySelector('[data-technology-filters]');
  const primaryTechnologies = technologyFilters.querySelector('[data-technology-primary]');
  const moreTechnologies = technologyFilters.querySelector('[data-technology-more]');
  const orbit = createOrbit(document.querySelector('[data-orbit]'), (areaId) => {
    setArea(areaId);
    document.getElementById('progetti')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  startRotator(document.querySelector('[data-rotator]'));

  let snapshot;
  try {
    snapshot = await loadSnapshot();
  } catch (error) {
    state.failed = true;
    statusText.textContent = tr('Non è stato possibile caricare i progetti. Riprova tra poco.', 'The projects could not be loaded. Please try again shortly.');
    return;
  }
  state.featured = snapshot.featured ?? [];
  state.featuredOrder = state.featured.map((item) => item.name);
  setRepos(snapshot.repositories);
  renderFeatured();

  loadLive(snapshot.profile?.login || 'maxeo').then((live) => {
    if (live.length) setRepos(mergeLive(snapshot.repositories, live));
  }).catch(() => {
    // Senza rete o oltre il limite dell'API resta valido lo snapshot del giorno.
  });

  // Cambio lingua: i testi statici li traduce applyLanguage, qui si rigenerano le parti create dallo script.
  document.addEventListener('maxeo:language', () => {
    if (state.failed) { statusText.textContent = tr('Non è stato possibile caricare i progetti. Riprova tra poco.', 'The projects could not be loaded. Please try again shortly.'); return; }
    if (!state.repos.length) { statusText.textContent = tr('Caricamento dei progetti…', 'Loading projects…'); return; }
    updateCounts();
    renderAreaChips(state.areaCounts);
    orbit?.relabel(state.areaCounts);
    renderDirectory(false);
    renderFeatured();
    renderDemos();
  });
  if (!state.repos.length && isEnglish()) statusText.textContent = 'Loading projects…';

  function updateCounts() {
    for (const [key, value] of Object.entries(state.counts)) {
      const chip = document.querySelector(`[data-count="${key}"]`);
      if (chip) chip.textContent = value;
    }
  }

  function setRepos(repos) {
    state.repos = repos.map((repo) => ({
      ...repo,
      status: statusOf(repo),
      areas: areasOf(repo),
      technologies: [...new Set([repo.language, ...(repo.languages ?? [])].filter(Boolean))],
    }));
    const counts = {
      all: state.repos.length,
      active: state.repos.filter((repo) => repo.status === 'active').length,
      archived: state.repos.filter((repo) => repo.archived).length,
      fork: state.repos.filter((repo) => repo.fork).length,
      demo: state.repos.filter((repo) => repo.demo).length,
      recent: Math.min(RECENT_COUNT, state.repos.length),
    };
    state.counts = counts;
    for (const [key, value] of Object.entries(counts)) {
      const stat = document.querySelector(`[data-stat="${key === 'all' ? 'total' : key}"]`);
      whenVisible(stat, () => countUp(stat, value));
    }
    updateCounts();
    const areaCounts = AREAS.map((area) => ({ ...area, count: state.repos.filter((repo) => repo.areas.includes(area.id)).length })).filter((area) => area.count > 0);
    state.areaCounts = areaCounts;
    renderAreaChips(areaCounts);
    renderTechnologyChips();
    orbit?.setAreas(areaCounts, state.repos.length);
    renderDirectory(false);
    renderFeatured();
    renderDemos();
  }

  function renderAreaChips(areas) {
    if (!areaFilters) return;
    areaFilters.innerHTML = areas.map((area) => `<button type="button" class="filter-chip area-chip${state.area === area.id ? ' is-selected' : ''}" data-area="${area.id}" aria-pressed="${state.area === area.id}">${escapeHtml(areaLabel(area.id))} <span>${area.count}</span></button>`).join('');
  }

  function renderTechnologyChips() {
    if (!technologyFilters) return;
    const counts = new Map();
    for (const repo of state.repos) {
      for (const technology of repo.technologies) {
        counts.set(technology, (counts.get(technology) ?? 0) + 1);
      }
    }
    if (!counts.has(state.technology)) state.technology = null;
    const technologies = [...counts].sort(([a, aCount], [b, bCount]) => bCount - aCount || a.localeCompare(b));
    primaryTechnologies.innerHTML = technologies.map(([technology, count]) => {
      const selected = state.technology === technology;
      const label = escapeHtml(technology);
      return `<button type="button" class="filter-chip technology-chip${selected ? ' is-selected' : ''}" data-technology="${label}" aria-pressed="${selected}">${label} <span>${count}</span></button>`;
    }).join('');
    fitTechnologyRow();
  }

  function fitTechnologyRow() {
    const chips = [...primaryTechnologies.children];
    const last = chips.at(-1);
    moreTechnologies.hidden = !last || last.offsetLeft + last.offsetWidth <= technologyFilters.clientWidth;
    const overflow = [];
    for (const chip of chips) {
      const fits = chip.offsetLeft + chip.offsetWidth <= primaryTechnologies.clientWidth;
      chip.style.visibility = fits ? '' : 'hidden';
      if (!fits) overflow.push(chip);
    }
    const selected = overflow.some((chip) => chip.dataset.technology === state.technology);
    const label = selected ? tr('Tutte le tecnologie', 'All technologies') : tr('Altro', 'More');
    moreTechnologies.replaceChildren(new Option(label, ''), ...overflow.map((chip) =>
      new Option(chip.textContent, chip.dataset.technology)));
    moreTechnologies.value = selected ? state.technology : '';
    moreTechnologies.classList.toggle('is-selected', selected);
  }

  new ResizeObserver(fitTechnologyRow).observe(technologyFilters);
  document.fonts.ready.then(fitTechnologyRow);

  function setArea(areaId) {
    state.area = state.area === areaId ? null : areaId;
    if (state.area && state.status === 'recent') setStatus('all');
    for (const chip of areaFilters?.querySelectorAll('[data-area]') ?? []) {
      const selected = chip.dataset.area === state.area;
      chip.classList.toggle('is-selected', selected);
      chip.setAttribute('aria-pressed', String(selected));
    }
    orbit?.highlight(state.area);
    renderDirectory(true);
  }

  areaFilters?.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-area]');
    if (chip) setArea(chip.dataset.area);
  });
  function setTechnology(technology) {
    state.technology = technology;
    if (state.technology && state.status === 'recent') setStatus('all');
    for (const control of technologyFilters.querySelectorAll('[data-technology]')) {
      const selected = control.dataset.technology === state.technology;
      control.classList.toggle('is-selected', selected);
      control.setAttribute('aria-pressed', String(selected));
    }
    fitTechnologyRow();
    renderDirectory(true);
  }
  primaryTechnologies.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-technology]');
    if (chip) setTechnology(state.technology === chip.dataset.technology ? null : chip.dataset.technology);
  });
  moreTechnologies.addEventListener('change', () => setTechnology(moreTechnologies.value || null));
  function setStatus(status) {
    state.status = status;
    for (const control of document.querySelectorAll('[data-status]')) {
      const selected = control.dataset.status === status;
      control.classList.toggle('is-selected', selected);
      control.setAttribute('aria-pressed', String(selected));
    }
  }
  document.querySelector('[data-status-filters]')?.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-status]');
    if (!chip) return;
    setStatus(chip.dataset.status);
    renderDirectory(true);
  });
  let searchTimer;
  searchInput?.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = normalize(searchInput.value.trim());
      if (state.query && state.status === 'recent') setStatus('all');
      renderDirectory(true);
    }, 120);
  });

  function sortedRepos() {
    const rank = (repo) => {
      const index = state.featuredOrder.indexOf(repo.name);
      return index < 0 ? Number.MAX_SAFE_INTEGER : index;
    };
    return [...state.repos].sort((a, b) => rank(a) - rank(b) || new Date(b.pushed_at || b.created_at) - new Date(a.pushed_at || a.created_at));
  }

  function matches(repo) {
    const statusOk = state.status === 'all' || state.status === 'recent'
      || (state.status === 'active' && repo.status === 'active')
      || (state.status === 'archived' && repo.archived)
      || (state.status === 'fork' && repo.fork)
      || (state.status === 'demo' && Boolean(repo.demo));
    const areaOk = !state.area || repo.areas.includes(state.area);
    const technologyOk = !state.technology || repo.technologies.includes(state.technology);
    const queryOk = !state.query || normalize([repo.name, repo.description, repo.descriptionEn, ...repo.technologies, ...(repo.topics ?? [])].join(' ')).includes(state.query);
    return statusOk && areaOk && technologyOk && queryOk;
  }

  function cardHtml(repo, index) {
    const href = repo.slug ? new URL(`progetti/${repo.slug}/`, siteBase).href : repo.html_url;
    const external = repo.slug ? '' : ' target="_blank" rel="noopener noreferrer"';
    const languages = repo.technologies.slice(0, 3);
    const areaLabels = repo.areas.map(areaLabel).filter(Boolean).slice(0, 2);
    const updatedText = `<span>${repo.pushed_at ? `${tr('Aggiornato', 'Updated')} ${escapeHtml(timeAgo(repo.pushed_at))}` : ''}</span>`;
    const demo = repo.demo ? `<a class="demo-button" href="${escapeHtml(repo.demo.url)}" target="_blank" rel="noopener noreferrer"><span class="play-icon" aria-hidden="true">▶</span>${escapeHtml(demoLabel(repo.demo.label))}<span class="sr-only"> ${tr('di', 'of')} ${escapeHtml(repo.name)} (${tr('nuova scheda', 'new tab')})</span></a>` : '';
    return `<article class="repo-card reveal${repo.demo ? ' has-demo' : ''}" style="--d:${index % 6}" data-status="${repo.status}">
      <a class="repo-card-link" href="${escapeHtml(href)}"${external}>
        <span class="repo-card-top"><span class="status-pill is-${repo.status}">${escapeHtml(statusLabel(repo))}</span>${repo.isNew ? `<span class="status-pill is-new">${tr('Nuovo', 'New')}</span>` : ''}${repo.stars ? `<span class="repo-stars" title="${tr('Stelle', 'Stars')}">★ ${repo.stars}</span>` : ''}</span>
        <h3>${escapeHtml(repo.name)}</h3>
        <p class="repo-description">${escapeHtml(descriptionOf(repo))}</p>
        <span class="repo-meta">${languages.map((language) => `<span class="lang"><i style="--c:${LANGUAGE_COLORS[language] || 'var(--muted)'}"></i>${escapeHtml(language)}</span>`).join('')}${areaLabels.map((label) => `<span class="area-tag">${escapeHtml(label)}</span>`).join('')}</span>
      </a>
      <div class="repo-card-bottom">${demo || updatedText}<a class="repo-open" href="${escapeHtml(href)}"${external} tabindex="-1" aria-hidden="true">↗</a></div>
    </article>`;
  }

  // Sezione "Provali subito": i siti GitHub Pages dei progetti, prima le demo e poi le guide 3D,
  // con l'anteprima dal vivo caricata solo quando la card è visibile.
  function renderDemos() {
    const section = document.getElementById('prova');
    const container = document.querySelector('[data-demos]');
    const pill = document.querySelector('[data-demo-pill]');
    if (!section || !container) return;
    const isGuide = (repo) => Number(/guida\.html/i.test(repo.demo.url));
    const demos = sortedRepos().filter((repo) => repo.demo && !repo.archived).sort((a, b) => isGuide(a) - isGuide(b));
    section.hidden = demos.length === 0;
    if (pill) {
      pill.hidden = demos.length === 0;
      const text = pill.querySelector('[data-demo-pill-text]');
      if (text) text.textContent = `${state.repos.filter((repo) => repo.demo).length} ${tr('progetti da provare online', 'projects to try online')}`;
    }
    container.innerHTML = demos.map((repo, index) => {
      const details = repo.slug ? new URL(`progetti/${repo.slug}/`, siteBase).href : repo.html_url;
      const host = repo.demo.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
      return `<article class="demo-card reveal" style="--d:${index % 3}">
        <a class="demo-preview" href="${escapeHtml(repo.demo.url)}" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true">
          <span class="browser-bar"><i></i><i></i><i></i><span>${escapeHtml(host)}</span></span>
          <span class="preview-frame" data-preview-src="${escapeHtml(repo.demo.url)}"><span class="preview-loading">${tr('Caricamento anteprima…', 'Loading preview…')}</span></span>
        </a>
        <div class="demo-body">
          <span class="feature-kicker">${escapeHtml(demoLabel(repo.demo.label))}</span>
          <h3>${escapeHtml(repo.name)}</h3>
          <p>${escapeHtml(descriptionOf(repo))}</p>
          <div class="demo-actions"><a class="button button-primary" href="${escapeHtml(repo.demo.url)}" target="_blank" rel="noopener noreferrer"><span class="play-icon" aria-hidden="true">▶</span> ${tr('Prova ora', 'Try it now')}<span class="sr-only"> ${escapeHtml(repo.name)} (${tr('nuova scheda', 'new tab')})</span></a><a class="text-link" href="${escapeHtml(details)}">${tr('Dettagli', 'Details')} <span aria-hidden="true">→</span></a></div>
        </div>
      </article>`;
    }).join('');
    reveal(container.querySelectorAll('.reveal'));
    loadPreviews(container);
  }

  function renderDirectory(animate) {
    const visible = state.status === 'recent'
      ? [...state.repos].filter(matches).sort((a, b) => new Date(b.pushed_at || b.created_at) - new Date(a.pushed_at || a.created_at)).slice(0, RECENT_COUNT)
      : sortedRepos().filter(matches);
    const update = () => {
      grid.innerHTML = visible.map(cardHtml).join('');
      reveal(grid.querySelectorAll('.reveal'));
      const areaText = state.area ? ` · ${areaLabel(state.area)}` : '';
      statusText.textContent = state.status === 'recent'
        ? tr(`Gli ultimi ${visible.length} progetti aggiornati${areaText} · scegli «Tutti» per l'elenco completo`, `The ${visible.length} most recently updated projects${areaText} · choose “All” for the full list`)
        : `${visible.length} ${visible.length === 1 ? tr('progetto visibile', 'project shown') : tr('progetti visibili', 'projects shown')}${areaText}`;
      emptyState.hidden = visible.length > 0;
    };
    if (animate && document.startViewTransition && !reduceMotion) {
      // Cambiare filtro durante l'animazione salta la transizione precedente.
      document.startViewTransition(update).ready.catch((error) => {
        if (error.name !== 'AbortError') throw error;
      });
    } else update();
  }

  function renderFeatured() {
    const container = document.querySelector('[data-featured]');
    if (!container) return;
    const byName = new Map(state.repos.map((repo) => [repo.name, repo]));
    const items = state.featured.filter((item) => byName.has(item.name));
    if (!items.length) { container.closest('section').hidden = true; return; }
    container.innerHTML = items.map((item, index) => {
      const repo = byName.get(item.name);
      const title = tr(item.title, item.titleEn ?? item.title);
      const href = item.page ? new URL(item.page, siteBase).href : repo.slug ? new URL(`progetti/${repo.slug}/`, siteBase).href : repo.html_url;
      return `<a class="feature-card reveal" style="--d:${index % 3}" href="${escapeHtml(href)}">
        ${repo.demo ? `<span class="feature-badge"><span class="play-icon" aria-hidden="true">▶</span> ${tr('Provabile online', 'Try it online')}</span>` : ''}
        <span class="feature-media">${item.image ? `<img src="${escapeHtml(new URL(item.image, siteBase).href)}" alt="${escapeHtml(tr(item.imageAlt || item.title, title))}" width="944" height="600" loading="lazy" decoding="async">` : `<span class="feature-placeholder">${escapeHtml(title.slice(0, 2))}</span>`}</span>
        <span class="feature-body">
          <span class="feature-kicker">${escapeHtml(statusLabel(repo))}${repo.language ? ` · ${escapeHtml(repo.language)}` : ''}</span>
          <span class="feature-title">${escapeHtml(title)}</span>
          <span class="feature-copy">${escapeHtml(tr(item.summary || repo.description, descriptionOf(repo)))}</span>
          <span class="feature-cta">${tr('Scopri il progetto', 'Discover the project')} <span aria-hidden="true">→</span></span>
        </span>
      </a>`;
    }).join('');
    reveal(container.querySelectorAll('.reveal'));
  }
}

// Le anteprime sono le pagine vere in un iframe ridotto, create solo quando la card entra nella vista.
function loadPreviews(container) {
  const frames = container.querySelectorAll('[data-preview-src]');
  const load = (frame) => {
    if (frame.querySelector('iframe')) return;
    const iframe = document.createElement('iframe');
    iframe.src = frame.dataset.previewSrc;
    iframe.title = tr('Anteprima', 'Preview');
    iframe.loading = 'lazy';
    iframe.tabIndex = -1;
    iframe.setAttribute('aria-hidden', 'true');
    iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    iframe.addEventListener('load', () => frame.classList.add('is-loaded'));
    frame.append(iframe);
  };
  if (!('IntersectionObserver' in window)) { frames.forEach(load); return; }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      load(entry.target);
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '200px' });
  frames.forEach((frame) => observer.observe(frame));
}

function whenVisible(element, callback) {
  if (!element) return;
  if (!('IntersectionObserver' in window)) { callback(); return; }
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) { observer.disconnect(); callback(); }
  }, { threshold: 0.4 });
  observer.observe(element);
}

/* ---------- Parola che cambia nel titolo ---------- */
function startRotator(element) {
  if (!element || reduceMotion) return;
  const WORDS = {
    it: ['progetti.', 'strumenti.', 'domotica.', 'oggetti 3D.', 'storie.', 'siti web.'],
    en: ['projects.', 'tools.', 'smart homes.', '3D objects.', 'stories.', 'websites.'],
  };
  let index = 0;
  setInterval(() => {
    if (document.hidden) return;
    const words = WORDS[isEnglish() ? 'en' : 'it'];
    index = (index + 1) % words.length;
    const next = document.createElement('span');
    next.className = 'hero-word is-entering';
    next.textContent = words[index];
    const current = element.querySelector('.hero-word:not(.is-leaving)');
    current?.classList.add('is-leaving');
    element.append(next);
    setTimeout(() => next.classList.remove('is-entering'), 30);
    setTimeout(() => current?.remove(), 700);
  }, 2600);
}

/* ---------- Sistema "mx": aree in orbita, interattivo con mouse, tocco e giroscopio ---------- */
function createOrbit(stage, onSelect) {
  if (!stage) return null;
  const scene = stage.querySelector('[data-orbit-scene]');
  const nodesLayer = stage.querySelector('[data-orbit-nodes]');
  const core = stage.querySelector('[data-orbit-core]');
  const coreCount = stage.querySelector('[data-core-count]');
  const hint = stage.querySelector('[data-orbit-hint]');
  const motionButton = stage.querySelector('[data-motion-permission]');
  // Le stesse ellissi disegnate nell'SVG (viewBox 400×400): raggi e rotazione in gradi.
  const RINGS = [{ rx: 182, ry: 74, rot: 0 }, { rx: 150, ry: 118, rot: -28 }, { rx: 118, ry: 168, rot: 36 }];
  let nodes = [];
  let size = stage.clientWidth;
  let running = false;
  let visible = true;
  let introStart = performance.now();
  let spin = 0;
  let spinVelocity = 0;
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const pointer = { x: 0, y: 0, active: false };
  let drag = null;
  let highlighted = null;

  new ResizeObserver(() => { size = stage.clientWidth; if (!running) frame(performance.now()); }).observe(stage);

  function setAreas(areas, total) {
    const isFirst = nodes.length === 0;
    nodesLayer.innerHTML = areas.map((area) => `<button type="button" class="orbit-node" data-area="${area.id}" aria-label="${escapeHtml(nodeAriaLabel(area))}"><span class="node-label">${escapeHtml(areaLabel(area.id))}</span><span class="node-count">${area.count}</span></button>`).join('');
    // Nodi distribuiti in modo uniforme su ciascuna ellisse, così non si sovrappongono.
    const perRing = RINGS.map((_, ring) => areas.filter((__, index) => index % RINGS.length === ring).length);
    nodes = [...nodesLayer.querySelectorAll('.orbit-node')].map((element, index) => {
      const ring = index % RINGS.length;
      const slot = Math.floor(index / RINGS.length);
      return {
        element,
        ring: RINGS[ring],
        phase: (slot / perRing[ring]) * Math.PI * 2 + ring * 2.1,
        speed: 0.00016,
        hover: 0,
      };
    });
    for (const node of nodes) {
      node.element.addEventListener('click', () => onSelect(node.element.dataset.area));
      node.element.addEventListener('pointerenter', () => { node.hovering = true; });
      node.element.addEventListener('pointerleave', () => { node.hovering = false; });
    }
    if (coreCount) countUp(coreCount, total, 1400);
    highlight(highlighted);
    if (isFirst) { introStart = performance.now(); stage.classList.add('is-ready'); }
    start();
  }

  function nodeAriaLabel(area) {
    return `${areaLabel(area.id)}: ${area.count} ${tr('progetti', 'projects')}`;
  }
  // Cambio lingua: aggiorna solo i testi, senza ricreare i nodi (che resterebbero nella stessa posizione).
  function relabel(areas) {
    for (const area of areas) {
      const element = nodesLayer.querySelector(`[data-area="${area.id}"]`);
      if (!element) continue;
      element.setAttribute('aria-label', nodeAriaLabel(area));
      element.querySelector('.node-label').textContent = areaLabel(area.id);
    }
    updateHint();
  }

  function highlight(areaId) {
    highlighted = areaId;
    for (const node of nodes) node.element.classList.toggle('is-active', node.element.dataset.area === areaId);
    stage.classList.toggle('has-active', Boolean(areaId));
  }

  // Puntatore: inclina la scena, attira i nodi vicini e sposta il nucleo.
  stage.addEventListener('pointermove', (event) => {
    const rect = stage.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    pointer.active = true;
    if (drag) {
      const dx = event.clientX - drag.x;
      spinVelocity = dx * 0.004;
      spin += dx * 0.006;
      drag.x = event.clientX;
      drag.moved += Math.abs(dx);
    }
    if (event.pointerType === 'mouse' || drag) {
      tilt.tx = -pointer.y * 16;
      tilt.ty = pointer.x * 20;
    }
    hint?.classList.add('is-hidden');
  });
  stage.addEventListener('pointerleave', () => { pointer.active = false; tilt.tx = 0; tilt.ty = 0; });
  // Trascinamento orizzontale (mouse o dito): fa girare il sistema con inerzia.
  stage.addEventListener('pointerdown', (event) => {
    if (event.target.closest('.orbit-node')) return;
    drag = { x: event.clientX, moved: 0 };
    stage.classList.add('is-dragging');
  });
  const endDrag = () => {
    if (!drag) return;
    drag = null;
    stage.classList.remove('is-dragging');
    if (!finePointer) { tilt.tx = 0; tilt.ty = 0; pointer.active = false; }
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  // Clic sul nucleo: un impulso che fa ruotare tutto.
  core?.addEventListener('click', () => { spinVelocity += 0.18; core.classList.remove('is-pulsing'); void core.offsetWidth; core.classList.add('is-pulsing'); });

  // Telefono: inclinazione con il giroscopio (su iOS serve un tocco per il permesso).
  function onOrientation(event) {
    if (event.beta == null || drag) return;
    tilt.tx = Math.max(-18, Math.min(18, (event.beta - 45) * 0.5));
    tilt.ty = Math.max(-22, Math.min(22, event.gamma * 0.6));
  }
  if (!finePointer && !reduceMotion && 'DeviceOrientationEvent' in window) {
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      motionButton.hidden = false;
      motionButton.addEventListener('click', async () => {
        try {
          if (await DeviceOrientationEvent.requestPermission() === 'granted') window.addEventListener('deviceorientation', onOrientation);
        } catch { /* permesso negato: restano tocco e trascinamento */ }
        motionButton.hidden = true;
      });
    } else {
      window.addEventListener('deviceorientation', onOrientation);
    }
  }
  function updateHint() {
    if (hint) hint.textContent = finePointer ? tr("Muovi il cursore · clicca un'area", 'Move your cursor · click an area') : tr('Trascina per far girare · tocca un’area', 'Drag to spin · tap an area');
  }
  updateHint();

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) start();
    }).observe(stage);
  }

  function start() {
    if (running || !visible) return;
    running = true;
    requestAnimationFrame(loop);
  }
  function loop(now) {
    if (!visible || reduceMotion) { running = false; frame(now); return; }
    frame(now);
    requestAnimationFrame(loop);
  }

  const easeOutBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(48, now - last);
    last = now;
    // Margine per le etichette dei nodi, che non devono uscire dal riquadro.
    const scale = (size / 400) * (size < 460 ? 0.78 : 0.9);
    if (!reduceMotion) {
      spin += spinVelocity;
      spinVelocity *= 0.94;
      tilt.x += (tilt.tx - tilt.x) * 0.08;
      tilt.y += (tilt.ty - tilt.y) * 0.08;
    }
    scene.style.setProperty('--rx', `${tilt.x.toFixed(2)}deg`);
    scene.style.setProperty('--ry', `${tilt.y.toFixed(2)}deg`);
    if (core) {
      core.style.setProperty('--cx', `${(pointer.active ? pointer.x * 10 : 0).toFixed(1)}px`);
      core.style.setProperty('--cy', `${(pointer.active ? pointer.y * 10 : 0).toFixed(1)}px`);
    }
    nodes.forEach((node, index) => {
      const intro = reduceMotion ? 1 : Math.min(1, Math.max(0, (now - introStart - 250 - index * 110) / 1100));
      const grow = reduceMotion ? 1 : easeOutBack(intro);
      const slow = pointer.active ? 0.35 : 1;
      if (!reduceMotion) node.phase += node.speed * dt * slow;
      const angle = node.phase + spin;
      const { rx, ry, rot } = node.ring;
      const r = (rot * Math.PI) / 180;
      const ex = Math.cos(angle) * rx * grow;
      const ey = Math.sin(angle) * ry * grow;
      let x = (ex * Math.cos(r) - ey * Math.sin(r)) * scale;
      let y = (ex * Math.sin(r) + ey * Math.cos(r)) * scale;
      const depth = Math.sin(angle); // -1 dietro, +1 davanti
      // Attrazione verso il puntatore quando è vicino.
      if (pointer.active && !reduceMotion) {
        const px = pointer.x * size / 2;
        const py = pointer.y * size / 2;
        const distance = Math.hypot(px - x, py - y);
        const pull = Math.max(0, 1 - distance / (size * 0.32)) * 0.28;
        x += (px - x) * pull;
        y += (py - y) * pull;
      }
      node.x = x;
      node.y = y;
      node.depth = depth;
      node.intro = intro;
    });
    // Repulsione: i nodi vicini si allontanano invece di sovrapporsi.
    for (let pass = 0; pass < 3; pass += 1) {
      for (let i = 0; i < nodes.length; i += 1) {
        for (let j = i + 1; j < nodes.length; j += 1) {
          const a = nodes[i];
          const b = nodes[j];
          const minX = (a.element.offsetWidth + b.element.offsetWidth) / 2 + 6;
          const minY = (a.element.offsetHeight + b.element.offsetHeight) / 2 + 6;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const overlapX = minX - Math.abs(dx);
          const overlapY = minY - Math.abs(dy);
          if (overlapX <= 0 || overlapY <= 0) continue;
          if (overlapY < overlapX) {
            const push = (overlapY / 2) * (dy >= 0 ? 1 : -1);
            a.y -= push; b.y += push;
          } else {
            const push = (overlapX / 2) * (dx >= 0 ? 1 : -1);
            a.x -= push; b.x += push;
          }
        }
      }
    }
    nodes.forEach((node) => {
      const { x, y, depth, intro } = node;
      node.hover += ((node.hovering ? 1 : 0) - node.hover) * 0.2;
      const nodeScale = (0.78 + (depth + 1) * 0.16 + node.hover * 0.18) * Math.max(0.001, intro);
      const parallaxX = tilt.y * (depth + 1) * 0.9;
      const parallaxY = -tilt.x * (depth + 1) * 0.9;
      node.element.style.transform = `translate(-50%, -50%) translate3d(${(x + parallaxX).toFixed(1)}px, ${(y + parallaxY).toFixed(1)}px, 0) scale(${nodeScale.toFixed(3)})`;
      node.element.style.zIndex = String(depth > 0 ? 3 : 1);
      node.element.style.opacity = String(Math.min(1, intro * 1.4) * (0.55 + (depth + 1) * 0.225));
    });
  }

  return { setAreas, highlight, relabel };
}
