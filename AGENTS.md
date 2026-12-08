<!-- bmad:context -->
<!-- Verified 2026-12-07 against the working tree. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## Cinefold 影卷 (cinefold)

中文影迷的影史榜单观影进度 PWA（Cinefold 影卷）：6 个官方片单（TSPDT 1000 / 金棕榈 / 奥斯卡 / 威尼斯 / 视与听 / Letterboxd，并集 1353 部）共享一个总条目库（1388 部，含片单外独立影片）与一套全局「记录」；跨片单检索、评分、短评、豆瓣导入与个人空间已上线。无框架单页 `index.html`（数据内联），部署在 Cloudflare Pages + D1（`wrangler.toml` 绑定 `tspdt_users`），API 由 Pages 高级模式 worker `_src/_worker.js` 提供。产品与运维规范见 `docs/PRD.md`。

## Policy

- 禁止对线上 D1 重跑 `_src/schema_v3.sql`（含 DROP TABLE）；生产结构变更只能增量迁移。
- 禁止把 `AUTH_PEPPER` 写入代码或客户端；它是 Cloudflare secret，只在 worker 里通过 `env.AUTH_PEPPER` 读取。

## Where things are

- API、会话、豆瓣导入：`_src/_worker.js`（`/api/*` 路由，含 `/api/health`）；这是唯一 API 入口，根目录没有 `functions/` 目录
- 页面模板：`_src/template.html`（自 2026-12 重设计起为页面唯一可改源；`_bmad-output/ux-redesign/app/` 只是该轮改版的生成件，后续迭代直接改 template，勿再重跑 build_template.py 覆盖）
- 视觉与组件契约：`docs/DESIGN.md`；设计稿与组件册：`_bmad-output/ux-redesign/mock.html`
- 数据库结构：`_src/schema_v3.sql`（仅全新环境）；线上增量迁移放 `_src/migrate_*.sql`（如 `migrate_ratings.sql`）；种子：`python3 _src/gen_seed_sql.py` → `_src/seed_movies.sql`
- 发布目录 `dist/`：不入库（`.gitignore`）；由 `_src/package_dist.py` 从构建产物重新生成，部署前现构建

## Running and verifying

- 改页面只改 `_src/template.html` 和构建脚本；`index.html`、`movies.json`、`dist/` 会被构建覆盖，不手工编辑。
- 构建发布：`python3 _src/build_library.py` → `python3 _src/package_dist.py` → `wrangler pages deploy dist --project-name=cinefold --branch=main`（wrangler 不在项目依赖中，使用本机 CLI）。`dist/` 不入库，干净检出必须先跑前两条命令再部署。
- 没有测试框架，也没有 `package.json`；改动在浏览器里验证，移动端按 390px 宽检查。

## Conventions that differ from defaults

- 电影数据内联进 `index.html`（`const DATA`）；`movies.json` 只用于生成 D1 种子。
- 标记以豆瓣 sid 为键（`movie_id`），跨片库共享。
- 密码方案：客户端 PBKDF2-SHA256（310k）算 verifier，服务端只存 `HMAC(AUTH_PEPPER, verifier)`；不要引入明文密码传输或比较。
- `sw.js` 对壳层资源是 cache-first；改壳层资源时递增 `VERSION`，否则客户端继续用旧缓存。
- 界面口径用「记录」（记录看过 / 撤销记录 / 清空记录 / 保存记录），不用「标记」；「阅览证」只保留在登录 / 注册语境。

## Known pitfalls

- 直接改 `index.html` 而不是 `_src/template.html`：下次构建会被覆盖（已观察到）。
<!-- /bmad:context -->
