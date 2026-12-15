// The individual proofs tools/hosts-check.mjs runs against one example game. Each returns plain data with an `ok`.
import { compareLogs, cyclic, effectDef, expectCallbacks, stepPlan } from './hosts-expect.mjs';

/** The effects every host is proven with: one of each kind of thing the core draws or does. */
export const SPREAD = [
  'impact.hit-spark', 'explosion.blast', 'slash.arc', 'pickup.coin', 'projectile.bolt', 'heal.aura', 'weather.rain',
  'transition.iris', 'lightning.strike', 'signature.gravity-of-sparks',
];
export const THEME_IDS = ['neon', 'toon', 'pixel'];
export const VIEW = { width: 600, height: 400 };

/**
 * Pass marks for the pixel comparison, per kind of host. Hosts drawn by the same WebGL2 renderer as the reference
 * (the overlay hosts and the Canvas 2D bridge) should match it to rounding: any misplacement of even one pixel shows up
 * as several tenths of a percent of pixels over 16, so the mark is tight. The three.js hosts draw with three's own
 * renderer from the same shader sources; their mark is the one tools/compare3.mjs already holds that renderer to.
 */
export const TOLERANCE = {
  gl2: { mad: 0.25, over16: 0.0005, why: 'same WebGL2 renderer as the reference; only compositing rounding may differ' },
  // Set from measurement: the worst three.js frame is a full-screen flash tint 1 to 3 levels off (mean 0.94) and at most
  // 0.05% of pixels over 16; a picture one frame late has 0.9% over 16, so 0.3% passes the first and fails the second.
  three: { mad: 1.5, over16: 0.003, why: 'three.js renderer: its own shaders, so rounding and edge pixels differ from WebGL2' },
};
export const toleranceOf = (target) => (target.id.startsWith('three') ? TOLERANCE.three : TOLERANCE.gl2);

export const stopAtOf = (def) => (cyclic(def) ? Math.max(def.duration * 2, 1.2) : Infinity);

/** Moments compared: early, middle and late in a one-shot; inside the loop twice and once in the release for cyclic effects. */
export function moments(def, quick = false) {
  const r = (x) => Math.round(x * 1e4) / 1e4;
  const all = cyclic(def)
    ? [def.duration * 0.6, def.duration * 1.3, stopAtOf(def) + (def.release ?? 0.3) * 0.4]
    : [def.duration * 0.15, def.duration * 0.45, def.duration * 0.75];
  return (quick ? [all[1]] : all).map(r);
}

/** The screen point where the effect's own centre lands in the middle of the view, as tools/stage/stage.ts frames it. */
export function screenPoint(def, unit) {
  const c = def.center ?? [0, 0];
  return { x: VIEW.width / 2 - c[0] * unit, y: VIEW.height / 2 + c[1] * unit };
}

const maxOf = (a) => Math.max(...a);

/** Play `id` in the game at screen point `p` (through the game's own inverse camera) and seek to `t`. */
async function stage(game, id, p, t) {
  const def = effectDef(id);
  await game.call('reset');
  const w = await game.call('world', p.x, p.y);
  const played = await game.call('play', id, { ...w, seed: 1, text: '+25', rotation: 0 });
  const stopAt = stopAtOf(def);
  if (t > stopAt) {
    await game.call('seek', stopAt);
    await game.call('stop', played.index);
  }
  await game.call('seek', t);
  return played;
}

/** The pixel comparison: each effect at each moment, in the game and in the reference host, over the plain background. */
export async function pixels(game, ref, { theme, effects, quick, reduced = false, tag = '' }) {
  const info = await game.call('info');
  const tol = toleranceOf(game.target);
  const rows = [];
  for (const id of effects) {
    const def = effectDef(id);
    const p = screenPoint(def, info.options.unit);
    const keys = [];
    let worst = null;
    for (const t of moments(def, quick)) {
      await stage(game, id, p, t);
      const eng = await game.shot();
      const spec = {
        effect: id, theme, seed: 1, text: '+25', x: p.x, y: p.y, unit: info.options.unit, groundSquash: info.options.groundSquash,
        reduced, t, stopAt: stopAtOf(def), width: VIEW.width, height: VIEW.height,
      };
      const refShot = await ref.shot(spec);
      const key = `${game.target.id}|${tag}|${theme}|${id}|${t}`;
      const s = await ref.run('compare', { ref: refShot, eng, key, label: `${t.toFixed(2)}s` });
      keys.push(key);
      const m = maxOf(s.mad);
      if (!worst || m > worst.mad || s.over16 > worst.over16) worst = { t, mad: m, over16: s.over16, max: s.max, footprint: s.footprint };
    }
    const ok = worst !== null && worst.mad <= tol.mad && worst.over16 <= tol.over16;
    rows.push({ effect: id, theme, tag, ...worst, ok, keys });
  }
  return rows;
}

