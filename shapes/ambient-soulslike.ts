// Shapes for a kindled brazier: a flickering flame and the warm dome of light that swells round it.
import { defineShape } from '../core/define.ts';

/**
 * A teardrop flame, three nested tongues (c0 outer, c1 middle, c2 hot core). It stands from the bottom of its quad
 * (uv y -0.9) to 0.6, leaving room above for its glow. It licks sideways and up and down by whole `n` cycles of the
 * layer's time, so a looping layer repeats exactly.
 */
export const emberFlame = defineShape({
  name: 'ember-flame',
  about: 'A flickering flame of three nested tongues: c0 outer, c1 middle, c2 core. n whole flicker cycles per layer period, sway leans the tip, lick stretches it.',
  params: { n: 5, sway: 0.25, lick: 0.5, fat: 1 },
  glsl: `float flameD(vec2 uv, float sc, float top) {
  float yy = clamp((uv.y + 0.9) / 1.5, 0.0, 1.5);
  float k = 6.2831853 * p_n * U;
  float sw = p_sway * yy * yy * (0.6 * sin(k + yy * 3.0 + PLAY * 6.0) + 0.4 * sin(2.0 * k + yy * 5.0 + 1.7));
  float tp = top * (1.0 + 0.1 * p_lick * sin(k + 1.0 + PLAY * 3.0));
  float t = yy / tp;
  float w = sc * p_fat * 0.58 * pow(max(1.0 - t, 0.0), 1.1) * (0.55 + 0.45 * smoothstep(0.0, 0.25, t));
  float d = abs(uv.x - sw) - w;
  return max(d, max(-(uv.y + 0.9), (yy - tp) * 1.5)) * 0.85;
}
vec4 shape(vec2 uv) {
  float dO = flameD(uv, 1.0, 1.0);
  float dM = flameD(uv, 0.6, 0.7);
  float dC = flameD(uv, 0.32, 0.42);
  float aM = fillw(dM, 0.3);
  float aC = fillw(dC, 0.2);
  vec3 col = mix(mix(c0, c1, aM), c2, aC);
  float a = max(fill(dO), EDGE * 0.45 * halo(max(dO, 0.0), 0.4) * step(-0.9, uv.y));
  return vec4(inked(col, dO), a);
}`,
});

/**
 * A dome of warm light standing on y = 0 (only the upper half is drawn): a bright rim, a pool of light inside it
 * (`fill`, 0 for none: flat themes draw no see-through paint) and a ring of short dashes, a little inside the rim,
 * that turns whole `turn` times per layer period.
 */
export const emberDome = defineShape({
  name: 'ember-dome',
  about: 'A half dome of light: c0 rim, c1 pool of light, c2 a ring of dashes turning inside it. radius and rim are fractions of the quad half-size.',
  params: { radius: 0.8, rim: 0.06, fill: 1, dashes: 12, turn: 1, dash: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float R = p_radius;
  float dRim = max(abs(r - R) - p_rim * 0.5, -uv.y);
  float aR = fillw(dRim, p_rim);
  float dFill = max(r - R, -uv.y);
  float x = clamp(1.0 - r / R, 0.0, 1.0);
  float aF = fill(dFill) * p_fill * (0.15 + 0.85 * pow(x, 1.4));
  float ang = atan(uv.y, uv.x) / 6.2831853 + U * p_turn;
  float cell = fract(ang * p_dashes);
  float dDash = max(abs(r - R * 0.8) - p_rim * 0.35 * p_dash, max(abs(cell - 0.5) - 0.18, -uv.y));
  float aD = fillw(dDash, p_rim) * step(0.001, p_dash);
  vec3 col = mix(c1, c2, aD);
  col = mix(col, c0, aR);
  return vec4(col, max(aF, max(aR, aD)));
}`,
});
