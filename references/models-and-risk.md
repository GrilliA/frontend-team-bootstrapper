# Rischio, modelli e limiti economici

## Scelta del livello

Seleziona il livello dal cambiamento effettivo e registra la motivazione. Il
livello definisce profondità delle evidenze; non concede permessi a installare,
creare test o modificare dati e non obbliga ad aggiungere una suite.

| Livello | Quando usarlo | Evidenze pertinenti |
| --- | --- | --- |
| quick | Intervento locale con impatto circoscritto | Controllo mirato disponibile, verifica del comportamento interessato e lettura del diff |
| standard | Flusso o feature che collega più componenti | Controlli statici pertinenti, stati/interazioni browser e review distinta se disponibile |
| deep | Componenti condivisi, auth/ruoli, contratti o stato delicati | Analisi dei chiamanti e dei contratti, regressioni sui percorsi coinvolti, viewport pertinenti e review indipendente |

La review deve riportare finding con gravità, file/riga, motivo e verifica utile.
Non modificare il diff durante la review. Se manca un reviewer distinto, dichiara
il limite; non equiparare autoreview a review indipendente. Nessun livello
trasforma controlli non eseguiti in Passed. Un'eccezione motivata resta visibile
nel report e non rende verificata la parte esclusa.

Figma/design review si attiva quando esiste un riferimento previsto o richiesto:
prima dell'implementazione mappa frame, varianti, token e componenti reali; dopo
confronta viewport e stati equivalenti, misurando discrepanze. Senza accesso al
riferimento, continua il lavoro indipendente e marca conformità Figma Not Run.

## Strategia modelli configurabile

Il default è `inherit`: rispetta modello e ragionamento della sessione. I profili
logici `economy` e `capable` sono preferenze del progetto e richiedono un mapping
esplicito a identificativi realmente disponibili sull'host. Non sono nomi modello
nativi né una promessa che l'host consenta di cambiare modello per ogni incarico.

| Tipo di incarico | Preferenza ragionevole, se configurata |
| --- | --- |
| Discovery deterministica, inventario, controlli ripetibili | Script locali; nessun modello aggiuntivo necessario |
| Lettura circoscritta, mapping o QA con criteri chiari | `economy`, se adeguato al contesto e supportato |
| Contratti complessi, diagnosi ambigua, review ad alto impatto | `capable` o modello ereditato adeguato |

Mantieni incarichi piccoli e contesto pertinente; evita duplicazione di discovery
e deleghe che costano più del lavoro. Parallelizza solo task indipendenti con file
disgiunti. Non ridurre i criteri di accettazione per risparmiare chiamate.

Registra preferenza, scelta effettiva e fallback; se l'host non espone la selezione,
mantieni `inherit` e segnala il limite. Costi e token sono **unknown** senza dati
misurati del provider: non derivarli dal numero dei task e non inventare stime.
Un eventuale budget è una soglia operativa configurata, non un limite nativo
garantito. Non avviare altre deleghe quando il budget confermato è esaurito.

## Retry ed escalation

Un retry è un tentativo successivo al primo fallimento. Per un medesimo impedimento
sono consentiti al massimo due retry, conservando il conteggio attraverso cambi
di agente, modello e strategia. Prima di ripetere raccogli evidenze e correggi una
causa plausibile; dopo due fallimenti dello stesso approccio cambialo e aggiorna
il piano, senza azzerare il budget. Non consumare retry per attendere informazioni
che solo l'utente può fornire.

Al limite ferma il task e i dipendenti, salva checkpoint, prove e analisi
(causa osservata/ipotizzata/confermata), poi presenta un'escalation concreta.
L'escalation non autorizza automaticamente un modello più costoso o uno scope più
ampio. Continua solo i task indipendenti già autorizzati. Per i dettagli operativi
usa il protocollo di recovery del pacchetto.
