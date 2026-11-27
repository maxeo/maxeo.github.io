import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const dataDir = resolve(root, 'data');
const outputFile = resolve(dataDir, 'repos.json');
const user = 'maxeo';
const readmeLimit = 6000;

function resolveToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN;
  try {
    return execFileSync('gh', ['auth', 'token', '--user', user], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null;
  } catch {
    return null;
  }
}

const token = resolveToken();

async function api(path, accept = 'application/vnd.github+json') {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      accept,
      'x-github-api-version': '2022-11-28',
      'user-agent': 'maxeo-portfolio-build/1.0',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    signal: AbortSignal.timeout(25000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub API ${response.status} per ${path}`);
  return accept.includes('raw') ? response.text() : response.json();
}

async function mapWithLimit(items, limit, mapper) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await mapper(items[index]);
    }
  }));
  return results;
}

function htmlToText(value = '') {
  return value
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

// Nome del repository a partire da un link del README: github.com/maxeo/<nome> o maxeo.github.io/<nome>/.
function repoNameFromUrl(href, names) {
  const match = href.match(/github\.com\/maxeo\/([^/?#"]+)/i) || href.match(/maxeo\.github\.io\/([^/?#"]+)/i);
  if (!match) return null;
  return names.find((name) => name.toLowerCase() === match[1].toLowerCase()) ?? null;
}

// I progetti in evidenza sono le celle della tabella "Progetti recenti" del README del profilo (maxeo/maxeo):
// ognuna ha un link al repository, un'immagine, un titolo in <b> e una descrizione.
async function fetchFeatured(publicRepos) {
  const profileRepo = publicRepos.find((repo) => repo.name.toLowerCase() === user);
  if (!profileRepo) return [];
  const readme = await api(`/repos/${user}/${profileRepo.name}/readme`, 'application/vnd.github.raw+json');
  if (!readme) return [];
  const names = publicRepos.map((repo) => repo.name);
  const imageDir = resolve(dataDir, 'featured');
  await rm(imageDir, { recursive: true, force: true });
  await mkdir(imageDir, { recursive: true });

  const featured = [];
  for (const cell of readme.split(/<td\b/i).slice(1)) {
    const content = cell.slice(cell.indexOf('>') + 1).split(/<\/td>/i)[0];
    const name = [...content.matchAll(/href="([^"]+)"/gi)].map((match) => repoNameFromUrl(match[1], names)).find(Boolean);
    const imageSrc = content.match(/<img[^>]+src="([^"]+)"/i)?.[1];
    if (!name || featured.some((item) => item.name === name)) continue;
    const titleHtml = content.match(/<b>([\s\S]*?)<\/b>/i)?.[1] ?? name;
    const afterTitle = content.split(/<\/b>/i).slice(1).join('</b>');
    const item = {
      name,
      title: htmlToText(titleHtml),
      summary: htmlToText(afterTitle),
      imageAlt: htmlToText(content.match(/<img[^>]+alt="([^"]*)"/i)?.[1] ?? ''),
      image: null,
    };
    if (imageSrc) {
      const source = /^https?:\/\//i.test(imageSrc)
        ? imageSrc
        : `https://raw.githubusercontent.com/${profileRepo.full_name}/${profileRepo.default_branch}/${imageSrc.replace(/^\.?\//, '')}`;
      try {
        const response = await fetch(source, { headers: { 'user-agent': 'maxeo-portfolio-build/1.0' }, signal: AbortSignal.timeout(25000) });
        if (response.ok) {
          const extension = (extname(new URL(source).pathname) || '.png').toLowerCase();
          if (['.svg', '.png', '.jpg', '.jpeg', '.gif', '.webp'].includes(extension)) {
            const fileName = `${name}${extension}`;
            await writeFile(resolve(imageDir, fileName), Buffer.from(await response.arrayBuffer()));
            item.image = fileName;
          }
        }
      } catch (error) {
        console.warn(`Immagine non scaricata per ${name}: ${error.message}`);
      }
    }
    featured.push(item);
  }
  return featured;
}

