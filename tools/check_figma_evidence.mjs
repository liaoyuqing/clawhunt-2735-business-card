#!/usr/bin/env node
// Integrity checks for the Figma Desktop runtime evidence recorded in docs/checks/ac2-figma-run.json.
// This script never launches Figma and never edits the evidence binaries: it verifies existence,
// byte sizes, SHA-256 digests, PNG dimensions and the .fig ZIP payload against the run record.
// Live text sources (code.js and the run record) are normalised CRLF→LF before hashing so Git for
// Windows checkouts give the same digest as the LF blobs; binary evidence is hashed byte-for-byte.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
let outPath = path.join(ROOT, "docs", "checks", "ac2-figma-evidence.json");
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === "--out") outPath = path.resolve(args[i + 1] || "");
  else if (args[i] === "--no-write") outPath = null;
  else { console.error("unknown argument: " + args[i]); process.exit(2); }
}
const checks = [];
const add = (name, pass, detail) => checks.push({ name, pass: !!pass, detail: detail === undefined ? "" : String(detail) });
const read = (rel) => fs.readFileSync(path.join(ROOT, rel));
const sha = (buf) => crypto.createHash("sha256").update(buf).digest("hex").toUpperCase();
const lfText = (buf) => Buffer.from(buf.toString("utf8").replace(/\r\n/g, "\n"), "utf8");
const shaText = (buf) => sha(lfText(buf));
const record = JSON.parse(read("docs/checks/ac2-figma-run.json").toString("utf8"));
const manifest = JSON.parse(read("figma/plugin/manifest.json").toString("utf8"));
const evidence = new Map(record.evidence.map((item) => [item.path, item]));

// Minimal ZIP reader for the local Figma copy (stored/deflated entries, no external packages).
function readZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("ZIP end-of-central-directory not found");
  const count = buf.readUInt16LE(eocd + 10);
  let cursor = buf.readUInt32LE(eocd + 16);
  const result = {};
  for (let n = 0; n < count; n += 1) {
    if (buf.readUInt32LE(cursor) !== 0x02014b50) throw new Error("bad central-directory entry " + n);
    const method = buf.readUInt16LE(cursor + 10);
    const packed = buf.readUInt32LE(cursor + 20);
    const unpacked = buf.readUInt32LE(cursor + 24);
    const nameLen = buf.readUInt16LE(cursor + 28);
    const extraLen = buf.readUInt16LE(cursor + 30);
    const commentLen = buf.readUInt16LE(cursor + 32);
    const local = buf.readUInt32LE(cursor + 42);
    const name = buf.subarray(cursor + 46, cursor + 46 + nameLen).toString("utf8");
    if (buf.readUInt32LE(local) !== 0x04034b50) throw new Error("bad local header for " + name);
    const localNameLen = buf.readUInt16LE(local + 26);
    const localExtraLen = buf.readUInt16LE(local + 28);
    const start = local + 30 + localNameLen + localExtraLen;
    const packedData = buf.subarray(start, start + packed);
    let data;
    if (method === 0) data = Buffer.from(packedData);
    else if (method === 8) data = zlib.inflateRawSync(packedData);
    else throw new Error("unsupported ZIP method " + method + " for " + name);
    if (data.length !== unpacked) throw new Error("ZIP size mismatch for " + name);
    result[name] = data;
    cursor += 46 + nameLen + extraLen + commentLen;
  }
  return result;
}
function pngHeader(buf) {
  const signature = "89504e470d0a1a0a";
  if (buf.subarray(0, 8).toString("hex") !== signature) throw new Error("not a PNG signature");
  if (buf.subarray(12, 16).toString("ascii") !== "IHDR") throw new Error("PNG IHDR missing");
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bitDepth: buf[24], colorType: buf[25] };
}

