# Proposte per profilo, README e metadati repository

**Stato: bozze soltanto. Nessun comando `gh` è stato eseguito.** I comandi qui sotto modificherebbero repository o profilo GitHub esistenti e richiedono approvazione esplicita; non cambiano la visibilità né il codice applicativo, ma sono comunque modifiche esterne.

**[Verificato — snapshot API 2026-11-27]** `data/repos.json` registra 4 repository senza descrizione, 7 senza topic e 25 senza homepage. I conteggi precedenti eventualmente citati negli appunti non corrispondono a questo snapshot. Prima di applicare qualunque proposta, rigenerare i dati pubblici e verificare che i campi siano ancora mancanti.

## Bio suggerita

> Sviluppatore full stack dal 2010. Progetti .NET, web e automazione; Home Assistant, stampa 3D e audiolibri.

**[Ipotesi]** È una sintesi leggibile del README profilo e dei repository pubblici; verificare che descriva correttamente l'attività attuale. Non promette un effetto di ranking.

Comando, da eseguire solo dopo approvazione e controllo dell'account autenticato:

```powershell
gh api -X PATCH /user -f 'bio=Sviluppatore full stack dal 2010. Progetti .NET, web e automazione; Home Assistant, stampa 3D e audiolibri.' -f 'blog=https://maxeo.github.io/'
```

Questo comando aggiorna il profilo API autenticato. Non eseguirlo finché il portfolio non è stato pubblicato e il link non è raggiungibile.

## README del repository `maxeo/maxeo`

**[Verificato — snapshot API]** Il repository `maxeo/maxeo` contiene il README mostrato nel profilo e il profilo ha il campo bio vuoto. Il testo completo va rivisto nel repository prima di qualunque modifica.

Proposta editoriale: aggiungere in apertura un link testuale al portfolio quando sarà live, ad esempio `Portfolio: https://maxeo.github.io/`, mantenere i link ai repository di maggiore interesse e raggrupparli per temi. Evitare elenchi automatici di link senza contesto: il portfolio conterrà già la lista completa e le pagine di progetto.

## Descrizioni mancanti (quattro repository)

**[Verificato — snapshot API]** Le proposte sotto derivano dall'incipit dei README raccolti in `data/repos.json`; sono testi da approvare, non descrizioni già applicate.

```powershell
gh repo edit maxeo/3dprint-supporto-telefono --description 'Supporto pieghevole da scrivania per telefono, stampabile in 3D e regolabile.'
gh repo edit maxeo/3dprint-palline-traforate --description 'Quattordici palline cave traforate da 55 mm con sonaglio interno e guida di stampa 3D.'
gh repo edit maxeo/3dprint-stand-controller-ps5 --description 'Stand da scrivania stampato in 3D per controller PS5, cuffie e accessori.'
gh repo edit maxeo/3dprint-organizer-modulare --description 'Organizer parametrico, modulare, autoreggente e impilabile, stampabile in 3D.'
```

## Topic mancanti (sette repository)

**[Ipotesi — da validare con il contenuto attuale]** I topic proposti descrivono l'argomento dei progetti e non sono una leva che garantisce indicizzazione. Per il repository profilo `maxeo`, i topic sono facoltativi: omettere il relativo comando se si preferisce lasciare il profilo senza topic.

```powershell
gh repo edit maxeo/Ava --add-topic android --add-topic home-assistant --add-topic esphome --add-topic kotlin
gh repo edit maxeo/ha-vicohome --add-topic home-assistant --add-topic home-assistant-integration --add-topic vicohome --add-topic webrtc
gh repo edit maxeo/ctop --add-topic containers --add-topic monitoring --add-topic terminal --add-topic docker
gh repo edit maxeo/leggio --add-topic audiobook --add-topic web-app --add-topic offline-first
gh repo edit maxeo/maxeo --add-topic github-profile --add-topic developer-portfolio
gh repo edit maxeo/3dprint-skinkocchiali --add-topic 3d-printing --add-topic 3d-models --add-topic stl
gh repo edit maxeo/3dprint-gattolavello --add-topic 3d-printing --add-topic 3d-models --add-topic stl
```

## Homepage proposta per i 25 repository senza homepage

