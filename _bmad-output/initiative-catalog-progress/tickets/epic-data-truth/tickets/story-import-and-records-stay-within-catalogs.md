---
id: 1
type: story
title: "Import and records stay within catalogs"
parent: epic-data-truth
covers: [R1]
after: []
refined: true
hitl: true
risk: high
---

# Import and records stay within catalogs

## Description

豆瓣导入只匹配片单并集，不再把片单外的电影带进记录；同时清理线上 147 部片单外电影与 11 条不可见已看记录，使人能看到的进度与库里实际记录一致。

## Requirements

1. **导入范围收紧** (R1)
   **Given** 豆瓣「看过」中的电影不在任何片单成员中
   **When** 用户导入
   **Then** 该片不计入匹配数、不进入预览、不写入记录
   **And** 匹配集合等于 `catalog_items` 的并集（当前 1353 部）
   **And** 片单内电影的导入行为、日期/星级/短评解析不变

2. **孤儿电影清理** (R1)
   **Given** 线上存在 147 部不属于任何片单的 `movies` 行
   **When** 执行清理
   **Then** 先输出 dry-run 清单：可映射到真实条目的、无记录可删的、有记录待决的
   **And** 可映射的按标题 + 年份映射到真实条目；无记录的孤儿行删除；无法映射的由用户逐项决定
   **And** 清理脚本幂等、只做增量变更，不重跑 `schema_v3.sql`

3. **不可见记录处理** (R1)
   **Given** 11 条已看记录挂在片单外电影上（均属 `Kevinrex`）
   **When** 执行清理
   **Then** 能映射的迁移到真实电影并保留日期/评分/短评
   **And** 无法映射的由用户确认后删除或保留为显式豁免
   **And** 结束时 `marks` 中片单外的已看记录 = 0（或与用户确认的豁免清单一致）

4. **安全与回滚** (R1)
   **Given** 清理涉及生产 D1
   **When** 执行前
   **Then** 导出受影响行、给出前后计数与变更清单
   **And** 每步可回滚；删除类操作必须有用户确认（hitl）
   **And** 不触碰片单成员、排名与电影元数据

5. **验收核对** (R1)
   **Given** 清理完成
   **When** 运行验收 SQL
   **Then** 片单外电影 = 0 或等于豁免清单；片单外记录 = 0 或等于豁免清单
   **And** 六片单计数仍为 1000 / 86 / 99 / 71 / 100 / 498
   **And** 页面账号进度与后台 `marks` 去重数一致

## Boundaries

- Must not change: 标记模型、评分/短评字段、登录/会话、导入的用户可见流程（只改匹配范围）。
- 不改变官方片单成员与排名。
- 不重写 PRD（见 `story-docs-match-shipped-code`）。
- Must not: 未经用户确认删除任何用户记录。

## References

- parent — _bmad-output/initiative-catalog-progress/tickets/epic-data-truth/epic-data-truth.md, Requirements R1
- source — _src/_worker.js `/api/import/douban` 匹配查询（`movies` 全表）
- schema — _src/schema_v3.sql `movies` / `catalog_items` / `marks`
- audit — 2026-12-07 线上只读审计：`movies` 1500、片单并集 1353、片单外记录 11
- conventions — AGENTS.md 增量迁移政策

## Notes

- Decision: 2026-12-07 生产清理必须 dry-run + 用户确认（hitl），删除前导出受影响行。
- Decision: 匹配范围改为 `catalog_items` 并集；`movies` 全表不再作为导入依据。
- Assumption: 147 部片单外电影多数是早前榜单解析的重复/占位条目；能按标题 + 年份映射的先映射。
- Assumption: 11 条不可见记录属于测试/个人账号 `Kevinrex`，可按映射或经确认清理。
- Open question: 无法映射的孤儿记录是删除还是保留为显式豁免，由用户在施工时决定；未确认前不删除。
