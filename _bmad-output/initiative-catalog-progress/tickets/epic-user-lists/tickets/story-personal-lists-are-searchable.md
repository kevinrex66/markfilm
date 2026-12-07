---
id: 3
type: story
title: "Personal lists are searchable"
parent: epic-user-lists
covers: [R2, R3]
after: [2, "4.1"]
refined: true
hitl: false
risk: medium
---

# Personal lists are searchable

## Description

搜索可命中自建片单名称及其中的电影，结果标注所属片单；点击片单结果直接切换到该片单。

## Requirements

1. **片单名称命中** (R2)
   **Given** 用户已登录且拥有名为「周末重看」的片单
   **When** 在搜索框输入「周末」或可跳字匹配的词
   **Then** 结果区出现该片单实体，显示名称、已看 / 总数
   **And** 点击片单结果切换到该片单
   **And** 只检索当前用户自己的片单

2. **片单内电影命中** (R2)
   **Given** 一部电影只在用户的自建片单中
   **When** 搜索其片名/导演/演员
   **Then** 电影出现在跨片单结果中
   **And** 卡片与详情标注「自建」及片单名（与官方片单标注共存、去重）

3. **隐私与隔离** (R3)
   **Given** 其他用户拥有同名或同片单
   **When** 当前用户搜索
   **Then** 他人片单及其成员不出现在结果、建议或计数中

4. **检索态计数与空结果** (R2 / R3)
   **Given** 检索命中自建片单
   **Then** 结果行分别给出「电影 N 部 / 片单 M 个」计数，均按去重口径
   **Given** 无匹配
   **Then** 空状态说明「全站检索无结果」并提供清空入口

5. **移动端** (R3)
   **Given** 390px 视口
   **When** 查看片单结果与电影标注
   **Then** 无横向溢出，片单结果可点击切换

## Boundaries

- Must not change: 官方片单搜索与计数口径；全局记录模型；他人数据不可见。
- 依赖跨片单搜索（`epic-cross-catalog-search` 的 story 1）与选择器（story 2）已交付。
- 不做用户/影评搜索（Phase 2）。

## References

- parent — _bmad-output/initiative-catalog-progress/tickets/epic-user-lists/epic-user-lists.md, Requirements R2/R3
- prd — docs/PRD.md, §6.7 FR-LIST-03, §6.8 FR-DISC-02
- epic — _bmad-output/initiative-catalog-progress/tickets/epic-cross-catalog-search/epic-cross-catalog-search.md
- source — _src/template.html `matchScore` / `update` / `renderTabs`; _src/_worker.js 自建片单读取接口
- design — docs/DESIGN.md, 检索台 / 卷宗 tabs

## Notes

- Decision: 2026-12-07 搜索结果分「电影」与「片单」两类计数，电影按去重口径。
- Decision: 2026-12-07 片单结果点击即切换，不新增片单详情页。
- Assumption: 片单名匹配复用电影搜索的规范化与跳字规则，不引入新排序体系。
