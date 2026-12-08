# Cinefold 影卷 · 产品需求文档（PRD）

| 项目 | 内容 |
| --- | --- |
| 产品名称 | Cinefold 影卷（Cinefold） |
| 文档版本 | v1.6 |
| 文档状态 | 生效（MVP 已上线） |
| 更新日期 | 2026-12-07 |
| 关联站点 | https://cinefold.pages.dev/ |
| 技术栈 | Cloudflare Pages + Pages Functions（`_worker.js`）+ D1（SQLite）+ Service Worker（PWA） |
| 数据来源 | 豆瓣豆列《TSPDT 1000 Greatest Films（2025 年 1 月版）》（doulist 160639482）+ 豆瓣电影条目 |
| 当前片库 | 6 个官方片单 / 片单并集 1353 部（TSPDT 1000 / 金棕榈 86 / 奥斯卡 99 / 威尼斯 71 / 视与听 100 / Letterboxd 498）/ 总条目库 1388 部（含 35 部片单外独立影片）/ 站长账号 `sungh66` 已导入 261 部豆瓣已看 / 注册用户可自助导入自己的豆瓣已看 |

**修订记录**

| 版本 | 日期 | 修改人 | 说明 |
| --- | --- | --- | --- |
| v0.1 | 2026-11-23 | — | 单机静态片库（748 部未看） |
| v0.2 | 2026-11-27 | — | PWA 化、单机“已看”标记 |
| v1.0 | 2026-11-27 | — | 多用户注册登录、云端标记、1000 部完整片库、可扩展表结构；本文档首版 |
| v1.1 | 2026-11-27 | — | 注册用户自助导入豆瓣已看（公开收藏逐页抓取 + 预览确认 + 匿名隐藏条目勾选） |
| v1.2 | 2026-11-30 | — | 代码对照评审后的事实修正：SW 版本、隐藏条目数、多片库切换现状、旧站点状态、关闭已解决问题 |
| v1.3 | 2026-11-30 | — | 部署与仓库卫生：API 收敛为 `_src/_worker.js` 单入口（删除重复的 `functions/api/health.js`）；`dist/` 移出 git、部署前由构建脚本现生成；清理旧站点归档 `.待看片库.qoder.site` |
| v1.4 | 2026-11-30 | — | 指标归属调整：API p95 与埋点事件表标为 Phase 2 目标，MVP 只用 Cloudflare 自带统计 |
| v1.5 | 2026-11-30 | — | 代码事实校正：§11.2 SW 版本改为 v4；FR-LIB-08 / FR-CAT-02 / §7 反映 `?catalog=` 读取端已实现，剩余多片单数据与计数归 initiative-catalog-progress（状态仍为 🚧） |
| v1.6 | 2026-12-07 | — | 事实同步：Cinefold 影卷品牌与域名；6 个官方片单 / 并集 1353 部（总条目库 1388）；FR-LIB-08 / FR-CAT-02 / §7 置为已实现；§11.2 SW 版本改为 v22 |

---

## 1. 背景与机会

### 1.1 问题陈述

影迷面对“影史榜单”类内容时存在四个断点：

1. **清单散落**：TSPDT、视与听、AFI 等榜单以豆列/文章/表格形式存在，无法统一追踪“我看了多少、还差哪些”。
2. **进度不可迁移**：豆瓣“看过”是个人资产，但无法按某个榜单切片查看，也难以与朋友共享进度。
3. **筛选能力弱**：豆列页只能按收藏时间排序，无法按类型、年代、导演、国家、评分交叉筛选，更难做“下一步看什么”的决策。
4. **缺少社区**：看完之后无处交流；豆瓣影评面向全站，缺少“同好看过同一份榜单”的语境。

### 1.2 现有方案与不足

| 方案 | 优点 | 不足 |
| --- | --- | --- |
| 豆瓣豆列 | 条目全、评分/演职员完整 | 无法按榜单统计进度；筛选弱；无跨用户对比 |
| Letterboxd | 社区成熟、评分/影评完善 | 国内访问不稳定；TSPDT 榜单需手工整理；中文资料少 |
| Notion/Excel 自建 | 完全自定义 | 维护成本高；缺海报与元数据；无社区 |
| 本产品 MVP | 榜单即产品；筛选/进度/社区一体；PWA 可安装 | 起步阶段，社区与内容生态待建设 |

### 1.3 机会

- 以“**榜单策展 + 个人进度 + 同好社区**”三段式切入，先把 TSPDT 1000 做到极致，再横向扩展更多权威榜单（视与听、AFI、金棕榈、奥斯卡等）。
- 目标是成为中文影迷的“**影史榜单进度与讨论入口**”。

---

## 2. 产品定位与目标

### 2.1 一句话定位

> 一个按权威榜单组织片库、让每个人记录自己的观影进度，并与同好交流的影迷社区。

### 2.2 目标用户（Persona）

| 画像 | 特征 | 核心诉求 |
| --- | --- | --- |
| 进阶影迷（核心） | 已看 500+ 部，主动找片单 | 补齐短板、按导演/年代规划观影、记录与回顾 |
| 电影学生/研究者 | 需要体系化拉片单 | 结构化筛选、榜单元数据、可引用 |
| 创作者（导演/编剧/影评人） | 需要参考坐标系 | 类型/流派分布、榜单交叉对比 |
| 普通观众（外围） | 想“补经典”但不知从何下手 | 入门路线、高分推荐、低门槛标记 |
| 站长/运营（内部） | 维护片库与社区 | 批量导入豆列、内容审核、用户管理 |

### 2.3 产品目标与成功指标

**北极星指标（NSM）**：周活跃“有效记录用户”数（一周内至少新增 1 条标记或 1 篇影评的去重用户）。

| 层级 | 指标 | MVP 目标（3 个月） | 说明 |
| --- | --- | --- | --- |
| 获取 | 注册转化率（访问→注册） | ≥ 8% | 登录才可标记 |
| 激活 | 新用户 24h 内标记 ≥ 3 部 | ≥ 50% | 首次体验价值 |
| 留存 | 次周留存 | ≥ 25% | 标记/影评驱动回访 |
| 社区 | 有影评的用户占比 | ≥ 10% | Phase 2 起考核 |
| 内容 | 每片平均影评数 | ≥ 0.2 | Phase 2 起考核 |
| 质量 | API p95 延迟 | Phase 2 目标（< 400ms） | MVP 不考核；全球边缘节点 |
| 成本 | 月基础设施成本 | ≤ $0（免费额度内） | Cloudflare 免费计划 |

