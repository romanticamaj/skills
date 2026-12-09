#!/usr/bin/env node
// Mechanical launch checks for a GitHub repo. Read-only: it never changes the repo or GitHub.
// Usage: node scripts/audit.mjs [path-to-clone] [--json]
// Needs: git, gh (logged in to an account that can read the repo), Node 18+.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

const args = process.argv.slice(2);
const json = args.includes('--json');
const root = resolve(args.find((a) => !a.startsWith('--')) || '.');
const out = [];
const add = (area, status, check, detail = '', fix = '') => out.push({ area, status, check, detail, fix });

const run = (cmd, a, opts = {}) => {
  try { return execFileSync(cmd, a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20, ...opts }).trim(); }
  catch (e) { return null; }
};
const gh = (a) => run('gh', a);
const ghJson = (a) => { const r = gh(a); try { return r ? JSON.parse(r) : null; } catch { return null; } };

// ---------- repo identity ----------
if (!run('git', ['rev-parse', '--is-inside-work-tree'])) { console.error(`not a git clone: ${root}`); process.exit(2); }
const remote = run('git', ['remote', 'get-url', 'origin']) || '';
const slug = (remote.match(/github\.com[:/]([^/]+\/[^/.]+?)(\.git)?$/) || remote.match(/[:/]([^/:]+\/[^/.]+?)(\.git)?$/) || [])[1];
if (!slug) { console.error('origin is not a GitHub remote'); process.exit(2); }

const meta = ghJson(['repo', 'view', slug, '--json',
  'name,description,homepageUrl,repositoryTopics,visibility,licenseInfo,defaultBranchRef,usesCustomOpenGraphImage,hasWikiEnabled,isArchived,latestRelease']);
if (!meta) { console.error(`gh cannot read ${slug} (wrong account? run gh auth status)`); process.exit(2); }
const branch = meta.defaultBranchRef?.name || 'main';
const files = (run('git', ['ls-files', '-z']) || '').split('\0').filter(Boolean);

// ---------- identity: name, description, topics, homepage ----------
const name = meta.name;
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) add('identity', 'warn', 'repo name is lowercase kebab-case', name, 'gh repo rename <new-name>');
else add('identity', 'pass', 'repo name is lowercase kebab-case', name);

const desc = meta.description || '';
if (!desc) add('identity', 'fail', 'description set', 'empty', 'gh repo edit --description "<what it is, for whom, proof>"');
else if (desc.length < 60) add('identity', 'warn', 'description says what, for whom, and shows proof', `${desc.length} chars: too short to carry all three`, 'gh repo edit --description "..."');
else add('identity', desc.length > 350 ? 'warn' : 'pass', 'description set (350 chars max)', `${desc.length} chars`);

const topics = (meta.repositoryTopics || []).map((t) => t.name);
if (topics.length < 5) add('identity', topics.length ? 'warn' : 'fail', 'topics: 5–20', `${topics.length}: ${topics.join(', ') || 'none'}`, 'gh repo edit --add-topic a --add-topic b');
else add('identity', 'pass', 'topics: 5–20', `${topics.length}`);

const home = meta.homepageUrl || '';
if (!home) add('identity', 'warn', 'homepage (demo / docs / Pages) set', 'none', 'gh repo edit --homepage <url>');
else {
  const code = run('curl', ['-s', '-o', process.platform === 'win32' ? 'NUL' : '/dev/null', '-w', '%{http_code}', '-L', '--max-time', '20', home]);
  add('identity', code === '200' ? 'pass' : 'fail', 'homepage responds 200', `${home} → ${code}`);
}
add('identity', meta.usesCustomOpenGraphImage ? 'pass' : 'warn', 'custom social preview image (1280×640)',
  meta.usesCustomOpenGraphImage ? '' : 'GitHub default card', 'Settings → General → Social preview (web only)');

