import { createServer } from 'node:http';
import { readFile, writeFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const require = createRequire(import.meta.url);
const root = resolve(process.env.AXE_ROOT || resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const reportPath = resolve(process.env.AXE_REPORT || 'axe-report.json');
const remoteSite = process.env.SITE_URL ? process.env.SITE_URL.replace(/\/+$/, '') : '';
const localPort = Number(process.env.AXE_PORT || 4178);
const channel = process.env.PLAYWRIGHT_CHANNEL || undefined;

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

async function startLocalServer() {
  const server = createServer(async (req, res) => {
    try {
      let pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';
      const file = resolve(join(root, pathname));
      if (file !== root && !file.startsWith(root + sep)) {
        res.writeHead(403);
        res.end('forbidden');
        return;
      }
      const info = await stat(file);
      if (!info.isFile()) throw new Error('not a file');
      const data = await readFile(file);
      res.writeHead(200, {
        'content-type': mime[extname(file).toLowerCase()] || 'application/octet-stream',
        'cache-control': 'no-store',
      });
      res.end(data);
    } catch {
      try {
        const data = await readFile(join(root, '404.html'));
        res.writeHead(404, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
        res.end(data);
      } catch {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
        res.end('not found');
      }
    }
  });
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(localPort, '127.0.0.1', resolveListen);
  });
  return { server, base: `http://127.0.0.1:${localPort}` };
}

const pages = [
  { key: 'home-zh-about', path: '/' },
  { key: 'home-zh-portfolio', path: '/#portfolio' },
  { key: 'home-zh-contact', path: '/#contact' },
  { key: 'home-en', path: '/en/' },
  { key: '404', path: '/404.html' },
  { key: 'projects-index-zh', path: '/projects/' },
  { key: 'projects-index-en', path: '/en/projects/' },
  { key: 'project-tss-zh', path: '/projects/tss/' },
  { key: 'project-bead-zh', path: '/projects/bead-gallery/' },
  { key: 'project-faker-en', path: '/en/projects/fakerclaw-clone/' },
  { key: 'blog-zh', path: '/notes/' },
  { key: 'blog-en', path: '/notes/en/' },
  { key: 'article-zh', path: '/notes/posts/agent-king/' },
  { key: 'article-en', path: '/notes/en/posts/agent-king/' },
  { key: 'search-zh', path: '/notes/search/' },
  { key: 'search-en', path: '/notes/en/search/' },
  { key: 'search-results-zh', path: '/notes/search/?q=OpenWrt', waitMs: 1600 },
  { key: 'archives-zh', path: '/notes/archives/' },
  { key: 'archives-en', path: '/notes/en/archives/' },
  { key: 'tags-zh', path: '/notes/tags/' },
  { key: 'tags-en', path: '/notes/en/tags/' },
  { key: 'tag-zh', path: '/notes/tags/ai/' },
  { key: 'tag-en', path: '/notes/en/tags/ai/' },
  { key: 'offline', path: '/offline.html' },
];
const themes = ['light', 'dark'];
const widths = [
  { width: 390, height: 844, isMobile: true },
  { width: 1440, height: 900, isMobile: false },
];
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

let serverHandle = null;
let base = remoteSite;
if (!base) {
  serverHandle = await startLocalServer();
  base = serverHandle.base;
}

const axeSource = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');
const startedAt = new Date().toISOString();
const results = [];
const failures = [];
let browser;
try {
  browser = await chromium.launch({ headless: true, ...(channel ? { channel } : {}) });
  for (const theme of themes) {
    for (const viewport of widths) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        isMobile: viewport.isMobile,
        hasTouch: viewport.isMobile,
        deviceScaleFactor: 1,
        serviceWorkers: 'block',
      });
      await context.addInitScript((t) => {
        try { localStorage.setItem('mmmmh2o-theme', t); } catch (e) {}
      }, theme);
      const page = await context.newPage();
      for (const item of pages) {
        const targetUrl = new URL(base + item.path);
        targetUrl.searchParams.set('axe', item.key);
        const url = targetUrl.href;
        const errors = [];
        const onPageError = (error) => errors.push(String(error));
        page.on('pageerror', onPageError);
        let status = 0;
        try {
          const response = await page.goto(url, { waitUntil: 'load', timeout: 30000 });
          status = response ? response.status() : 0;
          await page.waitForTimeout(item.waitMs || 350);
          const appliedTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
          await page.addScriptTag({ content: axeSource });
          const axeResult = await page.evaluate(async (runTags) => {
            const result = await window.axe.run(document, {
              runOnly: { type: 'tag', values: runTags },
              resultTypes: ['violations'],
            });
            return {
              violations: result.violations.map((v) => ({
                id: v.id,
                impact: v.impact,
                help: v.help,
                helpUrl: v.helpUrl,
                tags: v.tags,
                nodes: v.nodes.map((n) => ({ target: n.target, html: n.html, failureSummary: n.failureSummary })),
              })),
            };
          }, tags);
          const entry = {
            page: item.key,
            path: item.path,
            theme,
            width: viewport.width,
            status,
            appliedTheme,
            violations: axeResult.violations,
            errors,
          };
          results.push(entry);
          if (axeResult.violations.length) {
            for (const v of axeResult.violations) {
              failures.push({ page: item.key, theme, width: viewport.width, id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length });
            }
          }
          console.log(`${item.key} [${theme} ${viewport.width}px] status=${status} violations=${axeResult.violations.length}${axeResult.violations.length ? ' :: ' + axeResult.violations.map((v) => `${v.id}(${v.nodes.length})`).join(', ') : ''}`);
        } catch (error) {
          const entry = { page: item.key, path: item.path, theme, width: viewport.width, status, violations: [], errors: [...errors, String(error)] };
          results.push(entry);
          failures.push({ page: item.key, theme, width: viewport.width, id: 'audit-error', impact: 'critical', help: String(error), nodes: 0 });
          console.log(`${item.key} [${theme} ${viewport.width}px] ERROR ${String(error)}`);
        } finally {
          page.off('pageerror', onPageError);
        }
      }
      await context.close();
    }
  }
} finally {
  if (browser) await browser.close();
  if (serverHandle) await new Promise((r) => serverHandle.server.close(r));
}

