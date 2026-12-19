#!/usr/bin/env node
// Static + pure-model acceptance checks for the Figma local development plugin (AC2 rework).
// No Figma process, network or browser is started. The generated bundle is compiled with vm.Script
// (runtime artifact, never executed here with a mock figma object).
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");
const require = createRequire(import.meta.url);
const CardModel = require(path.join(ROOT, "tools", "figma_plugin", "card-model.js"));
const args = process.argv.slice(2);
let outPath = path.join(ROOT, "docs", "checks", "ac2-figma.json");
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === "--out") outPath = path.resolve(args[i + 1] || "");
  else if (args[i] === "--no-write") outPath = null;
  else { console.error("unknown argument: " + args[i]); process.exit(2); }
}

const checks = [];
function add(name, pass, detail) { checks.push({ name, pass: !!pass, detail: detail === undefined ? "" : detail }); }
// Normalise CRLF (Windows git checkout) to LF so the bundle/model text comparison and
// artifact fingerprints are identical regardless of core.autocrlf.
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const near = (a, b, eps = 0.01) => Math.abs(a - b) <= eps;

const spec = JSON.parse(read("specs/figma-component-spec.json"));
const cardData = JSON.parse(read("figma/plugin/card-data.json"));
const manifest = JSON.parse(read("figma/plugin/manifest.json"));
const code = read("figma/plugin/code.js");
const modelSource = read("tools/figma_plugin/card-model.js").trimEnd();
const plan = CardModel.buildPlan(spec);
const validation = CardModel.validatePlan(spec, plan);

const EXPECTED_A = ["wordmark", "brand_zh", "name_zh", "title_zh", "dept_zh", "mobile", "landline", "email", "address_zh", "tagline", "name_en", "title_en", "dept_en", "address_en", "date_line"];
const EXPECTED_B = ["wordmark", "brand_zh", "tagline", "name_zh", "name_en", "title_zh", "dept_zh", "title_en", "dept_en", "email", "address_zh", "mobile", "landline"];
const ALL_FIELDS = ["wordmark", "brand_zh", "name_zh", "name_en", "title_zh", "title_en", "dept_zh", "dept_en", "mobile", "landline", "email", "address_zh", "address_en", "tagline", "date_line"];
const EXPECTED_COUNTS = {
  "scheme-a": { props: 15, variants: { "scheme-a-front": 10, "scheme-a-back": 10 } },
  "scheme-b": { props: 13, variants: { "scheme-b-front": 7, "scheme-b-back": 11 } },
};

