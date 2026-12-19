import { defineShape } from '../core/define.ts';

// One half reflected through the philtrum: the wide nose leather overlaps both jowls.
export const dogMuzzle = defineShape({
  name: 'dog-whisker-muzzle',
  about: 'A wet canine nose, curled nostril slits and two freckled whisker pads.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  vec2 cheek = (q - vec2(0.36,-0.13)) * vec2(1.0,1.1);
  float pad = length(cheek) - 0.52;
  float chin = length((q-vec2(0.0,-0.37))*vec2(1.0,1.34))-0.55;
  vec2 n = q - vec2(0.0,0.32);
  n.x *= 1.0 - 0.58*n.y;
  float nose = length(vec2(n.x,1.32*n.y)) - 0.52;
  float d = min(nose, min(pad,chin));
  vec3 shade = c1 * 0.26;
  vec3 fur = mix(c0,c2,clamp(0.48+0.65*uv.y-0.4*q.x,0.0,1.0));
  fur = mix(fur, c1, 0.37*smoothstep(-0.2,0.0,pad));
  vec3 rgb = mix(c1*0.56,fur,fillw(pad,0.12));
  float smile = max(abs(pad+0.075)-0.025, max(q.y+0.22, q.x-0.68));
  float seam = max(q.x-0.026, -q.y-0.38);
  float dots = min(length(q-vec2(0.4,-0.14)),min(length(q-vec2(0.54,-0.23)),length(q-vec2(0.35,-0.32))))-0.034;
  rgb = mix(rgb,shade,fillw(min(dots,min(smile,seam)),0.045));
  vec3 leather = mix(shade,c1,0.58*smoothstep(-0.32,0.39,n.y));
  vec2 slot = q - vec2(0.265,0.33);
  slot.y += 1.8*slot.x*slot.x - 0.27*slot.x;
  float nostril = length(slot*vec2(0.78,1.2))-0.115;
  leather = mix(leather,0.08*c1,fillw(nostril,0.08));
  float gloss = length((uv-vec2(-0.11,0.56))*vec2(0.44,1.35))-0.058;
  leather = mix(leather,c2,0.86*fillw(gloss,0.07));
  rgb = mix(rgb,inked(leather,nose),fillw(nose,0.2));
  return vec4(inked(rgb,d),fillw(d,0.3));
}`,
});
