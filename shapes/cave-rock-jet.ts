import { defineShape } from '../core/define.ts';

// A chipped block cut by four oblique planes. The second distance is the
// sunward bevel; use its slope to break the face into planes, not a halo.
export const splitLedge = defineShape({
  name: 'split-ledge',
  about: 'Overlapping angular rocks with a wet, branching joint at the outlet.',
  params: { joint: 0.06, offset: 0, wet: 0 },
  glsl: `vec2 ledgeBlock(vec2 q, vec2 r) {
  vec2 a = abs(q) - r;
  float top = max(q.y + 0.28*q.x - r.y*0.86, -0.65*q.x + 0.81*q.y - r.y*0.97);
  float side = max(q.x - 0.31*q.y - r.x*0.87, -q.x - 0.48*q.y - r.x*1.02);
  float d = max(max(a.x,a.y), max(top,side));
  float plane = 0.18 + 0.25*step(0.07*q.x - 0.15*r.y,q.y)
    + 0.39*step(-0.54*r.y,top) - 0.16*step(-0.26*r.x,side);
  return vec2(d,plane);
}
vec4 shape(vec2 uv) {
  vec2 p = uv;
  p.x += 0.065*p.y + p_offset*p.y*p.y;
  float seam = p.y - 0.33*abs(p.x - 0.38) + 0.64*max(0.0,-p.x-0.09);
  float gap = p_joint * (1.0-smoothstep(0.37,0.96,abs(p.x-0.38)));
  vec2 b = ledgeBlock(p-vec2(-0.21,0.03),vec2(0.73,0.82));
  b.y *= 0.52;
  vec2 a = ledgeBlock(p-vec2(0.025,0.31),vec2(0.61,0.56));
  vec2 c = ledgeBlock(p-vec2(0.01,-0.25),vec2(0.77,0.64));
  a.x = max(a.x, gap-seam);
  c.x = max(c.x, gap+seam);
  vec2 toe = ledgeBlock(p-vec2(-0.39,-0.59),vec2(0.42,0.31));
  float d = min(min(b.x,a.x),min(c.x,toe.x));
  vec2 f = b;
  if (a.x < 0.0) f = a;
  if (c.x < 0.0) f = c;
  if (toe.x < 0.0) f = toe;
  float branch = abs(p.x+0.12-0.52*p.y+0.62*abs(p.y-0.5));
  float cut = min(abs(seam)-gap, max(branch-0.016,0.13-p.y));
  float vein = abs(fract(p.y*6.0+0.9*p.x+0.19*abs(p.x*5.0))-0.5);
  float value = f.y + 0.09*step(0.46,vein);
  vec3 stone = mix(c0,c1,value) * (0.52+0.44*value);
  stone *= 0.49 + 0.51*smoothstep(0.0,0.038,min(-f.x,cut));
  float rim = 1.0-smoothstep(0.012,0.054,abs(seam+gap+0.035));
  stone = mix(stone,c2,rim*p_wet*smoothstep(-0.35,0.36,p.x));
  return vec4(inked(stone,d),fillw(d,0.36));
}`,
});
