// The engine's own checks for tools/opengames-check.mjs, run in the OpenGames checkout after the proof games are
// built: its type-check, its test suite, its audit, its per-game gate, and its static source rules applied to the
// copied OpenVFX files as well (the audit itself only reads games/<slug>/src, so vfx/ would go unread otherwise).
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { run } from './opengames-env.mjs';

function tsFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...tsFiles(full));
    else if (entry.name.endsWith('.ts')) out.push(full);
  }
  return out;
}

/** The engine audit's own per-file rules (scanTsSource) over every copied OpenVFX file of every proof game. */
export async function scanVfx(dir, games) {
  const audit = await import(pathToFileURL(join(dir, 'tools', 'audit.mjs')).href);
  const findings = [];
  let files = 0;
  for (const game of games) {
    const vfx = join(dir, 'games', game.slug, 'vfx');
    for (const file of tsFiles(vfx)) {
      files += 1;
      const rel = relative(dir, file).replaceAll('\\', '/');
      const result = audit.scanTsSource(readFileSync(file, 'utf8'), rel);
      for (const f of result.violations) findings.push({ severity: 'error', file: rel, line: f.line, code: f.code, message: f.message });
      for (const f of result.warnings) findings.push({ severity: 'warning', file: rel, line: f.line, code: f.code, message: f.message });
    }
  }
  return { files, findings };
}

/** Each check: the command, its exit code and the decisive last lines of its output. */
export function engineChecks(dir, games, { gate = true } = {}) {
  const steps = [
    { name: 'type-check (root tsconfig.base.json, every game included)', args: ['node_modules/typescript/bin/tsc', '--noEmit', '-p', 'tsconfig.base.json'] },
    { name: 'npm test (tools/test-all.mjs)', args: ['tools/test-all.mjs'] },
    { name: 'audit --all', args: ['tools/audit.mjs', '--all'] },
    ...games.map((g) => ({ name: `audit ${g.slug}`, args: ['tools/audit.mjs', g.slug] })),
    ...(gate ? games.map((g) => ({ name: `check ${g.slug} (engine gate, prototype)`, args: ['tools/check.mjs', g.slug] })) : []),
  ];
  return steps.map((step) => {
    const r = run(dir, step.args, { tail: 6 });
    console.log(`[engine] ${r.code === 0 ? 'pass' : 'FAIL'} ${step.name} (${(r.ms / 1000).toFixed(1)} s): ${r.tail.at(-1) ?? ''}`);
    return { name: step.name, cmd: r.cmd, code: r.code, seconds: +(r.ms / 1000).toFixed(1), tail: r.tail };
  });
}