/**
 * A control for the pixel comparison itself: the same game picture must pass against the matching reference and fail
 * against a reference one frame later and one 2 px to the side. Without it, a comparison that always passes (two empty
 * pictures, the wrong image compared) would look like a perfect match.
 */
export async function sensitivity(game, ref, { theme }) {
  const info = await game.call('info');
  const tol = toleranceOf(game.target);
  const id = 'explosion.blast';
  const def = effectDef(id);
  const p = screenPoint(def, info.options.unit);
  const t = Math.round(def.duration * 0.3 * 1e4) / 1e4;
  await stage(game, id, p, t);
  const eng = await game.shot();
  const base = {
    effect: id, theme, seed: 1, text: '+25', x: p.x, y: p.y, unit: info.options.unit, groundSquash: info.options.groundSquash,
    reduced: false, t, stopAt: stopAtOf(def), width: VIEW.width, height: VIEW.height,
  };
  const rows = [];
  for (const [name, spec, shouldPass] of [
    ['matching reference', base, true],
    ['reference one frame later', { ...base, t: t + 1 / 60 }, false],
    ['reference 2 px to the right', { ...base, x: p.x + 2 }, false],
  ]) {
    const s = await ref.run('compare', { ref: await ref.shot(spec), eng });
    const m = maxOf(s.mad);
    const passes = m <= tol.mad && s.over16 <= tol.over16;
    rows.push({ control: name, mad: +m.toFixed(3), over16Pct: +(s.over16 * 100).toFixed(3), comparisonPasses: passes, ok: passes === shouldPass });
  }
  return { rows, ok: rows.every((r) => r.ok) };
}

/** The camera the two-ways check uses: scrolled, zoomed and turned, so every term of the map is non-trivial. */
export const TWO_WAYS_CAMERA = { x: 40, y: -20, zoom: 1.5, rotation: 0.3 };
export const TWO_WAYS_TOLERANCE = { mad: 0.05, over16: 0.0005 };

/**
 * transformFrame (the Canvas 2D bridge's camera) against the camera in the projection (the overlay's), drawn by the
 * same renderer in the reference page: each effect, theme and moment through TWO_WAYS_CAMERA.
 */
export async function cameraTwoWays(ref, { themes, effects, quick, unit, groundSquash }) {
  const rows = [];
  for (const theme of themes) {
    for (const id of effects) {
      const def = effectDef(id);
      const p = screenPoint(def, unit);
      let worst = null;
      let worstBridge = null;
      for (const t of moments(def, quick)) {
        const r = await ref.run('cameraTwoWays', {
          effect: id, theme, seed: 1, text: '+25', sx: p.x, sy: p.y, unit, groundSquash, reduced: false, t,
          stopAt: stopAtOf(def), width: VIEW.width, height: VIEW.height, camera: TWO_WAYS_CAMERA,
        });
        if (!worst || r.frame.mad > worst.mad || r.frame.over16 > worst.over16) worst = { t, ...r.frame };
        if (!worstBridge || r.bridge.mad > worstBridge.mad || r.bridge.over16 > worstBridge.over16) worstBridge = { t, ...r.bridge };
      }
      const pass = (w) => w.mad <= TWO_WAYS_TOLERANCE.mad && w.over16 <= TWO_WAYS_TOLERANCE.over16 && w.footprint > 0;
      rows.push({
        effect: id, theme, footprintPct: +(worst.footprint * 100).toFixed(2),
        frameMad: +worst.mad.toFixed(4), frameOver16Pct: +(worst.over16 * 100).toFixed(4), frameOk: pass(worst),
        bridgeAt: worstBridge.t, bridgeMad: +worstBridge.mad.toFixed(4), bridgeOver16Pct: +(worstBridge.over16 * 100).toFixed(4), bridgeOk: pass(worstBridge),
        ok: pass(worst),
      });
    }
  }
  return rows;
}

/** Is a reduced-motion picture really different from the full one? Guards the reduced comparison against a no-op. */
export async function differs(ref, spec) {
  const a = await ref.shot({ ...spec, reduced: true });
  const b = await ref.shot({ ...spec, reduced: false });
  const s = await ref.run('compare', { ref: a, eng: b });
  return { over16: s.over16, mad: maxOf(s.mad) };
}

