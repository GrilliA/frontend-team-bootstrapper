# QA esterno

## Collegamento e permessi

Il browser raggiunge l'app tramite baseURL; l'harness non importa necessariamente sorgenti React e non sostituisce test unitari o controlli statici. Non aggiungere dipendenze QA all'app per collegarlo.

Concorda una destinazione specifica, per esempio `<progetto>-frontend-qa` accanto al repository. Non condividere implicitamente sessioni, baseline o dati tra Panel e Webmail. Verifica accesso in lettura/scrittura alle due destinazioni; non aggirare sandbox con symlink. Se manca accesso, prepara artefatti in una destinazione autorizzata dichiarando cosa resta da installare.

Prima di generare configurazioni/installare Playwright, verifica manifest esistenti e documentazione corrente: https://playwright.dev/docs/test-configuration e https://playwright.dev/docs/auth . Conserva package manager/versioni compatibili e lockfile. Installa dipendenze/browser solo nello scope autorizzato.

## Configurazione minima

- BASE_URL esplicito e validato: errore chiaro se manca, nessun fallback verso ambienti ipotizzati.
- Chromium e viewport concordati iniziali; altri browser solo per requisiti concreti.
- Report HTML/console, screenshot e trace proporzionati. Escludi da Git auth, .env con segreti, report, trace e output runtime.
- Baseline approvate versionate nell'harness; mai aggiornarle automaticamente per far passare un fallimento.
- Login/account e ruoli dedicati, senza segreti nel codice o contesto skill. Nessuna sessione produzione usata come fixture implicita.
- webServer opzionale solo dopo verifica comando, cwd, porte ed effetti. Niente avvio/riavvio stack condivisi, migrazioni o terminazione processi senza scope esplicito.
- Browser integrato per ispezioni ordinarie quando disponibile; Playwright per automazione esplicitamente autorizzata. Rispetta lo strumento richiesto dall'utente.

## Scenari e prove

Con test autorizzati seleziona comportamenti reali: login/ruoli, navigazione, form, filtri, ordinamento e paginazione pertinenti. Usa selettori accessibili e verifica risultati osservabili, non solo visibilità della pagina.

Mock/fixture riflettono contratti verificati e vanno dichiarati: un test con mock non prova integrazione backend. Non ampliare modifiche nell'app per comodità dei test senza autorizzazione.

Distingui risposte HTTP attese, terze parti e regressioni. Non registrare header auth o dati personali. Per confronti visivi documenta viewport, stato e dati stabilizzati.

Per scritture identifica ambiente, account, dati dedicati, operazioni e pulizia consentite prima di eseguire. Con target ambiguo continua lettura/configurazione e chiarisci prima di mutare dati.

## Prontezza separata

Riporta: configurazione valida; dipendenze/browser installati; server raggiungibile; login verificato; scenari eseguiti; visual/accessibilità controllati; agenti caricati. Nessuno di questi stati implica i successivi.

Senza permesso ai test consegna configurazione/istruzioni con scenari non creati/eseguiti e stato Not Run. Senza runtime non dichiarare riuscita una verifica browser.
