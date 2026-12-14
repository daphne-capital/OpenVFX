// forces-kept beyond the default play. The game's forces (Styling.wind, gravity, lift and jitter) are added by the
// core to every particle before the layer's each() runs, so only an each() that writes a particle's place can take
// them away, and it can do so behind a parameter: slash.arc's each() exists only when its curl is above 0, and then it
// scales every place toward the attacker, and the push with it. So every way a game can play the effect by name or by
// number is probed: its defaults, each parameter at both ends of its range, each named variant, and the takes
// vary-holds plays. In each, every each() is wrapped to read the particle's place before and after it runs, once
// calm and once pushed by all four forces: what the forces moved a particle before each() must still move it after.
// A sim gets the forces through io and cannot be wrapped: for it, gravity 0 must change some frame in every way, as
// it must at the defaults.
// It also holds the ways param-reach (tools/lib/behave.mjs) plays beside one parameter end at a time, for the same
// reason: a check that moves one parameter at a time is dodged by parameters that only go wrong together.

/** The takes vary-holds plays (tools/lib/takes.mjs), and forces-kept with them: these seeds, each at half and at the full amount. */
export const TAKES = { seeds: [11, 23, 37, 59], amounts: [0.5, 1] };

/**
 * The level of forces-kept when an each() takes the game's forces away in a way other than the defaults (a parameter
 * end, a variant, a take). It was a warning while the effects it found were fixed; since gate version 6 it fails, as
 * forces-kept at the defaults always has.
 */
export const WIDE_LEVEL = 'fail';

/**
 * The level of param-reach when only parameters together draw past the declared extent (each one alone stays inside).
 * It was a warning while the effects it found were fixed; since gate version 6 it fails, as one parameter end past the
 * extent always has.
 */
export const TOGETHER_LEVEL = 'fail';

/**
 * The ways param-reach plays the effect beside one parameter end at a time: every parameter at the top of its range
 * at once, every one at the bottom at once, and the takes vary-holds plays at the full amount. Parameters that
 * multiply each other's reach (a blast's radius times its shockwave's) draw furthest only together.
 */
export function togetherWays(def) {
  const names = Object.keys(def.params);
  if (names.length < 2) return [];
  const ends = (key) => ({ params: Object.fromEntries(names.map((n) => [n, def.params[n][key]])) });
  return [
    { name: 'every parameter at its top', o: ends('max') },
    { name: 'every parameter at its bottom', o: ends('min') },
    ...TAKES.seeds.map((seed) => ({ name: `take ${seed} at 1`, o: { style: { vary: { seed, amount: 1 } } } })),
  ];
}

/** The forces of the pushed play, all at once: any of them an each() takes away shows in the particle's place. */
export const PUSH = { wind: 2.5, gravity: 2, lift: 0.8, jitter: 0.6 };
/**
 * The share of the push an each() may take away, summed over every particle of the layer at the compared moments.
 * Forces reach a particle only through its place, so an each() that leaves the place alone, or adds to it, keeps
 * all of it; one that scales the place keeps less, and one that sets it keeps none.
 */
const LOST = 0.1;

/** Every way of playing the effect a game can ask for by name or by number: [{ name, style }]. */
export function waysOf(def) {
  const ways = [{ name: 'its defaults', style: {} }];
  for (const [name, spec] of Object.entries(def.params)) {
    for (const value of [spec.min, spec.max]) if (value !== spec.default) ways.push({ name: `${name} ${value}`, style: { params: { [name]: value } } });
  }
  for (const name of Object.keys(def.variants ?? {})) ways.push({ name: `variant ${name}`, style: { variant: name } });
  for (const amount of TAKES.amounts) for (const seed of TAKES.seeds) ways.push({ name: `take ${seed} at ${amount}`, style: { vary: { seed, amount } } });
  return ways;
}

/**
 * The effect with every particle layer's each() wrapped: each call adds [layer, particle, x before, y before, x after,
 * y after] to `probe.rows`; `probe.names` holds each layer's part name and `probe.sims` how many sims a build made.
 */
