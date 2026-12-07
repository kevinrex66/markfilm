---
id: 3
type: story
title: "Phase 2 metrics scope"
parent: epic-repo-hygiene
covers: [R6]
after: []
refined: true
hitl: false
risk: low
---

# Phase 2 metrics scope

## Description

PRD 把 API p95（§2.3 与 §11.1）与埋点事件表（§12）明确为 Phase 2 目标，并写明 MVP 只用 Cloudflare 自带统计。

## Requirements

1. **性能指标降级** (R6)
   **Given** PRD §2.3 把"API p95 < 400ms"与 MVP 目标并列，且 §11.1 性能表也有 p95 行
   **When** 更新完成
   **Then** §2.3 的 p95 行明确标为 Phase 2 目标，MVP 不考核
   **And** §11.1 的 p95 行同样标为 Phase 2，其他成功指标不变

2. **埋点表降级** (R6)
   **Given** PRD §12 列出 8 个关键事件
   **When** 更新完成
   **Then** 明确为 Phase 2 实现
   **And** 写明 MVP 只使用 Cloudflare 自带统计

3. **修订记录** (R6)
   **Given** story 2 已把 PRD 升到 v1.3
   **When** 更新完成
   **Then** 版本号递增到 v1.4，修订记录包含本次变更

4. **全文一致** (R6)
   **Given** 更新完成
   **When** 全文检索"p95"与"埋点"
   **Then** 没有其他位置仍承诺 MVP 实现

## Boundaries

- Must not change: §11.7 成本与配额；Phase 2 的功能范围（只改指标的归属表述）。

## References

- parent — _bmad-output/epic-repo-hygiene/epic-repo-hygiene.md, Requirements R6
- prd — docs/PRD.md, §2.3, §11.1, §12
- review — _bmad-output/prd-gap-review-2026-11-30.md, §3
