import { en, enAttr, escapeHtml, externalLink } from './helpers.mjs';
import { renderLayout } from './layout.mjs';
import { SITE_URL, absoluteUrl } from './seo.mjs';

export const casadocPath = '/casadoc/';
const REPOSITORY = 'https://github.com/maxeo/casadoc';

// L'anteprima su Google Play: i collegamenti dei tre passi stanno solo qui.
const PREVIEW = {
  // Alla pagina «Informazioni», passando dall'accesso: quella principale, a chi non è iscritto, dice solo che manca l'autorizzazione.
  group: 'https://accounts.google.com/ServiceLogin?passive=true&continue=https://groups.google.com/g/casadoc-anteprima/about',
  test: 'https://play.google.com/apps/testing/net.maxeo.casadoc',
  store: 'https://play.google.com/store/apps/details?id=net.maxeo.casadoc',
};
const STEPS = [
  ['Entra nel gruppo Google', 'Tocca «Iscriviti al gruppo» e conferma. Serve solo per il test e lo lasci quando vuoi; il tuo indirizzo lo vede solo chi gestisce il gruppo.', 'Entra nel gruppo', PREVIEW.group, 'Join the Google group', 'Tap “Join group” and confirm. It is only for the test, and you can leave whenever you like; only the group owner sees your address.', 'Join the group'],
  ['Accetta il test', 'Tocca «Diventa un tester» nella pagina di Google Play.', 'Accetta il test', PREVIEW.test, 'Accept the test', 'Tap “Become a tester” on the Google Play page.', 'Accept the test'],
  ['Installa l’app', 'Dal Play Store, come tutte le altre. Può volerci qualche minuto prima che compaia.', 'Apri il Play Store', PREVIEW.store, 'Install the app', 'From the Play Store, like any other app. It may take a few minutes to show up.', 'Open the Play Store'],
];
// I telefoni da provare: [id] è il modulo in src/assets/casadoc/demo e l'immagine in stills/ che si vede finché non è pronto (o senza script).
// Con `draft` il riquadro è preparato ma non esce nella pagina.
const DEMOS = [
  { id: 'files', title: 'Trova e riordina i file', text: 'Scorri la cartella e tocca un file: si apre lì, senza cambiare app.', titleEn: 'Find and sort your files', textEn: 'Scroll the folder and tap a file: it opens right there, without switching apps.', alt: 'Una cartella con foto, un PDF, un libro e un modello 3D', altEn: 'A folder with photos, a PDF, a book and a 3D model' },
  { id: 'pdf', title: 'Compila e firma i PDF', text: 'Scrivi nei campi, spunta le caselle e firma col dito. L’originale resta com’è.', titleEn: 'Fill in and sign PDFs', textEn: 'Type in the fields, tick the boxes and sign with your finger. The original stays as it is.', alt: 'Un modulo PDF da compilare e firmare', altEn: 'A PDF form to fill in and sign' },
  { id: 'book', title: 'Ascolta un libro', text: 'Le voci del telefono leggono libri, PDF ed email. Qui la voce non c’è, ma il segno avanza.', titleEn: 'Listen to a book', textEn: 'Your phone’s voices read books, PDFs and emails. There is no voice here, but the highlight moves along.', alt: 'Un libro letto ad alta voce, con la parola in corso evidenziata', altEn: 'A book being read aloud, with the current word highlighted' },
  { id: 'video', title: 'Monta i video', text: 'Taglia, sposta, sovrapponi, aggiungi effetti. E adesso registri la tua voce sopra il video.', titleEn: 'Edit your videos', textEn: 'Cut, move, overlay, add effects. And now you can record your voice over the video.', alt: 'L’editor video, con l’anteprima e la striscia del montaggio', altEn: 'The video editor, with the preview and the timeline' },
  { id: 'camera', title: 'Registra e scatta', text: 'Rallentatore, comandi manuali e raffica. Gira le pale al rallentatore, o tieni premuto lo scatto.', titleEn: 'Record and take photos', textEn: 'Slow motion, manual controls and bursts. Film the windmill in slow motion, or hold the shutter.', alt: 'La fotocamera davanti a un mulino a vento disegnato', altEn: 'The camera in front of a drawn windmill' },
  { id: 'model', title: 'Gira i modelli 3D', text: 'STL, 3MF, STEP e G-code si ruotano col dito. Con «Taglio» guardi dentro.', titleEn: 'Turn 3D models around', textEn: 'Rotate STL, 3MF, STEP and G-code with your finger. Use “Cut” to look inside.', alt: 'Un faro in 3D, con i comandi per girarlo', altEn: 'A 3D lighthouse, with the controls to turn it' },
  { id: 'notes', title: 'Tieni insieme gli appunti', text: 'Testo, caselle, foto e registrazioni in un solo documento, nella tua libreria privata.', titleEn: 'Keep your notes together', textEn: 'Text, checklists, photos and recordings in one document, in your private library.', alt: 'Un documento con una foto, del testo e una lista di cose da fare', altEn: 'A document with a photo, some text and a to-do list' },
  { id: 'photo', title: 'Guarda le foto', text: 'Dal JPEG al RAW. Scorri di lato, tocca due volte per ingrandire.', titleEn: 'Look through photos', textEn: 'From JPEG to RAW. Swipe sideways, double-tap to zoom in.', alt: 'Una foto aperta a tutto schermo', altEn: 'A photo open in full screen' },
  { id: 'cleanup', title: 'Libera spazio', text: 'File grandi, doppioni, vecchi download. Scegli tu che cosa togliere.', titleEn: 'Free up space', textEn: 'Large files, duplicates, old downloads. You choose what goes.', alt: 'La pagina Pulizia, con lo spazio occupato diviso per tipo', altEn: 'The Clean up page, with used space split by type' },
  // L'editor di foto non esiste ancora: per pubblicarlo servono demo/retouch.js e le due immagini, poi si toglie `draft`.
  { id: 'retouch', draft: true, title: 'Ritocca le foto', text: '', titleEn: 'Retouch photos', textEn: '', alt: '', altEn: '' },
];
// Quello che i riquadri non mostrano.
const MORE = [
  ['Scontorna', 'Tocchi il soggetto di una foto e cambi lo sfondo: trasparente, un colore, un’altra foto o sfocato. Tutto sul telefono.', 'Cut out', 'Tap the subject of a photo and change the background: transparent, a color, another photo or blurred. All on the phone.'],
  ['Nascondi i dati', 'Trova telefoni, email, IBAN, carte e volti in una foto: scegli tu che cosa coprire, in una copia nuova.', 'Hide data', 'Finds phone numbers, emails, IBANs, cards and faces in a photo: you choose what to cover, in a new copy.'],
  ['Crea un video', 'Scegli foto, riprese e musica e il video è già montato, coi tagli a tempo. Poi puoi continuare a modificarlo.', 'Create a video', 'Pick photos, clips and music and the video is already edited, with cuts on the beat. Then you can keep working on it.'],
  ['Dal computer', 'Nel browser, sulla stessa rete e senza cavo: apri i file, carichi cartelle intere e modifichi testi, foto, video e audio. Decidi tu chi entra. Il collegamento non è cifrato: solo su reti di cui ti fidi.', 'From your computer', 'In the browser, on the same network and with no cable: open files, upload whole folders, and edit texts, photos, videos and audio. You choose who gets in. The connection is not encrypted: only use networks you trust.'],
  ['Da un altro telefono', 'Su un altro telefono o un tablet il browser mostra l’app intera. Cassaforte, impostazioni, copie di sicurezza, fotocamera e microfono restano solo sul tuo.', 'From another phone', 'On another phone or a tablet, the browser shows the whole app. The vault, settings, backups, camera and microphone stay only on yours.'],
  ['Editor audio', 'Taglia, unisci, cambia la velocità senza cambiare la voce, togli le pause e aggiungi un sottofondo. L’originale non si tocca.', 'Audio editor', 'Cut, join, change the speed without changing the voice, remove pauses and add background music. The original is never touched.'],
  ['Cassaforte', 'Una cartella cifrata che si apre con l’impronta, il volto o il PIN del telefono. Con il codice di recupero si apre anche su un altro telefono. Se vuoi, non compare in screenshot e registrazioni dello schermo.', 'Vault', 'An encrypted folder that opens with your fingerprint, face or the phone’s PIN. With the recovery code it opens on another phone too. You can also keep it out of screenshots and screen recordings.'],
  ['Copie automatiche', 'Ogni giorno, settimana o mese, in una cartella o sul tuo NAS. Ognuna viene riletta e controllata.', 'Automatic backups', 'Every day, week or month, to a folder or your NAS. Each one is read back and checked.'],
  ['Editor di foto', 'Livelli, gruppi, maschere, testo e filtri. Apre e salva i file PSD, GIMP e Krita coi loro livelli.', 'Photo editor', 'Layers, groups, masks, text and filters. Opens and saves PSD, GIMP and Krita files with their layers.'],
  ['Codici', 'Leggi i codici con la fotocamera e creane di tuoi: QR, codici a barre, il Wi-Fi di casa o un contatto della rubrica.', 'Codes', 'Read codes with the camera and make your own: QR codes, barcodes, your home Wi-Fi or a person from your contacts.'],
  ['Testo dei PDF', 'Tieni premuta una parola per copiare il testo o ascoltarlo da lì. Vale anche per le pagine scansionate, quando il testo è riconosciuto.', 'Text in PDFs', 'Touch and hold a word to copy the text or listen from there. It works on scanned pages too, once their text is recognized.'],
  ['Scanner', 'Un foglio diventa un PDF in cui si può cercare. Il testo si riconosce sul telefono.', 'Scanner', 'A sheet of paper becomes a searchable PDF. Text is recognized on the phone.'],
  ['Conversioni', 'Foto, documenti, audio e video in altri formati. «Mostra nella cartella» ti porta al file nuovo.', 'Conversions', 'Photos, documents, audio and video in other formats. “Show in folder” takes you to the new file.'],
  ['Archivi e cestino', 'Apri ed estrai ZIP, 7z e RAR. Quello che elimini resta nel cestino per 30 giorni.', 'Archives and trash', 'Open and extract ZIP, 7z and RAR. What you delete stays in the trash for 30 days.'],
  ['Video e audio', 'Sottotitoli, velocità, capitoli e timer di spegnimento, anche a schermo spento.', 'Video and audio', 'Subtitles, playback speed, chapters and a sleep timer, even with the screen off.'],
  ['Drive, NAS e server', 'Google Drive, WebDAV, SFTP, SMB e S3 accanto alle cartelle del telefono.', 'Drive, NAS and servers', 'Google Drive, WebDAV, SFTP, SMB and S3 next to your phone’s folders.'],
];
const FORMATS = ['PDF', 'DOCX', 'XLSX', 'PPTX', 'ODT', 'EPUB', 'MOBI', 'CBZ', 'ZIP', '7Z', 'RAR', 'ISO', 'JPG', 'HEIC', 'RAW', 'PSD', 'SVG', 'MP4', 'MKV', 'MP3', 'FLAC', 'STL', '3MF', 'STEP', 'GLB', 'GCODE', 'DXF', 'EML', 'MD', 'JSON', 'SQLite', 'GPX', 'APK'];

