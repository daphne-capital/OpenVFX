import { defineShape } from '../core/define.ts';

/** The mouth is split at its equator so a deposit travels between the two lips. */
export const savingsGlass = defineShape({
  name: 'savings-glass',
  about: 'Round-shouldered jar with a rolled lip, thick foot and a clear viewing window.',
  params: { front: 0, wall: 0.075 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float w = p_wall;
  float neck = smoothstep(0.39, 0.67, y);
  vec2 q = vec2(x + 0.17 * neck, abs(y + 0.07)) - vec2(0.65, 0.64);
  float outer = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.225;
  float body = max(outer, y - 0.73);
  float lip = length(vec2(max(x - 0.69, 0.0), y - 0.756)) - 0.119 + 0.091 * x * x;
  float floorD = length(vec2(max(x - 0.68, 0.0), y + 0.76)) - 0.14 + 0.039 * x * x;
  if (p_front < 0.5) {
    float ridge = abs(lip) - w * 0.48;
    float back = max(body, -1.56 * w - outer);
    float d = min(min(back, floorD), lip - w * 0.48);
    vec3 glass = mix(c0 * 0.48, c0, 0.5 + 0.42 * uv.x);
    glass = mix(glass, c0 * 0.23, fillw(lip + 0.018, 0.15));
    glass = mix(glass, c1, fillw(ridge, 0.15));
    glass = mix(glass, c2, fillw(ridge + 0.022, 0.1) * smoothstep(0.75, 0.83, y));
    return vec4(inked(glass, d * 2.4), fillw(d, 0.24));
  }
  float side = max(abs(body + 0.5 * w) - w * 0.5, y - 0.719);
  float front = max(abs(lip) - w * 0.54, y - 0.758);
  float base = max(abs(floorD) - w * 0.54, y + 0.76);
  float thread = max(abs(y - 0.599 + 0.049 * (1.0 - x * x)) - 0.022, x - 0.731);
  float edge = min(min(side, front), min(thread, base));
  float reflection = max(abs(body + w + 0.061) - 0.028, abs(y - 0.155) - 0.224);
  float fleck = max(abs(body + w + 0.061) - 0.028, abs(y + 0.185) - 0.048);
  float shine = min(max(min(reflection, fleck), uv.x), max(abs(body + w + 0.044) - 0.016, abs(y + 0.415) - 0.14));
  float d = min(shine, edge);
  vec3 glass = mix(c0, c1, smoothstep(-0.057, 0.015, edge));
  glass = mix(glass, c2, max(fillw(shine, 0.12), fillw(front, 0.12) * (1.0 - smoothstep(0.04, 0.23, abs(uv.x + 0.405)))));
  return vec4(inked(glass, d * 3.6), fillw(d, 0.16));
}`,
});

export const mintedCoin = defineShape({
  name: 'minted-jar-coin',
  about: 'A foreshortened stamped coin with a reeded side, raised diamond and travelling specular band.',
  params: { depth: 0.18, bevel: 0.14, gleam: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float h = p_depth;
  float b = p_bevel;
  vec2 face = vec2(uv.x, (uv.y - b) / h);
  float r = length(face);
  float rim = (r - 0.91) * h;
  float d = (length(vec2(uv.x, max(abs(uv.y) - b, 0.0) / h)) - 0.91) * h;
  float stripe = 1.0 - smoothstep(0.03, 0.22, abs(uv.x + 0.36 - p_gleam));
  float reeds = smoothstep(0.15, 0.46, abs(fract(uv.x * 8.0) - 0.5));
  vec3 side = mix(c0 * 0.77, c2, 0.24 + 0.19 * reeds);
  side = mix(side, c0, stripe + 0.22 * smoothstep(0.38, 0.8, uv.x));
  vec3 stamp = mix(c0, c1, 0.18 + 0.29 * stripe);
  float border = abs(r - 0.687) - 0.048;
  float diamond = abs(face.x) + abs(face.y) * 0.8 - 0.388;
  stamp = mix(stamp, c0 * 0.58, fillw(min(border, diamond), 0.25));
  stamp = mix(stamp, c1, fillw(diamond + 0.118, 0.24) * 0.75);
  stamp = mix(stamp, c0, smoothstep(0.75, 0.86, r));
  vec3 metal = mix(side, stamp, fillw(rim, 0.14));
  metal = mix(metal, c1, fillw(abs(rim) - 0.012, 0.12) * stripe);
  float seam = uv.y + b + h * sqrt(max(0.0, 0.8281 - uv.x * uv.x));
  float groove = 1.0 - smoothstep(0.018, max(0.076, PIXEL * 0.88), seam);
  metal = mix(metal, c0 * 0.24, groove);
  return vec4(inked(metal, d * 1.8), fillw(d, 0.25));
}`,
});
