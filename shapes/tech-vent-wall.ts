// A clay wall that breathes: a mottled panel that swells and sinks, scattered vents that open and close in a wave
// across it, and cool shafts of light that run down lanes with each breath. One shape draws the three, chosen by
// `mode`, so the effect can lay them as separate named parts that share exactly the same geometry.
import { defineShape } from '../core/define.ts';

export const ventWall = defineShape({
  name: 'vent-wall',
  about:
    'A breathing wall. mode 0 is the clay panel (c0 pale clay, c1 deep clay, c2 the tint it catches), mode 1 the vents '
    + '(c0 the pit, c1 the glow of the breath in it, c2 the lip) and mode 2 the shafts (c0 the cool light, c1 its hot head). '
    + 'phase is the breath angle in radians; cell is one vent cell in units.',
  params: {
    mode: 0, cell: 0.4, phase: 0, swell: 0.6, tone: 0.3, rough: 0.7, vent: 0.22, seal: 1, lag: 0.5,
    lanes: 5, dir: 1.5708, tail: 0.5, gain: 1,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float k = 1.0 / SIZE.y;
  float br = 0.5 - 0.5 * cos(p_phase);
  float sc = 1.0 + 0.14 * p_swell * br;
  vec2 pos = uv * SIZE / sc;
  vec2 e = abs(pos) - SIZE * 0.84 + vec2(0.16);
  float dPanel = (length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.16) * k * sc;
  if (p_mode < 0.5) {
    // Clay: strata and mottling, a deeper tone where it is darker. Flat styles get a few flat bands.
    float n = fbm(pos * 1.3 + vec2(PLAY * 9.0, 0.0));
    float band = vnoise(vec2(pos.y * 2.2 + n * 1.5, PLAY * 7.0));
    float t = clamp(p_tone * 0.85 + p_rough * (0.55 * (n - 0.5) + 0.45 * (band - 0.5)), 0.0, 1.0);
    if (EDGE < 0.2) t = floor(t * 3.0 + 0.5) / 3.0;
    vec3 col = mix(mix(c0, c2, 0.4 * (1.0 - p_tone)), c1, t);
    col = mix(col, c2, 0.18 * p_swell * br);
    return vec4(inked(col, dPanel), fillw(dPanel, 0.25));
  }
  if (p_mode < 1.5) {
    // Vents: one in every cell, off-centre a little, each opening a little later than its neighbour.
    vec2 g = pos / p_cell;
    vec2 cc = floor(g);
    vec2 f = g - cc;
    vec2 jit = vec2(hash21(cc + 3.1), hash21(cc + 17.7)) - 0.5;
    vec2 ctr = 0.5 + jit * 0.15;
    float opn = 0.5 - 0.5 * cos(p_phase - p_lag * (cc.x * 0.35 + cc.y * 0.2));
    float r = p_vent * (0.45 + 0.55 * opn) * p_seal * (0.8 + 0.4 * hash21(cc + 9.3));
    float rl = length(f - ctr);
    float scl = p_cell * k * sc;
    float dLip = max((rl - r * 1.25) * scl, dPanel + 0.03);
    float dPit = max((rl - r) * scl, dPanel + 0.03);
    float inner = clamp(1.0 - rl / max(r, 0.001), 0.0, 1.0);
    vec3 pit = mix(c0, c1, clamp(opn * inner * 1.4, 0.0, 1.0));
    vec3 col = mix(c2, pit, fillw(dPit, 0.1));
    return vec4(inked(col, dLip), fillw(dLip, 0.1));
  }
  // Shafts: lanes down the wall, and a bright head that runs along each with every breath, trailing away behind it.
  if (p_lanes < 0.5) return vec4(c0, 0.0);
  vec2 D = vec2(cos(p_dir), sin(p_dir));
  vec2 N = vec2(-D.y, D.x);
  float ext = abs(N.x) * SIZE.x + abs(N.y) * SIZE.y;
  float lng = (abs(D.x) * SIZE.x + abs(D.y) * SIZE.y) * 0.84;
  float sp = 2.0 * 0.84 * ext / p_lanes;
  float across = dot(pos, N);
  float lane = clamp(floor(across / sp + 0.5), -floor(p_lanes * 0.5), floor(p_lanes * 0.5));
  float off = hash21(vec2(lane, 5.0)) * p_lag;
  float tr = fract(p_phase / 6.2831853 - off);
  float s = dot(pos, D) / lng;
  float a = s - (-1.05 + (2.1 + p_tail) * tr);
  float tl = clamp(1.0 + a / p_tail, 0.0, 1.0) * step(a, 0.0);
  float wd = sp * 0.17 * pow(tl, 0.35) * p_gain;
  float d = max((abs(across - lane * sp) - wd) * k * sc, dPanel + 0.03);
  float cover = fillw(d, 0.1) * step(0.0001, wd);
  float soft = EDGE * 0.4 * tl * p_gain * halo(max(d, 0.0), 0.12);
  return vec4(mix(c0, c1, tl * tl), max(cover, soft));
}`,
});
