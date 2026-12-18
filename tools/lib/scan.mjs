// The source rules of docs/AUTHORING.md, checked on an effect file and every shape file it imports, and the shapes
// those import. TypeScript's own parser reads the code, so a rule sees names, imports and types as the compiler
// does: a word inside a string or a comment never trips a rule, and a rule cannot be dodged by spelling a thing
// differently (Math['random'], a renamed or destructured Math, an import with no `from`, `export let`).
// A finding is { rule, file, line, message }. No finding means the file follows the rules.
import { existsSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import ts from 'typescript';
import { ROOT } from './effects.mjs';

export const MAX_LINES = 900;

/** Blank out comments, keeping line numbers, so a rule never fires on prose. Template strings (GLSL) are kept. */
export function stripComments(text) {
  let out = '';
  let i = 0;
  let quote = '';
  while (i < text.length) {
    const c = text[i];
    const d = text[i + 1];
    if (quote) {
      out += c;
      if (c === '\\') {
        out += d ?? '';
        i += 2;
        continue;
      }
      if (c === quote) quote = '';
      i += 1;
    } else if (c === "'" || c === '"' || c === '`') {
      quote = c;
      out += c;
      i += 1;
    } else if (c === '/' && d === '/') {
      while (i < text.length && text[i] !== '\n') i += 1;
    } else if (c === '/' && d === '*') {
      i += 2;
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) {
        if (text[i] === '\n') out += '\n';
        i += 1;
      }
      i += 2;
    } else {
      out += c;
      i += 1;
    }
  }
  return out;
}

const ROLE_HINT = 'name a role (core, primary, secondary, accent, dark, light, good, bad, gold, ink)';
const MESSAGES = {
  'no-random': 'random numbers from outside the effect: use fx.rand or the per-particle random numbers',
  'no-clock': 'an effect is a function of age and seed only, never of the clock',
  'no-timers': 'timers: schedule with layer `at`, not with the browser',
  'no-globals': 'global objects: effects touch nothing outside themselves',
  'no-loading': 'loading or evaluating code or data at run time',
  'no-console': 'console output',
  'no-any': '`any`: the contract types cover everything an effect needs',
  'no-loop-exit': '`break` or `continue`: in shader code a loop cut short loses its soft edges on Windows GPUs (derivatives read as 0 there); multiply by a 0 or 1 factor instead, and in TypeScript use a condition',
  'no-theme-branch': 'reading a theme or element id: use the numbers in fx.look (edge, glow, chunk, outline, theme.pixel) so a new theme works unchanged',
  'no-state': 'module-level `let` or `var`: state that outlives one play breaks seeking',
  'roles-only': `a colour value: ${ROLE_HINT}`,
};

