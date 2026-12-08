---
title: 'Story 2 — Follow and neighbors'
type: feature
ticket: '2'
created: '2026-12-08'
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
  - AGENTS.md
  - docs/DESIGN.md
  - docs/PRD.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** 主页已可分享，但用户之间没有任何关系：不能关注、没有友邻/粉丝、找不到人，主页的「友邻/粉丝 0」永远不动。

**Approach:** 启用既有 `follows` 表（含禁止自关注约束）：Worker 新增关注/取关（`POST /api/users/:u/follow`）、友邻与粉丝列表（`GET /api/users/:u/following|followers`）、找人搜索（`GET /api/users?q=`），主页资料接口补 `viewer_following`；页面在他人主页加关注按钮、摘要行计数可点开列表、报头加「找人」入口与弹层。

## Boundaries & Constraints

**Always:**
- 只改 `_src/template.html`、`_src/_worker.js`、`sw.js`（VERSION v23→v24）；零迁移（`follows` 已存在，`CREATE TABLE IF NOT EXISTS` 兜底不属于本故事）。
- 关注=单向、无需批准、禁止自关注；所有写操作要求登录且只改动本人的关注关系。
- 列表与搜索只返回 `status='active'` 用户；游客可看主页与列表、可搜索，关注需登录。
- 登录后不自动补执行关注，需再次点击（已批准假设）。
- 电影检索行为不变，用户结果不混入电影检索。

**Never:**
- 不做逐条可见性/Feed/均分/最爱（后续 story）。
- 不做关注通知、批量关注、推荐、粉丝互关审批。
- 列表不做分页深翻（小规模上限 200）；搜索不做全文检索（LIKE 即可）。

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| 关注 | 登录用户 B 在 /u/A 点「关注」 | 按钮变已关注；B 友邻 +1、A 粉丝 +1；刷新保持；重复点击幂等 | 未登录→登录弹层不写入 |
| 取关 | B 再点「已关注」 | 双向列表与计数复原 | — |
| 自关注 | 本人主页或直接请求 | 本人主页无关注按钮 | 请求 400 self_follow，数据不变 |
| 列表 | 点摘要行「友邻 N / 粉丝 N」 | 弹层列出头像/显示名/用户名，点击行进入其主页 | 空列表空态；停用用户不出现 |
| 找人 | 报头「找人」输入片段 | 按用户名或显示名匹配，点结果进主页 | 无匹配空态；空输入提示；不混入电影检索 |
| 会话过期 | 点关注/取关 | 弹出登录、保留当前主页 | 401 → 登录弹层，不写入 |

</frozen-after-approval>

## Code Map

- `_src/_worker.js` -- 方法门 `GET/POST only` L183；`USER_PATH_RE` L75；资料路由 L285-322（头像子路由 L296；友邻/粉丝计数 L307-318）；API 404 约 L550；`/u/*` 回退 L562；`currentUser` L44-57；`readJson` L130-134；`json` L5-6；`follows` 表 `_src/schema_v3.sql` L52-59（复合主键、禁自关注）。新路由插资料路由之后、API 404 之前。
- `_src/template.html` -- `renderAccount` 报头账户区（新增找人入口，登录/游客两态）；主页 band L840-858（`.prof-actions` 加关注按钮）；摘要行 `#profSummary` L2497-2499（友邻/粉丝改可点）；`renderProfile` 读 `profData.user`；`avatarURL` L2397；`api()` L1772；`openAuth` L2086；`toast` 约 L1854；弹层模式 `editEl` L1136、`syncBodyLock`、Esc L3067；sheet 样式 L579-612；`openProfile()` 路由与 `pushState` 已具备。
- `sw.js` -- `VERSION` v23（升 v24）。
- `_src/build_library.py` / `_src/package_dist.py` -- 构建与 dist 组装；本地验收 `wrangler pages dev dist --d1=tspdt_users --binding AUTH_PEPPER=…`（本地 D1 需先跑 `schema_v3.sql`）。

## Tasks & Acceptance

