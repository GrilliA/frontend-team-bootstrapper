# Contesto backend {{PROJECT}}

Indice di fonti compilato dalla discovery di frontend-team-bootstrapper, non sostituisce il codice: rileggi le fonti prima di agire. Ogni riga ha una fonte (file o comando) oppure è marcata *ipotesi*.

## Fonti

| Area | Fonte e conseguenza |
| --- | --- |
| Istruzioni | <AGENTS.md e istruzioni annidate; vincoli su test, dati, migrazioni> |
| Runtime | <linguaggio, framework, versioni dichiarate nei manifest> |
| API | <definizione delle route, montaggio, autenticazione, serializzazione, documentazione generata> |
| Dati | <database del progetto e di altri servizi; migrazioni; schema> |
| Asincrono | <code, worker, scheduler> |
| Side effect | <mail, audit, servizi esterni> |
| Consumer | <client API del frontend; client esterni noti> |

## Dove vanno i test

Risposta all'intervista del bootstrap.

| Voce | Valore |
| --- | --- |
| Destinazione delle prove BE | <cartelle dei test HTTP reali e dei test mirati nel repository> |
| Scrittura | <se fa parte dell'implementazione, prova rossa inclusa> |
| Esecuzione | <test senza stack liberi; scenari contro servizi condivisi dopo pre-flight e sì> |
| Prove di frontend | <destinazione delle prove FE, secondo il frontend-orchestrator> |

## Uso personale

Se la skill è personale (esclusa da git), indica come è esclusa. Spec e checkpoint nei file per task in `{{NOTES_DIR}}/tasks/`, con l'indice in `{{NOTES_DIR}}/PLAN.md`.

## Comandi

| Comando | Uso ed effetti |
| --- | --- |
| <controllo sintassi> | <perimetro> |
| <test senza stack> | <runtime richiesto> |
| <scenari API> | <pre-flight, servizi coinvolti, cleanup> |

## Discrepanze note

- <contraddizioni tra documentazione, guideline e codice, con la regola da seguire>
