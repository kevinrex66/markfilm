---
title: 'Cross-catalog search'
type: feature
ticket: '1'
created: '2026-12-07'
status: built
baseline_revision: 'edd45d7d4903d70afaaf3b66dcee4d69cc336546'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - /Users/kevin/Downloads/repo/dou/docs/DESIGN.md
  - /Users/kevin/Downloads/repo/dou/AGENTS.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** 首页搜索只作用于当前片单，总条目库中其他片单的电影必须切换卷宗才能找到；结果也不显示电影属于哪些片单。

**Approach:** 搜索词非空时直接检索总条目库 `ALL_MOVIES`（每部电影唯一、sid 为主键），片单 `sids` 只用于归属索引；不拼接六个片单、不做事后去重。全局语境（搜索结果、详情、个人空间片目/详情、导入预览、观影日志）用稳定馆藏码 `CF-<sid>` 标识电影，不显示「所属片单 + 名次」；所属片单只以徽标作轻量收录标注（搜索态，无排名）。具体片单浏览保留卷内名次 `No.xxxx`。清空搜索恢复当前片单。检索态筛选作用于总条目库结果，台账与图表仍按当前片单口径并在结果行注明「全站检索」。纯前端改动，不新增 API。

## Boundaries & Constraints

**Always:** 搜索词为空时浏览行为完全不变；`ALL_MOVIES` 是唯一电影源，片单只是成员选取；结果唯一性由总条目主键保证，不得用「拼接六个列表 + 去重」实现；全局语境统一 `CF-<sid>` 馆藏码且不显示片单名次，具体片单浏览保留卷内名次；所属片单仅作徽标收录标注；统计卡片、注记与图表保持当前片单口径；390px 无横向溢出。

**Never:** 不搜索自建片单或片单实体（3.3）；不做服务端全文检索；不改 `sw.js` 缓存策略（仅递增 VERSION）；不提交 git、不部署。

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| 跨卷命中 | 当前 TSPDT，搜「楢山」 | 命中《楢山节考》，卡片编号为 `CF-1296703`，带「金棕榈」徽标 | 无错误 |
| 总条目唯一 | 搜「教父」（属于 4 卷） | 只出现一张卡（总条目库中唯一），编号 `CF-1291841`，显示 2 个徽标 + 「+N」 | 无错误 |
| 全局身份 | 结果片不在 TSPDT | 编号统一为 `CF-<sid>`，不显示片单名次，不再出现「未编号」 | 无错误 |
| 个人空间 | 已看片目/日志/详情 | 编号为 `CF-<sid>`，详情不再绑定当前 TSPDT 卷 | 无错误 |
| 导入预览 | 片单外电影 | 编号为 `CF-<sid>`，不再出现「未编号」 | 无错误 |
| 全局筛选 | 检索态选「南非」 | 下拉包含全库国家，结果为跨卷匹配 | 无结果时提示全站无结果 |
| 清空恢复 | 清空搜索词 | 回到当前片单列表、计数与结果行 | 无错误 |
| 移动端 | 390px | 搜索、短标、结果行不横向溢出 | 无错误 |

</frozen-after-approval>

## Code Map

- `_src/template.html` — `ALL_MOVIES` 是总条目库（sid 唯一），`CATALOGS[*].sids` 是片单选取而非副本（约 1028–1050）；`rankOf`；`filtered`；`cardHTML`（约 1411）；`openModal`（约 1540）；`update`；`renderProfile` 的片目/日志（约 2380、2358）；导入预览（约 2207）。
- 检索来源固定为 `ALL_MOVIES.filter(...)`；不得使用 `CATALOGS.flatMap`、六列表拼接或任何事后再去重路径。
- 全局编码统一 `archiveCode(m) = 'CF-' + sid`；具体片单浏览才用 `no4(rankOf(m))`。
- `_src/template.html` CSS — `.card-no` / `.card-body` / `.result-line` / `.empty`（约 300–356）。
- `_src/build_library.py` — `build_catalogs` 已输出 6 个片单的 `sids` / `ranks`；不需要改。
- `sw.js` — `VERSION` 递增到 v19（壳层 index.html 变更）。
- `docs/DESIGN.md` — §4.6 检索台、§4.7 档案卡、§4.8 档案详情。
- 不改：`docs/PRD.md`、`_src/_worker.js`、记录/评分/短评/导入流程、个人空间卡片（`cardHTML(..., {globalRank:true})`）。

## Tasks & Acceptance

