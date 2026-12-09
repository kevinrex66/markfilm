---
title: 'Story 4 — Neighbor feed'
type: feature
ticket: '4'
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

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** 关注关系已建立，但用户看不到友邻最近在看什么；Feed 入口与页面都不存在。

**Approach:** 新增 `GET /api/feed`（登录必填）：我关注的友邻 + 我自己的已看记录，按观看时间倒序、游标分页（`at` + `marks.rowid`），**复用 `visibleMarksClause`** 过滤；页面新增 `#feedView` 与 `/feed` 直链（Worker 回退 index.html），报头加「友邻动态」入口，行=头像/昵称/片名·年份/评分/日期，点击进档案详情；游客访问只显示登录引导、不拉取数据。

## Boundaries & Constraints

**Always:**
- Feed 只含「我 + 我关注的友邻」的 `watched` 记录；可见性只经共享谓词（本场景作者必为已关注或本人，`viewerFollowsOwner` 恒 true，私密仅本人可见）。
- 只列观看事实（谁/片/评分/日期），不含短评文字与任何影评/片单动态。
- 游标分页：`at DESC, mk.rowid DESC`，翻页无重复无遗漏；到底给出提示。
- 游客打开 `/feed` 显示登录引导，不发任何 Feed 请求；登录成功且停留在 Feed 时自动加载。
- 只改 `_src/_worker.js`、`_src/template.html`、`sw.js`（VERSION v28→v29）；零迁移；DESIGN/PRD 同步留 epic 收口。
- 用户可见文案沿用「昵称」术语。

**Never:**
- 不做实时推送/通知、不做全站或陌生人动态、不做 Feed 内点赞/评论/短评展开。
- 不做分页深翻优化之外的缓存层；不引入新表。

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Feed 内容 | B 登录并关注 A；A 新记录 | 顶部出现 A 的头像/昵称、片名·年份、评分、日期；B 自己的记录也出现；倒序 | — |
| 可见性 | A 的记录为私密/仅关注者 | 私密不出现；仅关注者对 B 可见；B 取关 A 后 A 的记录消失 | 游客不发起请求 |
| 分页 | 超过 20 条 | 首屏 20 条 + 「加载更多」；游标续页无重复/遗漏；到底提示 | 非法游标 400 |
| 空态 | 无友邻或无可见记录 | 空态文案 + 「去找人」与「去记录」入口 | — |
| 入口/直链 | 登录态点「友邻动态」或直开 /feed | 打开 Feed；刷新仍在；← 返回馆藏 | 未登录→登录引导 |
| 会话过期 | 翻页/加载时 401 | 登录弹层，保持页面 | 401 处理 |

</frozen-after-approval>

## Code Map

- `_src/_worker.js` -- `visibleMarksClause` L171（复用，勿内联）；`/u/*` 回退 L~562（加 `/feed`）；`currentUser` L44-57；`json`；`follows`/`marks`/`movies`/`users` 既有表；API 404 前插入新路由。
- `_src/template.html` -- 视图切换 `openProfile/closeProfile/syncRoute`（扩展 feed 视图）；`renderAccount` 账户区（加「友邻动态」）；`openAuth`/`submitAuth`（登录后若在 Feed 自动加载）；`openFind`；`openModal`（行点击进详情）；`avatarURL`；`toast`；`api`；CSS 面板/发丝线体系；Esc/history 模式沿用。
- `sw.js` -- `VERSION` v28（升 v29）。
- 构建：`build_library.py` → `package_dist.py`；本地验收 `wrangler pages dev dist --d1=tspdt_users=<id> --binding AUTH_PEPPER=…`。

## Tasks & Acceptance

**Execution:**
- [x] `_src/_worker.js` -- 新增 `GET /api/feed?cursor=`（登录、JOIN users/movies/marks、共享谓词、游标 `at_rowid`、LIMIT 21→20+next）+ `/feed` 回退 index.html -- Feed 数据面。
- [x] `_src/template.html` -- `#feedView` 与行样式、入口按钮、`/feed` 路由与返回、游标加载更多/到底提示、空态（找人/去记录）、游客登录引导、登录后自动加载、401 处理、390px -- 用户可见旅程。
- [x] `sw.js` -- VERSION v28→v29 -- 壳层缓存更新。
- [x] 构建与本地验收 -- `node --check` → 构建/打包 → 本地四账号矩阵（含 25 条分页）与浏览器走查。

