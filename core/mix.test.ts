// The endless styles and elements of core/mix.ts. What is checked here is what the core needs of any theme or element
// (every field there and valid), what each generator promises (the same number gives the same result, a mix starts
// and ends exactly at its two ends), and what a reader needs to see (the hot core stands out from a dark backdrop, the
// light-backdrop colours from paper, good, bad and gold keep their meaning), over a few hundred seeds each.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ELEMENTS } from '../elements/index.ts';
import { THEMES, neon, pixel, toon } from '../themes/index.ts';
import { defineEffect } from './define.ts';
import { elementFrom, makeElement, makeTheme, mixElements, mixThemes, permute, themeFrom } from './mix.ts';
import { createVfx } from './player.ts';
import { resolveLook } from './resolve.ts';
import { mergeStyles, parseColor } from './style.ts';
import { MARK_SHAPES, ROLES } from './types.ts';
import type { EffectDef, Element, Rgb, Role, Theme } from './types.ts';

const SEEDS = Array.from({ length: 300 }, (_, i) => i * 7 - 40);
const HEX = /^#[0-9a-f]{6}$/;
// The backgrounds the gate and the contact sheets draw over (tools/stage/stage.ts).
const NIGHT: Rgb = [17 / 255, 19 / 255, 27 / 255];
const PAPER: Rgb = [233 / 255, 236 / 255, 239 / 255];

const lin = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = (c: Rgb): number => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const contrast = (a: Rgb, b: Rgb): number => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);
/** What the gate counts as seen: a channel more than 24 of 255 from the background. */
const seen = (a: Rgb, b: Rgb): number => Math.max(...a.map((v, i) => Math.abs(Math.round(v * 255) - Math.round((b[i] ?? 0) * 255))));
/** OKLCh of a colour: lightness, chroma, hue in degrees. */
function lch(hex: string | undefined): [number, number, number] {
  const c = parseColor(hex);
  assert.ok(c, `a colour: ${hex}`);
  const r = lin(c[0]); const g = lin(c[1]); const b = lin(c[2]);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const h = (Math.atan2(B, A) * 180) / Math.PI;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), h < 0 ? h + 360 : h];
}
const inRange = (v: number, lo: number, hi: number): boolean => Number.isFinite(v) && v >= lo && v <= hi;
const without = <T extends { id: string; title: string; about: string }>(x: T): Omit<T, 'id' | 'title' | 'about'> => {
  const { id: _i, title: _t, about: _a, ...rest } = x;
  return rest;
};

/** Every problem with a theme as the core reads it, as plain sentences (an empty list is a complete, valid theme). */
function themeProblems(t: Theme): string[] {
  const bad: string[] = [];
  for (const key of ['id', 'title', 'about'] as const) if (typeof t[key] !== 'string' || t[key] === '') bad.push(`${key} empty`);
  for (const role of ROLES) if (!HEX.test(t.roles[role])) bad.push(`roles.${role} ${t.roles[role]}`);
  for (const [role, v] of Object.entries(t.onLight ?? {})) if (!HEX.test(v)) bad.push(`onLight.${role} ${v}`);
  for (const kind of ['spark', 'mote', 'puff', 'shard', 'flare'] as const) if (!MARK_SHAPES.includes(t.sprites[kind])) bad.push(`sprites.${kind}`);
  const ranges: [string, number, number, number][] = [
    ['edge', t.edge, 0, 1], ['outline', t.outline, 0, 0.5], ['glow', t.glow, 0, 1], ['fps', t.fps, 0, 120], ['pixel', t.pixel, 0, 16],
    ['chunk', t.chunk, 0.25, 4], ['solid', t.solid ?? 0, 0, 1], ['motion.speed', t.motion.speed, 0.1, 10], ['motion.snap', t.motion.snap, 0, 1],
    ['sound.pitch', t.sound.pitch, 0.25, 4], ['sound.bright', t.sound.bright, 0, 2], ['font.weight', t.font.weight, 100, 900], ['font.outline', t.font.outline, 0, 1],
  ];
  for (const [name, v, lo, hi] of ranges) if (!inRange(v, lo, hi)) bad.push(`${name} ${v}`);
  if (!Number.isInteger(t.fps)) bad.push(`fps ${t.fps} is not whole`);
  if (typeof t.font.family !== 'string' || t.font.family === '') bad.push('font.family');
  if (!Array.isArray(t.styles)) bad.push('styles');
  // The core takes a theme from a style only when it holds what the core reads (style.ts isTheme).
  if (mergeStyles([{ theme: t }]).theme !== t) bad.push('the core does not take it as a theme');
  return bad;
}