// ---------------------------------------------------------------- chains, groups, restyles, follow, floor, clip

/** Play options that keep the game's camera still, so the picture is OpenVFX's alone. */
const CALM = { shake: 0, zoom: 0, hitstop: 0 };
const MID = { x: VIEW.width / 2, y: VIEW.height / 2 };
/**
 * The step for scripts that run the clock with update(). A power of two, so the clock adds it up exactly from any
 * start: with 1/60 a game and the reference, whose clocks start at different times, round differently, and an effect
 * that ends exactly on a step (a 1.15 s blast after a 0.15 s wait) ended one step apart in the two.
 */
const DT = 1 / 64;
/** A guard passes when leaving the feature out changes more than this share of the reference picture. */
const GUARD_OVER16 = 0.001;

/**
 * Scripts (tools/stage/hosts-script.ts) in screen pixels of the reference view, played in the game through the
 * player its host hands it, at the same world points. `build(flags)` makes the script; each guard leaves one thing
 * out, and the reference picture must change, or matching it would prove nothing. `camera`: the 2D game's camera for
 * the case (the reference has none, so a clip area must follow the world, not the screen). `expect`: what the script
 * reports at the picture; `more`: steps after it, and what it must report at their end.
 */
export const CUSTOM_CASES = [
  {
    name: 'compose: two effects under one shared style',
    build: ({ style = true, second = true } = {}) => [
      {
        do: 'compose',
        steps: [
          { effect: 'impact.hit-spark', seed: 1 },
          ...(second ? [{ effect: 'pickup.coin', seed: 2, text: '+25', x: MID.x + 60, y: MID.y - 40 }] : []),
        ],
        shared: { x: MID.x, y: MID.y, rotation: 0, ...CALM, ...(style ? { hue: 140, scale: 1.3 } : {}) },
      },
      { do: 'seek', t: 0.2 },
    ],
    guards: [['the shared style', { style: false }], ['the second effect', { second: false }]],
    expect: (r) => r.alive[0] === true && r.active === 2,
  },
  {
    name: 'sequence: three steps, the chain restyled as it plays',
    // The picture is at 1.5 s: the blast (from 0.155 s, 1.15 s long) has ended and the coin after it has begun. Its
    // end falls between two steps, so when the coin starts does not hang on rounding.
    build: ({ restyle = true, third = true } = {}) => [
      {
        do: 'sequence',
        steps: [
          { effect: 'impact.hit-spark', seed: 1 },
          { effect: 'explosion.blast', seed: 2, after: 0.155, scale: 0.7 },
          ...(third ? [{ effect: 'pickup.coin', seed: 3, text: '+25' }] : []),
        ],
        shared: { x: MID.x, y: MID.y, rotation: 0, onEnd: 'count', ...CALM },
      },
      { do: 'step', dt: DT, n: 34 },
      ...(restyle ? [{ do: 'style', index: 0, changes: { hue: 200, saturation: 0.6 } }] : []),
      { do: 'step', dt: DT, n: 62 },
    ],
    guards: [['the restyle', { restyle: false }], ['the third step', { third: false }]],
    expect: (r) => r.alive[0] === true && r.ended === 0 && r.active === 1,
    more: { actions: [{ do: 'step', dt: DT, n: 64 }], expect: (r) => r.ended === 1 && r.alive[0] === false && r.active === 0 },
  },
  {
    name: 'handle.style while it plays',
    build: ({ restyle = true } = {}) => [
      { do: 'play', effect: 'explosion.blast', options: { x: MID.x, y: MID.y, seed: 1, rotation: 0, ...CALM } },
      { do: 'seek', t: 0.12 },
      ...(restyle ? [{ do: 'style', index: 0, changes: { colors: ['#40ff90', '#1060ff'], scale: 1.4, opacity: 0.85 } }] : []),
      { do: 'seek', t: 0.35 },
    ],
    guards: [['the restyle', { restyle: false }]],
    expect: (r) => r.alive[0] === true,
  },
  {
    name: 'follow(): rides a moving point',
    build: ({ follow = true } = {}) => [
      {
        do: 'play', effect: 'heal.aura',
        options: { x: MID.x - 90, y: MID.y, seed: 1, rotation: 0, ...CALM, ...(follow ? { followPath: [[0, MID.x - 90, MID.y], [0.4, MID.x + 90, MID.y + 40]] } : {}) },
      },
      { do: 'step', dt: DT, n: 20 },
    ],
    guards: [['follow()', { follow: false }]],
    expect: (r) => r.alive[0] === true,
  },
  {
    name: 'floor 30 px under the blast',
    build: ({ floor = true } = {}) => [
      { do: 'play', effect: 'explosion.blast', options: { x: MID.x, y: MID.y, seed: 1, rotation: 0, ...CALM, ...(floor ? { floor: { y: -30 } } : {}) } },
      { do: 'seek', t: 0.4 },
    ],
    guards: [['the floor', { floor: false }]],
    expect: (r) => r.alive[0] === true,
  },
  {
    name: 'clip box, game camera scrolled',
    camera: { x: 60, y: 40, zoom: 1 },
    build: ({ clip = true } = {}) => [
      { do: 'play', effect: 'explosion.blast', options: { x: MID.x, y: MID.y, seed: 1, rotation: 0, ...CALM, ...(clip ? { clip: { box: [MID.x - 50, MID.y - 60, 110, 90] } } : {}) } },
      { do: 'seek', t: 0.25 },
    ],
    guards: [['the clip', { clip: false }]],
    expect: (r) => r.alive[0] === true,
  },
  {
    name: 'clip circle, inverted, soft edge',
    build: ({ clip = true } = {}) => [
      { do: 'play', effect: 'explosion.blast', options: { x: MID.x, y: MID.y, seed: 1, rotation: 0, ...CALM, ...(clip ? { clip: { circle: [MID.x + 20, MID.y - 10, 45], invert: true, soft: 6 } } : {}) } },
      { do: 'seek', t: 0.25 },
    ],
    guards: [['the clip', { clip: false }]],
    expect: (r) => r.alive[0] === true,
  },
];

