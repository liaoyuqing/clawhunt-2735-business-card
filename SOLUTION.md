# 会员空间平台 · 名片版式与可编辑印刷模板 — 交付说明

## 一、交付了什么

1. **两套版式，各双面印刷文件**：方案 A（正面中文信息 / 背面英文信息，深青侧边条出血），方案 B（正面大标志横向组合 / 背面中英双语双栏）。六个 PDF 覆盖 2 位虚构人员 × 2 套方案 + 1 份长文本压力测试样例。
2. **可编辑模板**：15 个字段的 SVG 文字图层（`field-*`，带字数/行数/字号下限元数据）+ 15 个段落样式的 Word 模板，可在 Figma / Illustrator / Inkscape / Word 中直接改字，不需要设计师重画。
3. **可导入 Figma 的本地开发插件与组件规格（本次返修新增）**：`figma/plugin/manifest.json` + 自包含 `code.js`，在 Figma 桌面端导入运行即可生成方案 A/B 两个名片组件集、四个变体，以及方案 A **15 个**、方案 B **13 个**真正的 TEXT 属性；`specs/figma-component-spec.json` 给出属性、默认值、各变体文字层绑定与坐标字体。安装步骤与取证限制见 `docs/FIGMA-IMPORT.md`。
4. **可复跑自检**：v1 三项（页面几何与色域、SVG/Word 可编辑性、安全区与最小字号）+ 本次新增的 Figma 插件静态与纯模型检查，非零退出即失败；另有一份明确标注为模拟的 API 冒烟。
5. **印刷规格说明**：色域、出血、安全区、最小字号、纸张克重、烫印/击凸建议。

## 二、四条验收标准如何满足

**AC1 页面尺寸 94 × 58 mm（含出血），附文件属性截图。**
每个 PDF 的 MediaBox 均为 266.46 × 164.41 pt = 94 × 58 mm，TrimBox 90 × 54 mm，四周 2 mm 出血；渲染器只发 DeviceCMYK，全文件无 RGB、无灰度、无位图对象，因此不存在「屏幕色转印刷色」的二次偏差。证据：`docs/evidence/pdf-properties.txt` 与同名 PNG（逐文件列出页数、MediaBox、TrimBox、BleedBox、色域），机器可读版本在 `docs/evidence/pdf-properties.json`；自检结果在 `docs/checks/ac1-geometry.json`，12 页、0 问题。本次返修未改动 PDF、模板或该项证据，复跑结果不变。

**AC2 Figma 名片组件至少 7 个可编辑文字属性（本次返修重点）。**
返修指出 v1 只交了带 `field-*` 图层的 SVG、Word 模板与重建步骤，没有 Figma 组件本身。v2 的交付形态改为**可直接导入 Figma 的本地开发插件**：

- `figma/plugin/manifest.json` 是标准本地开发插件清单（`api: 1.0.0`，入口同目录 `code.js`，不开网络权限）；`code.js` 自包含全部逻辑与数据，无需 npm 安装或构建。
- 在 Figma 桌面端**新建空白文件 → Plugins → Development → Import plugin from manifest… → 选择 `manifest.json` → 运行 ClawHunt 2735 · 名片组件生成器**。插件在文件内新建页面 `2735 · 名片组件`，只清理自己上次生成的节点（带 pluginTag `clawhunt2735`），不动原有页面内容。
- 插件调用真实的 `figma.createComponent` 创建变体，再用 `figma.combineAsVariants` 合成组件集「名片 / 方案 A」「名片 / 方案 B」。每个组件集用 `addComponentProperty(属性名, "TEXT", 默认值)` 注册文字属性，并以 `componentPropertyReferences = { characters: key }` 绑定到变体的 `field-<字段>` 文字子层，因此右侧组件属性面板可逐项编辑。
- 字段共 15 个（字标 中/英、姓名 中/英、职务 中/英、部门 中/英、手机、座机、邮箱、地址 中/英、标语、版本日期）。属性名为「`字段｜中文名`」，默认值为虚构样例 p1 的文案。**方案 A 注册 15 个 TEXT 属性**（正面 10 个文字层、背面 10 个）；**方案 B 注册 13 个 TEXT 属性**（正面 7 个、背面 11 个；字标与版本日期为固定图形/静态文字，不作属性）。两套均 ≥ 7，四个变体各面也均 ≥ 7。插件生成后自查 `componentPropertyDefinitions` 中 TEXT 数量须为 15 / 13，不符则报错。
- 构建同源：插件坐标、字段约束与 p1 默认字号分别取自 `plan.py`、`fields.json`、`people.json` 与 `textfit.py`，由 `tools/build_figma_plugin.py` 生成规格与 bundle；`specs/figma-component-spec.json` 是机器可读事实源，记录两组属性与默认值、绑定表、四变体每个文字/形状/二维码行段的 px 几何、字号与颜色。
- 已实测：`node tools/check_figma_plugin.mjs` 为 **128/128 通过**，覆盖纯模型几何、属性数量与绑定、默认值、字号拟合、二维码 37×37、规格/插件产物一致性与静态 API 接线；`node tools/figma_plugin/smoke.mock.mjs` 用**模拟的 Figma API**执行真实 `code.js`，**47/47 通过**（创建 2 个组件集、4 个变体、28 个文字属性绑定槽）。后者不是 Figma 运行时。
- **未取得项（如实说明）**：本执行环境未获 Figma 桌面应用访问授权（访问审批超时），未能实际导入运行插件。因此 **Figma 链接、组件属性面板截图、`.fig` 文件均未取得**；仓库不包含任何伪造的链接、截图或 `.fig`。v2 以「可导入插件 + 规格 + 安装步骤」交付，审核者在 Figma 中运行一次即可生成真实组件并截取属性面板；真实 Figma 内呈现尚待该一步取证。v1 的 SVG/Word 模板与 `docs/checks/ac2-editable.json` 保持原样。