function elementProblems(e: Element): string[] {
  const bad: string[] = [];
  for (const key of ['id', 'title', 'about'] as const) if (typeof e[key] !== 'string' || e[key] === '') bad.push(`${key} empty`);
  for (const role of ['core', 'primary', 'secondary', 'accent', 'dark'] as const) if (!HEX.test(e.roles[role] ?? '')) bad.push(`roles.${role} ${e.roles[role]}`);
  for (const [role, v] of Object.entries(e.roles)) if (!HEX.test(v)) bad.push(`roles.${role} ${v}`);
  for (const role of ['core', 'primary', 'secondary', 'accent'] as const) if (!HEX.test(e.onLight?.[role] ?? '')) bad.push(`onLight.${role} ${e.onLight?.[role]}`);
  for (const [kind, v] of Object.entries(e.sprites ?? {})) if (!MARK_SHAPES.includes(v)) bad.push(`sprites.${kind} ${v}`);
  if (!inRange(e.lift, -4, 4)) bad.push(`lift ${e.lift}`);
  if (!inRange(e.jitter, 0, 1)) bad.push(`jitter ${e.jitter}`);
  if (!inRange(e.sound.pitch, 0.25, 4)) bad.push(`sound.pitch ${e.sound.pitch}`);
  return bad;
}

/**
 * Every role that is not seen on its backdrop, as the core resolves it (resolveLook): over the dark, every role but the
 * outline ink; over paper, every role. `strict`, for colours core/mix.ts works out itself: the hot core, the brightest
 * part of most effects, must also stand out clearly. The hand-written themes choose otherwise on purpose (toon's warm
 * yellow core over paper, a shadow element's dark core), so colours a mix only carries over are not held to it.
 */
function unseen(theme: Theme, element: Element | null, strict = false): string[] {
  const bad: string[] = [];
  for (const backdrop of ['dark', 'light'] as const) {
    const look = resolveLook(theme, element, backdrop);
    const bg = backdrop === 'dark' ? NIGHT : PAPER;
    for (const role of ROLES) {
      if (role === 'ink' && backdrop === 'dark') continue;
      if (seen(look.rgb[role], bg) <= 24) bad.push(`${theme.id}+${element?.id ?? 'none'} ${backdrop}: ${role}`);
    }
    const core = contrast(look.rgb.core, bg);
    if (strict && core < (backdrop === 'dark' ? 7 : 3.5)) bad.push(`${theme.id}+${element?.id ?? 'none'} ${backdrop}: core contrast ${core.toFixed(2)}`);
  }
  return bad;
}

/** Hue bands that read as good, bad and gold (OKLCh degrees), with the hand-written themes inside them. */
const MEANING: Record<'good' | 'bad' | 'gold', readonly [number, number]> = { good: [125, 172], bad: [5, 45], gold: [60, 105] };
function meaningLost(t: { roles: Partial<Record<Role, string>>; onLight?: Partial<Record<Role, string>> }, label: string): string[] {
  const bad: string[] = [];
  for (const role of ['good', 'bad', 'gold'] as const) {
    for (const [where, hex] of [['roles', t.roles[role]], ['onLight', t.onLight?.[role]]] as const) {
      if (hex === undefined) continue;
      const [L, C, h] = lch(hex);
      const [lo, hi] = MEANING[role];
      if (C < 0.09 || h < lo || h > hi) bad.push(`${label} ${where}.${role} ${hex} (L ${L.toFixed(2)} C ${C.toFixed(2)} h ${h.toFixed(0)})`);
    }
  }
  return bad;
}

describe('the hand-written themes and elements sit inside the bands the tests hold generated ones to', () => {
  test('good, bad and gold', () => {
    assert.deepEqual(THEMES.flatMap((t) => meaningLost(t, t.id)), []);
  });
  test('every role seen', () => {
    assert.deepEqual(THEMES.flatMap((t) => [null, ...ELEMENTS].flatMap((e) => unseen(t, e))), []);
  });
});

