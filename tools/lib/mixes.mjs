// Two gate checks on looks a game makes without writing a theme or an element by hand, and on the ready-made restyles
// every effect declares:
//   mix-holds          the effect under mixes of two named themes, under generated styles and, when it is elemental,
//                      under generated and mixed elements (core/mix.ts). A game that installs one plays every effect
//                      in it, so each look must build without a warning, stay finite and in bounds, play the same
//                      twice, end, and stay clearly visible over dark and light, as under the named themes.
//   variants-visible   each named variant clearly visible in neon over dark, and over a light background in neon and
//                      toon: a variant's own colours can vanish over light where the plain effect's do not.
// "Clearly visible" is the visible-everywhere rule of tools/lib/look.mjs (unseenWhy), measured in the browser by
// tools/check.mjs; the rest of mix-holds is frame data, measured here in Node by tools/lib/behave.mjs.
import { elementFrom, mixElements, mixThemes, themeFrom } from '../../core/mix.ts';
import { ELEMENTS } from '../../elements/index.ts';
import { THEMES } from '../../themes/index.ts';
import { LIMITS, unseenWhy } from './look.mjs';
import { drawnIn } from './takes.mjs';

/**
 * The looks mix-holds plays. `styles` are themeFrom seeds picked across the generator's families: soft glows (40,
 * 12), a middle edge near the soft/flat line (27), flat inked ones (17, and 36, a low-glow style where small-particle
 * effects were seen to read faint) and a pixel one (13). `elements` are elementFrom seeds; 7 is a pale ("ghost") one.
 * `mixed` are mixes of two named elements. Each element is played in one named theme, in turn, so a failure points at
 * the element and not at a style. `moments` are the shares of the run compared for determinism.
 */
export const MIXES = {
  at: [0.25, 0.5, 0.75],
  styles: [12, 13, 17, 27, 36, 40],
  elements: [4, 7, 9],
  mixed: [['fire', 'water', 0.5], ['holy', 'shadow', 0.25]],
  moments: [0.1, 0.25, 0.5, 0.75, 0.97],
};

/** Where each variant is measured: the gate's reference look, and the two light-background looks visible-everywhere uses. */
export const VARIANT_LOOKS = [
  { key: 'dark', theme: 'neon', bg: 'dark' },
  { key: 'light', theme: 'neon', bg: 'light' },
  { key: 'toon-light', theme: 'toon', bg: 'light' },
];

const fault = (error) => (error instanceof Error ? error.message : String(error));
const pct = (v) => `${(v * 100).toFixed(1)}%`;

/** Every look mix-holds plays for this effect: { name, theme, element }. Themes and elements are plain data. */
export function mixLooks(def) {
  const looks = [];
  THEMES.forEach((a, i) => {
    for (const b of THEMES.slice(i + 1)) for (const t of MIXES.at) looks.push({ name: `${a.id}~${b.id} ${t}`, theme: mixThemes(a, b, t), element: null });
  });
  for (const seed of MIXES.styles) looks.push({ name: `style ${seed}`, theme: themeFrom(seed, THEMES), element: null });
  if (def.elemental === true) {
    const named = (id) => ELEMENTS.find((e) => e.id === id) ?? ELEMENTS[0];
    const elements = [
      ...MIXES.elements.map((seed) => ({ name: `element ${seed}`, element: elementFrom(seed) })),
      ...MIXES.mixed.map(([a, b, t]) => ({ name: `${a}~${b} ${t}`, element: mixElements(named(a), named(b), t) })),
    ];
    elements.forEach((e, k) => {
      const theme = THEMES[k % THEMES.length];
      looks.push({ name: `${e.name} in ${theme.id}`, theme, element: e.element });
    });
  }
  return looks;
}

