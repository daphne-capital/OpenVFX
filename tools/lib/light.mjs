// recolour-everywhere: a game's colours take hold over a light background as over a dark one, in every theme, for
// the whole effect and for each named part. Over light the core swaps pale roles for deeper ones (Theme.onLight), and
// an effect can paint a role there that no colour reaches (Styling.colors sets primary, secondary, accent and core,
// never light, dark or ink): weather.rain painted its water `light` over light, so a red recolour left the top of each
// streak and all of its splash discs blue. Two rules, on frame data in Node:
//   - two one-colour recolours (RECOLOURS) change most of what it draws, as style-kept asks on dark (CUSTOM.recolour);
//   - strict about what is left behind: under a one-colour recolour, at most LEFT.share of its coloured light still
//     comes from the theme's own colours. Measured by moving only the roles no colour reaches (light, dark, ink, and
//     their light-background versions) by half the scale in every channel: what then changes still carries the
//     theme's colour, in proportion to how much it changes, so a streak that blends from `light` to a recoloured role
//     counts by how much of it is `light`.
// A named part recoloured alone (Styling.parts.<name>.colors) is held to the same two rules on its own light. The
// pixels of recolours over light are judged by recolour-seen and colours-all-seen (tools/check.mjs).
import { THEMES } from '../../themes/index.ts';
import { CUSTOM, GREY, RECOLOURS, alone, apart, chroma, colours } from './custom.mjs';

/**
 * The level of what this file finds, and of recolour-seen and colours-all-seen over light. It was a warning while
 * the effects it found were fixed; since gate version 6 it fails.
 */
export const LIGHT_LEVEL = 'fail';

/**
 * `share`: the most of its coloured light (chroma GREY or more) a one-colour recolour may leave in the theme's own
 * colours. `moment`: one in this many of behave's sample times is compared for a part.
 */
export const LEFT = { share: 0.1, moment: 3 };

/** The roles Styling.colors never sets. */
const UNREACHED = ['light', 'dark', 'ink'];
/** How far each channel of an unreached role is moved: half the scale, up or down, so no channel is clipped. */
const MOVE = 0.5;
const BACKDROPS = ['dark', 'light'];
const pct = (v) => `${Math.round(v * 100)}%`;

/** A hex colour with every channel moved by MOVE, toward the middle of the scale and past it. */
function moved(hex) {
  const n = Number.parseInt(String(hex).slice(1, 7), 16);
  if (!Number.isFinite(n)) return hex;
  const out = [16, 8, 0].map((sh) => {
    const c = ((n >> sh) & 255) / 255;
    return Math.round((c < 0.5 ? c + MOVE : c - MOVE) * 255).toString(16).padStart(2, '0');
  });
  return `#${out.join('')}`;
}

/** The theme with its unreached roles moved, on dark and on light. */
function probeTheme(theme) {
  const roles = { ...theme.roles };
  for (const r of UNREACHED) roles[r] = moved(theme.roles[r]);
  const onLight = { ...(theme.onLight ?? {}) };
  for (const r of UNREACHED) if (onLight[r] !== undefined) onLight[r] = moved(onLight[r]);
  return { ...theme, roles, onLight };
}

/**
 * The same play plain, under each of the two recolours, and under the first again in the probe theme, compared at
 * `times`. `o(theme, colors)` gives the stage options. `coloured` judges only coloured light for the change (a part's
 * own light); otherwise all of it, as style-kept does. Returns { changed, left, weight }: the share the two recolours
 * change, the share of coloured light still in the theme's own colours, and how much light there was.
 */
