import { defineShape } from '../core/define.ts';

export const flexingPlank = defineShape({
  name: 'flexing-plank',
  about: 'A sawn plank with a bowed front arris, grain around a knot and a projected shadow.',
  params: { layer: 0, bend: 0, depth: 0.21, thickness: 0.11, gap: 0.48, slant: 0.13, grain: 5, knot: -0.4, phase: 0, tint: 0 },
  glsl: `float dip(float x) {
  float r = min(1.0, abs(x) / 0.72);
  return p_bend * (1.0 - r*r * (1.5 - 0.5*r));
}
vec4 shape(vec2 uv) {
  float x = uv.x + 0.055;
  float y = uv.y - 0.29 - 0.075*x;
  if (p_layer < 0.5) {
    // The lowering centre shortens the sideways projection and tightens the penumbra.
    float sx = x - p_slant;
    sx += p_slant * dip(sx) * 1.1;
    float sag = dip(sx);
    float sy = y + p_thickness + p_gap + 0.52*sag;
    float d = max(abs(sx - 0.35*sy) - 0.72, abs(sy) - 0.49*p_depth - 0.023);
    float soft = 0.078 - 0.095*sag;
    float edge = halo(max(d + 0.018, 0.0), soft);
    float a = mix(fillw(d, 0.13), edge, EDGE * 0.92);
    vec3 shade = mix(c0, c1, 0.29 - 0.13*sag);
    return vec4(shade * mix(0.78, 0.46, p_tint), a * (1.0 - EDGE * (0.32 - 0.45*sag)));
  }
  float h = y + dip(x);
  if (p_layer < 1.5) {
    float across = clamp((x - 0.72) / (0.43*p_depth), 0.0, 1.0);
    float v = (across*p_depth - h) / p_thickness;
    float d = max(max(-x - 0.72, x - 0.72 - 0.43*p_depth), (abs(v - 0.39) - 0.61)*p_thickness);
    float fibres = sin(14.0*v + 1.2*sin(8.0*x + p_phase) + 3.0*across);
    vec3 edge = mix(c0, c1, 0.18 + 0.16*fibres);
    edge = mix(edge, c2, 0.45 * fillw(abs(v - 0.15) - 0.08, 0.03));
    edge *= 1.0 - 0.35*smoothstep(0.0, 0.07, across);
    return vec4(inked(edge * 0.72, 3.1*d), fillw(d, 0.08));
  }
  // Invert the sloping surface projection so fibres stay attached on the steep side.
  float u = x - 0.215*p_depth;
  for (int i = 0; i < 4; i++) {
    float r = min(abs(u)/0.72, 1.0);
    float slope = -sign(u)*p_bend*r*(3.0 - 1.5*r)/0.72;
    float residual = u + 0.43*(y + dip(u)) - x;
    u = clamp(u - residual/(1.0 + 0.43*slope), x - 0.43*p_depth, x);
  }
  float t = (y + dip(u)) / p_depth;
  float end = abs(u) - 0.72;
  float d = max(end, (abs(t - 0.5) - 0.5)*p_depth);
  vec2 k = vec2((u - p_knot)*5.8, (t - 0.53)*2.25);
  float ring = length(k);
  float v = t + 0.033*sin(8.0*u + p_phase + 4.0*t) + 0.015*sin(21.0*u - t*5.0);
  v += 0.33*k.y*exp(-2.0*ring*ring);
  float stripe = fract(v*min(p_grain, 0.42*p_depth/max(PIXEL, 0.001)));
  float line = fillw((abs(stripe - 0.5) - 0.145)*p_depth/p_grain, 0.012);
  vec3 wood = mix(c0, c2, 0.1 + 0.34*stripe);
  wood = mix(wood, c1 * 0.56, 0.87*line);
  wood = mix(wood, c1 * 0.45, fillw((min(ring - 0.25, abs(ring - 0.47) - 0.075))*0.09, 0.02));
  wood = mix(wood, c2, fillw((t - 0.095)*p_depth, 0.035));
  return vec4(inked(wood, 3.4*d), fillw(d, 0.09));
}`,
});
