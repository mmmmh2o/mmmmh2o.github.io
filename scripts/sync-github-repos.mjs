import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outPath = join(root, 'scripts/github-repos.json');
const USER = 'mmmmh2o';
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
  Lua: '#000080',
};

const headers = {
  'User-Agent': 'mmmmh2o-site-repos',
  Accept: 'application/vnd.github+json',
};
if (token) headers.Authorization = `Bearer ${token}`;

function shanghaiDate(value) {
  if (!value) return null;
  return new Date(value).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
}

async function fetchAllRepos() {
  const all = [];
  for (let page = 1; page <= 10; page += 1) {
    const res = await fetch(
      `https://api.github.com/users/${USER}/repos?per_page=100&page=${page}&sort=updated&type=owner`,
      { headers }
    );
    if (!res.ok) throw new Error(`GitHub API HTTP ${res.status}`);
    const batch = await res.json();
    if (!Array.isArray(batch)) throw new Error('GitHub API returned non-array');
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all;
}

function normalize(repo) {
  const pushedAt = repo.pushed_at || repo.updated_at || null;
  const language = repo.language || null;
  return {
    name: repo.name,
    fullName: repo.full_name || `${USER}/${repo.name}`,
    description: String(repo.description || '').trim(),
    htmlUrl: repo.html_url || `https://github.com/${USER}/${repo.name}`,
    homepage: String(repo.homepage || '').trim(),
    language,
    languageColor: language ? (LANGUAGE_COLORS[language] || '#8B949E') : '#8B949E',
    stars: Number(repo.stargazers_count || 0),
    forks: Number(repo.forks_count || 0),
    pushedAt,
    updatedDate: shanghaiDate(pushedAt),
    fork: Boolean(repo.fork),
    archived: Boolean(repo.archived),
    topics: Array.isArray(repo.topics) ? repo.topics.map(String).filter(Boolean) : [],
  };
}

let existing = null;
try {
  existing = JSON.parse(await readFile(outPath, 'utf8'));
} catch {}

let repos = [];
let source = 'api';
let error = null;
try {
  const raw = await fetchAllRepos();
  repos = raw
    .filter((repo) => repo && repo.name && !repo.private && !repo.disabled)
    .map(normalize)
    .sort((a, b) => String(b.pushedAt || '').localeCompare(String(a.pushedAt || '')) || a.name.localeCompare(b.name));
} catch (err) {
  error = String(err?.message || err);
  if (existing && Array.isArray(existing.repos)) {
    repos = existing.repos;
    source = 'cache';
  } else {
    throw err;
  }
}

const payload = {
  syncedAt: new Date().toISOString(),
  syncedDate: shanghaiDate(new Date().toISOString()),
  source,
  repos,
};
await writeFile(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ source, repos: repos.length, syncedDate: payload.syncedDate, error }, null, 2));
