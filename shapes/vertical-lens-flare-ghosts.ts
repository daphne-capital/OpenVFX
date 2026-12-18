import { defineShape } from '../core/define.ts';

// A reflection from one coated surface. The two pupil images have different
// centres, so their rims meet on one side and split into a crescent opposite it.
export const coatedPupil = defineShape({
  name: 'vertical-flare-pupil',
  about: 'A translucent pupil with a split coating reflection and a bright lip.',
  params: { split: 0.12, veil: 0.22 },
  glsl: `vec4 shape(vec2 uv) {
    // Reserve a clear margin even when a small reflection snaps to art pixels.
    uv *= 1.32;
    float d = length(uv) - 0.79;
    float inner = length(uv + vec2(0.0, p_split)) - (0.765 - p_split);
    float lip = smoothstep(-0.5, 0.8, uv.y);
    float rim = stroke(d, 0.055 + 0.065 * lip);
    float echo = stroke(inner, 0.047) * smoothstep(-0.35, 0.55, uv.y);
    vec3 tint = mix(c0, c1, smoothstep(-0.62, 0.7, uv.y));
    if (EDGE < 0.2) {
      float crescent = fill(max(d, -inner));
      float body = max(crescent, rim);
      float spot = fill(length(uv - vec2(0.22, 0.53)) - p_veil * 0.54);
      return vec4(mix(tint, c2, max(echo, spot)), max(body, spot));
    }
    float plate = fill(d) * (p_veil + 0.28 * lip * smoothstep(-0.48, 0.0, d));
    float haze = halo(abs(d), 0.14);
    float a = plate + (0.32 + 0.45 * lip) * rim + 0.24 * haze + 0.6 * echo;
    float edgeFade = 1.0 - smoothstep(0.86, 0.98, length(uv));
    return vec4(mix(tint, c2, 0.8 * echo), min(a, 1.0) * edgeFade);
  }`,
});

export const axialGlare = defineShape({
  name: 'vertical-flare-glare',
  about: 'A fine diffraction spike inside a wider tapered wash of light.',
  params: { waist: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(uv);
    float k = max(0.0, 1.0 - a.y);
    float d = a.x - p_waist * k * k;
    float spike = fillw(max(d, a.y - 0.96), 0.18);
    float foot = halo(a.x, 0.67) * k * k;
    if (EDGE < 0.2) {
      float blade = fillw(max(a.x - p_waist * (0.18 + 1.7 * k * k), a.y - 0.92), 0.3);
      return vec4(mix(c0, c1, k*k), blade);
    }
    return vec4(mix(c0, c1, spike * k), min(1.0, spike * k + foot));
  }`,
});
