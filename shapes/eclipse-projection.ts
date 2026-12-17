import { defineShape } from '../core/index.ts';

// Each gap in a canopy projects the same solar image. The gaps move independently,
// but the separation and bearing of the two limbs are common to all of them.
export const eclipseProjection = defineShape({
  name: 'eclipse-projection',
  about: 'Crescent pinhole images with a soft penumbra and a bright exposed limb.',
  params: { layer: 0, radius: 0.3, spread: 0.62, count: 7, opening: 0.68, bearing: 0.6, sway: 0.05, fringe: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    float phase = 6.283185 * (U + PLAY);
    vec2 axis = vec2(cos(p_bearing), sin(p_bearing));
    vec2 breeze = vec2(sin(phase), 0.48 * sin(phase * 2.0 + 1.3));
    vec2 q = uv - breeze * p_sway * 0.32;
    float r = p_radius;
    float sun = smoothstep(1.35, 2.0, p_opening);
    float d = max(length(q) - r, r - length(q - axis * r * p_opening));
    if (p_layer > 1.5) {
      d = 2.0;
      for (int i = 0; i < 8; ++i) {
        float j = float(i);
        float inactive = step(p_count, j);
        float a = j * 2.39996 + 0.25 + PLAY * 0.55 + 0.13 * sin(j * 3.3 + PLAY * 5.0);
        float t = phase + j * 3.81;
        vec2 drift = vec2(sin(t), 0.46 * cos(t * 2.0 + j));
        float distanceScale = 0.87 + 0.2 * cos(j * 2.3 + PLAY * 4.0);
        vec2 pos = vec2(cos(a), sin(a) * 0.76 + 0.21 * cos(a)) * p_spread * distanceScale;
        vec2 v = q - pos - drift * p_sway;
        float ri = p_radius * (0.48 + 0.12 * sin(4.3 * j + 0.9)) * (0.89 + 0.11 * cos(t));
        float edge = max(length(v) - ri, ri - length(v - axis * ri * p_opening)) + 3.0 * inactive;
        if (edge < d) {
          d = edge;
          r = ri;
        }
      }
    }
    float w = r * p_fringe;
    if (p_layer < 0.5) {
      float a = atan(q.y, q.x + 0.00001);
      float rays = pow(max(0.0, cos(12.0 * a + 0.24 * sin(phase))), 4.0);
      float spill = w * (1.6 + 0.2 * sin(phase)) + r * sun * rays * (0.24 + 0.14 * cos(6.0 * a));
      float rim = d - spill;
      float cover = EDGE > 0.2 ? halo(max(0.0, rim), w * 2.2) : fillw(rim, r);
      return vec4(inked(mix(c0, c1, smoothstep(0.0, w * 1.8, d)), rim), cover);
    }
    float heat = smoothstep(0.0, max(0.001, min(p_opening, 1.0) * r * 0.44), -d);
    vec3 pigment = mix(c1, c0, smoothstep(0.0, 0.46, heat));
    pigment = mix(pigment, c2, smoothstep(0.45, 1.0, heat) * 0.82);
    float cover = fillw(d, r);
    if (EDGE > 0.2) cover = max(cover, 0.46 * halo(max(d, 0.0), w * 2.2));
    return vec4(inked(pigment, d * (p_layer > 1.5 ? 2.3 : 2.0)), cover);
  }`,
});
