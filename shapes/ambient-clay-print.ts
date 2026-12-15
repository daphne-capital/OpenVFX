// The three shapes of a footprint pressed into soft clay: the pit a foot leaves, the crescent of clay pushed up behind
// the heel, and the short ridges the toes pull out of the print. The foot points along +x, the heel at the left.
// Colours come only from c0 (and c1 for highlights); a darker shade is c0 times a factor, never a colour of its own.
import { defineShape } from '../core/define.ts';

/** Shared GLSL: ellipse and rounded-union distances, and where each of the five toes sits (the big toe first). */
const COMMON = `float ell(vec2 q, vec2 r) { return (length(q / r) - 1.0) * min(r.x, r.y); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
vec2 toeAt(float f) { return vec2(0.68 - 0.05 * f - 0.012 * f * f, 0.31 - 0.155 * f); }
float toeR(float f) { return 0.105 - 0.013 * f; }
`;

/**
 * The pit a foot presses into the clay: a heel, an arch and a ball, with up to five toe dimples. `press` (0 to 1) is
 * how far the heel has sunk, `roll` (0 to 1) how far the foot has rolled on to its ball and toes, `depth` how dark the
 * bottom of the pit goes, `toes` how many dimples. c0 is the pit's colour; the bottom is the same colour, darker.
 */
export const clayPit = defineShape({
  name: 'clay-pit',
  about: 'A footprint pit pointing along +x: a heel, an arch, a ball and up to five toe dimples. press and roll grow it, depth shades its bottom.',
  params: { press: 1, roll: 1, depth: 1, toes: 5, zoom: 1 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  uv *= p_zoom;
  float hp = clamp(p_press, 0.0, 1.3);
  float rl = clamp(p_roll, 0.0, 1.0);
  float d = ell(uv - vec2(-0.5, 0.0), vec2(0.285, 0.26) * (0.3 + 0.7 * hp));
  d = mix(1.0, d, step(0.001, hp));
  float rs = 0.3 + 0.7 * rl;
  float ball = ell(uv - vec2(0.17, 0.05), vec2(0.34, 0.31) * rs);
  float arch = ell(uv - vec2(-0.17, -0.1), vec2(0.3, 0.11) * rs);
  float rest = smin(ball, arch, 0.14);
  float toe = 1.0;
  float tg = smoothstep(0.45, 1.0, rl);
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    float on = step(f + 0.5, p_toes);
    float t = length(uv - toeAt(f)) - toeR(f) * tg;
    toe = min(toe, mix(1.0, t, on));
  }
  d = smin(d, mix(1.0, rest, step(0.001, rl)), 0.16);
  d = min(d, toe);
  float deep = (1.0 - smoothstep(-0.16, 0.0, d)) * clamp(p_depth, 0.0, 1.6);
  vec3 col = c0 * (1.0 - 0.42 * min(deep, 1.0));
  // A lighter lip of clay round the pit, in c1.
  col = mix(col, c1, 0.75 * smoothstep(-0.075, -0.025, d) * step(d, 0.0));
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * The crescent of clay pushed up behind the heel: thick at the back of the heel and thinning to a point at each side.
 * `rise` (0 to 1) is how far it has come up, `height` how thick it stands at its fullest, `press` follows the heel
 * so the crescent hugs it. c0 is its body, c1 the light along its crest.
 */
export const clayRim = defineShape({
  name: 'clay-rim',
  about: 'A crescent of pushed-up clay behind the heel of a footprint pointing along +x. rise grows it, height sets how thick it stands.',
  params: { rise: 1, height: 1, press: 1, zoom: 1 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  uv *= p_zoom;
  float rise = clamp(p_rise, 0.0, 1.0);
  float hp = 0.3 + 0.7 * clamp(p_press, 0.0, 1.3);
  vec2 hr = vec2(0.285, 0.26) * hp;
  float thick = 0.04 + 0.1 * clamp(p_height, 0.0, 2.0);
  vec2 hc = vec2(-0.5, 0.0);
  float outer = ell(uv - hc, hr + vec2(thick, thick * 0.8) * rise);
  float cut = ell(uv - hc - vec2(0.13 * rise + 0.02, 0.0), hr * vec2(1.0, 1.04));
  float d = max(outer, -cut);
  d = mix(1.0, d, step(0.001, rise));
  float crest = (1.0 - smoothstep(-0.05, 0.0, d));
  vec3 col = mix(c1, c0, crest);
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * Short ridges of clay dragged out of the print by the toes: one from each toe dimple, fanned a little, each a
 * rounded line that tapers to a tip. `drag` (0 to 1) is how far they have been pulled, `length` how long they get,
 * `splay` how far they fan, `toes` how many. c0 is the clay of the ridge, c1 the light on its crest.
 */
export const clayRidges = defineShape({
  name: 'clay-ridges',
  about: 'Up to five short clay ridges pulled forward from the toes of a footprint pointing along +x. drag grows them, length and splay shape them.',
  params: { drag: 1, length: 0.3, splay: 0.5, toes: 5, thickness: 0.036, zoom: 1 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  uv *= p_zoom;
  float dr = clamp(p_drag, 0.0, 1.0);
  float d = 1.0;
  float crest = 0.0;
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    float on = step(f + 0.5, p_toes);
    float ang = (f - 2.0) * 0.16 * p_splay;
    vec2 dir = vec2(cos(ang), sin(ang));
    vec2 a = toeAt(f) + vec2(0.03, 0.0);
    float L = p_length * (0.7 + 0.3 * (1.0 - abs(f - 2.0) / 2.0) + 0.25 * hash21(vec2(f, floor(PLAY * 91.0)))) * dr;
    vec2 pa = uv - a;
    float h = clamp(dot(pa, dir) / max(L, 0.001), 0.0, 1.0);
    float w = p_thickness * (1.0 - 0.5 * h) * (0.4 + 0.6 * smoothstep(0.0, 0.2, dr));
    float di = length(pa - dir * h * L) - max(w, 0.75 * PIXEL);
    di = mix(1.0, di, on * step(0.002, L));
    crest = mix(crest, (1.0 - smoothstep(-w, 0.0, di)), step(di, d));
    d = min(d, di);
  }
  vec3 col = mix(c1, c0, crest);
  return vec4(inked(col, d), fill(d));
}`,
});