### 2.4 非目标（明确不做）

- 不做视频播放/片源聚合（版权风险）。
- MVP 不做原生 iOS/Android 应用（以 PWA 交付；Phase 3 再评估）。
- 不做私信/群聊（Phase 3 评估）。
- 不做商业化（会员/广告）直至社区成型。
- 不做全量豆瓣用户数据抓取；只导入用户主动授权的“已看”。

---

## 3. 名词与核心概念

| 名词 | 定义 |
| --- | --- |
| 片库 / 豆列（Catalog） | 一个由权威来源（如 TSPDT）定义的电影集合，带独立排名与说明。可并存多个。 |
| 条目（Catalog Item） | 某部电影在某个片库中的位置（排名、备注）。同一电影可在多个片库中。 |
| 电影（Movie） | 豆瓣条目级别的作品实体（豆瓣 ID 唯一），含标题、年份、评分、海报、类型、国家、导演、演员等。 |
| 记录（Mark，界面称「记录」） | 用户对某部电影的个人状态：想看 / 在看 / 已看；可附个人评分（0–10，支持半星粒度）、短评、收藏、观看时间。每人每片仅一条。 |
| 进度（Progress） | 用户在某个片库中“已看条目数 / 总条目数”。 |
| 影评（Review） | 用户对某部电影的长文评价，含可见性（公开/仅关注者/私密）、评分、点赞。每人每片一条（MVP 规划）。 |
| 片单（List） | 用户自建的收藏集（可与片库无关），支持排序与备注。 |
| 关注（Follow） | 单向社交关系；A 关注 B 后可在 Feed 中看到 B 的公开动态。 |
| Feed | 关注用户与自己的动态流（标记、影评、片单更新）。 |
| 游客 | 未登录用户：可浏览片库与筛选，不可标记/写影评/关注。 |

---

## 4. 角色与权限

| 能力 | 游客 | 注册用户 | 站长/管理员 |
| --- | --- | --- | --- |
| 浏览片库、筛选、搜索 | ✅ | ✅ | ✅ |
| 查看电影详情 | ✅ | ✅ | ✅ |
| 标记已看/想看/在看 | ❌（引导登录） | ✅ | ✅ |
| 个人评分/收藏 | ❌ | ✅ | ✅ |
| 影评（公开/关注者/私密） | ❌ | ✅ | ✅ |
| 关注/取关、Feed | ❌ | ✅ | ✅ |
| 片单 | ❌ | ✅ | ✅ |
| 导入自己的豆瓣已看 | ❌ | ✅（一次性） | ✅ |
| 片库导入/下架、用户封禁、内容审核 | ❌ | ❌ | ✅ |
| 查看他人进度（公开资料） | ✅（按隐私设置） | ✅ | ✅ |

隐私原则：**MVP 阶段的标记仅本人可见**（没有公开接口）；社区化（Phase 2）后再开放「默认公开，可改为仅关注者/私密」，并把选择权交给用户。

---

## 5. 用户故事与关键旅程

### 5.1 核心旅程 A：新用户从榜单到第一条标记

```mermaid
flowchart LR
  A[打开分享链接] --> B[浏览片单片库（6 卷）]
  B --> C[筛选 1960s / 剧情 / 日本]
  C --> D[点开《东京物语》详情]
  D --> E[点「标记已看」]
  E --> F{已登录?}
  F -- 否 --> G[注册/登录弹窗]
  G --> H[注册成功并自动完成标记]
  F -- 是 --> I[标记成功 + 进度更新]
  H --> I
  I --> J[片单进度更新]
```

验收要点：匿名用户的标记意图不能丢失（登录成功后自动执行待定标记）。

### 5.2 核心旅程 B：影迷写影评并进入 Feed

```mermaid
flowchart LR
  A[已看某片] --> B[详情页写影评]
  B --> C[选择可见性 + 评分]
  C --> D[发布]
  D --> E[关注者的 Feed 出现动态]
  E --> F[点赞/评论]
```

### 5.3 核心旅程 C：导入豆瓣已看

```mermaid
flowchart LR
  A[注册完成] --> B[设置页/首启引导]
  B --> C[输入豆瓣主页或授权抓取]
  C --> D[系统匹配榜单条目]
  D --> E[预览可导入 N 部]
  E --> F[确认导入]
  F --> G[进度更新]
```

> 已实现：登录后点「导入记录」，输入豆瓜 ID 或主页链接；服务端逐页读取其**公开**「看过」列表，按条目 ID 匹配本片库，预览新增数量后确认写入；同时导入个人星级、短评与看过日期。要求豆瓜收藏对所有人可见。2026-12-04 起不再展示匿名隐藏条目的勾选区。

---

## 6. 功能需求

优先级：P0 = MVP 必须；P1 = 第二阶段；P2 = 后续。状态：✅ 已上线 / 🚧 开发中 / 📋 规划。

### 6.1 账号与身份（FR-AUTH）

| 编号 | 需求 | 优先级 | 状态 | 说明 |
| --- | --- | --- | --- | --- |
| FR-AUTH-01 | 用户名 + 密码注册 | P0 | ✅ | 用户名 2–20 位（中英文/数字/`_`/`-`），大小写不敏感唯一；密码 ≥ 8 位 |
| FR-AUTH-02 | 登录 / 退出 | P0 | ✅ | HttpOnly + Secure + SameSite=Lax Cookie；30 天会话 |
| FR-AUTH-03 | 密码安全存储 | P0 | ✅ | 浏览器端 PBKDF2-SHA256（310,000 次）派生校验值；服务端仅存 HMAC(pepper, verifier)，不接触明文 |
| FR-AUTH-04 | 登录限流 | P0 | ✅ | 同一 IP + 用户名 10 分钟内失败 ≥ 10 次返回 429 |
| FR-AUTH-05 | 注册防滥用 | P1 | 📋 | 邮箱/手机号验证或邀请码；MVP 为开放注册，仅限流 |
| FR-AUTH-06 | 忘记密码 | P1 | 📋 | 需邮件服务（Resend/Cloudflare Email），当前无邮箱字段 |
| FR-AUTH-07 | 第三方登录（GitHub/Apple） | P2 | 📋 | 降低注册门槛 |
| FR-AUTH-08 | 账号注销与数据导出 | P1 | 📋 | 导出标记/影评为 JSON；30 天冷静期 |
| FR-AUTH-09 | 修改密码/用户名 | P2 | 📋 | 需重新派生 verifier 并吊销全部会话 |

