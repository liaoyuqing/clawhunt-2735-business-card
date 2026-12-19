# 会员空间平台 · 名片版式与可编辑印刷模板

两套名片版式（方案 A / 方案 B）、中英文双面印刷 PDF（含 2 mm 出血）、可编辑模板（SVG 文字图层 + Word 段落样式源文件）、**可导入 Figma 的本地开发插件与机器可读组件规格（v2 返修新增）**、长文本压力测试与印刷规格说明。全部内容为虚构占位数据。

## 环境

- Python 3.11+（只用标准库与 PyMuPDF，PyMuPDF 仅用于复核与预览渲染）
- Node.js 18+（仅用于加载/检查 Figma 插件的纯模型与生成后的 `code.js`，无 npm 依赖）
- 输出目录：`print/`（印刷 PDF）、`template/svg/`（可编辑 SVG）、`template/word/`（段落样式源文件）、`figma/plugin/`（Figma 插件）、`specs/`（组件规格）、`docs/checks/`（自检结果）、`docs/preview/`（预览 PNG）

## 一键复现

```bash
python tools/build.py                 # 生成 6 个印刷 PDF、15 个可编辑 SVG、Word 模板、build-manifest，以及 Figma 插件与规格
python tools/check_ac1_geometry.py    # AC1：页面 94x58 mm、TrimBox 90x54 mm、DeviceCMYK、无 RGB/灰度/位图
python tools/check_ac2_editable.py    # v1 的 AC2 可编辑模板检查：SVG/Word 至少 7 个可编辑文字属性
python tools/check_ac3_safe_area.py   # AC3：12 页文本包围盒全部落在安全区内，字号 >= 6 pt
node tools/check_figma_plugin.mjs     # v2 新增 AC2：Figma 插件静态 + 纯模型检查（128 项），写 ac2-figma.json
node tools/figma_plugin/smoke.mock.mjs # 可选：模拟 Figma API 的冒烟（47 项），非 Figma 运行时
python tools/evidence_pdf_properties.py  # 导出 PDF 页面属性文本与 PNG 截图
python tools/cardkit/preview.py       # 把 print/*.pdf 渲成 docs/preview/*.png（需 PyMuPDF）
```

任一脚本失败即以非零码退出，可直接接入 CI。

## 产物

| 路径 | 内容 |
| --- | --- |
| `print/p1-scheme-a.pdf`、`print/p1-scheme-b.pdf` | 虚构人员 1（林知远，典型长度）双面印刷文件，方案 A/B |
| `print/p2-scheme-a.pdf`、`print/p2-scheme-b.pdf` | 虚构人员 2（欧阳若溪）双面印刷文件 |
| `print/stress-scheme-a.pdf`、`print/stress-scheme-b.pdf` | 长文本压力测试样例（中文职务 2 行、英文职务/部门超长） |
| `template/svg/*.svg` | 可编辑模板：每个字段是一个命名文字图层（`field-<name>`），带 `data-field` / `data-max-chars` / `data-max-lines` / `data-fit` 元数据 |
| `template/svg/_guides/*.svg` | 带安全区、裁切线、出血线辅助框的空版，仅供排版校核 |
| `template/word/card-template.docx` | 段落样式源文件（`Card / Name zh / Name en / Title / Dept / Contact` 等 15 个样式），正文无占位符 |
| `template/spec/fields.json` | 15 个可编辑字段的名称、字数上限、行数上限、字号下限与缩放规则 |
| `figma/plugin/manifest.json` + `code.js` + `README.md` | v2 新增：可导入的 Figma 本地开发插件；一键在 Figma 里生成方案 A/B 名片组件（2 个组件集、4 个变体）与 TEXT 属性 |
| `specs/figma-component-spec.json` | v2 新增：机器可读组件规格：两组属性及默认值、四变体文字层绑定、坐标/字号/颜色、二维码行段 |
| `tools/figma_plugin/`、`tools/build_figma_plugin.py`、`tools/check_figma_plugin.mjs` | v2 新增：纯函数模型、插件模板、生成器与 Node 检查脚本 |
| `docs/FIGMA-IMPORT.md` | Figma 本地开发插件的安装/运行步骤、字段与属性清单、取证限制；v1 的 SVG 拖入重建步骤已由真实插件流程取代 |
| `docs/checks/*.json` | 验收自检的机器可读结果；v2 新增 `ac2-figma.json`（静态/模型）与 `ac2-figma-simulated.json`（模拟 API，非 Figma） |
| `docs/PRINT-SPEC.md` | 印刷规格：色域、出血、安全区、最小字号、纸张克重、工艺建议 |
| `docs/evidence/pdf-properties.*` | AC1 要求的文件属性证据（文本 + PNG） |

