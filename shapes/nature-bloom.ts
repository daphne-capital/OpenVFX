// Shapes for an opening flower seen from above: pointed sepals that peel back one at a time, and petals that push out
// in a spiral. Both read the box as -1..1 with the flower's centre in the middle, and take `open` from 0 (a closed bud)
// to 1 (open) as a number the effect animates.
import { defineShape } from '../core/define.ts';

/** Leaf-like sepals around a bud. Each peels back in turn: it lengthens, narrows, and its tip turns to c1. */
export const sepals = defineShape({
  name: 'sepals',
  about: 'Up to 8 pointed leaves around the centre. open (0..1) peels them back one after another; stagger spreads the order out.',
  params: { count: 5, open: 0, len: 0.78, wid: 0.3, stagger: 0.7, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec3 col = c0;
  float dMin = 1e3;
  float dInk = 1e3;
  float cover = 0.0;
  for (int k = 0; k < 8; k++) {
    float fk = float(k);
    float act = step(fk + 0.5, p_count);
    float prog = clamp(p_open * (1.0 + p_stagger) - (fk / max(p_count, 1.0)) * p_stagger, 0.0, 1.0);
    float ang = (fk + 0.5) * 6.2831853 / p_count + p_turn * p_open;
    vec2 dir = vec2(cos(ang), sin(ang));
    float len = p_len * (0.55 + 0.45 * prog);
    float u = dot(uv, dir);
    float v = dot(uv, vec2(-dir.y, dir.x));
    float t = clamp(u / len, 0.0, 1.0);
    float hw = p_wid * len * (1.15 - 0.5 * prog) * pow(sin(3.14159265 * pow(t, 0.8)), 0.8);
    float d = max(abs(v) - hw, max(u - len, -u * 0.5));
    float on = fill(d) * act;
    float tip = smoothstep(0.35, 0.8, t) * (0.35 + 0.65 * prog);
    vec3 k0 = mix(c0, c1, tip);
    col = mix(col, k0, on);
    cover = max(cover, on);
    dMin = min(dMin, mix(1e3, d, act));
    if (d < 0.0 && act > 0.5) dInk = d;
  }
  return vec4(inked(col, min(dInk, dMin)), cover);
}`,
});

/** Petals laid in a spiral, the outer ones opening first, the inner ones smaller and brighter. */
export const petalSpiral = defineShape({
  name: 'petal-spiral',
  about: 'Up to 8 rounded petals turned a fixed angle (twist) from one another; open (0..1) pushes them out, outer first (delay).',
  params: { count: 7, open: 0, len: 0.9, wid: 0.42, twist: 2.4, turn: 1.2, shrink: 0.45, delay: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec3 col = c0;
  float cover = 0.0;
  float dInk = 1e3;
  for (int k = 0; k < 8; k++) {
    float fk = float(k);
    float act = step(fk + 0.5, p_count);
    float rank = fk / max(p_count - 1.0, 1.0);
    float prog = clamp(p_open * (1.0 + p_delay) - rank * p_delay, 0.0, 1.0);
    float ang = fk * p_twist + p_turn * p_open;
    vec2 dir = vec2(cos(ang), sin(ang));
    float len = p_len * mix(1.0, p_shrink, rank) * (0.38 + 0.62 * prog);
    float u = dot(uv, dir);
    float v = dot(uv, vec2(-dir.y, dir.x));
    float t = clamp(u / len, 0.0, 1.0);
    float hw = p_wid * len * (0.5 + 0.5 * prog) * pow(sin(3.14159265 * pow(t, 0.7)), 0.55);
    float d = max(abs(v) - hw, max(u - len, -u * 0.5));
    float on = fill(d) * act;
    vec3 pk = mix(mix(c2, c0, smoothstep(0.0, 0.5, rank)), c1, smoothstep(0.45, 1.0, rank));
    pk = mix(pk, mix(c2, c0, 0.3), smoothstep(-0.03, -0.006, d) * 0.7);
    col = mix(col, pk, on);
    cover = max(cover, on);
    if (d < 0.0 && act > 0.5) dInk = d;
  }
  return vec4(inked(col, dInk), cover);
}`,
});
