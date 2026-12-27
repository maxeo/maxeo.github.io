// «Tieni insieme gli appunti»: caselle, foto grande e registrazione finta. Il microfono non si usa mai.
import { button, clock, esc, ico, image, loop, on, status, t, top } from './kit.js';

const LEVELS = Array.from({ length: 34 }, (_, i) => .25 + .7 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .45)));
const wave = (part) => `<span class="wave" aria-hidden="true">${LEVELS.map((level, i) => `<i${i / LEVELS.length < part ? ' class="past"' : ''} style="height:${Math.round(level * 100)}%"></i>`).join('')}</span>`;
let phone;
const ticking = loop((spent) => {
  const { s } = phone;
  if (s.recording) {
    s.taken += spent;
    phone.find('[data-taken]').textContent = clock(s.taken);
    const bars = phone.body.querySelectorAll('.live .wave i');
    bars.forEach((bar, i) => { bar.style.height = `${20 + 70 * Math.abs(Math.sin(s.taken * 5 + i * .9) * Math.cos(s.taken * 1.7 + i * .3))}%`; });
    return;
  }
  const take = s.takes[s.playing];
  s.at += spent;
  if (s.at >= take.length) { s.playing = -1; s.at = 0; ticking.stop(); phone.draw(); return; }
  const card = phone.body.querySelectorAll('[data-take]')[s.playing];
  card.querySelector('small').textContent = `${clock(s.at)} / ${clock(take.length)}`;
  card.querySelectorAll('.wave i').forEach((bar, i) => bar.classList.toggle('past', i / LEVELS.length < s.at / take.length));
});
const go = (k) => { phone = k; if (k.s.recording || k.s.playing >= 0) ticking.start(); else ticking.stop(); };

export default {
  start: () => ({ done: [0, 1], added: [], photo: false, takes: [{ length: 14 }], playing: -1, at: 0, recording: false, taken: 0 }),
  act: {
    tick(s, value) {
      const index = Number(value);
      s.done = s.done.includes(index) ? s.done.filter((x) => x !== index) : [...s.done, index];
    },
    photo(s) { s.photo = true; },
    back(s) { s.photo = false; },
    play(s, value, k) {
      const index = Number(value);
      if (s.recording) return false;
      if (s.playing !== index) s.at = 0;
      s.playing = s.playing === index ? -1 : index;
      go(k);
    },
    record(s, value, k) {
      s.recording = !s.recording;
      s.playing = -1;
      if (s.recording) { s.taken = 0; k.toast(t('Registrazione finta: il microfono resta spento.', 'Pretend recording: the microphone stays off.')); }
      else { s.takes.push({ length: Math.max(1, s.taken) }); k.toast(t('Registrazione aggiunta agli appunti.', 'Recording added to your notes.')); }
      go(k);
    },
    add(s, value, k) { k.find('#note-new').scrollIntoView({ block: 'nearest' }); k.find('#note-new').focus({ preventScroll: true }); return false; },
    draft(s, value) { s.draft = value; },
  },
  draw(s) {
    if (s.photo) return `<div class="full">${status}${top(t('Il faro al tramonto', 'The lighthouse at sunset'))}<img src="${image('lighthouse')}" alt="${t('Un faro acceso al tramonto', 'A lit lighthouse at sunset')}" style="flex:1;min-height:0;width:100%;object-fit:contain"></div>`;
    const todo = [...t(['Prenotare il traghetto', 'Gonfiare le gomme', 'Scaricare la mappa', 'Comprare le mele'], ['Book the ferry', 'Pump up the tires', 'Download the map', 'Buy apples']), ...s.added.map(esc)];
    return status + top(t('Gita al faro', 'Lighthouse trip'), { back: false, small: t(`Appunti · ${s.done.length} di ${todo.length} fatte`, `Notes · ${s.done.length} of ${todo.length} done`) })
      + `<div class="list" data-scroll="note" style="padding:0 18px 18px"><button type="button" class="shot"${on('photo')} aria-label="${t('Apri la foto grande', 'Open the photo full size')}"><img src="${image('lighthouse')}" alt=""></button>
        <p style="margin:14px 0 4px;font-size:16px">${t('Tre giorni sulla costa, in bici e a piedi. Si parte <b>sabato</b> col traghetto delle 9.', 'Three days on the coast, by bike and on foot. We leave on <b>Saturday</b> with the 9 o’clock ferry.')}</p>
        <div class="sec">${t('Da fare', 'To do')}</div>${todo.map((label, i) => `<button type="button" class="todo" role="checkbox" aria-checked="${s.done.includes(i)}"${on('tick', i)}><i>${s.done.includes(i) ? ico('Check') : ''}</i>${label}</button>`).join('')}
        <input class="new" id="note-new" data-in="draft" value="${esc(s.draft ?? '')}" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="${t('Aggiungi una voce…', 'Add an item…')}" aria-label="${t('Aggiungi una voce', 'Add an item')}">
        <div class="sec">${t('Registrazioni', 'Recordings')}</div>${s.takes.map((take, i) => `<div class="row" data-take>${button('play', s.playing === i ? 'Pause' : 'Play', s.playing === i ? t('Ferma', 'Pause') : t('Ascolta', 'Play'), i)}<span><b>${i ? `${t('Registrazione', 'Recording')} ${i + 1}` : t('Idee per il percorso', 'Ideas for the route')}</b>${wave(s.playing === i ? s.at / take.length : 0)}<small>${clock(s.playing === i ? s.at : 0)} / ${clock(take.length)}</small></span></div>`).join('')}</div>`
      + (s.recording ? `<div class="live"><i class="dot"></i><span data-taken>${clock(s.taken)}</span>${wave(0)}<button type="button" class="btn"${on('record')}>${ico('Stop')}${t('Ferma', 'Stop')}</button></div>`
        : `<div class="acts"><button type="button"${on('record')}>${ico('Mic')}${t('Registra', 'Record')}</button><button type="button"${on('add')}>${ico('Add')}${t('Aggiungi', 'Add')}</button></div>`);
  },
  after(k) {
    k.find('#note-new')?.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      const text = event.currentTarget.value.trim();
      if (!text) return;
      k.s.added.push(text);
      k.s.draft = '';
      k.draw();
      k.find('#note-new').scrollIntoView({ block: 'nearest' });
    });
  },
  seen(k, visible) {
    if (visible || phone !== k || !ticking.running) return;
    if (k.s.recording) k.do('record');
    else { k.s.playing = -1; ticking.stop(); k.draw(); }
  },
};
