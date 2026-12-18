import { defineShape } from '../core/index.ts';

// A ray through a side opening hits either the far jamb or the parallel wall
// of the cross passage. All distances are measured along the camera axis.
export const mazePassage = defineShape({
  name: 'maze-passage',
  about: 'Perspective brick corridors with staggered side passages and chasing light strips.',
  params: { layer: 0, travel: 0, eye: 0, lens: 0.78, height: 0.68, rows: 6, gap: 1.4, lamp: 0.08 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 edge = abs(uv) - vec2(0.95, 0.73);
    float frame = max(max(edge.x, edge.y), edge.x + edge.y + 0.065);
    vec2 ray = uv / p_lens;
    float side = ray.x < 0.0 ? -1.0 : 1.0;
    float dx = max(abs(ray.x), 0.001);
    float nearX = 0.78 - side * p_eye;
    float depth = nearX / dx;
    float offset = p_travel + step(0.0, ray.x) * 2.0;
    float along = mod(depth + offset, 4.0);
    float face = 0.0;
    float across = depth + offset;
    if (along < p_gap) {
      float rear = depth + p_gap - along;
      float outer = (nearX + 1.75) / dx;
      depth = min(rear, outer);
      face = step(rear, outer);
      across = mix(depth + offset, depth * dx - nearX, face);
    }
    float plane = p_height / max(abs(ray.y), 0.001);
    float wall = step(depth, plane);
    float z = min(plane, depth);
    float light = 1.0 / (0.93 + 0.07 * z + 0.035 * z * z);
    float mask = fillw(frame, 0.055);
    float h = ray.y * depth / p_height;
    float lane = mod(z + p_travel, 4.0);
    float chase = 0.5 + 0.5 * cos(1.5707963 * lane);
    if (p_layer < 0.5) {
      vec2 tile = vec2(ray.x * plane + p_eye, plane + p_travel) * 2.0;
      vec2 seam = abs(fract(tile + vec2(0.5, 0.0)) - 0.5);
      float grout = smoothstep(0.44, 0.49, max(seam.x, seam.y));
      float check = mod(floor(tile.x + 0.5) + floor(tile.y), 2.0);
      vec3 stone = mix(c1, c2, check);
      float bounce = pow(max(0.0, 1.0 - abs(abs(tile.x) - 1.38)), 3.0);
      vec3 paving = mix(stone * (0.86 - grout * 0.52), c0, bounce * chase * 0.35);
      if (uv.y > 0.0) paving = c1 * (0.74 + check * 0.12 - grout * 0.38);
      return vec4(inked(paving * light, frame), mask * (1.0 - wall));
    }
    if (p_layer < 1.5) {
      float row = (h + 1.0) * 0.5 * p_rows;
      float count = floor(p_rows * 1.5 + 0.5);
      vec2 block = vec2(across * count * 0.25 + 0.5 * mod(floor(row), 2.0), row);
      vec2 f = fract(block);
      vec2 joint = min(f, 1.0 - f) * vec2(2.0, 1.0);
      float inset = min(joint.x, joint.y);
      float mortar = min(0.085, PIXEL * p_rows * 0.48);
      float brick = smoothstep(0.03 + mortar, 0.07 + mortar, inset);
      float bevel = (1.0 - smoothstep(0.065 + mortar, 0.14 + mortar, inset)) * step(0.5, f.y);
      float tint = hash21(mod(floor(block), vec2(count, 16.0)));
      vec3 stone = mix(c0, c1, 0.08 + tint * 0.26);
      stone = mix(stone, c2, 0.86 * face + 0.14 * bevel);
      float shade = (0.96 + 0.04 * side) * (1.0 - 0.22 * h * h);
      vec3 bricks = mix(c1 * 0.41, stone, brick) * shade;
      return vec4(inked(bricks * light, frame), mask * wall);
    }
    float rail = abs(abs(h) - 0.79) - p_lamp;
    float dash = abs(fract(across * 2.0) - 0.5) - 0.42;
    float stripe = max(rail, dash);
    // A pair of outward arrows on the return wall points into each turn.
    float arrowX = abs(across - 0.35 + 0.22 * abs(h)) - 0.105;
    float arrow = max(abs(arrowX) - p_lamp * 0.62, abs(h) - 0.34);
    stripe = min(stripe, mix(1.0, arrow, face));
    vec3 neon = mix(c0, c1, step(0.0, h));
    neon = mix(neon, c2, chase * (1.0 - smoothstep(0.0, p_lamp, abs(abs(h) - 0.79))));
    neon = mix(neon, c2, 1.0 - step(0.4, abs(h)));
    return vec4(neon * min(1.0, light * 1.55), mask * wall * fillw(stripe, 0.035));
  }`,
});
