---
title: 'Story 1 — Personal profile page with avatar and bio'
type: feature
ticket: '1'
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
  - AGENTS.md
  - docs/DESIGN.md
  - docs/PRD.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** 个人空间只服务本人、不可分享，用户没有对外身份（无显示名/简介/头像），也无法把观影档案作为链接发出去。

**Approach:** 把 `#profileView` 参数化为「本人/访客」同一版面：新增 `/u/<username>` 直达路由（Worker 把 `/u/*` 回退为 index.html，客户端按路径渲染）、只读资料接口 `GET /api/users/:username`（含头像）、编辑接口 `POST /api/me/profile` 与 `POST /api/me/avatar`；头像客户端压缩为 ≤100KB JPEG 存 D1；新增分享按钮与「最近观看」横条。

## Boundaries & Constraints

**Always:**
- 只改 `_src/template.html`、`_src/_worker.js`、`sw.js`（VERSION v22→v23），经 `build_library.py` 生成；不重跑 `schema_v3.sql`。
- 访客/游客没有任何编辑或清空入口；所有写接口要求登录且只能改本人；记录弹层「只有保存记录会写入」语义不变。
- 馆藏页筛选/检索/记录、登录/注册/豆瓣导入、本人「已看 X 部」计数口径不变。
- 真实数据：无时间戳记录不伪造日期；时间口径与观影日志一致。

**Never:**
- 不做关注/友邻/逐条可见性/Feed/友邻均分/最爱片架（epic 后续 story）。
- 不做头像裁剪编辑器；不引外部存储（R2）；不新增数据库列（复用 `users.avatar_url` 存 data URL）。
- 不引入前端路由库；不用服务端模板渲染。

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| 直达主页 | GET `/u/<存在用户名>` | 200 index.html，客户端渲染该用户主页；本人含编辑/清空，访客无 | — |
| 不存在用户 | `/u/<不存在>` 或 API 404 | 「未找到该用户」空态 + 返回馆藏 | API 404 渲染空态 |
| 保存资料 | POST `/api/me/profile` `{display_name≤20, bio≤140}` | 200 返回新值；显示名空→NULL，界面回退用户名 | 超长 400；未登录 401 |
| 上传头像 | POST `/api/me/avatar` data URL（jpeg/png/webp，解码 ≤100KB） | 200 `avatar_ver`，各处头像即时刷新 | 格式/超限→400；未登录 401 |
| 移除头像 | POST `/api/me/avatar` `{data:null}` | 头像回退首字方印 | — |
| 取头像 | GET `/api/users/:u/avatar` | 200 图片字节 + `Cache-Control: public,max-age=300` | 无头像 404 |
| 分享 | 点「分享」 | 有系统分享则唤起，否则复制链接 + toast | 均不可用→toast 提示失败 |
| 最近观看 | 有已看记录 | 按观看时间倒序 8 部（海报+片名）；不足 8 全部 | 无记录→横条隐藏 |
| 会话过期 | 保存资料/头像 | 提示登录，界面保留输入 | 401→sessionExpired 语义 |

</frozen-after-approval>

## Code Map

- `_src/_worker.js` -- fetch 入口 L136-457；`currentUser` L44-57；`readJson` L130-134；`json` L5-6；API 同源门 L149-151；`/api/me` L240-254；API 404 L450（新路由插其前）；静态兜底 L456（`/u/*` 重写插其前）；`USER_RE` L71；D1 绑定 `env.tspdt_users`。
- `_src/template.html` -- 状态 L1063-1067（me/marks/markTimes/markRatings）；`applyServerMarks` L1727-1740；`initAuth` L2065-2092（L2078 取 `/api/me`）；`renderAccount` L1741-1760（`data-profile` L1747、`#btn-space` L1750）；`#profileView` L799-872；CSS §8.5 L377-430；`renderProfile` L2328-2414（改为读传入 `profileData`）；`watchedMovies` L2289-2293；图表 L2294-2312；日志 L2353-2387；片目 L2406-2413；`openProfile/closeProfile` L2415-2431；handler L2555-2584（`#profCats` 点击 L2563-2569，改仅本人绑定）；`openModal` L1572-1629；`toast` L1768-1775；`api()` L1686-1696；`E()` L1043；`POSTER` L1036；auth sheet 样式 L896-923；`syncBodyLock` L1635-1639；Esc L2586-2591；boot IIFE L2604-2612。
- `sw.js` -- `VERSION` L1（v22→v23）。
- `_src/build_library.py` -- `__DATA__` 注入 L155-167；`_src/package_dist.py` -- dist 组装 L9-34。
- `wrangler.toml` -- D1 绑定 L5-8（本地 dev 需显式 `--d1`）。

