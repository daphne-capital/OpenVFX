import { defineShape } from '../core/index.ts';

// Ground coordinates stay fixed as the tip passes: the banks are displaced sand,
// not particles travelling with the light. Each pass shares the same centreline.
export const sandFurrow = defineShape({
  name: 'sand-furrow',
  about: 'A winding groove with ridged banks, a luminous seam and scattered grains.',
  params: { layer: 0, head: 1, tail: 0, width: 0.09, bend: 0.23, turns: 1.4, spread: 0.2, grain: 0.018, density: 0.6, sway: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float s = uv.x * 0.61 + 0.5;
    float phase = 6.2831853 * s * p_turns + (PLAY - 0.5) * 1.3;
    float angle = phase + 0.26 * sin(phase + 0.7) + p_sway * 0.38 * sin(5.0 * U - 3.0 * s);
    float y = uv.y - p_bend * sin(angle);
    float slope = 3.83 * p_turns * p_bend * cos(angle) * (1.0 + 0.26 * cos(phase + 0.7));
    float crossDist = y * inversesqrt(1.0 + min(1.45, slope * slope));
    float along = min(s - p_tail, p_head - s);
    float taper = smoothstep(0.0, 0.18, along) * 0.70 + 0.30;
    float w = p_width * taper;
    float cap = max(-along * 1.64, 0.0);
    float r = length(vec2(crossDist, cap));
    float end = smoothstep(0.0, 0.15, p_head - p_tail) * smoothstep(0.001, 0.02, p_width);
    float scale = max(0.001, end);
    float grain = max(p_grain, PIXEL * 0.62);
    vec2 grid = uv / (grain * 2.8) + PLAY * 13.0;
    vec2 cell = floor(grid);
    float grit = hash21(cell);
    vec2 offset = vec2(grit, hash21(cell + 7.3)) - 0.5;
    float bead = length(fract(grid) - 0.5 - offset * 0.55);
    if (p_layer < 0.5) {
      float ripple = sin(uv.x * 53.0 - y * 11.0 + 3.0 * sin(y * 14.0));
      float ragged = 0.76 + 0.22 * grit + 0.11 * ripple;
      float d = r - w * 1.48 * ragged * scale;
      float bank = smoothstep(0.35, 0.86, r / w);
      float crest = smoothstep(0.36, 0.92, grit + 0.22 * ripple + 0.13 * sign(y));
      vec3 tint = mix(c0, mix(c1, c2, crest), bank);
      return vec4(tint, fillw(d, 0.09) * end);
    }
    if (p_layer < 1.5) {
      float hot = 1.0 - smoothstep(0.0, 0.13, abs(p_head - s));
      float line = w * (0.34 + 0.08 * grit + 0.48 * hot) * scale;
      float d = r - line;
      float haze = halo(max(d, 0.0), w * 1.85 * scale);
      float inner = fillw(d, 0.06);
      vec3 tint = mix(c0, c1, inner);
      tint = mix(tint, c2, fillw(r - line * (0.32 + 0.34 * hot), 0.04));
      return vec4(tint, max(inner, EDGE > 0.2 ? 0.29 * haze : 0.0) * end);
    }
    float range = w + p_spread * taper * (0.55 + 0.55 * grit);
    float scatter = 1.0 - smoothstep(w * 1.15, range + w, length(vec2(mix(crossDist, y, 0.65), cap)));
    float size = (0.22 + 0.23 * grit) * scale * sqrt(scatter);
    float dotDist = (bead - size) * grain * 2.8;
    float show = step(hash21(cell - 1.7), p_density) * smoothstep(w * 0.44, w, r);
    vec3 sand = mix(c0, c1, step(0.48, grit));
    sand = mix(sand, c2, smoothstep(0.78, 1.0, grit));
    return vec4(sand, fillw(dotDist, grain) * show * step(0.015, size) * end);
  }`,
});
