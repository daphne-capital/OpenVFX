// Grade links from a picture of each as played: 8 links a job (1 planted control), a standard model.
import { judgeKind } from '../../lib/links.mjs';
import { makeJudgeType, OBJECTS_TEXT, OUTPUT_TEXT, RULES_TEXT } from '../../lib/judging.mjs';

export default makeJudgeType({
  type: 'look', tier: 'standard', per: 8, controls: 1, judge: 'look', source: 'judged',
  // A link a text judge passed as "y" or "c" that no picture judge has seen.
  needs: (link, judged) => judged.some((l) => judgeKind(l.j) === 'text' && l.g !== 'n') && !judged.some((l) => ['look', 'audit'].includes(judgeKind(l.j))),
  briefText: (job) => [
    `Judge ${job.in.links.length} links` + ' between game-effect keywords and effects, from a picture of each as played.',
    'The INPUT file (field "in") holds "links" (i, k = keyword ref, text = what the keyword means, e = effect id,',
    'o = settings) and "effects" (a text card per effect, with PARAMS, VARIANTS and OBJECT PARTS).',
    'First render the pictures, one strip per link (4 moments of the play, left to right):',
    '  node tools/links.mjs sheets <INPUT file>',
    'It prints one .look.jpg per link, in order of i. Open each one (only those) and read its card.',
    '',
    ...RULES_TEXT,
    ...OBJECTS_TEXT,
    'If you correct o, the picture shows the old settings: grade what the correction would plausibly show, and say',
    'in r what it fixes.',
    '',
    ...OUTPUT_TEXT,
    'Then run the DONE command. If it prints problems, fix the output file and run it again.',
  ].join('\n'),
});
