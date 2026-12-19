import { defineShape } from '../core/define.ts';

export const pearlFan = defineShape({
  name: 'moss-pearl-fan',
  about: 'Fluted valve with a scalloped margin, hinge ears and nacre that loses its light.',
  params: { ribs: 9, heat: 1, tilt: 0, soil: -0.8 },
  glsl: `vec4 shape(vec2 uv) {
  // Keep the burial plane horizontal as the valve tips into the cushion.
  float ca = cos(p_tilt), sa = sin(p_tilt);
  vec2 q = vec2(ca*uv.x + sa*uv.y, ca*uv.y - sa*uv.x) + vec2(0.0, 0.60);
  float r = length(q);
  float a = atan(q.x, max(0.001, q.y));
  float flutes = (a + 1.02) * (3.141593 / 1.02) * p_ribs;
  float crest = 0.5 - 0.5*cos(flutes);
  float rim = 1.34 - 0.32*a*a + 0.075*crest;
  float side = abs(q.x)*0.5234 - q.y*0.8521;
  float valve = max(side, r-rim);
  vec2 ear = vec2(abs(q.x)-0.22, abs(q.y-0.025-0.36*abs(q.x))-0.097);
  float d = min(valve, max(ear.x, ear.y));
  d = max(d, p_soil-uv.y);
  float bevel = smoothstep(0.01, 0.84, crest) * (0.69 + 0.31*sin(flutes));
  float margin = rim-r;
  float lip = 1.0-smoothstep(0.028, 0.068, abs(margin-0.073));
  float band = 1.0-smoothstep(0.012, 0.026, abs(margin-0.24));
  float shine = (0.47*bevel + 0.37*lip + 0.21*band) * smoothstep(0.15,0.58,r);
  vec3 base = mix(c1,c0, (0.16+0.72*bevel) * (0.35+0.65*p_heat));
  vec3 nacre = mix(base, c2, clamp(shine*(0.19+1.32*p_heat) + 0.34*p_heat*(1.0-r*0.64),0.0,1.0));
  return vec4(inked(nacre,d), fillw(d,0.32));
}`,
});

export const mossCushion = defineShape({
  name: 'moss-cushion',
  about: 'Pillows of branching moss flecked with tiny paired leaves, parting at the centre.',
  params: { phase: 2, dip: 0.15, buds: 12 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float arch = 1.0 - x*x;
  float y = uv.y + 0.34*x*x + p_dip*exp(-7.0*x*x);
  float t = x*p_buds*0.5 + p_phase;
  float d = 2.0;
  float tip = 0.0;
  // Take the union of the nearest cushion and the overlapping ones on either side.
  for (int i=-1; i<=1; i++) {
    float cell = floor(t)+float(i);
    float rnd = hash21(vec2(cell,p_phase));
    vec2 q = vec2((t-cell-0.5)*0.73, y-0.29*rnd+0.055);
    float lobe = length(q*vec2(1.0,0.95)) - (0.365+0.15*rnd);
    d = min(d,lobe);
    tip = max(tip, 1.0-smoothstep(0.22,0.45,length(q+vec2(0.09,-0.17))));
  }
  vec2 tuft = vec2(x*p_buds*1.65, y*4.1);
  tuft.x += floor(tuft.y)*0.45 + p_phase;
  float seed = hash21(floor(tuft));
  vec2 leaf = fract(tuft)-0.5;
  leaf.x = abs(leaf.x)-0.17-0.34*leaf.y;
  float sprig = length(leaf*vec2(1.5,0.82)) - 0.205;
  d = max(d, length(vec2(x*1.1, (y-0.06)*1.38))-1.0);
  d -= 0.072*(vnoise(uv*vec2(31.0,9.0)+vec2(p_phase,0.0))-0.5);
  float fleck = fillw(sprig,0.12)*smoothstep(0.23,0.7,seed);
  vec3 cushion = mix(c1,c0,clamp(0.28+0.52*tip+0.45*y+0.12*arch,0.0,1.0));
  return vec4(inked(mix(cushion,c2,0.8*fleck),d),fillw(d,0.18));
}`,
});

export const nacreLight = defineShape({
  name: 'moss-nacre-light',
  about: 'A diffuse pearly aura in soft styles and short crown rays in flat styles.',
  params: { heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r-0.59;
  float angle = atan(uv.x, max(uv.y,0.001));
  float ray = max(abs(r-0.688)-0.109*p_heat, abs(fract(angle*4.0+0.5)-0.5)*0.24-0.023*p_heat);
  float fringe = EDGE > 0.2 ? halo(max(0.0,d),0.30)*p_heat*0.68*smoothstep(-0.32,0.1,uv.y) : fillw(max(ray,0.074-uv.y),0.12);
  return vec4(mix(c0,c1,smoothstep(0.39,0.86,r)),fringe);
}`,
});
