# Discovery

## Fonti

- Leggi AGENTS.md applicabili e riferimenti pertinenti a frontend, design system, API, traduzioni e sviluppo locale.
- Leggi stato Git e file non versionati per preservare il lavoro esistente. Non stampare segreti né leggere indiscriminatamente .env e sessioni auth.
- Esamina manifest, lockfile, configurazioni build/lint/TypeScript e documentazione di avvio.
- Segui un campione rappresentativo: pagina, routing, chiamata API, componente condiviso, stato e stylesheet. Leggi chiamanti e implementazioni prima di proporre pattern nuovi.
- Individua skill, workflow e configurazioni agenti già presenti e il loro ambito. Non modificare config globali per adattarle a un progetto.
- Verifica tool Figma, browser, terminale e delega realmente disponibili. Un tool disponibile non dimostra accesso al design o autenticazione all'app.

Usa ricerche mirate. Non assumere React, TypeScript, npm, localhost:3000, server avviato o mancanza di test.

## Output: project-context.md

Documenta fonti e fatti, distinguendo dichiarazioni nella documentazione da verifiche eseguite:

| Area | Informazioni |
| --- | --- |
| Istruzioni | Percorsi e vincoli su scope, test, approvazioni, dati e worktree |
| Frontend | Framework/versioni, linguaggi, entrypoint e struttura feature |
| UI | Componenti, token, stili, responsive, accessibilità e Storybook |
| Contratti | API client, auth/ruoli, routing, stato, loading/error/empty |
| Comandi | Avvio, lint, typecheck, i18n, build; cwd ed effetti collaterali |
| QA | Suite reali, harness, target e baseline esistenti |
| Dove vanno i test | Destinazione delle prove prima del codice (repository o progetto QA esterno), runner e comando, permesso a scriverle prima del fix; sezione `## Dove vanno i test` del contesto |
| Tool | Accesso Figma/browser/subagent verificato o mancante |
| Riusi | Skill e workflow con percorso e responsabilità |

Non conservare credenziali, cookie, token o dati personali delle API.

## Intervista

Ricava prima le risposte dalle fonti. Raggruppa al massimo tre decisioni correlate per volta; domande possibili solo se necessarie:

- Dove vanno i test che provano il comportamento prima del codice (prova rossa, baseline)? Nel repository, se ha un runner adatto, o in un progetto QA esterno (per esempio Panel → `QbpanelQA`)? Con quale runner e comando, e si possono scrivere prima del fix senza chiedere ogni volta? Senza runner né harness la prova è una riproduzione browser registrata.
- Dove tenere il QA esterno e quale ambiente raggiungere? Se non deciso, genera istruzioni e marca QA non configurato.
- Quali account/ruoli e flussi sono sicuri? Quali operazioni modificano dati?
- Quale file/frame Figma usare? Se manca, consenti workflow funzionali senza attestare conformità visiva.
- Sono autorizzati anche creazione/esecuzione test o solo bootstrap?

Non chiedere conferma di convenzioni già dimostrate. Registra le risposte nel contesto del progetto, non come nuove regole globali.
