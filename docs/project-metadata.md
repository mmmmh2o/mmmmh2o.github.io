# 新项目接入规范（自动同步到个人主页）

以后新建公开项目时，只要在项目仓库根目录放一个 `.mmmmh2o.json` 元数据文件，站点仓库的 GitHub Actions 每天会自动扫描并把它加入主页作品集；没有这个文件的仓库会被跳过。

- 扫描脚本：`scripts/scan-project-metadata.mjs`
- 定时工作流：`.github/workflows/scan-projects.yml`（每天 03:30 Asia/Shanghai，也支持手动触发）
- 示例文件：`docs/project-metadata.example.json`

## 1. 元数据文件放在哪里

放在项目仓库根目录，文件名固定为 `.mmmmh2o.json`。仓库必须是公开仓库，文件内容只写可以公开的信息，不要放密钥、服务器地址或私人联系方式。

## 2. 字段说明

| 字段 | 必填 | 类型 | 说明 |
| --- | --- | --- | --- |
| `name` | 是 | 字符串或 `{ "zh", "en" }` | 项目名，中英文都建议填写 |
| `description` | 是 | 字符串或 `{ "zh", "en" }` | 中英文简介，用于卡片、详情页、搜索与笔记摘要 |
| `tagline` | 否 | 字符串或 `{ "zh", "en" }` | 卡片分类行的短标签；不填会从简介截取 |
| `overview` | 否 | 字符串或 `{ "zh", "en" }` | 详情页概览；不填默认使用 `description` |
| `features` | 否 | `{ "zh": [], "en": [] }` 或数组 | 详情页「功能特性」列表；不填则不显示该区块 |
| `category` | 是 | `desktop` / `ai` / `mobile` / `network` / `small` | 主页筛选分类：桌面端 / AI 自动化 / 移动端 / 网络与固件 / 小工具 |
| `tags` | 否 | 字符串数组 | 标签，用于搜索与自动生成笔记的 tags；不填默认使用 `techStack` |
| `techStack` | 是 | 字符串数组 | 技术栈，至少一项；用于卡片标签、详情页与搜索 |
| `demo` | 否 | `http(s)` 链接或 `null` | 在线 Demo 链接；有则会出现在详情页 |
| `screenshots` | 否 | 字符串数组 | 截图列表，第一张会下载为项目封面；支持绝对 URL 或相对仓库根目录的路径；都不填或下载失败时自动生成占位 SVG 封面 |
| `year` | 是 | 整数（如 `2027`） | 项目年份，写入详情数据与自动生成笔记 |
| `generateNote` | 否 | 布尔值，默认 `true` | 新项目加入时是否自动生成中英文笔记；设为 `false` 可跳过 |

## 3. 元数据模板

把下面内容保存为项目仓库根目录的 `.mmmmh2o.json`，按实际项目修改：

```json
{
  "name": {
    "zh": "示例项目",
    "en": "Example Project"
  },
  "description": {
    "zh": "一句话说明这个项目解决什么问题。",
    "en": "One sentence describing what this project solves."
  },
  "tagline": {
    "zh": "简短标签（卡片分类行用）",
    "en": "Short tagline for the project card"
  },
  "overview": {
    "zh": "详情页概览段落，可省略（默认使用 description）。",
    "en": "Overview paragraph for the detail page; optional (defaults to description)."
  },
  "features": {
    "zh": [
      "功能特性一",
      "功能特性二"
    ],
    "en": [
      "Feature one",
      "Feature two"
    ]
  },
  "category": "small",
  "tags": [
    "工具",
    "TypeScript"
  ],
  "techStack": [
    "TypeScript",
    "Vite"
  ],
  "demo": "https://example.com/demo",
  "screenshots": [
    "docs/cover.png"
  ],
  "year": 2027,
  "generateNote": true
}
```

截图建议放在项目仓库里（例如 `docs/cover.png`），宽高比例接近 16:10，大小不超过 5 MB；也可以直接写可公开访问的图片 URL。`demo` 没有时写 `null` 或直接省略。

## 4. 从 push 到主页更新的完整流程

