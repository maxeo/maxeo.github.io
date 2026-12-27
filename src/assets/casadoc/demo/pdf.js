// «Compila e firma i PDF»: un modulo finto con campi veri. Quello che si scrive resta in memoria e sparisce con la pagina.
import { drag, esc, ico, on, sheet, status, t, top } from './kit.js';

const READY = 'M34 118c14-58 40-76 38-28-2 34 14 44 30 6 12-30 30-28 26 8-3 26 18 24 30-6 13-32 32-30 26 12-3 24 22 20 34-10 13-30 30-22 30 8 0 22 26 18 40-14';
const ink = (path) => `<svg class="ink" viewBox="0 0 328 190" aria-hidden="true"><path d="${path}"/></svg>`;
const CHOICES = () => t(['Sabato mattina, tornio', 'Sabato pomeriggio, smalti', 'Prestito degli attrezzi'], ['Saturday morning, wheel', 'Saturday afternoon, glazing', 'Borrow the tools']);

/** La pagina del modulo; senza [s] è quella vuota da guardare, che apre anche il riquadro dei file. */
export function page(s) {
  const field = (id, label, mode = 'text') => s
    ? `<label>${label}<input type="text" id="pdf-${id}" data-in="write" data-field="${id}" value="${esc(s.values[id])}" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="${mode}" maxlength="40" data-1p-ignore data-lpignore="true"></label>`
    : `<div class="lab">${label}<i style="display:block;height:40px;margin-top:3px;border:1px solid #8fb4e3;background:#d5e4fa"></i></div>`;
  const ticks = CHOICES().map((label, index) => s
    ? `<button type="button" class="tick" role="checkbox" aria-checked="${s.ticks.includes(index)}"${on('tick', index)}><i>${s.ticks.includes(index) ? ico('Check') : ''}</i>${label}</button>`
    : `<div class="tick"><i></i>${label}</div>`).join('');
  const sign = s
    ? `<button type="button" class="sign"${on('sign')} aria-label="${s.sign ? t('Firma messa: tocca per rifarla', 'Signed: tap to sign again') : t('Firma qui', 'Sign here')}">${s.sign ? ink(s.sign) : t('Tocca per firmare', 'Tap to sign')}</button>`
    : '<i class="sign"></i>';
  return `<div class="paper"><header><h4>${t('Laboratorio di ceramica', 'Pottery workshop')}</h4><p>${t('Modulo di iscrizione · primavera 2027', 'Sign-up form · spring 2027')}</p></header><div>
    <h5 style="margin-top:0">${t('Chi partecipa', 'Who is coming')}</h5>${field('name', t('Nome e cognome', 'Full name'))}<div class="two">${field('email', 'Email', 'email')}${field('people', t('Partecipanti', 'People'), 'numeric')}</div>
    <h5>${t('Turni', 'Sessions')}</h5>${ticks}<div class="lab" style="margin-top:10px">${t('Firma', 'Signature')}${sign}</div></div></div>`;
}

export default {
  start: () => ({ values: { name: '', email: '', people: '' }, ticks: [0], sign: '', pad: false, drawn: '' }),
  act: {
    write(s, value, k, input) { s.values[input.dataset.field] = value; },
    tick(s, value) {
      const index = Number(value);
      s.ticks = s.ticks.includes(index) ? s.ticks.filter((x) => x !== index) : [...s.ticks, index];
    },
    sign(s) { s.pad = true; s.drawn = ''; },
    close(s) { s.pad = false; },
    clear(s) { s.drawn = ''; },
    ready(s) { s.drawn = READY; },
    use(s, value, k) {
      if (!s.drawn) { k.toast(t('Prima scrivi la firma nel riquadro.', 'Write your signature in the box first.')); return false; }
      s.sign = s.drawn;
      s.pad = false;
    },
    empty(s) { Object.assign(s, { values: { name: '', email: '', people: '' }, ticks: [], sign: '' }); },
    save(s, value, k) { k.toast(t('Nell’app si salva una copia firmata. Qui non si salva niente.', 'The app saves a signed copy. Nothing is saved here.')); return false; },
  },
  draw(s) {
    return status + top(t('Iscrizione laboratorio', 'Workshop sign-up'), { back: false, end: `<button type="button" class="btn"${on('save')}>${t('Salva', 'Save')}</button>` })
      + `<div class="desk" data-scroll="page">${page(s)}</div><div class="acts"><button type="button"${on('sign')}>${ico('Sign')}${t('Firma', 'Sign')}</button><button type="button"${on('empty')}>${ico('Undo')}${t('Svuota il modulo', 'Clear the form')}</button></div>`
      + (s.pad ? sheet(t('La tua firma', 'Your signature'), `<div class="pad" data-pad><span>${t('Firma col dito o col mouse', 'Sign with your finger or the mouse')}</span>${ink(s.drawn)}</div>
        <div class="ends"><button type="button" class="btn soft"${on('clear')}>${t('Cancella', 'Clear')}</button><button type="button" class="btn soft"${on('ready')}>${t('Una pronta', 'Ready-made')}</button><button type="button" class="btn"${on('use')}>${t('Usa', 'Use')}</button></div>`) : '');
  },
  after(k) {
    const pad = k.find('[data-pad]');
    if (!pad) return;
    const path = pad.querySelector('path');
    const point = ({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    const add = (text) => { k.s.drawn += text; path.setAttribute('d', k.s.drawn); };
    drag(pad, { start: (p) => add(`M${point(p)}l.1 0`), move: (p) => add(`L${point(p)}`) });
  },
};
