export function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

// Traduzione inglese di un elemento: l'HTML italiano resta nella pagina (ed è quello indicizzato),
// site.js lo sostituisce con data-en / data-en-<attributo> quando la lingua scelta è l'inglese.
export function en(html) {
  return ` data-en="${escapeHtml(html)}"`;
}

export function enAttr(name, value) {
  return ` data-en-${name}="${escapeHtml(value)}"`;
}

export function slugify(value = '') {
  return String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function safeExternalUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export function formatDate(value) {
  if (!value) return 'Non disponibile';
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return 'Non disponibile';
  return new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
}

export function readmeExcerpt(readme, limit = 340) {
  const source = typeof readme === 'string' ? readme : readme?.text;
  if (!source) return '';
  const text = source
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s*/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+[.)]\s+/gm, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[*_~]/g, '')
    .replace(/\r/g, '')
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line && !/^https?:\/\//i.test(line))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return '';
  return text.length > limit ? `${text.slice(0, limit).replace(/\s+\S*$/, '')}…` : text;
}

export function repositoryKind(repository) {
  if (repository.fork) return 'fork';
  return repository.archived ? 'archived' : 'active';
}

export function kindLabel(repository) {
  if (repository.fork && repository.archived) return 'Fork · archiviato';
  if (repository.fork) return 'Fork';
  return repository.archived ? 'Archiviato' : 'Attivo';
}

export function kindLabelEn(repository) {
  if (repository.fork && repository.archived) return 'Fork · archived';
  if (repository.fork) return 'Fork';
  return repository.archived ? 'Archived' : 'Active';
}

export function repoDescription(repository, overrides = {}) {
  return overrides.descriptions?.[repository.name]
    || repository.description
    || readmeExcerpt(repository.readme)
    || (repository.archived ? 'Repository archiviato: consulta il README per i dettagli.' : 'Descrizione non presente nello snapshot pubblico.');
}

const LINK_ICONS = {
  github: '<path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.27 5.69.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"/>',
  linkedin: '<path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z"/>',
  x: '<path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.58-6.64 7.58H.48l8.6-9.83L0 1.15h7.59l5.24 6.93 6.07-6.93Zm-1.29 19.5h2.04L6.48 3.24H4.3l13.31 17.41Z"/>',
  greasyfork: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1 4h2v5h3v2h-3v5h-2v-5H8v-2h3V6Z"/>',
  web: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.93 6h-2.95a15.6 15.6 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8ZM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96ZM4.26 14a8.2 8.2 0 0 1 0-4h3.38a16.5 16.5 0 0 0 0 4H4.26Zm.81 2h2.95c.32 1.25.78 2.45 1.38 3.56A8 8 0 0 1 5.07 16Zm2.95-8H5.07a8 8 0 0 1 4.33-3.56A15.6 15.6 0 0 0 8.02 8ZM12 19.96A14.1 14.1 0 0 1 10.09 16h3.82A14.1 14.1 0 0 1 12 19.96ZM14.34 14H9.66a14.7 14.7 0 0 1 0-4h4.68a14.7 14.7 0 0 1 0 4Zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56ZM16.36 14a16.5 16.5 0 0 0 0-4h3.38a8.2 8.2 0 0 1 0 4h-3.38Z"/>',
};

// Link ai profili esterni (GitHub sempre per primo), con icona SVG e nome leggibile dagli screen reader.
export function renderProfileLinks(links = [], { className = 'social-links', withLabels = false, language } = {}) {
  const all = [{ id: 'github', label: 'GitHub', url: 'https://github.com/maxeo' }, ...links.filter((link) => link.id !== 'github')];
  const items = all.map((link) => {
    const url = safeExternalUrl(link.url);
    if (!url) return '';
    const icon = LINK_ICONS[link.id] ?? LINK_ICONS.web;
    const label = language === 'en' && link.id === 'web' ? 'Website' : escapeHtml(link.label);
    const labelEn = !language && link.id === 'web' ? 'Website' : null;
    const attrs = withLabels ? '' : ` aria-label="${label}" title="${label}"${labelEn ? enAttr('aria-label', labelEn) + enAttr('title', labelEn) : ''}`;
    return `<a class="social-link social-${escapeHtml(link.id)}" href="${escapeHtml(url)}" target="_blank" rel="me noopener noreferrer"${attrs}><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${icon}</svg>${withLabels ? `<span${labelEn ? en(labelEn) : ''}>${label}</span>` : ''}</a>`;
  }).join('');
  return `<div class="${escapeHtml(className)}">${items}</div>`;
}

