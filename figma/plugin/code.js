// Generated file: do not edit. Source: tools/figma_plugin/card-model.js + code.template.js + card data.
// Pure, framework-free model for the ClawHunt 2735 Figma component plugin.
// Browser/global build and CommonJS share one implementation: figma/plugin/code.js embeds this file,
// while tools/check_figma_plugin.mjs requires it directly in Node for unit/property tests.
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CardModel = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var PX_PER_MM = 96 / 25.4;
  var PX_PER_PT = 96 / 72;
  var FONT_PX_PER_PT = 4 / 3;

  function round3(v) { return Math.round(v * 1000) / 1000; }
  function px(v) { return round3(v * PX_PER_MM); }
  function topY(yBottom, pageH) { return round3((pageH - yBottom) * PX_PER_MM); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function lineRect(p1, p2, widthMm, pageH) {
    var dx = p2[0] - p1[0], dy = p2[1] - p1[1];
    var thick = px(widthMm);
    if (Math.abs(dx) >= Math.abs(dy)) {
      return { x: px(Math.min(p1[0], p2[0])), y: round3(topY(p1[1], pageH) - thick / 2),
               width: px(Math.abs(dx)), height: thick };
    }
    return { x: round3(px(p1[0]) - thick / 2), y: topY(Math.max(p1[1], p2[1]), pageH),
             width: thick, height: px(Math.abs(dy)) };
  }

  function shapeToPx(s, pageH, index) {
    if (s.op === "rect" || s.op === "roundrect") {
      var x0 = Math.min(s.box[0], s.box[2]), x1 = Math.max(s.box[0], s.box[2]);
      var y0 = Math.min(s.box[1], s.box[3]), y1 = Math.max(s.box[1], s.box[3]);
      return { kind: "rect", name: s.op + "-" + index, x: px(x0), y: topY(y1, pageH),
               width: px(x1 - x0), height: px(y1 - y0), fill: s.fill || null, stroke: s.stroke || null,
               strokeWidthPx: px(s.width || 0), radiusPx: px(s.radius || 0) };
    }
    if (s.op === "line") {
      var r = lineRect(s.p1, s.p2, s.width, pageH);
      r.kind = "line"; r.name = "rule-line-" + index; r.fill = s.stroke || "rule";
      return r;
    }
    if (s.op === "polyline") {
      var segs = [];
      for (var i = 0; i + 1 < s.points.length; i += 1) {
        var lr = lineRect(s.points[i], s.points[i + 1], s.width, pageH);
        lr.kind = "line"; lr.name = "logo-connector-" + index + "-" + i; lr.fill = s.stroke || s.color || "ink";
        segs.push(lr);
      }
      return { kind: "group", name: "logo-connector-" + index, shapes: segs };
    }
    if (s.op === "circle") {
      var radius = s.radius;
      return { kind: "ellipse", name: "logo-node-" + index, x: px(s.center[0] - radius),
               y: topY(s.center[1] + radius, pageH), width: px(2 * radius), height: px(2 * radius), fill: s.fill };
    }
    throw new Error("Unsupported shape op: " + s.op);
  }

  function textToPx(card, tx, index, propertyNames) {
    var spec = card.fields[tx.field];
    if (!spec) throw new Error("Unknown field: " + tx.field);
    var sizePt = typeof tx.defaultFontSizePt === "number" ? tx.defaultFontSizePt : spec.nominalPt;
    var trackingPt = typeof tx.defaultTrackingPt === "number" ? tx.defaultTrackingPt : (typeof tx.tracking === "number" ? tx.tracking : spec.tracking);
    var inset = tx.align === "right" ? card.rightAlignInsetMm : 0;
    var value = String(card.samples.p1[tx.field]);
    return {
      kind: "text", index: index, field: tx.field, layerName: "field-" + tx.field, propertyName: propertyNames[tx.field],
      characters: value, fontKey: spec.font, align: String(tx.align || "left").toUpperCase(),
      colorKey: tx.color || "ink", fillHex: card.palette[tx.color || "ink"],
      x: px(tx.box[0]), y: topY(tx.box[3], card.pageHMm),
      width: px(tx.box[2] - tx.box[0] - inset), height: px(tx.box[3] - tx.box[1]),
      fontSizePt: sizePt, trackingPt: trackingPt, lines: Array.isArray(tx.defaultLines) ? tx.defaultLines.length : 1,
      fontSizePx: round3(sizePt * FONT_PX_PER_PT), lineHeightPx: round3(sizePt * card.leading * FONT_PX_PER_PT),
      letterSpacingPx: round3(trackingPt * FONT_PX_PER_PT), maxChars: spec.maxChars, maxLines: spec.maxLines,
      minPt: spec.minPt, nominalPt: spec.nominalPt, boxMm: tx.box.slice()
    };
  }

  function qrToPx(qr, pageH) {
    if (!qr) return null;
    return { name: "qr-vector", payload: qr.payload, x: px(qr.x), y: topY(qr.y + qr.size, pageH),
             width: px(qr.size), height: px(qr.size), moduleSizePx: round3(qr.size * PX_PER_MM / qr.n),
             n: qr.n, rows: qr.rows, darkRuns: qr.darkRuns, darkModules: qr.darkModules };
  }

  function buildPlan(card) {
    var sets = card.schemes.map(function (scheme) {
      var layouts = card.layouts.filter(function (l) { return l.scheme === scheme.id; });
      var fields = [];
      layouts.forEach(function (layout) {
        layout.texts.forEach(function (tx) { if (fields.indexOf(tx.field) < 0) fields.push(tx.field); });
      });
      var properties = fields.map(function (field) {
        var spec = card.fields[field];
        var defaultValue = String(card.samples.p1[field]);
        if (!spec) throw new Error("Missing field spec: " + field);
        if (!defaultValue.trim()) throw new Error("Empty default for " + field);
        if (defaultValue.length > spec.maxChars) throw new Error("Default too long for " + field);
        return { field: field, name: field + "｜" + card.fieldLabelsZh[field], type: "TEXT", defaultValue: defaultValue };
      });
      var propertyNames = {};
      properties.forEach(function (p) { propertyNames[p.field] = p.name; });
      var variants = layouts.map(function (layout) {
        var texts = layout.texts.map(function (tx, i) { return textToPx(card, tx, i, propertyNames); });
        texts.forEach(function (t) { if (!t.propertyName) throw new Error("Unbound field in plan: " + t.field); });
        return { id: layout.id, scheme: scheme.id, side: layout.side, sideLabel: layout.sideLabel, name: "Side=" + layout.sideLabel,
                 width: px(card.pageWMm), height: px(card.pageHMm),
                 shapes: layout.shapes.map(function (s, i) { return shapeToPx(s, card.pageHMm, i); }),
                 qr: qrToPx(layout.qr, card.pageHMm), texts: texts,
                 bindings: texts.map(function (t) { return { field: t.field, propertyName: t.propertyName, layerName: t.layerName }; }) };
      });
      return { id: scheme.id, name: scheme.name, setName: scheme.setName, description: scheme.description,
               fields: fields, properties: properties, textPropertyCount: properties.length, variants: variants };
    });
    return { specSchema: card.schema, order: card.order, pluginVersion: card.pluginVersion,
             pxPerMm: PX_PER_MM, pxPerPt: PX_PER_PT, pageWMm: card.pageWMm, pageHMm: card.pageHMm,
             pageWidthPx: px(card.pageWMm), pageHeightPx: px(card.pageHMm), sets: sets };
  }

  function check(name, pass, detail) { return { name: name, pass: !!pass, detail: detail }; }

  function validatePlan(card, plan) {
    var checks = [];
    var safeX0 = card.bleedMm + card.safeMm, safeX1 = card.pageWMm - card.bleedMm - card.safeMm;
    var safeY0 = card.bleedMm + card.safeMm, safeY1 = card.pageHMm - card.bleedMm - card.safeMm;
    var U = PX_PER_MM;
    checks.push(check("two_scheme_component_sets", plan.sets.length === 2, plan.sets.map(function (s) { return s.id; }).join(",")));
    plan.sets.forEach(function (set) {
      var expected = card.expected && card.expected[set.id];
      checks.push(check(set.id + "_text_properties_at_least_7", set.textPropertyCount >= 7, set.textPropertyCount));
      if (expected) checks.push(check(set.id + "_text_properties_expected_count", set.textPropertyCount === expected.textProperties, set.textPropertyCount + " == " + expected.textProperties));
      var names = set.properties.map(function (p) { return p.name; });
      checks.push(check(set.id + "_property_names_unique", new Set(names).size === names.length, names.length));
      checks.push(check(set.id + "_all_properties_are_text", set.properties.every(function (p) { return p.type === "TEXT"; }), set.properties.length));
      checks.push(check(set.id + "_defaults_match_p1", set.properties.every(function (p) { return p.defaultValue === String(card.samples.p1[p.field]); }), set.textPropertyCount));
      checks.push(check(set.id + "_two_sides_both_at_least_7", set.variants.length === 2 && set.variants.every(function (v) { return v.texts.length >= 7; }), set.variants.map(function (v) { return v.sideLabel + ":" + v.texts.length; }).join(" ")));
      set.variants.forEach(function (v) {
        var prefix = set.id + "/" + v.sideLabel + "_";
        checks.push(check(prefix + "dimensions_94x58mm", Math.abs(v.width - 94 * U) < 0.01 && Math.abs(v.height - 58 * U) < 0.01, v.width + "x" + v.height + " px"));
        if (expected) checks.push(check(prefix + "bound_text_count", v.texts.length === expected.variants[v.id], v.texts.length + " == " + expected.variants[v.id]));
        checks.push(check(prefix + "every_text_has_property", v.texts.every(function (t) { return !!t.propertyName && typeof t.characters === "string" && t.characters.length > 0; }), v.texts.length));
        var boundNames = v.texts.map(function (t) { return t.propertyName; });
        checks.push(check(prefix + "one_text_node_per_property", new Set(boundNames).size === boundNames.length, boundNames.length));
        checks.push(check(prefix + "properties_known_to_set", v.texts.every(function (t) { return set.properties.some(function (p) { return p.name === t.propertyName; }); }), v.texts.length));
        checks.push(check(prefix + "text_boxes_inside_safe_area", v.texts.every(function (t) {
          return t.x >= safeX0 * U - 0.01 && t.y >= (card.pageHMm - safeY1) * U - 0.01 &&
                 t.x + t.width <= safeX1 * U + 0.01 && t.y + t.height <= (card.pageHMm - safeY0) * U + 0.01;
        }), v.texts.length));
        checks.push(check(prefix + "font_sizes_legal", v.texts.every(function (t) { return t.fontSizePt >= t.minPt - 1e-6 && t.fontSizePt <= t.nominalPt + 1e-6; }), v.texts.map(function (t) { return t.fontSizePt; }).join("/")));
        checks.push(check(prefix + "line_counts_legal", v.texts.every(function (t) { return t.lines >= 1 && t.lines <= t.maxLines; }), v.texts.map(function (t) { return t.lines; }).join("/")));
      });
    });
    var passed = checks.filter(function (c) { return c.pass; }).length;
    return { schema: "clawhunt-2735-figma-model-check/1", passed: passed, total: checks.length, ok: passed === checks.length, checks: checks };
  }

  return { PX_PER_MM: PX_PER_MM, PX_PER_PT: PX_PER_PT, px: px, topY: topY, lineRect: lineRect,
           shapeToPx: shapeToPx, textToPx: textToPx, buildPlan: buildPlan, validatePlan: validatePlan };
});

