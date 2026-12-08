---
title: 'Stats and counts from one source'
type: feature
ticket: '2'
created: '2026-12-07'
status: built
baseline_revision: 'f9fb692d64e20f1504ca77f51be3e7966fcc0029'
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

**Problem:** 台账与注记存在两套账：`build_library.py` 构建期烘焙一套 TSPDT 专属统计与 6 则注记（写死「剧情/美国」等名词、`Citizen` 截断），`template.html` 用 `NOTES_TSPDT_HTML` + `slug === 'tspdt-1000'` 特判复用它；运行时另一段 `renderNotes` 只服务其余卷。两套口径可能分叉，注记管线绑死官方 TSPDT 卷，未来自建片单无法复用；`catalogs[].count` 也是构建期字段。

**Approach:** 构建只输出电影数据与片单成员（删除 stats/insights/order/dimLabels/count 的烘焙）；台账与注记全部由前端对「主库电影 ∩ 当前片单成员」运行时生成，6 则注记对官方与未来自建片单一视同仁，无片单特判、无名词与数字写死；片名优先中文，无中文时显示完整原名。

## Boundaries & Constraints

**Always:** 计数一律由当前片单 `sids` 推导（选择器 `catalogMovies(c).length`、结果行 `MOVIES.length`、台账同源；`/api/catalogs` 由 D1 推导）；注记名词取自同一次排序结果；空数据/全无评分有兜底文案；连续两次构建 `index.html` 字节一致；390px 无横向溢出；改壳层资源递增 `sw.js` VERSION。

**Never:** 不改片单成员与排名、筛选行为、标记/评分/短评模型；不重写 PRD（story3 负责）；不改 `sw.js` 缓存策略（仅 VERSION）；不为自建片单提前写代码（epic-user-lists 负责）；不提交 git、不部署。

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| TSPDT 卷 | 默认/tspdt-1000 | 台账 6 项与注记 6 则运行时生成；名词随数据变化 | 无错误 |
| 英文片名 | 评分最高含 `Citizen Kane` | 显示完整 `Citizen Kane`，不截断为 `Citizen` | 无错误 |
| 中文+原名 | `公民凯恩 Citizen Kane` | 优先中文显示 `公民凯恩` | 无错误 |
| 非 TSPDT 官方卷 | 切到金棕榈等 | 同一 6 则管线，名词/数字为该卷口径 | 无错误 |
| 空数据/无评分 | 片单为空或全无评分 | 各则与台账显示兜底（`—`/「数据暂缺」），不报错 | 不抛异常 |
| 搜索态 | 输入检索词 | 台账、注记、选择器计数保持当前片单口径 | 无错误 |

</frozen-after-approval>

## Code Map

- `_src/build_library.py` — `main()` L137-250：删除 L151-219 统计/insights 计算、payload 的 `order`/`dimLabels`（模板从未使用，运行时 `buildDims` 自行推导）、`build_catalogs` 的 `count` 字段；只保留 `__DATA__` 替换；print 用 `len(c['sids'])`。`payload.catalog` 与 `hiddenSids` 保留不动。
- `_src/template.html` — L697/L701/L712/L759 占位符改静态初值（boot 同步渲染覆盖）；L1052 删除 `NOTES_TSPDT_HTML`；L1161 `c.count ||` 改为 `catalogMovies(c).length`；L1167 `statBlock()` 已是运行时单源，保留；L1198-1222 `renderNotes()` 重写为 6 则通用注记（类型/年代/导演/国家/评分/榜单结构），新增 `fullTitle()` 中文优先；L1600 结果行仍用 `MOVIES.length`。`rankOf`（L1080）可用于第 6 则阈值。
- `docs/DESIGN.md` — §4.4 L75 注记口径改为「一律前端按当前片单运行时生成」并注明 2026-12-07。
- `sw.js` — L1 `VERSION` v21 → v22。
- `_src/_worker.js` — 不改；`/api/catalogs` 仅作验收对照。

## Tasks & Acceptance

**Execution:**
- [x] `_src/build_library.py` — 删除构建期统计/insights/order/dimLabels/count，构建只产出 `movies/catalogs/hiddenSids` 数据 — 消除第二套账。
- [x] `_src/template.html` — 重写 `renderNotes()` 为 6 则通用注记 + `fullTitle()`；删除 `NOTES_TSPDT_HTML` 与 tspdt 特判；选择器计数改用 sids 长度 — 单源且官方/自建同管线。
- [x] `docs/DESIGN.md` — §4.4 注记口径同步 — 设计契约与代码一致。
- [x] `sw.js` — VERSION 递增 — 避免客户端旧缓存。

