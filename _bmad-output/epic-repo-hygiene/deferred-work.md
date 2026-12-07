# Deferred work — epic-repo-hygiene

- source_plan: `_bmad-output/epic-repo-hygiene/tickets/story-catalog-switch-and-page-metadata-plan.md`
  summary: Bump `sw.js` `VERSION` to follow AGENTS.md when the shell document changed.
  evidence: `_src/template.html` changed and `index.html` (precached in `sw.js` CORE) was regenerated, but `sw.js` still declares `VERSION = 'tspdt-watchlist-v3'`; AGENTS.md requires incrementing `VERSION` on shell changes or clients keep the old cache. Not fixed here because `sw.js` is outside this task's allowed edit scope (only `_src/template.html`). Impact is limited because navigations are network-first and re-`put` the index on success. Decide before deploy whether to bump.
  resolved: 2026-11-30 user approved; `sw.js` bumped to `tspdt-watchlist-v4`.

- source_plan: `_bmad-output/epic-repo-hygiene/tickets/story-single-api-entry-and-repo-hygiene-plan.md`
  summary: PRD still says the page does not read `?catalog=`, but story 1 implemented the read side.
  evidence: `docs/PRD.md:213` (FR-LIB-08 "页面尚未读取该参数"), `:293` (FR-CAT-02 "缺 ?catalog= 读取端"), `:363` (`/?catalog=<slug>` 🚧) contradict `_src/template.html:495-501`, which parses the param and binds `MOVIES = catalogMovies(ACTIVE_CATALOG)`. Out of this story's allowed PRD sections (§10.2/§16 #8/§17.1).
  resolved: 2026-11-30 story 4 PRD truth pass；FR-LIB-08 / FR-CAT-02 / §7 已改为"读取端已实现，剩余多片单数据归 initiative-catalog-progress"（PRD v1.5）。

- source_plan: `_bmad-output/epic-repo-hygiene/tickets/story-single-api-entry-and-repo-hygiene-plan.md`
  summary: Multi-catalog dropdown count and membership have no data source, so a real second catalog would render the full 1000-item list labeled with the wrong count.
  evidence: `_src/template.html:831` labels options with `catalogMovies(c).length` (falls back to `ALL_MOVIES` because no catalog carries `sids`); `_src/build_library.py:135-140` emits only `count`, and `/api/catalogs` (`_src/_worker.js:197-203`) returns no ids. Story 1 deliberately made `sids` optional ("缺省即全部") and accepted this; currently only 1 catalog exists so no user-visible regression.
  partial: 2026-11-30 story 4 选项计数改用 `c.count`（缺失回退成员数），但选项成员仍回退全库、`sids` 数据源仍缺。
  resolved: 2026-12-07 数据源缺口已消除：`build_library.py` 为 6 个片单输出真实 `sids`/`ranks`，选择器成员与计数不再回退全库。剩余「选择器/结果行/API 三处计数一致性」转入 `initiative-catalog-progress` 的 `epic-data-truth` story 2。

- source_plan: `_bmad-output/epic-repo-hygiene/tickets/story-single-api-entry-and-repo-hygiene-plan.md`
  summary: PRD §11.2 documents Service Worker `tspdt-watchlist-v3` while `sw.js` is v4.
  evidence: `docs/PRD.md:537` vs `sw.js:1` (`tspdt-watchlist-v4`, bumped under the resolved defer above). Not part of this story's PRD sections.
  resolved: 2026-11-30 story 4；PRD §11.2 改为 `tspdt-watchlist-v4`，全文不再出现 v3。

- source_plan: `_bmad-output/epic-repo-hygiene/tickets/story-single-api-entry-and-repo-hygiene-plan.md`
  summary: Rebuilding `index.html` reshuffles tied `DATA.order` entries, producing unrelated diff churn on every build.
  evidence: `_src/build_library.py:72-74` builds counters from `set(...)`, so equal-count ties depend on Python hash randomization; observed first divergence at `order.country[46]` vs HEAD. Pre-existing build behavior, does not affect artifact correctness or the <50 MiB assertion.
  resolved: 2026-11-30 story 4；`build_library.py` 的 `most_common()` 全部替换为显式 `(-count, name)` 排序，`PYTHONHASHSEED=0` 与 `424242` 两次构建 `index.html` 字节一致。