"use strict";

// ClawHunt 2735 · Figma local development plugin (manifest.json + code.js).
// Generated by tools/build_figma_plugin.py from tools/figma_plugin/code.template.js,
// tools/figma_plugin/card-model.js and the same cardkit plan used by the print PDFs.
// The plugin is self-contained: the pure model and the card data are embedded below.
const CARD = {"schema": "clawhunt-2735-figma-component-spec/1", "order": 2735, "identity": "ClawForge", "pluginName": "ClawHunt 2735 · 名片组件生成器", "pluginVersion": "2.0.0", "pluginTag": "clawhunt2735", "pageName": "2735 · 名片组件", "pageWMm": 94.0, "pageHMm": 58.0, "trimMm": [90.0, 54.0], "bleedMm": 2.0, "safeMm": 4.0, "leading": 1.28, "rightAlignInsetMm": 0.45, "fontCandidates": {"latin": [{"family": "Inter", "styles": ["Medium", "Regular"]}, {"family": "Arial", "styles": ["Regular"]}, {"family": "Segoe UI", "styles": ["Regular"]}, {"family": "Helvetica", "styles": ["Regular"]}, {"family": "Roboto", "styles": ["Regular"]}], "han": [{"family": "Noto Sans SC", "styles": ["Regular", "Medium"]}, {"family": "Source Han Sans SC", "styles": ["Regular", "Normal"]}, {"family": "Source Han Sans CN", "styles": ["Regular", "Normal"]}, {"family": "Microsoft YaHei", "styles": ["Regular"]}, {"family": "Microsoft YaHei UI", "styles": ["Regular"]}, {"family": "PingFang SC", "styles": ["Regular"]}, {"family": "SimHei", "styles": ["Regular"]}, {"family": "SimSun", "styles": ["Regular"]}, {"family": "Arial Unicode MS", "styles": ["Regular"]}]}, "palette": {"ink": "#16332F", "ink_soft": "#5E7671", "brass": "#B08A3E", "rule": "#BFB4A6", "paper": "#FFFFFF"}, "fields": {"wordmark": {"label": "Latin lockup", "labelZh": "拉丁字标", "maxChars": 16, "nominalPt": 6.4, "minPt": 6.4, "maxLines": 1, "font": "latin", "tracking": 1.9, "fit": "shrink-then-track"}, "brand_zh": {"label": "Chinese lockup", "labelZh": "中文品牌字标", "maxChars": 8, "nominalPt": 6.4, "minPt": 6.0, "maxLines": 1, "font": "han", "tracking": 0.0, "fit": "shrink"}, "name_zh": {"label": "Name (Chinese)", "labelZh": "中文姓名", "maxChars": 4, "nominalPt": 15.0, "minPt": 10.0, "maxLines": 1, "font": "han", "tracking": 0.4, "fit": "shrink"}, "name_en": {"label": "Name (English)", "labelZh": "英文姓名", "maxChars": 24, "nominalPt": 13.5, "minPt": 10.8, "maxLines": 2, "font": "latin", "tracking": 0.2, "fit": "shrink-then-wrap"}, "title_zh": {"label": "Title (Chinese)", "labelZh": "中文职务", "maxChars": 48, "nominalPt": 8.4, "minPt": 6.0, "maxLines": 2, "font": "han", "tracking": 0.2, "fit": "shrink"}, "date_line": {"label": "Issue date", "labelZh": "日期标记", "maxChars": 24, "nominalPt": 6.0, "minPt": 6.0, "maxLines": 1, "font": "latin", "tracking": 0.1, "fit": "shrink"}, "title_en": {"label": "Title (English)", "labelZh": "英文职务", "maxChars": 64, "nominalPt": 8.0, "minPt": 6.0, "maxLines": 1, "font": "latin", "tracking": 0.1, "fit": "shrink-then-wrap"}, "dept_zh": {"label": "Department (Chinese)", "labelZh": "中文部门", "maxChars": 24, "nominalPt": 7.0, "minPt": 6.0, "maxLines": 3, "font": "han", "tracking": 0.2, "fit": "shrink"}, "dept_en": {"label": "Department (English)", "labelZh": "英文部门", "maxChars": 48, "nominalPt": 7.0, "minPt": 6.0, "maxLines": 3, "font": "latin", "tracking": 0.1, "fit": "shrink-then-wrap"}, "mobile": {"label": "Mobile", "labelZh": "手机", "maxChars": 20, "nominalPt": 6.8, "minPt": 6.0, "maxLines": 1, "font": "latin", "tracking": 0.1, "fit": "shrink"}, "landline": {"label": "Landline", "labelZh": "座机", "maxChars": 20, "nominalPt": 6.8, "minPt": 6.0, "maxLines": 1, "font": "latin", "tracking": 0.1, "fit": "shrink"}, "email": {"label": "Email", "labelZh": "电子邮箱", "maxChars": 40, "nominalPt": 6.8, "minPt": 6.0, "maxLines": 1, "font": "latin", "tracking": 0.0, "fit": "shrink-then-track"}, "address_zh": {"label": "Address (Chinese)", "labelZh": "中文地址", "maxChars": 40, "nominalPt": 6.8, "minPt": 6.0, "maxLines": 2, "font": "han", "tracking": 0.0, "fit": "shrink"}, "address_en": {"label": "Address (English)", "labelZh": "英文地址", "maxChars": 80, "nominalPt": 6.6, "minPt": 6.0, "maxLines": 2, "font": "latin", "tracking": 0.0, "fit": "shrink-then-wrap"}, "tagline": {"label": "Tagline", "labelZh": "品牌标语", "maxChars": 30, "nominalPt": 6.2, "minPt": 6.0, "maxLines": 1, "font": "han", "tracking": 0.6, "fit": "shrink"}}, "fieldLabelsZh": {"wordmark": "拉丁字标", "brand_zh": "中文品牌字标", "name_zh": "中文姓名", "name_en": "英文姓名", "title_zh": "中文职务", "title_en": "英文职务", "dept_zh": "中文部门", "dept_en": "英文部门", "mobile": "手机", "landline": "座机", "email": "电子邮箱", "address_zh": "中文地址", "address_en": "英文地址", "tagline": "品牌标语", "date_line": "日期标记"}, "samples": {"p1": {"wordmark": "MEMBER SPACE", "brand_zh": "会员空间", "name_zh": "林知远", "name_en": "Zhiyuan L. Marlowe", "title_zh": "产业资源对接 平台运营总监", "title_en": "Director, Platform Operations", "dept_zh": "会员拓展部", "dept_en": "Membership Development", "mobile": "+86 138 0000 0000", "landline": "+86 21 0000 0000", "email": "ziyuan.lin@example.com", "address_zh": "上海市浦东新区示例路 100 号 A 座 18 层", "address_en": "Tower A, 18F, 100 Example Road, Pudong, Shanghai", "tagline": "连接产业资源", "date_line": "2031.04", "name_en_wd": "Zhiyuan L. Marlowe", "card_url": "https://card.example.com/p1"}, "p2": {"wordmark": "MEMBER SPACE", "brand_zh": "会员空间", "name_zh": "欧阳若溪", "name_en": "Ruoxi Ouyang", "title_zh": "招商运营 高级经理", "title_en": "Senior Manager, Investment Promotion", "dept_zh": "招商业务部", "dept_en": "Investment Promotion", "mobile": "+86 139 0000 0000", "landline": "+86 21 0000 0001", "email": "ruoxi.ouyang@example.invalid", "address_zh": "上海市徐汇区样例大道 8 号 B 座 26 层", "address_en": "Tower B, 26F, 8 Sample Avenue, Xuhui, Shanghai", "tagline": "连接产业资源", "date_line": "2031.04", "name_en_wd": "Ruoxi Ouyang", "card_url": "https://card.example.com/p2"}, "stress": {"wordmark": "MEMBER SPACE LTD", "brand_zh": "会员空间品牌中", "name_zh": "欧阳若溪", "name_en": "Wingspan Industrial Co.", "title_zh": "产业资源对接与平台运营总监（战略合作与跨境招商方向）", "title_en": "Director Of Platform Operations And Strategy", "dept_zh": "会员拓展部（跨境招商与产业协同方向）", "dept_en": "Membership Development And Partnerships", "mobile": "+86 138 0000 0000 09", "landline": "+86 21 0000 0000 09", "email": "ruoxi.ouyang.partnerships@example.com", "address_zh": "上海市浦东新区示例路 100 号 A 座 18 层 1801 室", "address_en": "Tower A, 18F, Room 1801, 100 Example Road, Pudong, Shanghai", "tagline": "连接产业资源与商业机会", "date_line": "2031.04 Rev A", "name_en_wd": "Wingspan Industrial Co.", "card_url": "https://card.example.com/stress"}}, "schemes": [{"id": "scheme-a", "name": "Scheme A", "setName": "名片 / 方案 A", "description": "方案 A：正面中文信息，背面英文信息；页边出血色条。", "catalogDescription": "Front: Chinese contact block. Back: English contact block. Accent bar bleeds on the outer edge."}, {"id": "scheme-b", "name": "Scheme B", "setName": "名片 / 方案 B", "description": "方案 B：正面居中大字号组合；背面中英文双栏信息。", "catalogDescription": "Front: large horizontal lockup. Back: Chinese and English information in two columns."}], "layouts": [{"id": "scheme-a-front", "scheme": "scheme-a", "side": "front", "sideLabel": "Front", "shapes": [{"op": "rect", "box": [0.0, 0.0, 1.8, 58.0], "fill": "ink", "stroke": null, "width": 0.0, "radius": 0.0}, {"op": "roundrect", "box": [7.0, 40.8, 10.6, 44.4], "fill": null, "stroke": "brass", "width": 0.9, "radius": 0.9}, {"op": "polyline", "points": [[7.936, 43.391999999999996], [7.936, 41.879999999999995], [9.664, 41.879999999999995]], "stroke": "ink", "width": 0.55}, {"op": "circle", "center": [7.936, 43.391999999999996], "radius": 0.27, "fill": "brass"}, {"op": "circle", "center": [9.664, 41.879999999999995], "radius": 0.27, "fill": "ink"}, {"op": "circle", "center": [9.664, 43.391999999999996], "radius": 0.198, "fill": "ink_soft"}, {"op": "line", "p1": [6.8, 39.8], "p2": [85.2, 39.8], "stroke": "rule", "width": 0.35}], "texts": [{"field": "wordmark", "box": [11.8, 40.6, 44.0, 44.6], "align": "left", "color": "ink", "tracking": 1.9, "defaultFontSizePt": 6.4, "defaultTrackingPt": 0.0, "defaultLines": ["MEMBER SPACE"]}, {"field": "brand_zh", "box": [50.0, 40.6, 85.2, 44.6], "align": "right", "color": "ink", "tracking": 0.0, "defaultFontSizePt": 6.4, "defaultTrackingPt": 0.0, "defaultLines": ["会员空间"]}, {"field": "name_zh", "box": [6.8, 33.0, 56.0, 38.6], "align": "left", "color": "ink", "tracking": 0.4, "defaultFontSizePt": 15.0, "defaultTrackingPt": 0.0, "defaultLines": ["林知远"]}, {"field": "title_zh", "box": [6.8, 26.0, 60.0, 32.0], "align": "left", "color": "ink", "tracking": 0.2, "defaultFontSizePt": 8.4, "defaultTrackingPt": 0.2, "defaultLines": ["产业资源对接 平台运营总监"]}, {"field": "dept_zh", "box": [6.8, 23.0, 56.0, 26.2], "align": "left", "color": "ink_soft", "tracking": 0.2, "defaultFontSizePt": 7.0, "defaultTrackingPt": 0.2, "defaultLines": ["会员拓展部"]}, {"field": "mobile", "box": [6.8, 19.4, 56.0, 21.8], "align": "left", "color": "ink_soft", "tracking": 0.1, "defaultFontSizePt": 6.8, "defaultTrackingPt": 0.0, "defaultLines": ["+86 138 0000 0000"]}, {"field": "landline", "box": [6.8, 16.2, 56.0, 18.6], "align": "left", "color": "ink_soft", "tracking": 0.1, "defaultFontSizePt": 6.8, "defaultTrackingPt": 0.0, "defaultLines": ["+86 21 0000 0000"]}, {"field": "email", "box": [6.8, 13.0, 56.0, 15.4], "align": "left", "color": "ink_soft", "tracking": 0.0, "defaultFontSizePt": 6.8, "defaultTrackingPt": 0.0, "defaultLines": ["ziyuan.lin@example.com"]}, {"field": "address_zh", "box": [6.8, 6.3, 58.0, 12.0], "align": "left", "color": "ink_soft", "tracking": 0.0, "defaultFontSizePt": 6.8, "defaultTrackingPt": 0.0, "defaultLines": ["上海市浦东新区示例路 100 号 A 座 18 层"]}, {"field": "tagline", "box": [58.0, 36.4, 85.2, 39.0], "align": "right", "color": "ink_soft", "tracking": 0.6, "defaultFontSizePt": 6.2, "defaultTrackingPt": 0.0, "defaultLines": ["连接产业资源"]}], "qr": {"x": 70.0, "y": 20.0, "size": 12.0, "payload": "https://card.example.com/p1", "n": 37, "rows": [[], [], [], [], [[4, 11], [13, 14], [15, 20], [22, 23], [26, 33]], [[4, 5], [10, 11], [12, 13], [15, 17], [19, 20], [21, 22], [24, 25], [26, 27], [32, 33]], [[4, 5], [6, 9], [10, 11], [12, 13], [14, 15], [18, 19], [20, 21], [23, 24], [26, 27], [28, 31], [32, 33]], [[4, 5], [6, 9], [10, 11], [12, 17], [18, 20], [21, 22], [24, 25], [26, 27], [28, 31], [32, 33]], [[4, 5], [6, 9], [10, 11], [13, 14], [16, 20], [21, 25], [26, 27], [28, 31], [32, 33]], [[4, 5], [10, 11], [14, 15], [16, 19], [20, 21], [26, 27], [32, 33]], [[4, 11], [12, 13], [14, 15], [16, 17], [18, 19], [20, 21], [22, 23], [24, 25], [26, 33]], [[12, 13], [17, 18], [23, 25]], [[4, 5], [10, 11], [12, 13], [14, 17], [18, 20], [21, 24], [25, 27], [29, 32]], [[5, 7], [8, 10], [11, 13], [14, 15], [16, 17], [18, 19], [21, 25], [28, 29], [30, 32]], [[4, 8], [10, 11], [12, 13], [14, 17], [21, 22], [24, 25], [26, 27], [28, 29]], [[4, 7], [8, 10], [14, 15], [16, 17], [18, 21], [24, 25], [26, 30]], [[5, 8], [10, 11], [16, 19], [23, 25], [26, 28], [32, 33]], [[4, 6], [8, 10], [11, 13], [17, 19], [23, 25], [26, 29], [31, 33]], [[4, 5], [7, 13], [14, 15], [16, 21], [22, 23], [29, 31]], [[4, 5], [8, 10], [12, 15], [16, 19], [20, 21], [22, 23], [25, 27], [28, 29], [30, 31], [32, 33]], [[7, 11], [13, 17], [18, 20], [21, 24], [27, 28], [29, 31]], [[4, 5], [7, 9], [13, 14], [15, 17], [20, 21], [23, 29], [30, 33]], [[4, 8], [9, 13], [17, 19], [20, 26], [28, 30], [32, 33]], [[4, 5], [6, 7], [8, 9], [13, 14], [15, 17], [18, 21], [28, 29]], [[4, 5], [6, 7], [8, 9], [10, 13], [16, 17], [20, 21], [22, 23], [24, 29], [30, 33]], [[12, 14], [16, 18], [20, 25], [28, 30]], [[4, 11], [17, 22], [23, 25], [26, 27], [28, 31]], [[4, 5], [10, 11], [13, 15], [16, 18], [21, 25], [28, 29], [31, 33]], [[4, 5], [6, 9], [10, 11], [13, 14], [17, 18], [19, 22], [23, 30], [31, 32]], [[4, 5], [6, 9], [10, 11], [13, 14], [15, 18], [20, 21], [22, 24], [25, 26], [29, 32]], [[4, 5], [6, 9], [10, 11], [13, 14], [17, 19], [22, 32]], [[4, 5], [10, 11], [14, 18], [19, 20], [26, 28], [29, 31], [32, 33]], [[4, 11], [12, 15], [16, 17], [20, 21], [22, 24], [28, 29], [30, 31]], [], [], [], []], "darkRuns": 212, "darkModules": 437}}, {"id": "scheme-a-back", "scheme": "scheme-a", "side": "back", "sideLabel": "Back", "shapes": [{"op": "rect", "box": [92.2, 0.0, 94.0, 58.0], "fill": "ink", "stroke": null, "width": 0.0, "radius": 0.0}, {"op": "roundrect", "box": [7.0, 40.8, 10.6, 44.4], "fill": null, "stroke": "brass", "width": 0.9, "radius": 0.9}, {"op": "polyline", "points": [[7.936, 43.391999999999996], [7.936, 41.879999999999995], [9.664, 41.879999999999995]], "stroke": "ink", "width": 0.55}, {"op": "circle", "center": [7.936, 43.391999999999996], "radius": 0.27, "fill": "brass"}, {"op": "circle", "center": [9.664, 41.879999999999995], "radius": 0.27, "fill": "ink"}, {"op": "circle", "center": [9.664, 43.391999999999996], "radius": 0.198, "fill": "ink_soft"}, {"op": "line", "p1": [6.8, 39.8], "p2": [85.2, 39.8], "stroke": "rule", "width": 0.35}], "texts": [{"field": "wordmark", "box": [11.8, 40.6, 44.0, 44.6], "align": "left", "color": "ink", "tracking": 1.9, "defaultFontSizePt": 6.4, "defaultTrackingPt": 0.0, "defaultLines": ["MEMBER SPACE"]}, {"field": "tagline", "box": [52.0, 40.9, 85.2, 44.5], "align": "right", "color": "ink_soft", "tracking": 0.6, "defaultFontSizePt": 6.2, "defaultTrackingPt": 0.0, "defaultLines": ["连接产业资源"]}, {"field": "name_en", "box": [6.8, 33.0, 62.0, 39.0], "align": "left", "color": "ink", "tracking": 0.2, "defaultFontSizePt": 13.1, "defaultTrackingPt": 0.2, "defaultLines": ["Zhiyuan L. Marlowe"]}, {"field": "title_en", "box": [6.8, 28.2, 62.0, 32.4], "align": "left", "color": "ink", "tracking": 0.1, "defaultFontSizePt": 8.0, "defaultTrackingPt": 0.0, "defaultLines": ["Director, Platform Operations"]}, {"field": "dept_en", "box": [6.8, 23.0, 62.0, 27.6], "align": "left", "color": "ink_soft", "tracking": 0.1, "defaultFontSizePt": 7.0, "defaultTrackingPt": 0.1, "defaultLines": ["Membership Development"]}, {"field": "mobile", "box": [6.8, 18.8, 62.0, 21.2], "align": "left", "color": "ink_soft", "tracking": 0.1, "defaultFontSizePt": 6.8, "defaultTrackingPt": 0.0, "defaultLines": ["+86 138 0000 0000"]}, {"field": "landline", "box": [6.8, 15.6, 62.0, 18.0], "align": "left", "color": "ink_soft", "tracking": 0.1, "defaultFontSizePt": 6.8, "defaultTrackingPt": 0.0, "defaultLines": ["+86 21 0000 0000"]}, {"field": "email", "box": [6.8, 12.4, 64.0, 14.8], "align": "left", "color": "ink_soft", "tracking": 0.0, "defaultFontSizePt": 6.8, "defaultTrackingPt": 0.0, "defaultLines": ["ziyuan.lin@example.com"]}, {"field": "address_en", "box": [6.8, 6.3, 85.2, 11.8], "align": "left", "color": "ink_soft", "tracking": 0.0, "defaultFontSizePt": 6.6, "defaultTrackingPt": 0.0, "defaultLines": ["Tower A, 18F, 100 Example Road, Pudong, Shanghai"]}, {"field": "date_line", "box": [66.0, 12.4, 85.2, 14.8], "align": "left", "color": "ink_soft", "tracking": 0.1, "defaultFontSizePt": 6.0, "defaultTrackingPt": 0.0, "defaultLines": ["2031.04"]}], "qr": {"x": 70.0, "y": 20.0, "size": 12.0, "payload": "https://card.example.com/p1", "n": 37, "rows": [[], [], [], [], [[4, 11], [13, 14], [15, 20], [22, 23], [26, 33]], [[4, 5], [10, 11], [12, 13], [15, 17], [19, 20], [21, 22], [24, 25], [26, 27], [32, 33]], [[4, 5], [6, 9], [10, 11], [12, 13], [14, 15], [18, 19], [20, 21], [23, 24], [26, 27], [28, 31], [32, 33]], [[4, 5], [6, 9], [10, 11], [12, 17], [18, 20], [21, 22], [24, 25], [26, 27], [28, 31], [32, 33]], [[4, 5], [6, 9], [10, 11], [13, 14], [16, 20], [21, 25], [26, 27], [28, 31], [32, 33]], [[4, 5], [10, 11], [14, 15], [16, 19], [20, 21], [26, 27], [32, 33]], [[4, 11], [12, 13], [14, 15], [16, 17], [18, 19], [20, 21], [22, 23], [24, 25], [26, 33]], [[12, 13], [17, 18], [23, 25]], [[4, 5], [10, 11], [12, 13], [14, 17], [18, 20], [21, 24], [25, 27], [29, 32]], [[5, 7], [8, 10], [11, 13], [14, 15], [16, 17], [18, 19], [21, 25], [28, 29], [30, 32]], [[4, 8], [10, 11], [12, 13], [14, 17], [21, 22], [24, 25], [26, 27], [28, 29]], [[4, 7], [8, 10], [14, 15], [16, 17], [18, 21], [24, 25], [26, 30]], [[5, 8], [10, 11], [16, 19], [23, 25], [26, 28], [32, 33]], [[4, 6], [8, 10], [11, 13], [17, 19], [23, 25], [26, 29], [31, 33]], [[4, 5], [7, 13], [14, 15], [16, 21], [22, 23], [29, 31]], [[4, 5], [8, 10], [12, 15], [16, 19], [20, 21], [22, 23], [25, 27], [28, 29], [30, 31], [32, 33]], [[7, 11], [13, 17], [18, 20], [21, 24], [27, 28], [29, 31]], [[4, 5], [7, 9], [13, 14], [15, 17], [20, 21], [23, 29], [30, 33]], [[4, 8], [9, 13], [17, 19], [20, 26], [28, 30], [32, 33]], [[4, 5], [6, 7], [8, 9], [13, 14], [15, 17], [18, 21], [28, 29]], [[4, 5], [6, 7], [8, 9], [10, 13], [16, 17], [20, 21], [22, 23], [24, 29], [30, 33]], [[12, 14], [16, 18], [20, 25], [28, 30]], [[4, 11], [17, 22], [23, 25], [26, 27], [28, 31]], [[4, 5], [10, 11], [13, 15], [16, 18], [21, 25], [28, 29], [31, 33]], [[4, 5], [6, 9], [10, 11], [13, 14], [17, 18], [19, 22], [23, 30], [31, 32]], [[4, 5], [6, 9], [10, 11], [13, 14], [15, 18], [20, 21], [22, 24], [25, 26], [29, 32]], [[4, 5], [6, 9], [10, 11], [13, 14], [17, 19], [22, 32]], [[4, 5], [10, 11], [14, 18], [19, 20], [26, 28], [29, 31], [32, 33]], [[4, 11], [12, 15], [16, 17], [20, 21], [22, 24], [28, 29], [30, 31]], [], [], [], []], "darkRuns": 212, "darkModules": 437}}, {"id": "scheme-b-front", "scheme": "scheme-b", "side": "front", "sideLabel": "Front", "shapes": [{"op": "rect", "box": [6.0, 6.0, 88.0, 52.0], "fill": null, "stroke": "rule", "width": 0.35, "radius": 0.0}, {"op": "roundrect", "box": [37.6, 38.2, 48.400000000000006, 49.0], "fill": null, "stroke": "brass", "width": 0.9, "radius": 0.9}, {"op": "polyline", "points": [[40.408, 45.976], [40.408, 41.440000000000005], [45.592, 41.440000000000005]], "stroke": "ink", "width": 0.55}, {"op": "circle", "center": [40.408, 45.976], "radius": 0.81, "fill": "brass"}, {"op": "circle", "center": [45.592, 41.440000000000005], "radius": 0.81, "fill": "ink"}, {"op": "circle", "center": [45.592, 45.976], "radius": 0.5940000000000001, "fill": "ink_soft"}], "texts": [{"field": "wordmark", "box": [18.0, 34.2, 68.0, 37.6], "align": "center", "color": "ink", "tracking": 1.9, "defaultFontSizePt": 6.4, "defaultTrackingPt": 0.0, "defaultLines": ["MEMBER SPACE"]}, {"field": "brand_zh", "box": [22.0, 31.0, 64.0, 34.2], "align": "center", "color": "ink_soft", "tracking": 0.0, "defaultFontSizePt": 6.4, "defaultTrackingPt": 0.0, "defaultLines": ["会员空间"]}, {"field": "tagline", "box": [18.0, 27.8, 68.0, 30.6], "align": "center", "color": "ink_soft", "tracking": 0.6, "defaultFontSizePt": 6.2, "defaultTrackingPt": 0.0, "defaultLines": ["连接产业资源"]}, {"field": "name_zh", "box": [6.8, 20.4, 85.2, 25.6], "align": "center", "color": "ink", "tracking": 0.4, "defaultFontSizePt": 15.0, "defaultTrackingPt": 0.0, "defaultLines": ["林知远"]}, {"field": "name_en", "box": [6.8, 14.4, 85.2, 19.8], "align": "center", "color": "ink_soft", "tracking": 0.2, "defaultFontSizePt": 11.9, "defaultTrackingPt": 0.2, "defaultLines": ["Zhiyuan L. Marlowe"]}, {"field": "title_zh", "box": [6.8, 10.4, 85.2, 14.2], "align": "center", "color": "ink", "tracking": 0.2, "defaultFontSizePt": 8.4, "defaultTrackingPt": 0.2, "defaultLines": ["产业资源对接 平台运营总监"]}, {"field": "dept_zh", "box": [6.8, 6.3, 85.2, 10.0], "align": "center", "color": "ink_soft", "tracking": 0.2, "defaultFontSizePt": 7.0, "defaultTrackingPt": 0.2, "defaultLines": ["会员拓展部"]}], "qr": null}, {"id": "scheme-b-back", "scheme": "scheme-b", "side": "back", "sideLabel": "Back", "shapes": [{"op": "rect", "box": [57.8, 8.6, 58.1, 41.0], "fill": "rule", "stroke": null, "width": 0.0, "radius": 0.0}, {"op": "roundrect", "box": [7.0, 41.4, 10.0, 44.4], "fill": null, "stroke": "brass", "width": 0.9, "radius": 0.9}, {"op": "polyline", "points": [[7.78, 43.56], [7.78, 42.3], [9.219999999999999, 42.3]], "stroke": "ink", "width": 0.55}, {"op": "circle", "center": [7.78, 43.56], "radius": 0.22499999999999998, "fill": "brass"}, {"op": "circle", "center": [9.219999999999999, 42.3], "radius": 0.22499999999999998, "fill": "ink"}, {"op": "circle", "center": [9.219999999999999, 43.56], "radius": 0.165, "fill": "ink_soft"}], "texts": [{"field": "name_zh", "box": [6.8, 36.6, 56.0, 41.2], "align": "left", "color": "ink", "tracking": 0.4, "defaultFontSizePt": 15.0, "defaultTrackingPt": 0.0, "defaultLines": ["林知远"]}, {"field": "name_en", "box": [6.8, 31.4, 56.0, 36.4], "align": "left", "color": "ink_soft", "tracking": 0.2, "defaultFontSizePt": 10.9, "defaultTrackingPt": 0.2, "defaultLines": ["Zhiyuan L. Marlowe"]}, {"field": "title_zh", "box": [6.8, 25.6, 56.0, 31.2], "align": "left", "color": "ink", "tracking": 0.2, "defaultFontSizePt": 8.4, "defaultTrackingPt": 0.2, "defaultLines": ["产业资源对接 平台运营总监"]}, {"field": "title_en", "box": [6.8, 21.4, 56.0, 25.2], "align": "left", "color": "ink_soft", "tracking": 0.1, "defaultFontSizePt": 8.0, "defaultTrackingPt": 0.0, "defaultLines": ["Director, Platform Operations"]}, {"field": "dept_zh", "box": [6.8, 18.2, 56.0, 21.2], "align": "left", "color": "ink_soft", "tracking": 0.2, "defaultFontSizePt": 6.6, "defaultTrackingPt": 0.2, "defaultLines": ["会员拓展部"]}, {"field": "dept_en", "box": [6.8, 15.0, 56.0, 18.0], "align": "left", "color": "ink_soft", "tracking": 0.1, "defaultFontSizePt": 6.6, "defaultTrackingPt": 0.1, "defaultLines": ["Membership Development"]}, {"field": "email", "box": [6.8, 12.6, 56.0, 15.2], "align": "left", "color": "ink_soft", "tracking": 0.0, "defaultFontSizePt": 6.8, "defaultTrackingPt": 0.0, "defaultLines": ["ziyuan.lin@example.com"]}, {"field": "address_zh", "box": [6.8, 6.3, 56.0, 12.0], "align": "left", "color": "ink_soft", "tracking": 0.0, "defaultFontSizePt": 6.8, "defaultTrackingPt": 0.0, "defaultLines": ["上海市浦东新区示例路 100 号 A 座 18 层"]}, {"field": "tagline", "box": [58.6, 38.4, 85.2, 41.0], "align": "right", "color": "ink_soft", "tracking": 0.6, "defaultFontSizePt": 6.2, "defaultTrackingPt": 0.0, "defaultLines": ["连接产业资源"]}, {"field": "mobile", "box": [58.6, 18.8, 85.2, 21.8], "align": "right", "color": "ink_soft", "tracking": 0.1, "defaultFontSizePt": 6.8, "defaultTrackingPt": 0.0, "defaultLines": ["+86 138 0000 0000"]}, {"field": "landline", "box": [58.6, 15.6, 85.2, 18.6], "align": "right", "color": "ink_soft", "tracking": 0.1, "defaultFontSizePt": 6.8, "defaultTrackingPt": 0.0, "defaultLines": ["+86 21 0000 0000"]}], "qr": {"x": 69.6, "y": 22.2, "size": 12.0, "payload": "https://card.example.com/p1", "n": 37, "rows": [[], [], [], [], [[4, 11], [13, 14], [15, 20], [22, 23], [26, 33]], [[4, 5], [10, 11], [12, 13], [15, 17], [19, 20], [21, 22], [24, 25], [26, 27], [32, 33]], [[4, 5], [6, 9], [10, 11], [12, 13], [14, 15], [18, 19], [20, 21], [23, 24], [26, 27], [28, 31], [32, 33]], [[4, 5], [6, 9], [10, 11], [12, 17], [18, 20], [21, 22], [24, 25], [26, 27], [28, 31], [32, 33]], [[4, 5], [6, 9], [10, 11], [13, 14], [16, 20], [21, 25], [26, 27], [28, 31], [32, 33]], [[4, 5], [10, 11], [14, 15], [16, 19], [20, 21], [26, 27], [32, 33]], [[4, 11], [12, 13], [14, 15], [16, 17], [18, 19], [20, 21], [22, 23], [24, 25], [26, 33]], [[12, 13], [17, 18], [23, 25]], [[4, 5], [10, 11], [12, 13], [14, 17], [18, 20], [21, 24], [25, 27], [29, 32]], [[5, 7], [8, 10], [11, 13], [14, 15], [16, 17], [18, 19], [21, 25], [28, 29], [30, 32]], [[4, 8], [10, 11], [12, 13], [14, 17], [21, 22], [24, 25], [26, 27], [28, 29]], [[4, 7], [8, 10], [14, 15], [16, 17], [18, 21], [24, 25], [26, 30]], [[5, 8], [10, 11], [16, 19], [23, 25], [26, 28], [32, 33]], [[4, 6], [8, 10], [11, 13], [17, 19], [23, 25], [26, 29], [31, 33]], [[4, 5], [7, 13], [14, 15], [16, 21], [22, 23], [29, 31]], [[4, 5], [8, 10], [12, 15], [16, 19], [20, 21], [22, 23], [25, 27], [28, 29], [30, 31], [32, 33]], [[7, 11], [13, 17], [18, 20], [21, 24], [27, 28], [29, 31]], [[4, 5], [7, 9], [13, 14], [15, 17], [20, 21], [23, 29], [30, 33]], [[4, 8], [9, 13], [17, 19], [20, 26], [28, 30], [32, 33]], [[4, 5], [6, 7], [8, 9], [13, 14], [15, 17], [18, 21], [28, 29]], [[4, 5], [6, 7], [8, 9], [10, 13], [16, 17], [20, 21], [22, 23], [24, 29], [30, 33]], [[12, 14], [16, 18], [20, 25], [28, 30]], [[4, 11], [17, 22], [23, 25], [26, 27], [28, 31]], [[4, 5], [10, 11], [13, 15], [16, 18], [21, 25], [28, 29], [31, 33]], [[4, 5], [6, 9], [10, 11], [13, 14], [17, 18], [19, 22], [23, 30], [31, 32]], [[4, 5], [6, 9], [10, 11], [13, 14], [15, 18], [20, 21], [22, 24], [25, 26], [29, 32]], [[4, 5], [6, 9], [10, 11], [13, 14], [17, 19], [22, 32]], [[4, 5], [10, 11], [14, 18], [19, 20], [26, 28], [29, 31], [32, 33]], [[4, 11], [12, 15], [16, 17], [20, 21], [22, 24], [28, 29], [30, 31]], [], [], [], []], "darkRuns": 212, "darkModules": 437}}], "expected": {"scheme-a": {"textProperties": 15, "variants": {"scheme-a-front": 10, "scheme-a-back": 10}}, "scheme-b": {"textProperties": 13, "variants": {"scheme-b-front": 7, "scheme-b-back": 11}}}, "generatedBy": {"script": "tools/build_figma_plugin.py", "plan": "tools/cardkit/plan.py", "fit": "tools/cardkit/textfit.py (p1 default sizes)", "qr": "tools/cardkit/qr.py"}};
const CardModel = globalThis.CardModel;

