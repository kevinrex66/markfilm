---
id: 1
type: story
title: "Master library search coverage"
parent: epic-data-truth
covers: [R1]
after: []
refined: true
hitl: true
risk: high
---

# Master library search coverage

## Description

总条目库是唯一电影源；一部数据完整的电影即使没有被任何片单收录，也必须能被搜索、打开和记录。把已有标记但不在片单里的有效电影纳入前端主库，并按数据质量（而不是片单归属）清理错误、重复、占位或非电影条目。

## Requirements

1. **主库包含独立电影** (R1)
   **Given** 一部数据完整的电影不属于任何片单
   **When** 构建前端主库
   **Then** 它出现在 `DATA.movies`，可被全站搜索、打开详情并记录
   **And** 卡片编号为 `CF-<sid>`，不显示片单徽标（它与任何片单无归属）
   **And** 详情不显示片单归属或卷内名次

2. **已有记录可见** (R1)
   **Given** 线上存在 11 条已看记录挂在片单外的有效电影上（如《机器人之梦》《海上钢琴师》）
   **When** 完成主库覆盖
   **Then** 这些电影可被搜索到，个人空间片目/日志/统计可见对应记录
   **And** 不删除任何有效记录

3. **数据质量分类** (R1)
   **Given** 147 条片单外条目中既有真实电影，也有 `Magnolia 2006`、`Memento 1967` 这类错误/占位条目，还可能混入剧集
   **When** 执行分类
   **Then** 先输出 dry-run 清单：真实电影、重复条目、错误/占位条目、非电影条目
   **And** 真实电影纳入主库；错误/占位/重复/非电影条目按数据质量规则排除或修正
   **And** 不做「不在片单就删除」的批量操作；任何删除/合并须用户确认（hitl）

4. **导入与主库一致** (R1)
   **Given** 豆瓣「看过」中的电影在有效主库内但不在任何片单
   **When** 用户导入
   **Then** 该片可被匹配、记录并在搜索/个人空间可见
   **Given** 电影不在有效主库（不存在、重复或占位）
   **Then** 导入不写入该类记录

5. **片单不受影响** (R1)
   **Given** 六个官方片单
   **When** 主库扩容
   **Then** 每个片单的成员与计数不变（1000 / 86 / 99 / 71 / 100 / 498）
   **And** 片单仍是总库的选取，不是电影的唯一来源

6. **验收与移动端** (R1)
   **Given** 完成主库覆盖
   **When** 搜索《机器人之梦》《海上钢琴师》
   **Then** 均能命中、打开、记录；个人空间可见
   **And** 片单外错误条目不出现在搜索
   **And** 390px 下结果卡、详情、个人空间无横向溢出

## Boundaries

- Must not change: 六片单成员与计数、标记模型、评分/短评/登录/导入的用户可见流程（只改导入匹配集）。
- 不按片单归属删除任何电影或用户记录。
- 不做社区、推荐、PRD 叙事改版。
- 不重跑 `schema_v3.sql`；清理走增量迁移与脚本。
- Must not: 未经用户确认删除或合并数据。

## References

- parent — _bmad-output/initiative-catalog-progress/tickets/epic-data-truth/epic-data-truth.md, Requirements R1
- source — `_src/build_library.py` `add_list_movies`（目前只收 `keep` 中的片单 sid）
- source — `_src/_worker.js` `/api/import/douban`（当前按 `movies` 全表 1500 匹配）
- data — `_src/lists_movies.json`（858 部候选，147 部未被任何片单引用）
- data — _bmad-output/initiative-catalog-progress/tickets/epic-data-truth/dry-run-master-library-147.csv（2026-12-07 dry-run 明细）
- audit — 2026-12-07 线上只读审计：`movies` 1500、片单并集 1353、片单外有效记录 11
- conventions — AGENTS.md 增量迁移政策

## Notes

- Decision: 2026-12-07 用户裁定：电影只要数据完整，不被片单收录是正常的；主库与搜索不应以片单归属为前提（用户原话）。
- Decision: 2026-12-07 旧措辞「孤儿电影/片单外清理」作废；本 story 改为主库覆盖与数据质量分类。
- Decision: 2026-12-07 不删除 11 条有效记录；把对应电影纳入主库使其可见。
- Assumption: 147 条中字段完整不等于数据正确（如 `Magnolia` 2006、`Memento` 1967 明显错误）；分类需人工/规则核验，不能批量纳入。
- Analysis: 2026-12-07 dry-run：147 = 11 已有记录 + 24 有效独立电影 + 2 待人工 + 67 重复/错误占位 + 35 数据不完整 + 8 非电影/剧集；112 条删除候选均无用户记录。
- Decision: 2026-12-07 用户确认「宁缺毋错，不确定的就删除」；112 条（含 2 条待人工）按 dry-run 清单删除，35 条有效电影纳入主库。
- Executed: 2026-12-07 线上 movies 1500 → 1388；删除 112（无 marks/片单/影评关联）；纳入 35（含 11 条已有记录）；marks 1178 未变；六片单计数不变；备份 `backup-delete-112-2026-12-07.json`；白名单 `_src/master_extra_sids.json`；构建 1388、SW v20、部署 `c257deec`。
