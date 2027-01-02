import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { join, resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const USER = 'mmmmh2o';
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const args = process.argv.slice(2);
const fixtureIndex = args.indexOf('--fixture');
const fixtureFile = fixtureIndex >= 0 ? args[fixtureIndex + 1] : process.env.SCAN_FIXTURE || '';

const CATEGORIES = {
  desktop: { zh: '桌面端', en: 'Desktop' },
  ai: { zh: 'AI 自动化', en: 'AI Automation' },
  mobile: { zh: '移动端', en: 'Mobile' },
  network: { zh: '网络与固件', en: 'Network & Firmware' },
  small: { zh: '小工具', en: 'Utilities' },
};

const warnings = [];
const warn = (message) => {
  warnings.push(message);
  console.warn(`WARN ${message}`);
};

const esc = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const escXml = (value) => esc(value).replace(/'/g, '&apos;');

function localized(value) {
  if (typeof value === 'string') {
    const text = value.trim();
    return { zh: text, en: text };
  }
  if (value && typeof value === 'object') {
    const zh = String(value.zh ?? value['zh-CN'] ?? '').trim();
    const en = String(value.en ?? '').trim();
    return { zh: zh || en, en: en || zh };
  }
  return { zh: '', en: '' };
}

function stringArray(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item ?? '').trim()).filter(Boolean);
}

function localizedArray(value) {
  if (!value) return { zh: [], en: [] };
  if (Array.isArray(value)) {
    const list = stringArray(value);
    return { zh: list, en: list };
  }
  if (typeof value === 'object') {
    const zh = stringArray(value.zh);
    const en = stringArray(value.en);
    return { zh, en: en.length ? en : zh };
  }
  return { zh: [], en: [] };
}

function truncate(text, max) {
  const value = String(text || '').replace(/\s+/g, ' ').trim();
  if (value.length <= max) return value;
  return value.slice(0, max - 1).trimEnd() + '…';
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function slugFromRepo(name) {
  const slug = String(name || '').trim();
  if (!slug || slug === '.' || slug === '..' || !/^[A-Za-z0-9._-]+$/.test(slug)) return null;
  return slug;
}

function validateMetadata(metadata, repoName) {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return { error: 'metadata 不是 JSON 对象' };
  }
  const title = localized(metadata.name);
  if (!title.zh || !title.en) return { error: '缺少 name（中英文项目名）' };
  const description = localized(metadata.description);
  if (!description.zh || !description.en) return { error: '缺少 description（中英文简介）' };
  const category = String(metadata.category || '').trim().toLowerCase();
  if (!CATEGORIES[category]) return { error: `category 必须是 ${Object.keys(CATEGORIES).join(' / ')}` };
  const tech = stringArray(metadata.techStack);
  if (!tech.length) return { error: 'techStack 至少需要一项' };
  const tags = stringArray(metadata.tags);
  const year = Number(metadata.year);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return { error: 'year 必须是有效年份' };
  let demo = metadata.demo ?? null;
  if (demo != null && demo !== '') {
    demo = String(demo).trim();
    if (!isHttpUrl(demo)) return { error: 'demo 必须是 http(s) 链接或 null' };
  } else {
    demo = null;
  }
  const screenshots = stringArray(metadata.screenshots);
  const tagline = localized(metadata.tagline);
  const overview = localized(metadata.overview);
  const features = localizedArray(metadata.features);
  const generateNote = metadata.generateNote !== false;
  return {
    value: {
      title,
      description,
      tagline: {
        zh: tagline.zh || truncate(description.zh, 42),
        en: tagline.en || truncate(description.en, 64),
      },
      overview: {
        zh: overview.zh || description.zh,
        en: overview.en || description.en,
      },
      features,
      category,
      categoryLabel: CATEGORIES[category],
      tech,
      tags: tags.length ? tags : tech,
      year,
      demo,
      screenshots,
      generateNote,
      repo: repoName,
    },
  };
}

