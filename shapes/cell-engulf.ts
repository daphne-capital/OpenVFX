import { defineShape } from '../core/define.ts';

// Clamp the nearest point to the growing arc, not the fragment. Beyond either
// end the same distance field then rounds off into a free, swollen lip.
export const cellCup = defineShape({
  name: 'cell-cup',
  about: 'A pair of soft membrane lips with a common base and vesicles suspended in the wall.',
  params: { reach: 1, thickness: 0.15, ripple: 0.04, phase: 0, count: 14, beads: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.x, -uv.y + 0.00001);
  float t = clamp(a, -p_reach, p_reach);
  float bob = 0.63 * sin(3.0*t + p_phase) + 0.37 * sin(7.0*t - p_phase);
  float r = 0.60 + p_ripple * bob;
  float base = 0.5 + 0.5*cos(t);
  float lip = (1.0 - smoothstep(0.0, 0.47, p_reach-abs(t))) * (1.0-smoothstep(2.76, 3.14, p_reach));
  float w = p_thickness * (0.72 + 0.51*base*base + 0.46*lip + 0.12*sin(5.0*t+p_phase));
  vec2 center = r * vec2(sin(t), -cos(t));
  float gap = length(uv-center);
  float d = gap - w;
  if (p_beads > 0.5) {
    float pitch = 6.2831853 / p_count;
    float sector = floor(a / pitch + 0.5);
    float h = 0.5 + 0.5*cos(sector*3.0*pitch + p_phase);
    vec2 local = vec2((a-sector*pitch)*r, length(uv)-r + (h-0.5)*w*0.62);
    float bead = length(local) - min(w*(0.29+0.16*h),pitch*r*0.39);
    float spot = max(bead, d+0.015);
    vec3 vesicle = mix(c0,c1,fillw(bead+w*0.085,0.09));
    return vec4(mix(vesicle,c2,fillw(length(local+vec2(0.012,-0.012))-0.012,0.08)),fillw(spot,0.14));
  }
  float edge = gap / w;
  float bright = 0.5 + 0.5*sin(t*4.0+p_phase);
  vec3 gel = mix(c1,c0,0.18+0.68*smoothstep(-w,w,uv.y-center.y));
  gel = mix(gel,c0,smoothstep(0.38,0.78,edge));
  gel = mix(gel,c2,(0.27+0.73*bright)*stroke(d+0.038,0.032));
  float body = 1.0 - EDGE * 0.29 * (1.0-smoothstep(0.3,0.85,edge));
  return vec4(inked(gel,d*2.4),max(fillw(d,0.32)*body,EDGE*0.24*halo(abs(d),0.08)));
}`,
});

export const cellMorsel = defineShape({
  name: 'cell-morsel',
  about: 'A microscopic oval with a kidney-shaped nucleus and two satellite inclusions.',
  params: { phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv*vec2(1.0,1.21);
  float d = length(q)-0.81+0.038*sin(4.0*atan(q.y,q.x+0.00001)+p_phase);
  float nucleus = max(length(q+vec2(0.21,-0.04))-0.35,0.22-length(q-vec2(0.12,0.13)));
  float spots = min(length(q-vec2(0.37,0.28))-0.14,length(q-vec2(0.23,-0.31))-0.10);
  vec3 skin = mix(c0,c1,0.34*smoothstep(-0.4,0.6,-q.y)+0.45*smoothstep(-0.16,0.0,d));
  skin = mix(skin,c1,fillw(nucleus,0.42));
  skin = mix(skin,c2,fillw(min(spots,length(q+vec2(0.32,-0.49))-0.09),0.18));
  return vec4(inked(skin,d),fill(d));
}`,
});