// ---------- legal & hygiene ----------
const lic = meta.licenseInfo?.key;
add('legal', lic ? 'pass' : 'fail', 'license detected by GitHub', lic || 'none', 'add LICENSE (e.g. MIT)');
const hasFile = (re) => files.some((f) => re.test(f));
add('hygiene', hasFile(/^\.gitignore$/) ? 'pass' : 'warn', '.gitignore present');

const status = run('git', ['status', '--porcelain']);
add('hygiene', status === '' ? 'pass' : 'warn', 'working tree clean (results below include uncommitted files)', status ? `${status.split('\n').length} changed/untracked` : '', 'audit what is pushed: git clone the repo into a temp dir and run there');
run('git', ['fetch', '-q', 'origin', branch, '--tags']);
const ahead = run('git', ['rev-list', '--count', `origin/${branch}..HEAD`]);
add('hygiene', ahead === '0' ? 'pass' : 'warn', `nothing unpushed on ${branch}`, ahead && ahead !== '0' ? `${ahead} commit(s) ahead` : '', 'push, or audit a fresh clone');

// tracked large files (GitHub warns at 50 MB, rejects 100 MB)
const big = files.map((f) => { try { return [f, statSync(join(root, f)).size]; } catch { return [f, 0]; } }).filter(([, s]) => s > 10e6).sort((a, b) => b[1] - a[1]);
if (big.some(([, s]) => s > 50e6)) add('hygiene', 'fail', 'no tracked file over 50 MB', big.map(([f, s]) => `${f} ${(s / 1e6).toFixed(1)} MB`).join('; '), 'move to a release asset or Git LFS');
else add('hygiene', big.length ? 'warn' : 'pass', 'no tracked file over 10 MB (none over 50 MB)', big.map(([f, s]) => `${f} ${(s / 1e6).toFixed(1)} MB`).join('; '), 'fine if intended (built bundle); else a release asset or Git LFS');

