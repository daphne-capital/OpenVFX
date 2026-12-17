import { defineShape } from '../core/define.ts';

export const bambooCane = defineShape({
  name: 'bamboo-cane',
  about: 'A fluted bamboo stem with curved collars and a moving band of reflected light.',
  params: { joints: 5, front: 0.5, width: 0.65, shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = uv.y * 0.5 + 0.5;
  float x = uv.x;
  float z = h * p_joints + 0.045 * (1.0 - x*x);
  float joint = abs(fract(z + 0.5) - 0.5);
  float rim = 1.0 - smoothstep(0.034, 0.079, joint);
  float radius = p_width * (1.04 - 0.18*h + 0.16*rim + 0.08*cos(6.283*z));
  float d = max(abs(x)-radius, (abs(uv.y)-0.976)*6.0);
  float side = x / max(radius,0.001);
  float lit = 1.0 - smoothstep(0.0, 0.94, abs(side+0.32));
  float stripe = 1.0 - smoothstep(0.02,0.10,abs(side+0.57));
  float band = 1.0 - smoothstep(0.0,0.165,abs(h-p_front));
  vec3 stem = mix(c0, c1, 0.12 + 0.56*lit + 0.19*stripe);
  stem = mix(stem, c0, 1.0-smoothstep(0.01,0.027,abs(joint-0.06)));
  stem = mix(stem, c2, rim*0.76 + 0.12*stripe);
  return vec4(inked(mix(stem, c2, band*p_shine), d), fill(d));
}`,
});