**边界与异常**

- 用户名已存在 → 409「该用户名已被注册」。
- 登录失败统一返回「用户名或密码不正确」，避免枚举。
- 会话过期时，前端标记操作返回 401 → 弹出登录并保留待定动作。
- 密码错误 400ms 延迟，降低爆破速率。

### 6.2 片库浏览与筛选（FR-LIB）

| 编号 | 需求 | 优先级 | 状态 | 说明 |
| --- | --- | --- | --- | --- |
| FR-LIB-01 | 展示片库（海报墙） | P0 | ✅ | 片单并集 1353 部（总条目库 1388）海报懒加载；卡片显示名次、片名、年份、国家、导演、类型、评分 |
| FR-LIB-02 | 按类型筛选 | P0 | ✅ | 多标签电影任一匹配；条形图可点击、可取消 |
| FR-LIB-03 | 按年代/年份筛选 | P0 | ✅ | 年代柱状图与年份直方图切换；年份下拉 |
| FR-LIB-04 | 按导演/国家筛选 | P0 | ✅ | Top 榜可点击 + 全量下拉 |
| FR-LIB-05 | 搜索 | P0 | ✅ | 片名/导演/演员/类型/国家/年份；忽略大小写、全半角及 `·` `/` 空格等分隔符；空格分隔的多关键词需同时命中；≥4 字中文、≥3 位英文支持跳字容错；有搜索词时按相关度排序；输入防抖 120ms；因「已看/未看」状态被隐藏时提示「全部」中的匹配数；搜索词非空时跨全部片单检索总条目库，结果去重并以馆藏码 CF-<sid> 标识、标注所属片单，清空后回到当前片单 |
| FR-LIB-06 | 排序 | P0 | ✅ | TSPDT 排名 / 年份 / 评分 / 片名 |
| FR-LIB-07 | 状态筛选 | P0 | ✅ | 未看 / 已看 / 全部（登录后计数） |
| FR-LIB-08 | 多片库切换 | P1 | ✅ | 数据层 `catalogs`；6 个官方片单真实 `sids`/`ranks`（1000 / 86 / 99 / 71 / 100 / 498）；选择器与 `?catalog=` 已上线，选项计数与片单成员一致 |
| FR-LIB-09 | 虚拟滚动/分页 | P1 | 📋 | 1000 部尚可全量渲染；万级片库需虚拟列表 |
| FR-LIB-10 | 票房/时长/语言等扩展字段 | P2 | 📋 | 表中已预留 `runtime_minutes`、`summary` |

**交互规范**

- 筛选条件可组合（AND），同一维度内单选、再次点击取消。
- 统计图随其他筛选条件联动（facets），但“全量分析”区块保持片库静态口径。
- 空结果展示引导文案；登录用户的“已看”为空时提示如何标记。

### 6.3 标记系统（FR-MARK）

| 编号 | 需求 | 优先级 | 状态 | 说明 |
| --- | --- | --- | --- | --- |
| FR-MARK-01 | 标记「已看」 | P0 | ✅ | 卡片右上角按钮；乐观更新 + 失败回滚；Toast 撤销 |
| FR-MARK-02 | 取消标记 | P0 | ✅ | 同按钮切换；详情弹窗内可操作 |
| FR-MARK-03 | 想看/在看 | P1 | 📋 | 表字段 `status` 已支持；需 UI/筛选/计数 |
| FR-MARK-04 | 个人评分（0–10） | P1 | ✅ | `marks.rating` 0–10；UI 5 星、支持 0.5 星粒度（1 星=2 分）；记录弹层内打分，档案可「编辑记录」改/清；「导入记录」导入个人星级×2 |
| FR-MARK-05 | 收藏（喜欢） | P1 | 📋 | `is_favorite` |
| FR-MARK-06 | 观看时间/重看次数 | P2 | 📋 | `watched_at` 已有（「导入记录」写入「看过」日期）；重看次数需扩展列 |
| FR-MARK-07 | 批量记录/导入 | P1 | ✅ | 账号区「导入记录」：豆瓜已看 + 个人评分 + 短评 + 看过日期；见 6.14 FR-IMPORT 与 FR-AUTH-08 |
| FR-MARK-08 | 标记隐私 | P1 | 📋 | 默认公开；支持仅关注者/私密 |
| FR-MARK-09 | 清空记录 | P1 | ✅ | 个人空间「清空记录」，二次确认；`POST /api/marks/clear` 删除该用户全部记录（含评分/短评） |
| FR-MARK-10 | 个人短评 | P1 | ✅ | `marks.comment`；「导入记录」解析导入，记录弹层可写/改（≤1000 字），档案详情展示 |

**并发与一致性**

- 标记为幂等 upsert；同一用户重复点击以最后一次请求为准。
- 离线时禁止修改标记并提示；在线恢复后以服务器状态为准。

### 6.4 进度与统计（FR-PROG）

| 编号 | 需求 | 优先级 | 状态 |
| --- | --- | --- | --- |
| FR-PROG-01 | 账号区显示「已看 X 部」（全局去重）；各片单显示「已看 / 总数」；不显示全库总数/百分比/总进度条 | P0 | ✅ |
| FR-PROG-02 | 片库整体分析（类型/年代/导演/国家/评分） | P0 | ✅ |
| FR-PROG-03 | 个人进度分析（我的类型/年代分布 vs 全库） | P2 | 📋 |
| FR-PROG-04 | 年度观影回顾 | P2 | 📋 |

### 6.5 影评（FR-REVIEW）

| 编号 | 需求 | 优先级 | 状态 | 说明 |
| --- | --- | --- | --- | --- |
| FR-REVIEW-01 | 发布/编辑/删除影评 | P1 | 📋 | 表 `reviews` 就绪；唯一约束 user+movie |
| FR-REVIEW-02 | 可见性 | P1 | 📋 | public / followers / private |
| FR-REVIEW-03 | 附评分 | P1 | 📋 | `reviews.rating` |
| FR-REVIEW-04 | 剧透折叠 | P2 | 📋 | 需 `has_spoiler` 列 |
| FR-REVIEW-05 | 点赞 | P1 | 📋 | `review_likes` |
| FR-REVIEW-06 | 评论/回复 | P2 | 📋 | 需新表 `comments` |
| FR-REVIEW-07 | 敏感内容审核 | P1 | 📋 | 关键词 + 举报 + 人工 |

