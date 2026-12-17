import { defineShape } from '../core/define.ts';

export const skidPavers = defineShape({
  name: 'skid-pavers',
  about: 'Staggered paving stones with chipped edges and speckled aggregate.',
  params: { open: 1, stones: 5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 g = vec2((uv.x - uv.y * 0.16) * p_stones * 0.5, 1.92 * uv.y) / (1.0 - 0.18 * uv.y);
  float row = floor(g.y + 0.5);
  g.x += row * 0.5;
  vec2 cell = floor(g + 0.5);
  vec2 q = g - cell;
  float n = hash21(cell + PLAY * 8.0);
  float rim = abs(cell.x - row * 0.5) / p_stones + 0.13 * abs(row);
  float grow = smoothstep(0.0, 0.55, p_open - rim * 0.87);
  vec2 b = vec2(0.481, 0.465) * grow;
  vec2 corner = abs(q) - b + 0.055;
  float d = length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - 0.055;
  d += 0.027 * vnoise(g * 17.0 + PLAY);
  d = max(d, max((abs(uv.x) - 0.965) * 2.0, abs(row) - 1.5));
  vec2 grit = g * vec2(13.0, 6.0);
  float pick = hash21(floor(grit) + PLAY);
  float chip = fillw(length(fract(grit) - 0.5) - 0.19, 0.09) * step(0.78, pick);
  vec3 stone = abs(row) < 0.5 ? c2 : c0;
  vec3 base = mix(stone, c1, 0.055 + n * 0.08) * (0.68 + n * 0.2);
  base = mix(base, c1, chip * 0.61);
  base *= 1.0 - 0.44 * smoothstep(0.28, 0.38, -q.y);
  base += c1 * 0.22 * smoothstep(0.29, 0.41, q.y);
  return vec4(inked(base, d * 1.85), fillw(d, 0.24) * step(0.07, grow));
}`,
});

export const skidLetter = defineShape({
  name: 'skid-letter',
  about: 'Accordion-folded note with ruled ink, turned corner and a raking highlight across its ridges.',
  params: { bend: 0.21, beam: 0, warmth: 0.3, shade: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x - uv.y * 0.15;
  float ridge = clamp(1.0 - abs(x + 0.30) / 0.57, 0.0, 1.0);
  float lip = max(0.0, (x - 0.27) / 0.58);
  float height = (ridge + lip * 0.68) * p_bend;
  float y = uv.y - height + 0.085;
  float dogEar = x + y - 1.12;
  float d = max(max(abs(x) - 0.85, abs(y) - 0.56), dogEar * 0.707);
  if (p_shade > 0.5) {
    return vec4(c0, fillw(d, 0.6));
  }
  float a = smoothstep(-0.315, -0.285, x);
  float b = smoothstep(0.255, 0.285, x);
  vec3 stock = mix(mix(c0, c1, 0.28), mix(c1, c2, 0.33), a);
  stock = mix(stock, mix(c0, c1, 0.09), b);
  float line = min(abs(x + 0.30), abs(x - 0.27));
  stock *= 1.0 - 0.28 * (1.0 - smoothstep(0.0, 0.11, line));
  float column = floor((x + 0.87) / 0.57);
  float dx = x + 0.77 - 0.57 * column;
  float dy = y + 0.29;
  float indexY = floor(dy / 0.145 + 0.5);
  float endX = 0.21 + 0.17 * hash21(vec2(column, indexY + 3.0));
  float rule = max(abs(dy - indexY * 0.145) - 0.017, max(-dx, dx - endX));
  float writing = fillw(max(rule, abs(y) - 0.34), 0.09);
  stock = mix(stock, c2 * 0.45, writing * 0.72);
  if (x > 0.56 && y > 0.27) stock = mix(c2, c1, 0.31);
  float ray = x + y * 0.34 - height * 0.48 - p_beam;
  float sun = 1.0 - smoothstep(0.02, 0.48, abs(ray));
  stock = mix(stock, c2 * 0.67, p_warmth * p_warmth * 0.72 * smoothstep(0.02, 0.52, ray));
  stock = mix(stock, c1, p_warmth * 0.43 * (1.0 - smoothstep(-0.3, 0.1, ray)));
  stock = mix(stock, c0, sun * p_warmth);
  stock = mix(stock, c0, stroke(line, 0.024) * 0.78);
  return vec4(inked(stock, d), fillw(d, 0.38));
}`,
});
