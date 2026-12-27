// I telefoni da provare della pagina di CasaDoc: cornice, disegno, tocchi e icone comuni. Ogni riquadro sta nel suo modulo.
// Uno schermo è { start() → stato, draw(s, k) → HTML, act: { nome(s, valore, k) }, after(k), seen(k, visibile) }: tutto finto, niente esce dalla pagina.
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => reduced.matches;
/** Le due lingue della pagina, una accanto all'altra. */
export const t = (it, en) => root.lang === 'en' ? en : it;
export const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
export const number = (value, digits = 1) => new Intl.NumberFormat(t('it', 'en'), { maximumFractionDigits: digits }).format(value);
export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
export const image = (name) => new URL(`./img/${name}.webp`, import.meta.url).href;

// le icone dell'app (ui/Icons.kt); quelle piene cominciano con «!»
const ICONS = {
  Back: 'M20 12H4m7-7-7 7 7 7', Close: 'M6 6l12 12M6 18 18 6', Add: 'M12 5v14M5 12h14', Minus: 'M5 12h14', Check: 'm5 12 5 5L19 7', Right: 'm9 6 6 6-6 6', Left: 'm15 6-6 6 6 6', Down: 'm6 9 6 6 6-6',
  Sort: 'M7 5v14m-3.5-3.5L7 19l3.5-3.5M13 6h8M13 12h6M13 18h4', First: 'm12 6-6 6 6 6M18 6l-6 6 6 6', Last: 'm12 6 6 6-6 6M6 6l6 6-6 6', Skip: 'M20 12.500A8 8 0 1 1 12 4.500h5m-3-3 3 3-3 3', Rotate: 'M20 4v5h-5M20 9a8.500 8.500 0 1 0 .5 5', Person: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-7 8-7t8 7',
  File: 'M6 4q0-2 2-2h8l5 5v13q0 2-2 2H8q-2 0-2-2zM15 2v6h6', Document: 'M6 4q0-2 2-2h8l5 5v13q0 2-2 2H8q-2 0-2-2zM15 2v6h6M9.500 12h7M9.500 15.500h7M9.500 19h4',
  Folder: 'M3 7q0-2 2-2h4l2.500 3H19q2 0 2 2v8q0 2-2 2H5q-2 0-2-2z', Archive: 'M4 4h16v5H4zM5.500 9v9q0 2 2 2h9q2 0 2-2V9M10 13h4', Book: 'M12 6q-3-2-8-2v14q5 0 8 2 3-2 8-2V4q-5 0-8 2zM12 6v14',
  App: 'M12 2.500 20.500 7v10L12 21.500 3.500 17V7zM3.500 7 12 11.500 20.500 7M12 11.500v10', Phone: 'M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2zM11 18.500h2',
  Tool: 'M14.700 6.300a1 1 0 0 0 0 1.400l1.600 1.600a1 1 0 0 0 1.400 0l3.800-3.800a6 6 0 0 1-7.900 7.900l-6.900 6.900a2.100 2.100 0 0 1-3-3l6.900-6.900a6 6 0 0 1 7.900-7.900z',
  Mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3M5 11a7 7 0 0 0 14 0M12 18v3', Clip: 'M20 11 12 19a5 5 0 0 1-7-7l8-8a3.500 3.500 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7-7',
  Todo: 'm3 6 2 2 3-4m3 2h10M3 13l2 2 3-4m3 2h10M3 20h4m4 0h10', Trash: 'M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3', Film: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2zM10 8.500v7l5.500-3.500z',
  Gallery: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2zM3 16l5-5 5 5 3-3 5 5M16.500 8.500h.1', Save: 'M4 15v4q0 2 2 2h12q2 0 2-2v-4M12 3v13m-6-6 6 6 6-6', Copy: 'M9 8h9q1 0 1 1v11q0 1-1 1H9q-1 0-1-1V9q0-1 1-1zM5 16V4q0-1 1-1h9',
  Undo: 'M8 5 4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3', Redo: 'm16 5 4 4-4 4M20 9H10a6 6 0 0 0 0 12h3', Wave: 'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4', More: '!M12 4.200a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.600M12 10.200a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.600M12 16.200a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.600',
  Play: '!M8 4.500q0-1.300 1.200-.7l11 7q1.200.8 0 1.600l-11 7q-1.200.7-1.200-.7z', Pause: '!M7 4h2q1 0 1 1v14q0 1-1 1H7q-1 0-1-1V5q0-1 1-1zM15 4h2q1 0 1 1v14q0 1-1 1h-2q-1 0-1-1V5q0-1 1-1z', Stop: '!M7.500 6h9q1.500 0 1.500 1.500v9q0 1.500-1.500 1.500h-9q-1.500 0-1.500-1.500v-9q0-1.500 1.500-1.500z',
  Prev: 'M6 5v14M19 5 9 12l10 7z', Next: 'M18 5v14M5 5l10 7-10 7z', Split: 'M12 3v18M8 8l-4 4 4 4M16 8l4 4-4 4', Spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 3v4M17 5h4', Two: 'M4 4h16v16H4zM12 12h5v5h-5z',
  Flash: 'M13 2 4 14h7l-1 8 10-12h-7z', FlashOff: 'M13 2 9 8m5 2h6l-3 4m-3 3-4 5 1-8H4l2-3M3 3l18 18', Flip: 'M4 9a8 8 0 0 1 14-3l2 2M20 3v5h-5M20 15a8 8 0 0 1-14 3l-2-2M4 21v-5h5', Clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5.500l3.500 2',
  Format: 'M5 5h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2zM7 12V9h3M17 12v3h-3', Quality: 'M5 5h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2zM7 9v6M7 12h4M11 9v6M14 9v6h1a3 3 0 0 0 0-6z',
  Sign: 'M3 17q4-11 6.500-11t-1.500 7q-1.500 4 1 3.500t4-4q-.5 4 1.500 4t3-3M3 21h18', Rules: 'M4 4h16v16H4zM9.300 4v16M14.700 4v16M4 9.300h16M4 14.700h16', Level: 'M2 12h5M17 12h5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 5v1M12 18v1', Night: 'M20 14.500A8.500 8.500 0 1 1 9.500 4 7 7 0 0 0 20 14.500ZM17 3v4M15 5h4',
  Speed: 'M4 18a9 9 0 1 1 16 0M12 14l4-5M12 13a1 1 0 1 0 0 2 1 1 0 0 0 0-2', Manual: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4M9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
  Fill: 'M4 4h16v16H4zM4 12h16M12 4v16M4 20 20 4', Cube: 'M12 2.500 20.500 7v10L12 21.500 3.500 17V7zM3.500 7 12 11.500 20.500 7M12 11.500v10', Floor: 'M7 6h10l4 12H3zM5 12h14M12 6v12', Slice: 'M3 12h18M6 9V6l6-3 6 3v3M6 15v3l6 3 6-3v-3', Top: 'M6 11h12v9H6zM12 2v6m-3-3 3 3 3-3', Front: 'M6 4h12v10H6zM12 22v-6m-3 3 3-3 3 3', Side: 'M4 6h10v12H4zM22 12h-6m3-3-3 3 3 3',
};
export const ico = (name, size) => {
  const path = ICONS[name];
  const solid = path[0] === '!';
  return `<svg viewBox="0 0 24 24" aria-hidden="true"${size ? ` style="width:${size}px;height:${size}px"` : ''} ${solid ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"'}><path d="${solid ? path.slice(1) : path}"/></svg>`;
};
/** Gli attributi di un elemento che si tocca. */
export const on = (act, value) => ` data-a="${act}"${value === undefined ? '' : ` data-v="${esc(value)}"`}`;
export const button = (act, icon, label, value, more = '') => `<button type="button" class="ib"${on(act, value)} aria-label="${label}"${more}>${ico(icon)}</button>`;
export const top = (title, { back = true, end = '', small = '' } = {}) => `<div class="top">${back ? button('back', 'Back', t('Indietro', 'Back')) : '<span class="gap"></span>'}<b>${title}${small ? `<small>${small}</small>` : ''}</b>${end}</div>`;
export const status = '<div class="st" aria-hidden="true">9:30<i></i></div>';
/** La barra in basso con le parti dell'app: qui si guarda e basta. */
export const nav = (at) => `<div class="nav" aria-hidden="true">${[['Document', t('Documenti', 'Documents')], ['Phone', t('Telefono', 'Phone')], ['App', t('Applicazioni', 'Apps')], ['Tool', t('Strumenti', 'Tools')]]
  .map(([icon, label], index) => `<div${index === at ? ' class="me"' : ''}><i>${ico(icon)}</i>${label}</div>`).join('')}</div>`;
