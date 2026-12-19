import { defineShape } from '../core/define.ts';

export const foldedPetal = defineShape({
  name: 'wind-folded-petal',
  about: 'A cupped petal with a cleft lip, a curved midrib and a spray of pollen spots.',
  params: { roll: 1, spots: 0.04, curl: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = (uv.y - p_curl * (x*x - 0.3)) / p_roll;
  float ridge = y - 0.07 * (1.0 - x*x);
  float breadth = 0.52 + 0.24*x;
  float notch = 0.17 * (1.0 - smoothstep(0.0, 0.22, abs(y)));
  vec2 q = vec2((x + notch * smoothstep(0.45,0.72,x)) / 0.87, y / breadth);
  float d = (length(q) - 1.0) * breadth * p_roll;
  float fold = smoothstep(-0.06,0.08,ridge);
  vec3 col = mix(c1 * 0.66,c0,0.42 + 0.58 * fold);
  float vein = (1.0 - smoothstep(0.0,0.045,abs(ridge))) * (1.0 - smoothstep(-0.25,0.53,x));
  col = mix(col,c1,0.75*vein);
  float speck = min(length(vec2(x+0.37,y-0.15)),length(vec2(x+0.23,y+0.12)));
  speck = min(speck,min(length(vec2(x+0.05,y-0.23)),length(vec2(x-0.13,y+0.23))));
  speck = min(speck,min(length(vec2(x-0.24,y-0.11)),length(vec2(x-0.38,y-0.32))));
  col = mix(col,c2,fillw((speck-p_spots)*p_roll,0.08));
  return vec4(inked(col,d),fillw(d,0.3));
}`,
});
