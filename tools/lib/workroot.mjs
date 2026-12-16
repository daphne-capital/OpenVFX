// Where the work queue keeps its state, and which branch finished work lands on.
//
// The work folder lives outside the repository. It is taken from, in order: the --work <dir> option, the
// OPENVFX_WORK environment variable, then `git config openvfx.work`. The target branch is
// `git config openvfx.target`, else `main`. Both git settings live in the shared repository config, so every
// worktree of the checkout sees the same values.
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';

// Both settings in one git call: `next` runs this on every call, by hundreds of agents.
const gitSettings = (cwd) => {
  const out = {};
  try {
    const text = execFileSync('git', ['-C', cwd, 'config', '--get-regexp', '^openvfx\\.(work|target)$'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    for (const line of text.split(/\r?\n/)) {
      const space = line.indexOf(' ');
      if (space > 0) out[line.slice(0, space)] = line.slice(space + 1).trim();
    }
  } catch {}
  return out;
};

/**
 * Resolve the work folder and target branch.
 * @param {{ work?: string, cwd?: string, env?: Record<string, string | undefined> }} [options]
 * @returns {{ work: string | null, state: string | null, target: string }}
 *   `work` is the work folder (null when none is configured), `state` is `<work>/swarm/work` (the queue's
 *   state), `target` is the branch finished work lands on.
 */
export function workRoot({ work, cwd = process.cwd(), env = process.env } = {}) {
  const settings = gitSettings(cwd);
  const raw = work || env.OPENVFX_WORK || settings['openvfx.work'];
  const dir = raw ? resolve(cwd, raw) : null;
  return {
    work: dir,
    state: dir ? join(dir, 'swarm', 'work') : null,
    target: settings['openvfx.target'] || 'main',
  };
}