/**
 * A script from screen pixels into the game's coordinates, through the game's own inverse camera: points (x and y
 * together, and follow paths) as points, lengths (a floor's height, a clip circle's radius, a soft edge) by the
 * world length of a screen pixel, clip boxes by their corners.
 */
async function intoGame(game, actions) {
  const memo = new Map();
  const world = async (x, y) => {
    const key = `${x},${y}`;
    if (!memo.has(key)) memo.set(key, await game.call('world', x, y));
    return memo.get(key);
  };
  const c = await world(MID.x, MID.y);
  const r = await world(MID.x + 100, MID.y);
  const k = Math.hypot(r.x - c.x, r.y - c.y, (r.z ?? 0) - (c.z ?? 0)) / 100;
  const point = (w) => (w.z === undefined ? { x: w.x, y: w.y } : { x: w.x, y: w.y, z: w.z });
  const options = async (o) => {
    if (!o) return o;
    const out = { ...o };
    if (o.x !== undefined || o.y !== undefined) {
      if (o.x === undefined || o.y === undefined) throw new Error('a script point needs both x and y');
      Object.assign(out, point(await world(o.x, o.y)));
    }
    if (o.followPath) {
      out.followPath = [];
      for (const [t, x, y] of o.followPath) {
        const w = await world(x, y);
        out.followPath.push(w.z === undefined ? [t, w.x, w.y] : [t, w.x, w.y, w.z]);
      }
    }
    if (o.floor) out.floor = { ...o.floor, y: o.floor.y * k };
    if (o.clip) {
      const cl = { ...o.clip };
      if (cl.box) {
        const [x, y, w, h] = cl.box;
        const a = await world(x, y);
        const b = await world(x + w, y + h);
        cl.box = [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y)];
      }
      if (cl.circle) {
        const [x, y, radius] = cl.circle;
        const a = await world(x, y);
        cl.circle = [a.x, a.y, radius * k];
      }
      if (cl.soft !== undefined) cl.soft *= k;
      out.clip = cl;
    }
    return out;
  };
  const out = [];
  for (const a of actions) {
    if (a.do === 'play') out.push({ ...a, options: await options(a.options) });
    else if (a.do === 'sequence' || a.do === 'compose') {
      const steps = [];
      for (const s of a.steps) steps.push(await options(s));
      out.push({ ...a, steps, shared: await options(a.shared) });
    } else if (a.do === 'style') out.push({ ...a, changes: await options(a.changes) });
    else out.push(a);
  }
  return out;
}

const sameResult = (a, b) => a.ended === b.ended && a.active === b.active && JSON.stringify(a.alive) === JSON.stringify(b.alive);
const brief = (r) => `ended ${r.ended}, alive [${r.alive.join(',')}], active ${r.active}`;

/** PNG (base64) of the reference canvas, two frames after the script drew into it. */
async function refPicture(ref, rect) {
  await ref.page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const buf = await ref.page.screenshot({ clip: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }, type: 'png' });
  return buf.toString('base64');
}