/** How many looks of each kind, in words, for a check's detail. */
function lookKinds(def) {
  const pairs = (THEMES.length * (THEMES.length - 1)) / 2;
  const elements = def.elemental === true ? MIXES.elements.length + MIXES.mixed.length : 0;
  return `${pairs * MIXES.at.length} mixes of two named themes at ${MIXES.at.join(', ')}, ${MIXES.styles.length} generated styles${elements > 0 ? ` and ${elements} generated or mixed elements` : ''}`;
}

/**
 * Play one look as a game's theme and element, frame by frame at 60 a second through the standard run (a cyclic
 * effect stopped where the gate stops it), then 0.2 s more: what it warned, whether every frame was finite, how far it
 * reached, whether it drew, a fingerprint at each compared moment, and whether it had ended.
 */
function playLook(def, h, look) {
  const s = h.stage(def, { theme: look.theme, element: look.element });
  const { stopAt, total } = h.span(def);
  const want = new Set(MIXES.moments.map((f) => Math.round((total * f) / h.STEP)));
  const out = { at: [], bad: 0, reach: 0, drew: 0, warnings: s.log.warnings, empty: false };
  let stopped = !Number.isFinite(stopAt);
  for (let i = 1; s.vfx.time < total - h.STEP; i += 1) {
    s.vfx.update(h.STEP);
    if (!stopped && s.vfx.time >= stopAt) {
      s.handle.stop();
      stopped = true;
    }
    const frame = s.vfx.frame();
    const m = h.measure(frame, def.center);
    out.bad += m.bad;
    out.reach = Math.max(out.reach, m.reach);
    out.drew += drawnIn(m);
    if (want.has(i)) out.at.push(h.digest(frame));
  }
  while (s.vfx.time < total + 0.2) s.vfx.update(h.STEP);
  out.empty = s.vfx.active === 0;
  return out;
}

/**
 * The frame-data half of mix-holds, run by tools/lib/behave.mjs: every look twice. Bounds are those of in-bounds at
 * default parameters (extent x 1.3). Returns { looks, reach, limit, problems, silent }, judged with the pictures by
 * mixVerdict; `silent` names the looks that draw nothing, which their pictures need not say again.
 */
export function mixOffline(def, h) {
  const limit = def.extent * 1.3;
  const looks = mixLooks(def);
  const problems = [];
  const silent = [];
  let reach = 0;
  for (const look of looks) {
    let a;
    let b;
    try {
      a = playLook(def, h, look);
      b = playLook(def, h, look);
    } catch (error) {
      problems.push(`${look.name} throws: ${fault(error)}`);
      continue;
    }
    reach = Math.max(reach, a.reach);
    if (a.warnings.length > 0) problems.push(`${look.name} warns: ${a.warnings[0]}`);
    if (a.bad > 0) problems.push(`${look.name} draws ${a.bad} number(s) that are not finite or out of range`);
    if (!(a.reach <= limit)) problems.push(`${look.name} reaches ${a.reach.toFixed(2)}, past extent ${def.extent} x 1.3 = ${limit.toFixed(2)}`);
    if (!(a.drew > 0)) {
      problems.push(`${look.name} draws nothing`);
      silent.push(look.name);
    }
    if (!a.empty) problems.push(`${look.name} is still playing 0.2s after its end${h.cyclic ? ' and stop()' : ''}`);
    const moved = MIXES.moments.filter((_, i) => a.at[i] !== b.at[i]);
    if (moved.length > 0) problems.push(`${look.name} played twice draws other frames at ${moved.map((f) => `${Math.round(f * 100)}%`).join(', ')} of its run`);
  }
  return { looks: looks.length, reach: Number(reach.toFixed(3)), limit: Number(limit.toFixed(3)), problems, silent };
}

