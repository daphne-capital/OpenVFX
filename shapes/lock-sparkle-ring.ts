import { defineShape } from '../core/define.ts';

export const openingPadlock = defineShape({
  name: 'opening-padlock',
  about: 'A bevelled lock with a cut-through keyhole and a sliding U-shaped shackle.',
  params: { open: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, 0.22);
  vec2 b = abs(q) - vec2(0.47, 0.29);
  float plate = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.13;
  float key = min(length(q - vec2(0.0, 0.075)) - 0.14,
                  max(abs(q.x) - (0.072 - 0.20 * q.y), abs(q.y + 0.104) - 0.128));
  float face = max(plate, -key);
  float top = 0.37 + 0.14 * p_open;
  vec2 leg = vec2(abs(uv.x) - 0.345, uv.y - top);
  float endY = 0.08 + step(0.0, uv.x) * 0.38 * p_open;
  float hoop = (leg.y > 0.0 ? abs(length(vec2(uv.x, leg.y)) - 0.345)
                            : length(vec2(leg.x, min(0.0, uv.y - endY)))) - 0.092;
  float d = min(face, hoop);
  vec3 metal = mix(c1, c2, 1.0 - smoothstep(0.014, 0.064, abs(hoop + 0.073)));
  vec3 paint = mix(c0, c1, 1.0 - smoothstep(-0.35, -0.29, q.y));
  paint = mix(paint, c2, 0.72 * smoothstep(0.30, 0.36, q.y));
  vec3 rgb = mix(metal, paint, fillw(plate, 0.14));
  return vec4(inked(rgb, d), fillw(d, 0.22));
}`,
});

export const lockGlint = defineShape({
  name: 'lock-glint',
  about: 'Four cusps curve in towards a small brilliant centre.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(1.75, 1.42);
  float d = max(0.93 - length(max(vec2(0.93) - q, 0.0)), max(q.x, q.y) - 0.93);
  vec3 col = mix(c1, c0, smoothstep(0.09, 0.3, length(q)));
  col = mix(col, c2, 0.84 * smoothstep(-0.12, -0.02, d));
  return vec4(inked(col, d), max(fillw(d, 0.32), EDGE * 0.42 * halo(max(0.0, d), 0.29)));
}`,
});