/** Global names an effect must not reach, and the rule each breaks. Checked only where the name is read as a value. */
const GLOBALS = new Map([
  ...['Date', 'performance', 'Intl'].map((n) => [n, 'no-clock']),
  ...['setTimeout', 'setInterval', 'setImmediate', 'requestAnimationFrame', 'requestIdleCallback', 'queueMicrotask'].map((n) => [n, 'no-timers']),
  ...['document', 'window', 'globalThis', 'self', 'global', 'navigator', 'localStorage', 'sessionStorage', 'indexedDB', 'process', 'Deno', 'Bun'].map((n) => [n, 'no-globals']),
  ['crypto', 'no-random'],
  ...['eval', 'require', 'Function', 'fetch', 'XMLHttpRequest', 'WebSocket', 'Worker', 'importScripts', 'WebAssembly'].map((n) => [n, 'no-loading']),
  ['console', 'no-console'],
]);
const COLOUR = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?)\s*\(/;
const SUPPRESS = /@ts-(?:ignore|nocheck|expect-error)|eslint-disable/;

/** Lines in a file, not counting the empty text after a final newline. */
const lineCount = (raw) => (raw === '' ? 0 : raw.split('\n').length - (raw.endsWith('\n') ? 1 : 0));

/** Whether an identifier is read as a value: not a property name, a declared name, a type or an import name. */
function isValue(node) {
  const p = node.parent;
  if (!p) return true;
  if (ts.isPropertyAccessExpression(p)) return p.expression === node;
  if (ts.isQualifiedName(p) || ts.isTypeReferenceNode(p) || ts.isExpressionWithTypeArguments(p) || ts.isTypeQueryNode(p)) return false;
  if (ts.isImportSpecifier(p) || ts.isExportSpecifier(p) || ts.isImportClause(p) || ts.isNamespaceImport(p)) return false;
  if (ts.isLabeledStatement(p) || ts.isBreakOrContinueStatement(p)) return false;
  if (ts.isBindingElement(p)) return p.propertyName !== node && p.name !== node;
  const named = ts.isPropertyAssignment(p) || ts.isPropertyDeclaration(p) || ts.isPropertySignature(p) || ts.isMethodDeclaration(p)
    || ts.isMethodSignature(p) || ts.isGetAccessorDeclaration(p) || ts.isSetAccessorDeclaration(p) || ts.isEnumMember(p)
    || ts.isVariableDeclaration(p) || ts.isParameter(p) || ts.isFunctionDeclaration(p) || ts.isFunctionExpression(p)
    || ts.isClassDeclaration(p) || ts.isInterfaceDeclaration(p) || ts.isTypeAliasDeclaration(p) || ts.isTypeParameterDeclaration(p);
  return !(named && p.name === node);
}

/**
 * Whether a node is a value inside the `variants` of a `defineEffect({...})` call. A named variant is a ready-made
 * restyle (docs/AUTHORING.md): its `colors` are written as colours, just as a game writes them when it plays the
 * effect, so the roles-only rule does not apply there. Anywhere else in the file a colour value is still a finding.
 */
function inVariants(node) {
  for (let n = node.parent; n; n = n.parent) {
    if (ts.isFunctionLike(n)) return false;
    if (ts.isPropertyAssignment(n) && ts.isIdentifier(n.name) && n.name.text === 'variants') {
      const call = n.parent?.parent;
      return ts.isObjectLiteralExpression(n.parent) && call !== undefined && ts.isCallExpression(call) && ts.isIdentifier(call.expression) && call.expression.text === 'defineEffect' && call.arguments[0] === n.parent;
    }
  }
  return false;
}

/** The expression inside brackets, `as`, `satisfies` and type assertions. */
function unwrap(node) {
  let n = node;
  while (n && (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isSatisfiesExpression(n) || ts.isTypeAssertionExpression(n))) n = n.expression;
  return n;
}

/** [r, g, b] or [r, g, b, a] written as numbers from 0 to 1: a colour value, whatever function returns it. */
function isColourTuple(node) {
  const n = unwrap(node);
  if (!n || !ts.isArrayLiteralExpression(n) || n.elements.length < 3 || n.elements.length > 4) return false;
  return n.elements.every((e) => ts.isNumericLiteral(e) && Number(e.text) >= 0 && Number(e.text) <= 1);
}

/** What a function returns: its expression body, or the values of its own return statements. */
function returned(fn) {
  if (!fn.body) return [];
  if (!ts.isBlock(fn.body)) return [fn.body];
  const out = [];
  const visit = (n) => {
    if (ts.isReturnStatement(n) && n.expression) out.push(n.expression);
    if (!ts.isFunctionLike(n)) ts.forEachChild(n, visit);
  };
  ts.forEachChild(fn.body, visit);
  return out;
}

/** The name an identifier or property access ends with: 'theme' for fx.look.theme. */
const lastName = (n) => (ts.isIdentifier(n) ? n.text : ts.isPropertyAccessExpression(n) ? n.name.text : '');

/**
 * The rules every file obeys, effects and shapes alike, read from its TypeScript. Returns the parsed file, its
 * imports, its template strings (GLSL, in a shape) and the `defineEffect(...)` call it exports by default, if any.
 */
function scanCode(file, raw, findings, allowed) {
  const add = (rule, line, message = MESSAGES[rule]) => findings.push({ rule, file, line, message });
  const count = lineCount(raw);
  // AUTHORING.md: a file "stays under 900 lines".
  if (count >= MAX_LINES) add('size', MAX_LINES, `${count} lines: a file stays under ${MAX_LINES}`);
  raw.split('\n').forEach((line, i) => {
    if (SUPPRESS.test(line)) add('no-suppress', i + 1, 'type or lint suppression comment');
    if (/\bREPLACE\b/.test(line)) add('unfinished', i + 1, 'scaffold text still in the file: write the real thing where it says REPLACE');
  });
  const sf = ts.createSourceFile(file, raw, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const lineAt = (node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
  const imports = [];
  const templates = [];
  let exported = null;
  const visit = (node) => {
    if (ts.isIdentifier(node) && isValue(node)) {
      if (node.text === 'Math') {
        const p = node.parent;
        const member = ts.isPropertyAccessExpression(p) && p.expression === node ? p.name.text : null;
        if (member === 'random') add('no-random', lineAt(node), 'Math.random: use fx.rand or the per-particle random numbers');
        else if (member === null) add('no-random', lineAt(node), '`Math` used as a value (bracketed, renamed or destructured): call Math.sin and the like directly, and use fx.rand for random numbers');
      } else if (GLOBALS.has(node.text)) {
        const rule = GLOBALS.get(node.text);
        add(rule, lineAt(node), `${node.text}: ${MESSAGES[rule]}`);
      }
    }
    if (node.kind === ts.SyntaxKind.AnyKeyword) add('no-any', lineAt(node));
    if (ts.isBreakOrContinueStatement(node)) add('no-loop-exit', lineAt(node));
    if (ts.isMetaProperty(node)) add('no-globals', lineAt(node), `import.meta: ${MESSAGES['no-globals']}`);
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) add('no-loading', lineAt(node), `import(): ${MESSAGES['no-loading']}`);
    if (ts.isPropertyAccessExpression(node)) {
      if (node.name.text === 'constructor') add('no-loading', lineAt(node), `.constructor reaches Function: ${MESSAGES['no-loading']}`);
      if (node.name.text === 'id' && ['theme', 'element'].includes(lastName(node.expression))) add('no-theme-branch', lineAt(node));
    }
    if (ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression)) {
      const key = node.argumentExpression.text;
      if (key === 'id' && ['theme', 'element'].includes(lastName(node.expression))) add('no-theme-branch', lineAt(node));
      if (key === 'constructor') add('no-loading', lineAt(node), `['constructor'] reaches Function: ${MESSAGES['no-loading']}`);
    }
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      if (COLOUR.test(node.text) && !inVariants(node)) add('roles-only', lineAt(node));
    }
    if (ts.isNumericLiteral(node) && /^0x[0-9a-f]{6}$/i.test(node.getText(sf)) && !inVariants(node)) add('roles-only', lineAt(node));
    if (ts.isArrowFunction(node) || ts.isFunctionExpression(node) || ts.isFunctionDeclaration(node)) {
      for (const r of returned(node)) if (isColourTuple(r)) add('roles-only', lineAt(r), `a colour written as numbers: ${ROLE_HINT}, or mix the colours in fx.look.rgb`);
    }
    if (ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node)) templates.push(node);
    if ((ts.isImportDeclaration(node) || (ts.isExportDeclaration(node) && node.moduleSpecifier)) && ts.isStringLiteral(node.moduleSpecifier)) {
      imports.push({ spec: node.moduleSpecifier.text, line: lineAt(node) });
    }
    if (ts.isImportEqualsDeclaration(node)) add('no-loading', lineAt(node), `import = require(): ${MESSAGES['no-loading']}`);
    if (ts.isExportAssignment(node) && !node.isExportEquals) {
      const call = unwrap(node.expression);
      if (call && ts.isCallExpression(call) && ts.isIdentifier(call.expression) && call.expression.text === 'defineEffect') exported = call;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  // State that outlives one play: `let` or `var` at module level, exported or not.
  for (const statement of sf.statements) {
    if (ts.isVariableStatement(statement) && (statement.declarationList.flags & (ts.NodeFlags.Const | ts.NodeFlags.Let)) !== ts.NodeFlags.Const) add('no-state', lineAt(statement));
  }
  for (const { spec, line } of imports) {
    if (!allowed.some((re) => re.test(spec))) add('imports', line, `import of "${spec}": only core/ and shapes/ (also blocks/ for effects and blocks) may be imported`);
  }
  return { sf, imports: imports.map((i) => i.spec), templates, exported, lineAt };
}

/** The GLSL text of a template, with every inserted `${...}` and every GLSL comment blanked, lines kept in place. */
function glslOf(sf, node) {
  const start = node.getStart(sf);
  const chars = [...sf.text.slice(start, node.end)];
  const blank = (from, to) => {
    for (let i = Math.max(0, from); i < Math.min(chars.length, to); i += 1) if (chars[i] !== '\n') chars[i] = ' ';
  };
  if (ts.isTemplateExpression(node)) for (const span of node.templateSpans) blank(span.expression.getStart(sf) - start - 2, span.expression.end - start + 1);
  return chars.join('').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
}

const SHAPE_RULES = [
  [/\bdiscard\b/, 'shape-discard', '`discard`: return zero alpha instead'],
  [/\b(?:texture\w*|texelFetch\w*)\s*\(|\bsampler\w*\b/, 'shape-texture', 'textures: shapes are computed, not sampled'],
  [/\bwhile\s*\(/, 'shape-loop', '`while` loop in a shape'],
  [/\b(?:iTime|iResolution|iMouse|iFrame|gl_FragCoord)\b/, 'shape-inputs', 'use uv, T, U and SEED: screen-dependent inputs break themes and baking'],
  [/\b(?:break|continue)\s*;/, 'no-loop-exit', MESSAGES['no-loop-exit']],
];

/** Scan a shape file and, through its own imports, every shape file it uses. `seen` keeps each file to one scan. */
function scanShapeFile(file, findings, seen) {
  if (seen.has(file)) return;
  seen.add(file);
  const raw = readFileSync(join(ROOT, file), 'utf8');
  const { sf, imports, templates, lineAt } = scanCode(file, raw, findings, [/^\.\.\/core\/[a-z]+\.ts$/, /^\.\/[a-z0-9-]+\.ts$/]);
  const add = (rule, line, message) => findings.push({ rule, file, line, message });
  for (const node of templates) {
    const first = lineAt(node);
    if (ts.isTemplateExpression(node)) {
      for (const span of node.templateSpans) {
        if (!ts.isIdentifier(span.expression)) add('shape-text', lineAt(span.expression), 'GLSL put together by code: insert only the name of another GLSL string, so the shape rules can read it');
      }
    }
    const glsl = glslOf(sf, node);
    glsl.split('\n').forEach((line, i) => {
      for (const [re, rule, message] of SHAPE_RULES) if (re.test(line)) add(rule, first + i, message);
      for (const m of line.matchAll(/\bvec[34]\s*\(([^()]*)\)/g)) {
        const parts = m[1].split(',').map((s) => s.trim());
        if (parts.length >= 3 && parts.every((s) => /^\d*\.?\d+$/.test(s) && Number(s) <= 1)) add('roles-only', first + i, 'a colour written as numbers: use the colours c0, c1 and c2 the layer passes in');
      }
    });
    // Every loop counts an int from one written number to another, 8 steps at most: no float loops, no named bounds.
    for (const m of glsl.matchAll(/\bfor\s*\(([^;]*);([^;]*);/g)) {
      const line = first + glsl.slice(0, m.index).split('\n').length - 1;
      const init = /^\s*int\s+(\w+)\s*=\s*(-?\d+)\s*$/.exec(m[1]);
      const cond = /^\s*(\w+)\s*(<=?)\s*(-?\d+)\s*$/.exec(m[2]);
      if (!init || !cond || init[1] !== cond[1]) {
        add('shape-loop', line, 'a loop must count an int from one written number to another, as in for (int i = 0; i < 8; i++), so its length can be checked');
        continue;
      }
      const steps = Number(cond[3]) - Number(init[2]) + (cond[2] === '<=' ? 1 : 0);
      if (steps > 8) add('shape-loop', line, `a loop of ${steps} steps: the cap is 8`);
    }
  }
  for (const spec of imports) {
    if (!/^\.\/[a-z0-9-]+\.ts$/.test(spec)) continue;
    const path = posix.normalize(posix.join(posix.dirname(file), spec));
    if (existsSync(join(ROOT, path))) scanShapeFile(path, findings, seen);
    else add('imports', 1, `imported shape file ${path} does not exist`);
  }
}

// A block is effect code, not a way to smuggle an unchecked shader or another effect into the graph.
function scanBlock(file, findings, blocks, shapes) {
  if (blocks.has(file)) return;
  blocks.add(file);
  const { sf, imports } = scanCode(file, readFileSync(join(ROOT, file), 'utf8'), findings,
    [/^\.\.\/core\/[a-z]+\.ts$/, /^\.\.\/shapes\/[a-z0-9-]+\.ts$/, /^\.\/[a-z0-9-]+\.ts$/]);
  if (ts.forEachChild(sf, definesShape)) findings.push({ rule: 'imports', file, line: 1, message: 'put shape definitions in shapes/' });
  scanDependencies(file, imports, findings, blocks, shapes);
}

function definesShape(n) {
  return (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'defineShape') || ts.forEachChild(n, definesShape);
}

function scanDependencies(file, imports, findings, blocks, shapes) {
  for (const spec of imports) {
    const path = posix.normalize(posix.join(posix.dirname(file), spec));
    if (!/^(?:blocks|shapes)\/[a-z0-9-]+\.ts$/.test(path)) continue;
    if (!existsSync(join(ROOT, path))) findings.push({ rule: 'imports', file, line: 1, message: `imported ${path.startsWith('blocks/') ? 'block' : 'shape'} file ${path} does not exist` });
    else if (path.startsWith('blocks/')) scanBlock(path, findings, blocks, shapes);
    else scanShapeFile(path, findings, shapes);
  }
}

/** Scan one effect and all its blocks and shapes, keeping the shader-only list for portability checks. */
export function scanEffect(file) {
  const findings = [];
  const raw = readFileSync(join(ROOT, file), 'utf8');
  const { sf, imports, exported, lineAt } = scanCode(file, raw, findings, [/^\.\.\/\.\.\/core\/[a-z]+\.ts$/, /^\.\.\/\.\.\/(?:shapes|blocks)\/[a-z0-9-]+\.ts$/]);
  if (!exported) findings.push({ rule: 'export', file, line: 1, message: 'the file must `export default defineEffect({...})`' });
  // The id is read from the exported definition itself, not from the first `id:` anywhere in the text.
  const arg = exported?.arguments[0];
  const props = arg && ts.isObjectLiteralExpression(arg) ? arg.properties : [];
  const idProp = props.find((p) => ts.isPropertyAssignment(p) && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) && p.name.text === 'id');
  const id = idProp && ts.isStringLiteralLike(idProp.initializer) ? idProp.initializer.text : undefined;
  const expected = file.replace(/^effects\//, '').replace(/\.ts$/, '').replace('/', '.');
  if (exported && id !== expected) findings.push({ rule: 'id-path', file, line: idProp ? lineAt(idProp) : 1, message: `id "${id ?? '(none, or not a plain string)'}" must be "${expected}" to match the file path` });
  // A shape defined inside an effect file would never meet the shape rules.
  if (ts.forEachChild(sf, definesShape)) findings.push({ rule: 'imports', file, line: 1, message: 'a shape defined in the effect file: put it in its own file under shapes/, where the shape rules check it' });
  const shapes = new Set(), blocks = new Set();
  scanDependencies(file, imports, findings, blocks, shapes);
  return { findings, shapes: [...shapes], blocks: [...blocks] };
}
