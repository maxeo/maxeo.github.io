// «Provalo qui»: il telefono delle guide dell'app. Motore, schermi e immagini si scaricano solo quando ci si avvicina alla sezione.
(() => {
  const section = document.querySelector('[data-guide-demo]');
  if (!section) return;
  const base = section.dataset.guideDemo;
  const root = document.documentElement;
  const find = (name) => section.querySelector(`[data-guide-${name}]`);
  const place = find('phone');
  const say = find('say');
  const controls = find('controls');
  const buttons = [...section.querySelectorAll('[data-guide]')];
  const [previous, main, next] = controls.querySelectorAll('button');
  const PATHS = { pause: 'M9 6v12M15 6v12', play: 'M8 5l11 7-11 7z', again: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5', next: 'M9 5l7 7-7 7' };
  const LABELS = {
    pause: ['Ferma', 'Pause'], play: ['Riprendi', 'Resume'], again: ['Rivedi', 'Replay'], next: ['Passo dopo', 'Next step'],
    mine: ['Tocca a te: prova sul telefono.', 'Your turn: try it on the phone.'],
    failed: ['Il telefono non si è caricato. Ricarica la pagina per riprovare.', 'The phone didn’t load. Reload the page to try again.'],
  };
  const english = () => root.lang === 'en';
  const word = (key) => LABELS[key][english() ? 1 : 0];
  let phone;
  let current = buttons[0].dataset.guide;
  let state;
  let started = false;
  let resting = false; // ferma perché la sezione non si vede

  const load = (tag, attributes) => new Promise((done, fail) => {
    const element = Object.assign(document.createElement(tag), attributes, { onload: done, onerror: fail });
    document.head.append(element);
  });

  function show(now) {
    state = now;
    say.textContent = now.mine ? word('mine') : now.say;
    const kind = now.done ? 'again' : now.still ? 'next' : now.mine || now.paused ? 'play' : 'pause';
    main.setAttribute('aria-label', word(kind));
    main.querySelector('path').setAttribute('d', PATHS[kind]);
    previous.disabled = now.n === 0;
    next.disabled = now.done;
    next.hidden = now.still;
  }
  function play(id) {
    current = id;
    resting = false;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.guide === id));
    phone.play(id, show);
  }
  async function mount() {
    phone?.stop();
    place.replaceChildren();
    phone = await CasaGuides.mount(place, { lang: root.lang, dark: root.dataset.theme !== 'light', width: 276 });
    controls.hidden = false;
    play(current);
  }
  async function start() {
    if (started) return;
    started = true;
    try {
      await load('link', { rel: 'stylesheet', href: `${base}engine.css` });
      for (const file of ['engine.js', 'data/base.js', 'mount.js']) await load('script', { src: base + file });
      await mount();
    } catch {
      say.textContent = word('failed');
    }
  }

  for (const button of buttons) button.addEventListener('click', () => { if (phone) play(button.dataset.guide); else { current = button.dataset.guide; start(); } });
  for (const button of controls.children) button.addEventListener('click', () => phone.cmd(button.dataset.guideCmd));
  document.addEventListener('maxeo:language', () => { if (phone) mount(); });
  new MutationObserver(() => phone?.dark(root.dataset.theme !== 'light')).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  new IntersectionObserver((entries, observer) => {
    if (entries.some((entry) => entry.isIntersecting)) { observer.disconnect(); start(); }
  }, { rootMargin: '100px' }).observe(section);
  // fuori dallo schermo si ferma, e al ritorno riprende se andava
  new IntersectionObserver(([entry]) => {
    if (!phone || !state || state.done || state.mine || state.still) return;
    if (!entry.isIntersecting && !state.paused) { resting = true; phone.cmd('play'); }
    else if (entry.isIntersecting && resting) { resting = false; if (state.paused) phone.cmd('play'); }
  }).observe(place);
})();
