import { defineShape } from '../core/define.ts';

// The two webs share a bowed hinge. Their signed projections put the far web
// under the turned lip even after the lip crosses the centre of the leaf.
export const cabbageWeb = defineShape({
  name: 'cabbage-web',
  about: 'Scalloped cabbage blade, pleated back and tapered cut rib.',
  params: { panel: 0, spread: 0.75, bow: 0.08, pleat: 0.06, veins: 5, seedAngle: 0, tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = uv.x - p_bow * (0.64 - y*y) - 0.012*sin(6.0*y+p_seedAngle);
  if (p_panel > 1.5) {
    float stem = mix(0.087, 0.009, smoothstep(-0.86, 0.72, y));
    float cut = max(abs(x) - stem, max(-0.916 - y + x*0.24, y-0.72));
    float ridge = smoothstep(-0.7, 0.65, x / stem);
    return vec4(inked(mix(c0,c1,ridge),cut*3.5), fillw(cut,0.09));
  }
  float projection = p_spread + (p_panel > 0.5 ? p_tilt * (1.9*y + 0.3*sin(6.0*y)) : 0.0);
  float face = max(0.018, abs(projection));
  float side = projection < 0.0 ? -1.0 : 1.0;
  float across = x * side;
  float r = max(0.0,across)/face;
  float v = (y - 0.09 - p_tilt*r) / 0.76;
  float a = atan(v, max(r,0.001));
  float fluting = sin(13.0*a + p_seedAngle) + 0.45*sin(29.0*a + 0.6) + 0.22*sin(47.0*a);
  float rim = length(vec2(r / max(0.5, 0.9 + 0.23*v),v)) - 1.0 + p_pleat*fluting;
  float d = max(-across - 0.024, rim * min(0.76, face + 0.6*abs(v)));
  // Rib branches curve upward at the edge. Fine forks split the pockets between them.
  float lane = (y + 0.66 - r*(0.30+0.36*r) + 0.016*sin(12.0*r+y*8.0)) * p_veins / 1.36;
  lane += 0.095*sin(8.0*y+p_seedAngle) + 0.07*r*sin(22.0*y+4.0*r);
  float rib = abs(fract(lane+0.5)-0.5);
  float fork = abs(fract(lane-1.45*r+0.31+0.05*sin(14.0*r+lane))-0.5);
  float branch = (1.0-smoothstep(0.016,0.115,rib+0.077*r)) * (1.0-smoothstep(0.50,0.95,r));
  float cells = sin(6.28318*lane) * sin(18.0*r+2.0*sin(lane*5.0));
  float ridges = 0.23*cells + 0.14*sin(28.0*r+3.0*lane) + 0.16*fluting*smoothstep(0.45,1.0,r);
  float shade = clamp(0.50 + 0.24*v + ridges - 0.24*exp(-7.0*r),0.0,1.0);
  vec3 col = mix(c1,c0,shade);
  col = mix(col,c2,0.75*branch + 0.24*smoothstep(0.12,0.34,r)*(1.0-smoothstep(0.0,0.07,fork)));
  col = mix(col,c2,0.38*smoothstep(-0.09,-0.02,rim));
  return vec4(inked(col,d*1.65),fillw(d,0.33));
}`,
});
