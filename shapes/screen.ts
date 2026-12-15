// Screen shapes for fx.post: transitions and full-screen overlays. uv is -1..1 across the whole screen;
// (uv - ANCHOR) * vec2(ASPECT, 1.0) gives round, effect-centred coordinates.
import { defineShape } from '../core/define.ts';

/**
 * An iris: everything outside a circle is covered. open 1 shows the whole screen, 0 covers it. Set `px` to the
 * theme's art pixel size (fx.look.theme.pixel): pixel themes then decide each art pixel whole, at its centre.
 */
export const iris = defineShape({
  name: 'iris',
  about: 'A closing or opening circle of c0, with a rim of c1. Animate open from 1 to 0 to cover the screen.',
  params: { open: 1, rim: 0.03, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float reach = length(vec2(ASPECT, 1.0) * (1.0 + abs(ANCHOR)));
  float r = p_open * reach;
  float d = r - length(q);
  // The soft edge narrows as the hole closes, and a closed iris covers everything: a soft edge around a hole of
  // radius 0 would otherwise leave a see-through spot at the centre for as long as the screen is meant to be covered.
  float cover = fillw(d, 0.5 * min(1.0, p_open * 6.0));
  float rim = stroke(d, p_rim);
  // Pixel themes hand every fragment of an art pixel the same uv (its centre), but fwidth of that snapped uv jumps
  // between 0 and a whole art pixel from one 2x2 fragment group to the next, so a soft edge would split art pixels
  // and break a thin ring into gaps and stray bars. There, decide each art pixel whole: in or out at its centre.
  float hard = step(0.5, p_px);
  cover = mix(cover, step(d, 0.0), hard);
  rim = mix(rim, step(abs(d), p_rim), hard);
  if (p_open <= 0.001) cover = 1.0;
  // The rim shows only once the circle is well inside the screen corner it is passing, so the first and last
  // frames, where the circle only clips a corner, do not leave specks of rim there. Pixel themes switch it on
  // whole rather than fading it, since a half-faded rim on solid art pixels is a muddy third colour.
  vec2 corner = vec2(ASPECT * (q.x < 0.0 ? 1.0 + ANCHOR.x : 1.0 - ANCHOR.x), q.y < 0.0 ? 1.0 + ANCHOR.y : 1.0 - ANCHOR.y);
  float inside = length(corner) - r;
  rim *= mix(smoothstep(p_rim, p_rim * 4.0, inside), step(p_rim * 2.5, inside), hard) * step(0.001, p_open);
  return vec4(mix(c0, c1, rim), max(cover, rim));
}`,
});

/** A flat cover of c0, for plain fades. */
export const cover = defineShape({
  name: 'cover',
  about: 'Covers the screen with c0. Animate alpha for a fade.',
  params: {},
  glsl: 'vec4 shape(vec2 uv) { return vec4(c0, 1.0); }',
});
