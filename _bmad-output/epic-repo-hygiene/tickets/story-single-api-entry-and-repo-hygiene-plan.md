---
title: 'Story 2 — Single API entry and repo hygiene'
type: chore
ticket: '2'
created: '2026-11-30'
status: done
baseline_revision: 'edd45d7d4903d70afaaf3b66dcee4d69cc336546'
route: oneshot
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - '{project-root}/AGENTS.md'
  - '{project-root}/docs/PRD.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** 仓库存在两个 `/api/health` 入口（`functions/api/health.js` 与 `_src/_worker.js`）、`dist/` 被 git 跟踪、旧站点 841 KB 归档仍入库，AGENTS.md 与 PRD 的部署/验收表述落后于事实。

**Approach:** 删除重复 Functions 入口与旧归档，将 `dist/` 从索引移除并加入 `.gitignore`（本地文件保留），同步 AGENTS.md 与 PRD（升 v1.3，修 §10.2/§16 #8/§17.1），最后本地重建 `dist/` 证明可从零生成。不提交、不部署；部署验证为 hitl。

</frozen-after-approval>

## Code Map

- `functions/api/health.js`（唯一 Functions 文件）— 与 `_src/_worker.js:126-129` 的 `GET /api/health` 行为等价；根目录 `functions/` 不进入 `dist/`，部署（`wrangler pages deploy dist`、`pages_build_output_dir = "dist"`）不加载它。
- `dist/`（当前 1010 个跟踪文件）— 由 `_src/package_dist.py` 生成（先 `rmtree` 再组装，含 <50 MiB 断言）。
- `.待看片库.qoder.site` — 旧 Qoder 站点归档，已被跟踪。
- `.gitignore` — 当前不存在，需新建并写入 `dist/`。
- `AGENTS.md` — bmad:context 块内 Where things are / Running and verifying 两节。
- `docs/PRD.md` — 头部版本表、修订记录、§10.2 现有接口、§16 验收 #8、§17.1 部署。
- 不改：`_src/_worker.js` 路由、`sw.js`、登录/标记/导入；不写 §2.3/§12（story 3 负责）。

## Implementation Notes

oneshot 理由：改动以删除与文档编辑为主（约 30 行文本 + 1 个 `.gitignore`），无新逻辑，机械性高。

- 2026-11-30 实现：`git rm functions/api/health.js` + `git rm ".待看片库.qoder.site"`；`git rm -r --cached dist`（1010 个索引条目，本地文件保留）；新建 `.gitignore`（仅 `dist/`）；空目录 `functions/api`、`functions` 已移除。
- AGENTS.md：Where things are 标注唯一 API 入口与 dist 不入库；Running and verifying 注明干净检出须先构建再部署。
- docs/PRD.md：v1.2→v1.3 + 修订记录；§10.2 单入口说明；§16 #8 改"已清理"；§17.1 补 dist 不入库/部署前重建。
- 构建：先 `rm -rf dist` 再从零跑 build_library → package_dist，输出 `dist: 1000 posters, 1010 files, 33.3 MiB`，断言通过。
- 未提交、未部署；部署验证留 hitl。
- 2026-11-30 用户确认后部署（hitl 完成）：`npx wrangler pages deploy dist --project-name=tspdt-watchlist --branch=main`，生产 https://tspdt-watchlist.pages.dev 。验证 `GET /api/health` → 200 `{"ok":true}`（生产与预览 b9cd960b 均通过），首页 200（432 KB）。

## Review Triage Log

- 2026-11-30 quick review（1 lens）。verdicts：defer 4 组 / low 1（不修，属用户提交决策）。
- finding（PRD FR-LIB-08/FR-CAT-02/§7 仍写"页面未读取 ?catalog="，而 story 1 已在 `_src/template.html:495-501` 实现读取）→ **defer**：story 1 造成的文档漂移，不在本 story 允许改动的 PRD 章节（§6.2/§6.9/§7）；已记 deferred-work。
- finding（多片库下拉用 `catalogMovies(c).length` 代替真实计数；且构建/worker 管线不产出 `sids`，真实第二片库会退化为全量列表）→ **defer**：story 1 显式设计"条目可选 `sids`，缺省全量"且已评审接受；真实目录仅 1 个片库，现状无回归；已记 deferred-work 并注明证据。
- finding（PRD §11.2 仍写 SW `tspdt-watchlist-v3`，`sw.js:1` 已是 v4）→ **defer**：story 1 的 defer 项在用户批准后 bump 了 sw.js，PRD 未同步；不属本 story 章节；已记 deferred-work。
- finding（重建 `index.html` 的 `DATA.order` 并列项顺序受 Python set/Counter 哈希随机化影响，逐次重建有无关 diff 抖动）→ **defer**：`build_library.py` 既有行为，非本次改动引入；不影响产物正确性与 <50 MiB 断言；已记 deferred-work。
- finding（dist 删除已暂存，而 `.gitignore`/`AGENTS.md` 未跟踪，提交暂存集时规则缺失）→ **low，不修**：本任务明确不提交，暂存内容由用户决定（epic C3）；`.gitignore` 已在工作区，用户 `git add` 时随同入库即可；报告中已显式说明该状态。

## Verification

**Commands:**
- `git ls-files | grep -E '^dist/|functions/|待看片库'` — expected: 无输出
- `ls -d dist functions 2>&1` — expected: `dist` 存在，`functions` 不存在
- `python3 _src/build_library.py` — expected: 正常退出，重新生成 index.html/movies.json
- `python3 _src/package_dist.py` — expected: 打印 `dist: ... MiB` 且 <50 MiB 断言通过

**Manual checks:**
- AGENTS.md 部署链路写明"dist 不入库、部署前构建"，API 只指向 `_src/_worker.js`。
- PRD 头部 v1.3 + 修订记录新行；§16 #8 写"已清理"；§17.1 写明重建步骤与 dist 不入库。
- hitl（等用户）：`wrangler pages deploy dist --project-name=tspdt-watchlist --branch=main` 后 `GET /api/health` 返回 `{ok:true}`、站点访问正常。

