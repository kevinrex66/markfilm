---
id: 6
type: story
title: "Favorites shelf"
parent: epic-personal-profile
covers: [R4, R8]
after: [1, 3]
refined: true
hitl: false
risk: medium
---

# Favorites shelf

## Description

记录弹层可标记/取消「喜欢」；主页展示最爱片架，访客只看到对其可见的最爱记录，无喜欢时隐藏。

## Requirements

1. **喜欢开关** (R8)
   **Given** A 打开一条已看记录的记录弹层
   **When** 打开「喜欢」并点「保存记录」
   **Then** 主页最爱片架即时出现该片；再次保存取消后移除
   **And** 关闭弹层（×、遮罩、Esc）不写入

2. **片架展示** (R8)
   **Given** A 有若干喜欢的影片
   **Then** 本人主页最爱片架展示这些影片（海报与片名），按观看时间倒序
   **And** 无喜欢时片架隐藏

3. **访客过滤** (R8)
   **Given** 某条喜欢记录设为私密
   **Then** 访客与未关注者的片架不含该片
   **Given** 设为仅关注者
   **Then** 关注 A 的用户与本人可见

4. **失败路径** (R8)
   **Given** 会话过期或未登录
   **Then** 修改喜欢返回登录要求，不写入

5. **移动端** (R8)
   **Given** 390px 视口
   **Then** 片架自适应换行或滚动，无横向溢出

## Boundaries

- Must not change: 记录弹层的评分/短评保存行为（除新增喜欢控件）；已看计数与片单计数。
- 「喜欢」不等于片单：不进入片单选择器，不参与片单计数。
- 馆藏卡片与档案详情不新增喜欢标记展示；不做独立的收藏夹页面。

## References

- parent — _bmad-output/epic-personal-profile/epic-personal-profile.md, Requirements R8
- design — docs/DESIGN.md, §4.8 记录弹层、§4.9 个人空间
- prd — docs/PRD.md, FR-MARK-05
- schema — _src/schema_v3.sql `marks.is_favorite`
- api — _src/_worker.js `POST /api/marks`

## Notes

- 复用 story 3 的可见性共享谓词 visibleMarksClause，最爱片架过滤不得内联可见性条件（用户 2026-12-08）。
