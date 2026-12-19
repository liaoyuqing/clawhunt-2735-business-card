# Figma 名片组件：本地开发插件安装与字段说明（v2 返修）

本次返修针对 **AC2：未交付 Figma 组件，只有 SVG/Word 与重建步骤**，并修复追加缺陷 **方案 B 正面 Logo 与顶部三行品牌文字未与下方身份块同心**。交付包含可直接导入 Figma 的本机开发插件（`figma/plugin/manifest.json` + `figma/plugin/code.js`）、在 Figma Desktop 126.12.8 真实运行后导出的 `.fig` 本地副本与三张物理界面截图、机器可读规格和检查脚本。插件在 Figma 里生成方案 A/B 两组组件、共 4 个变体，在每组上注册真正的 TEXT 组件属性并绑定到各变体的文字子图层。居中修复改的是 `tools/cardkit/plan.py`，并经 `tools/build.py` 同源重建方案 B 正面相关的派生 PDF、SVG、Word、插件与规格；其余版式不动。

## 1. 真实运行与取证结果（先看这一节）

- **已在真实 Figma 运行并生成组件**：2026-12-19 17:14–17:22（+08:00），主会话在 Windows 本机 **Figma Desktop 126.12.8** 新建空白本地文件（文件名仍为 `Untitled`），通过菜单 **Plugins → Development → Import plugin from manifest…** 导入 `figma/plugin/manifest.json`，点击运行 `ClawHunt 2735 · 名片组件生成器`，无报错。实际生成两组组件集 `名片 / 方案 A`（Side=Front/Back 两个变体）与 `名片 / 方案 B`（两个变体）；运行后从 `componentPropertyDefinitions` 读取并断言实际 TEXT 属性数（`tools/figma_plugin/code.template.js` 的运行时守卫），A=15、B=13，合计 28，均不少于 7。
- **组件属性面板截图真实取得**：人工在 Figma 桌面 UI 选中方案 A 组件集、方案 B 组件集，并用 Fit 同时查看画布上的 A/B 组件，截取三张 2560×1440 物理桌面图（不是绘制的界面）。`docs/FIGMA-IMPORT.md` 本节的哈希表与 `docs/checks/ac2-figma-run.json` 记录各图观察点；对截图右栏的 OCR 辅助核对分别读到了 `名片 / 方案 A`/`名片 / 方案 B`、`Properties`、`Side`（Front, Back）以及 A 的 15 个、B 的 13 个字段属性名。属性数量的主证据是运行时断言，截图/OCR 为可读性佐证。
- **`.fig` 真实导出**：在同一个 Figma 本地文件用 **Save local copy** 导出 [`figma/2735-card-components.fig`](../figma/2735-card-components.fig)（旧导出已被本次覆盖）；其 ZIP 内 `meta.json` 记 `file_name: Untitled`、`exported_at: 2026-12-19T09:20:48.135Z`（本地 17:20:48），`canvas.fig` 为 Figma 自身二进制画布。该文件由 Figma 写出，不是脚本生成的或将其他格式改后缀。
- **所交付的证据文件**（字节数与 SHA-256 由 `node tools/check_figma_evidence.mjs` 逐项复算）：

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `figma/2735-card-components.fig` | 110063 | `81fcf336c3ff2ca85ae8c4123ba0f63475c8b859665e00f69bf5549ac9566a8a` |
| `docs/screenshots/figma-properties-scheme-a.png` | 469846 | `a74c5f76dc757ec02b8e4875521eab3445e8487438fc99acfdabc5686b8a0f81` |
| `docs/screenshots/figma-properties-scheme-b.png` | 463304 | `04cba5af4715572cd77037b024e049692c3df87dfb2218d142065bff2f1f8ea2` |
| `docs/screenshots/figma-canvas.png` | 433876 | `6a55c2430560e29ef3f9d0f528b5e10940814fc6db3b891de17edfff91cfd366` |

  运行时的插件入口 `figma/plugin/code.js` 为 44938 字节，SHA-256 `41aa40b24287b9080b53b2e40b204980f5fab3a72a7f186b30891322369c5148`（含方案 B 居中修复的新几何）。`docs/checks/ac2-figma-run.json` 记录运行方法、证据解析、OCR 观察与局限；`docs/checks/ac2-figma-evidence.json` 是校验脚本的输出（50/50 通过）。
