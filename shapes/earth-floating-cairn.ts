import { defineShape } from '../core/define.ts';

// Unequal breaks in the two shoulders keep neighbouring slabs from nesting like tiles.
export const cairnSlab = defineShape({
  name: 'cairn-slab',
  about: 'A chipped river stone with a split face and a vein catching the light.',
  params: { cut: 0, light: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y + x * p_cut * 0.09;
  float crown = max(y - 0.81, max(y + 0.59*x - 1.07 - p_cut*0.09, y - 1.31*x - 1.36));
  float foot = max(-y - 0.78, max(-y - 1.03*x - 1.29 + p_cut*0.11, -y + 1.94*x - 1.76));
  float edge = max(x + 0.10*y - 0.90, -x + 0.18*y - 0.88);
  float d = max(edge, max(crown, foot));
  float ledge = 0.30 + p_cut*0.12 + abs(x + 0.21)*0.25 - x*0.15;
  float split = x - 0.22*y - 0.31 - p_cut*0.28;
  float base = -0.42 + 0.13*x + 0.55*max(0.0, -split - 0.63);
  vec3 face = mix(c1, c0, 0.26) * 0.64;
  if (split > 0.0) face = c1 * 0.44;
  if (x + 0.27*y < -0.52 + p_cut*0.16) face = mix(c1,c0,0.64)*0.75;
  if (y < base) face = c1 * 0.24;
  if (y > ledge) face = mix(c0, c2, 0.20 + 0.55*p_light);
  float seam = abs(y - ledge) - 0.057 - 0.042*p_light;
  float fork = abs(split + 0.32*abs(y - 0.08)) - 0.03;
  float vein = min(seam, max(fork, max(y - ledge, -y - 0.26)));
  face = mix(face, c2, fillw(vein, 0.08)*(0.50 + 0.50*p_light));
  return vec4(inked(face, d), fillw(d, 0.23));
}`,
});

export const cairnSun = defineShape({
  name: 'cairn-sun',
  about: 'Gold rays pulled into a long horizontal flare with a hot four-point centre.',
  params: { beam: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float ray = min(q.y + 0.085*q.x, q.x + 0.17*q.y);
  float diagonal = max(abs(q.x - q.y) - 0.040, q.x + q.y - 0.52);
  float d = min(ray - p_beam, min(diagonal, q.x + q.y - 0.23));
  d = max(d, length(q) - 0.94);
  vec3 fire = mix(c0, c1, 1.0 - smoothstep(0.04, 0.23, length(q)));
  return vec4(fire, fillw(d, 0.11));
}`,
});
