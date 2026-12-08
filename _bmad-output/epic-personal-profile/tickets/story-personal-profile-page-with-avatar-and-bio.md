---
id: 1
type: story
title: "Personal profile page with avatar and bio"
parent: epic-personal-profile
covers: [R1, R2]
after: []
refined: true
hitl: false
risk: medium
---

# Personal profile page with avatar and bio

## Description

每位用户拥有可分享的 /u/<username> 主页：本人与访客同一版面，含摘要行、最近观看横条与分享动作；本人可编辑显示名/简介并快捷更换头像。

## Requirements

1. **主页可达与版面** (R1)
   **Given** 已登录用户 A 有若干已看记录
   **When** A 打开 /u/A（或点报头用户名）
   **Then** 主页显示显示名、头像（无则首字方印）、简介、摘要行（已看 N 部 · 评分 N · 友邻 N · 粉丝 N）、最近观看横条、六卷宗进度、观影构成、观影日志、已看片目
   **And** 本人额外看到「编辑资料」与「清空记录」
   **And** 直链刷新后仍是同一主页
   **Given** 访问不存在的用户名
   **Then** 显示「未找到该用户」空态，可返回馆藏

2. **访客视角** (R1)
   **Given** 游客或另一登录用户打开 /u/A
   **Then** 看到与本人相同的版面内容，但没有「编辑资料」「清空记录」入口
   **And** 「分享」对本人与访客都可用

3. **编辑显示名与简介** (R2)
   **Given** A 在本人主页打开「编辑资料」
   **When** 修改显示名（≤20 字符）与简介（≤140 字）并保存
   **Then** 主页与所有出现显示名的地方即时更新，刷新与重新登录后保持
   **And** 显示名留空保存时回退显示用户名
   **And** 超过长度上限的输入被拒绝并提示
   **And** 用户名保持只读不可编辑，不提供改名入口
   **Given** 会话已过期
   **Then** 保存返回登录要求，界面保留输入，登录后可重试

4. **头像上传、更换与移除** (R2)
   **Given** A 在本人主页
   **When** 点击头像上的更换入口选择 JPEG/PNG/WebP 图片
   **Then** 图片经浏览器压缩后上传（≤100KB），头像即时更新，刷新后保持
   **And** 非允许格式或压缩后仍超限时给出明确提示且不保存
   **When** 选择移除头像
   **Then** 头像回退为首字方印
   **Given** 非本人
   **Then** 任何方式都无法修改 A 的头像

5. **分享** (R1)
   **Given** 本人或访客在主页
   **When** 点「分享」
   **Then** 支持系统分享的浏览器唤起系统分享，否则复制主页链接并提示已复制
   **And** 复制出的链接打开即为该主页

6. **最近观看横条** (R1)
   **Given** A 有已看记录
   **Then** 横条按观看时间倒序展示最近 8 部海报与片名，不足 8 部显示全部
   **And** 无已看记录时横条隐藏
   **And** 时间口径与观影日志一致（无时间戳的旧记录不伪造日期）

7. **移动端** (R1, R2)
   **Given** 390px 视口
   **When** 浏览主页并完成编辑资料、更换头像
   **Then** 无横向溢出，操作可用

## Boundaries

- Must not change: 馆藏页筛选/检索/记录交互；登录/注册/豆瓣导入流程；本人「已看 X 部」计数口径。
- 关注、友邻、可见性、Feed、友邻均分、最爱片架不在本故事。
- 头像只做压缩上传，不做裁剪编辑器。

## References

- parent — _bmad-output/epic-personal-profile/epic-personal-profile.md, Requirements R1/R2
- design — docs/DESIGN.md, §4.1 报头账户区、§4.9 个人空间
- prd — docs/PRD.md, §6.6 FR-SOCIAL-03、§7 路由 `/u/<username>`
- schema — _src/schema_v3.sql `users`（display_name / bio / avatar_url）
- api — _src/_worker.js，现有 `/api/me` 与会话约定
