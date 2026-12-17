import { defineShape } from '../core/define.ts';

// Unbend the flank first so that every row of scales rides the same travelling fold.
export const ripplingHide = defineShape({
  name: 'rippling-hide',
  about: 'A domed patch of overlapping scales lifted by a passing ridge.',
  params: { crest: 0, amplitude: 0.3, scales: 9, thickness: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.94;
  float t = (x - p_crest) * 3.8;
  float rise = exp(-t*t);
  float wake = exp(-(t+1.55)*(t+1.55));
  float arch = 0.14 - 0.36*x*x;
  float y = (uv.y - arch - p_amplitude*(rise - 0.48*wake)) / p_thickness;
  float h = 0.42 * sqrt(max(0.0, 1.0 - x*x));
  float d = max(abs(x)-0.99, abs(y)-h);
  vec2 grid = vec2(x * 0.5, y * 0.53) * p_scales;
  float row = floor(grid.y);
  float sx = fract(grid.x + 0.5*row) - 0.5;
  float sy = fract(grid.y);
  // A rounded tip from the row above covers the shoulders of its two neighbours.
  float lip = 0.34 + 2.64*sx*sx;
  if (sy > lip) {
    row += 1.0;
    sy -= 1.0;
    sx = fract(grid.x + 0.5*row) - 0.5;
  }
  float depth = 0.34 + 2.64*sx*sx - sy;
  float facet = 0.25 + 0.48*depth - 0.46*sx + 0.3*y;
  float seam = smoothstep(0.015, 0.15, depth);
  float edge = 1.0 - smoothstep(0.04, 0.25, abs(depth-0.2));
  float gleam = smoothstep(0.42, 0.94, rise+0.22*y);
  vec3 plate = mix(c1, c0, clamp(facet+0.22*rise, 0.0, 1.0));
  plate = mix(plate, c2, clamp(edge*(0.52+0.48*gleam)+0.55*gleam, 0.0, 1.0));
  plate = mix(c1*0.48, plate, seam);
  return vec4(inked(plate,d),fillw(d,0.22));
}`,
});

export const moteShaft = defineShape({
  name: 'mote-shaft',
  about: 'Side by side rays of light diverging from a slit overhead.',
  params: { spread: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y * 0.5 + 0.5;
  float x = (uv.x - 0.16*uv.y) / (0.8 - 0.4*p_spread*y);
  float side = abs(x);
  float band = min(abs(x+0.62)-0.045,min(abs(x-0.16)-0.13,abs(x-0.65)-0.024));
  float cap = smoothstep(0.02,0.32,y)*(1.0-smoothstep(0.68,0.99,y));
  vec3 col = mix(c0,c1,clamp(y+0.16*x,0.0,1.0));
  if (EDGE < 0.2) return vec4(col,fillw(band + 0.15*(1.0-cap),0.08));
  float rays = 0.45*halo(max(band,0.0),0.09)+0.55*halo(side,0.85);
  return vec4(col,cap*rays);
}`,
});
