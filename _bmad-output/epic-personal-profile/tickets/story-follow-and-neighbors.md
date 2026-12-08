---
id: 2
type: story
title: "Follow and neighbors"
parent: epic-personal-profile
covers: [R3, R5]
after: [1]
refined: true
hitl: false
risk: medium
---

# Follow and neighbors

## Description

在他人主页可关注/取关（单向生效、无需批准），主页显示友邻与粉丝的计数与列表；独立的「找人」入口可按用户名搜索并进入主页。

## Requirements

1. **关注与取关** (R3)
   **Given** B 已登录并打开他人主页 /u/A（A≠B）
   **When** 点「关注」
   **Then** 按钮立即变为已关注态；B 的友邻列表与计数 +1，A 的粉丝列表与计数 +1，刷新后保持
   **When** 再次点击取关
   **Then** 双方列表与计数复原
   **And** 重复快速点击不产生重复关系

2. **禁止自关注** (R3)
   **Given** B 打开自己的主页
   **Then** 不显示关注按钮
   **And** 绕过界面直接请求自关注被拒绝，数据不变

3. **游客** (R3)
   **Given** 未登录
   **When** 点「关注」
   **Then** 打开登录弹层，不写入任何关系
   **And** 登录成功后回到原主页，关注需再次点击（不自动关注）

4. **友邻与粉丝列表** (R3)
   **Given** B 有关注的人与关注 B 的人
   **When** 打开友邻（我关注的人）或粉丝（关注我的人）列表
   **Then** 每行显示头像（无则首字方印）、显示名、用户名，点击进入其主页
   **And** 列表条数与主页计数一致；空列表显示空态

5. **找人** (R5)
   **Given** 任意访客（含未登录）
   **When** 在「找人」入口输入用户名或显示名（片段，不区分大小写）
   **Then** 返回匹配用户（用户名、显示名、头像），点击进入其主页
   **And** 无匹配时显示空态；电影检索行为不变，用户不出现在电影结果里

6. **摘要行计数** (R3)
   **Given** 关注关系变化
   **Then** 相关主页摘要行的友邻/粉丝数即时一致

7. **移动端** (R3, R5)
   **Given** 390px 视口
   **When** 关注、查看列表、找人
   **Then** 无横向溢出，操作可用

## Boundaries

- Must not change: 电影检索（片名/导演等）；登录与会话；本人已看/评分计数不受关注关系影响。
- 不做关注通知、Feed、友邻均分（后续故事）。
- 「找人」只按用户名与显示名匹配，不做推荐、不做批量导入。

## References

- parent — _bmad-output/epic-personal-profile/epic-personal-profile.md, Requirements R3/R5
- design — docs/DESIGN.md, §4.9 个人空间（列表沿用页面语言）
- prd — docs/PRD.md, §6.6 FR-SOCIAL-01/02、§7、§10.3
- schema — _src/schema_v3.sql `follows`（复合主键、禁止自关注）
- api — _src/_worker.js，现有会话与 JSON 约定

## Notes

- Assumption: 登录后不自动补执行关注（现有「登录后自动完成待定标记」只用于记录），需再次点击。
