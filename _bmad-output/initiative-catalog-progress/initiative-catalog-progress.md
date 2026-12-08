---
type: initiative
title: "List progress, search and user lists"
parent: ""
sources:
  - docs/PRD.md
  - _bmad-output/prd-gap-review-2026-11-30.md
  - AGENTS.md
companions: []
after: []
risk: high
status: in-progress
---

# List progress, search and user lists

## Description

产品已从单一 TSPDT 片库演进为 Cinefold 影卷：6 个官方片单共享一份全局电影库与一套全局「记录」；评分、短评、豆瓣导入与个人空间均已上线。本 initiative 按代码事实收口已交付的「片单切换与各片单进度」，只保留三块真实未交付能力：跨片单统一检索、用户自建片单、数据与文案事实一致。

## Outcome

用户在同一片单选择器里切换官方片单与自建片单，看到各自的已看进度；记录一次、处处计数；一个搜索框能跨片单找到电影；页面上的数字、记录和文档不再与数据源脱节。

## Requirements

- R1 (PRD §6.2/§6.3/§9.2/§15 #3; 用户 2026-11-30; 2026-12-07 代码审计确认已交付): 标记以电影为唯一源（user+movie，全局唯一），不按片单复制；每个官方片单显示自己的列表与已看计数；顶部显示去重后的总已看数。
- R2 (PRD §6.8; 用户 2026-11-30; 未交付): 搜索框可跨所有片单检索电影，结果去重并标注所属片单。
- R3 (PRD §6.7/§6.8; 用户 2026-11-30; 未交付): 用户可创建并维护自建片单；自建片单与官方片单同属「片单」，出现在同一选择器并显示各自已看计数，且可被搜索。
- R4 (代码审计 2026-12-07; 未交付): 页面上的记录、计数、统计与文档由同一份代码事实推导：总条目库是唯一电影源，片单只是选取，完整电影即使未被片单收录也可被搜索/记录；不完整/重复/占位条目按数据质量清理；无「库里有、界面无」的有效记录；计数与统计单源；PRD/AGENTS 与已上线事实一致。

## Constraints

- C1: 结构变更只能增量迁移，不得对线上 D1 重跑 `schema_v3.sql`（AGENTS.md）。
- C2: 页面改动只改 `_src/template.html` 并经 `build_library.py` 生成（AGENTS.md）。
- C3: 不提交 git，改动留在工作区由用户决定。
- C4: 无测试框架；验收在浏览器手动完成，移动端按 390px 检查。

## Done when

- R1：同一部电影在多个官方片单只产生一条记录；切换片单后列表与该片单的「已看 / 总数」正确；账号区总数为去重总数。（2026-12-07 已达成）
- R2：搜索非当前片单的电影可命中，结果去重并显示所属片单；无结果/多结果状态清晰；390px 宽无横向溢出。
- R3：登录用户可创建、重命名、删除自建片单并增删电影；自建片单进入统一选择器、显示「已看 / 总数」、可被搜索。
- R4：完整独立电影即使不属于任何片单也可被搜索/记录；不完整/重复/占位条目按数据质量清理；不存在「库里有、界面无」的有效记录；选择器/结果行/API 计数一致；统计标签由数据生成；PRD/AGENTS 与代码事实一致。
- `tickets.py status` 无 unrefined epic、blocked 或 problems。

## Boundaries

- 不做影评、关注、Feed、通知等社区功能。
- 不做第三方榜单自动接入；片库数据仍由脚本/手工导入。
- 不做服务端全文检索；搜索沿用现有前端匹配规则。
- 自建片单本阶段只做私有片单，不做分享/协作。
- 不改登录、注册与豆瓣导入的用户可见流程（R4 只修正导入的匹配范围）。
- Must not change: 密码与会话方案；`sw.js` 缓存策略。

## References

- prd — docs/PRD.md, §6.2/§6.3/§6.7/§6.8/§9.2/§15 #3
- review — _bmad-output/prd-gap-review-2026-11-30.md, §3
- conventions — AGENTS.md
- code — _src/template.html (`setCatalog` / `update` / `renderProfile`), _src/build_library.py (`build_catalogs`), _src/_worker.js (`/api/marks` / `/api/import/douban`), _src/schema_v3.sql (`lists` / `list_items`)

## Notes

- Decision: 2026-11-30 每个片库独立标记，顶部显示去重总标记数。（已被同日“标记源全局唯一”决策取代）
- Decision: 2026-11-30 搜索同时覆盖跨片库电影与自建片单。
- Decision: 2026-11-30 存量 261 条标记复制到所有片库。（已取消：标记不复制）
- Decision: 2026-11-30 标记源全局唯一（user+movie）：每个片单显示命中已看计数，切换片单只改列表与计数，不改标记；顶部为去重总数。
- Decision: 2026-11-30 PRD §9.2 与 AGENTS.md 的“标记跨片库共享”约定保留，epic 1 不再改写它们。
- Decision: 2026-11-30 官方片库与自建片单统一为“片单”：同一选择器、同一计数规则、都可被搜索。
- Decision: 2026-11-30 排期在 epic-repo-hygiene 之后；active_initiative 暂保持 epic-repo-hygiene。
- Decision: 2026-11-30 方案 A：合并为 2 个 epic；跨库搜索并入 epic-per-catalog-marks（覆盖 R2），refine 时切成该 epic 的第 2 个 story。
- Decision: 2026-11-30 本 initiative 的 epic 1 负责改写 PRD §9.2 与 AGENTS.md 中“标记跨片库共享”的约定。
- Decision: 2026-12-07 代码为准重规划：R1 已由线上代码交付（6 个片单的真实 `sids`/`ranks`、按片单已看计数、去重总数），`epic-per-catalog-marks` 以 done 收口，不补历史 story；R2 拆为独立 `epic-cross-catalog-search`。
- Decision: 2026-12-07 产品形态收敛为「官方片单 + 私有自建片单」共用一个选择器；计数一律为「全局记录 ∩ 片单成员」；不新增服务端全文检索。
- Decision: 2026-12-07 新增 `epic-data-truth` 承接代码审计发现的真实缺口：主库覆盖、数据质量、计数/统计单源、PRD 事实对齐。
- Decision: 2026-12-07 评分/短评、豆瓣导入增强、个人空间、PWA v18 等已上线能力不在本 initiative 补历史工单，按 delivered 记录。
- Parked: PRD 的叙事级改版（背景、旅程、Phase 2 规划）不做；只做 `epic-data-truth` 中的事实同步。
- Source conflict: PRD v1.5 头部仍写「1 个片库 / 1000 部」、FR-LIB-08 仍标 🚧、§11.2 写 SW v4；代码已是 6 片单 / 1353 部、SW v18。由 `epic-data-truth` 的文档 story 修正。