export function externalLink(url, label, className = '') {
  const safeUrl = safeExternalUrl(url);
  if (!safeUrl) return '';
  return `<a${className ? ` class="${escapeHtml(className)}"` : ''} href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}
function inlineMarkdown(text) {
  let html = escapeHtml(text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .trim());
  html = html
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/(^|[\s(])_([^_\s][^_]*)_/g, '$1<em>$2</em>');
  return html;
}

// README → HTML leggibile: titoletti, paragrafi ed elenchi. Scarta badge, immagini, tabelle, codice e HTML,
// salta il titolo iniziale uguale al nome del repository e si ferma a fine blocco oltre `limit` caratteri.
export function readmeToHtml(readme, { limit = 1400, title = '' } = {}) {
  const source = typeof readme === 'string' ? readme : readme?.text;
  if (!source) return '';
  const lines = source.replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/```[\s\S]*?(```|$)/g, '\n').split('\n');
  const blocks = [];
  let paragraph = [];
  let list = null;
  const flushParagraph = () => {
    const text = inlineMarkdown(paragraph.join(' '));
    const plain = text.replace(/<[^>]+>/g, '').trim();
    // Scarta i selettori di lingua del tipo "English · Italiano".
    const isLanguageSwitch = plain.length < 60 && /[·|]/.test(plain) && /english|italiano|español|français|deutsch/i.test(plain);
    if (plain.length > 1 && !isLanguageSwitch) blocks.push({ type: 'p', html: text });
    paragraph = [];
  };
  const flushList = () => {
    if (list?.items.length) blocks.push(list);
    list = null;
  };
  const normalizedTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '');
  let table = null;
  const flushTable = () => {
    // Tabella → elenco: prima colonna in grassetto, le altre di seguito (la riga di intestazione è scartata).
    if (table?.rows.length) {
      const items = table.rows.map((cells) => {
        const [first, ...rest] = cells.map(inlineMarkdown).filter(Boolean);
        return first ? (rest.length ? `<strong>${first}</strong>: ${rest.join(' — ')}` : first) : '';
      }).filter(Boolean);
      if (items.length) blocks.push({ type: 'list', ordered: false, items });
    }
    table = null;
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (/^\|.*\|$/.test(line)) {
      flushParagraph(); flushList();
      const cells = line.slice(1, -1).split('|').map((cell) => cell.trim());
      if (cells.every((cell) => /^:?-{2,}:?$/.test(cell))) { if (table) table.rows = []; continue; }
      table ??= { rows: [] };
      table.rows.push(cells);
      continue;
    }
    flushTable();
    const isOnlyMarkup = /^(?:\s*(?:!\[[^\]]*\]\([^)]*\)|\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)|<[^>]+>)\s*)+$/.test(line);
    if (!line || /^([-*_])\1{2,}$/.test(line) || /^\|/.test(line) || /^[=-]{3,}$/.test(line) || isOnlyMarkup) {
      flushParagraph();
      if (!line || /^\|/.test(line)) flushList();
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    if (heading) {
      flushParagraph(); flushList();
      const text = inlineMarkdown(heading[1]).replace(/<[^>]+>/g, '');
      // Il primo titolo del README è il nome del progetto, già mostrato nella pagina.
      const isTitle = blocks.length === 0 || text.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(normalizedTitle);
      if (text && !isTitle) blocks.push({ type: 'h', html: text });
      continue;
    }
    const item = line.match(/^(?:[-*+]|(\d+)[.)])\s+(.*)$/);
    if (item) {
      flushParagraph();
      const ordered = Boolean(item[1]);
      if (!list || list.ordered !== ordered) { flushList(); list = { type: 'list', ordered, items: [] }; }
      const html = inlineMarkdown(item[2].replace(/^\[[ xX]\]\s*/, ''));
      if (html) list.items.push(html);
      continue;
    }
    flushList();
    paragraph.push(line.replace(/^>\s?/, ''));
  }
  flushParagraph(); flushList(); flushTable();

  // Le sezioni tecniche (installazione, uso, build, licenza…) non descrivono il progetto: ci si ferma lì.
  const stopAt = blocks.findIndex((block, index) => index > 0 && block.type === 'h' && /^(install|installa|setup|usage|uso|utilizzo|come si usa|build|compila|config|development|sviluppo|contribut|license|licenza|requisiti|requirements|getting started|quick ?start|faq|changelog)/i.test(block.html));
  if (stopAt > 0) blocks.length = stopAt;
  for (let index = blocks.length - 2; index >= 0; index -= 1) {
    if (blocks[index].type === 'h' && blocks[index + 1].type === 'h') blocks.splice(index, 1);
  }

  const output = [];
  let length = 0;
  for (const block of blocks) {
    if (length >= limit) break;
    if (block.type === 'h') {
      output.push(block);
      continue;
    }
    if (block.type === 'list') {
      const items = [];
      for (const html of block.items) {
        if (length >= limit) break;
        items.push(html);
        length += html.replace(/<[^>]+>/g, '').length;
      }
      output.push({ ...block, items });
    } else {
      output.push(block);
      length += block.html.replace(/<[^>]+>/g, '').length;
    }
  }
  while (output.length && output.at(-1).type === 'h') output.pop();
  return output.map((block) => {
    if (block.type === 'h') return `<h3>${block.html}</h3>`;
    if (block.type === 'list') return `<${block.ordered ? 'ol' : 'ul'}>${block.items.map((html) => `<li>${html}</li>`).join('')}</${block.ordered ? 'ol' : 'ul'}>`;
    return `<p>${block.html}</p>`;
  }).join('\n');
}