async function isReachable(url) {
  try {
    const response = await fetch(url, { method: 'GET', redirect: 'follow', headers: { 'user-agent': 'maxeo-portfolio-build/1.0' }, signal: AbortSignal.timeout(15000) });
    response.body?.cancel();
    return response.ok;
  } catch {
    return false;
  }
}

// Versione provabile nel browser: il sito GitHub Pages del repository, altrimenti il primo link
// maxeo.github.io citato nel README (per esempio la guida interattiva di un progetto 3D).
async function findDemo(repo, readme, names) {
  if (repo.name.toLowerCase() === user) return null;
  const candidates = [];
  const homepage = repo.homepage || '';
  if (/^https:\/\/maxeo\.github\.io\//i.test(homepage)) candidates.push(homepage);
  if (repo.has_pages && repo.name.toLowerCase() !== `${user}.github.io`) candidates.push(`https://${user}.github.io/${repo.name}/`);
  for (const match of (readme ?? '').matchAll(/https:\/\/maxeo\.github\.io\/[^\s)"'<>\]]+/gi)) {
    const url = match[0].replace(/[.,;:]+$/, '');
    // Un link alla radice del sito di un altro repository non è la demo di questo.
    const firstSegment = new URL(url).pathname.split('/').filter(Boolean)[0]?.toLowerCase();
    const isOtherRoot = firstSegment && firstSegment !== repo.name.toLowerCase() && names.has(firstSegment) && new URL(url).pathname.replace(/\/+$/, '').split('/').length <= 2;
    if (!isOtherRoot && !/\.(svg|png|jpe?g|gif|webp|mp3|mp4|json|zip|stl)(\?|#|$)/i.test(url)) candidates.push(url);
  }
  for (const url of [...new Set(candidates)]) {
    if (await isReachable(url)) return { url, label: /guid/i.test(url) ? (/guida\.html/i.test(url) ? 'Guida interattiva' : 'Guide interattive') : 'Demo online' };
  }
  return null;
}

const SOCIAL_SITES = [
  { pattern: /linkedin\.com\/in\//i, id: 'linkedin', label: 'LinkedIn' },
  { pattern: /greasyfork\.org\/[^\s]*users\//i, id: 'greasyfork', label: 'Greasy Fork' },
  { pattern: /(?:twitter|x)\.com\/[^/\s]+$/i, id: 'x', label: 'X' },
  { pattern: /instagram\.com\//i, id: 'instagram', label: 'Instagram' },
  { pattern: /youtube\.com\/(?:@|c\/|channel\/)/i, id: 'youtube', label: 'YouTube' },
  { pattern: /bsky\.app\/profile\//i, id: 'bluesky', label: 'Bluesky' },
  { pattern: /stackoverflow\.com\/users\//i, id: 'stackoverflow', label: 'Stack Overflow' },
  { pattern: /printables\.com\/@/i, id: 'printables', label: 'Printables' },
  { pattern: /makerworld\.com\/[^\s]*@/i, id: 'makerworld', label: 'MakerWorld' },
];

// Profili esterni: link riconosciuti nel README del profilo, più blog e account X del profilo GitHub.
async function fetchLinks(profile, publicRepos) {
  const links = [];
  const add = (url, site) => {
    if (!url || links.some((link) => link.id === site.id)) return;
    links.push({ id: site.id, label: site.label, url });
  };
  const profileRepo = publicRepos.find((repo) => repo.name.toLowerCase() === user);
  const readme = profileRepo ? await api(`/repos/${user}/${profileRepo.name}/readme`, 'application/vnd.github.raw+json') : '';
  for (const match of (readme ?? '').matchAll(/https?:\/\/[^\s)"'<>\]]+/gi)) {
    const url = match[0].replace(/[.,;:]+$/, '');
    const site = SOCIAL_SITES.find((item) => item.pattern.test(url));
    if (site) add(url, site);
  }
  if (profile.twitter_username) add(`https://x.com/${profile.twitter_username}`, { id: 'x', label: 'X' });
  // maxeo.it fa solo da rimando: il sito vero è maxeo.net.
  const blog = profile.blog
    ? (/^https?:\/\//i.test(profile.blog) ? profile.blog : `https://${profile.blog}`).replace(/^https?:\/\/(www\.)?maxeo\.it(?=\/|$)/i, 'https://maxeo.net')
    : null;
  if (blog && !/github\.(io|com)/i.test(blog)) add(blog, SOCIAL_SITES.find((item) => item.pattern.test(blog)) ?? { id: 'web', label: 'Sito web' });
  return links;
}

async function main() {
  const profile = await api(`/users/${user}`);
  const list = [];
  for (let page = 1; ; page += 1) {
    const batch = await api(`/users/${user}/repos?per_page=100&type=owner&sort=created&direction=desc&page=${page}`);
    list.push(...batch);
    if (batch.length < 100) break;
  }
  // Solo repository pubblici: qualunque oggetto non esplicitamente pubblico viene scartato.
  const publicRepos = list.filter((repo) => repo.private === false && repo.visibility === 'public');

  const repoNames = new Set(publicRepos.map((repo) => repo.name.toLowerCase()));
  const repositories = await mapWithLimit(publicRepos, 4, async (repo) => {
    const [details, languages, readme] = await Promise.all([
      repo.fork ? api(`/repos/${repo.full_name}`) : null,
      api(`/repos/${repo.full_name}/languages`),
      api(`/repos/${repo.full_name}/readme`, 'application/vnd.github.raw+json'),
    ]);
    const parent = details?.parent ?? null;
    return {
      name: repo.name,
      full_name: repo.full_name,
      html_url: repo.html_url,
      description: repo.description,
      homepage: repo.homepage || null,
      created_at: repo.created_at,
      updated_at: repo.updated_at,
      pushed_at: repo.pushed_at,
      stargazers_count: repo.stargazers_count,
      forks_count: repo.forks_count,
      archived: repo.archived,
      fork: repo.fork,
      type: repo.fork ? 'fork' : repo.archived ? 'archived' : 'active',
      topics: repo.topics ?? [],
      language: repo.language,
      languages: languages ?? {},
      license: repo.license?.spdx_id ?? null,
      default_branch: repo.default_branch,
      has_pages: repo.has_pages,
      parent: parent ? { full_name: parent.full_name, html_url: parent.html_url, description: parent.description } : null,
      demo: await findDemo(repo, readme, repoNames),
      readme: readme ? { length: readme.length, truncated: readme.length > readmeLimit, text: readme.slice(0, readmeLimit) } : null,
    };
  });

  const featured = await fetchFeatured(publicRepos);
  const links = await fetchLinks(profile, publicRepos);

  const output = {
    fetchedAt: new Date().toISOString(),
    source: 'GitHub REST API (solo dati pubblici)',
    featured,
    profile: {
      login: profile.login,
      name: profile.name,
      bio: profile.bio,
      blog: profile.blog,
      location: profile.location,
      avatar_url: profile.avatar_url,
      html_url: profile.html_url,
      public_repos: profile.public_repos,
      followers: profile.followers,
      following: profile.following,
      created_at: profile.created_at,
      links,
    },
    repositories,
  };
  await mkdir(dataDir, { recursive: true });
  await writeFile(outputFile, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  console.log(`Salvati ${repositories.length} repository pubblici in data/repos.json (${token ? 'autenticato' : 'anonimo'}).`);
}

try {
  await main();
} catch (error) {
  if (existsSync(outputFile)) {
    const cached = JSON.parse(await readFile(outputFile, 'utf8'));
    console.warn(`Aggiornamento non riuscito (${error.message}). Uso lo snapshot esistente del ${cached.fetchedAt}.`);
  } else {
    console.error(`Aggiornamento non riuscito e nessuno snapshot disponibile: ${error.message}`);
    process.exit(1);
  }
}