1. 在 GitHub 创建公开项目仓库，例如 `mmmmh2o/MyNewProject`。
2. 在仓库根目录添加 `.mmmmh2o.json`（可同时提交截图文件），然后 push 到默认分支。
3. 站点仓库的 `Scan project metadata` 工作流每天 03:30（Asia/Shanghai）自动运行；也可以到 Actions 页面手动点击 **Run workflow**。
4. 扫描脚本通过 GitHub 公开 API 列出 `mmmmh2o` 的公开仓库：
   - 仓库没有 `.mmmmh2o.json`：直接跳过；
   - 已经在 `scripts/projects-data.json` 里的仓库：跳过（不会重复添加，也不会覆盖已有手工整理内容）；
   - 元数据校验失败：在运行日志里输出 `WARN` 并跳过，不影响其他仓库。
5. 对通过校验的新项目，脚本会自动：
   - 下载第一张截图到 `assets/images/projects/<仓库名>.<扩展名>`，失败时生成 `<仓库名>.svg` 占位封面；
   - 在 `scripts/projects-data.json` 追加项目条目（中英文标题、简介、分类、标签、技术栈、Demo、年份等）；
   - 在 `index.html` 与 `en/index.html` 的作品集列表末尾插入项目卡片（带 `data-category`，自动接入现有筛选）；
   - 运行 `scripts/build-projects.mjs` 生成 `/projects/<仓库名>/` 与 `/en/projects/<仓库名>/` 详情页，并更新统一搜索索引 `assets/data/projects-search.json`；
   - 运行 `scripts/sync-project-stats.mjs` 抓取 Stars / 语言 / 更新时间；
   - 若 `generateNote` 不是 `false` 且对应中英文笔记不存在，则生成 `blog/content/zh/posts/<仓库名>.md` 与 `blog/content/en/posts/<仓库名>.md`；
   - 同步主页「最新笔记」区块并重新构建 `notes/` 博客产物；
   - 有变化时以 `github-actions[bot]` 身份自动提交并推送，提交信息为 `chore: add new projects from repository metadata`。
6. GitHub Pages 会随新提交自动重新部署；国内镜像站会在次日 02:15 的 `Deploy mirror` 定时任务自动同步（或手动触发该工作流立即同步）。每日巡检会继续检查站点、Actions、断链与 Lighthouse。

## 5. 手动运行与本地测试

- 手动触发：在 GitHub 仓库 `mmmmh2o/mmmmh2o.github.io` 的 Actions 里选择 **Scan project metadata** → **Run workflow**。
- 本地正常扫描（需要 `GITHUB_TOKEN` 可选，公开 API 也可运行）：`node scripts/scan-project-metadata.mjs`。
- 本地用夹具测试（不会访问真实仓库，适合改脚本后验证）：准备一个 JSON 数组文件，每项包含 `repo`（至少 `name`、`default_branch`、`html_url`）和 `metadata`（即 `.mmmmh2o.json` 内容，或 `null` 表示无元数据），然后运行：

```bash
node scripts/scan-project-metadata.mjs --fixture path/to/fixture.json
```

建议在站点仓库的临时副本里运行夹具测试，避免把测试项目写入真实主页数据。

## 6. 已有项目怎么更新

扫描器只负责发现并追加**新项目**；已经在 `scripts/projects-data.json` 里的项目不会重复处理。已有项目的简介、功能、截图或分类需要调整时，直接修改 `scripts/projects-data.json`、对应卡片与 `assets/images/projects/`，再运行：

```bash
node scripts/build-projects.mjs
```

## 7. 常见问题

- **为什么我的仓库没有被加进来？** 检查仓库是否公开、根目录是否有合法的 `.mmmmh2o.json`、`name` / `description` 是否同时有中英文、`category` 是否在允许值内、`techStack` 是否非空、`year` 是否为有效年份；再查看 `Scan project metadata` 运行日志里的 `WARN`。
- **会自动生成笔记吗？** 默认会，用元数据里的简介、技术栈、GitHub / Demo 链接和年份生成中英文笔记；不想生成时在元数据里设置 `"generateNote": false`。
- **截图要求？** 支持 PNG / JPG / WebP / SVG / AVIF，建议 16:10，单张不超过 5 MB；没有截图时会生成带项目名的占位 SVG 封面。
- **会扫描私有仓库吗？** 不会；只读取公开仓库和公开的 `.mmmmh2o.json`。
