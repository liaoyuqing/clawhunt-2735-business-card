# 交付自检记录（主会话复核）

环境：Windows，Python 3.11，PyMuPDF 1.26.5；全部命令在仓库根目录执行。

## 1. 构建

```
python tools/build.py
spec: fields.json properties 15
docx: card-template.docx editable property paragraphs: 30
build-manifest.json written
```

## 2. AC1 页面几何 / 色域

```
python tools/check_ac1_geometry.py
... stress-scheme-b.pdf  p2 media [94.0, 58.0] mm trim [90.0, 54.0] mm cmyk_fill=16 cmyk_stroke=1 rgb=0 grey=0 raster=0
pages checked: 12 problems: 0
RESULT: PASS
```

## 3. AC2 可编辑属性

```
python tools/check_ac2_editable.py
scheme-a: every editable SVG exposes at least 10 properties
scheme-b: every editable SVG exposes at least 7 properties
total editable properties in the component: 15
RESULT: PASS
```

## 4. AC3 安全区 / 最小字号

```
python tools/check_ac3_safe_area.py
safe area 6, 6 to 86, 50 mm; trim 2, 2 to 92, 56 mm; minimum type 6.00 pt
p1-scheme-a.pdf p1 text_runs=10 chars=123 smallest=6.20 pt outside_safe=0
p1-scheme-a.pdf p2 text_runs=10 chars=197 smallest=6.00 pt outside_safe=0
p1-scheme-b.pdf p1 text_runs= 7 chars= 61 smallest=6.20 pt outside_safe=0
p1-scheme-b.pdf p2 text_runs=11 chars=176 smallest=6.20 pt outside_safe=0
p2-scheme-a.pdf p1 text_runs=10 chars=124 smallest=6.20 pt outside_safe=0
p2-scheme-a.pdf p2 text_runs=10 chars=200 smallest=6.00 pt outside_safe=0
p2-scheme-b.pdf p1 text_runs= 7 chars= 52 smallest=6.20 pt outside_safe=0
p2-scheme-b.pdf p2 text_runs=11 chars=176 smallest=6.20 pt outside_safe=0
stress-scheme-a.pdf p1 text_runs=11 chars=190 smallest=6.20 pt outside_safe=0
stress-scheme-a.pdf p2 text_runs=10 chars=281 smallest=6.00 pt outside_safe=0
stress-scheme-b.pdf p1 text_runs= 7 chars=105 smallest=6.20 pt outside_safe=0
stress-scheme-b.pdf p2 text_runs=12 chars=273 smallest=6.20 pt outside_safe=0
pages checked: 12  stress pages: 4  problems: 0
RESULT: PASS
```

## 5. AC4 虚构数据

- 两位人员与压力样例的人名、公司、电话、邮箱、地址、二维码目标全部为虚构内容，域名只用 `example.com` / `example.invalid`。
- `data/people.json` 顶部含英文声明：全部信息为编排测试虚构，不指向任何真实个人或组织。
- 交付物不出现客户名称。

## 6. 人工目视复核

- `docs/preview/*.png` 由 `print/*.pdf` 逐页 220 dpi 渲染，12 张页面 + 4 张 SVG 预览。
- 方案 A 正/背面、方案 B 正/背面、以及长文本压力样例均已目视确认：无重叠、无截断、二维码完整可扫、出血内容延伸到页面边缘。

## 7. 证据文件

| 文件 | 内容 |
| --- | --- |
| `docs/checks/ac1-geometry.json` | 12 页的 MediaBox / TrimBox / 色域统计 |
| `docs/checks/ac2-editable.json` | 每个 SVG 的文本图层与字段清单 |
| `docs/checks/ac3-safe-area.json` | 每页文本包围盒、最小字号、越界计数 |
| `docs/evidence/pdf-properties.txt` / `.png` / `.json` | AC1 要求的文件属性截图与机器可读版本 |
| `evidence/build-manifest.json` | 构建产物清单 |
| `evidence/qr/*.png` | 二维码渲染核对图 |