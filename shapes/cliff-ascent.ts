import { defineShape } from '../core/index.ts';

export const cliffAscent = defineShape({
  name: 'cliff-ascent',
  about: 'A stepped escarpment, its ascending contour light and the bright catches on projecting ridges.',
  params: { part: 0, count: 3, breadth: 0.15, relief: 1, phase: 0, shift: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // A flared foot and staggered column tops give the face a broken skyline.
  float h = uv.y;
  float x = uv.x / (0.9 - 0.12*h) + 0.09*h;
  float bend = abs(h+0.15) - 0.45*abs(h-0.38);
  float rock = x + 0.075*bend + 0.015*abs(8.0*fract(h*1.3+0.13)-4.0);
  float split = abs(rock+0.26+0.18*h) - 0.7*abs(rock-0.29+0.08*h);
  float q = 3.25*rock + 0.95*split + 0.24 + p_shift + 0.16*abs(3.5*h+rock-0.8);
  float col = floor(q);
  float f = fract(q);
  float slope = 0.14*x - 0.17*abs(x-0.14);
  float rim = 0.76 + slope + 0.15*hash21(vec2(col, 3.7)) - 0.14*abs(f-0.45);
  rim -= 0.21*step(0.52, -rock) + 0.29*step(0.51, rock);
  float foot = -0.9 + 0.09*abs(x) + 0.085*abs(f-0.4);
  float side = abs(rock) - 0.83 + max(0.0, h-0.17)*0.23 + 0.035*abs(h*3.0-0.24)
    + 0.06*step(0.42, h) + 0.045*step(-0.56, h);
  float d = max(side, max(h-rim, foot-h));
  float mask = fillw(d, 0.15);

  // Asymmetric triangular folds: a broad lit plane and a short recessed return.
  float ridge = 1.0 - max((0.63-f)/0.63, (f-0.63)/0.37);
  float edge = min(f, 1.0-f);
  float strata = h + 0.12*rock - 0.07*abs(rock+0.25);
  float ledge = fract(strata*2.45 + 0.44*abs(f-0.63) + hash21(vec2(col, 2.8)));
  float facet = step(0.63, f) + 0.35*step(0.82, f);
  float cap = step(rim-0.065-0.055*ridge, h);
  if (p_part < 0.5) {
    float value = 0.28 + 0.16*ridge - 0.15*facet + 0.08*step(0.7, ledge);
    value *= 0.54 + 0.46*smoothstep(0.01, 0.085, edge);
    value += 0.28*cap + 0.16*step(0.964, ledge)*ridge;
    vec3 stone = mix(c0, c1, 0.12 + 0.52*facet + 0.11*cap);
    float sunward = max(cap, smoothstep(0.37, 0.78, ridge)*step(f, 0.63));
    float bounce = step(0.63, f)*smoothstep(0.12, 0.68, ridge);
    return vec4(inked(stone*mix(value, 0.86, sunward) + c1*bounce*0.34, d), mask);
  }

  // Evaluate the train on the folded surface rather than translating a flat stripe.
  float contour = h + p_relief*(0.115*ridge + 0.11*abs(x-0.16) - 0.062*x);
  float period = 1.95/p_count;
  float y = (fract((contour-p_phase)/period + 0.5)-0.5)*period;
  float width = p_breadth*(0.74+0.28*ridge-0.15*facet);
  float dist = abs(y) - 0.5*width;
  float body = fillw(dist, width);
  float facing = 0.78 + 0.43*ridge - 0.17*facet;
  if (p_part < 1.5) {
    float front = smoothstep(-0.12, 0.28, y/width);
    vec3 dye = mix(c0, c1, front);
    float wake = 1.0-smoothstep(-0.28, -0.07, y/width);
    dye = mix(dye, c2, max(wake, 0.48*step(0.63, f)));
    float light = halo(max(dist, 0.0), width*p_bloom);
    float a = EDGE > 0.2 ? max(body, light*0.54) : body;
    return vec4(dye*facing, mask*a);
  }
  float line = abs(y-0.37*width) - max(0.14*width, 0.48*PIXEL);
  float spark = abs(f-0.63)*0.32 + abs(y-0.33*width)*0.39 - 0.032*p_bloom;
  float bright = min(max(line, (0.18-ridge)*0.1), spark);
  return vec4(mix(c0, c1, smoothstep(0.65, 0.98, ridge)), mask*fillw(bright, 0.045));
}`,
});
