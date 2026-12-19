import { defineShape } from '../core/define.ts';

/** Local x is distance along the track. Each patch has its own age since the front passed. */
export const powderTrack = defineShape({
  name: 'plaza-powder-track',
  about: 'Rolling edges and torn pockets of powder left in the wake of a passing gust.',
  params: { front: 0, span: 1, curl: 0.5, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float s = uv.x * 0.56 + 0.5;
  float age = p_front - s * p_span;
  float t = clamp(age, 0.0, 1.0);
  float x = s * 12.0 + p_phase;
  float y = uv.y - p_curl * (0.13 * sin(1.4*x + 2.3*t) + 0.07 * sin(3.1*x - 3.0*t));
  vec2 q = vec2(x - 0.7*t, 2.7*y);
  float roll = vnoise(q + vec2(0.0, t * 2.0));
  float fleck = vnoise(2.9*q - vec2(t, 2.0*t));
  float body = smoothstep(0.0, 0.09, t) * (1.0 - smoothstep(0.38, 1.0, t));
  float edge = (0.27 + 0.38*roll + 0.18*fleck) * body;
  float split = smoothstep(0.32, 0.95, t) * (0.32 + 0.25*fleck);
  float d = abs(y) - edge + split * (1.0 - roll);
  d = max(d, max(-s, s-1.0)*8.0 + 0.33*y*y);
  d = max(d, max(-age, age-1.0)*5.0);
  float ridge = 0.5 + 0.44*y + 0.55*(roll-0.5) + 0.23*(fleck-0.5) - 0.25*t;
  vec3 paint = mix(c2, c1, smoothstep(0.13,0.44,ridge));
  paint = mix(paint, c0, smoothstep(0.49,0.76,ridge));
  float a = fillw(d, 0.42) * smoothstep(0.0,0.07,body);
  if (EDGE > 0.2) a *= (0.56 + 0.41*fleck) * (1.0 - smoothstep(0.55,1.0,t));
  return vec4(inked(paint,d),a);
}`,
});

export const plazaJoints = defineShape({
  name: 'plaza-joints',
  about: 'A broken patch of staggered flagstone joints that recedes from the edges.',
  params: { reach: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x+1.42*uv.y,uv.x-1.42*uv.y) * 1.43 + 0.5;
  vec2 tile = floor(p);
  vec2 f = abs(fract(p)-0.5);
  float w = max(0.012, PIXEL*0.48);
  float joint = (0.5-max(f.x,f.y))/2.5;
  float cut = length(uv) + 0.21 * vnoise(uv*6.0 + PLAY*5.0) - p_reach;
  float d = max(joint-w,cut);
  return vec4(mix(c0,c1,0.33*hash21(tile))*0.52, fillw(d,0.055));
}`,
});
