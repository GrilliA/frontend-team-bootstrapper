#!/usr/bin/env node
/** Portable team configuration, skill validation, repository discovery and staging. Node >=22; built-ins only. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROLES = ['orchestrator','fe-developer','design-analyst','qa-engineer','visual-qa','reviewer','failure-analyzer'];
const ID = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/;
const require = (ok, message) => { if (!ok) throw new Error(message); };
const ident = (v) => { require(typeof v === 'string' && ID.test(v), 'Invalid identifier'); return v; };
const exists = (p) => fs.lstatSync(p, {throwIfNoEntry:false}) !== undefined;
const canonical = (p) => {
  require(typeof p === 'string' && path.isAbsolute(p), 'Absolute path required');
  // realpath handles symlink ancestors even when the leaf itself does not exist.
  let resolved = path.resolve(p), suffix = [];
  while (!exists(resolved)) { const parent = path.dirname(resolved); require(parent !== resolved, 'Cannot resolve path'); suffix.unshift(path.basename(resolved)); resolved = parent; }
  return path.join(fs.realpathSync(resolved), ...suffix);
};
const inside = (a,b) => { const rel=path.relative(b,a); return rel==='' || (rel!=='..'&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel)); };
const overlap = (a,b) => inside(a,b) || inside(b,a);
const redact = (value) => String(value).replace(/((?:authorization|password|passwd|token|secret|api[_-]?key)\s*[=:]\s*)(?:Bearer\s+)?[^\s,;]+/gi,'$1[REDACTED]').replace(/(?:sk-|ghp_|xox[baprs]-)[A-Za-z0-9_-]{12,}/g,'[REDACTED]');
const git = (cwd, args, extraEnv={}) => {
  const r = spawnSync('git', ['-C',cwd,...args], {encoding:'utf8',timeout:30000,env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_CONFIG_COUNT:'1',GIT_CONFIG_KEY_0:'core.fsmonitor',GIT_CONFIG_VALUE_0:'false',...extraEnv}});
  require(!r.error && r.status === 0, `Git command failed: ${args[0]}`); return r.stdout.trim();
};

export function validateConfig(data, {checkPaths=true}={}) {
  require(data && typeof data==='object' && !Array.isArray(data) && data.schema_version===2,'schema_version must be 2');
  require(['codex','claude-code','manual'].includes(data.provider),'Unsupported provider');
  require(['quick','standard','deep'].includes(data.risk),'Invalid risk');
  require(Number.isInteger(data.max_retries) && data.max_retries>=0 && data.max_retries<=2,'max_retries must be 0..2');
  require(data.max_parallel_writers===1,'Portable staging supports one writer; split scopes manually after ownership review');
  require(data.models && typeof data.models==='object' && !Array.isArray(data.models),'models required');
  require(Object.keys(data.models).length===3 && ['economy','capable','inherit'].every(k=>k in data.models),'models profiles: economy/capable/inherit');
  require(Object.values(data.models).every(v=>typeof v==='string'&&v.trim()),'Model values required; use inherit if unresolved');
  require(data.role_models && Object.keys(data.role_models).length===ROLES.length && ROLES.every(r=>r in data.role_models),'role_models must map every role');
  require(Object.values(data.role_models).every(v=>Object.hasOwn(data.models,v)),'Unknown model profile');
  require(Array.isArray(data.projects)&&data.projects.length,'projects required');
  const ids=new Set(), repos=[], external=[];
  for (const p of data.projects) {
    require(p&&typeof p==='object'&&!Array.isArray(p),'Project must be object');
    const id=ident(p.id); require(!ids.has(id),'Duplicate project'); ids.add(id);
    const repo=canonical(p.repo), context=canonical(p.context_file); repos.push(repo);
    if(checkPaths){ require(fs.statSync(repo).isDirectory()&&fs.statSync(context).isFile(),'Repository/context missing'); require(path.resolve(git(repo,['rev-parse','--show-toplevel']))===repo,'Project repo must be actual Git root'); }
    external.push([id,'obs',canonical(p.obs_root)]);
    if(p.qa_root!=null) external.push([id,'qa',canonical(p.qa_root)]);
    const commands=p.commands??{}; require(commands&&typeof commands==='object'&&!Array.isArray(commands),'commands must be object');
    for(const [name,argv] of Object.entries(commands)){ident(name);require(Array.isArray(argv)&&argv.length>0&&argv.every(x=>typeof x==='string'),'Command must be argv list');}
  }
  for(let i=0;i<repos.length;i++) for(let j=0;j<i;j++) require(!overlap(repos[i],repos[j]),'Nested project roots require separate explicit scopes');
  for(let i=0;i<external.length;i++){
    const [key,kind,p]=external[i];
    require(!repos.some(r=>overlap(p,r)),'QA/observability must be outside every repository');
    for(let j=0;j<i;j++){
      const [ok,ot,q]=external[j]; if(kind==='obs'&&ot==='obs'&&p===q) continue;
      require(!overlap(p,q),'QA roots must be isolated from other QA and observability');
    }
  }
  return data;
}

// Template links resolve only once installed in a project, so templates/ is not link-checked here.
const mdFiles = (root) => {
  const out=[]; const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory()){if(d===root&&e.name==='templates')continue;walk(p);}else if(e.isFile()&&e.name.endsWith('.md'))out.push(p);}};walk(root);return out;
};
export function validateSkill(root) {
  root=path.resolve(root); const skill=fs.readFileSync(path.join(root,'SKILL.md'),'utf8');
  require(skill.startsWith('---\n'),'Missing frontmatter'); const end=skill.indexOf('\n---',4); require(end>=0,'Invalid frontmatter');
  const fm=skill.slice(4,end); require(/^name:\s*frontend-team-bootstrapper\s*$/m.test(fm)&&/^description:\s*.+/m.test(fm),'Invalid skill metadata');
  for(const f of ['agents/openai.yaml','metadata.json','install.sh','scripts/obs_run.mjs','scripts/validate_config.mjs','tests/skill.test.mjs','templates/orchestration-core/references/spec.md','templates/frontend-orchestrator/SKILL.md','templates/backend-orchestrator/SKILL.md','templates/claude-skills/frontend-orchestrator.md','templates/claude-skills/backend-orchestrator.md','templates/claude-agents/failure-analyzer.md']) require(fs.statSync(path.join(root,f),{throwIfNoEntry:false})?.isFile(),'Missing '+f);
  for(const file of mdFiles(root)) for(const match of fs.readFileSync(file,'utf8').matchAll(/\[[^\]]*\]\(([^)]+)\)/g)){
    const ref=match[1];if(ref.includes('://')||ref.startsWith('#'))continue;
    const local=path.resolve(path.dirname(file),decodeURIComponent(ref.split('#')[0]));
    require(exists(local)&&(fs.statSync(local).isFile()||fs.statSync(local).isDirectory()),`Broken link in ${path.basename(file)}: ${ref}`);
  }
  const meta=JSON.parse(fs.readFileSync(path.join(root,'metadata.json'),'utf8'));
  const skillVersion=(fm.match(/^\s*version:\s*"?([0-9.]+)"?\s*$/m)||[])[1];require(meta.version===skillVersion&&meta.native_registration==='not-performed','Invalid package metadata'); return true;
}

const SKIP=new Set(['node_modules','.git','dist','build','.next','.nuxt','coverage','vendor','.venv','venv','__pycache__','.turbo','.cache','target','.idea','.vscode','out','storybook-static']);
const VISIBLE=new Set(['.github','.claude','.agents','.codex','.circleci','.gitlab']);
const JS=new Map(Object.entries({react:['frontend','React'], 'react-dom':['frontend','React DOM'],next:['frontend','Next.js'],vue:['frontend','Vue'],nuxt:['frontend','Nuxt'], '@angular/core':['frontend','Angular'],svelte:['frontend','Svelte'],'@sveltejs/kit':['frontend','SvelteKit'],'solid-js':['frontend','Solid'],preact:['frontend','Preact'],jquery:['frontend','jQuery'],'react-router-dom':['routing','React Router'],'@tanstack/react-router':['routing','TanStack Router'],redux:['state','Redux'],'@reduxjs/toolkit':['state','Redux Toolkit'],zustand:['state','Zustand'],pinia:['state','Pinia'],'@tanstack/react-query':['data','TanStack Query'],swr:['data','SWR'],axios:['data','Axios'],vite:['build','Vite'],webpack:['build','Webpack'],typescript:['typecheck','TypeScript'],eslint:['lint','ESLint'],prettier:['lint','Prettier'],jest:['test_unit','Jest'],vitest:['test_unit','Vitest'],'@playwright/test':['test_e2e','Playwright'],playwright:['test_e2e','Playwright'],cypress:['test_e2e','Cypress'],tailwindcss:['styling','Tailwind'],express:['backend','Express'],'@nestjs/core':['backend','NestJS'],fastify:['backend','Fastify'],prisma:['database','Prisma'],'@prisma/client':['database','Prisma'],typeorm:['database','TypeORM'],mongoose:['database','Mongoose'],pg:['database','node-postgres'],zod:['api_contract','Zod']}));
const MARK=new Map(Object.entries({'go.mod':['backend','Go'],'Cargo.toml':['backend','Rust'],'pom.xml':['backend','Java/Maven'],'build.gradle':['backend','Java/Gradle'],'build.gradle.kts':['backend','Kotlin/Gradle'],'composer.json':['backend','PHP/Composer'],Gemfile:['backend','Ruby/Bundler'],artisan:['backend','Laravel'],'manage.py':['backend','Django'],Dockerfile:['container','Docker'],'docker-compose.yml':['container','Docker Compose'],'docker-compose.yaml':['container','Docker Compose'],'compose.yml':['container','Docker Compose'],'compose.yaml':['container','Docker Compose'],'pnpm-workspace.yaml':['monorepo','pnpm workspaces'],'turbo.json':['monorepo','Turborepo'],'nx.json':['monorepo','Nx'],'lerna.json':['monorepo','Lerna'],'playwright.config.ts':['test_e2e','Playwright'],'playwright.config.js':['test_e2e','Playwright'],'cypress.config.ts':['test_e2e','Cypress'],'vite.config.ts':['build','Vite'],'vite.config.js':['build','Vite'],'tsconfig.json':['typecheck','TypeScript'],'schema.prisma':['database','Prisma'],Makefile:['tooling','Make']}));
const PY=new Map(Object.entries({django:['backend','Django'],flask:['backend','Flask'],fastapi:['backend','FastAPI'],sqlalchemy:['database','SQLAlchemy'],pytest:['test_unit','pytest'],mypy:['typecheck','mypy'],ruff:['lint','Ruff'],celery:['backend','Celery'],pydantic:['api_contract','Pydantic']}));
const INSTRUCTIONS=['CLAUDE.md','CLAUDE.local.md','AGENTS.md','.cursorrules','.github/copilot-instructions.md','CONTRIBUTING.md','README.md','docs/ARCHITECTURE.md','ARCHITECTURE.md'];
export function scanRepo(root) {
  root=fs.realpathSync(root); require(fs.statSync(root).isDirectory(),'Repository path is not a directory');
  const res={repo:root,name:path.basename(root),instruction_files:[],manifests:[],stack:{},ci:[],commands:{},workspaces:[],packages:[],claude_config:{},git:{},notes:[]};
  const add=(cat,label,source)=>{const x=res.stack[cat]??={};x[label]??=[];if(!x[label].includes(source))x[label].push(source);};
  for(let p=path.dirname(root);p!==path.dirname(p);p=path.dirname(p)){const f=path.join(p,'AGENTS.md');if(exists(f))res.instruction_files.push({path:f,bytes:fs.statSync(f).size});}
  for(const f of INSTRUCTIONS){const p=path.join(root,f);if(exists(p)&&fs.statSync(p).isFile())res.instruction_files.push({path:f,bytes:fs.statSync(p).size});}
  for(const [p,system] of Object.entries({'.github/workflows':'GitHub Actions','.gitlab-ci.yml':'GitLab CI',Jenkinsfile:'Jenkins','.circleci':'CircleCI','azure-pipelines.yml':'Azure Pipelines','bitbucket-pipelines.yml':'Bitbucket Pipelines'})){const full=path.join(root,p);if(exists(full))res.ci.push({system,path:p,files:fs.statSync(full).isDirectory()?fs.readdirSync(full).filter(x=>/\.ya?ml$/.test(x)).sort():[]});}
  const head=path.join(root,'.git','HEAD');if(exists(head))res.git.head=fs.readFileSync(head,'utf8').trim().replace('ref: refs/heads/','');res.git.is_repo=fs.statSync(path.join(root,'.git'),{throwIfNoEntry:false})?.isDirectory()??false;
  try{res.git.status=git(root,['status','--short','--branch']);}catch{res.git.status='unavailable';}
  const queue=[['',root,0]]; while(queue.length){const [rel,dir,depth]=queue.shift();let entries;try{entries=fs.readdirSync(dir,{withFileTypes:true});}catch{continue;}
    for(const e of entries){const rp=rel?`${rel}/${e.name}`:e.name,full=path.join(dir,e.name);
      if(e.isDirectory()){if(['migrations','db/migrate'].includes(e.name))add('database',`folder ${e.name}`,rp);if(['k8s','kubernetes','helm','terraform','infra'].includes(e.name))add('deploy',e.name,rp);if(['e2e','tests','__tests__'].includes(e.name))add('test_unit',`folder ${e.name}`,rp);if(depth<4&&!SKIP.has(e.name)&&(!e.name.startsWith('.')||VISIBLE.has(e.name)))queue.push([rp,full,depth+1]);continue;}
      if(!e.isFile())continue;
      if(e.name==='AGENTS.md'&&rp!=='AGENTS.md')res.instruction_files.push({path:rp,bytes:fs.statSync(full).size});
      if(MARK.has(e.name))add(...MARK.get(e.name),rp);
      if(e.name==='package.json'){
        res.manifests.push(rp);let pkg={};try{pkg=JSON.parse(fs.readFileSync(full,'utf8'));}catch{} const pd=rel||'.';res.packages.push({dir:pd,name:pkg.name??null,private:pkg.private??false});
        for(const deps of [pkg.dependencies,pkg.devDependencies,pkg.peerDependencies])for(const [dep,v] of Object.entries(deps??{})){if(JS.has(dep)){const [c,l]=JS.get(dep);add(c,`${l} ${v}`.trim(),rp);}else if(dep.startsWith('@storybook/'))add('design_system','Storybook',rp);}
        const ws=pkg.workspaces;if(ws)res.workspaces.push(...(Array.isArray(ws)?ws:ws.packages??[]));for(const [n,c] of Object.entries(pkg.scripts??{}))if(/^(dev|start|serve|build|test(?::.*)?|e2e(?::.*)?|lint(?::.*)?|typecheck|type-check|tsc|check|format|storybook|migrate|db:.*|deploy|release|preview|ci|visual.*|a11y.*)$/.test(n))(res.commands[pd]??={})[n]=redact(c);
      } else if(['requirements.txt','pyproject.toml','Pipfile','setup.cfg'].includes(e.name)){res.manifests.push(rp);const t=fs.readFileSync(full,'utf8').toLowerCase();for(const [d,v] of PY)if(new RegExp(`(^|[\\s\\"'\\[,])${d}([\\s=<>~!\\[\\"',;]|$)`,'m').test(t))add(...v,rp);
      } else if(['go.mod','Cargo.toml','pom.xml','build.gradle','build.gradle.kts','composer.json','Gemfile'].includes(e.name))res.manifests.push(rp);
      else if(['package-lock.json','yarn.lock','pnpm-lock.yaml','bun.lockb','poetry.lock','uv.lock'].includes(e.name))add('package_manager',({'package-lock.json':'npm','yarn.lock':'yarn','pnpm-lock.yaml':'pnpm','bun.lockb':'bun','poetry.lock':'poetry','uv.lock':'uv'})[e.name],rp);
      else if(e.name==='Makefile'){const targets=[...fs.readFileSync(full,'utf8').matchAll(/^([\w.-]+):(?!=)/gm)].map(x=>x[1]);if(targets.length)(res.commands[`make (${rel||'.'})`]??={}).targets=[...new Set(targets)].sort().slice(0,40).join(' ');}
    }
  }
  const cd=path.join(root,'.claude'),cc=res.claude_config;cc.exists=exists(cd)&&fs.statSync(cd).isDirectory();if(cc.exists){const names=(d,fn)=>exists(path.join(cd,d))?fs.readdirSync(path.join(cd,d)).filter(fn).sort():[];cc.agents=names('agents',x=>x.endsWith('.md'));cc.skills=names('skills',x=>exists(path.join(cd,'skills',x,'SKILL.md')));cc.commands=names('commands',()=>true);let settings=null;try{settings=JSON.parse(fs.readFileSync(path.join(cd,'settings.json'),'utf8'));}catch{}cc.settings_json=settings!==null;cc.hooks=Object.keys(settings?.hooks??{}).sort();cc.team_manifest=exists(path.join(cd,'team-manifest.json'));}
  const cm=path.join(root,'CLAUDE.md');if(exists(cm))cc.claude_md_managed_blocks=[...fs.readFileSync(cm,'utf8').matchAll(/<!-- BEGIN ([a-z0-9-]+) -->/g)].map(x=>x[1]);
  const fe='frontend'in res.stack,be='backend'in res.stack,packages=res.packages.filter(p=>p.dir!=='.').map(p=>p.dir);let shape='unknown';if(res.workspaces.length||'monorepo'in res.stack)shape='monorepo';else if(fe&&be)shape='single-repo fullstack';else if(fe)shape='frontend-only';else if(be)shape='backend-only';
  res.summary={shape_hypothesis:shape,has_frontend:fe,has_backend:be,has_database:'database'in res.stack,has_e2e:'test_e2e'in res.stack,has_visual_tests:'test_visual'in res.stack,has_ci:!!res.ci.length,has_container:'container'in res.stack,sub_packages:packages.slice(0,30),instruction_files_found:res.instruction_files.map(f=>f.path)};return res;
}

export const STACKS = {
  fe: { skill: 'frontend-orchestrator', agents: ['fe-developer', 'fe-design-analyst', 'fe-qa', 'fe-reviewer'] },
  be: { skill: 'backend-orchestrator', agents: ['be-developer', 'be-contract-analyst', 'be-api-qa', 'be-reviewer'] },
};
const SHARED_REFERENCES = ['core.md', 'spec.md', 'handoff.md', 'reporting.md', 'recovery.md', 'observability.md'];

function fillPlaceholders(text, values) {
  return text.replace(/\{\{([A-Z_]+)\}\}/g, (match, key) => (key in values ? values[key] : match));
}

function copyTemplate(source, target, values) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, fillPlaceholders(fs.readFileSync(source, 'utf8'), values));
}

function copyTemplateDir(source, target, values) {
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(target, entry.name);
    if (entry.isDirectory()) copyTemplateDir(from, to, values);
    else if (entry.isFile()) copyTemplate(from, to, values);
  }
}

// Stages the project bundle with the layout it will have under the repository root:
// <skills_dir>/{orchestration-core,<stack skills>}, .claude/skills/<stack>/SKILL.md, .claude/agents/*.md.
export function stageTeam(config, projectId, output) {
  validateConfig(config); const project = config.projects.find(p => p.id === projectId); require(project, 'Unknown project');
  const dest = canonical(path.resolve(output)), skill = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const protectedPaths = [...config.projects.flatMap(p => [p.repo, p.qa_root, p.obs_root].filter(Boolean).map(canonical)), canonical(skill)];
  require(!protectedPaths.some(p => overlap(dest, p)), 'Staging must be separate from repositories, QA, logs and source skill'); require(!exists(dest), 'Output exists: compare manifests; never overwrite');
  const stacks = project.stacks ?? ['fe']; require(Array.isArray(stacks) && stacks.length && stacks.every(s => s in STACKS), 'stacks must list fe and/or be');
  const skillsDir = project.skills_dir ?? '.codex/skills'; require(!path.isAbsolute(skillsDir) && !skillsDir.split('/').includes('..'), 'skills_dir must be relative to the repository');
  const values = {
    PROJECT: projectId,
    SKILLS_DIR: skillsDir,
    NOTES_DIR: project.notes_dir ?? 'local-notes',
    OBS_ROOT: project.obs_root,
    QA_ROOT: project.qa_root ?? '<QA esterno da decidere>',
    QA_PROJECT: project.qa_root ? path.basename(project.qa_root) : 'QA esterno',
    LANGUAGES: (project.languages ?? []).join(', ') || '<lingue del catalogo>',
  };
  const templates = path.join(skill, 'templates');
  fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.mkdirSync(dest);
  const core = path.join(dest, skillsDir, 'orchestration-core');
  copyTemplateDir(path.join(templates, 'orchestration-core'), core, values);
  fs.mkdirSync(path.join(core, 'scripts'), { recursive: true }); fs.copyFileSync(path.join(skill, 'scripts', 'obs_run.mjs'), path.join(core, 'scripts', 'obs_run.mjs'));
  for (const stack of stacks) {
    const name = STACKS[stack].skill, stackDir = path.join(dest, skillsDir, name);
    copyTemplateDir(path.join(templates, name), stackDir, values);
    if (stack === 'fe' && project.context_file) fs.copyFileSync(project.context_file, path.join(stackDir, 'references', 'project-context.md'));
    for (const ref of SHARED_REFERENCES) fs.symlinkSync(`../../orchestration-core/references/${ref}`, path.join(stackDir, 'references', ref));
    fs.mkdirSync(path.join(stackDir, 'scripts')); fs.symlinkSync('../../orchestration-core/scripts/obs_run.mjs', path.join(stackDir, 'scripts', 'obs_run.mjs'));
    const claudeSkill = path.join(dest, '.claude', 'skills', name);
    copyTemplate(path.join(templates, 'claude-skills', `${name}.md`), path.join(claudeSkill, 'SKILL.md'), values);
    const up = '../'.repeat(3) + skillsDir;
    fs.symlinkSync(`${up}/${name}/references`, path.join(claudeSkill, 'references'));
    fs.symlinkSync(`${up}/${name}/scripts`, path.join(claudeSkill, 'scripts'));
    for (const agent of STACKS[stack].agents) copyTemplate(path.join(templates, 'claude-agents', `${agent}.md`), path.join(dest, '.claude', 'agents', `${agent}.md`), values);
  }
  copyTemplate(path.join(templates, 'claude-agents', 'failure-analyzer.md'), path.join(dest, '.claude', 'agents', 'failure-analyzer.md'), values);
  const local = { ...config, projects: [project] }; fs.writeFileSync(path.join(dest, 'team.json'), JSON.stringify(local, null, 2) + '\n');
  const files = {}; const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (e.isFile()) files[path.relative(dest, f).split(path.sep).join('/')] = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); } }; walk(dest);
  fs.writeFileSync(path.join(dest, 'bootstrap-manifest.json'), JSON.stringify({ version: 3, project: projectId, stacks, skills_dir: skillsDir, files }, null, 2) + '\n'); return dest;
}

function parseFrontmatter(text){if(!text.startsWith('---\n'))return null;const end=text.indexOf('\n---',4);if(end<0)return null;const out={};for(const line of text.slice(4,end).split(/\r?\n/)){const m=line.match(/^([\w-]+):\s*(.*)$/);if(m)out[m[1]]=m[2].replace(/^['"]|['"]$/g,'');}return out;}
function cli(argv){let i=0,opts={},pos=[];while(i<argv.length){const a=argv[i++];if(a==='--config'||a==='--skill'||a==='--json'||a==='--project'||a==='--output'){require(i<argv.length,`Missing value for ${a}`);opts[a.slice(2)]=argv[i++];}else if(a==='--no-path-check')opts.noPath=true;else { require(!a.startsWith('--'), `Unknown option: ${a}`); pos.push(a); }}return {opts,pos};}
function main(argv){try{
  if(argv.length===1&&argv[0]==='--help'){console.log('node validate_config.mjs --config FILE [--no-path-check] | --skill DIR\nnode validate_config.mjs scan REPO [--json NEW_EXTERNAL_FILE]\nnode validate_config.mjs stage --config FILE --project ID --output NEW_DIR');return 0;}
  require(Number(process.versions.node.split('.')[0])>=22,'Node.js >=22 required');
  const {opts,pos}=cli(argv);
  require(pos.length===0 || (pos[0]==='scan'&&pos.length===2) || (pos[0]==='stage'&&pos.length===1),'Unexpected command or positional argument');
  const allowed=pos[0]==='scan'?['json']:pos[0]==='stage'?['config','project','output']:['config','skill','noPath'];
  require(Object.keys(opts).every(k=>allowed.includes(k)),'Option not supported for this command');
  if(pos[0]==='scan') {const root=pos[1];require(root,'Usage: scan REPO [--json NEW_EXTERNAL_FILE]');if(opts.json){const out=canonical(path.resolve(opts.json));require(!exists(out)&&!inside(out,fs.realpathSync(root)),'Output must be a new file outside repository');const data=scanRepo(root);fs.writeFileSync(out,JSON.stringify(data,null,2)+'\n');console.log(`Scan saved in ${opts.json}`);console.log(JSON.stringify(data.summary,null,2));}else console.log(JSON.stringify(scanRepo(root),null,2));return 0;}
  if(pos[0]==='stage'){require(opts.config&&opts.project&&opts.output,'Usage: stage --config FILE --project ID --output NEW_DIR');console.log(stageTeam(JSON.parse(fs.readFileSync(opts.config,'utf8')),opts.project,opts.output));return 0;}
  require(opts.config||opts.skill,'Use --config or --skill');if(opts.config)validateConfig(JSON.parse(fs.readFileSync(opts.config,'utf8')),{checkPaths:!opts.noPath});if(opts.skill)validateSkill(opts.skill);console.log('PASS: portable validation; native loading not tested');return 0;
}catch(e){console.error('ERROR: '+e.message);return 2;}}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))process.exitCode=main(process.argv.slice(2));
