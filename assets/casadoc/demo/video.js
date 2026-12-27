// «Monta i video»: un editor finto e ridotto, con la schermata dell'app (ui/studio). I video sono scene disegnate, la voce non usa mai il microfono.
import { button, clamp, drag, ico, loop, on, sheet, t } from './kit.js';
import { canvas, paint, still } from './scenes.js';

const PX = 27; // punti per secondo sulla striscia
const SHORTEST = .6;
const ROW = { a: 20, b: 72, sound: 124, voice: 154 };
const NAMES = { coast: ['Tramonto', 'Sunset'], hills: ['Colline', 'Hills'], night: ['Notte', 'Night'], sail: ['Vela', 'Sailing'] };
const EFFECTS = {
  gray: ['Bianco e nero', 'Black and white', (v) => `grayscale(${v})`],
  sepia: ['Seppia', 'Sepia', (v) => `sepia(${v})`],
  vivid: ['Colori vivi', 'Vivid colors', (v) => `saturate(${1 + v * 1.8}) contrast(${1 + v * .15})`],
  blur: ['Sfocato', 'Blurred', (v) => `blur(${v * 7}px)`],
  vignette: ['Vignetta', 'Vignette', () => 'none'],
};
const filter = (fx) => fx ? EFFECTS[fx.kind][2](fx.amount) : 'none';
const time = (v) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}${t(',', '.')}${Math.floor(v * 10 % 10)}`;
const noise = (i) => .2 + .75 * Math.abs(Math.sin(i * 1.93) * Math.cos(i * .61));
const thumbs = {};
const thumb = (name) => thumbs[name] ??= `url(${still(name, name === 'hills' ? 5 : 2, 144, 96)})`;
const bars = (width, height, shift = 0) => { let path = ''; for (let x = 2; x < width; x += 4) { const h = height * noise(x + shift); path += `M${x} ${(height - h) / 2}v${h.toFixed(1)}`; } return `<svg viewBox="0 0 ${Math.max(1, width)} ${height}" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${path}"/></svg>`; };

const main = canvas(720, 464), second = canvas(224, 144);
const total = (d) => d.a.reduce((sum, clip) => sum + clip.len, 0);
const starts = (d) => { let at = 0; return d.a.map((clip) => (at += clip.len) - clip.len); };
const under = (s) => { const at = starts(s.d); let i = at.length - 1; while (i > 0 && s.at < at[i]) i--; return i; };
const chosen = (s) => s.d.a.find((clip) => clip.id === s.sel) ?? s.d.b.find((clip) => clip.id === s.sel);
const save = (s) => { s.past.push(JSON.stringify(s.d)); s.next = []; if (s.past.length > 60) s.past.shift(); };
const fits = (s) => { s.at = clamp(s.at, 0, total(s.d)); for (const clip of s.d.b) clip.at = clamp(clip.at, 0, Math.max(0, total(s.d) - clip.len)); if (!chosen(s)) s.sel = ''; };

let phone;
const playing = loop((spent) => {
  const { s } = phone;
  s.at += spent;
  if (s.recording) { s.recording.len = s.at - s.recording.at; grow(); }
  if (s.at >= total(s.d)) { s.at = total(s.d); return s.recording ? editor.act.voice(s, null, phone) || phone.draw() : (halt(), phone.draw()); }
  frame();
});
const halt = () => { phone.s.play = false; playing.stop(); };
/** La traccia della voce che cresce mentre si registra. */
function grow() {
  const element = phone.find('[data-growing]'), width = Math.max(2, phone.s.recording.len * PX);
  element.style.width = `${width}px`;
  element.innerHTML = bars(width, 24, 40);
}

