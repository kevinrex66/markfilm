---
type: epic
title: "Personal profile and neighbors"
parent: ""
sources:
  - docs/PRD.md
  - docs/DESIGN.md
  - AGENTS.md
companions: []
after: []
refined: true
status: in-progress
risk: medium
---

# Personal profile and neighbors

## Description

每位用户拥有可分享的个人主页 `/u/<username>`（本人与访客同一版面）；可编辑显示名/简介、上传头像、一键分享；单向关注他人即成为「友邻」（无需批准）；每条记录可单独设公开/仅关注者/私密（默认公开）；主页陈列最近观看与最爱片架；Feed 汇总友邻与自己的最近观看；电影评分区显示友邻均分。

## Outcome

用户能把观影档案作为链接分享出去、关注同好并陈列自己的最爱；不必逐个点开友邻主页就能看到友邻最近在看什么；每部电影上能听到自己友邻圈的平均评价。

## Requirements

- R1 (PRD §6.6 FR-SOCIAL-03、§7；用户 2026-12-07): `/u/<username>` 主页——显示名、头像（无则首字方印）、简介、摘要行（已看/评分/友邻/粉丝）、最近观看横条、六卷宗进度、观影构成、观影日志、已看片目；主页提供「分享」动作（本人与访客均可复制/系统分享链接）；本人额外有「编辑资料」「清空记录」。
- R2 (PRD §9.2、FR-AUTH-09；用户 2026-12-07): 可编辑显示名与简介；头像可上传/快捷更换（头像上直接换）/移除，客户端压缩、服务端校验类型与大小；用户名不可改。
- R3 (PRD §6.6 FR-SOCIAL-01/02；用户 2026-12-07): 关注/取关单向生效、无需对方批准、禁止自关注；主页显示友邻（我关注的人）与粉丝（关注我的人）的计数与列表；游客可浏览主页，关注需登录。
- R4 (PRD §6.6 FR-SOCIAL-05、FR-MARK-08、§4 隐私原则；用户 2026-12-07): 记录可设公开/仅关注者/私密（默认公开）；他人主页的统计、最近观看横条、日志、片目、评分与最爱片架只含对查看者可见的记录；本人视角与片单进度不变。
- R5 (PRD §7、§10.3；用户 2026-12-07): 独立「找人」入口按用户名或显示名搜索用户（片段、不区分大小写，不混入电影检索结果）；结果显示用户名、显示名、头像，点击进入主页。
- R6 (PRD §6.6 FR-SOCIAL-04、§3；用户 2026-12-07): Feed 按时间倒序展示我关注的友邻与我自己最近的记录（只列观看事实：谁、电影、评分、日期，不含短评文字），游标分页；只含对我可见的记录；有独立入口与直链、空态；登录可用。
- R7 (用户 2026-12-07): 档案详情评分区在豆瓣评分外显示「友邻均分 X.X（N 人）」：我关注的友邻中对本片有评分且对我可见的记录均值（不含自己）；无友邻评分或未登录时不显示；不改动豆瓣评分与本人评分展示。
- R8 (PRD FR-MARK-05；用户 2026-12-07): 记录可标记/取消「喜欢」（复用 `marks.is_favorite`）；主页展示最爱片架；访客按记录可见性过滤；无喜欢时隐藏或空态。

## Constraints

- C1: 只做增量迁移（`marks` 可见性列、头像存储列；`is_favorite` 已存在；`follows` 缺失则 `CREATE TABLE IF NOT EXISTS` 补建），不得对线上 D1 重跑 `schema_v3.sql`（AGENTS.md）。
- C2: 页面改动只改 `_src/template.html` 并经 `build_library.py` 生成；API 只改 `_src/_worker.js`（AGENTS.md）。
- C3: 头像仅本人可改；JPEG/PNG/WebP、压缩后 ≤100KB；存现有 D1，不引入外部存储依赖。
- C4: 无测试框架；浏览器验收，390px 无横向溢出（AGENTS.md）。
- C5: 壳层改动递增 `sw.js` 的 `VERSION`；交付时同步 DESIGN.md 与 PRD（§3/§6.6/§7/§10）状态。
- C6: 不改密码/会话方案与本人视角的片单计数口径（AGENTS.md）。
- C7: Feed 分页用游标（时间戳+id），不走 OFFSET 深翻。

## Done when