- source_plan: `_bmad-output/epic-repo-hygiene/tickets/story-phase-2-metrics-scope-plan.md`
  summary: PRD now defers API p95 and the 8 analytics events to Phase 2, but §13.2's Phase 2 list has no deliverable for them (only FR-ADMIN-04 运营数据看板, P2 = "后续").
  evidence: `docs/PRD.md:82,532,600` mark Phase 2; `docs/PRD.md:635-643` Phase 2 scope has no analytics/p95 item; `docs/PRD.md:180` defines P2 as later than Phase 2; §17.4 lists only Cloudflare Analytics. Needs product decision whether to add a Phase 2 line item (e.g. 埋点与 p95 观测); out of story 3 boundaries ("只改指标的归属表述").
  open: 2026-12-07 仍待产品决定；当前 initiative-catalog-progress 不包含该项。

- source_plan: `_bmad-output/epic-repo-hygiene/tickets/story-prd-truth-pass-and-deterministic-build-plan.md`
  summary: 片库计数有三个来源（选择器 `c.count`、chip/结果行 `MOVIES.length`、`/api/catalogs` 的 COUNT），真实多片单数据就绪后可能互相矛盾。
  evidence: `_src/template.html:831`（`c.count`）vs `:842-843`/`:852`（`MOVIES.length`）vs `_src/_worker.js:197-203`（COUNT）；`build_library.py` 只发一个 catalog 且 `count = n`，将来扩展多 catalog 时若不逐库重算 count，所有选项会显示全库数。归 initiative-catalog-progress。
  moved: 2026-12-07 6 片单 `sids`/`ranks` 已输出、选择器用真实 `count`；三源一致性收口于 `epic-data-truth` story 2（`story-stats-and-counts-single-source.md`）。

- source_plan: `_bmad-output/epic-repo-hygiene/tickets/story-prd-truth-pass-and-deterministic-build-plan.md`
  summary: insights 文案的"剧情/爱情/喜剧""美国/法国/意大利"标签是硬编码的，计数却取 top2/top3 条目；未来数据出现同分并列时可能把 A 的计数配给 B 的标签。
  evidence: `_src/build_library.py:99-115`；当前数据无并列（类型 779/248/186，国家 472/250/112），仅是潜在风险。
  moved: 2026-12-07 转入 `initiative-catalog-progress` 的 `epic-data-truth` story 2（`story-stats-and-counts-single-source.md`）。

- source_plan: `_bmad-output/epic-repo-hygiene/tickets/story-prd-truth-pass-and-deterministic-build-plan.md`
  summary: 旧的 `_src/build_site.py` 仍有 6 处 `most_common()` 并写同一个 `index.html`/`movies.json`，误跑会用 hash 顺序覆盖可复现产物。
  evidence: `_src/build_site.py:102-105,154-156,180-182`；AGENTS.md 构建链不使用它，其 `rankmap.json` 输入已缺失。建议后续删除或标注废弃。
  resolved: 2026-11-30 user approved; `git rm _src/build_site.py`（无引用，历史可找回）。

- source_plan: `_bmad-output/epic-repo-hygiene/tickets/story-prd-truth-pass-and-deterministic-build-plan.md`
  summary: PRD §6.9 步骤 5"前端片库选择器出现新条目"与附录 B 步骤 5"前端选择器与 `?catalog=` 路由联调"仍把已实现能力写成自动/待做。
  evidence: `docs/PRD.md:305,778` 与 story 4 修正后的 `docs/PRD.md:215/295/365` 不一致；属 spec 文本，留待下次 PRD 修订。
  moved: 2026-12-07 转入 `initiative-catalog-progress` 的 `epic-data-truth` story 3（`story-docs-match-shipped-code.md`）。
