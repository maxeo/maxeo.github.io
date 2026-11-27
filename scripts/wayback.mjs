import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const outputDir = resolve(root, 'report', 'evidence');
const queries = [
  { label: 'maxeo-it-homepage', url: 'maxeo.it' },
  { label: 'maxeo-it-http-homepage', url: 'http://maxeo.it/' },
  { label: 'maxeo-it-https-homepage', url: 'https://maxeo.it/' },
  { label: 'maxeo-it-2024-check', url: 'maxeo.it', from: '2024', to: '2025' },
  { label: 'www-maxeo-it-http-homepage', url: 'http://www.maxeo.it/' },
  { label: 'www-maxeo-it-https-homepage', url: 'https://www.maxeo.it/' },
  { label: 'github-profile', url: 'github.com/maxeo' },
  { label: 'animatoscana', url: 'github.com/maxeo/ANIMATOSCANA' },
  { label: 'webframe', url: 'github.com/maxeo/WebFrame' },
  { label: 'tynamic', url: 'github.com/maxeo/tynamic' },
  { label: 'tynamic-pages', url: 'maxeo.github.io/tynamic' },
  { label: 'ctop', url: 'github.com/maxeo/ctop' },
  { label: 'github-maxeo-pages-broad', url: 'github.com/maxeo/*' },
];

await mkdir(outputDir, { recursive: true });
const captures = [];
for (const query of queries) {
  const params = new URLSearchParams({
    url: query.url,
    output: 'json',
    filter: 'statuscode:200',
    fl: 'timestamp,original,statuscode,mimetype,digest',
    collapse: 'urlkey',
  });
  if (query.from) params.set('from', query.from);
  if (query.to) params.set('to', query.to);
  const requestUrl = `https://web.archive.org/cdx/search/cdx?${params}`;
  try {
    const response = await fetch(requestUrl, {
      headers: { 'user-agent': 'maxeo-index-diagnostic/1.0 (archive evidence)' },
      signal: AbortSignal.timeout(30000),
    });
    const body = await response.text();
    let rows = null;
    let parseError = null;
    try {
      rows = JSON.parse(body);
    } catch (error) {
      rows = null;
      parseError = `${error.name}: ${error.message}`;
    }
    captures.push({
      label: query.label,
      requestedUrl: query.url,
      cdxUrl: requestUrl,
      status: response.status,
      fetchedAt: new Date().toISOString(),
      raw: body,
      rows,
      captureCount: Array.isArray(rows) ? Math.max(0, rows.length - 1) : null,
      error: !response.ok ? `HTTP ${response.status}` : parseError ? `Invalid JSON response: ${parseError}` : null,
    });
  } catch (error) {
    captures.push({
      label: query.label,
      requestedUrl: query.url,
      cdxUrl: requestUrl,
      status: null,
      fetchedAt: new Date().toISOString(),
      raw: null,
      rows: null,
      captureCount: null,
      error: `${error.name}: ${error.message}`,
    });
  }
}

const output = {
  checkedAt: new Date().toISOString(),
  source: 'Internet Archive CDX API',
  queries: captures,
  note: 'CDX captures show that a URL was archived; they do not prove current availability or search-engine indexing.',
};
const successfulQueries = captures.filter((capture) => Array.isArray(capture.rows));
const querySummaries = successfulQueries.map((capture) => {
  const rows = capture.rows.slice(1);
  const timestamps = rows.map((row) => row[0]).filter(Boolean).sort();
  return {
    label: capture.label,
    requestedUrl: capture.requestedUrl,
    captureCount: rows.length,
    uniqueUrlCount: new Set(rows.map((row) => row[1]).filter(Boolean)).size,
    firstCapture: timestamps[0] ?? null,
    lastCapture: timestamps.at(-1) ?? null,
  };
});
const maxeoRows = successfulQueries
  .flatMap((capture) => capture.rows.slice(1));
