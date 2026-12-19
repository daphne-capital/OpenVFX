import { defineShape } from '../core/define.ts';

/** A flared silk hat viewed just above the brim, with a star pin on its band. */
export const phantomTopHat = defineShape({
  name: 'phantom-top-hat',
  about: 'A translucent top hat with a luminous rolled brim and a star on the ribbon.',
  params: { crown: 0.78, shimmer: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // Leave space around the rolled lip for the soft fringe.
  float x = uv.x * 1.22;
  float y = uv.y * 1.22 + 0.23;
  float h = clamp(y / p_crown, 0.0, 1.0);
  float side = abs(x) - (0.435 + 0.095*h*h);
  float top = length(vec2(x, (y-p_crown)*4.5)) - 0.53;
  float wall = max(side, max(y - p_crown, -y - 0.045 + 0.33*x*x));
  float barrel = min(wall, top * 0.26);
  float bow = y - 0.115*x*x;
  float brim = (length(vec2(x, bow*4.65)) - 0.88) * 0.24;
  float d = min(barrel, brim);

  float gleam = 1.0 - smoothstep(0.0, 0.22, abs(x + 0.28 + 0.04*h + p_shimmer));
  vec3 silk = mix(c1, c0, 0.20 + 0.44*h + 0.33*gleam);
  silk = mix(silk, c1, fillw(top * 0.26 + 0.025, 0.18));
  float band = max(side, abs(y - 0.124 - 0.33*x*x) - 0.079);
  silk = mix(silk, c2, fillw(band, 0.15));
  vec2 pin = abs(vec2(x - 0.21, y - 0.14));
  float star = 0.65*(pin.x + 0.76*pin.y) + min(pin.x,pin.y) - 0.066;
  silk = mix(silk, c0, fillw(star, 0.12));
  float front = max(brim, min(bow + 0.055, -side));
  vec3 lip = mix(c1, c0, smoothstep(-0.165, 0.04, bow));
  silk = mix(silk, lip, fillw(front, 0.28));
  float rim = fillw(d + 0.045, 0.16);
  vec3 col = mix(c0, silk, rim);
  float opacity = EDGE > 0.2 ? 1.0 - 0.42*rim*(1.0-fillw(band,0.16)) : 1.0;
  return vec4(inked(col, d*1.7), max(fillw(d, 0.28)*opacity, EDGE*0.32*halo(abs(d),0.09)));
}`,
});
