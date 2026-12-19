# CHANGELOG

## 2026-12-19 · v2.0.0（订单 2735 第 1 次返修：AC2 + 方案 B 正面居中）

- AC2 缺陷：返修指出只有带 `field-*` 图层的 SVG、Word 模板与 Figma 重建步骤，没有 Figma 组件本身。现新增可导入的本地 Figma 开发插件 `figma/plugin/manifest.json` + 自包含 `code.js`（`tools/build_figma_plugin.py` 生成）。插件用 `figma.createComponent` + `figma.combineAsVariants` 建方案 A/B 两组组件、4 个变体；用 `setNode.addComponentProperty(name, "TEXT", defaultValue)` 注册 **方案 A 15 个 / 方案 B 13 个**真正的 TEXT 属性，以 `componentPropertyReferences = { characters: key }` 绑定到各变体 `field-<字段>` 文字子层（正/背面绑定 10/10 与 7/11 个文字层）。
- 新增机器可读规格 `specs/figma-component-spec.json`、插件数据副本 `figma/plugin/card-data.json`、纯函数模型 `tools/figma_plugin/card-model.js`、插件模板 `tools/figma_plugin/code.template.js`；几何、字段、默认值、二维码来自 `plan.py` / `people.json` / `fields.json` / `qr.py`，默认字号经同一 `textfit.py` 拟合。
- **真实 Figma 实测**：2026-12-19 17:14–17:22（+08:00），主会话在本机 Figma Desktop 126.12.8（Windows）新建空白本地文件，经 Plugins → Development → Import plugin from manifest… 导入并运行，实际生成 A/B 两组组件集与 4 个变体；运行时从 `componentPropertyDefinitions` 断言 TEXT 属性 A=15、B=13 通过。人工选中 A/B 查看右侧 Properties 面板并用 Save local copy 保存本地副本，未使用 REST/MCP；文件仍名 `Untitled`，没有云端链接。
- **真实证据**：`figma/2735-card-components.fig`（110063 B，由 Figma 导出；`meta.exported_at` 为 2026-12-19 17:20:48 +08:00）；`docs/screenshots/figma-properties-scheme-a.png`（469846 B）、`figma-properties-scheme-b.png`（463304 B）、`figma-canvas.png`（433876 B），均 2560×1440 物理桌面截图。运行记录、SHA-256、OCR 观察与局限见 `docs/checks/ac2-figma-run.json`；新增 `tools/check_figma_evidence.mjs` 校验证据存在性/哈希/格式，**50/50 PASS**（`docs/checks/ac2-figma-evidence.json`）。
- 既有检查：`tools/check_figma_plugin.mjs` 纯模型 + 静态接线 **128/128 PASS**（`docs/checks/ac2-figma.json`）；`tools/figma_plugin/smoke.mock.mjs` 明确为**模拟 API** 冒烟 **47/47 PASS**（`docs/checks/ac2-figma-simulated.json`，非 Figma 运行时，不生成 `.fig`/截图）。两者均不替代真实运行证据。
- **追加缺陷（方案 B 正面居中）**：`tools/cardkit/plan.py` 将 Logo 移至 x=40.6 mm（bbox 40.6–51.4、中心 46.0 mm），`wordmark`/`brand_zh`/`tagline` 三个顶部文字框改以共同中心线 46.0 mm 对称（y、尺寸、样式不变），与下方身份块同轴。`tools/build.py` 同源重建受影响 PDF/SVG/Word/规格/插件；`tools/check_ac1_geometry.py` 新增 12 项居中回归断言并刷新预览图。修复后的新 `code.js` 已在 Figma 重跑，现存 `.fig` 与三张截图均对应修复后几何。
- 文档：重写 `docs/FIGMA-IMPORT.md` 为安装/字段/真实运行证据与局限；更新 `figma/plugin/README.md`、`README.md`、`SOLUTION.md`；`assets.json` 保留 v1 原仓库条目并增补真实证据与文档链接。
- 未改动：除方案 B 正面因居中修复重建的派生文件外，其余方案/面的 PDF、SVG、Word、打印规格、虚构数据与 v1 验收语义不变；AC1 复跑 12 页 0 问题（另 12/12 居中），旧 AC2 可编辑 PASS，AC3 仍 12 页 0 越界（最小 6.00 pt）。
- 跨平台复现：`tools/check_figma_evidence.mjs` 对活文本 `code.js` 与运行记录的摘要先归一 CRLF→LF（二进制证据仍逐字节 SHA-256），并新增 `.gitattributes` 固定生成文本为 LF；Windows `core.autocrlf=true` 干净检出不再因 45311 B 的 CRLF 副本误报，仍为 **50/50 PASS**。

## 2026-12-14 · v1.0.0

## 2026-12-14 · v1.0.0

- 首版交付：方案 A / 方案 B 两套双面版式，2 位虚构人员 + 1 份长文本压力样例，共 6 个印刷 PDF（12 页）。
- 可编辑模板：15 个字段的 SVG 文字图层（`field-*`，含字数/行数/字号下限/缩放规则元数据），方案 A 每面 10 个、方案 B 正面 7 个 / 背面 11 个。
- Word 段落样式源文件 `template/word/card-template.docx`，15 个命名样式，正文无占位段落。
- 自检：AC1 页面几何与色域（12 页 0 问题）、AC2 可编辑属性（最少单面 7 个、组件 15 个）、AC3 安全区与最小字号（12 页 0 越界、最小 6.00 pt）。
- 修复：文本框越出安全区的排版问题（`plan.py` 重排并加构建期断言）；`textfit` 字距压缩不生效的问题（PDF 渲染器对负 tracking 未写 `Tc`）；`check_ac3_safe_area.py` 的安全区/裁切区常量写错。
- 文档：`docs/PRINT-SPEC.md`（印刷规格与工艺）、`docs/FIGMA-IMPORT.md`（Figma 组件重建步骤）、`docs/evidence/pdf-properties.*`（AC1 文件属性证据）。