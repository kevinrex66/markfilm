---
title: 'Docs match shipped code'
type: chore
ticket: '3'
created: '2026-12-07'
status: built
baseline_revision: 'f9fb692d64e20f1504ca77f51be3e7966fcc0029'
route: oneshot
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: []
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** PRD v1.5 与 AGENTS.md 仍把产品描述为「1 个片库 / 1000 部 / SW v4 / tspdt-watchlist 域名」，与当前代码事实矛盾：6 个官方片单（1000 / 86 / 99 / 71 / 100 / 498，并集 1353）、总条目库 1388 部（含 35 部片单外独立影片）、SW v22、`cinefold.pages.dev`、Cinefold 影卷品牌、跨片单检索与评分/短评/个人空间均已上线。

**Approach:** 只做事实同步——修订 PRD 头部与修订记录、FR-LIB-01/05/08、FR-CAT-02、FR-PROG-01、FR-DISC-01、§5.1 旅程计数、§7 路由状态、§11.1 性能数字、§11.2 SW 版本、§13.1 与 §16 当前口径、§17 构建注释、附录 B 联调表述，以及 AGENTS.md 产品描述段；不写新功能叙事，不动 Policy 与命令，构建产物必须字节不变。

</frozen-after-approval>

## Implementation Notes

- oneshot：纯文档改动（约 30 行），逐处事实校正，无代码/构建影响；`index.html`、`movies.json` 哈希与改前一致。
- 审查补丁：§11.1 HTML 体积按字节改为 ~666KB（682,070 bytes，原 565KB 是字符数）；§17 构建注释与 §6.9/附录 B 改为真实数据文件（`doulist_raw` / `lists_resolved.json` / `lists_movies.json`）；构建日志把 `len(out)` 标为 bytes 的既有误标未改（非用户可见）。
- 已知未处理（按 story 边界只记录）：PRD §13.2 仍把「个人评分」列 Phase 2、§13.3 仍把「多片库上线/片库选择器」列 Phase 3、§15 开放问题 3（按片库计算进度）已由实现回答——这三处属规划叙事，story 明确不改 Phase 2 范围，留待后续文档轮次。
- 工单/史诗文件内的「SW v18」等时点快照未改（工作流禁止编辑工单；以本计划与 PRD v22 为准）。

## Verification

- 记录改前哈希：`shasum -a 256 index.html movies.json`；改后重跑 `python3 _src/build_library.py`，两份哈希不变。
- `grep -n "1 个片库 / 1000 部\|缺真实 sids\|当前仅 1 个片库\|tspdt-watchlist.pages.dev\|TSPDT 千部佳片"` 在 docs/PRD.md 与 AGENTS.md 无命中。
- `tspdt-watchlist-v4` 仅保留在 v1.5 修订历史行（历史记录不改写）；§11.2 为 v22。
- 新事实存在：Cinefold 影卷、cinefold.pages.dev、1353、1388、v22。
- 相对改前工作区快照：仅 docs/PRD.md、AGENTS.md 内容变化（其余改动为既有未提交工作，C3）。
