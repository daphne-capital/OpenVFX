import { defineShape } from '../core/define.ts';

// The top half stretches into the thread. Keep the lower hemisphere round so the
// reflected crescent stays on the heavy end as the neck draws out and recoils.
export const oilLens = defineShape({
  name: 'clear-oil-lens',
  about: 'A clear pendant with a drawn neck, a thin-film rim and a travelling reflection.',
  params: { pull: 0, shine: 0, rim: 0.28, film: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.89;
  float h = max(q.y, 0.0);
  q.x *= 1.0 + p_pull * h * h * (1.0 + h);
  q.y += p_film * 0.09 * sin(4.0 * q.x + PLAY * 6.28);
  float r = length(q);
  float d = r - 1.0;
  float side = clamp(0.5 + 0.5 * q.x - 0.3 * q.y, 0.0, 1.0);
  float fringe = smoothstep(0.68, 0.92, r);
  vec3 dye = mix(c0, c1, 0.2 + 0.76 * fringe);
  float band = abs(length(q - vec2(-0.08, 0.32)) - 0.91);
  float caustic = stroke(band, 0.21 + 0.08 * p_film) * smoothstep(0.4, 0.66, side);
  vec3 col = mix(dye, c2, max(caustic, side * (1.0 - fringe) * 0.6));
  vec2 lamp = q - vec2(-0.34 + p_shine, 0.28);
  lamp = vec2(0.74 * lamp.x + 0.67 * lamp.y, -0.67 * lamp.x + 0.74 * lamp.y);
  float fleck = fillw(length(lamp * vec2(1.0, 2.55)) - 0.32, 0.18);
  fleck = max(fleck, fillw(length(q - vec2(-0.52, -0.12)) - 0.085, 0.09));
  float edge = length(q + vec2(0.03, 0.03)) - (1.0 - p_rim);
  float opacity = max(max(caustic, fleck), fillw(-edge, 0.32));
  if (EDGE > 0.2) opacity = 0.13 + 0.87 * opacity;
  col = mix(col, c2, fleck);
  return vec4(inked(col, d), fillw(d, 0.38) * opacity);
}`,
});

export const oilFlash = defineShape({
  name: 'clear-oil-flash',
  about: 'A tapered four-point reflection with a bright centre and long vertical tips.',
  params: { waist: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float d = (a.x + p_waist) * (a.y + p_waist) - p_waist * (0.9 + p_waist);
  float f = fillw(d, 0.14);
  float r = length(a);
  return vec4(mix(c0, c1, smoothstep(0.09, 0.55, r)), max(f, EDGE * 0.48 * halo(r, 0.8)));
}`,
});
