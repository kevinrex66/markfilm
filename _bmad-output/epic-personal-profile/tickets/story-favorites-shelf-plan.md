---
title: 'Story 6 — Favorites shelf'
type: feature
ticket: '6'
created: '2026-12-09'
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

**Problem:** 用户无法表达「最喜欢的影片」；主页没有像参考产品那样的最爱片架，访客也无从一眼看到口味。

**Approach:** 复用既有 `marks.is_favorite`（零迁移）：记录弹层加「喜欢」开关，保存时提交；资料接口在既有可见记录上附带 `favorites`（sid 列表，已按共享谓词过滤）；本人主页与访客页在片单进度上方渲染「最爱片架」（海报+片名、按观看时间倒序），无喜欢时隐藏。

## Boundaries & Constraints

**Always:**
- 片架内容 = 资料接口可见记录中 `is_favorite=1` 的子集：服务端在同一查询/谓词上过滤，**不得内联可见性条件**；访客/粉丝/本人三种视角自动正确。
- 「喜欢」只在记录弹层的「保存记录」写入；×/遮罩/Esc 关闭不产生写入；未携带 `favorite` 的调用（旧客户端/导入）不改变原值。
- 未登录修改返回 401；访客片架只读（卡片点击进档案详情，无编辑入口）。
- 无喜欢时片架隐藏；「喜欢」不等于片单（不进选择器、不参与片单计数）。
- 只改 `_src/_worker.js`、`_src/template.html`、`sw.js`（VERSION v32→v33）；文档同步留 epic 收口。

**Never:**
- 不在馆藏卡片、档案详情、Feed 或均分处新增喜欢展示；不做独立收藏夹页面。
- 不改已看计数/片单计数/可见性三档语义。

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| 标记喜欢 | 弹层打开「喜欢」并保存 | `is_favorite=1`；本人主页片架即时出现；回读一致 | 关闭弹层（×/遮罩/Esc）不写入 |
| 取消喜欢 | 再保存取消 | 片架移除；回读一致 | — |
| 访客过滤 | 喜欢记录设私密/仅关注者 | 访客片架不含私密；粉丝可见仅关注者；本人全见 | — |
| 旧客户端 | POST 无 `favorite` | 原值不变 | — |
| 未登录 | 修改喜欢 | 401，不写入 | login_required |

</frozen-after-approval>

## Code Map

- `_src/_worker.js` -- `watchedRows` L182（SELECT 增 `mk.is_favorite`）；资料路由 L~361（载荷增 `favorites`）；`/api/marks` GET（回读 `favorite`）与 POST（可选 `favorite`：boolean 校验、缺省不改）；`visibleMarksClause` L171；`is_favorite` 列已存在于 `schema_v3.sql`。
- `_src/template.html` -- 记录弹层 markup（`#record`，约 L1090-1110）；`openRecord/saveRecord`（状态与缓存 `markFav`，与 `markVis` 同步清理）；`renderProfile`（片架渲染，`profileEntries()` 已按 at 倒序且已过滤）；片架样式可复用 `.rstrip/.ritem`；`openModal`。
- `sw.js` -- `VERSION` v32（升 v33）。
- 构建：`build_library.py` → `package_dist.py`；本地 `wrangler pages dev dist --d1=tspdt_users=<id> --binding AUTH_PEPPER=…`。

## Tasks & Acceptance

**Execution:**
- [x] `_src/_worker.js` -- `watchedRows` 增 `is_favorite`；资料载荷增 `favorites`；单条回读增 `favorite`；POST 增可选 `favorite`（boolean、缺省不改） -- 数据面。
- [x] `_src/template.html` -- 记录弹层「喜欢」开关（回填+保存）、`markFav` 缓存、主页「最爱片架」（倒序、无则隐藏、访客只读、保存后即时刷新） -- 用户可见旅程。
- [x] `sw.js` -- VERSION v32→v33 -- 壳层缓存更新。
- [x] 构建与本地验收 -- `node --check` → 构建/打包 → 三视角矩阵与浏览器走查。

