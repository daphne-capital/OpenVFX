// Work queue job type `variant`: new named variants of one existing effect, in a slot, for benchmark requests a
// grader called close to it (c: the right idea, wrong flavour or details) while nothing in the library fits them
// (tools/lib/bench.mjs closeGaps). A variant is a ready-made restyle built only from options (colours, speed, size,
// params, parts), so the agent changes nothing in the effect file outside `variants`, keeps the existing variants as
// they are, gives each new one search words with tools/words.mjs, runs the gate and requests review. Much cheaper
// than a new effect, and most build gaps are close to something.
//
// A request goes to a variant job once. Its build job (tools/work/types/build.mjs) waits while the variant job is
// pending: open, claimed, or done and not yet measured by a benchmark run made after it landed. After that the
// request is a build gap again only if the graders still find nothing usable.
//
// Variant jobs outrank builds in `next`, and every round plans more of them, so at most MAX_AT_ONCE are held at a
// time: the other slot workers take builds. A job given back once is set aside (maxFails): the reason is nearly always
// that the requests need a new shape or motion, which the next taker cannot change, and its requests go to builds.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, effectFile, existingJobs, readJsonOr, sha256, tagsFile } from '../../lib/evidence.mjs';
import { closeGaps, latestRun, loadGrades, report } from '../../lib/bench.mjs';
import { verifiedOf } from '../../lib/registry.mjs';
import { graded } from '../../lib/searchwords.mjs';
import { readFields, readVariants } from '../../migrate.mjs';
import { LF_LINE, blobAt, describeTest, jsonAt, recordsProblems } from './migrate.mjs';

/** Requests per job. */
export const PER_JOB = 6;
/** defineEffect refuses more variants than this. */
export const MAX_VARIANTS = 12;
/** Variant jobs held at once, across both swarms' slots; the other slots take builds. */
export const MAX_AT_ONCE = 8;

const rootOf = (ctx) => ctx?.root ?? ROOT;

/** A job's state from the queue folders: { state: 'open' | 'claimed' | 'done' | 'failed', record? }. */
export function jobState(ctx, type, id) {
  const dir = (kind) => ctx?.paths?.dir?.(kind, type) ?? (ctx?.state ? join(ctx.state, kind, type) : null);
  if (!dir('claims')) return { state: 'open' };
  if (existsSync(join(dir('claims'), `${id}.json`))) return { state: 'claimed' };
  const record = readJsonOr(join(dir('done'), `${id}.json`));
  if (record) return { state: 'done', record };
  if (existsSync(join(dir('failed'), `${id}.json`))) return { state: 'failed' };
  return { state: 'open' };
}

// One process (a `next` or a `plan`) reads each queue folder and the benchmark once.
const memo = new WeakMap();
const once = (ctx, key, make) => {
  if (!ctx || typeof ctx !== 'object') return make();
  if (!memo.has(ctx)) memo.set(ctx, new Map());
  const m = memo.get(ctx);
  if (!m.has(key)) m.set(key, make());
  return m.get(key);
};

/** The time of the latest benchmark run, ISO, or ''. */
const runAt = (ctx) => once(ctx, 'runAt', () => String(latestRun(ctx?.work)?.at ?? ''));

/**
 * Whether a job still holds its requests: open, claimed, or accepted and not yet measured by a benchmark run made
 * after it landed. A job given back holds nothing.
 */
export function holds(ctx, type, id) {
  const s = jobState(ctx, type, id);
  if (s.state === 'failed') return false;
  if (s.state !== 'done') return true;
  const landed = s.record?.landed?.at;
  return !landed || runAt(ctx) <= landed;
}

/** The requests of variant jobs that hold them: Set<q>. */
export function variantHeld(ctx) {
  return once(ctx, 'variantHeld', () => new Set(existingJobs(ctx, 'variant')
    .filter((j) => holds(ctx, 'variant', j.id)).flatMap((j) => (j.in?.requests ?? []).map((r) => r.q))));
}

/** Group builds that hold their requests: [{ id, qs }]. */
export function groupsHolding(ctx) {
  return once(ctx, 'groups', () => existingJobs(ctx, 'build').filter((j) => j.in?.also?.length && holds(ctx, 'build', j.id))
    .map((j) => ({ id: j.id, qs: [j.in.keyword, ...j.in.also.map((a) => a.q)] })));
}

/** The build gaps open in the latest benchmark run (graded, nothing usable): Set<q>. */
export function openGapSet(ctx) {
  return once(ctx, 'openGaps', () => {
    const r = latestRun(ctx?.work);
    return new Set(r ? report(r, loadGrades(rootOf(ctx))).gaps.map((g) => g.q) : []);
  });
}

/**
 * How many variants effect `id` can still take, or 0 when it cannot take a variant job now: no file, a review
 * verdict (an edit would void an approval; a rejection goes to `fix`), not verified, or variants not written as an
 * object literal.
 */
