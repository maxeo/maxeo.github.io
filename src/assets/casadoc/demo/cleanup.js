// «Libera spazio»: si sceglie che cosa togliere e si vede lo spazio che si libera. I numeri sono finti.
import { ico, image, nav, number, on, status, t, top } from './kit.js';

const SLICES = [['video', 'Video', 'Videos', 8.4, '#F47230'], ['photo', 'Foto', 'Photos', 14.2, '#257DE0'], ['apps', 'Applicazioni', 'Apps', 12.8, '#8A6CF0'], ['file', 'Documenti e download', 'Documents and downloads', 3.1, '#F2A600'], ['trash', 'Cestino', 'Trash', 0, '#EC4647']];
const THINGS = [
  ['big', 'Film', 'video', 2.1, 'Ripresa del concerto.mp4', 'Concert recording.mp4', 'File grande · mai aperto da 8 mesi', 'Large file · not opened for 8 months'],
  ['twins', 'lake', 'photo', 1.2, 'Foto doppie', 'Duplicate photos', '214 copie: ne resta una di ognuna', '214 copies: one of each stays'],
  ['old', 'Save', 'file', 1.3, 'Vecchi download', 'Old downloads', '41 file, fermi da 6 mesi', '41 files, untouched for 6 months'],
  ['apk', 'App', 'file', .4, 'File di installazione', 'Installer files', '3 app già installate', '3 apps already installed'],
];
const TOTAL = 64;
const gb = (value) => `${number(value)} GB`;

export default {
  start: () => ({ picked: [], gone: [], trash: 0, freed: 0 }),
  act: {
    pick(s, id) { s.picked = s.picked.includes(id) ? s.picked.filter((x) => x !== id) : [...s.picked, id]; },
    remove(s, value, k) {
      const size = this.sum(s);
      s.trash += size;
      s.gone.push(...s.picked);
      s.picked = [];
      k.toast(t(`${gb(size)} nel cestino. Svuotalo per liberare lo spazio.`, `${gb(size)} in the trash. Empty it to free the space.`));
      k.find('.list').scrollTop = 0;
    },
    empty(s, value, k) {
      k.toast(t(`Hai liberato ${gb(s.trash)}.`, `You freed ${gb(s.trash)}.`));
      s.freed += s.trash;
      s.trash = 0;
    },
    again(s) { Object.assign(s, { picked: [], gone: [], trash: 0, freed: 0 }); },
    sum: (s) => THINGS.filter(([id]) => s.picked.includes(id)).reduce((total, thing) => total + thing[3], 0),
  },
  draw(s) {
    const slices = SLICES.map(([id, it, en, size, color]) => [id, t(it, en), id === 'trash' ? s.trash : size - THINGS.filter((thing) => thing[2] === id && s.gone.includes(thing[0])).reduce((total, thing) => total + thing[3], 0), color]);
    const used = slices.reduce((total, slice) => total + slice[2], 0) + 11.3;
    const left = THINGS.filter(([id]) => !s.gone.includes(id));
    const size = this.act.sum(s);
    return status + top(t('Pulizia', 'Clean up'), { back: false }) + `<div class="list" data-scroll="clean">
      <div class="card"><b style="font-size:20px;font-weight:600">${gb(TOTAL - used)} ${t('liberi', 'free')}</b><div class="mute">${t(`${gb(used)} usati su ${TOTAL}`, `${gb(used)} used of ${TOTAL}`)}${s.freed ? ` · ${t(`${gb(s.freed)} liberati`, `${gb(s.freed)} freed`)}` : ''}</div>
        <div class="pile" aria-hidden="true">${slices.map(([, , value, color]) => `<i style="flex:${value};background:${color}"></i>`).join('')}<i style="flex:11.3;background:var(--outline)"></i><i style="flex:${TOTAL - used}"></i></div>
        ${slices.map(([id, label, value, color]) => `<div class="slice"><i style="background:${color}"></i><span>${label}</span>${gb(value)}${id === 'trash' ? `<button type="button" class="btn" style="padding:0 14px"${on('empty')}${s.trash ? '' : ' disabled'}>${t('Svuota', 'Empty')}</button>` : ''}</div>`).join('')}</div>
      <div class="sec">${left.length ? t('Scegli che cosa togliere', 'Choose what to remove') : t('Tutto pulito', 'All clean')}</div>
      ${left.map(([id, icon, , value, it, en, more, moreEn]) => `<button type="button" class="row" role="checkbox" aria-checked="${s.picked.includes(id)}"${on('pick', id)}>${icon === 'lake' ? `<img class="ic" src="${image(icon)}" alt="">` : `<i class="ic">${ico(icon)}</i>`}<span><b>${t(it, en)}</b><small>${gb(value)} · ${t(more, moreEn)}</small></span><i class="box">${s.picked.includes(id) ? ico('Check') : ''}</i></button>`).join('')}
      ${left.length ? '' : `<button type="button" class="btn soft"${on('again')}>${t('Ricomincia', 'Start again')}</button>`}</div>`
      + (size ? `<div style="flex:none;padding:12px 16px 18px;background:var(--mid)"><button type="button" class="btn" style="width:100%"${on('remove')}>${ico('Trash')}${t(`Sposta nel cestino · ${gb(size)}`, `Move to trash · ${gb(size)}`)}</button></div>` : nav(1));
  },
};
