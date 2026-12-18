import { defineShape } from '../core/define.ts';

/** Orthographic globe: turn the surface normal, not the silhouette or its illumination. */
export const chartWorld = defineShape({
  name: 'orrery-world',
  about: 'A rotating planetary chart with island shelves, meridians and a luminous limb.',
  params: { spin: 0, detail: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.68;
  float r = length(q);
  float z = sqrt(max(0.0, 1.0 - dot(q,q)));
  float x = q.x * cos(p_spin) - z * sin(p_spin);
  float w = z * cos(p_spin) + q.x * sin(p_spin);
  float coast = sin(4.2*x + 2.8*q.y + 1.3*w) + 0.76*sin(5.5*q.y - 3.9*w + 2.0*x)
              + 0.42*cos(10.0*x - 7.0*q.y + 3.0*w) + 0.19*sin(17.0*w + 12.0*q.y);
  float land = smoothstep(0.12, 0.26, coast);
  float sun = clamp(0.47 + 0.57*z - 0.47*q.x + 0.33*q.y, 0.0, 1.0);
  vec3 paint = mix(c1, c0, land) * (0.42 + 0.54*sun);
  float longitude = atan(x, w + 0.00001);
  float meridian = abs(sin(6.0*longitude)) * length(vec2(x,w)) / 6.0;
  float parallel = abs(fract(q.y*3.0 + 0.5)-0.5) / 3.0;
  float grid = stroke(min(meridian,parallel), 0.019) * p_detail;
  float scan = 0.5 + 0.5*cos(uv.y * 95.0);
  paint *= 1.0 - 0.16*scan*EDGE*p_detail;
  paint = mix(paint, c2, grid*0.54);
  paint = mix(paint, c0, 0.62*smoothstep(0.75, 0.99, r));
  paint = mix(paint, c2, stroke(r - 0.965,0.046));
  float d = length(uv) - 0.68;
  float air = EDGE * 0.65 * halo(max(0.0,d),0.13);
  return vec4(inked(paint, d*1.8), max(fill(d),air));
}`,
});

/** The same projected orbit is drawn in two passes so its far arc can disappear behind the globe. */
export const chartTrack = defineShape({
  name: 'orrery-track',
  about: 'A hinged elliptical track with a rotating scale, bright sectors and a sweeping opening edge.',
  params: { tilt: 0, depth: 0.5, side: 1, phase: 0, sweep: 1, weight: 0.018, ticks: 24 },
  glsl: `vec4 shape(vec2 uv) {
  float cs = cos(p_tilt), sn = sin(p_tilt);
  vec2 q = vec2(cs*uv.x + sn*uv.y, cs*uv.y - sn*uv.x);
  vec2 e = vec2(q.x, q.y / p_depth);
  float radius = length(e);
  float a = atan(e.y, e.x + 0.00001);
  float travel = abs(a)/3.14159265;
  float edge = step(0.0, q.y)*2.0 - 1.0;
  float mask = step(0.0,edge*p_side) * step(travel, p_sweep);
  float d = (radius-0.85) * radius / max(0.001,length(vec2(e.x,e.y/p_depth)));
  float turn = (a - p_phase) / 6.2831853;
  float sector = fract(turn*3.0);
  float bright = 1.0 - smoothstep(0.16,0.18,sector);
  float line = stroke(d,p_weight*(1.0 + bright*1.25));
  float tick = abs(fract(turn*p_ticks + 0.5)-0.5) * 5.34 / p_ticks;
  float notch = min(0.024,p_weight);
  float marks = stroke(tick,notch*0.85) * stroke(d - notch*1.45, notch*1.85);
  float leading = 1.0 - smoothstep(0.0,0.055,abs(travel-p_sweep));
  float light = max(bright,leading*(1.0-step(0.995,p_sweep)));
  float haze = EDGE*0.46*halo(abs(d),p_weight*3.5);
  vec3 paint = mix(mix(c1,c0,0.56+0.4*cos(a)),c2,light*0.94);
  return vec4(mix(paint,c0,marks), mask*max(max(line,marks),haze));
}`,
});
