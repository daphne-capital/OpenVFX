import { defineShape } from '../core/index.ts';

// Coordinates are shared across the sky, the masonry and the walkers. The
// camera can iris in and out without moving a boot relative to its tread.
export const ascentSky = defineShape({
  name: 'ascent-sky',
  about: 'A low sun with narrow horizontal banks of mist cut through its rim.',
  params: { radius: 0.72, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv - vec2(0.025, 0.075);
    float d = length(q) - p_radius;
    float band = floor((q.y + 0.8) * 12.0);
    float bank = hash21(vec2(band, PLAY));
    float h = abs(fract((q.y + 0.8) * 12.0) - 0.5) / 12.0;
    float shore = abs(q.x + 0.044 * sin(p_drift + band)) - p_radius * (0.70 + bank * 0.32);
    d = max(d, -max(h - 0.003 - bank * 0.007, -shore));
    vec3 sky = mix(c1, c0, smoothstep(-0.38, 0.24, q.y));
    sky = mix(sky, c2, smoothstep(0.14, 0.76, q.y) * 0.77);
    return vec4(inked(sky, d), fillw(d, 0.13));
  }`,
});

export const ascentStone = defineShape({
  name: 'ascent-stone',
  about: 'A flight of chipped stone slabs with bright nosings and staggered bed joints.',
  params: { rise: 0.082, depth: 0.26, wear: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
    float run = 0.16;
    float stepX = (uv.x + 0.88) / run;
    float i = clamp(floor(stepX), 0.0, 10.0);
    float top = (i - 5.0) * p_rise - 0.15;
    float y = top - uv.y;
    float x = (stepX - i) * run;
    float chip = hash21(vec2(i, PLAY));
    float nick = max(0.0, 0.018 - abs(x - 0.035 - 0.09 * chip)) * p_wear;
    float edge = max(abs(uv.x) - 0.88, -y + nick);
    float base = (stepX - 5.5) * p_rise - 0.15 - p_depth + 0.092 * max(0.0, 1.0 - stepX * 0.5);
    float row = floor((uv.y + 0.15) / p_rise);
    float joint = (uv.x + 0.12 * mod(row, 2.0)) / 0.265;
    float block = hash21(vec2(floor(joint) + 7.0 * PLAY, row));
    edge = max(edge, base - uv.y + (block - 0.5) * 0.052 * p_wear);
    float gap = min(fract(joint), 1.0 - fract(joint)) * 0.265;
    float bed = fract(y / p_rise) * p_rise;
    float cut = min(gap, min(bed, p_rise - bed)) - 0.004;
    float ledge = min(x, run - x);
    float crack = abs(x - 0.05 - chip * 0.07 - 0.48 * abs(y - 0.043)) - 0.004 * p_wear;
    float split = max(crack, y - chip * 0.09);
    float seam = y < p_rise ? min(ledge - 0.004, split) : cut;
    float face = 0.42 + 0.35 * block - 0.32 * smoothstep(0.04, p_depth, y);
    vec3 rock = mix(c1, c0, face) * (0.58 + 0.36 * block);
    if (y < p_rise) rock = mix(c1, c0, 0.18 + 0.3 * chip);
    rock = mix(rock * 0.34, rock, smoothstep(-0.002, 0.003, seam));
    if (y < 0.021 + nick && ledge > 0.004) rock = c2;
    else if (y < 0.032 + nick) rock *= 0.5;
    return vec4(inked(rock, edge * 2.6), fillw(edge, 0.08));
  }`,
});

