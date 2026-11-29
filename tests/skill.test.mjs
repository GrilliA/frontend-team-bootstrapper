import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dag, fingerprint, overlap, clean } from '../scripts/obs_run.mjs';
import { validateConfig, stageTeam, scanRepo } from '../scripts/validate_config.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.join(here, '..', 'scripts');
const node = process.execPath;
const tempRoots = new Set();
after(() => { for (const root of tempRoots) fs.rmSync(root, { recursive: true, force: true }); });

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'frontend-team-fixture-'));
  tempRoots.add(root);
  const repo = path.join(root, 'panel');
  const webmail = path.join(root, 'webmail');
  for (const dir of [repo, webmail]) {
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), 'No app changes during bootstrap.\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: path.basename(dir), scripts: { typecheck: 'tsc --noEmit' }, dependencies: { react: 'fixture' } }));
    fs.writeFileSync(path.join(dir, 'src', 'app.js'), 'original\n');
    git(dir, 'init', '-q'); git(dir, 'config', 'user.name', 'Fixture'); git(dir, 'config', 'user.email', 'fixture@example.invalid');
    git(dir, 'add', '.'); git(dir, 'commit', '-qm', 'Fixture');
  }
  fs.writeFileSync(path.join(root, 'AGENTS.md'), 'Parent instructions\n');
  const context = path.join(root, 'context.md'); fs.writeFileSync(context, '# Fixture context\nVerified repository commands; QA not executed.\n');
  const logs = path.join(root, 'logs');
  const roles = ['orchestrator', 'fe-developer', 'design-analyst', 'qa-engineer', 'visual-qa', 'reviewer', 'failure-analyzer'];
  const config = { schema_version: 2, provider: 'codex', risk: 'standard', max_retries: 2, max_parallel_writers: 1,
    models: { inherit: 'inherit', economy: 'inherit', capable: 'inherit' }, role_models: Object.fromEntries(roles.map(r => [r, 'inherit'])),
    projects: [repo, webmail].map(r => ({ id: path.basename(r), repo: r, context_file: context, qa_root: path.join(root, 'qa', path.basename(r)), obs_root: logs, commands: {} })) };
  return { root, repo, webmail, context, logs, config };
}
function git(cwd, ...args) {
  const p = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' });
  assert.equal(p.status, 0, p.stderr); return p.stdout;
}
function invoke(f, script, args = [], { input, ok = true } = {}) {
  const p = spawnSync(node, [path.join(scripts, script), ...args.map(String)], { input, encoding: 'utf8', env: process.env });
  if (ok) assert.equal(p.status, 0, `${p.stderr}${p.stdout}`); else assert.notEqual(p.status, 0, p.stdout);
  return p;
}
function obs(f, ...args) {
  return spawnSync(node, [path.join(scripts, 'obs_run.mjs'), '--root', f.logs, '--project', 'panel', '--repo', f.repo, ...args.map(String)], { encoding: 'utf8' });
}
function obsOk(f, ...args) { const p = obs(f, ...args); assert.equal(p.status, 0, `${p.stderr}${p.stdout}`); return p; }
function start(f, level = 'quick', workflow = 'bugfix', extra = []) { return obsOk(f, 'start', '--workflow', workflow, '--level', level, ...extra); }
function task(f, id = 'fix', agent = 'worker-1', paths = 'src/**', depends = '', access = 'write') {
  return obs(f, 'task', '--id', id, '--agent', agent, '--access', access, '--paths', paths, '--depends', depends, '--criteria', 'acceptance');
}
function taskOk(f, ...args) { const p = task(f, ...args); assert.equal(p.status, 0, `${p.stderr}${p.stdout}`); return p; }
function begin(f, id = 'fix') { return obsOk(f, 'transition', '--task', id, '--status', 'started'); }
function transition(f, id, status, ok = true) { return invoke(f, 'obs_run.mjs', ['--root', f.logs, '--project', 'panel', '--repo', f.repo, 'transition', '--task', id, '--status', status], { ok }); }
function check(f, id = 'fix', code = 0, name = 'verify', extras = [], ok = true) {
  return invoke(f, 'obs_run.mjs', ['--root', f.logs, '--project', 'panel', '--repo', f.repo, 'check', '--task', id, '--name', name, ...extras, '--', node, '-e', `process.exit(${code})`], { ok });
}
function result(f, id = 'fix', agent = 'worker-1', review = [], outcome = 'met', ok = true) {
  const file = path.join(f.root, `${id}-result.json`);
  fs.writeFileSync(file, JSON.stringify({ task_id: id, agent, status: 'done', checks: ['verify'], criteria: { acceptance: { outcome, evidence: 'fixture behavior' } }, unverified: [], contract_deviations: [], review_of: review }));
  return invoke(f, 'obs_run.mjs', ['--root', f.logs, '--project', 'panel', '--repo', f.repo, 'result', '--task', id, '--file', file], { ok });
}
function board(f) { return JSON.parse(obsOk(f, 'board').stdout); }
function event(f, provider, data, ok = true) {
  return invoke(f, 'obs_run.mjs', ['--root', f.logs, '--project', 'panel', '--repo', f.repo, 'event', '--provider', provider], { input: JSON.stringify(data), ok });
}