### 6.6 关注与 Feed（FR-SOCIAL）

| 编号 | 需求 | 优先级 | 状态 |
| --- | --- | --- | --- |
| FR-SOCIAL-01 | 关注/取关 | P1 | 📋（表 `follows` 就绪） |
| FR-SOCIAL-02 | 粉丝/关注列表 | P1 | 📋 |
| FR-SOCIAL-03 | 用户主页（进度、最近标记、影评） | P1 | 📋 |
| FR-SOCIAL-04 | Feed（关注者动态） | P1 | 📋 |
| FR-SOCIAL-05 | 隐私：隐藏进度/影评 | P1 | 📋 |

### 6.7 片单（FR-LIST）

| 编号 | 需求 | 优先级 | 状态 |
| --- | --- | --- | --- |
| FR-LIST-01 | 创建/编辑片单 | P2 | 📋（表就绪） |
| FR-LIST-02 | 添加电影、排序、备注 | P2 | 📋 |
| FR-LIST-03 | 分享/可见性 | P2 | 📋 |

### 6.8 发现与搜索（FR-DISC）

| 编号 | 需求 | 优先级 | 状态 |
| --- | --- | --- | --- |
| FR-DISC-01 | 影片检索（跨片单）/筛选 | P0 | ✅ |
| FR-DISC-02 | 全站搜索（用户/影评/片单） | P2 | 📋（建议 FTS5） |
| FR-DISC-03 | 推荐（基于未看高分/同好） | P2 | 📋 |

### 6.9 多片库/豆列（FR-CAT）

| 编号 | 需求 | 优先级 | 状态 |
| --- | --- | --- | --- |
| FR-CAT-01 | 多片库数据模型 | P0 | ✅（`catalogs` + `catalog_items`） |
| FR-CAT-02 | 片库选择器 | P1 | ✅（6 片单真实 `sids`/`ranks`；选择器与 `?catalog=` 已上线，计数与成员一致） |
| FR-CAT-03 | 站内导入豆列（后台脚本/管理端） | P1 | 📋 |
| FR-CAT-04 | 用户自定义片库 | P2 | 📋 |

**接入新豆列的标准流程**

1. 确认来源合法性（公开榜单/自有豆列）。
2. 抓取条目（排名、备注、豆瓣 ID），补齐元数据与海报。
3. 生成片单数据文件（`lists_resolved.json` / `lists_movies.json`）；运行构建脚本。
4. 写入 `catalogs` / `catalog_items`（同一电影复用 `movies` 行）。
5. 前端片库选择器出现新条目；无需改表。

### 6.10 通知（FR-NOTIF）

| 编号 | 需求 | 优先级 | 状态 |
| --- | --- | --- | --- |
| FR-NOTIF-01 | 站内通知（关注/点赞/评论） | P2 | 📋 |
| FR-NOTIF-02 | 邮件通知 | P2 | 📋 |
| FR-NOTIF-03 | PWA Push | P3 | 📋（iOS 支持有限） |

### 6.11 设置与隐私（FR-SET）

| 编号 | 需求 | 优先级 | 状态 |
| --- | --- | --- | --- |
| FR-SET-01 | 资料编辑（昵称/头像/简介） | P1 | 📋（`users` 字段就绪） |
| FR-SET-02 | 隐私设置 | P1 | 📋 |
| FR-SET-03 | 数据导出 | P1 | 📋 |
| FR-SET-04 | 注销账号 | P1 | 📋 |

### 6.12 管理后台（FR-ADMIN）

| 编号 | 需求 | 优先级 | 状态 |
| --- | --- | --- | --- |
| FR-ADMIN-01 | 片库导入/更新/下架 | P1 | 📋 |
| FR-ADMIN-02 | 用户查询/封禁 | P1 | 📋 |
| FR-ADMIN-03 | 举报处理/影评审核 | P1 | 📋 |
| FR-ADMIN-04 | 运营数据看板 | P2 | 📋 |

### 6.13 PWA 与离线（FR-PWA）

| 编号 | 需求 | 优先级 | 状态 |
| --- | --- | --- | --- |
| FR-PWA-01 | 添加到主屏幕、全屏运行 | P0 | ✅ |
| FR-PWA-02 | 离线浏览片库/海报 | P0 | ✅（缓存已浏览海报） |
| FR-PWA-03 | 离线队列（标记待同步） | P2 | 📋（当前离线只读） |
| FR-PWA-04 | 更新提示/版本管理 | P1 | 📋 |

### 6.14 导入记录（FR-IMPORT）

| 编号 | 需求 | 优先级 | 状态 | 说明 |
| --- | --- | --- | --- | --- |
| FR-IMPORT-01 | 按豆瓜 ID 读取公开「看过」 | P1 | ✅ | 输入豆瓜 ID 或主页链接；服务端逐页抓取 `movie.douban.com/people/:uid/collect`（30 条/页），仅返回与本片库匹配的 sid |
| FR-IMPORT-02 | 预览后确认 | P1 | ✅ | 显示扫描数 / 匹配数 / 新增数及片名列表；仅新增「已看」，不删除已有记录 |
| FR-IMPORT-03 | 幂等与错误反馈 | P1 | ✅ | 重复导入提示「全部已记录」；收藏未公开 / 豆瓜验证 / 用户不存在分别提示 |
| FR-IMPORT-04 | 匿名隐藏条目勾选 | P1 | ❌（2026-12-04 移除） | 不再展示匿名隐藏条目；仅导入豆瓜可见的匹配项 |

**边界与异常**

- 仅读取公开收藏；豆瓣返回 404/403 或权限页时提示「用户不存在」或「收藏不公开」。
- 豆瓣可能对高频访问返回安全验证（跳转 `sec.douban.com`），提示稍后再试；客户端按 4 页并发、逐批推进，失败即中止且不写入。
- 匿名抓取看不到限制级条目；2026-12-04 起不再在结果页展示隐藏条目勾选，仅导入豆瓜可见的匹配项。
- 单次导入上限 1000 部；写入用 `INSERT … SELECT json_each(?)` 单语句完成，幂等 upsert。

