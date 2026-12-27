// «Gira i modelli 3D»: un faro costruito qui con WebGL, senza librerie. Si disegna solo quando cambia qualcosa.
import { button, calm, clamp, ico, number, on, status, t, top } from './kit.js';

/* ---------- Il faro: triangoli piatti, in millimetri, con la y verso l'alto ---------- */
const triangles = [];
const quad = (a, b, c, d, color) => triangles.push([a, b, c, color], [a, c, d, color]);
const SIDES = 32, TAU = Math.PI * 2;
const spot = (r, y, i, n = SIDES) => [r * Math.sin(i / n * TAU), y, r * Math.cos(i / n * TAU)];
/** Un solido di rotazione: [profile] sono i punti [raggio, altezza], dal basso in alto per la faccia esterna. */
function turned(profile, color, n = SIDES) {
  for (let i = 0; i < n; i++) for (let p = 0; p + 1 < profile.length; p++) {
    const [r, y] = profile[p], [r2, y2] = profile[p + 1];
    const a = spot(r, y, i, n), b = spot(r, y, i + 1, n), c = spot(r2, y2, i + 1, n), d = spot(r2, y2, i, n);
    if (r > 0) triangles.push([a, b, c, color]);
    if (r2 > 0) triangles.push([a, c, d, color]);
  }
}
function block(x, y, z, w, h, d, turn, color) {
  const corner = (sx, sy, sz) => { const px = x + sx * w / 2, pz = z + sz * d / 2; return [px * Math.cos(turn) + pz * Math.sin(turn), y + sy * h / 2, pz * Math.cos(turn) - px * Math.sin(turn)]; };
  for (const [a, b, c, e] of [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]])
    quad(corner(...a), corner(...b), corner(...c), corner(...e), color);
}
const WHITE = [.9, .87, .82], RED = [.79, .29, .19], GREY = [.45, .5, .55], STONE = [.6, .58, .6], DARK = [.17, .2, .25], LIGHT = [1, .8, .36];
{
  const n = 26, rough = (i, ring) => 1 + .13 * Math.sin(i * 2.4 + ring * 1.7) + .08 * Math.sin(i * 5.1 + ring);
  const rings = [[48, 0], [45, 9], [33, 19], [21, 26]].map(([r, y], ring) => Array.from({ length: n + 1 }, (_, i) => spot(r * (ring === 3 ? 1 : rough(i % n, ring)), y + (ring % 3 ? 2.5 * Math.sin(i % n * 3.3 + ring) : 0), i, n)));
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < n; i++) quad(rings[ring][i], rings[ring][i + 1], rings[ring + 1][i + 1], rings[ring + 1][i], STONE);
  for (let i = 0; i < n; i++) triangles.push([[0, 26, 0], rings[3][i], rings[3][i + 1], STONE], [[0, 0, 0], rings[0][i + 1], rings[0][i], STONE]);
  const radius = (y) => 17 - (y - 26) / 92 * 5.5;
  for (let band = 0; band < 5; band++) {
    const a = 26 + band * 18.4, b = a + 18.4;
    // la parete è vuota dentro: tagliandola si vede lo spessore
    turned([[radius(a), a], [radius(b), b], [radius(b) - 3, b], [radius(a) - 3, a], [radius(a), a]], band % 2 ? RED : WHITE);
    block(0, a + 9, radius(a + 9) - .2, 3.6, 6.5, 1.6, band * 1.1 - .3, DARK);
  }
  turned([[0, 118], [17, 118], [17, 121], [0, 121]], GREY);
  for (let i = 0; i < 16; i++) { const angle = i / 16 * TAU; block(0, 125, 16, .8, 8, .8, angle, DARK); }
  for (const y of [125, 129]) turned([[15.5, y - .4], [16.5, y - .4], [16.5, y + .4], [15.5, y + .4], [15.5, y - .4]], DARK);
  turned([[0, 121], [8, 121], [8, 136], [0, 136]], LIGHT, 12);
  for (let i = 0; i < 6; i++) block(0, 128.5, 8, 1, 15, 1, i / 6 * TAU, DARK);
  turned([[0, 136], [11, 136], [10.4, 140], [8.3, 143.6], [4.9, 146], [1.8, 146.8], [1.3, 158], [0, 158]], RED);
}
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const solid = [], wires = [], creases = [], seen = new Map(), low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9];
for (const [a, b, c, color] of triangles) {
  const n = cross(minus(b, a), minus(c, a)), length = Math.hypot(...n);
  if (length < 1e-6) continue;
  const normal = n.map((v) => v / length);
  for (const p of [a, b, c]) { solid.push(...p, ...normal, ...color); for (let i = 0; i < 3; i++) { low[i] = Math.min(low[i], p[i]); high[i] = Math.max(high[i], p[i]); } }
  for (const [p, q] of [[a, b], [b, c], [c, a]]) {
    const key = [p, q].map((v) => v.map((x) => x.toFixed(2)).join()).sort().join('|');
    const other = seen.get(key);
    if (!other) { seen.set(key, { p, q, normal }); wires.push(p, q); }
    // uno spigolo è dove due facce si piegano di almeno 30 gradi
    else if (normal[0] * other.normal[0] + normal[1] * other.normal[1] + normal[2] * other.normal[2] < .86) creases.push(p, q);
  }
}
const floor = [];
for (let i = -6; i <= 6; i++) floor.push([i * 15, 0, -90], [i * 15, 0, 90], [-90, 0, i * 15], [90, 0, i * 15]);
const lines = (points) => points.flatMap((p) => [...p, 0, 0, 0, 1, 1, 1]);

