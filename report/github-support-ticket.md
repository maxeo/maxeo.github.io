# Bozza per GitHub Support

**Stato: proposta non inviata.** Il testo non è stato inviato e le evidenze non sono state caricate in un ticket. Prima dell'invio, verificare nuovamente le risposte HTTP; allegare solo i JSON indicati, senza token o dati privati.

## Oggetto

Verifica delle direttive di indicizzazione sui fork pubblici e richiesta di chiarimento su eventuali limitazioni di ricerca del profilo `maxeo`

## Testo

Buongiorno,

sto analizzando perché il mio profilo pubblico `https://github.com/maxeo` e alcuni repository non compaiono nelle ricerche Google che ho provato, mentre Bing mostra il profilo. Non sto assumendo che vi sia una penalizzazione: vorrei capire se le risposte tecniche che ho osservato sono normali e se esiste qualche limitazione applicata all'account o ai fork.

Il 27 novembre 2026 ho effettuato richieste HTTP ai profili e alle pagine radice dei repository, usando User-Agent browser, Googlebot desktop, Googlebot Smartphone e Bingbot. Le richieste sono state eseguite dal mio ambiente e **non provenivano dagli IP verificati dei crawler**.

Nel lotto delle 17:33 UTC, tutte le 144 richieste hanno restituito `200`, senza redirect e senza header `X-Robots-Tag`. Per `maxeo/Ava`, `maxeo/ctop` e `maxeo/bootstrap-sass` ho osservato `<meta name="robots" content="noindex, follow">` solo con lo User-Agent simulato Googlebot Smartphone; la stessa direttiva non compariva nel campione browser, Googlebot desktop o Bingbot. I repository upstream controllati non mostravano la direttiva nello stesso lotto. Un secondo lotto completo alle 18:54 UTC (112 richieste, tutte `200`) ha riprodotto lo stesso identico esito. Un controllo isolato intermedio, alle 18:28 UTC, è terminato solo con risposte `504` e non è utilizzabile.

Potreste cortesemente chiarire:

1. Se quanto osservato è coerente con una policy GitHub applicata alle pagine di fork, in particolare a una variante User-Agent Googlebot Smartphone, oppure se può dipendere dalla personalizzazione della risposta o dal test con User-Agent dichiarato.
2. Se esiste una restrizione account-level o un'altra impostazione lato GitHub che impedisce ai motori di ricerca di indicizzare il profilo o i repository pubblici, e se potete indicarmi dove verificarla.
3. Se la risposta `noindex` sui tre fork è attesa e permanente o se occorre un controllo del supporto per capire perché differisce tra le risposte UA osservate.

Non chiedo di scollegare i fork, cambiare la visibilità dei repository o aggirare le direttive di GitHub. Vorrei soltanto capire il comportamento osservato e quali controlli supportati siano disponibili.

Grazie.

## Evidenze da allegare

- `report/evidence/diagnostic-summary.md` — conteggi e caveat del lotto 17:33 UTC.
- `report/evidence/github-page-diagnostics.json` — status, redirect, header, meta e dati per ciascun User-Agent.
- `report/evidence/github-fork-upstreams.json` — relazione dei fork con gli upstream pubblici.
- `data/index-history.json` (sezione `directiveChecks`) — secondo lotto delle 18:54 UTC che riproduce l'esito.
- `report/evidence/fork-noindex-matrix.json` — controllo isolato intermedio; includerlo per mostrare anche le risposte `504`, non come prova di `noindex`.
- Facoltativo: `report/evidence/github-robots.txt` — copia della risposta di `github.com/robots.txt`.

**[Verificato]** Il ticket non è stato inviato; l'apertura contatterebbe un servizio esterno e richiede una decisione dell'utente.