---
title: 'Catalog switch and page metadata'
type: feature
ticket: '1'
created: '2026-11-30'
status: done
baseline_revision: 'edd45d7d4903d70afaaf3b66dcee4d69cc336546'
route: oneshot
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: []
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** 页面从不读 `?catalog=`，始终渲染 `DATA.catalog`（即 `catalogs[0]`）并展示全部 `DATA.movies`；生成的 `index.html` meta description 硬编码"748 部"，与片库实际 1000 部不一致。

**Approach:** 在 `_src/template.html` 中按 `?catalog=` 解析活动片库（无参数或无效 slug 回退 `DATA.catalogs[0]`），把 `MOVIES` 绑定为该片库的电影集，使标题、计数、列表、筛选与搜索都只作用于该片库；片库成员由条目可选 `sids` 定义（缺省即全部电影，保持默认体验不变）。meta description 改用 `__TOTAL__` 占位符，由构建注入真实总数。

</frozen-after-approval>

## Implementation Notes

Oneshot: 改动集中在 `_src/template.html` 约 40 行，无需拆分子代理或多轮评审。

### 实现记录（2026-11-30）

- 改动文件：仅 `_src/template.html`；`python3 _src/build_library.py` 重新生成 `index.html`（`movies.json` 逐字节不变）。
- 片库解析：新增 `ALL_MOVIES`/`CATALOGS`/`catalogMovies()`/`ACTIVE_CATALOG`，`MOVIES` 绑定为活动片库子集；`catalogMovies` 仅当条目带非空 `sids` 数组时取子集，否则取全部，默认片库（无 `sids`）行为不变。
- meta：`_src/template.html:9` 的"748 部"改为 `__TOTAL__`，构建注入 1000。
- 计数模型（用户裁定 2026-11-30）：标记仍为全局 `user+movie` 唯一源；切换片单只改变"显示的列表 + 该片单已看计数（同一套标记派生 ∩）"；顶部为去重总数。据此 `#n-watched`/`#n-unwatched` 改为 `MOVIES ∩ marks`（`catalogWatched`）；`#account` 的"/ 总数"改用 `ALL_MOVIES.length`（去重总数，跨片单不变）；`renderImportResult` 的 `fresh`/`hidden` 改用 `ALL_MOVIES`（导入是全局动作）。
- 评审后回退：曾把 `#hero-count` 动态改为活动片库数；因"顶部是去重总数"，回退为静态 `__TOTAL__`（=1000，与 `__STATS__` 一致）。
- 顶部 `__INSIGHTS__`/`__STATS__`/`.sub` 仍为构建期主库（去重）静态口径，不做片单级重算——符合"顶部去重总数"，片单级统计属 initiative-catalog-progress。

## Review Triage Log

- 2026-11-30 quick review（1 lens）。verdicts：patch 3 / reject(low) 1 / defer 1。
- finding（`#n-unwatched`/`#n-watched`/`#account` 混用全局 `marks.size` 与子集 `MOVIES.length`，子集下可为负）→ **patch**：`catalogWatched = MOVIES∩marks`；`#n-watched=catalogWatched`、`#n-unwatched=MOVIES.length−catalogWatched`；account 分母 `ALL_MOVIES.length`。浏览器复核：第二片库(7, 命中2) 已看2/未看5/显示5-7、account 已看4/1000；默认 已看4/未看996。
- finding（豆瓣导入摘要用全局 `importNewSids`、列表却用子集 `MOVIES`）→ **patch**：`fresh`/`hidden` 改用 `ALL_MOVIES`（导入为全局动作，与标记全局源一致）。
- finding（`#hero-count` 改为片库数后与下方 `__STATS__` 主库口径冲突）→ **patch**：回退 `#hero-count` 为静态去重总数（1000），与 stats 一致（"顶部是去重总数"）。
- finding（`sids: []` 或非数组时静默回退全部并忽略 `count`）→ **reject(low)**：仅开发者/临时 fixture 输入形态，真实目录无 `sids`，防御式改动属投机；不改。
- finding（改壳层未递增 `sw.js` 的 `VERSION`，违 AGENTS.md）→ **defer**：`sw.js` 不在本任务允许改动范围（仅 `template.html`），导航为 network-first 影响有限；已记入 deferred-work.md，部署前由用户决定。

## Verification

**Commands:**
- `python3 _src/build_library.py` -- expected: 打印 `built 1000 movies ...`，成功生成 index.html 与 movies.json。
- `grep -o 'name="description" content="[^"]*"' index.html` -- expected: 含"1000 部未看电影"，且 `grep -c 748 index.html` 为 0。

**Manual checks:**
- 本地预览（含临时副本注入第二片库）验证 `?catalog=<slug>` 切换 kicker/总数/列表；`?catalog=not-a-real-slug` 回退默认；无参数默认体验不变；筛选与搜索只作用于当前片库。
- 390px 宽视口无横向滚动。
