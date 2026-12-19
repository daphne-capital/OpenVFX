import { defineShape } from '../core/define.ts';

export const curriersBench = defineShape({
  name: 'curriers-bench', about: 'A planked workbench with pegs, a deep front rail and splayed trestles.',
  params: { grain: 0, depth: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float y = uv.y + 0.17;
    float lip = -0.17 * p_depth;
    float legY = y - lip;
    float post = abs(x - 0.753 + 0.085 * legY);
    float legs = max(post - 0.068, max(-0.56 - legY, legY));
    float rail = max(x - 0.79, abs(legY + 0.345) - 0.036);
    float apron = max(x - 0.875, abs(legY + 0.15) - 0.088);
    float wood = sin(48.0 * x + p_grain + 1.3 * sin(y * 7.0));
    vec3 oak = mix(c0, c2, 0.31);
    vec3 col = oak * (0.49 + 0.08 * wood);
    if (rail < 0.0) col = oak * 0.33;
    if (apron < 0.0) col = oak * (0.38 + 0.09 * cos(90.0 * y + uv.x * 6.0));
    float d = min(legs, min(rail, apron));
    float slab = max(x - 0.954, abs(legY + 0.061) - 0.071);
    float bolt = length(vec2((x - 0.78) * 1.45, legY + 0.063));
    if (slab < 0.0) {
      col = oak * (0.68 + 0.085 * sin(y * 136.0 + sin(uv.x * 13.0 + p_grain)));
      col = mix(col, c1 * 0.31, 1.0 - smoothstep(0.016, 0.026, bolt));
      col = mix(col, c2, 1.0 - smoothstep(0.007, 0.014, bolt));
    }
    d = min(d, slab);
    float v = (y - lip) / (0.41 * p_depth);
    float top = max(x - 0.954 + 0.115 * v, max(-v, v - 1.0) * 0.41 * p_depth);
    if (top < 0.0) {
      float plank = fract(3.0 * v);
      float fibre = sin(117.0 * v + 2.0 * sin(uv.x * 5.0 + p_grain));
      col = mix(oak, c1, 0.13) * (0.92 + 0.07 * fibre - 0.21 * v);
      col *= 0.63 + 0.37 * smoothstep(0.0, 0.08, plank);
      col += c2 * (0.25 * (1.0 - smoothstep(0.0, 0.052, v)));
    }
    d = min(d, top);
    return vec4(inked(col, d * 2.3), fillw(d, 0.15));
  }`,
});

export const foldedHides = defineShape({
  name: 'folded-hides', about: 'A pile of irregular doubled skins with a lifting corner, exposed suede edges and a travelling glint.',
  params: { x: 0, foot: 0, layers: 4, breadth: 0.32, pitch: 0.08, depth: 1, seed: 0, lift: 0.5, roll: 0, gloss: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
    float s = (uv.x - p_x) / p_breadth;
    float t = uv.y - p_foot;
    // Compress the vertical profile only when deep skins and a tall stack need extra headroom.
    float reach = p_layers * p_pitch + 0.28 * p_depth + 0.235;
    t *= max(1.0, reach / (0.96 - p_foot));
    if (abs(s) > 1.17 || t < -0.095 || t > reach) return vec4(c0, 0.0);
    float d = 1.0;
    vec3 col = c0;
    float grain = vnoise(uv * vec2(134.0, 92.0) + p_seed);
    for (int i = 0; i < 7; ++i) {
      float n = float(i);
      float hidden = step(p_layers, n);
      float a = p_seed + 4.79 * n;
      float top = step(p_layers - 1.1, n);
      float u = s + 0.076 * sin(a) + 0.023 * n * sin(p_seed);
      float end = smoothstep(0.34, 1.0, abs(u));
      float flap = p_lift * top * smoothstep(0.26, 0.97, u * sign(cos(p_seed * 0.7)));
      float crease = 0.023 * sin(5.0 * u + a) + 0.012 * sin(11.0 * u + a);
      float hem = n * p_pitch + crease + 0.022 * u * sin(a * 3.0) + 0.148 * flap;
      hem += top * 0.024 * sin(5.6 * u + p_roll) * (0.35 + end);
      float h = t - hem;
      float fold = p_pitch * (0.98 + 0.17 * cos(4.0 * u + a));
      float v = clamp((h - fold) / (0.264 * p_depth), 0.0, 1.0);
      float side = abs(u + 0.1 * v * sin(a)) - 0.93 + 0.072 * cos(a + 6.0 * v) + 0.14 * v;
      float back = fold + p_depth * (0.255 + 0.024 * sin(a + u * 7.0) - 0.058 * end);
      vec2 q = vec2(side * p_breadth, max(-h, h - back)) + 0.038;
      float cut = mix(length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.038, 1.0, hidden);
      if (cut < 0.0 || (d > 0.0 && cut < d)) {
        float f = h / fold;
        vec3 dye = mix(c0, c1, (1.0 - top) * (0.32 + 0.28 * sin(a)));
        float ridge = sin(u * 6.2 + p_roll + 1.8 * v);
        float spec = pow(max(0.0, ridge), 8.0) * (1.0 - v) * p_gloss;
        vec3 face = dye * (0.82 + 0.14 * ridge + 0.19 * grain - 0.24 * end);
        face = mix(face, c2, 0.34 * spec);
        // A creaser line follows the cut; three awl holes pick out the loose end.
        float border = abs(v - 0.155);
        face *= 1.0 - 0.32 * top * (1.0 - smoothstep(0.014, 0.048, border));
        vec2 punch = vec2((u * sign(cos(p_seed * 0.7)) - 0.57) * 1.65, v - 0.37);
        float hole = length(vec2(abs(punch.x - 0.18 * clamp(floor(punch.x / 0.18 + 0.5), -1.0, 1.0)), punch.y));
        face = mix(face, c2, 0.42 * top * (1.0 - smoothstep(0.064, 0.082, hole)));
        face *= 1.0 - 0.87 * top * (1.0 - smoothstep(0.037, 0.059, hole));
        vec3 edge = mix(dye, c1, 0.16) * (0.39 + 0.33 * smoothstep(0.0, 0.87, f));
        edge *= 0.53 + 0.47 * smoothstep(0.02, 0.21, abs(f - 0.43));
        edge = mix(edge, c2, 0.31 * smoothstep(0.66, 1.0, f));
        col = mix(edge, face, smoothstep(0.92, 1.06, f));
        col *= 0.48 + 0.52 * smoothstep(0.0, 0.015, -cut);
      }
      d = min(d, cut);
    }
    return vec4(inked(col, d * 2.9), fillw(d, 0.12));
  }`,
});
