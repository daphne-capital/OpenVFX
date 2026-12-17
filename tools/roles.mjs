#!/usr/bin/env node
// node tools/roles.mjs seed [id ...] [--write] [--json]   infer assignments; dry run unless --write
// node tools/roles.mjs check [id ...] [--json]            check records against live builds; missing is optional
// Both accept --root <library>. --json includes every undecided effect/part, with its draw evidence.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { PART_ROLES } from '../core/context.ts';
import { ROOT, MATTER_LAYERS, effectFile, effectIds, fileHash, loadDef, partEvidence, readJsonOr, recordText, tagsFile } from './lib/evidence.mjs';
import { drawnParts, readRoles, roleProblems, rolesFile } from './lib/role-record.mjs';

// Match whole words, including camelCase. A 'string' is not a ring, nor a 'startGate' a star.
const words = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().replace(/[^a-z]+/g, ' ');
const hit = /^(impact|explosion|destruction|slash|dash|jump|death|muzzle|projectile)$/;
const feedback = /^(ui|text|status|reward|pickup|buff|debuff|heal|charge|spawn|summon|teleport|shield|arcane|aura)$/;
const material = /\b(smoke|ash|soot|clouds?|vapou?r|mists?|steam|fog|haze|puffs?|plumes?|flames?|fires?|fireball|embers?|coals?|lava|sparks?|dust|chips?|grit|dirt|sand|grains?|debris|fragments?|shards?|splinters?|flakes?|crystals?|ice|snow|frost|cracks?|fractures?|scorch|craters?|bolts?|lightning|arcs?|branches|tendrils?|leaves|feathers?|moths?|birds?|roots?|flowers?|petals?|grass|pollen|spores?|wind|gusts?|wisps?|twisters?|water|bubbles?|drops?|droplets?|drips?|spray|splash|ripples?|foam|rain|puddles?|wakes?|streams?|waves?|splats?|smoke rings?|blades?|slashes?|shadows?|reflections?|trails?|tracks?|footprints?|ribbons?|tails?|cloth|paper|confetti|rocks?|pebbles?|stones?|wood|beads?|threads?|filaments?|ropes?|wires?|motes?|specks?|flecks?|streaks?)\b/;
const emission = /\b(lights?|spotlights?|glows?|afterglow|backlight|moonlight|sunlight|highlights?|halos?|bloom|gleams?|glints?|gloss|shine|sheen|shimmer|glare|flares?|flashes|flash|rays?|sunbeams?|beams?|caustics?|radiance|illumination|aura|lightshafts?)\b/;