export function roomFor(root, id, verified) {
  const file = join(root, effectFile(id));
  if (!existsSync(file)) return 0;
  const review = readJsonOr(join(root, 'registry', 'review', `${id}.json`));
  if (review && review.verdict !== 'requested') return 0;
  if (!(verified ?? verifiedOf(id, root))) return 0;
  const v = readVariants(readFileSync(file, 'utf8'));
  return v ? Math.max(0, MAX_VARIANTS - v.names.length) : 0;
}

/**
 * The close gaps a variant job takes, by effect: Map<effect, [{ q, from, note, o }]>. Never a request a variant job
 * already had, one a build is working on or has built (buildBusy), or more requests for one effect than it has room
 * for.
 */
export function variantRouting(ctx) {
  return once(ctx, 'routing', () => {
    const byEffect = new Map();
    if (!ctx?.work) return byEffect;
    const root = rootOf(ctx);
    const busy = buildBusy(ctx);
    const tried = new Set(existingJobs(ctx, 'variant').flatMap((j) => (j.in?.requests ?? []).map((r) => r.q)));
    const registered = new Map((ctx.registry?.()?.effects ?? []).map((x) => [x.id, x.verified]));
    const room = new Map();
    for (const g of closeGaps(root, ctx.work)) {
      if (tried.has(g.q) || busy.has(g.q)) continue;
      if (!room.has(g.e)) room.set(g.e, roomFor(root, g.e, registered.size ? registered.get(g.e) === true : undefined));
      const list = byEffect.get(g.e) ?? [];
      if (list.length >= room.get(g.e)) continue;
      list.push({ q: g.q, from: g.from, note: g.note, o: g.o });
      byEffect.set(g.e, list);
    }
    return byEffect;
  });
}

/** Requests build jobs are working on or have built, and requests open group builds hold: Set<q>. */
export function buildBusy(ctx) {
  return once(ctx, 'buildBusy', () => {
    const busy = new Set();
    for (const j of existingJobs(ctx, 'build')) {
      if (j.in?.set !== 'bench') continue;
      const s = jobState(ctx, 'build', j.id).state;
      const qs = [j.in.keyword, ...(j.in.also ?? []).map((a) => a.q)];
      if (s === 'claimed' || s === 'done' || (j.in.also?.length && s === 'open')) qs.forEach((q) => busy.add(q));
    }
    return busy;
  });
}

const variantsOf = (root, rev, file) => {
  const blob = blobAt(root, rev, file);
  return blob ? readVariants(blob.toString('utf8')) : null;
};
const phrasesOf = (tags, name) => JSON.stringify(graded(tags?.search?.variants?.[name]));