**Acceptance Criteria:**
- Given A 打开一条已看记录的弹层，when 打开「喜欢」并保存，then 主页片架即时出现该片；取消保存后移除；关闭弹层不写入。
- Given A 有若干喜欢，then 本人主页片架按观看时间倒序展示海报与片名；无喜欢时片架隐藏。
- Given 某喜欢记录设私密，then 访客片架不含该片；设仅关注者，then 粉丝可见；本人视角不受影响。
- Given 会话过期或未登录，then 修改喜欢返回登录要求且不写入。
- Given 390px，then 片架自适应无横向溢出。

## Implementation Notes
- 2026-12-09 评审补丁（编排方）：①`sendFav` 去掉 `!was`——新记录未触碰开关时也不显式提交，避免「他端已收藏、本端读回未完成时保存」清掉服务端喜欢；②保存时快照 `favValue`，成功回写用快照值，防止请求期间再点开关造成本地/服务端不一致；③`profileAuthExpired` 补清 `markFav`。证伪 3 条（访客详情弹层只写观者本人记录、与全站一致；清空记录后本人视图读已清空的全局集；主页文案为用户当日裁定）；文档同步记入 deferred-work 交 epic 收口。补丁后复验：构建/打包、最爱矩阵 10 条 + 故事 1–5 回归 26/25/23/20/9 全过。

## Plan Change Log

## Review Triage Log

### Pass 1 (quick, 2026-12-09)

counts: high 0 / medium 0 / low 3 / false 3 / maybe-false 0 (+1 defer)

| # | finding (abbrev) | verdict | route | evidence |
|---|---|---|---|---|
| 1 | 访客点最爱卡片打开的详情弹层可写（记录/编辑按钮） | false | rejected | 弹层操作只写观者自己的记录（全站一致模型），无法改主人数据；计划的「只读」指片架卡片本身与主人资料。 |
| 2 | 跨设备场景：读回未完成时保存会以 favorite=false 清掉服务端已存的喜欢 | low | patch | 属实（他端新建记录、本端 marks 未含）。`sendFav` 去掉 `!was`：未触碰且未知即不提交；复验通过。 |
| 3 | `profileAuthExpired` 未清 `markFav`（与 Design Notes 生命周期不一致） | low | patch | 属实。已补 `markFav = new Map()`。 |
| 4 | 清空记录后本人主页统计/最近观看仍显示已删记录 | false | rejected | 本人视图经 `profileMarks/profileTimes/profileRatings` 读全局集合，清空后即为空；片架另清 `profData.favorites` 已覆盖。 |
| 5 | 主页 kicker/证号文案偏离 DESIGN §4.9 | false | rejected | 用户 2026-12-08 直接裁定，文档同步按 C5 留 epic 收口（已记 deferred-work）。 |
| 6 | 保存请求期间可继续点「喜欢」开关，回写用新值造成不一致 | low | patch | 属实。保存时快照 `favValue` 并用于回写；复验通过。 |
| 7 | DESIGN/PRD 缺「喜欢」行与 favorites API 字段的权威记录 | — | defer | 无代码影响；`deferred-work.md` 已登记一次性文档同步。 |


## Design Notes

- 资料载荷 `favorites` 从同一 `watchedRows` 结果过滤（`is_favorite=1`），可见性随谓词一并生效；客户端片架 = `profileEntries()`（at 倒序）∩ favorites。
- 保存成功后：本人视图本地更新 `profData.favorites` 并 `renderProfile()`；他人视图无需处理（服务端已过滤）。
- 开关文案「♡ 喜欢 / ♥ 已喜欢」，沿用 `.btn-text` 小按钮形态；`markFav` 与 `markVis/markComments` 同生命周期清理。
- POST 的 `favorite` 仅接受 boolean；省略/null 不改（与 visibility 模式一致）。

## Verification

**Commands:**
- `node --check _src/_worker.js` -- expected: 语法通过
- `python3 _src/build_library.py` -- expected: 退出 0
- `python3 _src/package_dist.py` -- expected: dist/ 组装成功

**Manual checks (if no CLI):**
- 本地 pages dev：A 标记/取消喜欢；本人片架排序与隐藏；B（粉丝）与游客片架的私密/仅关注者表现；旧客户端 POST 保持原值；390px 无溢出。
