import { readFile, writeFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const siteDir = resolve(arg('--site', '.'));
const contentDir = resolve(arg('--content', 'blog/content'));
const limit = Number(arg('--limit', '3'));

function parseFrontMatter(md) {
  const match = md.match(/^\+\+\+\r?\n([\s\S]*?)\r?\n\+\+\+/);
  if (!match) return {};
  const fm = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+)\s*=\s*(.+)$/);
    if (!kv) continue;
    let value = kv[2].trim();
    if (value.startsWith('"') && value.endsWith('"')) {
      try {
        value = JSON.parse(value);
      } catch {
        value = value.slice(1, -1);
      }
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    }
    fm[kv[1]] = value;
  }
  return fm;
}

async function loadPosts(lang) {
  const dir = join(contentDir, lang, 'posts');
  const files = (await readdir(dir)).filter((f) => f.endsWith('.md'));
  const posts = [];
  for (const file of files) {
    const md = await readFile(join(dir, file), 'utf8');
    const fm = parseFrontMatter(md);
    if (String(fm.draft) === 'true') continue;
    posts.push({
      slug: file.replace(/\.md$/, ''),
      title: fm.title || '',
      summary: fm.summary || '',
      date: fm.date || '',
    });
  }
  return posts;
}

const zhPosts = await loadPosts('zh');
const enBySlug = new Map((await loadPosts('en')).map((p) => [p.slug, p]));
const items = zhPosts
  .filter((p) => enBySlug.has(p.slug))
  .sort((a, b) => (Date.parse(b.date) - Date.parse(a.date)) || a.slug.localeCompare(b.slug))
  .slice(0, limit)
  .map((p) => ({ zh: p, en: enBySlug.get(p.slug) }));

if (items.length < limit) {
  throw new Error(`Expected at least ${limit} bilingual posts, found ${items.length}`);
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function renderBlock(lang) {
  const isEn = lang === 'en';
  const base = isEn ? '../notes/en/' : './notes/';
  const heading = isEn ? 'Latest Notes' : '最新笔记';
  const allLabel = isEn ? 'All notes' : '全部笔记';
  const cards = items
    .map(({ zh, en }) => {
      const p = isEn ? en : zh;
      return `            <li class="latest-note">
              <a href="${base}posts/${p.slug}/">
                <span class="latest-note-title">${esc(p.title)}</span>
                <span class="latest-note-desc">${esc(p.summary)}</span>
              </a>
            </li>`;
    })
    .join('\n');
  return `          <div class="latest-notes-head">
            <h3 class="h3 latest-notes-title" id="latest-notes-title">${heading}</h3>
            <a class="latest-notes-all" href="${base}">${allLabel}</a>
          </div>

          <ul class="latest-notes-list">
${cards}
          </ul>`;
}

const startMarker = '<!-- LATEST_NOTES_START -->';
const endMarker = '<!-- LATEST_NOTES_END -->';

for (const { file, lang } of [
  { file: join(siteDir, 'index.html'), lang: 'zh' },
  { file: join(siteDir, 'en', 'index.html'), lang: 'en' },
]) {
  let html = await readFile(file, 'utf8');
  const start = html.indexOf(startMarker);
  const end = html.indexOf(endMarker);
  if (start < 0 || end < 0 || end <= start) throw new Error(`Latest notes markers missing in ${file}`);
  const next = html.slice(0, start + startMarker.length) + '\n' + renderBlock(lang) + '\n          ' + html.slice(end);
  await writeFile(file, next, 'utf8');
  console.log(`updated ${file}: ${items.map((x) => x[lang].slug).join(', ')}`);
}