**Execution:**
- [x] `_src/template.html` — 以 `ALL_MOVIES` 为总条目源；新增片单短标、`SID_CATS` 归属索引、`rankInfo`/`scopeMovies`/全局 ORDER，复用现有 `sids`/`ranks` — 支撑跨卷名次与筛选，不拼接列表。
- [x] `_src/template.html` — `filtered`/`update`/空状态改用检索范围；结果行加「全站检索」注记；默认相关度、显式排序覆盖 — 满足触发、恢复、计数与排序。
- [x] `_src/template.html` — 新增 `archiveCode(m)`；`cardHTML` 检索态与个人空间片目用 `CF-<sid>`，检索态保留所属片单徽标（无排名）；具体片单浏览仍用卷内名次 — 满足全局身份与列表身份分层。
- [x] `_src/template.html` — `openModal` 区分 list/search/global：全局只显示 `CF-<sid>`，不展示片单归属/卷内名次；列表态保留卷内名次 — 满足详情口径。
- [x] `_src/template.html` — 个人空间日志/详情与导入预览改用 `CF-<sid>`，去掉 TSPDT 卷上下文与「未编号」 — 满足全局一致性。
- [x] `_src/template.html` — 检索态年份/导演/国家下拉改用全库选项与计数；图表/台账仍当前片单 — 满足筛选口径。
- [x] `_src/template.html` + `sw.js` — 徽标/注记样式与 390px 检查；`build_library.py` 重建后递增 VERSION — 收口与缓存。

**Acceptance Criteria:**
- Given 搜索词只匹配非当前片单的电影，when 输入，then 命中且结果行显示「全站检索」；清空后恢复当前片单。
- Given 一部电影属于多个片单，when 出现在结果，then 只出现一次（来自总条目库的唯一 sid），卡片编号为 `CF-<sid>`，显示 1–2 个徽标与「+N」，不显示卷内名次。
- Given 检索结果集，then 它等于 `ALL_MOVIES` 按条件过滤的结果；不得由六个片单合并后再去重得到。
- Given 全局语境（搜索、个人空间片目/日志/详情、导入预览），then 编号统一为 `CF-<sid>`，不再出现「未编号」或「所属片单 + 名次」。
- Given 具体片单浏览，then 卡片与详情仍显示该卷卷内名次。
- Given 检索态切换已看/未看或类型/年代/国家/导演筛选，then 全局结果与结果行计数一致；统计卡片/图表不变。
- Given 390px 视口，then 搜索框、徽标、结果行、个人空间与导入列表无横向溢出。
- Given 空搜索词，then 原有浏览、筛选、排序、记录行为不变。

## Implementation Notes

- 检索源：`searchOn()` = `queryTokens().length > 0`；`scopeMovies()` 返回 `ALL_MOVIES`（检索态）或 `MOVIES`（浏览态）。`filtered()` 只做一次 `scopeMovies().filter(pass + statusMatch)`，唯一性由总条目 sid 保证；全文件没有列表拼接或事后去重路径。
- 归属与名次：`SID_CATS`（脚本加载时由 `CATALOGS[*].sids` 建一次归属索引）、`CAT_META` 短标表（badge / 名次前缀，Letterboxd 前缀用 LB）、`rankInfo()`（TSPDT 优先，否则最小卷内名次）、`catRanksOf()`（按卷宗顺序列出全部所属片单与名次）。
- 排序：`state.sort === 'rank'` 时相关度优先、名次决胜；显式年份/评分/片名排序为主、相关度决胜；检索态 `rank` 比较器改用 `rankInfo` 的全站名次。
- 口径分层：`countsFor(key, src)` 支持传入全库；`fillSelects` 检索态用 `ORDER_ALL` + `ALL_MOVIES` 计数；`renderBars`/`renderTimeChart`/台账/注记/卷宗 tabs 仍用当前片单 `MOVIES`；状态 chip 计数在检索态为全库。
- 详情上下文：`openModal(m, opts)` 用 `modalSearch` 记检索上下文（无 opts 时保持，供记录/撤销后的重渲染）；首页网格传 `searchOn()`，个人空间入口传 `false`。检索态 `rec-no` 右侧与 kicker 显示「全站检索」，并在 `.fields` 末尾追加「卷宗」行列出全部所属片单与各卷 `No.xxxx`。
- 空态：检索态说明「全站检索无结果」，现有「重置检索」按钮即清空搜索入口；`scopeMovies()` 参与「不限已看/未看」提示计数。
- 兼容：`fillSelects` 会把不在当前选项表中的已选值补回下拉，避免「检索态选了全库才有的国家 → 清空搜索」后筛选值在 UI 上消失。
- 缓存：`sw.js` VERSION → `tspdt-watchlist-v19`；改动经 `python3 _src/build_library.py` 重建 `index.html` / `movies.json`。
- Revision 2026-12-07（用户裁定）：全局语境不显示「所属片单 + 名次」。新增 `archiveCode`/`CF-<sid>`；检索卡片与个人空间片目用馆藏码，个人空间日志/详情与导入预览同步；检索详情移除「卷宗」行；`catRanksOf`/`modalSearch`/`pfx` 已删除；具体片单浏览仍用 `no4(rankOf)`。复核：六卷 0 个「未编号」，搜索/个人空间/导入均显示 CF 码，390px 无溢出。
- Review patch 2026-12-07：普通片单详情恢复 `No.xxxx`；个人空间日志年份回到 meta；`docs/DESIGN.md` 同步馆藏码与全站检索口径（含 supersedes 日期）。
- 验证：`build_library.py` 输出 6 卷 / 1353 部；`grep -c "全站检索" index.html` = 6、`grep -c "card-cats" index.html` = 2；本地 `http.server 8117` 下用无头 Chrome 跑了 49 项交互/视口断言（跨卷命中、唯一卡、短标 +N、全局筛选、清空恢复、台账/图表口径、个人空间详情、390px 无溢出、无控制台错误），全部通过。

