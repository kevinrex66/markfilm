---
id: 5
type: story
title: "Neighbor average rating"
parent: epic-personal-profile
covers: [R7]
after: [2, 3]
refined: true
hitl: false
risk: medium
---

# Neighbor average rating

## Description

档案详情评分区在豆瓣评分外显示「友邻均分 X.X（N 人）」：我关注的友邻中对本片有评分且对我可见的记录均值，不含自己。

## Requirements

1. **均分口径** (R7)
   **Given** B 关注 A 与 D；A 给某片 8 分、D 给 10 分
   **When** B 打开该片档案详情
   **Then** 评分区显示「友邻均分 9.0（2 人）」，保留一位小数

2. **可见性** (R7)
   **Given** A 的该记录设为私密
   **Then** B 看到「10.0（1 人）」，私密记录不计入
   **Given** 设为仅关注者
   **Then** 关注 A 的 B 计入

3. **不含自己** (R7)
   **Given** B 自己也给该片评分
   **Then** B 看到的友邻均分与人数不变

4. **无数据与游客** (R7)
   **Given** 没有任何友邻给该片评分
   **Then** 不显示该行
   **Given** 游客或未登录
   **Then** 不显示友邻均分；豆瓣评分与本人评分展示不变

5. **取关即时生效** (R7)
   **Given** B 取关 A
   **Then** 均分与人数按剩余友邻立即更新

6. **移动端** (R7)
   **Given** 390px 视口
   **Then** 详情内该行不溢出

## Boundaries

- Must not change: 豆瓣评分的来源与展示；本人评分与短评的读取/编辑；记录写入。
- 均分只出现在档案详情评分区；不在卡片、主页或 Feed 增加该数字。
- 不做全站聚合，`movies.cinefold_rating` 仍不展示。

## References

- parent — _bmad-output/epic-personal-profile/epic-personal-profile.md, Requirements R7
- design — docs/DESIGN.md, §4.8 档案详情
- schema — _src/schema_v3.sql `marks`（rating）/ `follows`

## Notes

- 复用 story 3 的可见性共享谓词 visibleMarksClause，均分统计不得内联可见性条件（用户 2026-12-08）。