/** One role per name, not per layer. A lamp body sharing its name with a light is still an object. */
export function decideRole(id, name, p, object) {
  const category = id.split('.')[0];
  const n = words(name);
  // Use the actual shape's export, not the module name which is often shared by every part of the effect.
  const drawing = words(p.draw.map((d) => d.split('#').at(-1)).join(' '));
  const mark = `${n} ${drawing}`;
  const burst = p.draw.includes('basic#burst') || /\b(star ?burst|impact star|hit star|clash star|impact burst)\b/.test(mark);
  const ring = p.draw.includes('basic#ring') || /\brings?\b/.test(n);
  if (p.kind.length === 1 && p.kind[0] === 'light') return ['light', 'light-layer'];
  if (p.kind.includes('text')) return ['cue', 'text-layer'];
  if (/\b(telegraphs?|warnings?|indicators?|outlines?|reticles?|crosshairs?|targeting|markers?|aim|alerts?|countdown|hud|cues?|health bar|progress|chevrons?)\b/.test(mark)) return ['cue', 'signal'];
  if (p.draw.length === 1 && p.draw[0] === 'spark' && /\bsparks?$/.test(n)) return ['physical', 'material'];
  if (/\b(runes?|runic|glyphs?|sigils?|icons?|sparkles?|twinkles?|glitter|ornaments?|filigree|flourish|doodles?|emotes?)\b/.test(n) ||
      /\b(glyphs?|sigils?|icons?|sparkles?|runes?)$/.test(drawing)) return ['ornament', 'symbol'];
  // Glints are reflections even when drawn with a flare sprite. Only explicit star/burst marks are decoration.
  if (/\bglints?$/.test(n) && !object) {
    return burst || p.draw.includes('star') ? ['ornament', 'sparkle-burst'] : ['light', 'reflection'];
  }
  if (hit.test(category) && (burst || /\b(stars?|starburst|hit flash|impact flash)\b/.test(n))) return ['cue', 'impact-burst'];
  if (object) return ['physical', 'object'];
  if (/\borbit rings?\b/.test(drawing)) return ['ornament', 'orbit-lines'];
  if (/^(liquid|water)$/.test(category) && /\bpools?\b/.test(n)) return ['physical', 'material'];
  // Ring geometry also draws hardware, planets and optical halos. A sound or response ring, in contrast,
  // communicates an action even when the artist draws the wave with a custom shape rather than basic#ring.
  if (/\b(joint|bearing|metal|planetary|orbital|saturn) rings?\b/.test(n) ||
      (ring && /\b(ringed moon|planetary|black holes)\b/.test(words(id)))) return ['physical', 'structure'];
  if (/\b(call|syllable|echo|chant|clap|clink|clack|tone|note|hum|resonance|twang|rattle|sound|sonar|voice|audio|pacer|signal|response|tap|thud|pop|kick|chill|trip|exit|arrival|contact|settle) (rings?|pulses?|waves?)$/.test(n)) return ['cue', 'response-ring'];
  if (ring && /\b(lens|corona|bleed|halation|ghost|halo|glow|diffusion|flare)\b/.test(`${n} ${words(id)}`)) return ['light', 'optical-ring'];
  if (ring && /\b(shock|shockwave|echo|ping|pulse|pulses|clicks?|snap|tap|pop|impact|contact|arrival|release|target|signal|lock|twang|clash|ticks?)$/.test(n)) return ['cue', 'response-ring'];
  if (ring && (/\b(ground|floor|target|shock|impact|hit|warning|landing|launch|pulse|charge|snap|cast|lock|unlock|click|ping) rings?\b/.test(n) ||
      ((hit.test(category) || feedback.test(category) || p.flags?.includes('ground')) && !material.test(n) && !/^(water|liquid|weather)$/.test(category)))) return ['cue', 'signal-ring'];
  if (category !== 'cosmic' && !/\b(sky|night|constellation|starfield)\b/.test(words(id)) &&
      (p.draw.includes('star') || /\b(stars?|starburst)\b/.test(n))) return ['ornament', 'star-mark'];
  if (p.draw.includes('flare') && (/\b(glints?|sparkles?)\b/.test(n) || category === 'ui')) return ['ornament', 'sparkle-sprite'];
  if (/\b(glows?|lights?|flashes|flash|halos?|sheen|glints?|gleams?|glare|flares?|bloom|shine)$/.test(n)) return ['light', 'emission'];
  if (category === 'light' && /\b(pools?|spill|wash|cone|beacons?|hotspot|shafts?|strobe|ghosts?|bounce|sun|rims?)\b/.test(n)) return ['light', 'projected-light'];
  if (/\b(catchlights?|halation|backlit|neon pool|light spill|glow wash|light cone|lamp glow|led bars?|taillights?)\b/.test(mark)) return ['light', 'emission'];
  if (/\b(callouts?|lettering|readouts?|digits?|cursor|caret|text|dial ticks?|scan ticks?|pointers?|progress bars?|blips?|pips?|meters?|brackets?)\b/.test(n)) return ['cue', 'readout'];
  if (category === 'ui' && /\b(ticks?|brackets?|pointers?|pulse|arrows?|cursor|meter|digits?)\b/.test(n)) return ['cue', 'readout'];
  if (material.test(n)) return ['physical', 'material'];
  if (p.kind.includes('light')) return ['light', 'lit-layer'];
  if (emission.test(n) || (emission.test(drawing) && !p.kind.includes('sprites') && !p.draw.includes('basic#glow'))) return ['light', 'emission'];
  if (burst && feedback.test(category)) return ['cue', 'feedback-burst'];
  if (p.kind.some((k) => MATTER_LAYERS.has(k))) return ['physical', 'particles'];
  if (p.draw.includes('basic#glow')) return ['light', 'glow-shape'];
  if (/^(ui|status|text)$/.test(category) || /\b(damage|low health|danger|speed lines)\b/.test(drawing)) return ['cue', 'readout'];
  if (material.test(drawing) && !p.draw.includes('ribbon')) return ['physical', 'material'];
  if (p.kind.includes('ribbon') && p.motion?.startsWith('moves')) return ['physical', 'moving-ribbon'];
  if (/\b(cables?|hinges?|vents?|nozzles?|hulls?|windows?|lamp bulbs?|eyelids?|slipstream|strands?|jets?|blots?|ink|scuffs?|scratches?|curtains?|cloud banks?|sky|horizon|sun|moon|canopy|lenses|pistons?|gears?)\b/.test(n)) return ['physical', 'structure'];
  if (ring && !/^(water|liquid|weather|cosmic)$/.test(category) &&
      /\b(reactive|onboarding|accessibility|feedback|scan|beacon|respawn|victory|graze|retry|jump pad|pulse|ping|echo|hearing|shockwave|hit|impact|signal)\b/.test(words(id))) return ['cue', 'signal-ring'];
  if (p.flags?.includes('warp')) return ['physical', 'distortion'];
  if (/^(water|liquid|weather|nature|smoke|fire|earth|ice|wind|lightning|projectile|beam|slash|trail|vehicle|destruction)$/.test(category)
      && !ring && !burst && p.kind.includes('shape')) return ['physical', 'scene-shape'];
  // Retain ambiguous parts when removing stylistic layers. Report them separately, never as confident decisions.
  return ['physical', 'undecided'];
}

