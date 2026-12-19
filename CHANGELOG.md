# CHANGELOG

## 2026-12-19 · v2.0.0（订单 2735 第 1 次返修，只改 AC2）

- 缺陷：返修指出 AC2 只有带 `field-*` 图层的 SVG、Word 模板与 Figma 重建步骤，没有 Figma 组件本身。
- 新增可导入的本地 Figma 开发插件：`figma/plugin/manifest.json` + 自包含 `figma/plugin/code.js`（由 `tools/build_figma_plugin.py` 生成）。插件用 `figma.createComponent` + `figma.combineAsVariants` 建方案 A/B 两组组件、4 个变体；用 `setNode.addComponentProperty(name, "TEXT", defaultValue)` 注册 **方案 A 15 个 / 方案 B 13 个**真正的 TEXT 属性，并以 `componentPropertyReferences = { characters: key }` 绑定到各变体的 `field-<字段>` 文字子层（正面/背面分别绑定 10/10 与 7/11 个文字层）。
- 新增机器可读规格 `specs/figma-component-spec.json`、插件数据副本 `figma/plugin/card-data.json`、纯函数模型 `tools/figma_plugin/card-model.js` 与插件模板 `tools/figma_plugin/code.template.js`。几何、字段、默认值、二维码继续来自 `plan.py` / `people.json` / `fields.json` / `qr.py`；p1 的默认字号经同一个 `textfit.py` 拟合。
- 新增 `tools/check_figma_plugin.mjs`（静态接线 + 纯模型 + 产物一致性，**128/128 PASS**，结果 `docs/checks/ac2-figma.json`）与明确标注为模拟 API 的 `tools/figma_plugin/smoke.mock.mjs`（**47/47 PASS**，结果 `docs/checks/ac2-figma-simulated.json`，非 Figma 运行时）。
- **未取得 / 限制**：本执行环境没有 Figma 桌面应用访问授权（后台会话审批超时），未能实际导入运行插件；因此 **Figma 链接、组件属性面板截图、`.fig` 文件均未取得**，仓库不包含伪造的链接、截图或 `.fig`。AC2 的交付形态为「可导入插件 + 规格 + 安装步骤」，真实组件与属性面板需审核者在 Figma 里导入运行后取证。
- 文档：重写 `docs/FIGMA-IMPORT.md` 为真实插件安装/字段/属性/限制说明；新增 `figma/plugin/README.md`；更新 `README.md` 与 `SOLUTION.md`。`assets.json` 保留原仓库条目并新增插件/规格/指南三个 GitHub 链接。
- 未改动：`print/*.pdf`、`template/svg/*`、`template/word/*`、`template/spec/*`、`docs/PRINT-SPEC.md`、`REVIEW.md`、`data/people.json` 与 v1 三个验收脚本的产物；复跑 AC1 = 12 页 0 问题、旧 AC2 = PASS、AC3 = 12 页 0 越界（最小 6.00 pt）。

## 2026-12-14 · v1.0.0

## 2026-12-14 · v1.0.0

- 首版交付：方案 A / 方案 B 两套双面版式，2 位虚构人员 + 1 份长文本压力样例，共 6 个印刷 PDF（12 页）。
- 可编辑模板：15 个字段的 SVG 文字图层（`field-*`，含字数/行数/字号下限/缩放规则元数据），方案 A 每面 10 个、方案 B 正面 7 个 / 背面 11 个。
- Word 段落样式源文件 `template/word/card-template.docx`，15 个命名样式，正文无占位段落。
- 自检：AC1 页面几何与色域（12 页 0 问题）、AC2 可编辑属性（最少单面 7 个、组件 15 个）、AC3 安全区与最小字号（12 页 0 越界、最小 6.00 pt）。
- 修复：文本框越出安全区的排版问题（`plan.py` 重排并加构建期断言）；`textfit` 字距压缩不生效的问题（PDF 渲染器对负 tracking 未写 `Tc`）；`check_ac3_safe_area.py` 的安全区/裁切区常量写错。
- 文档：`docs/PRINT-SPEC.md`（印刷规格与工艺）、`docs/FIGMA-IMPORT.md`（Figma 组件重建步骤）、`docs/evidence/pdf-properties.*`（AC1 文件属性证据）。