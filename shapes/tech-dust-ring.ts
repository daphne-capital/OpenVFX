// Shapes for dust a downdraft pushes across the ground. Use them with space: 'ground'.
import { defineShape } from '../core/define.ts';

/**
 * Both shapes read the same patchy field round the ring, fixed for the whole play (`PLAY`): where it is low, the
 * grass lies down. The wave is thin there; the ridges are strongest where the field is high (the uncut edge).
 */
const FIELD = `float field(vec2 dir) { return fbm(dir * 1.7 + vec2(PLAY * 31.0, 7.0)); }`;

/**
 * A ragged band of dust running round a circle: c0 the body, c1 the bright leading edge, c2 the trailing edge. It
 * thins to nothing in patches (`gaps`) and its edges break up (`grain`).
 */
export const dustWave = defineShape({
  name: 'dust-wave',
  about: 'A ragged ring of dust: leading edge c1, body c0, trailing edge c2. gaps thins it in patches, grain roughens its edges.',
  params: { radius: 0.7, width: 0.16, gaps: 0.5, grain: 0.6, bloom: 1 },
  glsl: `${FIELD}
vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 dir = uv / max(r, 1e-4);
  float thin = 1.0 - smoothstep(0.34, 0.56, field(dir));
  float body = 1.0 - p_gaps * thin;
  float rough = (fbm(uv * 6.0 + vec2(SEED * 13.0, 3.0)) - 0.5) * p_grain;
  float hw = max(p_width * 0.5 * body, 0.0);
  float d = abs(r - p_radius + rough * p_width) - hw;
  float x = (r - p_radius) / max(hw, 1e-3);
  vec3 col = mix(mix(c0, c2, clamp(-x, 0.0, 1.0) * 0.85), c1, clamp(x, 0.0, 1.0) * 0.9);
  float soft = EDGE * 0.35 * p_bloom * halo(max(d, 0.0), p_width * 1.2 + 0.02) * smoothstep(0.0, 0.3, body) * smoothstep(0.0, 0.02, p_width);
  float a = max(fillw(d, 0.3) * step(0.0005, hw), soft);
  float inkD = d * max(1.0, 0.12 / max(hw * 2.0, 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});

/**
 * Up to three broken ridge lines of dust left along a circle: c0 the inner ridge, c2 the outer ones, c1 the crest.
 * The lines break into dashes by noise and hold best where the shared field is high (`cover` is how much of each
 * line is left).
 */
export const dustRidge = defineShape({
  name: 'dust-ridge',
  about: 'Three broken ridge lines of dust along a circle, strongest where the grass stands. cover is how much of each line shows.',
  params: { radius: 0.8, width: 0.03, spacing: 0.05, cover: 0.6, bloom: 1 },
  glsl: `${FIELD}
vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 dir = uv / max(r, 1e-4);
  float held = smoothstep(0.34, 0.56, field(dir));
  float d = 1e3;
  float near = 0.0;
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float m = vnoise(dir * (3.0 + 2.0 * fk) + vec2(PLAY * 50.0 + fk * 9.0, fk * 5.0));
    float q = m * 0.6 + held * 0.4;
    float hw = max(p_width * 0.5 * (1.0 - 0.22 * fk), 0.75 * PIXEL);
    float dd = max(abs(r - (p_radius + fk * p_spacing)) - hw, (1.0 - p_cover - q) * 0.4);
    if (dd < d) { d = dd; near = fk; }
  }
  float onLine = step(0.0005, p_width) * step(0.0005, p_cover);
  float crest = EDGE * 0.0 + clamp(1.0 - near, 0.0, 1.0) * 0.5;
  vec3 col = mix(mix(c0, c2, clamp(near * 0.6, 0.0, 1.0)), c1, crest * step(near, 0.5));
  float soft = EDGE * 0.3 * p_bloom * halo(max(d, 0.0), p_width * 2.0 + 0.02) * smoothstep(0.0, 0.02, p_width);
  float a = max(fillw(d, 0.3), soft) * onLine;
  return vec4(inked(col, d * max(1.0, 0.12 / max(p_width, 1e-4))), a);
}`,
});
