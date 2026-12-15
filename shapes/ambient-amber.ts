// The shapes of a cluster of lights hanging above a dark ridge: the lights themselves, each pulsing out of step with the
// others, and the ridge silhouette with the lights' glow along its crest. Colours come only from c0, c1 and c2.
import { defineShape } from '../core/define.ts';

/**
 * Up to eight lights hanging in a loose cluster (the quad's middle band). Each drifts a little on its own slow circle and
 * flickers at its own rate and phase; the rates are whole numbers of pulses per loop, so the cluster closes its loop
 * with no jump. A light is a hot centre (c1) inside its body (c0); soft themes add a halo (c2). A dim light shrinks,
 * so flat themes show the flicker as size. `size` is a light's radius, `rate` its pulses per loop, `depth` how far it
 * dims (0 burns steadily, 1 nearly goes out), `drift` how far it wanders, all as fractions of the quad's half-size.
 */
export const amberCluster = defineShape({
  name: 'amber-cluster',
  about: 'Up to eight lights flickering out of step: c0 body, c1 hot centre, c2 halo. count, size, rate (pulses per loop), depth, drift.',
  params: { count: 6, size: 0.075, rate: 2, depth: 0.7, drift: 0.03 },
  glsl: `float rnd(float i, float k) { return hash21(vec2(i * 7.31 + k, floor(PLAY * 97.0) + k * 3.7)); }
vec4 shape(vec2 uv) {
  float d = 1.0;
  float hl = 0.0;
  float t = 1.0;
  float soft = clamp((EDGE - 0.2) * 2.0, 0.0, 1.0);
  for (int i = 0; i < 8; i++) {
    float f = float(i);
    float on = step(f + 0.5, p_count);
    vec2 pos = vec2((rnd(f, 1.0) - 0.5) * 1.0, (rnd(f, 2.0) - 0.5) * 0.4);
    float c1x = floor(1.0 + 2.0 * rnd(f, 3.0));
    float c1y = floor(1.0 + 2.0 * rnd(f, 5.0));
    pos += p_drift * vec2(sin(6.2831853 * (U * c1x + rnd(f, 4.0))), cos(6.2831853 * (U * c1y + rnd(f, 6.0))));
    float cycles = max(1.0, floor(p_rate * (0.7 + 0.6 * rnd(f, 7.0)) + 0.5));
    float ph = 6.2831853 * (U * cycles + rnd(f, 8.0));
    float w = 0.5 + 0.5 * (0.72 * sin(ph) + 0.28 * sin(2.0 * ph + 6.0 * rnd(f, 9.0)));
    float lit = mix(1.0, w * w * (3.0 - 2.0 * w), clamp(p_depth, 0.0, 1.0));
    float r = p_size * (0.7 + 0.6 * rnd(f, 10.0)) * (0.5 + 0.5 * lit);
    float di = length(uv - pos) - r;
    float body = mix(1.0, di, on);
    if (body < d) { d = body; t = clamp(length(uv - pos) / max(r, 0.001), 0.0, 1.0); }
    hl = max(hl, on * lit * halo(max(di, 0.0), r * 2.2));
  }
  float a = max(fill(d), soft * 0.55 * hl);
  vec3 body = mix(c1, c0, smoothstep(0.0, 0.9, t));
  vec3 col = mix(c2, body, step(d, 0.0));
  return vec4(inked(col, d), a);
}`,
});

/**
 * A ridge silhouette across the bottom of the quad: the land under the lights, c0 pulled dark, with the lights' glow
 * along its crest (c1). `height` lifts the crest, `rim` is how much of the crest the lights catch, `rough` how jagged
 * it is. Solid in every theme.
 */
export const amberRidge = defineShape({
  name: 'amber-ridge',
  about: 'A dark ridge silhouette filling the bottom of the quad, lit along its crest: c0 land, c1 crest light. height, rim, rough.',
  params: { height: 0.5, rim: 0.7, rough: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float a = PLAY * 6.2831853;
  float y = -0.2 + p_height * 0.3
    + 0.12 * sin(2.7 * uv.x + a) + 0.07 * p_rough * sin(6.3 * uv.x + 2.0 * a) + 0.035 * p_rough * sin(15.0 * uv.x + 3.0 * a);
  y -= 0.7 * smoothstep(0.55, 1.0, abs(uv.x));
  float d = (uv.y - y) * 0.85;
  float edge = max(d, -0.62 - uv.y);
  float crest = smoothstep(-0.18, -0.02, d) * step(d, 0.0) * clamp(p_rim, 0.0, 1.0);
  vec3 land = c0 * 0.6;
  vec3 col = mix(land, c1, crest * 0.85);
  return vec4(inked(col, edge), fill(edge));
}`,
});