- **如实保留的局限**：没有 Figma 云端链接——这是本机本地文件，文件仍名 `Untitled`，未上传/发布或重命名；不是用 Figma REST/MCP 程序化生成，而是人工在桌面 UI 导入清单、运行、选中组件集与保存本地副本；验证版本是 126.12.8 Windows，不能外推到其他版本；截图是物理桌面屏幕图（含 Figma UI），不是矢量设计导出；OCR/人工读图不是属性数量的唯一依据。既有静态/纯模型检查（`node tools/check_figma_plugin.mjs`，128/128）与标注为模拟的 API 冒烟（`node tools/figma_plugin/smoke.mock.mjs`，47/47）证明代码与接线，仍不等同于运行时证据；运行时证据由上述 `.fig`、三张截图与 `ac2-figma-run.json` 独立承担。
- **方案 B 居中修复的真实可见效果**：`plan.py` 将正面 Logo 与顶部三行品牌文字的中心线改到 x=46.0 mm（与下方四行身份块同轴），重新生成并重新导入运行后，新 `.fig` 与三张截图均来自修复后的插件。方案 B 正面截图右侧选中 `名片 / 方案 B`，画布上 `MEMBER SPACE` 左端约 x=846 px、下方 `林知远` 左端约 x=850 px（旧几何约为 886 vs 907 px，为屏幕量测/OCR 近似而非设计文件坐标）；精确矢量最近邻检查由 `tools/check_ac1_geometry.py` 的 12 项居中回归断言完成。

## 2. 文件清单

| 路径 | 作用 |
| --- | --- |
| `figma/plugin/manifest.json` | 本地插件清单：名称 `ClawHunt 2735 · 名片组件生成器`，`main: code.js`，`editorType: ["figma"]`，无 UI、无网络权限 |
| `figma/plugin/code.js` | 自包含插件：内嵌纯模型与名片数据后由 `tools/build_figma_plugin.py` 生成，Figma 中只需这一个入口 |
| `figma/plugin/card-data.json` | 插件数据的独立副本，与 `specs/figma-component-spec.json` 字节级内容一致 |
| `figma/plugin/README.md` | 插件目录内的最短安装/限制提示 |
| `specs/figma-component-spec.json` | 机器可读规格：方案、变体、字段表、默认值、拟合字号、坐标、色值、二维码行段 |
| `tools/figma_plugin/card-model.js` | 与 Figma 无关的纯函数模型：pt/mm→px、形状/文字/二维码描述、文字属性清单、几何与数量预检 |
| `figma/2735-card-components.fig` | Figma Desktop 126.12.8 实测后导出的本地副本（110063 字节） |
| `docs/screenshots/figma-properties-scheme-a.png`、`figma-properties-scheme-b.png`、`figma-canvas.png` | Figma Desktop 真实物理界面截图：A 组件集属性、B 组件集属性、A/B 同画布 |
| `docs/checks/ac2-figma-run.json` | 真实运行记录：时间、导入/运行/选层/Save local copy 方法、manifest id、code.js 哈希、TEXT 计数依据、证据哈希、OCR 观察、局限 |
| `tools/figma_plugin/code.template.js` | 插件模板：调用 Figma Plugin API 建组件、变体、属性并绑定 |
| `tools/build_figma_plugin.py` | 生成器：从 `plan.py`、`people.json`、`textfit.py`、`qr.py` 产出上述插件与规格 |
| `tools/check_figma_plugin.mjs` | 静态 + 纯模型检查，写 `docs/checks/ac2-figma.json` |
| `tools/check_figma_evidence.mjs` | 真实运行证据检查：重算四件证据的大小与 SHA-256、核对 PNG 尺寸、解包 `.fig` 校验条目与元数据、核对运行记录，写 `docs/checks/ac2-figma-evidence.json`（50 项） |
| `tools/figma_plugin/smoke.mock.mjs` | **模拟** API 冒烟（非 Figma），写 `docs/checks/ac2-figma-simulated.json` |

