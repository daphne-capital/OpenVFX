import { defineShape } from '../core/define.ts';

// A single projection shared by the penumbra, the light and the tips of the pile.
export const carpetPanel = defineShape({
  name: 'carpet-panel-fade',
  about: 'A foreshortened rectangle with a diffuse edge and short hooked tufts catching the light.',
  params: { pass: 0, depth: 0.45, skew: 0.08, feather: 0.1, grain: 18, nap: 1, salt: 0, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y - 0.115 * uv.x;
  float row = y / p_depth;
  float x = uv.x - p_skew * row;
  float flatStyle = 1.0 - step(0.2, EDGE);
  float charge = p_power;
  float footprint = mix(1.0, sqrt(charge), flatStyle);
  vec2 q = abs(vec2(x, y)) - vec2(0.64 * footprint - 0.068 * row, p_depth * footprint) + 0.038;
  float d = length(max(q, vec2(0.0))) + min(max(q.x,q.y), 0.0) - 0.038;
  float reach = p_feather * (0.65 + 0.35 * charge);
  float across = clamp(0.5 + row * 0.5, 0.0, 1.0);
  float pool = clamp(1.0 - 0.72*x*x - 0.38*row*row + 0.25*row, 0.0, 1.0);
  if (p_pass < 0.5) {
    float spill = halo(max(0.0, d + 0.015), reach) * (0.4 + 0.25 * across);
    float band = fillw(d - reach * 0.48, 0.24);
    return vec4(mix(c0, c1, pool * 0.37), mix(spill, band, flatStyle));
  }
  if (p_pass < 1.5) {
    float beam = 1.0 - smoothstep(-reach, reach * 0.42, d);
    float heat = pool * charge;
    vec3 body = mix(c1, c0, 0.24 + heat * 0.76);
    body = mix(body, c2, 0.48 * smoothstep(0.27, 1.0, heat));
    float border = d + flatStyle * (1.0-charge) * 0.055;
    return vec4(inked(body, border * 2.8), mix(beam, fillw(border, 0.35), flatStyle));
  }

  // Vary the lay in clumps, not frame by frame. A dark heel sits under each lit hook.
  vec2 st = uv * vec2(p_grain, p_grain * 1.2) + vec2(p_salt, p_salt * 0.37);
  float comb = vnoise(st * 0.23);
  st.x += 0.28 * st.y + comb * 1.9;
  st.y += 0.21 * sin(st.x * 1.6) + 0.92 * vnoise(st * 0.31 + 9.0);
  st.x += 0.65 * hash21(vec2(floor(st.y), p_salt));
  vec2 cell = floor(st);
  float a = hash21(cell);
  float b = hash21(cell + vec2(13.5, 7.1));
  vec2 f = fract(st) - vec2(0.5) - 0.32 * (vec2(a,b) - 0.5);
  f.x += (comb - 0.5) * f.y;
  f.y -= 0.09 - (1.2 + b) * f.x * f.x;
  float span = (0.27 + 0.12*a) * p_nap;
  float fibre = length(vec2(f.x / span, f.y * 3.2)) - 1.0;
  float tips = fillw(fibre * 0.32 / p_grain, 0.012);
  float fringe = d + (b - 0.55) * 0.087 + 0.065 * (1.0 - charge);
  float inside = mix(1.0 - smoothstep(-reach, 0.044, fringe), fillw(fringe, 0.08), flatStyle);
  float lit = smoothstep(0.24, 0.67, a * 0.48 + 0.42*comb + 1.32*f.y);
  vec3 thread = mix(c1 * 0.64, mix(c0, c2, 0.52 * across), lit * (0.45 + charge*0.55));
  return vec4(thread, tips * inside * mix(0.94, step(0.12, b), flatStyle));
}`,
});