---

## 7. 信息架构与页面清单

| 路由 | 页面 | 权限 | 状态 |
| --- | --- | --- | --- |
| `/` | 片库主页（海报墙 + 分析 + 工具栏） | 公开 | ✅ |
| `/?catalog=<slug>` | 指定片单（6 个官方片单真实 `sids`/`ranks`） | 公开 | ✅ |
| 影片详情（弹窗） | 元数据、标记、豆瓣链接 | 公开 | ✅ |
| 登录/注册（弹窗） | 账号流程 | 公开 | ✅ |
| `/u/<username>` | 用户主页 | 公开/按隐私 | 📋 |
| `/feed` | 关注动态 | 登录 | 📋 |
| `/reviews/<id>` | 影评详情 | 按可见性 | 📋 |
| `/lists/<id>` | 片单 | 按可见性 | 📋 |
| `/settings` | 设置/隐私/导入/导出 | 登录 | 📋 |
| `/admin` | 管理后台 | 管理员 | 📋 |

导航原则：MVP 单页；后续增加顶部导航（片库 / 发现 / Feed / 我的）。

---

## 8. 交互规范与边界条件

**状态设计**

| 状态 | 表现 |
| --- | --- |
| 加载中 | 骨架屏/占位色块；按钮 loading 文案 |
| 空态 | 引导文案（例：登录后可记录进度） |
| 错误态 | 顶部 Toast，可重试；表单内联错误 |
| 离线 | 顶部轻提示；标记按钮禁用并说明 |
| 未登录操作 | 弹出登录/注册；成功后自动完成原动作 |

**性能交互**

- 海报 `loading="lazy"` + `referrerpolicy` 本地化资源。
- 筛选/搜索防抖；输入 120ms、更新整页列表。
- 卡片点击打开弹窗；键盘 Enter/Space 等价；Esc 关闭。
- 焦点管理：弹窗打开时聚焦首个输入；关闭恢复。

**文案与本地化**

- 全站中文；日期使用 ISO/中文习惯；数字千分位。
- 排名统一展示 `#31`；缺失排名显示 `—`。

---

## 9. 数据模型

