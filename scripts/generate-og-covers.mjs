import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const contentRoot = path.join(root, "blog", "content");
const outRoot = path.resolve(root, process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : path.join("blog", "static", "covers"));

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
    } else if (raw.startsWith("[") && raw.endsWith("]")) {
      try { data[key] = JSON.parse(raw); } catch { data[key] = raw.slice(1, -1).split(",").map((s) => s.trim().replace(/^"|"$/g, "")); }
    } else {
      data[key] = raw;
    }
  }
  return data;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function loadPosts(lang) {
  const dir = path.join(contentRoot, lang, "posts");
  return fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort().map((file) => {
    const slug = file.replace(/\.md$/, "");
    const data = parseFrontMatter(fs.readFileSync(path.join(dir, file), "utf8"));
    return {
      lang,
      slug,
      title: data.title || slug,
      date: String(data.date || "").slice(0, 10),
      categories: Array.isArray(data.categories) ? data.categories : [],
      tags: Array.isArray(data.tags) ? data.tags : []
    };
  });
}

function avatarDataUri() {
  for (const p of [path.join(root, "blog", "static", "avatar.png"), path.join(root, "assets", "images", "avatar.png")]) {
    if (fs.existsSync(p)) return "data:image/png;base64," + fs.readFileSync(p).toString("base64");
  }
  return "";
}

function renderHtml(post, avatar) {
  const isEn = post.lang === "en";
  const name = isEn ? "Jinhao Wu" : "吴锦浩";
  const brand = isEn ? "Jinhao Wu · mmmmh2o" : "吴锦浩 · mmmmh2o";
  const notesLabel = isEn ? "NOTES" : "笔记";
  const siteUrl = isEn ? "mmmmh2o.github.io/notes/en/" : "mmmmh2o.github.io/notes/";
  const category = post.categories[0] || (isEn ? "Notes" : "笔记");
  const date = post.date || "";
  const title = escapeHtml(post.title);
  const avatarHtml = avatar ? `<img class="avatar" src="${avatar}" alt="">` : `<div class="avatar avatar-fallback">m</div>`;
  return `<!doctype html>
<html lang="${isEn ? "en" : "zh-CN"}">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; width: 1200px; height: 630px; background: #0f0f0f; }
  body {
    font-family: "Inter", "Segoe UI", "Noto Sans SC", "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif;
    color: #f7f7f7;
  }
  .card {
    position: relative;
    width: 1200px;
    height: 630px;
    overflow: hidden;
    padding: 58px 68px 52px;
    display: flex;
    flex-direction: column;
    background:
      radial-gradient(560px 360px at 92% 4%, rgba(245, 215, 122, 0.19), transparent 66%),
      radial-gradient(480px 320px at 4% 100%, rgba(245, 215, 122, 0.11), transparent 70%),
      #0f0f0f;
  }
  .grid {
    position: absolute;
    inset: 0;
    opacity: 0.5;
    background-image:
      linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: linear-gradient(135deg, rgba(0, 0, 0, 0.9), transparent 72%);
  }
  .ring {
    position: absolute;
    width: 420px;
    height: 420px;
    right: -150px;
    top: -170px;
    border: 1px solid rgba(245, 215, 122, 0.28);
    border-radius: 50%;
  }
  .ring.ring-2 { width: 280px; height: 280px; right: -80px; top: -100px; border-color: rgba(245, 215, 122, 0.18); }
  .accent-bar {
    position: absolute;
    left: 68px;
    top: 0;
    width: 96px;
    height: 5px;
    background: linear-gradient(90deg, #f5d77a, rgba(245, 215, 122, 0));
  }
  .inner { position: relative; z-index: 1; display: flex; flex-direction: column; height: 100%; }
  header { display: flex; align-items: center; justify-content: space-between; gap: 24px; }
  .brand { display: flex; align-items: center; gap: 16px; min-width: 0; }
  .avatar {
    width: 62px; height: 62px; border-radius: 16px; object-fit: cover;
    border: 1px solid rgba(245, 215, 122, 0.45);
    background: #f7f7f7;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
  }
  .avatar-fallback { display: flex; align-items: center; justify-content: center; color: #0f0f0f; font-size: 30px; font-weight: 800; }
  .brand-name { color: #ffffff; font-size: 25px; font-weight: 650; line-height: 1.25; letter-spacing: -0.01em; }
  .brand-sub { margin-top: 3px; color: #f5d77a; font-size: 15px; font-weight: 500; letter-spacing: 0.04em; }
  .pill {
    flex: none; padding: 9px 16px; border: 1px solid rgba(245, 215, 122, 0.55); border-radius: 999px;
    background: rgba(245, 215, 122, 0.09); color: #f5d77a; font-size: 16px; font-weight: 500; line-height: 1.2;
    max-width: 360px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  main { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; padding: 10px 0 12px; }
  .kicker { display: flex; align-items: center; gap: 12px; color: #f5d77a; font-size: 16px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; }
  .kicker .dot { width: 7px; height: 7px; border-radius: 50%; background: #f5d77a; }
  .kicker .date { color: rgba(247, 247, 247, 0.62); letter-spacing: 0.08em; font-family: "JetBrains Mono", "Cascadia Code", Consolas, monospace; font-size: 15px; }
  .title {
    margin: 18px 0 0;
    max-width: 1040px;
    color: #ffffff;
    font-size: 66px;
    font-weight: 700;
    line-height: 1.18;
    letter-spacing: -0.02em;
    overflow-wrap: anywhere;
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  footer { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.13); }
  .url { color: rgba(245, 215, 122, 0.92); font-family: "JetBrains Mono", "Cascadia Code", Consolas, monospace; font-size: 17px; letter-spacing: 0.01em; }
  .mark { color: rgba(247, 247, 247, 0.5); font-size: 15px; letter-spacing: 0.1em; text-transform: uppercase; }
  .brandline { color: rgba(247, 247, 247, 0.55); font-size: 14px; letter-spacing: 0.08em; }
</style>
</head>
<body>
  <div class="card">
    <div class="grid"></div>
    <div class="ring"></div>
    <div class="ring ring-2"></div>
    <div class="accent-bar"></div>
    <div class="inner">
      <header>
        <div class="brand">
          ${avatarHtml}
          <div>
            <div class="brand-name">${escapeHtml(brand)}</div>
            <div class="brand-sub">${escapeHtml(notesLabel)} · ${escapeHtml(post.lang === "en" ? "Tools & Projects" : "工具与项目")}</div>
          </div>
        </div>
        <div class="pill">${escapeHtml(category)}</div>
      </header>
      <main>
        <div class="kicker"><span class="dot"></span><span>${escapeHtml(notesLabel)}</span>${date ? `<span class="date">${escapeHtml(date)}</span>` : ""}</div>
        <h1 class="title">${title}</h1>
      </main>
      <footer>
        <div class="url">${escapeHtml(siteUrl)}</div>
        <div class="brandline">${escapeHtml(name)} · mmmmh2o</div>
      </footer>
    </div>
  </div>
</body>
</html>`;
}

