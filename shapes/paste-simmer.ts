import { defineShape } from '../core/define.ts';

/** Folded surface seen at a shallow angle. The front lip stays darker than the skin above it. */
export const pasteBed = defineShape({
  name: 'paste-simmer-bed',
  about: 'A viscous pool with a rolled lip and curved ridges that slowly knead back into the surface.',
  params: { phase: 0, fold: 0.07 },
  glsl: `vec4 shape(vec2 uv) {
  float t = 6.2831853 * (U + p_phase);
  vec2 q = uv;
  q.y += p_fold * (sin(7.0*q.x + t) + 0.48*sin(13.0*q.x - t));
  q.x += 0.035 * sin(q.y*8.0 - t);
  float r = length(q);
  float d = r - 0.88;
  float top = length(vec2(q.x, (q.y-0.12)*1.19));
  float curl = top + 0.085*sin(q.x*6.0 + top*4.0 + t);
  float ridge = smoothstep(0.0,0.08,abs(curl - 0.59));
  vec3 col = mix(c1,c0,0.27 + 0.67*smoothstep(-0.87,0.23,q.y));
  col = mix(col,c1,0.78*smoothstep(0.78,0.92,top));
  col = mix(col,c2,0.5*(1.0-ridge) + 0.54*stroke(top-0.75,0.048));
  return vec4(inked(col,d),fillw(d,0.35));
}`,
});

/** One skin goes from an inflated cap to a collapsed, concave mouth. */
export const pasteVent = defineShape({
  name: 'paste-simmer-vent',
  about: 'A glossy blister of paste that caves in and leaves a heavy folded rim.',
  params: { swell: 0.8, rupture: 0, lean: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float h = p_swell;
  vec2 q = uv;
  q.x -= p_lean * q.y;
  float ry = 0.21 + 0.34*h;
  vec2 cap = vec2(q.x/(0.78-0.13*h), (q.y-0.33*h)/ry);
  float r = length(cap);
  float d = (r-1.0)*ry;
  float shade = clamp(0.59 + 0.34*cap.y - 0.25*cap.x - 0.22*r*r,0.0,1.0);
  vec3 col = mix(c1,c0,shade);
  float gleam = length(vec2((cap.x+0.36)*0.7,cap.y-0.60-0.5*(cap.x+0.36)));
  float light = fillw(gleam-0.145,0.12) + fillw(length(cap-vec2(0.08,0.79))-0.074,0.08);
  col = mix(col,c2,clamp(light + 0.34*stroke(r-0.84,0.10),0.0,1.0));
  float hole = length(vec2(cap.x,cap.y-0.10));
  vec3 pit = mix(c1*0.51,c0,smoothstep(0.43,0.75,hole));
  pit = mix(pit,c2,stroke(hole-0.66,0.16)*clamp(0.45-0.65*cap.y,0.0,1.0));
  col = mix(col,pit,p_rupture);
  return vec4(inked(col,d*1.8),fillw(d,0.29));
}`,
});
