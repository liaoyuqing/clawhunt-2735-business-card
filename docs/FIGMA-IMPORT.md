# Figma 名片组件：本地开发插件安装与字段说明（v2 返修）

本次返修针对唯一缺陷 **AC2：未交付 Figma 组件，只有 SVG/Word 与重建步骤**。新增的是一个可直接导入 Figma 的本地开发插件（`figma/plugin/manifest.json` + `figma/plugin/code.js`），它在 Figma 里生成方案 A/B 两组组件、共 4 个变体，并在每组上注册真正的 TEXT 组件属性、绑定到各变体的文字子图层。v1 的印刷 PDF、SVG/Word 模板与相关文档未被改动。

## 1. 取证现状（先看这一节）

- **已交付并验证**：插件源码与清单、机器可读组件规格、由同一 `plan.py` 生成的几何/默认值、纯函数模型自检（`node tools/check_figma_plugin.mjs`，128/128 通过）、标注为模拟的 API 冒烟（`node tools/figma_plugin/smoke.mock.mjs`，47/47 通过）。
- **未取得**：**Figma 链接、组件属性面板截图、`.fig` 文件均未取得**。本执行环境无法获得 Figma 桌面应用访问授权（后台会话的应用审批超时，无人可批准），按规则不能重试或脚本操控 Figma 窗口，因此没有执行「导入插件 → Run → 生成组件 → 截图/保存本地副本」。
- 仓库里**没有**任何 `.fig` 文件、Figma 链接、Figma 界面截图或伪造的导出物。`docs/checks/ac2-figma.json` 的范围明确写为 `static_and_pure_model_only`；`docs/checks/ac2-figma-simulated.json` 是由测试内的模拟 API 生成的，不是 Figma 运行结果。
- 因此 AC2 的交付形态是「**可导入插件 + 机器可读规格 + 安装步骤**」（返修原话允许 `.fig / 插件`），但没有本机 Figma 内运行取证；**审核者需在 Figma 中导入并运行一次，才能看到真实组件与属性面板**。本交付不声称已经看到或截到该面板。

## 2. 文件清单

| 路径 | 作用 |
| --- | --- |
| `figma/plugin/manifest.json` | 本地插件清单：名称 `ClawHunt 2735 · 名片组件生成器`，`main: code.js`，`editorType: ["figma"]`，无 UI、无网络权限 |
| `figma/plugin/code.js` | 自包含插件：内嵌纯模型与名片数据后由 `tools/build_figma_plugin.py` 生成，Figma 中只需这一个入口 |
| `figma/plugin/card-data.json` | 插件数据的独立副本，与 `specs/figma-component-spec.json` 字节级内容一致 |
| `figma/plugin/README.md` | 插件目录内的最短安装/限制提示 |
| `specs/figma-component-spec.json` | 机器可读规格：方案、变体、字段表、默认值、拟合字号、坐标、色值、二维码行段 |
| `tools/figma_plugin/card-model.js` | 与 Figma 无关的纯函数模型：pt/mm→px、形状/文字/二维码描述、文字属性清单、几何与数量预检 |
| `tools/figma_plugin/code.template.js` | 插件模板：调用 Figma Plugin API 建组件、变体、属性并绑定 |
| `tools/build_figma_plugin.py` | 生成器：从 `plan.py`、`people.json`、`textfit.py`、`qr.py` 产出上述插件与规格 |
| `tools/check_figma_plugin.mjs` | 静态 + 纯模型检查，写 `docs/checks/ac2-figma.json` |
| `tools/figma_plugin/smoke.mock.mjs` | **模拟** API 冒烟（非 Figma），写 `docs/checks/ac2-figma-simulated.json` |

## 3. 安装与运行步骤（Figma desktop）

1. 取仓库 `main`，确保本机有 Figma 桌面端（本地开发插件通过 manifest 导入；不需要 npm install，也不需要构建）。
2. 在 Figma 新建一个空白文件（插件会在当前文件里新建页面，不改动既有页面内容）。
3. 菜单 **Plugins → Development → Import plugin from manifest…**，选择仓库里的 `figma/plugin/manifest.json`。
4. 运行 **Plugins → Development → ClawHunt 2735 · 名片组件生成器**（或从 Actions 搜索 `ClawHunt 2735`）。
5. 插件应新建或复用页面 `2735 · 名片组件`，生成两组组件并选中方案 A 正面变体、缩放至方案 A 组件集。此时右侧 **Content / Component properties** 应列出该组件集的文字属性输入框（方案 A 共 15 个 TEXT 属性）。
6. 分别选中方案 A 与方案 B 的组件集或变体，即可在属性面板逐项改字，或在实例上覆盖。要留存源文件，自行 **File → Save local copy…** 即可得到 `.fig`。
7. 如果运行出错，Figma 底部会显示 `2735 插件错误：…`。常见原因：没有可用字体（见第 7 节）；请把错误原文反馈，而不是把本插件当成已在目标 Figma 版本实测通过。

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