async function fetchJson(url) {
  const headers = {
    'User-Agent': 'mmmmh2o-project-sync',
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

async function fetchRawText(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'mmmmh2o-project-sync' },
    signal: AbortSignal.timeout(20000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.text();
}

async function loadCandidates() {
  if (fixtureFile) {
    const fixture = JSON.parse(await readFile(resolve(fixtureFile), 'utf8'));
    if (!Array.isArray(fixture)) throw new Error('fixture 必须是 JSON 数组');
    return fixture.map((entry) => {
      const repo = entry.repo && typeof entry.repo === 'object' ? entry.repo : entry;
      const name = repo.name || entry.name;
      return {
        repo: {
          name,
          default_branch: repo.default_branch || 'main',
          fork: Boolean(repo.fork),
          html_url: repo.html_url || `https://github.com/${USER}/${name}`,
        },
        metadata: entry.metadata !== undefined ? entry.metadata : null,
        fixture: true,
      };
    });
  }

  const repos = await fetchJson(`https://api.github.com/users/${USER}/repos?per_page=100&sort=updated`);
  if (!Array.isArray(repos)) throw new Error('GitHub repos API did not return an array');
  return repos.map((repo) => ({ repo, metadata: undefined }));
}

async function getMetadata(candidate) {
  if (candidate.fixture) return candidate.metadata;
  const branch = candidate.repo.default_branch || 'main';
  const rawUrl = `https://raw.githubusercontent.com/${USER}/${candidate.repo.name}/${encodeURIComponent(branch)}/.mmmmh2o.json`;
  const text = await fetchRawText(rawUrl);
  if (text == null) return null;
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (error) {
    throw new Error(`.mmmmh2o.json JSON 解析失败：${String(error?.message || error)}`);
  }
}

async function downloadScreenshot(repo, rawUrl, slug) {
  const url = /^https?:\/\//i.test(rawUrl)
    ? rawUrl
    : `https://raw.githubusercontent.com/${USER}/${repo.name}/${encodeURIComponent(repo.default_branch || 'main')}/${String(rawUrl).replace(/^\/+/, '')}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'mmmmh2o-project-sync' },
    signal: AbortSignal.timeout(30000),
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`截图下载失败 HTTP ${res.status}`);
  const contentType = String(res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const extByType = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/webp': 'webp',
    'image/svg+xml': 'svg',
    'image/avif': 'avif',
  };
  let ext = extByType[contentType];
  if (!ext) {
    const pathExt = extname(new URL(url).pathname).toLowerCase().replace('.', '');
    if (['png', 'jpg', 'jpeg', 'webp', 'svg', 'avif'].includes(pathExt)) ext = pathExt;
  }
  if (!ext) throw new Error(`不支持的截图类型：${contentType || 'unknown'}`);
  if (ext === 'jpeg') ext = 'jpg';
  const buffer = Buffer.from(await res.arrayBuffer());
  if (!buffer.length || buffer.length > 5 * 1024 * 1024) throw new Error(`截图大小异常：${buffer.length} bytes`);
  const filename = `${slug}.${ext}`;
  await mkdir(join(root, 'assets', 'images', 'projects'), { recursive: true });
  await writeFile(join(root, 'assets', 'images', 'projects', filename), buffer);
  return filename;
}

function fallbackCover(slug, title, tagline) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400" role="img" aria-label="${escXml(title)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#17171c"/>
      <stop offset="1" stop-color="#0f0f12"/>
    </linearGradient>
  </defs>
  <rect width="640" height="400" rx="28" fill="url(#bg)"/>
  <rect x="18" y="18" width="604" height="364" rx="20" fill="none" stroke="#ffdb70" stroke-opacity="0.45" stroke-width="2"/>
  <text x="48" y="190" fill="#ffdb70" font-family="Segoe UI, Arial, sans-serif" font-size="42" font-weight="700">${escXml(title.slice(0, 24))}</text>
  <text x="48" y="238" fill="#d6d6d6" font-family="Segoe UI, Arial, sans-serif" font-size="20">${escXml(tagline.slice(0, 42))}</text>
  <text x="48" y="332" fill="#ffdb70" fill-opacity="0.75" font-family="Segoe UI, Arial, sans-serif" font-size="14" letter-spacing="2">${escXml(slug.toUpperCase())}</text>
</svg>
`;
}

async function fileExists(path) {
  try {
    await access(path, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

function tomlString(value) {
  return JSON.stringify(String(value ?? ''));
}

async function writeNote(project, lang, dateString) {
  const isEn = lang === 'en';
  const file = join(root, 'blog', 'content', lang, 'posts', `${project.slug}.md`);
  if (await fileExists(file)) return false;
  const title = `${project.title[lang]}${project.tagline[lang] ? `${isEn ? ': ' : '：'}${project.tagline[lang]}` : ''}`;
  const summary = project.summary[lang];
  const bodyLines = [summary, ''];
  if (project.features[lang]?.length) {
    bodyLines.push(isEn ? '## Features' : '## 功能特性', '');
    for (const feature of project.features[lang]) bodyLines.push(`- ${feature}`);
    bodyLines.push('');
  }
  bodyLines.push(isEn ? '## Tech Stack' : '## 技术栈', '');
  for (const tech of project.tech) bodyLines.push(`- ${tech}`);
  bodyLines.push('');
  bodyLines.push(isEn ? '## Links' : '## 项目链接', '');
  bodyLines.push(`- GitHub：${project.repoUrl}`);
  if (project.demoUrl) bodyLines.push(`- Demo：${project.demoUrl}`);
  bodyLines.push(isEn ? `- Year: ${project.year}` : `- 年份：${project.year}`);
  bodyLines.push('');
  const frontMatter = [
    '+++',
    `title = ${tomlString(title)}`,
    `date = ${tomlString(dateString)}`,
    'draft = false',
    `project = ${tomlString(project.slug)}`,
    `summary = ${tomlString(summary)}`,
    `tags = [${project.tags.map((tag) => tomlString(tag)).join(', ')}]`,
    `categories = [${tomlString(project.categoryLabel[lang])}]`,
    '+++',
    '',
  ].join('\n');
  await writeFile(file, frontMatter + bodyLines.join('\n'), 'utf8');
  return true;
}

function cardHtml(project, isEn) {
  const lang = isEn ? 'en' : 'zh';
  const title = project.title[lang];
  const tagline = project.tagline[lang];
  const summary = project.summary[lang];
  const categoryLabel = project.categoryLabel[lang];
  const tags = (project.tech.length ? project.tech : project.tags).slice(0, 4);
  const assetPrefix = isEn ? '../assets/images/projects/' : './assets/images/projects/';
  return `            <li class="project-item active" data-filter-item data-category="${esc(project.category)}" data-project-slug="${esc(project.slug)}">
              <a href="./projects/${esc(project.slug)}/">

                <figure class="project-img">
                  <div class="project-item-icon-box">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>
                  </div>

                  <img src="${assetPrefix}${esc(project.image)}" alt="${esc(title)} ${isEn ? 'project cover' : '项目封面'}" width="640" height="400" loading="lazy" decoding="async">
                </figure>

                <h3 class="project-title">${esc(title)}</h3>

                <p class="project-category">${esc(categoryLabel)} · ${esc(tagline)}</p>

                <p class="project-desc">${esc(summary)}</p>

                <ul class="project-tags" aria-label="${isEn ? 'Tech stack' : '技术栈'}">
${tags.map((tag) => `                  <li>${esc(tag)}</li>`).join('\n')}
                </ul>

              </a>
            </li>

`;
}

async function injectCards(projects) {
  const listMarker = '          </ul>\n\n        </section>\n\n        <section class="latest-notes"';
  for (const { file, isEn } of [
    { file: join(root, 'index.html'), isEn: false },
    { file: join(root, 'en', 'index.html'), isEn: true },
  ]) {
    let html = await readFile(file, 'utf8');
    const toAdd = projects.filter((project) => !html.includes(`data-project-slug="${esc(project.slug)}"`));
    if (!toAdd.length) continue;
    if (!html.includes(listMarker)) throw new Error(`project-list 结束标记未找到：${file}`);
    const cards = toAdd.map((project) => cardHtml(project, isEn)).join('');
    html = html.replace(listMarker, cards + listMarker);
    await writeFile(file, html, 'utf8');
  }
}

async function main() {
  const dataPath = join(root, 'scripts', 'projects-data.json');
  const data = JSON.parse(await readFile(dataPath, 'utf8'));
  if (!Array.isArray(data.projects)) data.projects = [];
  const knownRepos = new Set(data.projects.map((project) => String(project.repo || '').toLowerCase()).filter(Boolean));
  const knownSlugs = new Set(data.projects.map((project) => String(project.slug || '').toLowerCase()).filter(Boolean));

  const candidates = await loadCandidates();
  let skippedKnown = 0;
  let skippedNoMetadata = 0;
  let invalid = 0;
  const added = [];
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' }) + 'T00:00:00+08:00';

  for (const candidate of candidates) {
    const repo = candidate.repo;
    const name = String(repo.name || '').trim();
    if (!name) continue;
    if (knownRepos.has(name.toLowerCase())) {
      skippedKnown += 1;
      continue;
    }
    const slug = slugFromRepo(name);
    if (!slug || knownSlugs.has(slug.toLowerCase())) {
      warn(`${name}: 仓库名不能作为项目 slug，已跳过`);
      continue;
    }

    let metadata;
    try {
      metadata = await getMetadata(candidate);
    } catch (error) {
      invalid += 1;
      warn(`${name}: ${String(error?.message || error)}`);
      continue;
    }
    if (metadata == null) {
      skippedNoMetadata += 1;
      continue;
    }
    const validation = validateMetadata(metadata, name);
    if (validation.error) {
      invalid += 1;
      warn(`${name}: 元数据无效（${validation.error}），已跳过`);
      continue;
    }
    const meta = validation.value;
    const repoUrl = repo.html_url || `https://github.com/${USER}/${name}`;

    let image = null;
    if (meta.screenshots.length) {
      try {
        image = await downloadScreenshot(repo, meta.screenshots[0], slug);
      } catch (error) {
        warn(`${name}: 截图处理失败（${String(error?.message || error)}），使用占位封面`);
      }
    }
    if (!image) {
      image = `${slug}.svg`;
      await mkdir(join(root, 'assets', 'images', 'projects'), { recursive: true });
      await writeFile(join(root, 'assets', 'images', 'projects', image), fallbackCover(slug, meta.title.zh, meta.tagline.zh), 'utf8');
    }

    const project = {
      slug,
      repo: name,
      repoUrl,
      demoUrl: meta.demo,
      image,
      category: meta.category,
      categoryLabel: meta.categoryLabel,
      title: meta.title,
      tagline: meta.tagline,
      summary: meta.description,
      overview: meta.overview,
      features: meta.features,
      tech: meta.tech,
      tags: meta.tags,
      year: meta.year,
      private: false,
      source: 'metadata',
    };

    data.projects.push(project);
    knownRepos.add(name.toLowerCase());
    knownSlugs.add(slug.toLowerCase());

    let notes = [];
    if (meta.generateNote) {
      if (await writeNote(project, 'zh', today)) notes.push('zh');
      if (await writeNote(project, 'en', today)) notes.push('en');
    }
    added.push({ slug, repo: name, image, notes });
    console.log(`ADDED ${slug} (${name}) image=${image} notes=${notes.join(',') || 'none'}`);
  }

  if (added.length) {
    await writeFile(dataPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
    await injectCards(data.projects.filter((project) => added.some((item) => item.slug === project.slug)));
  }

  console.log(JSON.stringify({
    discovered: candidates.length,
    skippedKnown,
    skippedNoMetadata,
    invalid,
    added,
    warnings,
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
