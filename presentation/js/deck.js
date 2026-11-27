(() => {
  'use strict';

  const D = JSON.parse(document.getElementById('deck-data').textContent);
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const root = document.documentElement;
  const params = new URLSearchParams(location.search);
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const forcedStill = params.get('motion') === 'off';
  const still = () => forcedStill || motionQuery.matches;
  if (forcedStill) root.classList.add('still');

  const TYPE_COLORS = { active: '#b6f36b', archived: '#7f86a3', fork: '#ff8fb1' };
  const TYPE_LABELS = { active: 'originale attivo', archived: 'originale archiviato', fork: 'fork' };
  const AGENT_LABELS = { browser: 'Browser', 'googlebot-desktop': 'Googlebot desktop', 'googlebot-smartphone': 'Googlebot Smartphone', bingbot: 'Bingbot' };
  const read = (path) => path.split('.').reduce((value, key) => value?.[key], D);
  const svgEl = (name, attrs = {}) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  };
  const el = (name, className, text) => {
    const node = document.createElement(name);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const timers = () => {
    const ids = new Set();
    return {
      after(ms, fn) { const id = setTimeout(() => { ids.delete(id); fn(); }, still() ? 0 : ms); ids.add(id); },
      clear() { ids.forEach(clearTimeout); ids.clear(); },
    };
  };

  /* ---------- Dati nel testo ---------- */
  for (const node of $$('[data-bind]')) node.textContent = read(node.dataset.bind);
  for (const node of $$('[data-meter]')) node.style.setProperty('--w', `${Math.round((read(node.dataset.meter) / D.counts.total) * 100)}%`);

  /* ---------- Sfondo WebGL con ripiego CSS ---------- */
  const MOODS = {
    lime: [[.42, .72, .2], [.3, .34, .9]],
    violet: [[.5, .36, 1], [.1, .58, .7]],
    cyan: [[.1, .68, .64], [.42, .3, .92]],
    rose: [[.95, .3, .46], [.42, .26, .82]],
    amber: [[.92, .6, .2], [.62, .22, .52]],
  };
  const background = (() => {
    const canvas = $('#bg');
    const fallback = { setMood() {} };
    let gl = null;
    if (params.get('gl') !== 'off') {
      try { gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); } catch { gl = null; }
    }
    if (!gl) { document.body.classList.add('no-gl'); return fallback; }
    const compile = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
    };
    const vertex = compile(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}');
    const fragment = compile(gl.FRAGMENT_SHADER, `precision mediump float;
      uniform vec2 r;uniform float t;uniform vec3 a;uniform vec3 b;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
      float fbm(vec2 p){float v=0.,s=.5;for(int i=0;i<5;i++){v+=s*n(p);p=p*2.03+vec2(1.7,9.2);s*=.5;}return v;}
      void main(){
        vec2 p=(gl_FragCoord.xy-.5*r)/r.y;float tt=t*.045;
        vec2 q=vec2(fbm(p*1.3+tt),fbm(p*1.3-tt+4.));
        float f=fbm(p*1.7+q*1.8+vec2(tt*.7,-tt));
        vec3 col=vec3(.027,.031,.051)+a*pow(f,3.)*.85+b*pow(q.x,4.)*.7;
        float v=smoothstep(1.3,.2,length(p));col*=mix(.3,1.,v);
        float s=h(floor(gl_FragCoord.xy/2.));
        col+=step(.9988,s)*(.3+.3*sin(t*1.6+s*90.))*v;
        gl_FragColor=vec4(col,1.);}`);
    const program = gl.createProgram();
    if (!vertex || !fragment) { document.body.classList.add('no-gl'); return fallback; }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { document.body.classList.add('no-gl'); return fallback; }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const uniforms = { r: gl.getUniformLocation(program, 'r'), t: gl.getUniformLocation(program, 't'), a: gl.getUniformLocation(program, 'a'), b: gl.getUniformLocation(program, 'b') };
    let target = MOODS.lime;
    const colors = [[...MOODS.lime[0]], [...MOODS.lime[1]]];
    let lost = false;
    canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); lost = true; document.body.classList.add('no-gl'); });
    const resize = () => {
      const scale = Math.min(devicePixelRatio || 1, 1.5) * .55;
      canvas.width = Math.max(2, Math.round(innerWidth * scale));
      canvas.height = Math.max(2, Math.round(innerHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const draw = (now, ease) => {
      for (let c = 0; c < 2; c += 1) for (let k = 0; k < 3; k += 1) colors[c][k] += (target[c][k] - colors[c][k]) * ease;
      gl.uniform2f(uniforms.r, canvas.width, canvas.height);
      gl.uniform1f(uniforms.t, now / 1000);
      gl.uniform3fv(uniforms.a, colors[0]);
      gl.uniform3fv(uniforms.b, colors[1]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const loop = (now) => {
      if (lost) return;
      if (!document.hidden && !still()) draw(now, .035);
      requestAnimationFrame(loop);
    };
    addEventListener('resize', () => { resize(); if (still()) draw(20000, 1); });
    resize();
    requestAnimationFrame(loop);
    return {
      setMood(name) {
        target = MOODS[name] ?? MOODS.lime;
        if (still() && !lost) draw(20000, 1);
      },
    };
  })();

  /* ---------- Costellazione (titolo e chiusura) ---------- */
  function constellation(canvas, count) {
    const ctx = canvas.getContext('2d');
    let width = 0; let height = 0; let frame = 0; let points = [];
    const pointer = { x: -9999, y: -9999 };
    const resize = () => {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      width = canvas.clientWidth; height = canvas.clientHeight;
      canvas.width = width * ratio; canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const seed = () => {
      points = Array.from({ length: count }, (_, index) => ({
        x: Math.random() * width, y: Math.random() * height,
        vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28,
        repo: index < D.counts.total, type: D.repos[index]?.t,
      }));
    };
    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const reach = Math.min(170, width * .16 + 60);
      for (let i = 0; i < points.length; i += 1) {
        const a = points[i];
        for (let j = i + 1; j < points.length; j += 1) {
          const b = points[j];
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          if (distance < reach) {
            ctx.strokeStyle = `rgba(182,243,107,${(1 - distance / reach) * .2})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        const near = Math.hypot(a.x - pointer.x, a.y - pointer.y) < 150;
        ctx.fillStyle = a.repo ? TYPE_COLORS[a.type] : 'rgba(255,255,255,.5)';
        ctx.globalAlpha = a.repo ? (a.type === 'fork' ? .5 : .95) : .5;
        ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = a.repo ? 14 : 0;
        ctx.beginPath(); ctx.arc(a.x, a.y, (a.repo ? 2.6 : 1.3) * (near ? 1.8 : 1), 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      }
    };
    const step = () => {
      for (const point of points) {
        const dx = point.x - pointer.x; const dy = point.y - pointer.y;
        const distance = Math.hypot(dx, dy) || 1;
        if (distance < 150) { point.x += (dx / distance) * .7; point.y += (dy / distance) * .7; }
        point.x += point.vx; point.y += point.vy;
        if (point.x < -20) point.x = width + 20; if (point.x > width + 20) point.x = -20;
        if (point.y < -20) point.y = height + 20; if (point.y > height + 20) point.y = -20;
      }
      render();
      frame = requestAnimationFrame(step);
    };
    const onMove = (event) => { const box = canvas.getBoundingClientRect(); pointer.x = event.clientX - box.left; pointer.y = event.clientY - box.top; };
    const onResize = () => {
      const before = { width, height };
      resize();
      // Le stelle seguono la nuova dimensione invece di restare nell'angolo.
      for (const point of points) { point.x *= width / (before.width || width); point.y *= height / (before.height || height); }
      render();
    };
    return {
      enter() {
        resize(); seed();
        addEventListener('pointermove', onMove); addEventListener('resize', onResize);
        if (still()) render(); else frame = requestAnimationFrame(step);
      },
      leave() { cancelAnimationFrame(frame); removeEventListener('pointermove', onMove); removeEventListener('resize', onResize); },
    };
  }

  /* ---------- Scene ---------- */
  const scenes = {};
  scenes['s-title'] = constellation($('#stars-title'), 70);
  scenes['s-end'] = constellation($('#stars-end'), 70);

  // 01 · query digitate
  scenes['s-mystery'] = (() => {
    const output = $('#typed');
    const queries = ['site:github.com/maxeo', 'site:github.com/maxeo/ctop', '"maxeo" github', '"maxeo/ctop"'];
    const clock = timers();
    const type = (index, length) => {
      const query = queries[index % queries.length];
      output.textContent = query.slice(0, length);
      if (length < query.length) clock.after(55, () => type(index, length + 1));
      else clock.after(1700, () => type(index + 1, 0));
    };
    return {
      enter() { if (still()) output.textContent = queries[0]; else type(0, 0); },
      leave() { clock.clear(); },
    };
  })();

  // 02 · contatori
  scenes['s-numbers'] = (() => {
    const counters = $$('#s-numbers [data-count]');
    let frame = 0;
    return {
      enter() {
        const targets = counters.map((node) => ({ node, to: Number(read(node.dataset.count)), from: Number(node.dataset.from ?? 0) }));
        const paint = (progress) => targets.forEach(({ node, to, from }) => { node.textContent = String(Math.round(from + (to - from) * progress)); });
        if (still()) { paint(1); return; }
        const start = performance.now() + 450;
        const tick = (now) => {
          const linear = Math.min(1, Math.max(0, (now - start) / 1500));
          paint(1 - (1 - linear) ** 4);
          if (linear < 1) frame = requestAnimationFrame(tick);
        };
        paint(0);
        frame = requestAnimationFrame(tick);
      },
      leave() { cancelAnimationFrame(frame); },
    };
  })();

  // 03 · timeline costruita dai dati
  (() => {
    const svg = $('#timeline');
    const first = 2011; const last = 2026; const left = 60; const right = 1150; const baseline = 262;
    const x = (year) => left + ((year - first) / (last - first)) * (right - left);
    svg.append(svgEl('line', { class: 'tl-axis', x1: left - 26, y1: baseline, x2: right + 26, y2: baseline }));
    let order = 0;
    for (let year = first; year <= last; year += 1) {
      const label = svgEl('text', { class: 'tl-year', x: x(year), y: baseline + 20 });
      label.textContent = year;
      svg.append(label);
      const repos = D.repos.filter((repo) => repo.y === year).sort((a, b) => a.c.localeCompare(b.c));
      repos.forEach((repo, index) => {
        const block = svgEl('rect', { class: `tl-block t-${repo.t}`, x: x(year) - 15, y: baseline - 6 - (index + 1) * 13, width: 30, height: 10, rx: 2.5 });
        block.style.setProperty('--i', order); order += 1;
        const title = svgEl('title'); title.textContent = `${repo.n} · ${TYPE_LABELS[repo.t]}`;
        block.append(title); svg.append(block);
      });
      if (repos.length) {
        const count = svgEl('text', { class: 'tl-count', x: x(year), y: baseline - 16 - repos.length * 13 });
        count.textContent = repos.length; count.style.setProperty('--i', 0);
        svg.append(count);
      }
    }
    const flag = svgEl('text', { class: 'tl-label', x: x(first) - 14, y: baseline - 22 });
    flag.textContent = 'Account creato'; flag.style.setProperty('--i', 0);
    svg.append(flag);
    D.wayback.forEach((capture, index) => {
      const cx = left + ((capture.t - first) / (last - first)) * (right - left);
      const row = baseline + 50 + (index % 3) * 27;
      const flip = cx > 960;
      const guide = svgEl('line', { class: 'tl-guide tl-mark', x1: cx, y1: baseline + 28, x2: cx, y2: row - 8 });
      const mark = svgEl('rect', { class: 'tl-mark', x: cx - 5, y: row - 8, width: 10, height: 10, transform: `rotate(45 ${cx} ${row - 3})` });
      const label = svgEl('text', { class: 'tl-label', x: flip ? cx - 12 : cx + 12, y: row + 1, 'text-anchor': flip ? 'end' : 'start' });
      label.textContent = `${capture.label} · ${capture.date}`;
      for (const node of [guide, mark, label]) { node.style.setProperty('--i', index + 1); svg.append(node); }
    });
  })();

  // 04 · galassia
  scenes['s-galaxy'] = (() => {
    const canvas = $('#galaxy');
    const stage = canvas.parentElement;
    const info = $('#galaxy-info');
    const ctx = canvas.getContext('2d');
    const rings = { active: .34, archived: .62, fork: .9 };
    const speeds = { active: .16, archived: -.09, fork: .055 };
    const groups = { active: [], archived: [], fork: [] };
    for (const repo of D.repos) groups[repo.t].push(repo);
    const nodes = Object.entries(groups).flatMap(([type, list]) => list.map((repo, index) => ({ repo, type, offset: (index / list.length) * Math.PI * 2 + (type === 'archived' ? .4 : 0), x: 0, y: 0 })));
    $('#galaxy-list').append(...D.repos.map((repo) => el('li', '', `${repo.n}: ${TYPE_LABELS[repo.t]}`)));
    let width = 0; let height = 0; let frame = 0; let clock = 0; let previous = 0; let hovered = null;
    const describe = (node) => {
      const [label, name, detail] = info.children;
      if (!node) { label.textContent = 'Passa sopra un pianeta o toccalo'; name.textContent = 'maxeo'; detail.textContent = 'Ogni punto è un repository pubblico.'; return; }
      const { repo } = node;
      label.textContent = TYPE_LABELS[repo.t] + (repo.a && repo.t === 'fork' ? ' · archiviato' : '');
      name.textContent = repo.n;
      detail.textContent = [`creato nel ${repo.y}`, repo.l, repo.up ? `fork di ${repo.up}` : null].filter(Boolean).join(' · ');
    };
    const resize = () => {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      width = stage.clientWidth; height = stage.clientHeight;
      canvas.width = width * ratio; canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const render = () => {
      const cx = width / 2; const cy = height / 2;
      const rx = Math.min(width / 2 - 14, height * .92); const ry = Math.min(height / 2 - 14, rx * .72);
      ctx.clearRect(0, 0, width, height);
      for (const [type, radius] of Object.entries(rings)) {
        ctx.strokeStyle = type === 'fork' ? 'rgba(255,143,177,.3)' : 'rgba(255,255,255,.13)';
        ctx.setLineDash(type === 'fork' ? [4, 7] : []);
        ctx.beginPath(); ctx.ellipse(cx, cy, rx * radius, ry * radius, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.setLineDash([]);
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, ry * .3);
      glow.addColorStop(0, 'rgba(182,243,107,.9)'); glow.addColorStop(.35, 'rgba(182,243,107,.25)'); glow.addColorStop(1, 'rgba(182,243,107,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, ry * .3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#11170b'; ctx.font = `800 ${Math.max(11, ry * .075)}px Inter, "Segoe UI", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('maxeo', cx, cy);
      for (const node of nodes) {
        const angle = node.offset + clock * speeds[node.type];
        node.x = cx + Math.cos(angle) * rx * rings[node.type];
        node.y = cy + Math.sin(angle) * ry * rings[node.type];
      }
      for (const node of [...nodes].sort((a, b) => a.y - b.y)) {
        const active = node === hovered;
        const depth = .75 + ((node.y - (cy - ry)) / (2 * ry)) * .5;
        const radius = (node.type === 'fork' ? 7 : 5.5) * depth * (active ? 1.7 : 1);
        ctx.fillStyle = TYPE_COLORS[node.type]; ctx.shadowColor = TYPE_COLORS[node.type]; ctx.shadowBlur = active ? 28 : 12;
        ctx.globalAlpha = hovered && !active ? .35 : 1;
        ctx.beginPath(); ctx.arc(node.x, node.y, radius, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        if (active || node.type === 'fork') {
          ctx.fillStyle = '#f2f3f7'; ctx.font = `600 ${active ? 13 : 11}px ui-monospace, Consolas, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
          ctx.fillText(node.repo.n, Math.min(width - 60, Math.max(60, node.x)), node.y - radius - 7);
        }
        ctx.globalAlpha = 1;
      }
    };
    const loop = (now) => {
      if (!hovered) clock += Math.min(64, now - previous) / 1000;
      previous = now;
      render();
      frame = requestAnimationFrame(loop);
    };
    const pick = (event) => {
      const box = canvas.getBoundingClientRect();
      const px = event.clientX - box.left; const py = event.clientY - box.top;
      let best = null; let bestDistance = event.pointerType === 'touch' ? 34 : 22;
      for (const node of nodes) {
        const distance = Math.hypot(node.x - px, node.y - py);
        if (distance < bestDistance) { best = node; bestDistance = distance; }
      }
      if (best !== hovered) { hovered = best; describe(best); canvas.style.cursor = best ? 'pointer' : 'default'; if (still()) render(); }
    };
    const onResize = () => { resize(); render(); };
    canvas.addEventListener('pointermove', pick);
    canvas.addEventListener('pointerdown', pick);
    canvas.addEventListener('pointerleave', (event) => { if (event.pointerType !== 'touch') { hovered = null; describe(null); if (still()) render(); } });
    return {
      enter() {
        hovered = null; describe(null); resize();
        addEventListener('resize', onResize);
        if (still()) { clock = 3; render(); } else { previous = performance.now(); frame = requestAnimationFrame(loop); }
      },
      leave() { cancelAnimationFrame(frame); removeEventListener('resize', onResize); },
    };
  })();

  // 06 · matrice
  (() => {
    const host = $('#matrix');
    const readout = $('#matrix-readout');
    const idle = readout.textContent;
    host.style.setProperty('--cols', D.matrix.rows.length);
    const columns = D.matrix.rows.map(() => []);
    D.matrix.agents.forEach((agent, rowIndex) => {
      const row = el('div', 'm-row');
      if (agent === 'googlebot-smartphone') row.classList.add('hot');
      const cells = el('div', 'm-cells');
      D.matrix.rows.forEach((page, columnIndex) => {
        const state = page.cells[rowIndex];
        const cell = el('button', `m-cell${state === 'noindex' ? ' bad' : ''}`);
        cell.type = 'button';
        cell.style.setProperty('--c', columnIndex); cell.style.setProperty('--r', rowIndex);
        const message = `${page.name}${page.fork ? ' (fork)' : ''} · ${AGENT_LABELS[agent]} → ${state === 'noindex' ? '200 con <meta name="robots" content="noindex, follow">' : state === 'ok' ? '200, nessuna direttiva robots' : 'risposta non valida'}`;
        cell.setAttribute('aria-label', message);
        const show = () => { readout.textContent = message; columns[columnIndex].forEach((item) => item.classList.add('col-hot')); };
        const hide = () => { columns[columnIndex].forEach((item) => item.classList.remove('col-hot')); };
        cell.addEventListener('pointerenter', show); cell.addEventListener('focus', show); cell.addEventListener('click', show);
        cell.addEventListener('pointerleave', hide); cell.addEventListener('blur', hide);
        columns[columnIndex].push(cell);
        cells.append(cell);
      });
      row.append(el('span', '', AGENT_LABELS[agent]), cells);
      host.append(row);
    });
    host.addEventListener('pointerleave', () => { readout.textContent = idle; });
  })();

  // 07 · simulazione delle richieste
  scenes['s-crawler'] = (() => {
    const sim = $('#sim');
    const lanes = $$('.lane', sim);
    const chips = $$('[data-repo]', sim);
    const clock = timers();
    let repo = 'ctop';
    const stateFor = (agent) => {
      const page = D.matrix.rows.find((row) => row.name === repo);
      return page?.cells[D.matrix.agents.indexOf(agent)] ?? 'ok';
    };
    const play = () => {
      clock.clear();
      lanes.forEach((lane, index) => {
        lane.className = 'lane';
        const blocked = stateFor(lane.dataset.agent) === 'noindex';
        const code = $('code', lane); const verdict = $('.verdict', lane);
        code.textContent = `GET /maxeo/${repo}`; verdict.textContent = '';
        const base = index * 420;
        clock.after(base + 200, () => lane.classList.add('req'));
        clock.after(base + 1000, () => lane.classList.add('hit-server'));
        clock.after(base + 1300, () => { lane.classList.remove('req', 'hit-server'); lane.classList.add('res'); });
        clock.after(base + 2100, () => {
          lane.classList.add('done', blocked ? 'blocked' : 'ok');
          code.textContent = blocked ? '200 · <meta name="robots" content="noindex, follow">' : '200 · nessun meta robots';
          verdict.textContent = blocked ? 'noindex' : 'indicizzabile';
        });
      });
    };
    chips.forEach((chip) => chip.addEventListener('click', () => {
      repo = chip.dataset.repo;
      chips.forEach((item) => item.classList.toggle('on', item === chip));
      play();
    }));
    $('#sim-replay').addEventListener('click', play);
    return { enter() { clock.after(700, play); }, leave() { clock.clear(); } };
  })();

  // 09 · terminale
  scenes['s-anomalies'] = (() => {
    const output = $('#term');
    const clock = timers();
    const lines = [
      ['', '$ node scripts/diagnose.mjs'],
      ['dim', `dns   maxeo.it → ${D.site.ip}`],
      ['', 'GET   https://maxeo.it/'],
      ['err', `      ${D.site.error} ${D.site.ip}:443`],
      ['', 'GET   http://maxeo.it/'],
      ['err', `      ${D.site.error} ${D.site.ip}:80`],
      ['dim', '# il DNS risponde, il server no'],
    ];
    const print = (index) => {
      if (index >= lines.length) return;
      const [tone, text] = lines[index];
      const line = el('span', tone, `${text}\n`);
      output.append(line);
      clock.after(tone ? 380 : 620, () => print(index + 1));
    };
    return {
      enter() { output.textContent = ''; clock.after(800, () => print(0)); },
      leave() { clock.clear(); },
    };
  })();

  // 12 · anteprima del portfolio
  (() => {
    const grid = $('#mock-grid');
    for (const repo of D.repos) {
      const card = el('div', `mock-card ${repo.t}`);
      card.append(el('small', '', repo.t === 'fork' ? 'fork' : repo.t === 'archived' ? 'archiviato' : 'attivo'), el('b', '', repo.n));
      grid.append(card);
    }
  })();

  /* ---------- Motore delle slide ---------- */
  const slides = $$('.slide');
  const counter = $('#counter'); const progress = $('#progress'); const hudTitle = $('#hud-title');
  const overview = $('#overview'); const overviewGrid = $('#overview-grid'); const overviewButton = $('#btn-overview');
  const previousButton = $('#btn-prev'); const nextButton = $('#btn-next');
  let current = -1;
  let busy = false;

  slides.forEach((slide, index) => {
    slide.inert = true;
    slide.setAttribute('aria-label', `${index + 1} di ${slides.length}: ${slide.dataset.title}`);
    const card = el('button', 'ov-card');
    card.type = 'button';
    card.append(el('small', '', String(index + 1).padStart(2, '0')), el('b', '', slide.dataset.title));
    card.addEventListener('click', () => { toggleOverview(false); go(index); });
    overviewGrid.append(card);
  });

  function show(index, direction) {
    const previous = slides[current];
    const next = slides[index];
    if (previous) {
      previous.style.setProperty('--dir', -direction);
      previous.classList.remove('is-active');
      previous.inert = true;
      scenes[previous.id]?.leave?.();
    }
    next.style.setProperty('--dir', direction);
    next.classList.add('is-active');
    next.inert = false;
    next.scrollTop = 0;
    current = index;
    counter.textContent = `${index + 1} / ${slides.length}`;
    hudTitle.textContent = next.dataset.title;
    progress.style.width = `${(index / (slides.length - 1)) * 100}%`;
    previousButton.disabled = index === 0;
    nextButton.disabled = index === slides.length - 1;
    $$('.ov-card', overviewGrid).forEach((card, cardIndex) => card.classList.toggle('current', cardIndex === index));
    document.title = index === 0 ? 'Il profilo invisibile' : `${next.dataset.title} · Il profilo invisibile`;
    if (location.hash !== `#${index + 1}`) history.replaceState(null, '', `#${index + 1}`);
    background.setMood(next.dataset.mood);
    scenes[next.id]?.enter?.();
  }

  function go(index, instant = false) {
    const target = Math.max(0, Math.min(slides.length - 1, index));
    if (target === current || busy) return;
    const direction = target > current ? 1 : -1;
    if (!instant && !still() && document.startViewTransition) {
      busy = true;
      root.dataset.vt = slides[target].dataset.vt || 'push';
      root.dataset.dir = direction;
      root.classList.add('vt');
      const transition = document.startViewTransition(() => show(target, direction));
      transition.finished.catch(() => {}).finally(() => { root.classList.remove('vt'); busy = false; });
    } else {
      show(target, direction);
    }
  }

  function toggleOverview(force) {
    const open = force ?? overview.hidden;
    overview.hidden = !open;
    overviewButton.setAttribute('aria-expanded', String(open));
    if (open) $('.ov-card.current', overviewGrid)?.focus();
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else root.requestFullscreen?.().catch(() => {});
  }

  previousButton.addEventListener('click', () => go(current - 1));
  nextButton.addEventListener('click', () => go(current + 1));
  overviewButton.addEventListener('click', () => toggleOverview());
  $('#btn-full').addEventListener('click', toggleFullscreen);
  overview.addEventListener('click', (event) => { if (event.target === overview) toggleOverview(false); });

  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key;
    if (key === 'Escape') { toggleOverview(false); return; }
    if (key === 'o' || key === 'O') { toggleOverview(); return; }
    if (key === 'f' || key === 'F') { toggleFullscreen(); return; }
    if (!overview.hidden) return;
    const onControl = event.target instanceof Element && event.target.closest('button, a, input');
    if (key === 'ArrowRight' || key === 'ArrowDown' || key === 'PageDown' || (key === ' ' && !onControl)) { event.preventDefault(); go(current + 1); }
    else if (key === 'ArrowLeft' || key === 'ArrowUp' || key === 'PageUp' || key === 'Backspace') { event.preventDefault(); go(current - 1); }
    else if (key === 'Home') { event.preventDefault(); go(0); }
    else if (key === 'End') { event.preventDefault(); go(slides.length - 1); }
  });

  // Clic sulle aree libere della slide: destra avanti, sinistra indietro.
  const deck = $('#deck');
  let swipe = null;
  deck.addEventListener('pointerdown', (event) => {
    swipe = event.target.closest('[data-interactive], button, a') ? null : { x: event.clientX, y: event.clientY, time: performance.now() };
  });
  deck.addEventListener('pointerup', (event) => {
    if (!swipe) return;
    const dx = event.clientX - swipe.x; const dy = event.clientY - swipe.y;
    const quick = performance.now() - swipe.time < 700;
    swipe = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) { go(current + (dx < 0 ? 1 : -1)); return; }
    if (quick && Math.abs(dx) < 8 && Math.abs(dy) < 8 && !String(getSelection())) go(current + (event.clientX > innerWidth * .3 ? 1 : -1));
  });
  deck.addEventListener('pointercancel', () => { swipe = null; });

  addEventListener('hashchange', () => {
    const index = Number.parseInt(location.hash.slice(1), 10) - 1;
    if (Number.isInteger(index) && index !== current) go(index);
  });
  motionQuery.addEventListener?.('change', () => { const index = current; current = -1; scenes[slides[index].id]?.leave?.(); slides[index].classList.remove('is-active'); show(index, 1); });

  const initial = Number.parseInt(location.hash.slice(1), 10) - 1;
  go(Number.isInteger(initial) ? initial : 0, true);
})();
