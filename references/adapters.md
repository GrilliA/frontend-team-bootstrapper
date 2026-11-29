# Adapter dei provider

`team.json` descrive progetti, ruoli, preferenze e controlli di questa meta-skill.
È un formato portabile del pacchetto: non è una configurazione nativa di Codex o
Claude Code e non registra agenti, hook o permessi. Gli script locali registrano
solo le azioni che passano esplicitamente attraverso di loro.

## Codex: percorso prioritario

1. Leggi le istruzioni applicabili (`AGENTS.md` inclusi gli ambiti annidati), le
   configurazioni esistenti e gli strumenti effettivamente esposti nella sessione.
2. Usa la delega della sessione, se disponibile e autorizzata, traducendo il ruolo
   portabile in un incarico con task ID, input, file assegnati, dipendenze,
   completamento ed evidenze. Non assumere nomi di tool, parametri o API universali.
3. L'orchestratore serializza gli aggiornamenti della board e registra controlli,
   risultati e fallimenti tramite gli script. Non esiste un hook Codex universale
   implicito nel pacchetto; un comando eseguito fuori dal wrapper non è osservato.
4. Mantieni un agente distinto per la review quando disponibile. Una nuova chat
   dell'utente non è un sostituto automatico di un subagent.
5. Genera configurazioni native solo se servono e dopo aver verificato la
   documentazione ufficiale e lo schema supportato dall'installazione di destinazione.
   Registra la fonte e la versione verificate; valida poi il caricamento reale.
   La presenza di un file o il parsing riuscito non provano la registrazione.

Se la delega manca, esegui i ruoli in sequenza con ownership esplicita. Etichetta
la review come autoreview, con indipendenza **Not Run**; non simulare isolamento
né parallelismo. Un limite del provider non autorizza modifiche globali.

## Claude Code: adapter alternativo

Riusa gli stessi contesto, workflow, task ID, criteri e log. Traduce gli incarichi
nelle capacità disponibili dell'host, senza assumere strumenti Task/Agent,
percorsi di discovery, alias modello o eventi hook invarianti tra versioni.

Il pacchetto non installa o unisce automaticamente impostazioni Claude. Prima di
proporre file nativi, verifica schema, posizione, strumenti e permessi nella
documentazione ufficiale pertinente alla versione installata e nelle impostazioni
locali; preserva le personalizzazioni. L'eventuale blocco di un hook deve usare
la risposta prevista da quello specifico evento, verificata nell'host: un log
locale da solo non può bloccare lo stop di un agente o l'esecuzione di un tool.

`obs_run.mjs event` può ricevere eventi espliciti secondo il contratto documentato
nell'osservabilità. Non è prova di sottoscrizione a eventi nativi. Se il collegamento
nativo non è verificabile, usa il wrapper CLI e segna l'integrazione automatica
**Not Run**, continuando il lavoro autorizzato.

## Confini comuni

- Il reviewer e il failure analyzer lavorano in sola lettura sul progetto; le
  osservazioni non concedono loro ownership dei file applicativi.
- Ownership e board coordinano agenti cooperanti: non sono un controllo di accesso
  del filesystem. Nessuna scrittura concorrente su file sovrapposti.
- L'interruzione di un agente non prova l'arresto dei suoi processi: verifica prima
  di trasferire ownership. Non terminare servizi condivisi.
- Nessuna notifica o diagnosi in background è garantita quando la sessione è ferma.
- Prima di riprendere, riconcilia board, diff, processi e checkpoint reali. Preferisci
  il sistema di task già presente se soddisfa il contratto, evitando due fonti di verità.
