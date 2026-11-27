import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const evidenceDir = resolve(root, 'report', 'evidence');
const today = new Date().toISOString().slice(0, 10);
const userAgentMatrix = [
  {
    name: 'browser',
    value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  },
  {
    name: 'googlebot-desktop',
    value: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  },
  {
    name: 'googlebot-smartphone',
    value: 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  },
  {
    name: 'bingbot',
    value: 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
  },
];
const comparables = [
  'bcicen/ctop',
  'cli/cli',
  'sharkdp/bat',
  'jesseduffield/lazydocker',
];
const profileUrls = [
  'https://github.com/maxeo',
  'https://github.com/maxeo?tab=repositories',
];

function parseAttributes(source) {
  const attributes = {};
  const attributePattern = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  for (const match of source.matchAll(attributePattern)) {
    attributes[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? '';
  }
  return attributes;
}

function metadataFrom(html) {
  const meta = [];
  for (const match of html.matchAll(/<meta\b([^>]*)>/gi)) {
    meta.push(parseAttributes(match[1]));
  }

  const getMeta = (key, value) => meta.find((item) => item[key]?.toLowerCase() === value)?.content ?? null;
  const canonicalMatch = html.match(/<link\b([^>]*\brel\s*=\s*(?:"[^"]*canonical[^"]*"|'[^']*canonical[^']*'|canonical)[^>]*)>/i);
  const canonical = canonicalMatch ? parseAttributes(canonicalMatch[1]).href ?? null : null;
  const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g, ' ').trim() ?? null;

  return {
    robots: getMeta('name', 'robots'),
    googlebot: getMeta('name', 'googlebot'),
    bingbot: getMeta('name', 'bingbot'),
    canonical,
    title,
    description: getMeta('name', 'description'),
    openGraph: {
      title: getMeta('property', 'og:title'),
      description: getMeta('property', 'og:description'),
      url: getMeta('property', 'og:url'),
      type: getMeta('property', 'og:type'),
    },
  };
}

async function fetchWithRedirects(url, userAgent, maxRedirects = 8) {
  const redirects = [];
  let currentUrl = url;

  for (let attempt = 0; attempt <= maxRedirects; attempt += 1) {
    const response = await fetch(currentUrl, {
      headers: { 'user-agent': userAgent, accept: 'text/html,application/xhtml+xml,*/*;q=0.8' },
      redirect: 'manual',
      signal: AbortSignal.timeout(25000),
    });
    const location = response.headers.get('location');
    if (response.status >= 300 && response.status < 400 && location) {
      const nextUrl = new URL(location, currentUrl).toString();
      redirects.push({ status: response.status, from: currentUrl, to: nextUrl });
      currentUrl = nextUrl;
      continue;
    }

    const html = await response.text();
    return {
      requestedUrl: url,
      finalUrl: currentUrl,
      status: response.status,
      redirects,
      headers: {
        xRobotsTag: response.headers.get('x-robots-tag'),
        contentType: response.headers.get('content-type'),
        lastModified: response.headers.get('last-modified'),
        cacheControl: response.headers.get('cache-control'),
      },
      metadata: /html/i.test(response.headers.get('content-type') ?? '') ? metadataFrom(html) : null,
      bodyBytes: Buffer.byteLength(html),
      error: null,
    };
  }

  throw new Error(`Exceeded ${maxRedirects} redirects`);
}

async function probe(url, agent) {
  try {
    return { userAgent: agent.name, ...(await fetchWithRedirects(url, agent.value)) };
  } catch (error) {
    return {
      userAgent: agent.name,
      requestedUrl: url,
      finalUrl: null,
      status: null,
      redirects: [],
      headers: null,
      metadata: null,
      bodyBytes: 0,
      error: `${error.name}: ${error.message}`,
    };
  }
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'maxeo-index-diagnostic/1.0' },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`GitHub API ${response.status} for ${url}`);
  return response.json();
}

async function checkTcpPort(host, port) {
  const { connect } = await import('node:net');
  return new Promise((resolve) => {
    const socket = connect({ host, port });
    const finish = (result) => {
      socket.destroy();
      resolve({ host, port, ...result });
    };
    socket.setTimeout(8000);
    socket.once('connect', () => finish({ connected: true, remoteAddress: socket.remoteAddress, error: null }));
    socket.once('timeout', () => finish({ connected: false, error: { code: 'ETIMEDOUT', message: 'Connection timed out' } }));
    socket.once('error', (error) => finish({ connected: false, error: { code: error.code ?? null, message: error.message } }));
  });
}