/**
 * The reference outcome of a case (its picture, results and guards), the same for every host with the same player
 * options, so computed once. `pictures` false (3D hosts): no guards, as no picture is compared.
 */
const refCases = new Map();
async function referenceCase(ref, spec, c, pictures) {
  const key = JSON.stringify([spec, c.name, pictures]);
  const hit = refCases.get(key);
  if (hit) return hit;
  const run = async (actions, more = false) => {
    const r = await ref.run('script', { ...spec, actions, more });
    return { png: await refPicture(ref, r), result: r.result };
  };
  const want = await run(c.build());
  const after = c.more ? (await ref.run('script', { ...spec, actions: c.more.actions, more: true })).result : null;
  const guards = [];
  for (const [without, flags] of pictures ? c.guards : []) {
    const g = await run(c.build(flags));
    const s = await ref.run('compare', { ref: want.png, eng: g.png });
    guards.push({ without, over16: s.over16, ok: s.over16 > GUARD_OVER16 });
  }
  const out = { png: want.png, result: want.result, after, guards };
  refCases.set(key, out);
  return out;
}

/**
 * Chains and groups (the player's own sequence() and compose()), handle.style while playing, follow(), a floor and
 * clip areas, played through the player the game's host hands it: the picture against the reference host running the
 * same script in screen pixels, and what the script reports (onEnd calls, which handles are alive, how many plays run)
 * against the reference's. 3D hosts: the reports only (pictures in perspective: see three-flat). Rows for the sheet go
 * into `sheet`.
 */
export async function customised(game, ref, { theme, sheet = [] }) {
  const info = await game.call('info');
  const three3d = game.target.kind === '3d';
  const tol = toleranceOf(game.target);
  const home = three3d ? { x: 0, y: 0, zoom: 1, orbit: 0 } : { x: 0, y: 0, zoom: 1 };
  const spec = { theme, unit: info.options.unit, groundSquash: info.options.groundSquash, reduced: info.reduced, width: VIEW.width, height: VIEW.height };
  await game.call('scene', 'plain');
  await game.call('marker', null);
  const rows = [];
  for (const c of CUSTOM_CASES) {
    const problems = [];
    const want = await referenceCase(ref, spec, c, !three3d);
    await game.call('reset');
    await game.call('camera', !three3d && c.camera ? c.camera : home);
    let got = null;
    let after = null;
    try {
      got = await game.call('script', await intoGame(game, c.build()));
    } catch (error) {
      problems.push(`script failed in the game: ${String(error?.message ?? error).split('\n')[0]}`);
    }
    let picture = 'n/a (3D)';
    if (got) {
      if (!sameResult(got, want.result)) problems.push(`game reports ${brief(got)}, reference ${brief(want.result)}`);
      if (!c.expect(want.result)) problems.push(`reference reports ${brief(want.result)}, not what the case expects`);
      if (!three3d) {
        const key = `${game.target.id}|custom|${theme}|${c.name}`;
        const s = await ref.run('compare', { ref: want.png, eng: await game.shot(), key, label: c.name.split(':')[0] });
        const m = maxOf(s.mad);
        picture = { mad: +m.toFixed(3), over16Pct: +(s.over16 * 100).toFixed(3), max: s.max };
        if (!(m <= tol.mad && s.over16 <= tol.over16)) problems.push(`picture differs from the reference: mad ${m.toFixed(3)}, ${(s.over16 * 100).toFixed(3)}% over 16`);
        sheet.push({ label: `custom · ${c.name.split(':')[0]}`, keys: [key] });
      }
      if (c.more) {
        after = await game.call('script', await intoGame(game, c.more.actions));
        if (!sameResult(after, want.after)) problems.push(`after more steps the game reports ${brief(after)}, reference ${brief(want.after)}`);
        if (!c.more.expect(want.after)) problems.push(`after more steps the reference reports ${brief(want.after)}, not what the case expects`);
      }
    }
    for (const g of want.guards) if (!g.ok) problems.push(`guard: leaving out ${g.without} changes only ${(g.over16 * 100).toFixed(3)}% of the reference`);
    rows.push({
      case: c.name, picture, reports: got ? brief(got) : '-', after: after ? brief(after) : '-',
      guards: three3d ? 'n/a (3D)' : want.guards.map((g) => `without ${g.without}: ${(g.over16 * 100).toFixed(2)}%`).join('; '),
      problems, ok: problems.length === 0,
    });
  }
  await game.call('camera', home);
  await game.call('reset');
  return rows;
}

