// Genera in dist-pages/ la versione per GitHub Pages (maxeo.github.io): per ogni pagina HTML del sito
// una pagina di rimando immediato allo stesso percorso su maxeo.net, con canonical verso l'originale.
// Così su Google esiste un solo indirizzo con i contenuti (maxeo.net) e i vecchi link continuano a funzionare.
import { readdir, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';
import { SITE_URL } from '../src/templates/seo.mjs';

const root = resolve(import.meta.dirname, '..');
const distDir = resolve(root, 'dist');
const outDir = resolve(root, 'dist-pages');

async function listHtml(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) return listHtml(path);
    return entry.name.endsWith('.html') ? [path] : [];
  }));
  return nested.flat();
}

function redirectPage(target, { keepPath = false } = {}) {
  // Con keepPath (404.html) il percorso richiesto viene ricostruito nel browser.
  const script = keepPath
    ? `location.replace(${JSON.stringify(SITE_URL)} + location.pathname + location.search + location.hash);`
    : `location.replace(${JSON.stringify(target)} + location.search + location.hash);`;
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<title>Il portfolio si è spostato su maxeo.net</title>
<link rel="canonical" href="${target}">
${keepPath ? '<meta name="robots" content="noindex">' : `<meta http-equiv="refresh" content="0; url=${target}">`}
<script>${script}</script>
</head>
<body>
<p>Il portfolio di Matteo Burbui si è spostato su <a href="${target}">${target}</a>.</p>
</body>
</html>
`;
}

await rm(outDir, { recursive: true, force: true });
const pages = await listHtml(distDir);
for (const page of pages) {
  const path = relative(distDir, page).split(sep).join('/');
  const output = resolve(outDir, path);
  await mkdir(dirname(output), { recursive: true });
  if (path === '404.html') {
    await writeFile(output, redirectPage(`${SITE_URL}/`, { keepPath: true }), 'utf8');
    continue;
  }
  const urlPath = path === 'index.html' ? '/' : `/${path.replace(/index\.html$/, '')}`;
  await writeFile(output, redirectPage(`${SITE_URL}${urlPath}`), 'utf8');
}
await writeFile(resolve(outDir, '.nojekyll'), '', 'utf8');
await writeFile(resolve(outDir, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`, 'utf8');
console.log(`Rimandi per GitHub Pages: ${pages.length} pagine verso ${SITE_URL} in dist-pages/.`);
