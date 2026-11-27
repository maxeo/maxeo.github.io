# Perché Google non mostra `github.com/maxeo`?

**Indagine tecnica e piano di intervento — 27 novembre 2026**  
Ambito: profilo `maxeo`, 27 repository pubblici, GitHub Pages, `maxeo.it` e risultati riferiti per Google e Bing.

> **Conclusione in breve.** [Verificato] Nel campione del 27 novembre tutte le richieste alle pagine GitHub analizzate hanno restituito `200`, senza redirect e senza header `X-Robots-Tag`; `github.com/robots.txt` non vieta i profili o le pagine radice dei repository. In una matrice UA, GitHub ha però servito `noindex, follow` per i tre fork solo alla variante simulata di Googlebot Smartphone. [Ipotesi] L'assenza riferita dei risultati del profilo e dei repository originali è compatibile con discovery/crawl o selezione dei risultati, ma le prove disponibili non permettono di stabilire la causa né di diagnosticare una penalizzazione.

**Come leggere il report.** Ogni conclusione è marcata **Verificato** (risposta osservata, dato API o fonte ufficiale) oppure **Ipotesi** (spiegazione plausibile non dimostrata). Le risposte con User-Agent Googlebot/Bingbot sono richieste HTTP con User-Agent dichiarato, non richieste provenienti dagli IP verificati dei crawler. Un `200` e l'assenza di `noindex` dimostrano accessibilità e assenza di quella direttiva nel campione, non l'indicizzazione.

## 1. Risultato e limiti della diagnosi

- **[Verificato — API pubblica]** Al 27 novembre 2026 il profilo espone 27 repository pubblici; il profilo è stato creato nel 2011, ha bio vuota, collega `maxeo.it`, ha un follower e due account seguiti. Fonte: [`github-public-profile.json`](evidence/github-public-profile.json), endpoint `https://api.github.com/users/maxeo`.
- **[Verificato — richieste HTTP]** La matrice ha esaminato 36 URL con quattro User-Agent (browser, Googlebot desktop, Googlebot Smartphone e Bingbot): profilo, scheda repository, 27 repository, tre upstream indicati dall'API, un ulteriore riferimento upstream (`bcicen/ctop`) e tre repository di confronto. Risultato aggregato: 144/144 risposte `200`, zero redirect e zero errori di richiesta; i dettagli sono in [`diagnostic-summary.md`](evidence/diagnostic-summary.md) e [`github-page-diagnostics.json`](evidence/github-page-diagnostics.json).
- **[Verificato — osservazione riferita]** L'utente riferisce che le query Google `site:github.com/maxeo`, `site:github.com/maxeo/ctop`, `"maxeo" github` e `"maxeo/ctop"` non mostrano i risultati cercati, mentre Bing mostra il profilo e Google mostra `https://maxeo.github.io/tynamic/`. Sono osservazioni dell'utente, non una misura completa dell'indice.
- **[Verificato — limite del test SERP]** Le richieste HTTP dirette a Google del 27 novembre hanno restituito una pagina intitolata “Google Search”, ma l'estrazione non ha trovato card o link di risultato; la conclusione registrata è **inconcludente**, non “zero risultati”. Una risposta Bing campionata conteneva il README del profilo e il profilo, ma non stabilisce un ranking stabile. Fonte: [`search-observations.json`](evidence/search-observations.json), registrato anche in [`index-history.json`](../data/index-history.json).
- **[Verificato — limite di controllo]** Non è stato possibile verificare `github.com` in Search Console: non si controlla il dominio `github.com`. Search Console può essere usato per il sito personale pubblicato sotto `maxeo.github.io`, non per ispezionare direttamente le URL GitHub.

## 2. Controlli tecnici su profilo, repository e crawler

### Profilo e pagine GitHub

