import { defineShape } from '../core/index.ts';

export const mistBow = defineShape({
  name: 'mist-bow',
  about: 'A band of refracted light with ends lost in moving spray.',
  params: { rise: 1, band: 0.15, reveal: 1, spectrum: 1, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, (uv.y + 0.38) / p_rise);
    float r = length(q);
    float fog = fbm(uv * vec2(4.5, 7.0) + vec2(PLAY * 11.0 - p_drift, 2.0));
    float veil = smoothstep(0.0, 0.32, q.y + (fog - 0.5) * 0.32);
    float reach = 0.76 - q.y - p_reveal * 0.86 + (fog - 0.5) * 0.18;
    float lit = veil * (1.0 - smoothstep(-0.16, 0.11, reach));
    float span = p_band * (0.86 + fog * 0.28);
    float visibleSpan = EDGE < 0.2 ? span * lit * p_reveal : span;
    float t = clamp(0.5 + (0.73 - r) / max(visibleSpan, 0.001), 0.0, 1.0);
    float band = EDGE < 0.2 ? floor(t * 6.0) / 6.0 : t;
    vec3 base = mix(mix(c2, c0, smoothstep(0.2, 0.39, band)), c1, smoothstep(0.56, 0.72, band));
    // Rotate the theme's light about the neutral axis as it disperses.
    float a = 3.14 + 4.75 * band;
    vec3 axis = normalize(vec3(1.0));
    vec3 source = EDGE < 0.2 ? c2 : c0;
    vec3 split = source * cos(a) + cross(axis, source) * sin(a) + axis * dot(source, axis) * (1.0 - cos(a));
    vec3 dye = mix(base, clamp(split, 0.0, 1.0), p_spectrum);
    vec3 rgb = mix(dye, vec3(max(dye.r, max(dye.g, dye.b))), 0.32);
    float d = abs(r - 0.73);
    if (EDGE < 0.2) return vec4(rgb, fillw(d - visibleSpan * 0.5, 0.09) * step(0.02, lit));
    float body = 1.0 - smoothstep(span * 0.22, span * 0.64, d);
    return vec4(rgb, (body * 0.71 + halo(d, span * 1.2) * 0.23) * lit * p_reveal * (0.61 + fog * 0.57));
  }`,
});

export const mistShoal = defineShape({
  name: 'mist-shoal',
  about: 'Wind-sheared banks of fog billowing out from a shallow hollow.',
  params: { depth: 0.25, drift: 0, billows: 5, pulse: 1, front: 0, spread: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x / p_spread, (uv.y + 0.32 + p_front * 0.12) / p_depth);
    vec2 st = vec2(q.x * p_billows, q.y * 1.9) + vec2(PLAY * 15.0 - p_drift, 4.2 * p_front);
    float roll = vnoise(st * 0.67 + vec2(0.0, p_drift * 0.49));
    float cloud = fbm(st + vec2(roll, roll * 2.0));
    float crest = 0.14 * sin(q.x * 6.0 + PLAY * 5.0) + roll * 0.35 - 0.16 + 0.39 * abs(q.x);
    float rim = length(vec2(q.x * 0.92, q.y - crest));
    float d = rim - 0.81 - (cloud - 0.46) * 0.74 + (1.0 - p_pulse) * 1.45;
    vec3 dye = mix(c1, c0, smoothstep(-0.8, 0.6, q.y - crest));
    vec3 rgb = mix(dye, c2, 0.26 + smoothstep(0.35, 0.82, cloud) * 0.46);
    rgb = mix(rgb, vec3(max(rgb.r, max(rgb.g, rgb.b))), 0.36);
    float trim = 1.0 - smoothstep(0.64, 0.99, abs(uv.x));
    if (EDGE < 0.2) {
      d += 1.4 * smoothstep(0.74, 0.99, abs(uv.x));
      return vec4(inked(rgb, d * 0.5), fillw(d * p_depth, 0.11));
    }
    float haze = 1.0 - smoothstep(-0.52, 0.4, d);
    return vec4(rgb, haze * trim * p_pulse * (0.16 + 0.52 * cloud));
  }`,
});