## Figma 组件（v2 返修新增）

`figma/plugin/code.js` 是自包含的 Figma 本地开发插件，运行后在当前 Figma 文件里新建/复用页面 `2735 · 名片组件`，用真实的 `figma.createComponent`、`figma.combineAsVariants` 生成两组组件：

| 组件集 | TEXT 属性数 | 正面绑定的文字层 | 背面绑定的文字层 |
| --- | --- | --- | --- |
| 名片 / 方案 A | **15** | 10 | 10 |
| 名片 / 方案 B | **13** | 7 | 11 |

每个属性由 `setNode.addComponentProperty("字段｜中文名", "TEXT", p1 默认值)` 注册，绑定到变体内 `field-<字段>` 文字子层（`componentPropertyReferences.characters`）。最短安装步骤：Figma 桌面端新建空白文件 → Plugins → Development → Import plugin from manifest… → 选 `figma/plugin/manifest.json` → 运行 ClawHunt 2735 · 名片组件生成器 → 在右侧属性面板逐项改字。字段与排错见 `docs/FIGMA-IMPORT.md`。

**取证限制（必须如实说明）**：本执行环境没有获得 Figma 桌面应用访问授权（后台会话审批超时），因此**没有在 Figma 内实际导入运行**；**Figma 链接、属性面板截图、`.fig` 文件均未取得**，仓库也没有伪造这些产物。已验证的是可导入插件源码、同源规格、纯模型与静态接线检查（`node tools/check_figma_plugin.mjs`：128/128）以及明确标注为模拟的 API 冒烟（47/47，非 Figma 运行时，不产生截图或 `.fig`）。实际生成组件与属性面板截图需审核者在 Figma 里运行插件后取得。

## 结构

```
tools/cardkit/            几何、色板、字体、文本排布、PDF 绘制、SVG 与 DOCX 导出
tools/check_ac*.py        v1 三项验收自检（PDF 几何、SVG/Word 可编辑、安全区）
tools/figma_plugin/       可被 Node require 的纯模型 card-model.js、插件模板、模拟 API 冒烟
tools/build_figma_plugin.py  从 cardkit 数据生成 figma/plugin 与 specs 规格
tools/check_figma_plugin.mjs  Figma 插件静态 + 纯模型检查（128 项）
figma/plugin/             manifest.json、自包含 code.js、card-data.json、README.md
specs/                    figma-component-spec.json（机器可读组件规格）
data/people.json          虚构人员与字段值（含「全部为虚构」声明）
```

排版逻辑集中在 `tools/cardkit/plan.py`（每套版式的文本框坐标）与 `tools/cardkit/textfit.py`（单行字段缩字号 + 有限字距压缩，多行字段缩字号 + 换行；任何字段都不得低于 6 pt，放不下就抛错而不是溢出）。Figma 插件只是把同一 `plan.py` 的数据换成 px 并建真实组件，不改动印刷产物。

## 设计取舍

- 版面全部落在 `SAFE_RECT=(6,6,86,50)` mm 内，`plan.py` 在构建时断言，越界直接失败。
- 单行字段（姓名、职位、联系方式）优先缩字号，其次在 -1.2 pt 内压缩字距；仍放不下则报错，不做隐形溢出。
- 颜色只用 DeviceCMYK，正文墨色 `C85 M45 Y45 K45`（深青），强调色 `C10 M32 Y72 K08`（黄铜，烫印目标）。插件里的屏幕近似色仅用于 Figma 编辑预览，不替代印刷 CMYK。
- 二维码按矢量模块绘制，指向虚构地址，不引用任何真实页面。

## 许可与数据

全部人名、电话、邮箱、地址、公司名与二维码目标均为编排测试用的虚构内容（见 `data/people.json` 中的声明），可自由替换为真实信息后重新构建。
