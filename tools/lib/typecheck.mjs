// The type check of one effect: its own file and its own shape files, under the repository's tsconfig.json, which is
// what `npx tsc --noEmit -p tsconfig.json` applies to the whole tree. An effect that runs can still fail it (a helper
// that reads `fx.p.size` where it may be undefined, an option the engine does not have), and the whole tree must
// type-check before a release, so the gate reports it to the author while the effect is being built.
import { existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { ROOT } from './effects.mjs';

let loaded = null;

/** The TypeScript compiler and the repository's compiler options, or null when the compiler is not installed. */
async function compiler(root) {
  if (loaded && loaded.root === root) return loaded.value;
  let value = null;
  try {
    // A copy of the tree without its tsconfig.json has no rules to check against: not checked, never guessed.
    if (!existsSync(join(root, 'tsconfig.json'))) throw new Error('no tsconfig.json');
    const ts = (await import('typescript')).default;
    const config = ts.readConfigFile(join(root, 'tsconfig.json'), ts.sys.readFile);
    const options = ts.parseJsonConfigFileContent({ compilerOptions: config.config?.compilerOptions ?? {}, files: [] }, ts.sys, root).options;
    value = { ts, options: { ...options, noEmit: true } };
  } catch {
    value = null;
  }
  // Only a compiler that loaded is kept: a tree that gains its tsconfig.json later is read again.
  if (value) loaded = { root, value };
  return value;
}

/**
 * The type errors in `files` (paths from the repository root), one line each as `file(line,column): TS1234: text`,
 * or null when the compiler is not installed or the tree has no tsconfig.json. Errors in files they import are not listed: those are not the
 * effect's own.
 */
export async function typeProblems(files, root = ROOT) {
  const c = await compiler(root);
  if (!c) return null;
  const { ts, options } = c;
  const own = new Set(files.map((f) => resolve(root, f).toLowerCase()));
  const program = ts.createProgram({ rootNames: files.map((f) => join(root, f)), options });
  const out = [];
  for (const d of ts.getPreEmitDiagnostics(program)) {
    if (d.category !== ts.DiagnosticCategory.Error || !d.file || !own.has(resolve(d.file.fileName).toLowerCase())) continue;
    const { line, character } = d.file.getLineAndCharacterOfPosition(d.start ?? 0);
    const text = ts.flattenDiagnosticMessageText(d.messageText, ' ').replace(/\s+/g, ' ');
    out.push(`${relative(root, d.file.fileName).replaceAll('\\', '/')}(${line + 1},${character + 1}): TS${d.code}: ${text.length > 220 ? `${text.slice(0, 220)}...` : text}`);
  }
  return out;
}