## 3. 安装、运行与取证步骤（Figma desktop，已实测）

以下 1–6 步是主会话 2026-12-19 在本机 Figma Desktop 126.12.8 实际走过的步骤（空白本地文件，无需 npm install 或构建）；第 7 步供复核失败时使用。

1. 取仓库 `main`，确保本机有 Figma 桌面端（本地开发插件通过 manifest 导入）。
2. 在 Figma 新建一个空白文件（插件会在当前文件里新建页面，不改动既有页面内容）。实测文件未重命名，保存后元数据的 `file_name` 仍为 `Untitled`。
3. 菜单 **Plugins → Development → Import plugin from manifest…**，选择仓库里的 `figma/plugin/manifest.json`。
4. 运行 **Plugins → Development → ClawHunt 2735 · 名片组件生成器**（或从 Actions 搜索 `ClawHunt 2735`）。实测运行无报错，底部显示成功提示。
5. 插件新建了页面 `2735 · 名片组件`，生成两组组件并选中方案 A 正面变体、缩放至方案 A 组件集。人工在右侧 **Content / Component properties** 查看文字属性：方案 A 共 15 个 TEXT 属性，组件集的 Properties 还列有 `Side · Front, Back`。
6. 分别选中方案 A 与方案 B 的组件集，右侧属性面板可逐项改字或在实例上覆盖；两张面板截图与一张 A/B 同画布截图已存 `docs/screenshots/`。在同一个文件用 **File → Save local copy…** 导出了仓库的 `figma/2735-card-components.fig`。
7. 如果复核时运行出错，Figma 底部会显示 `2735 插件错误：…`。常见原因是没有可用字体（见第 7 节）；请以 Figma 的原始报错为准并反馈。本次实测只代表 Figma Desktop 126.12.8 Windows 环境。

插件不发起任何网络请求，也不读取本地文件；只使用传入的 `figma` API、当前文档与已安装字体。重复运行时只删除带有本插件标记 `clawhunt2735` 的顶层生成节点，再重建。

## 4. 会生成什么

- 画布尺寸按 Figma 的 96 px/in 换算：94 mm × 58 mm = **355.2756 × 219.2126 px**（完整出血页面，不是 90×54 成品尺寸）；页数/排版与 `plan.py` 一致。
- 两个组件集：`名片 / 方案 A`（变体 `Side=Front`、`Side=Back`）与 `名片 / 方案 B`（同样两个变体）。
- 每次出现一个卡片面时，都会为它建立真实的 `figma.createComponent()` 变体；背景、出血色条、细线、Logo 节点与二维码全部是矢量图层（QR 为行段合并的黑色小矩形，无位图）。
- 每个可见字段是一个文字子图层，层名 `field-<字段名>`；每个组件集上通过 `setNode.addComponentProperty(name, "TEXT", defaultValue)` 注册属性，再对变体内对应文字节点设置 `componentPropertyReferences = { characters: key }`。

| 组件集 | 文字属性（TEXT） | 正面绑定文字层 | 背面绑定文字层 |
| --- | --- | --- | --- |
| `名片 / 方案 A` | **15** | 10 | 10 |
| `名片 / 方案 B` | **13** | 7 | 11 |

以上数量在真实 Figma Desktop 126.12.8 运行时由 `componentPropertyDefinitions` 断言并得到截图/OCR 佐证；纯模型与模拟检查另见第 6 节。两组均 ≥ 7；四个变体本身也分别绑定 10 / 10 / 7 / 11 个文字层（单面最少 7）。方案 B 的 13 个字段是方案 A 的 15 个字段的子集（少 `address_en`、`date_line`）。同一组件集内的同名字段在正反面共用同一个 TEXT 属性键，因此改一次「姓名（中文）」会同时更新该组件集的正反面实例。

## 5. 字段、属性名与默认值

