# frontend-team-bootstrapper

Meta-skill per Codex e Claude Code: in un repository fa la discovery (istruzioni, stack, comandi, design system, QA), chiede le decisioni che servono, tra cui **dove vanno i test**, e genera un team di agenti specifico per quel progetto:

- `orchestration-core`: regole comuni, spec `C`/`I`/`L` per task, prova prima del codice, review in due fasi, report, recupero, board;
- `frontend-orchestrator` e, se richiesto, `backend-orchestrator`, con workflow, quality gate, checklist e contesto di progetto;
- adapter Claude Code (`.claude/skills/*/SKILL.md`) e subagent `fe-*`, `be-*`, `failure-analyzer`.

Il repository contiene solo il bootstrapper e i template generici: le skill generate restano nel progetto che le usa.

## Installazione

Con `gh` autenticato su un account che vede il repository privato:

```bash
gh api repos/GrilliA/frontend-team-bootstrapper/contents/install.sh -H "Accept: application/vnd.github.raw" | bash
```

Oppure da un clone esistente: `./install.sh`. Lo script clona (o aggiorna con `git pull --ff-only`) in `~/.codex/skills/frontend-team-bootstrapper`, crea il link `~/.claude/skills/frontend-team-bootstrapper` e valida la skill. Percorsi personalizzabili con `CODEX_SKILLS_DIR`, `CLAUDE_SKILLS_DIR`, `BOOTSTRAPPER_REPO`. Rilanciarlo aggiorna l'installazione.

## Uso

Nel repository del progetto chiedi a Codex o Claude Code di usare `frontend-team-bootstrapper`. Il flusso è in [SKILL.md](SKILL.md): discovery, intervista, blueprint, staging (`scripts/validate_config.mjs stage`) in una cartella esterna, confronto e applicazione approvata.

Campi del progetto in `team.json` usati dallo staging: `stacks` (`["fe"]`, `["fe","be"]`), `skills_dir` (default `.codex/skills`), `notes_dir` (default `local-notes`), `languages`, `qa_root`, `obs_root`, `context_file`.

## Sviluppo

```bash
node --test tests/skill.test.mjs
node scripts/validate_config.mjs --skill .
```

I template sono in `templates/`; i segnaposto `{{PROJECT}}`, `{{SKILLS_DIR}}`, `{{NOTES_DIR}}`, `{{OBS_ROOT}}`, `{{QA_ROOT}}`, `{{QA_PROJECT}}`, `{{LANGUAGES}}` vengono compilati dallo staging.
