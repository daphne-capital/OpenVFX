// Shapes of the Appalachian ridges effect (ambient.appalachian): a stack of mountain ridges that pale into haze with
// distance, and the valley mist lying in front of the far ones. Both fill a landscape-shaped quad; uv is -1..1 across it,
// y up, and the sky above the crests is left clear (the game's own picture shows through).
import { defineShape } from '../core/define.ts';

/** Shared GLSL. `cel` is 1 in a flat theme (hard edges), where gradients are drawn in a few solid steps instead. */
const COMMON = `float cel() {
  return 1.0 - smoothstep(0.1, 0.4, EDGE);
}
/** How much of the quad's side and bottom edges are kept: a soft feather where the theme is soft, a hard cut where flat. */
float window(vec2 uv) {
  float c = cel();
  float side = mix(1.0 - smoothstep(0.68, 0.94, abs(uv.x)), step(abs(uv.x), 0.94), c);
  float low = mix(smoothstep(-0.94, -0.74, uv.y), step(-0.94, uv.y), c);
  return side * low;
}
`;


/**
 * The ridges. Ridge i of `count` (0 the farthest, count - 1 the nearest) is drawn from `lo` to `hi`, far to near, each
 * over the one before. Its colour runs from c0 (the near, full colour) through c1 to c2 (the pale haze) with distance:
 * `haze` x `fade` says how quickly. Each ridge also pales toward its foot, and a band of extra haze `drift` times a
 * period crosses them all. `rise` lifts the crests out of the ground (0 all sunk, 1 standing).
 */
export const ridgeStack = defineShape({
  name: 'ridge-stack',
  about: 'Layered mountain ridges fading to a pale haze with distance: c0 near, c1 middle, c2 far. `count` ridges in all, `lo` to `hi` of them drawn; `haze` and `fade` set how fast they pale, `relief` and `rugged` their height and roughness, `rise` 0..1 lifts them out of the ground, `drift` is the haze bands crossing per period (a whole number).',
  params: { count: 5, lo: 0, hi: 4, haze: 1, fade: 1, relief: 1, rugged: 1, drift: 1, rise: 1 },
  glsl: `${COMMON}
/** Height of the crest of ridge i (0 farthest) at x, from the far horizon (0.55) toward the near slope (-0.45). */
float crest(float x, float fi, float t) {
  float f = mix(1.4, 2.6, t) * p_rugged;
  float ph = fi * 7.31 + PLAY * 13.0;
  float big = sin(x * f * 1.3 + ph) * 0.55 + sin(x * f * 2.9 + ph * 1.7) * 0.25;
  float fine = (vnoise(vec2(x * f * 3.0 + ph, fi)) - 0.5) * (0.4 - 0.22 * t);
  float amp = mix(0.18, 0.22, t) * p_relief;
  float trees = (vnoise(vec2(x * 34.0 + fi * 3.1, 2.0)) - 0.5) * 0.035 * t * (1.0 - 0.6 * cel());
  return mix(0.60, -0.36, t) + amp * (big + fine) + trees;
}
vec4 shape(vec2 uv) {
  float c = cel();
  float n = max(p_count, 1.0);
  float x = uv.x * ASPECT;
  vec3 col = c0;
  float cover = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float on = step(p_lo - 0.5, fi) * step(fi, p_hi + 0.5) * step(fi + 0.5, n);
    float t = n > 1.5 ? fi / (n - 1.0) : 1.0;
    float depth = 1.0 - t;
    float up = smoothstep(0.0, 1.0, p_rise * 1.4 - 0.35 * depth);
    float top = mix(-1.4, crest(x, fi, t), up);
    float d = uv.y - top;
    // How pale this ridge is: none at the nearest, most at the farthest.
    float haze = 1.0 - exp(-p_haze * 2.3 * depth * p_fade);
    vec3 tone = mix(mix(c0, c1, smoothstep(0.0, 0.6, haze)), c2, 0.85 * smoothstep(0.5, 1.0, haze));
    // Deepen each crest slightly in soft themes so every ridgeline reads sharply against the misty slope behind it.
    float crestShade = mix(mix(0.74, 1.0, smoothstep(0.0, 0.26, -d)), 1.0, c);
    tone *= crestShade;
    // Paler toward the foot, where the valley air lies, and under a band of extra haze that drifts across.
    float foot = smoothstep(0.08, 0.78, -d);
    foot = mix(foot, step(0.5, foot), c);
    float band = 0.5 + 0.5 * cos(6.2831853 * (x * 0.17 * (1.0 + 0.19 * fi) - U * p_drift + 0.23 * fi));
    band = mix(band, step(0.62, band), c);
    float pale = clamp(foot * (0.35 + 0.5 * depth) * min(p_haze, 1.4) + 0.2 * band * depth * min(p_haze, 1.4), 0.0, 0.9);
    vec3 rgb = inked(mix(tone, c2, pale), d);
    float m = fillw(d, 0.06) * on;
    col = mix(col, rgb, m);
    cover = 1.0 - (1.0 - cover) * (1.0 - m);
  }
  return vec4(col, cover * window(uv));
}`,
});

/**
 * The valley: a bank of pale mist lying across the foot of the far ridges, c1 at its top thickening to c0 (a soft
 * gray-blue) where it sinks into the ground. Soft themes feather its top; flat themes draw it as two solid steps.
 */
export const valleyMist = defineShape({
  name: 'valley-mist',
  about: 'A bank of valley mist across the quad: c1 pale at its top edge, c0 where it lies deep, c2 in a faint band along the top. `level` is its top edge (-1..1), `depth` how far it feathers, `rise` 0..1 lifts it in, `drift` is how many times its edge sways per period (a whole number).',
  params: { level: -0.2, depth: 0.45, rise: 1, drift: 1 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float c = cel();
  float x = uv.x * ASPECT;
  float wave = 0.045 * sin(x * 0.9 + PLAY * 9.0) + 0.03 * sin(x * 2.3 + PLAY * 4.0 - 6.2831853 * U * p_drift);
  float top = p_level + wave - (1.0 - p_rise) * 1.2;
  float d = uv.y - top;
  float into = clamp(-d / max(p_depth, 0.05), 0.0, 1.0);
  float body = mix(smoothstep(0.0, 1.0, into) * 0.92 * fillw(d, 0.06), step(0.0, -d), c);
  float deep = mix(into, step(0.45, into), c);
  vec3 rgb = inked(mix(c1, c0, deep), d);
  float lip = mix(1.0 - smoothstep(0.0, 0.5, into), 0.0, c);
  rgb = mix(rgb, c2, lip * 0.35);
  return vec4(rgb, body * window(uv));
}`,
});