test('quick run succeeds without touching project files', (t) => {
  const f = fixture(); t.after(() => {}); const before = fingerprint(f.repo);
  start(f); taskOk(f); begin(f); check(f); result(f); transition(f, 'fix', 'passed'); obsOk(f, 'finish', '--status', 'passed');
  assert.equal(fingerprint(f.repo), before);
});
test('active run pointers partition projects; duplicate start is refused', () => {
  const f = fixture(); start(f); assert.notEqual(obs(f, 'start', '--workflow', 'bugfix').status, 0);
  invoke(f, 'obs_run.mjs', ['--root', f.logs, '--project', 'webmail', '--repo', f.webmail, 'start', '--workflow', 'bugfix']);
  assert.ok(fs.existsSync(path.join(f.logs, 'current', 'panel.json'))); assert.ok(fs.existsSync(path.join(f.logs, 'current', 'webmail.json')));
});
test('dependencies gate work and DAG cycle is rejected', () => {
  const f = fixture(); start(f); taskOk(f); taskOk(f, 'review', 'reviewer-2', '', 'fix', 'read');
  assert.notEqual(transition(f, 'review', 'started', false).status, 0);
  assert.notEqual(obs(f, 'task', '--id', 'bad', '--agent', 'x', '--criteria', 'x', '--depends', 'missing').status, 0);
  assert.throws(() => dag({ a: { depends: ['b'] }, b: { depends: ['a'] } }), /cycle/i);
});
test('writer conflicts block overlap while disjoint paths proceed', () => {
  const f = fixture(); start(f); taskOk(f); begin(f); taskOk(f, 'second', 'worker-2', 'src/app.js');
  assert.notEqual(transition(f, 'second', 'started', false).status, 0);
  taskOk(f, 'third', 'worker-3', 'docs/**'); transition(f, 'third', 'started');
});
test('missing evidence, blank writers, and mismatched result owners are rejected', () => {
  const f = fixture(); start(f); taskOk(f); begin(f); assert.notEqual(transition(f, 'fix', 'passed', false).status, 0);
  check(f); result(f, 'fix', 'other-agent', [], 'met', false); result(f, 'fix', 'worker-1', [], 'unverifiable', false);
  assert.notEqual(task(f, 'blank', 'x', '').status, 0);
});
test('failed checks consume retry budget, escalate at cap, and resume preserves attempts', () => {
  const f = fixture(); start(f); taskOk(f); begin(f);
  for (let n = 0; n < 3; n++) { check(f, 'fix', 7, `verify${n}`, [], false); if (n < 2) begin(f); }
  assert.equal(board(f).tasks.fix.escalated, true); assert.notEqual(check(f, 'fix', 0, 'again', [], false).status, 0);
  assert.notEqual(transition(f, 'fix', 'started', false).status, 0);
  obsOk(f, 'resume', '--task', 'fix', '--reason', 'User resolved external cause'); begin(f);
  assert.equal(board(f).tasks.fix.attempts, 4);
});
test('zero retry budget blocks second attempt', () => {
  const f = fixture(); start(f, 'quick', 'bugfix', ['--max-retries', '0']); taskOk(f); begin(f); check(f, 'fix', 1, 'verify', [], false);
  assert.notEqual(transition(f, 'fix', 'started', false).status, 0);
});
test('repository changes make task evidence stale', () => {
  const f = fixture(); start(f); taskOk(f); begin(f); check(f); result(f);
  fs.writeFileSync(path.join(f.repo, 'src', 'app.js'), 'changed\n'); assert.notEqual(transition(f, 'fix', 'passed', false).status, 0);
});
test('finish rechecks stale evidence and accepts partial status', () => {
  const f = fixture(); start(f); taskOk(f); begin(f); check(f); result(f); transition(f, 'fix', 'passed');
  fs.writeFileSync(path.join(f.repo, 'src', 'app.js'), 'changed\n');
  assert.notEqual(obs(f, 'finish', '--status', 'passed').status, 0); obsOk(f, 'finish', '--status', 'partial');
});
test('standard completion requires an independent review', () => {
  const f = fixture(); start(f, 'standard'); taskOk(f); begin(f); check(f); result(f); transition(f, 'fix', 'passed');
  assert.notEqual(obs(f, 'finish', '--status', 'passed').status, 0);
  taskOk(f, 'review', 'reviewer-2', '', 'fix', 'read'); begin(f, 'review'); check(f, 'review'); result(f, 'review', 'reviewer-2', ['fix']); transition(f, 'review', 'passed'); obsOk(f, 'finish', '--status', 'passed');
});
test('self review is rejected', () => {
  const f = fixture(); start(f, 'deep'); taskOk(f); begin(f); check(f); result(f); transition(f, 'fix', 'passed');
  taskOk(f, 'review', 'worker-1', '', 'fix', 'read'); begin(f, 'review'); check(f, 'review'); result(f, 'review', 'worker-1', ['fix'], 'met', false);
});
test('qa-only policy forbids app writes', () => {
  const f = fixture(); start(f, 'quick', 'qa-only');
  assert.notEqual(task(f, 'bad', 'x', 'src/**').status, 0); taskOk(f, 'qa', 'qa-agent', '', '', 'read');
});
test('traversal, project id traversal, and logs under repo are refused', () => {
  const f = fixture(); start(f);
  assert.notEqual(task(f, '../outside', 'x').status, 0); assert.notEqual(task(f, 'bad', 'x', '../other').status, 0);
  assert.notEqual(invoke(f, 'obs_run.mjs', ['--root', path.join(f.repo, 'logs'), '--project', 'panel', '--repo', f.repo, 'start', '--workflow', 'bugfix'], { ok: false }).status, 0);
  assert.equal(fs.existsSync(path.join(f.repo, 'logs')), false);
  assert.notEqual(obs(f, 'board', '--unknown-option', 'x').status, 0, 'unknown CLI options must be rejected');
});
test('event ingestion validates JSON/provider, redacts messages, and rejects absent/finished run', () => {
  const f = fixture(); assert.notEqual(event(f, 'codex', {}, false).status, 0); start(f);
  assert.notEqual(invoke(f, 'obs_run.mjs', ['--root', f.logs, '--project', 'panel', '--repo', f.repo, 'event', '--provider', 'codex'], { input: '{', ok: false }).status, 0);
  event(f, 'codex', { event: 'test', message: 'token=abc-secret-value' });
  let run = JSON.parse(fs.readFileSync(path.join(f.logs, 'current', 'panel.json'), 'utf8')).run_id;
  let log = fs.readFileSync(path.join(f.logs, 'runs', 'panel', run, 'events.jsonl'), 'utf8'); assert.ok(!log.includes('abc-secret-value'));
  event(f, 'claude-code', { hook_event_name: 'SubagentStop', agent_id: 'a' });
  assert.notEqual(event(f, 'claude-code', { event: 'wrong' }, false).status, 0);
  obsOk(f, 'finish', '--status', 'partial'); assert.notEqual(event(f, 'codex', { event: 'late' }, false).status, 0);
});
test('check preserves real exit codes and redacts output while keeping logs valid', () => {
  const f = fixture(); start(f); taskOk(f); begin(f);
  const p = invoke(f, 'obs_run.mjs', ['--root', f.logs, '--project', 'panel', '--repo', f.repo, 'check', '--task', 'fix', '--name', 'verify', '--', node, '-e', 'console.log("password=sensitive-value")']);
  assert.equal(p.status, 0); const state = board(f); const log = fs.readFileSync(path.join(f.logs, 'runs', 'panel', state.run_id, state.tasks.fix.checks.verify.log), 'utf8');
  assert.ok(!log.includes('sensitive-value'));
});
test('timed out checks return 124 and block task', () => {
  const f = fixture(); start(f); taskOk(f); begin(f);
  const p = invoke(f, 'obs_run.mjs', ['--root', f.logs, '--project', 'panel', '--repo', f.repo, 'check', '--task', 'fix', '--name', 'slow', '--timeout', '0.05', '--', node, '-e', 'setTimeout(()=>{},1000)'], { ok: false });
  assert.equal(p.status, 124); assert.equal(board(f).tasks.fix.status, 'blocked');
});
test('config validates isolation and staging never overwrites or stages inside repo', () => {
  const f = fixture(); assert.equal(validateConfig(f.config), f.config); const before = [fingerprint(f.repo), fingerprint(f.webmail)];
  const output = path.join(f.root, 'staged-team'); stageTeam(f.config, 'panel', output); assert.ok(fs.existsSync(path.join(output, 'bootstrap-manifest.json')));
  assert.throws(() => stageTeam(f.config, 'panel', output)); assert.throws(() => stageTeam(f.config, 'panel', path.join(f.repo, 'team')));
  assert.deepEqual([fingerprint(f.repo), fingerprint(f.webmail)], before);
  for (const [field, value] of [['qa_root', path.join(f.webmail, 'qa')], ['obs_root', path.join(f.repo, 'logs')]]) {
    const bad = structuredClone(f.config); bad.projects[0][field] = value; assert.throws(() => validateConfig(bad));
  }
  const duplicate = structuredClone(f.config); duplicate.projects[1].qa_root = duplicate.projects[0].qa_root; assert.throws(() => validateConfig(duplicate));
  const filesystemRoot = structuredClone(f.config); filesystemRoot.projects[0].obs_root = path.parse(f.root).root; assert.throws(() => validateConfig(filesystemRoot), /outside|isolated/i);
});
test('staging renders orchestrators, shared core links, Claude adapters and agents from templates', () => {
  const f = fixture(); const config = structuredClone(f.config); config.projects[0].stacks = ['fe', 'be'];
  const output = path.join(f.root, 'staged-full'); stageTeam(config, 'panel', output);
  const skills = path.join(output, '.codex', 'skills');
  for (const rel of ['orchestration-core/references/spec.md', 'frontend-orchestrator/SKILL.md', 'frontend-orchestrator/references/workflows.md', 'backend-orchestrator/references/workflows.md']) assert.ok(fs.existsSync(path.join(skills, rel)), rel);
  assert.equal(fs.readlinkSync(path.join(skills, 'frontend-orchestrator', 'references', 'spec.md')), '../../orchestration-core/references/spec.md');
  assert.ok(fs.readFileSync(path.join(skills, 'frontend-orchestrator', 'references', 'spec.md'), 'utf8').includes('Prova prima del codice'));
  for (const agent of ['fe-developer', 'fe-reviewer', 'be-developer', 'be-reviewer', 'failure-analyzer']) assert.ok(fs.existsSync(path.join(output, '.claude', 'agents', agent + '.md')), agent);
  assert.equal(fs.readlinkSync(path.join(output, '.claude', 'skills', 'backend-orchestrator', 'references')), '../../../.codex/skills/backend-orchestrator/references');
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.isFile() ? [path.join(d, e.name)] : []);
  for (const file of walk(output).filter(x => x.endsWith('.md'))) assert.ok(!fs.readFileSync(file, 'utf8').includes('{{'), file);
  const manifest = JSON.parse(fs.readFileSync(path.join(output, 'bootstrap-manifest.json'), 'utf8')); assert.deepEqual(manifest.stacks, ['fe', 'be']);
});