// 1. Pure model contract checks (also run inside the plugin as a preflight).
add("model_preflight_all_passed", validation.ok && validation.total > 30, validation.passed + "/" + validation.total);
for (const c of validation.checks) add("model:" + c.name, c.pass, c.detail);
add("two_sets_exactly", plan.sets.length === 2, plan.sets.map((s) => s.id).join(","));
const setA = plan.sets.find((s) => s.id === "scheme-a");
const setB = plan.sets.find((s) => s.id === "scheme-b");
add("set_a_name", setA && setA.setName === "名片 / 方案 A", setA && setA.setName);
add("set_b_name", setB && setB.setName === "名片 / 方案 B", setB && setB.setName);
add("set_a_15_text_properties", setA.textPropertyCount === 15, setA.textPropertyCount);
add("set_b_13_text_properties", setB.textPropertyCount === 13, setB.textPropertyCount);
add("set_a_field_order", JSON.stringify(setA.fields) === JSON.stringify(EXPECTED_A), setA.fields.join(","));
add("set_b_field_order", JSON.stringify(setB.fields) === JSON.stringify(EXPECTED_B), setB.fields.join(","));
add("all_15_fields_covered", new Set([...setA.fields, ...setB.fields]).size === 15, "A 15 + B 13, union " + new Set([...setA.fields, ...setB.fields]).size);
for (const set of plan.sets) {
  add(set.id + "_properties_are_text_with_defaults", set.properties.every((p) => p.type === "TEXT" && p.defaultValue === String(spec.samples.p1[p.field]) && p.name === p.field + "｜" + spec.fieldLabelsZh[p.field]), set.properties.length + " props");
  add(set.id + "_at_least_7_text_properties", set.textPropertyCount >= 7, set.textPropertyCount);
  for (const [variantId, count] of Object.entries(EXPECTED_COUNTS[set.id].variants)) {
    const v = set.variants.find((x) => x.id === variantId);
    add(variantId + "_bound_texts_exact", !!v && v.texts.length === count, v ? v.texts.length : "missing");
    add(variantId + "_at_least_7_texts", !!v && v.texts.length >= 7, v ? v.texts.length : "missing");
    const raw = spec.layouts.find((l) => l.id === variantId);
    add(variantId + "_field_order_matches_plan", !!v && v.texts.map((t) => t.field).join(",") === raw.texts.map((t) => t.field).join(","), v && v.texts.map((t) => t.field).join(","));
    add(variantId + "_every_text_is_bound_to_set_property", !!v && v.texts.every((t) => set.properties.some((p) => p.name === t.propertyName && p.field === t.field) && v.bindings.some((b) => b.field === t.field && b.propertyName === t.propertyName)), v && v.texts.length);
    add(variantId + "_font_keys_follow_fields", !!v && v.texts.every((t) => t.fontKey === spec.fields[t.field].font), v && [...new Set(v.texts.map((t) => t.fontKey))].join("/"));
  }
}
add("page_px_94mm", near(plan.pageWidthPx, 355.2755906, 0.001), plan.pageWidthPx);
add("page_px_58mm", near(plan.pageHeightPx, 219.2125984, 0.001), plan.pageHeightPx);
add("all_variant_dimensions_94x58mm", plan.sets.every((s) => s.variants.every((v) => near(v.width, 355.2755906, 0.001) && near(v.height, 219.2125984, 0.001))), "4 variants");
add("all_layouts_present", plan.sets.reduce((n, s) => n + s.variants.length, 0) === 4, spec.layouts.map((l) => l.id).join(","));
const vAback = setA.variants.find((v) => v.id === "scheme-a-back");
const vAfront = setA.variants.find((v) => v.id === "scheme-a-front");
const vBback = setB.variants.find((v) => v.id === "scheme-b-back");
const vBfront = setB.variants.find((v) => v.id === "scheme-b-front");
const byField = (v, f) => v.texts.find((t) => t.field === f);
add("default_fit_a_front_name_zh_15pt", byField(vAfront, "name_zh").fontSizePt === 15, byField(vAfront, "name_zh").fontSizePt);
add("default_fit_a_back_name_en_13_1pt", byField(vAback, "name_en").fontSizePt === 13.1, byField(vAback, "name_en").fontSizePt);
add("default_fit_b_front_name_en_11_9pt", byField(vBfront, "name_en").fontSizePt === 11.9, byField(vBfront, "name_en").fontSizePt);
add("default_fit_b_back_name_en_10_9pt", byField(vBback, "name_en").fontSizePt === 10.9, byField(vBback, "name_en").fontSizePt);
add("default_fit_b_back_dept_zh_6_6pt", byField(vBback, "dept_zh").fontSizePt === 6.6, byField(vBback, "dept_zh").fontSizePt);
add("default_fit_b_back_dept_en_6_6pt", byField(vBback, "dept_en").fontSizePt === 6.6, byField(vBback, "dept_en").fontSizePt);
add("default_fit_never_below_min", plan.sets.every((s) => s.variants.every((v) => v.texts.every((t) => t.fontSizePt >= t.minPt))), "all fitted defaults legal");
for (const [id, v, expectedQr] of [["scheme-a-front", vAfront, true], ["scheme-a-back", vAback, true], ["scheme-b-front", vBfront, false], ["scheme-b-back", vBback, true]]) {
  add(id + "_qr_presence", (v.qr !== null) === expectedQr, v.qr ? v.qr.n + "x" + v.qr.n + " matrix" : "none");
  if (v.qr) {
    add(id + "_qr_matrix_37x37", v.qr.n === 37 && v.qr.rows.length === 37 && v.qr.rows.every((r) => Array.isArray(r)), v.qr.n + " rows=" + v.qr.rows.length);
    add(id + "_qr_dark_modules_437", v.qr.darkModules === 437, v.qr.darkModules);
    add(id + "_qr_size_12mm", near(v.qr.width, 45.354331, 0.001) && near(v.qr.height, 45.354331, 0.001), v.qr.width + "x" + v.qr.height + " px");
    add(id + "_qr_payload_p1", v.qr.payload === "https://card.example.com/p1", v.qr.payload);
  }
}
const shapeFinite = (sh) => sh.kind === "group" ? sh.shapes.length > 0 && sh.shapes.every(shapeFinite) : [sh.x, sh.y].every(Number.isFinite) && sh.width > 0 && sh.height > 0;
add("all_shapes_have_finite_geometry", plan.sets.every((s) => s.variants.every((v) => v.shapes.every(shapeFinite))), "rect/ellipse/line/group descriptors");
add("sample_values_all_15_fields", Object.values(spec.samples).every((vals) => ALL_FIELDS.every((f) => typeof vals[f] === "string" && vals[f].length > 0)), Object.keys(spec.samples).join(","));
add("zh_property_labels_15", Object.keys(spec.fieldLabelsZh).length === 15, Object.keys(spec.fieldLabelsZh).length);

