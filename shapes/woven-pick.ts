import { defineShape } from '../core/index.ts';

// The horizontal pick and exposed warp share cloth coordinates. Each upright
// thread passes in front of one pick and behind the next.
export const wovenPick = defineShape({
  name: 'woven-pick',
  about: 'Alternating raised warp stitches, satin bands and the light on the weaving edge.',
  params: { rows: 6, threads: 11, height: 0.6, weight: 0.5, progress: 0, release: 0, pass: 0, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float pitch = 2.0 * p_height / p_rows;
  float span = 1.72 / p_threads;
  float x = uv.x;
  float y = uv.y + 0.017 * sin(6.0 * x + PLAY * 6.283);
  float v = (y + p_height) / pitch;
  float row = clamp(floor(v), 0.0, p_rows - 1.0);
  float side = 1.0 - 2.0 * mod(row, 2.0);
  float dy = (v - row - 0.5) * pitch;
  float beat = clamp((p_progress - row) * 0.67, 0.0, 1.0);
  float gone = clamp(p_release - row, 0.0, 1.0);
  float front = mix(-0.864, 0.864, beat * beat * (3.0 - 2.0 * beat));
  float end = mix(0.864, -0.864, gone * gone * (3.0 - 2.0 * gone));
  float reach = min(mix(front, 0.91, p_calm), mix(end, 0.89, p_calm));
  float grip = smoothstep(0.0, 0.19, beat) * (1.0 - smoothstep(0.81, 1.0, gone));
  float thick = mix(grip, beat * (1.0 - gone), p_calm);
  if (thick < 0.025) return vec4(c0, 0.0);
  float col = clamp(floor(x / span + 0.5 * p_threads), 0.0, p_threads - 1.0);
  float dx = x - (col + 0.5 - 0.5 * p_threads) * span;
  float over = mod(row + col, 2.0);
  float arch = cos(3.14159 * dx / span);
  float face = dy / pitch;
  float lead = side * x - reach;
  float rim = abs(x) - 0.864;
  float halfPick = pitch * (0.472 + 0.026 * arch) * thick;
  float edge = max(rim, lead);
  if (p_pass < 0.5) {
    float bevel = abs(dy) - halfPick;
    float d = max(max(edge, bevel), (edge + bevel) * 0.707 + 0.022);
    vec3 yarn = mix(c0, c1, mod(row, 2.0));
    float sheen = 1.0 - smoothstep(0.02, 0.26, abs(face - 0.16));
    float twist = 0.5 + 0.5 * cos(39.0 * face + 3.0 * arch);
    float shade = 0.78 + 0.19 * arch * (1.0 - over) - 0.32 * over * arch;
    vec3 satin = mix(yarn, c2, 0.34 * sheen + 0.1 * twist) * shade;
    return vec4(inked(satin, d * 3.0), fillw(d, pitch * 0.35));
  }
  if (p_pass < 1.5) {
    float rx = span * p_weight * 0.5;
    float ry = pitch * 0.55 * thick;
    vec2 gap = abs(vec2(dx, dy)) - vec2(rx, ry);
    float r = min(rx, ry) * 0.52;
    float d = min(max(gap.x, gap.y) + r, 0.0) + length(max(gap + r, vec2(0.0))) - r;
    d = max(d, lead);
    float glint = 1.0 - smoothstep(0.05, 0.65, abs(dx / rx + 0.28 + 0.55 * face * side));
    vec3 warp = mix(c0, c1, 0.08 + 0.42 * glint);
    warp = mix(warp, c2, 0.72 * smoothstep(0.20, 0.52, abs(face)));
    return vec4(inked(warp, d * 4.0), over * fillw(d, span * 0.3));
  }
  float light = smoothstep(0.07, 0.32, beat) * (1.0 - smoothstep(0.7, 0.98, beat));
  if (light <= 0.0) return vec4(c0, 0.0);
  vec2 q = abs(vec2(lead + 0.045, dy));
  float star = sqrt(q.x) + sqrt(q.y) - sqrt(0.72 * pitch * light);
  float shine = max(abs(dy - 0.19 * pitch) - 0.055 * pitch, abs(lead + 0.14) - 0.14 * light);
  float d = min(star * 0.32, shine);
  return vec4(mix(c0, c1, smoothstep(0.02, 0.15, q.x)), fillw(d, 0.035) * light);
}`,
});
