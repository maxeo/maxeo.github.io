import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const evidenceDir = resolve(import.meta.dirname, '..', 'report', 'evidence');
const agents = {
  'chrome-desktop': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  'chrome-android': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
  'safari-iphone': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  'googlebot-desktop': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  'googlebot-smartphone': 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  'bingbot-desktop': 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
  'bingbot-mobile': 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Mobile Safari/537.36 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
};

async function apiJson(path) {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: { accept: 'application/vnd.github+json', 'user-agent': 'maxeo-index-diagnostic/1.0' },
    signal: AbortSignal.timeout(20000),
  });
  return response.ok ? response.json() : [];
}

async function robotsFor(url, userAgent) {
  try {
    const response = await fetch(url, { headers: { 'user-agent': userAgent, accept: 'text/html' }, signal: AbortSignal.timeout(25000) });
    const html = await response.text();
    const tag = html.match(/<meta[^>]+name=["']robots["'][^>]*>/i)?.[0] ?? null;
    return { status: response.status, robotsMeta: tag ? (tag.match(/content=["']([^"']*)["']/i)?.[1] ?? tag) : null, xRobotsTag: response.headers.get('x-robots-tag') };
  } catch (error) {
    return { status: null, robotsMeta: null, xRobotsTag: null, error: `${error.name}: ${error.message}` };
  }
}

const thirdPartyForks = [];
for (const upstream of ['twbs/bootstrap-sass', 'bcicen/ctop']) {
  const forks = await apiJson(`/repos/${upstream}/forks?per_page=2&sort=stargazers`);
  thirdPartyForks.push(...forks.map((fork) => ({ url: fork.html_url, kind: `fork di terzi di ${upstream} (${fork.stargazers_count} stelle)` })));
}

const targets = [
  { url: 'https://github.com/maxeo', kind: 'profilo' },
  { url: 'https://github.com/maxeo/ctop', kind: 'fork maxeo' },
  { url: 'https://github.com/maxeo/Ava', kind: 'fork maxeo' },
  { url: 'https://github.com/maxeo/bootstrap-sass', kind: 'fork maxeo (archiviato)' },
  { url: 'https://github.com/maxeo/ha-vicohome', kind: 'originale maxeo' },
  { url: 'https://github.com/maxeo/WebFrame', kind: 'originale maxeo (archiviato)' },
  { url: 'https://github.com/eqms/ctop', kind: 'upstream diretto di maxeo/ctop' },
  { url: 'https://github.com/bcicen/ctop', kind: 'progetto ctop originario' },
  { url: 'https://github.com/brownard/Ava', kind: 'upstream di maxeo/Ava' },
  ...thirdPartyForks,
];

const rows = [];
for (const target of targets) {
  const row = { ...target, results: {} };
  for (const [name, value] of Object.entries(agents)) row.results[name] = await robotsFor(target.url, value);
  rows.push(row);
}

await writeFile(resolve(evidenceDir, 'fork-noindex-matrix.json'), `${JSON.stringify({
  checkedAt: new Date().toISOString(),
  caveat: 'User-Agent simulati da un IP non appartenente ai motori di ricerca: GitHub potrebbe rispondere diversamente ai crawler reali.',
  userAgents: agents,
  rows,
}, null, 2)}\n`, 'utf8');

const names = Object.keys(agents);
console.log(['URL', 'tipo', ...names].join(' | '));
for (const row of rows) console.log([row.url.replace('https://github.com/', ''), row.kind, ...names.map((name) => row.results[name].robotsMeta ?? (row.results[name].status === 200 ? '-' : `HTTP ${row.results[name].status}`))].join(' | '));
