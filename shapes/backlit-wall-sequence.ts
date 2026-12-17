import { defineShape } from '../core/index.ts';

// Working in bays keeps the face, its cast light and its rim registered even when the count changes.
export const backlitWallSequence = defineShape({
  name: 'backlit-wall-sequence',
  about: 'A chamfered wall tile course with raised geometric plaques and a travelling backlight.',
  params: { layer: 0, count: 5, radius: 0.57, spread: 0.34, rim: 0.08, arch: 0.22, phase: 0, linger: 1.45, offset: 0, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float pitch = 1.86 / p_count;
    vec2 wall = uv / pitch;
    float mid = (p_count - 1.0) * 0.5;
    float index = clamp(floor(wall.x + mid + 0.5), 0.0, p_count - 1.0);
    float lane = index - mid;
    vec2 q = (wall - vec2(lane, 0.0)) * 2.0;
    float rise = p_arch * (1.0 - 2.0 * pow(abs(lane / mid), 2.0));
    q.y -= rise;
    float unitSize = pitch * 0.5;
    float delta = p_phase - index;
    float lit = smoothstep(-0.85 - p_calm, 0.0, delta) * (1.0 - smoothstep(0.15, p_linger + p_calm, delta));
    lit = mix(lit, 0.32 + 0.42 * lit, p_calm);
    if (p_layer < 0.5) {
      vec2 tile = abs(q) - vec2(0.975, 1.32);
      float border = max(max(tile.x, tile.y), (tile.x + tile.y + 0.19) * 0.7071);
      float rail = stroke((abs(q.y) - 1.14) * unitSize, 0.032 * unitSize);
      float stud = fillw((length(abs(q) - vec2(0.76, 0.94)) - 0.045) * unitSize, 0.05 * unitSize);
      vec3 stone = mix(c0, c1, 0.12 + 0.08 * q.y);
      stone *= 0.38 + 0.14 * smoothstep(-1.2, 1.1, q.y) + 0.18 * smoothstep(-0.09, -0.04, border);
      float inlay = smoothstep(0.91, 0.96, abs(q.y)) * (1.0 - smoothstep(1.11, 1.14, abs(q.y)));
      stone = mix(stone, c2, 0.72 * max(inlay, max(rail, stud)));
      stone = mix(stone, c1, 0.55 * lit * halo(length(q) * unitSize, unitSize * 1.24));
      float backing = max(abs(uv.x) - 0.948, (abs(q.y) - 1.09) * unitSize);
      float joint = fillw(border * unitSize, unitSize * 0.5);
      return vec4(mix(c0 * 0.16, inked(stone, border * unitSize * 3.0), joint), fillw(min(backing, border * unitSize), unitSize * 0.5));
    }
    float form = mod(index + p_offset, 5.0);
    vec2 a = abs(q);
    float d = length(q) - p_radius;
    if (form < 0.5) d = (a.x + a.y - p_radius * 1.23) * 0.7071;
    else if (form < 1.5) d = max(a.x * 0.866 + q.y * 0.5, -q.y) - p_radius * 0.63;
    else if (form < 2.5) d = max(a.x, a.x * 0.5 + a.y * 0.866) - p_radius;
    else if (form < 3.5) d = max(a.x, a.y) - p_radius * 0.89;
    float sd = d * unitSize;
    if (p_layer < 1.5) {
      float reach = p_spread * (0.7 + 0.85 * lit);
      float field = halo(max(sd - p_rim * unitSize, 0.0), reach * unitSize) * lit;
      field *= 1.0 - smoothstep(0.82, 1.0, a.x);
      if (EDGE < 0.2) {
        field = fillw((d - reach * 0.5) * unitSize, unitSize) * step(0.14, lit) * step(a.x, 0.96) * step(a.y, 1.26);
      } else {
        field *= 1.0 - smoothstep(1.02, 1.3, a.y);
      }
      vec3 radiance = mix(c1, c0, smoothstep(0.0, 0.8, lit));
      return vec4(mix(radiance, c2, 0.68 * smoothstep(0.0, reach, d)), field);
    }
    if (p_layer < 2.5) {
      float width = p_rim * (0.55 + lit);
      float beam = fillw((d - width) * unitSize, unitSize * 0.4);
      return vec4(mix(c1, mix(c0, c2, 0.72), lit), beam);
    }
    float bevel = smoothstep(-0.105, -0.075, d);
    float groove = stroke(sd + p_radius * 0.36 * unitSize, 0.034 * unitSize);
    vec3 face = c0 * (0.37 + 0.24 * step(0.0, q.y - q.x * 0.42));
    face = mix(face, mix(c1, c2, lit * 0.58), bevel * (0.46 + 0.34 * q.y));
    face = mix(face, c0, groove * (0.32 + 0.38 * lit));
    return vec4(inked(face, sd * 4.0), fillw(sd, unitSize * 0.48));
  }`,
});