**AC3 长文本不超安全区。**
安全区为距成品边 4 mm 的 `(6,6)–(86,50)` mm。排版不是「先画再检查」，而是构建期强制：`plan.py` 对每个文本框断言落在安全区内，`textfit.py` 逐级缩字号、必要时换行、字距最多压缩 -1.2 pt，仍放不下则抛错中止构建，从而不可能产出溢出文件。压力样例给到中文职务 26 字（2 行）、英文职务 44 字符（单行）、英文部门 39 字符、地址 32 字带房号、邮箱 37 字符、英文名 23 字符，全部安全区内；全文件最小字号 6.00 pt，满足 ≥ 6 pt。自检结果 `docs/checks/ac3-safe-area.json`：12 页、0 处越界。本次返修未改版式，复跑结果不变。

**AC4 人名与联系方式全部虚构。**
两位人员为「林知远」「欧阳若溪」，公司为虚构的会员空间品牌，电话统一 `+86 138 0000 0000` / `+86 21 0000 0000` 段，邮箱域名只用 `example.com` / `example.invalid` 这类保留域名，地址为「示例路 100 号」，二维码指向 `card.example.com` 下的虚构路径。`data/people.json` 顶部写明全部内容为编排测试虚构数据、不指向任何真实个人或组织；交付物中不出现客户名称。Figma 插件默认值同样只使用这些虚构值。

## 三、为什么这样设计

**统一版式数据源。** PDF、SVG、Word 模板、预览图都由同一份 `plan.py` 的坐标表与 `textfit.py` 的拟合规则生成；本次 Figma 插件沿用同一数据，仅换算为 px 并映射为真实组件节点，避免插件里另写一套版式逐渐走样。
**把排版规则写进代码。** 名片这类小尺寸物料最怕长名字长职务把版面撑破；这里把「最多 4 字姓名 / 24 字符英文名 / 职务 2 行 / 最小 6 pt」做成字段约束表，构建时校验，超出即失败，而不是靠人工目视。Figma 变体也固定 90 × 54 mm 的文字框与 `maxLines`、`textTruncation ENDING`，但 Figma 不会自动缩字号，超长文案仍需按规格换行或回退到已拟合的字号。
**矢量为王。** 所有元素为矢量，二维码按模块绘制，没有任何位图，印厂放大缩小都不掉精度；字体嵌入子集，转曲与否都不影响版面。Figma 插件里的二维码由黑色矩形行段拼成矢量图层，同样不是图片贴图；屏幕近似色只服务编辑预览，不替代印刷 CMYK。
**克制的视觉。** 深青主色 + 黄铜强调，横版 90 × 54，信息层级为「姓名 — 职务 — 部门 — 联系方式 — 地址」，方案 A 适合正式场合，方案 B 适合品牌露出更强的场景；烫印/击凸只建议用在标志与细线，控制在 15% 面积内，避免成本失控。

## 四、怎么验

```bash
python tools/build.py                      # 重新生成全部产物（含 Figma 插件与规格）
python tools/check_ac1_geometry.py         # RESULT: PASS（12 页、0 问题）
python tools/check_ac2_editable.py         # RESULT: PASS（v1 的 SVG/Word 可编辑模板）
python tools/check_ac3_safe_area.py        # RESULT: PASS（12 页、0 越界，最小 6.00 pt）
python tools/build_figma_plugin.py --print-spec   # 打印 TEXT 属性数：方案 A 15、方案 B 13
node tools/check_figma_plugin.mjs          # RESULT: PASS（128/128，静态与纯模型）
node tools/figma_plugin/smoke.mock.mjs     # 模拟 API 冒烟 47/47（非 Figma 运行时）
```
预览图在 `docs/preview/`（220 dpi 渲染，可直接扫码验证二维码），改人只在 `data/people.json` 里改 `values` 后重跑构建与插件生成即可。Figma 真实呈现需按 `docs/FIGMA-IMPORT.md` 在桌面端导入运行，本次未取得其截图。

## 五、仓库

全部源码、印刷 PDF、SVG/Word 模板、Figma 插件、组件规格、自检脚本与证据都在 https://github.com/liaoyuqing/clawhunt-2735-business-card （公开仓库，README 有从零复现的完整命令）。本次返修提交位于 main 的最新 HEAD（v1 基线 `8aea3d8`），新增入口为 `figma/plugin/manifest.json`、`docs/FIGMA-IMPORT.md`、`specs/figma-component-spec.json` 与 `docs/checks/ac2-figma.json`。

## 六、后续可扩展

- 接入真实信息：把 `data/people.json` 的虚构值换成企业真实字段，构建脚本无需改动。
- 增加第三套版式：在 `plan.py` 里加一个 builder，注册到 `build_plan` 的表里即可，自检脚本会自动覆盖新页面。
- 印厂协同：`docs/PRINT-SPEC.md` 已给出纸张、工艺与总墨量建议，可直接作为印前沟通附件。
