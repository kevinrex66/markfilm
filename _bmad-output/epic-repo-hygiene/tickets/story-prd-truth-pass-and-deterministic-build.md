---
id: 4
type: story
title: "PRD truth pass and deterministic build"
parent: epic-repo-hygiene
covers: [R7]
after: []
refined: true
hitl: false
risk: medium
---

# PRD truth pass and deterministic build

## Description

更正 PRD 中与代码不符的两处（SW 版本、`?catalog=` 现状），让选择器选项计数使用真实条目数，并把构建中的并列排序确定化，使同一输入重复构建得到字节一致的产物。

## Requirements

1. **SW 版本一致** (R7)
   **Given** PRD §11.2 写 `tspdt-watchlist-v3`，而代码是 `tspdt-watchlist-v4`
   **When** 更新完成
   **Then** PRD §11.2 写 v4
   **And** 全文不再出现 `tspdt-watchlist-v3`

2. **`?catalog=` 现状一致** (R7)
   **Given** 页面已读取 `?catalog=`，但真实多片单数据（`sids`）尚未由构建输出
   **When** 更新完成
   **Then** FR-LIB-08、FR-CAT-02 与路由表不再声称"页面尚未读取该参数"
   **And** 状态仍为 🚧，并写明剩余缺口是"多片单数据与真实计数（归 initiative）"

3. **选择器计数真实** (R7)
   **Given** 片单数据带 `count`
   **When** 渲染多片单选择器
   **Then** 选项数字使用 `count`（缺失时回退实际成员数）
   **And** 不再出现所有片单都显示全库数量

4. **构建可复现** (R7)
   **Given** 相同输入
   **When** 连续两次运行 `python3 _src/build_library.py`
   **Then** 两次生成的 `index.html` 字节相同
   **And** 并列计数的片单/导演/国家排序由稳定规则决定

5. **功能不回退**
   **Given** 现有 `?catalog=` 选择、交集计数与去重总数
   **When** 本 story 完成后
   **Then** 行为保持不变
   **And** 390px 宽无横向溢出

## Boundaries

- Must not change: 标记全局 `user+movie` 的模型；`?catalog=` 的默认与回退行为；`sw.js` 缓存策略。
- 不含多片单数据管道（构建输出 `sids`），归 initiative-catalog-progress 的 epic 1。
- 不改 PRD 指标口径（story 3 已完成）。

## References

- parent — _bmad-output/epic-repo-hygiene/epic-repo-hygiene.md, Requirements R7
- prd — docs/PRD.md, §6.2 FR-LIB-08, §6.9 FR-CAT-02, §7, §11.2
- review — _bmad-output/prd-gap-review-2026-11-30.md, §3
- deferred — _bmad-output/epic-repo-hygiene/deferred-work.md

## Notes

- 依赖：story 1（`?catalog=` 读取端）与 story 2（PRD v1.3）已 done；story 3 已 done。
- 构建排序问题在评审中观察为 `order.country[46]` 等并列项随 Python hash 变化。
