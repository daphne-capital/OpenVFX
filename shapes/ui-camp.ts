// Shapes for a story circle round a campfire: seated listeners and the long shadows they throw. Every size is in uv
// (the quad is -1..1) so a layer that shrinks closes the whole picture with it. The circle is drawn as a front view:
// a ring squashed to `tilt` of its height, with the fire at the middle of the quad.
import { defineShape } from '../core/define.ts';

/**
 * Seated listeners round a fire, as dark upright figures: a rounded body and a head on each, swaying a little, with
 * the side that faces the fire lit. Up to 8; `n` of them are drawn, spread round the ring with `loose` of a gap's
 * width of random wander, fixed for the play.
 */
export const seatedRing = defineShape({
  name: 'seated-ring',
  about: 'Up to 8 seated figures round a ring, their fire-facing side lit: c0 the figure, c1 the lit side.',
  params: { n: 6, radius: 0.5, tilt: 0.42, fig: 0.14, loose: 0.5, sway: 1, beat: 4.19, lit: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  float best = 1.0e3;
  float lit = 0.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float gap = 6.2831853 / max(p_n, 1.0);
    float a = gap * (fi + 0.5) + (hash21(vec2(fi, PLAY * 7.0)) - 0.5) * gap * p_loose;
    vec2 c = vec2(cos(a), sin(a) * p_tilt) * p_radius;
    float nod = sin(T * p_beat + fi * 1.7) * p_sway * p_fig * 0.1;
    vec2 b = (uv - c - vec2(0.0, p_fig * 0.62)) / vec2(0.62, 0.7) / p_fig;
    float dBody = (length(b) - 1.0) * p_fig * 0.62;
    float dHead = length(uv - c - vec2(nod, p_fig * 1.55)) - p_fig * 0.36;
    float d = min(dBody, dHead);
    d = mix(1.0e3, d, step(float(i) + 0.5, p_n));
    if (d < best) {
      best = d;
      float toward = -sign(c.x + 0.0001) * (uv.x - c.x) / p_fig;
      lit = smoothstep(-0.1, 0.7, toward) * p_lit;
    }
  }
  return vec4(inked(mix(c0, c1, lit), best), fill(best));
}`,
});

/**
 * The shadows of the same figures, thrown away from the fire along the grass: a tapering band from each one's feet,
 * whose length breathes in time with `beat` (radians a second), all together, as a story is told in sentences.
 */
export const longShadows = defineShape({
  name: 'long-shadows',
  about: 'Tapering shadow bands thrown outward from figures round a ring and swaying in time: c0 the shadow.',
  params: { n: 6, radius: 0.5, tilt: 0.42, len: 0.3, width: 0.07, loose: 0.5, sway: 1, beat: 4.19 },
  glsl: `vec4 shape(vec2 uv) {
  float best = 1.0e3;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float gap = 6.2831853 / max(p_n, 1.0);
    float a = gap * (fi + 0.5) + (hash21(vec2(fi, PLAY * 7.0)) - 0.5) * gap * p_loose;
    vec2 c = vec2(cos(a), sin(a) * p_tilt) * p_radius;
    vec2 dir = normalize(vec2(cos(a), sin(a) * p_tilt));
    float s = 0.5 * sin(T * p_beat) + 0.15 * sin(T * p_beat * 2.3 + fi * 1.9);
    float len = p_len * (1.0 + 0.5 * p_sway * s);
    float t = clamp(dot(uv - c, dir) / max(len, 0.001), 0.0, 1.0);
    float r = p_width * (1.0 - 0.5 * t);
    float d = length(uv - c - dir * len * t) - r;
    d = mix(1.0e3, d, step(float(i) + 0.5, p_n));
    if (d < best) {
      best = d;
    }
  }
  return vec4(c0, fill(best));
}`,
});
