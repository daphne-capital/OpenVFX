// Work queue job type `automigrate`: the clean migrations, done by a script with no model in the loop
// (node tools/migrate.mjs auto). An effect is clean when there is nothing to decide: its tags record is current and
// unflagged, no defect is listed for it, its category stays, and its kind is a real kind. Tier `tool`: `next` hands
// it out only to a caller that asks for --tier tool. A failed automigrate job is set aside, and `migrate` plans that
// effect for an agent. Paths, acceptance and verification are migrate's.
import { existingJobs } from '../../lib/evidence.mjs';
import migrate, { candidates } from './migrate.mjs';

export default {
  type: 'automigrate',
  tier: 'tool',
  slot: true,

  async plan(ctx) {
    // An effect that already has a migrate job (planned before it counted as clean) stays with it.
    const taken = new Set(existingJobs(ctx, 'migrate').map((j) => j.in?.id));
    return (await candidates(ctx, 'automigrate')).filter((c) => c.clean && !taken.has(c.id)).map((c) => ({ id: `auto-${c.id}`, effect: c.id, in: c.in }));
  },

  brief(job) {
    return [
      `# ${job.in.id}: a clean migration, run by a script`,
      '',
      'This job is done by tools, not by an agent: node tools/migrate.mjs auto --agent <name> --slot <n>.',
      'If you were handed it, give it back: node tools/work.mjs fail <job> --agent <you> --why "tool job".',
    ].join('\n');
  },

  paths: migrate.paths,
  accept: migrate.accept,
  verify: migrate.verify,
};
