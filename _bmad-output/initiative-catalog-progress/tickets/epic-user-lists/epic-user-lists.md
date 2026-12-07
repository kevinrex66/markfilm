---
type: epic
title: "User-built lists"
parent: initiative-catalog-progress
sources:
  - _bmad-output/initiative-catalog-progress/initiative-catalog-progress.md
  - docs/PRD.md
companions: []
after: []
refined: true
risk: medium
---

# User-built lists

## Description

登录用户可创建、重命名、删除私有自建片单，并从档案详情向片单增删电影；自建片单与官方片单一起出现在同一选择器，按全局记录显示「已看 / 总数」，并可被搜索。

## Outcome

用户按自己的主题保存电影集合，切换片单即可查看进度，也能在搜索中找到自己的片单及其中的电影。

## Requirements

- R1 (parent R3): 登录用户可创建、重命名、删除片单，并向片单添加/移除电影；未登录只读。
- R2 (parent R3): 自建片单与官方片单同属「片单」：同一选择器、同一计数规则（全局记录 ∩ 片单成员）、可被搜索。
- R3 (parent R3, measurement): 片单与条目只对所有者可见、可改；390px 宽下管理流程可用。

## Constraints

- C1: 使用既有 `lists` / `list_items` 表，只做增量迁移；不得对线上 D1 重跑 `schema_v3.sql`。
- C2: 本阶段只做私有片单，不做分享/协作；`visibility` 字段保留但不开放。
- C3: 页面只改 `_src/template.html`，API 只改 `_src/_worker.js`，经构建生成。
- C4: 不提交 git，改动留在工作区由用户决定。

## Done when

- 登录用户可创建、重命名、删除片单，并在档案详情添加/移除电影；非所有者无法读取或修改。
- 自建片单出现在统一选择器，显示「已看 / 总数」，计数与全局记录一致。
- 搜索能命中自建片单名称与其电影，结果标注片单。
- 390px 宽下片单创建、添加影片、切换与删除流程可用且无溢出。

## Boundaries

- 不做片单的社区分享、关注与 Feed。
- 不做第三方片单导入。
- 不改变官方片单成员、排名与标记模型。
- Must not change: 登录/密码/会话；豆瓣导入流程；`sw.js` 缓存策略。

## References

- parent — _bmad-output/initiative-catalog-progress/initiative-catalog-progress.md, Requirements R3
- prd — docs/PRD.md, §6.7 FR-LIST-01/02/03, §6.8, §9.2 `lists` / `list_items`
- conventions — AGENTS.md
- design — docs/DESIGN.md, 卷宗 tabs / 档案详情 / 个人空间
- epic — _bmad-output/initiative-catalog-progress/tickets/epic-cross-catalog-search/epic-cross-catalog-search.md（搜索结果与片单标注）
- schema — _src/schema_v3.sql `lists` / `list_items`; _src/_worker.js API 入口

## Notes

- Decision: 2026-11-30 搜索范围包含自建片单。
- Decision: 2026-11-30 官方片库与自建片单统一为“片单”，共用选择器与计数规则。
- Decision: 2026-12-07 自建片单默认且仅私有；上限 30 个/用户、500 部/片单、标题 ≤40 字。
- Decision: 2026-12-07 管理入口放个人空间；添加影片入口放档案详情；删除片单二次确认并级联删除条目。
- Decision: 2026-12-07 搜索集成依赖 `epic-cross-catalog-search` 的检索态与片单标注；本 epic 排在其后，3.3 再依赖 3.1/3.2。
- Assumption: `lists` / `list_items` 现有列（`title`、`visibility`、`position`、`note`）足够，无需加列；若施工发现缺口，走增量迁移。
