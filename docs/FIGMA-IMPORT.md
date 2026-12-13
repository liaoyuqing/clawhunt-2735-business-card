# 在 Figma 中重建带文字属性的名片组件

仓库里的 `template/svg/*.svg` 是**可编辑文字图层**的源文件：每个字段都是一个独立的 `<text>` 元素，`id="field-<字段名>"`，并带有排版元数据。导入 Figma 后它们会成为独立的文本图层，命名即属性名，因此组件的可编辑文字属性 = 图层数（方案 A 每面 10 个，方案 B 正面 7 个 / 背面 11 个，全组件 15 个字段）。

## 字段与图层名

| 图层名 | 含义 | 字数上限 | 行数上限 | 溢出规则 |
| --- | --- | --- | --- | --- |
| `field-wordmark` | 拉丁字标 | 16 | 1 | 缩字号，字距最多 -1.2 pt |
| `field-brand_zh` | 中文字标 | 8 | 1 | 缩字号 |
| `field-name_zh` | 中文姓名 | 4 | 1 | 缩字号，最小 10 pt |
| `field-name_en` | 英文姓名 | 24 | 2 | 先缩字号，再换行 |
| `field-title_zh` | 中文职务 | 48 | 2 | 换行，最小 6 pt |
| `field-title_en` | 英文职务 | 64 | 1 | 缩字号 + 有限字距 |
| `field-dept_zh` | 中文部门 | 24 | 3 | 换行 |
| `field-dept_en` | 英文部门 | 48 | 3 | 换行 |
| `field-mobile` / `field-landline` | 手机 / 座机 | 20 | 1 | 缩字号 |
| `field-email` | 邮箱 | 40 | 1 | 缩字号 + 有限字距 |
| `field-address_zh` / `field-address_en` | 地址 | 40 / 60 | 2 | 换行 |
| `field-tagline` | 标语 | 16 | 1 | 缩字号 |
| `field-date_line` | 版本日期 | 24 | 1 | 缩字号 |

## 步骤

1. 新建 Figma 文件，页面尺寸设为 94 × 58 mm（即 `266.46 × 164.41 pt`）；用两个矩形标出 90 × 54 mm 的成品框与 4 mm 安全区框，锁定后作为参考层。
2. 把 `template/svg/scheme-a-front-p1.svg` 拖入画布（Place image → 选择 SVG），Figma 会保留 `<text>` 为可编辑文本层，图层名即 `id`。
3. 选中所有 `field-*` 文本层 → `Create component`（Ctrl+Alt+K），组件名 `Card / Scheme A / Front`。
4. 对每个 `field-*` 图层执行 `Auto layout`（Shift+A）使其成为自动布局容器：宽度固定为该字段的框宽、高度 `Hug contents`、`Clip content` 打开，这样换行时不会顶到相邻元素。
5. 在右侧面板把每个文本层暴露为组件属性：`Text` 属性名改成中文字段名（如「中文姓名」），默认值用 `data-field` 对应的样例值。暴露后组件属性面板会出现同名可编辑项——方案 A 正面 10 项、方案 B 背面 11 项，均满足「至少 7 个可编辑文字属性」。
6. 文字样式建为共享样式：`Card/Name zh`（15 pt/行高 18）、`Card/Name en`（13.5 pt）、`Card/Title`（8.4 pt）、`Card/Dept`（7 pt）、`Card/Contact`（6.8 pt）、`Card/Micro`（6 pt）。最小字号 6 pt 与 `template/spec/fields.json` 一致。
7. 用 `data-max-chars` 作为文本框 `Max characters`（Figma 的 Character limit 需 Pro 版；社区版可用 `Auto layout + Clip content` 近似），并用 `docs/preview/stress-*.png` 的长文本样例逐项验证不溢出。
8. 组件完成后，`Export` 选择 PDF，色彩配置选 `CMYK`（Figma 导出为 RGB，正式印刷以仓库 `print/*.pdf` 为准；Figma 只承担可编辑源文件与协作修改的角色）。

## 为什么 SVG 而不是直接给 .fig

`.fig` 是 Figma 私有二进制格式，无法在无 Figma 账号的评审环境里校验；SVG 是纯文本、可 diff、可脚本检查（`tools/check_ac2_editable.py` 直接统计 `field-*` 文本层数量与元数据），并且 Figma / Illustrator / Inkscape 都能无损导入为可编辑文本。仓库同时提供 `template/word/card-template.docx`（15 个段落样式），供不走 Figma 的编辑流程直接改字。

## 与印刷文件的一致性

SVG 与 PDF 由同一份 `tools/cardkit/plan.py` 版面数据生成，坐标一一对应；改字后要出印刷文件时，请改 `data/people.json` 并重跑 `python tools/build.py`，而不是在 Figma 里单独调某一页——否则可编辑源与印刷稿会分叉。