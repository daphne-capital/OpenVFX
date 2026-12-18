import { defineShape } from '../core/define.ts';

// A radial pleat, viewed head-on. The outer triangle turns over a chord of
// the ray. Past edge-on it shows its reverse face on top of the inner facets.
export const starPleat = defineShape({
  name: 'star-pleat',
  about: 'Faceted star points with tips that fold back over their roots.',
  params: { points: 8, root: 0.32, crease: 0.39, fold: 0, hole: 0.15, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float halfStep = 3.14159265 / p_points;
  float angle = atan(uv.y, uv.x + 0.000001) - p_phase;
  float local = mod(angle + halfStep, 2.0 * halfStep) - halfStep;
  vec2 q = r * vec2(cos(local), abs(sin(local)));
  vec2 valley = p_root * vec2(cos(halfStep), sin(halfStep));
  vec2 hinge = mix(valley, vec2(0.92, 0.0), p_crease);
  float turn = cos(3.14159265 * p_fold);
  float reach = (0.92 - hinge.x) * turn;
  // The broad underside fans out as it lands on the face beneath it.
  float span = hinge.y * (1.0 + 0.36 * max(-turn, 0.0));
  float side = dot(q - valley, normalize(vec2(valley.y, 0.92 - valley.x)));
  float lid = dot(q - vec2(hinge.x, span), normalize(vec2(span, abs(reach))) * vec2(sign(reach), 1.0));
  float edge = reach > 0.0 ? max(side, lid) : max(side, q.x - hinge.x);
  // Beyond a sharp tip the distance to either extended side alone is too
  // small. Bound the halo by the actual outermost point of the folded ray.
  float outer = max(length(hinge), hinge.x + max(0.0, reach));
  float d = max(max(edge, r - outer), p_hole - r);
  float ridge = 1.0 - smoothstep(0.0, 0.55 * valley.y, q.y);
  float face = smoothstep(-0.012, 0.012, r * sin(local));
  vec3 rgb = mix(c0, c1, face);
  rgb = mix(rgb, c2, 0.34 * ridge);
  float reverse = reach < 0.0 ? fillw(lid, 0.08) : 0.0;
  rgb = mix(rgb, mix(c2, c0, 0.35 * face), reverse);
  float seam = abs(q.x - hinge.x) - 0.012;
  rgb = mix(rgb, c2, fillw(seam, 0.06) * (0.3 + 0.7 * sin(3.14159265 * p_fold)));
  float a = max(fillw(d, 0.25), EDGE * 0.32 * halo(max(d, 0.0), 0.075));
  return vec4(inked(rgb, d * 3.0), a);
}`,
});

// Repeat a single tapered glint in angular sectors between the pleats.
export const valleyLights = defineShape({
  name: 'valley-lights',
  about: 'A circle of small radial glints, alternating in reach.',
  params: { count: 8, phase: 0, length: 0.08 },
  glsl: `vec4 shape(vec2 uv) {
  float stepAngle = 6.2831853 / p_count;
  float theta = atan(uv.y, uv.x + 0.000001) - p_phase;
  float cell = mod(floor(theta / stepAngle), p_count);
  float a = mod(theta, stepAngle) - 0.5 * stepAngle;
  float reach = 0.66 + 0.15 * cos(cell * 2.4 + p_phase);
  vec2 q = length(uv) * vec2(cos(a), sin(a)) - vec2(reach, 0.0);
  float span = p_length * (1.0 - 0.3 * mod(cell, 2.0));
  float d = length(q * vec2(1.0, 1.85)) - span;
  vec3 rgb = mix(c0, c1, 1.0 - smoothstep(0.0, max(0.001, span), length(q)));
  return vec4(inked(rgb, d * 5.0), fillw(d, span));
}`,
});
