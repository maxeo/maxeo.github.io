// «Trova e riordina i file»: una cartella con dati finti. L'elenco scorre, i file si aprono, si torna indietro.
import { button, ico, image, nav, on, status, t, top } from './kit.js';
import { page } from './pdf.js';

const FILES = [
  { id: 'photos', icon: 'Folder', name: () => t('Foto', 'Photos'), kb: 0, day: 18, kind: 'folder' },
  { id: 'lighthouse', name: () => t('Faro al tramonto.jpg', 'Lighthouse at sunset.jpg'), kb: 213, day: 16, kind: 'photo' },
  { id: 'recipe', icon: 'Document', name: () => 'Focaccia.md', kb: .2, day: 12, kind: 'note' },
  { id: 'form', icon: 'Document', name: () => t('Iscrizione laboratorio.pdf', 'Workshop sign-up.pdf'), kb: 46, day: 17, kind: 'pdf' },
  { id: 'costs', icon: 'Document', name: () => t('Spese.csv', 'Expenses.csv'), kb: .3, day: 11, kind: 'table' },
  { id: 'lake', name: () => t('Lago rosa.jpg', 'Pink lake.jpg'), kb: 239, day: 18, kind: 'photo' },
  { id: 'book', icon: 'Book', name: () => t('I promessi sposi.epub', 'Alice in Wonderland.epub'), kb: 168, day: 9, kind: 'elsewhere' },
  { id: 'model', icon: 'Cube', name: () => t('Faro.3mf', 'Lighthouse.3mf'), kb: 34, day: 16, kind: 'elsewhere' },
  { id: 'archive', icon: 'Archive', name: () => t('Foto da stampare.zip', 'Photos to print.zip'), kb: 610, day: 18, kind: 'folder' },
];
const INSIDE = {
  photos: [['dunes', 'Dune.jpg', 'Dunes.jpg', 188], ['meadow', 'Prato in fiore.jpg', 'Meadow in bloom.jpg', 231], ['aurora', 'Notte verde.jpg', 'Green night.jpg', 201]],
  archive: [['mountains', 'Monti al mattino.jpg', 'Morning mountains.jpg', 254], ['aurora', 'Notte verde.jpg', 'Green night.jpg', 201], ['lighthouse', 'Faro al tramonto.jpg', 'Lighthouse at sunset.jpg', 213]],
};
const SORTS = [
  { say: () => t('Ordinati per nome', 'Sorted by name'), by: (a, b) => a.name().localeCompare(b.name()) },
  { say: () => t('Prima i più recenti', 'Newest first'), by: (a, b) => b.day - a.day },
  { say: () => t('Prima i più grandi', 'Largest first'), by: (a, b) => b.kb - a.kb },
];
const day = (value) => new Intl.DateTimeFormat(t('it', 'en'), { day: 'numeric', month: 'short' }).format(new Date(2026, 11, value));
const size = (kb) => kb < 1 ? `${kb * 1000} byte` : `${kb} kB`;
const row = (id, icon, name, detail, act, amber) => `<button type="button" class="row"${on(act, id)}>${icon ? `<i class="ic${amber ? ' a' : ''}">${ico(icon)}</i>` : `<img class="ic" src="${image(id)}" alt="">`}<span><b>${name}</b><small>${detail}</small></span></button>`;