// Run record and live source consistency.
add("record_schema", record.schema === "clawhunt-2735-figma-run/1", record.schema);
add("record_order_rework", record.order === 2735 && record.rework === 1, record.order + "/" + record.rework);
add("record_is_runtime_scope", record.scope === "figma_desktop_runtime_evidence", record.scope);
add("runtime_app_version_platform", record.run.application === "Figma Desktop" && record.run.version === "126.12.8" && record.run.platform === "Windows", [record.run.application, record.run.version, record.run.platform].join(" / "));
add("runtime_method_is_import_manifest", record.run.method.some((x) => x.includes("Import plugin from manifest")) && record.run.method.some((x) => x.includes("Ran ClawHunt 2735")), record.run.method.length + " steps");
add("runtime_method_save_local_copy", record.run.method.some((x) => x.includes("Save local copy")), "Save local copy recorded");
add("runtime_is_manual_not_mcp_or_mock", record.run.ui_actions.includes("manual") && record.run.not_used.includes("Figma MCP") && record.run.not_used.includes("mock UI"), record.run.ui_actions);
add("runtime_document_named_untitled", record.run.document_name === "Untitled", record.run.document_name);
add("manifest_live_id_and_entry", manifest.id === record.manifest.id && manifest.main === record.manifest.main && manifest.main === "code.js", manifest.id + " / " + manifest.main);
add("manifest_live_name_api_editor", manifest.name === record.manifest.name && manifest.api === record.manifest.api && JSON.stringify(manifest.editorType) === JSON.stringify(record.manifest.editorType), manifest.name);
const pluginBuf = read(record.plugin.path);
const pluginLfBuf = lfText(pluginBuf);
add("plugin_live_size_and_sha256", pluginLfBuf.length === record.plugin.bytes && sha(pluginLfBuf) === "41AA40B24287B9080B53B2E40B204980F5FAB3A72A7F186B30891322369C5148", pluginLfBuf.length + " bytes after CRLF→LF / " + sha(pluginLfBuf).slice(0, 16) + " (worktree " + pluginBuf.length + " bytes)");
add("runtime_guard_mentioned_in_code", fs.readFileSync(path.join(ROOT, "figma", "plugin", "code.js"), "utf8").includes("actualTextProps.length !== setPlan.textPropertyCount"), "actual TEXT definitions are asserted after property registration");

// Runtime counts and geometry recorded from the observed component sets.
const a = record.result.scheme_a;
const b = record.result.scheme_b;
add("scheme_a_15_text_properties", a.text_properties === 15 && a.variant_bindings["Side=Front"] === 10 && a.variant_bindings["Side=Back"] === 10, JSON.stringify(a.variant_bindings));
add("scheme_b_13_text_properties", b.text_properties === 13 && b.variant_bindings["Side=Front"] === 7 && b.variant_bindings["Side=Back"] === 11, JSON.stringify(b.variant_bindings));
add("both_sets_at_least_7_and_total_28", a.text_properties >= 7 && b.text_properties >= 7 && a.text_properties + b.text_properties === record.result.total_text_properties && record.result.total_text_properties === 28, a.text_properties + " + " + b.text_properties);
add("variant_axis_side_front_back", a.ocr_observed_variant_axis === "Side · Front, Back" && b.ocr_observed_variant_axis === "Side · Front, Back", [a.ocr_observed_variant_axis, b.ocr_observed_variant_axis].join(" | "));
const c = record.result.scheme_b_front_centering;
add("scheme_b_front_logo_axis_46mm", c.shared_axis_x_mm === 46 && c.logo_bbox_x_mm[0] === 40.6 && c.logo_bbox_x_mm[1] === 51.4, JSON.stringify(c.logo_bbox_x_mm));
add("scheme_b_front_seven_text_centres_46mm", Object.keys(c.text_centres_x_mm).length === 7 && Object.values(c.text_centres_x_mm).every((x) => x === 46), JSON.stringify(c.text_centres_x_mm));