function hexToRgb(hex) {
  var h = String(hex).replace("#", "");
  return { r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4, 6), 16) / 255 };
}
function paint(hex) { return { type: "SOLID", color: hexToRgb(hex) }; }
function errText(e) { return e && e.message ? String(e.message) : String(e); }

async function pickFont(candidates, available) {
  for (var i = 0; i < candidates.length; i += 1) {
    var cand = candidates[i];
    for (var j = 0; j < cand.styles.length; j += 1) {
      var style = cand.styles[j];
      var hit = available.find(function (f) { return f.fontName.family === cand.family && f.fontName.style === style; });
      if (!hit) continue;
      try {
        await figma.loadFontAsync(hit.fontName);
        return hit.fontName;
      } catch (e) {
        // Try the next installed candidate.
      }
    }
  }
  return null;
}

function drawShape(parent, s) {
  if (s.kind === "group") {
    s.shapes.forEach(function (child) { drawShape(parent, child); });
    return null;
  }
  var node = s.kind === "ellipse" ? figma.createEllipse() : figma.createRectangle();
  parent.appendChild(node);
  node.name = s.name;
  node.x = s.x; node.y = s.y;
  node.resize(Math.max(0.01, s.width), Math.max(0.01, s.height));
  node.fills = s.fill ? [paint(CARD.palette[s.fill] || s.fill)] : [];
  node.strokes = s.stroke ? [paint(CARD.palette[s.stroke] || s.stroke)] : [];
  if (s.stroke && s.strokeWidthPx) node.strokeWeight = s.strokeWidthPx;
  if (s.radiusPx) node.cornerRadius = s.radiusPx;
  return node;
}

