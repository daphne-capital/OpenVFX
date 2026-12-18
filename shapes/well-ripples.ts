import { defineShape } from '../core/index.ts';

// Project the top course onto the front wall so the joints meet at the lip.
export const wellCoping = defineShape({
  name: 'well-coping',
  about: 'Bevelled stone blocks around a recessed circular opening.',
  params: { pitch: 0.63, stones: 12, rim: 0.17, wall: 0.19, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y - 0.045) / p_pitch);
  float r = length(q);
  float outer = 0.92;
  float inner = outer - p_rim;
  float front = -sqrt(max(0.0, outer * outer - q.x * q.x));
  float below = max(0.0, front - q.y);
  float angle = atan(min(q.y + below, 1.0), q.x + 0.00001);
  float course = below * p_pitch / p_wall;
  float block = (angle / 6.2831853 + 0.5) * p_stones + p_turn + 0.5 * step(0.48, course);
  float joint = min(abs(course - 0.48) * p_wall, (0.5 - abs(fract(block) - 0.5)) * 5.5 / p_stones);
  float tone = hash21(vec2(mod(floor(block), p_stones), 2.0));
  float face = length(vec2(q.x, min(q.y + p_wall / p_pitch, 0.0))) - outer;
  float edge = max(inner - r, min(r - outer, max(face, q.y)));
  float bevel = min(min(joint, r - inner), outer - r);
  vec3 top = mix(c0, c1, 0.18 + tone * 0.29);
  top = mix(top, c2, 0.55 * (1.0 - smoothstep(0.008, 0.033, bevel)));
  vec3 side = mix(c1, c0, 0.22 + 0.27 * tone) * (0.57 - 0.15 * q.x);
  vec3 col = mix(top, side, smoothstep(0.0, 0.017, below));
  float mortar = 1.0 - smoothstep(0.006, 0.014, joint);
  col = mix(col, c1 * 0.34, mortar);
  return vec4(inked(col, edge * 2.6), fillw(edge, 0.12));
}`,
});

export const wellMirror = defineShape({
  name: 'well-mirror',
  about: 'A strip of reflected sky straightens as the last waves pass.',
  params: { pitch: 0.63, radius: 0.75, drift: 0.3, motion: 1, reach: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y - 0.045) / p_pitch) / p_radius;
  float r = length(q);
  float shade = length(q + vec2(0.04, 0.23));
  float warp = sin(27.0 * (r - p_reach)) * p_motion * 0.085;
  float x = q.x - 0.32 * q.y + p_drift + warp;
  float shine = 1.0 - smoothstep(0.08, 0.18, abs(x));
  shine += 0.55 * (1.0 - smoothstep(0.012, 0.05, abs(x + 0.26)));
  vec3 pool = mix(c0, c1, 0.27 * (1.0 - r) + 0.12 * (1.0 - q.y));
  pool = mix(pool, c2, shine * 0.34);
  pool *= 0.5 + 0.5 * (1.0 - smoothstep(0.87, 0.94, shade));
  return vec4(inked(pool, r - 1.0), fillw(r - 1.0, 0.08));
}`,
});

export const wellSwell = defineShape({
  name: 'well-swell',
  about: 'A thinning crest, broken on the shaded side, with a trailing trough.',
  params: { pitch: 0.63, radius: 0.75, reach: 0.5, breadth: 0.065, phase: 0, strength: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y - 0.045) / p_pitch) / p_radius;
  float r = length(q);
  vec2 n = q / max(r, 0.001);
  float shine = 0.5 + 0.5 * dot(n, vec2(-0.6, -0.8));
  float a = atan(q.y, q.x + 0.00001) + p_phase;
  float flick = 0.57 + 0.24 * sin(3.0 * a + p_reach * 2.0) + 0.19 * cos(5.0 * a);
  float d = r - p_reach + 0.012 * sin(4.0 * a + p_reach) * p_strength;
  float w = p_breadth * (0.5 + flick) * p_strength;
  float crest = fillw(abs(d) - w * 0.48, 0.046);
  float trough = fillw(abs(d + w * 0.76) - w * 0.31, 0.03);
  float arc = smoothstep(0.03, 0.17, flick + p_strength * 0.62 - 0.38) * smoothstep(0.0, 0.13, p_strength);
  if (PIXEL > 0.0) {
    arc = step(1.02 - p_strength * 1.24, flick);
    crest = fillw(abs(d) - min(0.043, max(w * 0.39, PIXEL * 0.65)), 0.035);
    trough *= smoothstep(0.3, 0.6, p_strength);
  }
  vec3 bright = mix(c0, c1, shine * shine);
  return vec4(mix(c2 * 0.56, bright, crest), max(crest, trough) * arc * (1.0 - smoothstep(0.94, 1.0, r)));
}`,
});
