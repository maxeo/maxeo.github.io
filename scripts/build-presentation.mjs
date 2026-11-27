// Assembla presentation/index.html: un solo file autosufficiente con CSS, JS e dati incorporati.
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const presentationDir = resolve(root, 'presentation');
const readJson = async (...parts) => JSON.parse(await readFile(resolve(root, ...parts), 'utf8'));
const readText = (...parts) => readFile(resolve(presentationDir, ...parts), 'utf8');

const [snapshot, history, diagnostics, connectivity, legacy] = await Promise.all([
  readJson('data', 'repos.json'),
  readJson('data', 'index-history.json'),
  readJson('report', 'evidence', 'github-page-diagnostics.json'),
  readJson('report', 'evidence', 'maxeo-it-connectivity.json'),
  readJson('data', 'legacy.json'),
]);

const publicRepos = snapshot.repositories.filter((repository) => (
  typeof repository.full_name === 'string'
  && repository.full_name.toLowerCase().startsWith('maxeo/')
  && repository.private !== true
  && repository.visibility !== 'private'
));
const typeOf = (repository) => (repository.fork ? 'fork' : repository.archived ? 'archived' : 'active');
const repos = publicRepos.map((repository) => ({
  n: repository.name,
  t: typeOf(repository),
  a: repository.archived,
  y: new Date(repository.created_at).getUTCFullYear(),
  c: repository.created_at.slice(0, 10),
  l: repository.language,
  up: repository.parent?.full_name ?? null,
}));

const check = history.directiveChecks?.at(-1);
if (!check) throw new Error('Nessun controllo in data/index-history.json: eseguire prima "npm run verify-index".');
const agents = Object.keys(check.byUserAgent);
const flagged = (list, url, agent) => list.some((item) => item.url === url && item.userAgent === agent);
const order = { active: 0, archived: 1, fork: 2 };
const pages = [
  { name: 'profilo', url: 'https://github.com/maxeo', fork: false, rank: -1 },
  ...publicRepos.map((repository) => ({ name: repository.name, url: repository.html_url, fork: repository.fork, rank: order[typeOf(repository)] })),
].sort((a, b) => a.rank - b.rank);
const rows = pages.map(({ name, url, fork }) => ({
  name,
  fork,
  cells: agents.map((agent) => (flagged(check.noindex, url, agent) ? 'noindex' : flagged(check.failures, url, agent) ? 'fail' : 'ok')),
}));
const secondBatch = Object.values(check.byUserAgent).reduce((sum, item) => ({ requests: sum.requests + item.probed, ok: sum.ok + item.status200 }), { requests: 0, ok: 0 });

// Catture Wayback: quelle a meno di un mese di distanza condividono un'etichetta.
const months = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const stamp = (url) => url.match(/\/web\/(\d{4})(\d{2})(\d{2})/)?.slice(1, 4).join('-');
const captures = [
  ...(legacy.items ?? []).flatMap((item) => (item.captures ?? [item.archiveUrl]).map((url) => ({ label: item.name, date: stamp(url) }))),
  ...Object.entries(legacy.repositoryCaptures ?? {}).map(([name, item]) => ({ label: name === 'maxeo' ? 'profilo GitHub' : name, date: item.capturedAt })),
].filter((capture) => capture.date).sort((a, b) => a.date.localeCompare(b.date));
const wayback = [];
for (const capture of captures) {
  const time = new Date(`${capture.date}T00:00:00Z`);
  const previous = wayback.at(-1);
  if (previous && time - previous.time < 31 * 864e5) {
    previous.label += `, ${capture.label}`;
    continue;
  }
  wayback.push({
    time,
    t: time.getUTCFullYear() + time.getUTCMonth() / 12 + time.getUTCDate() / 365,
    label: capture.label,
    date: `${months[time.getUTCMonth()]} ${time.getUTCFullYear()}`,
  });
}

const count = (predicate) => publicRepos.filter(predicate).length;
const data = {
  snapshotAt: snapshot.fetchedAt,
  checkedAt: check.checkedAt,
  profile: { year: new Date(snapshot.profile.created_at).getUTCFullYear(), followers: snapshot.profile.followers },
  repos,
  counts: {
    total: publicRepos.length,
    originals: count((repository) => !repository.fork),
    forks: count((repository) => repository.fork),
    archived: count((repository) => repository.archived),
    activeOriginals: count((repository) => !repository.fork && !repository.archived),
    archivedOriginals: count((repository) => !repository.fork && repository.archived),
    recent: count((repository) => repository.created_at >= '2026-09-13'),
    stars: publicRepos.reduce((sum, repository) => sum + (repository.stargazers_count || 0), 0),
    noDescription: count((repository) => !repository.description),
    noTopics: count((repository) => !(repository.topics ?? []).length),
    noHomepage: count((repository) => !repository.homepage),
  },
  matrix: {
    agents,
    rows,
    urls: rows.length,
    cells: rows.length * agents.length,
    noindexCells: check.noindex.length,
  },
  batches: {
    requests: diagnostics.results.length + secondBatch.requests,
    ok: (diagnostics.statusSummary['200'] ?? 0) + secondBatch.ok,
  },
  site: { ip: connectivity.dns[0]?.address ?? 'n/d', error: connectivity.requests[0]?.cause?.code ?? 'errore di connessione' },
  wayback: wayback.map(({ t, label, date }) => ({ t, label, date })),
  portfolio: { pages: publicRepos.length + 1 },
};

const [template, css, js] = await Promise.all([readText('src', 'slides.html'), readText('css', 'deck.css'), readText('js', 'deck.js')]);
if (/<\/style/i.test(css) || /<\/script/i.test(js)) throw new Error('CSS o JS contengono un tag di chiusura che romperebbe il file unico.');
const html = template
  .replace('/*__CSS__*/', () => css)
  .replace('/*__DATA__*/', () => JSON.stringify(data).replace(/</g, '\\u003c'))
  .replace('/*__JS__*/', () => js);
if (html.includes('/*__')) throw new Error('Segnaposto non sostituito nel template della presentazione.');

await writeFile(resolve(presentationDir, 'index.html'), html, 'utf8');
const distDir = resolve(root, 'dist');
if (existsSync(distDir)) {
  await mkdir(resolve(distDir, 'presentazione'), { recursive: true });
  await writeFile(resolve(distDir, 'presentazione', 'index.html'), html, 'utf8');
}
const slideCount = (html.match(/<section class="slide"/g) ?? []).length;
console.log(`Presentazione generata: ${slideCount} slide, ${Math.round(Buffer.byteLength(html) / 1024)} kB, ${repos.length} repository, matrice ${rows.length}×${agents.length}, ${wayback.length} catture Wayback.`);
