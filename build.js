// Build the docs site: walk the repo, render every .md to .html with a clean
// theme, and copy the raw .md alongside so LLM crawlers can still fetch the
// canonical markdown. Output goes to _build/.

import { readFile, writeFile, mkdir, readdir, copyFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, relative, dirname, extname, basename } from 'node:path';
import { marked } from 'marked';
import { isSample, urlPathFor } from './scripts/markdown-paths.mjs';

const SRC = '.';
const OUT = '_build';

const BASE_URL = 'https://docs.aichatarchive.app';
const SITE_NAME = 'AI Chat Archive Documentation';

// Note on Web Analytics: this site is served through Cloudflare, and the
// `aichatarchive.app` zone has CF Web Analytics auto-inject enabled at the
// edge. The beacon is added to HTML responses by Cloudflare, not by this
// build, so there is intentionally no analytics injection in `wrap()`.
// If we ever switch off auto-inject (e.g. to use Plausible/Umami), inject
// the snippet inside `wrap()` next to <link rel="canonical">.

const SKIP_DIRS = new Set([
  '.git', 'node_modules', '_build', '.wrangler', 'scripts',
]);

const SKIP_FILES = new Set([
  // Tooling / repo metadata that shouldn't be served
  'package.json', 'package-lock.json', 'build.js', 'bun.lock',
  'wrangler.jsonc', 'wrangler.toml',
  '_config.yml', '.gitignore', '.assetsignore',
  // GitHub-only files (not for the published site)
  'CONTRIBUTING.md', 'DEPLOY.md', 'LICENSE', 'CNAME',
  // index.md is rendered specially as the homepage
  'index.md',
]);

// Paths (not just basenames) to skip. The repo-root README.md exists for
// GitHub's repo overview but is redundant with index.md on the deployed site.
// Nested README.md files (e.g. integrations/obsidian/README.md) are kept and
// become their containing directory's index page.
const SKIP_PATHS = new Set([
  'README.md', 'llms-full.txt',
]);

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      yield* walk(path);
    } else if (!SKIP_FILES.has(entry.name) && !SKIP_PATHS.has(relative(SRC, path))) {
      yield path;
    }
  }
}

const DEFAULT_DESCRIPTION = 'Export Claude and ChatGPT chats to PDF, Markdown, HTML, JSON or TXT, and whole projects to ZIP. Single chats are free; full-history and project ZIP export are Pro.';
const FAQ_DESCRIPTION = 'Find answers about exporting Claude and ChatGPT chats, Projects, Cowork tasks, artifacts, privacy, and choosing PDF, HTML or Markdown.';

// Stable fragment IDs for documentation links (including duplicate headings).
const headingIds = new Map();
marked.use({ renderer: { heading(text, level, raw) {
  const slug = raw.toLowerCase().replace(/<[^>]*>/g, '').replace(/[^\p{L}\p{N}_\s-]/gu, '').trim().replace(/\s+/g, '-');
  const count = headingIds.get(slug) || 0;
  headingIds.set(slug, count + 1);
  return `<h${level} id="${escapeHtml(slug + (count ? `-${count}` : ''))}">${text}</h${level}>\n`;
} } });

