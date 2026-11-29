# Contesto frontend {{PROJECT}}

Indice di fonti compilato dalla discovery di frontend-team-bootstrapper, non sostituisce il codice: rileggi le fonti prima di agire. Ogni riga ha una fonte (file o comando) oppure è marcata *ipotesi*.

## Fonti

| Area | Fonte e conseguenza |
| --- | --- |
| Istruzioni | <AGENTS.md e istruzioni annidate; vincoli su scope, test, approvazioni, dati> |
| Prodotto | <documentazione di prodotto, aree e ruoli> |
| Runtime | <manifest e lockfile; framework e versioni dichiarate> |
| Entrypoint e build | <entrypoint, bundler, alias, configurazione TypeScript> |
| Contratti e auth | <client API, gestione sessione, hook dati per letture e scritture> |
| Stato e routing | <store, route per ruolo, proprietari dello stato> |
| UI e stile | <guideline, componenti condivisi, token del design system, breakpoint> |
| Catalogo componenti | <Storybook o equivalente; tool disponibili> |
| Test | Vedi [Dove vanno i test](#dove-vanno-i-test) |

## Dove vanno i test

Risposta all'intervista del bootstrap; rivedila se il progetto adotta un nuovo runner.

| Voce | Valore |
| --- | --- |
| Destinazione delle prove FE | <repository (runner esistente) oppure progetto QA esterno `{{QA_ROOT}}`> |
| Perché | <runner presenti o assenti nel repository> |
| Scrittura | <percorso delle spec; se si possono scrivere prima del fix senza chiedere> |
| Esecuzione | <comando, Node/runtime richiesto, target (stack locale già avviato)> |
| Senza runtime | La prova rossa è una riproduzione nel browser con passi e misure ripetibili, registrata nel file del task |
| Prove di backend | <destinazione delle prove BE, secondo il backend-orchestrator> |

## Uso personale

Se la skill è personale (esclusa da git), indica qui come è esclusa e dove vivono i file per task (`{{NOTES_DIR}}/tasks/`, indice in `{{NOTES_DIR}}/PLAN.md`).

## Comandi

Cwd e comandi verificati nei manifest. La tabella documenta i comandi, non la loro esecuzione o autorizzazione.

| Comando | Uso ed effetti |
| --- | --- |
| <lint> | <perimetro; preferire i percorsi esatti> |
| <typecheck> | <baseline delle diagnostiche> |
| <i18n> | <se rigenera cataloghi> |
| <avvio dev / catalogo> | <effetti; mai avvio automatico senza scope> |

## Discrepanze note

- <contraddizioni tra documentazione, guideline e codice, con la regola da seguire finché non sono risolte>
