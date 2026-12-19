import { defineShape } from '../core/define.ts';

// All three passes share the same wheel coordinates. Noise stays in ground space
// so the broken edges don't swim as the contact patch moves on.
export const bikeTireRut = defineShape({
  name: 'bike-tire-rut',
  about: 'A single cambered tire print, its displaced banks and staggered tread sockets.',
  params: { pass: 0, bend: 0.31, lean: 0.2, tire: 0.084, pitch: 13, bank: 0.7, seed: 1, head: 1, wear: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.88;
  float s = x * 0.5 + 0.5;
  float slope = (p_lean - 2.0 * x * p_bend) / 0.88;
  float y = (uv.y - p_lean * x - p_bend * (0.55 - x*x)) / sqrt(1.0 + slope*slope);
  vec2 soil = vec2(uv.x + p_seed, uv.y);
  float gravel = vnoise(soil * 43.0);
  float lump = vnoise(soil * 19.0);
  float edge = 0.64 * lump + 0.36 * gravel;
  float fade = 1.0 - smoothstep(0.0, 0.52, p_wear - s * 0.46 + 0.16 * (edge - 0.5));
  float r = p_tire * fade * (0.81 + 0.19 * smoothstep(0.0, 0.16, min(s, 1.0 - s)));
  float projected = s + y * slope / (1.76 * sqrt(1.0 + slope*slope));
  float cap = max(-projected, projected - p_head) * 1.76;
  float tip = clamp(projected, 0.0, p_head) * 2.0 - 1.0;
  float dy = uv.y - p_lean * tip - p_bend * (0.55 - tip*tip);
  float d = length(vec2(0.88 * (x - tip), dy)) - r;
  float cut = d + (edge - 0.5) * 0.23 * r;
  vec3 paint = c0;
  float mask = cut;
  if (p_pass < 0.5) {
    // More spoil piles up on the outside of a turn. Loose chunks break away.
    float outer = 0.84 + 0.28 * sign(y * p_bend);
    float ridge = p_bank * outer * r;
    mask = max(d - ridge * (2.6 * edge - 0.48), cap - r * 0.7);
    float chip = max(abs(d - ridge * 1.48) - ridge * 0.75, (0.72 - gravel) * 0.46);
    mask = min(mask, max(chip, cap));
    float crest = smoothstep(0.22, 0.73, edge + 0.17 * sign(y) - 0.26 * d / max(0.01, r));
    paint = mix(mix(c2, c1, crest), c0, smoothstep(0.53, 0.84, gravel));
  } else if (p_pass < 1.5) {
    float wall = smoothstep(0.49, 0.94, abs(y) / max(r, 0.001) + 0.18 * (gravel - 0.5));
    paint = mix(c1, c0, 0.25 + 0.44 * edge);
    paint = mix(paint, y > 0.0 ? c2 * 0.54 : c0, wall);
  } else {
    // Opposing shoulder blocks lean into a short central lug on each repeat.
    float v = abs(y) / max(r, 0.001);
    float u = projected * p_pitch + 0.035 * sign(y) + 0.36 * v;
    float slot = abs(fract(u + 0.5) - 0.5);
    float tooth = max((slot - 0.22) * 1.76 / p_pitch, (abs(v - 0.42) - 0.42) * r);
    float pad = max((abs(fract(projected * p_pitch) - 0.5) - 0.145) * 1.76 / p_pitch, (v - 0.23) * r);
    mask = max(max(min(tooth, pad) + (gravel - 0.48) * 0.25 * r, cap), cut);
    paint = mix(c2 * 0.25, c1, 0.11 * gravel);
    paint = mix(paint, c0, smoothstep(0.14, 0.23, fract(u + 0.5) - 0.5));
  }
  float a = fillw(mask, 0.032) * smoothstep(0.0, 0.12, fade);
  return vec4(inked(paint, mask * 7.0), a);
}`,
});