**Execution:**
- [x] `_src/_worker.js` -- `GET /api/users/:u` 增 `viewer_following`（可选会话）；新增 `POST /api/users/:u/follow {followed}`（幂等、禁自关注）、`GET /api/users/:u/following|followers`（active、按关注时间倒序、≤200）、`GET /api/users?q=`（用户名或显示名、转义 `%_`、≤20） -- 关系与发现的数据入口。
- [x] `_src/template.html` -- 报头「找人」入口与弹层（防抖搜索、结果行→主页、空态）；他人主页「关注/已关注」按钮（游客→登录、本人隐藏、401→登录提示）；摘要行友邻/粉丝可点开列表弹层（列表行→主页、空态）；Esc 与 390px -- 用户可见的整条社交旅程。
- [x] `sw.js` -- VERSION v23→v24 -- 旧壳层缓存可更新。
- [x] 构建与本地验收 -- `node --check` → `build_library.py` → `package_dist.py` → 本地 pages dev 双账号+游客走查。

**Acceptance Criteria:**
- Given 登录 B 打开 /u/A，when 点关注，then 按钮变已关注、B 友邻 +1、A 粉丝 +1、刷新保持；快速重复点击不产生重复关系；再点取关双向复原。
- Given B 打开自己的主页，then 无关注按钮；直接请求自关注被拒且数据不变。
- Given 未登录，when 点关注，then 登录弹层打开且不写入；登录后回到原主页，需再次点击建立关系。
- Given A 有关注与粉丝，when 打开友邻或粉丝列表，then 每行显示头像（无则方印）/显示名/用户名，点击进入其主页；条数与计数一致；空列表空态；停用用户不出现。
- Given 任意访客（含未登录），when 在「找人」输入用户名或显示名片段（不区分大小写），then 返回匹配用户并进入主页；无匹配空态；电影检索不受影响。
- Given 关注关系变化，then 相关主页摘要行计数即时一致。
- Given 390px，then 列表、找人、关注按钮无横向溢出且可用。

## Implementation Notes

- 2026-12-08 实现：`_src/_worker.js`、`_src/template.html`、`sw.js`（VERSION v24）；零迁移（复用既有 `follows` 表）。`index.html` 由 `build_library.py` 重新生成；`dist/` 由 `package_dist.py` 现构建（不入库）。
- Worker：资料接口 `viewer_following` 用可选会话（匿名 `null`）；友邻/粉丝计数改为 JOIN `users` 只计 `status='active'`（与列表同口径）；关注 `INSERT OR IGNORE` / 取关 `DELETE` 幂等，自关注 400 `self_follow`；列表 `created_at DESC` 上限 200；搜索 `LIKE ... ESCAPE '\'` 转义 `%`/`_`，`username_lc` 与 `LOWER(display_name)` 双匹配、前缀优先、上限 20、q ≤40 字符。
- 页面：报头 `找人`（登录/游客两态）；`#find` 弹层 250ms 防抖搜索；`#people` 友邻/粉丝弹层（行=头像/显示名/@用户名，点击 `openProfile()`）；`#profFollow` 两态「关注/已关注」（游客→`openAuth`，本人隐藏，请求中禁用避免连点，401→`profileAuthExpired` 保留当前主页并重置 `viewer_following`）；摘要行友邻/粉丝改行内按钮；登录成功且停留在主页时重新 `loadProfile` 以刷新关注态（不自动关注）；`openProfile/closeProfile` 一并关闭新弹层。
- 验证：`node --check _src/_worker.js`、模板内联脚本 `node --check` 通过；`build_library.py` 1388 部/6 片单；`package_dist.py` 47.7 MiB（<50 MiB）。本地 `wrangler pages dev`（独立 `--persist-to` 临时 D1 + `AUTH_PEPPER`）跑 32 条 API 断言全过：游客 401、关注/取关幂等、自关注 400 且数据不变、`viewer_following` 三视角、列表排序与 404、DELETE 405、非布尔 400、搜索大小写/显示名/`%`/`_` 转义/空词/超长、停用用户从列表/计数/搜索中排除。浏览器（内置 Browser）走查：游客找人→主页→关注弹登录且不写入、登录后留在原主页不自动关注、关注/取关计数即时一致与刷新保持、快速双击只建一条关系、本人主页无按钮、友邻/粉丝弹层与空态、行点击进主页、Esc 关闭、电影检索（「东京」4 部）不混入用户、会话过期 401 保留主页并弹登录、列表行头像 URL 正确。
- 未自动覆盖：390px 真实视口（内置 Browser 无法编程改宽，按 story 1 同法以 `.app{width:390px}` 容器模拟，实测报头/摘要/关注按钮/弹层用户行无横向溢出）；部署（未执行 `wrangler pages deploy`）。

