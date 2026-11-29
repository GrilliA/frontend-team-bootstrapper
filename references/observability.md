# Osservabilità e task board — JavaScript 2.1

Due strumenti operativi: [runner](../scripts/obs_run.mjs) e
[validatore/discovery/staging](../scripts/validate_config.mjs). Node.js >=22, solo
moduli built-in: nessuna installazione npm o dipendenza aggiuntiva. Verificati su
macOS con Node24.18.0; Windows non verificato. Nessuna API di provider invocata.

## Percorsi e comandi

I flag comuni devono precedere il sottocomando:
`--root ROOT_ESTERNA --project ID --repo ROOT_GIT [--run ID]`.
Panel e Webmail usano ID/puntatori separati, anche condividendo la root dei log.
`--repo` dev'essere la vera root Git con un commit; i log devono essere esterni e
non antenati del repository. I percorsi reali sono ricavati dalla discovery.

Esempi dalla directory della skill, da adattare a repository e permessi reali:

```sh
node scripts/obs_run.mjs --root /logs/agent-observability --project panel --repo /repo/panel start --workflow bugfix --level standard --max-retries 2 --provider codex
node scripts/obs_run.mjs --root /logs/agent-observability --project panel --repo /repo/panel task --id fix --agent developer-instance-1 --access write --paths 'src/filter/**' --criteria reproduced,regression
node scripts/obs_run.mjs --root /logs/agent-observability --project panel --repo /repo/panel transition --task fix --status started
node scripts/obs_run.mjs --root /logs/agent-observability --project panel --repo /repo/panel check --task fix --name typecheck -- npm run typecheck
```

L'ultimo comando esegue davvero typecheck: usarlo solo se verificato e autorizzato.
Non avviare servizi o test per soddisfare un nome di gate. Il runtime non legge
team.json automaticamente: passare root, progetto, repo, livello, budget e provider.
`check --cwd QA_ROOT` esegue il controllo nel QA esterno, anch'esso root Git con commit;
ignorare report/trace runtime perché non invalidino il fingerprint del sorgente QA.

## Board ed evidenze

- `start --workflow new-feature|bugfix|refactor|qa-only --level quick|standard|deep
  --max-retries 0|1|2 --provider codex|claude-code|manual`: un run corrente per ID,
  con commit, fingerprint iniziale e preferenza modello (`--model`, default inherit).
- `task --id ID --agent INSTANCE --access read|write --paths CSV --depends CSV
  --criteria CSV`: criteri non vuoti e unici; dipendenze già registrate e senza cicli.
  Un writer richiede file espliciti; un lettore non può dichiarare scritture. QA Only
  ammette solo lettura applicativa. I file dell'harness esterno non sono ownership app.
- `transition --task ID --status started|passed|failed|blocked [--reason TEXT]`:
  avvio solo se le dipendenze sono Passed e i file non confliggono con writer attivi.
  Ogni avvio azzera prove/risultati del tentativo precedente, conserva lo storico.
- `check --task ID --name NAME [--cwd PATH] [--timeout SECONDS] -- ARGV...`:
  esegue argv senza shell implicita, salva output redatto ed exit code reale.
  Fallimento → failed, budget esaurito → blocked; timeout → blocked e codice124.
  Oltre8MiB di output il controllo viene interrotto e fallisce con codice125, con
  troncamento esplicito. Comando inesistente restituisce127. Ogni nuovo check
  invalida il risultato precedente. Correggere e riavviare il task prima di ritentare.
- `result --task ID --file FILE`: valida identità, tutti i criteri e check correnti.
  Done richiede ogni criterio met, nessuna parte non verificata/deviazione e prove
  verdi ancora attuali. Una dichiarazione coerente non prova qualità o veridicità.
- `failure --task ID --cause-status detected|hypothesis|confirmed --description TEXT
  --stage STAGE --severity low|medium|high|critical --strategy TEXT --evidence REF
  --next-action TEXT`: diagnosi strutturata nel checkpoint e negli eventi; non cambia
  il budget. Il Failure Analyzer legge le prove, l'orchestratore ne registra l'esito.
- `decision --task ID --text TEXT`: decisioni, fallback modello e checkpoint.
- `board`: snapshot JSON. `report`: report Markdown; `--run ID` legge run conclusi.
- `finish --status passed|partial|failed|aborted`: Passed richiede tutti i task
  superati e prove attuali; standard/deep richiedono review indipendente dei writer.
  Senza reviewer distinto usare partial. Non abbassare livello per aggirare un gate.

Risultato JSON, compilato con i criteri e i check realmente assegnati:

