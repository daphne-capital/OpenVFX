import { defineShape } from '../core/index.ts';

// All three passes sample the same wave field, even when the game hides the water.
export const waterSweep = defineShape({
  name: 'water-sweep',
  about: 'Broken wave shelves, a travelling cloud shadow and the sun glitter between them.',
  params: { pass: 0, front: 0, span: 0.36, lean: 0.4, rows: 13, swell: 0.03, phase: 0, open: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float t = p_phase + 6.28 * PLAY;
  float slope = sin(7.0*x + 9.0*y + t) + 0.42*sin(17.0*x - 7.0*y - 1.3*t);
  float h = y + p_swell * slope;
  float row = (h + 0.7) * p_rows;
  float r = floor(row);
  float a = hash21(vec2(r, PLAY));
  float wave = fract(row) - 0.5;
  float flick = sin(13.0*x + 26.0*a + t) + 0.5*sin(23.0*x + 12.0*h - t);
  float end = 0.79 + 0.10 * sin(33.0*h + t) + 0.045*sin(79.0*h - 2.0*t);
  float shore = max(abs(x) - end, abs(h) - (0.59 - 0.26*x*x)*p_open);
  float pool = max(shore, abs(x) + 0.84*abs(h) - 1.12);
  float d = pool + 0.035 * sin(23.0*x - 4.0*h + t);
  float mask = fillw(d, 0.15);
  float edge = x - p_front - p_lean*h + 0.082*sin(9.0*h + 5.0*PLAY) + 0.035*sin(26.0*h + t);
  float warp = 0.037 * sin(6.28*wave) + 0.022*flick;
  float dist = abs(edge + warp) - p_span*(0.92 + 0.16*sin(12.0*h - 2.0*PLAY));
  float shade = 1.0 - smoothstep(-0.10, 0.055, dist);
  float crest = abs(wave - 0.05*flick) - 0.13 - 0.085*flick;
  if (p_pass < 0.5) {
    float shallow = smoothstep(-0.55, 0.6, h + 0.16*flick);
    vec3 water = mix(c1, c0, 0.22 + 0.52*shallow);
    water = mix(water, c2, 0.63*shallow*shallow);
    water *= 0.70 + 0.22*a + 0.08*sin(6.28*wave);
    water = mix(water, c0, 0.68*fillw(crest/p_rows, 0.05));
    float reflection = max(abs(wave+0.27)-0.14, -0.32-flick);
    water = mix(water, c2, 0.78*fillw(reflection/p_rows, 0.045));
    return vec4(inked(water, d*2.0), mask);
  }
  if (p_pass < 1.5) {
    vec3 umbra = mix(c0*0.29, c1*0.38, 0.24 + 0.25*shade + 0.28*a);
    float glints = fillw((crest + 0.06 - 0.05*flick)/p_rows, 0.04);
    umbra = mix(umbra, c2*0.58, (0.35+0.49*a)*glints);
    umbra = mix(umbra, c1*0.63, (1.0-shade)*0.85);
    return vec4(umbra, mask*fillw(dist, 0.48));
  }
  float beam = abs(x + 0.19*h + 0.25 - 0.08*slope) - 0.11 - 0.12*a;
  float light = max(abs(wave+0.19)-0.075-0.06*flick, 0.54-flick);
  float spark = min(max(beam, (abs(wave)-0.115-0.09*flick)/p_rows), light/p_rows);
  vec3 gleam = mix(c0, c1, smoothstep(-0.14, 0.07, beam));
  return vec4(gleam, mask*fillw(max(spark, -dist+0.012), 0.04));
}`,
});
