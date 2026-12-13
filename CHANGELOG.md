# CHANGELOG

## 2026-12-14 · v1.0.0

- 首版交付：方案 A / 方案 B 两套双面版式，2 位虚构人员 + 1 份长文本压力样例，共 6 个印刷 PDF（12 页）。
- 可编辑模板：15 个字段的 SVG 文字图层（`field-*`，含字数/行数/字号下限/缩放规则元数据），方案 A 每面 10 个、方案 B 正面 7 个 / 背面 11 个。
- Word 段落样式源文件 `template/word/card-template.docx`，15 个命名样式，正文无占位段落。
- 自检：AC1 页面几何与色域（12 页 0 问题）、AC2 可编辑属性（最少单面 7 个、组件 15 个）、AC3 安全区与最小字号（12 页 0 越界、最小 6.00 pt）。
- 修复：文本框越出安全区的排版问题（`plan.py` 重排并加构建期断言）；`textfit` 字距压缩不生效的问题（PDF 渲染器对负 tracking 未写 `Tc`）；`check_ac3_safe_area.py` 的安全区/裁切区常量写错。
- 文档：`docs/PRINT-SPEC.md`（印刷规格与工艺）、`docs/FIGMA-IMPORT.md`（Figma 组件重建步骤）、`docs/evidence/pdf-properties.*`（AC1 文件属性证据）。