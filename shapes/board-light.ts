import { defineShape } from '../core/index.ts';

// The same board coordinates cut the light and locate the little reflections.
export const boardLight = defineShape({
  name: 'board-light',
  about: 'A light print on sawn boards, with split arcs and reflections in the grain.',
  params: { pass: 0, pitch: 0.26, gap: 0.013, radius: 0.64, width: 0.025, reach: 0.22, phase: 0, strength: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float row = floor(uv.y / p_pitch + 0.5);
    float y = uv.y - row * p_pitch;
    float grain = hash21(vec2(row + 9.0, PLAY * 17.0));
    float side = abs(y);
    float edge = 0.5 * p_pitch - side;
    float gap = max(0.55 * PIXEL, p_gap);
    float cut = edge - gap;
    float r = length(uv);
    float delta = r - p_radius;
    float w = max(p_width, 0.6 * PIXEL);
    float flatness = 1.0 - step(0.2, EDGE);
    if (p_pass < 0.5) {
      // Each plank has a different end and a knot that deflects its growth lines.
      float x = uv.x + 0.13 * (grain - 0.5);
      float len = 0.87 - 0.22 * abs(row * p_pitch) + 0.06 * grain;
      float knot = (grain - 0.5) * 1.16;
      float bend = exp(-90.0 * (x - knot) * (x - knot));
      float thread = y / p_pitch + 0.037 * sin(8.0 * x + 18.0 * grain) + 0.09 * bend;
      float fibre = abs(fract(2.0 * thread + grain) - 0.5);
      float exposed = max(abs(x) - len, abs(row * p_pitch) - 0.73);
      float bevel = abs(cut - 0.014) - max(0.012, PIXEL * 0.59) * p_strength;
      float scratch = max(fibre * p_pitch * 0.5 - 0.008 * p_strength, abs(x - knot) - 0.25 * p_strength);
      float line = PIXEL > 0.0 ? bevel : min(bevel, scratch);
      float limit = max(exposed, max(-cut, line));
      float arc = abs(delta) + 0.022 * sin(11.0 * x + grain * 32.0);
      float d = max(limit, max(arc - 0.38 * p_strength, 0.08 - p_strength));
      vec3 tint = mix(c0, c1, 0.22 * grain + 0.24 * step(0.0, y));
      return vec4(tint, fillw(d, 0.025) * mix(0.46, 1.0, flatness));
    }
    if (p_pass < 1.5) {
      float band = abs(delta + (grain - 0.5) * 0.016);
      float ridge = clamp(1.0 - band / w, 0.0, 1.0);
      float retreat = max(0.0, 1.0 - p_strength) * (0.5 * p_pitch + 0.03);
      float body = fillw(max(band - w, retreat - cut), w);
      float mist = halo(band, 3.8 * w) * fillw(-cut, w);
      float a = p_phase + PLAY * 6.283185;
      float across = dot(uv, vec2(cos(a), sin(a))) / max(r, 0.01);
      vec3 rim = mix(c0, c1, smoothstep(-0.7, 0.75, across));
      vec3 tint = mix(rim, c2, ridge * (0.25 + 0.36 * across * across));
      return vec4(tint, mix(0.68 * body + 0.3 * mist, body, flatness));
    }
    // Each exposed bevel catches a spindle of light parallel to the board.
    float seam = row * p_pitch + sign(y) * (0.5 * p_pitch - gap);
    float meet = sqrt(max(0.0, p_radius * p_radius - seam * seam));
    float dx = abs(abs(uv.x) - meet);
    float t = dx / (p_reach * (0.65 + 0.55 * grain));
    float thick = max(0.65 * PIXEL, w * (y > 0.0 ? 0.94 : 0.54));
    float mark = abs(cut - thick) + t * thick - thick;
    float d = max(mark, abs(seam) - p_radius + 0.01);
    return vec4(mix(c0, c1, smoothstep(0.05, 0.8, t)), fillw(d, thick));
  }`,
});
