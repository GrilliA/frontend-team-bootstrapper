# Blueprint e output

## Struttura adattabile

Usa la directory skill già riconosciuta nel progetto; in assenza di convenzioni verifica quella supportata dall'host (la documentazione attuale usa `.agents/skills`). Set compatto di partenza:

```text
<repo>/<skills_dir>/                      # default .codex/skills
  orchestration-core/                     # core, spec, handoff, reporting, recovery, observability, obs_run.mjs
  frontend-orchestrator/                  # SKILL.md (Codex) e references/ dello stack + link al core
  backend-orchestrator/                   # solo se stacks include "be"
<repo>/.claude/skills/<stack>/SKILL.md    # adapter Claude Code; references/ e scripts/ sono link simbolici
<repo>/.claude/agents/                    # fe-*, be-*, failure-analyzer
<qa-esterno-concordato>/                  # solo se autorizzato
```

I file nascono dai template in [templates/](../templates/orchestration-core/README.md), compilati da `scripts/validate_config.mjs stage`; le sezioni `<da compilare>` (fonti, comandi, permessi dello stack, skill locali, voci di checklist) si completano con la discovery prima di applicare il bundle.

Non creare directory vuote in anticipo. Test, fixture, baseline e report nascono solo quando autorizzati e necessari. Se l'utente vuole quattro skill invocabili, genera entrypoint sottili con contesto condiviso; se esistono equivalenti, integra o collega quelli.

`project-context.md` contiene la sezione `## Dove vanno i test` con la risposta dell'intervista; `spec.md` e i workflow la citano invece di ripetere percorsi. Spec, checkpoint ed esito di ogni task vanno in un file per task (per esempio `local-notes/tasks/<ID>-<slug>.md`) con un indice, non in un unico piano.

Gli entrypoint hanno frontmatter name/description e trigger specifici. SKILL.md resta un indice: collega direttamente ogni reference (un solo livello) con una tabella «quando leggerla». L'orchestratore seleziona il workflow e carica solo riferimenti pertinenti. Le istruzioni correnti prevalgono sul contesto salvato. Non richiedere skill assenti nell'ambiente di destinazione.

## Contratto ruoli in roles.md

Per ciascuno definisci input, output, percorsi scrivibili, strumenti e completamento:

| Ruolo | Responsabilità e ownership |
| --- | --- |
| Tech Lead | Scope, piano, assegnazioni, verifica evidenze e report |
| FE Developer | Implementazione nei file assegnati; ricerca preventiva di riusi |
| Design Analyst | Lettura Figma/codice, misure, mapping token/componenti, discrepanze |
| QA Engineer | Riproduzione/verifica; scrittura solo nell'harness autorizzato |
| Visual QA | Browser, viewport, stati, tastiera/focus, confronto Figma; nessuna modifica app |
| Reviewer | Lettura diff, chiamanti ed evidenze; finding con gravità e file/riga |

L'accessibilità può restare nel Visual QA o richiedere uno specialista per interazioni complesse. Review indipendente significa un agente distinto; un secondo passaggio dello stesso agente è autoreview.

Ogni delega include un job delimitato, file consentiti, completamento e report sintetico con prove. Nessuna scrittura concorrente sullo stesso file. L'ownership descritta nelle istruzioni non isola il filesystem.

Genera recovery.md adattando [il protocollo di recupero](recovery.md) e richiamalo dall'orchestratore, da roles.md e da tutti e quattro i workflow. Ogni incarico deve identificare task, dipendenze, ownership e posizione del checkpoint; un agente che fallisce restituisce anche errore, risultati parziali e lavoro non verificato. L'orchestratore monitora gli incarichi con gli strumenti disponibili e comunica il problema appena lo rileva; il protocollo non crea un monitor in background.

## Configurazioni native

Prima di creare file agente/config nativi, verifica schema ufficiale corrente e config locali pertinenti senza stampare dati sensibili: percorso di discovery, campi, registrazione e supporto dell'host. Un file TOML presente non dimostra un agente registrato.

Preferisci impostazioni di progetto e preserva config globali. Se supporto/caricamento non verificabili, genera roles.md utilizzabile con la delega della sessione e marca l'integrazione nativa Not Run/Blocked. Non fissare nomi modello da conversazioni storiche.

## Quality gates e report

- Quick: modifica isolata, controllo statico pertinente, verifica mirata e review del diff.
- Standard: analisi dipendenze, controlli statici pertinenti, browser sugli stati/interazioni e review indipendente se disponibile.
- Deep: componenti condivisi, auth/ruoli o stato/API delicati; amplia i percorsi e viewport interessati, verifica contratti e cerca revisione distinta.

Ogni gate rispetta permessi locali ai test. Non installare suite per soddisfare il nome di un livello. In console/network distingui anomalie pertinenti da errori attesi negli scenari negativi.

Report: scope/file; criterio; Passed/Failed/Blocked/Not Run; comando o passi; risultato; limiti/prossima verifica utile. Se parziale, suddividi il criterio senza assegnare Passed all'intero flusso. Non includere payload sensibili.

## Manifest e riesecuzione

Salva JSON con versione bootstrap, root progetto, output posseduti con percorsi relativi e digest SHA-256 (escludi il manifest stesso), riferimenti esterni concordati e decisioni confermate. Evita timestamp variabili negli output identici.

1. Rileggi istruzioni e stato; confronta input e output desiderati.
2. Un file non posseduto dal manifest è contenuto utente.
3. Se digest e output desiderato coincidono, lascia invariato.
4. Se il digest differisce, preserva le personalizzazioni e integra solo nello scope; presenta i conflitti irrisolvibili.
5. Prima di sostituire contenuto non recuperabile, prepara backup fuori dalle directory scansionate per skill. Non cancellare file solo perché rimossi dal blueprint.
6. Aggiorna il manifest dopo la verifica degli output effettivi.

## Fonti da verificare quando servono config native

- https://learn.chatgpt.com/docs/build-skills
- https://learn.chatgpt.com/docs/agent-configuration/subagents

Non assumere che schemi e percorsi rimangano invariati.
