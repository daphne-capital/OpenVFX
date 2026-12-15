import { defineShape } from '../core/define.ts';

/**
 * A torso as a distance in units: broad shoulders tapering to the waist, a short neck, `bulge` units of swelling all
 * round. The body's own coordinates: y is 0.05 at the middle of the chest, the waist is at -0.73, the shoulders at
 * 0.83 and the top of the neck (the collar) at 1.06. A shape's local point is `uv * SIZE / p_k + (0, 0.15)`, so with
 * the quad centred 0.15 k above the effect's origin the body is k units per body unit.
 */
const BODY = `float body(vec2 p, float bulge) {
  float w = mix(0.52, 0.68, smoothstep(-0.72, 0.5, p.y)) + bulge;
  vec2 q = vec2(abs(p.x) - w + 0.2, abs(p.y - 0.05) - (0.78 + bulge) + 0.2);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.2;
  // The neck flares into the shoulders.
  float neck = max(abs(p.x) - 0.14 - 0.4 * bulge, abs(p.y - 0.92) - 0.14);
  float k = 0.12;
  float h = clamp(0.5 + 0.5 * (neck - d) / k, 0.0, 1.0);
  return mix(neck, d, h) - k * h * (1.0 - h);
}`;

/** The torso as glass: a thin wall all round and, in a soft theme, a faint tint inside. */
export const torsoGlass = defineShape({
  name: 'torso-glass',
  about: 'A torso outline: c0 the wall. k is its size, bulge how far it is swollen, wall the wall\'s thickness, tint the faint see-through body (soft themes only).',
  params: { k: 1, bulge: 0, wall: 0.05, tint: 0.14 },
  thin: 'wall',
  glsl: `${BODY}
vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE / p_k + vec2(0.0, 0.15);
  float d = body(p, p_bulge) * p_k / SIZE.y;
  float wall = max(p_wall * p_k, 1.5 * PIXEL * SIZE.y) / SIZE.y;
  float band = fill(abs(d + 0.5 * wall) - 0.5 * wall);
  float soft = step(0.2, EDGE);
  return vec4(c0, max(band, soft * p_tint * fill(d)));
}`,
});

/** Liquid filling the torso to a level, with a lightly waving surface. */
export const torsoFill = defineShape({
  name: 'torso-fill',
  about: 'Liquid inside a torso up to level (0 empty, 1 to the shoulders): c0 at the bottom, c1 near the surface. wave is how much the surface slops.',
  params: { k: 1, bulge: 0, level: 0.5, wave: 1 },
  glsl: `${BODY}
vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE / p_k + vec2(0.0, 0.15);
  float db = body(p, p_bulge);
  float y0 = -0.73;
  float surf = y0 + p_level * 1.62 + p_wave * 0.03 * sin(p.x * 7.0 + U * 12.5663706);
  float d = max(db, p.y - surf) * p_k / SIZE.y;
  float t = clamp((p.y - y0) / max(0.05, surf - y0), 0.0, 1.0);
  return vec4(inked(mix(c0, c1, t * t), d), fill(d) * step(0.004, p_level));
}`,
});
