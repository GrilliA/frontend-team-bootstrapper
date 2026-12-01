# Frontend Team Bootstrapper

Frontend Team Bootstrapper prepara un team di agenti per lavorare su un repository con Codex o Claude Code. Legge le istruzioni del progetto, i componenti esistenti, i comandi e i test. Da lì propone come dividere il lavoro tra sviluppo, QA e review. Tu decidi le questioni ancora aperte, per esempio dove salvare i test end-to-end, e rivedi i file generati prima di integrarli nel progetto.

Usa il **bootstrapper** quando configuri un progetto o cambiano le convenzioni del team. Per le attività quotidiane usa il **Frontend Orchestrator** che ha generato. Se durante il bootstrap hai indicato dove vive la suite Playwright, l’orchestratore sa già dove verificare il prossimo bug.

## Esempi d’uso

### 1. Configurare il team per un portfolio Vue

> Usa frontend-team-bootstrapper in questo portfolio Vue. Leggi AGENTS.md e package.json. Le demo hanno la logica in TypeScript puro e i test in Vitest. Mostrami come configureresti sviluppo e QA per una nuova demo che deve funzionare anche a 390 px.

Nella proposta puoi controllare due cose concrete. Chi sviluppa ha istruzioni per testare la logica della demo separatamente dalla vista Vue. Chi fa QA sa che a 390 px deve provare l’interazione e controllare che la pagina non scorra in orizzontale. Una volta concordata la configurazione, il bootstrapper prepara i file in una cartella esterna per il confronto.

### 2. Aggiornare le regole di una webmail

> Usa frontend-team-bootstrapper per aggiornare il team della webmail. Abbiamo spostato i test end-to-end in un progetto Playwright esterno. I test unitari restano accanto al codice. Mostrami cosa cambieresti nella configurazione esistente.

Ottieni un confronto con i file già presenti. Nel contesto del progetto puoi verificare dove andrà un test unitario sul salvataggio delle bozze e dove andrà un test browser che riapre una bozza dopo il refresh. Se il team ha personalizzato un file generato, puoi rivedere come integrare la modifica.

### 3. Affidare un bug all’orchestratore generato

Dopo aver integrato la configurazione, puoi chiedere:

> Usa frontend-orchestrator. Se cerco «roma» e subito dopo «milano», a volte la lista torna a mostrare i risultati di «roma». Riproduci il problema facendo arrivare la prima risposta per ultima e proponimi un criterio per verificare la correzione.

Un criterio osservabile è «Quando arriva la risposta per “roma”, il campo contiene ancora “milano” e la lista continua a mostrare i risultati di “milano”». Il workflow di bugfix usa la stessa sequenza per documentare il difetto, verificare la correzione e dare a chi fa la review una prova ripetibile.

## Cosa genera

| Componente | Come viene usato nel progetto |
| --- | --- |
| `orchestration-core` | Raccoglie le regole comuni per definire i criteri di un task, assegnare il lavoro, registrare le prove e riprendere un’attività interrotta. |
| `frontend-orchestrator` | Coordina i quattro workflow del team per nuove funzionalità, bugfix, refactor e sola verifica QA. |
| `backend-orchestrator` | Aggiunge i workflow backend quando il progetto richiede entrambi gli stack. |
| Adapter e subagent per Claude Code | Espongono gli orchestratori e i ruoli del team nelle cartelle del progetto usate da Claude Code. |

## Installazione

Con GitHub CLI (`gh`) autenticata:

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
