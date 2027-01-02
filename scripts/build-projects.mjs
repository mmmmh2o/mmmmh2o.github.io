import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(await readFile(join(root, 'scripts/projects-data.json'), 'utf8'));
let stats = { projects: {} };
try {
  stats = JSON.parse(await readFile(join(root, 'scripts/projects-stats.json'), 'utf8'));
} catch {}

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

function parseFrontMatter(text) {
  const match = text.match(/^\+\+\+\r?\n([\s\S]*?)\r?\n\+\+\+/);
  if (!match) return {};
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.+)$/);
    if (!m) continue;
    const key = m[1];
    const raw = m[2].trim();
    if (raw.startsWith('"') && raw.endsWith('"')) {
      try { data[key] = JSON.parse(raw); } catch { data[key] = raw.slice(1, -1); }
    } else if (raw.startsWith('[') && raw.endsWith(']')) {
      try { data[key] = JSON.parse(raw); } catch { data[key] = raw.slice(1, -1).split(',').map((s) => s.trim().replace(/^"|"$/g, '')); }
    } else {
      data[key] = raw;
    }
  }
  return data;
}

async function loadNotes(lang) {
  const dir = join(root, 'blog', 'content', lang, 'posts');
  let files = [];
  try { files = (await readdir(dir)).filter((f) => f.endsWith('.md')).sort(); } catch {}
  const notes = [];
  for (const file of files) {
    const text = await readFile(join(dir, file), 'utf8');
    const data = parseFrontMatter(text);
    if (!data.project) continue;
    notes.push({
      slug: file.replace(/\.md$/, ''),
      project: String(data.project),
      title: String(data.title || file.replace(/\.md$/, '')),
      summary: String(data.summary || ''),
      date: String(data.date || '').slice(0, 10)
    });
  }
  return notes;
}

const notesByLang = {
  zh: await loadNotes('zh'),
  en: await loadNotes('en')
};

function sourceNote(p, lang) {
  const isEn = lang === 'en';
  if (p.source === 'readme') {
    const link = `<a href="${esc(p.readmeUrl)}" target="_blank" rel="noopener noreferrer">${isEn ? 'View full README' : '查看完整 README'}</a>`;
    return isEn
      ? `Content compiled from the public repository README. ${link}.`
      : `内容整理自公开仓库 README。${link}。`;
  }
  if (p.source === 'repo-description') {
    const link = `<a href="${esc(p.repoUrl)}" target="_blank" rel="noopener noreferrer">${isEn ? 'View repository' : '查看仓库'}</a>`;
    return isEn
      ? `The repository has no README; content is based on the repository description, topics, and the live demo. ${link}.`
      : `该仓库未提供 README，内容整理自仓库简介、topics 与在线 Demo。${link}。`;
  }
  if (p.source === 'metadata') {
    const link = `<a href="${esc(p.repoUrl)}" target="_blank" rel="noopener noreferrer">${isEn ? 'View repository' : '查看仓库'}</a>`;
    return isEn
      ? `Content comes from the project repository's .mmmmh2o.json metadata. ${link}.`
      : `内容来自项目仓库的 .mmmmh2o.json 元数据。${link}。`;
  }
  return isEn
    ? 'Private project with no public repository or README; details come from the homepage project summary.'
    : '私有项目，无公开仓库与 README；以下信息来自主页项目简介。';
}

