import { defineShape } from '../core/define.ts';

const scroll = { span: 0.54, roll: 0.69, curl: 0.083 };

export const scrollAura = defineShape({
  name: 'scroll-aura',
  about: 'Light spilling around the scroll and flares on the edges.',
  params: { ...scroll, rays: 0.65 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float d = length(max(q - vec2(p_span - 0.07, p_roll - 0.05), 0.0)) - 0.1;
  float power = 0.6 + 0.4 * sin(10.0 * U + 4.0 * uv.y);
  vec2 pos = vec2(q.x - p_span - p_curl * 0.65, q.y - p_roll * 0.69);
  float star = abs(pos.x * pos.y) * 32.0 + length(pos) * 0.12;
  float twinkle = fillw(star - 0.023 * power * p_rays, 0.009);
  float a = EDGE > 0.2 ? halo(max(d, 0.0), 0.22 * p_rays) * power * 0.7 : fillw(d - 0.035 * p_rays, 0.01);
  return vec4(mix(c0, c1, twinkle), max(a, twinkle) * (1.0 - smoothstep(0.88, 0.99, max(q.x, q.y))));
}`,
});

export const vellum = defineShape({
  name: 'rune-vellum',
  about: 'Rough aged paper between two rolls, with a ruled border and shaded coils.',
  params: { ...scroll, dyed: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  vec2 paper = uv + vec2(PLAY * 4.0, 0.0);
  float grain = vnoise(paper * vec2(52.0, 105.0));
  float stain = vnoise(paper * 7.0);
  float tear = vnoise(paper * vec2(4.0, 36.0));
  float dx = p_span - q.x + 0.022 * (tear - 0.5) + 0.014 * (stain - 0.5);
  float dy = p_roll - q.y;
  float sheet = -min(dx, dy);
  float shade = smoothstep(0.0, 0.14, dx) * smoothstep(p_curl, p_curl + 0.16, dy);
  vec3 trim = mix(c0, c2, p_dyed);
  vec3 fiber = mix(c0, c1, p_dyed);
  vec3 base = mix(trim * 0.54, fiber * 1.12, shade * 0.72 + 0.12);
  base *= 0.58 + 0.29 * stain + 0.13 * grain;
  float panel = min(p_span - 0.045 - q.x, dy - p_curl - 0.052);
  base *= 1.0 - mix(0.48, 0.12, p_dyed) * smoothstep(0.0, 0.055, panel);
  float rule = min(abs(q.x - p_span + 0.045), abs(dy - p_curl - 0.052));
  base *= 1.0 - 0.55 * stroke(rule, 0.012);
  float radius = p_curl * (1.0 - 0.23 * p_roll);
  float along = q.x - p_span - 0.052;
  vec2 end = vec2(along / 0.041, dy / radius);
  float roll = max(abs(dy) - radius, along - 0.04);
  if (along > 0.0) roll = (length(end) - 1.0) * 0.044;
  float gleam = 1.0 - smoothstep(0.0, 1.12, abs(dy / radius + 0.3 * sign(uv.y)));
  vec3 tube = mix(trim * 0.36, mix(trim, c0, 0.34) * 1.22, gleam * gleam);
  tube *= 0.91 + 0.09 * grain;
  if (along > -0.04) {
    float coil = abs(length(end) - 0.68);
    tube = mix(trim * 0.19, c0, stroke(coil * 0.05, 0.015));
  }
  float d = min(sheet, roll);
  vec3 color = mix(base, tube, fillw(roll, 0.02));
  return vec4(inked(color, d * 2.8), fillw(d, 0.025));
}`,
});

export const inscription = defineShape({
  name: 'parchment-inscription',
  about: 'Two rows of branching glyphs around an illuminated faceted seal.',
  params: { ...scroll, weight: 0.018, count: 5, height: 0.69, rays: 0.65, light: 1 },
  glsl: `float nib(vec2 q, vec2 a, vec2 b) {
  vec2 v = b-a;
  return length(q-a-v*clamp(dot(q-a,v)/dot(v,v),0.0,1.0));
}
vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float row = p_height - p_curl - 0.08;
  float stepX = (p_span - 0.072) * 2.0 / p_count;
  float index = floor(uv.x/stepX + p_count * 0.5);
  vec2 cell = vec2((fract(uv.x / stepX + p_count * 0.5) - 0.5) * 2.0, (q.y / row - 0.765) / 0.18);
  float kind = mod(index + step(0.0, uv.y) * 2.0 + floor(PLAY * 5.0), 5.0);
  if (kind > 2.5) cell.y *= -1.0;
  float rune = nib(cell, vec2(0.0,-0.93), vec2(0.0,0.93));
  if (kind < 0.5 || kind > 3.5) {
    rune = min(rune, nib(abs(cell), vec2(0.0,0.15), vec2(0.58,0.72)));
  } else if (kind < 1.5) {
    rune = min(rune, nib(vec2(abs(cell.x),cell.y), vec2(0.0,0.9), vec2(0.63,0.2)));
    rune = min(rune, nib(cell, vec2(-0.5,-0.48), vec2(0.5,0.08)));
  } else {
    rune = min(rune, nib(vec2(cell.x,abs(cell.y-0.35)), vec2(0.0,0.55), vec2(0.63,0.0)));
    rune = min(rune, nib(cell, vec2(-0.59,0.3), vec2(0.0,-0.34)));
  }
  float d = max(rune * min(stepX * 0.5, row * 0.18), q.x - p_span + 0.09);
  d = max(d, row * 0.555 - q.y + p_weight);
  float radius = min(row * 0.45, p_span * 0.46);
  vec2 z = q / radius;
  float seal = abs(length(q) - radius) + 0.005;
  seal = min(seal, abs(z.x * 1.4 + z.y - 0.88) * radius * 0.62);
  seal = min(seal, nib(q, vec2(0.0), vec2(0.0,radius * 0.88)));
  seal = min(seal, nib(q, vec2(radius * 0.44,0.0), vec2(p_span - 0.105,0.0)));
  seal = min(seal, length(q - vec2(radius * 1.23, radius * 0.46)) - 0.006);
  d = min(d, seal);
  float border = p_roll - p_curl - 0.038 - q.y;
  float bright = smoothstep(-0.09, 0.09, p_light * 1.8 - 0.95 + uv.y - uv.x * 0.37);
  float w = max(PIXEL * 0.39, p_weight);
  float flame = halo(max(0.0, d-w), 0.095 * p_rays) * bright;
  float strokeMask = fillw(d - w, 0.017);
  vec3 line = mix(c0 * 0.19, mix(c0, c1, 0.48 * fillw(d - w * 0.5, 0.01)), bright);
  vec3 field = mix(c0 * 0.14, c2, flame * 0.43 * EDGE);
  float coverage = max(fillw(d - w * 1.65, 0.015), flame * EDGE);
  return vec4(mix(field, line, strokeMask), coverage * fillw(-border, 0.01));
}`,
});