describe('mixThemes', () => {
  test('t 0 is exactly the first theme and t 1 exactly the second, but for its name', () => {
    for (const a of THEMES) {
      for (const b of THEMES) {
        assert.deepEqual(without(mixThemes(a, b, 0)), without(a), `${a.id}~${b.id} at 0`);
        assert.deepEqual(without(mixThemes(a, b, 1)), without(b), `${a.id}~${b.id} at 1`);
      }
    }
  });

  test('ids, titles and the default', () => {
    assert.equal(mixThemes(neon, toon, 0.4).id, 'neon~toon-40');
    assert.equal(mixThemes(neon, toon).id, 'neon~toon-50');
    assert.match(mixThemes(neon, toon, 0.5).title, /^Neon and Toon$/);
  });

  test('numbers with no in-between step: frame rate, art pixels, particle shapes, font', () => {
    for (const t of [0.1, 0.3, 0.49]) {
      const m = mixThemes(neon, pixel, t);
      assert.equal(m.pixel, 0, `pixels stay off before half way (${t})`);
      assert.equal(m.fps, 0, `motion stays smooth before half way (${t})`);
      assert.deepEqual(m.sprites, neon.sprites);
      assert.deepEqual(m.font, neon.font);
    }
    for (const t of [0.5, 0.7, 0.9]) {
      const m = mixThemes(neon, pixel, t);
      assert.equal(m.pixel, pixel.pixel);
      assert.equal(m.fps, pixel.fps);
      assert.deepEqual(m.sprites, pixel.sprites);
    }
    // Two styles that both step: a whole frame rate between theirs.
    for (let t = 0; t <= 1; t += 0.1) assert.ok(Number.isInteger(mixThemes(toon, pixel, t).fps));
  });

  test('every point between two styles is complete, keeps good, bad and gold, and is seen', () => {
    const bad: string[] = [];
    for (const a of THEMES) {
      for (const b of THEMES) {
        for (let k = 1; k < 20; k += 1) {
          const m = mixThemes(a, b, k / 20);
          bad.push(...themeProblems(m).map((p) => `${m.id}: ${p}`), ...meaningLost(m, m.id), ...unseen(m, null));
        }
      }
    }
    assert.deepEqual(bad, []);
  });

  test('colours mix round the wheel, never through grey', () => {
    // Neon's main colour is a cyan and toon's an amber: a straight mix in RGB passes a grey-green.
    for (let k = 1; k < 10; k += 1) {
      const [, C] = lch(mixThemes(neon, toon, k / 10).roles.primary);
      assert.ok(C > 0.12, `chroma ${C.toFixed(3)} at ${k / 10}`);
    }
  });

  test('a colour over paper turns the same way round the wheel as the colour it stands for', () => {
    // Neon's violet second colour and its deeper violet for paper turn toward toon's orange: both through magenta.
    const turn = (a: string | undefined, b: string | undefined): number => Math.abs(((((lch(b)[2] - lch(a)[2]) % 360) + 540) % 360) - 180);
    const bad: string[] = [];
    for (const [list, mix] of [[THEMES, mixThemes], [ELEMENTS, mixElements]] as const) {
      for (const a of list) {
        for (const b of list) {
          if (a === b) continue;
          for (const t of [0.25, 0.5, 0.75]) {
            const m = (mix as (x: unknown, y: unknown, t: number) => Theme | Element)(a, b, t);
            for (const role of ['primary', 'secondary', 'accent'] as const) {
              const ends = Math.max(turn(a.roles[role], a.onLight?.[role] ?? a.roles[role]), turn(b.roles[role], b.onLight?.[role] ?? b.roles[role]));
              if (m.onLight?.[role] && turn(m.roles[role], m.onLight[role]) > ends + 45) bad.push(`${m.id} ${role}`);
            }
          }
        }
      }
    }
    assert.deepEqual(bad, []);
  });

  test('a mix is soft or flat as effects read them, as both its ends are', () => {
    for (const a of THEMES) {
      for (const b of THEMES) {
        for (let k = 0; k <= 20; k += 1) {
          const m = mixThemes(a, b, k / 20);
          assert.equal(m.edge > 0.2, (m.solid ?? 0) === 0, `${m.id}: edge ${m.edge}, solid ${m.solid}`);
        }
      }
    }
  });

  test('t outside 0..1 is held to it; t that is not a number is the middle', () => {
    assert.deepEqual(without(mixThemes(neon, toon, -3)), without(neon));
    assert.deepEqual(without(mixThemes(neon, toon, 7)), without(toon));
    assert.deepEqual(mixThemes(neon, toon, Number.NaN), mixThemes(neon, toon, 0.5));
  });
});

