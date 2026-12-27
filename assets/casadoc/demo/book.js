// «Ascolta un libro»: il pannello di lettura dell'app (ui/ReadingPanel.kt). La voce non c'è: il segno avanza parola per parola.
import { button, calm, clamp, esc, ico, loop, on, sheet, status, t, top } from './kit.js';
import BOOKS from './texts.js';

const SPEEDS = [.75, 1, 1.25, 1.5, 2];
const SLEEPS = [['', 'Mai', 'Never'], ['15', 'Fra 15 minuti', 'In 15 minutes'], ['30', 'Fra 30 minuti', 'In 30 minutes'], ['end', 'Alla fine del capitolo', 'At the end of the chapter']];
const say = (speed) => `${String(speed).replace('.', t(',', '.'))}×`;
const long = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const book = () => BOOKS[t('it', 'en')];

// parole, frasi e tempi di un capitolo: una voce si ferma un po' alle virgole e di più ai punti
const timed = new Map();
function chapter(index) {
  const key = t('it', 'en') + index;
  if (!timed.has(key)) {
    let at = 0;
    const sentences = [], words = [];
    const paragraphs = book().parts[index][2].map((text) => {
      let open = null;
      const mine = [];
      for (const word of text.split(' ')) {
        if (!open) { open = { start: at, words: [] }; sentences.push(open); mine.push(open); }
        const bare = word.replace(/[”’»")]+$/, ''), end = /[.!?]$/.test(bare);
        open.words.push(word);
        words.push(at);
        at += .13 + Math.min(12, word.length) * .05 + (end ? .6 : /[;:—]$/.test(bare) ? .4 : /,$/.test(bare) ? .22 : 0);
        if (end) open = null;
      }
      at += .5;
      return mine;
    });
    timed.set(key, { paragraphs, sentences, words, length: at });
  }
  return timed.get(key);
}

const reading = loop((spent) => reader.step(spent));
const reader = {
  start: () => ({ part: 0, at: 0, speed: 1, play: false, sheet: '', voice: 1, sleep: '', left: 0, follow: true }),
  step(spent) {
    const { k } = this, { s } = k;
    s.at += spent * s.speed;
    if (s.left && (s.left -= spent) <= 0) { s.left = 0; s.sleep = ''; this.stop(k); return k.draw(); }
    if (s.at < chapter(s.part).length) return this.mark(k);
    const last = s.part === book().parts.length - 1;
    s.part = last ? 0 : s.part + 1;
    s.at = 0;
    if (last || s.sleep === 'end') { s.sleep = ''; this.stop(k); }
    k.draw();
  },
  stop(k) { k.s.play = false; reading.stop(); },
  /** Sposta il segno, e la pagina lo segue finché non la si scorre a mano: è quello che cambia di continuo, quindi non si ridisegna. */
  mark(k) {
    const { s } = k, now = chapter(s.part);
    const index = Math.max(0, now.words.findLastIndex((start) => start <= s.at));
    k.find('[data-now]').textContent = long(s.at);
    const slider = k.find('[data-in="seek"]');
    slider.value = s.at;
    slider.setAttribute('aria-valuetext', `${long(s.at)} / ${long(now.length)}`);
    const word = this.words[index];
    if (word === this.word) return;
    this.word?.classList.remove('said');
    this.word = word;
    word.classList.add('said');
    const paragraph = word.closest('.para');
    if (!paragraph.classList.contains('me')) {
      k.find('.para.me')?.classList.remove('me');
      paragraph.classList.add('me');
    }
    if (!s.follow) return;
    const list = k.find('.list'), scale = list.getBoundingClientRect().height / list.offsetHeight;
    const y = (word.getBoundingClientRect().top - list.getBoundingClientRect().top) / scale;
    if (y < 10 || y > list.offsetHeight * .72) list.scrollTo({ top: list.scrollTop + y - list.offsetHeight * .25, behavior: calm() || !s.play ? 'instant' : 'smooth' });
  },
  act: {
    play(s, value, k) {
      s.play = !s.play;
      s.follow = true;
      reader.k = k;
      if (s.play) reading.start(); else reading.stop();
    },
    skip(s, value) { s.at = clamp(s.at + Number(value), 0, chapter(s.part).length - .1); s.follow = true; },
    part(s, value) { s.part = clamp(Number(value), 0, book().parts.length - 1); s.at = 0; s.sheet = ''; s.follow = true; },
    from(s, value) { s.at = chapter(s.part).sentences[value].start; s.follow = true; },
    sentence(s, value) {
      const { sentences } = chapter(s.part), here = sentences.findLastIndex(({ start }) => start <= s.at + .01);
      s.at = sentences[clamp(here + Number(value), 0, sentences.length - 1)].start;
      s.follow = true;
    },
    seek(s, value, k) { s.at = Math.min(Number(value), chapter(s.part).length - .1); s.follow = true; reader.mark(k); },
    follow(s) { s.follow = true; },
    open(s, name) { s.sheet = name; },
    close(s) { s.sheet = ''; },
    speed(s, value) { s.speed = Number(value); s.sheet = ''; },
    voice(s, value) { s.voice = Number(value); s.sheet = ''; },
    sleep(s, value) { s.sleep = value; s.left = Number(value) * 60 || 0; s.sheet = ''; },
  },
  draw(s) {
    const { title, author, chapters, parts } = book(), now = chapter(s.part), last = parts.length - 1;
    s.at = Math.min(s.at, now.length - .1);
    let sentence = 0;
    const off = (condition) => condition ? ' disabled' : '';
    const choice = (act, value, label, chosen) => `<button type="button" class="row" aria-pressed="${chosen}"${on(act, value)}><i class="radio${chosen ? ' on' : ''}"></i><span><b>${label}</b></span></button>`;
    const sheets = {
      index: () => sheet(t('Indice', 'Contents'), `<p class="mute" style="margin:0 4px 10px">${title}, ${author}. ${t('Qui ci sono tre brani.', 'Three excerpts are here.')}</p>${parts.map(([name], i) => choice('part', i, name, i === s.part)).join('')}`),
      speed: () => sheet(t('Velocità', 'Speed'), `<div class="side" style="justify-content:space-between;gap:4px">${SPEEDS.map((speed) => `<button type="button" class="chip" style="padding:0 9px" aria-pressed="${speed === s.speed}"${on('speed', speed)}>${say(speed)}</button>`).join('')}</div>`),
      voice: () => sheet(t('Voce', 'Voice'), [1, 2, 3].map((n) => choice('voice', n, `${t('Voce', 'Voice')} ${n}`, n === s.voice)).join('')),
      sleep: () => sheet(t('Timer di spegnimento', 'Sleep timer'), SLEEPS.map(([value, it, en]) => choice('sleep', value, t(it, en), value === s.sleep)).join('')),
    };
    return status + top(title, { back: false, end: button('open', 'Night', t('Timer di spegnimento', 'Sleep timer'), 'sleep', s.sleep ? ' style="color:var(--primary)"' : '') + button('open', 'Person', t('Scegli la voce', 'Choose voice'), 'voice') })
      + `<div class="list" data-scroll="book-${t('it', 'en')}-${s.part}" tabindex="0" role="region" aria-label="${title}, ${author}">${s.part ? '' : `<p class="mute" style="padding:2px 16px 6px">${author}</p>`}${now.paragraphs.map((sentences, i) => `<div class="para">${i ? '' : `<b>${parts[s.part][0]}</b>`}<p>${sentences.map(({ words }) => `<span${on('from', sentence++)}>${words.map((word) => `<i>${esc(word)}</i>`).join(' ')}</span>`).join(' ')}</p></div>`).join('')}</div>
      <div class="player">${s.follow ? '' : `<button type="button" class="btn there"${on('follow')}>${ico('Wave')}${t('Torna al punto', 'Back to place')}</button>`}<input type="range" data-in="seek" min="0" max="${now.length.toFixed(1)}" step="0.5" value="${s.at}" aria-label="${t('Punto della lettura', 'Reading position')}">
        <div class="keys"><span><span data-now>${long(s.at)}</span><br>${long(now.length)}</span><div>${button('skip', 'Skip', t('Indietro di 15 secondi', 'Back 15 seconds'), -15, ' data-back').replace('</button>', '<em>15</em></button>')}
          <button type="button" class="ib main"${on('play')} aria-label="${s.play ? t('Pausa', 'Pause') : t('Ascolta', 'Play')}">${ico(s.play ? 'Pause' : 'Play', 28)}</button>${button('skip', 'Skip', t('Avanti di 15 secondi', 'Forward 15 seconds'), 15).replace('</button>', '<em>15</em></button>')}</div>
          <button type="button" class="word"${on('open', 'speed')} aria-label="${t('Velocità', 'Speed')} ${say(s.speed)}">${say(s.speed)}</button></div>
        <div class="keys">${button('part', 'First', t('Capitolo precedente', 'Previous chapter'), s.part - 1, off(!s.part))}${button('sentence', 'Left', t('Frase precedente', 'Previous sentence'), -1)}<button type="button" class="word"${on('open', 'index')}>${t('Capitolo', 'Chapter')} ${parts[s.part][1]} ${t('di', 'of')} ${chapters}</button>${button('sentence', 'Right', t('Frase successiva', 'Next sentence'), 1)}${button('part', 'Last', t('Capitolo successivo', 'Next chapter'), s.part + 1, off(s.part === last))}</div></div>`
      + (sheets[s.sheet]?.() ?? '');
  },
  after(k) {
    this.word = null;
    this.words = k.body.querySelectorAll('.para i');
    this.mark(k);
    // chi scorre a mano mentre si legge non viene riportato indietro
    const list = k.find('.list');
    const alone = () => { if (k.s.play && k.s.follow) { k.s.follow = false; k.draw(); } };
    list.addEventListener('wheel', alone, { passive: true });
    list.addEventListener('touchmove', alone, { passive: true });
  },
  // fuori dallo schermo la lettura si ferma
  seen(k, visible) { if (!visible && k.s.play) { this.stop(k); k.draw(); } },
};
export default reader;