## Tasks & Acceptance

**Execution:**
- [x] `_src/_worker.js` -- 新增 `GET /api/users/:username`（资料+marks+markTimes+ratings+友邻/粉丝计数）、`GET /api/users/:username/avatar`（data URL 转字节）、`POST /api/me/profile`、`POST /api/me/avatar`；`/u/*` GET 重写回 index.html -- 直达链接与资料/头像的读写入口。
- [x] `_src/template.html` -- `renderProfile(profileData)` 参数化（本人/访客同一版面；访客无编辑/清空、片单行不可点）；新增编辑资料弹层（显示名/简介、用户名只读）、头像点击快捷更换（canvas 压缩 ≤100KB）、分享按钮、最近观看横条（含 CSS）；按 `location.pathname` 深链渲染 + pushState/popstate；404 空态 -- 用户可见的整条旅程。
- [x] `sw.js` -- VERSION 递增 -- 旧壳层缓存可更新。
- [x] 构建与本地验收 -- `build_library.py` → `package_dist.py` → `wrangler pages dev` 手动走查三视角与 390px。

**Acceptance Criteria:**
- Given 登录用户 A 打开 `/u/A` 直链或其账户名，then 显示显示名/头像（无则方印）/简介/摘要行（已看·评分·友邻·粉丝）、进度/构成/日志/片目与改造前一致，本人见「编辑资料」「清空记录」。
- Given 游客或另一账号打开 `/u/A`，then 同版面无编辑/清空入口，分享可用。
- Given A 保存显示名（≤20）与简介（≤140），then 头部即时更新、刷新保持；空显示名回退用户名；超长拒绝；用户名只读。
- Given A 上传 JPEG/PNG/WebP，then 压缩后 ≤100KB 上传即时生效；非法格式/超限拒绝且不保存；移除后回退方印；非本人无任何修改入口。
- Given 有已看记录，then 最近观看横条按时间倒序 8 部；无记录隐藏。
- Given 点分享，then 系统分享或复制链接+提示，打开即该主页；Given 访问不存在的用户名，then 未找到空态。
- Given 390px，then 无横向溢出，编辑与换头像可用。

## Implementation Notes

- 2026-12-08 实现子代理达到轮次上限（主体完成）；两处收尾项（访客进度提示文案、404 空盒插图）经确认已在代码中完成；由编排方完成验证。
- 文件：`_src/_worker.js`（`/api/users/:username` 与 `/avatar`、`/api/me/profile`、`/api/me/avatar`、`/u/*` 回退、头像魔数与体积校验）、`_src/template.html`（`profData` 参数化本人/访客、编辑资料弹层、头像压缩上传、分享、最近观看横条、`pushState`/`popstate` 路由、404 空态）、`sw.js`（VERSION v23）。
- 验证：`node --check` 通过；`build_library.py` 1388 部 / 6 片单；`package_dist.py` 47.7 MiB；本地 `wrangler pages dev` + 26 条 API 矩阵断言全部通过；内置浏览器实测访客页、404 空态、本人页、编辑资料（显示名/简介即时生效、空回退用户名）、分享（复制链接 toast）、头像上传（720px PNG → 客户端 512×512 JPEG）与移除。
- 注意：关闭弹层时 Chrome 报 aria-hidden＋焦点警告——与既有 auth/modal/record 弹层为同一模式，属既有行为，未改。
- 未自动覆盖：390px 视口（内置浏览器无法编程改宽，留人工按 DESIGN 验收宽度检查）；会话过期 401 路径（代码审阅通过，未构造过期会话）。