const wrap = (title, body, currentPath, schema, srcPath, description, seoTitle) => {
  // A front-matter `title:` is the full <title> for search results; the H1
  // (and schema name) still comes from the page's first heading.
  const pageTitle = seoTitle || (currentPath === '/'
    ? 'Claude & ChatGPT Chat and Project Export — AI Chat Archive Docs'
    : `${title} — AI Chat Archive Docs`);
  // Build a "..back to home" crumb only when not at root
  const homeLabel = 'AI Chat Archive Docs';
  const crumb = currentPath === '/' ? '' :
    `<nav class="crumbs"><a href="/">← ${homeLabel}</a></nav>`;

  // schema.org JSON-LD block — helps search engines and AI crawlers parse the
  // page (FAQ markup for /faq/*, article markup for docs). Google stopped
  // showing FAQ rich results in May 2026 but still reads the markup.
  const schemas = schema ? [schema] : [];
  // Mirror the visible home link and page heading. Samples are noindex.
  if (crumb && !isSample(srcPath)) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: homeLabel, item: BASE_URL + '/' },
        { '@type': 'ListItem', position: 2, name: title, item: BASE_URL + currentPath },
      ],
    });
  }
  const schemaBlock = schemas.map(node =>
    `<script type="application/ld+json">${JSON.stringify(node).replace(/</g, '\\u003c')}</script>`
  ).join('\n  ');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(description || (currentPath === '/faq/' ? FAQ_DESCRIPTION : DEFAULT_DESCRIPTION))}">
  ${isSample(srcPath) ? '<meta name="robots" content="noindex,follow">' : ''}
  <link rel="canonical" href="${BASE_URL}${currentPath}">
  ${schemaBlock}
  <style>
    :root {
      --brand: #c96442;
      --brand-hover: #b85636;
      --bg: #faf6f0;
      --bg-soft: #f5f1eb;
      --text: #1f1a17;
      --muted: #6a5a4c;
      --border: #ecdfcd;
    }
    * { box-sizing: border-box; }
    body {
      font: 16px/1.65 -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", system-ui, sans-serif;
      color: var(--text);
      background: var(--bg);
      max-width: 760px;
      margin: 0 auto;
      padding: 32px 20px 80px;
    }
    nav.crumbs {
      font-size: 14px;
      color: var(--muted);
      margin-bottom: 24px;
    }
    nav.crumbs a {
      color: var(--brand);
      text-decoration: none;
    }
    nav.crumbs a:hover { text-decoration: underline; }
    h1 { font-size: 32px; line-height: 1.2; margin: 12px 0 24px; letter-spacing: -0.01em; }
    h2 { font-size: 22px; line-height: 1.25; margin: 36px 0 12px; padding-top: 8px; }
    h3 { font-size: 18px; line-height: 1.3; margin: 28px 0 8px; }
    p, ul, ol, table, pre, blockquote { margin: 0 0 16px; }
    a { color: var(--brand); }
    a:hover { color: var(--brand-hover); }
    ul, ol { padding-left: 28px; }
    li { margin: 4px 0; }
    code {
      background: var(--bg-soft);
      border: 1px solid var(--border);
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 0.9em;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    pre {
      background: var(--bg-soft);
      border: 1px solid var(--border);
      padding: 14px 16px;
      border-radius: 8px;
      overflow-x: auto;
      font-size: 14px;
    }
    pre code { background: none; border: none; padding: 0; font-size: inherit; }
    table {
      border-collapse: collapse;
      width: 100%;
      font-size: 14px;
    }
    th, td {
      border: 1px solid var(--border);
      padding: 8px 12px;
      text-align: left;
      vertical-align: top;
    }
    th { background: var(--bg-soft); font-weight: 600; }
    blockquote {
      border-left: 3px solid var(--brand);
      margin: 0 0 16px;
      padding: 4px 0 4px 16px;
      color: var(--muted);
      font-style: normal;
    }
    hr { border: none; border-top: 1px solid var(--border); margin: 32px 0; }
    img { max-width: 100%; height: auto; }
    footer {
      margin-top: 80px;
      padding-top: 20px;
      border-top: 1px solid var(--border);
      color: var(--muted);
      font-size: 13px;
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }
    footer a { color: var(--brand); text-decoration: none; }
    footer a:hover { text-decoration: underline; }
    footer .raw {
      margin-left: auto;
      color: var(--muted);
    }
  </style>
</head>
<body>
  ${crumb}
  ${body}
  <footer>
    <a href="https://aichatarchive.app">aichatarchive.app</a>
    <span>·</span>
    <a href="https://github.com/windameister/ai-chat-archive-docs">GitHub</a>
    <span>·</span>
    <span>Licensed CC BY 4.0</span>
    <span class="raw"><a href="/${srcPath}">view as raw markdown</a></span>
  </footer>
</body>
</html>`;
};

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])
  );
}

// Rewrite relative cross-doc links to absolute clean URLs.
//
// Why absolute (and not just .md → /): a source file like
// `faq/does-it-send-data-anywhere.md` becomes the URL `/faq/does-it-send-
// data-anywhere/` post-build — a directory, not a file. A sibling-relative
// link `(how-does-it-handle-artifacts.md)` written in that source then gets
// rewritten to `(how-does-it-handle-artifacts/)`. Browser then resolves it
// from the directory base as `/faq/does-it-send-data-anywhere/how-does-it-
// handle-artifacts/` — a 404. Google hit exactly this bug; see
// aichatarchive-site GSC report 2026-05-04.
//
// Resolving every relative link against the source file's directory and
// emitting an absolute URL fixes it once and lets writers keep using natural
// relative paths (which also stay correct on GitHub's source view).
//
// Two cases handled:
//  - `.md` link → resolve, then map through urlPathFor() so `README.md`
//    correctly becomes the parent dir URL rather than `…/README/`.
//  - non-`.md` relative link (`../integrations/obsidian/`, `./examples/`) →
//    resolve and emit absolute. Defense against the same dir-vs-file
//    resolution edge case for non-`.md` references and against crawlers
//    that don't faithfully resolve `..`.
function rewriteLinks(md, fromPath) {
  const fromDir = dirname(fromPath);
  return md.replace(/\]\(([^)\s#]+?)(\#[^)]*)?\)/g, (m, url, frag = '') => {
    if (/^https?:|^mailto:|^#|^\//.test(url)) return m;
    const resolved = join(fromDir, url).replace(/\\/g, '/');
    if (url.endsWith('.md')) {
      return `](${urlPathFor(resolved)}${frag})`;
    }
    if (/^\.\.?\//.test(url)) {
      // Strip a leading "./" if any, ensure trailing slash for directory URLs.
      const cleaned = resolved.replace(/^\.\//, '');
      const withSlash = cleaned.endsWith('/') ? cleaned : `${cleaned}/`;
      return `](/${withSlash}${frag})`;
    }
    return m;
  });
}

// Extract a "short answer" — the first paragraph after the H1 — from an FAQ
// markdown file, with markdown formatting flattened to plain prose. Used as
// the `acceptedAnswer.text` in the FAQPage JSON-LD.
function extractShortAnswer(md) {
  const lines = md.split('\n');
  let foundH1 = false;
  const para = [];
  for (const line of lines) {
    if (!foundH1) {
      if (/^#\s+/.test(line)) foundH1 = true;
      continue;
    }
    if (line.trim() === '' && para.length === 0) continue;
    if (line.trim() === '') {
      // A lone lead-in label ("**Quick answer:**") introduces the real
      // answer in the next block (usually a bullet list) — read through it.
      if (para.length === 1 && /:\**$/.test(para[0].trim())) continue;
      break;
    }
    para.push(line.replace(/^\s*[-*+]\s+/, ''));
  }
  return para.join(' ')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// Build the schema.org JSON-LD object for a given page. Returns null for
// pages we don't want to mark up (e.g. examples). Conventions:
//   /                  -> WebSite + publisher Organization
//   /faq/*             -> FAQPage with one Question + acceptedAnswer
//   /docs/* or /spec/* -> TechArticle
//
// Not QAPage for /faq/*: Google reserves QAPage for pages where users can
// submit their own answers (forums), and explicitly lists site-written FAQs
// and how-to guides as invalid uses — Search Console flags them in the Q&A
// report (missing author/datePublished/upvoteCount).
function buildSchema(srcPath, title, md, urlPath) {
  const fullUrl = BASE_URL + urlPath;
  const publisher = {
    "@type": "Organization",
    name: "AI Chat Archive",
    url: "https://aichatarchive.app",
  };

  if (urlPath === '/') {
    return {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: BASE_URL,
      publisher,
    };
  }

  if (urlPath.startsWith('/faq/') && urlPath !== '/faq/') {
    const answer = extractShortAnswer(md);
    return {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      url: fullUrl,
      mainEntity: [{
        "@type": "Question",
        name: title,
        acceptedAnswer: {
          "@type": "Answer",
          text: answer,
        },
      }],
    };
  }

  if (urlPath.startsWith('/docs/') || urlPath.startsWith('/spec/')) {
    return {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: title,
      url: fullUrl,
      publisher,
    };
  }

  // Other paths (examples/, integrations/) — no schema for now.
  return null;
}

// Strip Jekyll-style YAML front matter (`---\n...\n---\n`) from the head of
// a markdown file. Future-proofs the build against any source file that
// carries SEO/meta metadata at the top.
function stripFrontMatter(md) {
  if (!md.startsWith('---\n')) return md;
  const end = md.indexOf('\n---\n', 4);
  if (end === -1) return md;
  return md.slice(end + 5).replace(/^\n+/, '');
}

// Read the per-page `description:` from front matter (one line, plain or
// JSON-quoted). Every published page sets its own so search snippets match
// what people search for that page; DEFAULT_DESCRIPTION is only a fallback.
function frontMatterField(md, key) {
  if (!md.startsWith('---\n')) return '';
  const end = md.indexOf('\n---\n', 4);
  if (end === -1) return '';
  const prefix = new RegExp(`^${key}:\\s*`);
  const line = md.slice(4, end).split('\n').find(l => prefix.test(l));
  if (!line) return '';
  const value = line.replace(prefix, '').trim();
  return value.startsWith('"') ? JSON.parse(value) : value;
}
const frontMatterDescription = md => frontMatterField(md, 'description');
// Optional `title:` overrides the generated <title> (keep it ≤ 65 characters).
const frontMatterTitle = md => frontMatterField(md, 'title');

async function buildOne(srcPath) {
  const fileRaw = await readFile(srcPath, 'utf8');
  const raw = stripFrontMatter(fileRaw);
  const description = frontMatterDescription(fileRaw);
  const seoTitle = frontMatterTitle(fileRaw);
  const isIndex = srcPath === 'index.md';
  const title = (raw.match(/^#\s+(.+)$/m) || [])[1] || basename(srcPath, '.md');
  const adjusted = rewriteLinks(raw, srcPath);
  headingIds.clear();
  const bodyHtml = marked.parse(adjusted, { gfm: true, breaks: false });
  const urlPath = urlPathFor(srcPath);
  const schema = buildSchema(srcPath, title, raw, urlPath);
  const html = wrap(title, bodyHtml, urlPath, schema, srcPath, description, seoTitle);

  // Write raw markdown alongside HTML so LLMs can still fetch canonical .md
  const rawOut = join(OUT, srcPath);
  await mkdir(dirname(rawOut), { recursive: true });
  await writeFile(rawOut, raw);

  // Write HTML at the clean URL.
  //   index.md             -> _build/index.html
  //   foo/README.md        -> _build/foo/index.html  (directory index)
  //   foo/bar.md           -> _build/foo/bar/index.html
  if (isIndex) {
    await writeFile(join(OUT, 'index.html'), html);
  } else if (basename(srcPath) === 'README.md') {
    const targetDir = join(OUT, dirname(srcPath));
    await mkdir(targetDir, { recursive: true });
    await writeFile(join(targetDir, 'index.html'), html);
  } else {
    const dir = join(OUT, srcPath.replace(/\.md$/, ''));
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'index.html'), html);
  }
}

// Write a sitemap.xml listing every URL the site exposes. Helps Google
// Search Console + Bing Webmaster Tools index everything quickly.
async function writeSitemap(srcPaths) {
  // Omit optional lastmod until we have reliable per-page modification dates.
  const urls = srcPaths
    .filter(p => p.endsWith('.md') && !isSample(p))
    .map(p => urlPathFor(p))
    .filter((p, i, arr) => arr.indexOf(p) === i)  // dedupe
    .sort();

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(u => `  <url><loc>${BASE_URL}${u}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');

  await writeFile(join(OUT, 'sitemap.xml'), xml);
}

async function writeHeaders(srcPaths) {
  if (srcPaths.length > 100) {
    throw new Error(`_headers needs ${srcPaths.length} rules; Cloudflare allows at most 100`);
  }
  const lines = ['# Keep raw Markdown public for crawlers and out of search results.'];
  for (const path of [...srcPaths].sort()) {
    lines.push('/' + path);
    if (!isSample(path)) {
      lines.push(`  Link: <${BASE_URL}${urlPathFor(path)}>; rel="canonical"`);
    }
    lines.push('  X-Robots-Tag: noindex, follow');
  }
  await writeFile(join(OUT, '_headers'), lines.join('\n') + '\n');
}

// Expand legacy wildcard rules to known pages so every target is a final
// canonical page, including requests without a slash or with index.html.
async function writeRedirects(srcPaths) {
  const pages = srcPaths.map(urlPathFor).sort();
  const handWritten = await readFile('_redirects', 'utf8');
  const rules = [];
  for (const line of handWritten.split('\n')) {
    const fields = line.trim().split(/\s+/);
    if (line.trim().startsWith('#') || fields.length < 3) { rules.push(line); continue; }
    const [from, to, status] = fields;
    if (!from.endsWith('*')) { rules.push(line); continue; }
    const prefix = to.replace(':splat', '');
    for (const page of pages.filter(p => p.startsWith(prefix))) {
      const alias = from.slice(0, -1) + page.slice(prefix.length);
      for (const variant of [alias, alias.slice(0, -1), alias + 'index.html']) {
        rules.push(`${variant}  ${page}  ${status}`);
      }
    }
  }
  rules.push('', '# Generated canonical URL redirects (all built pages).');
  for (const page of pages) {
    if (page !== '/') rules.push(`${page.slice(0, -1)}  ${page}  301`);
    rules.push(`${page}index.html  ${page}  301`);
  }
  await writeFile(join(OUT, '_redirects'), rules.join('\n') + '\n');
}

async function copyAsIs(srcPath) {
  const dst = join(OUT, srcPath);
  await mkdir(dirname(dst), { recursive: true });
  await copyFile(srcPath, dst);
}

async function build() {
  if (existsSync('_headers')) throw new Error('Root _headers conflicts with the generated _build/_headers');
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });

  const builtPaths = [];

  // Render every .md (except SKIP_FILES) to HTML + keep raw .md
  for await (const path of walk(SRC)) {
    const rel = relative(SRC, path);
    if (extname(rel) === '.md') {
      await buildOne(rel);
      builtPaths.push(rel);
    } else {
      await copyAsIs(rel);
    }
  }

  // index.md is special: served at root
  if (existsSync('index.md')) {
    await buildOne('index.md');
    builtPaths.push('index.md');
  }

  await writeSitemap(builtPaths);
  await writeRedirects(builtPaths);
  await writeHeaders(builtPaths);
  // Resolve links in each document's source context before concatenation.
  const fullDocs = await Promise.all(builtPaths.sort().map(async path =>
    `==============================================================\nFILE: ${path}\n==============================================================\n\n${rewriteLinks(stripFrontMatter(await readFile(path, 'utf8')), path)}`));
  await writeFile(join(OUT, 'llms-full.txt'), '# AI Chat Archive — Full documentation\n\nPublished documentation with links resolved to site URLs.\n\n' + fullDocs.join('\n\n'));

  console.log(`✓ Built site to ${OUT}/ (${builtPaths.length} pages)`);
}

build().catch(err => {
  console.error(err);
  process.exit(1);
});
