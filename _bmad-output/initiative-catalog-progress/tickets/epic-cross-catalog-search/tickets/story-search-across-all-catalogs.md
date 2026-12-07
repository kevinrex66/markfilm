---
id: 1
type: story
title: "Search across all catalogs"
parent: epic-cross-catalog-search
covers: [R1, R2]
after: []
refined: true
hitl: false
risk: medium
---

# Search across all catalogs

## Description

搜索词非空时，首页结果网格跨 6 个官方片单检索电影并按电影去重；卡片与详情标注所属片单。清空搜索恢复当前片单浏览。

## Requirements

1. **触发与恢复** (R1)
   **Given** 用户停留在任一片单，搜索框为空
   **When** 输入至少一个搜索词
   **Then** 结果改为全部官方片单的去重匹配集，结果行显示「全站检索」
   **And** 清空搜索词后恢复当前片单的列表、计数与结果行

2. **匹配与排序** (R1)
   **Given** 搜索词只匹配非当前片单中的电影
   **When** 渲染结果
   **Then** 该电影出现在结果中
   **And** 匹配沿用现有 title/director/cast/genres/countries/year 字段权重与跳字容错
   **And** 有搜索词时默认按相关度排序；用户选择其他排序时在结果集内排序

3. **片单标注与去重** (R1)
   **Given** 一部电影属于 2 个以上片单
   **When** 它出现在搜索结果中
   **Then** 结果中只出现一次
   **And** 卡片显示 1–2 个所属片单短标（超出以「+N」折叠）
   **And** 详情弹窗列出全部所属片单与该片在各片的卷内名次

4. **名次口径** (R1)
   **Given** 结果电影在 TSPDT 1000 中有排名
   **Then** 卡片名次显示 TSPDT 卷内名次
   **Given** 电影不在 TSPDT 但在其他官方片单中
   **Then** 卡片名次显示所属片单中最靠前的卷内名次，并带该片单短标

5. **筛选口径** (R2)
   **Given** 检索态
   **When** 用户切换已看/未看或类型/年代/国家/导演筛选
   **Then** 筛选作用于跨片单结果的电影属性与全局记录
   **And** 结果行计数等于筛选后的去重匹配数
   **And** 统计卡片与图表仍按当前片单口径渲染，不随搜索变化（结果行注明检索范围）

6. **空结果与移动端** (R2)
   **Given** 检索无匹配
   **Then** 空状态说明「全站检索无结果」并给出清空搜索的入口
   **Given** 390px 视口
   **Then** 搜索框、片单短标、结果行无横向溢出

## Boundaries

- Must not change: 搜索词为空时的片单浏览、筛选、排序、记录流程；现有搜索评分与防抖行为。
- 不新增 API 或服务端全文检索。
- 不搜索自建片单或片单实体（见 `epic-user-lists`），不搜索用户/影评（Phase 2）。

## References

- parent — _bmad-output/initiative-catalog-progress/tickets/epic-cross-catalog-search/epic-cross-catalog-search.md, Requirements R1/R2
- prd — docs/PRD.md, §6.2 FR-LIB-05, §6.8 FR-DISC-01
- design — docs/DESIGN.md, 检索台 / 档案卡 / §4.4 / §4.5
- source — _src/template.html `update` / `filtered` / `pass` / `matchScore` / `cardHTML` / `openDetail`
- data — _src/build_library.py `build_catalogs`（`sids` / `ranks`）

## Notes

- Decision: 2026-12-07 无额外「本卷 / 全站」开关；空词 = 当前卷，有词 = 全站。
- Decision: 2026-12-07 统计卡片与图表不随检索变化，避免检索态出现第二套统计口径。
- Assumption: 片单短标使用现有卷名简称（TSPDT / 金棕榈 / 奥斯卡 / 金狮 / S&S / Letterboxd），不新增文案体系。