- **[Verificato — `https://github.com/maxeo`]** Profilo `200`, URL finale invariato, canonical verso `https://github.com/maxeo`, titolo `maxeo (Matteo Burbui) · GitHub`, descrizione “maxeo has 27 repositories available. Follow their code on GitHub.”; nessuna robots meta, nessuna direttiva Googlebot/Bingbot dedicata e nessun `X-Robots-Tag`. Lo stesso risultato tecnico è registrato per i quattro User-Agent del campione.
- **[Verificato — `https://github.com/maxeo?tab=repositories`]** Risposta `200`, senza redirect, meta robots, `X-Robots-Tag` o canonical nel campione. Una pagina tab senza canonical non prova da sola un problema d'indicizzazione.
- **[Verificato — 27 URL radice dei repository]** Ogni URL radice ha risposto `200` senza redirect. Titolo, descrizione HTML e titolo Open Graph erano presenti nei 36 URL per ciascuna variante UA; il solo canonical presente nella matrice era quello del profilo. Le pagine repository non mostravano canonical nel campione.
- **[Verificato — header e direttive]** `X-Robots-Tag` assente in tutte le 144 risposte; `nofollow` assente. `noindex, follow` è stato osservato in tre pagine e solo nel campione Googlebot Smartphone (vedi sezione 3). Le meta `googlebot` e `bingbot` dedicate erano assenti nelle risposte analizzate.
- **[Verificato — `https://github.com/robots.txt`]** Il file restituisce `200`. Le regole generiche bloccano percorsi come `/tree/`, `/raw/`, `/commits/`, `/archive/` e alcune aree di ricerca o marketplace, ma nel gruppo `User-agent: *` non compare un divieto per `/maxeo` o per le pagine radice dei repository. Il gruppo Bingbot non vieta tali URL. Evidenza archiviata in [`github-robots.txt`](evidence/github-robots.txt); risposta registrata in [`github-robots-metadata.json`](evidence/github-robots-metadata.json).
- **[Verificato — confronto tecnico limitato]** `cli/cli`, `sharkdp/bat` e `jesseduffield/lazydocker` sono stati inclusi come repository di confronto: le richieste HTTP simulate hanno avuto `200` e nessuna direttiva `noindex` nel campione. **Non è stato verificato** che quei repository fossero indicizzati da Google nella stessa data; non sono quindi un gruppo di controllo valido per confrontare lo stato dell'indice. URL e risultati sono in [`github-page-diagnostics.json`](evidence/github-page-diagnostics.json).

### Visibilità, privacy e limiti d'accesso

- **[Verificato — API pubblica]** L'API pubblica elenca 27 repository con `visibility: public`, bio `null` e blog `maxeo.it`. Snapshot: [`github-public-profile.json`](evidence/github-public-profile.json) e [`github-public-repos.json`](evidence/github-public-repos.json).
- **[Non verificabile da questo controllo]** L'impostazione interna dell'account “Make profile private and hide activity” e le altre preferenze di privacy non sono esposte dall'API pubblica esaminata. Il `200` del profilo pubblico e i 27 repository pubblici non dimostrano quale sia ogni impostazione privata dell'account; non sono state modificate impostazioni.
- **[Verificato — disclosure]** `data/repos.json` deriva solo dagli endpoint pubblici; non è stato richiesto né letto alcun elenco privato. Nessun dato privato è incluso intenzionalmente nel report.

### Dominio personale e GitHub Pages

- **[Verificato — `https://maxeo.it/`]** DNS risolve a `51.75.28.94`, ma connessioni HTTP e HTTPS sono rifiutate (porte 80 e 443). Evidenza: [`maxeo-it-connectivity.json`](evidence/maxeo-it-connectivity.json). Il dominio è indicato nel campo `blog` del profilo API, quindi il collegamento attuale porta a un host non raggiungibile nel test.
- **[Verificato — root Pages]** `https://maxeo.github.io/`, `/robots.txt` e `/sitemap.xml` hanno restituito `404` “Site not found”; non sono stati rilevati meta, canonical, JSON-LD o link al profilo/repository sulla root. Evidenze: [`github-pages-diagnostics.json`](evidence/github-pages-diagnostics.json) e [`github-pages-sites.json`](evidence/github-pages-sites.json).
- **[Verificato — pagine progetto]** `https://maxeo.github.io/tynamic/` restituisce `200` e canonical a sé stessa; non ha description meta nel campione. L'utente riferisce che Google la indicizza, ma tale stato non è stato verificato indipendentemente. Altre pagine Pages elencate nella risposta comprendono `/leggio/`, `/ultima-alba-di-dalmasca/`, `/3dprint-guide/` e `/timer-alessandro/`; title/meta/canonical/JSON-LD variano da pagina a pagina. Dettagli in [`github-pages-sites.json`](evidence/github-pages-sites.json).

## 3. Stato tecnico per ciascun repository pubblico

