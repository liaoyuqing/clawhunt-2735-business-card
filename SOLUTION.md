# 会员空间平台 · 名片版式与可编辑印刷模板 — 交付说明

## 一、交付了什么

1. **两套版式，各双面印刷文件**：方案 A（正面中文信息 / 背面英文信息，深青侧边条出血），方案 B（正面大标志横向组合 / 背面中英双语双栏）。六个 PDF 覆盖 2 位虚构人员 × 2 套方案 + 1 份长文本压力测试样例。本次追加返修修正了方案 B 正面的 Logo 与顶部三行品牌字标，使其与下方身份块统一以 x=46.0 mm 为水平中心；受影响派生文件已重建。
2. **可编辑模板**：15 个字段的 SVG 文字图层（`field-*`，带字数/行数/字号下限元数据）+ 15 个段落样式的 Word 模板，可在 Illustrator / Inkscape / Word 中直接改字；Figma 交付改为真实插件生成的组件，不再依靠 SVG 拖入重建。
3. **可用于 Figma 的组件与真实取证（本次返修重点）**：可导入的本地开发插件 `figma/plugin/manifest.json` + 自包含 `code.js`、机器可读规格 `specs/figma-component-spec.json`，以及在 **Figma Desktop 126.12.8（Windows）实际运行**后保存的本地副本 `figma/2735-card-components.fig`（110063 字节）与三张物理桌面截图（属性面板 A、属性面板 B、A/B 同画布）。插件生成方案 A **15 个**、方案 B **13 个**真正的 TEXT 属性。实测方法、证据哈希与局限见下面 AC2 及 `docs/FIGMA-IMPORT.md`。
4. **可复跑自检**：v1 三项（页面几何与色域、SVG/Word 可编辑性、安全区与最小字号；几何项另加 12 项方案 B 正面居中回归）+ 本次新增的 Figma 插件静态/纯模型检查、真实证据完整性检查，非零退出即失败；另有一份明确标注为模拟 API 的冒烟。
5. **印刷规格说明**：色域、出血、安全区、最小字号、纸张克重、烫印/击凸建议。

## 二、四条验收标准如何满足

**AC1 页面尺寸 94 × 58 mm（含出血），附文件属性截图。**
每个 PDF 的 MediaBox 均为 266.46 × 164.41 pt = 94 × 58 mm，TrimBox 90 × 54 mm，四周 2 mm 出血；渲染器只发 DeviceCMYK，全文件无 RGB、无灰度、无位图对象，因此不存在屏幕色转印刷色的二次偏差。证据：`docs/evidence/pdf-properties.txt` 与同名 PNG（逐文件列出页数、MediaBox、TrimBox、BleedBox、色域），机器可读版本在 `docs/evidence/pdf-properties.json`；自检结果 `docs/checks/ac1-geometry.json` 为 12 页、0 问题。因居中修复重生成的方案 B 正面 PDF 仍满足同一页面与色域约束，属性复核输出不变。

**AC2 Figma 名片组件至少 7 个可编辑文字属性（本次返修重点）。**
返修指出 v1 只交了带 `field-*` 图层的 SVG、Word 模板与重建步骤，没有 Figma 组件本身。v2 新增可导入的本地开发插件，并已在本机 Figma 桌面端真实运行、截图和导出：