async function launchBrowser() {
  const channel = process.env.PLAYWRIGHT_CHANNEL || undefined;
  try {
    return await chromium.launch({ headless: true, channel });
  } catch (error) {
    if (!channel) {
      try { return await chromium.launch({ headless: true, channel: "msedge" }); } catch {}
    }
    throw error;
  }
}

async function main() {
  const posts = [...loadPosts("zh"), ...loadPosts("en")];
  if (!posts.length) throw new Error("No posts found");
  const avatar = avatarDataUri();
  const browser = await launchBrowser();
  let generated = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    for (const post of posts) {
      const dir = path.join(outRoot, post.lang);
      fs.mkdirSync(dir, { recursive: true });
      const outFile = path.join(dir, `${post.slug}.png`);
      await page.setContent(renderHtml(post, avatar), { waitUntil: "load" });
      await page.evaluate(async () => { if (document.fonts && document.fonts.ready) await document.fonts.ready; });
      await page.evaluate(() => {
        const title = document.querySelector(".title");
        if (!title) return;
        let size = parseFloat(getComputedStyle(title).fontSize);
        while (title.scrollHeight > title.clientHeight + 1 && size > 38) {
          size -= 2;
          title.style.fontSize = size + "px";
        }
      });
      await page.screenshot({ path: outFile, type: "png" });
      generated++;
      console.log(`generated ${post.lang}/${post.slug}.png`);
    }
  } finally {
    await browser.close();
  }
  console.log(`Generated ${generated} OG covers in ${outRoot}`);
}

main().catch((error) => { console.error(error); process.exit(1); });