// Binary evidence integrity.
add("four_runtime_evidence_paths", record.evidence.length === 4 && evidence.size === 4 && record.evidence.every((e) => e.path && e.sha256 && Number.isInteger(e.bytes)), [...evidence.keys()].join(", "));
const expectedPaths = ["figma/2735-card-components.fig", "docs/screenshots/figma-properties-scheme-a.png", "docs/screenshots/figma-properties-scheme-b.png", "docs/screenshots/figma-canvas.png"];
for (const rel of expectedPaths) add("declared:" + rel, !!evidence.get(rel) && fs.existsSync(path.join(ROOT, rel)) && fs.statSync(path.join(ROOT, rel)).isFile(), rel);
for (const item of record.evidence) {
  const buf = fs.existsSync(path.join(ROOT, item.path)) ? read(item.path) : Buffer.alloc(0);
  add("bytes:" + item.path, buf.length === item.bytes, buf.length + " vs " + item.bytes);
  add("sha256:" + item.path, sha(buf) === item.sha256.toUpperCase(), sha(buf) === item.sha256.toUpperCase() ? item.sha256.toUpperCase() : sha(buf));
  if (item.id === "figma_local_copy") {
    add("fig_is_zip", buf.subarray(0, 4).toString("hex") === "504b0304", buf.subarray(0, 4).toString("hex"));
    try {
      const entries = readZip(buf);
      for (const expected of item.zip_entries) {
        const data = entries[expected.name];
        add("fig_entry:" + expected.name, !!data && data.length === expected.bytes && sha(data) === expected.sha256.toUpperCase(), data ? data.length + " bytes / " + sha(data) : "missing");
      }
      const meta = JSON.parse(entries["meta.json"].toString("utf8"));
      add("fig_entry:meta_fields", meta.file_name === item.figma_meta.file_name && meta.exported_at === item.figma_meta.exported_at && meta.file_name === "Untitled", meta.file_name + " / " + meta.exported_at);
      add("fig_entry:meta_thumbnail_400x287", meta.client_meta.thumbnail_size.width === 400 && meta.client_meta.thumbnail_size.height === 287 && item.figma_meta.thumbnail_size_px.join("x") === "400x287", JSON.stringify(meta.client_meta.thumbnail_size));
      add("zip_has_canvas_thumbnail_meta", ["canvas.fig", "thumbnail.png", "meta.json"].every((name) => entries[name] && entries[name].length > 0), Object.keys(entries).filter((name) => !name.endsWith("/")).join(", "));
    } catch (error) { add("fig_zip_readable", false, error.message); }
  } else {
    try {
      const png = pngHeader(buf);
      add("png_2560x1440_rgb8:" + item.path, png.width === 2560 && png.height === 1440 && png.bitDepth === 8 && png.colorType === 2, JSON.stringify(png));
      add("png_declared_dimensions:" + item.path, item.png.width === png.width && item.png.height === png.height && item.png.mode === "RGB", JSON.stringify(item.png));
    } catch (error) { add("png_header:" + item.path, false, error.message); }
  }
}
const KEYS_A = ["wordmark", "brand_zh", "name_zh", "title_zh", "dept_zh", "mobile", "landline", "email", "address_zh", "tagline", "name_en", "title_en", "dept_en", "address_en", "date_line"];
const KEYS_B = ["wordmark", "brand_zh", "tagline", "name_zh", "name_en", "title_zh", "dept_zh", "title_en", "dept_en", "email", "address_zh", "mobile", "landline"];
for (const [id, expected] of [["properties_scheme_a", KEYS_A], ["properties_scheme_b", KEYS_B]]) {
  const item = record.evidence.find((e) => e.id === id);
  const keys = (item && item.ocr && item.ocr.observed_text_property_keys) || [];
  add("ocr_keys:" + id, !!item && item.ocr.observed_key_count === expected.length && keys.length === expected.length && new Set(keys).size === expected.length && expected.every((k) => keys.includes(k)), keys.length + " keys");
  add("ocr_properties_heading:" + id, !!item && item.ocr.properties_heading === "Properties" && item.ocr.variant_axis === "Side · Front, Back", item ? (item.ocr.selected_set + " / " + item.ocr.properties_heading) : "missing");
}
add("limitations_are_explicit", Array.isArray(record.limitations) && record.limitations.some((x) => x.includes("No Figma cloud URL")) && record.limitations.some((x) => x.includes("Untitled")) && record.limitations.some((x) => x.includes("not generated through MCP")), record.limitations.length + " limitation notes");
add("runtime_separate_from_static_and_smoke", record.limitations.some((x) => x.includes("static/model check (128/128)") && x.includes("smoke (47/47)") && x.includes("not Figma")), "static/model and simulated smoke explicitly separated");

const passed = checks.filter((c) => c.pass).length;
const total = checks.length;
const failed = checks.filter((c) => !c.pass);
const report = { schema: "clawhunt-2735-figma-evidence-check/1", command: "node tools/check_figma_evidence.mjs", scope: "figma_desktop_runtime_evidence_integrity", ok: failed.length === 0, passed, total, runRecord: { path: "docs/checks/ac2-figma-run.json", sha256: shaText(read("docs/checks/ac2-figma-run.json")) }, evidence: record.evidence.map((e) => ({ id: e.id, path: e.path, bytes: e.bytes, sha256: e.sha256.toUpperCase() })), checks };
if (outPath) { fs.mkdirSync(path.dirname(outPath), { recursive: true }); fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + "\n", "utf8"); }
console.log("Figma Desktop runtime evidence checks: " + passed + "/" + total + " passed (" + (outPath ? path.relative(ROOT, outPath) : "not written") + ")");
console.log("Evidence: " + record.evidence.map((e) => path.basename(e.path) + "=" + e.bytes + "B").join(", "));
console.log("Runtime: Figma Desktop 126.12.8 Windows; A=" + a.text_properties + " TEXT, B=" + b.text_properties + " TEXT; scheme B front axis x=" + c.shared_axis_x_mm + " mm");
for (const item of failed) console.log("FAIL " + item.name + " :: " + item.detail);
console.log(failed.length === 0 ? "PASS" : "FAIL");
process.exit(failed.length === 0 ? 0 : 1);