function drawQr(parent, qr) {
  if (!qr) return null;
  var frame = figma.createFrame();
  parent.appendChild(frame);
  frame.name = qr.name;
  frame.x = qr.x; frame.y = qr.y;
  frame.resize(qr.width, qr.height);
  frame.fills = [];
  frame.strokes = [];
  frame.clipsContent = false;
  var mod = qr.width / qr.n;
  for (var row = 0; row < qr.rows.length; row += 1) {
    var runs = qr.rows[row];
    for (var k = 0; k < runs.length; k += 1) {
      var run = runs[k];
      var r = figma.createRectangle();
      frame.appendChild(r);
      r.name = "qr-run-" + row + "-" + k;
      r.x = run[0] * mod;
      r.y = row * mod;
      r.resize((run[1] - run[0]) * mod + 0.02, mod + 0.02);
      r.fills = [paint("#000000")];
      r.strokes = [];
    }
  }
  return frame;
}

function addTextField(parent, t, fonts) {
  var node = figma.createText();
  parent.appendChild(node);
  node.name = t.layerName;
  node.fontName = fonts[t.fontKey];
  node.fontSize = t.fontSizePx;
  node.lineHeight = { unit: "PIXELS", value: t.lineHeightPx };
  node.letterSpacing = { unit: "PIXELS", value: t.letterSpacingPx };
  node.paragraphSpacing = 0;
  node.textAutoResize = "NONE";
  node.textAlignHorizontal = t.align;
  node.textAlignVertical = "TOP";
  node.fills = [paint(t.fillHex)];
  node.characters = t.characters;
  node.resize(t.width, t.height);
  node.x = t.x; node.y = t.y;
  try {
    node.maxLines = t.maxLines;
    node.textTruncation = "ENDING";
  } catch (e) {
    // maxLines is supported by current Figma; leave the fixed box in place if unavailable.
  }
  return node;
}

