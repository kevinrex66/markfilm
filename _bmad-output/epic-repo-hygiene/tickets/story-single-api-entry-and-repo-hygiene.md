---
id: 2
type: story
title: "Single API entry and repo hygiene"
parent: epic-repo-hygiene
covers: [R3, R4, R5]
after: []
refined: true
hitl: true
risk: medium
---

# Single API entry and repo hygiene

## Description

删除重复的 `functions/api/health.js`，把 `dist/` 移出 git，删除旧站点归档，并同步 AGENTS.md 与 PRD 的部署、验收表述。部署验证需要 Cloudflare 凭据，由人执行。

## Requirements

1. **API 单入口** (R3)
   **Given** 仓库当前同时有 `_src/_worker.js` 与 `functions/api/health.js` 两处 `/api/health`
   **When** 删除 `functions/api/health.js` 并部署
   **Then** `GET /api/health` 仍返回 `{ok:true}`
   **And** `git ls-files` 不再列出该文件

2. **dist 移出跟踪** (R4)
   **Given** `dist/` 当前被 git 跟踪
   **When** 执行 `git rm -r --cached dist` 并把 `dist/` 加入 `.gitignore`
   **Then** `git ls-files` 不含 `dist/`
   **And** 本地 `dist/` 文件仍在，部署照常可用

3. **干净检出可重建** (R4)
   **Given** 一份干净克隆
   **When** 依次运行 `python3 _src/build_library.py` 与 `python3 _src/package_dist.py`
   **Then** `dist/` 重新生成且体积断言通过
   **And** 按 AGENTS.md 命令部署成功（hitl：使用维护者 Cloudflare 凭据）

4. **旧归档移除** (R5)
   **Given** 根目录存在 `.待看片库.qoder.site` 且已被 git 跟踪
   **When** 执行 `git rm` 删除该文件
   **Then** `git ls-files` 与工作区都不再有它
   **And** PRD §16 #8 写"已清理"
   **And** 部署后人工确认站点访问正常（hitl）

5. **文档同步** (R3/R4)
   **Given** AGENTS.md 与 PRD 仍描述旧状态
   **When** 更新完成后阅读
   **Then** 部署说明明确"dist 不入库、部署前构建"，API 位置只指向 `_src/_worker.js`
   **And** PRD 头部版本从 v1.2 递增到 v1.3，修订记录包含部署与归档变更

## Boundaries

- Must not change: `_src/_worker.js` 的路由行为；`sw.js` 缓存策略；登录/标记/导入功能。
- 不改托管配置；不重写 git 历史（历史里保留旧文件属预期）。

## References

- parent — _bmad-output/epic-repo-hygiene/epic-repo-hygiene.md, Requirements R3/R4/R5
- prd — docs/PRD.md, §10.2, §16 #8, §17.1
- conventions — AGENTS.md
- review — _bmad-output/prd-gap-review-2026-11-30.md, §2-§3

## Notes

- hitl: 部署验证由人执行（Cloudflare 凭据）。
- Decision: 2026-11-30 删除归档前确认旧站点已下线（PRD §16 #8）。
