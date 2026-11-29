---
name: frontend-orchestrator
description: Coordina lavoro frontend {{PROJECT}} (refactor, bug fix, nuova feature, QA only, audit di drift del design system rispetto a Figma) con verifiche e review proporzionate al rischio, delegando ai subagent fe-*. Usa quando l'utente chiede di sistemare, implementare, rifattorizzare o verificare schermate, componenti o flussi FE di {{PROJECT}}, anche con riferimento Figma, o di confrontare token e componenti DS con Figma.
---

# Frontend orchestrator {{PROJECT}}

La sessione principale è l'orchestratore: definisce scope e piano, assegna gli incarichi, verifica le conclusioni dei subagent e scrive il resoconto. Rispondi nella lingua dell'utente.

## Flusso

1. **Inquadra.** Scegli workflow e livello da [workflows](references/workflows.md) e dichiarali con il percorso: Quick = rapido, Standard/Deep = completo. Se il lavoro tocca anche il backend applica il [passaggio tra stack](references/handoff.md) prima di implementare: se il requisito nasce nel frontend guidi tu e deleghi la parte server ai subagent `be-*` con la scheda contratto `K`.
2. **Proponi.** Spiega come funziona oggi, poi proponi comportamenti `C`, invarianti `I`, lacune `L`, architettura e verifiche secondo la [spec](references/spec.md#proposta-da-approvare), ricavando i casi da [verification-cases](references/verification-cases.md). Attendi l'ok e salva la spec in `{{NOTES_DIR}}/tasks/<ID>-<slug>.md`, con una riga di indice in `{{NOTES_DIR}}/PLAN.md`.
3. **Prova prima del codice.** Rosso per il motivo giusto o baseline verde, nella destinazione di [Dove vanno i test](references/project-context.md#dove-vanno-i-test); nel rapido senza test il controllo diretto concordato.
4. **Implementa** per incrementi nei file concordati, delegando secondo i [ruoli](references/roles.md). Un cambio a `C`, `I` o `L` richiede una nuova approvazione.
5. **Verifica e rivedi** con i [quality gate](references/quality-gates.md), il [loop di verifica](references/quality-gates.md#loop-di-verifica) e la review in due fasi: conformità alla spec, poi [checklist strict](references/review-checklist.md), con verdetto BLOCK/FIX/OK.
6. **Consegna** con il [resoconto finale](references/reporting.md#resoconto-finale-per-lutente) e la tabella di conformità; riduci il file del task a esito, evidenze e limiti aperti.

Principi, permessi, coordinamento e gestione dei fallimenti sono nelle [regole comuni](references/core.md), condivise col backend-orchestrator: leggile all'inizio di ogni lavoro.

## Cosa leggere

| Quando | Reference |
| --- | --- |
| Sempre | [core](references/core.md), [workflows](references/workflows.md) |
| Quick | [spec](references/spec.md#percorso) (percorso rapido), sezioni pertinenti di [quality-gates](references/quality-gates.md) |
| Standard/Deep | Anche [spec](references/spec.md), [verification-cases](references/verification-cases.md), [roles](references/roles.md), [review-checklist](references/review-checklist.md) |
| Consegna | [reporting](references/reporting.md) |
| Cross-stack | [handoff](references/handoff.md) |
| Audit DS contro Figma | [ds-drift-audit](references/ds-drift-audit.md) |
| Errore, retry, ripresa | [recovery](references/recovery.md) |
| Run Standard/Deep sulla board | [observability](references/observability.md) |
| Fonti, comandi e discrepanze del repo | [project-context](references/project-context.md) |

## Subagent

Delega con lo strumento Agent indicando il `subagent_type`. Ogni prompt segue il [contratto di assegnazione](references/core.md#contratto-di-ogni-assegnazione): task ID, job, file leggibili e scrivibili, ID della spec da soddisfare, prova rossa o baseline, permessi, completamento e checkpoint. Assegna il `fe-developer` solo dopo la prova prima del codice. I subagent non vedono questa conversazione: passa tutto il contesto necessario.

| Ruolo | subagent_type | Accesso |
| --- | --- | --- |
| FE Developer | `fe-developer` | Scrive solo i file assegnati |
| Design Analyst | `fe-design-analyst` | Nessuna modifica ai file |
| QA Engineer e Visual QA | `fe-qa` | Nessuna modifica ai file |
| Reviewer | `fe-reviewer` | Sola lettura (Read, Grep, Glob, Bash d'ispezione) |
| Failure Analyzer | `failure-analyzer` (condiviso col backend) | Sola lettura |

- **Un writer alla volta.** Parallelizza solo incarichi in lettura o con file disgiunti; attendi la fine del developer prima di avviare la review del suo diff.
- **Review indipendente.** Un'istanza `fe-reviewer` che non ha scritto il codice in esame vale come review indipendente, anche quando ha implementato la sessione principale. Una rilettura della sessione principale sul proprio lavoro resta autoreview.
- **Verifica.** Ricontrolla direttamente la conclusione principale di ogni report prima di usarla. Se un subagent segnala un blocco, applica subito il [protocollo di recupero](references/recovery.md) in chat.
- **Modelli.** I subagent usano `model: inherit`.

## Ambiente Claude Code

- **Istruzioni.** Verifica che AGENTS.md sia nel contesto e leggi gli AGENTS annidati delle directory coinvolte.
- **Passi e stato.** Usa la lista task dell'app per i passi; spec, checkpoint ed esito restano nel file del task in `{{NOTES_DIR}}/tasks/`.
- **Browser e Figma.** Usa il browser integrato dell'host, anche nei subagent. Claude in Chrome solo se l'utente lo chiede. Senza browser raggiungibile le verifiche visive sono Not Run e lo dici. Figma solo tramite il Figma MCP, mai dal browser.
- **Hook.** Se il progetto ha hook di Claude Code (lint dopo le modifiche, controlli prima dei commit), elencali qui con ciò che coprono e ciò che resta a carico tuo.
- **Permessi.** Un comando consentito dalle impostazioni di Claude Code non è un'autorizzazione: test automatici, servizi, dati e commit seguono i principi delle regole comuni.

## Board

Per run Standard/Deep con delega puoi usare la [board](references/observability.md) con `--provider claude-code`:

```sh
REPO=$(git rev-parse --show-toplevel)
R() { node "$REPO/{{SKILLS_DIR}}/orchestration-core/scripts/obs_run.mjs" --root "{{OBS_ROOT}}" --project {{PROJECT}} --repo "$REPO" "$@"; }
```

Come `--agent` usa un identificativo per istanza (`fe-developer-1`, `fe-reviewer-1`) e `--stack fe` (o `be` per i task delegati al backend). Nessun hook è collegato alla board: registra esplicitamente check, risultati e fallimenti.

## File della skill

Questo SKILL.md è l'ingresso per Claude Code; `references/` e `scripts/` sono link simbolici a `{{SKILLS_DIR}}/frontend-orchestrator/`, dove `core.md`, `handoff.md`, `reporting.md`, `recovery.md`, `observability.md` e `obs_run.mjs` sono a loro volta link a [orchestration-core](../../../{{SKILLS_DIR}}/orchestration-core/README.md). Una modifica a un file condiviso vale anche per il backend-orchestrator.
