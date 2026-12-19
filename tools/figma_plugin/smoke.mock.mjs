#!/usr/bin/env node
// SIMULATED Figma API smoke test. This is NOT a Figma runtime and produces no screenshot/.fig.
// It executes the real generated bundle against a small in-memory mock implementing only the API
// surface the plugin uses, catching wiring errors (property keys, text bindings, selection, fonts).
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const code = fs.readFileSync(path.join(ROOT, "figma", "plugin", "code.js"), "utf8");
let uid = 0;
const id = (prefix) => prefix + "-" + (++uid);

class Node {
  constructor(type) {
    this.id = id(type); this.type = type; this.name = type; this.children = []; this.parent = null;
    this.x = 0; this.y = 0; this.width = 100; this.height = 100; this.pluginData = {};
    this.fills = []; this.strokes = []; this.strokeWeight = 1; this.cornerRadius = 0; this.clipsContent = false;
    this.componentPropertyReferences = null; this.characters = ""; this.fontName = null; this.fontSize = 12;
    this.lineHeight = null; this.letterSpacing = null; this.textAutoResize = "WIDTH_AND_HEIGHT";
    this.textAlignHorizontal = "LEFT"; this.textAlignVertical = "TOP"; this.paragraphSpacing = 0;
    this.textTruncation = "DISABLED"; this.maxLines = null;
  }
  appendChild(child) {
    if (child.parent) child.parent.children = child.parent.children.filter((c) => c !== child);
    child.parent = this; this.children.push(child); return child;
  }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; }
  resize(w, h) { this.width = w; this.height = h; }
  setPluginData(key, value) { this.pluginData[key] = String(value); }
  getPluginData(key) { return this.pluginData[key] ?? ""; }
  findAll(predicate) {
    const out = [];
    const walk = (n) => { for (const c of n.children) { if (predicate(c)) out.push(c); walk(c); } };
    walk(this); return out;
  }
  findOne(predicate) { return this.findAll(predicate)[0] || null; }
}

class ComponentNode extends Node {
  constructor() { super("COMPONENT"); this.propertyDefs = {}; this.propertyNames = {}; }
}

let propSeq = 0;
class ComponentSetNode extends Node {
  constructor(components) {
    super("COMPONENT_SET");
    this.propertyDefs = {}; this.propertyNames = {};
    for (const c of components.slice()) { this.appendChild(c); }
    this.width = Math.max(...components.map((c) => c.x + c.width), 0);
    this.height = Math.max(...components.map((c) => c.y + c.height), 0);
  }
  addComponentProperty(name, type, defaultValue) {
    if (Object.values(this.propertyNames).includes(name)) throw new Error("duplicate property name: " + name);
    propSeq += 1;
    const key = name + "#2735:" + propSeq;
    this.propertyDefs[key] = { type, defaultValue };
    this.propertyNames[key] = name;
    return key;
  }
  get componentPropertyDefinitions() { return this.propertyDefs; }
}

const root = new Node("DOCUMENT"); root.name = "Untitled";
const pageOne = new Node("PAGE"); pageOne.name = "Page 1"; root.children.push(pageOne); pageOne.parent = root;
let currentPage = pageOne;
const loadedFonts = []; const viewportCalls = []; const log = { closed: null, scrollCalls: 0 }; const selections = [];
const fontList = [
  { fontName: { family: "Inter", style: "Regular" } },
  { fontName: { family: "Inter", style: "Medium" } },
  { fontName: { family: "Microsoft YaHei", style: "Regular" } },
  { fontName: { family: "Arial", style: "Regular" } },
];

const figma = {
  root,
  get currentPage() { return currentPage; },
  set currentPage(p) { currentPage = p; },
  fileKey: null,
  async listAvailableFontsAsync() { return fontList.slice(); },
  async loadFontAsync(font) { loadedFonts.push(font.family + "|" + font.style); },
  createPage() { const p = new Node("PAGE"); p.name = "Page"; root.appendChild(p); return p; },
  createComponent() { const c = new ComponentNode(); currentPage.appendChild(c); return c; },
  createRectangle() { const c = new Node("RECTANGLE"); currentPage.appendChild(c); return c; },
  createEllipse() { const c = new Node("ELLIPSE"); currentPage.appendChild(c); return c; },
  createFrame() { const c = new Node("FRAME"); currentPage.appendChild(c); return c; },
  createText() { const c = new Node("TEXT"); currentPage.appendChild(c); return c; },
  combineAsVariants(components, parent) {
    const set = new ComponentSetNode(components);
    if (parent && parent !== currentPage) parent.appendChild(set); else currentPage.appendChild(set);
    return set;
  },
  viewport: { scrollAndZoomIntoView(nodes) { log.scrollCalls += 1; viewportCalls.push(nodes.map((n) => n.id)); } },
  closePlugin(message) { log.closed = message === undefined ? "" : String(message); },
};
// Selection lives on PageNode instances in Figma; expose it on every mock node via prototype.
Object.defineProperty(Node.prototype, "selection", {
  get() { return this._selection || []; },
  set(v) { this._selection = v; selections.push(v.map((n) => n.id)); },
});

const context = vm.createContext({ figma, console });
let compileError = null;
try { new vm.Script(code, { filename: "figma/plugin/code.js" }).runInContext(context); } catch (e) { compileError = e; }
await new Promise((resolve) => setTimeout(resolve, 30));

