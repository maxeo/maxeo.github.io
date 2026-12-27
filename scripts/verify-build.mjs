import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { escapeHtml, safeExternalUrl, slugify } from '../src/templates/helpers.mjs';
import { SITE_URL, absoluteUrl, projectPath } from '../src/templates/seo.mjs';

const root = resolve(import.meta.dirname, '..');
const distDir = resolve(root, 'dist');
const snapshot = JSON.parse(await readFile(resolve(root, 'data', 'repos.json'), 'utf8'));
const repositories = snapshot.repositories.filter((repository) => {
  const publicOwner = typeof repository.full_name === 'string' && repository.full_name.toLowerCase().startsWith('maxeo/');
  return publicOwner && repository.private !== true && repository.visibility !== 'private';
});

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const entryPath = resolve(directory, entry.name);
    return entry.isDirectory() ? listFiles(entryPath) : [entryPath];
  }));
  return nested.flat();
}

function localTarget(pagePath, href) {
  if (/^(?:https?:|mailto:|tel:|javascript:|data:|\/\/|#)/i.test(href)) return null;
  const localPath = decodeURIComponent(href.replace(/&amp;/g, '&').split(/[?#]/, 1)[0]);
  const resolvedPath = localPath.startsWith('/') ? resolve(distDir, `.${localPath}`) : resolve(dirname(pagePath), localPath || '.');
  return extname(resolvedPath) ? resolvedPath : resolve(resolvedPath, 'index.html');
}

assert.ok(existsSync(resolve(distDir, 'index.html')), 'Homepage dist/index.html assente.');
assert.ok(existsSync(resolve(distDir, '.nojekyll')), 'File dist/.nojekyll assente.');
const files = await listFiles(distDir);
const projectPages = files.filter((file) => relative(distDir, file).startsWith(`progetti${sep}`) && file.endsWith(`${sep}index.html`));
assert.equal(projectPages.length, repositories.length, 'Numero di pagine progetto diverso dalla lista pubblica.');

const home = await readFile(resolve(distDir, 'index.html'), 'utf8');
assert.ok(home.includes('data-repository-grid'), 'Homepage senza contenitore dei progetti.');
const portfolioData = JSON.parse(await readFile(resolve(distDir, 'data', 'portfolio.json'), 'utf8'));
assert.equal(portfolioData.repositories.length, repositories.length, 'data/portfolio.json non contiene tutti i repository pubblici.');
for (const item of portfolioData.featured ?? []) {
  if (item.image) assert.ok(existsSync(resolve(distDir, item.image)), `Immagine in evidenza assente: ${item.image}`);
}
const titles = new Set();
const descriptions = new Set();
const brokenLinks = [];
const homePages = new Map([['it', '/'], ['en', '/en/']]);
const homeByFile = new Map([...homePages].map(([language, path]) => [
  resolve(distDir, `.${path}index.html`), { language, url: absoluteUrl(path) },
]));
const expectedCanonical = new Map([...homeByFile].map(([file, { url }]) => [file, url]));
for (const repository of repositories) {
  expectedCanonical.set(resolve(distDir, 'progetti', slugify(repository.name), 'index.html'), absoluteUrl(projectPath(repository)));
}

const casadocPage = resolve(distDir, 'casadoc', 'index.html');
expectedCanonical.set(casadocPage, absoluteUrl('/casadoc/'));
const privacyPaths = new Map([['it', '/casadoc/privacy/'], ['en', '/casadoc/privacy/en/']]);
const privacyByFile = new Map([...privacyPaths].map(([language, path]) => [resolve(distDir, `.${path}index.html`), language]));
for (const [file, language] of privacyByFile) expectedCanonical.set(file, absoluteUrl(privacyPaths.get(language)));

function jsonLdTypes(html, label) {
  const types = [];
  for (const [, source] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let data;
    try {
      data = JSON.parse(source);
    } catch (error) {
      assert.fail(`JSON-LD non valido in ${label}: ${error.message}`);
    }
    assert.equal(data['@context'], 'https://schema.org', `@context JSON-LD inatteso in ${label}.`);
    types.push(data);
  }
  return types;
}

for (const pagePath of [...homeByFile.keys(), casadocPage, ...privacyByFile.keys(), ...projectPages]) {
  const html = await readFile(pagePath, 'utf8');
  const label = relative(distDir, pagePath);
  const title = html.match(/<title>(.*?)<\/title>/i)?.[1];
  assert.ok(title, `Titolo HTML assente in ${label}.`);
  assert.ok(!titles.has(title), `Titolo HTML duplicato: ${title}`);
  titles.add(title);
  const description = html.match(/<meta name="description" content="([^"]+)">/)?.[1];
  assert.ok(description, `Meta description assente in ${label}.`);
  assert.ok(description.replace(/&(?:amp|lt|gt|quot|#39);/g, '_').length <= 160, `Meta description troppo lunga in ${label}.`);
  assert.ok(!descriptions.has(description), `Meta description duplicata in ${label}.`);
  descriptions.add(description);
  const canonical = html.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
  assert.equal(canonical, expectedCanonical.get(pagePath), `Canonical inatteso in ${label}.`);
  assert.equal(html.match(/<meta property="og:url" content="([^"]+)">/)?.[1], canonical, `og:url diverso dal canonical in ${label}.`);
  for (const property of ['og:title', 'og:description', 'og:type', 'og:image']) {
    assert.ok(html.includes(`<meta property="${property}" content="`), `${property} assente in ${label}.`);
  }
  assert.ok(!/<meta name="robots" content="[^"]*noindex/i.test(html), `noindex inatteso in ${label}.`);
  assert.ok(/rel="me[ "]/.test(html) && html.includes('href="https://github.com/maxeo"'), `Link rel=me al profilo assente in ${label}.`);
  const structured = jsonLdTypes(html, label);
  const types = structured.map((item) => item['@type']);
  const homePage = homeByFile.get(pagePath);
  if (homePage) {
    assert.ok(html.includes(`<html lang="${homePage.language}"`));
    for (const [language, path] of homePages) {
      assert.ok(html.includes(`<link rel="alternate" hreflang="${language}" href="${absoluteUrl(path)}">`));
    }
    assert.ok(html.includes(homePage.language === 'en' ? 'I build' : 'Codice che diventa'));
    assert.deepEqual(types, ['ProfilePage'], 'JSON-LD della homepage inatteso.');
    assert.equal(structured[0].url, canonical);
    assert.equal(structured[0].inLanguage, homePage.language);
    assert.equal(structured[0].mainEntity['@type'], 'Person');
    assert.ok(structured[0].mainEntity.sameAs.includes('https://github.com/maxeo'), 'sameAs verso GitHub assente.');
    assert.equal(structured[0].hasPart.length, repositories.length);
  } else if (pagePath === casadocPage) {
    assert.deepEqual(types, ['SoftwareApplication'], 'JSON-LD di CasaDoc inatteso.');
    assert.ok(html.includes('href="./privacy/"'), 'La pagina di CasaDoc non porta all\'informativa.');
    const demos = [...html.matchAll(/data-demo="([^"]+)"/g)].map((match) => match[1]);
    assert.ok(demos.length > 0, 'La pagina di CasaDoc non ha riquadri da provare.');
    for (const id of demos) assert.ok(existsSync(resolve(distDir, 'assets', 'casadoc', 'demo', `${id}.js`)), `Riquadro di CasaDoc senza modulo: ${id}`);
    assert.ok(html.includes('id="anteprima"') && html.indexOf('id="anteprima"') < html.indexOf('data-demo='), 'L\'invito all\'anteprima deve stare prima dei riquadri.');
  } else if (privacyByFile.has(pagePath)) {
    assert.ok(html.includes(`<html lang="${privacyByFile.get(pagePath)}"`), `Lingua inattesa in ${label}.`);
    for (const [language, path] of privacyPaths) assert.ok(html.includes(`<link rel="alternate" hreflang="${language}" href="${absoluteUrl(path)}">`), `hreflang assente in ${label}.`);
    for (const [, id] of html.matchAll(/<li><a href="#([^"]+)">/g)) assert.ok(html.includes(`id="${id}"`), `Voce dell'indice senza sezione in ${label}: ${id}`);
  } else {
    assert.deepEqual(types, ['SoftwareSourceCode', 'BreadcrumbList'], `JSON-LD inatteso in ${label}.`);
    assert.ok(structured[0].codeRepository.startsWith('https://github.com/maxeo/'), `codeRepository inatteso in ${label}.`);
    assert.equal(structured[1].itemListElement.at(-1).item, canonical);
  }
  for (const [, href] of html.matchAll(/\s(?:href|src)="([^"]*)"/gi)) {
    const target = localTarget(pagePath, href);
    if (target && !existsSync(target)) brokenLinks.push(`${relative(distDir, pagePath)} → ${href}`);
  }
}

for (const repository of repositories) {
  const slug = slugify(repository.name);
  const pagePath = resolve(distDir, 'progetti', slug, 'index.html');
  assert.ok(existsSync(pagePath), `Pagina assente per ${repository.full_name}.`);
  const html = await readFile(pagePath, 'utf8');
  assert.ok(html.includes(repository.html_url), `${repository.full_name} non linka il proprio repository GitHub.`);
  if (repository.fork) {
    assert.ok(html.includes('Questo progetto è un fork.'), `${repository.full_name} non è marcato come fork.`);
    if (repository.parent?.html_url) assert.ok(html.includes(repository.parent.html_url), `${repository.full_name} non linka l'upstream.`);
  }
}

assert.deepEqual(brokenLinks, [], `Link locali non risolti: ${brokenLinks.join('; ')}`);

const notFound = await readFile(resolve(distDir, '404.html'), 'utf8');
assert.ok(/<meta name="robots" content="noindex">/.test(notFound), '404.html deve essere noindex.');
assert.ok(!notFound.includes('rel="canonical"'), '404.html non deve avere canonical.');
for (const [, href] of notFound.matchAll(/\b(?:href|src)="([^"]*)"/gi)) {
  const target = localTarget(resolve(distDir, '404.html'), href);
  assert.ok(!target || existsSync(target), `404.html punta a una risorsa assente: ${href}`);
  assert.ok(/^(?:https?:|\/|#)/.test(href), `404.html deve usare percorsi assoluti: ${href}`);
}

const sitemap = await readFile(resolve(distDir, 'sitemap.xml'), 'utf8');
assert.ok(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), 'Intestazione sitemap inattesa.');
assert.ok(!/&(?!amp;|lt;|gt;|quot;|apos;)/.test(sitemap), 'Carattere & non codificato nella sitemap.');
const sitemapUrls = [...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>)?\s*<\/url>/g)];
assert.equal(sitemapUrls.length, (sitemap.match(/<url>/g) ?? []).length, 'Voce sitemap malformata.');
assert.deepEqual(sitemapUrls.map((match) => match[1]).sort(), [...expectedCanonical.values()].sort(), 'La sitemap non coincide con le pagine generate.');
assert.ok(sitemapUrls.every((match) => match[2]), 'lastmod assente in una voce della sitemap.');
const robots = await readFile(resolve(distDir, 'robots.txt'), 'utf8');
assert.ok(robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`), 'robots.txt non referenzia la sitemap.');
assert.ok(!/^Disallow: \/\s*$/m.test(robots), 'robots.txt blocca l\u2019intero sito.');
assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
assert.equal(safeExternalUrl('javascript:alert(1)'), null, 'URL non HTTP(S) non dovrebbe essere ammesso.');

console.log(`Verifica build superata: ${repositories.length} repository pubblici, ${titles.size} pagine HTML, titoli e descrizioni univoci, canonical, hreflang e JSON-LD validi, ${sitemapUrls.length} URL in sitemap, nessun link locale rotto.`);