属性名格式为 `<field>｜<中文名>`（全角竖线）；默认值取虚构样例 p1「林知远」。字号是 `fields.json` 的 nominal / 最小 pt；实际生成的每个变体文字层使用 p1 在同一排版引擎里的拟合字号（见 `specs/figma-component-spec.json` 的 `defaultFontSizePt`），行高 = 字号 × 1.28，字距与右对齐缩进沿用 v1。

| 字段（层名 `field-…`） | 属性面板名称 | p1 默认值 | 字数上限 | 字号 nominal / 最小 pt | 最多行 |
| --- | --- | --- | --- | --- | --- |
| `wordmark` | `wordmark｜拉丁字标` | `MEMBER SPACE` | 16 | 6.4 / 6.4 | 1 |
| `brand_zh` | `brand_zh｜中文品牌字标` | `会员空间` | 8 | 6.4 / 6.0 | 1 |
| `name_zh` | `name_zh｜中文姓名` | `林知远` | 4 | 15.0 / 10.0 | 1 |
| `name_en` | `name_en｜英文姓名` | `Zhiyuan L. Marlowe` | 24 | 13.5 / 10.8 | 2 |
| `title_zh` | `title_zh｜中文职务` | `产业资源对接 平台运营总监` | 48 | 8.4 / 6.0 | 2 |
| `title_en` | `title_en｜英文职务` | `Director, Platform Operations` | 64 | 8.0 / 6.0 | 1 |
| `dept_zh` | `dept_zh｜中文部门` | `会员拓展部` | 24 | 7.0 / 6.0 | 3 |
| `dept_en` | `dept_en｜英文部门` | `Membership Development` | 48 | 7.0 / 6.0 | 3 |
| `mobile` | `mobile｜手机` | `+86 138 0000 0000` | 20 | 6.8 / 6.0 | 1 |
| `landline` | `landline｜座机` | `+86 21 0000 0000` | 20 | 6.8 / 6.0 | 1 |
| `email` | `email｜电子邮箱` | `ziyuan.lin@example.com` | 40 | 6.8 / 6.0 | 1 |
| `address_zh` | `address_zh｜中文地址` | `上海市浦东新区示例路 100 号 A 座 18 层` | 40 | 6.8 / 6.0 | 2 |
| `address_en` | `address_en｜英文地址` | `Tower A, 18F, 100 Example Road, Pudong, Shanghai` | 80 | 6.6 / 6.0 | 2 |
| `tagline` | `tagline｜品牌标语` | `连接产业资源` | 30 | 6.2 / 6.0 | 1 |
| `date_line` | `date_line｜日期标记` | `2031.04` | 24 | 6.0 / 6.0 | 1 |

**方案 A** 的属性顺序：`wordmark, brand_zh, name_zh, title_zh, dept_zh, mobile, landline, email, address_zh, tagline, name_en, title_en, dept_en, address_en, date_line`（15）。
**方案 B** 的属性顺序：`wordmark, brand_zh, tagline, name_zh, name_en, title_zh, dept_zh, title_en, dept_en, email, address_zh, mobile, landline`（13）。

示例：p1 下方案 A 背面 `name_en` 用 13.1 pt；方案 B 正面 `name_en` 用 11.9 pt；方案 B 背面 `name_en` 用 10.9 pt、`dept_zh` / `dept_en` 用 6.6 pt。完整逐变体字号、行数、文字框坐标与颜色以 `specs/figma-component-spec.json` 为准。

## 6. 怎么自查（静态/模型/证据完整性，不需打开 Figma）

```bash
python tools/build_figma_plugin.py            # 重新生成 figma/plugin/*.json、code.js 与 specs/*.json（build.py 末尾也会调用）
node tools/check_figma_plugin.mjs             # 128/128 通过：模型预检 + 静态 API 接线 + 生成产物一致性
node tools/check_figma_evidence.mjs           # 50/50 通过：真实运行记录 + 四件二进制证据大小/SHA-256/格式
node tools/figma_plugin/smoke.mock.mjs         # 47/47 通过：模拟 API 冒烟，非 Figma 运行时
python tools/check_ac2_editable.py             # v1 的 SVG/Word 15 项可编辑属性检查，仍为 PASS
```

