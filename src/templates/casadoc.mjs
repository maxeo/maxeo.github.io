import { en, enAttr, escapeHtml, externalLink } from './helpers.mjs';
import { renderLayout } from './layout.mjs';
import { SITE_URL, absoluteUrl } from './seo.mjs';

export const casadocPath = '/casadoc/';
const REPOSITORY = 'https://github.com/maxeo/casadoc';

// Le schermate vere dell'app (le rifà casa/casadoc-app/tools/screenshots, nel repository dell'app): 640 × 1422, quattro per scena,
// lingua e tema. `crop` dice che parte del telefono si vede nel riquadro: l'inizio o la fine dello schermo.
const SCENES = [
  { id: 'files', crop: 'start', title: 'Trova e riordina i file', text: 'Cartelle, preferiti e recenti, con le miniature. Tocchi un file e si apre: copi, sposti e comprimi dallo stesso posto.', titleEn: 'Find and sort your files', textEn: 'Folders, favorites and recent files, with thumbnails. Tap a file and it opens; copy, move and compress from the same place.', alt: 'Una cartella con foto, un PDF, un libro, un audio e un modello 3D', altEn: 'A folder with photos, a PDF, a book, an audio file and a 3D model' },
  { id: 'pdf', crop: 'end', title: 'Compila e firma i PDF', text: 'Metti il modulo fra i tuoi documenti, tocca i campi e firma col dito. L’originale resta com’è: si salva sempre una copia.', titleEn: 'Fill in and sign PDFs', textEn: 'Add the form to your documents, tap the fields and sign with your finger. The original stays as it is: you always save a copy.', alt: 'Un modulo PDF compilato e firmato', altEn: 'A PDF form, filled in and signed' },
  { id: 'photo', crop: 'end', title: 'Guarda le foto', text: 'Dal JPEG al RAW, a tutto schermo. Scorri di lato per vedere le altre foto della cartella.', titleEn: 'Look through photos', textEn: 'From JPEG to RAW, full screen. Swipe sideways to see the other photos in the folder.', alt: 'Una foto aperta a tutto schermo', altEn: 'A photo open in full screen' },
  { id: 'reading', crop: 'end', title: 'Ascolta un libro', text: 'Libri, PDF, documenti ed email letti con le voci del telefono, anche a schermo spento. La lettura si può salvare come audio.', titleEn: 'Listen to a book', textEn: 'Books, PDFs, documents and emails read by your phone’s voices, even with the screen off. You can save the reading as audio.', alt: 'Un libro letto ad alta voce, con la frase in corso evidenziata', altEn: 'A book being read aloud, with the current sentence highlighted' },
  { id: 'model', crop: 'end', title: 'Gira i modelli 3D', text: 'STL, 3MF, STEP e G-code si ruotano col dito. Vedi misure e volume, e puoi tagliarli per guardare dentro.', titleEn: 'Turn 3D models around', textEn: 'Rotate STL, 3MF, STEP and G-code with your finger. Check size and volume, or cut a model to look inside.', alt: 'Un faro in 3D, con le misure e i comandi per girarlo', altEn: 'A 3D lighthouse, with its size and the controls to turn it' },
  { id: 'document', crop: 'end', title: 'Tieni insieme gli appunti', text: 'Testo, caselle da spuntare, foto, registrazioni e allegati in un solo documento, nella tua libreria privata.', titleEn: 'Keep your notes together', textEn: 'Text, checklists, photos, recordings and attachments in one document, in your private library.', alt: 'Un documento con una foto, del testo e una lista di cose da fare', altEn: 'A document with a photo, some text and a to-do list' },
  { id: 'cleanup', crop: 'start', title: 'Libera spazio', text: 'Vedi che cosa occupa il telefono: file grandi, doppioni, vecchi download. Scegli tu che cosa togliere.', titleEn: 'Free up space', textEn: 'See what takes up your phone: large files, duplicates, old downloads. You choose what goes.', alt: 'La pagina Pulizia, con lo spazio occupato diviso per tipo', altEn: 'The Clean up page, with used space split by type' },
];
// Le scritte dell'anteprima animata: l'SVG inglese lo ricava la build da quello italiano.
const PREVIEW_TEXTS = [
  ['CasaDoc: si tocca un file nell\'elenco e accanto si apre un PDF, delle foto, un audio o un modello 3D', 'CasaDoc: tap a file in the list and a PDF, photos, an audio file or a 3D model opens next to it'],
  ['Tocchi un file e si apre lì', 'Tap a file and it opens right there'],
  ['Contratto', 'Contract'], ['3 pagine, da firmare', '3 pages to sign'],
  ['Vacanze al mare', 'Beach holiday'], ['3 foto', '3 photos'],
  ['Intervista', 'Interview'], ['24 minuti', '24 minutes'],
  ['Supporto', 'Stand'], ['Modello 3D', '3D model'],
];
export function englishPreview(svg) {
  return PREVIEW_TEXTS.reduce((result, [it, english]) => {
    const [before, after] = result.includes(`>${it}</text>`) ? [`>${it}</text>`, `>${english}</text>`] : [`aria-label="${it}"`, `aria-label="${english}"`];
    if (!result.includes(before)) throw new Error(`Scritta assente in preview.svg: ${it}`);
    return result.replace(before, after);
  }, svg);
}
// Le guide che si provano nella pagina: il motore e gli schermi sono quelli dell'app (src/assets/casadoc/guides, da tools/guides/export.mjs).
const GUIDES = [
  ['move', "Spostare un file", "Move a file"],
  ['search', "Cercare anche dentro i file", "Search inside files too"],
  ['zip', "Comprimere ed estrarre", "Compress and extract"],
  ['fill', "Compilare e firmare un modulo", "Fill in and sign a form"],
  ['split', "Dividere un PDF", "Split a PDF"],
  ['listen', "Ascoltare un libro", "Listen to a book"],
  ['retouch', "Ritoccare una foto", "Retouch a photo"],
  ['scan', "Scansionare un documento", "Scan a document"],
];
// Quello che le schermate non mostrano.
const MORE = [
  ['◉', 'Scanner', 'Un foglio diventa un PDF in cui si può cercare: il testo si riconosce sul telefono.', 'Scanner', 'A sheet of paper becomes a searchable PDF: text is recognized on the phone.'],
  ['♪', 'Video e audio', 'Sottotitoli, velocità, capitoli e timer di spegnimento. L’audio va avanti a schermo spento.', 'Video and audio', 'Subtitles, playback speed, chapters and a sleep timer. Audio keeps playing with the screen off.'],
  ['▤', 'Archivi e cestino', 'Apri ed estrai ZIP, 7z e RAR. Quello che elimini resta nel cestino per 30 giorni.', 'Archives and trash', 'Open and extract ZIP, 7z and RAR. What you delete stays in the trash for 30 days.'],
  ['●', 'Registra e monta i video', 'Anche con due fotocamere insieme. Tagli, effetti, testo e musica, e l’originale resta com’è.', 'Record and edit videos', 'Even with two cameras at once. Cuts, effects, text and music, and the original stays as it is.'],
  ['◫', 'PDF dalle foto', 'Trova il foglio nella foto, lo raddrizza e toglie le ombre. Vedi ogni pagina come uscirà.', 'PDFs from photos', 'It finds the sheet in the photo, straightens it and removes shadows. You see every page as it will come out.'],
  ['☁', 'Drive, NAS e server', 'Google Drive, WebDAV, SFTP, SMB e S3 accanto alle cartelle del telefono: apri, copi e salvi anche lì.', 'Drive, NAS and servers', 'Google Drive, WebDAV, SFTP, SMB and S3 next to your phone’s folders: open, copy and save there too.'],
];
const FORMATS = ['PDF', 'DOCX', 'XLSX', 'PPTX', 'ODT', 'EPUB', 'MOBI', 'CBZ', 'ZIP', '7Z', 'RAR', 'ISO', 'JPG', 'HEIC', 'RAW', 'PSD', 'SVG', 'MP4', 'MKV', 'MP3', 'FLAC', 'STL', '3MF', 'STEP', 'GLB', 'GCODE', 'DXF', 'EML', 'MD', 'JSON', 'SQLite', 'GPX', 'APK'];