export const ascentWalker = defineShape({
  name: 'ascent-walker',
  about: 'A side-on hiker with bent knees, planted boots, a pack and a loose scarf.',
  params: { rise: 0.082, stride: 0, height: 1, scarf: 0.15, lean: 0.05 },
  glsl: `float ascentLimb(vec2 q, vec2 a, vec2 b, float r, float endR) {
    vec2 v = b - a;
    float t = clamp(dot(q - a, v) / max(dot(v, v), 0.00001), 0.0, 1.0);
    return length(q - a - t * v) - mix(r, endR, t);
  }
  float ascentLeg(vec2 q, vec2 hip, vec2 boot, float size) {
    vec2 ankle = boot + vec2(-0.012, 0.033) * size;
    vec2 span = ankle - hip;
    float bend = sqrt(max(0.0002, 0.0169 * size * size - 0.25 * dot(span, span)));
    vec2 knee = hip + 0.5 * span + normalize(vec2(-span.y, span.x)) * bend;
    float thigh = ascentLimb(q, hip, knee, 0.038 * size, 0.025 * size);
    float shin = ascentLimb(q, knee, ankle, 0.025 * size, 0.018 * size);
    float shoe = ascentLimb(q, ankle - vec2(0.0, 0.011) * size, boot + vec2(0.035, 0.016) * size, 0.022 * size, 0.016 * size);
    return min(shoe, min(shin, thigh));
  }
  vec4 shape(vec2 uv) {
    float t = fract(p_stride);
    float n = floor(p_stride);
    vec2 stair = vec2(0.16, p_rise);
    vec2 q = uv - vec2(0.0, -0.15) - (n - 5.0) * stair;
    float s = p_height;
    vec2 hip = (t - 0.5) * stair + vec2(-0.018, (0.204 + 0.012 * sin(3.14159 * t)) * s);
    if (abs(q.x - hip.x) > 0.41 || abs(q.y - hip.y) > 0.37) return vec4(0.0);
    vec2 freeFoot = vec2(0.16 * (2.0 * smoothstep(0.14, 0.87, t) - 1.0),
      p_rise * (2.0 * smoothstep(0.0, 0.61, t) - 1.0) + 0.065 * s * sin(3.14159 * t));
    float legs = min(ascentLeg(q, hip, vec2(0.0), s), ascentLeg(q, hip, freeFoot, s));
    vec2 shoulder = hip + vec2(p_lean, 0.143) * s;
    vec2 head = shoulder + vec2(0.026, 0.073) * s;
    float skull = length((q - head) * vec2(1.0, 0.88)) - 0.045 * s;
    skull = min(skull, ascentLimb(q, head, head + vec2(0.049, -0.012) * s, 0.032 * s, 0.007 * s));
    float coat = ascentLimb(q, hip - vec2(0.012, 0.009) * s, shoulder, 0.055 * s, 0.048 * s);
    coat = min(coat, ascentLimb(q, shoulder, head, 0.027 * s, 0.022 * s));
    vec2 pack = shoulder - vec2(0.071, 0.008) * s;
    coat = min(coat, ascentLimb(q, pack, pack - vec2(0.028, 0.081) * s, 0.035 * s, 0.04 * s));
    float swing = cos(3.14159 * p_stride);
    float arms = 1.0;
    for (int j = 0; j < 2; j++) {
      float a = j == 0 ? swing : -swing;
      vec2 elbow = shoulder + vec2(0.083 * a - 0.023, -0.092 + 0.031 * abs(a)) * s;
      vec2 hand = elbow + vec2(0.073 + 0.022 * a, 0.079 * a - 0.009) * s;
      arms = min(arms, min(ascentLimb(q, shoulder, elbow, 0.027 * s, 0.02 * s), ascentLimb(q, elbow, hand, 0.02 * s, 0.015 * s)));
    }
    vec2 knot = shoulder + vec2(0.005, 0.034) * s;
    vec2 fold = knot + vec2(-p_scarf * 0.57, 0.012 + 0.016 * swing) * s;
    vec2 tip = knot + vec2(-p_scarf, -0.036 + 0.031 * sin(6.28318 * p_stride)) * s;
    float cloth = min(ascentLimb(q, knot, fold, 0.018 * s, 0.014 * s), ascentLimb(q, fold, tip, 0.014 * s, 0.002 * s));
    float body = min(min(skull, coat), min(arms, legs));
    float d = min(body, cloth);
    vec3 col = mix(c0 * 0.24, c1 * 0.66, smoothstep(-0.013, -0.002, body));
    if (cloth < 0.0 && q.y > shoulder.y) col = c2;
    return vec4(inked(col, d * 5.0), fillw(d, 0.042));
  }`,
});
