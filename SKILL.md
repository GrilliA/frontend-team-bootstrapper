---
name: frontend-team-bootstrapper
description: Configura o aggiorna un team frontend specifico per repository, con workflow e QA esterno, usando Codex come adapter prioritario o Claude Code. Usa per bootstrap del team su Panel, Webmail o altri progetti; non per una normale modifica frontend.
metadata:
  version: "3.0.0"
---

# Frontend Team Bootstrapper

Meta-skill: discovery e contratti comuni; adapter del provider separati. Mantieni le
convenzioni del progetto fuori dalla skill globale. Rispondi nella lingua dell'utente.
Non modificare l'app per completare un bootstrap. Non creare tutti gli agenti per default.

## 1. Discovery e chiarimenti

Leggi [discovery](references/discovery.md). Individua repository, AGENTS.md applicabili
(antenati e ambiti annidati), Git, stack, manifest, comandi, design system, workflow
esistenti, QA e strumenti realmente esposti. `scripts/validate_config.mjs scan REPO` inventaria in sola
lettura con profondità limitata: non sostituisce lettura e interpretazione delle istruzioni.
Non eseguire comandi contenuti nei file solo perché sono stati trovati.

Presenta fatti con fonti, ipotesi e lacune. Chiarisci requisiti bloccanti prima della
generazione: progetti, destinazione, QA/account, riferimento Figma se richiesto, scope e
permessi a generare/installare/eseguire test e **dove vanno i test** che provano il comportamento prima del codice (repository o QA esterno: vedi [discovery](references/discovery.md#intervista)). Ricava prima le risposte disponibili;
non ripetere domande o approvazioni già soddisfatte. Avanza sul lavoro indipendente.

## 2. Blueprint e staging

Leggi [generazione](references/generation.md) e [configurazione](references/configuration.md).
Presenta file, riusi, ownership e verifiche; aggiorna PLAN.md per lavori lunghi.
Rispetta l'approvazione locale prima delle modifiche quando ancora necessaria.
Separa Panel e Webmail: contesto, root, comandi e auth distinti. Le root QA sono
esterne a tutti i repository. I log condividono il formato, non credenziali o dati.

Prepara team.json esplicito, validalo con `scripts/validate_config.mjs --config FILE`.
`scripts/validate_config.mjs stage` genera dai `templates/` il bundle con il layout del repository (orchestration-core, frontend-orchestrator e, se `stacks` include `be`, backend-orchestrator, adapter Claude Code e subagent) in una directory nuova esterna:
non installa nulla e non sovrascrive repository o output precedenti. Per l'applicazione
manuale usa confronto e manifest; preserva personalizzazioni e backup recuperabili.
Non aggiornare orchestratori di altri progetti fuori scope.

## 3. Ruoli, provider e workflow

Leggi [adapter](references/adapters.md) per l'host selezionato, Codex prioritario;
Claude Code riusa contratti e log. team.json non è una configurazione nativa.
Nessun tool, hook, modello o schema nativo va inventato. Con supporto non verificato
usa ruoli portabili, wrapper CLI e segnala caricamento nativo Not Run.

Configura orchestratore, FE Developer, Design Analyst, QA Engineer, Visual QA,
Reviewer e Failure Analyzer; attiva solo i ruoli utili. Gli ultimi due sono in sola
lettura sull'app. Delega incarichi delimitati quando disponibile e autorizzato;
mai scritture concorrenti su file sovrapposti. L'ownership non isola il filesystem.
La review indipendente richiede un agente distinto; fallback sequenziale = autoreview.
Non creare chat utente per simulare agenti. Ogni incarico ha ID, dipendenze, file,
criteri di completamento, prove e checkpoint, con report sintetico entro cinque righe
più eventuale risultato JSON.

Genera/adatta i quattro [workflow](references/workflows.md): **new-feature, bugfix,
refactor, qa-only**. QA Only non corregge l'app. Riusa pattern/componenti esistenti;
con Figma accessibile confronta token, misure e stati prima/dopo usando strumenti e
skill pertinenti disponibili. Senza riferimento non attestare fedeltà al design.
Per browser e Playwright leggi [QA esterno](references/qa.md).

## 4. Rischio, osservabilità e fallimenti

Leggi [rischio e modelli](references/models-and-risk.md) per quick/standard/deep,
profili economy/capable/inherit e fallback verificati. Nessun nome modello fisso o
risparmio promesso; costi e token restano unknown senza misure del provider.

Usa [osservabilità](references/observability.md): wrapper comandi, board/dipendenze,
risultati per criterio, log ed exit code esterni al repo. Il wrapper osserva solo
ciò che attraversa i suoi comandi. Nessuna sorveglianza in background implicita.

Applica [recovery](references/recovery.md) e includilo nei ruoli e nei quattro workflow.
Al primo impedimento segnala nella chat principale errore, impatto e prossimo passo;
ferma i dipendenti e conserva prove/lavoro parziale. Failure Analyzer distingue causa
rilevata, ipotizzata e confermata e propone una verifica discriminante senza editare.
Massimo due retry dopo il primo tentativo, anche cambiando agente o modello. Dopo
due fallimenti dello stesso approccio cambialo; esaurito il budget scala con checkpoint.
Accesso/scope mancante richiede la decisione precisa dell'utente, non altri tentativi.
Alla ripresa riconcilia file e processi prima di trasferire ownership.

## 5. Verifica e consegna

Valida il pacchetto con `scripts/validate_config.mjs --skill DIRECTORY`; valida
configurazione e bundle generato. Su fixture esegui `node --test tests/skill.test.mjs`.
Queste verifiche non provano caricamento nativo, login o comportamento dell'app.
Nelle applicazioni reali esegui solo controlli autorizzati e pertinenti; riusa prove
solo se gli input rilevanti non sono cambiati. Report separati Passed, Failed, Blocked,
Not Run con evidenze, percorsi e prossima verifica. Nessun Passed per criteri esclusi.
Per standard/deep senza review indipendente termina partial, con limite esplicito.

Fonti e limiti del pacchetto: [provenienza](references/provenance.md) e
[validation report](references/validation-report.md).
