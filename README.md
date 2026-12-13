# 会员空间平台 · 名片版式与可编辑印刷模板

两套名片版式（方案 A / 方案 B）、中英文双面印刷 PDF（含 2 mm 出血）、可编辑模板（SVG 文字图层 + Word 段落样式源文件）、长文本压力测试与印刷规格说明。全部内容为虚构占位数据。

## 环境

- Python 3.11+（只用标准库与 PyMuPDF，PyMuPDF 仅用于复核与预览渲染）
- 输出目录：`print/`（印刷 PDF）、`template/svg/`（可编辑 SVG）、`template/word/`（段落样式源文件）、`docs/checks/`（自检结果）、`docs/preview/`（预览 PNG）

## 一键复现

```bash
python tools/build.py                 # 生成 6 个印刷 PDF、15 个可编辑 SVG、Word 模板、build-manifest
python tools/check_ac1_geometry.py    # AC1：页面 94x58 mm、TrimBox 90x54 mm、DeviceCMYK、无 RGB/灰度/位图
python tools/check_ac2_editable.py    # AC2：组件可编辑文字属性 >= 7
python tools/check_ac3_safe_area.py   # AC3：12 页文本包围盒全部落在安全区内，字号 >= 6 pt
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
| `docs/PRINT-SPEC.md` | 印刷规格：色域、出血、安全区、最小字号、纸张克重、工艺建议 |
| `docs/FIGMA-IMPORT.md` | 在 Figma 中重建带文字属性组件的步骤与自动布局规则 |
| `docs/checks/*.json` | 三项自检的机器可读结果 |
| `docs/evidence/pdf-properties.*` | AC1 要求的文件属性证据（文本 + PNG） |

## 结构

```
tools/cardkit/     几何、色板、字体、文本排布、PDF 绘制、SVG 与 DOCX 导出
tools/check_ac*.py 三项验收自检
data/people.json   虚构人员与字段值（含「全部为虚构」声明）
```

排版逻辑集中在 `tools/cardkit/plan.py`（每套版式的文本框坐标）与 `tools/cardkit/textfit.py`（单行字段缩字号 + 有限字距压缩，多行字段缩字号 + 换行；任何字段都不得低于 6 pt，放不下就抛错而不是溢出）。

## 设计取舍

- 版面全部落在 `SAFE_RECT=(6,6,86,50)` mm 内，`plan.py` 在构建时断言，越界直接失败。
- 单行字段（姓名、职位、联系方式）优先缩字号，其次在 -1.2 pt 内压缩字距；仍放不下则报错，不做隐形溢出。
- 颜色只用 DeviceCMYK，正文墨色 `C85 M45 Y45 K45`（深青），强调色 `C10 M32 Y72 K08`（黄铜，烫印目标）。
- 二维码按矢量模块绘制，指向虚构地址，不引用任何真实页面。

## 许可与数据

全部人名、电话、邮箱、地址、公司名与二维码目标均为编排测试用的虚构内容（见 `data/people.json` 中的声明），可自由替换为真实信息后重新构建。