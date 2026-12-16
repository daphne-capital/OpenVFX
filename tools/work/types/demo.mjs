// EXAMPLE job type, used by the queue's own tests (tools/work.test.mjs). It shows every hook a data job type has.
// It makes jobs only when asked for by name (`plan --types demo`), because `example: true`.
//
// Input: demo/items.json in the target checkout, a list of words. Each job asks for one word in capitals. A word
// written as "=WORD" is a planted control: its answer is known, and an output that misses it is rejected.
export default {
  type: 'demo',
  tier: 'cheap',
  slot: false,
  example: true,

  plan(ctx) {
    const items = ctx.readJson('demo/items.json') ?? [];
    return items.map((word, i) => ({ id: `d-${word.replace(/^=/, '').toLowerCase()}`, in: { word: word.replace(/^=/, ''), control: word.startsWith('=') }, priority: i % 3 }));
  },

  brief(job) {
    return [
      `Write the word "${job.in.word}" in capital letters.`,
      'Write the output file as JSON: {"upper": "<the word in capitals>"}.',
    ].join('\n');
  },

  accept(job, out) {
    const errors = [];
    if (!out || typeof out.upper !== 'string') errors.push('the output needs a string field "upper"');
    else if (out.upper !== job.in.word.toUpperCase()) errors.push(job.in.control ? 'a control item was answered wrongly' : `"upper" must be ${job.in.word.toUpperCase()}`);
    return { ok: errors.length === 0, errors, stats: { letters: job.in.word.length } };
  },

  collect(job, out) {
    return [{ path: `demo/out/${job.id}.json`, json: { v: 1, id: job.id, upper: out.upper } }];
  },
};