function probed(def, probe) {
  return {
    ...def,
    build(fx) {
      let layer = 0;
      const wrap = new Proxy(fx, {
        get(target, key) {
          const v = Reflect.get(target, key, target);
          if (typeof v !== 'function') return v;
          if (key === 'sim') {
            return (...args) => {
              probe.sims += 1;
              return v.apply(target, args);
            };
          }
          if (key !== 'sprites') return v.bind(target);
          return (spec, ...rest) => {
            const at = layer;
            layer += 1;
            probe.names[at] = typeof spec?.name === 'string' ? spec.name : `particle layer ${at + 1}`;
            if (typeof spec?.each !== 'function') return v.call(target, spec, ...rest);
            const each = spec.each;
            return v.call(target, {
              ...spec,
              each: (p) => {
                const x = p.x;
                const y = p.y;
                each(p);
                probe.rows.push([at, p.i, x, y, p.x, p.y]);
              },
            }, ...rest);
          };
        },
      });
      return def.build(wrap);
    },
  };
}

/** One play of a way, wrapped; `frames(t)` gives the rows its each() calls wrote at t. */
function play(def, h, style) {
  const probe = { rows: [], names: [], sims: 0 };
  const s = h.stage(probed(def, probe), { style });
  return {
    probe, s,
    rows(t) {
      probe.rows = [];
      h.seek(s, def, t);
      return probe.rows;
    },
  };
}

/**
 * The wide half of forces-kept: every way of waysOf, at a third of behave's sample times. `simsFall` is whether its
 * sims answered gravity 0 at the defaults; only then is that asked of them in the other ways too. Returns
 * { ways, taken, deaf }: `taken` has a line for each part whose each() takes the push away, with how much of the
 * push it keeps and in which ways (weakest first); `deaf` says in which ways a sim stops answering gravity 0 ('' if
 * none), which, as at the defaults, is only ever a warning: a sim with nothing heavy in it may rightly ignore gravity.
 */
export function forcesWide(def, h, simsFall) {
  const times = h.times.filter((_, i) => i % 3 === 1);
  const byPart = new Map();
  const deaf = [];
  const ways = waysOf(def);
  for (const way of ways) {
    const calm = play(def, h, way.style);
    const quiet = times.map((t) => calm.rows(t));
    if (quiet.some((rows) => rows.length > 0)) {
      const pushed = play(def, h, { ...way.style, ...PUSH });
      const push = new Map();
      const lost = new Map();
      times.forEach((t, k) => {
        const before = new Map(quiet[k].map((r) => [`${r[0]}:${r[1]}`, r]));
        for (const r of pushed.rows(t)) {
          const c = before.get(`${r[0]}:${r[1]}`);
          if (!c) continue;
          const bx = r[2] - c[2];
          const by = r[3] - c[3];
          push.set(r[0], (push.get(r[0]) ?? 0) + Math.hypot(bx, by));
          lost.set(r[0], (lost.get(r[0]) ?? 0) + Math.hypot(r[4] - c[4] - bx, r[5] - c[5] - by));
        }
      });
      const taken = [...push.keys()].filter((at) => push.get(at) > 1e-6 && !((lost.get(at) ?? 0) <= LOST * push.get(at)));
      for (const at of taken) {
        const part = calm.probe.names[at];
        const list = byPart.get(part) ?? [];
        list.push({ way: way.name, kept: Math.max(0, 1 - lost.get(at) / push.get(at)) });
        byPart.set(part, list);
      }
    }
    // A sim must answer gravity 0 in every way, as forces-kept asks of it at the defaults. Two fresh plays.
    if (simsFall && calm.probe.sims > 0 && way.name !== 'its defaults') {
      const on = play(def, h, way.style);
      const off = play(def, h, { ...way.style, gravity: 0 });
      if (!h.times.some((t) => h.digest(h.seek(on.s, def, t)) !== h.digest(h.seek(off.s, def, t)))) deaf.push(way.name);
    }
  }
  const pct = (v) => `${Math.round(v * 100)}%`;
  const some = (names) => (names.length === ways.length ? `all ${ways.length} ways` : `${names.length} of ${ways.length} ways (${names.slice(0, 4).join(', ')}${names.length > 4 ? `, and ${names.length - 4} more` : ''})`);
  const taken = [...byPart].map(([part, list]) => {
    const least = Math.min(...list.map((e) => e.kept));
    const most = Math.max(...list.map((e) => e.kept));
    return `each() of ${part} keeps ${pct(most) === pct(least) ? pct(least) : `${pct(least)} to ${pct(most)}`} of the push in ${some(list.sort((a, b) => a.kept - b.kept).map((e) => e.way))}`;
  });
  return { ways: ways.length, taken, deaf: deaf.length > 0 ? `gravity 0 changes no frame of its sim in ${some(deaf)}` : '' };
}