export const sheet = (title, html, close = 'close') => `<div class="sheet"><button type="button" class="veil"${on(close)} aria-label="${t('Chiudi', 'Close')}" tabindex="-1"></button><div role="group" aria-label="${title}"><div class="sheet-top"><h4>${title}</h4>${button(close, 'Close', t('Chiudi', 'Close'))}</div>${html}</div></div>`;

export class Phone {
  constructor(host, def, name) {
    this.def = def;
    this.host = host;
    this.s = def.start();
    this.visible = false;
    host.innerHTML = '<div class="dp-screen"><div data-body></div><div class="toast" role="status" hidden></div></div>';
    host.setAttribute('role', 'group');
    this.screen = host.firstChild;
    this.body = this.screen.firstChild;
    this.note = this.screen.lastChild;
    this.name = name;
    this.draw();
    this.listen();
    new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      def.seen?.(this, this.visible);
    }, { threshold: .15 }).observe(host);
    // una scheda nascosta non fa andare avanti niente
    document.addEventListener('visibilitychange', () => def.seen?.(this, this.visible && !document.hidden));
    document.addEventListener('maxeo:language', () => { this.note.hidden = true; this.draw(); });
  }

  find(selector) { return this.body.querySelector(selector); }

  do(act, value, element) {
    const run = this.def.act[act];
    if (run && run.call(this.def.act, this.s, value, this, element) !== false) this.draw();
  }

  toast(text) {
    clearTimeout(this.timer);
    this.note.textContent = text;
    this.note.hidden = false;
    this.timer = setTimeout(() => { this.note.hidden = true; }, 3200);
  }

  draw() {
    this.host.setAttribute('aria-label', this.name());
    const old = document.activeElement;
    const mine = this.body.contains(old);
    const key = mine && (old.id ? `#${old.id}` : old.dataset.a ? `[data-a="${old.dataset.a}"]${old.dataset.v === undefined ? '' : `[data-v="${CSS.escape(old.dataset.v)}"]`}` : null);
    const scrolls = new Map([...this.body.querySelectorAll('[data-scroll]')].map((list) => [list.dataset.scroll, [list.scrollTop, list.scrollLeft]]));
    this.scrolls = new Map([...this.scrolls ?? [], ...scrolls]);
    const open = this.body.querySelector('.sheet');
    this.body.innerHTML = this.def.draw(this.s, this);
    for (const list of this.body.querySelectorAll('[data-scroll]')) [list.scrollTop, list.scrollLeft] = this.scrolls.get(list.dataset.scroll) ?? [0, 0];
    const now = this.body.querySelector('.sheet');
    if (now && open) now.classList.add('still');
    else if (now) this.note.hidden = true;
    this.def.after?.(this);
    // chi usa la tastiera non perde il posto: stesso tasto, oppure il primo del foglio o dello schermo nuovo
    if (mine) ((!now || open) && key && this.find(key) || now?.querySelector('.sheet-top button') || this.find('button, input, [tabindex="0"]'))?.focus({ preventScroll: true });
  }

  listen() {
    const { screen } = this;
    screen.addEventListener('click', (event) => {
      const target = event.target.closest('[data-a]');
      if (target && !target.disabled) this.do(target.dataset.a, target.dataset.v, target);
    });
    screen.addEventListener('input', (event) => {
      const target = event.target.closest('[data-in]');
      if (target) this.def.act[target.dataset.in](this.s, target.value, this, target);
    });
    screen.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      const close = this.find('.veil') ?? this.find('[data-a="back"]');
      if (close) { event.preventDefault(); close.click(); }
    });
  }
}

