import { defineShape } from '../core/define.ts';

export const cloudCooling = defineShape({
  name: 'cloud-cooling',
  about: 'An uneven sun patch crossed by two scalloped edges of a cloud bank.',
  params: { width: 0.66, softness: 0.15, billow: 0.16, track: 0.14, sweep: 0, phase: 0, layer: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.y += 0.07 * sin(6.0*q.x + p_phase);
  float bank = length(q) - 0.79 + 0.045 * sin(11.0*q.x - 4.0*q.y + p_phase)
                 + 0.026 * sin(19.0*q.y + 5.0*q.x);
  float h = q.y + p_phase;
  float x = q.x - p_sweep - p_track * q.y;
  float leading = sqrt(0.55 + 0.5*cos(9.0*h + 0.7*sin(4.0*h)));
  float trailing = sqrt(0.55 + 0.5*sin(12.0*h - 0.6*cos(5.0*h)));
  float back = -x - p_width + p_billow * (1.1 - 1.5*trailing + 0.39*sin(5.0*h));
  float front = x - p_width + p_billow * (1.1 - 1.5*leading + 0.4*cos(6.0*h));
  float d = max(back, front);
  float w = p_softness;
  float flatStyle = 1.0 - step(0.2, EDGE);
  float feather = mix(w, 0.006, flatStyle);
  float pool = fill(bank);
  float shade = 1.0 - smoothstep(-feather, feather, d);
  if (p_layer < 0.5) {
    float lit = smoothstep(-0.8, 0.8, q.y + 0.35*q.x);
    vec3 sun = mix(c0, c1, 0.12 + 0.42*lit);
    sun = mix(sun, c2, (1.0 - lit) * 0.28);
    return vec4(inked(sun, bank), pool * mix(0.53, 1.0, flatStyle));
  }
  if (p_layer < 1.5) {
    vec3 shadow = mix(c0, c1, 0.18 + 0.15*cos(5.0*h));
    return vec4(inked(shadow * 0.49, bank), pool * shade * mix(0.87, 1.0, flatStyle));
  }
  float edge = abs(d + w*0.57) - w*(0.50 + 0.2*sin(8.0*h + x));
  float sky = 1.0 - smoothstep(-feather, feather, edge);
  return vec4(inked(mix(c0,c1,0.06) * 0.75, bank), pool * sky * mix(0.56, 1.0, flatStyle));
}`,
});
