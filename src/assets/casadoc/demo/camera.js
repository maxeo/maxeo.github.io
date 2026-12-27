// «Registra e scatta»: la fotocamera dell'app davanti a una scena disegnata. Quella vera del dispositivo non si usa mai.
import { button, calm, clock, ico, loop, on, sheet, status, t } from './kit.js';
import { canvas, paint, still } from './scenes.js';

const ISO = [0, 100, 400, 1600, 6400], TIMES = [0, 1000, 250, 60, 15, 4];
const SPEEDS = [
  { rate: 1, name: () => t('Normale', 'Normal') },
  { rate: .25, name: () => t('Rallentato 4×', 'Slow motion 4×') },
  { rate: 8, name: () => t('Accelerato 8×', 'Time-lapse 8×') },
];
const picture = canvas(504, 980), grain = canvas(180, 350);
{
  const c = grain.getContext('2d'), dots = c.createImageData(180, 350);
  for (let i = 0; i < dots.data.length; i += 4) { dots.data[i] = dots.data[i + 1] = dots.data[i + 2] = Math.random() * 255; dots.data[i + 3] = 255; }
  c.putImageData(dots, 0, 0);
}
Object.assign(grain.style, { mixBlendMode: 'overlay', pointerEvents: 'none' });

// come in una macchina vera: ISO e tempo si moltiplicano; in automatico la scena è giusta
const light = (s) => {
  const iso = s.iso || 400, part = s.time || 60;
  const stops = s.iso || s.time ? Math.log2(iso / 400 * 60 / part) : 0;
  return { filter: `brightness(${(2 ** (stops * .3) * (s.night && !s.video ? 1.35 : 1)).toFixed(2)})${s.night && !s.video ? ' saturate(1.2)' : ''}${s.lamp && s.video ? ' brightness(1.15)' : ''}`, grain: Math.max(0, Math.log2(iso / 400)) * .13, open: s.time ? 1 / part : 1 / 120 };
};
let phone, scene = 3, awake = false, held = 0, burst = 0, counting = 0;
const shown = (s) => ({ zoom: s.zoom, open: light(s).open });
function frame() {
  const { s } = phone;
  const { filter, grain: noise } = light(s);
  paint(picture, 'viewfinder', s.watch ? s.watch.at : scene, s.watch ? s.watch.view : shown(s));
  picture.style.filter = s.watch ? s.watch.filter : filter;
  grain.style.opacity = s.watch ? 0 : noise;
}
const running = loop((spent) => {
  const { s } = phone;
  if (s.watch) {
    s.watch.at += spent * s.watch.rate;
    if (s.watch.at >= s.watch.to) { s.watch = null; phone.draw(); return settle(); }
    phone.find('[data-watched]').textContent = clock((s.watch.at - s.watch.from) / s.watch.rate);
  } else scene += spent;
  if (s.recording) {
    s.seconds += spent;
    phone.find('[data-seconds]').textContent = clock(s.seconds);
  }
  frame();
});
/** La scena si muove dopo il primo tocco e finché si vede; con «riduci il movimento» solo quando si registra o si riguarda. */
function settle() {
  const { s, visible } = phone;
  if (visible && !document.hidden && (s.recording || s.watch || awake && !calm())) running.start(); else running.stop();
}
const snap = (s) => ({ src: still('viewfinder', scene, 126, 224, shown(s)), filter: light(s).filter });
const blink = () => { const flash = phone.find('.blink'); flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go'); };
function stopCounting() { clearInterval(counting); counting = 0; phone.s.count = 0; }
function shoot(k) {
  const { s } = k;
  if (counting) { stopCounting(); return k.draw(); }
  const fire = () => {
    if (s.video) k.do('record');
    else { s.photos.push(snap(s)); s.saved = null; k.draw(); blink(); k.toast(t('Foto finta: non si salva niente.', 'Pretend photo: nothing is saved.')); }
  };
  if (!s.timer || s.recording) return fire();
  s.count = 3;
  k.draw();
  counting = setInterval(() => { if (--s.count) return k.draw(); stopCounting(); k.draw(); fire(); }, 1000);
}
function release(k) {
  clearTimeout(held);
  held = 0;
  if (!burst) return false;
  clearInterval(burst);
  burst = 0;
  k.s.keep = k.s.burst.map((_, i) => i === 0);
  k.draw();
  return true;
}
function press(k) {
  const { s } = k;
  if (s.video || counting || s.timer) return;
  // tenendo premuto parte la raffica, fino a dodici scatti
  held = setTimeout(() => {
    s.burst = [];
    burst = setInterval(() => {
      if (s.burst.length >= 12) return release(k);
      s.burst.push(snap(s));
      k.find('[data-burst]').textContent = s.burst.length;
      k.find('[data-burst]').hidden = false;
    }, 130);
  }, 350);
}

export default {
  start: () => ({ video: true, zoom: 1, lamp: false, more: false, manual: false, knob: 'iso', iso: 0, time: 0, speed: 0, grid: false, level: false, timer: false, night: false, recording: false, seconds: 0, count: 0, photos: [], burst: [], keep: null, saved: null, watch: null }),
  act: {
    mode(s, value) { s.video = value === 'video'; s.saved = null; },
    zoom(s, value) { s.zoom = Number(value); },
    lamp(s) { s.lamp = !s.lamp; },
    more(s) { s.more = true; },
    close(s) { if (s.keep) { s.keep = null; s.burst = []; } s.more = false; },
    flip(s, name) { s[name] = !s[name]; if (name === 'manual') s.more = false; },
    speed(s) { s.speed = (s.speed + 1) % SPEEDS.length; },
    knob(s, value) { s.knob = value; },
    set(s, value) { s[s.knob] = Number(value); },
    record(s, value, k) {
      s.recording = !s.recording;
      if (s.recording) Object.assign(s, { seconds: 0, begin: scene, saved: null, more: false });
      else s.saved = { from: s.begin, to: Math.max(s.begin + .6, scene), rate: SPEEDS[s.speed].rate, name: SPEEDS[s.speed].name(), filter: light(s).filter, view: shown(s) };
      queueMicrotask(settle);
    },
    watch(s) { s.watch = { ...s.saved, at: s.saved.from }; queueMicrotask(settle); },
    leave(s) { s.watch = null; queueMicrotask(settle); },
    forget(s) { s.saved = null; },
    keep(s, value) { s.keep[value] = !s.keep[value]; },
    store(s, value, k) {
      const kept = s.burst.filter((_, i) => s.keep[i]);
      s.photos.push(...kept);
      s.keep = null;
      s.burst = [];
      k.toast(kept.length ? t(`${kept.length} foto tenute, per finta.`, `${kept.length} photos kept, just pretend.`) : t('Nessuna foto tenuta.', 'No photos kept.'));
    },
  },
  draw(s) {
    if (s.watch) return `<div class="cam"><span data-picture></span><div class="over">${status}<div style="display:flex;align-items:center;justify-content:space-between;padding-top:8px"><span class="pill">${s.watch.name} · <span data-watched>0:00</span></span><button type="button" class="pill"${on('leave')}>${ico('Close', 18)}${t('Chiudi', 'Close')}</button></div></div></div>`;
    const command = (act, value, icon, label, now, more = '') => `<button type="button"${on(act, value)}${more}>${ico(icon)}${label}<small>${now}</small></button>`;
    const flag = (value) => value ? t('Sì', 'On') : t('No', 'Off');
    const said = { iso: s.iso || 'Auto', time: s.time ? `1/${s.time} s` : 'Auto' };
    const card = (act, name, icon, label, now, detail, lit) => `<button type="button"${lit ? ' class="lit"' : ''}${on(act, name)}>${ico(icon)}<b>${label}</b><em>${now}</em><small>${detail}</small></button>`;
    const values = s.knob === 'iso' ? ISO : TIMES;
    const last = s.photos.at(-1);
    return `<div class="cam"><span data-picture></span>${s.grid ? '<div class="rules"></div>' : ''}${s.level ? '<div class="plumb"></div>' : ''}<div class="over">${status}
      <div class="cmds">${command('lamp', undefined, s.lamp ? 'Flash' : 'FlashOff', s.video ? t('Luce', 'Light') : 'Flash', flag(s.lamp), ` aria-pressed="${s.lamp}"`)}${command('more', undefined, 'Speed', s.video ? t('Velocità', 'Speed') : t('Modalità', 'Mode'), s.video ? SPEEDS[s.speed].name() : s.night ? t('Notte', 'Night') : t('Normale', 'Normal'), s.recording ? ' disabled' : '')}${command('flip', 'manual', 'Manual', t('Manuale', 'Manual'), s.iso || s.time ? t('Sì', 'On') : 'Auto', ` aria-pressed="${s.manual}"`)}${command('more', undefined, 'More', t('Altro', 'More'), '&nbsp;', s.recording ? ' disabled' : '')}</div>
      ${s.recording ? `<div class="center"><span class="pill"><i class="dot"></i><span data-seconds>${clock(s.seconds)}</span></span></div>` : ''}<div class="mid"></div>
      ${s.saved ? `<div class="saved"><span><b>${t('Ripresa finta', 'Pretend recording')}</b><br>${s.saved.name}</span><button type="button" class="btn"${on('watch')}>${ico('Play')}${t('Guarda', 'Watch')}</button>${button('forget', 'Close', t('Togli', 'Dismiss'))}</div>` : ''}
      ${s.manual ? `<div class="knobs"><div style="display:flex;align-items:center;gap:6px">${[['iso', 'ISO'], ['time', t('Tempo', 'Time')]].map(([id, label]) => `<button type="button" class="pill" aria-pressed="${s.knob === id}"${on('knob', id)}>${label}: ${said[id]}</button>`).join('')}<span style="flex:1"></span>${button('flip', 'Close', t('Chiudi i comandi manuali', 'Close manual controls'), 'manual')}</div>
        <p>${s.knob === 'iso' ? t('Più alto schiarisce, ma aggiunge grana', 'Higher is brighter, but adds grain') : t('Più breve ferma le pale; più lungo prende più luce', 'Shorter freezes the sails; longer takes in more light')}</p><div class="side" data-scroll="values-${s.knob}">${values.map((value) => `<button type="button" class="pill" aria-pressed="${s[s.knob] === value}"${on('set', value)}>${!value ? 'Auto' : s.knob === 'iso' ? value : `1/${value}`}</button>`).join('')}</div></div>` : ''}
      <div class="center" role="group" aria-label="Zoom">${[.6, 1, 2, 5].map((value) => `<button type="button" class="pill" aria-pressed="${s.zoom === value}"${on('zoom', value)}>${String(value).replace('.', t(',', '.'))}×</button>`).join('')}</div>
      <div class="fire">${last && !s.video ? `<div class="last" role="img" aria-label="${t('Ultima foto', 'Last photo')}" style="background-image:url(${last.src});filter:${last.filter}"></div>` : '<span></span>'}
        <button type="button" class="shutter${s.video ? ' video' : ''}${s.recording ? ' going' : ''}" id="camera-shutter" aria-label="${s.video ? s.recording ? t('Ferma la ripresa', 'Stop recording') : t('Registra', 'Record') : t('Scatta. Tieni premuto per una raffica', 'Take a photo. Hold for a burst')}"><i></i></button><span class="pill" data-burst hidden></span></div>
      <div class="center">${[['photo', t('Foto', 'Photo')], ['video', 'Video']].map(([id, label]) => `<button type="button" class="pill" aria-pressed="${s.video === (id === 'video')}"${on('mode', id)}${s.recording ? ' disabled' : ''}>${label}</button>`).join('')}</div></div>
      ${s.count ? `<div class="count" role="status">${s.count}</div>` : ''}<div class="blink"></div></div>`
      + (s.more ? sheet(t('Altro', 'More'), `<div class="grid">${s.video ? card('speed', undefined, 'Speed', t('Velocità', 'Speed'), SPEEDS[s.speed].name(), t('Rallenta o accelera il video. Senza audio', 'Slows the video down or speeds it up. No sound'), s.speed) : card('flip', 'night', 'Night', t('Modalità', 'Mode'), s.night ? t('Notte', 'Night') : t('Normale', 'Normal'), t('Più scatti insieme quando c’è poca luce', 'Several shots together when the light is low'), s.night)}
        ${card('flip', 'manual', 'Manual', t('Manuale', 'Manual'), s.iso || s.time ? t('Sì', 'On') : 'Auto', t('Decidi tu la luce', 'You choose the light'), s.manual)}${card('flip', 'timer', 'Clock', 'Timer', s.timer ? '3 s' : t('No', 'Off'), t('Conta prima di cominciare', 'Counts down before it starts'), s.timer)}${card('flip', 'grid', 'Rules', t('Griglia', 'Grid'), flag(s.grid), t('Linee per inquadrare meglio', 'Lines that help you compose'), s.grid)}${card('flip', 'level', 'Level', t('Livella', 'Level'), flag(s.level), t('Verde quando il telefono è dritto', 'Green when the phone is straight'), s.level)}</div>`) : '')
      + (s.keep ? sheet(t('Tocca le foto da tenere', 'Tap the photos to keep'), `<div class="burst">${s.burst.map((photo, i) => `<button type="button" aria-pressed="${s.keep[i]}" aria-label="${t('Foto', 'Photo')} ${i + 1} ${t('di', 'of')} ${s.burst.length}"${on('keep', i)}><i style="position:absolute;inset:0;background:url(${photo.src}) 50%/cover;filter:${photo.filter}"></i><i class="box"${s.keep[i] ? ' style="border-color:var(--primary);background:var(--primary);color:var(--onPrimary)"' : ''}>${s.keep[i] ? ico('Check') : ''}</i></button>`).join('')}</div><button type="button" class="btn" style="width:100%"${on('store')}>${t(`Tieni ${s.keep.filter(Boolean).length}`, `Keep ${s.keep.filter(Boolean).length}`)}</button>`) : '');
  },
  after(k) {
    if (phone !== k) {
      phone = k;
      const wake = () => { if (!awake) { awake = true; settle(); } };
      for (const name of ['pointerenter', 'pointerdown', 'focusin']) k.host.addEventListener(name, wake);
    }
    k.find('[data-picture]').replaceWith(picture, grain);
    frame();
    const shutter = k.find('.shutter');
    if (!shutter) return;
    let done = false;
    shutter.addEventListener('pointerdown', (event) => { if (!event.button) { done = false; shutter.setPointerCapture(event.pointerId); press(k); } });
    for (const name of ['pointerup', 'pointercancel']) shutter.addEventListener(name, () => { done = release(k); });
    shutter.addEventListener('contextmenu', (event) => event.preventDefault());
    shutter.addEventListener('keydown', (event) => { if (event.key === ' ' && !event.repeat) { done = false; press(k); } if (event.key === ' ' && event.repeat) event.preventDefault(); });
    shutter.addEventListener('keyup', (event) => { if (event.key === ' ') { done = release(k); if (done) event.preventDefault(); } });
    shutter.addEventListener('blur', () => { if (burst || held) release(k); });
    shutter.addEventListener('click', () => { if (!done) shoot(k); done = false; });
  },
  seen(k, visible) {
    if (phone !== k) return;
    if (!visible) {
      if (counting) { stopCounting(); k.draw(); }
      if (k.s.recording) k.do('record');
    }
    settle();
  },
};