describe('makeTheme', () => {
  test('nothing asked: the same drawing settings and colours', () => {
    assert.deepEqual({ ...without(makeTheme(neon, {})), solid: neon.solid ?? 0 }, { ...without(neon), solid: neon.solid ?? 0 });
  });

  test('a hue turn moves the palette and keeps good, bad, gold, the ink and every role seen', () => {
    const bad: string[] = [];
    for (const base of THEMES) {
      for (let hue = -330; hue <= 330; hue += 30) {
        const t = makeTheme(base, { hue });
        if (hue % 360 !== 0) assert.notEqual(t.roles.primary, base.roles.primary, `${base.id} hue ${hue}`);
        assert.equal(lch(t.roles.ink)[0] < 0.35, true, `${base.id} hue ${hue}: the ink stays dark`);
        bad.push(...themeProblems(t), ...meaningLost(t, `${base.id} hue ${hue}`), ...unseen(t, null, hue % 360 !== 0));
      }
    }
    assert.deepEqual(bad, []);
  });

  test('colours: one, a list, exact roles and stops are read as Styling.colors reads them', () => {
    const one = makeTheme(toon, { colors: '#ff2d95' });
    assert.equal(one.roles.primary, '#ff2d95');
    assert.notEqual(one.roles.secondary, toon.roles.secondary);
    const list = makeTheme(toon, { colors: ['#ff2d95', '#7a00ff', '#fff36b'] });
    assert.deepEqual([list.roles.primary, list.roles.secondary, list.roles.accent], ['#ff2d95', '#7a00ff', '#fff36b']);
    const exact = makeTheme(toon, { colors: { gold: '#ffaa00' } });
    assert.equal(exact.roles.gold, '#ffaa00');
    assert.equal(exact.roles.primary, toon.roles.primary);
    const stops = makeTheme(neon, { colors: [{ at: 0, color: '#ffffff' }, { at: 1, color: '#ff2d00' }] });
    assert.equal(stops.roles.secondary, '#ff2d00');
    for (const t of [one, list, exact, stops]) {
      assert.deepEqual(themeProblems(t), []);
      assert.deepEqual(meaningLost(t, t.id), [], 'good, bad and gold are not recoloured unless named');
    }
  });

  test('settings are held to their ranges and odd input falls back', () => {
    const t = makeTheme(neon, { edge: 9, outline: -1, glow: Number.NaN, fps: 500, pixel: 3, chunk: 0, solid: 2, sprites: { spark: 'nope' as never, mote: 'ring' } });
    assert.deepEqual(themeProblems(t), []);
    assert.deepEqual([t.edge, t.outline, t.glow, t.fps, t.pixel, t.chunk, t.solid], [1, 0, neon.glow, 120, 3, 0.25, 1]);
    assert.deepEqual(t.sprites, { ...neon.sprites, mote: 'ring' });
    assert.deepEqual(without(makeTheme(neon, { colors: 'not a colour' })).roles, neon.roles);
    assert.doesNotThrow(() => makeTheme(null as never, null as never));
    assert.deepEqual(themeProblems(makeTheme(null as never, null as never)), []);
    assert.equal(makeTheme(neon, { hue: 90 }).id, makeTheme(neon, { hue: 90 }).id, 'the same changes, the same id');
    assert.notEqual(makeTheme(neon, { hue: 90 }).id, makeTheme(neon, { hue: 91 }).id);
  });
});

