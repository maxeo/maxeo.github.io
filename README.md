# Maxeo — GitHub portfolio e indagine sull'indicizzazione

Progetto locale per documentare i controlli sull'indicizzazione GitHub/Google e generare un portfolio italiano per i repository pubblici di `maxeo`.

Non viene eseguito alcun push, deploy o aggiornamento delle impostazioni GitHub. Le evidenze e i dati del sito provengono solo da pagine pubbliche e API pubbliche.

## Comandi

- `npm run build` — genera e verifica in `dist/` la homepage, una pagina statica per ciascun repository dello snapshot pubblico `data/repos.json`, `404.html`, `sitemap.xml` e `robots.txt`; funziona offline. La verifica controlla titoli e description univoci, canonical, Open Graph, JSON-LD, sitemap e link interni.
- `npm run serve` — serve `dist/` in locale su `http://127.0.0.1:4173/` per il controllo del layout; non pubblica il sito.
- `npm run fetch-data` — aggiorna lo snapshot usando solo i repository pubblici dell'API GitHub; se la rete/API non è disponibile, conserva lo snapshot esistente.
- `npm run diagnose` — aggiorna le evidenze di pagine, header, direttive crawler, metadati, profilo, Pages e connettività in `report/evidence/`.
- `npm run wayback` — interroga l'API CDX di Internet Archive e salva le catture risultanti in `report/evidence/`.
- `npm run verify-index` — ricontrolla status HTTP e direttive robots di profilo, repository e portfolio con quattro User-Agent e aggiunge l'esito a `data/index-history.json` (`-- --dry-run` per non scrivere). Non misura l'indice di Google.

## Contenuto

- `report/REPORT.md` — report in 8 sezioni, con le bozze `github-support-ticket.md`, `search-console.md`, `proposte-profilo.md` e le evidenze grezze in `report/evidence/`.
- `src/`, `scripts/build.mjs`, `data/` — generatore del portfolio; `src/static/` (opzionale) viene copiata nella root del sito, ad esempio per il file di verifica di Search Console.
- `.github/workflows/build-deploy.yml` — build e deploy su GitHub Pages (push, ogni lunedì, avvio manuale). È una bozza: non è stato eseguito alcun push.
- `presentation/index.html` — presentazione animata in 15 slide, in un solo file che si apre anche offline con un doppio clic. È generata da `presentation/src/slides.html`, `presentation/css/deck.css` e `presentation/js/deck.js` con `npm run build:presentation`, che incorpora i dati di `data/` e `report/evidence/`; il build la copia anche in `dist/presentazione/` (con `noindex`, fuori dalla sitemap).

## Presentazione

- Navigazione: frecce, spazio, `Home`/`Fine`, clic sul lato destro o sinistro, swipe, pulsanti in basso; `O` apre la panoramica, `F` lo schermo intero; l'indirizzo `#7` apre direttamente la settima slide.
- Rispetta la preferenza di sistema per il movimento ridotto; `?motion=off` la forza e `?gl=off` disattiva lo sfondo WebGL.

Non sono richieste dipendenze npm. Il build usa il solo snapshot locale; il refresh API riguarda esclusivamente i dati pubblici e registra errori senza sostituire una cache valida.

## Perimetro e garanzie

- Solo dati pubblici: `scripts/fetch-data.mjs` include i repository marcati pubblici e `scripts/build.mjs` accetta solo nomi nello spazio `maxeo/`.
- I fork restano fork e rimandano agli upstream; il progetto non modifica repository o impostazioni del profilo.
- L'indicizzazione Google/Bing non è garantita. Direttive crawler, osservazioni SERP e stato effettivo dell'indice sono trattati separatamente.
- Il sito è generato localmente. Qualsiasi workflow di deploy è una proposta fino a esplicita approvazione.