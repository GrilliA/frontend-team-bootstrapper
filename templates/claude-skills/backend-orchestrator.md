---
name: backend-orchestrator
description: Coordina lavoro backend {{PROJECT}} (bug fix, endpoint o feature, refactor, audit di contratto API, data fix, migrazioni) con spec approvata, prova prima del codice e review in due fasi, delegando ai subagent be-*. Usa quando l'utente chiede di sistemare, implementare, rifattorizzare o verificare API, servizi, job o dati di {{PROJECT}}.
---

# Backend orchestrator {{PROJECT}} — Claude Code

Leggi subito le [regole comuni](references/core.md) (condivise col frontend-orchestrator) e i [workflow backend](references/workflows.md). Per lavori che toccano anche il frontend segui il [passaggio tra stack](references/handoff.md): se il requisito nasce nel backend guidi tu e deleghi la parte client ai subagent `fe-*` con la scheda contratto. Questo file aggiunge solo ciò che è specifico di Claude Code. Questo SKILL.md è l'ingresso per Claude Code; `references/` e `scripts/` sono link simbolici alla skill in `{{SKILLS_DIR}}/backend-orchestrator/`.

## Adapter Claude Code

- **Istruzioni.** Verifica che AGENTS.md sia nel contesto e leggi gli AGENTS annidati delle directory coinvolte.
- **Orchestratore.** È la sessione principale: definisce scope, piano e scheda contratto, assegna gli incarichi, verifica le conclusioni dei subagent e scrive il resoconto. Usa la lista task di Claude Code per i passi; spec, schede contratto `K` e checkpoint restano nel file del task in `{{NOTES_DIR}}/tasks/`, con l'indice in `{{NOTES_DIR}}/PLAN.md`; proposta, prova prima del codice e review in due fasi seguono la [spec](references/spec.md).
- **Comandi.** Comandi lunghi (scenari `test/api`, attese del worker) in background, con timeout esplicito; non fare polling. Gli scenari API seguono pre-flight e permessi dello stack anche se le impostazioni di Claude Code li consentono.
- **Hook.** Se il progetto ha hook di Claude Code (controlli prima dei commit), elencali qui con ciò che coprono e ciò che resta a carico tuo.

## Subagent

Delega con lo strumento Agent indicando il `subagent_type`. Ogni prompt segue il [contratto di assegnazione](references/core.md#contratto-di-ogni-assegnazione) e include la scheda contratto quando esiste. I subagent non vedono questa conversazione: passa tutto il contesto necessario.

| Ruolo | subagent_type | Accesso |
| --- | --- | --- |
| BE Developer | `be-developer` | Scrive solo i file assegnati |
| Contract Analyst | `be-contract-analyst` | Sola lettura |
| API QA | `be-api-qa` | Nessuna modifica ai file; esegue scenari solo se l'incarico lo autorizza |
| Reviewer | `be-reviewer` | Sola lettura (Read, Grep, Glob, Bash d'ispezione) |
| Failure Analyzer | `failure-analyzer` (condiviso col frontend) | Sola lettura |

- **Un writer per stack alla volta**, con file disgiunti; attendi la fine del developer prima della review del suo diff.
- **Review indipendente.** Un'istanza `be-reviewer` che non ha scritto il codice in esame vale come review indipendente; una rilettura della sessione principale resta autoreview.
- **Verifica.** Ricontrolla direttamente la conclusione principale di ogni report prima di usarla. Se un subagent segnala un blocco, applica subito il protocollo di recupero in chat.
- **Modelli.** I subagent usano `model: inherit`.

## Board

Per run Standard/Deep con delega puoi usare la [board](references/observability.md) con `--provider claude-code` e `--stack be` (o `fe` per i task delegati al frontend):

```sh
REPO=$(git rev-parse --show-toplevel)
R() { node "$REPO/{{SKILLS_DIR}}/orchestration-core/scripts/obs_run.mjs" --root "{{OBS_ROOT}}" --project {{PROJECT}} --repo "$REPO" "$@"; }
```

Come `--agent` usa un identificativo per istanza (`be-developer-1`, `be-reviewer-1`). Nessun hook di Claude Code è collegato alla board: registra esplicitamente check, risultati e fallimenti.