## Plan Change Log

## Review Triage Log

### Pass 1 (quick, 2026-12-08)

counts: high 0 / medium 1 / low 3 / false 1 / maybe-false 0

| # | finding (abbrev) | verdict | route | evidence |
|---|---|---|---|---|
| 1 | 访客主页片目卡用查看者全局 marks 渲染并保留 watch-tgl（访客可见「看过」按钮，卡片全无已看印） | medium | patch | 属实：`cardHTML` 读全局 `marks`，`renderProfile` 只传 `{global:true}`。已补 `watchedSet`/`readonly` 选项，访客卡用主人记录且无切换按钮；浏览器复验 1 张 watched 卡、0 个 toggle。 |
| 2 | 访客视角文案仍假定本人（`我的评分` tooltip、`你的作者地图`、空态「去馆藏里记录…」） | low | patch（与 #1 同根：访客适配不完整） | 属实：三处文案对访客语义错误。已按 `self` 分支给出访客文案；浏览器复验空用户访客页显示「该用户还没有…」。 |
| 3 | diff 内含首页检索/计数等无关改动，`renderNotes` 依赖 `build_library.py` 的 `ranked` | false | rejected | 该批改动早于本故事（会话起始 git status 即存在，用户批准在脏树上开发）；交付以整个工作树为单位，构建通过、注记正常渲染，未出现所述后果。 |
| 4 | `parseAvatarDataUrl` 先 `atob` 后才查 100KB，可让登录用户以超长 data URL 触发大体积解码 | low | patch | 属实但对已登录用户、受平台请求体上限约束。已在解析前加 `value.length > 140000` 预检；矩阵超限用例仍返回 400。 |
| 5 | 会话过期后关闭登录弹层，编辑器「保存资料」会关闭并丢弃输入，头像按钮静默无响应 | low | patch | 属实：`saveProfile` 的 `!canEditProfile` 分支关闭弹层；头像入口静默 return。已改为提示并重新打开登录弹层、保留编辑器；输入仍保留。 |

## Design Notes

- 头像复用既有 `users.avatar_url` 存 data URL（不迁移、不引 R2）；客户端 512px 最长边 + JPEG 质量阶梯压到 ≤100KB；头像 URL 带 `?v=<updated_at>` 破缓存；服务端校验前缀、类型与解码字节数。
- 本人与访客统一走 `GET /api/users/:username`（本人也取服务器态），避免为 `/api/me` 增字段；本地 marks 仍用于馆藏页。
- `#profCats` 行与「清空记录」只在本人模式绑定；访客进度行静态展示。
- 最近横条取 `markTimes` 按时间倒序前 8，时间口径与观影日志一致（COALESCE(watched_at, created_at)）。
- 路由最小化：进入主页 `pushState('/u/<u>')`，返回馆藏 `pushState('/')`，`popstate` 时按路径重渲染；不做子路径。
- 未找到用户时进入 profile 视图的空态（不弹层），保留「← 返回馆藏」。

## Verification

**Commands:**
- `python3 _src/build_library.py` -- expected: 退出 0，index.html 更新
- `node --check _src/_worker.js` -- expected: 语法通过
- `python3 _src/package_dist.py` -- expected: dist/ 组装成功且 < 50 MiB

**Manual checks (if no CLI):**
- `wrangler pages dev dist --d1=tspdt_users` 本地起服务（需本机 wrangler 与本地 D1），双账号 + 游客三视角走查：直链/刷新、编辑资料、头像上传/移除/超限拒绝、分享、最近横条、404 空态、390px 无横向溢出。
