---
id: 3
type: story
title: "Docs match shipped code"
parent: epic-data-truth
covers: [R3]
after: []
refined: true
hitl: false
risk: low
---

# Docs match shipped code

## Description

把 PRD 与 AGENTS 中已被代码推翻的事实段落改成当前真相：6 个片单 / 1353 部、SW v18、Cinefold 品牌与域名、各 FR 状态；只做事实同步，不写新功能叙事。

## Requirements

1. **头部与产品事实** (R3)
   **Given** PRD 头部
   **When** 修订
   **Then** 「当前片库」写 6 个片单 / 1353 部电影（1000 / 86 / 99 / 71 / 100 / 498）
   **And** 关联站点写 `https://cinefold.pages.dev/`，产品名写 Cinefold 影卷
   **And** 修订记录新增 v1.6（2026-12-07）说明事实同步

2. **FR 状态** (R3)
   **Given** FR-LIB-08 与 FR-CAT-02 仍标 🚧 且写明「缺真实 sids」
   **When** 修订
   **Then** 标为已实现，并写明 6 片单真实 `sids`/`ranks`、选择器计数与 `?catalog=` 已上线
   **And** FR-LIB-01 的「1000 张海报」改为 1353 部入藏
   **And** §7 路由表 `/?catalog=<slug>` 标为已实现
   **And** §6.9 接入流程与附录 B 中「选择器未出现/待联调」的表述改为已实现

3. **PWA 与版本** (R3)
   **Given** §11.2 写 Service Worker 为 `tspdt-watchlist-v4`
   **When** 修订
   **Then** 写当前 `tspdt-watchlist-v18`
   **And** 全文不再出现 v3/v4 作为当前版本

4. **AGENTS 一致性** (R3)
   **Given** AGENTS.md 的产品描述仍以 TSPDT 单一榜单为主
   **When** 修订
   **Then** 写明 Cinefold 影卷 / 6 片单 / 全局记录 / 评分短评与个人空间已上线
   **And** Policy、构建、部署、密码约定不变

5. **不回归** (R3)
   **Given** 只改文档
   **When** 重新构建
   **Then** `index.html` 与 `movies.json` 字节不变
   **And** 全文检索不再出现「1 个片库 / 1000 部」「缺真实 sids」「当前仅 1 个片库」等旧事实

## Boundaries

- 只改事实段落与状态标记；不新增功能规划、不改 Phase 2 范围、不重写背景/旅程。
- 不改 PRD 的安全、密码、部署政策。
- 不把未实现的自建片单标成已完成。

## References

- parent — _bmad-output/initiative-catalog-progress/tickets/epic-data-truth/epic-data-truth.md, Requirements R3
- prd — docs/PRD.md, 头部现状、§6.2 FR-LIB-01/08、§6.9 FR-CAT-02、§7 路由、§11.2、附录 B
- conventions — AGENTS.md
- code — _src/build_library.py `build_catalogs`; sw.js `VERSION`; wrangler.toml 项目名

## Notes

- Decision: 2026-12-07 代码为准；只做事实同步，不启动 PRD 叙事改版。
- Source conflict: PRD v1.5「1 个片库 / 1000 部」vs 代码 6 片单 / 1353 部；「SW v4」vs v18；域名 `tspdt-watchlist.pages.dev` vs `cinefold.pages.dev`。
- Assumption: AGENTS.md 只改产品描述段，不动 Policy 与命令；若发现其他漂移，记入本 story 的 Notes 但不扩大范围。
