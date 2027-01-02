import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const USER = 'mmmmh2o';
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const headers = {
  'User-Agent': 'mmmmh2o-site-now',
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
};
if (token) headers.Authorization = `Bearer ${token}`;

const MAX_ITEMS = 4;
const MAX_REPOS = 4;
const errors = [];

async function fetchJson(url) {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const res = await fetch(url, { headers });
      if (!res.ok) {
        errors.push(`${url}: HTTP ${res.status}`);
        if (attempt < 2) await new Promise((r) => setTimeout(r, 800));
        continue;
      }
      return await res.json();
    } catch (error) {
      errors.push(`${url}: ${String(error?.message || error)}`);
      if (attempt < 2) await new Promise((r) => setTimeout(r, 800));
    }
  }
  return null;
}

const [eventsRaw, reposRaw] = await Promise.all([
  fetchJson(`https://api.github.com/users/${USER}/events/public?per_page=100`),
  fetchJson(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=100`),
]);

if (!Array.isArray(eventsRaw)) {
  console.error('GitHub public events unavailable; keeping existing Now section.');
  console.error(errors.join('\n'));
  process.exit(1);
}
const repos = Array.isArray(reposRaw) ? reposRaw : [];

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const formatDate = (iso) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date(iso));
const isZeroSha = (sha) => !sha || /^0+$/.test(String(sha));

function pushUrl(event) {
  const repo = event.repo?.name || '';
  const before = event.payload?.before;
  const head = event.payload?.head;
  if (!isZeroSha(before) && head) {
    return `https://github.com/${repo}/compare/${String(before).slice(0, 12)}...${String(head).slice(0, 12)}`;
  }
  if (head) return `https://github.com/${repo}/commit/${head}`;
  return `https://github.com/${repo}`;
}

const seenIds = new Set();
const events = [];
for (const event of eventsRaw) {
  if (!event || !event.id || seenIds.has(event.id)) continue;
  seenIds.add(event.id);
  events.push(event);
}

const pushGroups = new Map();
for (const event of events) {
  if (event.type !== 'PushEvent') continue;
  const repo = event.repo?.name;
  const ts = Date.parse(event.created_at);
  if (!repo || !Number.isFinite(ts)) continue;
  const existing = pushGroups.get(repo);
  if (!existing) {
    pushGroups.set(repo, { count: 1, latest: event, ts });
  } else {
    existing.count += 1;
    if (ts > existing.ts) {
      existing.latest = event;
      existing.ts = ts;
    }
  }
}

const items = [];
for (const group of pushGroups.values()) {
  const branch = String(group.latest.payload?.ref || '').replace(/^refs\/heads\//, '');
  items.push({
    type: 'push',
    ts: group.ts,
    date: formatDate(group.latest.created_at),
    href: pushUrl(group.latest),
    repo: group.latest.repo.name,
    branch,
    count: group.count,
  });
}

const seenOther = new Set();
for (const event of events) {
  if (event.type === 'PushEvent') continue;
  const repo = event.repo?.name || '';
  const ts = Date.parse(event.created_at);
  if (!repo || !Number.isFinite(ts)) continue;
  const base = { ts, date: formatDate(event.created_at), repo };

  if (event.type === 'WatchEvent') {
    if (event.payload?.action && event.payload.action !== 'started') continue;
    const key = `star:${repo}`;
    if (seenOther.has(key)) continue;
    seenOther.add(key);
    items.push({ ...base, type: 'star', href: `https://github.com/${repo}` });
  } else if (event.type === 'ForkEvent') {
    const key = `fork:${repo}`;
    if (seenOther.has(key)) continue;
    seenOther.add(key);
    items.push({
      ...base,
      type: 'fork',
      href: event.payload?.forkee?.html_url || `https://github.com/${repo}`,
    });
  } else if (event.type === 'CreateEvent') {
    items.push({
      ...base,
      type: 'create',
      refType: event.payload?.ref_type || '',
      ref: event.payload?.ref || '',
      href: `https://github.com/${repo}`,
    });
  } else if (event.type === 'ReleaseEvent') {
    const release = event.payload?.release || {};
    items.push({
      ...base,
      type: 'release',
      tag: release.tag_name || release.name || '',
      href: release.html_url || `https://github.com/${repo}`,
    });
  } else if (event.type === 'PullRequestEvent') {
    const pr = event.payload?.pull_request || {};
    const key = `pr:${pr.html_url || event.id}`;
    if (seenOther.has(key)) continue;
    seenOther.add(key);
    items.push({
      ...base,
      type: 'pr',
      action: pr.merged ? 'merged' : (event.payload?.action || 'opened'),
      number: pr.number,
      title: pr.title || '',
      href: pr.html_url || `https://github.com/${repo}`,
    });
  } else if (event.type === 'IssuesEvent') {
    const issue = event.payload?.issue || {};
    const key = `issue:${issue.html_url || event.id}`;
    if (seenOther.has(key)) continue;
    seenOther.add(key);
    items.push({
      ...base,
      type: 'issue',
      action: event.payload?.action || 'opened',
      number: issue.number,
      title: issue.title || '',
      href: issue.html_url || `https://github.com/${repo}`,
    });
  }
}

items.sort((a, b) => (b.ts - a.ts) || `${a.type}:${a.repo}`.localeCompare(`${b.type}:${b.repo}`));
const feed = items.slice(0, MAX_ITEMS);

const recentRepos = repos
  .filter((repo) => repo && repo.name && repo.html_url && repo.pushed_at)
  .map((repo) => ({
    name: repo.name,
    href: repo.html_url,
    ts: Date.parse(repo.pushed_at),
    date: formatDate(repo.pushed_at),
  }))
  .filter((repo) => Number.isFinite(repo.ts))
  .sort((a, b) => (b.ts - a.ts) || a.name.localeCompare(b.name))
  .slice(0, MAX_REPOS);

const BADGES = {
  push: { zh: '推送', en: 'Push' },
  star: { zh: 'Star', en: 'Star' },
  fork: { zh: 'Fork', en: 'Fork' },
  create: { zh: '创建', en: 'Create' },
  release: { zh: '发布', en: 'Release' },
  pr: { zh: 'PR', en: 'PR' },
  issue: { zh: 'Issue', en: 'Issue' },
};

function describe(item, isEn) {
  const badge = BADGES[item.type]?.[isEn ? 'en' : 'zh'] || item.type;
  let title = '';
  const meta = [];

  if (item.type === 'push') {
    title = isEn ? `Pushed to ${item.repo}` : `更新了 ${item.repo}`;
    if (item.branch) meta.push(item.branch);
    if (item.count > 1) meta.push(isEn ? `${item.count} pushes` : `${item.count} 次推送`);
  } else if (item.type === 'star') {
    title = isEn ? `Starred ${item.repo}` : `Star 了 ${item.repo}`;
  } else if (item.type === 'fork') {
    title = isEn ? `Forked ${item.repo}` : `Fork 了 ${item.repo}`;
  } else if (item.type === 'create') {
    if (item.refType === 'repository') {
      title = isEn ? `Created repository ${item.repo}` : `创建了仓库 ${item.repo}`;
    } else {
      const kind = isEn ? item.refType : (item.refType === 'branch' ? '分支' : item.refType === 'tag' ? '标签' : item.refType);
      title = isEn
        ? `Created ${kind} ${item.ref} in ${item.repo}`.replace(/\s+/g, ' ')
        : `创建了${kind} ${item.ref} · ${item.repo}`;
    }
  } else if (item.type === 'release') {
    title = isEn
      ? `Released ${item.repo}${item.tag ? ` ${item.tag}` : ''}`
      : `发布了 ${item.repo}${item.tag ? ` ${item.tag}` : ''}`;
  } else if (item.type === 'pr') {
    const number = item.number ? `#${item.number}` : 'PR';
    const suffix = item.title ? (isEn ? `: ${item.title}` : `：${item.title}`) : '';
    const verbs = {
      merged: isEn ? 'Merged' : '合并了',
      closed: isEn ? 'Closed' : '关闭了',
      reopened: isEn ? 'Reopened' : '重新打开了',
      opened: isEn ? 'Opened' : '提交了',
    };
    const verb = verbs[item.action] || verbs.opened;
    title = isEn ? `${verb} PR ${number}${suffix}` : `${verb} PR ${number}${suffix}`;
    meta.push(item.repo);
  } else if (item.type === 'issue') {
    const number = item.number ? `#${item.number}` : 'Issue';
    const suffix = item.title ? (isEn ? `: ${item.title}` : `：${item.title}`) : '';
    const closed = item.action === 'closed';
    const reopened = item.action === 'reopened';
    const verb = closed
      ? (isEn ? 'Closed' : '关闭了')
      : reopened
        ? (isEn ? 'Reopened' : '重新打开了')
        : (isEn ? 'Opened' : '提交了');
    const noun = isEn ? 'issue' : 'Issue';
    title = isEn ? `${verb} ${noun} ${number}${suffix}` : `${verb} ${noun} ${number}${suffix}`;
    meta.push(item.repo);
  }

  meta.push(item.date);
  return { badge, title, meta: meta.join(' · ') };
}

function renderBlock(lang, feedItems, repoItems) {
  const isEn = lang === 'en';
  const ind = '          ';
  const lines = [];
  lines.push(`${ind}<div class="now-head">`);
  lines.push(`${ind}  <h3 class="h3 now-title" id="now-title">${isEn ? 'Now' : '现在'}</h3>`);
  lines.push(`${ind}  <span class="now-hint">${isEn ? 'Auto-synced from public GitHub activity' : '来自 GitHub 公开活动 · 自动同步'}</span>`);
  lines.push(`${ind}</div>`);
  lines.push('');

  if (!feedItems.length) {
    lines.push(`${ind}<p class="now-empty">${isEn ? 'No recent public activity.' : '最近暂无新的公开动态。'}</p>`);
  } else {
    lines.push(`${ind}<ul class="now-list">`);
    for (const item of feedItems) {
      const { badge, title, meta } = describe(item, isEn);
      lines.push(`${ind}  <li class="now-item">`);
      lines.push(`${ind}    <span class="now-badge now-badge--${esc(item.type)}">${esc(badge)}</span>`);
      lines.push(`${ind}    <div class="now-item-body">`);
      lines.push(`${ind}      <a class="now-item-link" href="${esc(item.href)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>`);
      lines.push(`${ind}      <span class="now-item-meta">${esc(meta)}</span>`);
      lines.push(`${ind}    </div>`);
      lines.push(`${ind}  </li>`);
    }
    lines.push(`${ind}</ul>`);
  }

  if (repoItems.length) {
    lines.push('');
    lines.push(`${ind}<div class="now-repos">`);
    lines.push(`${ind}  <span class="now-repos-label">${isEn ? 'Recently updated repositories' : '最近更新的仓库'}</span>`);
    lines.push(`${ind}  <ul class="now-repos-list">`);
    for (const repo of repoItems) {
      lines.push(`${ind}    <li><a class="now-repo" href="${esc(repo.href)}" target="_blank" rel="noopener noreferrer"><span class="now-repo-name">${esc(repo.name)}</span><span class="now-repo-date">${esc(repo.date)}</span></a></li>`);
    }
    lines.push(`${ind}  </ul>`);
    lines.push(`${ind}</div>`);
  }

  lines.push('');
  lines.push(`${ind}<div class="now-foot">`);
  lines.push(`${ind}  <a class="now-all" href="https://github.com/${USER}" target="_blank" rel="noopener noreferrer">${isEn ? 'View all activity on GitHub' : '在 GitHub 查看全部活动'} <span aria-hidden="true">→</span></a>`);
  lines.push(`${ind}</div>`);
  return lines.join('\n');
}

const startMarker = '<!-- NOW_START -->';
const endMarker = '<!-- NOW_END -->';

for (const { file, lang } of [
  { file: join(root, 'index.html'), lang: 'zh' },
  { file: join(root, 'en/index.html'), lang: 'en' },
]) {
  const html = await readFile(file, 'utf8');
  const start = html.indexOf(startMarker);
  const end = html.indexOf(endMarker);
  if (start < 0 || end < 0 || end <= start) throw new Error(`Now markers missing in ${file}`);
  const next = html.slice(0, start + startMarker.length) + '\n' + renderBlock(lang, feed, recentRepos) + '\n          ' + html.slice(end);
  if (next === html) {
    console.log(`unchanged ${file}`);
  } else {
    await writeFile(file, next, 'utf8');
    console.log(`updated ${file}`);
  }
}

console.log(JSON.stringify({
  events: events.length,
  feed: feed.length,
  repos: recentRepos.length,
  errors,
}, null, 2));
