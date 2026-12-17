import { defineShape } from '../core/define.ts';

export const bayPillar = defineShape({
  name: 'bay-pillar',
  about: 'A chamfered concrete post with raised foot and painted safety bands.',
  params: { bands: 0.5, wear: 0.5, visible: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y + 0.035 * max(0.0, x - 0.57);
  float h = abs(y);
  float lip = smoothstep(0.65, 0.68, h) + smoothstep(0.77, 0.79, h);
  float grain = vnoise(uv * vec2(41., 74.) + PLAY * 8.);
  float d = max(abs(x) - 0.76 - 0.08 * lip, h - 0.92);
  d = max(d, abs(x) + h - 1.8);
  d += 0.045 * p_wear * (grain - 0.5);
  float side = step(0.55 + 0.064 * lip, x);
  float bevel = step(0.48 + 0.064 * lip, x) - side;
  float left = 1.0 - step(-0.7 - 0.08 * lip, x);
  float stain = vnoise(uv * vec2(15., 4.) + PLAY);
  vec3 concrete = mix(c0, c1, 0.1 + 0.15 * stain);
  float band = abs(h - p_bands);
  float dash = step(0.46, fract((x + 1.37 * y) * 2.15));
  float painted = max(1.0 - step(0.078, band), 1.0 - step(0.011, abs(band - 0.112)));
  painted *= step(p_wear * 0.32, grain);
  vec3 tint = mix(concrete * 0.54, mix(c2 * 0.68, c0 * 0.52, dash), painted);
  tint = mix(tint, mix(c0,c1,0.21) * 0.79, step(0.65, h));
  tint *= 1.0 - 0.48 * side + 0.31 * bevel + 0.65 * left;
  tint *= 1.0 - 0.58 * (1.0 - step(0.018, abs(h - 0.755)));
  tint += c1 * (1.0 - step(0.012, abs(h - 0.791))) * 0.42;
  tint *= 1.0 + p_wear * (grain + stain - 1.0) * 0.63;
  float cut = h + (1.0 - grain) * 0.08 - p_visible + 0.05 * (1.0 - p_visible);
  return vec4(inked(tint, d), fillw(max(d, cut), 0.19));
}`,
});

export const bayStencil = defineShape({
  name: 'bay-stencil',
  about: 'Two cut stencil digits with chipped edges and phosphor spilling beyond the paint.',
  params: { number: 28, wear: 0.5, haloOnly: 0, power: 1, visible: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float n = uv.x < 0.0 ? floor(p_number * 0.1) : mod(p_number, 10.);
  vec2 q = vec2(2.0 * abs(uv.x) - 0.83, uv.y);
  q.x *= sign(uv.x);
  float x = q.x;
  float y = q.y;
  float h = abs(y);
  float outer = max(max(abs(x) - 0.64, h - 0.78), abs(x) + 1.2 * h - 1.39);
  float windowY = n == 0.0 ? h - 0.55 : abs(h - 0.33) - 0.22;
  float d = max(outer, -max(abs(x) - 0.32, windowY));
  if (n == 2.0 || n == 3.0) d = max(d, min(0.55-y, min(-x, y-0.11)));
  if (n == 3.0 || n == 5.0 || n == 9.0) d = max(d, min(y+0.55, min(-x, -0.11-y)));
  if (n == 5.0 || n == 6.0) d = max(d, min(0.55-y, min(x, y-0.11)));
  if (n == 2.0) d = max(d, min(y+0.55, min(x, -0.11-y)));
  if (n == 4.0) d = max(d, min(0.32-x, max(min(x+0.32,y-0.11),-y-0.11)));
  if (n == 7.0) d = min(max(abs(x-0.23-y*0.45)-0.17,h-0.78),max(abs(x)-0.64,abs(y-0.665)-0.115));
  if (n == 1.0) d = min(max(abs(x-0.08)-0.17,h-0.78),max(abs(x+0.18)-0.23,abs(y-0.57-x*0.41)-0.13));
  if (PIXEL < 0.05 && (n == 0.0 || n == 6.0 || n == 8.0 || n == 9.0)) d = max(d, 0.043 - abs(x));
  float grain = vnoise(uv * vec2(81., 53.) + PLAY * 6.);
  float chip = vnoise(uv * vec2(27., 19.) + PLAY * 9.);
  d += p_wear * (0.075 * (grain - 0.5) + 0.23 * max(0.,chip-0.67));
  d -= min(0.035, PIXEL * 0.35);
  d += (1.0 - p_visible) * (0.32 + grain * 0.12);
  if (p_haloOnly > 0.5) {
    float spill = halo(max(d, 0.), 0.21);
    return vec4(mix(c0,c1,spill), spill * p_power * p_visible * (PIXEL > 0.0 ? 0.48 : 1.0));
  }
  vec3 tint = mix(c0, c1, clamp(0.22 + 0.55 * p_power + y * 0.19,0.,1.));
  tint = mix(tint,c2,0.4 * smoothstep(-0.08,0.,d));
  tint *= 1.25 - p_wear * (1.0-grain) * 0.54;
  return vec4(inked(tint, d * 2.), fillw(d, 0.14));
}`,
});
