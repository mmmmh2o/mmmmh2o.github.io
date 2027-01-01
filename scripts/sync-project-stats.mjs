import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(await readFile(join(root, 'scripts/projects-data.json'), 'utf8'));
const statsPath = join(root, 'scripts/projects-stats.json');
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

const LANGUAGE_COLORS = {
  Kotlin: '#A97BFF',
  Python: '#3572A5',
  TypeScript: '#3178C6',
  JavaScript: '#F1E05A',
  Dart: '#00B4AB',
  Shell: '#89E051',
  HTML: '#E34C26',
  CSS: '#563D7C',
  Vue: '#41B883',
  Java: '#B07219',
  'C++': '#F34B7D',
  C: '#555555',
  Go: '#00ADD8',
  Rust: '#DEA584',
  Swift: '#F05138',
  Ruby: '#701516',
  PHP: '#4F5D95',
  'C#': '#178600',
  'Jupyter Notebook': '#DA5B0B',
};

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

let existing = { projects: {} };
try {
  existing = JSON.parse(await readFile(statsPath, 'utf8'));
} catch {}

const projects = data.projects.filter((p) => p.repo);
const next = { ...existing.projects };
const errors = [];
let fetched = 0;

async function fetchRepo(p) {
  const headers = {
    'User-Agent': 'mmmmh2o-site-stats',
    Accept: 'application/vnd.github+json',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const res = await fetch(`https://api.github.com/repos/mmmmh2o/${encodeURIComponent(p.repo)}`, { headers });
    if (!res.ok) {
      errors.push(`${p.repo}: HTTP ${res.status}`);
      return;
    }
    const repo = await res.json();
    const language = repo.language || null;
    const pushedAt = repo.pushed_at || null;
    let updatedDate = null;
    if (pushedAt) {
      updatedDate = new Date(pushedAt).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
    }
    next[p.slug] = {
      repo: p.repo,
      stars: Number(repo.stargazers_count || 0),
      language,
      languageColor: language ? (LANGUAGE_COLORS[language] || '#8B949E') : '#8B949E',
      pushedAt,
      updatedDate,
    };
    fetched += 1;
  } catch (err) {
    errors.push(`${p.repo}: ${String(err?.message || err)}`);
  }
}

const queue = [...projects];
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) {
    const p = queue.shift();
    await fetchRepo(p);
  }
}));

const ordered = {};
for (const p of data.projects) {
  if (next[p.slug]) ordered[p.slug] = next[p.slug];
}
await writeFile(statsPath, JSON.stringify({ projects: ordered }, null, 2) + '\n', 'utf8');

function statsHtml(slug, isEn) {
  const s = ordered[slug];
  if (!s) return '';
  const label = isEn ? 'Repository stats' : '仓库统计';
  const lang = s.language ? `${s.language}` : '';
  const langPart = s.language
    ? `<span class="project-stat project-stat--lang"><span class="lang-dot" style="background:${esc(s.languageColor)}" aria-hidden="true"></span>${esc(lang)}</span>`
    : '';
  const updatedPart = s.updatedDate
    ? `<span class="project-stat project-stat--updated">${isEn ? 'Updated' : '更新于'} ${esc(s.updatedDate)}</span>`
    : '';
  return `<div class="project-stats" data-project-stats="${esc(slug)}" aria-label="${label}">
                <span class="project-stat project-stat--stars" title="GitHub Stars">★ ${esc(s.stars)}</span>
                ${langPart}
                ${updatedPart}
              </div>`;
}

const imageToSlug = new Map(data.projects.map((p) => [p.image, p.slug]));

for (const { file, isEn } of [
  { file: join(root, 'index.html'), isEn: false },
  { file: join(root, 'en/index.html'), isEn: true },
]) {
  let html = await readFile(file, 'utf8');
  const parts = html.split(/(<li class="project-item)/);
  for (let i = 1; i < parts.length; i += 2) {
    let chunk = parts[i] + parts[i + 1];
    const img = (chunk.match(/assets\/images\/projects\/([^"']+)/) || [])[1];
    const slug = img ? imageToSlug.get(img) : null;
    if (!slug) continue;
    const block = statsHtml(slug, isEn);
    if (!block) continue;
    const existingRe = new RegExp(`<div class="project-stats" data-project-stats="${slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[\\s\\S]*?</div>`);
    if (existingRe.test(chunk)) {
      chunk = chunk.replace(existingRe, block);
    } else {
      const tagsMatch = chunk.match(/<ul class="project-tags"[\s\S]*?<\/ul>/);
      if (tagsMatch) {
        const idx = chunk.indexOf(tagsMatch[0]) + tagsMatch[0].length;
        chunk = chunk.slice(0, idx) + '\n\n                ' + block + chunk.slice(idx);
      }
    }
    parts[i + 1] = chunk.slice(parts[i].length);
  }
  html = parts.join('');
  await writeFile(file, html, 'utf8');
}

console.log(JSON.stringify({ fetched, errors, projects: Object.keys(ordered).length, statsPath }, null, 2));
if (errors.length && fetched === 0) process.exit(1);
