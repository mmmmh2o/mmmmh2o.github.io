import { writeFile } from 'node:fs/promises';

const argValue = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};

const ORIGIN = (argValue('--site', process.env.SITE_URL || 'https://mmmmh2o.github.io')).replace(/\/+$/, '');
const REPORT_PATH = argValue('--report', process.env.LINK_AUDIT_REPORT || 'link-audit-report.json');
const INTERNAL_ONLY = process.argv.includes('--internal-only');
const SEEDS = [
  `${ORIGIN}/`,
  `${ORIGIN}/en/`,
  `${ORIGIN}/notes/`,
  `${ORIGIN}/notes/en/`,
  `${ORIGIN}/sitemap.xml`,
  `${ORIGIN}/robots.txt`,
  `${ORIGIN}/notes/sitemap.xml`,
];
const UA = 'Mozilla/5.0 (compatible; mmmmh2o-link-audit/1.0)';

const results = new Map();
const pages = new Map();
const edges = [];
const anchors = [];
const queue = [];
const queued = new Set();
const sitemaps = new Set();

function normalizeUrl(raw, base) {
  try {
    const u = new URL(raw.trim(), base);
    u.hash = '';
    return u.href;
  } catch {
    return null;
  }
}

function extractUrls(html) {
  const urls = [];
  const re = /\b(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  let m;
  while ((m = re.exec(html))) {
    let v = (m[1] ?? m[2] ?? m[3] ?? '').trim();
    if (!v) continue;
    v = v.replace(/&amp;/g, '&');
    if (/^(?:#|mailto:|tel:|javascript:|data:)/i.test(v)) continue;
    urls.push(v);
  }
  return urls;
}

function enqueue(url, source) {
  if (!url) return;
  if (!queued.has(url)) {
    queued.add(url);
    queue.push(url);
  }
  edges.push({ source, target: url });
}

async function fetchOnce(url) {
  const isInternal = url.startsWith(ORIGIN + '/') || url === ORIGIN;
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,application/xml,text/css,application/javascript,*/*' },
      signal: AbortSignal.timeout(25000),
    });
    const ct = res.headers.get('content-type') || '';
    const text = await res.text();
    return { url, status: res.status, finalUrl: res.url, contentType: ct, internal: isInternal, text };
  } catch (err) {
    return { url, status: 0, error: String(err?.message || err), internal: isInternal };
  }
}

async function fetchUrl(url) {
  if (results.has(url)) return results.get(url);
  let out;
  for (let attempt = 0; attempt < 3; attempt++) {
    out = await fetchOnce(url);
    if (out.status !== 0 && out.status < 500 && out.status !== 429) break;
    if (attempt < 2) await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }
  results.set(url, out);
  return out;
}

function parseHashTargets(html) {
  const ids = new Set();
  for (const m of html.matchAll(/\bid\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi)) {
    ids.add((m[1] ?? m[2] ?? m[3] ?? '').trim());
  }
  for (const m of html.matchAll(/\bdata-page\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi)) {
    ids.add((m[1] ?? m[2] ?? m[3] ?? '').trim());
  }
  return ids;
}

const hashRefs = [];
for (const s of SEEDS) enqueue(s, 'seed');

async function run() {
  let active = 0;
  const next = async () => {
    while (true) {
      const url = queue.shift();
      if (!url) {
        if (active === 0) return;
        await new Promise((r) => setTimeout(r, 100));
        continue;
      }
      active++;
      try {
        const isInternal = url.startsWith(ORIGIN + '/') || url === ORIGIN;
        const r = await fetchUrl(url);
        if (isInternal && r.status === 200 && (r.contentType || '').includes('text/html')) {
          pages.set(url, r);
          const html = r.text;
          const ids = parseHashTargets(html);
          for (const m of html.matchAll(/\b(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
            const raw = (m[1] ?? m[2] ?? m[3] ?? '').trim();
            if (!raw.startsWith('#')) continue;
            const hash = decodeURIComponent(raw.slice(1));
            if (hash && !ids.has(hash)) anchors.push({ page: url, anchor: raw, reason: 'missing id/data-page' });
          }
          for (const raw of extractUrls(html)) {
            const abs = normalizeUrl(raw, r.finalUrl || url);
            if (!abs) continue;
            const parsed = new URL(abs);
            if (parsed.origin === ORIGIN) {
              if (raw.includes('#')) {
                const hash = decodeURIComponent(new URL(raw, r.finalUrl || url).hash.slice(1));
                if (hash) hashRefs.push({ source: url, target: abs, hash });
              }
              enqueue(abs, url);
            } else if (!INTERNAL_ONLY && (parsed.protocol === 'http:' || parsed.protocol === 'https:')) {
              enqueue(abs, url);
            }
          }
        }
      } finally {
        active--;
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, () => next()));
}

await run();

for (const ref of hashRefs) {
  if (ref.hash === 'top') continue;
  const page = pages.get(ref.target);
  if (!page) continue;
  const ids = parseHashTargets(page.text);
  if (!ids.has(ref.hash)) {
    anchors.push({ page: ref.source, anchor: `${ref.target}#${ref.hash}`, reason: 'hash target not found in target page' });
  }
}

const visitedSitemaps = new Set();
async function collectSitemap(smUrl, depth = 0) {
  if (depth > 3 || visitedSitemaps.has(smUrl)) return;
  visitedSitemaps.add(smUrl);
  const sm = await fetchUrl(smUrl);
  if (sm.status !== 200) return;
  const isIndex = /<sitemapindex[\s>]/i.test(sm.text);
  for (const m of sm.text.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const u = m[1].trim();
    sitemaps.add(u);
    if (isIndex) await collectSitemap(u, depth + 1);
    else if (!results.has(u)) await fetchUrl(u);
  }
}
for (const smUrl of [`${ORIGIN}/sitemap.xml`, `${ORIGIN}/notes/sitemap.xml`]) await collectSitemap(smUrl);

const all = [...results.values()];
const isBroken = (r) => r.status < 200 || r.status >= 400;
const broken = all.filter(isBroken).map((r) => ({
  url: r.url,
  status: r.status,
  error: r.error,
  internal: r.internal,
  contentType: r.contentType,
}));
const external = all.filter((r) => !r.internal).map((r) => ({ url: r.url, status: r.status, finalUrl: r.finalUrl, error: r.error }));
const internalPages = [...pages.keys()].sort();
const internalAssets = all.filter((r) => r.internal && !pages.has(r.url)).map((r) => ({ url: r.url, status: r.status, contentType: r.contentType }));
const sitemapBroken = [...sitemaps].filter((u) => {
  const r = results.get(u);
  return !r || isBroken(r);
});

const report = {
  summary: {
    site: ORIGIN,
    pagesCrawled: pages.size,
    urlsChecked: all.length,
    internal: all.filter((r) => r.internal).length,
    external: external.length,
    broken: broken.length,
    missingAnchors: anchors.length,
    sitemapUrls: sitemaps.size,
    sitemapBroken: sitemapBroken.length,
  },
  broken,
  anchors,
  external,
  sitemapBroken,
  internalPages,
  internalAssets,
};

await writeFile(REPORT_PATH, JSON.stringify(report, null, 2));

const failed = broken.length > 0 || anchors.length > 0 || sitemapBroken.length > 0;
console.log(JSON.stringify(report.summary, null, 2));
if (broken.length) console.log('broken:', JSON.stringify(broken, null, 2));
if (anchors.length) console.log('anchors:', JSON.stringify(anchors, null, 2));
if (sitemapBroken.length) console.log('sitemapBroken:', JSON.stringify(sitemapBroken, null, 2));
if (external.length) console.log('external:', JSON.stringify(external, null, 2));

if (process.env.GITHUB_STEP_SUMMARY) {
  const lines = [
    '## Link audit',
    '',
    `- Site: ${ORIGIN}`,
    `- Pages crawled: ${report.summary.pagesCrawled}`,
    `- URLs checked: ${report.summary.urlsChecked} (internal ${report.summary.internal}, external ${report.summary.external})`,
    `- Broken links / 404: **${broken.length}**`,
    `- Missing anchors: **${anchors.length}**`,
    `- Sitemap URLs: ${report.summary.sitemapUrls}, broken: **${sitemapBroken.length}**`,
    `- Result: **${failed ? 'FAILED' : 'PASSED'}**`,
    '',
  ];
  if (broken.length) {
    lines.push('### Broken links', '');
    for (const item of broken.slice(0, 30)) lines.push(`- \`${item.status || 'ERR'}\` ${item.url}${item.error ? ` (${item.error})` : ''}`);
    if (broken.length > 30) lines.push(`- … and ${broken.length - 30} more (see link-audit-report artifact)`);
    lines.push('');
  }
  if (anchors.length) {
    lines.push('### Missing anchors', '');
    for (const item of anchors.slice(0, 20)) lines.push(`- ${item.page} → ${item.anchor} (${item.reason})`);
    if (anchors.length > 20) lines.push(`- … and ${anchors.length - 20} more`);
    lines.push('');
  }
  if (sitemapBroken.length) {
    lines.push('### Broken sitemap URLs', '');
    for (const u of sitemapBroken.slice(0, 20)) lines.push(`- ${u}`);
    lines.push('');
  }
  await writeFile(process.env.GITHUB_STEP_SUMMARY, lines.join('\n'), { flag: 'a' });
}

if (failed) process.exitCode = 1;
