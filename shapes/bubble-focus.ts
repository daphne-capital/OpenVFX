import { defineShape } from '../core/index.ts';

// Each sheet is one focal plane. The film stays clear in the middle; only
// the two curved reflections and the spread of the rim reveal its depth.
export const bubbleFocus = defineShape({
  name: 'bubble-focus',
  about: 'Hollow light bubbles with a soft circle of confusion and paired crescent reflections.',
  params: { plane: 0, count: 3, radius: 1, spread: 1, breadth: 1, focus: 1, drift: 1, blur: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec3 rgb = vec3(0.0);
    float coverage = 0.0;
    float soft = step(0.21, EDGE);
    float defocus = (1.0 - p_focus) * p_blur;
    float turn = (PLAY - 0.5) * 0.76 + (U - 0.5) * p_drift * (0.32 + 0.12 * p_plane);
    for (int i = 0; i < 5; ++i) {
      float j = float(i);
      float enabled = step(j + 0.5, p_count);
      float n = j * 3.0 + p_plane;
      float angle = n * 2.4 + 0.65 + turn;
      float orbit = (n < 0.5 ? 0.09 : 0.36 + 0.055 * n) * p_spread;
      orbit = min(orbit, (0.81 - 0.055 * p_plane) * p_spread);
      float scale = (0.139 + 0.056 * p_plane) * (1.0 - 0.085 * j);
      // Leave room for the defocused rim even with the widest film and full spread.
      float margin = scale * p_radius * (1.0 + 0.14 * p_blur) * (1.0 + 0.07 * p_breadth + 0.29 * p_blur);
      vec2 centre = vec2(cos(angle), sin(angle)) * min(orbit, 0.99 - margin);
      float birth = smoothstep(0.0, 0.14, U - 0.009 * n);
      float exitSize = 1.0 - smoothstep(0.72 + p_plane * 0.035, 0.97, U + 0.006 * j);
      float r = scale * p_radius * birth * exitSize * (1.0 + 0.14 * defocus);
      enabled *= step(max(0.003, PIXEL * 0.6), r);
      r = max(r, 0.003);
      vec2 q = uv - centre;
      float len = length(q);
      vec2 dir = q / max(len, 0.0001);
      float shine = dot(dir, vec2(-0.6, 0.8));
      float d = len - r;
      float w = r * (0.135 * p_breadth + mix(0.076, 0.25, soft) * defocus);
      float rim = stroke(d, w);
      float haze = halo(abs(d), r * (0.12 + 0.5 * defocus));
      float film = mix(rim, 0.28 * rim + 0.72 * haze, soft * min(1.0, defocus));
      float arc = stroke(d + r * 0.32, r * 0.124) * smoothstep(0.89, 0.97, shine);
      float bead = fillw(length(q - r * vec2(-0.68, 0.13)) - 0.106 * r, 0.1 * r);
      float bounce = stroke(d + r * 0.24, r * 0.08) * smoothstep(0.72, 0.95, -shine);
      float glint = max(bead, max(arc, bounce)) * smoothstep(0.16, 0.85, p_focus);
      vec3 tint = mix(c0, c2, smoothstep(0.12, 0.84, -shine));
      tint = mix(tint, c1, max(glint, p_focus * smoothstep(0.64, 0.99, shine)));
      float a = enabled * max(glint, film * mix(1.0, 0.36 + 0.64 * p_focus, soft));
      rgb = mix(rgb, tint, step(coverage, a));
      coverage = max(coverage, a);
    }
    return vec4(rgb, coverage);
  }`,
});
