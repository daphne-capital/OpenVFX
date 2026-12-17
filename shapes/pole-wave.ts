import { defineShape } from '../core/index.ts';

// The socket, ferrules and bevel share an origin at the foot of the pole.
export const beaconPole = defineShape({
  name: 'beacon-pole',
  about: 'A slim bevelled pole with a flared foot and two collars.',
  params: { gauge: 0.04, height: 0.9, shine: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float h = p_height;
    float y = uv.y / max(0.001, h);
    float w = p_gauge;
    float collar = min(abs(y - 0.91) - 0.023, abs(y - 0.15) - 0.025);
    float foot = 1.0 - smoothstep(0.02, 0.14, y);
    float radius = w * (1.0 + foot * 1.12 + 0.32 * (1.0 - smoothstep(0.0, 0.008, collar)));
    float side = abs(uv.x) - radius;
    float cap = max(uv.y - h, -uv.y - 0.14 * w);
    float d = max(side, cap + 0.2 * abs(uv.x));
    float x = uv.x / max(0.001, radius);
    float bevel = 1.0 - smoothstep(0.0, 0.69, abs(x + 0.36));
    float band = 1.0 - smoothstep(-0.005, 0.006, collar);
    vec3 paint = mix(c1 * 0.56, c0, bevel * 0.82 + foot * 0.15);
    paint = mix(paint, c2, band * 0.78 + 0.2 * bevel);
    paint = mix(paint, c2, p_shine * (1.0 - smoothstep(0.0, 0.6, y)));
    return vec4(paint, fillw(d, w));
  }`,
});

// A low, oblique view of the wavefront. Sample the direction rather than an
// angle so neither the travelling highlights nor the dust have a seam.
export const poleWave = defineShape({
  name: 'pole-wave',
  about: 'A bank of light or rolling dust with a scalloped trailing edge.',
  params: { radius: 0.7, width: 0.06, depth: 0.4, rough: 0.1, fade: 1, phase: 0, wake: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / vec2(1.0, p_depth);
    float r = length(q);
    vec2 n = q / max(0.001, r);
    vec2 sampleAt = n * 6.0 + vec2(PLAY * 13.0, p_phase);
    float bank = vnoise(sampleAt);
    float fleck = vnoise(sampleAt * 3.6 - p_phase);
    float curl = (bank - 0.5) * 1.5 + (fleck - 0.5) * 0.55;
    float d = r - p_radius + curl * p_width * p_rough;
    float glint = 0.5 + 0.5 * cos(5.0 * n.x + 3.0 * n.y + p_phase);
    float cloud = mix(glint, bank * 0.7 + fleck * 0.3, p_rough);
    float keep = p_fade - p_wake * (0.68 + 0.29 * p_rough) - (1.0 - cloud) * (1.0 - p_fade + p_wake * 0.22);
    float w = p_width * (0.8 + 0.65 * cloud + p_rough * curl * 0.55);
    w = max(w, 1.15 * PIXEL / max(0.32, length(n * vec2(1.0, p_depth))));
    w *= smoothstep(-0.04, 0.38, keep);
    float edge = abs(d) - w * 0.5;
    float coverage = fillw(edge, p_width) * smoothstep(0.0, 0.12, keep);
    float crest = smoothstep(-0.12, 0.26, d / max(w, 0.001));
    vec3 tint = mix(c1, c0, crest);
    tint = mix(tint, c2, mix(crest * (0.25 + 0.75 * glint), fleck * bank, p_rough));
    float mist = halo(max(edge, 0.0), p_width * (1.7 + cloud)) * max(0.0, keep);
    float light = smoothstep(0.2, 0.7, EDGE) * (1.0 - p_rough) * mist * 0.52;
    float softDust = smoothstep(0.2, 0.7, EDGE) * p_rough;
    float dust = halo(abs(d), max(0.001, w * (0.7 + fleck))) * (0.48 + 0.52 * bank) * smoothstep(0.0, 0.18, keep);
    vec3 fringe = mix(c1, c0, smoothstep(-0.3, 0.12, d / p_width));
    return vec4(mix(fringe, tint, coverage), mix(max(coverage, light), dust, softDust));
  }`,
});
