---
type: epic
title: "Cross-catalog search"
parent: initiative-catalog-progress
sources:
  - _bmad-output/initiative-catalog-progress/initiative-catalog-progress.md
  - docs/PRD.md
companions: []
after: []
refined: true
risk: low
---

# Cross-catalog search

## Description

首页搜索框在输入关键词时跨 6 个官方片单检索同一份全局电影库，结果按电影去重并标注所属片单；清空搜索回到当前片单浏览。服务端不新增接口，沿用现有前端匹配与排序规则。

## Outcome

用户不必逐卷切换就能找到任意片单里的电影，并一眼看出它属于哪些片单。

## Requirements

- R1 (parent R2): 搜索词非空时检索全部官方片单的电影（去重），结果标注所属片单；清空后恢复当前片单。
- R2 (parent R2, measurement): 结果计数等于去重后的匹配数；无结果与多结果状态清晰；390px 宽无横向溢出。

## Constraints

- C1: 沿用 `_src/template.html` 的 `normText`/`tokenScore` 匹配规则，不引入服务端全文检索。
- C2: 不改记录、登录、导入的现有行为；搜索是只读视图。
- C3: 页面改动只改 `_src/template.html` 并经 `build_library.py` 生成。
- C4: 不提交 git，改动留在工作区由用户决定。

## Done when

- 搜索只属于非当前片单的电影能命中，结果卡片显示所属片单。
- 同一部电影出现在多个片单时，结果只出现一次且显示多个片单标记。
- 清空搜索恢复当前片单的列表与计数。
- 已看/未看与类型/年代/国家/导演筛选在检索态仍可用且口径一致。
- 390px 下搜索、徽标与结果行无横向溢出。

## Boundaries

- 搜索自建片单与片单实体：`epic-user-lists`。
- 搜索用户、影评：PRD Phase 2，不在本 epic。
- 无搜索词时的浏览、筛选、排序体验不变。
- Must not change: 统计卡片与图表在检索态维持当前片单口径。

## References

- parent — _bmad-output/initiative-catalog-progress/initiative-catalog-progress.md, Requirements R2
- prd — docs/PRD.md, §6.8 FR-DISC-01/FR-DISC-02, §6.2 FR-LIB-05
- design — docs/DESIGN.md, 检索台、档案卡、§4.4 注记 / §4.5 图表
- source — _src/template.html `update` / `filtered` / `pass` / `matchScore`; _src/build_library.py `build_catalogs`

## Notes

- Decision: 2026-12-07 搜索词非空即自动进入「全站检索」，不新增范围开关；清空即回当前卷。
- Decision: 2026-12-07 检索态统计卡片与图表保持当前片单口径，结果行注明「全站检索」，避免统计随搜索漂移。
- Decision: 2026-12-07 结果卡片名次优先 TSPDT；非 TSPDT 电影显示所属片单的卷内名次并带片单标记。
