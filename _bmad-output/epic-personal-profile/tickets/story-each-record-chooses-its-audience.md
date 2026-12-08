---
id: 3
type: story
title: "Each record chooses its audience"
parent: epic-personal-profile
covers: [R4]
after: [2]
refined: true
hitl: false
risk: medium
---

# Each record chooses its audience

## Description

每条记录可设为公开/仅关注者/私密（默认公开）；他人主页的统计、横条、日志、片目、评分与最爱架只包含对查看者可见的记录。

## Requirements

1. **默认值与设置入口** (R4)
   **Given** A 在记录弹层保存一条已看记录
   **Then** 该记录默认为「公开」
   **And** 弹层内可选择 公开/仅关注者/私密，并随「保存记录」写入
   **And** 关闭弹层（×、遮罩、Esc）不改变可见性

2. **私密** (R4)
   **Given** A 的一条已看记录设为私密
   **When** B（已关注 A）或 C（未关注 A）打开 /u/A
   **Then** 统计、最近观看横条、观影日志、已看片目、评分都不含该条
   **And** A 本人视角与片单进度完全不变

3. **仅关注者** (R4)
   **Given** 该记录设为仅关注者
   **When** 已关注 A 的 B 打开 /u/A
   **Then** B 可见该条并计入统计
   **When** 未关注 A 的 C 或游客打开
   **Then** 不可见且不计入统计
   **And** B 取关后立即不可见

4. **切换即时生效** (R4)
   **Given** 记录的可见性在三档之间修改
   **Then** 无需重新记录，他人视角立即按新档位过滤

5. **失败路径** (R4)
   **Given** 会话过期或未登录
   **Then** 修改可见性返回登录要求，不写入
   **Given** 传入非法的可见性值
   **Then** 请求被拒绝，记录保持原值

6. **移动端** (R4)
   **Given** 390px 视口
   **Then** 记录弹层内的可见性控件可用，无横向溢出

## Boundaries

- Must not change: 馆藏页「已看/未看」状态（只反映本人记录）；评分/短评编辑流程；片单计数口径；撤销记录与清空记录行为。
- 最爱片架尚不存在，其可见性规则在 story 6 按同一口径验收。
- 本故事不做 Feed、友邻均分（后续故事消费同一规则）。

## References

- parent — _bmad-output/epic-personal-profile/epic-personal-profile.md, Requirements R4
- design — docs/DESIGN.md, §4.8 记录弹层
- prd — docs/PRD.md, §4 隐私原则、§6.6 FR-SOCIAL-05、FR-MARK-08
- migration — _src/migrate_marks_visibility.sql（给 `marks` 增加可见性列，随本故事创建；不得改 `schema_v3.sql`）
- api — _src/_worker.js `POST /api/marks`
