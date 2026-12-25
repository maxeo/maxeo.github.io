import { en, escapeHtml, externalLink } from './helpers.mjs';
import { renderLayout } from './layout.mjs';
import { SITE_URL, absoluteUrl } from './seo.mjs';

export const casadocPath = '/casadoc/';
const REPOSITORY = 'https://github.com/maxeo/casadoc';

// Che cosa fa l'app pubblicata: titolo e testo in italiano, poi in inglese.
const FEATURES = [
  ['▤', 'Gestore di file', 'Cartelle, schede SD, preferiti e recenti. Copia, sposta, comprime ed estrae; quello che elimini resta nel cestino per 30 giorni.', 'File manager', 'Folders, SD cards, favorites and recent files. It copies, moves, compresses and extracts; what you delete stays in the trash for 30 days.'],
  ['✎', 'PDF', 'Si leggono, si compilano e si firmano col dito. Le pagine si ruotano, si spostano e si tolgono, sempre su una copia.', 'PDF', 'Read them, fill them in and sign with your finger. Rotate, move and remove pages, always on a copy.'],
  ['◉', 'Scanner', 'Un foglio diventa un PDF in cui si può cercare: il testo si riconosce sul telefono.', 'Scanner', 'A sheet of paper becomes a searchable PDF: text is recognized on the phone.'],
  ['♪', 'Foto, video e audio', 'Anche RAW, sottotitoli, capitoli e timer di spegnimento. L’audio va avanti a schermo spento.', 'Photos, video and audio', 'RAW photos, subtitles, chapters and a sleep timer too. Audio keeps playing with the screen off.'],
  ['◫', 'Lettura ad alta voce', 'PDF, libri, documenti ed email letti con le voci del telefono, o salvati come file audio.', 'Read aloud', 'PDFs, books, documents and emails read by your phone’s voices, or saved as audio files.'],
  ['✓', 'I tuoi documenti', 'Una libreria privata con appunti, caselle da spuntare, foto e registrazioni, separata dal resto del telefono.', 'Your documents', 'A private library for notes, checklists, photos and recordings, separate from the rest of your phone.'],
];
const FORMATS = ['PDF', 'DOCX', 'XLSX', 'PPTX', 'ODT', 'EPUB', 'MOBI', 'CBZ', 'ZIP', '7Z', 'RAR', 'ISO', 'JPG', 'HEIC', 'RAW', 'PSD', 'SVG', 'MP4', 'MKV', 'MP3', 'FLAC', 'STL', '3MF', 'STEP', 'GLB', 'GCODE', 'DXF', 'EML', 'MD', 'JSON', 'SQLite', 'GPX', 'APK'];

export function renderCasadoc({ profile }) {
  const translated = (html, htmlEn) => html.replace(/^<a /, `<a${en(htmlEn)} `);
  const arrow = '<span aria-hidden="true">←</span>';
  const description = 'CasaDoc è un gestore di file per Android con i visori già dentro: PDF, documenti, libri, foto, video, audio, archivi e modelli 3D. Gratis e senza pubblicità.';
  const descriptionEn = 'CasaDoc is an Android file manager with the viewers built in: PDFs, documents, books, photos, video, audio, archives and 3D models. Free, with no ads.';
  const body = `<section class="project-hero reveal">
    <a class="back-link" href="../#in-evidenza"${en(`${arrow} Featured projects`)}>${arrow} Progetti in evidenza</a>
    <div class="app-title"><img src="../assets/casadoc/icon.svg" width="112" height="112" alt=""><div><p class="eyebrow"${en('<span class="status-dot" aria-hidden="true"></span>Android app · open source')}><span class="status-dot" aria-hidden="true"></span>App Android · codice aperto</p><h1>CasaDoc<span class="heading-mark">.</span></h1></div></div>
    <p class="project-lede"${en('Tap a file and it opens right there. CasaDoc is a file manager with the viewers built in, plus a private library for your notes, recordings and documents.')}>Tocchi un file e si apre lì. CasaDoc è un gestore di file con i visori già dentro, più una libreria privata per appunti, registrazioni e documenti.</p>
    <div class="project-actions">${translated(externalLink(`${REPOSITORY}/releases/latest`, 'Scarica l’app ↗', 'button button-primary'), 'Download the app ↗')}${translated(externalLink(REPOSITORY, 'Codice su GitHub ↗', 'button button-secondary'), 'Code on GitHub ↗')}</div>
    <p class="demo-note"${en('For Android 10 or later. Free, no ads, no account.')}>Per Android 10 o successivo. Gratis, senza pubblicità e senza account.</p>
  </section>
  <figure class="project-figure app-figure reveal"><img src="../assets/casadoc/preview.svg" alt="In CasaDoc si tocca un file nell’elenco e accanto si apre: un PDF, delle foto, un audio, un modello 3D" width="944" height="600" decoding="async"></figure>

  <section class="section" aria-labelledby="app-features">
    <div class="section-heading reveal"><h2 id="app-features"${en('One app for your files<span class="accent-dot">.</span>')}>Una sola app per i file<span class="accent-dot">.</span></h2></div>
    <div class="app-grid">${FEATURES.map(([symbol, title, text, titleEn, textEn], index) => `<article class="content-panel reveal" style="--d:${index % 3}"><span class="app-symbol" aria-hidden="true">${symbol}</span><h3${en(titleEn)}>${escapeHtml(title)}</h3><p${en(textEn)}>${escapeHtml(text)}</p></article>`).join('')}</div>
  </section>

  <section class="section" aria-labelledby="app-formats">
    <div class="section-heading reveal"><h2 id="app-formats"${en('What it opens<span class="accent-dot">.</span>')}>Che cosa apre<span class="accent-dot">.</span></h2><p${en('These and many more.')}>Questi e molti altri.</p></div>
    <div class="topic-list reveal">${FORMATS.map((name) => `<span class="topic-chip">${name}</span>`).join('')}</div>
  </section>

  <section class="about reveal" id="privacy" aria-labelledby="app-privacy">
    <img class="app-privacy-mark" src="../assets/casadoc/icon.svg" width="96" height="96" alt="">
    <div><p class="eyebrow">Privacy</p><h2 id="app-privacy"${en('Your files stay yours.')}>I tuoi file restano tuoi.</h2><p${en('CasaDoc sends us nothing: no usage statistics, no tracking. What you open, write or record stays on your phone until you decide to share it.')}>CasaDoc non ci manda niente: nessuna statistica d’uso, nessun tracciamento. Quello che apri, scrivi o registri resta sul telefono finché non decidi tu di condividerlo.</p><p><a class="text-link" data-policy-link href="./privacy/"${en('Read the privacy policy <span aria-hidden="true">→</span>')} data-en-href="./privacy/en/">Leggi l’informativa sulla privacy <span aria-hidden="true">→</span></a></p></div>
  </section>`;
  return renderLayout({
    title: 'CasaDoc — gestore di file e documenti per Android',
    titleEn: 'CasaDoc — file manager and documents for Android',
    description,
    descriptionEn,
    body,
    base: '../',
    canonicalUrl: absoluteUrl(casadocPath),
    image: profile.avatar_url,
    jsonLd: [{
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'CasaDoc',
      description,
      url: absoluteUrl(casadocPath),
      operatingSystem: 'Android 10+',
      applicationCategory: 'UtilitiesApplication',
      downloadUrl: `${REPOSITORY}/releases/latest`,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
      author: { '@id': `${SITE_URL}/#person` },
    }],
    links: profile.links,
  });
}
