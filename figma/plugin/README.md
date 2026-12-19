# ClawHunt 2735 · Figma 本地开发插件

本目录是订单 2735 第 1 次返修新增的**可导入 Figma 的本地开发插件**，用来在 Figma 内一步生成方案 A/B 名片组件（2 个组件集、4 个变体，TEXT 属性 15 / 13 个）并绑定到文字子图层。**已在 Figma Desktop 126.12.8（Windows）真实导入运行**；方案 B 正面居中修复后的新 `code.js` 重新运行、三段截图与 `.fig` 导出见上一级 [`figma/2735-card-components.fig`](../2735-card-components.fig) 与 [`docs/screenshots/`](../../docs/screenshots/)。

## 导入

1. Figma 桌面端新建空白文件。
2. **Plugins → Development → Import plugin from manifest…**，选择本目录的 `manifest.json`（`main` 为同目录 `code.js`，无需构建或联网）。
3. 运行 **Plugins → Development → ClawHunt 2735 · 名片组件生成器**。
4. 插件新建页面 `2735 · 名片组件`，生成两组组件并选中方案 A 正面。在右侧组件属性面板查看/编辑文字属性。

## 预期结果

| 组件集 | TEXT 属性 | 正面文字层 | 背面文字层 |
| --- | --- | --- | --- |
| 名片 / 方案 A | 15 | 10 | 10 |
| 名片 / 方案 B | 13 | 7 | 11 |

完整字段、属性名、默认值、安装排错和验证命令见仓库 [`docs/FIGMA-IMPORT.md`](../../docs/FIGMA-IMPORT.md)；机器可读规格在 [`specs/figma-component-spec.json`](../../specs/figma-component-spec.json)。

## 真实运行证据与局限（必读）

- **已实测**：2026-12-19 17:14–17:22（+08:00），主会话在 Figma Desktop 126.12.8 新建空白本地文件（仍名 `Untitled`），经 Plugins → Development → Import plugin from manifest… 导入本目录 `manifest.json` 并运行。插件生成 `名片 / 方案 A`（15 个 TEXT 属性）与 `名片 / 方案 B`（13 个），运行时 `componentPropertyDefinitions` 断言通过。
- **真实产物**：`figma/2735-card-components.fig`（110063 字节，由 Figma File → Save local copy 导出）；`docs/screenshots/figma-properties-scheme-a.png`、`figma-properties-scheme-b.png`、`figma-canvas.png`（三张 2560×1440 物理桌面截图）。大小、SHA-256、OCR 观察与运行方法记录在 `docs/checks/ac2-figma-run.json`，由 `node tools/check_figma_evidence.mjs` 校验（50/50）。
- **如实局限**：没有 Figma 云端链接；这是本机本地文件副本，不是 API/MCP 程序化生成，也未在其他 Figma 版本验证；截图是桌面屏幕图，OCR/读图是辅助证据。静态与模拟检查不是运行时证据：`node tools/check_figma_plugin.mjs` 128/128（纯模型/静态 API）、`node tools/figma_plugin/smoke.mock.mjs` 47/47（**模拟 API，非 Figma**）。
- 新增的本地副本身处上一级 `figma/` 目录，本目录只保留插件文件。完整运行步骤、字段及排错见 [`docs/FIGMA-IMPORT.md`](../../docs/FIGMA-IMPORT.md)。
