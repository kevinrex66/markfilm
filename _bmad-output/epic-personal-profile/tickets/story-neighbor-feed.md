---
id: 4
type: story
title: "Neighbor feed"
parent: epic-personal-profile
covers: [R6]
after: [2, 3]
refined: true
hitl: false
risk: medium
---

# Neighbor feed

## Description

Feed 按时间倒序展示我关注的友邻与我自己最近的记录（谁、电影、评分、日期），游标分页；只含对我可见的记录，有独立入口、直链与空态。

## Requirements

1. **Feed 内容与顺序** (R6)
   **Given** B 已登录且关注 A
   **When** A 新记录一部影片，B 打开 Feed
   **Then** 顶部出现该条：A 的头像/显示名、片名与年份、评分（有则显示）、日期，按时间倒序
   **And** B 自己的新记录也出现在自己的 Feed
   **And** 点条目进入该片的档案详情
   **And** 条目只显示观看事实，不显示短评文字

2. **可见性** (R6)
   **Given** A 把一条记录设为私密
   **Then** B 的 Feed 不再出现该条
   **Given** 该记录设为仅关注者
   **Then** 关注 A 的 B 可见；未关注 A 的用户不通过 Feed 看到它
   **Given** B 取关 A
   **Then** A 的记录立即从 B 的 Feed 消失

3. **分页** (R6)
   **Given** 可见记录超过一页
   **When** 连续加载下一页直至到底
   **Then** 无重复、无遗漏，出现到底提示

4. **空态** (R6)
   **Given** 未关注任何人，或友邻没有对我可见的记录
   **Then** 空态说明并引导「找人」与「去记录」

5. **入口与直链** (R6)
   **Given** 已登录
   **Then** 报头账户区有「友邻动态」入口；直接访问 Feed 地址与刷新都打开 Feed；可返回馆藏

6. **游客** (R6)
   **Given** 未登录
   **When** 打开 Feed 地址
   **Then** 显示登录引导，不拉取任何他人记录

7. **移动端** (R6)
   **Given** 390px 视口
   **Then** 列表无横向溢出，加载更多可用

## Boundaries

- Must not change: 主页、馆藏页、记录弹层与清空记录；Feed 之外不出现他人记录聚合。
- Feed 不含短评文字、影评、片单动态；不做实时推送与通知。
- 自己的 Feed 只对自己可见，不做分享。

## References

- parent — _bmad-output/epic-personal-profile/epic-personal-profile.md, Requirements R6
- design — docs/DESIGN.md, §4.8 弹层、§4.9 个人空间
- prd — docs/PRD.md, §3 Feed、§6.6 FR-SOCIAL-04
- schema — _src/schema_v3.sql `follows` / `marks`

## Notes

- 复用 story 3 的可见性共享谓词 visibleMarksClause，Feed 查询不得内联可见性条件（用户 2026-12-08）。