/** L'anteprima, la striscia e i tempi al punto [at]: cambia a ogni fotogramma e non ridisegna il resto. */
function frame() {
  const { s, body } = phone, i = under(s), clip = s.d.a[i];
  paint(main, clip.scene, clip.from + s.at - starts(s.d)[i]);
  main.style.filter = filter(clip.fx);
  const shade = body.querySelector('.shade');
  shade.style.opacity = clip.fx?.kind === 'vignette' ? clip.fx.amount : 0;
  const pip = body.querySelector('.pip'), over = s.d.b.find((b) => s.at >= b.at && s.at < b.at + b.len);
  pip.hidden = !over;
  if (over) {
    paint(second, over.scene, over.from + s.at - over.at);
    second.style.filter = filter(over.fx);
    Object.assign(pip.style, { left: `${over.x * 100}%`, top: `${over.y * 100}%` });
    pip.classList.toggle('sel', s.sel === over.id);
  }
  body.querySelector('.inner').style.transform = `translateX(${-s.at * PX}px)`;
  body.querySelector('[data-now]').textContent = time(s.at);
  const strip = body.querySelector('.strip');
  strip.setAttribute('aria-valuenow', s.at.toFixed(1));
  strip.setAttribute('aria-valuetext', time(s.at));
}

const editor = {
  start: () => ({
    d: {
      a: [{ id: 'a1', scene: 'coast', from: 0, len: 5, max: 9, fx: null }, { id: 'a2', scene: 'hills', from: 1, len: 5, max: 10, fx: null }, { id: 'a3', scene: 'night', from: 0, len: 4, max: 8, fx: null }],
      b: [{ id: 'b1', scene: 'sail', from: 0, len: 4, max: 8, at: 2, x: .8, y: .24, fx: null }], voice: [],
    },
    at: 2.6, sel: '', play: false, past: [], next: [], sheet: '', recording: null, count: 3,
  }),
  act: {
    play(s) { if (s.play) halt(); else { if (s.at >= total(s.d) - .05) s.at = 0; s.play = true; playing.start(); } },
    jump(s, value) {
      const points = [...new Set([0, ...starts(s.d), total(s.d), ...s.d.b.flatMap((b) => [b.at, b.at + b.len])])].sort((a, b) => a - b);
      s.at = value > 0 ? points.find((p) => p > s.at + .05) ?? s.at : points.findLast((p) => p < s.at - .05) ?? 0;
    },
    pick(s, id) { if (!s.recording) s.sel = s.sel === id ? '' : id; },
    leave(s) { s.sel = ''; },
    undo(s) { s.next.push(JSON.stringify(s.d)); s.d = JSON.parse(s.past.pop()); fits(s); },
    redo(s) { s.past.push(JSON.stringify(s.d)); s.d = JSON.parse(s.next.pop()); fits(s); },
    split(s, value, k) {
      const over = s.d.b.find((b) => b.id === s.sel), clip = over ?? chosen(s) ?? s.d.a[under(s)];
      const list = over ? s.d.b : s.d.a, index = list.indexOf(clip), cut = s.at - (over ? over.at : starts(s.d)[index]);
      if (cut < SHORTEST || cut > clip.len - SHORTEST) { k.toast(t('Spostati dentro un pezzo per dividerlo', 'Move inside a clip to split it')); return false; }
      save(s);
      const rest = { ...structuredClone(clip), id: `c${++s.count}`, from: clip.from + cut, len: clip.len - cut, max: clip.max - cut };
      if (over) rest.at = over.at + cut;
      clip.len = cut;
      list.splice(index + 1, 0, rest);
      k.toast(t('Diviso in due', 'Split in two'));
    },
    remove(s, value, k) {
      const list = s.d.a.some((clip) => clip.id === s.sel) ? s.d.a : s.d.b;
      if (list === s.d.a && list.length === 1) { k.toast(t('Non puoi eliminare tutto il video', 'You can’t delete the whole video')); return false; }
      save(s);
      list.splice(list.findIndex((clip) => clip.id === s.sel), 1);
      fits(s);
      k.toast(t('Eliminato. Con la freccia torni indietro', 'Deleted. The arrow takes you back'));
    },
    move(s, value) {
      const way = Number(value), over = s.d.b.find((b) => b.id === s.sel);
      if (over) { save(s); over.at += way * .5; return fits(s); }
      const i = s.d.a.findIndex((clip) => clip.id === s.sel), to = i + way;
      if (to < 0 || to >= s.d.a.length) return false;
      save(s);
      s.d.a.splice(to, 0, ...s.d.a.splice(i, 1));
      s.at = starts(s.d)[to] + .1;
    },
    effects(s) { halt(); s.sel ||= s.d.a[under(s)].id; const at = s.d.a.findIndex((clip) => clip.id === s.sel); if (at >= 0 && under(s) !== at) s.at = starts(s.d)[at] + .5; const over = s.d.b.find((b) => b.id === s.sel); if (over && (s.at < over.at || s.at >= over.at + over.len)) s.at = over.at + .2; s.sheet = 'effects'; },
    effect(s, kind) { save(s); const clip = chosen(s); clip.fx = kind === 'none' ? null : { kind, amount: clip.fx?.amount ?? .8 }; },
    amount(s, value, k, input) {
      if (!input.dataset.held) { save(s); input.dataset.held = '1'; input.addEventListener('change', () => { delete input.dataset.held; k.draw(); }, { once: true }); }
      chosen(s).fx.amount = value / 100;
      k.find('[data-amount]').textContent = `${value}%`;
      frame();
    },
    audio(s) { halt(); s.sheet = 'audio'; },
    close(s) { s.sheet = ''; },
    voice(s, value, k) {
      if (s.recording) {
        const { at, len } = s.recording;
        s.recording = null;
        halt();
        if (len > .2) { save(s); s.d.voice = s.d.voice.filter((v) => v.at + v.len <= at || v.at >= at + len); s.d.voice.push({ at, len }); k.toast(t(`Registrati ${time(len)}`, `Recorded ${time(len)}`)); }
        return;
      }
      if (total(s.d) - s.at < 1) s.at = 0;
      Object.assign(s, { sheet: '', sel: '', recording: { at: s.at, len: 0 }, play: true });
      playing.start();
    },
    export(s, value, k) { k.toast(t('Nell’app nasce un video nuovo. Qui non si salva niente.', 'The app creates a new video. Nothing is saved here.')); return false; },
  },
  draw(s) {
    const { d } = s, at = starts(d), length = total(d), over = d.b.some((b) => b.id === s.sel), clip = chosen(s);
    const item = (c, left, row) => `<button type="button" class="clip${s.sel === c.id ? ' sel' : ''}" data-clip="${c.id}"${on('pick', c.id)} aria-pressed="${s.sel === c.id}" style="left:${left * PX}px;top:${ROW[row]}px;width:${c.len * PX - 2}px;background-image:${thumb(c.scene)}" aria-label="${row === 'a' ? t('Pezzo', 'Clip') : t('Traccia B', 'Track B')}: ${t(...NAMES[c.scene])}, ${time(c.len)}"><span>${t(...NAMES[c.scene])}${c.fx ? ' ✦' : ''}</span></button>`;
    const edges = clip && !s.recording ? ['start', 'end'].map((side) => { const from = over ? clip.at : at[d.a.indexOf(clip)]; return `<i class="edge" tabindex="0" role="slider" id="edge-${side}" data-edge="${side}" aria-label="${side === 'start' ? t('Inizio del pezzo', 'Clip start') : t('Fine del pezzo', 'Clip end')}" aria-valuemin="0" aria-valuemax="${clip.max}" aria-valuenow="${clip.len.toFixed(1)}" aria-valuetext="${time(clip.len)}" style="left:${(from + (side === 'end' ? clip.len : 0)) * PX}px;top:${ROW[over ? 'b' : 'a']}px${clip.len * PX < 70 ? `;transform:translateX(${side === 'end' ? 9 : -9}px)` : ''}"></i>`; }).join('') : '';
    const ticks = Array.from({ length: Math.floor(length / 2) + 1 }, (_, i) => `<em style="left:${i * 2 * PX}px">0:${String(i * 2).padStart(2, '0')}</em>`).join('');
    const voices = [...d.voice.map((v) => `<div class="sound voice" style="left:${v.at * PX}px;top:${ROW.voice}px;width:${v.len * PX}px;height:26px">${bars(v.len * PX, 24, 40)}</div>`), s.recording ? `<div class="sound voice" data-growing style="left:${s.recording.at * PX}px;top:${ROW.voice}px;height:26px"></div>` : ''].join('');
    const tool = (act, icon, label, value, more = '') => `<button type="button"${on(act, value)}${more}>${ico(icon)}${label}</button>`;
    const tools = s.recording ? '' : clip
      ? tool('split', 'Split', t('Dividi', 'Split')) + tool('effects', 'Spark', t('Effetti', 'Effects')) + tool('move', 'Left', t('Prima', 'Earlier'), -1) + tool('move', 'Right', t('Dopo', 'Later'), 1) + tool('remove', 'Trash', t('Elimina', 'Delete'), undefined, ' class="del"') + tool('leave', 'Close', t('Lascia', 'Deselect'))
      : tool('split', 'Split', t('Dividi', 'Split')) + tool('effects', 'Spark', t('Effetti', 'Effects')) + tool('audio', 'Wave', 'Audio');
    return `<div class="st" aria-hidden="true">9:30<i></i></div><div class="top"><span class="gap"></span><b>${t('Vacanze', 'Holiday')}<small>${t(`${d.a.length} pezzi`, `${d.a.length} clips`)} · ${t('di prova', 'sample')}</small></b>${button('undo', 'Undo', t('Annulla', 'Undo'), undefined, s.past.length && !s.recording ? '' : ' disabled')}${button('redo', 'Redo', t('Ripeti', 'Redo'), undefined, s.next.length && !s.recording ? '' : ' disabled')}<button type="button" class="btn"${on('export')}>${t('Esporta', 'Export')}</button></div>
      <div class="view"><span data-main></span><div class="shade"></div><div class="pip" id="video-pip" tabindex="0" role="group" aria-label="${t('Riquadro della traccia B: trascinalo o spostalo con le frecce', 'Track B inset: drag it or move it with the arrow keys')}"></div></div>
      <div class="time"><span data-now></span><div>${button('jump', 'Prev', t('Taglio prima', 'Previous cut'), -1, s.recording ? ' disabled' : '')}<button type="button" class="ib main"${on(s.recording ? 'voice' : 'play')} aria-label="${s.play ? t('Ferma', 'Pause') : t('Avvia', 'Play')}">${ico(s.recording ? 'Stop' : s.play ? 'Pause' : 'Play')}</button>${button('jump', 'Next', t('Taglio dopo', 'Next cut'), 1, s.recording ? ' disabled' : '')}</div><span>${time(length)}</span></div>
      <div class="strip" id="video-strip" tabindex="0" role="slider" aria-label="${t('Striscia del montaggio', 'Timeline')}" aria-valuemin="0" aria-valuemax="${length.toFixed(1)}"><i class="now"></i>${[['A', ROW.a], ['B', ROW.b]].map(([name, y]) => `<b class="letter" aria-hidden="true" style="top:${y + 14}px">${name}</b>`).join('')}<b class="letter" aria-hidden="true" style="top:${ROW.voice + 3}px">${ico('Mic', 14)}</b>
        <div class="inner">${ticks}${d.a.map((c, i) => item(c, at[i], 'a')).join('')}${d.b.map((c) => item(c, c.at, 'b')).join('')}${edges}${d.a.map((c, i) => `<div class="sound" style="left:${at[i] * PX}px;top:${ROW.sound}px;width:${c.len * PX - 2}px;height:26px">${bars(c.len * PX - 2, 24, i * 9)}</div>`).join('')}${voices}</div></div>
      <div class="say">${s.recording ? `<i class="dot"></i>${t('Registro per finta: il microfono è spento', 'Pretend recording: the microphone is off')}` : clip ? t('Trascina il pezzo per spostarlo, i bordi per accorciarlo', 'Drag the clip to move it, its edges to trim it') : t('Trascina la striscia, tocca un pezzo per sceglierlo', 'Drag the strip, tap a clip to select it')}</div>
      <div class="acts">${tools || `<button type="button"${on('voice')} class="del">${ico('Stop')}${t('Ferma la registrazione', 'Stop recording')}</button>`}</div>`
      + (s.sheet === 'effects' ? `<div class="sheet" style="top:auto"><button type="button" class="veil"${on('close')} tabindex="-1" aria-label="${t('Chiudi', 'Close')}" style="display:none"></button><div role="group" aria-label="${t('Effetti', 'Effects')}"><div class="sheet-top"><h4>${t('Effetti', 'Effects')} · ${t(...NAMES[clip.scene])}</h4>${button('close', 'Close', t('Chiudi', 'Close'))}</div>
        <div class="five">${[['none', ['Nessuno', 'None']], ...Object.entries(EFFECTS)].map(([kind, [it, en]]) => `<button type="button" aria-pressed="${(clip.fx?.kind ?? 'none') === kind}"${on('effect', kind)}><i style="background-image:${thumb(clip.scene)};filter:${kind === 'none' ? 'none' : filter({ kind, amount: .8 })}">${kind === 'vignette' ? '<i class="shade" style="position:absolute;inset:0;background:radial-gradient(ellipse,transparent 30%,#000 100%)"></i>' : ''}</i>${t(it, en)}</button>`).join('')}</div>
        <label style="display:flex;align-items:center;gap:12px;font-size:14px${clip.fx ? '' : ';opacity:.4'}">${t('Intensità', 'Intensity')}<input type="range" id="video-amount" data-in="amount" min="0" max="100" value="${Math.round((clip.fx?.amount ?? .8) * 100)}"${clip.fx ? '' : ' disabled'}><span data-amount style="width:42px">${Math.round((clip.fx?.amount ?? .8) * 100)}%</span></label></div></div>` : '')
      + (s.sheet === 'audio' ? sheet('Audio', `<button type="button" class="row"${on('voice')}><i class="ic">${ico('Mic')}</i><span><b>${t('Registra la voce', 'Record your voice')}</b><small>${t('Parli mentre guardi il video. Qui è finta.', 'Speak while you watch the video. Pretend here.')}</small></span></button>${s.d.voice.length ? `<p class="mute" style="padding:8px 4px 0">${t('Se registri sullo stesso punto, la voce nuova prende il posto di quella di prima.', 'Recording over the same spot replaces the earlier voice.')}</p>` : ''}`) : '');
  },
  after(k) {
    phone = k;
    const { s } = k, strip = k.find('.strip'), pip = k.find('.pip');
    k.find('[data-main]').replaceWith(main);
    pip.append(second);
    frame();
    if (s.recording) grow();
    const seek = (value) => { s.at = clamp(value, 0, total(s.d)); frame(); };

    // la striscia: si scorre; il pezzo scelto si sposta; i suoi bordi lo accorciano
    let mode, from, before, tapped;
    drag(strip, {
      start: ({ event }) => {
        if (s.recording) return false;
        tapped = event.target.closest('[data-clip]')?.dataset.clip;
        const edge = event.target.closest('[data-edge]')?.dataset.edge;
        mode = edge ? `edge-${edge}` : tapped && tapped === s.sel ? 'move' : 'scroll';
        from = s.at;
        before = JSON.stringify(s.d);
        if (s.play) { halt(); k.find('.main').innerHTML = ico('Play'); }
      },
      move: ({ dx }) => {
        if (Math.abs(dx) > 5) tapped = null;
        if (tapped) return;
        if (mode === 'scroll') return seek(from - dx / PX);
        const original = JSON.parse(before), over = original.b.find((b) => b.id === s.sel);
        const element = k.find(`[data-clip="${s.sel}"]`);
        if (mode === 'move') {
          const start = over ? over.at : starts(original)[original.a.findIndex((clip) => clip.id === s.sel)];
          element.style.left = `${(over ? clamp(start + dx / PX, 0, total(original) - over.len) : start + dx / PX) * PX}px`;
          for (const edge of k.body.querySelectorAll('.edge')) edge.hidden = true;
          if (over) { chosen(s).at = clamp(start + dx / PX, 0, Math.max(0, total(original) - over.len)); frame(); }
          return;
        }
        trim(original, mode, dx / PX);
        redraw();
      },
      end: ({ dx, event }, cancelled) => {
        if (tapped && !cancelled) { k.do('pick', tapped); tapped = null; return; }
        if (mode === 'scroll' && !s.play) return k.draw();
        if (mode === 'move' && !s.d.b.some((b) => b.id === s.sel)) {
          const at = starts(s.d), i = s.d.a.findIndex((clip) => clip.id === s.sel), clip = s.d.a[i], middle = at[i] + dx / PX + clip.len / 2;
          const rest = s.d.a.filter((other) => other !== clip);
          let to = 0, sum = 0;
          for (const other of rest) { if (middle > sum + other.len / 2) to++; sum += other.len; }
          rest.splice(to, 0, clip);
          s.d.a = rest;
        }
        if (cancelled) s.d = JSON.parse(before);
        if (JSON.stringify(s.d) !== before) { s.past.push(before); s.next = []; }
        fits(s);
        k.draw();
      },
    });
    // il tocco lo decide il trascinamento: il clic resta per la tastiera
    strip.addEventListener('click', (event) => { if (event.detail) event.stopPropagation(); });

    const trim = (original, side, delta) => {
      const over = original.b.find((b) => b.id === s.sel), clip = over ?? original.a.find((a) => a.id === s.sel), live = chosen(s);
      if (side === 'edge-end') live.len = clamp(clip.len + delta, SHORTEST, over ? Math.min(clip.max, total(original) - clip.at) : clip.max);
      else {
        // all'inizio si può riprendere quello che era stato tolto, finché ce n'è
        const cut = clamp(delta, Math.max(-clip.from, over ? -clip.at : -99), clip.len - SHORTEST);
        Object.assign(live, { from: clip.from + cut, len: clip.len - cut, max: clip.max - cut });
        if (over) live.at = clip.at + cut;
      }
    };
    // durante il trascinamento si spostano le strisce senza rifare lo schermo, così il dito non perde il bordo
    const redraw = () => {
      const at = starts(s.d);
      const put = (c, left) => { const e = k.find(`[data-clip="${c.id}"]`); e.style.left = `${left * PX}px`; e.style.width = `${c.len * PX - 2}px`; if (c.id === s.sel) { k.find('#edge-start').style.left = `${left * PX}px`; k.find('#edge-end').style.left = `${(left + c.len) * PX}px`; } };
      s.d.a.forEach((c, i) => put(c, at[i]));
      s.d.b.forEach((c) => put(c, c.at));
      k.body.querySelectorAll('.sound:not(.voice)').forEach((e, i) => { e.style.left = `${at[i] * PX}px`; e.style.width = `${s.d.a[i].len * PX - 2}px`; });
      s.at = clamp(s.at, 0, total(s.d));
      frame();
    };
    strip.addEventListener('keydown', (event) => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!way || s.recording) return;
      event.preventDefault();
      const edge = event.target.dataset.edge;
      if (!edge) return seek(s.at + way * .25);
      const old = JSON.stringify(s.d);
      trim(JSON.parse(old), `edge-${edge}`, way * .25);
      if (JSON.stringify(s.d) !== old) { s.past.push(old); s.next = []; }
      fits(s);
      k.draw();
    });

    const over = () => s.d.b.find((b) => s.at >= b.at && s.at < b.at + b.len);
    const put = (x, y) => Object.assign(over(), { x: clamp(x, .17, .83), y: clamp(y, .17, .83) });
    let held;
    drag(pip, {
      start: () => { if (s.recording || !over()) return false; const wasPlaying = s.play; halt(); if (wasPlaying) k.find('.main').innerHTML = ico('Play'); held = { x: over().x, y: over().y, d: JSON.stringify(s.d) }; },
      move: ({ dx, dy }) => { put(held.x + dx / 360, held.y + dy / 232); frame(); },
      end: () => { if (JSON.stringify(s.d) !== held.d) { s.past.push(held.d); s.next = []; } s.sel = over()?.id ?? s.sel; k.draw(); },
    });
    pip.addEventListener('keydown', (event) => {
      const way = { ArrowLeft: [-.04, 0], ArrowRight: [.04, 0], ArrowUp: [0, -.06], ArrowDown: [0, .06] }[event.key];
      if (!way || !over() || s.recording) return;
      event.preventDefault();
      save(s);
      put(over().x + way[0], over().y + way[1]);
      k.draw();
    });
  },
  // fuori dallo schermo non gira niente
  seen(k, visible) {
    if (visible || phone !== k || !k.s.play) return;
    if (k.s.recording) k.do('voice'); else { halt(); k.draw(); }
  },
};
export default editor;
