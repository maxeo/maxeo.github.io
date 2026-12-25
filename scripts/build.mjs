import { existsSync } from 'node:fs';
import { copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { casadocPath, englishPreview, renderCasadoc } from '../src/templates/casadoc.mjs';
import { casadocPrivacyPaths, renderCasadocPrivacy } from '../src/templates/casadoc-privacy.mjs';
import { renderHome } from '../src/templates/home.mjs';
import { renderProjectPage } from '../src/templates/project.mjs';
import { renderNotFound } from '../src/templates/not-found.mjs';
import { readmeExcerpt, repoDescription, slugify } from '../src/templates/helpers.mjs';
import { homePaths, isoDate, projectPath, renderRobots, renderSitemap } from '../src/templates/seo.mjs';

const root = resolve(import.meta.dirname, '..');
const dataDir = resolve(root, 'data');
const distDir = resolve(root, 'dist');
const assetDir = resolve(root, 'src', 'assets');
const staticDir = resolve(root, 'src', 'static');

async function loadJson(file) {
  return JSON.parse(await readFile(resolve(dataDir, file), 'utf8'));
}

function publicRepositories(snapshot) {
  if (!Array.isArray(snapshot.repositories)) throw new Error('data/repos.json non contiene l’elenco repositories.');
  return snapshot.repositories.filter((repository) => {
    const publicOwner = typeof repository.full_name === 'string' && repository.full_name.toLowerCase().startsWith('maxeo/');
    return publicOwner && repository.private !== true && repository.visibility !== 'private';
  });
}

async function writePage(relativePath, html) {
  const output = resolve(distDir, relativePath);
  await mkdir(resolve(output, '..'), { recursive: true });
  await writeFile(output, `${html.trim()}\n`, 'utf8');
}

// Copia le immagini dei progetti in evidenza (scaricate da fetch-data) in dist/assets/featured/.
async function publishFeatured(items, repositories) {
  const names = new Set(repositories.map((repository) => repository.name));
  const featured = [];
  for (const item of items) {
    if (!names.has(item.name)) continue;
    let image = null;
    const source = item.image ? resolve(dataDir, 'featured', item.image) : null;
    if (source && existsSync(source)) {
      await mkdir(resolve(distDir, 'assets', 'featured'), { recursive: true });
      await copyFile(source, resolve(distDir, 'assets', 'featured', item.image));
      image = `assets/featured/${item.image}`;
    }
    featured.push({ ...item, image });
  }
  return featured;
}

// Dati letti dalla homepage in JavaScript: la lista dei progetti non è scritta nell'HTML.
async function writePortfolioData({ snapshot, profile, repositories, featured, overrides }) {
  const data = {
    fetchedAt: snapshot.fetchedAt,
    profile: {
      login: profile.login,
      name: profile.name,
      avatar_url: profile.avatar_url,
      html_url: profile.html_url,
      created_at: profile.created_at,
      links: profile.links ?? [],
    },
    featured: featured.map((item) => ({ ...item, titleEn: overrides.englishFeaturedTitles?.[item.name], page: overrides.featuredPages?.[item.name] })),
    repositories: repositories.map((repository) => ({
      name: repository.name,
      slug: slugify(repository.name),
      html_url: repository.html_url,
      description: repoDescription(repository, overrides),
      descriptionEn: overrides.englishDescriptions?.[repository.name],
      excerpt: readmeExcerpt(repository.readme, 220),
      homepage: repository.homepage || overrides.pages?.[repository.name] || null,
      demo: repository.demo ?? null,
      language: repository.language,
      languages: Object.entries(repository.languages ?? {}).sort((a, b) => b[1] - a[1]).map(([name]) => name),
      topics: repository.topics ?? [],
      stars: repository.stargazers_count ?? 0,
      forks: repository.forks_count ?? 0,
      archived: Boolean(repository.archived),
      fork: Boolean(repository.fork),
      parent: repository.parent?.full_name ?? null,
      created_at: repository.created_at,
      pushed_at: repository.pushed_at,
    })),
  };
  await mkdir(resolve(distDir, 'data'), { recursive: true });
  await writeFile(resolve(distDir, 'data', 'portfolio.json'), `${JSON.stringify(data)}
`, 'utf8');
}

async function main() {
  const [snapshot, overrides] = await Promise.all([
    loadJson('repos.json'),
    loadJson('overrides.json'),
  ]);
  const repositories = publicRepositories(snapshot);
  if (repositories.length === 0) throw new Error('Nessun repository pubblico maxeo/ disponibile nello snapshot.');

  const slugs = new Set();
  for (const repository of repositories) {
    const slug = slugify(repository.name);
    if (!slug) throw new Error(`Nome repository non valido: ${repository.name}`);
    if (slugs.has(slug)) throw new Error(`Slug duplicato nel portfolio: ${slug}`);
    slugs.add(slug);
  }

  await rm(distDir, { recursive: true, force: true });
  await mkdir(resolve(distDir, 'assets'), { recursive: true });
  for (const asset of ['site.css', 'site.js', 'favicon.svg']) {
    await copyFile(resolve(assetDir, asset), resolve(distDir, 'assets', asset));
  }
  await cp(resolve(assetDir, 'casadoc'), resolve(distDir, 'assets', 'casadoc'), { recursive: true });
  await writeFile(resolve(distDir, 'assets', 'casadoc', 'preview-en.svg'), englishPreview(await readFile(resolve(assetDir, 'casadoc', 'preview.svg'), 'utf8')), 'utf8');
  await copyFile(resolve(root, '.nojekyll'), resolve(distDir, '.nojekyll'));
  // File statici copiati nella root del sito (ad esempio il file di verifica di Search Console).
  if (existsSync(staticDir)) await cp(staticDir, distDir, { recursive: true });

  const profile = { ...snapshot.profile, fetchedAt: snapshot.fetchedAt };
  const featured = await publishFeatured(snapshot.featured ?? [], repositories);
  await writePortfolioData({ snapshot, profile, repositories, featured, overrides });

  for (const [language, path] of Object.entries(homePaths)) {
    await writePage(`.${path}index.html`, renderHome({ profile, repositories, language }));
  }

  for (const repository of repositories) {
    await writePage(`progetti/${slugify(repository.name)}/index.html`, renderProjectPage({
      repository,
      profile,
      overrides,
      feature: featured.find((item) => item.name === repository.name),
    }));
  }

  await writePage(`.${casadocPath}index.html`, renderCasadoc({ profile }));
  const policies = JSON.parse(await readFile(resolve(root, 'src', 'content', 'casadoc-privacy.json'), 'utf8'));
  for (const [language, path] of Object.entries(casadocPrivacyPaths)) {
    await writePage(`.${path}index.html`, renderCasadocPrivacy({ policy: policies[language], profile, language }));
  }
  await writePage('404.html', renderNotFound({ profile }));

  const pushDates = repositories.map((repository) => isoDate(repository.pushed_at || repository.updated_at)).filter(Boolean).sort();
  const casadocRepository = repositories.find((repository) => repository.name === 'casadoc');
  const sitemap = renderSitemap([
    { path: casadocPath, lastmod: isoDate(casadocRepository?.pushed_at || snapshot.fetchedAt) },
    ...Object.values(casadocPrivacyPaths).map((path) => ({ path, lastmod: isoDate(casadocRepository?.pushed_at || snapshot.fetchedAt) })),
    ...Object.values(homePaths).map((path) => ({ path, lastmod: pushDates.at(-1) ?? isoDate(snapshot.fetchedAt) })),
    ...repositories.map((repository) => ({ path: projectPath(repository), lastmod: isoDate(repository.pushed_at || repository.updated_at) })),
  ]);
  await writeFile(resolve(distDir, 'sitemap.xml'), sitemap, 'utf8');
  await writeFile(resolve(distDir, 'robots.txt'), renderRobots(), 'utf8');

  console.log(`Portfolio generato: ${repositories.length} pagine progetto + homepage, 404, sitemap.xml e robots.txt in dist/.`);
  console.log(`Snapshot pubblico: ${snapshot.fetchedAt || 'data non disponibile'}; in evidenza: ${featured.length}; slug univoci: ${slugs.size}.`);
}

main().catch((error) => {
  console.error(`Build non riuscita: ${error.message}`);
  process.exitCode = 1;
});
