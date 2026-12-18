import { defineShape } from '../core/index.ts';

// Each fragment samples the same slab in its original coordinates. Neighbours
// use the same warped cut, so the impressed lines still meet before release.
export const clayStampShard = defineShape({
  name: 'clay-stamp-shard',
  about: 'A piece of a hand-pressed rosette seal with a torn edge and a bevelled impression.',
  params: { piece: 0, radius: 1, cut: 0, travel: 0, turn: 0, petals: 6, scale: 1 },
  glsl: `
float clayBoundary(float n) {
  float a = n * 0.8975979;
  return a + 0.14 * sin(2.0*a + PLAY*6.28) + 0.10 * cos(3.0*a) + PLAY*1.3;
}
float clayTooth(float v) {
  return abs(fract(v)-0.5)-0.25;
}
vec4 shape(vec2 uv) {
  float lo = clayBoundary(p_piece);
  float hi = clayBoundary(p_piece+1.0);
  float mid = 0.5*(lo+hi);
  vec2 outward = vec2(cos(mid),sin(mid));
  vec2 hub = vec2(-0.11,0.085);
  vec2 pivot = hub + 0.53*outward;
  vec2 v = uv*SIZE.x/p_radius - pivot - outward*p_travel;
  float cs = cos(p_turn), sn = sin(p_turn);
  vec2 q = vec2(cs*v.x + sn*v.y, cs*v.y - sn*v.x)/max(p_scale,0.001) + pivot;
  float r = length(q);
  vec2 w = q-hub;
  float reach = length(w);
  w += min(1.0,reach*6.0) * (0.22*vec2(clayTooth(3.1*q.y+q.x),clayTooth(3.7*q.x-q.y))
      + 0.07*vec2(clayTooth(9.0*q.x+q.y),clayTooth(9.5*q.y-q.x)));
  float seam = max(dot(w,vec2(sin(lo),-cos(lo))),dot(w,vec2(-sin(hi),cos(hi))));
  float split = smoothstep(reach-0.13,reach+0.04,p_cut*1.34-0.14);
  float grain = vnoise(q*18.0+PLAY*4.0);
  float edge = r - 0.94 + 0.055*(vnoise(q*5.0)-0.5) + 0.024*(grain-0.5);
  float d = max(edge,seam+mix(-0.035,0.018,split));
  float angle = atan(q.y,q.x);
  float petals = floor(p_petals+0.5);
  float fold = abs(fract(angle*petals/6.2831853+0.5)-0.5)*6.2831853/petals;
  vec2 leaf = vec2(r*cos(fold)-0.395, r*sin(fold));
  float flower = (length(leaf*vec2(0.55,1.0))-0.117);
  float bead = length(vec2(r-0.775,(fract(angle*2.864789+0.5)-0.5)*0.27))-0.044;
  float groove = min(min(abs(r-0.654)-0.033, abs(r-0.868)-0.019),min(flower,r-0.135));
  float coarse = smoothstep(0.045,0.105,PIXEL*SIZE.x/p_radius/max(p_scale,0.001));
  groove = mix(min(groove,bead),min(abs(r-0.74)-0.063,min(flower,r-0.135)),coarse);
  float shade = 0.29 + 0.16*(q.x-q.y) + 0.24*(grain-0.5);
  vec3 clay = mix(c0,c1,clamp(shade,0.0,1.0));
  clay = mix(clay,c2,0.65*fillw(abs(edge+0.045)-0.021,0.045));
  clay = mix(clay,c2,fillw(groove-0.022,0.045));
  clay = mix(clay,c1*0.58,fillw(groove,0.045));
  clay = mix(clay,c2,0.7*(1.0-coarse)*fillw(groove+0.051,0.045));
  clay *= 1.0-0.24*smoothstep(0.75,0.93,grain);
  clay = mix(clay,c2,split*fillw(-seam-0.055,0.05));
  clay = mix(clay,c1*0.28,split*fillw(-seam-0.034,0.025));
  float unit = p_scale*p_radius/SIZE.x;
  float rim = max(edge,mix(-1.0,seam+0.018,split));
  return vec4(inked(clay,rim),fillw(d*unit,0.055*unit));
}`,
});