// Il telefono in cima è una schermata vera dell'app (640 × 1422). Quattro immagini, se ne vede una: la sceglie il CSS da lingua e tema, e il
// browser scarica solo quella (le altre, nascoste e `lazy`, no). Quella giusta si chiede subito, senza aspettare l'impaginazione.
function renderPhone() {
  const images = ['it', 'en'].flatMap((lang) => ['dark', 'light'].map((theme) => `<img class="screen-${lang}-${theme}" src="../assets/casadoc/screens/files-${lang}-${theme}.webp" alt="${lang === 'it' ? 'CasaDoc con una cartella aperta' : 'CasaDoc with a folder open'}" width="640" height="1422" loading="lazy" decoding="async">`));
  return `<div class="phone">${images.join('')}<script>for(const i of document.currentScript.parentNode.querySelectorAll('img'))if(getComputedStyle(i).display!=='none'){i.fetchPriority='high';i.loading='eager'}</script></div>`;
}
function renderDemo({ id, title, text, titleEn, textEn, alt, altEn }) {
  const still = (lang, label) => `<img class="still-${lang}" src="../assets/casadoc/stills/${id}-${lang}.webp" alt="${escapeHtml(label)}" width="600" height="1167" loading="lazy" decoding="async">`;
  return `<article class="app-demo" data-demo="${id}"><div class="app-demo-text"><h3${en(titleEn)}>${escapeHtml(title)}</h3><p${en(textEn)}>${escapeHtml(text)}</p></div><div class="app-demo-phone"><div data-demo-phone>${still('it', alt)}${still('en', altEn)}</div></div></article>`;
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
      <div class="project-actions"><a class="button button-primary" href="#anteprima"${en('Join the preview')}>Partecipa all’anteprima</a>${translated(externalLink(REPOSITORY, 'GitHub ↗', 'button button-secondary'), 'GitHub ↗')}</div>
      <p class="demo-note"${en('For Android 10 or later. Free, no ads, no account.')}>Per Android 10 o successivo. Gratis, senza pubblicità e senza account.</p>
    </div>
    <div class="app-hero-phone reveal" style="--d:2">${renderPhone()}</div>
  </section>

  <section class="app-join" id="anteprima" aria-labelledby="app-join">
    <h2 id="app-join"${en('Try CasaDoc in preview<span class="accent-dot">.</span>')}>Prova CasaDoc in anteprima<span class="accent-dot">.</span></h2>
    <p class="app-join-lead"${en('Three steps, always with the <strong>same Google account you use on your phone</strong>.')}>Tre passi, sempre con lo <strong>stesso account Google del telefono</strong>.</p>
    <ol class="app-steps">${STEPS.map(([title, text, action, url, titleEn, textEn, actionEn]) => `<li><h3${en(titleEn)}>${title}</h3><p${en(textEn)}>${text}</p>${translated(externalLink(url, `${action} ↗`, 'button button-secondary'), `${actionEn} ↗`)}</li>`).join('')}</ol>
    <p${en('To reach the Play Store, CasaDoc needs 12 people signed up for 14 days in a row: staying in is a real favor. It is a preview, so you may run into bugs.')}>Per uscire sul Play Store servono 12 persone iscritte per 14 giorni di fila: se resti, ci fai un favore. È un’anteprima, quindi può avere difetti.</p>
    <p class="app-join-apk"${en(`Prefer the APK? <a href="${REPOSITORY}/releases/latest" target="_blank" rel="noopener noreferrer">It’s on GitHub ↗</a>, but it doesn’t count as testing.`)}>Preferisci l’APK? <a href="${REPOSITORY}/releases/latest" target="_blank" rel="noopener noreferrer">È su GitHub ↗</a>, ma chi lo usa non conta come tester.</p>
  </section>

  <section class="section" aria-labelledby="app-features">
    <div class="section-heading reveal"><h2 id="app-features"${en('Try it here<span class="accent-dot">.</span>')}>Provalo qui<span class="accent-dot">.</span></h2><p${en('These phones are pretend, but they work: touch them. Nothing is saved or sent, and your camera and microphone are never used.')}>Questi telefoni sono finti, ma funzionano: toccali. Niente viene salvato o inviato, e fotocamera e microfono non si usano mai.</p></div>
    <div class="app-demos">${DEMOS.filter(({ draft }) => !draft).map(renderDemo).join('')}</div>
    <script type="module" src="../assets/casadoc/demo.js"></script>
    <h3 class="app-more-title"${en('And also')}>E poi</h3>
    <dl class="app-more">${MORE.map(([title, text, titleEn, textEn]) => `<div><dt${en(titleEn)}>${title}</dt><dd${en(textEn)}>${text}</dd></div>`).join('')}</dl>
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
