---
title: 'Story 5 — Neighbor average rating'
type: feature
ticket: '5'
created: '2026-12-08'
status: built
baseline_revision: '5983a958fb8d9ff684908e0e717c6047a79d7db5'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - AGENTS.md
  - docs/DESIGN.md
  - docs/PRD.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless user renegotiates">

## Intent

**Problem:** 电影详情页只有豆瓣评分与自己的评分，看不到「我的友邻圈」对这部片的平均评价。

**Approach:** 新增 `GET /api/neighbor-rating?sid=`（登录必填）：我对该片有评分的**已关注友邻**的可见评分均值与人数（不含自己），复用 `visibleMarksClause`；档案详情评分区在**豆瓣评分旁**显示「友邻均分 X.X（N 人）」；无友邻评分或未登录时不显示。

## Boundaries & Constraints

**Always:**
- 只聚合「我关注的友邻」中 `watched` 且 `rating IS NOT NULL` 的记录；可见性只经共享谓词（作者恒为已关注，私密排除、仅关注者计入）；**不含自己**。
- 仅登录用户可见：客户端未登录不发请求；服务端未登录返回 401（客户端静默隐藏该行）。
- 无友邻评分时不显示该行；数值一位小数 + 「N 人」；请求失败静默隐藏，不打扰浏览。
- 只改 `_src/_worker.js`、`_src/template.html`、`sw.js`（VERSION v30→v31）；零迁移；文档同步留 epic 收口。

**Never:**
- 不做全站聚合（`movies.cinefold_rating` 仍不展示）；不改豆瓣评分与本人评分的来源与展示。
- 不做缓存层/推送；不在卡片、主页或 Feed 增加该数字（仅档案详情评分区）。

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| 均分口径 | 友邻 A 给 8、D 给 10；B 看该片 | 显示「友邻均分 9.0（2 人）」 | — |
| 可见性 | A 的该条私密 / 仅关注者 | 私密不计；仅关注者计入（B 已关注 A） | — |
| 不含自己 | B 自己也评分 | 均分与人数不变 | — |
| 取关 | B 取关 A 后再看该片 | 按剩余友邻重算 | — |
| 无数据/未登录 | 无友邻评分；或游客 | 不显示该行；豆瓣/本人评分不变 | 401 静默隐藏 |
| 非法参数 | sid 非法 | 请求被拒 | 400 invalid_sid |

</frozen-after-approval>

## Code Map

- `_src/_worker.js` -- `visibleMarksClause` L171（复用）；`currentUser`；`SID_RE`；API 404 前插入新路由；`follows`/`marks`/`movies` 既有表。
- `_src/template.html` -- `openModal` L1824（详情 body 构建；豆瓣评分 `.detail-rate` L1854）；`api`；`me`；`currentModalSid` 守卫模式；CSS 强调色纪律。
- `sw.js` -- `VERSION` v30（升 v31）。
- 构建：`build_library.py` → `package_dist.py`；本地 `wrangler pages dev dist --d1=tspdt_users=<id> --binding AUTH_PEPPER=…`。

## Tasks & Acceptance

**Execution:**
- [x] `_src/_worker.js` -- 新增 `GET /api/neighbor-rating?sid=`（登录、共享谓词、COUNT+AVG、不含自己、无数据 `count:0,avg:null`） -- 聚合数据面。
- [x] `_src/template.html` -- 详情标题区豆瓣评分后加「友邻均分」行（默认隐藏）、`openModal` 后按需拉取并填充（序列号防串页）、未登录不请求、失败静默 -- 用户可见展示。
- [x] `sw.js` -- VERSION v30→v31 -- 壳层缓存更新。
- [x] 构建与本地验收 -- `node --check` → 构建/打包 → 本地三账号矩阵（8/10→9.0、私密/取关/不含自己/401）与浏览器走查。

**Acceptance Criteria:**
- Given 友邻 A、D 分别给 8 与 10 分，when B 打开该片档案详情，then 评分区显示「友邻均分 9.0（2 人）」。
- Given A 的评分设私密，then 不计入；设仅关注者，then B 计入；B 取关 A 后再看，then 按剩余友邻更新。
- Given B 自己也给该片评分，then 友邻均分与人数不变。
- Given 没有任何友邻给该片评分，or 游客/未登录，then 不显示该行；豆瓣评分与本人评分展示不变。
- Given 390px，then 该行不溢出。

## Implementation Notes
- 2026-12-09 评审补丁（编排方）：①会话失效/退出登录时递增 `nbSeq` 并隐藏 `#detail-nb`，响应回调加 `me` 检查，避免均分行在登出后残留或过期响应回填；②实现代理遗漏的 active 口径由编排方补上：聚合查询 JOIN users 仅计 `status='active'` 的作者（与 Feed/列表一致）。补丁后复验：`node --check`、构建/打包、故事 5 矩阵 9 条 + 故事 1/2/3/4 回归 26/25/23/20 全过。

## Plan Change Log

## Review Triage Log

### Pass 1 (quick, 2026-12-09)

counts: high 0 / medium 1 / low 1 / false 0 / maybe-false 0

| # | finding (abbrev) | verdict | route | evidence |
|---|---|---|---|---|
| 1 | 会话失效/登出后「友邻均分」行残留；过期响应可在登出后回填 | medium | patch | 属实：响应回调只查序列号不查 `me`，sessionExpired/logout 不处理该行。已补 `me` 检查与登出时隐藏；复验矩阵全过。 |
| 2 | 移动端隐藏的均分行占一条显式网格轨道，多出 6px 间距 | low | rejected | 属实但不显示任何内容、用户难以察觉；修复需重排详情网格结构，超出「直接修正」范围（按 low 驳回规则）。 |


## Design Notes

- 查询：`SELECT COUNT(*) n, AVG(mk.rating) avg FROM marks mk JOIN movies m ... WHERE m.douban_id=? AND mk.status='watched' AND mk.rating IS NOT NULL AND mk.user_id IN (SELECT followee_id FROM follows WHERE follower_id=?) AND <visibleMarksClause(user.id,true).sql>`；`IN(followees)` 天然排除自己。
- 返回 `{count, avg}`（原始浮点）；客户端 `toFixed(1)` 展示，`count=0` 隐藏。
- 客户端每次打开详情拉一次（登录态），`nbSeq` 序列号防快速切换影片串数据；401/网络失败静默隐藏。
- 行样式：`.detail-nb` mono 10px、弱墨、`margin-top:2px`，位于 `.detail-rate` 之后；不新增强调色。

## Verification

**Commands:**
- `node --check _src/_worker.js` -- expected: 语法通过
- `python3 _src/build_library.py` -- expected: 退出 0
- `python3 _src/package_dist.py` -- expected: dist/ 组装成功

**Manual checks (if no CLI):**
- 本地 pages dev：A/D 给 8/10 → B 详情见 9.0（2 人）；A 改私密/取关后变化；B 自己评分不影响；游客详情不显示；390px 无溢出。