### 9.1 ER 概览

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o{ marks : records
  users ||--o{ reviews : writes
  users ||--o{ follows : follows
  users ||--o{ lists : owns
  movies ||--o{ marks : marked
  movies ||--o{ reviews : reviewed
  movies ||--o{ catalog_items : appears
  catalogs ||--o{ catalog_items : contains
  movies ||--o{ movie_genres : has
  genres ||--o{ movie_genres : tagged
  movies ||--o{ movie_countries : has
  countries ||--o{ movie_countries : produced
  movies ||--o{ movie_credits : credits
  people ||--o{ movie_credits : works
  reviews ||--o{ review_likes : liked
  lists ||--o{ list_items : contains
```

### 9.2 表清单

| 表 | 作用 | 关键字段 | 约束/索引 |
| --- | --- | --- | --- |
| `users` | 账号 | `username`、`username_lc`、`verifier_hash`、`kdf_iterations`、`display_name`、`bio`、`avatar_url`、`status`、`created_at/updated_at/last_login_at` | `username_lc` 唯一；`status` 枚举 |
| `sessions` | 会话 | `token_hash` PK、`user_id`、`expires_at`、`last_seen_at`、`ua`、`ip_hash` | `user_id`、`expires_at` 索引 |
| `follows` | 关注 | `follower_id`、`followee_id`、`created_at` | 复合 PK；禁止自关注 |
| `movies` | 电影 | `douban_id` 唯一、`title`、`original_title`、`year`、`douban_rating`（豆瓣聚合分）、`cinefold_rating`（Cinefold 分数，预留，暂不展示）、`douban_votes`、`poster_path`、`genres_json`、`countries_json`、`director_text`、`cast_text`、`summary`、`runtime_minutes`、`douban_url` | `year` 索引 |
| `catalogs` | 片库/豆列 | `slug` 唯一、`title`、`description`、`source`、`source_id`、`cover_path`、`item_count`、`is_public` | — |
| `catalog_items` | 片库-电影 | `catalog_id`、`movie_id`、`rank`、`note`、`added_at` | 复合 PK；`(catalog_id, rank)` 索引 |
| `genres` / `movie_genres` | 类型 | `name` 唯一 | 多对多 |
| `countries` / `movie_countries` | 国家 | `name` 唯一 | 多对多 |
| `people` / `movie_credits` | 人物/演职员 | `name` 唯一；`role`（director/actor/writer）、`billing` | 复合 PK |
| `marks` | 个人标记 | `user_id`、`movie_id`、`status`（wish/watching/watched）、`rating` 0–10（个人评分，1 星=2 分）、`comment`（个人短评）、`is_favorite`、`watched_at`、`created_at/updated_at` | 复合 PK；电影/用户状态索引 |
| `reviews` | 影评 | `user_id`、`movie_id`、`content`、`rating`、`visibility`、`deleted_at` | `unique(user_id, movie_id)` |
| `review_likes` | 影评点赞 | `user_id`、`review_id`、`created_at` | 复合 PK |
| `lists` / `list_items` | 片单 | `title`、`visibility`；`position`、`note` | 复合 PK |
| `auth_throttle` | 限流 | `k`（IP+用户名）、`fails`、`window_start` | PK |

**设计说明**

1. 排名属于 `catalog_items`，而非 `movies`：同一电影可在多个榜单中有不同名次。
2. `marks` 以 `movie_id` 关联，天然跨片库生效（换榜单不影响进度）。
3. 类型/国家/导演同时保留 JSON 文本（快速渲染）与规范化表（检索/聚合）。
4. `reviews` 与 `marks` 解耦：写影评不强制已看（产品层可限制）。
5. 全表使用整数时间戳（毫秒）；软删除仅影评（`deleted_at`）。

### 9.3 数据血缘

| 数据 | 来源 | 更新方式 |
| --- | --- | --- |
| 片库条目与排名 | 豆瓣豆列（评语字段=排名） | 脚本抓取 → `catalog.json` → D1 |
| 电影元数据 | 豆瓣电影条目（导演/主演/类型/国家/年份/评分） | 抓取 + 人工校验 |
| 海报 | 豆瓣图片（需 `Referer: https://movie.douban.com/`） | 下载→WebP（420px，约 30KB/张） |
| 用户标记/影评 | 站内产生 | API 写入 D1 |

---

## 10. API 设计

### 10.1 通用约定

- 同源 JSON API，前缀 `/api/`；`Content-Type: application/json`。
- 鉴权：HttpOnly Cookie `wl_session`（30 天）；`SameSite=Lax`；HTTPS。
- CSRF：非 GET 请求若带 `Origin`，必须与站点同源。
- 缓存：所有 API `Cache-Control: no-store`。
- 错误：`{ "error": "code_or_message" }` + HTTP 状态码；前端展示中文 message。

### 10.2 现有接口

全部接口由 Pages 高级模式 worker `_src/_worker.js` 单一入口提供；仓库根目录不再有 `functions/` 目录（2026-11-30 删除重复的 `functions/api/health.js`）。

| 方法 | 路径 | 鉴权 | 说明 |
| --- | --- | --- | --- |
| GET | `/api/health` | 否 | D1 连通性检查 |
| GET | `/api/catalogs` | 否 | 公开片库列表（含条目数） |
| POST | `/api/register` | 否 | `{username, verifier, iterations}` → 建号 + 会话 |
| POST | `/api/login` | 否 | `{username, verifier}` → 会话 + 已看 sid 列表 |
| POST | `/api/logout` | 是 | 删除会话并清 Cookie |
| GET | `/api/me` | 是 | `{user:{username}, marks:[douban_id], markTimes:[[sid, ms]], ratings:[[sid, 0–10]]}`；未登录 401 |
| GET | `/api/marks?sid=` | 是 | 单条记录 `{mark:{watched, at, rating, comment}}`；档案详情与记录弹层按需读取 |
| POST | `/api/marks` | 是 | `{sid, watched, rating?, comment?}`；upsert/删除；`rating` 0–10 或 `null` 清除，`comment` ≤1000 字或 `null` 清除；返回计数 |
| POST | `/api/marks/clear` | 是 | 删除该用户全部标记，返回删除条数 |
| GET | `/api/import/douban?uid=&start=` | 是 | 读取豆瓣公开「看过」一页（30 条，`start` 为 30 的倍数），返回 `{matched, items:[{sid, at, rating, comment}], scanned, total, done}` |
| POST | `/api/marks/import` | 是 | `{items:[{sid, at, rating, comment}]}` 批量标记/校正（≤1000）；`rating`/`comment` 只补空缺不覆盖；返回计数 |

### 10.3 规划接口（Phase 2/3）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/catalogs/:slug` | 片库元数据 + 条目（分页），供多片库切换 |
| GET | `/api/movies/:sid` | 电影详情（含演职员、所属片库） |
| PUT | `/api/marks/:sid` | 设置状态/评分/收藏/隐私 |
| GET | `/api/users/:username` | 公开资料、进度、最近动态 |
| POST/DELETE | `/api/users/:username/follow` | 关注/取关 |
| GET | `/api/feed` | 关注者动态（游标分页） |
| GET/POST/PUT/DELETE | `/api/reviews` | 影评 CRUD |
| POST | `/api/reviews/:id/like` | 点赞 |
| GET/POST | `/api/lists` | 片单 CRUD |
| GET | `/api/export` | 导出个人数据 |
| DELETE | `/api/account` | 注销 |

### 10.4 错误码

| HTTP | error | 场景 |
| --- | --- | --- |
| 400 | `bad_json` / `invalid_sid` / `invalid_iterations` / `invalid_start` / `豆瓣 ID 格式不正确` | 参数非法 |
| 401 | `login_required` | 未登录/会话过期 |
| 403 | `bad_origin` / `该用户的收藏不公开，无法读取` | 跨站请求 / 豆瓜隐藏收藏 |
| 404 | `movie_not_found` / `没有找到这个豆瓣用户` | 片库无此片 / 豆瓣 uid 不存在 |
| 409 | `该用户名已被注册` | 注册冲突 |
| 429 | `尝试次数过多，请 10 分钟后再试` | 登录限流 |
| 500 | `server_error` / `server_not_configured` | 环境缺失/D1 异常 |
| 502 | `读取豆瓣失败` / `豆瓣要求安全验证` / `豆瓣暂时不可用` | 导入时豆瓣反爬或网络异常 |

---

## 11. 非功能需求

### 11.1 性能

| 指标 | 目标 |
| --- | --- |
| 首屏（4G） | < 2.5s 可交互；HTML ~666KB（含内嵌数据） |
| 海报 | 懒加载；单张 < 50KB（WebP 420px）；已浏览海报缓存 |
| API p95 | Phase 2 目标：< 400ms（D1 查询 < 50ms）；MVP 不考核，仅用 Cloudflare 自带统计 |
| 长列表 | 1388 张卡片全量渲染可用；> 2000 需虚拟列表 |
| 静态资源 | 全量约 48MB；Cloudflare 边缘缓存 |

### 11.2 可用性与 PWA

- Service Worker：`tspdt-watchlist-v22`；核心壳预缓存；海报运行时缓存；API 永不缓存。
- 导航网络优先、离线回退缓存；登录页/错误页不写缓存。
- 版本升级：新 SW `skipWaiting` + 清理旧 cache；Phase 2 提供“有新版本”提示。
- 离线：片库可浏览；标记离线只读（Phase 2 支持队列同步）。

### 11.3 安全

| 项 | 方案 |
| --- | --- |
| 密码 | 客户端 PBKDF2-SHA256 310k（盐=`tspdt-v1:`+用户名小写）→ 传输 verifier；服务端 `HMAC-SHA256(pepper, verifier)` 存储，常数时间比较 |
| 会话 | 32 字节随机 token；服务端仅存 SHA-256；HttpOnly/Secure/SameSite=Lax；30 天 |
| CSRF | 同源 Origin 校验 + SameSite |
| 注入 | 全部 D1 prepared statements；前端统一转义 |
| XSS | 无 `dangerouslySetInnerHTML`；模板转义标题/影评；CSP（Phase 2） |
| 限流 | 登录 10 次/10 分钟/IP+用户名；注册限流（Phase 2） |
| 枚举 | 登录统一错误；注册仅在冲突时提示 |
| 密钥 | `AUTH_PEPPER` 存 Cloudflare Secret；不落代码/客户端 |
| 权限 | 所有写操作校验会话；管理员接口（Phase 2）独立鉴权 |
| 数据 | 无支付/身份证；仅用户名、密码校验值、标记/影评 |

**已知安全取舍（如实披露）**

- 无邮箱验证/找回密码；账号丢失无法自助恢复（Phase 2 解决）。
- 开放注册无验证码，存在批量注册风险；依赖限流与后续人机验证。
- 密码方案将 PBKDF2 放在客户端，服务端只做 HMAC，能抵御库泄露后的离线破解；但无法防御已被控制的客户端（与所有 Web 登录相同）。

### 11.4 隐私与合规

- 数据最小化：不采集手机号/邮箱（MVP）、不采集精确位置。
- Cookie 仅会话必需，无第三方追踪；分析使用 Cloudflare 聚合数据。
- 用户可导出/注销（Phase 2）；影评与进度支持私密。
- **版权**：豆瓣条目文本/海报仅作个人学习与低流量展示；不提供片源；公开运营前需评估豆瓣 ToS 与海报授权，必要时替换为 TMDB 等授权源。
- 未成年人：无年龄门槛内容分类，影评需审核机制（Phase 2）。

### 11.5 可访问性

- 语义化按钮/表单；键盘可达；焦点可见；弹窗 aria-modal/Esc。
- 对比度 ≥ 4.5:1（正文）；支持 `prefers-reduced-motion`。
- 触控目标 ≥ 40px（移动端）。

### 11.6 兼容性

- iOS Safari 15+（PWA 安装、离线）、Android Chrome 100+、桌面 Chrome/Edge/Safari/Firefox 最新两个大版本。
- 不支持 IE。

### 11.7 成本与配额（Cloudflare 免费计划）

| 资源 | 免费额度 | 当前用量（估算） |
| --- | --- | --- |
| Pages 静态请求 | 无限（带宽公平使用） | 35MB 资源 |
| Workers 请求 | 100,000/天 | 每次页面加载 ≈ 1 + 海报数（如果全部走 Worker） |
| Workers CPU | 10ms/请求 | API < 2ms；静态透传 < 1ms |
| D1 存储 | 5GB | < 2MB |
| D1 读/写 | 5M 行读/天、100k 行写/天 | 标记写 ≈ 1 行/次 |

> 风险：若日活增大，静态资源请求经 Worker 转发会消耗请求配额；Phase 2 可将静态资源改为直连（减少 Worker 调用）或升级 Workers Paid（$5/月）。
> 访问控制：当前为公开站点（浏览无需登录），标记需登录；如改为私密社区，可加邀请码/验证。

---

## 12. 指标与埋点

> 本节的埋点事件与漏斗为 **Phase 2 目标**；MVP 不接入自建埋点，只使用 Cloudflare 自带统计（PV/UV、错误率）。

### 12.1 关键事件

| 事件 | 触发 | 属性 |
| --- | --- | --- |
| `page_view` | 页面加载 | catalog、referrer |
| `filter_apply` | 筛选/搜索 | 维度、值 |
| `register` / `login` / `logout` | 账号动作 | 来源（弹窗/入口） |
| `mark_toggle` | 标记/取消 | sid、结果 |
| `review_publish` | 发布影评 | movie、可见性 |
| `follow` | 关注 | target |
| `import_douban` | 导入 | 数量 |
| `pwa_install` | 安装 | 平台 |

> 隐私友好：优先使用 Cloudflare Web Analytics（无 Cookie）；不自建第三方追踪。

### 12.2 漏斗

（Phase 2 起基于上述事件计算）访问 → 注册 → 首次标记 → 3 部标记 → 7 日回访 → 首次影评/关注。

---

## 13. 发布计划

### 13.1 当前 MVP（2026-11-27 已上线）

- 6 个官方片单并集 1353 部（总条目库 1388，含 35 部片单外独立影片；含 10 部豆瓣匿名隐藏条目）
- 用户名密码注册登录、30 天会话
- 每人独立“已看”标记 + 进度
- 类型/年代/年份/导演/国家/状态筛选、搜索、排序
- PWA 安装与离线浏览
- 注册用户自助导入豆瓣已看（输入豆瓣 ID，公开收藏逐页读取，预览后确认）
- Cloudflare Pages + D1 + Worker；公开浏览

### 13.2 Phase 2（建议 4–6 周）

1. ✅ 通用豆瓣导入流程（v1.1 已完成）
2. 想看/在看状态、个人评分、收藏（P1）
3. 影评 CRUD + 点赞 + 可见性（P1）
4. 关注/粉丝 + 用户主页 + Feed（P1）
5. 邮箱验证 + 找回密码（P1，引入邮件服务）
6. 注册人机验证（P1）
7. 管理后台最小集：片库导入、用户查询、举报处理（P1）

### 13.3 Phase 3（2–3 个月）

- 多片库上线（视与听、AFI、金棕榈等）；片库选择器
- 片单功能、全站搜索（FTS5）、推荐
- 通知（站内/邮件/PWA Push）
- 年度回顾、个人数据导出/注销
- 原生 App 评估（Capacitor/WKWebView 壳或 PWA 足够）

### 13.4 里程碑与依赖

| 里程碑 | 依赖 | 风险 |
| --- | --- | --- |
| M1 MVP | 片库数据、Cloudflare 账号 | 豆瓣数据可用性 |
| M2 社区 | 影评/关注、内容审核 | 冷启动、审核人力 |
| M3 多片库 | 新榜单数据授权 | 版权与抓取稳定性 |
| M4 增长 | SEO/分享/邀请 | 合规与运营 |

---

## 14. 风险与缓解

| 风险 | 影响 | 缓解 |
| --- | --- | --- |
| 豆瓣反爬/条目下架 | 片库缺条目、海报失效 | 本地化海报；增量抓取；错误条目人工补录；预留 TMDB 数据源 |
| 豆瓣反爬导致导入失败 | 新用户导入受阻 | 逐页低频读取（4 页并发）、失败即停并提示稍后重试；必要时以粘贴导入兜底 |
| 海报/条目版权 | 公开运营风险 | 低流量个人展示；上线前评估授权；可替换授权图片源 |
| 免费额度耗尽 | 服务不可用 | 监控；静态直连；必要时升级 $5/月 |
| 开放注册滥用 | 垃圾账号/内容 | 限流、验证码、邮箱验证、举报与封禁 |
| 密码无找回 | 用户流失 | Phase 2 邮箱验证与重置 |
| `pages.dev` 国内波动 | 访问不稳 | 自定义域名（Cloudflare 代理）/备用托管 |
| 单人维护 | 迭代慢 | 文档化（本 PRD + 运维手册）；自动化脚本 |
| 内容安全（影评） | 合规风险 | 审核队列、敏感词、举报、私密默认（可选） |

---

## 15. 待定问题（Open Questions）

1. 是否将“标记”默认公开？建议默认公开，提供一键私密。
2. 影评是否需要“已看”前置？建议不强制，但提示。
3. 多片库的排名/备注展示规则：切换片库后个人进度是否按片库分别计算（建议是）。
4. 是否引入邮箱/手机号（影响找回与通知）。
5. 域名与品牌：是否使用自有域名（如 tspdt.example.com）。
6. 商业化与运营主体：个人项目 vs 社区运营（影响合规与内容审核投入）。

---

## 16. MVP 验收标准（现状）

| # | 验收项 | 结果 |
| --- | --- | --- |
| 1 | 6 个片单并集 1353 部（总条目库 1388）、排名/元数据/海报完整 | ✅（10 部匿名隐藏条目已补齐） |
| 2 | 匿名浏览与筛选（类型/年代/年份/导演/国家/搜索/排序） | ✅ |
| 3 | 注册/登录/退出，会话 30 天 | ✅ |
| 4 | 标记已看、取消、进度更新、刷新保持 | ✅ |
| 5 | 多账号隔离（A 的标记不影响 B） | ✅（smoke test） |
| 6 | 手机 390px 布局无横向溢出 | ✅ |
| 7 | PWA 安装、离线打开片库与已看海报 | ✅ |
| 8 | 旧 Qoder 站点下线 | ✅（已下线；仓库内 `.待看片库.qoder.site` 归档已清理） |
| 9 | 站长 261 部导入 | ✅（已导入 `sungh66`：261/261，含 4 部隐藏条目） |
| 10 | 关注/影评 UI | ⏳ Phase 2 |
| 11 | 注册用户自助导入豆瓣已看 | ✅（公开收藏逐页抓取 + 预览确认；实测 257 部自动匹配 + 勾选 4 部隐藏 = 261，服务端计数一致） |

---

## 17. 运维手册

### 17.1 部署

`dist/` 不入库（见 `.gitignore`），每次部署前必须在干净检出上依次重建；`package_dist.py` 会先清空 `dist/` 再重新组装，并断言产物小于 50 MiB。

```bash
# 构建片库数据（读取 doulist_raw / lists_* 等数据文件）
python3 _src/build_library.py

# 打包 dist（含 index/manifest/sw/_worker/icons/posters）
python3 _src/package_dist.py

# 部署到 Cloudflare Pages
wrangler pages deploy dist --project-name=cinefold --branch=main
```

### 17.2 数据库

> ⚠️ `schema_v3.sql` 是**初始化脚本**（含 DROP TABLE），只能在空库/全新环境执行。已有用户数据后，结构变更必须采用增量迁移（ALTER/新建表），不得直接重跑。

```bash
# 结构初始化（仅全新环境）
wrangler d1 execute tspdt-users --remote --file=_src/schema_v3.sql

# 片库种子（清空 movies/catalogs 后重灌，勿在生产有标记时执行）
python3 _src/gen_seed_sql.py
wrangler d1 execute tspdt-users --remote --file=_src/seed_movies.sql

# 查询
wrangler d1 execute tspdt-users --remote --command "SELECT COUNT(*) FROM movies"
```

### 17.3 备份与恢复

- D1 导出：`wrangler d1 export tspdt-users --remote --output=backup-YYYYMMDD.sql`（按官方 CLI 支持为准）。
- 用户标记为业务核心数据，建议每周导出；恢复需先建表后导入。
- 海报与前端资源在本地仓库与 Pages 部署中各有一份。

### 17.4 监控

- Cloudflare Analytics（PV/UV、错误率）。
- D1 查询耗时与错误（Worker 日志）。
- 每月检查免费额度与站点可用性（外部探针）。

### 17.5 回滚

- Pages 部署保留历史版本，可在控制台回滚到上一部署。
- D1 结构变更采用向后兼容迁移；先加列后删列，避免破坏线上。

---

## 18. 附录

### A. 豆瓣豆列抓取说明（供后续片库接入）

- 豆列 URL：`https://www.douban.com/doulist/160639482/`
- 筛选参数：`sub_type=2`（未看）/`sub_type=3`（已看）；需登录才能看到全部 1000 条（匿名仅 990 条）。
- 条目排名来自豆列“评语”字段（如 `评语：31`）。
- 图片需 `Referer: https://movie.douban.com/`，否则 418；建议下载后转 WebP 本地化。
- 抓取注意：分页 25 条/页；限速 ≥ 100ms；大批量抓取前确认账号状态。

### B. 新片库接入清单

1. 抓取豆列并解析为 `_src/lists_resolved.json`（sids / 排名）与 `_src/lists_movies.json`（新片元数据）。
2. 补齐电影元数据与海报（复用 `movies`，新增条目）。
3. 构建脚本已支持多 catalog 输出与选择器（`build_library.py`）。
4. D1 写入 `catalogs` + `catalog_items`。
5. 前端选择器与 `?catalog=` 路由已实现，接入后自动出现。
6. 回归：进度按片库统计、筛选/搜索、PWA 缓存。

### C. 术语表

- TSPDT：They Shoot Pictures, Don't They? 影史榜单。
- 豆列：豆瓣用户创建的条目集合。
- PWA：渐进式 Web 应用，可安装、可离线。
- Service Worker：浏览器后台脚本，负责缓存与离线。
- D1：Cloudflare 的 SQLite 托管数据库。

### D. 参考

- TSPDT 官网：https://www.theyshootpictures.com/
- 豆瓣豆列：https://www.douban.com/doulist/160639482/
- Cloudflare Pages / D1 / Workers 文档

---

*本文档随产品迭代更新；当前实现以线上站点与仓库代码为准。*