const note = () => `<div class="list doc" data-scroll="note" tabindex="0"><h4>Focaccia</h4><ul>${t(['500 g di farina', '350 g d’acqua', '10 g di sale', '4 g di lievito'], ['500 g flour', '350 g water', '10 g salt', '4 g yeast']).map((x) => `<li>${x}</li>`).join('')}</ul><h5>${t('Come si fa', 'Method')}</h5><ol>${t(['Impasta e lascia riposare due ore.', 'Stendi nella teglia con l’olio.', 'Inforna a 230° per 20 minuti.'], ['Knead and let it rest for two hours.', 'Spread it in an oiled tray.', 'Bake at 230 °C for 20 minutes.']).map((x) => `<li>${x}</li>`).join('')}</ol></div>`;
const table = () => {
  const rows = t([['Voce', 'Giorni', 'Totale'], ['Traghetto', 1, '24,00'], ['Bicicletta', 3, '36,00'], ['Stanza', 3, '174,00'], ['Museo del mare', 1, '7,50']], [['Item', 'Days', 'Total'], ['Ferry', 1, '24.00'], ['Bicycle', 3, '36.00'], ['Room', 3, '174.00'], ['Sea museum', 1, '7.50']]);
  return `<div class="list" data-scroll="table"><table>${rows.map((cells, index) => `<tr>${cells.map((cell) => index ? `<td>${cell}</td>` : `<th scope="col">${cell}</th>`).join('')}</tr>`).join('')}</table></div>`;
};

export default {
  start: () => ({ open: [], sort: 0 }),
  act: {
    open(s, id) { s.open.push(id); },
    photo(s, id) { s.open.push(`photo:${id}`); },
    back(s, value, k) {
      if (s.open.length) s.open.pop();
      else { k.toast(t('Sei già nella prima cartella.', 'You are already in the first folder.')); return false; }
    },
    sort(s, value, k) { s.sort = (s.sort + 1) % SORTS.length; k.toast(SORTS[s.sort].say()); },
    // il libro e il modello hanno un riquadro loro
    go(s, id) {
      const target = document.querySelector(`[data-demo="${id}"]`);
      target?.scrollIntoView({ block: 'start' });
      return false;
    },
  },
  draw(s) {
    const id = s.open.at(-1);
    if (!id) {
      const rows = [...FILES].sort((a, b) => (b.id === 'photos') - (a.id === 'photos') || SORTS[s.sort].by(a, b));
      return status + top(t('Costa dei fari', 'Lighthouse coast'), { end: button('sort', 'Sort', t('Cambia ordine', 'Change order')) })
        + `<div class="crumb" aria-hidden="true"><b>${t('Memoria interna', 'Internal storage')}</b>${ico('Right', 14)}${t('Costa dei fari', 'Lighthouse coast')}</div><div class="list" data-scroll="files">${rows.map((f) => row(f.id, f.icon, f.name(), `${f.kb ? size(f.kb) : t('Cartella', 'Folder')} · ${day(f.day)}`, f.kind === 'photo' ? 'photo' : 'open', f.icon === 'Archive')).join('')}</div>${nav(1)}`;
    }
    if (id.startsWith('photo:')) {
      const name = id.slice(6);
      const found = Object.values(INSIDE).flat().find(([key]) => key === name);
      const title = found ? t(found[1], found[2]) : FILES.find((f) => f.id === name).name();
      return `<div class="full">${status}${top(title)}<img src="${image(name)}" alt="${title}" style="flex:1;min-height:0;width:100%;object-fit:contain"></div>`;
    }
    const file = FILES.find((f) => f.id === id);
    const head = status + top(file.name());
    if (file.kind === 'folder') return head + `<div class="list" data-scroll="${id}">${INSIDE[id].map(([key, it, en, kb]) => row(key, null, t(it, en), `${kb} kB · ${day(18)}`, 'photo')).join('')}</div>${nav(1)}`;
    if (file.kind === 'note') return head + note();
    if (file.kind === 'table') return head + table();
    if (file.kind === 'pdf') return head + `<div class="desk" data-scroll="pdf" tabindex="0">${page()}</div>`;
    return head + `<div class="go"><i class="ic" style="width:72px;height:72px">${ico(file.icon, 36)}</i><p>${id === 'book' ? t('Un libro da leggere o ascoltare.', 'A book to read or listen to.') : t('Un modello 3D da girare e tagliare.', 'A 3D model to turn and cut.')}</p><button type="button" class="btn"${on('go', id)}>${t('Provalo nel suo riquadro', 'Try it in its own box')}</button></div>`;
  },
};