/** Sound, soundStop, feel and signal: the game's record against the core run in Node, and the game's camera reaction. */
export async function callbacks(game, { theme, effects }) {
  const info = await game.call('info');
  const rows = [];
  for (const id of effects) {
    await game.call('reset');
    const base = (await game.call('info')).base;
    const w = await game.call('world', VIEW.width / 2, VIEW.height / 2);
    const where = { ...w, seed: 1, text: '+25', rotation: 0 };
    const plan = stepPlan(id);
    const played = await game.call('play', id, where);
    await game.call('step', plan.dt, plan.first);
    if (plan.stop) {
      await game.call('stop', played.index);
      await game.call('step', plan.dt, plan.after);
    }
    const feel = await game.call('feel');
    const got = await game.call('log');
    const want = expectCallbacks({ effect: id, theme, options: info.options, reduced: info.reduced, base, where, plan });
    const problems = compareLogs(got, played.id, want.log, want.id);
    const wantShake = want.log.some((e) => e.kind === 'feel' && e.shake > 0);
    const wantStop = want.log.some((e) => e.kind === 'feel' && e.hitstop > 0);
    if (wantShake !== feel.shake > 0) problems.push(`game camera shake ${feel.shake.toFixed(3)}, expected ${wantShake ? 'some' : 'none'}`);
    if (wantStop !== feel.hitstop) problems.push(`game hit-stop ${feel.hitstop}, expected ${wantStop}`);
    const loopSound = want.log.find((e) => e.kind === 'sound' && e.loop);
    if (loopSound && !got.some((e) => e.kind === 'soundStop' && e.id === played.id)) problems.push('looping sound was not stopped');
    rows.push({
      effect: id, theme, reduced: info.reduced, calls: got.length,
      names: got.map((e) => `${e.kind === 'feel' ? `feel(${(e.shake ?? 0).toFixed(2)},${e.hitstop}ms)` : `${e.kind}:${e.name}`}@${e.t.toFixed(3)}`).join(' '),
      shake: +feel.shake.toFixed(3), hitstop: feel.hitstop, problems, ok: problems.length === 0,
    });
  }
  return rows;
}

/**
 * The synth really plays and really stops a looping sound, and a click reaches the game through anything OpenVFX
 * laid over it. The click is synthetic, inside the headless page.
 */
export async function soundAndInput(game) {
  const r = await game.rect();
  const sx = 200;
  const sy = 150;
  const expect = await game.call('world', sx, sy);
  await game.page.mouse.click(r.x + sx, r.y + sy);
  await game.call('frames', 3);
  const got = await game.call('pointer');
  const pointerOk = got !== null && Math.abs(got.x - expect.x) < 0.01 && Math.abs(got.y - expect.y) < 0.01 && Math.abs((got.z ?? 0) - (expect.z ?? 0)) < 0.01;
  await game.page.waitForTimeout(200);
  await game.call('reset');
  const w = await game.call('world', VIEW.width / 2, VIEW.height / 2);
  const played = await game.call('play', 'weather.rain', { ...w, seed: 1 });
  await game.call('step', 1 / 60, 30);
  const playing = await game.call('voices');
  await game.call('stop', played.index);
  await game.call('step', 1 / 60, 3);
  await game.page.waitForTimeout(900);
  const after = await game.call('voices');
  const stopped = (await game.call('log')).some((e) => e.kind === 'soundStop' && e.id === played.id);
  await game.call('reset');
  return {
    input: { clicked: [sx, sy], world: got, expected: expect, ok: pointerOk },
    sound: { playingWhileLooping: playing, playingAfterStop: after, soundStopCalled: stopped, ok: playing >= 1 && after === 0 && stopped },
  };
}

const STATES_2D = [
  { name: 'base', camera: { x: 0, y: 0, zoom: 1 } },
  { name: 'scroll', camera: { x: 60, y: 40, zoom: 1 } },
  { name: 'zoom 1.5', camera: { x: 0, y: 0, zoom: 1.5 } },
  { name: 'scroll+zoom 0.75', camera: { x: -50, y: 30, zoom: 0.75 } },
  { name: 'resize 520x360', size: [520, 360], camera: { x: 0, y: 0, zoom: 1 } },
  { name: 'css stretch 1.25', size: [600, 400, 1.25], camera: { x: 0, y: 0, zoom: 1 }, overlayOnly: true },
  // Only for games whose camera rotates (not three-flat, whose camera this check does not roll).
  { name: 'rotate 0.3 + zoom 1.2', camera: { x: 20, y: -10, zoom: 1.2, rotation: 0.3 }, rotatesOnly: true },
];
const STATES_3D = [
  { name: 'base', camera: { x: 0, y: 0, zoom: 1, orbit: 0 } },
  { name: 'pan', camera: { x: 1.5, y: -1, zoom: 1, orbit: 0 } },
  { name: 'zoom 1.4', camera: { x: 0, y: 0, zoom: 1.4, orbit: 0 } },
  { name: 'orbit 40deg', camera: { x: 0, y: 0, zoom: 1, orbit: 0.7 } },
  { name: 'resize 520x360', size: [520, 360], camera: { x: 0, y: 0, zoom: 1, orbit: 0 } },
];

