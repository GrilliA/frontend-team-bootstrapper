# Fallimenti, intervento e ripresa

Applica questo protocollo anche se un ruolo viene eseguito senza subagent. È una procedura dell'orchestratore durante una sessione attiva: non garantisce notifiche quando la chat principale è interrotta o il client non è disponibile.

## Rilevamento e comunicazione

Usa gli strumenti della sessione per seguire gli incarichi attivi senza polling continuo. Appena rilevi un errore che impedisce di completare l'incarico, informa l'utente nella chat principale prima di altri tentativi. Un errore di comando o risultato di verifica negativo non significa necessariamente che il processo dell'agente sia terminato: distingui errore del lavoro, crash/interruzione e mancata risposta.

Usa una scheda sintetica, completata con fatti reali:

```text
Agente/task: QA / verifica filtri
Stato: Blocked — sessione di login scaduta
Evidenza: reindirizzamento al login; screenshot <percorso, se disponibile>
Completato: analisi e controlli statici
Non verificato: filtri e paginazione
Modifiche parziali: nessuna / <file e attività ancora in corso>
Tentativi: <numero e risultato>
Impatto: verifica filtri e chiusura del task sospese
Prossimo passo: <recupero autonomo oppure intervento preciso richiesto>
Ripresa: <checkpoint e prossimo controllo>
```

Failed indica un incarico o controllo eseguito con esito negativo; Blocked indica un impedimento che vieta di proseguire; Not Run indica lavoro non eseguito. Distingui lo stato dei controlli dallo stato operativo dell'agente. Non assegnare Passed a un risultato parziale. Proteggi credenziali e dati personali anche nelle evidenze.

## Contenimento e tentativi

- Ferma l'avanzamento delle attività dipendenti dal risultato mancante. Puoi continuare quelle indipendenti autorizzate; non chiudere il flusso come verificato.
- Per errori recuperabili applica solo correzioni entro scope. Dopo due tentativi falliti dello stesso approccio cambia strategia e aggiorna il piano; non azzerare il conteggio rilanciando un altro agente o usando lo stesso comando con un nome diverso.
- Accesso mancante, target ambiguo, decisione di prodotto o ampliamento di scope richiedono l'intervento preciso dell'utente. Mantieni la richiesta pendente senza interpretare il tempo trascorso come consenso. I problemi recuperabili autonomamente non richiedono una nuova approvazione.
- Per un crash o una mancata risposta, controlla stato e ultimo output prima di rilanciare. Non dedurre fallimento dalla sola durata. Se il monitoraggio non è disponibile, dichiara il limite.
- Se la chat principale riparte dopo un'interruzione, riconcilia subito checkpoint, stato effettivo di agenti/processi e file prima di procedere.

## Checkpoint recuperabile

Salva in una destinazione autorizzata del task, usando il piano/stato già esistente quando adatto, senza sovrascrivere lavoro estraneo. Comunica il percorso all'utente. Registra dopo un fallimento, prima di un passaggio di ownership e dopo il recupero:

- ID/task, ruolo e identificativo agente disponibile; stato operativo e dipendenze sospese.
- Scope, file assegnati e file effettivamente modificati; base o diff necessario a riconoscere modifiche successive, senza segreti.
- Ultimo passo completato con prove, risultati parziali e controlli non eseguiti.
- Errore osservato, tentativi effettuati, strategia successiva e intervento eventualmente pendente.
- Comandi/processi ancora attivi e prossimo passo sicuro.

Se non puoi salvare su file, riporta il checkpoint nella chat e dichiara il limite di persistenza. Non creare file vuoti preventivi, né un secondo sistema di stato se quello del progetto è sufficiente.

## Intervento dalla chat principale

Supporta richieste come «Mostrami errore e tentativi», «Ferma il QA», «Usa queste nuove istruzioni», «Riassegna il lavoro» e «Riprendi dal controllo fallito». Usa i controlli realmente disponibili senza chiedere all'utente di cercare il subagent giusto.

Per arrestare o riassegnare, interrompi il precedente incarico e verifica che abbia cessato le scritture prima di trasferire i file. Un'interruzione dell'agente non garantisce che i processi avviati siano terminati: controlla quelli pertinenti. Se non puoi accertarlo, non assegnare scritture concorrenti e segnala il limite. Non terminare servizi condivisi o processi estranei all'incarico.

## Ripresa verificata

1. Rileggi checkpoint, istruzioni attuali e ultima indicazione dell'utente. Controlla stato reale, diff e risultati parziali; non applicare rollback automatici.
2. Conserva il lavoro valido e autorizzato, distinguendolo da modifiche estranee o incomplete. Conflitti di ownership vanno risolti prima di nuove scritture.
3. Riprendi dall'ultimo passo sicuro. Riusa verifiche riuscite solo se input e file pertinenti non sono cambiati; ripeti il controllo fallito quando autorizzato.
4. Verifica la rimozione dell'impedimento prima di riattivare dipendenze. Aggiorna checkpoint e chat con recupero, verifiche rimaste e limiti.

## Integrazione negli output generati

L'orchestratore e i quattro workflow richiamano recovery.md. roles.md impone segnalazione degli errori e consegna dei risultati parziali; reporting.md distingue fallimento, impedimento, intervento richiesto e punto di ripresa. Il checkpoint è stato runtime, distinto dal manifest che traccia i file generati dal bootstrap. Non aggiornare automaticamente orchestratori già generati in altri progetti: serve includerli esplicitamente nello scope di aggiornamento.