/** The pictures mix-holds measures: each look over the effect's dark background (`dark`) and over light. */
export function mixJobs(def, dark) {
  return mixLooks(def).flatMap((look) => [dark, 'light'].map((bg) => ({
    look: look.name, bg,
    // The stage takes a theme or an element only by id, so a made one is given as this play's own (Styling.theme,
    // PlayOptions.element): the core draws it with its own edge, outline, pixel size, frame rate and colours.
    variant: { effect: def.id, theme: 'neon', bg, style: look.element ? { theme: look.theme, element: look.element } : { theme: look.theme } },
  })));
}

const num = (v) => typeof v === 'number' && Number.isFinite(v);
const cyclic = (def) => def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';

/**
 * How long a variant plays, in seconds of the measured run: a variant with its own speed or start delay (Styling.speed,
 * delay) ends sooner or later than the plain effect, and its frames past its end are not frames it could be seen in.
 * A cyclic effect is stopped where the gate stops it (as tools/stage/stage.ts does), then runs its release.
 */
export function runOf(def, style) {
  const speed = num(style?.speed) ? Math.min(10, Math.max(0.1, style.speed)) : 1;
  const delay = num(style?.delay) ? Math.min(60, Math.max(0, style.delay)) : 0;
  if (!cyclic(def)) return delay + def.duration / speed;
  return Math.max(def.duration * 2, 1.2) + (def.release ?? 0.3) / speed;
}

/** The pictures variants-visible measures: each named variant in each of VARIANT_LOOKS (dark is mid grey for a whole-screen effect). */
export function variantJobs(def, dark) {
  return Object.keys(def.variants ?? {}).flatMap((name) => VARIANT_LOOKS.map((v) => ({
    name, key: v.key, theme: v.theme, bg: v.bg === 'dark' ? dark : v.bg, run: runOf(def, def.variants[name]),
    variant: { effect: def.id, theme: v.theme, bg: v.bg === 'dark' ? dark : v.bg, style: { variant: name } },
  })));
}

/**
 * A measured picture cut down to what the verdicts read, with the visible-everywhere reason it is not seen ('' if
 * seen). `frames` is how many of its frames lie inside its run (all, by default): seen in too few is judged on those.
 */
export const seenOf = (r, frames = r.coverage.length) => ({ peak: r.peakCoverage, why: unseenWhy({ peakCoverage: r.peakCoverage, coverage: r.coverage.slice(0, Math.max(1, frames)) }) });

/**
 * Whether a look measured at fewer than 60 frames a second is near enough the visible line, or past it, to be measured
 * again at 60: a few frames a second can miss a short peak. Measured on the 12 effects, 603 of 604 looks and variants
 * got the same verdict at 24 frames a run as at 60 a second; the one that did not was 1.45% at 8 a second and 2.47% at 60.
 */
export function doubtful(r, frames = r.coverage.length) {
  const kept = r.coverage.slice(0, Math.max(1, frames));
  const share = kept.filter((c) => c >= LIMITS.seenCoverage).length / kept.length;
  return r.peakCoverage < 2 * LIMITS.peakCoverage || share < 1.5 * LIMITS.seenShare;
}

/**
 * mix-holds: the frame-data half (mixOffline; null when it could not run) and the measured pictures (rows of
 * { look, bg, peak, why }; null when the pictures were not measured). `named` is the effect's faintest peak coverage
 * under the named themes, so a reader can tell a generated look that is faint from an effect that is faint anyway.
 * Returns { ok, detail, numbers }; tools/check.mjs gives the level.
 */