describe('themeFrom', () => {
  test('the same seed gives the same theme; ids name the seed', () => {
    for (const s of SEEDS.slice(0, 40)) assert.deepEqual(themeFrom(s, THEMES), themeFrom(s, THEMES));
    assert.equal(themeFrom(1234, THEMES).id, 'style-1234');
    assert.equal(themeFrom(0.5, THEMES).id, 'style-0.5');
    assert.notDeepEqual(themeFrom(1, THEMES).roles, themeFrom(2, THEMES).roles);
  });

  test('every generated theme is complete, keeps good, bad and gold, and every role is seen with and without elements', () => {
    const bad: string[] = [];
    for (const s of SEEDS) {
      const t = themeFrom(s, THEMES);
      bad.push(...themeProblems(t).map((p) => `${t.id}: ${p}`), ...meaningLost(t, t.id));
      bad.push(...unseen(t, null, true), ...unseen(t, elementFrom(s), true), ...unseen(t, ELEMENTS[Math.abs(s) % ELEMENTS.length] ?? null));
    }
    assert.deepEqual(bad, []);
  });

  test('no body colour is muddy: vivid, and no yellow dark enough to read as olive', () => {
    const bad: string[] = [];
    for (const s of SEEDS) {
      const t = themeFrom(s, THEMES);
      for (const role of ['primary', 'secondary', 'accent'] as const) {
        const [L, C, h] = lch(t.roles[role]);
        if (C < 0.05) bad.push(`${t.id} ${role} ${t.roles[role]} grey (C ${C.toFixed(3)})`);
        if (h > 62 && h < 135 && C > 0.05 && L < 0.7) bad.push(`${t.id} ${role} ${t.roles[role]} olive (L ${L.toFixed(2)})`);
      }
      // The second colour is the deep one effects darken for smoke and covers: never on a hue that goes brown.
      const [, C2, h2] = lch(t.roles.secondary);
      if (C2 > 0.05 && h2 > 40 && h2 < 133) bad.push(`${t.id} secondary ${t.roles.secondary} goes brown when dark`);
      // And a neighbour of the main colour, as in the built-in palettes: effects blend one into the other, and a blend
      // of two far hues (an orange and a cyan) is a grey.
      const gap = Math.abs(((h2 - lch(t.roles.primary)[2] + 540) % 360) - 180);
      if (gap > 75) bad.push(`${t.id} secondary ${t.roles.secondary} is ${gap.toFixed(0)} degrees from ${t.roles.primary}`);
    }
    assert.deepEqual(bad, []);
  });

  test('a wide space: every hue, and edge, outline, frame rate, pixels and particle shapes all vary', () => {
    const themes = SEEDS.map((s) => themeFrom(s, THEMES));
    const hues = new Set(themes.map((t) => Math.floor(lch(t.roles.primary)[2] / 30)));
    assert.equal(hues.size, 12, 'a main colour in every twelfth of the wheel');
    const share = (f: (t: Theme) => boolean): number => themes.filter(f).length / themes.length;
    assert.ok(share((t) => t.edge > 0.6) > 0.15, 'soft styles');
    assert.ok(share((t) => t.edge < 0.1) > 0.25, 'hard-edged styles');
    assert.ok(share((t) => t.outline > 0.05) > 0.15, 'outlined styles');
    assert.ok(share((t) => t.pixel > 0) > 0.1, 'pixel styles');
    assert.ok(share((t) => t.fps > 0) > 0.3 && share((t) => t.fps === 0) > 0.3, 'stepped and smooth motion');
    assert.ok(new Set(themes.map((t) => t.pixel)).size >= 4, 'pixel sizes');
    assert.ok(new Set(themes.map((t) => t.sprites.spark)).size >= 6, 'spark shapes');
    assert.ok(new Set(themes.map((t) => t.sprites.mote)).size >= 5, 'mote shapes');
    assert.ok(Math.max(...themes.map((t) => t.chunk)) - Math.min(...themes.map((t) => t.chunk)) > 0.8, 'particle chunkiness');
  });

  test('settings that work together: pixel styles are hard-edged, hard-edged styles draw no soft glow marks', () => {
    for (const s of SEEDS) {
      const t = themeFrom(s, THEMES);
      // Effects read a style as soft by its edge (over 0.2) and as flat by its solid (over 0): never both, never neither.
      assert.equal(t.edge > 0.2, (t.solid ?? 0) === 0, `${t.id}: edge ${t.edge}, solid ${t.solid}`);
      if (t.pixel > 0) assert.ok(t.edge <= 0.1 && (t.solid ?? 0) >= 0.6, `${t.id}: pixels with edge ${t.edge}`);
      if (t.edge < 0.2 && t.glow < 0.5) assert.ok(!Object.values(t.sprites).includes('glow'), `${t.id}: glow marks in a hard style`);
      // A star, cross or ring is thinner than a thick ink outline: small, it would draw as outline only.
      const thin = (['spark', 'mote', 'puff', 'shard'] as const).filter((k) => ['star', 'cross', 'ring'].includes(t.sprites[k]));
      if (t.outline > 0.05) assert.deepEqual(thin, [], `${t.id}: thin marks under an outline of ${t.outline}`);
    }
  });

  test('odd input: no bases, not a list, a seed that is not a number', () => {
    for (const bases of [[], null, undefined, [null], [{}]] as never[]) {
      assert.doesNotThrow(() => themeFrom(3, bases));
      assert.deepEqual(themeProblems(themeFrom(3, bases)), []);
    }
    assert.deepEqual(themeFrom(Number.NaN, THEMES), themeFrom(0, THEMES));
    assert.deepEqual(themeFrom(Number.POSITIVE_INFINITY, THEMES), themeFrom(0, THEMES));
    assert.deepEqual(themeProblems(themeFrom(5, [neon])), []);
  });
});