function renderProject(p, lang) {
  const isEn = lang === 'en';
  const prefix = isEn ? '../../../' : '../../';
  const homeHref = isEn ? `${prefix}en/` : prefix;
  const t = (field) => p[field][lang];
  const title = t('title');
  const category = t('categoryLabel');
  const tagline = t('tagline');
  const summary = t('summary');
  const overview = t('overview');
  const features = (p.features && p.features[lang]) || [];
  const source = sourceNote(p, lang);
  const privateBadge = p.private
    ? `<span class="project-badge">${isEn ? 'Private' : '私有'}</span>`
    : '';
  const st = stats.projects ? stats.projects[p.slug] : null;
  const statsBlock = st
    ? `<div class="project-detail-stats" data-project-stats="${esc(p.slug)}" aria-label="${isEn ? 'Repository stats' : '仓库统计'}">
            <span class="project-stat project-stat--stars" title="GitHub Stars">★ ${esc(st.stars)}</span>
            ${st.language ? `<span class="project-stat project-stat--lang"><span class="lang-dot" style="background:${esc(st.languageColor)}" aria-hidden="true"></span>${esc(st.language)}</span>` : ''}
            ${st.updatedDate ? `<span class="project-stat project-stat--updated">${isEn ? 'Updated' : '更新于'} ${esc(st.updatedDate)}</span>` : ''}
          </div>`
    : '';
  const actions = [];
  if (p.repoUrl) {
    actions.push(`<a class="project-detail-btn project-detail-btn--primary" href="${esc(p.repoUrl)}" target="_blank" rel="noopener noreferrer">${isEn ? 'GitHub repository' : 'GitHub 仓库'} ↗</a>`);
  }
  if (p.demoUrl) {
    actions.push(`<a class="project-detail-btn" href="${esc(p.demoUrl)}" target="_blank" rel="noopener noreferrer">${isEn ? 'Live demo' : '在线 Demo'} ↗</a>`);
  }
  actions.push(`<a class="project-detail-btn" href="${homeHref}#portfolio">← ${isEn ? 'Back to projects' : '返回项目列表'}</a>`);

  const linkItems = [];
  if (p.repoUrl) {
    linkItems.push(`<a href="${esc(p.repoUrl)}" target="_blank" rel="noopener noreferrer">GitHub · ${esc(p.repo)}</a>`);
  }
  if (p.demoUrl) {
    linkItems.push(`<a href="${esc(p.demoUrl)}" target="_blank" rel="noopener noreferrer">${isEn ? 'Live demo' : '在线 Demo'} · ${esc(p.demoUrl)}</a>`);
  }
  const linksBlock = linkItems.length
    ? `<div class="project-detail-links">${linkItems.join('')}</div>`
    : `<p>${isEn ? 'Private project; no public repository or demo is available.' : '私有项目，暂不提供公开仓库与 Demo。'}</p>`;

  const relatedNotes = (notesByLang[lang] || [])
    .filter((n) => n.project === p.slug)
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  const notesBase = `${prefix}notes/${isEn ? 'en/' : ''}`;
  const notesBlock = relatedNotes.length
    ? `<section class="project-detail-section">
        <h2>${isEn ? 'Related notes' : '相关笔记'}</h2>
        <ul class="project-detail-notes">
          ${relatedNotes.map((n) => `<li class="project-detail-note">
            <a class="project-detail-note-link" href="${notesBase}posts/${esc(n.slug)}/">
              <span class="project-detail-note-title">${esc(n.title)}</span>
              ${n.summary ? `<span class="project-detail-note-summary">${esc(n.summary)}</span>` : ''}
              ${n.date ? `<span class="project-detail-note-meta">${esc(n.date)}</span>` : ''}
            </a>
          </li>`).join('\n          ')}
        </ul>
      </section>`
    : '';

  const canonical = `https://mmmmh2o.github.io/${isEn ? 'en/' : ''}projects/${p.slug}/`;
  const canonicalZh = `https://mmmmh2o.github.io/projects/${p.slug}/`;
  const canonicalEn = `https://mmmmh2o.github.io/en/projects/${p.slug}/`;
  const ogImage = `https://mmmmh2o.github.io/assets/images/projects/${p.image}`;
  const siteTitle = isEn ? 'Jinhao Wu' : '吴锦浩';
  const otherLangHref = isEn
    ? `${prefix}projects/${p.slug}/`
    : `${prefix}en/projects/${p.slug}/`;

  return `<!DOCTYPE html>
<html lang="${isEn ? 'en' : 'zh-CN'}">

<head>
  <meta charset="UTF-8">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)} · ${isEn ? 'Project' : '项目'} | ${siteTitle}</title>
  <meta name="description" content="${esc(summary)}">
  <meta name="author" content="${isEn ? 'Jinhao Wu' : '吴锦浩'}">
  <meta name="theme-color" content="#0f0f0f">
  <script>
    (function () {
      var root = document.documentElement;
      var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;
      var theme = mq && mq.matches ? "light" : "dark";
      try {
        var saved = localStorage.getItem("mmmmh2o-theme");
        if (saved === "light" || saved === "dark") theme = saved;
      } catch (e) {}
      root.setAttribute("data-theme", theme);
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", theme === "light" ? "#faf8f5" : "#0f0f0f");
    })();
  </script>
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${canonical}">
  <link rel="alternate" hreflang="zh-CN" href="${canonicalZh}">
  <link rel="alternate" hreflang="en" href="${canonicalEn}">
  <link rel="alternate" hreflang="x-default" href="${canonicalZh}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${isEn ? 'Jinhao Wu' : '吴锦浩'}">
  <meta property="og:locale" content="${isEn ? 'en_US' : 'zh_CN'}">
  <meta property="og:title" content="${esc(title)} · ${isEn ? 'Project' : '项目'}">
  <meta property="og:description" content="${esc(summary)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${esc(ogImage)}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${esc(title)} · ${isEn ? 'Project' : '项目'}">
  <meta name="twitter:description" content="${esc(summary)}">
  <meta name="twitter:image" content="${esc(ogImage)}">
  <link rel="icon" type="image/svg+xml" href="${prefix}assets/images/favicon.svg">
  <link rel="apple-touch-icon" sizes="180x180" href="${prefix}assets/images/apple-touch-icon.png">
  <link rel="manifest" href="${prefix}manifest.json">
  <link rel="alternate" type="application/rss+xml" title="${isEn ? 'Jinhao Wu · Notes' : '吴锦浩 · 笔记'}" href="${notesBase}index.xml">
  <style>
    @view-transition { navigation: auto; }
    html { background: hsl(0, 0%, 7%); }
    html[data-theme="light"] { background: hsl(40, 30%, 97%); }
  </style>
  <link rel="stylesheet" href="${prefix}assets/css/style.css">
  <script src="${prefix}assets/js/theme.js" defer></script>
  <script src="${prefix}assets/js/nav-prefetch.js" defer></script>
  <script src="${prefix}assets/js/pwa.js" defer></script>
  <script src="${prefix}assets/js/script.js" defer></script>
  <script src="${prefix}assets/js/app-router.js" defer></script>
</head>

<body class="home-page project-detail-page" id="top">

  <a class="skip-link" href="#main-content">${isEn ? 'Skip to main content' : '跳到主要内容'}</a>

  <header class="site-header">
    <div class="site-header-inner">
      <a class="site-brand" href="${homeHref}" title="${isEn ? 'Jinhao Wu' : '吴锦浩'}">
        <picture class="site-avatar-picture">
          <source type="image/avif" srcset="${prefix}assets/images/avatar-48.avif 48w, ${prefix}assets/images/avatar-96.avif 96w, ${prefix}assets/images/avatar-144.avif 144w, ${prefix}assets/images/avatar-192.avif 192w" sizes="48px">
          <source type="image/webp" srcset="${prefix}assets/images/avatar-48.webp 48w, ${prefix}assets/images/avatar-96.webp 96w, ${prefix}assets/images/avatar-144.webp 144w, ${prefix}assets/images/avatar-192.webp 192w" sizes="48px">
          <img class="site-avatar" src="${prefix}assets/images/avatar.png" alt="${isEn ? 'Jinhao Wu avatar' : '吴锦浩的头像'}" width="48" height="48" decoding="async" fetchpriority="high">
        </picture>
        <span class="site-brand-text">
          <span class="site-name">${isEn ? 'Jinhao Wu' : '吴锦浩'}</span>
          <span class="site-tagline">${isEn ? 'Student · Tool Maker' : '学生 · 工具制作者'}</span>
        </span>
      </a>
      <nav class="site-nav" aria-label="${isEn ? 'Main navigation' : '主导航'}">
        <ul id="menu" class="site-menu">
          <li><a href="${homeHref}#about">${isEn ? 'About' : '关于'}</a></li>
          <li><a class="active" href="${homeHref}#portfolio" aria-current="page">${isEn ? 'Projects' : '项目'}</a></li>
          <li><a href="${notesBase}">${isEn ? 'Notes' : '笔记'}</a></li>
          <li><a href="${notesBase}search/">${isEn ? 'Search' : '搜索'}</a></li>
          <li><a href="${notesBase}archives/">${isEn ? 'Archives' : '归档'}</a></li>
          <li><a href="${notesBase}tags/">${isEn ? 'Tags' : '标签'}</a></li>
          <li><a href="${homeHref}#contact">${isEn ? 'Contact' : '联系'}</a></li>
          <li>
            ${isEn
    ? `<a class="site-lang" href="${otherLangHref}" hreflang="zh-CN" lang="zh-CN" aria-label="中文 — 切换到中文">中文</a>`
    : `<a class="site-lang" href="${otherLangHref}" hreflang="en" lang="en" aria-label="EN — Switch to English">EN</a>`}
          </li>
          <li>
            <button type="button" class="theme-toggle" data-theme-toggle aria-label="${isEn ? 'Toggle theme' : '切换深浅主题'}" title="${isEn ? 'Toggle theme' : '切换深浅主题'}">
              <svg class="theme-icon theme-icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
              <svg class="theme-icon theme-icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  </header>

  <main class="main" id="main-content" tabindex="-1">
    <article class="project-detail">
      <nav class="project-breadcrumb" aria-label="${isEn ? 'Breadcrumb' : '面包屑'}">
        <a href="${homeHref}#portfolio">${isEn ? 'Projects' : '项目'}</a>
        <span aria-hidden="true">/</span>
        <span>${esc(title)}</span>
      </nav>

      <header class="project-detail-head">
        <figure class="project-detail-cover">
          ${(() => {
            const isRaster = /\.(jpe?g|png)$/i.test(p.image);
            if (!isRaster) return `<img src="${prefix}assets/images/projects/${esc(p.image)}" alt="${esc(title)} ${isEn ? 'project cover' : '项目封面'}" width="640" height="400" decoding="async" fetchpriority="high">`;
            const base = p.image.replace(/\.[^.]+$/, '');
            const sizes = '(max-width: 767px) calc(100vw - 60px), 320px';
            const avif = [480, 800, 1280].map((w) => `${prefix}assets/images/projects/${base}-${w}.avif ${w}w`).join(', ');
            const webp = [480, 800, 1280].map((w) => `${prefix}assets/images/projects/${base}-${w}.webp ${w}w`).join(', ');
            const jpg = `${prefix}assets/images/projects/${base}-480.jpg 480w, ${prefix}assets/images/projects/${base}-800.jpg 800w, ${prefix}assets/images/projects/${p.image} 1280w`;
            return `<picture class="project-img-picture">
            <source type="image/avif" srcset="${avif}" sizes="${sizes}">
            <source type="image/webp" srcset="${webp}" sizes="${sizes}">
            <img src="${prefix}assets/images/projects/${esc(p.image)}" srcset="${jpg}" sizes="${sizes}" alt="${esc(title)} ${isEn ? 'project cover' : '项目封面'}" width="640" height="400" decoding="async" fetchpriority="high">
          </picture>`;
          })()}
        </figure>
        <div class="project-detail-intro">
          <p class="project-detail-category">${esc(category)} · ${esc(tagline)}</p>
          <h1 class="project-detail-title">${esc(title)} ${privateBadge}</h1>
          ${statsBlock}
          <p class="project-detail-summary">${esc(summary)}</p>
          <div class="project-detail-actions">
            ${actions.join('\n            ')}
          </div>
        </div>
      </header>

      <section class="project-detail-section">
        <h2>${isEn ? 'Overview' : '概览'}</h2>
        <p>${esc(overview)}</p>
      </section>

      ${features.length ? `<section class="project-detail-section">
        <h2>${isEn ? 'Features' : '功能特性'}</h2>
        <ul class="project-detail-list">
          ${features.map((f) => `<li>${esc(f)}</li>`).join('\n          ')}
        </ul>
      </section>` : ''}

      <section class="project-detail-section">
        <h2>${isEn ? 'Tech Stack' : '技术栈'}</h2>
        <ul class="project-detail-tech" aria-label="${isEn ? 'Tech stack' : '技术栈'}">
          ${(p.tech || []).map((x) => `<li>${esc(x)}</li>`).join('')}
        </ul>
      </section>

      ${notesBlock ? `${notesBlock}\n\n      ` : ''}<section class="project-detail-section">
        <h2>${isEn ? 'Repository & Links' : '仓库与链接'}</h2>
        ${linksBlock}
      </section>

      <p class="project-detail-source">${source}</p>
    </article>
  </main>

  <footer class="footer">
    <span>© 2027 <a href="${homeHref}">${isEn ? 'Jinhao Wu' : '吴锦浩'}</a> · <a href="https://github.com/mmmmh2o" target="_blank" rel="noopener noreferrer">GitHub</a></span> ·
    <span>Powered by <a href="https://gohugo.io/" rel="noopener noreferrer" target="_blank">Hugo</a> &amp; <a href="https://github.com/adityatelange/hugo-PaperMod/" rel="noopener noreferrer" target="_blank">PaperMod</a></span> ·
    <span><a href="${notesBase}index.xml" type="application/rss+xml" aria-label="${isEn ? 'RSS feed' : 'RSS 订阅'}">RSS</a></span>
  </footer>

  <a href="#top" aria-label="${isEn ? 'Back to top' : '回到顶部'}" title="${isEn ? 'Back to top' : '回到顶部'}" class="top-link" id="top-link">
    <svg viewBox="0 0 12 6" fill="currentColor" aria-hidden="true"><path d="M12 6H0l6-6z"/></svg>
  </a>

</body>

</html>
`;
}

