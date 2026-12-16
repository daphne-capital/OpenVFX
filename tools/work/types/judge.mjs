// Grade compiled candidates from their text cards: 40 links a job (4 of them planted controls), a cheap model.
import { makeJudgeType, OUTPUT_TEXT, RULES_TEXT } from '../../lib/judging.mjs';

export default makeJudgeType({
  type: 'judge', tier: 'cheap', per: 40, controls: 4, judge: 'text', source: 'compiled',
  // A candidate no judge has graded yet.
  needs: (link, judged) => judged.length === 0,
  briefText: (job) => [
    `Judge ${job.in.links.length} links` + ' between game-effect keywords and effects, from text alone. Run no code, open no pictures.',
    'The INPUT file (field "in") holds "links" (i, k = the keyword ref, text = what the keyword means, e = effect id,',
    'o = its settings) and "effects" (one card per effect: title, timing, what it is for, PARAMS name min..max,',
    'VARIANTS, and OBJECT PARTS that "objects": false hides). Read the whole file before answering.',
    '',
    ...RULES_TEXT,
    '',
    ...OUTPUT_TEXT,
    'Then run the DONE command. If it prints problems, fix the output file and run it again.',
  ].join('\n'),
});