test('symlink QA root, nested repo, and non-root Git path are rejected', () => {
  const f = fixture(); const link = path.join(f.root, 'link'); fs.symlinkSync(f.repo, link, 'dir');
  const bad = structuredClone(f.config); bad.projects[0].qa_root = path.join(link, 'qa'); assert.throws(() => validateConfig(bad));
  assert.notEqual(invoke(f, 'obs_run.mjs', ['--repo', path.join(f.repo, 'src'), '--root', path.join(f.repo, 'logs'), '--project', 'panel', 'start', '--workflow', 'bugfix'], { ok: false }).status, 0);
  const nested = structuredClone(f.config); nested.projects[0].repo = path.join(f.repo, 'src'); assert.throws(() => validateConfig(nested));
});
test('normalized path aliases cannot evade ownership', () => {
  for (const alias of ['src/./app.js', '././src/app.js', 'src//app.js']) assert.equal(overlap('src/app.js', alias), true);
  const f = fixture(); start(f); taskOk(f, 'fix', 'worker-1', 'src/app.js'); begin(f); taskOk(f, 'alias', 'worker-2', 'src/./app.js');
  assert.notEqual(transition(f, 'alias', 'started', false).status, 0);
});
test('qa-only still requires explicit paths for a writer', () => {
  const f = fixture(); start(f, 'quick', 'qa-only'); assert.notEqual(task(f, 'bad', 'x', '').status, 0);
});
test('failure analysis records diagnosis without consuming retry budget', () => {
  const f = fixture(); start(f); taskOk(f); begin(f); check(f, 'fix', 1, 'verify', [], false);
  obsOk(f, 'failure', '--task', 'fix', '--cause-status', 'hypothesis', '--description', 'fixture cause', '--stage', 'check', '--severity', 'medium', '--strategy', 'inspect fixture', '--evidence', 'check log', '--next-action', 'confirm cause');
  const item = board(f).tasks.fix; assert.equal(item.attempts, 1); assert.equal(item.status, 'failed'); assert.equal(item.diagnoses[0].cause_status, 'hypothesis');
});
test('recursive redaction keeps structured JSON serializable', () => {
  const value = clean({ message: 'token=abc', nested: { password: 'private' }, items: ['Authorization: Bearer abc'] });
  assert.doesNotThrow(() => JSON.stringify(value)); assert.ok(!JSON.stringify(value).includes('abc')); assert.ok(!JSON.stringify(value).includes('private'));
});
test('external QA repository fingerprint invalidates check evidence', () => {
  const f = fixture(); const qa = path.join(f.root, 'qa-repo'); fs.mkdirSync(qa); fs.writeFileSync(path.join(qa, 'check.txt'), 'baseline');
  git(qa, 'init', '-q'); git(qa, 'config', 'user.name', 'Fixture'); git(qa, 'config', 'user.email', 'fixture@example.invalid'); git(qa, 'add', '.'); git(qa, 'commit', '-qm', 'Fixture');
  start(f); taskOk(f); begin(f);
  invoke(f, 'obs_run.mjs', ['--root', f.logs, '--project', 'panel', '--repo', f.repo, 'check', '--task', 'fix', '--name', 'verify', '--cwd', qa, '--', node, '-e', 'console.log("QA fixture")']); result(f);
  fs.writeFileSync(path.join(qa, 'check.txt'), 'changed'); assert.notEqual(transition(f, 'fix', 'passed', false).status, 0);
});
test('scan finds nested and parent instructions without modifying repository', () => {
  const f = fixture(); fs.writeFileSync(path.join(f.repo, 'src', 'AGENTS.md'), 'Nested instructions'); const before = fingerprint(f.repo);
  const info = scanRepo(f.repo); const paths = info.instruction_files.map(p => p.path); assert.ok(paths.includes('src/AGENTS.md')); assert.ok(paths.some(p => path.basename(p) === 'AGENTS.md' && path.dirname(p) === fs.realpathSync(f.root)), JSON.stringify(paths));
  assert.equal(fingerprint(f.repo), before);
});
test('event CLI honors the 64 KiB input limit', () => {
  const f = fixture(); start(f);
  const p = spawnSync(node, [path.join(scripts, 'obs_run.mjs'), '--root', f.logs, '--project', 'panel', '--repo', f.repo, 'event', '--provider', 'codex'], { input: JSON.stringify({ event: 'large', message: 'x'.repeat(66 * 1024) }), encoding: 'utf8' });
  assert.notEqual(p.status, 0);
});
test('project lock serializes concurrent runs and explicit unlock removes dead lock', async () => {
  const f = fixture(); start(f); taskOk(f); begin(f);
  const activeCheck = spawn(node, [path.join(scripts, 'obs_run.mjs'), '--root', f.logs, '--project', 'panel', '--repo', f.repo, 'check', '--task', 'fix', '--name', 'slow', '--', node, '-e', 'setTimeout(()=>{},1200)'], { stdio: 'ignore' });
  const lockDir = path.join(f.logs, 'panel.lock.d');
  for (let n = 0; n < 100 && !fs.existsSync(lockDir); n++) await new Promise(resolve => setTimeout(resolve, 10));
  assert.ok(fs.existsSync(lockDir), 'check should hold project lock while running');
  const blocked = obs(f, 'board'); assert.notEqual(blocked.status, 0, 'second CLI must fail while check owns project lock');
  await new Promise((resolve, reject) => { activeCheck.once('error', reject); activeCheck.once('exit', code => code === 0 ? resolve() : reject(new Error(`check exited ${code}`))); });

  const runId = board(f).run_id;
  const deadOwner = spawnSync(node, ['-e', 'process.exit(0)'], { stdio: 'ignore' }); assert.equal(deadOwner.status, 0);
  fs.mkdirSync(lockDir, { recursive: true });
  fs.writeFileSync(path.join(lockDir, 'owner.json'), JSON.stringify({ pid: 2147483647, hostname: os.hostname(), token: 'fixture-lock-token', run_id: runId }));
  const liveUnlock = invoke(f, 'obs_run.mjs', ['--root', f.logs, '--project', 'panel', '--repo', f.repo, 'unlock', '--reason', 'dead owner recovery fixture'], { ok: true });
  assert.equal(liveUnlock.status, 0);
  const refreshed = obs(f, 'board'); assert.equal(refreshed.status, 0, refreshed.stderr);
});