// Quattro immagini, se ne vede una: la sceglie il CSS da lingua e tema, e il browser scarica solo quella (le altre, nascoste e `lazy`, no).
function renderPhone({ id, alt, altEn }, first) {
  const images = ['it', 'en'].flatMap((lang) => ['dark', 'light'].map((theme) => `<img class="screen-${lang}-${theme}" src="../assets/casadoc/screens/${id}-${lang}-${theme}.webp" alt="${escapeHtml(lang === 'it' ? alt : altEn)}" width="640" height="1422" loading="lazy" decoding="async">`));
  // la prima si vede subito: quella giusta si chiede senza aspettare l'impaginazione
  const now = first ? "<script>for(const i of document.currentScript.parentNode.querySelectorAll('img'))if(getComputedStyle(i).display!=='none'){i.fetchPriority='high';i.loading='eager'}</script>" : '';
  return `<div class="phone">${images.join('')}${now}</div>`;
}

export function renderCasadoc({ profile }) {
  const translated = (html, htmlEn) => html.replace(/^<a /, `<a${en(htmlEn)} `);
  const arrow = '<span aria-hidden="true">←</span>';
  const description = 'CasaDoc è un gestore di file per Android con i visori già dentro: PDF, documenti, libri, foto, video, audio, archivi e modelli 3D. Gratis e senza pubblicità.';
  const descriptionEn = 'CasaDoc is an Android file manager with the viewers built in: PDFs, documents, books, photos, video, audio, archives and 3D models. Free, with no ads.';
  const body = `<section class="project-hero app-hero">
    <div class="reveal">
      <a class="back-link" href="../#in-evidenza"${en(`${arrow} Featured projects`)}>${arrow} Progetti in evidenza</a>
      <div class="app-title"><img src="../assets/casadoc/icon.svg" width="112" height="112" alt=""><div><p class="eyebrow"${en('<span class="status-dot" aria-hidden="true"></span>Android app · open source')}><span class="status-dot" aria-hidden="true"></span>App Android · codice aperto</p><h1>CasaDoc<span class="heading-mark">.</span></h1></div></div>
      <p class="project-lede"${en('Tap a file and it opens right there. CasaDoc is a file manager with the viewers built in, plus a private library for your notes, recordings and documents.')}>Tocchi un file e si apre lì. CasaDoc è un gestore di file con i visori già dentro, più una libreria privata per appunti, registrazioni e documenti.</p>
      <div class="project-actions">${translated(externalLink(`${REPOSITORY}/releases/latest`, 'Scarica l’app ↗', 'button button-primary'), 'Download the app ↗')}${translated(externalLink(REPOSITORY, 'Codice su GitHub ↗', 'button button-secondary'), 'Code on GitHub ↗')}</div>
      <p class="demo-note"${en('For Android 10 or later. Free, no ads, no account.')}>Per Android 10 o successivo. Gratis, senza pubblicità e senza account.</p>
    </div>
    <figure class="project-figure app-figure reveal" style="--d:2"><img src="../assets/casadoc/preview.svg" alt="In CasaDoc si tocca un file nell’elenco e accanto si apre: un PDF, delle foto, un audio, un modello 3D"${enAttr('alt', 'In CasaDoc you tap a file in the list and it opens next to it: a PDF, photos, an audio file, a 3D model')}${enAttr('src', '../assets/casadoc/preview-en.svg')} width="944" height="600" decoding="async"></figure>
  </section>

  <section class="section" aria-labelledby="app-try" data-guide-demo="../assets/casadoc/guides/">
    <div class="app-try reveal">
      <div class="app-try-text">
        <h2 id="app-try"${en('Try it here<span class="accent-dot">.</span>')}>Provalo qui<span class="accent-dot">.</span></h2>
        <p${en('Pick something and watch how it’s done. Touch the phone to carry on yourself.')}>Scegli una cosa e guarda come si fa. Tocca il telefono e vai avanti tu.</p>
        <div class="app-try-list" role="group" aria-labelledby="app-try">${GUIDES.map(([id, title, titleEn]) => `<button type="button" data-guide="${id}" aria-pressed="false"${en(escapeHtml(titleEn))}>${escapeHtml(title)}</button>`).join('')}</div>
      </div>
      <div class="app-try-stage">
        <div class="app-try-phone" data-guide-phone></div>
        <p class="app-try-say" data-guide-say aria-live="polite"></p>
        <div class="app-try-controls" hidden data-guide-controls>
          <button type="button" data-guide-cmd="prev" aria-label="Passo prima"${enAttr('aria-label', 'Previous step')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
          <button type="button" class="is-main" data-guide-cmd="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg></button>
          <button type="button" data-guide-cmd="next" aria-label="Passo dopo"${enAttr('aria-label', 'Next step')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
        </div>
      </div>
    </div>
    <script defer src="../assets/casadoc/guide-demo.js"></script>
  </section>

  <section class="section" aria-labelledby="app-features">
    <div class="section-heading reveal"><h2 id="app-features"${en('One app for your files<span class="accent-dot">.</span>')}>Una sola app per i file<span class="accent-dot">.</span></h2></div>
    <div class="app-scenes">${SCENES.map((scene, index) => `<article class="app-scene is-${scene.crop} reveal"><div class="app-scene-text"><h3${en(scene.titleEn)}>${escapeHtml(scene.title)}</h3><p${en(scene.textEn)}>${escapeHtml(scene.text)}</p></div><div class="app-scene-window">${renderPhone(scene, index === 0)}</div></article>`).join('')}</div>
    <div class="app-grid">${MORE.map(([symbol, title, text, titleEn, textEn], index) => `<article class="content-panel reveal" style="--d:${index}"><span class="app-symbol" aria-hidden="true">${symbol}</span><h3${en(titleEn)}>${escapeHtml(title)}</h3><p${en(textEn)}>${escapeHtml(text)}</p></article>`).join('')}</div>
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
