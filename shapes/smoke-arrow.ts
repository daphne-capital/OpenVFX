import { defineShape } from '../core/define.ts';

/** A stencil cut in a beam of light. The front of the sweep exposes the arrow from tail to tip. */
export const smokeArrow = defineShape({
  name: 'smoke-arrow',
  about: 'An arrow with a segmented tail, a bright travelling scan and light scattered along the cut edges.',
  params: { shaft: 0.125, wing: 0.47, scan: 1, scatter: 0.17, roll: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = abs(uv.y);
  float bar = max(max(-0.51-x, x-0.32), y-p_shaft);
  float slots = max(min(abs(x+0.62)-0.058, abs(x+0.775)-0.043), y-p_shaft);
  float wing = max((x-0.81 + y*0.64/p_wing)*0.62, 0.17-x);
  float d = max(min(min(bar, slots), wing), x-p_scan);
  float mist = vnoise(uv*5.5 + vec2(PLAY*11.0, p_roll));
  float stripe = halo(abs(x-p_scan+0.09), 0.12);
  float edge = fillw(d+0.044, 0.15);
  float light = clamp(0.28 + 0.57*mist + 0.38*stripe, 0.0, 1.0);
  vec3 face = mix(c0,c1,light);
  vec3 col = mix(c2, face, edge);
  float rim = 1.0 - smoothstep(0.83, 0.995, abs(x));
  float haze = EDGE * (0.25 + 0.42*mist) * halo(max(d,0.0), p_scatter) * rim * smoothstep(-1.0,-0.73,p_scan);
  return vec4(inked(col, d*1.8), max(fillw(d,0.28), haze));
}`,
});