- 本人主页：改资料、头像上快捷更换、点「分享」得到可打开 `/u/A` 的链接；直链刷新可用。
- A/B 两账号：搜索、关注后双向列表与计数一致；取关消失；自关注被拒。
- 三档可见性在 B、C 与本人三种视角下正确，覆盖统计/横条/日志/片目/评分/最爱架。
- Feed：友邻+自己记录按时间倒序出现；私密与取关后消失；翻页无重复/丢失；空态清晰。
- 友邻均分：8/10 两位友邻 → 9.0（2 人）；私密不计；无评分不显示；游客不显示。
- 最爱片架：标记/取消「喜欢」即时反映；访客只见可见的最爱；390px 无溢出；DESIGN/PRD 同步、`VERSION` 递增。

## Boundaries

- 不做影评/点赞/评论/通知（PRD FR-REVIEW/FR-NOTIF，另行立项）。
- 不做好友申请/审批（友邻=单向关注，2026-12-07 裁定）。
- 不做用户名修改（FR-AUTH-09 仍 P2）。
- 不做自建片单的分享与可见性（仍私有，归 epic-user-lists）。
- Feed 不含短评文字、影评与片单动态；不做实时推送；不做全站/陌生人动态。
- 不做评分分布直方图（2026-12-07 未采纳）；不做「想看/在看」状态（FR-MARK-03 另有归属）。
- 均分只做「我的友邻」视角；`movies.cinefold_rating` 全站聚合仍不展示。
- Must not change: 密码与会话方案；`sw.js` 缓存策略本身（只递增 `VERSION`）；标记跨片库共享口径。

## References

- prd — docs/PRD.md, §3 名词、§4 角色与隐私、§6.6 FR-SOCIAL、§7 路由、§9.2 表、§10.3 规划接口、FR-MARK-05/08、FR-AUTH-09
- design — docs/DESIGN.md, §4.1 报头账户区、§4.8 弹层、§4.9 个人空间
- conventions — AGENTS.md
- code — _src/schema_v3.sql (users / follows / marks)、_src/_worker.js (`/api/me`、`/api/marks`)、_src/template.html (`#profileView`、`openProfile`)

## Notes

- Decision: 2026-12-07 独立 epic，不入 initiative-catalog-progress（其 Boundaries 不做关注/社区功能）；`active_initiative` 保持 initiative-catalog-progress。
- Decision: 2026-12-07 友邻=单向关注即可（无需互关/审批）；友邻列表=我关注的人，粉丝列表=关注我的人。
- Decision: 2026-12-07 记录隐私按条控制：公开/仅关注者/私密，默认公开；访客视角的统计与列表只计可见记录，本人视角不变。
- Decision: 2026-12-07 Feed 只列观看事实（谁/片/评分/日期），不含短评文字；含友邻与自己的记录（PRD §3 口径）。
- Decision: 2026-12-07 单 epic 6 story；initiative+2 epic 结构被否决；最爱片架独立成 story 6。
- Decision: 2026-12-07 借鉴乐评应用个人主页：分享、头像快捷更换、最爱片架、最近观看横条纳入；评分分布直方图不纳入。
- Decision: 2026-12-07 资料限制：显示名 ≤20 字符（空则回退用户名）、简介 ≤140 字；头像 JPEG/PNG/WebP、压缩后 ≤100KB、存现有 D1。
- Decision: 2026-12-07 友邻均分不含自己；≥1 位友邻评分即显示「X.X（N 人）」。
- Decision: 2026-12-07 构建顺序 1→2→3→4→5→6：story 4 先打通友邻可见记录的读取与分页，story 5 复用同一口径；story 6 风险最低、复用 story 1/3 版面与过滤，殿后（表序即构建序）。
- Decision: 2026-12-07 story 命名与编号以 BMad 现行为准：文件名保持 `story-<slug>.md` 不带数字；id 为 epic 内整数且永久不复用；跨 epic 引用用 `<epic id>.<entry id>` 点号形式（如 `1.3`）；不采用 story11 式命名。
- Decision: 2026-12-08 隐私通路单一可复用：记录可见性判定收敛为一个服务端共享谓词（本人全见 / 公开全见 / 仅关注者=查看者已关注主人）；Feed、友邻均分、最爱片架与后续「广播」类读取一律复用，不得各自内联条件。
- Decision: 2026-12-08 用户可见文案统一用「昵称」指代 display_name；示例文案不得使用真实用户名。
- Assumption: 线上 D1 已存在 `follows` 表（PRD FR-SOCIAL-01 标注「表就绪」）；涉及故事开工前只读核实，缺则增量补建。
- Source conflict: DESIGN.md §4.9 写个人空间「需登录」，与 R1/R3 的访客可浏览主页冲突；按 C5 在交付时修订 DESIGN.md。
