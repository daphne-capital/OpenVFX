import { defineShape } from '../core/define.ts';

// A panel in an oblique view. Material coordinates follow the hinges, so the
// saw cuts and exposed aggregate stay on the same spot as the floor turns.
export const foldingPanel = defineShape({
  name: 'folding-concrete-panel',
  about: 'Cast slab with a chipped lip, a cross joint and a split through the wearing surface.',
  params: { run: 1, rise: 0, depth: 0.63, thickness: 0.17, grain: 0.5, fracture: 0.5, mineral: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.12;
  vec2 along = vec2(p_run, p_rise);
  vec2 back = vec2(0.31, 1.0) * p_depth;
  float det = along.x * back.y - along.y * back.x;
  vec2 st = vec2(q.x * back.y - q.y * back.x, q.y * along.x - q.x * along.y) / det + 0.5;
  vec2 edge = (abs(st - 0.5) - 0.493) * det / vec2(length(back), length(along));
  float top = max(edge.x, edge.y);
  vec2 front = q + (along + back) * 0.5;
  float x = front.x / along.x;
  float y = x * along.y - front.y;
  float side = max((abs(x - 0.5) - 0.493) * along.x, (abs(y - p_thickness * 0.5) - p_thickness * 0.5) * along.x);
  float z = front.x / back.x;
  float under = z * back.y - front.y;
  float endFace = max((abs(z - 0.5) - 0.494) * back.x, (abs(under - p_thickness * 0.5) - p_thickness * 0.5) * 0.30);
  float d = min(top, min(side, endFace));
  vec2 grainPos = (top <= 0.0 ? st * vec2(1.0, 1.42) : vec2(x, -y)) + p_grain;
  float grit = hash21(floor(grainPos * 34.0));
  float chip = hash21(floor(grainPos * 15.0));
  float shade = 0.77 + 0.22 * max(0.0, along.y) - 0.31 * max(0.0, -along.y);
  vec3 stone = mix(c0, c2, 0.24 + 0.17 * chip) * shade;
  float joint = abs(st.y - 0.54) * p_depth;
  float crackX = p_fracture + 0.12 * st.y + 0.16 * (vnoise(vec2(st.y * 9.0, 8.0 * p_grain)) - 0.5);
  float crack = abs(st.x - crackX) * (1.0 + 1.8 * st.y);
  float cut = min(joint, max(crack, st.y - 0.68));
  stone = mix(stone, c1 * 0.36, 1.0 - smoothstep(0.003, 0.016, cut));
  stone = mix(stone, c2, 0.65 * (1.0 - smoothstep(0.005, 0.023, abs(top + 0.013))));
  vec3 wall = mix(c1, c0, 0.14 + 0.21 * chip) * (side < endFace ? 0.61 : 0.34);
  wall *= 0.72 + 0.28 * smoothstep(0.0, 0.05, p_thickness - y);
  vec3 rock = mix(wall, stone, 1.0 - smoothstep(-0.005, 0.005, top));
  float grey = (rock.r + rock.g + rock.b) / 3.0;
  rock = mix(rock, vec3(grey), p_mineral);
  rock *= 0.94 + 0.10 * grit - 0.26 * step(0.91, grit);
  return vec4(inked(rock, d * 2.8), fillw(d, 0.13));
}`,
});