test('unlock refuses a live writer or a live recorded check process', () => {
  const f=fixture();start(f);
  const directory=path.join(f.logs,'panel.lock.d');fs.mkdirSync(directory);
  const file=path.join(directory,'owner.json');
  fs.writeFileSync(file,JSON.stringify({pid:process.pid,hostname:os.hostname(),token:'live-owner'}));
  const args=['--root',f.logs,'--project','panel','--repo',f.repo,'unlock','--reason','fixture'];
  invoke(f,'obs_run.mjs',args,{ok:false});assert.equal(fs.existsSync(file),true);
  fs.writeFileSync(file,JSON.stringify({pid:2147483647,child_pid:process.pid,hostname:os.hostname(),token:'live-check'}));
  invoke(f,'obs_run.mjs',args,{ok:false});assert.equal(fs.existsSync(file),true);
});
test('output limit and missing executable cannot produce successful checks', () => {
  const f=fixture();start(f);taskOk(f);begin(f);
  const common=['--root',f.logs,'--project','panel','--repo',f.repo];
  const overflow=invoke(f,'obs_run.mjs',[...common,'check','--task','fix','--name','overflow','--',node,'-e','process.stdout.write("x".repeat(9*1024*1024))'],{ok:false});
  assert.equal(overflow.status,125);assert.equal(board(f).tasks.fix.status,'failed');
  begin(f);
  const missing=invoke(f,'obs_run.mjs',[...common,'check','--task','fix','--name','missing','--',path.join(f.root,'no-such-command')],{ok:false});
  assert.equal(missing.status,127);assert.equal(fs.existsSync(path.join(f.logs,'panel.lock.d')),false);
});
test('event ingestion saves selected fields only and never completes a task', () => {
  const f=fixture();start(f);taskOk(f);
  event(f,'manual',{event:'inspection',task_id:'fix',message:'observed',raw_payload:{secret:'do-not-save'},tool_input:'do-not-save',transcript_path:'/private/do-not-save'});
  const state=board(f);assert.equal(state.tasks.fix.status,'planned');
  const lines=fs.readFileSync(path.join(f.logs,'runs','panel',state.run_id,'events.jsonl'),'utf8').trim().split('\n');
  const last=JSON.parse(lines.at(-1));assert.equal(last.event,'provider.event');assert.equal(last.provider_event,'inspection');
  assert.equal(lines.at(-1).includes('do-not-save'),false);
});

test('scan refuses an existing dangling symlink instead of creating its repository target', () => {
  const f=fixture();const link=path.join(f.root,'scan-link.json'),target=path.join(f.repo,'unexpected.json');
  fs.symlinkSync(target,link);
  invoke(f,'validate_config.mjs',['scan',f.repo,'--json',link],{ok:false});
  assert.equal(fs.existsSync(target),false);
  assert.throws(()=>stageTeam(f.config,'panel',link));
});