async function mapWithLimit(items, limit, mapper) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await mapper(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

async function saveJson(filename, value) {
  await writeFile(resolve(evidenceDir, filename), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

await mkdir(evidenceDir, { recursive: true });
const [profile, repoResponse] = await Promise.all([
  fetchJson('https://api.github.com/users/maxeo'),
  fetchJson('https://api.github.com/users/maxeo/repos?per_page=100&type=public&sort=updated'),
]);
const repositories = repoResponse
  .filter((repo) => repo.private === false)
  .map((repo) => ({
    name: repo.name,
    full_name: repo.full_name,
    html_url: repo.html_url,
    description: repo.description,
    created_at: repo.created_at,
    updated_at: repo.updated_at,
    pushed_at: repo.pushed_at,
    stargazers_count: repo.stargazers_count,
    forks_count: repo.forks_count,
    archived: repo.archived,
    fork: repo.fork,
    homepage: repo.homepage,
    topics: repo.topics ?? [],
    default_branch: repo.default_branch,
    language: repo.language,
    visibility: repo.visibility,
    parent: repo.parent ? { full_name: repo.parent.full_name, html_url: repo.parent.html_url } : null,
    source: repo.source ? { full_name: repo.source.full_name, html_url: repo.source.html_url } : null,
  }));
const forkDetails = await mapWithLimit(repositories.filter((repo) => repo.fork), 3, async (repo) => {
  try {
    const details = await fetchJson(`https://api.github.com/repos/${repo.full_name}`);
    return {
      full_name: details.full_name,
      fork: details.fork,
      archived: details.archived,
      parent: details.parent ? { full_name: details.parent.full_name, html_url: details.parent.html_url } : null,
      source: details.source ? { full_name: details.source.full_name, html_url: details.source.html_url } : null,
      error: null,
    };
  } catch (error) {
    return { full_name: repo.full_name, fork: true, parent: null, source: null, error: `${error.name}: ${error.message}` };
  }
});
await saveJson('github-public-profile.json', {
  fetchedAt: new Date().toISOString(),
  source: 'https://api.github.com/users/maxeo',
  fields: {
    login: profile.login,
    name: profile.name,
    bio: profile.bio,
    blog: profile.blog,
    public_repos: profile.public_repos,
    followers: profile.followers,
    following: profile.following,
    created_at: profile.created_at,
    html_url: profile.html_url,
  },
});
await saveJson('github-public-repos.json', {
  fetchedAt: new Date().toISOString(),
  source: 'https://api.github.com/users/maxeo/repos?per_page=100&type=public&sort=updated',
  publicRepositoryCount: repositories.length,
  repositories,
});
await saveJson('github-fork-upstreams.json', {
  fetchedAt: new Date().toISOString(),
  source: 'Public GitHub REST API repository details',
  forks: forkDetails,
});

const upstreamUrls = [...new Set(forkDetails
  .flatMap((repo) => [repo.parent?.html_url, repo.source?.html_url])
  .filter(Boolean))];
const urls = [...new Set([
  ...profileUrls,
  ...repositories.map((repo) => repo.html_url),
  ...upstreamUrls,
  ...comparables.map((repo) => `https://github.com/${repo}`),
])];
const requests = urls.flatMap((url) => userAgentMatrix.map((agent) => ({ url, agent })));
const results = await mapWithLimit(requests, 5, ({ url, agent }) => probe(url, agent));
const comparableSet = new Set(comparables.map((repo) => `https://github.com/${repo}`));
const forkSet = new Set(repositories.filter((repo) => repo.fork).map((repo) => repo.html_url));
const repositorySet = new Set(repositories.map((repo) => repo.html_url));
const categorized = results.map((result) => ({
  category: profileUrls.includes(result.requestedUrl)
    ? 'profile'
    : comparableSet.has(result.requestedUrl)
      ? 'comparable'
      : forkSet.has(result.requestedUrl)
        ? 'repository-fork'
        : repositorySet.has(result.requestedUrl)
          ? 'repository'
          : 'upstream',
  ...result,
}));
const directiveSummary = Object.fromEntries(userAgentMatrix.map(({ name }) => {
  const userAgentResults = categorized.filter((result) => result.userAgent === name);
  const robotsValue = (result) => `${result.headers?.xRobotsTag ?? ''},${result.metadata?.robots ?? ''}`.toLowerCase();
  return [name, {
    probed: userAgentResults.length,
    noindex: userAgentResults.filter((result) => /(?:^|[,\s])noindex(?:[,\s]|$)/.test(robotsValue(result))).length,
    nofollow: userAgentResults.filter((result) => /(?:^|[,\s])nofollow(?:[,\s]|$)/.test(robotsValue(result))).length,
    xRobotsTagPresent: userAgentResults.filter((result) => Boolean(result.headers?.xRobotsTag)).length,
    requestErrors: userAgentResults.filter((result) => Boolean(result.error)).length,
  }];
}));
const statusSummary = Object.fromEntries([...new Set(categorized.map((result) => result.status ?? 'error'))]
  .map((status) => [status, categorized.filter((result) => (result.status ?? 'error') === status).length]));
const redirectCount = categorized.filter((result) => result.redirects.length > 0).length;
await saveJson('github-page-diagnostics.json', {
  checkedAt: new Date().toISOString(),
  date: today,
  userAgents: userAgentMatrix.map(({ name, value }) => ({ name, value })),
  profile: {
    url: 'https://github.com/maxeo',
    publicRepositoryCount: repositories.length,
    forkCount: repositories.filter((repo) => repo.fork).length,
    archivedCount: repositories.filter((repo) => repo.archived).length,
  },
  probedUrls: urls,
  directiveSummary,
  statusSummary,
  redirectCount,
  results: categorized,
  caveat: 'These checks use spoofed User-Agent strings from this machine, not verified Googlebot or Bingbot network addresses. They do not prove actual search-engine indexing.',
});

const robotsResponse = await fetch('https://github.com/robots.txt', {
  headers: { 'user-agent': userAgentMatrix[0].value },
  signal: AbortSignal.timeout(20000),
});
await writeFile(resolve(evidenceDir, 'github-robots.txt'), await robotsResponse.text(), 'utf8');
await saveJson('github-robots-metadata.json', {
  checkedAt: new Date().toISOString(),
  url: 'https://github.com/robots.txt',
  status: robotsResponse.status,
  contentType: robotsResponse.headers.get('content-type'),
});

const pagesTargets = ['https://maxeo.github.io/', 'https://maxeo.github.io/tynamic/'];
const pagesResults = await mapWithLimit(pagesTargets, 2, async (url) => probe(url, userAgentMatrix[0]));
await saveJson('github-pages-diagnostics.json', {
  checkedAt: new Date().toISOString(),
  results: pagesResults,
  note: 'The pages are probed with a browser User-Agent here; the GitHub-hosted profile and repository pages above use the full UA matrix.',
});

const connectivity = { checkedAt: new Date().toISOString(), host: 'maxeo.it', dns: [], requests: [] };
try {
  const { lookup } = await import('node:dns/promises');
  connectivity.dns = await lookup('maxeo.it', { all: true });
} catch (error) {
  connectivity.dnsError = `${error.name}: ${error.message}`;
}
for (const url of ['http://maxeo.it/', 'https://maxeo.it/']) {
  try {
    const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(12000) });
    connectivity.requests.push({ url, status: response.status, finalUrl: response.url, error: null });
    await response.body?.cancel();
  } catch (error) {
    connectivity.requests.push({
      url,
      status: null,
      finalUrl: null,
      error: `${error.name}: ${error.message}`,
      cause: error.cause ? { code: error.cause.code ?? null, message: error.cause.message } : null,
    });
  }
}
connectivity.tcpChecks = await Promise.all([80, 443].map((port) => checkTcpPort('maxeo.it', port)));
await saveJson('maxeo-it-connectivity.json', connectivity);

const summary = [
  `# Diagnostic run — ${today}`,
  '',
  `- Public API repositories: ${repositories.length}`,
  `- Forks: ${repositories.filter((repo) => repo.fork).length}`,
  `- Archived repositories: ${repositories.filter((repo) => repo.archived).length}`,
  `- Repository/profile/page requests across the user-agent matrix: ${categorized.length}`,
  `- HTTP status counts: ${JSON.stringify(statusSummary)}`,
  `- Requests with one or more redirects: ${redirectCount}`,
  `- Failed page requests: ${categorized.filter((result) => result.error).length}`,
  `- Crawler-directive summary by User-Agent: ${JSON.stringify(directiveSummary)}`,
  '- Crawler identity caveat: User-Agent spoofing does not establish that the requests came from a real search crawler.',
  '- Index caveat: HTTP availability and absence of `noindex` do not establish that a search engine indexed a URL.',
  '',
  'See `github-page-diagnostics.json`, `github-public-profile.json`, `github-public-repos.json`, `github-fork-upstreams.json`, `github-robots.txt`, `github-pages-diagnostics.json`, and `maxeo-it-connectivity.json` for raw evidence.',
  '',
];
await writeFile(resolve(evidenceDir, 'diagnostic-summary.md'), summary.join('\n'), 'utf8');
console.log(`Saved diagnostics for ${repositories.length} public repositories and ${urls.length} distinct GitHub URLs to report/evidence/.`);