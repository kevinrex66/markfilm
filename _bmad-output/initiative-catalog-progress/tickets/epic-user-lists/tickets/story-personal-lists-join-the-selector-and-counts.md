---
id: 2
type: story
title: "Personal lists join the selector and counts"
parent: epic-user-lists
covers: [R2, R3]
after: [1]
refined: true
hitl: false
risk: medium
---

# Personal lists join the selector and counts

## Description

自建片单进入与官方片单相同的卷宗选择器，切换后显示该片单的电影与「已看 / 总数」；计数由全局记录与片单成员推导。

## Requirements

1. **选择器出现** (R2)
   **Given** 用户已有自建片单并登录
   **When** 页面渲染片单选择器
   **Then** 官方片单之后出现「自建」分组，逐项显示片单名与成员总数
   **And** 未登录或没有自建片单时不显示空分组

2. **切换与深链** (R2)
   **Given** 用户点击自建片单
   **When** 页面切换
   **Then** 列表、卷面标题与计数切换为该片单，`?list=<id>` 写入 URL
   **And** 刷新或前进/后退可恢复该片单
   **Given** `?list=<id>` 不存在或不属于当前用户
   **Then** 回退默认官方片单并提示

3. **计数口径** (R2)
   **Given** 自建片单含 N 部电影，其中 W 部在全局记录中为已看
   **When** 渲染计数
   **Then** 显示 W / N，且与已看/未看筛选结果一致
   **And** 账号区总数仍是全库去重总数，不因片单切换变化
   **And** 卷面统计卡片按该片单成员重算，口径与官方片单一致

4. **空片单** (R2 / R3)
   **Given** 自建片单没有任何电影
   **Then** 列表区显示空状态与「去馆藏添加影片」入口
   **And** 选择器计数显示 0 / 0

5. **移动端** (R3)
   **Given** 390px 视口
   **When** 切换自建片单与查看计数
   **Then** 选择器横向滚动可用，列表与计数无横向溢出

## Boundaries

- Must not change: 官方片单成员与排名、全局记录模型、账号区总数口径。
- 搜索中的片单实体与检索态计数：`story-personal-lists-are-searchable`。
- 不做片单分享或公开访问。

## References

- parent — _bmad-output/initiative-catalog-progress/tickets/epic-user-lists/epic-user-lists.md, Requirements R2/R3
- prd — docs/PRD.md, §6.7 FR-LIST-02/03, §6.8
- design — docs/DESIGN.md, 卷宗 tabs / 卷面 Hero / 台账
- source — _src/template.html `setCatalog` / `renderTabs` / `update` / `applyCatalogChrome` / `renderAccount`
- data — _src/_worker.js 自建片单读取接口（story 1）

## Notes

- Decision: 2026-12-07 自建片单使用 `?list=<id>` 深链，官方片单继续用 `?catalog=<slug>`。
- Decision: 2026-12-07 计数公式统一为「全局记录 ∩ 片单成员」，与官方片单一致。
- Assumption: 选择器分组沿用现有 `vol-group` 样式，不新增导航层级。
