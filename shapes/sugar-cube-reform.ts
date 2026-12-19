import { defineShape } from '../core/define.ts';

// A horizontal slice projects to a diamond. Raising its upper plane leaves the
// lower footprint in place, so that the packed grains build up like sediment.
export const pressedSugar = defineShape({
  name: 'pressed-sugar',
  about: 'A porous sugar block with a broken crystallisation front and a glint crossing the top.',
  params: { packed: 1, grain: 18, shine: -2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(PLAY * 5.7, PLAY * 3.1);
  vec2 cell = q * p_grain;
  float grit = hash21(floor(cell));
  float fleck = hash21(floor(cell * 2.4));
  float crust = vnoise(cell * 0.65);
  float x = abs(uv.x);
  float bevel = (0.80 - x) * 0.39;
  float top = -0.48 + 0.96 * p_packed;
  float broken = 1.0 - smoothstep(0.56, 1.0, p_packed);
  float edge = (crust - 0.5) * (0.042 + 0.19 * broken) + (grit - 0.5) * 0.027;
  float d = max(x - 0.80, max(-0.48 - bevel - uv.y, uv.y - top - bevel)) + edge;
  float pores = (0.47 - 1.65 * p_packed - crust) * 0.65;
  d = max(d, pores);
  float seam = uv.y - top + bevel + edge * 0.55;
  vec3 left = mix(c0, c2, 0.22);
  vec3 right = mix(c2, c0, 0.09);
  vec3 rgb = mix(left, right, smoothstep(-0.012, 0.012, uv.x + edge * 0.22));
  rgb = mix(rgb, mix(c1, c0, 0.12), smoothstep(-0.012, 0.012, seam));
  rgb = mix(rgb, c2, 0.32 * step(grit, 0.19) + 0.16 * (1.0 - crust));
  rgb = mix(rgb, c1, 0.52 * step(0.76, fleck) + 0.24 * step(0.8, grit));
  float sweep = 1.0 - smoothstep(0.0, 0.23, abs(uv.x - 0.38 * uv.y - p_shine));
  rgb = mix(rgb, c1, max(0.42 * stroke(seam, 0.027), sweep * (0.3 + 0.6 * grit)));
  return vec4(inked(rgb, d), fillw(d, 0.19));
}`,
});

export const syrupEddies = defineShape({
  name: 'syrup-eddies',
  about: 'Broken arcs on a shallow lens of syrup, drawn towards its centre.',
  params: { pull: 0, depth: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float wobble = vnoise(uv * 4.0 + vec2(PLAY * 6.0, p_pull)) - 0.5;
  float dist = r + 0.065 * wobble;
  float d = dist - 0.89;
  float streak = sin(uv.x * 8.0 + uv.y * 5.0 + PLAY * 5.0 + 2.0 * p_pull);
  float rim = stroke(d + 0.022, 0.034);
  float wave = stroke(dist - (0.71 - 0.34 * p_pull), 0.055);
  float arc = max(rim * smoothstep(-0.85, 0.24, streak), wave * smoothstep(-0.7, 0.3, -streak));
  float body = EDGE > 0.2 ? p_depth : 1.0;
  vec3 base = mix(c0, c1, clamp(0.52 + wobble * 0.38 - 0.45 * uv.y, 0.0, 1.0));
  return vec4(mix(inked(base, d), c2, arc), max(body * fillw(d, 0.22), arc));
}`,
});
