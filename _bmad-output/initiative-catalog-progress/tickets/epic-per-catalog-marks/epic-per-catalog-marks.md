---
type: epic
title: "List switching and per-list progress"
parent: initiative-catalog-progress
sources:
  - _bmad-output/initiative-catalog-progress/initiative-catalog-progress.md
  - docs/PRD.md
companions: []
after: []
refined: true
risk: medium
status: done
---

# List switching and per-list progress

## Description

已在线上：一份全局电影库上并列 6 个官方片单，页面按 `?catalog=` 切换列表、卷面统计与卷内名次；每个片单从同一套全局记录派生自己的已看计数，账号区显示去重总数。本 epic 以「已交付」收口，不保留 story；跨片单搜索拆至 `epic-cross-catalog-search`。

## Outcome

用户切换片单即可看到该片单的真实列表与进度，同一部电影的记录只写一次、处处计数。

## Requirements

- R1 (parent R1): 全局电影库与 6 个官方片单可切换；片单成员由构建输出的 `sids` 定义，卷内名次由 `ranks` 定义；每个片单的已看计数由全局记录派生；顶部总数为去重总数。

## Constraints

- C1: 不得按片单复制记录；`marks` 仍为 user+movie 唯一。
- C2: 页面只改 `_src/template.html`，经 `build_library.py` 生成。
- C3: 不提交 git，改动留在工作区由用户决定。

## Done when

- 6 个官方片单在构建产物中各带真实 `sids` 与 `ranks`（1000/86/99/71/100/498）。
- `?catalog=<slug>` 切换列表、卷面统计、卷内名次；无参数或无效值回退默认片单。
- 当前片单的已看/未看计数、账号区去重总数与全局记录一致。
- 390px 宽下切换与计数无溢出。

## Boundaries

- 跨片单搜索：`epic-cross-catalog-search`。
- 自建片单：`epic-user-lists`。
- 数据清理与统计单源：`epic-data-truth`。
- Must not change: 登录与记录写入模型；`sw.js` 缓存策略。

## References

- parent — _bmad-output/initiative-catalog-progress/initiative-catalog-progress.md, Requirements R1
- prd — docs/PRD.md, §6.2 FR-LIB-05/FR-LIB-08, §6.3, §6.4, §9.2
- conventions — AGENTS.md, 「标记以豆瓣 sid 为键（movie_id），跨片库共享」
- source — _src/build_library.py `build_catalogs`; _src/template.html `setCatalog` / `update` / `renderAccount` / `renderProfile`

## Notes

- Delivered: 2026-12-07 代码审计确认 R1 已上线：构建输出 6 个片单的 `sids`/`ranks`；`setCatalog` 切换列表、统计与 URL；`update` 的 `watchedInCat` 提供当前片单已看计数；`renderAccount` 的 `watchedAll` 提供去重总数；`renderProfile` 的 `profCats` 提供 6 卷各自进度。此前 Notes 记载的「build 只输出 count、缺 sids」缺口已不存在。
- Decision: 2026-12-07 R2 跨片单搜索拆为独立 `epic-cross-catalog-search`；本 epic 以已完成收口，不补历史 story。
- Decision: 2026-11-30 标记源全局唯一，片单只做已看计数；此前“每片库独立标记 + 261 条复制”的决策已取消。
- Decision: 2026-11-30 PRD §9.2 与 AGENTS.md 的全局标记约定保留，本 epic 不改写。
- Source conflict: PRD v1.5 仍写「1 个片库 / 1000 部」与「缺真实 sids」；代码已是 6 片单 / 1353 部。事实对齐见 `epic-data-truth`。
