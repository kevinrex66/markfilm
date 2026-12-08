---
id: 2
type: story
title: "Stats and counts from one source"
parent: epic-data-truth
covers: [R2]
after: []
refined: true
hitl: false
risk: medium
---

# Stats and counts from one source

## Description

片单计数与卷面统计只保留一条推导链：由 `DATA` 的片单成员与电影字段在运行时生成；不再有构建期烘焙与运行时重算两套来源，也不再硬编码 Top 名词或截断英文片名。

## Requirements

1. **计数单源** (R2)
   **Given** 任一片单
   **When** 渲染选择器计数、结果行全卷数、`/api/catalogs` 条目数
   **Then** 三处数字一致
   **And** 前端计数来自片单 `sids` 长度，API 计数来自 `catalog_items`，构建不再写死与成员脱节的 `count`
   **And** 六片单逐一核对为 1000 / 86 / 99 / 71 / 100 / 498

2. **统计单源** (R2)
   **Given** 页面加载
   **When** 渲染台账与注记
   **Then** 所有数字由 `DATA.movies` + 当前片单成员在运行时计算
   **And** 构建产物不再预烘焙一套与运行时不同的统计或 insights
   **And** 空数据/全无评分时有兜底显示

3. **Top 名词与数值同源** (R2)
   **Given** 类型、国家、导演的 Top N 变化
   **When** 渲染 insights
   **Then** 名词取自同一次排序结果的条目，不再硬编码「剧情 / 爱情 / 喜剧」「美国 / 法国 / 意大利」
   **And** 数值、百分比与分母口径一致（按影片去重）

4. **片名完整** (R2)
   **Given** 「评分最高」包含英文片名
   **When** 渲染
   **Then** 显示完整片名，不出现 `Citizen` 这类截断
   **And** 优先中文名，无中文时显示完整原名

5. **构建确定性** (R2)
   **Given** 连续两次运行 `python3 _src/build_library.py`
   **When** 比较 `index.html`
   **Then** 字节一致
   **And** 六片单计数与统计对照表全部为 0 差异

6. **移动端** (R2)
   **Given** 390px 视口
   **When** 查看台账与注记
   **Then** 无横向溢出

## Boundaries

- Must not change: 筛选行为、片单成员、标记/评分/短评数据模型、官方片单排名。
- 已看/未看筛选只影响列表与筛选计数；台账统计保持片单全量口径，界面不产生歧义。
- 不重写 PRD（见 `story-docs-match-shipped-code`）。

## References

- parent — _bmad-output/initiative-catalog-progress/tickets/epic-data-truth/epic-data-truth.md, Requirements R2
- audit — 2026-11-30 用户反馈与 2026-12-07 代码审计（本 story 原为 `story-dashboard-stats-accuracy`）
- source — _src/build_library.py `insights` / `stats` / `build_catalogs`; _src/template.html `statBlock` / `renderNotes` / `renderTabs` / `update`
- data — `index.html` 的 `DATA.movies` / `DATA.catalogs[*].sids|ranks`

## Notes

- Decision: 2026-12-07 原 story 的前提修正：现有数字与数据重算一致；剩余问题是硬编码名词、英文片名截断、构建/运行时双源，不再是「全部统计都不对」。
- Decision: 2026-12-07 统计以运行时 `DATA` 为唯一来源；构建只负责产出数据，不再烘焙统计与 insights。
- Decision: 2026-12-07 台账保持片单全量口径，已看/未看筛选只作用于列表与筛选计数。
- Assumption: 片单计数与统计可在无新增依赖的前提下由现有 `DATA` 推导；不引入图表库。
- Decision: 2026-12-07 用户裁定：不显示影卷总电影数量与总进度；本 story 只验证各片单计数/统计，不恢复全库总量或总体百分比。
- Decision: 2026-12-07（用户）：计数与统计以主库电影数据为唯一事实源，片单（官方与未来自建片单）只是成员选取，共用同一条推导管线；实现不得针对官方片单特判或写死片单数字——`activeCat.slug === 'tspdt-1000'` 的预印注记特判一并移除；验收中的 1000/86/99/71/100/498 仅作对照值。
