// Le scene finte dell'editor video e della fotocamera, disegnate a mano sul canvas. L'altezza è 100, lo zero delle x sta al centro.
const TAU = Math.PI * 2;
const sky = (c, colors, end = 100) => {
  const g = c.createLinearGradient(0, 0, 0, end);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  c.fillStyle = g;
  c.fillRect(-400, -200, 800, 500);
};
const shape = (c, color, points) => {
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.fill();
};
const disc = (c, color, x, y, rx, ry = rx) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
const hills = (c, color, base, high, step, shift = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-400, 300);
  for (let x = -400; x <= 400; x += 4) c.lineTo(x, base - high * (.5 + .5 * Math.sin(x / step + shift)) - high * .3 * Math.sin(x / step * 2.3 + shift * 2));
  c.lineTo(400, 300);
  c.fill();
};
const cloud = (c, x, y, size, color) => { disc(c, color, x, y, size * 1.7, size * .5); disc(c, color, x - size * .4, y - size * .4, size * .7); disc(c, color, x + size * .5, y - size * .25, size * .55); };
const ripples = (c, color, time, from, to) => {
  c.strokeStyle = color;
  c.lineWidth = .7;
  for (let i = 0; i < 26; i++) {
    const y = from + (to - from) * (i / 26) ** 1.4;
    const x = ((i * 53 + time * (3 + i % 4)) % 200) - 100;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5 + i % 5 * 2, y); c.stroke();
  }
};
const lighthouse = (c, x, y, h, time) => {
  const w = h * .15, turn = Math.sin(time * 1.1);
  // il fascio gira: si allarga e si stringe
  c.save();
  c.globalAlpha = .22 + .12 * Math.abs(turn);
  for (const side of [-1, 1]) shape(c, '#ffe9b0', [[x, y - h * .9], [x + side * 90 * turn, y - h * .9 - 14], [x + side * 90 * turn, y - h * .9 + 8]]);
  c.restore();
  for (let i = 0; i < 5; i++) {
    const a = i / 5, b = (i + 1) / 5, r = (v) => w * (1 - .35 * v);
    shape(c, i % 2 ? '#c8472f' : '#f3e7d8', [[x - r(a), y - h * .8 * a], [x + r(a), y - h * .8 * a], [x + r(b), y - h * .8 * b], [x - r(b), y - h * .8 * b]]);
  }
  c.fillStyle = '#2a2338'; c.fillRect(x - w * .85, y - h * .82, w * 1.7, h * .03);
  c.fillStyle = '#ffe28a'; c.fillRect(x - w * .5, y - h * .93, w, h * .11);
  c.fillStyle = '#c8472f'; c.beginPath(); c.arc(x, y - h * .93, w * .62, Math.PI, 0); c.fill();
};
const boat = (c, x, y, size, time) => {
  c.save();
  c.translate(x, y + Math.sin(time * 1.6) * size * .06);
  c.rotate(Math.sin(time * 1.3) * .07);
  shape(c, '#fff7ea', [[0, -size], [0, -size * .15], [size * .62, -size * .15]]);
  shape(c, '#e2603c', [[-size * .06, -size * .85], [-size * .06, -size * .15], [-size * .45, -size * .15]]);
  shape(c, '#5b3326', [[-size * .6, -size * .1], [size * .65, -size * .1], [size * .42, size * .16], [-size * .4, size * .16]]);
  c.restore();
};
/** Le pale girano: con [open] secondi di posa lasciano la scia. */
const mill = (c, x, y, h, time, speed, open = 0) => {
  shape(c, '#f1e4d2', [[x - h * .13, y], [x + h * .13, y], [x + h * .08, y - h * .72], [x - h * .08, y - h * .72]]);
  shape(c, '#c6b29d', [[x + h * .03, y], [x + h * .13, y], [x + h * .08, y - h * .72], [x + h * .03, y - h * .72]]);
  shape(c, '#a8442d', [[x - h * .1, y - h * .7], [x + h * .1, y - h * .7], [x, y - h * .88]]);
  c.fillStyle = '#4b3a3a'; c.fillRect(x - h * .035, y - h * .14, h * .07, h * .14); c.fillRect(x - h * .02, y - h * .45, h * .04, h * .07);
  const swept = open * speed, copies = Math.max(1, Math.min(16, Math.ceil(swept / .05)));
  c.save();
  c.translate(x, y - h * .7);
  c.globalAlpha = copies > 1 ? Math.max(.09, 1.5 / copies) : 1;
  for (let copy = 0; copy < copies; copy++) for (let i = 0; i < 4; i++) {
    c.save();
    c.rotate(time * speed - swept * copy / copies + i * TAU / 4);
    c.fillStyle = '#5a4038'; c.fillRect(-h * .009, 0, h * .018, h * .56);
    c.fillStyle = '#fffaf0'; c.fillRect(h * .009, h * .1, h * .1, h * .44);
    c.fillStyle = '#d9c7b2'; for (let n = 0; n < 4; n++) c.fillRect(h * .009, h * (.19 + n * .1), h * .1, h * .008);
    c.restore();
  }
  c.restore();
  disc(c, '#5a4038', x, y - h * .7, h * .028);
};