function createVariant(variant, x, y, fonts) {
  var comp = figma.createComponent();
  comp.name = variant.name;
  comp.resize(variant.width, variant.height);
  comp.x = x; comp.y = y;
  comp.clipsContent = true;
  comp.fills = [paint(CARD.palette.paper)];
  comp.strokes = [];
  comp.setPluginData(CARD.pluginTag, "1");
  variant.shapes.forEach(function (s) { drawShape(comp, s); });
  var nodeByField = {};
  variant.texts.forEach(function (t) { nodeByField[t.field] = addTextField(comp, t, fonts); });
  drawQr(comp, variant.qr);
  return { comp: comp, variant: variant, nodeByField: nodeByField };
}

async function main() {
  if (!CardModel) throw new Error("Card model was not bundled");
  var plan = CardModel.buildPlan(CARD);
  var validation = CardModel.validatePlan(CARD, plan);
  if (!validation.ok) {
    var failed = validation.checks.filter(function (c) { return !c.pass; }).map(function (c) { return c.name; });
    throw new Error("组件规格预检失败：" + failed.join(", "));
  }
  var available = await figma.listAvailableFontsAsync();
  var latin = await pickFont(CARD.fontCandidates.latin, available);
  var han = await pickFont(CARD.fontCandidates.han, available);
  if (!latin) throw new Error("未找到可用拉丁字体（Inter/Arial/Segoe UI），请先在 Figma 启用后重试");
  if (!han) throw new Error("未找到可用中文字体（Noto Sans SC/Microsoft YaHei/Source Han Sans），请先在 Figma 启用后重试");
  var fonts = { latin: latin, han: han };

  var page = figma.root.children.find(function (n) { return n.type === "PAGE" && n.name === CARD.pageName; });
  var reused = !!page;
  if (page) {
    figma.currentPage = page;
    Array.from(page.children).forEach(function (child) {
      if (child.getPluginData(CARD.pluginTag) === "1") child.remove();
    });
  } else {
    page = figma.createPage();
    page.name = CARD.pageName;
  }
  figma.currentPage = page;
  try { page.backgrounds = [paint("#E8E4DC")]; } catch (e) { /* optional page background */ }

  var gapX = 56, gapY = 112, startX = 72, startY = 120;
  var yCursor = startY;
  var built = [];
  for (var si = 0; si < plan.sets.length; si += 1) {
    var setPlan = plan.sets[si];
    var made = [];
    for (var vi = 0; vi < setPlan.variants.length; vi += 1) {
      made.push(createVariant(setPlan.variants[vi], startX + vi * (plan.pageWidthPx + gapX), yCursor, fonts));
    }
    var setNode = figma.combineAsVariants(made.map(function (m) { return m.comp; }), page);
    setNode.name = setPlan.setName;
    try { setNode.description = setPlan.description; } catch (e) { /* description is optional */ }
    setNode.x = startX; setNode.y = yCursor;
    setNode.setPluginData(CARD.pluginTag, "1");

    var keys = {};
    setPlan.properties.forEach(function (p) {
      keys[p.field] = setNode.addComponentProperty(p.name, "TEXT", p.defaultValue);
    });
    made.forEach(function (m) {
      m.variant.texts.forEach(function (t) {
        var node = m.nodeByField[t.field];
        if (!node) throw new Error("Missing text node: " + t.field);
        node.componentPropertyReferences = { characters: keys[t.field] };
      });
    });

    var defs = setNode.componentPropertyDefinitions;
    var actualTextProps = Object.keys(defs).filter(function (k) { return defs[k].type === "TEXT"; });
    if (actualTextProps.length !== setPlan.textPropertyCount) {
      throw new Error(setPlan.setName + " 文字属性数量不符：期望 " + setPlan.textPropertyCount + "，实际 " + actualTextProps.length);
    }
    built.push({ setNode: setNode, made: made, textProps: actualTextProps.length, fieldKeys: keys });
    yCursor = setNode.y + setNode.height + gapY;
  }

  var summary = {
    plugin: CARD.pluginName, pluginVersion: CARD.pluginVersion, generatedAt: new Date().toISOString(),
    fileKey: figma.fileKey || null, fileName: figma.root.name, page: { id: page.id, name: page.name, reused: reused },
    fonts: { latin: latin, han: han, availableCount: available.length },
    sets: built.map(function (b) {
      return { id: b.setNode.id, name: b.setNode.name, textPropertyCount: b.textProps,
               properties: Object.keys(b.setNode.componentPropertyDefinitions).filter(function (k) { return b.setNode.componentPropertyDefinitions[k].type === "TEXT"; }).map(function (k) { return { key: k, name: k.split("#")[0], defaultValue: b.setNode.componentPropertyDefinitions[k].defaultValue }; }),
               variants: b.made.map(function (m) { return { id: m.comp.id, name: m.comp.name, boundTextNodes: m.variant.texts.length, width: m.comp.width, height: m.comp.height }; }) };
    }),
  };
  page.setPluginData(CARD.pluginTag + ".summary", JSON.stringify(summary));

  figma.currentPage.selection = [built[0].made[0].comp];
  figma.viewport.scrollAndZoomIntoView([built[0].setNode]);
  var aCount = built[0].textProps, bCount = built[1] ? built[1].textProps : 0;
  return "2735 已生成：方案 A " + aCount + " 项、方案 B " + bCount + " 项 TEXT 文字属性（选中方案 A 正面可查看）";
}

main().then(function (message) {
  figma.closePlugin(message);
}).catch(function (e) {
  figma.closePlugin("2735 插件错误：" + errText(e));
});

