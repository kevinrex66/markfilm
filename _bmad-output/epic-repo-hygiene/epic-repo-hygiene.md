---
type: epic
title: "Repo and PRD consistency"
parent: ""
sources:
  - docs/PRD.md
  - _bmad-output/prd-gap-review-2026-11-30.md
  - AGENTS.md
companions: []
after: []
refined: true
risk: medium
status: done
---

# Repo and PRD consistency

## Description

把评审确认的缺陷与用户拍板的四个决策落成代码与文档：页面能按 `?catalog=` 切换片库、页面元信息与实际片库一致、API 只有一个入口、发布产物与旧归档不再入库、PRD 的指标口径降为 Phase 2。完成后仓库事实与 PRD 陈述一致，构建与部署链路没有重复入口。

## Outcome

维护者在干净检出上按 AGENTS.md 命令即可重建并发布，页面与 PRD 不再存在已知的事实漂移。

## Requirements

- R1 (PRD FR-LIB-08; 评审 §3): 页面按 `?catalog=` 参数选择片库，渲染对应标题、计数与列表；无参数或无效值回退默认片库。
- R2 (评审 §3; template.html:9): 生成的 meta description 与片库实际总数一致（当前 1000 部）。
- R3 (评审 §3): 全站 API 只有 `_src/_worker.js` 一个入口；删除 `functions/api/health.js` 后 `/api/health` 行为不变。
- R4 (评审 §3): `dist/` 不再被 git 跟踪；干净检出可按 build_library → package_dist → deploy 重建并发布。
- R5 (PRD §16): 旧站点归档 `.待看片库.qoder.site` 移除，PRD §16 #8 的表述与实际一致。
- R6 (PRD §2.3/§11.1/§12): PRD 的 API p95 指标与埋点事件表标为 Phase 2 目标，MVP 只用 Cloudflare 自带统计。
- R7 (PRD §6.2/§7/§11.2; 评审 §3): PRD 与代码事实一致（SW 版本、`?catalog=` 现状），选择器选项计数使用真实条目数，构建输出可复现（并列排序确定）。

## Constraints

- C1: 页面只改 `_src/template.html`，由 `_src/build_library.py` 生成 `index.html`；不得手改 index.html / movies.json / dist（AGENTS.md）。
- C2: 不得对线上 D1 重跑 schema，不触碰生产数据（AGENTS.md Policy）。
- C3: 本 epic 不提交 git，改动留在工作区由用户决定。
- C4: 无测试框架；验收在浏览器手动完成，移动端按 390px 检查（AGENTS.md）。

## Done when

- `python3 _src/build_library.py` 与 `python3 _src/package_dist.py` 成功，index.html 的 meta 描述显示 1000 部。
- 本地预览中 `?catalog=<slug>` 选中指定片库；390px 宽无横向溢出。
- `git ls-files` 不再包含 `dist/` 与 `.待看片库.qoder.site`；`functions/api/health.js` 不存在。
- 干净克隆按 AGENTS.md 命令构建并部署成功（hitl：需要 Cloudflare 凭据）。
- PRD 中 p95/埋点位于 Phase 2，§16 #8 写"已清理"。

## Boundaries

- 不接入第二个片库的真实数据；第二片库只作为验收用临时 fixture，不提交。
- 不引入测试框架或 CI。
- 不实现任何 Phase 2 社区功能。
- Must not change: 登录/注册/标记/豆瓣导入的现有行为；`sw.js` 的缓存策略。

## References

- prd — docs/PRD.md, §2.3/§6.2/§12/§16/§17.1
- review — _bmad-output/prd-gap-review-2026-11-30.md, §1-§3
- conventions — AGENTS.md
- source — _src/template.html:9,807-824

## Notes

- Decision: 2026-11-30 删除 `functions/api/health.js`，API 只保留 `_src/_worker.js`。
- Decision: 2026-11-30 `dist/` 移出 git，部署前现构建。
- Decision: 2026-11-30 p95/埋点降为 Phase 2，MVP 只用 Cloudflare 统计。
- Decision: 2026-11-30 删除旧站点归档。
- Decision: 2026-11-30 切分 3 个 story；编辑 PRD 的 story 按 tickets.toml 顺序在同一 lane 执行。
- Decision: 2026-11-30 story 2 把 PRD 升到 v1.3，story 3 再升到 v1.4；执行顺序即表序，不设 after。
- Parked: 验收冒烟脚本（评审 §3 "smoke test 无脚本"）；暂不纳入本 epic，后续与 TEA 一起处理。
- Decision: 2026-11-30 用户选择直接关闭（跳过 retrospective）；closure check 对照 R1-R7 与 Done when 通过，剩余遗留见 deferred-work。