**[Verificato — fonte dati]** La tabella usa lo snapshot pubblico del 27 novembre in [`data/repos.json`](../data/repos.json) e associa le direttive HTML della matrice in [`github-page-diagnostics.json`](evidence/github-page-diagnostics.json). Le date sono le date di creazione API; topic e stelle sono i valori API acquisiti quel giorno. `—` significa che non è stata osservata una robots meta nella risposta per quel User-Agent; non significa che l'URL sia indicizzato.

| Repository | Tipo | Creato | ⭐ | Topic (snapshot) | Robots: browser | Googlebot desktop | Googlebot Smartphone | Bingbot | Google nell'indice | Bing nell'indice |
|---|---|---:|---:|---|---|---|---|---|---|---|
| `Ava` | fork, attivo | 2026-11-27 | 0 | — | — | — | `noindex, follow` | — | N.V.¹ | N.V.² |
| `3dprint-supporto-muro-tablet` | originale, attivo | 2026-11-20 | 0 | `3d-printing` | — | — | — | — | N.V.¹ | N.V.² |
| `ha-vicohome` | originale, attivo | 2026-11-18 | 0 | — | — | — | — | — | N.V.¹ | N.V.² |
| `ctop` | fork, attivo | 2026-11-17 | 0 | — | — | — | `noindex, follow` | — | N.V.¹, query specifica senza risultato riferita | N.V.² |
| `3dprint-calendario-avvento` | originale, attivo | 2026-11-13 | 0 | `3d-printing` | — | — | — | — | N.V.¹ | N.V.² |
| `leggio` | originale, attivo | 2026-11-09 | 0 | — | — | — | — | — | N.V.¹ | N.V.² |
| `maxeo` | originale, attivo | 2026-11-05 | 0 | — | — | — | — | — | N.V.¹ | N.V.² |
| `ultima-alba-di-dalmasca` | originale, attivo | 2026-11-04 | 0 | `audiolibro`, `fan-fiction`, `final-fantasy-xii`, `italiano`, `romanzo` | — | — | — | — | N.V.¹ | N.V.² |
| `3dprint-supporto-telefono` | originale, attivo | 2026-10-31 | 0 | `3d-printing` | — | — | — | — | N.V.¹ | N.V.² |
| `3dprint-palline-traforate` | originale, attivo | 2026-10-29 | 0 | `3d-printing` | — | — | — | — | N.V.¹ | N.V.² |
| `3dprint-stand-controller-ps5` | originale, attivo | 2026-10-25 | 0 | `3d-printing` | — | — | — | — | N.V.¹ | N.V.² |
| `3dprint-organizer-modulare` | originale, attivo | 2026-09-27 | 0 | `3d-printing` | — | — | — | — | N.V.¹ | N.V.² |
| `3dprint-skinkocchiali` | originale, attivo | 2026-09-26 | 0 | — | — | — | — | — | N.V.¹ | N.V.² |
| `3dprint-gattolavello` | originale, attivo | 2026-09-26 | 0 | — | — | — | — | — | N.V.¹ | N.V.² |
| `3dprint-guide` | originale, attivo | 2026-09-13 | 0 | `3d-printing` | — | — | — | — | N.V.¹ | N.V.² |
| `3dprint-supporto-tablet` | originale, attivo | 2026-09-13 | 0 | `3d-printing` | — | — | — | — | N.V.¹ | N.V.² |
| `3dprint-sakura` | originale, attivo | 2026-09-13 | 0 | `3d-printing` | — | — | — | — | N.V.¹ | N.V.² |
| `autoconvert-tz-gf` | originale, attivo | 2024-07-06 | 0 | `legacy` | — | — | — | — | N.V.¹ | N.V.² |
| `net-deployer` | originale, archiviato | 2022-03-01 | 0 | `legacy` | — | — | — | — | N.V.¹ | N.V.² |
| `challenge-airprice` | originale, archiviato | 2021-11-12 | 0 | `legacy` | — | — | — | — | N.V.¹ | N.V.² |
| `timer-alessandro` | originale, archiviato | 2021-10-13 | 0 | `legacy` | — | — | — | — | N.V.¹ | N.V.² |
| `tynamic` | originale, archiviato | 2021-08-11 | 0 | `legacy` | — | — | — | — | N.V.¹; query `site:` non specifica | N.V.² |
| `faqw` | originale, archiviato | 2021-06-03 | 0 | `legacy` | — | — | — | — | N.V.¹ | N.V.² |
| `bootstrap-sass` | fork, archiviato | 2017-03-31 | 0 | `legacy` | — | — | `noindex, follow` | — | N.V.¹ | N.V.² |
| `jQueryCssDynamic` | originale, archiviato | 2017-01-16 | 0 | `legacy` | — | — | — | — | N.V.¹ | N.V.² |
| `AnimeforcePremium` | originale, archiviato | 2017-01-11 | 1 | `legacy` | — | — | — | — | N.V.¹ | N.V.² |
| `WebFrame` | originale, archiviato | 2016-09-24 | 0 | `legacy` | — | — | — | — | N.V.¹ | N.V.² |