## Plan Change Log

## Review Triage Log

- `_src/template.html` 普通片单详情头被改成 CF 码 — medium / patch：新增 `headCode`，浏览态 `no4(rank)`，仅 search/global 用 `CF-<sid>`；复核 TSPDT 详情头为 `No.0001`。
- `_src/template.html` 个人空间日志丢失年份 — low / patch：年份并入 `te-meta`（如 `今村昌平 · 日本 · 1983`），右侧保留馆藏码；复核通过。
- `docs/DESIGN.md` 与新编号口径不一致 — medium / patch：§2/§4.6/§4.7/§4.8/§4.9 增加 2026-12-07 裁定与 supersedes 说明；复核无残留旧口径。

## Design Notes

- 检索态判定：`queryTokens().length > 0`（沿用现有规范化），防抖 120ms 不变。
- 身份码：`CF-<sid>` 直接由豆瓣 sid 派生，稳定、可核对；不用随机 UUID（会破坏构建可复现）。卡片/详情/日志/导入预览统一使用；具体片单浏览保留 `No.xxxx`。
- 短标：搜索卡片保留 TSPDT / 金棕榈 / 奥斯卡 / 金狮 / S&S / Letterboxd 徽标（无排名）；全局详情不再展示片单归属与名次。
- 检索源：结果集始终是 `ALL_MOVIES.filter(...)`；片单 `sids` 只用于 `SID_CATS` 归属索引与筛选，不参与结果集合成。唯一性由总条目 sid 主键保证，不写去重步骤。
- 数据源现状：`build_library.py` 已输出唯一 `movies` 与每卷 `sids`/`ranks`；`lists_movies.json` 中 147 条未被任何片单引用的旧条目与 D1 孤儿行属 5.1 清理，不在 4.1 合并逻辑里处理。
- 排序：`state.sort === 'rank'` 时按相关度、名次决胜；显式选择年份/评分/片名时以该排序为主、相关度为决胜。
- 口径分层：结果、状态 chip、筛选下拉为检索范围（全库）；台账、注记、图表、卷宗 tabs 保持当前片单。
- 详情上下文：仅首页检索态展示所属片单；个人空间打开详情不进入检索上下文。

## Verification

**Commands:**
- `python3 _src/build_library.py` — expected: 打印 6 个片单与 1353 部，生成 `index.html` / `movies.json`。
- `grep -c "全站检索" index.html` — expected: ≥ 1；`grep -c "card-cats" index.html` — expected: ≥ 1。
- `python3 -m http.server 8117` — expected: `/index.html` 200。

**Manual checks:**
- 当前卷 TSPDT，搜「楢山」命中《楢山节考》，显示金棕榈短标与名次；搜「教父」只出一卡、多短标；清空恢复 TSPDT。
- 控制台核对 `new Set(ALL_MOVIES.map(m=>m.sid)).size === ALL_MOVIES.length`；检索结果数等于 `ALL_MOVIES` 按条件过滤数，且实现中没有列表拼接/去重路径。
- 个人空间片目/日志/详情与导入预览均显示 `CF-<sid>`，无「未编号」；具体片单浏览仍显示 `No.xxxx`。
- 检索态选国家「南非」或导演「中岛哲也」可筛出跨卷结果；台账与图表仍显示当前卷数字。
- 390px 下搜索、短标、结果行无横向溢出；普通态卡片与详情无新增标记。
