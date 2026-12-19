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