export function assignRoles(id, ev, objects, hash) {
  const roles = Object.create(null), by = Object.create(null);
  for (const name of drawnParts(ev)) [roles[name], by[name]] = decideRole(id, name, ev.parts[name], objects.includes(name));
  const undecided = Object.keys(by).filter((name) => by[name] === 'undecided');
  return { v: 1, id, src: { [effectFile(id)]: hash }, roles, by, ...(undecided.length ? { undecided } : {}) };
}

async function main(args) {
  const cmd = args.shift();
  const at = args.indexOf('--root');
  const root = at < 0 ? ROOT : resolve(args.splice(at, 2)[1]);
  const write = args.includes('--write');
  const plain = args.filter((s) => !s.startsWith('--'));
  const live = new Set(effectIds(root));
  if (!['seed', 'check'].includes(cmd) || (write && cmd !== 'seed') || plain.some((id) => !live.has(id)) ||
      args.some((s) => s.startsWith('--') && !['--json', '--write'].includes(s))) {
    console.error('usage: node tools/roles.mjs seed|check [effect ids] [--root <library>] [--json] [--write (seed only)]');
    return 2;
  }
  const ids = plain.length ? [...new Set(plain)] : [...live];
  const totals = { effects: ids.length, records: 0, missing: 0, parts: 0, decided: 0, roles: Object.fromEntries(PART_ROLES.map((r) => [r, 0])), by: Object.create(null), undecided: [], bad: [] };
  const dir = join(root, 'registry', 'roles');
  if (cmd === 'check' && !plain.length && existsSync(dir)) {
    for (const file of readdirSync(dir)) if (file.endsWith('.json') && !live.has(file.slice(0, -5))) totals.bad.push(`${file}: no effect`);
  }
  for (const id of ids) {
    const path = join(root, rolesFile(id));
    if (cmd === 'check' && !existsSync(path)) { totals.missing += 1; continue; }
    const file = effectFile(id), hash = fileHash(root, file);
    const def = await loadDef(id, root);
    const ev = await partEvidence(id, { root, def });
    const parts = drawnParts(ev);
    if (ev.errors.length) { totals.bad.push(`${id}: ${ev.errors.join('; ')}`); continue; }
    let result;
    if (cmd === 'seed') {
      const tags = readJsonOr(join(root, tagsFile(id)));
      const tagged = tags?.id === id && tags.src?.[file] === hash && Array.isArray(tags.objects) ? tags.objects : [];
      const record = assignRoles(id, ev, def.objects ?? tagged, hash);
      const problems = roleProblems(record, id, file, hash, parts);
      if (write && !problems.length) {
        const text = recordText(record);
        if (!existsSync(path) || readFileSync(path, 'utf8') !== text) {
          mkdirSync(dirname(path), { recursive: true });
          writeFileSync(path, text);
        }
      }
      result = { ...record, problems };
    } else result = readRoles(root, file, { parts, hash });
    if (result.problems.length) { totals.bad.push(`${id}: ${result.problems.join('; ')}`); continue; }
    totals.records += 1;
    for (const [name, role] of Object.entries(result.roles)) {
      const rule = result.by[name];
      totals.parts += 1;
      totals.roles[role] += 1;
      totals.by[rule] = (totals.by[rule] ?? 0) + 1;
      if (rule === 'undecided') totals.undecided.push({ id, name, evidence: ev.parts[name].line });
      else totals.decided += 1;
    }
  }
  if (args.includes('--json')) console.log(JSON.stringify(totals, null, 2));
  else {
    for (const problem of totals.bad) console.error(problem);
    console.log(`${ids.length} effects: ${totals.records} records ${cmd === 'check' ? 'checked' : write ? 'up to date' : '(dry run)'}, ${totals.missing} missing, ${totals.bad.length} with problems`);
    console.log(`${totals.parts} parts: ${totals.decided} decided, ${totals.undecided.length} undecided (provisional physical; --json lists them)`);
    console.log(`roles ${JSON.stringify(totals.roles)}\nrules ${JSON.stringify(totals.by)}`);
  }
  return totals.bad.length ? 1 : 0;
}

if (import.meta.filename === process.argv[1]) process.exitCode = await main(process.argv.slice(2));
