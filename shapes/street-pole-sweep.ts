import { defineShape } from '../core/define.ts';

export const streetPole = defineShape({
  name: 'street-pole-sweep',
  about: 'A strip of curb, a swan-neck streetlamp and its projection as a light passes.',
  params: { layer: 0, angle: 0, offset: 0, reach: 0.66, height: 0.81, arm: 0.26, shaft: 0.036, slabs: 7 },
  glsl: `float streetBox(vec2 v, vec2 b) {
    vec2 q = abs(v) - b;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  }
  vec4 shape(vec2 uv) {
    float s = sin(p_angle);
    float cs = cos(p_angle);
    if (p_layer < 0.5) {
      vec2 road = vec2(uv.x + uv.y * 0.075, uv.y + 0.34);
      float d = streetBox(road, vec2(0.84, 0.445)) - 0.065;
      float beam = 1.0 - smoothstep(0.05, 0.92, abs(uv.x + s * 0.63));
      float grit = hash21(floor(uv * 68.0) + p_offset);
      vec3 asphalt = mix(c1, c0, 0.32 + 0.31 * beam + 0.085 * grit);
      float dash = streetBox(vec2(mod(uv.x + 0.18, 0.36) - 0.18, uv.y + 0.64), vec2(0.113, 0.021));
      asphalt = mix(asphalt, c2, 0.9 * fillw(dash, 0.06));
      float joint = abs(fract((uv.x + 0.9) * p_slabs / 1.8 + p_offset) - 0.5);
      vec3 slab = mix(c0, c2, 0.29 + 0.14 * beam + 0.1 * grit);
      slab *= 1.0 - 0.38 * smoothstep(0.45, 0.5, joint);
      slab *= 0.68 + 0.32 * smoothstep(-0.11, -0.085, uv.y);
      vec3 paint = mix(asphalt, slab, fillw(-uv.y - 0.125, 0.12));
      return vec4(inked(paint, d * 2.0), fillw(d, 0.25));
    }
    // Project the upright axis away from the moving light; the horizontal arm stays parallel to the curb.
    bool projected = p_layer < 1.5;
    float h = projected ? p_reach * (1.0 - 0.33 * s * s) : p_height;
    float arm = projected ? 0.78 * p_arm : p_arm;
    vec2 q = projected ? vec2(uv.x + uv.y * s / cs, -uv.y / cs) : uv;
    float taper = clamp(q.y / h, 0.0, 1.0);
    float w = p_shaft * (1.0 - 0.29 * taper);
    if (projected) w *= 1.25 / cs;
    w = max(w, 0.64 * PIXEL);
    float r = min(arm * 0.59, h * 0.28);
    vec2 bend = q - vec2(r, h - r);
    float stem = streetBox(q - vec2(0.0, (h - r) * 0.5), vec2(w, (h - r) * 0.5));
    float neck = max(abs(length(bend) - r) - w, max(bend.x - w, -bend.y - w));
    float bar = streetBox(q - vec2((r + arm) * 0.5, h), vec2((arm - r) * 0.5, w));
    float post = min(stem, min(neck, bar));
    vec2 head = q - vec2(arm + 0.045, h - 0.023);
    float hood = streetBox(head, vec2(0.088 - head.y * 0.42, 0.035)) - 0.016;
    float lens = length((head + vec2(0.0, 0.042)) * vec2(0.63, 1.0)) - 0.052;
    float boot = streetBox(q - vec2(0.0, 0.069), vec2(p_shaft * 1.55, 0.06)) - 0.012;
    float foot = streetBox(q - vec2(0.0, 0.01), vec2(p_shaft * 2.23, 0.016)) - 0.011;
    float d = min(min(post, min(hood, lens)), min(boot, foot));
    if (projected) {
      vec3 shade = mix(c1, c0, 0.16 + 0.22 * taper) * (0.22 + 0.18 * taper);
      float penumbra = halo(max(d, 0.0), 0.012 + 0.047 * taper);
      return vec4(shade, max(fillw(d, 0.09), penumbra * 0.46 * EDGE));
    }
    vec3 pole = mix(c1, c0, 0.19 + 0.69 * smoothstep(-w, w, q.x - s * w));
    pole = mix(pole, c2, 0.86 * fillw(abs(q.y - 0.15) - 0.014, 0.04));
    pole = mix(pole, c1 * 0.65, fillw(hood, 0.08));
    pole = mix(pole, c2, fillw(max(lens, head.y + 0.028), 0.06));
    return vec4(inked(pole, d * 4.0), fillw(d, 0.09));
  }`,
});