describe('elements', () => {
  test('mixElements: the ends are exactly the two elements, but for the name; every point between is complete', () => {
    const bad: string[] = [];
    for (const a of ELEMENTS) {
      for (const b of ELEMENTS) {
        assert.deepEqual(without(mixElements(a, b, 0)), without(a));
        assert.deepEqual(without(mixElements(a, b, 1)), without(b));
        for (let k = 1; k < 10; k += 1) {
          const e = mixElements(a, b, k / 10);
          bad.push(...elementProblems(e).filter((p) => !p.startsWith('onLight') || (a.onLight && b.onLight)).map((p) => `${e.id}: ${p}`));
          for (const t of THEMES) bad.push(...unseen(t, e));
        }
      }
    }
    assert.deepEqual(bad, []);
    assert.equal(mixElements(ELEMENTS[0] as Element, ELEMENTS[1] as Element, 0.5).id, `${ELEMENTS[0]?.id}~${ELEMENTS[1]?.id}-50`);
  });

  test('a mix keeps one palette: its colours turn the same way round the wheel', () => {
    const [fire, ice] = ELEMENTS;
    if (!fire || !ice) return;
    const e = mixElements(fire, ice, 0.5);
    const hp = lch(e.roles.primary)[2];
    const hs = lch(e.roles.secondary)[2];
    assert.ok(Math.abs(((hp - hs + 540) % 360) - 180) < 70, `primary ${e.roles.primary} and secondary ${e.roles.secondary} are one family`);
  });

  test('makeElement from one colour or a few', () => {
    const one = makeElement({ color: '#7cff6b', lift: 0.4 });
    assert.equal(one.roles.primary, '#7cff6b');
    assert.equal(one.lift, 0.4);
    assert.ok(lch(one.roles.secondary)[0] < lch(one.roles.primary)[0], 'the second colour is the deeper one');
    const few = makeElement({ colors: ['#b04cff', '#3a0066'], jitter: 0.5, sprites: { spark: 'star', mote: 'bogus' as never } });
    assert.deepEqual([few.roles.primary, few.roles.secondary], ['#b04cff', '#3a0066']);
    assert.deepEqual(few.sprites, { spark: 'star' });
    for (const e of [one, few, makeElement({}), makeElement({ color: 'zzz' }), makeElement(undefined as never), makeElement({ colors: [12 as never] })]) {
      assert.deepEqual(elementProblems(e), []);
      for (const t of THEMES) assert.deepEqual(unseen(t, e, true), []);
    }
    assert.deepEqual(makeElement({ color: '#7cff6b' }), makeElement({ color: '#7cff6b' }));
  });

  test('elementFrom: the same seed gives the same element; complete; seen over every theme; varied', () => {
    const bad: string[] = [];
    const list = SEEDS.map((s) => elementFrom(s));
    for (const [i, s] of SEEDS.entries()) {
      const e = list[i] as Element;
      assert.deepEqual(e, elementFrom(s));
      assert.equal(e.id, `element-${s}`);
      bad.push(...elementProblems(e).map((p) => `${e.id}: ${p}`));
      for (const t of THEMES) bad.push(...unseen(t, e, true));
    }
    assert.deepEqual(bad, []);
    const share = (f: (e: Element) => boolean): number => list.filter(f).length / list.length;
    assert.equal(new Set(list.map((e) => Math.floor(lch(e.roles.primary)[2] / 30))).size, 12, 'a hue in every twelfth of the wheel');
    assert.ok(share((e) => e.lift < -0.3) > 0.15 && share((e) => e.lift > 0.5) > 0.25, 'sinking and rising');
    assert.ok(share((e) => e.jitter === 0) > 0.45, 'mostly steady');
    assert.ok(share((e) => e.jitter >= 0.4) > 0.05, 'sometimes crackling');
    assert.ok(share((e) => e.sprites !== undefined) > 0.2, 'sometimes other particle shapes');
    assert.ok(new Set(list.map((e) => e.sound.pitch.toFixed(1))).size > 5, 'pitch varies');
    assert.deepEqual(elementFrom(Number.NaN), elementFrom(0));
  });

  test('odd input to mixElements falls back', () => {
    assert.doesNotThrow(() => mixElements(null as never, ELEMENTS[0] as Element, 0.5));
    assert.deepEqual(elementProblems(mixElements(null as never, undefined as never, Number.NaN)), []);
  });
});

