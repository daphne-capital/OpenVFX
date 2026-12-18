import { defineShape } from '../core/define.ts';

// Unwrap the onion twice: near the split both the exposed tip and the back of the ring are visible.
export const onionCurl = defineShape({
  name: 'fried-onion-curl',
  about: 'A blistered strip turning in on itself, with separate oil ridges and travelling catches of light.',
  params: { band: 0.14, turn: 7.4, depth: 0.8, rough: 1, grain: 0, pass: 0, sweep: 0.4, count: 5, rim: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y / p_depth);
  float angle = mod(atan(q.y, q.x + 0.00001) + 0.63, 6.2831853);
  float best = 4.0;
  float side = 0.0;
  float along = 0.0;
  float widthHere = 0.0;
  for (int i = -1; i <= 1; ++i) {
    float a = clamp(angle + float(i) * 6.2831853, 0.0, p_turn);
    float s = a / p_turn;
    float r = 0.714 - 0.423 * s * s + 0.017 * sin(a * 3.0 + p_grain) + 0.014 * cos(a * 5.0);
    vec2 normal = vec2(cos(a - 0.63), sin(a - 0.63));
    vec2 delta = q - normal * r;
    float w = p_band * (1.0 - 0.52 * s * s + 0.07 * sin(a * 8.0 + p_grain));
    float d = length(delta) - w;
    if (d < best) {
      best = d;
      along = s;
      widthHere = w;
      side = dot(delta, normal);
    }
  }
  vec2 seed = q + vec2(p_grain, -p_grain);
  float lumps = vnoise(seed * 21.0);
  float grit = vnoise(seed * 58.0);
  float crust = p_rough * (0.053 * (lumps - 0.5) + 0.024 * (grit - 0.5));
  float dist = best - crust;
  float face = side / widthHere;
  float lip = side - crust - widthHere * 0.64;
  float shine = exp(-42.0 * (along - p_sweep) * (along - p_sweep));
  float fleck = cos(6.2831853 * (along * p_count + 0.14 * lumps));
  if (p_pass < 0.5) {
    float toast = smoothstep(0.22, 0.85, face + 0.36 * lumps + 0.29 * grit);
    float flake = smoothstep(0.58, 0.82, lumps * 0.6 + grit * 0.4);
    vec3 body = mix(c1 * 0.37, c0, 0.24 + 0.67 * toast);
    body *= 0.69 + 0.45 * grit + 0.26 * lumps;
    body = mix(body, c2, 0.43 * flake + 0.16 * smoothstep(0.21, 0.59, face));
    return vec4(inked(body, dist * 2.6), fillw(dist, 0.16));
  }
  if (p_pass < 1.5) {
    float broad = (0.19 + 0.13 * shine + 0.07 * fleck) * p_rim * widthHere;
    float edge = min(abs(lip) - broad, abs(side + widthHere * 0.67) - 0.52 * broad);
    vec3 oil = mix(c0, c1, 0.16 + 0.48 * shine + 0.13 * fleck);
    return vec4(oil * (1.09 + 0.46 * shine), fillw(max(edge, dist + 0.006), 0.09));
  }
  float spots = 0.5 + 0.5 * cos(6.2831853 * (along * p_count - p_sweep * 1.45));
  float streak = abs(lip) - widthHere * p_rim * (0.21 * shine + 0.19 * spots - 0.12);
  float glint = max(max(streak, dist), 0.057 * (0.57 - spots - 0.44 * shine));
  // A small four-point reflection rides the lip rather than drifting off with the wind.
  float t = p_sweep * p_turn;
  float axis = 0.714 - 0.423 * p_sweep * p_sweep + 0.017 * sin(t * 3.0 + p_grain) + 0.014 * cos(t * 5.0);
  float offset = p_band * (1.0 - 0.52 * p_sweep * p_sweep + 0.07 * sin(t * 8.0 + p_grain));
  vec2 at = (axis + 0.64 * offset) * vec2(cos(t - 0.63), p_depth * sin(t - 0.63));
  vec2 v = abs(uv - at);
  float ray = 0.13 * p_rim * (0.64 + 0.36 * cos(6.2831853 * p_sweep * p_count));
  float star = pow(sqrt(v.x * 1.3) + sqrt(v.y), 2.0) - ray;
  vec3 shineColor = mix(c0, c1, shine) * (1.65 + 0.9 * shine);
  return vec4(shineColor, max(fillw(glint, 0.04), fillw(star, 0.12)));
}`,
});
