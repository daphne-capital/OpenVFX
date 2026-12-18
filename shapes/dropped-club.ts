import { defineShape } from '../core/define.ts';

// The two rounded ends are the contacts used by the rocking motion.
export const droppedClub = defineShape({
  name: 'dropped-club',
  about: 'Knotted hardwood club with a bound grip and two riveted hoops.',
  params: { angle: 0, heft: 0.28, knot: 0.42 },
  glsl: `vec4 shape(vec2 uv) {
  float cs = cos(p_angle), sn = sin(p_angle);
  vec2 q = vec2(dot(uv, vec2(cs, sn)), dot(uv, vec2(-sn, cs)));
  float x = q.x, y = q.y;
  float h = p_heft;
  float swell = smoothstep(-0.29, 0.56, x);
  float width = mix(0.069, h, swell);
  float grip = smoothstep(-0.79, -0.74, x) * (1.0 - smoothstep(-0.35, -0.29, x));
  width += grip * 0.015;
  float flank = y / width;
  float rail = x + 0.036 * flank * flank;
  float hoop = min(abs(rail - 0.17) - 0.043, abs(rail - 0.58) - 0.052);
  float binding = min(hoop, abs(rail + 0.30) - 0.029);
  float raised = 0.019 * fillw(binding, 0.06);
  float shaft = max(max(-0.81-x, x-0.575), abs(y) - width);
  float head = length(q - vec2(0.575, 0.0)) - h;
  float knob = length(q + vec2(0.81, 0.0)) - 0.11;
  float d = min(min(shaft, head) - raised, knob);

  // Faceted wood planes around an oval knot; the grain bends past it.
  vec2 k = (q - vec2(p_knot, 0.025)) * vec2(0.64, 1.0);
  float grain = flank + 0.12 * sin(10.0*x + flank * 3.0) - 0.27 * exp(-70.0*dot(k,k));
  vec3 wood = mix(c1, c0, 0.25 + 0.72 * smoothstep(-0.55, -0.37, grain));
  wood = mix(wood, c2, 0.59 * smoothstep(0.32, 0.42, grain));
  wood = mix(wood, c1, 0.75 * fillw(abs(grain + 0.22) - 0.048, 0.035));
  float eye = length(k);
  wood = mix(wood, c1, fillw(min(eye-0.027, abs(eye-0.064)-0.009), 0.04));
  float braid = fract(10.0 * (x + 0.54*y));
  vec3 wrap = mix(c1, c2, 0.86 * smoothstep(0.17, 0.31, braid));
  wood = mix(wood, wrap, grip);
  vec3 metal = mix(c1, c2, smoothstep(-0.56, -0.48, flank));
  metal = mix(metal, c1, 0.75 * smoothstep(-0.019, -0.009, binding));
  vec2 peg = vec2(min(abs(rail-0.17), abs(rail-0.58)), y+0.025);
  metal = mix(metal, c1, fillw(length(peg)-0.023, 0.03));
  vec3 paint = mix(wood, metal, fillw(binding, 0.055));
  return vec4(inked(paint, d), fillw(d, 0.21));
}`,
});
