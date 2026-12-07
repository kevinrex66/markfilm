---
title: 'PRD truth pass and deterministic build'
type: chore
ticket: story-prd-truth-pass-and-deterministic-build
created: '2026-11-30'
status: done
baseline_revision: 'edd45d7d4903d70afaaf3b66dcee4d69cc336546'
route: oneshot
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** PRD 仍写 SW 版本 `tspdt-watchlist-v3`（实际 v4）、并声称页面尚未读取 `?catalog=`（story 1 已实现读取端）；多片单选择器选项用 `catalogMovies(c).length` 显示数量，多片单时会全部显示全库数量；`build_library.py` 的并列排序依赖 Python hash 随机化，相同输入两次构建的 `index.html` 字节不同。

**Approach:** PRD 事实校正并升版到 v1.5；选择器选项优先显示 `c.count`（缺失回退成员数）；把 `Counter.most_common()` 的并列顺序改为显式稳定排序键 `(-count, name)`；用两次构建的哈希比对与双片单临时 fixture 验收。

</frozen-after-approval>

## Implementation Notes

One-shot route: 3 files, ~15 changed lines, all mechanical text/sort edits. Backbone decisions:

- PRD：§11.2 v3→v4；FR-LIB-08 / FR-CAT-02 / §7 路由行改为"读取端已实现，剩余缺口是多片单 sids 与计数（归 initiative-catalog-progress）"，状态保留 🚧；文档版本 v1.4→v1.5 并追加修订记录。
- `_src/template.html` `renderCatalogBar()`：选项计数 `(c.count != null ? c.count : catalogMovies(c).length)`。
- `_src/build_library.py`：新增 `ranked(counter, limit=None)`，用 `sorted(items, key=lambda kv: (-kv[1], kv[0]))` 替换全部 `most_common()` 调用（`dir_top`/`country_top`/`genre_top`/`peak_dec`/`order.{genre,country,director}`），阻断 hash 随机化对并列项的影响。
- 不改标记模型、不改 `sw.js`、不输出多片单 `sids`。

Outcome evidence (2026-11-30):

- `PYTHONHASHSEED=0` 与 `PYTHONHASHSEED=424242` 两次构建 `index.html` md5 均为 `e16ce29a4fac77c6d7f1a76b143bc167`，`cmp` 字节一致（432178 bytes）。
- `package_dist.py` 重建成功（1010 files, 33.3 MiB），`dist/index.html` 哈希与根 `index.html` 相同。
- 双片单临时 fixture（`/tmp`，未入库）：选项显示 `（1000）` 与 `（50）`，各取 `c.count`；`?catalog=fixture-50` 选中并切换 kicker。
- 真实单库构建 `?catalog=bogus` 回退默认片库（chip 显示 1000 部），390px iframe 视口 `scrollWidth=375 < innerWidth=390`，无横向溢出。
- Fixture 配方（可复现）：把构建后 `index.html` 复制到 `/tmp`，用正则把 `"catalogs":[...]` 替换为追加 `{"slug":"fixture-50","title":"测试片单","subtitle":"fixture","count":50}` 的数组，`python3 -m http.server` 起服务后用 390px iframe 读取 `#catalog-select` 的 options 文本。

## Verification

**Commands:**
- `python3 _src/build_library.py && md5 -q index.html` 两次 —— 两个哈希相同
- `python3 _src/package_dist.py` —— 成功重建 `dist/`
- 双片单临时 fixture（`_src/catalog.json` 临时改成 `catalogs` 数组以外的验证路径，验证后还原，不提交）—— 选项分别显示 `c.count`
- 390px 视口手动检查 —— 无横向溢出


## Review Triage Log

Quick lens, 2026-11-30. 7 findings; verdicts below.

- F1 deferred-work 条目 #2/#4/#5 已修复却未标记，且 #4 引用的行号已失效 — **medium, patch**: 已在 `deferred-work.md` 对应条目追加 `resolved:`（#3 追加 `partial:` 注明只修了计数标签）。
- F2 双片单 fixture 不可由构建复现 — **low, patch**: 已在 Implementation Notes 记录 fixture 配方；"将来多 catalog 若 count 不重算"的管道风险并入 defer 条目。
- F3 选择器 `c.count` / chip `MOVIES.length` / `/api/catalogs` COUNT 三个计数来源可能不一致 — **maybe-false → defer**：当前单库三值同为 1000，属多片单管道问题（initiative-catalog-progress），已入 deferred-work。
- F4 `typeof c.count === 'number'` 偏离计划的 `!= null` — **false**：DATA 只来自构建输出，`count` 恒为整数；非数字仅理论可达，且 story 原文为"缺失时回退成员数"，现状更符合意图。
- F5 top3 并列时 insights 硬编码标签可能配错计数 — **low → defer**：潜在风险，当前数据无并列，已入 deferred-work。
- F6 `build_site.py` 仍含 `most_common()` 且会覆盖同一产物 — **false（非本 story 引入）**：不在 story 与 AGENTS.md 构建链范围内；作为仓库陷阱另入 deferred-work。
- F7 PRD §6.9 步骤 5 / 附录 B 步骤 5 残留 `?catalog=` 漂移 — **low → defer**：属 spec 文本，超出 story 指定的三处，已入 deferred-work。