/**
 * Lands where the game placed it: a marker drawn by the engine and an effect played by OpenVFX at the same world
 * point, through camera scroll, zoom, orbit, resize and CSS stretching. The effect's offset from the marker must
 * scale with the view and nothing else, and its size must scale as the engine's own drawing does.
 * Measured here; judged by judgePlacement, which can hold a device-pixel-ratio-2 run against a ratio-1 base.
 */
export async function placement(game, ref, { only = null } = {}) {
  const three3d = game.target.kind === '3d';
  const all = three3d ? STATES_3D : STATES_2D;
  const states = all.filter((s) => (!s.overlayOnly || game.target.overlay || game.target.id === 'canvas2d')
    && (!s.rotatesOnly || game.target.rotates === true) && (!only || only.includes(s.name)));
  const effect = 'impact.hit-spark';
  await game.call('reset');
  await game.call('scene', 'plain');
  await game.call('camera', all[0].camera);
  const P = await game.call('world', VIEW.width / 2, VIEW.height / 2);
  const rows = [];
  for (const s of states) {
    await game.call('resize', ...(s.size ?? [VIEW.width, VIEW.height, 1]));
    await game.call('camera', s.camera);
    await game.call('marker', P);
    await game.call('reset');
    const without = await game.shot();
    await game.call('play', effect, { ...P, seed: 1, scale: 0.6, rotation: 0 });
    await game.call('seek', 0.1);
    const withFx = await game.shot();
    const m = await ref.run('measure', { with: withFx, without });
    const rects = await game.call('rects');
    // A CSS stretch makes everything bigger only where the engine draws a fixed game size scaled by CSS (Phaser, PixiJS
    // with autoDensity). The Canvas 2D page lays itself out at its CSS size, so stretching it shows more world instead.
    const css = game.target.cssScales === false ? 1 : s.size?.[2] ?? 1;
    rows.push({ name: s.name, zoom: s.camera.zoom, rotation: s.camera.rotation ?? 0, css, m, rects });
  }
  await game.call('resize', VIEW.width, VIEW.height, 1);
  await game.call('camera', all[0].camera);
  await game.call('marker', null);
  await game.call('reset');
  return { rows, P };
}

/** Judge placement rows against a base row. */
export function judgePlacement(rows, baseRow, { ratio = 1, baseRatio = 1, three3d = false } = {}) {
  const b = baseRow.m;
  const bw = b.effect.maxX - b.effect.minX + 1;
  const bmw = b.marker.maxX - b.marker.minX + 1;
  const v0 = [b.effect.cx - b.marker.cx, b.effect.cy - b.marker.cy];
  return rows.map((r) => {
    const { effect: e, marker: mk } = r.m;
    const found = e.count > 50 && mk.count > 4;
    const ew = e.maxX - e.minX + 1;
    const mw = mk.maxX - mk.minX + 1;
    // A rotated camera turns the boxes, so sizes come from areas (pixel counts) there instead of widths.
    const turn = r.rotation ?? 0;
    const markerScale = turn ? Math.sqrt(mk.count / b.marker.count) : mw / bmw;
    // 2D: the camera says how much bigger things get. 3D: perspective does, so the engine's marker is the yardstick.
    const k = three3d ? markerScale : (r.zoom * r.css * ratio) / baseRatio;
    const effectScale = turn ? Math.sqrt(e.count / b.effect.count) : ew / bw;
    // The effect's small offset from its anchor turns with the camera (y down, so a positive angle turns clockwise).
    const v = [Math.cos(turn) * v0[0] - Math.sin(turn) * v0[1], Math.sin(turn) * v0[0] + Math.cos(turn) * v0[1]];
    const off = [(e.cx - mk.cx) - k * v[0], (e.cy - mk.cy) - k * v[1]];
    const error = Math.hypot(off[0], off[1]);
    const scaleError = Math.abs(effectScale - k) / k;
    const limit = 1.5 + 0.02 * ew;
    const scaleLimit = three3d ? 0.15 : 0.08;
    let box = null;
    if (r.rects.overlay) {
      const c = r.rects.canvas;
      const o = r.rects.overlay;
      const dpr = ratio;
      const wantW = Math.round(c.width * dpr);
      const wantH = Math.round(c.height * dpr);
      // Within 0.05 CSS px: Chrome lays boxes out in 1/64 px units, and a computed width read back as text loses the last one.
      const near = (p, q) => Math.abs(p - q) < 0.05;
      box = {
        same: near(c.x, o.x) && near(c.y, o.y) && near(c.width, o.width) && near(c.height, o.height),
        buffer: r.rects.overlayBuffer, want: [wantW, wantH],
      };
      box.ok = box.same && box.buffer[0] === wantW && box.buffer[1] === wantH;
    }
    const ok = found && error <= limit && scaleError <= scaleLimit && (box === null || box.ok);
    return {
      state: r.name, ratio, expectedScale: +k.toFixed(3), effectScale: +effectScale.toFixed(3), markerScale: +markerScale.toFixed(3),
      offsetErrorPx: +error.toFixed(2), limitPx: +limit.toFixed(2), overlayBox: box ? (box.ok ? 'matches canvas' : `MISMATCH ${JSON.stringify(box)}`) : '-', ok,
    };
  });
}

