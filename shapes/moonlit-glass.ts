import { defineShape } from '../core/define.ts';

export const moonRim = defineShape({
  name: 'moon-rim',
  about: 'A directional silver edge over a hollow disc with a soft corona.',
  params: { width: 0.08, phase: 0, spread: 0.25 },
  glsl: `vec4 shape(vec2 uv) {
    float d = length(uv) - 0.69;
    float light = smoothstep(-0.65, 0.66, dot(uv, vec2(-0.42, 0.91)));
    float ray = 0.78 + 0.22 * sin(p_phase + uv.x * 4.0);
    float w = p_width * (0.14 + light * 1.35 * ray);
    float band = abs(d + w * 0.32) - w * 0.5;
    float bloom = halo(max(0.0, band), p_spread) * light * ray;
    vec3 tone = mix(c1, c0, light);
    tone = mix(tone, c2, light * fillw(band + 0.22 * w, 0.05));
    return vec4(tone, max(fillw(band, 0.09), EDGE * bloom * 0.65));
  }`,
});

export const moonLeaf = defineShape({
  name: 'moon-leaf',
  about: 'A bowed glass blade cut into triangular planes with one polished edge.',
  params: { bow: 0.1, width: 0.38, rim: 0.06, phase: 0, edgeOnly: 0, side: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y / 0.76;
    float curve = 1.0 - y * y;
    float x = uv.x - p_bow * curve;
    float span = p_width * curve * (1.0 - 0.22 * y);
    float d = max(abs(x) - span, abs(uv.y) - 0.76);
    float lit = smoothstep(-0.13, 0.11, p_side * x + 0.08 * y);
    float travel = y - 0.85 * x - 1.35 * sin(p_phase);
    float beam = halo(abs(travel), 0.28);
    if (p_edgeOnly > 0.5) {
      float w = p_rim * (0.33 + lit * (0.8 + 0.55 * beam));
      float band = abs(d + 0.21 * w) - 0.5 * w;
      vec3 col = mix(c1, c0, 0.36 + 0.64 * lit);
      col = mix(col, c2, lit * (0.35 + beam * 0.55));
      float bloom = halo(max(band, 0.0), 0.13) * lit;
      return vec4(col, max(fillw(band, 0.045), 0.65 * EDGE * bloom));
    }
    float rib = x + 0.42 * p_bow * curve;
    float cut = fract(y * 1.8 - 1.4 * abs(rib) + 0.2);
    float plane = step(0.52 + 0.68 * abs(rib), cut);
    float shade = 0.06 + lit * 0.41 + 0.15 * plane;
    vec3 glass = mix(c1, c0, shade) * (0.62 + plane * 0.21 + 0.13 * lit);
    glass = mix(glass, c2, (1.0 - lit) * (0.16 + plane * 0.32));
    glass = mix(glass, c0, max(stroke(rib, 0.029), 0.46 * beam));
    return vec4(inked(glass, d), fillw(d, 0.2) * (EDGE > 0.2 ? 0.76 : 1.0));
  }`,
});