export default {
  type: 'variant',
  tier: 'standard',
  slot: true,
  // Set aside after one give-back: see the note at the top.
  maxFails: 1,

  plan(ctx) {
    const known = new Set(existingJobs(ctx, 'variant').map((j) => j.id));
    const jobs = [];
    for (const [effect, requests] of variantRouting(ctx)) {
      for (let i = 0; i < requests.length; i += PER_JOB) {
        const chunk = requests.slice(i, i + PER_JOB);
        let id = `variant-${effect}-${sha256(chunk.map((r) => r.q).join('\n')).slice(0, 8)}`;
        for (let n = 2; known.has(id); n++) id = `variant-${effect}-${sha256(chunk.map((r) => r.q).join('\n')).slice(0, 8)}-${n}`;
        known.add(id);
        jobs.push({ id, effect, priority: 20 + chunk.length, in: { id: effect, requests: chunk } });
      }
    }
    return jobs;
  },

  ready(job, ctx) {
    // At most MAX_AT_ONCE held, not counting this one (a slot taking over its own job). Checked first and read once
    // per process, so a full lane costs `next` nothing on its way down to the builds.
    const held = once(ctx, 'variantClaims', () => {
      const dir = ctx?.paths?.dir?.('claims', 'variant') ?? (ctx?.state ? join(ctx.state, 'claims', 'variant') : null);
      return dir && existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.json')) : [];
    });
    if (held.filter((n) => n !== `${job.id}.json`).length >= MAX_AT_ONCE) return false;
    const root = rootOf(ctx);
    const file = join(root, effectFile(job.in.id));
    if (!existsSync(file)) return false;
    const review = readJsonOr(join(root, 'registry', 'review', `${job.in.id}.json`));
    if (review && review.verdict !== 'requested') return false;
    // One variant job per effect at a time, landed before the next starts from it.
    for (const j of once(ctx, 'variantJobs', () => existingJobs(ctx, 'variant'))) {
      if (j.id === job.id || j.in?.id !== job.in.id) continue;
      const s = jobState(ctx, 'variant', j.id);
      if (s.state === 'claimed' || (s.state === 'done' && !s.record?.landed)) return false;
    }
    return true;
  },

  brief(job) {
    const j = job.in;
    const file = effectFile(j.id);
    return [
      `# Add variants to ${j.id} for requests it nearly answers`,
      '',
      'Benchmark graders called this effect close to these requests (the right idea, wrong flavour or details), and',
      'nothing in the library fits them better:',
      ...j.requests.map((r, i) => `  ${i + 1}. "${r.q}"${r.note ? `  (grader: ${r.note})` : ''}`),
      '',
      'For each request the effect can show well enough to use as is, add one named variant: a restyle built only from',
      'options (colours, speed, scale, intensity, glow, density, hue, params within their ranges, parts: off, colours,',
      'size; see "Give it variants" in docs/AUTHORING.md). A request for the effect running backwards (rewinding,',
      'reassembling, gathering back in) is `reverse: true`, on an effect whose timing is once, transition or loop;',
      'never use `repeat` in a variant. If an existing variant already shows a request, add no',
      'variant, only its search words (step 4). Leave out a request that needs a new shape, motion or part: it goes to a',
      `new build. Change nothing in ${file} outside \`variants\` and keep every existing variant exactly as it is.`,
      `At most ${MAX_VARIANTS} variants in all; names lowerCamelCase; \`about\` one plain sentence of what it shows.`,
      'Work only in your slot, on the job branch; change only the paths under MAY CHANGE.',
      LF_LINE,
      '',
      `1. Edit the variants in ${file}.`,
      `2. Look at each new variant: node tools/render.mjs ${j.id} --style '{\\"variant\\":\\"<name>\\"}'`,
      '   (Windows PowerShell needs those backslashes; bash does not). Open only the .look.jpg copy; fix until it reads',
      '   as its request. At most 8 pictures in all.',
      `3. Gate: node tools/check.mjs ${j.id}   (must PASS; never weaken a check, tune a number to slip under one, or edit`,
      '   a record by hand)',
      `4. Search words for each variant you added or matched: node tools/words.mjs variant ${j.id} <name> --e "<the`,
      '   request in at most 5 words>" --e "..." --c "..." (3 to 12 phrases in all, at least one e; plain words).',
      `5. node tools/migrate.mjs ${j.id} --write --by <your name>   (brings its tags record up to date; on an effect not`,
      '   migrated yet it also writes kind and objects into the file: that is expected and allowed)',
      `6. node tools/review.mjs request ${j.id} --author <your name>`,
      '7. Commit only the paths under MAY CHANGE, with a plain message, then run the done command below.',
      'If no request can be shown with options, give the job back: fail --why "<one line>". That is a normal result.',
    ].join('\n');
  },

  paths(job) {
    const id = job.in.id;
    return [effectFile(id), `registry/gate/${id}.json`, `registry/review/${id}.json`, tagsFile(id)];
  },

  async accept(job, out, ctx) {
    const root = rootOf(ctx);
    const id = job.in.id;
    const file = effectFile(id);
    const head = blobAt(root, out.head, file);
    if (!head) return { ok: false, errors: [`${file} is not on the branch`] };
    const errors = [];
    if (readFields(head.toString('utf8'))?.id !== id) errors.push(`the file's id is not ${id}`);
    const now = readVariants(head.toString('utf8'));
    const before = out.base ? variantsOf(root, out.base, file) : null;
    if (!now) errors.push(`cannot read the variants of ${file}: keep them an object literal`);
    let added = [];
    if (now && before) {
      if (now.outside !== before.outside) errors.push(`only \`variants\` may change in ${file}: restore the rest of the file`);
      for (const name of before.names) {
        if (!now.names.includes(name)) errors.push(`variant ${name} was removed or renamed: keep every existing variant`);
        else if (now.bodies[name] !== before.bodies[name]) errors.push(`variant ${name} was changed: add a new variant instead`);
      }
      added = now.names.filter((name) => !before.names.includes(name));
    } else if (now) added = now.names;
    if (now && now.names.length > MAX_VARIANTS) errors.push(`${now.names.length} variants: at most ${MAX_VARIANTS}`);
    const tags = jsonAt(root, out.head, tagsFile(id));
    const tagsBefore = out.base ? jsonAt(root, out.base, tagsFile(id)) : null;
    for (const name of added) {
      if (!graded(tags?.search?.variants?.[name]).e.length) errors.push(`variant ${name} has no search words: node tools/words.mjs variant ${id} ${name} --e "..."`);
    }
    const worded = (now?.names ?? []).filter((name) => phrasesOf(tags, name) !== phrasesOf(tagsBefore, name));
    if (!added.length && !worded.length) errors.push('no variant and no search words added: if no request fits, give the job back with fail');
    errors.push(...recordsProblems(root, out.head, id, { verdicts: ['requested'], tags: !!tags }));
    if (!errors.length && added.length && out.dir && existsSync(join(out.dir, 'core', 'describe.test.ts'))) {
      const t = describeTest(out.dir, id);
      if (!t.ok) errors.push(`node --test --test-name-pattern="^${id}: " core/describe.test.ts fails: ${t.why}`);
    }
    return { ok: errors.length === 0, errors, stats: { id, added: added.length, worded: worded.length } };
  },

  verify(job, ctx) {
    const root = rootOf(ctx);
    const id = job.in.id;
    const errors = recordsProblems(root, '', id, { verdicts: ['requested'], tags: existsSync(join(root, tagsFile(id))) });
    return { ok: errors.length === 0, errors };
  },
};
