// The reference judge: 20 links a job, a strong model that sees each link as played. Its grades calibrate every
// other judge (tools/coverage.mjs calibrate), so it gets no planted controls and its sample is drawn by code.
import { judgeKind, linkKey } from '../../lib/links.mjs';
import { hashNum, makeJudgeType, OBJECTS_TEXT, OUTPUT_TEXT, RULES_TEXT } from '../../lib/judging.mjs';

/** One in ten graded links, chosen by hash, so every judge and grade is sampled alike. */
const sampled = (link) => hashNum(`audit|${linkKey(link)}`) % 10 === 0;

export default makeJudgeType({
  type: 'audit', tier: 'strong', per: 20, controls: 0, judge: 'audit', source: 'judged',
  // Graded by another judge and not audited yet: every closed-set link a judge passed as "y", and a tenth of the rest.
  needs: (link, judged) => {
    if (judged.some((l) => judgeKind(l.j) === 'audit')) return false;
    const graded = judged.filter((l) => ['text', 'look'].includes(judgeKind(l.j)));
    if (!graded.length) return false;
    return (!link.k.startsWith('idea:') && graded.some((l) => l.g === 'y')) || sampled(link);
  },
  briefText: (job) => [
    `Audit ${job.in.links.length} links` + ' between game-effect keywords and effects. You are the reference judge: your grades decide what',
    'every cheaper judge\'s grades are worth, so be exact and strict.',
    'The INPUT file (field "in") holds "links" (i, k = keyword ref, text = what the keyword means, e = effect id,',
    'o = settings) and "effects" (a text card per effect, with PARAMS, VARIANTS and OBJECT PARTS).',
    'Render the pictures, one strip per link (4 moments of the play, left to right):',
    '  node tools/links.mjs sheets <INPUT file>',
    'Open each printed .look.jpg (only those), read its card, then grade.',
    '',
    ...RULES_TEXT,
    ...OBJECTS_TEXT,
    'When you correct o, always give "a": your grade for the link exactly as it was given.',
    '',
    ...OUTPUT_TEXT,
    'Then run the DONE command. If it prints problems, fix the output file and run it again.',
  ].join('\n'),
});
