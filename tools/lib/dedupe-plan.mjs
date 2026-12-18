import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { definitionObject } from '../migrate.mjs';
import { canon } from './links.mjs';

const parse = (src) => ts.createSourceFile('effect.ts', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const printed = ts.createPrinter({ removeComments: true });
const meta = new Set(['id', 'category', 'title', 'find', 'use', 'source', 'kind', 'objects', 'aliases', 'variants', 'aliasVariants', 'params']);

// Compare the entire drawing program, including imports, helpers, constants, timing, reduced build and events.
// Comparing build.toString() alone would miss two identical calls to different local draw functions.
export function program(src) {
  const sf = parse(src), obj = definitionObject(sf);
  if (!obj || sf.parseDiagnostics.length || obj.properties.some((p) => !p.name || ts.isComputedPropertyName(p.name))) return null;
  const body = ts.factory.updateObjectLiteralExpression(obj, obj.properties.filter((p) => !meta.has(p.name.text)));
  const stripped = src.slice(0, obj.getStart()) + printed.printNode(ts.EmitHint.Expression, body, sf) + src.slice(obj.end);
  return printed.printFile(parse(stripped));
}

export function proposal(a, b, root) {
  const k = a.def, m = b.def;
  const params = {}, parts = {};
  const no = (reason) => ({ expressible: false, reason });
  if (!a.kind || a.kind !== b.kind) return no(`Different or unknown kinds: ${a.kind} / ${b.kind}`);
  if (k.timing !== m.timing || k.duration !== m.duration) return no(`Different timing: ${k.timing} ${k.duration}s / ${m.timing} ${m.duration}s`);
  const extra = b.parts.filter((n) => !a.parts.includes(n));
  if (extra.length) return no(`Keeper lacks parts: ${extra.join(', ')}`);
  for (const part of a.parts) if (!b.parts.includes(part)) parts[part] = { off: true };
  if (canon(a.objects) !== canon(b.objects)) return no('Different object controls');
  if (canon([...a.params].sort()) !== canon([...b.params].sort())) return no('Parameter names differ');
  for (const [name, p] of Object.entries(m.params)) {
    const q = k.params[name];
    if (q.min !== p.min || q.max !== p.max) return no(`Different range for ${name}`);
    if (q.default !== p.default) params[name] = p.default;
  }
  const source = (row) => readFileSync(join(root, row.file), 'utf8');
  const code = program(source(a));
  if (!code || code !== program(source(b))) return no('Different drawing code or cues; no verified style-only mapping');
  const style = { ...(Object.keys(params).length ? { params } : {}), ...(Object.keys(parts).length ? { parts } : {}) };
  if (!Object.keys(style).length) return no('Identical defaults: gate forbids a variant identical to plain');
  if (m.aliasVariants) return no('Member already has variant aliases; flatten these first');
  const presets = Object.values(m.variants ?? {});
  for (const [param, value] of Object.entries(params)) {
    // Baking this default into a later preset would reset an earlier preset's explicit override.
    if (presets.some((v) => v.params?.[param] === undefined) && presets.some((v) => (v.params?.[param] ?? value) !== value)) {
      return no(`Cannot preserve stacked overrides of ${param}`);
    }
  }
  const variants = { ...k.variants }, additions = {};
  const add = (name, variant) => {
    const { about, ...options } = variant;
    for (const [key, { about: _, ...v }] of Object.entries(variants)) if (canon(v) === canon(options)) return key;
    if (Object.hasOwn(variants, name)) return null;
    variants[name] = additions[name] = variant;
    return name;
  };
  const name = 'from' + m.id.replace(/(^|[.-])([a-z0-9])/g, (_, sep, c) => c.toUpperCase());
  const variant = add(name, { about: `Former look of ${m.title}.`, ...style });
  if (!variant) return no(`Variant name collision: ${name}`);
  const mapped = {};
  for (const [key, v] of Object.entries(m.variants ?? {})) {
    const combined = { ...v, params: { ...params, ...v.params }, ...(style.parts ? { parts: { ...parts, ...v.parts } } : {}) };
    // A preset may deliberately reset a parameter to its default when stacked. Keep that explicit value.
    if (!Object.keys(combined.params).length && !v.params) delete combined.params;
    const target = add(key, combined);
    if (!target || key !== target) return no(`Cannot preserve the member's variant name: ${key}`);
    mapped[key] = target;
  }
  if (Object.keys(variants).length > 12) return no('Preserving all variants exceeds the 12-variant limit');
  return { expressible: true, variant, style, additions, mapped, colors: 'unchanged', parts };
}