describe('permute', () => {
  const probe = (id: string, elemental: boolean): EffectDef => defineEffect({
    id, title: 'Probe', category: id.split('.')[0] ?? 'aura', use: 'A probe effect that exists only for these core tests.',
    find: { en: ['probe', 'test', 'check'], zh: ['探针', '测试'] }, events: ['hit.light'], timing: 'once', duration: 1, extent: 2, elemental,
    params: { amount: { default: 1, min: 0, max: 4, about: 'A number for the probe.' }, size: { default: 1, min: 0.5, max: 2, about: 'How big.' } },
    variants: {
      mini: { about: 'A small version of the probe.', scale: 0.5 },
      toxic: { about: 'A green version of the probe.', colors: '#7cff6b' },
      slow: { about: 'A slow version of the probe.', speed: 0.5 },
    },
    build(fx) { fx.sprites({ name: 'sparks', sprite: 'spark', count: 8, life: 0.5, speed: fx.p.amount, size: 0.2 * fx.p.size, color: 'primary' }); },
  });
  const effects = [probe('aura.probe', true), probe('impact.probe', false)];
  const lib = { effects, themes: THEMES, elements: ELEMENTS };

  test('the same seed gives the same look; an element only for an elemental effect; a take from the options the core has', () => {
    const kinds = { own: 0, mixed: 0, made: 0, element: 0, plain: 0 };
    for (const s of SEEDS) {
      const p = permute(lib, s);
      assert.deepEqual(permute(lib, s), p);
      assert.equal(p.seed, s);
      assert.ok(effects.includes(p.effect));
      assert.deepEqual(themeProblems(p.theme), []);
      if (!p.effect.elemental) assert.equal(p.element, null);
      else if (p.element) { kinds.element += 1; assert.deepEqual(elementProblems(p.element).filter((x) => !x.startsWith('onLight') || p.element?.onLight), []); }
      else kinds.plain += 1;
      if (THEMES.includes(p.theme)) kinds.own += 1;
      else if (p.theme.id.includes('~')) kinds.mixed += 1;
      else kinds.made += 1;
      assert.deepEqual(Object.keys(p.style).filter((k) => k !== 'vary' && k !== 'variant'), []);
      assert.ok(typeof p.style.vary === 'object' && p.style.vary.seed === s && inRange(p.style.vary.amount ?? -1, 0, 1));
      const names = Array.isArray(p.style.variant) ? p.style.variant : [];
      assert.ok(names.length <= 2 && new Set(names).size === names.length && names.every((n) => n in (p.effect.variants ?? {})));
    }
    assert.ok(kinds.own > 20 && kinds.mixed > 20 && kinds.made > 100, JSON.stringify(kinds));
    assert.ok(kinds.element > 50 && kinds.plain > 10, JSON.stringify(kinds));
  });

  test('every look plays and draws without a warning', () => {
    const warnings: string[] = [];
    const vfx = createVfx({ theme: neon, effects, on: { warn: (m) => warnings.push(m) } });
    for (const s of SEEDS.slice(0, 120)) {
      const p = permute(lib, s);
      vfx.play(p.effect, { ...p.style, theme: p.theme, element: p.element, seed: s, backdrop: s % 2 === 0 ? 'dark' : 'light' });
      vfx.update(0.2);
      assert.ok(vfx.frame().markCount >= 0);
      vfx.clear();
    }
    assert.deepEqual(warnings, []);
  });

  test('odd libraries: no effects, no themes, no elements, not a library', () => {
    for (const odd of [{ effects: [], themes: [], elements: [] }, { effects, themes: [], elements: [] }, null, {}] as never[]) {
      assert.doesNotThrow(() => permute(odd, 4));
      const p = permute(odd, 4);
      assert.deepEqual(themeProblems(p.theme), []);
    }
    assert.deepEqual(permute(lib, Number.NaN), permute(lib, 0));
  });
});