**[Verificato — snapshot API]** I seguenti repository non avevano il campo homepage valorizzato. Gli URL `progetti/<slug>/` sono una proposta di route per il generatore locale; vanno inseriti nei metadati solo dopo che quelle pagine sono state generate, testate e pubblicate. I nomi sono normalizzati in minuscolo dal percorso proposto.

```powershell
gh repo edit maxeo/Ava --homepage 'https://maxeo.github.io/progetti/ava/'
gh repo edit maxeo/3dprint-supporto-muro-tablet --homepage 'https://maxeo.github.io/progetti/3dprint-supporto-muro-tablet/'
gh repo edit maxeo/ha-vicohome --homepage 'https://maxeo.github.io/progetti/ha-vicohome/'
gh repo edit maxeo/ctop --homepage 'https://maxeo.github.io/progetti/ctop/'
gh repo edit maxeo/3dprint-calendario-avvento --homepage 'https://maxeo.github.io/progetti/3dprint-calendario-avvento/'
gh repo edit maxeo/leggio --homepage 'https://maxeo.github.io/progetti/leggio/'
gh repo edit maxeo/maxeo --homepage 'https://maxeo.github.io/progetti/maxeo/'
gh repo edit maxeo/ultima-alba-di-dalmasca --homepage 'https://maxeo.github.io/progetti/ultima-alba-di-dalmasca/'
gh repo edit maxeo/3dprint-supporto-telefono --homepage 'https://maxeo.github.io/progetti/3dprint-supporto-telefono/'
gh repo edit maxeo/3dprint-palline-traforate --homepage 'https://maxeo.github.io/progetti/3dprint-palline-traforate/'
gh repo edit maxeo/3dprint-stand-controller-ps5 --homepage 'https://maxeo.github.io/progetti/3dprint-stand-controller-ps5/'
gh repo edit maxeo/3dprint-organizer-modulare --homepage 'https://maxeo.github.io/progetti/3dprint-organizer-modulare/'
gh repo edit maxeo/3dprint-skinkocchiali --homepage 'https://maxeo.github.io/progetti/3dprint-skinkocchiali/'
gh repo edit maxeo/3dprint-gattolavello --homepage 'https://maxeo.github.io/progetti/3dprint-gattolavello/'
gh repo edit maxeo/3dprint-supporto-tablet --homepage 'https://maxeo.github.io/progetti/3dprint-supporto-tablet/'
gh repo edit maxeo/3dprint-sakura --homepage 'https://maxeo.github.io/progetti/3dprint-sakura/'
gh repo edit maxeo/autoconvert-tz-gf --homepage 'https://maxeo.github.io/progetti/autoconvert-tz-gf/'
gh repo edit maxeo/net-deployer --homepage 'https://maxeo.github.io/progetti/net-deployer/'
gh repo edit maxeo/challenge-airprice --homepage 'https://maxeo.github.io/progetti/challenge-airprice/'
gh repo edit maxeo/timer-alessandro --homepage 'https://maxeo.github.io/progetti/timer-alessandro/'
gh repo edit maxeo/tynamic --homepage 'https://maxeo.github.io/progetti/tynamic/'
gh repo edit maxeo/faqw --homepage 'https://maxeo.github.io/progetti/faqw/'
gh repo edit maxeo/jQueryCssDynamic --homepage 'https://maxeo.github.io/progetti/jquerycssdynamic/'
gh repo edit maxeo/AnimeforcePremium --homepage 'https://maxeo.github.io/progetti/animeforcepremium/'
gh repo edit maxeo/WebFrame --homepage 'https://maxeo.github.io/progetti/webframe/'
```

## Collegamenti fra profilo, portfolio e repository

- **[Proposta]** La homepage portfolio deve linkare il profilo `https://github.com/maxeo` con `rel="me"` e ogni pagina progetto deve collegare repository, README e upstream (per i fork).
- **[Proposta]** Dopo la pubblicazione, aggiungere un link descrittivo alle pagine portfolio nei README dei repository selezionati; si tratta di interventi ai repo esistenti e richiede approvazione separata.
- **[Verificato — fonte CLI]** `gh repo edit` consente di aggiornare descrizione, homepage e topic secondo il [manuale GitHub CLI](https://cli.github.com/manual/gh_repo_edit). Questi comandi sono qui riportati solo come proposte e non sono stati eseguiti.