- **真实运行**：2026-12-19 17:14–17:22（+08:00），主会话在 Figma Desktop 126.12.8 Windows 新建空白本地文件（文件名仍为 `Untitled`），菜单 Plugins → Development → Import plugin from manifest… 选 `figma/plugin/manifest.json`，运行 `ClawHunt 2735 · 名片组件生成器`，无报错。插件新建页面 `2735 · 名片组件`，实际生成组件集 `名片 / 方案 A` 与 `名片 / 方案 B`，各有 Side=Front/Back 变体，共 4 个变体。人工选中两个组件集查看右侧 Properties 面板并用 File → Save local copy 导出 `.fig`；不是 REST/MCP 生成。
- **组件构造**：清单 `api: 1.0.0`、入口同目录 `code.js`，无网络/UI 权限，无需 npm 安装或构建。`code.js` 用真实的 `figma.createComponent` 创建变体，用 `figma.combineAsVariants` 合成组件集；每组用 `addComponentProperty("字段｜中文名", "TEXT", 默认值)` 注册文字属性，并以 `componentPropertyReferences = { characters: key }` 绑定到变体的 `field-<字段>` 文字子层。方案 A 注册 **15 个 TEXT 属性**（正面绑定 10 个文字层、背面 10 个）；方案 B 注册 **13 个 TEXT 属性**（正面 7 个、背面 11 个；品牌字标与版本日期为固定图形/静态文字）。两套均 ≥ 7，四个变体各面也均 ≥ 7。生成时从真实 `componentPropertyDefinitions` 读取并断言实际 TEXT 数量为 15 / 13，不足即报错，本次运行断言通过。
- **真实证据（均由主会话实测交付，可复算）**：`figma/2735-card-components.fig` 110063 B，SHA-256 `81fcf336c3ff2ca85ae8c4123ba0f63475c8b859665e00f69bf5549ac9566a8a`，ZIP 内 `meta.json` 记文件名 `Untitled`、导出时间 2026-12-19 17:20:48（+08:00）；`docs/screenshots/figma-properties-scheme-a.png` 469846 B、SHA-256 `a74c5f76dc757ec02b8e4875521eab3445e8487438fc99acfdabc5686b8a0f81`（右侧可见 Properties 与方案 A 的 15 个字段属性名）；`docs/screenshots/figma-properties-scheme-b.png` 463304 B、SHA-256 `04cba5af4715572cd77037b024e049692c3df87dfb2218d142065bff2f1f8ea2`（方案 B 的 13 个字段属性名）；`docs/screenshots/figma-canvas.png` 433876 B、SHA-256 `6a55c2430560e29ef3f9d0f528b5e10940814fc6db3b891de17edfff91cfd366`（A/B 同画布）。三张均为 2560×1440 物理桌面图，不是绘制的界面；运行时插件 `figma/plugin/code.js` 44938 B，SHA-256 `41aa40b24287b9080b53b2e40b204980f5fab3a72a7f186b30891322369c5148`。完整方法、证据解析、OCR 关键字段观察及局限在 `docs/checks/ac2-figma-run.json`。
- **同源规格**：插件坐标、字段约束与 p1 默认字号分别取自 `plan.py`、`fields.json`、`people.json` 与 `textfit.py`，由 `tools/build_figma_plugin.py` 生成现有插件与 `specs/figma-component-spec.json`；后者记录两组属性与默认值、绑定表、四变体每个文字/形状/二维码行段的 px 几何、字号与颜色。
- **检查结果**：`node tools/check_figma_plugin.mjs` 为 **128/128 通过**（纯模型几何、属性数量与绑定、默认值、字号拟合、二维码 37×37、产物一致性与静态 API 接线）；`node tools/check_figma_evidence.mjs` 为 **50/50 通过**（记录与 live 插件哈希、四件证据存在性/字节数/SHA-256、PNG 尺寸、`.fig` ZIP 条目及元数据、OCR 字段集合）；`node tools/figma_plugin/smoke.mock.mjs` 用**模拟的 Figma API** 执行 `code.js`，**47/47 通过**（2 个组件集、4 个变体、28 个文字属性绑定槽）。模拟检查不是 Figma 运行时，也不产生 `.fig`/截图；本段运行证据来自前述真实桌面操作。
- **追加缺陷已修**：方案 B 正面原有 Logo 与顶部字标左偏。`plan.py` 将 Logo 从 x=37.6→40.6 mm（宽 10.8 mm，包围盒 x=40.6–51.4，中心 46.0），`wordmark` 框 `(21.0,34.2,71.0,37.6)`、`brand_zh` `(25.0,31.0,67.0,34.2)`、`tagline` `(21.0,27.8,71.0,30.6)`，三者中心均为 46.0 mm；y、尺寸、样式不动，与下方身份块同轴。`python tools/check_ac1_geometry.py` 的 12 项居中回归断言以矢量几何核验并通过；修复后新 `code.js` 在 Figma 重新运行，现存 `.fig` 与三张截图均为修复后版本。
- **如实说明局限**：没有 Figma 云端链接——这是本机本地文件副本，仍名 `Untitled`，未上传/发布或重命名；验证范围为 Figma Desktop 126.12.8 Windows，不代表其他版本；截图含桌面 UI，属性数量以运行时断言为主、读图/OCR 为辅助；Figma 文本框不会自动缩排，超长文案仍需手动调字号或按规格减字。v1 的 SVG/Word 可编辑模板与 `docs/checks/ac2-editable.json` 仍保留并通过检查（仅方案 B 正面因居中修复同步重建）。

**AC3 长文本不超安全区。**
安全区为距成品边 4 mm 的 `(6,6)–(86,50)` mm。排版不是先画再检查，而是构建期强制：`plan.py` 对每个文本框断言落在安全区内，`textfit.py` 逐级缩字号、必要时换行、字距最多压缩 -1.2 pt，仍放不下则抛错中止构建，从而不产出溢出文件。压力样例给到中文职务 26 字（2 行）、英文职务 44 字符（单行）、英文部门 39 字符、地址 32 字带房号、邮箱 37 字符、英文名 23 字符，全部安全区内；全文件最小字号 6.00 pt，满足 ≥ 6 pt。自检 `docs/checks/ac3-safe-area.json` 为 12 页、0 处越界。本次居中调整只平移方案 B 正面 Logo 与顶部三行字标的 x 坐标，不改变字号下限、文本拟合规则或安全区，复跑仍 0 越界。