/* ---------- Il disegno ---------- */
const VERTEX = 'attribute vec3 p,n,c;uniform mat4 m;uniform mat3 r;varying vec3 vn,vc;varying float z;void main(){gl_Position=m*vec4(p,1.);vn=r*n;vc=c;z=p.z;}';
const PIXEL = 'precision mediump float;varying vec3 vn,vc;varying float z;uniform vec4 flat_;uniform float cut;void main(){if(z>cut)discard;if(flat_.a>0.){gl_FragColor=flat_;return;}'
  + 'if(!gl_FrontFacing){gl_FragColor=vec4(.95,.62,.3,1.);return;}vec3 n=normalize(vn);float d=.42+.5*max(dot(n,normalize(vec3(-.45,.7,.75))),0.)+.18*max(dot(n,normalize(vec3(.9,.1,.3))),0.);gl_FragColor=vec4(vc*d,1.);}';
let gl, place, parts;
const picture = Object.assign(document.createElement('canvas'), { id: 'model-view', tabIndex: 0 });
picture.setAttribute('role', 'img');
function prepare() {
  gl = picture.getContext('webgl', { antialias: true });
  if (!gl) return false;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, PIXEL]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
  gl.useProgram(program);
  place = Object.fromEntries(['m', 'r', 'flat_', 'cut'].map((name) => [name, gl.getUniformLocation(program, name)]));
  const load = (data) => { const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return { buffer, count: data.length / 9 }; };
  parts = { solid: load(solid), wires: load(lines(wires)), creases: load(lines(creases)), floor: load(lines(floor)) };
  ['p', 'n', 'c'].forEach((name) => gl.enableVertexAttribArray(gl.getAttribLocation(program, name)));
  parts.use = ({ buffer }) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); ['p', 'n', 'c'].forEach((name, i) => { const at = gl.getAttribLocation(program, name); if (at >= 0) gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 36, i * 12); }); };
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.POLYGON_OFFSET_FILL);
  gl.polygonOffset(1, 1);
  return true;
}
function render(s) {
  if (!gl) return;
  const width = picture.clientWidth, height = picture.clientHeight;
  if (!width) return;
  const sharp = Math.min(2, devicePixelRatio || 1);
  if (picture.width !== Math.round(width * sharp) || picture.height !== Math.round(height * sharp)) { picture.width = Math.round(width * sharp); picture.height = Math.round(height * sharp); }
  gl.viewport(0, 0, picture.width, picture.height);
  gl.clearColor(.137, .137, .149, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), cp = Math.cos(s.pitch), sp = Math.sin(s.pitch);
  // righe della rotazione: prima attorno alla verticale, poi l'inclinazione
  const rows = [[cy, 0, sy], [sp * sy, cp, -sp * cy], [-cp * sy, sp, cp * cy]];
  const far = 330 / s.zoom, f = 2.3, aspect = width / height, near = 10, deep = 3000, middle = 74;
  const view = rows.map((row, i) => [...row, -row[1] * middle - (i === 2 ? far : 0)]);
  const m = [view[0].map((v) => v * f / aspect), view[1].map((v) => v * f), view[2].map((v, i) => v * (deep + near) / (near - deep) + (i === 3 ? 2 * deep * near / (near - deep) : 0)), view[2].map((v) => -v)];
  gl.uniformMatrix4fv(place.m, false, [0, 1, 2, 3].flatMap((column) => m.map((row) => row[column])));
  gl.uniformMatrix3fv(place.r, false, [0, 1, 2].flatMap((column) => rows.map((row) => row[column])));
  const show = (part, mode, color, cut = s.cut ? s.depth : 999) => { parts.use(part); gl.uniform4fv(place.flat_, color); gl.uniform1f(place.cut, cut); gl.drawArrays(mode, 0, part.count); };
  if (s.floor) show(parts.floor, gl.LINES, [.36, .38, .42, 1], 999);
  if (s.wires) show(parts.wires, gl.LINES, [.31, .78, .91, 1]);
  else show(parts.solid, gl.TRIANGLES, [0, 0, 0, 0]);
  if (s.edges) show(parts.creases, gl.LINES, s.wires ? [1, 1, 1, 1] : [.05, .07, .1, 1]);
}