/** Drawn above the game's sprites (2D), or occluded correctly by a box in front and not by a box behind (3D). */
export async function drawOrder(game, ref) {
  const three3d = game.target.kind === '3d';
  await game.call('reset');
  await game.call('scene', 'sprites');
  await game.call('marker', null);
  const B = await game.call('block');
  await game.call('showBlock', false);
  const noBlock = await game.shot();
  await game.call('showBlock', true);
  const sprites = await game.shot();
  const one = async (where, effect, t, scale) => {
    await game.call('reset');
    await game.call('play', effect, { ...where, seed: 1, scale, rotation: 0 });
    await game.call('seek', t);
    const both = await game.shot();
    await game.call('scene', 'plain');
    const plain = await game.shot();
    await game.call('scene', 'sprites');
    return ref.run('above', { sprites, noBlock, both, plain });
  };
  if (!three3d) {
    const r = await one(B, 'explosion.blast', 0.15, 0.6);
    await game.call('reset');
    return { mode: 'above the crate', share: +r.share.toFixed(4), pixels: r.pixels, ok: r.pixels > 200 && r.share >= 0.9 };
  }
  const eye = await game.call('eye');
  const d = [eye.x - B.x, eye.y - B.y, (eye.z ?? 0) - (B.z ?? 0)];
  const len = Math.hypot(...d);
  const at = (k) => ({ x: B.x + (d[0] / len) * k, y: B.y + (d[1] / len) * k, z: (B.z ?? 0) + (d[2] / len) * k });
  const front = await one(at(1.6), 'impact.hit-spark', 0.1, 1);
  const behind = await one(at(-1.6), 'impact.hit-spark', 0.1, 1);
  await game.call('reset');
  return {
    mode: 'in front of / behind a box', front: +front.share.toFixed(4), frontPixels: front.pixels, behind: +behind.share.toFixed(4), behindPixels: behind.pixels,
    ok: front.pixels > 200 && front.share >= 0.9 && behind.pixels > 200 && behind.share <= 0.1,
  };
}

/** The game's own drawing is pixel-identical with an idle OpenVFX host and without one, before and after effects ran. */
export async function stateLeak(open, ref) {
  const without = await open({ vfx: 0, scene: 'sprites' });
  const a = await without.shot();
  await without.close();
  const withHost = await open({ scene: 'sprites' });
  const b = await withHost.shot();
  const idle = await ref.run('same', { a, b });
  await withHost.call('reset');
  const B = await withHost.call('block');
  await withHost.call('play', 'explosion.blast', { ...B, seed: 1 });
  await withHost.call('play', 'pickup.coin', { ...B, seed: 2, text: '+25' });
  await withHost.call('seek', 0.3);
  const during = await withHost.shot();
  await withHost.call('seek', 5);
  await withHost.call('frames', 3);
  const c = await withHost.shot();
  const afterRun = await ref.run('same', { a, b: c });
  const drew = await ref.run('same', { a, b: during });
  const messages = withHost.messages;
  const gl = await withHost.glErrors();
  await withHost.close();
  return {
    idle, afterEffects: afterRun, effectsWereVisible: !drew.identical, gl, messages,
    ok: idle.identical && afterRun.identical && !drew.identical,
  };
}
