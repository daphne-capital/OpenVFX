import { defineShape } from '../core/define.ts';

/** A rounded belly, a drawn-out neck and two opposing reflections from the same light. */
export const airborneBead = defineShape({
  name: 'airborne-bead',
  about: 'A liquid lens with a tapering tip, a curved window reflection and a lower caustic.',
  params: { pull: 0.5, tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.y += 0.12 * p_pull;
  q.x *= 1.0 + p_pull * q.y * (0.63 + 0.45 * q.y);
  q.y /= 1.0 + p_pull * (0.29 * q.y - 0.08);
  float r = length(q);
  float d = r - 0.76;
  float limb = smoothstep(0.46, 0.74, r);
  float shade = smoothstep(-0.55, 0.55, q.y - 0.38 * q.x);
  vec3 body = mix(c0, c1, 0.08 + 0.86 * shade) * (1.0 - 0.32 * shade);
  float pool = length((q - vec2(0.15, -0.38)) * vec2(1.0, 1.65));
  body = mix(body, c2, 0.94 * (1.0 - smoothstep(0.14, 0.51, pool)));
  body = mix(body, mix(c1, c0, shade), limb);
  vec2 w = rot2(p_tilt) * q;
  float arc = abs(length(w - vec2(0.07, -0.07)) - 0.61) - 0.105;
  float key = max(arc, length(w - vec2(-0.36, 0.29)) - 0.29);
  float dotD = length(w - vec2(0.01, 0.49)) - 0.081;
  body = mix(body, c2 + 0.94 * c0, fillw(min(key, dotD), 0.11));
  float alpha = 1.0 - EDGE * 0.34 * (1.0 - limb) * (1.0 - shade);
  return vec4(inked(body, d), fill(d) * alpha);
}`,
});

export const glintNeedle = defineShape({
  name: 'glint-needle',
  about: 'Four tapering rays at the point where the light catches the bead.',
  params: { waist: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = abs(uv);
  float d = (p.x + p.y + p.x * p.y / p_waist - 0.91) / (1.0 + max(p.x, p.y) / p_waist);
  float r = length(p);
  float a = max(fillw(d, 0.18), EDGE * 0.54 * halo(r, 0.53));
  return vec4(mix(c0, c1, smoothstep(0.24, 0.9, r)), a);
}`,
});