**Acceptance Criteria:**
- Given 任一官方卷，when 加载，then 选择器计数（1000/86/99/71/100/498）、结果行「全卷」、`/api/catalogs` 三处一致。
- Given 连续两次 `python3 _src/build_library.py`，then `index.html` 字节一致。
- Given TSPDT 卷「评分最高」注记，then 名词与数值来自同一次排序，英文片名完整；给定数据变化，名词随之变化。
- Given 搜素/切卷，then 台账与注记随卷重算、无残留，390px 无横向溢出。

## Implementation Notes

- 2026-12-07 构建期统计/insights/order/dimLabels/count 全部移除，构建仅注入 `__DATA__`；占位符改静态初值，boot 同步渲染覆盖。
- 2026-12-07 `renderNotes()` 统一 6 则运行时注记；`fullTitle()` 中文优先、无中文完整原名。
- 2026-12-07 审查补丁：片单 payload 增加 `ranked` 标志（构建为 6 个官方卷置 true），第 6 则门控 `activeCat.ranked`，避免未来无排名自建片单误用 TSPDT 名次；任一区段无评分时整则显示「评分数据暂缺」。
- 2026-12-07 兼容修复（计划外但必要）：`gen_multi_migration.py` 不再读已删除的 `catalogs[].count`。

## Plan Change Log

## Review Triage Log

- 2026-12-07 quick 审查（6 条发现）：
- F1 `update()` 检索态「已看」空态文案用查询口径 → verdict: medium; route: defer — 代码在 story2 实施前即如此（属已交付的检索 story 行为）；以登录态 + 1 条记录 + 查询未看片复现“还没有任何观看记录”；已记入 deferred-work。
- F2 第 6 则门控经 `rankOf` 回落到 TSPDT 全局名次 → verdict: medium; route: patch — 合成无排名片单（3 部 TSPDT 片）实测出现第 6 则「前 1 名/2–3 名」；已加 `ranked` 标志门控，复验为 5 则。
- F3 空 `sids` 片单经 `catalogMovies` 回退显示全库 → verdict: medium; route: defer — `catalogMovies` 的 ALL_MOVIES 回退为既有代码，空片单将在 epic-user-lists story 2（其 verify 含「空片单有空状态」）处理；已记入 deferred-work。
- F4 第 6 则单侧无评分仍输出方向判断/短列表退化 → verdict: low; route: patch — 合成 rank 1 无评分实测「前 1 名平均 — 分」；已改为任一区段缺评分即「评分数据暂缺」；短排名列表仅官方卷（均 ≥71 部）存在，风险已消除。
- F5 `fullTitle` 首拉丁再中文会只留拉丁段 → verdict: false — 实测 `K 星异客`→`K 星异客`、`M就是凶手 M - …`→`M就是凶手`、`E.T.外星人 E.T. …`→`E.T.外星人`，断言不成立。
- F6 跟踪的构建缓存（`.wrangler/tmp` map、`_src/__pycache__/*.pyc`）入 diff → verdict: low; route: defer — 会话开始前 `.wrangler` map 已脏、pyc 为既有跟踪产物，属仓库卫生问题，非本 story 代码；已记入 deferred-work。

## Design Notes

- 第 6 则「榜单结构」仅在片单有排名时出现（官方卷有 `ranks`；未来自建片单无排名则该则省略，其余 5 则照常），阈值按卷长比例：前 `ceil(N*0.1)` 名与后半程，TSPDT 即前 100 / 101 名以后，贴合现文案。
- `fullTitle()`：片名含 CJK 时截取首个拉丁词之前的中文段（`公民凯恩 Citizen Kane` → `公民凯恩`）；不含 CJK 时原样完整显示（`Citizen Kane` 不截断）。
- 注记与台账一律使用 `MOVIES`（当前卷成员），检索态不改变其口径；不使用任何建构期 HTML。

## Verification

**Commands:**
- `python3 _src/build_library.py && cp index.html /tmp/idx1.html && python3 _src/build_library.py && cmp index.html /tmp/idx1.html` — expected: 无输出（字节一致）。
- `python3 -c "..."` 解析 `index.html` 的 DATA — expected: 六卷 sids 长度 1000/86/99/71/100/498；`catalogs[0]` 无 `count`；payload 无 `order`/`dimLabels`。
- `grep -n "NOTES_TSPDT_HTML\|tspdt-1000' &&" _src/template.html` — expected: 无命中。
- `curl -s https://cinefold.pages.dev/api/catalogs` — expected: 六卷 count 与前端一致（只读校验）。

**Manual checks (if no CLI):**
- in-app browser 打开构建产物：六卷逐一确认台账 6 项与注记 6 则渲染、切卷无残留、搜索态口径不变、390px `scrollWidth <= innerWidth`、控制台无报错。
- 「评分最高」注记确认无 `Citizen` 类截断。
