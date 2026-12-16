// EXAMPLE slot job type, used by the queue's own tests (tools/work.test.mjs). It shows every hook a slot job type
// has. It makes jobs only when asked for by name (`plan --types demo-slot`), because `example: true`.
//
// Input: demo/slot-items.json in the target checkout, a list of names. Each job edits demo/files/<name>.txt on its
// own branch, in the agent's slot, so that the file's first line is "done".
const fileOf = (job) => `demo/files/${job.in.name}.txt`;

export default {
  type: 'demo-slot',
  tier: 'standard',
  slot: true,
  example: true,

  plan(ctx) {
    return (ctx.readJson('demo/slot-items.json') ?? []).map((name) => ({ id: `s-${name}`, in: { name } }));
  },

  brief(job) {
    return [`In your slot, write "done" as the first line of ${fileOf(job)}, and commit it on the job's branch.`].join('\n');
  },

  /** Globs of the repository paths this job may change. */
  paths(job) {
    return [fileOf(job)];
  },

  /** For a slot job, `out` is { branch, base, head, dir, changed: [{ status, path }] }, checked by git first. */
  accept(job, out, ctx) {
    let text = '';
    try { text = ctx.git('show', `${out.head}:${fileOf(job)}`); } catch { return { ok: false, errors: [`${fileOf(job)} is missing on the branch`] }; }
    const ok = text.split(/\r?\n/)[0] === 'done';
    return { ok, errors: ok ? [] : [`the first line of ${fileOf(job)} must be "done"`] };
  },

  /** Run by land on the target worktree after the job's paths are applied, before the commit. */
  verify(job, ctx) {
    const text = ctx.git('show', `:${fileOf(job)}`);
    return { ok: text.startsWith('done'), errors: text.startsWith('done') ? [] : ['the landed file does not start with "done"'] };
  },
};
