import { defineShape } from '../core/define.ts';

export const sealDoor = defineShape({
  name: 'seal-door',
  about: 'Arched paired doors with recessed boards, strap hinges and a pierced lock plate.',
  params: { span: 0.56, boards: 4, wave: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float arch = length(vec2(x, max(y - (0.94 - p_span), 0.0))) - p_span;
  float d = max(arch, -0.94 - y);
  float edge = max(arch, -0.97 - y);
  float inset = -edge;
  float cell = x * p_boards / (p_span - 0.09);
  float grain = fract(cell);
  float seam = min(grain, 1.0 - grain) * (p_span - 0.09) / p_boards;
  float stripe = 0.16 + 0.13 * grain + 0.08 * sin(floor(cell) * 3.7);
  vec3 wood = mix(c0, c1, stripe) * 0.44;
  wood += 0.19 * c1 * fillw(seam - 0.015, 0.02);
  wood *= 1.0 - 0.72 * fillw(seam - 0.007, 0.01);
  wood *= 1.0 - 0.88 * fillw(x - 0.017, 0.02);
  wood += 0.35 * c1 * fillw(abs(x - 0.028) - 0.006, 0.012);
  float rail = max(abs(abs(y + 0.105) - 0.48) - 0.036, 0.42 * p_span - x + 0.78 * abs(abs(y + 0.105) - 0.48));
  float stud = length(vec2(x - 0.61 * p_span, abs(y + 0.105) - 0.48));
  wood = mix(wood, c2 * 0.58, fillw(rail, 0.045));
  wood = mix(wood, c1, fillw(stud - 0.014, 0.02));
  vec3 frame = mix(c1, c2, 0.55) * (0.44 + 0.24 * smoothstep(0.0, 0.065, inset));
  frame += 0.34 * c1 * stroke(inset - 0.026, 0.014);
  frame *= 1.0 - 0.76 * stroke(inset - 0.08, 0.022);
  vec3 col = mix(wood, frame, fillw(inset - 0.09, 0.09));
  float plate = max(max(x, abs(y)) - 0.112, (x + abs(y) - 0.167) * 0.707);
  float key = min(length(uv - vec2(0.0, 0.025)) - 0.037, max(x - 0.017 + 0.16 * y, abs(y + 0.032) - 0.038));
  vec3 metal = mix(c2, c1, 0.38 + 0.24 * y) * (0.77 + 0.23 * stroke(plate + 0.019, 0.014));
  col = mix(col, metal * (1.0 - 0.94 * fillw(key, 0.035)), fillw(plate, 0.11));
  col += c1 * 0.25 * halo(abs(length(uv) - p_wave), 0.14);
  return vec4(inked(col, d * 1.8), fillw(d, 0.23));
}`,
});

export const sealLight = defineShape({
  name: 'seal-light',
  about: 'Light scattered into the air on either side of the polished rim.',
  params: { radius: 0.6, width: 0.12, silver: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float delta = abs(length(uv) - p_radius);
  float band = delta / max(p_width, 0.001);
  vec3 rgb = mix(c0, c1, smoothstep(0.24, 0.69, band));
  float tone = (rgb.r + rgb.g + rgb.b) / 3.0;
  vec3 shine = mix(rgb, vec3(tone), p_silver);
  float a = EDGE < 0.2 ? stroke(delta, p_width) : 0.82 * halo(delta, p_width * 0.74);
  return vec4(shine, a);
}`,
});

export const lockBand = defineShape({
  name: 'lock-band',
  about: 'Rounded silver bevel with moving specular reflections and a luminous inner lip.',
  params: { radius: 0.6, width: 0.08, turn: 0, silver: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float dist = r - p_radius;
  float w = max(0.001, p_width);
  float across = clamp(dist / w + 0.5, 0.0, 1.0);
  float tilt = dot(uv / max(0.001, r), vec2(cos(p_turn), sin(p_turn)));
  float reflection = smoothstep(0.48, 0.98, abs(tilt + 0.18 * across));
  float lip = 1.0 - smoothstep(0.02, 0.21, abs(across - 0.26));
  vec3 base = mix(c1 * 0.48, c0, 0.26 + 0.74 * smoothstep(0.43, 0.88, across));
  vec3 col = mix(base, c2, max(lip, 0.9 * reflection));
  float luma = (col.r + col.g + col.b) / 3.0;
  col = mix(col, vec3(luma), p_silver);
  float d = abs(dist) - w * 0.5;
  return vec4(inked(col, d * max(1.0, 0.29 / w)), fillw(abs(dist) - 0.5 * max(w, PIXEL), w));
}`,
});

export const lockShine = defineShape({
  name: 'lock-shine',
  about: 'Four-point glints at the travelling reflection peaks.',
  params: { radius: 0.55, turn: 0, rays: 4, flare: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  float angle = atan(uv.y, uv.x + 0.00001) - p_turn;
  float stepAngle = 6.2831853 / p_rays;
  float facet = floor(angle / stepAngle + 0.5);
  float local = angle - facet * stepAngle;
  vec2 q = abs(vec2(cos(local), sin(local)) * length(uv) - vec2(p_radius, 0.0));
  float size = p_flare * (0.74 + 0.26 * cos(facet * stepAngle * 2.0));
  float d = min(q.x + 2.45 * q.y, q.y * 1.18 + 2.45 * q.x) - size;
  return vec4(mix(c0, c1, smoothstep(0.32 * size, size, length(q))), fillw(d * 0.38, size * 0.18));
}`,
});
