---
title: 'Story 3 — Each record chooses its audience'
type: feature
ticket: '3'
created: '2026-12-08'
status: built
baseline_revision: '39513637ce9034914d081a6fb0ea9c0743d45f86'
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

**Problem:** 记录没有可见性：任何访客都能看到全部记录与评分，用户无法只对粉丝或只对自己保留某些观影记录。

**Approach:** 给 `marks` 增可见性列（公开/仅关注者/私密，默认公开，增量迁移）；可见性判定收敛为**一个服务端共享谓词** `visibleMarksClause(viewerId, viewerFollowsOwner)`，主页读取与后续 Feed/均分/最爱/广播一律复用；记录弹层加三档控件，`GET /api/marks?sid=` 回读档位，`POST /api/marks` 可选写入。

## Boundaries & Constraints

**Always:**
- 共享谓词只实现一次；任何读取他人记录的路径（本故事的资料接口，后续 Feed/均分/最爱/广播）复用它，不得内联条件。
- 本人视角与片单进度恒不受影响；非本人只拿到谓词放行的记录（统计/横条/日志/片目/评分同源过滤）。
- 记录弹层「只有保存记录会写入」不变：×/遮罩/Esc 只关闭。
- 新记录默认公开；未携带可见性的旧客户端调用不改变已有档位。
- 迁移只增量：新增 `_src/migrate_marks_visibility.sql`；同步 `schema_v3.sql`（全新环境）；线上不重跑任何 schema。
- 只改 `_src/_worker.js`、`_src/template.html`、`sw.js`（VERSION v24→v25）、`_src/schema_v3.sql` + 新迁移文件；文档（DESIGN/PRD）留 epic 收口同步。

**Never:**
- 不做 Feed/友邻均分/最爱片架（后续 story 消费同一谓词）；不做通知/广播本体。
- 不改变豆瓣导入与 `/api/marks/import` 的行为（导入记录默认公开）。
- 不实现逐条「部分字段可见」（评分与短评随记录整体生效）。

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| 保存三档 | 记录弹层选公开/仅关注者/私密并保存 | 该档写入；`GET /api/marks?sid=` 回读同档；新记录缺省公开 | 非法档位 400 保持原值；关闭弹层不写入 |
| 私密 | 他人（粉丝/陌生人/游客）打开 /u/A | 统计、横条、日志、片目、评分均不含该条；本人全见 | — |
| 仅关注者 | 已关注 A 的 B 打开 | B 可见并计入；未关注者与游客不可见、不计入 | 取关后立即不可见 |
| 切换档位 | 改档保存 | 他人视角立即按新档过滤，无需重新记录 | — |
| 会话过期 | 保存档位 | 登录要求，不写入 | 401 → 登录弹层 |

</frozen-after-approval>

## Code Map

- `_src/_worker.js` -- `watchedRows` L166（改收可见性子句）；资料路由 L309-358（`viewerFollowing` 已在此计算，可作谓词入参）；`/api/marks` GET L460（补 `visibility` 回读）；`/api/marks` POST L474（补可选 `visibility` 写入）；`/api/marks/import` L518（不动）；`/api/me` 用 `watchedRows`（不传子句=本人全见）；`follows` 查询模式参照 L336-340。
- `_src/template.html` -- 记录弹层 markup（`#record`，约 L1050-1082）；`openRecord` L2004（预填需增档位缓存）；`saveRecord` 紧随（请求体加 `visibility`）；状态声明 L1980；`/api/marks?sid=` 预填 L1705；分段控件样式 `.seg`（工具栏/阅览证）可参照。
- `_src/schema_v3.sql` -- `marks` L143-156（增 `visibility` 列，全新环境）。
- `_src/migrate_marks_visibility.sql` -- 新建：`ALTER TABLE marks ADD COLUMN visibility TEXT NOT NULL DEFAULT 'public' CHECK (...)`。
- `sw.js` -- `VERSION` v24（升 v25）；构建 `build_library.py` / `package_dist.py`；本地 D1 迁移用 wrangler CLI 直接 `d1 execute --local --file`。

## Tasks & Acceptance

**Execution:**
- [x] `_src/migrate_marks_visibility.sql` + `_src/schema_v3.sql` -- 增量迁移与全新环境同步 -- 数据模型落地。
- [x] `_src/_worker.js` -- 新增共享谓词 `visibleMarksClause(viewerId, viewerFollowsOwner)`（本人全见/公开全见/仅关注者=查看者已关注主人）；`watchedRows` 接收子句并在资料路由传入；`/api/marks` GET 回读 `visibility`、POST 校验并写入（缺省不改） -- 隐私单一通路。
- [x] `_src/template.html` -- 记录弹层加三档可见性控件与说明、`openRecord` 预填（本地缓存 + 回读）、`saveRecord` 提交档位 -- 用户可见的选择。
- [x] `sw.js` -- VERSION v24→v25 -- 旧壳层缓存更新。
- [x] 构建与本地验收 -- 本地应用迁移 → `node --check` → 构建/打包 → 三用户（主人/粉丝/陌生人）+ 游客矩阵与浏览器走查。

