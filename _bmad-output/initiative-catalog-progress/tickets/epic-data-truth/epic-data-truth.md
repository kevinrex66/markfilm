---
type: epic
title: "Data and copy truth"
parent: initiative-catalog-progress
sources:
  - _bmad-output/initiative-catalog-progress/initiative-catalog-progress.md
  - docs/PRD.md
  - AGENTS.md
companions: []
after: []
refined: true
risk: high
---

# Data and copy truth

## Description

把线上数据、页面统计与文档拉回同一事实：总条目库是唯一电影源，片单只是选取；完整电影即使不被任何片单收录也可被搜索/记录；按数据质量清理错误与重复；计数与统计单源；PRD/AGENTS 不再与代码矛盾。

## Outcome

用户看到的进度和记录没有「库里有、界面无」的黑洞；维护者读文档即可相信代码事实。

## Requirements

- R1 (parent R4): 总条目库是唯一电影源；片单只是成员选取；完整电影即使不属于任何片单也可被搜索、打开与记录；导入匹配与记录范围等于有效主库；不完整/重复/占位/非电影条目按数据质量规则清理，不按片单归属清理；不删除有效记录。
- R2 (parent R4, measurement): 选择器、结果行、API 的片单计数来自同一公式；统计文案由数据生成；英文片名不被截断。
- R3 (parent R4): PRD/AGENTS 的事实段落与当前代码一致（6 片单 / 1353 部、SW v18、Cinefold 品牌与域名、FR 状态），修订记录可追溯。

## Constraints

- C1: 只做增量迁移；不得对线上 D1 重跑 `schema_v3.sql`；不得未经确认删除用户记录。
- C2: 构建确定性保持：连续两次构建 `index.html` 字节一致。
- C3: 不改标记模型、评分/短评/豆瓣导入的用户可见流程。
- C4: 不提交 git，改动留在工作区由用户决定。

## Done when

- 完整且真实的独立电影（不在任何片单）出现在主库并可搜索/记录；其已有标记在个人空间可见。
- 错误/重复/占位/非电影条目按质量分类排除或修正；不存在「库里有、界面无」的有效电影记录。
- 新导入的匹配集合与片单并集一致；线上切片核对一致。
- 同一片单的选择器计数、结果行全卷数、`/api/catalogs` COUNT 三者一致。
- TSPDT insights 的名词与数值同源；`Citizen Kane` 类片名完整显示。
- PRD 头部、FR-LIB-08 / FR-CAT-02、§11.2、域名与品牌与代码一致；连续两次构建字节相同。

## Boundaries

- 不做 PRD 的叙事级改版或 Phase 2 规划改写。
- 不改变官方片单成员与排名。
- 不做社区、通知与推荐。
- Must not change: 密码与会话方案；`sw.js` 缓存策略。

## References

- parent — _bmad-output/initiative-catalog-progress/initiative-catalog-progress.md, Requirements R4
- prd — docs/PRD.md, 头部现状、§6.2 FR-LIB-08、§6.9 FR-CAT-02、§11.2、修订记录
- conventions — AGENTS.md
- source — _src/_worker.js `/api/import/douban`; _src/build_library.py `build_catalogs` / `insights`; _src/template.html `statBlock` / `renderNotes` / `renderTabs`

## Notes

- Decision: 2026-12-07 代码为准；PRD v1.5 的事实错误按本 epic 修正，不启动新一轮 PRD 改版。
- Decision: 2026-12-07 生产数据清理必须经用户确认（hitl）；能按标题+年份映射的孤儿电影先映射，无法映射的再议。
- Assumption: 147 条片单外条目既有真实电影，也有错误/占位/重复条目；11 条记录（均属 `Kevinrex`）挂在真实独立电影上，应纳入主库而非删除。
- Source conflict: D1 `movies` 1500 行 vs 片单并集 1353；`/api/import/douban` 以 `movies` 全表匹配。
- Source conflict: PRD v1.5 头部写「1 个片库 / 1000 部」、SW v4、域名 `tspdt-watchlist.pages.dev`；代码为 6 片单 / 1353、SW v18、`cinefold.pages.dev`。