1. **N.V. = non verificato URL per URL.** L'utente riferisce nessun risultato per `site:github.com/maxeo` e per `site:github.com/maxeo/ctop`; la risposta Google HTTP campionata non ha consentito di leggere la SERP. Il query generale non equivale a una verifica affidabile dell'indice di ciascuna URL.
2. Bing ha restituito intestazioni del profilo e del suo repository README in un singolo campione `maxeo github`; non è stato verificato lo stato dei singoli repository.

**[Verificato — conteggi API]** Dei 27 repository, 24 sono originali e 3 fork; 9 sono archiviati. In totale 17 sono stati creati dal 13 settembre 2026 in poi. Il solo repository con una stella nello snapshot è `AnimeforcePremium`. Quattro repository non hanno descrizione (`3dprint-supporto-telefono`, `3dprint-palline-traforate`, `3dprint-stand-controller-ps5`, `3dprint-organizer-modulare`); sette non hanno topic (`Ava`, `ha-vicohome`, `ctop`, `leggio`, `maxeo`, `3dprint-skinkocchiali`, `3dprint-gattolavello`). Venticinque non hanno il campo homepage valorizzato. Questi valori sono conteggi calcolati sullo snapshot datato, non impostazioni aggiornate in tempo reale.

## 4. Anomalie SEO e collegamenti

- **[Verificato — profilo]** Bio vuota; l'unico sito personale esposto dall'API è `maxeo.it`, irraggiungibile nel test. Il profilo ha titolo e descrizione HTML generici, ma il profilo README del repository `maxeo/maxeo` contiene descrizioni e link di progetto nel contenuto GitHub.
- **[Verificato — repository]** GitHub genera title, description e Open Graph per i repository nel campione. Non sono state osservate meta description assenti nel campione HTML, ma quattro descrizioni repository mancano nei metadati API e i titoli/estratti generati possono quindi essere meno distintivi. I repository non mostravano canonical HTML nella matrice.
- **[Verificato — pagine Pages]** Non esiste un sito user-site alla root `maxeo.github.io` nel controllo del 27 novembre, quindi non esistono lì sitemap o `robots.txt`; le pagine progetto già pubblicate sono URL separate. Le loro meta sono disomogenee (ad esempio `tynamic` ha canonical self e JSON-LD ma non meta description nel campione).
- **[Verificato — Wayback CDX]** CDX ha restituito catture per la homepage `maxeo.it` (2018 e 2024), il profilo GitHub (2020) e repository storici `ANIMATOSCANA` e `WebFrame` (2018). Le query CDX non hanno trovato catture per `tynamic` e `ctop`; una ricerca ampia è andata in timeout. Una cattura Wayback non prova l'indicizzazione Google, e l'assenza di una cattura non prova che una pagina non esistesse. Fonte: [`wayback-summary.md`](evidence/wayback-summary.md) e [`wayback-cdx.json`](evidence/wayback-cdx.json).
- **[Verificato — link disponibili]** Il profilo collega il dominio personale; diversi README dei progetti 3D rimandano alle guide pubblicate sotto `maxeo.github.io/3dprint-guide/` e al repository della guida. Le pagine Pages campionate non linkano direttamente al profilo; alcuni linkano il repository del progetto. Le pagine recensite sono in [`github-pages-sites.json`](evidence/github-pages-sites.json).
- **[Non verificabile — backlink]** Non è stato eseguito un censimento esaustivo di tutti i link esterni verso profilo e repository. L'assenza di backlink non può essere dedotta dalle risposte disponibili o da `site:` query.
- **[Ipotesi — duplicazione]** Alcuni README e pagine Pages possono ripetere descrizioni o contenuti di progetto; non è stato eseguito un confronto integrale del testo né è disponibile la canonical selezionata da Google. Non è accertato che la duplicazione sia un problema d'indicizzazione. Le pagine portfolio proposte dovranno aggiungere contesto proprio (ruolo, scelte, stato, excerpt) e canonical self, non copiare integralmente i README.
- **[Verificato — dati strutturati]** Il sito alla root non esiste nel campione; le pagine Pages preesistenti hanno markup strutturato solo in parte. Il portfolio nuovo non esiste ancora, quindi non ha attualmente sitemap, JSON-LD o meta SEO da verificare.