两组均 ≥ 7；四个变体本身也分别绑定 10 / 10 / 7 / 11 个文字层（单面最少 7）。方案 B 的 13 个字段是方案 A 的 15 个字段的子集（少 `address_en`、`date_line`）。同一组件集内的同名字段在正反面共用同一个 TEXT 属性键，因此改一次「姓名（中文）」会同时更新该组件集的正反面实例。

## 5. 字段、属性名与默认值

属性名格式为 `<field>｜<中文名>`（全角竖线）；默认值取虚构样例 p1「林知远」。字号是 `fields.json` 的 nominal / 最小 pt；实际生成的每个变体文字层使用 p1 在 v1 排版引擎里的拟合字号（见 `specs/figma-component-spec.json` 的 `defaultFontSizePt`），行高 = 字号 × 1.28，字距与右对齐缩进沿用 v1。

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

## 6. 怎么自查（不依赖 Figma）

```bash
python tools/build_figma_plugin.py            # 重新生成 figma/plugin/*.json、code.js 与 specs/*.json（build.py 末尾也会调用）
node tools/check_figma_plugin.mjs             # 128/128 通过：模型预检 + 静态 API 接线 + 生成产物一致性
node tools/figma_plugin/smoke.mock.mjs         # 47/47 通过：模拟 API 冒烟，非 Figma 运行时
python tools/check_ac2_editable.py             # v1 的 SVG/Word 15 项可编辑属性检查，仍为 PASS
```

`check_figma_plugin.mjs` 做三件事：①用可被 Node `require` 的 `CardModel` 建造并校验同一份规格，断言两个组件集的 TEXT 属性数 15 / 13、四变体绑定文字层 10 / 10 / 7 / 11、属性名与默认值、文字框在安全区、字号不低于下限、94×58 mm 的 px 尺寸、三个二维码含 37×37 矩阵与 437 个深色模块；②用 `vm.Script` 只解析不执行地确认 `code.js` 语法成立，并静态断言 `createComponent`、`combineAsVariants`、`addComponentProperty(..., "TEXT", ...)`、`componentPropertyReferences.characters` 等调用存在；③写出 `docs/checks/ac2-figma.json`。

`smoke.mock.mjs` 在内存里模拟插件用到的那部分 Figma API 并执行真实 `code.js`，检查实际创建的 4 个变体、两次 `addComponentProperty` 循环（共 28 个 TEXT 属性）、每个文字层的属性引用键都属于所在组件集、选中方案 A 正面与关闭提示。它只能发现接线/逻辑错误，**不是 Figma 运行时**，也不产生截图或 `.fig`。

## 7. 已知限制与排错

- **未在 Figma 内运行**：以上为静态、纯模型与模拟检查；真实 Figma 版本的插件清单校验、字体可用性、面板呈现与导出仍待审核者在 Figma 里执行。若导入/运行出现问题，请以 Figma 的原始报错为准。
- **字体**：拉丁字体按 `Inter → Arial → Segoe UI → Helvetica → Roboto` 依次尝试；中文按 `Noto Sans SC → Source Han Sans → Microsoft YaHei → PingFang SC → SimHei → SimSun → Arial Unicode MS` 尝试。找不到可用拉丁或中文字体时插件会报错而不生成半成品；可安装/启用 Noto Sans SC 或 Microsoft YaHei 后重跑。
- **不是自动缩排引擎**：Figma 组件是固定文本框 + 最大行数 + 尾部省略（`maxLines` / `textTruncation="ENDING"`），每个变体的默认字号是按 p1 拟合的静态值；在实例里输入更长的文案需要手动调字号或换用背面，不能像 `textfit.py` 那样自动缩字号/压字距。正式印刷仍走 `python tools/build.py` 的 PDF，Figma 负责可编辑源与协作改字。
- **颜色**：插件使用 `PALETTE_HEX` 的屏幕近似色，仅供编辑预览；印刷的 DeviceCMYK 仍只由 `print/*.pdf` 承担。
- **SVG/Word 模板**：仍保留供其他工具编辑；v2 没有改动这些模板或 PDF 的字节。

## 8. 与印刷文件的一致性

插件的数据不是另画一份：`tools/build_figma_plugin.py` 对每个方案/面调用同一个 `plan.build_plan`，形状坐标、文字框、对齐、颜色、字段约束与二维码 payload 都来自 v1 渲染 PDF/SVG 的同一数据源；px 只是按 96 px/in 换算。若要以长文本或新人员重新生成印刷文件，请改 `data/people.json` 并重跑 `python tools/build.py`，不要只在 Figma 里调某一页。