const SCENES = {
  coast(c, time) {
    sky(c, ['#2b2a5c', '#8a3f7d', '#f0785a', '#ffd08a'], 62);
    disc(c, '#fff0b8', -24, 56 + time * .3, 8);
    c.fillStyle = '#5d4a78'; c.fillRect(-400, 62, 800, 200);
    c.globalAlpha = .5; c.fillStyle = '#ffcf86'; for (let i = 0; i < 9; i++) c.fillRect(-24 - 6 - i + Math.sin(time * 2 + i) * 2, 64 + i * 4, 12 + i * 2, 1.2); c.globalAlpha = 1;
    ripples(c, '#ffffff38', time, 64, 100);
    boat(c, -66 + time * 5, 74, 13, time);
    hills(c, '#2a1f3a', 118, 4, 60);
    shape(c, '#241a33', [[10, 200], [16, 92], [26, 80], [58, 77], [200, 84], [200, 200]]);
    lighthouse(c, 42, 79, 58, time);
  },
  hills(c, time) {
    sky(c, ['#5fb4e5', '#bfe4f3', '#f6f3df'], 70);
    disc(c, '#fff6cf', 48, 20, 8);
    cloud(c, -60 + time * 3, 20, 9, '#ffffffd9'); cloud(c, 20 + time * 2, 33, 6, '#ffffffb8');
    hills(c, '#8db7a4', 62, 14, 34, 1); hills(c, '#5e9a72', 76, 13, 26, 3);
    mill(c, 24, 76, 48, time, 1.4);
    hills(c, '#3f7b52', 92, 8, 40, 5);
    // una bici attraversa il prato
    const x = -80 + time * 13, y = 88;
    c.lineWidth = 1; c.strokeStyle = '#1d2f2b';
    for (const wheel of [-5, 5]) { c.beginPath(); c.arc(x + wheel, y, 3.6, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(x + wheel - 3.6 * Math.cos(time * 5), y - 3.6 * Math.sin(time * 5)); c.lineTo(x + wheel + 3.6 * Math.cos(time * 5), y + 3.6 * Math.sin(time * 5)); c.stroke(); }
    c.strokeStyle = '#e2603c'; c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x - 2, y - 6); c.lineTo(x + 4, y - 6); c.lineTo(x + 5, y); c.moveTo(x - 2, y - 6); c.lineTo(x, y); c.lineTo(x + 4, y - 6); c.stroke();
    c.lineWidth = 2.4; c.strokeStyle = '#27465e'; c.beginPath(); c.moveTo(x - 2, y - 8); c.lineTo(x + 1, y - 15); c.stroke(); disc(c, '#f0b849', x + 1.6, y - 18, 2.4);
  },
  night(c, time) {
    sky(c, ['#07122b', '#0f2c47', '#1c5560'], 80);
    c.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { c.globalAlpha = .35 + .5 * Math.abs(Math.sin(time + i)); c.fillRect((i * 61.8) % 200 - 100, (i * i * 7.3) % 58, .8, .8); }
    c.globalAlpha = .13;
    for (let band = 0; band < 16; band++) { c.strokeStyle = band % 3 ? '#5ff0a8' : '#7ad7ff'; c.lineWidth = 7; c.beginPath(); for (let x = -120; x <= 120; x += 6) { const y = 30 + band * .9 + Math.sin(x / 22 + time * .7 + band * .16) * 10; x === -120 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
    c.globalAlpha = 1;
    hills(c, '#0b2030', 82, 16, 22, 2); hills(c, '#050f18', 98, 9, 17, 4);
    shape(c, '#e8a34a', [[-18, 95], [-2, 95], [-10, 82]]); shape(c, '#ffd98a', [[-13, 95], [-7, 95], [-10, 86]]);
  },
  sail(c, time) {
    sky(c, ['#7fcdf0', '#d9f1f7'], 56);
    cloud(c, -40 + time * 2, 22, 11, '#ffffffd0');
    c.fillStyle = '#1f7f9c'; c.fillRect(-400, 58, 800, 200);
    ripples(c, '#ffffff66', time * 2, 60, 100);
    boat(c, Math.sin(time * .4) * 14, 74, 54, time);
    c.fillStyle = '#18657f'; c.fillRect(-400, 86 + Math.sin(time * 2) * 1.5, 800, 60);
  },
  /** La scena della fotocamera: pale veloci, onde e un aquilone, perché rallentatore e posa si vedano. */
  viewfinder(c, time, open) {
    sky(c, ['#33507f', '#8c6c9b', '#f39a72', '#ffdca0'], 64);
    disc(c, '#fff3c4', -15, 55, 5);
    cloud(c, 14 + Math.sin(time * .1) * 6, 20, 6, '#ffffff4d'); cloud(c, -20, 32, 4, '#ffffff40');
    c.fillStyle = '#47618a'; c.fillRect(-400, 62, 800, 200);
    ripples(c, '#ffe2b080', time * 2, 63, 78);
    boat(c, -17, 68, 6, time);
    hills(c, '#3a5147', 80, 5, 30, 4);
    mill(c, 6, 78, 42, time, 5.5, open);
    hills(c, '#26392f', 90, 5, 22, 1);
    c.lineWidth = .8; for (let i = 0; i < 46; i++) { const x = i * 5 - 115; c.strokeStyle = i % 3 ? '#3f6047' : '#5b7f56'; c.beginPath(); c.moveTo(x, 104); c.quadraticCurveTo(x, 94, x + 3 + Math.sin(time * 2 + i) * 2, 88 + i * 7 % 6); c.stroke(); }
    const kx = -13 + Math.sin(time * 1.3) * 4, ky = 27 + Math.cos(time * 1.9) * 3;
    c.strokeStyle = '#fff9'; c.lineWidth = .25; c.beginPath(); c.moveTo(kx, ky); c.quadraticCurveTo(-14, 60, -7, 84); c.stroke();
    shape(c, '#e2603c', [[kx, ky - 5], [kx + 3.6, ky], [kx, ky + 6]]); shape(c, '#f0b849', [[kx, ky - 5], [kx - 3.6, ky], [kx, ky + 6]]);
  },
};

/** Disegna la scena [name] al secondo [time], riempiendo il canvas. */
export function paint(canvas, name, time, { zoom = 1, open = 0 } = {}) {
  const c = canvas.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  const scale = canvas.height / 100 * zoom;
  c.translate(canvas.width / 2, canvas.height / 2);
  c.scale(scale, scale);
  c.translate(0, -50);
  c.globalAlpha = 1;
  SCENES[name](c, time, open);
}
export function canvas(width, height) { return Object.assign(document.createElement('canvas'), { width, height }); }
export function still(name, time, width, height, options) {
  const picture = canvas(width, height);
  paint(picture, name, time, options);
  return picture.toDataURL('image/webp', .8);
}