## 5. Cause accertate e ipotesi

### Accertato

- **[Verificato]** `maxeo/ctop`, `maxeo/Ava` e `maxeo/bootstrap-sass` hanno ricevuto `noindex, follow` nelle risposte HTTP simulate come Googlebot Smartphone alle 17:33 UTC del 27 novembre. Le stesse URL non mostravano tale direttiva per browser, Googlebot desktop o Bingbot nello stesso lotto. Le upstream verificate (`eqms/ctop`, `brownard/Ava`, `twbs/bootstrap-sass`) non mostravano `noindex` nella matrice. Fonti: [`github-page-diagnostics.json`](evidence/github-page-diagnostics.json) e [`github-fork-upstreams.json`](evidence/github-fork-upstreams.json).
- **[Verificato — replica]** Un secondo lotto indipendente, eseguito con `node scripts/verify-index.mjs` alle 18:54 UTC dello stesso giorno (28 URL × 4 User-Agent, 112 risposte `200`), ha dato lo stesso esito: `noindex, follow` solo sui tre fork e solo con lo User-Agent Googlebot Smartphone. Esito registrato in [`index-history.json`](../data/index-history.json), sezione `directiveChecks`.
- **[Verificato — limitazione sostanziale]** Un controllo isolato intermedio conservato in [`fork-noindex-matrix.json`](evidence/fork-noindex-matrix.json), avviato alle 18:28 UTC, contiene solo risposte `504` e non è utilizzabile. Tutte le richieste provenivano da IP non Google/Bing. Perciò è provato che GitHub ha prodotto quelle risposte in due lotti con User-Agent dichiarato, non che il vero Googlebot le riceva sempre o che il fork sia escluso in ogni contesto. Poiché Google indicizza in modalità mobile-first, la variante Smartphone è comunque quella più rilevante.
- **[Verificato]** Il root Pages e `maxeo.it` non erano raggiungibili come sito portfolio nel campione. **[Ipotesi]** Questo riduce i punti di ingresso web controllati dall'utente, ma non prova che sia la causa dei risultati Google.
- **[Verificato — archiviati]** Gli otto repository originali archiviati hanno risposto `200` e non mostravano `noindex` nel lotto; `bootstrap-sass`, che è sia fork sia archiviato, mostrava `noindex` solo nel campione Googlebot Smartphone. GitHub descrive l'archiviazione come stato di sola lettura, non come direttiva SEO: [Archiving repositories](https://docs.github.com/en/repositories/archiving-a-github-repository/archiving-repositories). Questo non dimostra l'inclusione di alcuna pagina nell'indice.
- **[Verificato]** Nessuna evidenza raccolta dimostra una penalizzazione, una “blacklist”, una restrizione manuale o un problema generale dell'account. Non è stata controllata la Search Console del dominio `github.com`, che non è controllabile dall'utente.

### Ipotesi da non confondere con prove

- **[Ipotesi]** La mancanza di link interni/esterni forti e di un sito personale raggiungibile potrebbe rallentare la discovery dei profili e dei repository con pochi segnali. Google spiega che scopre URL seguendo link e sitemap, ma le prove disponibili non misurano il crawl reale di queste pagine.
- **[Ipotesi]** Un corpus di repository perlopiù recente, senza stelle nello snapshot, bio vuota e metadati repository incompleti può influire sulla scelta di scansione o sulla selezione dei risultati. Non esiste qui una prova causale, e stelle/topic non sono un requisito tecnico d'indicizzazione.
- **[Ipotesi]** GitHub potrebbe applicare una policy specifica ai fork o a determinate varianti crawler. La matrice documenta una risposta smartphone particolare, non la policy generale di GitHub; la richiesta a Support è formulata come domanda.
- **[Ipotesi]** La differenza fra Google e Bing potrebbe dipendere da discovery, tempi, criteri di selezione o risultati regionali/personali. Il campione Bing è singolo e quello Google è inconcludente: non consente di isolare quale differenza spieghi il caso.

