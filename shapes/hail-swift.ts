import { defineShape } from '../core/define.ts';

// Looking down the bird's back. The wrist bends before the tips follow through.
export const hailSwift = defineShape({
  name: 'hail-swift',
  about: 'A banking bird with swept flight feathers, a pointed beak and a forked tail.',
  params: { beat: 0, bank: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float b = p_beat;
  float x = abs(uv.x) / (0.83 + 0.12*b + p_bank*sign(uv.x));
  float y = uv.y;
  float tip = max(x - 0.39, 0.0);
  float arch = 0.09 + x*(0.39 + 0.26*b) - tip*(1.13 - 0.28*b);
  float cut = 0.048 * smoothstep(0.38, 0.6, x) * cos(39.0*x + 6.0*y);
  float leading = arch + 0.115*(1.0 - x);
  float trailing = arch - (0.205 + 0.09*x)*(1.0 - smoothstep(0.37, 1.0, x)) + cut;
  float wing = max(max(y - leading, trailing - y), x - 0.99);
  float body = (length(vec2(uv.x, (y-0.015)*0.36)) - 0.122);
  float head = length(vec2(uv.x, y - 0.33)) - 0.102;
  float bill = max(abs(uv.x) + 0.39*(y - 0.54), 0.36 - y);
  float tail = max(abs(uv.x) - 0.06 + 0.29*(y+0.18), max(y+0.18, -0.43 - abs(uv.x)*1.15 - y));
  float torso = min(min(body,head), min(bill,tail));
  float d = min(wing,torso);
  vec3 feather = mix(c0,c1,smoothstep(0.38,0.66,x));
  float rim = smoothstep(-0.115,-0.045,y-leading);
  feather = mix(feather,c2,0.84*rim);
  vec3 col = mix(feather, mix(c0,c1,smoothstep(0.16,0.34,y)), 1.0-smoothstep(-0.02,0.01,torso));
  return vec4(inked(col,d*1.45),fillw(d,0.24));
}`,
});