```json
{
  "task_id": "fix",
  "agent": "developer-instance-1",
  "status": "done",
  "checks": ["typecheck"],
  "criteria": {
    "reproduced": {"outcome": "met", "evidence": "passi prima/dopo nel checkpoint"},
    "regression": {"outcome": "met", "evidence": "check e verifica mirata"}
  },
  "unverified": [],
  "contract_deviations": [],
  "review_of": []
}
```

Una review è un task read dipendente dal task implementato, assegnato a un'altra
istanza reale; il risultato include `review_of: ["fix"]`. Identità e indipendenza
sono dichiarate dall'orchestratore, non attestate dal provider. Anche quick richiede
una prova pertinente: non usare `true` o comandi vuoti come finti check verdi.

## Eventi nello stesso runner

Nessuno script hook separato. Stessi flag comuni, JSON su stdin:

```sh
node scripts/obs_run.mjs --root /logs/agent-observability --project panel --repo /repo/panel event --provider manual < event.json
```

JSON portabile: `event` obbligatorio, opzionali task_id, agent, status, message.
Con `--provider claude-code` il nome proviene da hook_event_name e l'identità da
agent_id. Input massimo64KiB; oggetto invalido, evento mancante, assenza di run o
run concluso danno errore2. Salva solo metadati selezionati/redatti, non trascrizioni,
parametri tool o input/output raw. Non modifica task e non decide lo stop nativo.

Qualcuno deve inviare gli eventi: niente intercettazione automatica o hook Codex
universale. Un'eventuale sottoscrizione nativa richiede schema/versione e prova
nell'host; altrimenti integrazione automatica Not Run. Un comando con exit0 ma
risultato funzionale errato richiede test/review che lo rilevi: il JSON non lo scopre.

## Retry, lock e ripresa

Primo avvio più massimo due retry, anche cambiando agente/modello/strategia.
Non creare task sostitutivi per azzerare il budget. Dopo due fallimenti dello stesso
approccio cambiarlo; al limite bloccare task e dipendenti e fare escalation concreta.
`resume --task ID --reason RISOLUZIONE` apre una finestra dopo risoluzione esplicita,
conserva tentativi totali e storico; non acquisisce approvazioni da solo.

L'orchestratore è l'unico writer della board. La creazione esclusiva della directory
`ROOT/PROJECT.lock.d` serializza operazioni dello stesso progetto, compresi i check.
owner.json contiene PID/host/token e PID del comando attivo. Un secondo writer fallisce
subito: attendere il primo, senza consumare un retry del task. Progetti distinti sono
separati. La durata non prova che un writer sia morto.

Uscita regolare libera il lock. Crash/SIGKILL può lasciarlo orfano: controllare processi,
stato e file, poi `unlock --reason TEXT` con i medesimi flag comuni. Il comando rifiuta
host diverso, owner mancante/invalido, PID del writer o del comando ancora vivo.
Non cancellare lock automaticamente per età; PID riutilizzato o processi non osservabili
richiedono ispezione manuale. Un processo figlio può avviare discendenti indipendenti:
verificarli prima di trasferire ownership, anche dopo timeout/interruzione.
Su Unix timeout/output eccessivo terminano il gruppo del comando; su Windows solo il
figlio diretto, comportamento non verificato. I servizi condivisi non vanno terminati.

## Persistenza, migrazione e limiti

`runs/PROJECT/RUN` contiene state.json, events.jsonl, check-*.log e report.md;
`current/PROJECT.json` indica il run attivo. Ogni evento è una riga JSONL.
Snapshot atomico tramite file temporaneo+rename; eventi e snapshot non sono una
transazione: dopo un'interruzione riconciliare con i file reali, niente replay cieco.

Schema v2 e hash dei file preservati rispetto alla versione precedente (compresi
mode, nomi e symlink) per rileggere registri esistenti. Il lock cambia: prima della
migrazione fermare e verificare i vecchi writer; non usare runtime vecchio e nuovo
contemporaneamente sulla stessa root. I vecchi file .lock non vanno interpretati
come prova di un writer attivo né cancellati a caso. Nessun processo/registro reale
viene migrato o arrestato automaticamente.

Fingerprint di file Git tracked/untracked non ignorati; non salva sorgenti o diff.
Ignored files, dipendenze, backend remoto, ambiente e submodule internals richiedono
invalidazione manuale. Overlap conservativo dei prefissi glob, non isolamento del
filesystem o analisi completa degli alias symlink: serializzare scope ambigui.

Redazione di pattern comuni e permessi privati sui nuovi log, non filtro universale
di segreti/dati personali. Evitare comandi che li stampano. Screenshot/trace restano
riferimenti esterni da ispezionare prima della condivisione. Niente retention,
notifiche background, costi/token inventati o registrazione nativa implicita.
