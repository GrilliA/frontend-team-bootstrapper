# Provenienza e migrazione 2.1.0

Aggiornata il 3 novembre 2026 su richiesta dell'utente: strumenti eseguibili in
JavaScript/Node, con due entrypoint operativi e test separati, senza dipendenze nuove.

Fonti originali recuperate: skill frontend-team-bootstrapper installata e allegato
frontend-team-bootstrapper.zip della chat «Confronto skill», ID
6ae98f1d-6eb4-83ed-bcb6-59db588e5a05. `/mnt/data` non era presente nella sessione;
è stata usata la copia allegata recuperata dal servizio chat. Digest in metadata.json.
La versione originale è stata recuperata, non ricostruita dal solo contesto.

La2.0.0 adattava i tre script Python dello ZIP. La2.1.0 conserva quei contratti e
li porta in `obs_run.mjs` e `validate_config.mjs`; la ricezione eventi è il sottocomando
`event` del runner, mentre discovery e generazione sono `scan`/`stage` del validatore.
La suite usa node:test in tests/skill.test.mjs. I file Python non sono distribuiti
come runtime, ma restano recuperabili dal backup dell'aggiornamento.

Conservati discovery, chiarimenti, multi-progetto, quattro workflow, QA esterno,
review indipendente, gate rischio/modelli, failure analysis e personalizzazioni qbpanel.
Non sono distribuiti impostazioni hook o un installatore che sovrascriva l'app.
La configurazione e i ruoli sono portabili; non registrano agenti o API native.

Documentazione ufficiale consultata:
- [Codex skills](https://learn.chatgpt.com/docs/build-skills)
- [Codex subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents)
- [Claude Code subagents](https://code.claude.com/docs/en/sub-agents)
- [Claude Code hooks](https://code.claude.com/docs/en/hooks)
- [Node child processes](https://nodejs.org/docs/latest-v24.x/api/child_process.html)
- [Node file system](https://nodejs.org/docs/latest-v24.x/api/fs.html)
- [Node test runner](https://nodejs.org/docs/latest-v24.x/api/test.html)

Nessuna registrazione nativa automatica e nessuna promessa di notifiche background.
La migrazione richiede fermare i vecchi writer prima di usare il nuovo lock a directory.

## 3.0.0

Generazione da `templates/`: core condiviso (spec C/I/L, prova prima del codice, review in due fasi, file per task), orchestratori frontend e backend, adapter Claude Code e subagent, ricavati in forma generica da un orchestratore usato in produzione su un progetto Rails/React. L'intervista chiede dove vanno i test; `install.sh` installa per Codex e Claude Code.
