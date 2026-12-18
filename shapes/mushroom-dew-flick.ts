import { defineShape } from '../core/index.ts';

// The crown touches the origin. Shear only the upper stem, keeping the foot planted.
export const dewCap = defineShape({
  name: 'dew-cap',
  about: 'A springy spotted mushroom with a rolled rim, fluted gills and a curved stalk.',
  params: { bend: 0, breadth: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(0.13, 0.47);
    q.x -= p_bend * smoothstep(-0.4, 0.15, q.y);
    vec2 h = vec2(q.x / p_breadth, q.y + q.x * p_bend * 0.8);
    float dome = (length(h * vec2(0.79, 1.0)) - 0.47);
    float lip = h.y + 0.042 - 0.19*h.x*h.x;
    float cap = length(max(vec2(dome, -lip), 0.0)) + min(max(dome, -lip), 0.0) - 0.025;
    float skirt = length(vec2(h.x*0.24, h.y-0.006)) - 0.144;
    vec2 s = q + vec2(0.045*sin(6.5*q.y), 0.19);
    float foot = length(vec2(s.x, (s.y+0.17)*1.56)) - 0.166;
    float stalk = max(abs(s.x) - (0.103-0.115*s.y), abs(s.y)-0.188);
    float join = max(0.0, 0.093-abs(foot-stalk));
    float stem = min(foot,stalk) - join*join/0.372;
    float d = min(cap, min(skirt,stem));
    vec3 col = mix(c2,c1,smoothstep(-0.065,0.145,s.x)*0.6+0.35*smoothstep(-0.26,-0.06,q.y));
    float ribs = abs(sin(25.0 * h.x / (0.87 - h.y*2.0)));
    vec3 gills = mix(c1,c2,0.26 + 0.32*smoothstep(0.62,0.9,ribs));
    col = mix(col,gills,fillw(skirt,0.24));
    vec3 paint = mix(c1,c0,smoothstep(-0.04,0.36,h.y-h.x*0.24));
    float fleck = length((h-vec2(-0.22,0.30))*vec2(0.85,1.2))-0.095;
    fleck = min(fleck,length((h-vec2(0.125,0.19))*vec2(0.93,1.04))-0.092);
    fleck = min(fleck,length((h-vec2(0.366,0.23))*vec2(1.3,0.94))-0.057);
    fleck = min(fleck,length((h-vec2(-0.416,0.118))*vec2(1.12,0.91))-0.055);
    float rim = abs(lip-0.008)-0.023;
    paint = mix(paint,c2,fillw(min(fleck,rim),0.085));
    col = mix(col,paint,fillw(cap,0.35));
    return vec4(inked(col,d),fillw(d,0.34));
  }`,
});

export const capBeads = defineShape({
  name: 'cap-beads',
  about: 'Three lenses of dew swept up the shoulder of a curved cap to its crown.',
  params: { sweep: 0, breadth: 1, radius: 0.07, bend: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float d = 2.0;
    vec3 col = c0;
    for (int i = 0; i < 3; i++) {
      float n = float(i);
      float t = smoothstep(0.085*n,0.65+0.17*n,p_sweep);
      float x = mix(0.236-0.323*n,0.13,t);
      float r = p_radius * (1.12-0.17*n) * (1.0-smoothstep(0.78,1.0,t));
      float y = sqrt(max(0.0,0.245-0.6241*x*x))-0.47 + 0.54*r;
      vec2 delta = uv - vec2(x*p_breadth-0.13+p_bend, y-x*p_breadth*p_bend*0.8);
      vec2 v = delta / max(r,0.001);
      float b = length(delta*vec2(0.96,1.04)) - r;
      if (b < d && r > 0.002) {
        d = b;
        col = mix(c0,c1,smoothstep(-0.9,0.8,v.y));
        float shine = length(v-vec2(-0.31,0.34))-0.30;
        col = mix(col,c2,fillw(shine*r,0.04));
      }
    }
    return vec4(col,fillw(d,0.083));
  }`,
});
