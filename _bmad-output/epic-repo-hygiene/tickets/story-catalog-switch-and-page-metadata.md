---
id: 1
type: story
title: "Catalog switch and page metadata"
parent: epic-repo-hygiene
covers: [R1, R2]
after: []
refined: true
hitl: false
risk: medium
---

# Catalog switch and page metadata

## Description

页面按 `?catalog=` 选择对应片库渲染，生成的 meta 描述与片库实际总数一致。

## Requirements

1. **默认片库不受参数影响** (R1)
   **Given** 页面没有 `?catalog=` 参数
   **When** 打开站点
   **Then** 显示默认片库的标题、计数与列表
   **And** 默认片库取 `DATA.catalogs` 的第一项

2. **按参数选择片库** (R1)
   **Given** 构建产物的一份临时副本在 `DATA.catalogs` 中注入了第二个片库（fixture 只存在于临时目录，不进仓库）
   **When** 打开该副本的 `?catalog=<第二片库 slug>`
   **Then** kicker 标题、总数与电影列表均来自该片库
   **And** 筛选与搜索只作用于该片库的数据

3. **无效参数回退** (R1)
   **Given** `?catalog=not-a-real-slug`
   **When** 打开站点
   **Then** 回退到默认片库，页面无报错

4. **meta 描述与总数一致** (R2)
   **Given** 片库总数为 1000 部
   **When** 重新构建
   **Then** `index.html` 的 meta description 写出 1000 部
   **And** 不再出现"748 部"字样

5. **移动端无溢出**
   **Given** 390px 宽视口
   **When** 打开带 `?catalog=` 的页面
   **Then** 不出现横向滚动

## Boundaries

- Must not change: 无参数时的默认体验；筛选/排序/搜索的现有行为；登录与标记流程。
- 不接入第二个真实片库的数据；fixture 不提交。

## References

- parent — _bmad-output/epic-repo-hygiene/epic-repo-hygiene.md, Requirements R1/R2
- prd — docs/PRD.md, §6.2 FR-LIB-08, §7 路由
- review — _bmad-output/prd-gap-review-2026-11-30.md, §3
- source — _src/template.html:9,807-824

## Notes

- Decision: 2026-11-30 第二片库仅作验收 fixture：复制产物到临时目录后注入 `DATA.catalogs`，不改仓库生成物、不改构建脚本、不提交。
- 多片库的真实数据、每片单独立计数与跨片单搜索属于 initiative-catalog-progress，不在本 story。
