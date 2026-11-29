# Validation report — JavaScript 2.1.0

Ambiente: macOS, Node24.18.0 e Git locale. Solo repository temporanei, nessuna app,
rete, account o chiamata provider coinvolta. Nessuna dipendenza aggiunta.
Evidenze: [suite Node](validation-evidence.txt), [compatibilità](compatibility-evidence.txt).

| Verifica | Esito | Evidenza/perimetro |
|---|---|---|
| Sintassi moduli JavaScript | Passed | node --check sui due strumenti e sulla suite |
| Suite comportamentale Node | Passed: 30 test | node --test tests/skill.test.mjs |
| Compatibilità con registri v2 | Passed nelle fixture | hash uguali e continuazione in Node di un run creato dalla versione precedente |
| Configurazione, metadata, link e manifest | Passed | validatore e confronto delle destinazioni installate con staging |
| Generazione su fixture | Passed | output esterno nuovo, niente sovrascritture o modifiche repo |
| Review indipendente runner | Passed nel perimetro | lettura separata di gate, retry, lock, eventi, processo e prove |
| Installazione globale/qbpanel | Passed per i file | backup e confronto hash; nessun file app modificato |
| Caricamento nativo, hook automatici | Not Run | strumenti portabili, nessuna registrazione implicita |
| Browser/Playwright/Figma/app reali | Not Run | migrazione solo tooling, nessun test applicativo richiesto/eseguito |
| Windows | Not Run | lock con filesystem nativo; cleanup discendenti Windows non verificato |

Coperti: dipendenze/cicli, writer sovrapposti e alias normalizzati, scope vuoto,
QA-only, criteri/identità, prove obsolete repo e QA esterno, review indipendente,
retry0..2 e resume con storico, errori/exit code/timeout/output eccessivo, diagnosi,
JSON redatto, eventi espliciti/limite64KiB/campi selezionati, concorrenza reale,
lock vivo/orfano, radice filesystem, symlink e root Git reale, discovery e staging.

Compatibilità verificata anche con nomi Unicode, file binari, mode eseguibile,
symlink, file eliminati, nuovi file e file ignorati. Schema JSON v2 mantenuto;
la compatibilità dei registri non autorizza l'uso simultaneo dei due tipi di lock.
Prima della migrazione arrestare e verificare i vecchi writer.

Durante i controlli sono stati corretti il confronto con la root filesystem e il
rifiuto di flag CLI sconosciuti. Lo scan rifiuta anche symlink pendenti già esistenti,
evita di creare il loro target dentro al repository. La prima bozza della suite
aveva errori nell'harness dei test negativi: corretti senza allentare i gate runtime.

Limiti: la board coordina agenti cooperanti e osserva solo ciò che passa dal runner;
identità e risultati dichiarati non sono attestazioni del provider. Fingerprint
esclude file ignorati, dipendenze, ambiente remoto e submodule internals. I prefissi
glob non risolvono ogni alias symlink. Redazione best effort, non filtro universale.
Snapshot ed eventi non sono una transazione. Dopo crash verificare processi e stato
prima dell'unlock; non recuperare il lock basandosi solo sul tempo. Su Unix timeout
termina il gruppo del comando, senza garantire arresto di discendenti indipendenti.
Output limitato8MiB; oltre il limite il check fallisce esplicitamente, non passa.