## 6. Google e Bing: confronto documentato

| Aspetto | Google | Bing |
|---|---|---|
| **Risultati riferiti dall'utente** | Nessun profilo/repository per le quattro query elencate. **Verificato solo come dichiarazione dell'utente.** | Profilo fra i primi risultati per `maxeo github`. **Verificato solo come dichiarazione dell'utente.** |
| **Risposta SERP campionata** | Le richieste dirette hanno prodotto HTML ma nessuna card estraibile: **inconcludente**. | Una risposta HTTP ha esposto cinque intestazioni; tra le prime: repository README `maxeo/maxeo` e profilo. Non dimostra ranking stabile. |
| **UA su pagina GitHub** | 0 direttive `noindex` desktop; tre `noindex, follow` solo smartphone nel primo lotto. | Nessun `noindex` nella risposta Bingbot del primo lotto. |
| **Stato d'indice per URL** | Non ispezionabile da Search Console del proprietario, che non controlla `github.com`. | Non disponibile nei dati raccolti per ciascun repository. |

- **[Verificato — fonte]** Le osservazioni e i limiti sono registrati in [`search-observations.json`](evidence/search-observations.json) e [`index-history.json`](../data/index-history.json). La risposta HTTP di ricerca non è un sostituto della SERP interattiva; risultati e ranking possono variare per luogo, data e account.
- **[Verificato — documentazione Google]** Google distingue discovery, crawling, indexing e serving; dichiara che non tutte le pagine elaborate vengono indicizzate o mostrate. Una sitemap è un suggerimento, non una garanzia. Fonti: [How Search works](https://developers.google.com/search/docs/fundamentals/how-search-works), [Sitemap overview](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview) e [Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).
- **[Verificato — Community GitHub, contenuti non ufficiali]** Le discussioni [#197474](https://github.com/orgs/community/discussions/197474) e [#156489](https://github.com/orgs/community/discussions/156489) riportano esperienze analoghe e suggerimenti della community. Sono segnalazioni di utenti, non documentazione normativa né prova che lo stesso problema o una restrizione account-level si applichi a `maxeo`.

## 7. Piano d'intervento, priorità e file proposti

Le azioni sono proposte da approvare; **nessun commit, push, repository, impostazione o file di progetti esistenti è stato modificato**.

1. **[Proposta] Pubblicare il portfolio statico sul user-site Pages**, solo dopo approvazione esplicita: root descrittiva con link crawlabili a 27 progetti, pagine statiche individuali, link al profilo e ai repository. File nel nuovo progetto: `src/templates/`, `src/assets/`, `scripts/build.mjs`, `data/repos.json`, e workflow `.github/workflows/build-deploy.yml`. GitHub Docs descrive i siti user/organization e il publishing statico: [What is GitHub Pages?](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).
2. **[Proposta] Aggiungere Search Console per `https://maxeo.github.io/` dopo la pubblicazione**: verificare la proprietà URL-prefix, inviare `sitemap.xml`, controllare URL Inspection e richiedere scansione della homepage e di poche pagine importanti. La richiesta non garantisce indicizzazione né tempistiche. Procedura dettagliata in [`search-console.md`](search-console.md).
3. **[Proposta] Ripristinare `maxeo.it` o aggiornare il link**: opzione a costo basso da valutare è configurarlo come custom domain del Pages site dopo averne ripristinato DNS/hosting; alternativa temporanea è sostituire il link del profilo con il Pages URL. Nessuna modifica DNS o al profilo è stata eseguita. Vedi [GitHub Docs — custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site).
4. **[Proposta] Migliorare i metadati, dopo revisione**: bio sintetica; README profilo con link in vista; descrizioni per 4 repository, topic descrittivi per 7, homepage per i 25 mancanti verso le relative pagine portfolio. Elenco e comandi di sola proposta: [`proposte-profilo.md`](proposte-profilo.md). GitHub CLI supporta `gh repo edit --description`, `--homepage` e `--add-topic`: [manuale ufficiale](https://cli.github.com/manual/gh_repo_edit). Topic e stelle non sono presentati come garanzia d'indicizzazione.
5. **[Proposta] Chiedere chiarimenti a GitHub Support** su direttive `noindex` dei fork e su eventuali restrizioni di ricerca associate all'account, allegando i due lotti concordi e spiegando l'uso di User-Agent simulati. Testo: [`github-support-ticket.md`](github-support-ticket.md).
6. **[Proposta] Collegamenti reciproci utili ai lettori**: ogni pagina portfolio linka il repository; i README possono linkare la pagina portfolio solo dopo verifica che essa sia live e contenga contenuto distinto. Non aggiungere link di massa a pagine vuote né usare schemi di link.
7. **[Proposta] Monitorare per 4 e 12 settimane dalla pubblicazione**: un controllo mensile di HTTP/directive è distinto dall'indice; registrare SERP Google/Bing manuali e Search Console in `data/index-history.json`. Se il portfolio è raggiungibile ma le pagine restano escluse, verificare URL Inspection, canonical scelto e qualità/contenuto prima di ulteriori modifiche.

**[Verificato — no manutenzione promessa oltre le capacità dei servizi]** Il progetto è progettato per generare il sito da snapshot pubblico con un comando e, dopo autorizzazione alla pubblicazione, con workflow schedulato. API e workflow non richiedono dati privati o segreti applicativi; l'indicizzazione resta comunque a discrezione del motore.

## 8. Verifica nel tempo e fonti

### Procedura di monitoraggio

1. **[Proposta] Prima del deploy:** eseguire localmente i test su HTML generato, sitemap, robots, JSON-LD, link interni e confronto con la lista pubblica API; conservare una copia datata del report.
2. **[Proposta] Dopo il deploy:** verificare con browser e `curl`/HTTP che homepage, pagine progetto, `robots.txt` e `sitemap.xml` restituiscano `200`, senza redirect inaspettati e senza `noindex`; questa è una verifica tecnica, non dello stato dell'indice.
3. **[Proposta] Search Console:** usare URL Inspection su homepage e progetti prioritari; registrare “URL is on Google”/“not on Google”, crawl consentito, canonical dichiarato e scelto, ultimo crawl e motivazione d'esclusione, quando disponibili. Inviare una sola richiesta di indicizzazione per gli URL prioritari; Google avverte che ripetere la richiesta non accelera il crawl.
4. **[Proposta] Ogni mese:** registrare query `site:github.com/maxeo`, `site:github.com/maxeo/ctop`, query esatte per ciascun repo prioritario e `site:maxeo.github.io`; includere data, motore, paese/lingua, browser e screenshot o URL query. Non confrontare una risposta HTML automatizzata come se fosse una SERP verificata.
5. **[Proposta] Dopo 4 e 12 settimane:** confrontare Search Console e SERP, aggiornare [`index-history.json`](../data/index-history.json), e decidere se chiedere al Support ulteriori verifiche o migliorare contenuti/link. Non misurare il successo dal solo `site:` query.

### Fonti ufficiali e primarie

- Google Search Central: [How Search works](https://developers.google.com/search/docs/fundamentals/how-search-works); [Block indexing with `noindex`](https://developers.google.com/search/docs/crawling-indexing/block-indexing); [Robots.txt introduction](https://developers.google.com/search/docs/crawling-indexing/robots/intro); [Technical requirements](https://developers.google.com/search/docs/essentials/technical); [Sitemaps overview](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview); [Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap); [Ask Google to recrawl URLs](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl).
- GitHub Docs: [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages); [custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site); [profile privacy](https://docs.github.com/en/account-and-profile/how-tos/profile-customization/setting-your-profile-to-private); [forks](https://docs.github.com/en/pull-requests/reference/forks); [archiving repositories](https://docs.github.com/en/repositories/archiving-a-github-repository/archiving-repositories).
- GitHub CLI: [`gh repo edit`](https://cli.github.com/manual/gh_repo_edit).
- GitHub Community (aneddotica, non normativa): [Discussion #197474](https://github.com/orgs/community/discussions/197474), [Discussion #156489](https://github.com/orgs/community/discussions/156489).
- Evidenze datate: cartella [`report/evidence/`](evidence/), snapshot API [`data/repos.json`](../data/repos.json), cronologia query [`data/index-history.json`](../data/index-history.json).

**Ultima nota:** [Verificato] la mancata presenza in una ricerca non prova una penalizzazione. [Ipotesi] il portfolio e i link editoriali proposti possono migliorare scoperta e chiarezza, ma nessuna modifica SEO può garantire che Google indicizzi o mostri ogni pagina.