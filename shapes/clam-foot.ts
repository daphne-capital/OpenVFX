import { defineShape } from '../core/define.ts';

export const clamValve = defineShape({
  name: 'clam-valve',
  about: 'A fluted fan shell with growth bands, scalloped lip and an open mantle seam.',
  params: { ribs: 10, gape: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x + 0.14, 0.77 - uv.y);
  float a = atan(q.x, max(0.01,q.y));
  float rib = cos((a - 0.1) * p_ribs * 3.1);
  float r = length(q * vec2(1.18,0.79));
  float top = 0.77*pow(abs(q.x-0.09*q.y),1.85) - 0.16 - q.y;
  float lip = r - 1.10 - 0.028*rib - 0.14*q.x;
  float d = max(top,lip)+0.075*pow(max(0.0,1.0-abs(top-lip)/0.30),2.0);
  float inner = max(top+0.025,lip+p_gape*(1.0-smoothstep(0.32,0.96,abs(uv.x))));
  float ridge = smoothstep(-0.98,0.91,rib)*smoothstep(0.12,0.62,r);
  float light = 0.36 + 0.38*ridge - 0.23*uv.x + 0.11*cos(r*26.0);
  vec3 nacre = mix(c1,c0,clamp(light,0.0,1.0));
  nacre = mix(nacre,c2,0.61*ridge*smoothstep(0.3,0.92,cos(6.1*r+2.7)));
  nacre = mix(nacre,c2,0.91*stroke(inner+0.085,0.045));
  vec3 seam = mix(c1*0.33,c2,0.8*stroke(lip+0.041,0.032));
  return vec4(inked(mix(seam,nacre,fillw(inner,0.2)),d*1.4),fillw(d,0.4));
}`,
});

export const clamMuscle = defineShape({
  name: 'clam-muscle',
  about: 'A curved digging muscle spreading sideways into an asymmetric anchor.',
  params: { reach: 1, swell: 0.6, lean: 0.14, root: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x,uv.y-0.30);
  float t = clamp((p_root-q.y)/(p_root+p_reach),0.0,1.0);
  float x = q.x - p_lean*t*t + 0.055*sin(4.0*t);
  float shaft = 0.118 + 0.085*(1.0-t) + 0.027*sin(5.0*t);
  float stem = max(abs(x)-shaft,max(q.y-p_root,-q.y-p_reach));
  vec2 b = vec2(q.x-p_lean,q.y+p_reach);
  float w = 0.15 + 0.26*p_swell;
  float h = 0.13 + 0.09*p_swell;
  b.y += b.x*(0.44-0.29*p_swell);
  b.x -= 0.08*p_swell - 0.025*b.y;
  float bulb = (length(b/vec2(w,h))-1.0)*h;
  float k = 0.115;
  float blend = max(k-abs(stem-bulb),0.0)/k;
  float d = min(stem,bulb)-0.25*k*blend*blend;
  float across = mix(x/shaft,b.x/w,smoothstep(0.59,0.95,t));
  vec3 col = mix(c1,c0,0.25+0.75*smoothstep(-0.025,0.14,-d-0.05*across));
  float sheen = stroke(d+0.052,0.025)*smoothstep(0.05,0.58,-across);
  float fold = stroke(b.y-0.06+0.24*b.x*b.x,0.016)*smoothstep(0.08,0.24,b.x+0.08);
  col = mix(col,c2,max(sheen,fold*p_swell)*0.88);
  return vec4(inked(col,2.1*d),fillw(d,0.15));
}`,
});

export const clamBed = defineShape({
  name: 'clam-bed',
  about: 'Cutaway of layered beach sand with grain pockets pushed aside by the foot.',
  params: { press: 0, depth: 0.5, grit: 17, lean: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y-0.58);
  float bank = abs(q.x);
  float heave = p_press*exp(-42.0*(bank-0.28)*(bank-0.28));
  float top = 0.033*sin(12.0*q.x+PLAY*5.0)+0.016*sin(26.0*q.x)+0.09*heave;
  float rim = q.y-top+0.085*bank;
  float chips = 0.092*(vnoise(q*19.0+PLAY)-0.5) + 0.055*(vnoise(q*39.0)-0.5);
  float bed = max(bank-0.89-0.17*q.y,-q.y*0.71-0.96+0.25*bank*bank) + chips;
  float d = max(rim+0.24*chips,bed);
  vec2 v = q - vec2(p_lean,-p_depth);
  vec2 sand = q - v*p_press*0.82*exp(-5.6*dot(v,v)) - vec2(0.0,0.07*heave);
  float strata = sand.y + 0.061*sin(8.0*sand.x + 3.0*sand.y);
  vec3 base = mix(c0,c1,0.29+0.16*cos(15.0*strata)+0.22*sand.y);
  base = mix(base,c1,0.85*fillw(-0.106-rim,0.23));
  base = mix(base,c2,0.83*stroke(rim+0.043,0.027));
  vec2 pocket = v - vec2(0.058*p_press,0.0);
  pocket.y += pocket.x*0.23;
  float arc = length(pocket/vec2(0.16+0.18*p_press,0.19+0.095*p_press))-1.0;
  float compression = clamp(p_press,0.0,1.0)*(1.0-smoothstep(0.0,0.21,pocket.y));
  base = mix(base,c0*0.48,0.74*compression*fillw(arc*0.26,0.17));
  base = mix(base,c1,0.84*compression*stroke(arc*0.26-0.025,0.025));
  vec2 cell = sand*vec2(1.0,0.77)*p_grit + PLAY*7.0;
  float seed = hash21(floor(cell));
  float grain = length(fract(cell)-0.5-0.38*vec2(seed-0.5,fract(seed*7.4)-0.5));
  base = mix(base,mix(c0*0.4,c2,step(0.62,seed)),0.84*fillw((grain-0.22)/p_grit,0.055)*step(0.38,seed));
  return vec4(inked(base,d*1.8),fillw(d,0.28));
}`,
});
