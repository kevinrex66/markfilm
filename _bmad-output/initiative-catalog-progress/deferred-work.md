# Deferred work

- source_plan: _bmad-output/initiative-catalog-progress/tickets/epic-data-truth/tickets/story-stats-and-counts-single-source-plan.md
  summary: 检索态「已看」空结果且无任何命中记录时，空态文案误称用户“还没有任何观看记录”。
  evidence: `_src/template.html` `update()` 以查询口径的 `watchedScope === 0` 触发该分支；登录态 + 1 条记录 + 查询只看未看片可复现。该行为来自已交付的跨片单检索 story，非 story2 引入；修复应改空态文案分支与检索 story 的口径。

- source_plan: _bmad-output/initiative-catalog-progress/tickets/epic-data-truth/tickets/story-stats-and-counts-single-source-plan.md
  summary: `catalogMovies()` 对空 `sids` 回退为全库，空自建片单会显示 1388 部而非空态。
  evidence: `_src/template.html` `catalogMovies` 末尾 `return set.size ? ALL_MOVIES.filter(...) : ALL_MOVIES;` 为既有实现；epic-user-lists story 2 的 verify 已含「空片单有空状态」，届时需把该回退改为空集合并在空态中呈现。

- source_plan: _bmad-output/initiative-catalog-progress/tickets/epic-data-truth/tickets/story-stats-and-counts-single-source-plan.md
  summary: 仓库跟踪了构建缓存（`.wrangler/tmp/*.js.map`、`_src/__pycache__/*.pyc`），每次构建都会弄脏工作区并膨胀 diff。
  evidence: `git status` 显示两者为已跟踪且被构建修改；`.gitignore` 仅忽略 `dist/`。属仓库卫生问题，与 story2 代码无关，需单独清理跟踪并补忽略规则。

- source_plan: _bmad-output/initiative-catalog-progress/tickets/epic-data-truth/tickets/story-docs-match-shipped-code-plan.md
  summary: PRD §13.2/§13.3/§15 仍有已交付能力被写作 Phase 2/3 未来项或开放问题（个人评分、多片库上线、按片单计算进度）。
  evidence: FR-MARK-04、FR-LIB-08、FR-CAT-02 均已标 ✅ 且线上可用；story3 边界明确「不改 Phase 2 范围、不新增功能规划」，留待后续文档轮次统一校正。

- source_plan: _bmad-output/initiative-catalog-progress/tickets/epic-data-truth/tickets/story-stats-and-counts-single-source-plan.md
  summary: `fullTitle()` 对「拉丁/多文字开头 + 中文」的片名不能优先中文（如 `La La Land 爱乐之城` → `La`）。
  evidence: `_src/template.html` 以首个「空白 + 拉丁」切段；已实证上述输出与 `Amélie 天使爱美丽` 原文返回、`伊凡雷帝2 Иван Грозный…` 保留俄文段。当前六卷「评分最高」前三名未触发；建议改为取首个含 CJK 的词段。

- source_plan: _bmad-output/initiative-catalog-progress/tickets/epic-data-truth/tickets/story-master-library-search-coverage-plan.md
  summary: 35 部片单外独立影片的海报 `posters/*.webp` 仍未纳入版本控制，未来仅提交已跟踪文件会漏掉并导致海报 404。
  evidence: `git ls-files posters` 为 1353 条，目录实际 1388 条；部署从工作区打包不受影响，但提交时需纳入这 35 个文件。

- source_plan: `_bmad-output/epic-personal-profile/tickets/story-favorites-shelf-plan.md`
  summary: epic 收口时统一同步 DESIGN.md 与 PRD（喜欢行与 favorites 字段、昵称术语、用户名 ASCII 规则、密码合成规则、个人空间头部文案与头像尺寸）
  evidence: 这些为用户 2026-12-08/09 直接裁定的 UI/API 变更，文档同步按 epic C5 约定集中在收口完成；当前代码是唯一事实源。