// 2. Deliverable wiring / static assertions on the generated files.
add("spec_equals_plugin_card_data", JSON.stringify(spec) === JSON.stringify(cardData), "specs/figma-component-spec.json == figma/plugin/card-data.json");
add("manifest_name", manifest.name === "ClawHunt 2735 · 名片组件生成器", manifest.name);
add("manifest_id", manifest.id === "clawhunt-2735-card-builder", manifest.id);
add("manifest_api", manifest.api === "1.0.0", manifest.api);
add("manifest_main", manifest.main === "code.js" && fs.existsSync(path.join(ROOT, "figma", "plugin", manifest.main)), manifest.main);
add("manifest_editor_figma", JSON.stringify(manifest.editorType) === JSON.stringify(["figma"]), JSON.stringify(manifest.editorType));
add("manifest_no_network_or_remote_code", manifest.networkAccess === undefined && !("ui" in manifest), "no networkAccess, no UI iframe");
add("bundle_embeds_model_source", code.includes(modelSource), "pure model text present");
add("bundle_no_template_placeholder", !code.includes("__CARD_DATA__"), "data embedded");
add("api_create_component", /figma\.createComponent\(\)/.test(code), "figma.createComponent()");
add("api_combine_as_variants", /figma\.combineAsVariants\(/.test(code), "figma.combineAsVariants(...)");
add("api_load_fonts_async", /figma\.loadFontAsync\(/.test(code) && /figma\.listAvailableFontsAsync\(\)/.test(code), "font discovery and load");
add("api_add_text_component_property", /addComponentProperty\(p\.name,\s*"TEXT",\s*p\.defaultValue\)/.test(code), "set-level TEXT property loop");
add("api_bind_characters_to_property", /componentPropertyReferences\s*=\s*\{\s*characters:\s*keys\[t\.field\]\s*\}/.test(code), "componentPropertyReferences characters binding");
add("api_reads_actual_text_property_definitions", /setNode\.componentPropertyDefinitions/.test(code) && /actualTextProps\.length !== setPlan\.textPropertyCount/.test(code), "runtime count guard");
add("api_selection_and_viewport", /figma\.currentPage\.selection\s*=\s*\[built\[0\]\.made\[0\]\.comp\]/.test(code) && /figma\.viewport\.scrollAndZoomIntoView\(/.test(code), "select A front; zoom to set A");
add("api_close_plugin", /figma\.closePlugin\(/.test(code), "reports generation summary via closePlugin message");
add("bundle_compiles_without_running", (() => { try { new vm.Script(code, { filename: "figma/plugin/code.js" }); return true; } catch (e) { add("bundle_syntax_error", false, String(e)); return false; } })(), "vm.Script parse only; no figma runtime executed");
const transportMarkers = ["figma-live", "/evidence", "/export", "XMLHttpRequest", "WebSocket"];
add("bundle_has_no_hidden_transport_stub", transportMarkers.every((m) => !code.includes(m)), "no evidence bridge or network calls in plugin");
add("tracked_plugin_is_bundled_not_mock", !/\.fig\b/.test(manifest.main) && fs.statSync(path.join(ROOT, "figma", "plugin", "code.js")).size > 40000, fs.statSync(path.join(ROOT, "figma", "plugin", "code.js")).size + " bytes");

const passed = checks.filter((c) => c.pass).length;
const total = checks.length;
const failed = checks.filter((c) => !c.pass);
const evidence = {
  schema: "clawhunt-2735-figma-plugin-check/1",
  scope: "static_and_pure_model_only; Figma Desktop runtime evidence is recorded separately in docs/checks/ac2-figma-run.json and checked by tools/check_figma_evidence.mjs",
  command: "node tools/check_figma_plugin.mjs",
  ok: failed.length === 0, passed, total,
  modelValidation: { passed: validation.passed, total: validation.total },
  componentSummary: plan.sets.map((s) => ({ id: s.id, setName: s.setName, textProperties: s.textPropertyCount, properties: s.properties.map((p) => ({ name: p.name, type: p.type, defaultValue: p.defaultValue })), variants: s.variants.map((v) => ({ id: v.id, name: v.name, widthPx: v.width, heightPx: v.height, boundTextNodes: v.texts.length })) })),
  artifactFingerprints: { "specs/figma-component-spec.json": "sha256:" + sha256(read("specs/figma-component-spec.json")).slice(0, 16), "figma/plugin/code.js": "sha256:" + sha256(read("figma/plugin/code.js")).slice(0, 16), "figma/plugin/manifest.json": "sha256:" + sha256(read("figma/plugin/manifest.json")).slice(0, 16) },
  checks,
};
if (outPath) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(evidence, null, 2) + "\n", "utf8");
}
console.log("Figma plugin / component model checks: " + passed + "/" + total + " passed (" + (outPath ? path.relative(ROOT, outPath) : "not written") + ")");
console.log("Component sets: A = " + setA.textPropertyCount + " TEXT props (front " + vAfront.texts.length + ", back " + vAback.texts.length + "); B = " + setB.textPropertyCount + " TEXT props (front " + vBfront.texts.length + ", back " + vBback.texts.length + ")");
for (const c of failed) console.log("FAIL " + c.name + " :: " + c.detail);
console.log(failed.length === 0 ? "PASS" : "FAIL");
process.exit(failed.length === 0 ? 0 : 1);
