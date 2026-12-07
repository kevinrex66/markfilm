# PRD 差距评审：TSPDT 千部佳片

- **被评文档**：`docs/PRD.md` v1.1（2026-11-27）
- **评审日期**：2026-11-30，对照代码快照 `edd45d7`
- **方法**：只读验证。每个断言附代码证据（文件:行号）；无法从代码确认的项列入"未决问题"，不当结论使用。

**一句话结论**：P0 范围在代码里基本都能找到对应实现，PRD 骨架可信；真正的问题集中在 5 处事实漂移、1 个多片库上线时会踩的坑，以及"指标/埋点"只写在纸上。

---

## 1. PRD 与代码不符（需改 PRD）

| # | PRD 位置 | PRD 写的 | 代码实际 | 证据 | 建议 |
|---|---|---|---|---|---|
| 1 | §11.2 | Service Worker 版本 `tspdt-watchlist-v2` | `tspdt-watchlist-v3` | `sw.js:1` | 改 PRD 为 v3 |
| 2 | §16 #8 | 旧 Qoder 站点"✅ 已删除" | 仓库仍跟踪 `.待看片库.qoder.site`（841 KB） | `git ls-files` | 删除文件，或把 PRD 改为"已下线但文件未清理" |
| 3 | §15 #3 | 站长 261 部导入方式仍是开放问题 | v1.1 通用豆瓣导入已解决该问题 | PRD §6.14 / `_src/_worker.js:259` | 关闭该开放问题 |
| 4 | §16 #1 vs §6.14 | 一处写"4 部隐藏条目已补"，一处写"10 部匿名隐藏" | 990 条可见 + 6（`extra6.json`）+ 4（`extra_watched.json`）= 1000；隐藏集合 10 部 | `_src/build_library.py:11-16`、`_src/template.html:489` | 统一为 10 部 |
| 5 | §6.2 FR-LIB-08 | 🚧"前端选择器代码已预留" | 选择器已实现（多片库时渲染下拉并写 `?catalog=`），但页面没有任何读取 `?catalog=` 的逻辑 | `_src/template.html:807-824`（只写不读） | 保持 🚧，但把原因改为"缺读取端"；见 §3 |

## 2. 代码已实现但 PRD 未写

| 项 | 证据 | 说明 |
|---|---|---|
| 全站禁收录：`robots.txt` Disallow all + `<meta name="robots" content="noindex, nofollow">` | `_src/package_dist.py:12`、`_src/template.html:11` | 隐私策略的落地方式，PRD §11.4 未提 |
| KDF 迭代次数协商与边界校验（100k–2M） | `_src/_worker.js:137-140` | PRD §11.3 只写了 310k，未写服务端接受范围 |
| 记住上次豆瓣 UID（localStorage `tspdt-douban-uid`） | `_src/template.html:1053` | 体验细节，PRD 未提 |
| `GET /api/catalogs` 已上线但前端不调用 | `_src/_worker.js:197`；前端 fetch 仅登录/注册/标记/导入等 6 个端点 | 接口存在，属预留；PRD §10.2 列为"现有接口"没有错，但应注明"未接入 UI" |

## 3. 已实现但有缺陷/风险（建议开 ticket）

| 严重度 | 项 | 证据 | 建议 |
|---|---|---|---|
| 高 | `?catalog=` 只写不读：切换片库会刷新回默认片库 | `_src/template.html:818-822` 写入参数；全文无 `searchParams.get('catalog')` | 补读取端（初始化 `DATA.catalog` 时按参数选），或在 FR-LIB-08 明确"多片库上线前必须补" |
| 中 | 生成的页面 meta description 仍写"748 部未看电影" | `_src/template.html:9`（现片库 1000 部） | 改为模板变量或固定为 1000 |
| 中 | 指标与埋点未接线：PRD §2.3 的 API p95、§12.1 的事件表在代码中无实现 | `_src/template.html` 无 analytics/埋点调用 | 决策：降为 Phase 2 目标，或接入 Cloudflare Web Analytics 并补最少的 3 个事件 |
| 低 | `dist/` 被 git 跟踪且与根目录镜像 | `git ls-files dist/` | 决策：dist 出库并在部署前构建，或保留但在 PR 模板中注明"勿手改" |
| 低 | `functions/api/health.js` 与 worker 内置 `/api/health` 重复 | `functions/api/health.js`、`_src/_worker.js:126` | 由维护者确认部署关系后删除或注明 |
| 低 | §16 #5 的"smoke test"在仓库中无脚本可复现 | 无 `package.json`/测试文件 | 改为"人工验证"或补一个最小冒烟脚本 |

## 4. 结构检查（validate 只读项）

- 无 `TODO/TBD/FIXME/XXX` 占位符，无待填模板变量。
- 文档无 frontmatter、无模板名；本次以 Initiative PRD 作为质量标尺比对，未改动任何标题或正文。
- 状态图例 ✅/🚧/📋 使用一致；建议 §16 验收表增加"证据"列（脚本或测试），让"✅"可复现。

## 5. 建议动作（优先级）

1. **PRD 修正批次**（低风险，半小时）：§11.2 改 v3；§16 #1 统一 10 部；删除 §15 #3；处理旧站点文件后修正 §16 #8。
2. **缺陷 ticket**：catalog 读取端（高）；meta description 更新（中）。
3. **产品决策**：埋点与 p95 是否属于 MVP 承诺；`functions/` 去留；`dist/` 是否入库。
4. 以上可由 Sofia 直接切成 epic/story。

## 未决问题

- `functions/` 目录是否参与部署（维护者确认前不作结论）。
- 埋点 / API p95 指标是否保留在 MVP 验收口径内。

## 证据索引

- `docs/PRD.md`（v1.1）
- `_src/template.html`：`L9`、`L11`、`L489`、`L807-824`、`L1053`
- `_src/_worker.js`：`L126`、`L137-140`、`L197`、`L259`
- `_src/build_library.py`：`L11-16`
- `_src/package_dist.py`：`L12`
- `sw.js`：`L1`
- `git ls-files`：`.待看片库.qoder.site`、`dist/`