**Acceptance Criteria:**
- Given B 关注 A 且 A 有新记录，when B 打开 Feed，then 顶部出现该条（头像/昵称、片名·年份、评分、日期，倒序），B 自己的记录也在；点条目进档案详情。
- Given A 的记录设私密，then B 的 Feed 不含该条；设仅关注者，then B 可见；B 取关后该条立即消失。
- Given 可见记录超过 20 条，when 连续加载，then 无重复无遗漏并出现到底提示；非法游标被拒。
- Given 无友邻或无可见记录，then 空态含「去找人」与「去记录」。
- Given 游客直开 /feed，then 见登录引导且无 Feed 请求；登录成功后自动加载。
- Given 会话过期，then 登录弹层且页面保留。
- Given 390px，then 行与按钮无横向溢出。

## Implementation Notes
- 2026-12-08 评审补丁（编排方，Quick 5 发现）：①注册 placeholder 去掉「昵称可用中文」（注册表单无昵称项，避免误导；服务端报错仍指引中文用于昵称）；②Feed 查询 JOIN users 补 `status='active'`，与仓库其它社交读取同口径；③已登录直开 `/feed` 不再闪登录引导——本地有登录痕迹时先显示读取态，待 `initAuth` 确认后再进 Feed 或引导。证伪 2 条：用户名 ASCII/密码合成/主页文案均为用户当日明确裁定（PRD/DESIGN 同步按约定留 epic 收口）；密码合成规则在 verifier 架构下只能客户端校验。补丁后复验：`node --check`、构建/打包、Feed 矩阵 20 条 + 故事 2 回归 25 条全过。

## Plan Change Log

## Review Triage Log

### Pass 1 (quick, 2026-12-08)

counts: high 0 / medium 1 / low 2 / false 2 / maybe-false 0

| # | finding (abbrev) | verdict | route | evidence |
|---|---|---|---|---|
| 1 | 用户名 ASCII 化与 PRD FR-AUTH-01 冲突；登录仍宽松成两套口径；注册 placeholder 提昵称但无昵称输入 | low | patch | 用户 2026-12-08 明确裁定注册限 ASCII、存量账号保持可用（登录宽松为迁移兼容，已点名记录），PRD 同步按约定 epic 收口；placeholder 与表单不符属实，已去掉昵称提示。 |
| 2 | 密码「字母+数字」只在前端校验，绕过接口可注册纯字母密码 | false | rejected | verifier 架构下服务端不接触明文密码（AGENTS 密码方案），合成规则只能在客户端；用户当日明确要求该规则。 |
| 3 | 主页 kicker/证号文案与头像尺寸改动静默偏离 DESIGN.md §4.9 | false | rejected | 该组改动是用户 2026-12-08 直接指令（v27 已部署），非本故事引入；DESIGN/PRD 同步按既定约定留 epic 收口。 |
| 4 | Feed 未过滤停用用户，停用账号仍出现在关注者 Feed | medium | patch | 属实且与仓库 active-only 口径不一致。JOIN 补 `u.status='active'`；复验矩阵全过。 |
| 5 | 已登录直开 /feed 先渲染登录引导（boot 顺序），网络差时可能停留 | low | patch | 属实（闪烁）。本地有登录痕迹时改为读取态，`initAuth` 落定后再进 Feed 或引导；复验通过。 |


## Design Notes

- 作者集合 = `mk.user_id = viewer OR mk.user_id IN (SELECT followee_id FROM follows WHERE follower_id = viewer)`；因此谓词 `visibleMarksClause(viewer.id, true)` 的 followers 分支对每个作者都成立，私密仅本人可见，零内联条件。
- `at = COALESCE(mk.watched_at, mk.created_at)`（与日志同口径）；游标 `<at>_<rowid>`，`ORDER BY at DESC, mk.rowid DESC`；导入记录同日同 `at` 时靠 rowid 稳定。
- 行数据只含 sid，片名/年份由客户端 `ALL_MOVIES` 解析；查不到片时跳过该行（防御）。
- Feed 视图沿用 `body.profile-on` 式切换：新增 `body.feed-on` 隐藏馆藏主区；`/feed` 与 `/u/*` 同法由 Worker 回退。
- 行点击 `openModal(m,{mode:'global'})`；日期显示 `YYYY-MM-DD`（等宽）。

## Verification

**Commands:**
- `node --check _src/_worker.js` -- expected: 语法通过
- `python3 _src/build_library.py` -- expected: 退出 0
- `python3 _src/package_dist.py` -- expected: dist/ 组装成功

**Manual checks (if no CLI):**
- 本地：A 发公开/仅关注者/私密各若干 + 注入 25 条历史记录验证分页；B 关注/取关 A 观察 Feed 变化；游客直开 /feed；点行开详情；390px 容器模拟无溢出。