// ---------- secrets & private material (tracked files only) ----------
const B = '(?:^|[^A-Za-z0-9+/=_-])'; // left edge that is not inside a base64 blob
const SECRET_SRC = [
  ['-----BEGIN [A-Z ]*PRIVATE KEY-----', 'private key'],
  [B + 'sk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}', 'API key (sk-…)'],
  [B + 'gh[pousr]_[A-Za-z0-9]{30,}', 'GitHub token'],
  [B + 'github_pat_[A-Za-z0-9_]{40,}', 'GitHub token'],
  [B + 'AKIA[0-9A-Z]{16}(?![A-Za-z0-9])', 'AWS key'],
  [B + 'AIza[0-9A-Za-z_-]{35}(?![A-Za-z0-9])', 'Google API key'],
  [B + 'xox[abps]-[A-Za-z0-9-]{10,}', 'Slack token'],
  [B + 'r8_[A-Za-z0-9]{30,}', 'Replicate token'],
  [B + '[0-9]{8,10}:AA[A-Za-z0-9_-]{33}(?![A-Za-z0-9])', 'Telegram bot token'],
];
const SECRET = SECRET_SRC.map(([src, what]) => [new RegExp(src, 'm'), what]);
const PRIVATE = [
  [/[A-Za-z]:[\\/]+Users[\\/]+[^\\/\s"'`]+/, 'Windows home path'],
  [/\/Users\/[a-z][\w.-]+\//, 'macOS home path'],
  [/\/home\/[a-z][\w.-]+\//, 'Linux home path'],
];
const envFiles = files.filter((f) => /(^|\/)\.env(\.|$)/.test(f) && !/\.(example|sample|template)$/.test(f));
const secretHits = [], privateHits = [];
for (const f of files) {
  let st; try { st = statSync(join(root, f)); } catch { continue; }
  if (st.size > 64e6) continue;
  const buf = readFileSync(join(root, f));
  if (buf.subarray(0, 8000).includes(0)) continue; // binary
  const text = buf.toString('utf8');
  for (const [re, what] of SECRET) if (re.test(text)) secretHits.push(`${f} (${what})`);
  for (const [re, what] of PRIVATE) if (re.test(text)) privateHits.push(`${f} (${what})`);
}
add('secrets', envFiles.length ? 'fail' : 'pass', 'no .env files tracked', envFiles.join(', '), 'git rm --cached <file>; add to .gitignore; rotate the values');
add('secrets', secretHits.length ? 'fail' : 'pass', 'no key/token patterns in tracked files', secretHits.slice(0, 10).join('; '), 'remove, rotate the key, and purge history if the repo was ever public');
add('secrets', privateHits.length ? (meta.visibility === 'PUBLIC' ? 'fail' : 'warn') : 'pass', 'no personal absolute paths in tracked files', privateHits.slice(0, 10).join('; '), 'replace with relative paths or placeholders');

// raw agent / CLI transcripts: session ids, workdirs, config paths
const LOG_RE = /(session id:\s*[0-9a-f-]{8,}|^workdir:\s|OpenAI Codex v\d|"sessionId"\s*:\s*"[0-9a-f-]{8,}"|^Reading (additional )?(prompt|input) from stdin)/m;
const logHits = files.filter((f) => { try { const st = statSync(join(root, f)); if (st.size > 20e6) return false; return LOG_RE.test(readFileSync(join(root, f), 'utf8')); } catch { return false; } });
add('secrets', logHits.length ? (meta.visibility === 'PUBLIC' ? 'fail' : 'warn') : 'pass', 'no raw agent/CLI logs tracked', logHits.join(', '), 'git rm the log; keep a cleaned summary if it matters');
// private material that was committed and later deleted is still public
const PRIV_HIST = '([A-Za-z]:[\\\\/]+Users[\\\\/]+[^\\\\/ "]+|/Users/[a-z][A-Za-z0-9._-]+/|/home/[a-z][A-Za-z0-9._-]+/|session id: [0-9a-f-]{8,})';
const privCommits = (run('git', ['log', '--all', '--format=%h', '-E', '-G', PRIV_HIST]) || '').split('\n').filter(Boolean);
add('secrets', privCommits.length ? 'warn' : 'pass', 'no home paths / session ids anywhere in history', privCommits.length ? `${privCommits.length} commit(s): ${privCommits.slice(0, 6).join(' ')}` : '',
  'not credentials: owner decides between accepting it and a history rewrite (git filter-repo + force-push, needs explicit yes)');

// history: anything ever committed is still downloadable from a public repo
const histHits = [];
for (const [src, what] of SECRET_SRC) {
  const ere = src.replace(/\(\?:/g, '(').replace(/\(\?![^)]*\)/g, '');
  const commits = (run('git', ['log', '--all', '--format=%h', '-E', '-G', ere]) || '').split('\n').filter(Boolean);
  for (const c of commits) {
    const diff = run('git', ['show', c, '--format=', '-U0', '--no-color']) || '';
    const re = new RegExp(src, 'm');
    if (diff.split('\n').some((l) => /^\+/.test(l) && re.test(l))) histHits.push(`${c} (${what})`);
  }
}
add('secrets', histHits.length ? 'fail' : 'pass', 'no key/token patterns anywhere in git history', [...new Set(histHits)].slice(0, 10).join('; '),
  'rotate the key first; then rewrite history (git filter-repo) and force-push — ask the owner before either');
const repoApi = ghJson(['api', `repos/${slug}`]) || {};
const sa = repoApi.security_and_analysis || {};
if (Object.keys(sa).length) {
  const on = (k) => sa[k]?.status === 'enabled';
  add('secrets', on('secret_scanning') && on('secret_scanning_push_protection') ? 'pass' : 'warn', 'secret scanning + push protection on',
    `scanning ${sa.secret_scanning?.status}, push protection ${sa.secret_scanning_push_protection?.status}`, 'Settings → Code security');
}

// ---------- README ----------
let sizeClaims = [];
const readme = files.find((f) => /^readme\.md$/i.test(f));
if (!readme) add('readme', 'fail', 'README.md present', '', 'write one');
else {
  const md = readFileSync(join(root, readme), 'utf8');
  const top = md.split('\n').slice(0, 40).join('\n');
  const media = /user-attachments\/assets\/|<video|!\[[^\]]*\]\([^)]*\.(gif|png|jpe?g|webp|svg|mp4)|<img /i.test(top);
  add('readme', media ? 'pass' : 'warn', 'demo media in the first 40 lines', media ? '' : 'no image / video near the top', 'show the result first: a video, GIF or screenshot');
  const video = /user-attachments\/assets\/|<video/i.test(md);
  add('readme', video ? 'pass' : 'info', 'inline-playing video (GitHub upload ≤10 MB on free plans)', video ? '' : 'images only', 'drag an mp4 into the README in GitHub\'s web editor to get a user-attachments URL');
    sizeClaims = [...md.matchAll(/~?\s?(\d+(?:\.\d+)?)\s?(?:[\u2013-]\s?(\d+(?:\.\d+)?)\s?)?MB/g)].map((x) => [x[0].trim(), +x[1], +(x[2] || x[1])]);
  const heads = [...md.matchAll(/^#{1,3}\s+(.+)$/gm)].map((m) => m[1].toLowerCase());
  const want = { install: /install|安裝|setup|getting started|quick ?start/, usage: /usage|use it|how to|使用|example|快速/, license: /licen[cs]e|授權/ };
  for (const [k, re] of Object.entries(want)) {
    const ok = heads.some((h) => re.test(h)) || (k === 'license' && /\]\((\.\/)?LICENSE(\.md)?\)/.test(md));
    add('readme', ok ? 'pass' : 'warn', `README has a ${k} section`, '', `add a "## ${k[0].toUpperCase() + k.slice(1)}" section`);
  }
  add('readme', /shields\.io|badge/i.test(top) ? 'pass' : 'info', 'badges near the top (release, license, CI)');
  // relative links and images resolve to tracked files
  const broken = [];
  for (const m of md.matchAll(/(?:\]\(|src=["'])([^)"'#\s]+)(?:#[^)"'\s]*)?[)"']/g)) {
    const u = m[1];
    if (/^(https?:|mailto:|data:|#)/.test(u)) continue;
    const p = join(dirname(join(root, readme)), decodeURI(u));
    if (!existsSync(p)) broken.push(u);
  }
  add('readme', broken.length ? 'fail' : 'pass', 'relative links and images resolve', broken.slice(0, 10).join(', '));
  const other = files.filter((f) => /^readme\.[a-z-]+\.md$/i.test(f) && f !== readme);
  if (other.length) {
    const linked = other.every((f) => md.includes(f));
    add('readme', linked ? 'pass' : 'warn', 'translations linked from README', other.join(', '));
  }
}

// ---------- versions, tags, releases ----------
const manifests = files.filter((f) => /(^|\/)(package\.json|plugin\.json|marketplace\.json|pyproject\.toml|Cargo\.toml|manifest\.json)$/.test(f) && !/node_modules|vendor\//.test(f));
// versions grouped by package name: one package must agree everywhere it is declared;
// separate plugins in one repo may version independently.
const versions = []; // [file, packageName, version]
for (const f of manifests) {
  const t = readFileSync(join(root, f), 'utf8');
  if (f.endsWith('.json')) {
    let j; try { j = JSON.parse(t); } catch { continue; }
    if (j.version) versions.push([f, j.name || f, j.version]);
    if (j.metadata?.version) versions.push([f, j.name || f, j.metadata.version]);
    for (const p of Array.isArray(j.plugins) ? j.plugins : []) if (p?.version) versions.push([f, p.name, p.version]);
  } else {
    const v = (t.match(/^version\s*=\s*"([^"]+)"/m) || [])[1], n = (t.match(/^name\s*=\s*"([^"]+)"/m) || [])[1];
    if (v) versions.push([f, n || f, v]);
  }
}
const tags = (run('git', ['tag', '--sort=-v:refname']) || '').split('\n').filter(Boolean);
const lastTag = tags[0];
const rel = meta.latestRelease;
const groups = {};
for (const [f, n, v] of versions) (groups[n] ||= []).push([f, v]);
if (!versions.length) add('release', 'info', 'version declared in a manifest', 'no manifest with a version');
else {
  const drift = Object.entries(groups).filter(([, l]) => new Set(l.map(([, v]) => v)).size > 1);
  add('release', drift.length ? 'fail' : 'pass', 'each package declares one version everywhere',
    drift.length ? drift.map(([n, l]) => `${n}: ${l.map(([f, v]) => `${f}=${v}`).join(', ')}`).join('; ') : Object.entries(groups).map(([n, l]) => `${n} ${l[0][1]}`).join('; '),
    'bump every manifest of that package together');
  const mainPkg = groups[name] ? name : Object.keys(groups).length === 1 ? Object.keys(groups)[0] : null;
  if (lastTag && mainPkg) {
    const v = groups[mainPkg][0][1];
    add('release', lastTag.replace(/^v/, '') === v ? 'pass' : 'warn', 'latest tag matches the main package version', `tag ${lastTag} vs ${mainPkg} ${v}`, 'tag the release, or bump the manifests');
  }
}
if (!lastTag) add('release', 'warn', 'at least one version tag', 'no tags', 'git tag vX.Y.Z && git push origin vX.Y.Z');
else {
  const remoteTag = run('git', ['ls-remote', '--tags', 'origin', lastTag]);
  add('release', remoteTag ? 'pass' : 'fail', 'latest tag pushed', lastTag, `git push origin ${lastTag}`);
  if (!/^v?\d+\.\d+\.\d+/.test(lastTag)) add('release', 'warn', 'tags use semver (vX.Y.Z)', lastTag);
}
if (!rel) add('release', lastTag ? 'warn' : 'info', 'a GitHub release exists', 'none', 'gh release create <tag> --title "<tag> — <headline>" --notes-file notes.md [assets]');
else {
  add('release', rel.tagName === lastTag ? 'pass' : 'warn', 'latest release is the latest tag', `release ${rel.tagName}, tag ${lastTag}`);
  const r = ghJson(['release', 'view', rel.tagName, '-R', slug, '--json', 'name,body,assets']);
  if (r) {
    add('release', r.name && r.name !== rel.tagName ? 'pass' : 'warn', 'release title says what changed', r.name || '', 'title: "vX.Y.Z — <headline>"');
    add('release', (r.body || '').length >= 120 ? 'pass' : 'warn', 'release notes written for users', `${(r.body || '').length} chars`);
    add('release', 'info', 'release assets', r.assets?.length ? r.assets.map((a) => `${a.name} ${(a.size / 1e6).toFixed(1)} MB`).join(', ') : 'none (fine if nothing to download)');
    const bigA = (r.assets || []).filter((a) => a.size > 1e6);
    if (bigA.length && sizeClaims.length) {
      const fits = bigA.some((a) => sizeClaims.some(([, lo, hi]) => a.size / 1e6 >= lo * 0.8 && a.size / 1e6 <= hi * 1.2));
      add('readme', fits ? 'pass' : 'warn', 'README size claims match the release assets', `README says ${sizeClaims.map((c) => c[0]).join(', ')}; assets ${bigA.map((a) => (a.size / 1e6).toFixed(1) + ' MB').join(', ')}`, 'update the number in every README');
    }
  }
}

// ---------- CI and Pages ----------
const head = run('git', ['rev-parse', `origin/${branch}`]);
const wf = files.filter((f) => /^\.github\/workflows\/.+\.ya?ml$/.test(f));
if (!wf.length) add('ci', 'warn', 'CI workflow present', 'none', 'add .github/workflows/ci.yml running the tests');
else {
  const runs = ghJson(['run', 'list', '-R', slug, '-b', branch, '-L', '20', '--json', 'headSha,conclusion,status,workflowName,event']) || [];
  const latest = runs.filter((r) => r.event !== 'dynamic');
  const onHead = latest.filter((r) => r.headSha === head);
  if (!onHead.length) add('ci', 'warn', 'CI ran on the latest commit', `no run for ${head?.slice(0, 7)}`, 'check the workflow triggers include push to the default branch');
  else {
    const bad = onHead.filter((r) => r.status === 'completed' && r.conclusion !== 'success');
    const pending = onHead.filter((r) => r.status !== 'completed');
    add('ci', bad.length ? 'fail' : pending.length ? 'info' : 'pass', 'CI green on the latest commit',
      bad.map((r) => `${r.workflowName}: ${r.conclusion}`).join('; ') || (pending.length ? 'still running' : ''));
  }
  add('readme', readme && /actions\/workflows\/.+badge/.test(readFileSync(join(root, readme), 'utf8')) ? 'pass' : 'info', 'CI badge in README');
}
const pages = ghJson(['api', `repos/${slug}/pages`]);
if (!pages) add('pages', 'info', 'GitHub Pages', 'not enabled (fine if there is nothing to show)');
else {
  const build = ghJson(['api', `repos/${slug}/pages/builds/latest`]);
  const fresh = build && build.status === 'built' && build.commit === head;
  add('pages', fresh ? 'pass' : 'warn', 'Pages built from the latest commit', build ? `${build.status} ${String(build.commit).slice(0, 7)} vs ${head?.slice(0, 7)}` : 'no build info');
  const code = run('curl', ['-s', '-o', process.platform === 'win32' ? 'NUL' : '/dev/null', '-w', '%{http_code}', '-L', '--max-time', '20', pages.html_url]);
  add('pages', code === '200' ? 'pass' : 'fail', 'Pages site responds 200', `${pages.html_url} → ${code}`);
  if (home && pages.html_url && !home.startsWith(pages.html_url.replace(/\/$/, ''))) add('identity', 'info', 'homepage points at the Pages site', `homepage ${home}, Pages ${pages.html_url}`);
}

// ---------- community & tabs ----------
const prof = ghJson(['api', `repos/${slug}/community/profile`]);
if (prof) {
  const miss = Object.entries(prof.files || {}).filter(([, v]) => !v).map(([k]) => k);
  add('community', prof.health_percentage >= 70 ? 'pass' : 'info', 'community profile', `${prof.health_percentage}%${miss.length ? ` — missing ${miss.join(', ')}` : ''}`, 'add CONTRIBUTING / issue templates if you want outside contributions');
}
if (repoApi.has_wiki) {
  const wikiGit = run('git', ['ls-remote', `https://github.com/${slug}.wiki.git`]);
  add('community', wikiGit ? 'pass' : 'info', 'Wiki tab has content or is off', wikiGit ? '' : 'enabled but empty', `gh repo edit ${slug} --enable-wiki=false`);
}
if (repoApi.has_projects) add('community', 'info', 'Projects tab is used or off', 'enabled', `gh repo edit ${slug} --enable-projects=false`);

// ---------- visibility ----------
add('visibility', 'info', 'visibility', `${meta.visibility}${meta.isArchived ? ' (archived)' : ''}`);
if (meta.visibility !== 'PUBLIC' && (secretHits.length || envFiles.length)) add('visibility', 'fail', 'safe to make public', 'secrets are tracked: going public would leak them (history included)');

// ---------- report ----------
if (json) { console.log(JSON.stringify({ repo: slug, branch, head, checks: out }, null, 2)); }
else {
  const icon = { pass: 'PASS', warn: 'WARN', fail: 'FAIL', info: 'INFO' };
  console.log(`# ${slug} @ ${branch} ${head?.slice(0, 7) || ''}\n`);
  for (const c of out) console.log(`${icon[c.status]}  [${c.area}] ${c.check}${c.detail ? ` — ${c.detail}` : ''}${c.status !== 'pass' && c.fix ? `\n      fix: ${c.fix}` : ''}`);
  const n = (s) => out.filter((c) => c.status === s).length;
  console.log(`\n${n('fail')} fail · ${n('warn')} warn · ${n('pass')} pass · ${n('info')} info`);
}
process.exit(out.some((c) => c.status === 'fail') ? 1 : 0);
