// Fixed-cost checks for shared code, independent of the number of installed effects.
// Keep catalogue-wide checks in npm test. No browser, generated index or registry is needed here.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const tests = [
  'core/curve.test.ts',
  'core/custom.test.ts',
  'core/define.test.ts',
  'core/find.test.ts',
  'core/flat.test.ts',
  'core/frame.test.ts',
  'core/layers.test.ts',
  'core/mix.test.ts',
  'core/rng.test.ts',
  'core/style.test.ts',
  'hosts/canvas.test.ts',
  'hosts/hosts.test.ts',
  'tools/find.test.mjs',
  'tools/lib/foundation.test.mjs',
];

const run = spawnSync(process.execPath, ['--test', '--test-concurrency=1', ...tests], {
  cwd: join(import.meta.dirname, '..'),
  env: { ...process.env, OPENVFX_NO_BROWSER: '1' },
  stdio: 'inherit',
  windowsHide: true,
});
if (run.error) throw run.error;
process.exitCode = run.status ?? 1;
