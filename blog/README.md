# mmmmh2o 笔记博客源项目

这个目录是个人主页笔记栏目的 Hugo 源项目，使用 [PaperMod](https://github.com/adityatelange/hugo-PaperMod) v8.0 主题（MIT，许可证见 `themes/PaperMod/LICENSE` 与构建产物 `notes/THEME-LICENSE.txt`）。

## 目录

- `hugo.toml`：站点与中英文配置（默认中文 `/notes/`，英文 `/notes/en/`；首页额外输出 `index.json` 供 Fuse.js 搜索）
- `content/zh/posts/`、`content/en/posts/`：中英文文章（同名文件互为翻译）
- `content/zh|en/search.md`、`archives.md`、`tags/_index.md`：搜索页（PaperMod 自带 Fuse.js，无后端）、归档页与标签入口
- `layouts/partials/header.html`：覆盖 PaperMod 头部，使用与主页一致的头像/名字/身份标签与「关于 / 项目 / 笔记 / 搜索 / 归档 / 标签 / 联系 + EN/中文」导航
- `assets/css/extended/custom.css`：与主页统一的暗色 + 金色样式
- `static/`：favicon、apple-touch-icon 与主题许可证文本
- `scripts/sync-latest-notes.mjs`：构建时把最新 3 篇中英文对应文章同步到主页 `index.html` / `en/index.html` 的「最新笔记」区块
- `themes/PaperMod/`：主题源码

## 视觉统一

博客通过 `assets/css/extended/custom.css` 复用主页的暗色背景、卡片色、金色强调、字体栈、圆角/阴影与宽度断点，保持与 `https://mmmmh2o.github.io/` 一致的视觉语言。

## 本地构建

需要 Hugo v0.134.3 extended（PaperMod v8.0 与新版本 Hugo 存在兼容问题，不要随意升级）。

```bash
hugo --source blog --destination "$RUNNER_TEMP/blog-public" --minify --baseURL "https://mmmmh2o.github.io/notes/"
```

构建产物复制到站点仓库根目录的 `notes/` 下即可发布。

## 自动构建

推送到 `main` 且改动涉及 `blog/**` 或 `.github/workflows/blog.yml` 时，GitHub Actions 会使用 `peaceiris/actions-hugo@v3` 安装 Hugo 0.134.3 extended，构建后把结果提交到 `notes/`，GitHub Pages 随后自动更新。也可以在 Actions 页面手动触发 `Build blog`。
