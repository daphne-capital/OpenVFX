// Work queue job type `lead`: a strong model widens a kind's lead effect so it declares the kind's shared parameters
// and modes (kinds/<kind>.json: params, modes, lead), in a slot. Accepted when the gate record is current for the
// files as committed, review is requested, and every shared parameter name of the kind is declared.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, effectFile, existingJobs, loadDefFromSource, readJsonOr, sha256, tagsFile } from '../../lib/evidence.mjs';
import { readFields } from '../../migrate.mjs';
import { GATE_VERSION } from '../../lib/records.mjs';
import { LF_LINE, OLD_GATE_LINES, blobAt, ownShapes, recordsProblems } from './migrate.mjs';

const rootOf = (ctx) => ctx?.root ?? ROOT;

/** Parameter names an effect file declares, read by loading it. */
export async function declaredParams(src, home, root) {
  const { def } = await loadDefFromSource(src, home, { root });
  return Object.keys(def.params ?? {});
}

export default {
  type: 'lead',
  tier: 'strong',
  slot: true,

  async plan(ctx) {
    const root = rootOf(ctx);
    const busy = new Set(existingJobs(ctx, 'lead').map((j) => j.in?.kind));
    const jobs = [];
    for (const k of ctx?.kinds?.() ?? []) {
      if (!k?.id || !k.lead || busy.has(k.id)) continue;
      const shared = Object.keys(k.params ?? {});
      if (!shared.length) continue;
      const file = effectFile(k.lead);
      if (!existsSync(join(root, file))) continue;
      const src = readFileSync(join(root, file), 'utf8');
      // Only once the lead is migrated, so a lead job and a migrate job never edit one file at once.
      if (!readFields(src)?.kind) continue;
      const have = new Set(await declaredParams(src, join(root, file), root));
      const missing = shared.filter((p) => !have.has(p));
      if (!missing.length) continue;
      jobs.push({ id: `lead-${k.id}`, effect: k.lead, in: { kind: k.id, id: k.lead, about: k.about ?? '', params: k.params, modes: k.modes ?? [], missing, shapes: ownShapes(src), oldGate: (readJsonOr(join(root, 'registry', 'gate', `${k.lead}.json`))?.gate ?? 0) !== GATE_VERSION } });
    }
    return jobs;
  },

  brief(job) {
    const j = job.in;
    return [
      `# Widen ${j.id} into the lead effect of the kind "${j.kind}"`,
      '',
      `The kind: ${j.about}`,
      'A game asking for this kind gets this effect, tuned by the kind\'s shared parameters. Make it declare every one,',
      'each visibly working across its whole range, with the same name and meaning as below:',
      ...Object.entries(j.params).map(([p, about]) => `- ${p}${j.missing.includes(p) ? ' (missing)' : ''}: ${about}`),
      ...(j.modes.length ? ['', `Modes to reach through parameters or variants: ${j.modes.join(', ')}.`] : []),
      '',
      'Rules: read .agents/skills/openvfx-author/SKILL.md and docs/AUTHORING.md first; they hold. Keep the effect\'s',
      'look at default values, its parts, variants and every option working (colours by role, gravity, wind).',
      'Keep 6 to 24 parameters: merge an existing parameter into a shared one rather than adding a near-twin.',
      'Change only the paths under MAY CHANGE (the effect file, its own shape file, its records).',
      LF_LINE,
      ...(j.oldGate ? OLD_GATE_LINES : []),
      '',
      `1. Edit effects/${j.id.replace('.', '/')}.ts (and its own shape file if a parameter needs the shader).`,
      `2. Render and look, at least three rounds, at most 8 pictures: node tools/render.mjs ${j.id} --matrix`,
      '   (open only the .look.jpg it prints; add --params to see a parameter at its ends).',
      `3. Gate: node tools/check.mjs ${j.id} must PASS. Never weaken a check or edit a record by hand.`,
      `4. node tools/review.mjs request ${j.id} --author <your name>`,
      '5. Commit only your paths with a plain message, then run the done command below.',
    ].join('\n');
  },

  paths(job) {
    const id = job.in.id;
    return [effectFile(id), ...(job.in.shapes ?? []), `registry/gate/${id}.json`, `registry/review/${id}.json`, tagsFile(id)];
  },

  async accept(job, out, ctx) {
    const root = rootOf(ctx);
    const id = job.in.id;
    const file = effectFile(id);
    const blob = blobAt(root, out.head, file);
    if (!blob) return { ok: false, errors: [`${file} is not on the branch`] };
    const errors = recordsProblems(root, out.head, id);
    const have = new Set(await declaredParams(blob.toString('utf8'), join(root, file), root));
    const missing = Object.keys(job.in.params).filter((p) => !have.has(p));
    if (missing.length) errors.push(`shared parameters not declared: ${missing.join(', ')}`);
    return { ok: errors.length === 0, errors, stats: { params: have.size } };
  },

  verify(job, ctx) {
    const root = rootOf(ctx);
    const gate = readJsonOr(join(root, 'registry', 'gate', `${job.in.id}.json`));
    const errors = gate ? Object.entries(gate.source ?? {}).filter(([p, h]) => !existsSync(join(root, p)) || sha256(readFileSync(join(root, p))) !== h).map(([p]) => `gate record does not match ${p} on the target`) : ['no gate record'];
    return { ok: errors.length === 0, errors };
  },
};