function compare(def, h, theme, o, times, coloured) {
  const plain = h.stage(def, o(theme));
  const a = h.stage(def, o(theme, RECOLOURS[0]));
  const b = h.stage(def, o(theme, RECOLOURS[1]));
  const probe = h.stage(def, o(probeTheme(theme), RECOLOURS[0]));
  let all = 0;
  let changed = 0;
  let tinted = 0;
  let left = 0;
  for (const t of times) {
    const p = colours(h.seek(plain, def, t));
    const ca = colours(h.seek(a, def, t));
    const cb = colours(h.seek(b, def, t));
    const cq = colours(h.seek(probe, def, t));
    const n = Math.min(p.length, ca.length, cb.length, cq.length);
    for (let i = 0; i < n; i += 1) {
      const [w, ...slots] = p[i];
      const sa = ca[i].slice(1);
      const sb = cb[i].slice(1);
      const sq = cq[i].slice(1);
      const tint = slots.map((c) => chroma(c) >= GREY);
      const judged = coloured ? tint : slots.map(() => true);
      if (judged.some(Boolean)) {
        all += w;
        if (slots.some((c, j) => judged[j] && apart(sa[j] ?? c, sb[j] ?? c) > 0.1)) changed += w;
      }
      slots.forEach((c, j) => {
        if (!tint[j]) return;
        tinted += w / slots.length;
        left += (w / slots.length) * Math.min(1, apart(sa[j] ?? c, sq[j] ?? c) / MOVE);
      });
    }
  }
  return { changed: all > 0 ? changed / all : 1, left: tinted > 0 ? left / tinted : 0, weight: all };
}

/**
 * Run recolour-everywhere. `where` maps each named part to the first look it is drawn in (custom.mjs declared), so a
 * part drawn only in reduced motion is recoloured there. Adds the check, and its numbers under numbers.recolourLeft.
 */
export function recolourEverywhere(def, h, where, add, numbers) {
  const names = [...where.keys()];
  const problems = [];
  const worst = { left: 0, at: '' };
  const few = h.times.filter((_, i) => i % LEFT.moment === 1);
  for (const theme of THEMES) {
    for (const backdrop of BACKDROPS) {
      const look = `${theme.id} on ${backdrop}`;
      const r = compare(def, h, theme, (th, colors) => ({ theme: th, backdrop, ...(colors ? { style: { colors } } : {}) }), h.times, false);
      if (r.left > worst.left) Object.assign(worst, { left: r.left, at: look });
      if (backdrop === 'light' && r.changed < CUSTOM.recolour) problems.push(`${look}: two one-colour recolours change only ${pct(r.changed)} of what it draws (needs ${pct(CUSTOM.recolour)})`);
      if (r.left > LEFT.share) problems.push(`${look}: under a one-colour recolour ${pct(r.left)} of its coloured light is still the theme's own colour`);
      for (const name of names) {
        const w = where.get(name);
        const o = { backdrop, element: w.element, reduced: w.reduced };
        const p = compare(def, h, theme, (th, colors) => ({ ...o, theme: th, style: { parts: alone(names, name, colors ? { colors } : {}) } }), few, true);
        if (p.weight <= 0) continue;
        if (p.changed < CUSTOM.recolour) problems.push(`part ${name} recoloured alone, ${look}: only ${pct(p.changed)} of its coloured light changes colour`);
        else if (p.left > LEFT.share) problems.push(`part ${name} recoloured alone, ${look}: ${pct(p.left)} of its coloured light is still the theme's own colour`);
      }
    }
  }
  numbers.recolourLeft = { most: Number(worst.left.toFixed(3)), at: worst.at };
  const looks = `${THEMES.length} themes over dark and light`;
  add('recolour-everywhere', problems.length === 0, problems.length === 0
    ? `in ${looks}, two one-colour recolours change most of what it draws and leave at most ${pct(worst.left)} of its coloured light in the theme's own colours (limit ${pct(LEFT.share)}${worst.at ? `, most in ${worst.at}` : ''}); each of ${names.length} part(s) recoloured alone does the same`
    : `${problems.slice(0, 6).join('; ')}${problems.length > 6 ? `; and ${problems.length - 6} more` : ''} (in ${looks}; a recolour may leave at most ${pct(LEFT.share)} of the coloured light in the theme's own colours). Paint what should take a game's colours with primary, secondary, accent and core, which every colour it gives reaches: light, dark and ink, over a light background too, stay the theme's own`,
    LIGHT_LEVEL);
}
