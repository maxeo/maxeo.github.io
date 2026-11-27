import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const data = JSON.parse(await readFile(resolve(root, 'data', 'repos.json'), 'utf8'));
const userAgent = 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

async function probe(url) {
  try {
    const response = await fetch(url, { headers: { 'user-agent': userAgent }, signal: AbortSignal.timeout(20000) });
    const html = await response.text();
    const attr = (pattern) => html.match(pattern)?.[1] ?? null;
    return {
      url,
      status: response.status,
      finalUrl: response.url,
      title: attr(/<title[^>]*>([\s\S]*?)<\/title>/i)?.trim() ?? null,
      description: attr(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i),
      robotsMeta: attr(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']*)["']/i),
      canonical: attr(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i),
      hasJsonLd: /application\/ld\+json/i.test(html),
      linksToGithubProfile: /href=["']https?:\/\/github\.com\/maxeo\/?["']/i.test(html),
      linksToGithubRepos: [...new Set([...html.matchAll(/href=["'](https?:\/\/github\.com\/maxeo\/[^"'#?]+)["']/gi)].map((match) => match[1]))].slice(0, 20),
    };
  } catch (error) {
    return { url, status: null, error: `${error.name}: ${error.message}` };
  }
}

const base = 'https://maxeo.github.io';
const pages = [];
for (const repo of data.repositories.filter((item) => item.has_pages)) pages.push({ repo: repo.name, ...(await probe(`${base}/${repo.name}/`)) });
const rootFiles = [];
for (const path of ['/', '/robots.txt', '/sitemap.xml']) rootFiles.push(await probe(`${base}${path}`));

await writeFile(resolve(root, 'report', 'evidence', 'github-pages-sites.json'), `${JSON.stringify({ checkedAt: new Date().toISOString(), userAgent, rootFiles, pages }, null, 2)}\n`, 'utf8');
for (const item of [...rootFiles, ...pages]) console.log([item.url, item.status, item.title ?? '-', item.robotsMeta ?? '-', item.canonical ?? '-', item.hasJsonLd ? 'jsonld' : '-', item.linksToGithubProfile ? 'link-profilo' : '-', (item.linksToGithubRepos ?? []).length].join(' | '));