const tynamicPageCaptures = successfulQueries
  .filter((capture) => capture.label === 'tynamic-pages')
  .flatMap((capture) => capture.rows.slice(1))
  .map((row) => ({ timestamp: row[0], original: row[1], statusCode: row[2], mimeType: row[3] }));
const namedProjects = Object.fromEntries(['ANIMATOSCANA', 'WebFrame', 'tynamic', 'ctop'].map((project) => {
  const projectPath = `/maxeo/${project.toLowerCase()}`;
  const matchingRows = [...new Map(maxeoRows
    .filter((row) => {
      try {
        const path = new URL(row[1]).pathname.toLowerCase().replace(/\/$/, '');
        return path === projectPath || path.startsWith(`${projectPath}/`);
      } catch {
        return false;
      }
    })
    .map((row) => [`${row[0]}|${row[1]}`, row])).values()];
  const toRecord = (row) => ({ timestamp: row[0], original: row[1], statusCode: row[2], mimeType: row[3] });
  const rootCaptures = matchingRows.filter((row) => {
    try {
      return new URL(row[1]).pathname.toLowerCase().replace(/\/$/, '') === projectPath;
    } catch {
      return false;
    }
  });
  const relatedCaptures = matchingRows.filter((row) => !rootCaptures.includes(row));
  return [project, {
    rootCaptures: rootCaptures.map(toRecord),
    relatedCaptureCount: relatedCaptures.length,
    relatedSample: relatedCaptures.slice(0, 3).map(toRecord),
    pagesCaptures: project === 'tynamic' ? tynamicPageCaptures : [],
  }];
}));
output.summary = {
  queries: querySummaries,
  failedQueries: captures.filter((capture) => capture.error).map(({ label, requestedUrl, error }) => ({ label, requestedUrl, error })),
  namedProjects,
};
await writeFile(resolve(outputDir, 'wayback-cdx.json'), `${JSON.stringify(output, null, 2)}\n`, 'utf8');
const markdown = [
  `# Wayback CDX summary — ${output.checkedAt.slice(0, 10)}`,
  '',
  '| Query | Captures | Distinct URLs | First capture | Last capture |',
  '|---|---:|---:|---|---|',
  ...querySummaries.map((query) => `| ${query.label} (${query.requestedUrl}) | ${query.captureCount} | ${query.uniqueUrlCount} | ${query.firstCapture ?? '—'} | ${query.lastCapture ?? '—'} |`),
  '',
  '## Selected GitHub project URLs',
  '',
  ...Object.entries(namedProjects).flatMap(([name, rows]) => [
    `### ${name}`,
    ...(rows.rootCaptures.length
      ? rows.rootCaptures.map((row) => `- ${row.timestamp} — ${row.original} (${row.statusCode}, ${row.mimeType})`)
      : ['- No repository-root capture found in the successful CDX queries.']),
    ...rows.pagesCaptures.map((row) => `- GitHub Pages: ${row.timestamp} — ${row.original} (${row.statusCode}, ${row.mimeType})`),
    ...(rows.relatedCaptureCount ? [`- Related GitHub pages: ${rows.relatedCaptureCount} unique captures.`] : []),
    ...rows.relatedSample.map((row) => `  - Sample: ${row.timestamp} — ${row.original} (${row.statusCode}, ${row.mimeType})`),
    '',
  ]),
  '## Failed or unparsed queries',
  '',
  ...(output.summary.failedQueries.length
    ? output.summary.failedQueries.map((query) => `- ${query.label} (${query.requestedUrl}): ${query.error}`)
    : ['- None.']),
  '',
  'Wayback records archive availability only; they do not establish Google/Bing indexing or current server reachability.',
  '',
];
await writeFile(resolve(outputDir, 'wayback-summary.md'), markdown.join('\n'), 'utf8');
console.log(`Saved ${captures.length} Wayback CDX query results and a readable summary to report/evidence/.`);