const summary = {
  site: base,
  startedAt,
  finishedAt: new Date().toISOString(),
  pages: pages.length,
  themes,
  widths: widths.map((w) => w.width),
  scans: results.length,
  tags,
  violationCount: failures.length,
  failures,
  results,
};
await writeFile(reportPath, JSON.stringify(summary, null, 2));
const topRules = new Map();
for (const f of failures) topRules.set(f.id, (topRules.get(f.id) || 0) + 1);
console.log(`axe-core audit: ${results.length} scans, ${failures.length} violations${failures.length ? ' :: ' + [...topRules.entries()].map(([id, n]) => `${id}(${n})`).join(', ') : ''}`);
console.log(`Report: ${reportPath}`);
if (process.env.GITHUB_STEP_SUMMARY) {
  const lines = [
    '# axe-core Accessibility Audit',
    '',
    `- Scans: ${results.length} (${pages.length} pages × ${themes.length} themes × ${widths.length} widths)`,
    `- Violations: ${failures.length}`,
    '',
  ];
  if (failures.length) {
    lines.push('| Page | Theme | Width | Rule | Impact | Nodes | Help |', '| --- | --- | --- | --- | --- | --- | --- |');
    for (const f of failures.slice(0, 100)) lines.push(`| ${f.page} | ${f.theme} | ${f.width} | ${f.id} | ${f.impact} | ${f.nodes} | ${String(f.help).replace(/\|/g, '\\|')} |`);
  } else {
    lines.push('No axe-core violations found.');
  }
  try {
    const existing = await readFile(process.env.GITHUB_STEP_SUMMARY, 'utf8').catch(() => '');
    await writeFile(process.env.GITHUB_STEP_SUMMARY, existing + lines.join('\n') + '\n');
  } catch (e) {}
}
if (failures.length) process.exitCode = 1;
