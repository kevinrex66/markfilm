---
title: 'Story 3 — Phase 2 metrics scope'
type: chore
ticket: '3'
created: '2026-11-30'
status: done
baseline_revision: 'edd45d7d4903d70afaaf3b66dcee4d69cc336546'
route: oneshot
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - '{project-root}/docs/PRD.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** PRD §2.3 把 "API p95 < 400ms" 与 MVP 目标并列，§11.1 性能表也列 p95，§12 的 8 个埋点事件没有任何"未实现"标注——而代码中既无埋点也无 p95 采集，MVP 实际只用 Cloudflare 自带统计。

**Approach:** 只改指标归属表述：§2.3 与 §11.1 的 p95 行标为 Phase 2 目标（MVP 不考核），§12 事件表与漏斗标为 Phase 2 实现并写明 MVP 只用 Cloudflare 自带统计；PRD 升 v1.4 并补修订记录。不改 §11.7 成本，不改 Phase 2 功能范围。

</frozen-after-approval>

## Code Map

- `docs/PRD.md:81`（§2.3 表格"质量 | API p95 延迟 | < 400ms"）— 目标列与说明列改为 Phase 2 / MVP 不考核。
- `docs/PRD.md:531`（§11.1 表格"API p95 | < 400ms（D1 查询 < 50ms）"）— 行首标注 Phase 2；其余行不动。
- `docs/PRD.md:597-617`（§12 指标与埋点：12.1 事件表、隐私提示、12.2 漏斗）— 明确 Phase 2 实现，MVP 只用 Cloudflare 自带统计。
- `docs/PRD.md:6`、`:16-23`（文档版本表、修订记录）— v1.3 → v1.4 + 新行。
- 其余 p95/埋点命中：`docs/PRD.md:747` §17.4 监控是当前运维事实（Cloudflare Analytics），不改。
- 不改：§11.7 成本与配额、§2.3/§11.1/§12 之外任何指标口径、Phase 2 功能清单。

## Implementation Notes

- 2026-11-30 实现：PRD v1.3→v1.4 + 修订记录；§2.3 p95 行改为"Phase 2 目标（< 400ms）/ MVP 不考核"；§11.1 p95 行标注 Phase 2；§12 标题下加"标为 Phase 2、MVP 只用 Cloudflare 统计"说明，§12.2 漏斗标 Phase 2；其余指标行未动。
- 验证：`grep -n 'p95'` 仅 §2.3/§11.1/修订记录（均已标 Phase 2）；`grep -n '埋点\|事件'` 均落 §12 或修订记录；v1.4 出现于版本表与修订记录各一次。
- 纯文档改动，无构建/部署动作。

## Review Triage Log

- 2026-11-30 quick review（1 lens）。verdicts：defer 1 新增 / 2 条已记录不重复 / 1 条误指认。
- finding（§11.2 仍写 SW `tspdt-watchlist-v3`，`sw.js:1` 为 v4）→ **defer（已在册）**：不是本次改动引入；story 2 已记入 `deferred-work.md`，评审误称"changed by this diff"（story 3 未触 §11.2）；不重复登记。
- finding（FR-LIB-08/FR-CAT-02/§7 仍写"未读 ?catalog="）→ **defer（已在册）**：story 1 遗留，story 2 已记录；本次未触这些章节。
- finding（p95/埋点标为 Phase 2，但 §13.2 Phase 2 清单无对应交付项，仅 FR-ADMIN-04 为 P2/后续）→ **defer（human decision）**：事实成立；补 Phase 2 交付项会改 Phase 2 功能范围，超出本 story Boundary（"只改指标的归属表述"）。已记 deferred-work，等产品决定是否在 §13.2 增补"埋点与 p95 观测"项。
- finding（隐含指认 §11.2 由本 diff 修改）→ **false**：`git diff HEAD -- docs/PRD.md` 中 §11.2 无改动（v1.2 时期已写 v3）；所引行号来自累计 diff。

## Verification

**Commands:**
- `grep -n 'p95' docs/PRD.md` — expected: 命中行均含 "Phase 2" 或位于 Phase 2 语境（§2.3/§11.1）
- `grep -n '埋点\|事件' docs/PRD.md` — expected: §12 标题与表述均标 Phase 2；无其他位置承诺 MVP 埋点
- `grep -n 'v1\.4' docs/PRD.md` — expected: 版本表与修订记录各有 1 处

**Manual checks:**
- 通读 §2.3/§11.1/§12，确认其他成功指标（注册转化、留存、首屏、海报等）文字未变。