const VIEWS = { three: [-.6, .32], top: [0, Math.PI / 2], front: [0, 0], side: [-Math.PI / 2, 0] };
let phone, asked = 0, moving = 0;
const ask = () => { cancelAnimationFrame(asked); asked = requestAnimationFrame(() => render(phone.s)); };
const free = (s) => {
  if (s.view) { s.view = ''; for (const key of phone.body.querySelectorAll('[data-a="view"]')) key.setAttribute('aria-pressed', 'false'); }
  s.pitch = clamp(s.pitch, -.3, Math.PI / 2);
  s.zoom = clamp(s.zoom, .6, 5);
  ask();
};
{
  // un dito o il mouse girano, due dita ingrandiscono
  const fingers = new Map();
  let gap = 0;
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  picture.addEventListener('pointerdown', (e) => { picture.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) gap = spread(); cancelAnimationFrame(moving); });
  picture.addEventListener('pointermove', (e) => {
    const old = fingers.get(e.pointerId), { s } = phone ?? {};
    if (!old) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) { const now = spread(); s.zoom *= now / gap; gap = now; }
    else { s.yaw += (e.clientX - old[0]) * .011; s.pitch += (e.clientY - old[1]) * .011; }
    free(s);
  });
  for (const name of ['pointerup', 'pointercancel']) picture.addEventListener(name, (e) => fingers.delete(e.pointerId));
  // la rotella da sola scorre la pagina; con Ctrl, o stringendo sul touchpad, ingrandisce
  picture.addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); phone.s.zoom *= Math.exp(-e.deltaY * .01); free(phone.s); } }, { passive: false });
  picture.addEventListener('keydown', (e) => {
    const { s } = phone, move = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15] }[e.key];
    if (move) { s.yaw += move[0]; s.pitch += move[1]; } else if (e.key === '+') s.zoom *= 1.25; else if (e.key === '-') s.zoom /= 1.25; else return;
    e.preventDefault();
    free(s);
  });
  picture.addEventListener('webglcontextlost', (e) => e.preventDefault());
  picture.addEventListener('webglcontextrestored', () => { if (prepare()) ask(); });
}
if (!prepare()) throw Error('WebGL non disponibile');

export default {
  start: () => ({ yaw: -.6, pitch: .32, zoom: 1, view: 'three', wires: false, edges: false, floor: true, cut: false, depth: 0 }),
  act: {
    view(s, name) {
      s.view = name;
      cancelAnimationFrame(moving);
      const from = [s.yaw, s.pitch, s.zoom], to = [...VIEWS[name], 1];
      // la strada più corta fra due angoli
      from[0] -= Math.round((from[0] - to[0]) / TAU) * TAU;
      const begin = performance.now();
      const step = (now) => {
        const part = calm() ? 1 : Math.min(1, (now - begin) / 350), ease = 1 - (1 - part) ** 3;
        [s.yaw, s.pitch, s.zoom] = from.map((v, i) => v + (to[i] - v) * ease);
        render(s);
        if (part < 1) moving = requestAnimationFrame(step);
      };
      moving = requestAnimationFrame(step);
    },
    flip(s, name) { s[name] = !s[name]; if (name === 'cut' && s.cut) s.depth = 0; },
    zoom(s, value) { s.zoom *= Number(value); free(s); return false; },
    depth(s, value) { s.depth = Number(value); ask(); },
  },
  draw(s) {
    const tool = (act, name, icon, label) => `<button type="button"${on(act, name)} aria-pressed="${act === 'view' ? s.view === name : s[name]}">${ico(icon)}${label}</button>`;
    return status + top(t('Faro', 'Lighthouse'), { back: false }) + `<div class="solid"><span data-place></span><div class="info"><b>${[0, 2, 1].map((i) => number(high[i] - low[i])).join(' × ')} mm</b><span class="mute">${t('Triangoli', 'Triangles')} ${solid.length / 27}</span></div>
      <div class="near">${button('zoom', 'Add', t('Ingrandisci', 'Zoom in'), 1.3)}${button('zoom', 'Minus', t('Rimpicciolisci', 'Zoom out'), 1 / 1.3)}</div></div>`
      + (s.cut ? `<label class="cut">${t('Profondità', 'Depth')}<input type="range" data-in="depth" min="-46" max="46" value="${s.depth}"></label>` : '')
      + `<div class="tools">${tool('view', 'three', 'Cube', t('Tre quarti', 'Angled'))}${tool('view', 'top', 'Top', t('Sopra', 'Top'))}${tool('view', 'front', 'Front', t('Fronte', 'Front'))}${tool('view', 'side', 'Side', t('Lato', 'Side'))}</div>
      <div class="tools">${tool('flip', 'wires', 'Fill', t('Fili', 'Wireframe'))}${tool('flip', 'edges', 'Cube', t('Spigoli', 'Edges'))}${tool('flip', 'floor', 'Floor', t('Piano', 'Floor'))}${tool('flip', 'cut', 'Slice', t('Taglio', 'Cut'))}</div>`;
  },
  after(k) {
    phone = k;
    picture.setAttribute('aria-label', t('Un faro in 3D. Frecce per girarlo, più e meno per ingrandirlo.', 'A 3D lighthouse. Arrow keys turn it, plus and minus zoom.'));
    k.find('[data-place]').replaceWith(picture);
    render(k.s);
    ask();
  },
  seen(k, visible) { if (visible) ask(); },
};