/** Trascina: [move] riceve gli spostamenti e la posizione nelle misure dello schermo finto, dal primo tocco alla fine. */
export function drag(element, { start, move, end }) {
  element.addEventListener('pointerdown', (event) => {
    if (event.button) return;
    const scale = element.closest('.dp-screen').getBoundingClientRect().width / 360;
    const box = element.getBoundingClientRect();
    const at = (e) => ({ dx: (e.clientX - event.clientX) / scale, dy: (e.clientY - event.clientY) / scale, x: (e.clientX - box.left) / scale, y: (e.clientY - box.top) / scale, event: e });
    if (start?.(at(event)) === false) return;
    element.setPointerCapture(event.pointerId);
    const moved = (e) => { if (e.pointerId === event.pointerId) move(at(e)); };
    const done = (e) => {
      if (e.pointerId !== event.pointerId) return;
      element.removeEventListener('pointermove', moved);
      for (const name of ['pointerup', 'pointercancel']) element.removeEventListener(name, done);
      end?.(at(e), e.type === 'pointercancel');
    };
    element.addEventListener('pointermove', moved);
    for (const name of ['pointerup', 'pointercancel']) element.addEventListener(name, done);
  });
}

/** Un ciclo di disegno che si accende e si spegne; [step] riceve i secondi passati. */
export function loop(step) {
  let id = 0, last = 0;
  const run = (now) => {
    id = requestAnimationFrame(run);
    const spent = Math.min(.1, (now - last) / 1000);
    last = now;
    step(spent);
  };
  return {
    get running() { return id !== 0; },
    start() { if (!id) { last = performance.now(); id = requestAnimationFrame(run); } },
    stop() { cancelAnimationFrame(id); id = 0; },
  };
}