**AC4 人名与联系方式全部虚构。**
两位人员为「林知远」「欧阳若溪」，公司为虚构的会员空间品牌，电话统一 `+86 138 0000 0000` / `+86 21 0000 0000` 段，邮箱域名只用 `example.com` / `example.invalid` 这类保留域名，地址为「示例路 100 号」，二维码指向 `card.example.com` 下的虚构路径。`data/people.json` 顶部写明全部内容为编排测试虚构数据、不指向任何真实个人或组织；交付物中不出现真实客户名称。Figma 插件组件及截图里的默认文案同样只用这些虚构值。

## 三、为什么这样设计

**统一版式数据源。** PDF、SVG、Word 模板、预览图都由同一份 `plan.py` 的坐标表与 `textfit.py` 的拟合规则生成；本次 Figma 插件沿用同一数据，仅换算为 px 并映射为真实组件节点，避免插件里另写一套版式逐渐走样。方案 B 正面居中先在 `plan.py` 修正，再由同一构建重建印刷文件、模板与插件，让印刷稿和 Figma 组件不再各修各的。
**把排版规则写进代码。** 名片这类小尺寸物料最怕长名字长职务把版面撑破；这里把「最多 4 字姓名 / 24 字符英文名 / 职务 2 行 / 最小 6 pt」做成字段约束表，构建时校验，超出即失败，而不是靠人工目视。Figma 变体也固定 90 × 54 mm 的文字框与 `maxLines`、`textTruncation ENDING`，但 Figma 不会自动缩字号，超长文案仍需按规格换行或回退到已拟合的字号。
**矢量为王。** 所有元素为矢量，二维码按模块绘制，没有任何位图，印厂放大缩小都不掉精度；字体嵌入子集，转曲与否都不影响版面。Figma 插件里的二维码由黑色矩形行段拼成矢量图层，同样不是图片贴图；屏幕近似色只服务编辑预览，不替代印刷 CMYK。
**克制的视觉。** 深青主色 + 黄铜强调，横版 90 × 54，信息层级为「姓名 — 职务 — 部门 — 联系方式 — 地址」，方案 A 适合正式场合，方案 B 适合品牌露出更强的场景；烫印/击凸只建议用在标志与细线，控制在 15% 面积内，避免成本失控。

## 四、怎么验

```bash
python tools/build.py                      # 重新生成全部产物（含受影响派生文件、Figma 插件与规格）
python tools/check_ac1_geometry.py         # RESULT: PASS（12 页、0 问题；居中回归 12/12）
python tools/check_ac2_editable.py         # RESULT: PASS（SVG/Word 可编辑模板；方案 B 正面 7 个字段）
python tools/check_ac3_safe_area.py        # RESULT: PASS（12 页、0 越界，最小 6.00 pt）
python tools/build_figma_plugin.py --print-spec   # TEXT 属性数：方案 A 15、方案 B 13；绑定 10/10/7/11
node tools/check_figma_plugin.mjs          # RESULT: PASS（128/128，静态与纯模型）
node tools/check_figma_evidence.mjs        # RESULT: PASS（50/50，真实证据记录、字节数、SHA-256 与格式）
node tools/figma_plugin/smoke.mock.mjs     # 模拟 API 冒烟 47/47（非 Figma 运行时）
```
预览图在 `docs/preview/`（220 dpi 渲染，可直接扫码验证二维码），方案 B 正面受居中修复影响的预览已同步刷新；改人只在 `data/people.json` 里改 `values` 后重跑构建与插件生成即可。Figma 实测记录在 `docs/checks/ac2-figma-run.json`，三张真实截图在 `docs/screenshots/`，`.fig` 在 `figma/2735-card-components.fig`；审核者可在 Figma 桌面端重新导入运行复核，但不能把本机 `.fig` 当作云端协作链接。

## 五、仓库

全部源码、印刷 PDF、SVG/Word 模板、Figma 插件、真实 `.fig` 本地副本、组件规格、自检脚本与证据都在 https://github.com/liaoyuqing/clawhunt-2735-business-card （公开仓库，README 有从零复现的完整命令）。本次返修提交位于 main 的最新 HEAD（v1 基线 `8aea3d8`），新增入口为 `figma/plugin/manifest.json`、`figma/2735-card-components.fig`、`docs/FIGMA-IMPORT.md`、`specs/figma-component-spec.json`、`docs/checks/ac2-figma-run.json` 与三张截图。

## 六、后续可扩展

- 接入真实信息：把 `data/people.json` 的虚构值换成企业真实字段，构建脚本无需改动；Figma 组件默认文案也随之更新后重新运行插件。
- 增加第三套版式：在 `plan.py` 里加一个 builder，注册到 `build_plan` 的表里即可，自检脚本会自动覆盖新页面。
- 印厂协同：`docs/PRINT-SPEC.md` 已给出纸张、工艺与总墨量建议，可直接作为印前沟通附件。
