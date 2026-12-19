import { defineShape } from '../core/define.ts';

/** The soft foot behind a sucker, with a shadowed cavity and a ridge on the lower lip. */
export const suckerFoot = defineShape({
  name: 'sucker-foot',
  about: 'A cupped depression seen from the underside of a tentacle.',
  params: { press: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 0.10);
  float r = length(q);
  float d = r - 0.84;
  float bevel = smoothstep(0.48, 0.76, r) * (1.0 - smoothstep(0.76, 0.86, r));
  vec3 skin = mix(c1 * 0.42, c0, bevel * (0.72 - 0.24 * q.y));
  float throat = length(uv - vec2(0.0, 0.10));
  float inner = smoothstep(0.14 + 0.08 * p_press, 0.47, throat);
  float fold = 1.0 - smoothstep(0.015, 0.085, abs(throat - 0.34));
  vec3 well = mix(c1 * 0.13, c2, inner * (0.42 - 0.65 * uv.y));
  well = mix(well, c0, fold * clamp(0.16 - 1.4 * uv.y, 0.0, 0.65));
  return vec4(inked(mix(well, skin, smoothstep(0.46, 0.61, length(uv))), d), fill(d));
}`,
});

/** A contracting lip. The lobed edge catches a travelling reflection as it tightens. */
export const suckerLip = defineShape({
  name: 'sucker-lip',
  about: 'A scalloped, luminous annulus with a revolving wet highlight.',
  params: { press: 0.5, rim: 0.18, angle: 0, chase: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  float radius = length(uv);
  vec2 n = uv / max(0.001, radius);
  vec2 twice = vec2(n.x*n.x - n.y*n.y, 2.0*n.x*n.y);
  float lobe = 2.0 * twice.x * twice.y;
  float ridge = 0.57 + 0.06 * p_press + 0.022 * lobe;
  float facing = dot(n, vec2(cos(p_angle), sin(p_angle)));
  float beam = smoothstep(0.35, 0.96, facing);
  float spot = smoothstep(0.91, 0.999, facing);
  float light = mix(p_press, beam, p_chase);
  float w = p_rim * (0.62 + 0.84 * light);
  float d = abs(radius - ridge) - w * 0.5;
  float roundness = 1.0 - smoothstep(0.0, w * 0.55, abs(radius - ridge));
  vec3 lip = mix(c0 * 0.62, c1, 0.22 + 0.72 * light);
  lip = mix(lip, c2, roundness * (0.09 + 0.46 * light) + spot * 0.39);
  float shine = EDGE * (0.09 + 0.44 * light) * halo(max(d, 0.0), 0.16);
  return vec4(lip, max(stroke(radius - ridge, w), shine));
}`,
});
