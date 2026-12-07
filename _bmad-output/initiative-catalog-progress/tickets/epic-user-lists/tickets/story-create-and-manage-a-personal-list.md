---
id: 1
type: story
title: "Create and manage a personal list"
parent: epic-user-lists
covers: [R1, R3]
after: []
refined: true
hitl: false
risk: medium
---

# Create and manage a personal list

## Description

登录用户可在个人空间创建、重命名、删除私有片单，并从档案详情向片单增删电影；所有读写只对所有者生效。

## Requirements

1. **创建片单** (R1 / R3)
   **Given** 用户已登录并打开个人空间
   **When** 点击「新建片单」并输入 1–40 字标题
   **Then** 片单立即出现在「我的片单」列表与选择器
   **And** 空标题、重复标题、超长标题给出明确错误且不写入
   **Given** 未登录
   **When** 触发新建入口
   **Then** 打开现有登录弹层，不产生任何写入

2. **添加与移除电影** (R1 / R3)
   **Given** 用户在档案详情打开「加入片单」
   **When** 勾选/取消自己的片单
   **Then** 该电影被加入/移出片单，重复操作幂等
   **And** 片单达到 500 部时拒绝添加并提示上限
   **And** 只能勾选自己的片单

3. **重命名与删除** (R1 / R3)
   **Given** 用户在自己的片单列表
   **When** 重命名并保存
   **Then** 标题与搜索结果同步更新
   **When** 删除片单并在确认框确认
   **Then** 片单及其条目被删除，列表与选择器同步移除
   **And** 取消或关闭确认框不产生任何改动

4. **权限与隔离** (R3)
   **Given** 请求来自未登录用户或非所有者
   **When** 读写他人片单或条目
   **Then** 返回 401/404，不泄露片单标题与成员
   **And** 前端不渲染他人片单入口

5. **上限与错误** (R3)
   **Given** 用户已有 30 个片单
   **When** 继续新建
   **Then** 拒绝并提示上限
   **Given** 网络失败或服务端错误
   **Then** 保留当前界面状态并给出可重试提示

6. **移动端** (R3)
   **Given** 390px 视口
   **When** 新建、加入影片、重命名、删除
   **Then** 弹层与列表无横向溢出，主按钮可点击

## Boundaries

- Must not change: 官方片单、全局记录模型、登录/会话、豆瓣导入。
- 本阶段不做分享、协作、公开可见性。
- 不做批量导入或从豆瓣同步片单。

## References

- parent — _bmad-output/initiative-catalog-progress/tickets/epic-user-lists/epic-user-lists.md, Requirements R1/R3
- prd — docs/PRD.md, §6.7 FR-LIST-01/02, §9.2 `lists` / `list_items`
- schema — _src/schema_v3.sql `lists` / `list_items`
- api — _src/_worker.js，现有会话与 JSON 约定
- design — docs/DESIGN.md, 个人空间 / 档案详情 / 弹层

## Notes

- Decision: 2026-12-07 管理入口在个人空间；添加影片入口在档案详情。
- Decision: 2026-12-07 片单默认且仅私有；上限 30 个/用户、500 部/片单、标题 ≤40 字。
- Decision: 2026-12-07 删除片单需二次确认，条目随片单级联删除。
- Assumption: 使用既有 `lists` / `list_items` 列即可，不新增列；API 沿用同源 JSON 与 HttpOnly 会话。