const checks = [];
const add = (name, pass, detail = "") => checks.push({ name, pass: !!pass, detail });
add("bundle_executes_in_simulated_api", !compileError, compileError ? String(compileError) : "no synchronous exception");
add("plugin_closed_without_error", typeof log.closed === "string" && !log.closed.includes("错误"), String(log.closed));
const generatedPage = root.children.find((p) => p.type === "PAGE" && p.name === "2735 · 名片组件");
add("generated_page_created", !!generatedPage, generatedPage ? generatedPage.id : "missing");
if (generatedPage) {
  const sets = generatedPage.children.filter((n) => n.type === "COMPONENT_SET");
  add("two_component_sets_created", sets.length === 2, sets.map((s) => s.name).join(" / "));
  const expect = { "名片 / 方案 A": { props: 15, variants: { "Side=Front": 10, "Side=Back": 10 } }, "名片 / 方案 B": { props: 13, variants: { "Side=Front": 7, "Side=Back": 11 } } };
  for (const [name, exp] of Object.entries(expect)) {
    const set = sets.find((s) => s.name === name);
    add(name + "_exists", !!set, name);
    if (!set) continue;
    const keys = Object.keys(set.componentPropertyDefinitions);
    const textKeys = keys.filter((k) => set.componentPropertyDefinitions[k].type === "TEXT");
    add(name + "_registered_text_property_count", textKeys.length === exp.props, textKeys.length + " == " + exp.props);
    add(name + "_all_defs_are_text", keys.length === textKeys.length, keys.length + " defs");
    add(name + "_two_variants", set.children.length === 2, set.children.map((c) => c.name).join(","));
    for (const [vname, count] of Object.entries(exp.variants)) {
      const comp = set.children.find((c) => c.name === vname);
      add(name + "/" + vname + "_exists", !!comp, vname);
      if (!comp) continue;
      const texts = comp.findAll((n) => n.type === "TEXT");
      add(name + "/" + vname + "_text_layer_count", texts.length === count, texts.length + " == " + count);
      add(name + "/" + vname + "_all_layers_named_field", texts.every((t) => t.name.startsWith("field-")), texts.map((t) => t.name).join(","));
      add(name + "/" + vname + "_all_refs_target_set_text_key", texts.every((t) => {
        const ref = t.componentPropertyReferences && t.componentPropertyReferences.characters;
        const field = t.name.replace("field-", "");
        return !!ref && !!set.propertyDefs[ref] && set.propertyDefs[ref].type === "TEXT" && set.propertyNames[ref].startsWith(field + "｜");
      }), texts.length);
      const refs = texts.map((t) => t.componentPropertyReferences && t.componentPropertyReferences.characters);
      add(name + "/" + vname + "_refs_unique", new Set(refs).size === refs.length, refs.length);
      add(name + "/" + vname + "_default_chars_match_property_defaults", texts.every((t) => {
        const ref = t.componentPropertyReferences && t.componentPropertyReferences.characters;
        return ref && set.propertyDefs[ref].defaultValue === t.characters;
      }), texts.length);
      add(name + "/" + vname + "_dimensions_px", Math.abs(comp.width - 355.2756) < 0.001 && Math.abs(comp.height - 219.2126) < 0.001, comp.width + "x" + comp.height);
    }
  }
  const summaryRaw = generatedPage.getPluginData("clawhunt2735.summary");
  let summary = null; try { summary = JSON.parse(summaryRaw); } catch (e) { /* detail below */ }
  add("page_plugin_data_summary_parses", !!summary && summary.sets && summary.sets.length === 2, summary ? "sets=" + summary.sets.length : "missing");
  if (summary) {
    add("summary_text_property_counts_15_13", summary.sets.map((s) => s.textPropertyCount).join(",") === "15,13", summary.sets.map((s) => s.textPropertyCount).join(","));
    add("summary_fonts_selected", summary.fonts.latin && summary.fonts.han && summary.fonts.latin.family && summary.fonts.han.family, JSON.stringify(summary.fonts));
  }
  const compA = generatedPage.children.find((n) => n.type === "COMPONENT_SET" && n.name === "名片 / 方案 A");
  add("first_variant_A_selected", selections.length > 0 && selections[selections.length - 1].length === 1 && compA && compA.children.some((c) => c.id === selections[selections.length - 1][0]), JSON.stringify(selections[selections.length - 1] || []));
  add("viewport_zoom_to_first_set", log.scrollCalls === 1 && viewportCalls[0] && compA && viewportCalls[0][0] === compA.id, JSON.stringify(viewportCalls));
}
add("chosen_fonts_loaded_before_text", loadedFonts.length >= 2 && loadedFonts.includes("Inter|Medium") && loadedFonts.includes("Microsoft YaHei|Regular"), loadedFonts.join(", "));
add("page_one_untouched", pageOne.children.length === 0 && pageOne.name === "Page 1", "original page untouched");

const failed = checks.filter((c) => !c.pass);
const evidence = {
  schema: "clawhunt-2735-figma-simulated-smoke/1",
  scope: "SIMULATED API HARNESS ONLY — NOT a Figma runtime, not a screenshot, not a real component export; no .fig produced",
  command: "node tools/figma_plugin/smoke.mock.mjs",
  ok: failed.length === 0, passed: checks.length - failed.length, total: checks.length,
  closeMessage: log.closed, loadedFonts, checks,
};
const out = path.join(ROOT, "docs", "checks", "ac2-figma-simulated.json");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(evidence, null, 2) + "\n", "utf8");
console.log("SIMULATED API smoke (not Figma): " + evidence.passed + "/" + evidence.total + " passed → " + path.relative(ROOT, out));
console.log("closePlugin message: " + log.closed);
for (const c of failed) console.log("FAIL " + c.name + " :: " + c.detail);
console.log(failed.length === 0 ? "PASS" : "FAIL");
process.exit(failed.length === 0 ? 0 : 1);