**Acceptance Criteria:**
- Given A 保存一条记录，then 默认公开；弹层可改三档并随「保存记录」写入，回读同档；×/遮罩/Esc 不改档位；非法档位请求被拒且保持原值。
- Given 一条私密记录，when B（粉丝）或 C（陌生人）或游客打开 /u/A，then 统计、横条、日志、片目、评分都不含该条；A 本人视角与片单进度不变。
- Given 一条仅关注者记录，when 粉丝 B 打开，then 可见并计入；未关注者与游客不可见、不计入；B 取关后立即不可见。
- Given 档位在三档间修改，then 他人视角立即生效，无需重新记录。
- Given 会话过期，when 保存档位，then 登录要求且不写入。
- Given 390px，then 可见性控件可用且无横向溢出。

## Implementation Notes

- 2026-12-08 评审补丁（编排方，Quick 三发现全部修复）：①撤销记录改由服务端 `DELETE ... RETURNING` 回传档位/评分/短评，「撤销」恢复保持原档（不再降级公开）；②关注/取关成功后改 `loadProfile` 重读资料，仅关注者记录随关系即时出现/消失；③保存时若档位未知且用户未动控件则**不提交** visibility（新增组合不降级）。补丁过程中自验又抓两处：`sendVis` 声明顺序（TDZ）导致保存请求未发出——已修正；未提交档位时错误缓存默认档——改为不缓存强制回读。复验：`node --check`、构建/打包、故事 3 矩阵 23 + 故事 1 回归 26 + 故事 2 回归 25 全过；浏览器复验撤销恢复保私密、快速保存仍私密、重开弹层回读「私密」、关注/取关即时刷新。

- 2026-12-08 已部署：先 `d1 execute --remote --file=_src/migrate_marks_visibility.sql`（列生效、默认 public），再 `pages deploy dist`（cinefold, main, sw v25）；线上冒烟全绿（health、/u/ 深链、资料接口 261 条、404、搜索）。

## Plan Change Log

## Review Triage Log

### Pass 1 (quick, 2026-12-08)

counts: high 2 / medium 1 / low 0 / false 0 / maybe-false 0

| # | finding (abbrev) | verdict | route | evidence |
|---|---|---|---|---|
| 1 | 撤销记录的「撤销」恢复把私密/仅关注者记录以默认公开重建（本地未缓存档位时） | high | patch | 属实：`unwatch` 只从本地缓存取档位，缺失即 `null`，服务端视为不改、INSERT 命中默认 public。已让服务端 `DELETE ... RETURNING` 回传档位/评分/短评并用于恢复；复验撤销恢复仍为私密。 |
| 2 | 取关后「仅关注者」记录仍留在页面（toggleFollow 只重渲染旧 marks） | medium | patch | 属实：计数更新但 `profData.marks` 未重取，违反「取关后立即不可见」。已改为成功后 `loadProfile` 重读；浏览器复验关注即出现、取关即消失。 |
| 3 | 档位读回未完成时点「保存记录」会把已有的仅关注者/私密记录改回公开 | high | patch | 属实：保存总是提交 visibility，读回慢/失败时以默认 public 覆盖。已加 `sendVis` 门槛（未知且未触碰控件则不提交）；浏览器复验「开弹层立即保存」后服务端仍为私密、重开回读正确。 |


## Design Notes

- **共享通路（用户 2026-12-08 裁定）**：`visibleMarksClause(viewerId, viewerFollowsOwner)` 返回 `{sql, binds}`，语义：`mk.visibility='public' OR (viewer 是本人) OR (mk.visibility='followers' AND 查看者已关注主人)`。资料路由复用已有 `viewerFollowing` 查询结果；stories 4/5/6 与后续广播按同签名复用。
- `watchedRows(env, userId, clause?)`：不传子句=不过滤（`/api/me` 本人）；传子句=拼接 `AND <sql>`。
- POST 写入：先 `INSERT`（新行 `visibility` 缺省 `'public'`），再在既有 `sets` UPDATE 中仅在携带时加入 `visibility = ?`；导入路径不传该字段，行为不变。
- GET 单条回读：`SELECT ... mk.visibility`，响应 `mark.visibility`；客户端加 `markVis` 本地缓存，`openRecord` 仅在评论与档位都缓存时跳过回读。
- 弹层控件：`.vis-seg` 三档分段（公开/仅关注者/私密）+ 一行说明（公开=所有人；仅关注者=你的粉丝；私密=仅自己），沿用 `.seg` 视觉语言与两色纪律。

## Verification

**Commands:**
- `node /Users/kevin/.npm/_npx/d77349f55c2be1c0/node_modules/wrangler/wrangler-dist/cli.js d1 execute tspdt-users --local --file=_src/migrate_marks_visibility.sql` -- expected: 本地 D1 增加列
- `node --check _src/_worker.js` -- expected: 语法通过
- `python3 _src/build_library.py` -- expected: 退出 0
- `python3 _src/package_dist.py` -- expected: dist/ 组装成功

**Manual checks (if no CLI):**
- 本地 pages dev：A/B/C 三账号——A 各建一条公开/仅关注者/私密记录；游客、C、B、A 四种视角看 /u/A 的统计/日志/片目/评分；B 取关后仅关注者条目消失；A 弹层三档切换保存与回读；390px 控件可用。
