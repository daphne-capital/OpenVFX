import { defineShape } from '../core/define.ts';

/** Turned brass with a rolled edge, radial brushing and a recessed centre. */
export const regulatorWeight = defineShape({
  name: 'regulator-weight',
  about: 'A machined pendulum weight with a fluted bezel and a pair of stop bars in the hub.',
  params: { tilt: 0, lock: 0, facets: 16 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float edge = r - 0.93;
  float a = atan(uv.y, uv.x + 0.00001);
  float light = cos(a - 2.1 + p_tilt);
  float band = sin(3.0 * a + p_tilt * 2.0 + r * 1.5);
  float shine = pow(max(band, 0.0), 6.0);
  vec3 brass = c0 * (0.77 + 0.18 * light + 0.09 * band);
  vec3 face = mix(brass, c1, 0.72 * shine);
  float rim = smoothstep(0.69, 0.72, r);
  float ribs = smoothstep(0.15, 0.8, cos(a * p_facets));
  vec3 milling = mix(0.58 * c0, c0, 0.62 + 0.3 * light + 0.29 * ribs);
  face = mix(face, milling, rim);
  face = mix(face, c0 * 0.32, stroke(r - 0.69, 0.045));
  face = mix(face, c1, stroke(r - 0.84, 0.047) * (0.52 + 0.47 * light));
  face = mix(face, c0 * 0.40, fillw(r - 0.435, 0.4));
  face = mix(face, c2 * 0.67, fillw(r - 0.38, 0.36));
  float stud = length(uv) - 0.16 * (1.0 - p_lock);
  face = mix(face, c0, fillw(stud, 0.15) * (1.0 - p_lock));
  vec2 bar = abs(vec2(abs(uv.x) - 0.125, uv.y)) - vec2(0.063, 0.212) * p_lock;
  face = mix(face, c1, fillw(max(bar.x, bar.y), 0.1) * p_lock);
  return vec4(inked(face, edge), fill(edge));
}`,
});