let count = 0;
for (const p of data.projects) {
  for (const lang of ['zh', 'en']) {
    const dir = lang === 'en' ? join(root, 'en', 'projects', p.slug) : join(root, 'projects', p.slug);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'index.html'), renderProject(p, lang), 'utf8');
    count += 1;
  }
}
console.log(`built ${count} project detail pages for ${data.projects.length} projects`);

const searchEntries = [];
for (const p of data.projects) {
  for (const lang of ['zh', 'en']) {
    const t = (field) => p[field][lang];
    const contentParts = [
      t('tagline'),
      t('categoryLabel'),
      t('summary'),
      t('overview'),
      ...(p.features && p.features[lang] || []),
      ...(p.tech || []),
      ...(p.tags || []),
      p.repo || '',
      p.private ? (lang === 'en' ? 'Private project' : '私有项目') : ''
    ];
    searchEntries.push({
      lang,
      type: 'project',
      title: t('title'),
      summary: t('summary'),
      content: contentParts.filter(Boolean).join(' '),
      path: `${lang === 'en' ? 'en/' : ''}projects/${p.slug}/`,
      meta: [t('categoryLabel'), ...(p.tech || []).slice(0, 4)].filter(Boolean).join(' · '),
      private: !!p.private
    });
  }
}
await mkdir(join(root, 'assets', 'data'), { recursive: true });
await writeFile(join(root, 'assets', 'data', 'projects-search.json'), JSON.stringify(searchEntries, null, 2) + '\n', 'utf8');
console.log(`built search index with ${searchEntries.length} project entries`);
