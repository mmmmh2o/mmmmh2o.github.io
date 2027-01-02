# 个人主页 TODO

> 持续完善循环的待办清单，每完成一项勾掉一项。

## 改进项

- [x] 项目说明与技术栈标签：为 12 个项目卡片补充简介与技术栈标签
- [x] SEO / Open Graph / favicon 完善：OG 封面、Twitter Card、canonical、JSON-LD、robots.txt、sitemap、apple-touch-icon
- [x] 英文版或中英切换（/en/ 独立英文页，导航栏 EN / 中文互跳，hreflang 已配置）
- [x] 移动端与无障碍复查（跳过导航链接、aria-current/aria-pressed/筛选结果播报、筛选项 aria-label、减少动效适配；390/768/1024/1280/1440 无横向溢出）
- [x] 性能优化（图片 decoding=async、头像补 height 与 fetchpriority=high；本地实测首屏传输约 69 KB、CLS 0、LCP < 150 ms，资源已很轻，未做无收益的压缩）
- [x] 全站统一页面/栏目切换动效与交互反馈（View Transitions API 跨页过渡、主页栏目淡入上移、导航下划线/卡片抬升/语言按钮/筛选过渡，尊重 prefers-reduced-motion；Lighthouse 复测无下降）
- [x] 导航手感统一（同源页面 hover/touch/idle 预取 HTML 与目标样式表；内联 View Transitions opt-in 与深色过渡底；线上 40 组中英文×390–1440 实测点击到首屏可见平均 720→86ms / 664→75ms / 396→74ms / 353→72ms，0 报错、CLS 0、无白屏帧）
- [x] 国内镜像站（`https://hhomm.online/me/` 与 `/me/notes/`；GitHub Actions 自动构建镜像并经 SSH rsync 同步到阿里云，专用非特权部署用户；镜像 49 URL 0 断链，现有门户未受影响）
- [x] 项目详情页（`/projects/<repo>/` 与 `/en/projects/<repo>/` 共 26 页；内容来自公开仓库 README，含概览/特性/技术栈/仓库与 Demo 链接；私有与无 README 项目如实标注；130 组线上验证 0 失败、链接体检 80 页 0 断链）
- [x] 项目卡片升级（11 个公开项目显示 GitHub Stars、主要语言色点与最后更新时间；`scripts/sync-project-stats.mjs` + `project-stats.yml` 每日 02:00 Asia/Shanghai 自动抓取并更新主页卡片与 26 个项目详情页，私有项目不显示统计）
- [x] 深浅主题切换（默认跟随系统 `prefers-color-scheme`，头部太阳/月亮按钮手动切换并记住选择；暖白浅色主题保留金色强调，内联早期脚本避免闪白/闪黑；主页/英文/404/26 个项目详情页与博客全站统一；修复项目详情页被 `main.main > article` 规则隐藏的优先级问题）
- [x] 全站搜索升级（主页中英文新增搜索框，博客 `/notes/search/` 与 `/notes/en/search/` 同步升级；使用开源 Fuse.js v7 模糊搜索 + 精确子串匹配，一次同时搜索 26 个项目详情页与中英文笔记，结果带项目/笔记类型标签、摘要与项目技术栈信息；支持 `?q=` 预填、Enter 打开第一条结果、清空与无结果状态；Fuse 仅在首次聚焦/输入时懒加载，不增加首屏成本）
- [x] 博客补全剩余公开项目笔记（新增 agent-king、sonorelay、game-bill-windows、game-bill-android、multi-user-browser 共 5 个项目 × 中英文 10 篇，全部仅依据公开仓库 README 整理并附仓库链接；中英文各 11 篇；bead-gallery / fakerclaw-clone 无 README 按规则跳过；主页最新笔记、归档、标签、搜索与镜像随 Hugo 构建自动更新）
- [x] 博客相关文章与标签交叉链接（文章底部新增「相关笔记 / Related notes」推荐：基于 Hugo Related 按共享 tags / categories 加权排序，不足 3 篇时用同语言最新笔记补齐；排除当前文章、同语言、无重复；保留标签跳转标签页；深浅主题与 390–1440 适配，22 篇文章 × 2 宽度 × 2 主题 88 组验证通过）
- [x] RSS 订阅入口（主页中英文、404、26 个项目详情页与博客全站页脚新增 RSS 链接；主页/项目/404 与博客非首页补 `<link rel="alternate" type="application/rss+xml">` 自动发现；中英文 `/notes/index.xml` 与 `/notes/en/index.xml` 各 11 篇，本地 231 项检查 0 失败，含 feed 200/XML 解析/条目链接 200/点击打开/深浅主题与 390–1440 无溢出）
- [x] 图片优化（WebP/AVIF + srcset）：新增 `scripts/optimize-images.mjs`（使用 ffmpeg 生成头像 48/96/144/192w 与 bead-gallery / fakerclaw-clone 项目截图 480/800/1280w 的 AVIF/WebP 及 480/800w JPG 回退，并同步博客头像变体）；主页中英文、404、26 个项目详情页与博客头部改为 `<picture>` + `srcset`/`sizes` 按格式与 DPR 自动选择；SVG 图标与矢量封面保留矢量；OG 封面改为 1200×630 JPG（约 380K→78K）；本地 `verify-images.mjs` 202/202 项通过，`verify-theme` 180 组、`verify-projects` 130 组、`verify-shell` 0 功能失败、`verify-articles` 110 组回归通过
- [x] PWA 支持：新增 `manifest.json`（名称、standalone、192/512/maskable 图标、笔记/搜索快捷方式）、`sw.js`（预缓存首页/中英文笔记/离线页/核心样式脚本与图标；导航 network-first 缓存回退，静态资源 stale-while-revalidate，未缓存路由离线跳转 `offline.html`）、`offline.html` 双语离线页与 `assets/js/pwa.js` 自动注册；主页中英文、404、26 个项目详情页与博客全站接入 manifest 与 SW，镜像部署同步 `manifest.json` / `sw.js` / `offline.html`；本地 `verify-pwa.mjs` 62/62 项通过（manifest 可解析、浏览器无可安装性错误、SW 激活并控制页面、缓存完整、离线首页/英文/笔记可打开、未缓存路由显示离线页、恢复联网正常），`verify-shell` 0 功能失败、`verify-theme` 180 组通过
- [x] axe-core 无障碍 CI：新增 `scripts/axe-audit.mjs`、`package.json` / `package-lock.json`（axe-core 4.14.1 + Playwright 1.66.1）与 `.github/workflows/axe.yml`（push main / 每日 04:30 Asia/Shanghai / 手动触发；CI 构建博客后本地起服务，审计 22 页 × 390/1440 × 浅/深共 88 次扫描，失败时退出码 1，输出 `axe-report.json` 与 Step Summary 并上传 artifact）；修复首轮 31 项违规（主页/英文补 sr-only h1、筛选按钮可访问名称包含可见文本、浅色主题金色与次要文字加深、404 主按钮白字、博客浅色代码块改深色底并提高注释/行号对比度、代码滚动容器可由键盘聚焦）；本地 88 次扫描 0 违规，`verify-shell` 0 功能失败、`verify-theme` 180 组与 `verify-articles` 110 组回归通过；修复 CI 构建博客时相对 destination 写入 `blog/notes` 导致审计旧产物的问题后，`Accessibility audit (axe-core)` run 53215978061 成功（88 scans / 0 violations），线上同套审计 88 scans / 0 violations，线上 `verify-shell` 0 功能失败（90 项既有差异）、link audit 118 页 254 URL 0 断链、四页移动+桌面 Lighthouse 8 次均 100/100/100/100
- [x] Lighthouse CI：新增 `lighthouserc.mobile.json` / `lighthouserc.desktop.json` 与 `.github/workflows/lighthouse.yml`（每周一 03:30 Asia/Shanghai 定时 + 手动触发；四页 `/`、`/en/`、`/notes/`、`/notes/en/` × 移动/桌面各跑 3 次，使用开源 `@lhci/cli` 0.18.0 + Lighthouse 13.9.0；生成 HTML/JSON 报告并上传 artifact 保留 90 天；断言性能 ≥ 0.95、无障碍/最佳实践/SEO = 1.0，聚合方式 median，掉分退出码 1 标红）；手动触发 run 53219768707 成功，移动/桌面各 12 份报告共 24 次全部 100/100/100/100；本地断言失败验证退出码 1
- [x] 归档/标签页增强：新增自定义 `archives.html`（年度概览统计 11 篇 / 1 年 / 29 标签、按年分组年份标题与篇数、每条显示日期 / 阅读时间 / 标签、整卡可点击进入文章）与 `terms.html`（29 个标签云按使用次数 w1–w4 字号分级、数量徽章、说明与 `aria-label`、点击进入对应标签页）；深浅主题与 390–1440 适配；本地/线上 `verify-archive-tags` 182/182 项通过，`verify-blog-search`、`verify-theme` 180 组 0 失败，本地/线上 axe 88 scans 0 违规，线上 `verify-shell` 0 功能失败（90 项既有差异）、link audit 118 页 254 URL 0 断链，镜像归档/标签页同步更新，Lighthouse CI run 53222907676 成功（移动/桌面各 12 份共 24 次全 100/100/100/100）
- [x] 主页「现在」区块：新增 `scripts/sync-now.mjs`，从 GitHub 公开事件与公开仓库 API 生成中英文 Now 区块（最近 4 条公开动态：推送 / Star / Fork / 创建 / 发布 / PR / Issue，按仓库合并推送并按时间排序；最近更新 4 个仓库；GitHub 全部活动链接），静态注入 `index.html` / `en/index.html` 的 `NOW_START`/`NOW_END` 标记；新增 `.github/workflows/now.yml` 每日 01:30 Asia/Shanghai 自动同步且仅在变化时提交；镜像工作流增加每日 02:15 部署以同步定时自动提交；Service Worker 缓存升至 `mmmmh2o-shell-v3`；本地/线上 `verify-now` 92/92 项通过、本地/线上 axe 88 scans 0 违规、本地/线上 `verify-shell` 0 功能失败（90 项既有差异）、本地/线上 `verify-pwa` 62/62、线上 link audit 118 页 260 URL 0 断链、Lighthouse CI run 53223928162 成功（24 次全 100/100/100/100），手动触发 now 工作流 run 53223820625 成功并自动提交 `200d523`
- [x] README 自动更新：在 GitHub Profile 仓库 `mmmmh2o/mmmmh2o` 新增 `scripts/sync-notes.mjs` 与 `.github/workflows/sync-notes.yml`（每日 03:00 Asia/Shanghai 定时 + 手动触发，checkout 公开站点仓库读取 `blog/content` 中英文 posts，按日期取最新 3 篇写入 README 的 `LATEST_NOTES_ZH` / `LATEST_NOTES_EN` 标记区块，包含标题、链接与摘要，仅在变化时自动提交）；README 新增「最新笔记 / Latest Notes」区块与全部笔记入口；手动触发 run 53224674613 成功并自动提交 `4f1e356`，run 53224730287 幂等成功（无变化不提交）；GitHub raw README 中英文各 3 条、6 个笔记链接全部 200
- [x] 每日巡检报告：新增 `scripts/daily-inspection.mjs` 与 `.github/workflows/daily-inspection.yml`（每日 05:00 Asia/Shanghai 定时 + 手动触发；检查主站与镜像 19 个 URL 与内容标记、按工作流查询 GitHub Actions 最近运行与时效、运行 link audit 断链检查、每日移动端+桌面端四页 Lighthouse 实测；输出 `inspection-report.json` / `.md` 与 Step Summary，artifact 保留 30 天；健康时正常结束不打扰，有异常退出码 1 标红并触发 GitHub Actions 失败提醒）；本地完整巡检与异常路径验证通过（异常退出码 1）；手动触发 run 53225496333 成功，19/19 站点检查、8 个工作流成功、118 页 260 URL 0 断链、Lighthouse 四页移动+桌面全部 100/100/100/100
- [x] 新项目接入规范 + 自动同步文档：新增 `scripts/scan-project-metadata.mjs` 与 `.github/workflows/scan-projects.yml`（每日 03:30 Asia/Shanghai 定时 + 手动触发；扫描 `mmmmh2o` 公开仓库根目录 `.mmmmh2o.json`，跳过无元数据与已知仓库，校验中英文名/简介、分类、标签、技术栈、Demo、截图、年份；新项目自动下载截图或生成占位 SVG、追加 `scripts/projects-data.json`、插入中英文主页项目卡片、生成中英文详情页与搜索索引、抓取项目统计、按 `generateNote` 自动生成中英文笔记、同步最新笔记并重建 `notes/`，有变化时自动提交）；新增中文文档 `docs/project-metadata.md`（字段表、JSON 模板、从 push 到主页/笔记/镜像更新的完整流程、手动运行与常见问题）与 `docs/project-metadata.example.json`；夹具测试 4 个仓库（2 个新项目、1 个无元数据跳过、1 个无效跳过）验证卡片/详情页/搜索/笔记/Hugo 构建与重复运行幂等；真实工作流 run 53226011529 成功（发现 20 个公开仓库、跳过 11 个已知与 9 个无元数据，无变化不提交）；每日巡检已纳入 `Scan project metadata` 工作流检查
- [x] 博客文章页 TOC 与上一篇/下一篇（PaperMod 自带目录展开显示，上下篇导航可用；相关文章 PaperMod v8 无内置支持）
- [x] 全站链接体检自动化（`scripts/link-audit.mjs` + `.github/workflows/link-audit.yml`：push main 与每日 04:00 Asia/Shanghai 检查，失败标红、输出摘要并上传报告）
- [x] 主页与博客统一外壳（主页移除左侧 sidebar，改用与博客相同的顶部头部卡片 + 主卡片 + 页脚：同一头像/名字/身份标签、同一组「关于/项目/笔记/搜索/归档/标签/联系 + EN/中文」导航与金色下划线高亮；404 同步统一；中英文全页面 390–1440 无溢出、0 报错、外壳计算样式与博客一致）
- [x] Lighthouse 审计与修复（四页移动端/桌面端审计；修复头像比例、侧栏按钮可访问名称、语言切换可访问名称、正文链接下划线；复测四页无障碍 100、最佳实践 100、SEO 100）
- [x] 博客搜索与归档（启用 PaperMod 自带 Fuse.js 搜索、归档页与标签入口，中英文 `index.json` 与搜索/归档/标签页可用，导航高亮与语言互跳正常）
- [x] 根目录统一 404 页面（`404.html`：主页同款暗色 + 金色、头像与中英文文案，回主页/项目/笔记/联系及英文入口；390–1440 无溢出、0 报错，线上不存在路径验证）
- [x] 404 页增强：新增统一搜索框（复用 `unified-search.js` + Fuse.js，搜索项目与笔记，支持 Enter 打开首条、Esc 清空、`?q=` 预填）与推荐链接（CarDesktop / ai-cockpit / mimo-bot、三篇精选笔记及搜索/归档/标签/English search/English homepage 入口）；双语标题与 390–1440 响应式、深浅主题与减少动效适配；Service Worker 缓存版本升至 `mmmmh2o-shell-v2` 刷新预缓存样式；本地/线上 `verify-404` 79/79 项通过、本地/线上 axe 88 scans 0 违规、线上 `verify-shell` 0 功能失败（90 项既有差异）、线上 link audit 118 页 254 URL 0 断链、本地/线上 `verify-pwa` 62/62、Lighthouse CI run 53221244725 成功（移动/桌面各 12 份共 24 次全 100/100/100/100）
- [x] 主页「最新笔记 / Latest Notes」区块（构建时从 Hugo 内容取最新 3 篇中英文对应文章，静态注入作品集下方，链接到文章与全部笔记；GitHub Actions 构建时自动同步）
- [x] 主页与博客视觉统一（博客覆盖 PaperMod header + custom.css：统一暗色/金色变量、头像品牌、关于/项目/笔记/联系 + EN/中文导航、页脚、20px 卡片圆角与 950/900 宽度，中英文 390–1440 回归通过）
- [x] 博客 GitHub Actions 自动构建（push blog/** 或 workflow 时，用 peaceiris/actions-hugo@v3 + Hugo 0.134.3 extended 构建，自动提交 notes/ 并触发 Pages）
- [x] 笔记 / 博客栏目（改用开源 Hugo + PaperMod 重做，独立博客在 /notes/ 与 /notes/en/，主页导航直达；6 篇中英文各 6 篇，均整理自公开仓库真实 README：ax1800pro-build、ai-cockpit、multi-user-browser-v2、CarDesktop、mimo-bot、one_by_one，保留 PaperMod MIT 许可）
- [x] 「等你补充」清单已统一维护在 TODO 与 PUBLISH.md（学校 / 专业、公开邮箱、头像、简历、真实截图；未编造信息，线上仍不展示未提供项）
- [x] 作品集在线体验（bead-gallery 增加在线 Demo + GitHub 源码双链接；新增 FakerClaw 设计克隆卡片，使用真实页面截图、在线 Demo 与仓库链接，中英文同步）
- [x] 项目真实截图（已把拼豆灵感站封面替换为 https://hhomm.online/bead-gallery/ 的真实页面截图；其余项目暂无公开可访问页面，保留原 SVG 封面，不编造）
- [x] 第二轮：结构化数据补全（博客中英文文章 Article / BreadcrumbList JSON-LD，主页中英文 Person + WebSite；本地/线上 0 错误、axe 88 scans 0 违规；`9e1c6a6` → 自动提交 `73fdde1`）
- [x] 第二轮：文章阅读体验（代码块复制按钮、原生 dialog 图片灯箱、TOC 滚动高亮；修复直接打开文章时 reading.js 报错；本地 verify-reading 166/0、线上 52/0、axe 0；`67f23b3` → `b89cc44`）
- [x] 第二轮：每篇文章构建时生成 OG 封面（`scripts/generate-og-covers.mjs` 生成中英文 22 张 1200×630 封面，自定义 OpenGraph/Twitter/JSON-LD 模板输出独立 og:image；Build blog 与 Scan project metadata 自动运行；`d2c5d8e` → `8b44fa6`）
- [x] 第二轮：主页搜索快捷键与键盘提示（`/` 聚焦、`Esc` 清空/退出、`Enter` 打开首条结果，不干扰输入框；本地 58/0、线上 18/0、axe 0；`aa7a65b` → `1510ff4`）
- [x] 第二轮：首次访问语言建议条（按浏览器语言与当前页面语言提示切换，可关闭并记住选择，固定底部避免 CLS、按钮 44px；本地 25/0、线上 14/0、axe 0；`eb6d889` → `8936b13`）
- [x] 第二轮：项目与笔记双向互链（项目详情页「相关笔记」区块 + 文章顶部项目详情入口，兼容 SPA 与镜像前缀；本地/线上 verify-crosslinks 0 错误、axe 0；`10b93da` → `ec64f53`）
- [x] 第二轮：SPA 统一外壳（`assets/js/app-router.js` 使用 fetch + History API + View Transitions 无刷新切换 main/页脚/head 元数据，保留静态 HTML/SEO；支持焦点管理、滚动恢复、404 回退与主题/搜索/阅读/项目索引脚本重初始化；本地 274/0、镜像 106/0、线上 167/167、SPA axe 23/23、Lighthouse 8 次 ≥0.98；`14d727f` → `136a840`）
- [x] 第二轮：全部项目页（`/projects/` 与 `/en/projects/` 共 22 条 GitHub 仓库索引，语言/作品集筛选、Stars/更新时间排序、结果计数与空态；`scripts/sync-github-repos.mjs` + 每日同步；本地 85/0、镜像 18/0、线上 36/0、axe 96 scans 0、Lighthouse 8 次 ≥0.99；`1f8f04c` → `c8b5b39`）
- [x] 第二轮：移动端细节复查（全站 `viewport-fit=cover` 与 `env(safe-area-inset-*)` 安全区；粗指针/窄屏下关键交互控件补齐 ≥44×44px，含导航、页脚、面包屑、Now、项目索引、搜索、TOC/标签/归档/分页与 404 快捷入口；修复主页页脚 GitHub 链接；`verify-mobile-details` 182/0、线上移动端（含镜像）122/0、axe 96 scans 0、Lighthouse 16 次（15 次 1、1 次 0.99）；`7fb0715` → `6572942`）

## 等你补充

- 学校 / 专业（目前线上未展示）
- 公开联系邮箱（目前联系页只有 GitHub 与个人主页）
- 头像（当前使用 GitHub 公开头像）
- 简历 / 经历
- 项目真实截图（如有，可替换当前生成的 SVG 封面）

## 红线

- 不泄露私有仓库（如 TSS）内部细节
- 不编造经历、数据或截图
- 保留模板 MIT 许可证声明
- 不删除已有项目
- 换模板或大改版只给方案，不擅自上线
