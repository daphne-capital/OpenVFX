// Job type `accept`: one acceptance trial. The agent reads the public instructions for the host and a keyword,
// and writes the code a game author would write. A failed snippet counts as a measurement. Invalid output and
// missing trial infrastructure leave the job open for the same agent.
// `node tools/accept.mjs score` prints the pass rate per host. Nothing is written into the repository.
import { join } from 'node:path';
import { HOSTS, keywordPool, makeTrials, runTrial } from '../../accept.mjs';

const TRIALS = Number(process.env.OPENVFX_ACCEPT_TRIALS ?? 40);

// The checkout's generated llms.txt describes a TypeScript install. The public keyword guide also has
// the script-tag example that appears in the published JavaScript edition of llms.txt.
const guide = (root, host) => host === 'page' ? join(root, 'docs', 'KEYWORDS.md') : join(root, 'registry', 'llms.txt');

const FORM = {
  node: 'an ES module for Node (game.mjs): it imports the library from ./vfx/ as the instructions say for installed files, makes a player, and plays the effect',
  page: 'one HTML page (index.html) that loads the library with script tags from the address the instructions give, and plays the effect on a canvas',
};

export default {
  type: 'accept',
  tier: 'cheap',
  slot: false,

  plan(ctx) {
    const known = ctx.known('accept');
    return makeTrials(keywordPool(ctx.root), { n: TRIALS, hosts: HOSTS })
      .filter((t) => !known.has(t.id))
      .map((t) => ({ id: t.id, in: { keyword: t.keyword, host: t.host, llms: guide(ctx.root, t.host) } }));
  },

  brief(job, ctx) {
    // Refresh the path for jobs already in the queue, including ones planned from another checkout.
    const instructions = ctx?.root ? guide(ctx.root, job.in.host) : job.in.llms;
    return [
      `A game author asks for an effect by a few words: "${job.in.keyword}".`,
      '',
      `Read only this file: ${instructions}`,
      'It is the library\'s public instructions. Do not open any other file of the library, search the disk, run tools,',
      'or use the network: the point is to learn whether those instructions alone are enough.',
      '',
      `Write ${FORM[job.in.host]}.`,
      'Pick the effect that best fits the words, the way the instructions say to find one. Play it once at a visible spot.',
      'Keep it short: the few lines a game author would paste.',
      '',
      'Write the output file as JSON:',
      `{"code": "<the whole file as one string>", "effect": "<the effect id you chose>"}`,
      '',
      'Your code is then run with no network and a 20 second limit. It passes if an effect plays and draws.',
    ].join('\n');
  },

  async accept(job, out, ctx) {
    const errors = [];
    if (!out || typeof out.code !== 'string' || !out.code.trim()) errors.push('the output needs "code": the whole file as one string');
    else if (out.code.length > 20000) errors.push('"code" is longer than 20,000 characters: write the few lines a game author would paste');
    if (out && out.effect !== undefined && typeof out.effect !== 'string') errors.push('"effect" must be a string');
    if (errors.length) return { ok: false, errors };
    let r;
    try {
      r = await runTrial(out.code, job.in.host, { root: ctx?.root });
    } catch (error) {
      return { ok: false, errors: [`Trial unavailable. ${String(error?.message ?? error).split('\n')[0]}`] };
    }
    return { ok: true, errors: [], stats: { host: job.in.host, pass: r.pass, plays: r.plays, drew: r.drew, ms: r.ms, effect: out.effect ?? null, why: r.pass ? null : (r.errors[0] ?? (r.plays ? 'drew nothing' : 'played nothing')).slice(0, 200) } };
  },

  collect() {
    return [];
  },
};