- 2026-12-08 评审补丁（编排方）：`findUsers` 空查询分支补 `findSeq++`（清空输入后丢弃在途响应）；搜索结果 `display_name` 改用原文匹配（SQLite LIKE 自带 ASCII 折叠，非 ASCII 原样；全 Unicode 折叠为已知限制）；友邻/粉丝列表达 200 上限时副标题显示「前 200 位」。补丁后复验：`node --check`、构建/打包、故事 2 矩阵 25 条、故事 1 回归 26 条全部通过；`Élodie` 精确命中、小写变体不命中（限制已记录）、ASCII 不受影响。

## Plan Change Log

## Review Triage Log

### Pass 1 (quick, 2026-12-08)

counts: high 0 / medium 0 / low 3 / false 0 / maybe-false 0

| # | finding (abbrev) | verdict | route | evidence |
|---|---|---|---|---|
| 1 | 「找人」清空输入后，在途搜索响应仍会渲染旧结果（空分支未推进 findSeq） | low | patch | 属实：空查询分支提前 return，未递增 `findSeq`，响应守卫失效。已在空分支补 `findSeq++`；代码审阅+矩阵复验。 |
| 2 | 显示名搜索对非 ASCII 大小写不生效（SQLite LOWER 只折叠 ASCII，而查询侧 toLowerCase 是 Unicode） | low | patch | 属实：连打字面原大小写都搜不到。已改为 `display_name` 用原文匹配（SQLite LIKE 的 ASCII 折叠保留，非 ASCII 精确命中）；复验 `Élodie` 精确命中、`élodie` 不命中（全 Unicode 折叠为已知限制，中文无大小写不受影响）。 |
| 3 | 列表 `LIMIT 200` 与计数不一致（超 200 时摘要 250、弹层 200 无提示） | low | patch | 属实但需 >200 关注才可达（当前规模不可达）。已在列表达上限时显示「前 200 位」；计数保持真值。 |


## Design Notes

- 关注接口用 `POST /api/users/:u/follow {followed: boolean}`：Worker 方法门只放行 GET/POST，PRD 规划的 DELETE 不可用；幂等（INSERT OR IGNORE / DELETE）。
- `viewer_following` 用可选会话计算（匿名 `null`），资料接口仍公开。
- 列表与搜索公开（与公开主页一致），只回 active 用户；列表按 `follows.created_at DESC`，上限 200；搜索 LIKE 需 `ESCAPE '\'` 转义 `%`/`_`，`username_lc` 与 `LOWER(display_name)` 双匹配，q 1–40 字符、上限 20 条。
- 列表行与搜索行统一 `{username, display_name, avatar_ver}`，头像 URL 复用 `avatarURL()`；点击一律 `openProfile()`（自带 pushState）。
- 关注按钮两态文案「关注 / 已关注」，已关注再点即取关（无二次确认，按验收）；游客点击走 `openAuth('login')`。
- 摘要行把「友邻 N」「粉丝 N」做成行内按钮，样式低调（下划线 hover），不改变既有版式。

## Verification

**Commands:**
- `node --check _src/_worker.js` -- expected: 语法通过
- `python3 _src/build_library.py` -- expected: 退出 0
- `python3 _src/package_dist.py` -- expected: dist/ 组装成功

**Manual checks (if no CLI):**
- 本地 pages dev（端口不与常驻 python 服务冲突）：注册 A/B，B 关注 A 后双方主页计数与列表一致、取关复原、自关注被拒、游客关注弹登录；找人按用户名/显示名片段命中与空态；390px 无横向溢出。
