import { defineShape } from '../core/define.ts';

export const moltenBath = defineShape({
  name: 'molten-bath',
  about: 'A shallow pool with a rolled meniscus and moving bands of reflected light.',
  params: { phase: 0, flow: 0, shine: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float rim = r - 0.9 + 0.066 * (vnoise(uv * 4.0 + p_phase) - 0.5);
  float wave = sin(13.0*r - p_flow) * (1.0 - smoothstep(0.35, 0.88, r));
  float band = uv.y + 0.18*uv.x + 0.105*sin(5.4*uv.x + p_phase + p_flow*0.3)
             + 0.045*wave + 0.068*sin(uv.y*9.0 + p_flow*0.55) + 0.32*r*r;
  float stripe = sin(band*9.0 + p_phase + 0.6*cos(uv.x*7.0 - p_flow));
  vec3 metal = mix(c1*0.78, c0, 0.05+0.95*smoothstep(-0.81,-0.14,stripe));
  float reflection = smoothstep(0.32,0.96,stripe);
  float glint = 1.0-smoothstep(0.01,0.08,abs(stripe+0.38));
  metal = mix(metal,c2,p_shine*max(reflection,glint));
  metal = mix(metal, c1*0.48, smoothstep(-0.1, -0.025, rim));
  metal = mix(metal, c2, stroke(rim+0.042, 0.026)*(0.58+0.39*sin(5.0*uv.x+uv.y)));
  return vec4(inked(metal, rim*1.7), fillw(rim, 0.23));
}`,
});

export const metalWake = defineShape({
  name: 'metal-wake',
  about: 'Interrupted silver crescents travel across the newly exposed metal.',
  params: { travel: 0, phase: 0, gauge: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.09*sin(p_phase), 0.06*cos(p_phase));
  float r = length(q) + 0.025*sin(12.0*q.x + p_phase + 4.0*p_travel);
  float side = q.y + q.x*0.35 + 0.05*sin(q.x*14.0);
  float crest = max(abs(r-p_travel) - p_gauge, 0.52*r - side);
  float echo = max(abs(r-p_travel*0.78) - p_gauge*0.64, 0.72*r + side);
  float d = max(min(crest,echo),length(uv)-0.79);
  return vec4(mix(c0,c1,smoothstep(-0.4,0.38,q.x)), fillw(d,0.05));
}`,
});

export const oxideRafts = defineShape({
  name: 'oxide-rafts',
  about: 'A tearing oxide skin with bevelled, irregular plates carried apart on the melt.',
  params: { phase: 0, cells: 3, gap: 0, split: 0, front: 0, tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float rim = length(uv) - 0.855 + 0.066 * (vnoise(uv*4.0+p_phase)-0.5);
  // Sample each bank upstream of its drift so the opposing teeth fit before it tears.
  float y = uv.y;
  float fault = y*p_tilt + 0.32*(vnoise(vec2(y*4.6,p_phase))-0.5)
              + 0.11*(vnoise(vec2(y*14.0,p_phase+6.0))-0.5);
  float lead = 1.0-smoothstep(p_front-0.28,p_front+0.04,length(vec2(uv.x*0.56,y+0.12)));
  float drift = p_gap*lead*(1.0-0.88*y*y);
  float seam = abs(uv.x-fault)-drift;
  vec2 bank = vec2(uv.x-sign(uv.x-fault)*drift,y);
  vec2 q = bank*p_cells/(1.0+0.13*p_split) + vec2(p_phase,1.37);
  q += 0.12*(vnoise(q*4.0)-0.5);
  vec2 tile = floor(q);
  vec2 f = fract(q);
  float nearSq = 8.0;
  float nextSq = 8.0;
  float id = 0.0;
  vec2 facet = vec2(0.0);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 off = vec2(float(i),float(j));
      vec2 cell = tile+off;
      vec2 seed = vec2(hash21(cell),hash21(cell+13.1));
      vec2 delta = off + 0.14 + 0.72*seed - f;
      float ds = dot(delta,delta);
      if (ds < nearSq) {
        nextSq = nearSq;
        nearSq = ds;
        id = seed.x;
        facet = delta;
      } else {
        nextSq = min(nextSq,ds);
      }
    }
  }
  float edge = (sqrt(nextSq)-sqrt(nearSq))*0.5/p_cells;
  float fissure = p_split*lead*(0.009+0.047*(1.0-length(uv)*0.83))*min(1.0,2.8/p_cells);
  float cut = min(edge-fissure, seam) + 0.024*(1.0-lead);
  float d = max(rim,-cut);
  float grain = vnoise(q*7.0);
  float plane = clamp(0.36+0.5*id+0.22*facet.y+0.13*grain,0.0,1.0);
  vec3 rock = mix(c0,c1,0.08+0.26*id)*(0.23+0.54*plane);
  float facing = smoothstep(-0.28,0.3,facet.y+0.45*facet.x);
  float bevel = 1.0-smoothstep(0.0,0.033+0.012*id,cut);
  rock *= 1.0 - 0.55*bevel*(1.0-facing);
  rock = mix(rock,c1,bevel*(0.15+0.72*lead*p_split)*facing);
  rock = mix(rock,c2,lead*(1.0-smoothstep(0.0,0.016,cut))*(0.35+0.6*facing));
  return vec4(inked(rock,rim*2.0),fillw(d,0.07));
}`,
});