`check_figma_plugin.mjs` 做三件事：①用可被 Node `require` 的 `CardModel` 建造并校验同一份规格，断言两个组件集的 TEXT 属性数 15 / 13、四变体绑定文字层 10 / 10 / 7 / 11、属性名与默认值、文字框在安全区、字号不低于下限、94×58 mm 的 px 尺寸、三个二维码含 37×37 矩阵与 437 个深色模块；②用 `vm.Script` 只解析不执行地确认 `code.js` 语法成立，并静态断言 `createComponent`、`combineAsVariants`、`addComponentProperty(..., "TEXT", ...)`、`componentPropertyReferences.characters` 等调用存在；③写出 `docs/checks/ac2-figma.json`。

`check_figma_evidence.mjs` 针对本次真实交付物：核对 `docs/checks/ac2-figma-run.json` 的方法、manifest id、live `code.js` 字节数/哈希、属性数与默认值、方案 B 居中坐标；重算 `.fig` 与三张 PNG 的存在性、字节数、SHA-256；解析 PNG IHDR 确认均 2560×1440 RGB；直接解析 `.fig` ZIP 的三个条目并校验其大小、SHA-256、`meta.json` 的 `Untitled` 与导出时间；核对截图 OCR 字段集合与局限声明。实际运行仍由证据文件记录，脚本不启动 Figma。

`smoke.mock.mjs` 在内存里模拟插件用到的那部分 Figma API 并执行真实 `code.js`，检查实际创建的 4 个变体、两次 `addComponentProperty` 循环（共 28 个 TEXT 属性）、每个文字层的属性引用键都属于所在组件集、选中方案 A 正面与关闭提示。它只能发现接线/逻辑错误，**不是 Figma 运行时**，本身不产生截图或 `.fig`；本仓库的真实截图与 `.fig` 来自上文主会话的 Figma Desktop 运行，不由该模拟脚本生成。

## 7. 已知限制与排错

- **已在本机 Figma Desktop 126.12.8 运行，但范围有限**：主会话实测了导入、运行、查看属性面板与保存本地副本并截图（第 1 节），得到真实 `.fig` 与三张物理界面图；未测试其他 Figma 版本/平台，没有生成云端链接，也没有用 REST/MCP 操作。若你在其他版本复核时导入/运行出错，请以 Figma 的原始报错为准。
- **字体**：拉丁字体按 `Inter → Arial → Segoe UI → Helvetica → Roboto` 依次尝试；中文按 `Noto Sans SC → Source Han Sans → Microsoft YaHei → PingFang SC → SimHei → SimSun → Arial Unicode MS` 尝试。找不到可用拉丁或中文字体时插件会报错而不生成半成品；可安装/启用 Noto Sans SC 或 Microsoft YaHei 后重跑。
- **不是自动缩排引擎**：Figma 组件是固定文本框 + 最大行数 + 尾部省略（`maxLines` / `textTruncation="ENDING"`），每个变体的默认字号是按 p1 拟合的静态值；在实例里输入更长的文案需要手动调字号或换用背面，不能像 `textfit.py` 那样自动缩字号/压字距。正式印刷仍走 `python tools/build.py` 的 PDF，Figma 负责可编辑源与协作改字。
- **颜色**：插件使用 `PALETTE_HEX` 的屏幕近似色，仅供编辑预览；印刷的 DeviceCMYK 仍只由 `print/*.pdf` 承担。
- **SVG/Word 模板**：仍保留供其他工具编辑。方案 B 正面居中修复经 `python tools/build.py` 同源重建了受影响的 PDF、SVG、Word、规格与插件；其余方案/面的印刷文件与模板不改。

## 8. 与印刷文件的一致性

插件的数据不是另画一份：`tools/build_figma_plugin.py` 对每个方案/面调用同一个 `plan.build_plan`，形状坐标、文字框、对齐、颜色、字段约束与二维码 payload 都来自渲染 PDF/SVG 的同一数据源（已包含本次方案 B 正面居中后的新几何）；px 只是按 96 px/in 换算。若要以长文本或新人员重新生成印刷文件，请改 `data/people.json` 并重跑 `python tools/build.py`，不要只在 Figma 里调某一页。
