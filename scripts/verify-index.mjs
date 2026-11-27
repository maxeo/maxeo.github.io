// Ricontrollo periodico: ripete le verifiche su status HTTP e direttive robots per profilo,
// repository e portfolio, e aggiunge l'esito a data/index-history.json.
// Non misura l'indice di Google o Bing: per quello servono Search Console e query manuali.
// Uso: node scripts/verify-index.mjs [--dry-run]
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { SITE_URL } from '../src/templates/seo.mjs';

const root = resolve(import.meta.dirname, '..');
const historyFile = resolve(root, 'data', 'index-history.json');
const dryRun = process.argv.includes('--dry-run');
const userAgents = {
  browser: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  'googlebot-desktop': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  'googlebot-smartphone': 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  bingbot: 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
};

function robotsMeta(html) {
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    if (/\bname\s*=\s*["']?robots["']?/i.test(tag)) return tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i)?.[1] ?? '';
  }
  return null;
}

async function probe(url, agentName) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { 'user-agent': userAgents[agentName], accept: 'text/html,*/*;q=0.8' },
        redirect: 'manual',
        signal: AbortSignal.timeout(25000),
      });
      const body = await response.text();
      // 429 e 5xx sono spesso transitori: un secondo tentativo evita falsi allarmi.
      if ((response.status === 429 || response.status >= 500) && attempt < 3) {
        await new Promise((done) => setTimeout(done, 4000 * attempt));
        continue;
      }
      return {
        url,
        userAgent: agentName,
        status: response.status,
        location: response.headers.get('location'),
        xRobotsTag: response.headers.get('x-robots-tag'),
        robots: /html/i.test(response.headers.get('content-type') ?? '') ? robotsMeta(body) : null,
        error: null,
      };
    } catch (error) {
      if (attempt < 3) {
        await new Promise((done) => setTimeout(done, 4000 * attempt));
        continue;
      }
      return { url, userAgent: agentName, status: null, location: null, xRobotsTag: null, robots: null, error: error.cause?.code ?? error.message };
    }
  }
}

async function runQueue(tasks, concurrency) {
  const results = [];
  let next = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (next < tasks.length) {
      const index = next;
      next += 1;
      results[index] = await tasks[index]();
      await new Promise((done) => setTimeout(done, 350));
    }
  }));
  return results;
}

const snapshot = JSON.parse(await readFile(resolve(root, 'data', 'repos.json'), 'utf8'));
const githubUrls = [
  'https://github.com/maxeo',
  ...snapshot.repositories.map((repository) => repository.html_url),
];
const forkUrls = new Set(snapshot.repositories.filter((repository) => repository.fork).map((repository) => repository.html_url));
const tasks = githubUrls.flatMap((url) => Object.keys(userAgents).map((agentName) => () => probe(url, agentName)));
console.log(`Controllo ${githubUrls.length} URL GitHub con ${Object.keys(userAgents).length} User-Agent (${tasks.length} richieste)...`);
const results = await runQueue(tasks, 2);

const byUserAgent = {};
for (const agentName of Object.keys(userAgents)) {
  const subset = results.filter((result) => result.userAgent === agentName);
  byUserAgent[agentName] = {
    probed: subset.length,
    status200: subset.filter((result) => result.status === 200).length,
    noindex: subset.filter((result) => /noindex/i.test(`${result.robots ?? ''} ${result.xRobotsTag ?? ''}`)).length,
    failed: subset.filter((result) => result.status !== 200).length,
  };
}
const noindex = results
  .filter((result) => /noindex/i.test(`${result.robots ?? ''} ${result.xRobotsTag ?? ''}`))
  .map(({ url, userAgent, robots, xRobotsTag }) => ({ url, userAgent, robots, xRobotsTag, fork: forkUrls.has(url) }));
const failures = results
  .filter((result) => result.status !== 200)
  .map(({ url, userAgent, status, location, error }) => ({ url, userAgent, status, location, error }));

const portfolio = await runQueue(
  [`${SITE_URL}/`, `${SITE_URL}/robots.txt`, `${SITE_URL}/sitemap.xml`].map((url) => () => probe(url, 'googlebot-smartphone')),
  1,
);

const entry = {
  checkedAt: new Date().toISOString(),
  method: 'node scripts/verify-index.mjs: richieste HTTP con User-Agent dichiarato da un IP non appartenente ai crawler; verifica direttive e raggiungibilità, non lo stato dell\'indice',
  byUserAgent,
  noindex,
  noindexOnlyOnForks: noindex.length > 0 && noindex.every((item) => item.fork),
  failures,
  portfolio: portfolio.map(({ url, status, robots, error }) => ({ url, status, robots, error })),
};

console.log(JSON.stringify({ byUserAgent, noindex, failures: failures.length, portfolio: entry.portfolio }, null, 2));

if (dryRun) {
  console.log('Dry run: data/index-history.json non modificato.');
} else {
  const history = JSON.parse(await readFile(historyFile, 'utf8'));
  history.directiveChecks = [...(history.directiveChecks ?? []), entry];
  await writeFile(historyFile, `${JSON.stringify(history, null, 2)}\n`, 'utf8');
  console.log(`Esito aggiunto a data/index-history.json (${history.directiveChecks.length} controlli registrati).`);
}
