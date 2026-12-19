# ClawHunt 2735 · Figma 本地开发插件

本目录是订单 2735 第 1 次返修新增的**可导入 Figma 的本地开发插件**，用来在 Figma 内一步生成方案 A/B 名片组件（2 个组件集、4 个变体，TEXT 属性 15 / 13 个）并绑定到文字子图层。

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

## 取证限制（必读）

本执行环境未能在 Figma 中实际运行本插件（应用访问审批超时），因此**没有 Figma 链接、属性面板截图或 `.fig` 文件**。当前证据仅为：

- `node tools/check_figma_plugin.mjs`：128/128，通过纯模型/静态 API 检查；
- `node tools/figma_plugin/smoke.mock.mjs`：47/47，**模拟 API 冒烟，非 Figma 运行时**。

插件按 Figma Plugin API（`figma.createComponent`、`figma.combineAsVariants`、`addComponentProperty`、`componentPropertyReferences`）编写；实际导入后的呈现需审核者在 Figma 里运行确认。本目录不包含任何伪造的 `.fig`、截图或链接。
