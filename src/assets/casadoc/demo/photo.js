// «Guarda le foto»: si scorre di lato, si ingrandisce e ci si sposta dentro.
import { button, calm, clamp, drag, image, status, t, top } from './kit.js';

const PHOTOS = [['lighthouse', 'Faro al tramonto', 'Lighthouse at sunset'], ['mountains', 'Monti al mattino', 'Morning mountains'], ['lake', 'Lago rosa', 'Pink lake'], ['aurora', 'Notte verde', 'Green night'], ['dunes', 'Dune', 'Dunes'], ['meadow', 'Prato in fiore', 'Meadow in bloom']];
const place = (k, dx = 0, smooth = false) => {
  const { s } = k, track = k.find('.frame div'), shown = track.children[s.at];
  track.style.transition = smooth && !calm() ? 'transform .25s' : 'none';
  track.style.transform = `translateX(${dx - s.at * 360}px)`;
  shown.style.transform = `translate(${s.x}px,${s.y}px) scale(${s.zoom}) rotate(${s.turn}deg)`;
};
const inside = (s) => { const room = 180 * (s.zoom - 1); s.x = clamp(s.x, -room, room); s.y = clamp(s.y, -room * 1.3, room * 1.3); };
const flat = (s) => Object.assign(s, { zoom: 1, x: 0, y: 0, turn: 0 });

export default {
  start: () => ({ at: 0, zoom: 1, x: 0, y: 0, turn: 0 }),
  act: {
    step(s, value) { s.at = clamp(s.at + Number(value), 0, PHOTOS.length - 1); flat(s); },
    zoom(s, value) { s.zoom = clamp(s.zoom * Number(value), 1, 5); inside(s); },
    turn(s) { s.turn += 90; },
  },
  draw(s) {
    const [, it, en] = PHOTOS[s.at];
    return `<div class="full">${status}${top(t(it, en), { back: false, end: `<span class="mute" style="padding-right:14px;color:#ddd">${s.at + 1} ${t('di', 'of')} ${PHOTOS.length}</span>` })}
      <div class="frame${s.zoom > 1 ? ' zoomed' : ''}"><div>${PHOTOS.map(([name, a, b], i) => `<img src="${image(name)}" alt="${i === s.at ? t(a, b) : ''}"${i === s.at ? '' : ' aria-hidden="true"'} draggable="false">`).join('')}</div></div>
      <div class="bottom">${button('step', 'Left', t('Foto prima', 'Previous photo'), -1, s.at ? '' : ' disabled')}${button('zoom', 'Minus', t('Rimpicciolisci', 'Zoom out'), .5, s.zoom > 1 ? '' : ' disabled')}<span aria-live="polite">${Math.round(s.zoom * 100)}%</span>${button('zoom', 'Add', t('Ingrandisci', 'Zoom in'), 2, s.zoom < 5 ? '' : ' disabled')}${button('turn', 'Rotate', t('Ruota', 'Rotate'))}${button('step', 'Right', t('Foto dopo', 'Next photo'), 1, s.at < PHOTOS.length - 1 ? '' : ' disabled')}</div></div>`;
  },
  after(k) {
    const { s } = k, frame = k.find('.frame');
    place(k);
    let from, last = 0;
    const fingers = new Map();
    let pinch = null;
    const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    frame.addEventListener('pointerdown', (e) => { fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) pinch = { gap: gap(), zoom: s.zoom }; });
    frame.addEventListener('pointermove', (e) => {
      if (!fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch && fingers.size === 2) { s.zoom = clamp(pinch.zoom * gap() / pinch.gap, 1, 5); inside(s); place(k); }
    });
    for (const name of ['pointerup', 'pointercancel']) frame.addEventListener(name, (e) => { fingers.delete(e.pointerId); if (pinch && !fingers.size) { pinch = null; k.draw(); } });
    drag(frame, {
      start: () => { from = [s.x, s.y]; },
      move: ({ dx, dy }) => {
        if (pinch) return;
        if (s.zoom > 1) { [s.x, s.y] = [from[0] + dx, from[1] + dy]; inside(s); place(k); }
        else place(k, s.at === 0 && dx > 0 || s.at === PHOTOS.length - 1 && dx < 0 ? dx / 4 : dx);
      },
      end: ({ dx, dy, x, y, event }, cancelled) => {
        if (pinch) return;
        if (!cancelled && Math.hypot(dx, dy) < 6) {
          // due tocchi vicini ingrandiscono dove si tocca, o tornano alla misura intera
          if (event.timeStamp - last < 350) {
            if (s.zoom > 1) flat(s); else { s.zoom = 2.5; s.x = (180 - x) * 1.5; s.y = (frame.clientHeight / 2 - y) * 1.5; inside(s); }
            last = 0;
            return k.draw();
          }
          last = event.timeStamp;
          return;
        }
        if (s.zoom > 1) return;
        const way = !cancelled && Math.abs(dx) > 50 ? -Math.sign(dx) : 0;
        const next = clamp(s.at + way, 0, PHOTOS.length - 1);
        if (next === s.at) return place(k, 0, true);
        k.find('.frame div').children[s.at].style.transform = '';
        s.at = next;
        flat(s);
        k.draw();
        place(k, way * 360 + dx);
        requestAnimationFrame(() => requestAnimationFrame(() => place(k, 0, true)));
      },
    });
  },
};
