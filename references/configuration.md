# Configurazione e generazione

`assets/team.example.json` è un esempio con percorsi dimostrativi, non pronto per
un progetto reale. Copialo in una destinazione autorizzata e sostituisci i percorsi
con quelli ricavati dalla discovery; non modificare la skill globale. Tutti i path
sono assoluti. `--no-path-check` serve solo a verificare lo schema di un esempio.

| Campo | Contratto |
|---|---|
| schema_version | 2, formato interno di questa skill |
| provider | codex prioritario, claude-code o manual |
| risk | quick, standard, deep: default del progetto |
| max_retries | 0..2 dopo il primo tentativo; passarlo anche a start |
| max_parallel_writers | 1 per il bundle minimo; ownership per file nella board |
| models | profili inherit/economy/capable mappati a preferenze disponibili |
| role_models | profilo per ogni ruolo; default inherit |
| projects | ID unici, repository distinti, context_file esistente |
| qa_root | directory esterna isolata per progetto, oppure null se da chiarire |
| obs_root | directory esterna; condivisibile tramite partizionamento per project ID |
| commands | nome → lista argv verificata; non eseguita automaticamente |
| stacks | `["fe"]` o `["fe","be"]`: orchestratori da generare (default fe) |
| skills_dir | cartella delle skill relativa al repository (default `.codex/skills`) |
| notes_dir | cartella dei file per task e dell'indice PLAN.md (default `local-notes`) |
| languages | lingue del catalogo UI, per i gate di copy |

Il validatore controlla separazione delle root risolvendo symlink, criteri e campi
obbligatori; non è un validatore di configurazioni native Codex/Claude, né verifica
la semantica dei comandi. Evita segreti in context_file e team.json: vengono copiati.

Esempio di uso (dalla directory della skill; i percorsi vanno scelti davvero):

```sh
node scripts/validate_config.mjs scan /workspace/panel --json /bootstrap/panel-scan.json
node scripts/validate_config.mjs --config /bootstrap/team.json
node scripts/validate_config.mjs stage --config /bootstrap/team.json --project panel --output /bootstrap/panel-team
```

La discovery genera un inventario, non il contesto finale: leggi istruzioni e
campioni applicativi, completa project-context.md, chiarisci e presenta il blueprint.
Ripeti separatamente per Webmail. Non condividere account o baseline implicitamente.
`validate_config.mjs stage` rifiuta output esistenti o sovrapposti a repository, QA, log e skill.
Se fallisce a metà lascia staging recuperabile: ispezionalo, non rilanciare sovrascrivendo.

Il bundle riproduce il layout del repository: orchestration-core, gli orchestratori
degli stack scelti, gli adapter Claude Code, i subagent, team.json e il manifest
con hash. I workflow sono sezioni di references/workflows.md di ogni stack. L'adapter Codex o Claude traduce questi incarichi nella
sessione; nessun file nativo viene registrato. Prima dell'installazione seleziona
una destinazione effettivamente riconosciuta dall'host, confronta con file esistenti
e applica le regole di aggiornamento in generation.md. Nessuno script applica patch
all'app. Manifest e output uguali permettono un confronto idempotente; la CLI di
staging rifiuta intenzionalmente una seconda scrittura sulla stessa directory.