export function mixVerdict(def, offline, rows, named) {
  if (!offline) return { ok: false, detail: 'the frame-data half did not run (see the checks before it)', numbers: {} };
  const silent = new Set(offline.silent ?? []);
  const unseen = (rows ?? []).filter((r) => r.why !== '' && !silent.has(r.look));
  const problems = [...offline.problems, ...unseen.map((r) => `${r.look} on ${r.bg}: ${r.why}`)];
  const faintest = (rows ?? []).reduce((w, r) => (w === null || r.peak < w.peak ? r : w), null);
  const numbers = {
    looks: offline.looks, problems: problems.length, reach: offline.reach,
    ...(faintest ? { faintest: { look: faintest.look, bg: faintest.bg, peak: Number(faintest.peak.toFixed(4)) } } : {}),
    ...(rows ? { peaks: Object.fromEntries(rows.map((r) => [`${r.look} ${r.bg}`, Number(r.peak.toFixed(4))])) } : {}),
  };
  const against = named === undefined ? '' : ` (its faintest named theme: ${pct(named)})`;
  const besides = named === undefined ? '' : `; its faintest named theme is at ${pct(named)}`;
  const seen = rows
    ? faintest ? `; over dark and light each is clearly visible, the faintest ${faintest.look} on ${faintest.bg} at ${pct(faintest.peak)}${against}` : ''
    : '; its pictures were not measured';
  if (problems.length === 0) {
    return { ok: true, numbers, detail: `${offline.looks} looks (${lookKinds(def)}) build without a warning, stay finite and within ${offline.reach.toFixed(2)} of extent x 1.3 = ${offline.limit.toFixed(2)}, play the same twice and end empty${seen}` };
  }
  const visibility = unseen.length > 0 ? ` (visible means at least ${LIMITS.peakCoverage * 100}% of the picture changed, in at least ${LIMITS.seenShare * 100}% of its frames, as visible-everywhere asks${besides})` : '';
  return { ok: false, numbers, detail: `of ${offline.looks} looks (${lookKinds(def)}) played over dark and light: ${problems.slice(0, 8).join('; ')}${problems.length > 8 ? `; and ${problems.length - 8} more` : ''}${visibility}` };
}

/**
 * variants-visible: rows of { name, key, theme, bg, peak, why }, one per variant and VARIANT_LOOKS entry. A variant
 * not clearly visible over light but visible over dark has colours that vanish over light; one faint over dark too is
 * faint everywhere. Returns { ok, detail, numbers }; tools/check.mjs gives the level.
 */
export function variantsVerdict(def, rows) {
  const names = Object.keys(def.variants ?? {});
  if (names.length === 0) return { ok: true, detail: 'declares no variants', numbers: {} };
  const numbers = Object.fromEntries(names.map((name) => [name, Object.fromEntries(rows.filter((r) => r.name === name).map((r) => [r.key, Number(r.peak.toFixed(4))]))]));
  const lines = [];
  for (const name of names) {
    const mine = rows.filter((r) => r.name === name);
    const bad = mine.filter((r) => r.why !== '');
    if (bad.length === 0) continue;
    const dark = mine.find((r) => r.key === 'dark');
    const where = bad.map((r) => `${r.theme} on ${r.bg}: ${r.why}`).join(', ');
    // Under half its dark peak over light: its colours vanish there. Otherwise it is small, and only just under the line.
    const lightest = Math.min(...bad.map((r) => r.peak));
    const over = dark && dark.why === '' ? (lightest < dark.peak / 2 ? 'its colours vanish there' : 'it is a little fainter there and only just clear over dark') : '';
    lines.push(over ? `${name} is clear over ${dark.bg} (${pct(dark.peak)}) but not over light, ${over}: ${where}` : `${name} is faint over dark too: ${where}`);
  }
  if (lines.length === 0) {
    const faintest = rows.reduce((w, r) => (w === null || r.peak < w.peak ? r : w), null);
    return { ok: true, numbers, detail: `each of ${names.length} variants is clearly visible in neon over its background and over light, and in toon over light; the faintest ${faintest.name} in ${faintest.theme} on ${faintest.bg} at ${pct(faintest.peak)}` };
  }
  return { ok: false, numbers, detail: `${lines.join('; ')} (visible means at least ${LIMITS.peakCoverage * 100}% of the picture changed, in at least ${LIMITS.seenShare * 100}% of its frames, as visible-everywhere asks). Give the variant colours, a blend and a glow that read over a light background` };
}
