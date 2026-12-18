import { defineShape } from '../core/define.ts';

export const looseDown = defineShape({
  name: 'loose-down',
  about: 'A bent quill with unequal vanes, a few parted barbs and a fine exposed stem.',
  params: { bend: 0.3, hand: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp((uv.x + 0.61) / 1.49, 0.0, 1.0);
  float y = uv.y * p_hand - p_bend * (0.45 - uv.x * uv.x);
  float side = step(0.0, y);
  float w = sqrt(max(0.0, 4.0*t*(1.0-t))) * (0.84 - 0.32*t);
  float z = uv.x - abs(y) * (0.53 + 0.23*t) + side * 0.14;
  float cuts = max(0.0, 1.0 - abs(z + 0.44) * 12.0) * 0.40
             + max(0.0, 1.0 - abs(z + 0.17) * 17.0) * 0.25
             + max(0.0, 1.0 - abs(z - 0.21) * 16.0) * 0.34;
  float vane = max(abs(y) - w * mix(0.77, 1.0, side) + cuts, abs(uv.x-0.135)-0.745);
  float shaft = max(abs(y) - mix(0.063,0.012,t), abs(uv.x+0.074)-0.844);
  float d = min(vane, shaft);
  float comb = smoothstep(0.45, 1.0, cos(z * 41.0)) * smoothstep(0.08, 0.5, abs(y));
  vec3 plume = mix(c0, c1, 0.16 + 0.48*side + 0.20*comb);
  plume = mix(plume, c2, fillw(shaft, 0.11));
  return vec4(inked(plume, d * 1.5), fillw(d, 0.46));
}`,
});

export const yieldingPillow = defineShape({
  name: 'yielding-pillow',
  about: 'A soft cushion with pointed ears, rolled piping and a sinking centre.',
  params: { dip: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float ear = smoothstep(0.55, 0.94, x);
  float press = p_dip * exp(-uv.x * uv.x * 5.0);
  float top = 0.74 - 0.34*x*x + 0.28*ear - 0.90*press;
  float bottom = -0.74 + 0.28*x*x - 0.17*ear;
  float seam = mix(bottom, top, 0.43) - 0.075 * (1.0-x);
  float wall = x - 0.87 - 0.065*abs(uv.y) + 0.032*cos(uv.y * 6.0);
  float rim = max(uv.y-top, bottom-uv.y);
  float d = length(max(vec2(wall,rim)+0.095,vec2(0.0))) + min(max(wall,rim)+0.095,0.0)-0.095;
  float fold = abs(uv.y - seam);
  vec3 cloth = mix(c1,c0,smoothstep(seam-0.04,seam+0.12,uv.y));
  cloth = mix(cloth,c1,0.44*press + 0.25*ear);
  cloth = mix(cloth,c2,0.80*stroke(fold,0.065));
  return vec4(inked(cloth,d),fillw(d,0.55));
}`,
});
