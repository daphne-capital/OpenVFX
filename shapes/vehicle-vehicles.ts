// Shapes for a spinning tyre: the wheel itself, and the black patch of rubber it paints on the road.
import { defineShape } from '../core/define.ts';

/**
 * A wheel seen from the side: a tread of blocks with grooves between them, a rim with spokes, and cords that show
 * bright through the tread where it has worn thin. It turns by `turn` whole turns every layer period, so a looping
 * layer repeats seamlessly. c0 is the rubber, c1 the cords, c2 the rim.
 */
export const spinningTire = defineShape({
  name: 'spinning-tire',
  about: 'A side view of a turning wheel: tread blocks, worn cords showing bright, and a spoked rim. radius is a fraction of the quad half-size.',
  params: { radius: 0.88, blocks: 14, wear: 0.5, turn: 3, notch: 0.07, spokes: 5 },
  glsl: `vec4 shape(vec2 uv) {
  float TAUV = 6.2831853;
  float r = length(uv);
  float cell = TAUV / max(p_blocks, 3.0);
  float a = atan(uv.y, uv.x) + U * TAUV * p_turn;
  float f = abs(fract(a / cell) - 0.5) * 2.0;
  float groove = smoothstep(1.0 - 0.22, 1.0, f);
  float outerR = p_radius - p_notch * p_radius * groove;
  float d = r - outerR;
  float rimR = p_radius * 0.5;

  // Cords: each block wears by its own amount, and where it has worn the bright cords show along its top.
  float k = floor(a / cell);
  float h = hash21(vec2(mod(k, 64.0), 3.0));
  float worn = clamp(p_wear * 1.3 - h * 0.5, 0.0, 1.0);
  float depth = worn * p_radius * 0.2;
  float inCord = smoothstep(outerR - depth - 0.01, outerR - depth + 0.01, r) * step(0.001, worn);
  float threads = smoothstep(0.35, 0.65, abs(fract(a / cell * 5.0) - 0.5) * 2.0);
  vec3 cord = mix(c1, c0, 0.3 * threads);

  // Rim: a lip, a dished face and spoke holes.
  float spokeCell = TAUV / max(p_spokes, 2.0);
  float sa = abs(fract(a / spokeCell) - 0.5) * 2.0;
  float hole = (1.0 - smoothstep(0.32, 0.42, sa)) * step(rimR * 0.34, r) * (1.0 - step(rimR * 0.82, r));
  float lip = smoothstep(rimR - 0.03, rimR, r);
  vec3 face = mix(mix(c2, c0, 0.15), c0, hole * 0.9);
  vec3 body = mix(c0, mix(c0, c2, 0.18), smoothstep(rimR, rimR + 0.1, r) * (1.0 - smoothstep(rimR + 0.1, rimR + 0.2, r)));
  vec3 rgb = mix(face, body, lip);
  rgb = mix(rgb, cord, inCord * lip);
  return vec4(inked(rgb, d), fill(d));
}`,
});

/**
 * A patch of rubber laid on the road: an uneven black ring with glossy scuffs, hot on its inner side, and a faint
 * warm pool in the middle where the tyre is steaming. c0 is the rubber, c1 the heat, c2 the gloss. radius and width
 * are fractions of the quad half-size; a width at least as big as the radius leaves a solid disc.
 */
export const rubberPatch = defineShape({
  name: 'rubber-patch',
  about: 'An uneven black ring of burnt rubber on the ground, hot on the inside and glossy where it is fresh.',
  params: { radius: 0.7, width: 0.3, heat: 0.6, ragged: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 dir = uv / max(r, 1e-4);
  float wob = (vnoise(dir * 2.4 + PLAY * 17.0) - 0.5) * 0.4 * p_ragged;
  float outer = p_radius * (1.0 + wob);
  float inner = outer - p_width;
  float d = max(r - outer, inner - r);
  float scuff = vnoise(dir * 5.0 + vec2(r * 9.0, PLAY * 31.0));
  float gloss = smoothstep(0.66, 0.8, scuff);
  float hot = (1.0 - smoothstep(inner, inner + p_width * 0.6, r)) * p_heat;
  vec3 rgb = mix(c0, c2, gloss * 0.45);
  rgb = mix(rgb, c1, clamp(hot, 0.0, 1.0));
  float pool = EDGE * p_heat * 0.4 * (1.0 - smoothstep(0.0, max(inner, 0.05), r)) * step(0.0, inner);
  float cover = max(fill(d), pool);
  return vec4(inked(mix(c1, rgb, clamp(fill(d) / max(cover, 1e-4), 0.0, 1.0)), d), cover);
}`,
});
