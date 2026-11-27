# 搜索图片审计（2026-11-27）

## 修改前确认的事实

- 基准：main / origin/main / 远程默认分支 main 均为 `96cc59f56090c5b3feb8cba4e73fd86876d84cb7`，实际 fetch 成功，工作区干净。正式站 `/api/version` 独立返回相同提交。
- 技术栈：静态 HTML、内联游戏脚本、Node 内容生成器、Cloudflare Worker Assets。`build-content.mjs` 从 Markdown 生成文章和模式页；`build-dist.mjs` 仅复制白名单文件和一级页面。没有现有 CI 配置；图片须纳入发布目录。
- 38 个页面均无正文 img。现有 HTML 棋盘示例和交互棋盘对读者有用，但不是标准图片资源。
- 全站 OG / Twitter 共用 1200×630 宣传图（尺寸属实），图中文字多、旗标字体缺字，不能具体解释多数文章主题。Article / WebPage 未声明代表图。
- 页面没有 robots 图片预览指令；robots.txt 允许抓取。未发现源码中有图片 noimageindex、预览环境或 404 的专用索引规则；Worker 直接返回静态资源响应，本次不改变这些响应限制或错误状态处理。
- 正式旧图片匿名 GET 为 200、image/png，无 X-Robots-Tag；这只确认该次访问可用，不等于 Google 已抓取或索引。

## 不能据此得出的结论

无 GSC 抓取证据证明某一标记缺失导致搜索结果无图；未验证 Google 当前如何为具体查询选择缩略图。图片选取是自动化行为，补充图片和元数据不保证缩略图出现，也不承诺点击率改善。1200px 不是普通搜索缩略图的统一门槛。

## 选图决策（修改前）

使用原创、明确标注为示意图的八邻格、1-2-1、50/50、连开与密度对比，复用到主题匹配的规则和推理文章。实际游戏截图只来自浏览器运行中的本站，作为通用社交回退图；不把推理示意图伪装为产品截图。不在游戏操作前放大图。没有合适素材的页面保留正文，逐项记录缺口；不采购、不生成虚假界面。

## 官方依据

观察日期 2026-11-27，通过浏览器核验：

- https://developers.google.com/search/docs/appearance/google-images （页面更新 2026-03-03 UTC）：标准 img、上下文、准确 alt、压缩与响应式图片；代表图可通过 OG 和适用结构化数据表达，选择仍由 Google 自动完成。
- https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag （页面更新 2026-03-25 UTC）：large 允许较大预览；未设置仍可能显示默认预览；合并规则时更严格限制优先。

实施和验收记录将在完成后附于本文件。

## 实施与本地验收

- 18 个指南正文已加入代表图：规则/旗标/初学错误/术语、定式/策略/速查/逻辑/获胜/免猜解释、50/50/概率、连开/控制/速度、难度/雷密度、首击。素材为五张原创解释图和一张真实开局截图，PNG 约 20–31 KB，JPEG 约 34 KB；原图分别为 720×480 和 960×610，未放大。
- 38 个页面的 OG/Twitter 均从清单生成；有正文代表图的页面同时提供适用 Article.image 或 WebPage.primaryImageOfPage。无图页面使用准确描述的通用社交截图，不宣称为该模式/文章专属截图。缺口与替换条件逐页见 `image-manifest.json` 的 gaps；法律/联系文本不强制配图。
- 标准 img、真实宽高、alt、图注、正文答案后的位置、懒加载与响应式样式已生效。38 个公开页面允许 large 预览；没有新增 index/follow，Worker、robots.txt 及错误响应处理未改动。文章日期与 Markdown 正文未批量刷新。
- `node build-dist.mjs` 现在统一生成内容、应用图片计划、复制 images 并校验。图片检查覆盖真实文件尺寸/格式/体积、来源/版权记录、38 页计划或缺口、正文/OG/Twitter/schema 一致、发布产物一致、索引限制保留、重复转换稳定性与 1-2-1/50-50 的约束枚举。
- 已通过：test-images、test-content、test-ui、test-worker、test-regressions、test-new-modes、test-mode-audit（包括 49 组模式切换）。此批未改变游戏逻辑，不把这些检查称为搜索效果测试。
- 真实浏览器：实际 innerWidth×innerHeight 为 320×740（18 页全部检查；调整位置的 4 页复查）、1280×900（六类素材各一页）、390×844（50/50 页面目视复查）。受检图片全部加载，无整页横向溢出；小屏图注补全图内推理与限制。不是手机真机触控测试。
- `IMAGE_PUBLISHING.md` 固化规则，AGENTS.md 引用。发布采用本批提交的完整 SHA 注入 RELEASE_COMMIT；发布是否成功必须以该次命令、正式 `/api/version`、页面和图片验证为准，不以本文件推断。正式核验与截图在本次任务交付中提供。
