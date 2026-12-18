import { defineShape } from '../core/index.ts';

// A wet edge has a broad belly and a much thinner reflective lip. Both follow
// the same travelling waves so the reflection stays on the dye as it spreads.
export const dyeMeniscus = defineShape({
  name: 'dye-meniscus',
  about: 'A rolling film of dye, with a scalloped edge, broken reflections and pinched-off beads.',
  params: { radius: 0.6, width: 0.12, wave: 0.05, phase: 0, count: 7, band: 0, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float a = atan(uv.y, uv.x + 0.00001) + PLAY * 6.283185;
    float t = p_phase;
    float swell = 0.53*sin(3.0*a+t) + 0.31*cos(5.0*a-1.43*t) + 0.16*sin(9.0*a+2.0*t);
    float r = p_radius * (1.0 + p_wave*swell);
    float pool = 0.5 + 0.5*sin(4.0*a - t + 1.4*sin(3.0*a+t));
    float w = p_width*(0.31 + 0.34*pool + 0.10*sin(7.0*a+t));
    float z = length(uv)-r;
    float side = z/max(w,0.0001);
    float sun = cos(2.0*a+0.9+0.38*sin(5.0*a-t));
    float drain = smoothstep(0.70,1.0,U);
    float cut = (drain*1.3-pool-0.16)*0.12;
    if (p_band < 0.5) {
      float d = max(abs(z)-w,cut);
      float dye = smoothstep(-0.9,0.85,side + 0.52*sin(3.0*a+t));
      vec3 col = mix(c1,c0,dye);
      float streak = smoothstep(0.12,0.87,cos(3.0*a+side*1.5-t+pool));
      col = mix(col,c2,streak*0.9);
      return vec4(mix(col,inked(col,d*3.0),smoothstep(0.01,0.04,w)),fillw(d,0.12));
    }
    if (p_band < 1.5) {
      float lip = z - w*(0.52+0.17*sin(6.0*a+t));
      float d = abs(lip) - w*0.21*smoothstep(-0.3,0.65,sun);
      float twin = abs(z+0.70*w)-w*0.12;
      d = min(max(d,(-0.18-sun)*0.07),max(twin,(sun+0.53)*0.05));
      return vec4(mix(c1,c0,smoothstep(-0.6,0.65,sun)),fillw(max(d,cut),0.035));
    }
    if (p_band < 2.5) {
      float arc = sin(3.0*a+0.65*t+pool) + 0.42*cos(7.0*a-t);
      float d = abs(z)-w*(0.7+0.34*arc);
      return vec4(mix(c0,c1,0.5+0.5*sun),fillw(max(d,(-0.68-arc)*0.05),0.055));
    }
    float sector = 6.283185/p_count;
    float delta = mod(a + 0.5*sector,sector)-0.5*sector;
    float b = a-delta;
    float bead = 0.5+0.5*cos(7.0*b+1.6*sin(b*3.0)+PLAY*9.0);
    vec2 q = vec2(length(uv)*cos(delta)-p_radius*(1.0+p_drift*(0.45+bead)),length(uv)*sin(delta));
    float size = p_width*(0.22+0.36*bead);
    float d = length(q*vec2(0.9,1.1))-size;
    float gleam = length(q+size*vec2(0.25,0.32))-size*0.33;
    vec3 col = mix(mix(c0,c1,bead),c2,fillw(gleam,0.03));
    return vec4(inked(col,d*3.5),fillw(d,0.06));
  }`,
});
