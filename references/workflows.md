# Quattro workflow da generare

Adatta i contratti al progetto. Genera un solo `workflows.md` con una sezione per workflow; il flusso comune va in `spec.md`.

## Flusso comune (spec → prova → codice)

1. Spiega come funziona oggi; con due strade sensate mostra la differenza e quale sceglieresti.
2. Proponi comportamenti `C` («QUANDO …, il sistema DEVE …»), invarianti `I` (obbligatori per Bug Fix e Refactor), lacune `L` con una proposta ciascuna (asincrono fuori ordine, errori e retry, doppio click, vuoto/caricamento/errore, permessi e sessione, viewport), architettura e verifiche per ID. L'utente approva; la spec va nel file del task.
3. Prima del codice, nella destinazione di «Dove vanno i test»: Bug Fix rosso sul sintomo, Feature rosso per il motivo giusto (non setup o selettori), Refactor baseline verde, invarianti verdi. Registra comando, esito e motivo.
4. Implementa; una decisione che cambia `C`, `I` o `L` richiede nuova approvazione.
5. Review in due fasi: conformità alla spec (ogni ID con evidenza, nessun comportamento fuori spec), poi qualità. Report con tabella ID → verifica → esito.

Percorsi: Quick = rapido (proposta e prova in un messaggio breve; controllo diretto ripetibile solo per fix con esito osservabile, senza stato asincrono, permessi o contratti API), Standard/Deep = completo. La complessità scoperta promuove il percorso, mai il contrario. Creazione, modifica ed esecuzione test richiedono il permesso previsto dalle istruzioni locali; una richiesta di implementazione non lo implica se le regole lo escludono. Senza permesso prosegui le attività autorizzate e marca i test Not Run.

## Refactor

Input: area, obiettivo strutturale, invarianti osservabili e limiti.

1. Leggi chiamanti, API, stato, UI e dipendenze. Definisci cosa rimane invariato.
2. Registra baseline prima della modifica tramite verifiche autorizzate; test di caratterizzazione esterni solo con autorizzazione.
3. Modifica in piccoli passi riusando pattern. Nessuna migrazione, dipendenza o modifica funzionale implicita.
4. Ripeti la baseline e controlla stati/interazioni collegati.
5. Il reviewer confronta diff e invarianti. Segnala separatamente anomalie preesistenti senza correggerle fuori scope.

Completamento: obiettivo strutturale concluso, comportamento preservato nei casi verificati e limiti espliciti.

## Bug Fix

Input: sintomo, passaggi, atteso, ruolo e ambiente se rilevanti.

1. Riproduci con i passi dell'utente prima di correggere; raccogli stato iniziale ed evidenze browser/console/network pertinenti.
2. Se non riproducibile, separa fatti/ipotesi e spiega accesso o dato mancante. Non inventare cause né dichiarare risoluzione.
3. Individua la causa e l'impatto sui chiamanti. Trasforma la riproduzione nella prova rossa nella destinazione concordata («Dove vanno i test»); senza permesso o runner resta la riproduzione browser registrata.
4. Applica il fix minimo; niente refactor opportunistico o silenziamento dell'errore.
5. Ripeti gli stessi passi e casi correlati; esegui regressione automatizzata solo se autorizzata.
6. Il reviewer controlla causa, regressioni e scope.

Completamento: prove prima/dopo coerenti e causa spiegata. Se verifica dal vivo bloccata, consegna con quel limite senza attestare risoluzione verificata.

## New Feature

Input: comportamento, criteri di accettazione, desktop/mobile, Figma se previsto e contratti API.

1. Chiarisci stati funzionali e requisiti mancanti indispensabili.
2. Analizza Figma quando fornito con tool/skill pertinenti disponibili: frame, varianti, misure, token e stati; confronta con componenti reali prima di crearne altri.
3. Presenta piano, scope, componenti, stato, API e verifiche; rispetta approvazioni locali.
4. Implementa il flusso nei confini FE concordati. Se serve cambiare backend, route o ownership oltre scope, spiega l'espansione prima di intervenire.
5. Verifica happy path, loading/error/empty, validazioni, doppio invio e refresh dove pertinenti; test automatici solo con permesso.
6. Controlla viewport/stati, tastiera/focus/semantica e Figma con differenze misurate, non percentuali generiche.
7. Il reviewer valuta diff, criteri ed evidenze.

Completamento: criteri soddisfatti nei casi verificati e limiti dichiarati. Senza Figma accessibile non attestare fedeltà al design.

## QA Only

Input: pagina/flusso, ruolo, ambiente, viewport e perimetro.

1. Leggi istruzioni e comportamento atteso; verifica target/login prima di operazioni che modificano dati.
2. Esegui ispezioni browser autorizzate; test persistenti o temporanei solo se richiesti secondo le regole locali. Non correggere l'app.
3. Raccogli finding riproducibili con gravità, passi, atteso/osservato, ruolo/viewport ed evidenze.
4. Segnala preesistenze e limiti. Assenza di finding vale solo nel perimetro verificato.

Completamento: report azionabile senza modifiche applicative; eventuali file QA solo nel perimetro autorizzato.
