# Procedura proposta per Google Search Console

**Stato: da eseguire solo dopo approvazione e pubblicazione del portfolio.** Il portfolio non è ancora pubblicato e non esiste attualmente una sitemap alla root `maxeo.github.io`.

## 1. Proprietà da aggiungere

1. Aprire [Google Search Console](https://search.google.com/search-console/) con il proprio account Google.
2. Aggiungere una proprietà di tipo **Prefisso URL**: `https://maxeo.github.io/`.
3. Scegliere la verifica tramite file HTML. Scaricare da Search Console il file con nome/hash specifico per l'account e salvarlo in `src/static/` (cartella da creare): `npm run build` copia tutto il contenuto di `src/static/` nella root di `dist/`. Pubblicare il sito, quindi premere **Verifica**.
4. Non tentare di verificare `https://github.com/` o `https://github.com/maxeo`: il proprietario dell'account `maxeo` non controlla il dominio `github.com`. L'HTML file verification permette di verificare soltanto la proprietà del sito in cui viene pubblicato quel file.
5. `https://maxeo.it/` potrà essere aggiunto solo quando il dominio è ripristinato e si può dimostrare la proprietà (preferibilmente verifica DNS). Il test del 27 novembre ha trovato la connessione rifiutata su HTTP e HTTPS.

**[Verificato — fonte ufficiale]** Google richiede la verifica della proprietà per accedere agli strumenti di Search Console; il metodo file HTML richiede un file pubblicamente raggiungibile alla root ed è disponibile per proprietà URL-prefix: [Verifica la proprietà del sito](https://support.google.com/webmasters/answer/9008080?hl=it). La URL Inspection permette richieste solo per URL che si gestiscono: [Ask Google to recrawl your URLs](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl). **[Verificato — evidenza locale]** La root `maxeo.github.io` era `404`, senza file di verifica, `robots.txt` o sitemap nel campione: [`github-pages-diagnostics.json`](evidence/github-pages-diagnostics.json).

## 2. Inviare la sitemap

1. Dopo il deploy, verificare nel browser che `https://maxeo.github.io/sitemap.xml` restituisca `200` e contenga URL assolute del dominio `https://maxeo.github.io/`.
2. In Search Console selezionare la proprietà verificata, aprire **Sitemap**, inserire `sitemap.xml` e inviare.
3. Controllare lo stato di elaborazione e gli errori riportati; l'invio non forza l'indicizzazione.
4. Conservare una copia del file inviato e la data in `data/index-history.json`.

**[Verificato — fonte ufficiale]** Google raccomanda URL assolute e spiega che la sitemap è un suggerimento, non una garanzia di crawl o inclusione: [Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) e [Sitemap overview](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview).

## 3. Ispezionare e richiedere il crawl

1. Usare **Controllo URL** con la homepage del portfolio e verificare stato dell'indice, URL canonical dichiarata/scelta, ultimo crawl, accessibilità e motivazione di eventuali esclusioni.
2. Ripetere per le pagine progetto più rappresentative: un progetto originale attivo, un progetto archiviato, un fork esplicitamente marcato e una pagina storica utile come `tynamic`.
3. Se la pagina è pronta e accessibile, usare **Richiedi indicizzazione** una volta per gli URL prioritari. Non inviare molte richieste ripetute per la stessa pagina.
4. Search Console riguarda il dominio controllato `maxeo.github.io`; non fornisce controllo URL Inspection delle pagine ospitate da `github.com`.

**[Verificato — fonte ufficiale]** La richiesta di crawl è soggetta a quota, può richiedere giorni o settimane e non garantisce l'inclusione; ripeterla non accelera il processo: [Ask Google to recrawl your URLs](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl). **[Verificato — fonte ufficiale]** Google separa discovery, crawling, indexing e serving e non garantisce che ogni pagina sia indicizzata: [How Search works](https://developers.google.com/search/docs/fundamentals/how-search-works).

## 4. Registrare e rivalutare

Per ogni controllo annotare data UTC, URL, risultato mostrato da URL Inspection, canonical scelto, ultimo crawl e screenshot o esportazione. Aggiornare `data/index-history.json` con le query manuali e i dati Search Console; non inserire “indicizzata” basandosi soltanto su un `200`, una direttiva assente, o un risultato trovato con un motore di ricerca generico. Rivalutare dopo 4 e 12 settimane dalla pubblicazione.

**[Verificato]** `npm run verify-index` ricontrolla raggiungibilità e direttive di profilo, repository e portfolio e aggiunge l'esito a `data/index-history.json`, ma non sostituisce Search Console e non può sapere lo stato effettivo dell'indice Google.