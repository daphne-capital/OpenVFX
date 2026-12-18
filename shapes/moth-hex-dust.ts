import { defineShape } from '../core/index.ts';

// Two staggered rows of centres give every edge to the nearer of its two cells.
export const mothComb = defineShape({
  name: 'moth-comb',
  about: 'A patch of point-up hexagons that light up in waves from the centre.',
  params: { spacing: 0.29, reach: 0.8, wave: 0.5, line: 0.018 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 period = p_spacing * vec2(1.0, 1.73205);
    vec2 a = mod(uv + 0.5 * period, period) - 0.5 * period;
    vec2 b = mod(uv, period) - 0.5 * period;
    vec2 q = dot(a, a) < dot(b, b) ? a : b;
    vec2 centre = uv - q;
    float r = length(centre);
    float live = 1.0 - smoothstep(p_reach - 0.13, p_reach + 0.02, r);
    vec2 v = abs(q);
    float wall = 0.5 * p_spacing - max(v.x, dot(v, vec2(0.5, 0.866025)));
    float pulse = 1.0 - smoothstep(0.0, 0.25, abs(p_wave - r));
    float border = stroke(wall, p_line * (0.72 + 0.7 * pulse));
    float node = length(vec2(v.x, v.y - p_spacing * 0.57735));
    float pin = fillw(node - p_line * (0.95 + pulse), p_line);
    vec3 col = mix(c0, c1, pulse);
    col = mix(col, c2, pin);
    float light = EDGE > 0.2 ? 0.42 * halo(abs(wall), 0.06) : 0.0;
    return vec4(col, max(max(border, pin), light) * live);
  }`,
});

export const moonMoth = defineShape({
  name: 'moon-moth',
  about: 'A paired set of swept silk wings with eyespots, two tails and curved feelers.',
  params: { spread: 0.9, sweep: 0.15, tail: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
    // Leave space around the swept tips for the halo and for small release frames.
    vec2 p = vec2(abs(uv.x), uv.y) * 1.32;
    float x = p.x / p_spread;
    float y = p.y - p_sweep * x;
    // A curled leading edge and a scalloped trailing edge meet at the tip.
    float top = 0.11 + 0.68 * x - 0.37 * x * x;
    float hem = -0.095 - 0.23 * x + 0.84 * pow(x, 5.0) + 0.018 * sin(27.0 * x);
    float fore = max(max(y - top, hem - y), 0.023 - x);
    float lobe = length(vec2((x - 0.31) * 0.96, (y + 0.185) * 1.08)) - 0.289;
    float t = clamp((-y - 0.32) / p_tail, 0.0, 1.0);
    float plume = max(abs(x - 0.4 + 0.14 * t - 0.08 * t * t) - 0.105 * (1.0 - t),
                      max(y + 0.32, -y - 0.32 - p_tail));
    float wing = min(fore, min(lobe, plume));
    float eye = length(vec2(x - 0.56, y - 0.102));
    float moon = max(eye - 0.098, 0.072 - length(vec2(x - 0.59, y - 0.13)));
    float band = abs(x + 0.39 * y * y - 0.10 * y + 0.035 * sin(18.0 * y) - 0.724);
    float vein = abs(y + 0.036 - 0.29 * x);
    vec3 silk = mix(c1, c0, smoothstep(0.01, 0.17, -wing));
    silk = mix(silk, c0, max(stroke(band, 0.043), stroke(lobe + 0.066, 0.028)));
    silk = mix(silk, c1, max(stroke(vein, 0.019), fillw(eye - 0.117, 0.12)));
    silk = mix(silk, c2, max(fillw(moon, 0.075), stroke(top - y - 0.035, 0.02)));
    float trunk = length(p * vec2(1.0, 0.23) + vec2(0.0, 0.018)) - 0.066;
    float head = length(p - vec2(0.0, 0.192)) - 0.076;
    float stem = min(head, trunk);
    float h = clamp((p.y - 0.2) / 0.25, 0.0, 1.0);
    float feeler = max(abs(p.x - 0.025 - 0.183 * h * h) - 0.023, max(0.2 - p.y, p.y - 0.45));
    float tip = length(p - vec2(0.208, 0.45)) - 0.04;
    float body = min(stem, min(feeler, tip));
    float d = min(wing, body);
    vec3 colour = mix(inked(silk, wing), mix(c0, c2, fillw(min(stem + 0.019, tip), 0.048)), fillw(body, 0.055));
    float bloom = EDGE > 0.2 ? 0.52 * halo(max(0.0, d), 0.105) : 0.0;
    return vec4(colour, max(fillw(d, 0.12), bloom));
  }`,
});
