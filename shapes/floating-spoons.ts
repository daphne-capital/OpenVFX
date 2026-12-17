import { defineShape } from '../core/define.ts';

// The top of the bowl is wider than the neck. A travelling crescent in the
// hollow reflects light from the opposite side to the raised rim.
export const floatingSpoon = defineShape({
  name: 'floating-spoon',
  about: 'A polished spoon with a recessed bowl, flared grip and narrow neck.',
  params: { bowl: 1, shine: 0 },
  glsl: `vec4 shape(vec2 point) {
  vec2 uv = point * 1.22;
  float y = uv.y;
  float h = clamp((-y + 0.06) / 0.83, 0.0, 1.0);
  float grip = max(0.068 + 0.049 * smoothstep(0.32, 0.97, h), PIXEL * 0.64);
  float stem = length(vec2(uv.x, y - clamp(y, -0.82, 0.29))) - grip;
  float b = (y - 0.547) / 0.364;
  float w = 0.242 * p_bowl * (1.0 + 0.15 * b);
  vec2 q = vec2(uv.x / max(0.08, w), b);
  float r = length(q);
  float cup = (r - 1.0) * 0.26;
  float d = min(stem, cup);
  float stripe = uv.x / grip + 0.25 * p_shine;
  vec3 metal = mix(c1, c0, 1.0 - smoothstep(0.22, 0.94, abs(stripe)));
  metal = mix(metal, c2, 1.0 - smoothstep(0.05, 0.46, abs(stripe + 0.32)));
  float glint = q.x - 0.27 * q.y + 0.31 * p_shine;
  vec3 bowl = mix(c1, c0, smoothstep(-0.5, 0.65, glint));
  float crescent = length(q - vec2(-0.18, 0.13));
  bowl = mix(bowl, c2, smoothstep(0.67, 0.82, crescent) * smoothstep(0.0, 0.4, glint));
  bowl = mix(bowl, mix(c0, c2, smoothstep(-0.2, 0.45, q.y - q.x)), smoothstep(0.71, 0.83, r));
  metal = mix(metal, bowl, 1.0 - smoothstep(0.88, 1.0, r));
  float a = max(fillw(d, 0.13), EDGE * 0.38 * halo(max(0.0, d), 0.09));
  return vec4(inked(metal, d * 2.4), a);
}`,
});

export const spoonHalo = defineShape({
  name: 'spoon-halo',
  about: 'A luminous orbit traced by a bright wire and a broken inner reflection.',
  params: { width: 0.02, phase: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001) + p_phase;
  float wave = 0.5 + 0.5 * cos(3.0 * a);
  float beam = abs(r - 0.78);
  float inner = abs(r - 0.71);
  float line = stroke(beam, p_width * (0.78 + 0.58 * wave));
  float echo = stroke(inner, p_width * 0.52) * smoothstep(0.16, 0.24, sin(6.0 * a));
  float haze = EDGE * p_bloom * (0.48 * halo(beam, 0.125) + 0.4 * halo(beam, 0.045));
  vec3 rgb = mix(c1, c0, max(wave, line));
  return vec4(mix(rgb, c2, max(echo, line * wave)), max(max(line, echo), haze));
}`,
});

export const spoonGlint = defineShape({
  name: 'spoon-glint',
  about: 'A four-point reflection with long tapered rays and a bright centre.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float along = max(q.x, q.y);
  float across = min(q.x, q.y);
  float d = max(along - 0.72, across - 0.25 * pow(max(0.0, 1.0 - along / 0.74), 2.5));
  float a = max(fillw(d, 0.12), 0.52 * EDGE * halo(length(uv), 0.33));
  return vec4(mix(c1, c0, smoothstep(0.04, 0.35, along)), a);
}`,
});

export const spoonPot = defineShape({
  name: 'spoon-pot',
  about: 'An open metal cooking pot with rolled lip, twin loop handles and a brushed side.',
  params: { clang: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y);
  vec2 box = abs(uv + vec2(0.0, 0.13)) - vec2(0.46, 0.27);
  float body = length(max(box, 0.0)) + min(max(box.x, box.y), 0.0) - 0.15;
  float handle = abs(length((q - vec2(0.69, 0.075)) * vec2(0.82, 1.25)) - 0.154) - 0.048;
  float lip = (length((uv - vec2(0.0, 0.29)) / vec2(0.655, 0.19)) - 1.0) * 0.19;
  float d = min(handle, min(body, lip));
  vec3 steel = mix(c1, c0, 1.0 - smoothstep(0.05, 0.59, abs(uv.x + 0.04)));
  steel = mix(steel, c2, 0.85 * (1.0 - smoothstep(0.032, 0.092, abs(uv.x + 0.31))));
  steel = mix(steel, c0, step(handle, body));
  vec3 top = mix(c1, c2, smoothstep(-0.066, -0.04, lip));
  steel = mix(steel, top, 1.0 - smoothstep(-0.01, 0.01, lip));
  steel = mix(steel, c2, 0.63 * p_clang * smoothstep(-0.26, 0.26, uv.y));
  return vec4(inked(steel, d * 1.6), fillw(d, 0.18));
}`,
});
