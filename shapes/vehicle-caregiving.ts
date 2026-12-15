// Shapes for a hallway seen from above: its walls with doorways, and the warm wedges of light the doorways open
// across the floor as someone walks past. Everything is measured in units (the quad's half-size is `SIZE`), with the
// hall running along x from -len to +len and its walls at y = +-wall.
import { defineShape } from '../core/define.ts';

/** Where the doors are. One row of doors per wall, the second row staggered half a step; never more than 8 per wall. */
const HALL = `
float spaceOf() { return max(p_spacing, 2.0 * p_len / 8.0); }
float countOf() { return max(1.0, min(8.0, floor(2.0 * p_len / spaceOf() + 0.001))); }
float doorX(float i, float side) {
  float sp = spaceOf();
  float m = (2.0 * p_len - countOf() * sp) * 0.5;
  return -p_len + m + sp * (i + 0.25 + 0.5 * side);
}
float nearDoor(float x, float side) {
  float n = countOf();
  float best = 1000.0;
  for (int i = 0; i < 8; i++) {
    float on = step(float(i) + 0.5, n);
    best = min(best, mix(1000.0, abs(x - doorX(float(i), side)), on));
  }
  return best;
}`;

/** The hall's two walls with a gap at every doorway, its far end wall, and a faint floor between them. */
export const corridorWalls = defineShape({
  name: 'vehicle-caregiving-corridor-walls',
  about: 'A hallway from above: two walls with doorway gaps, an end wall and a faint floor. c0 the walls, c1 the floor. Sizes are in units.',
  params: { len: 3, wall: 1.1, spacing: 1.5, door: 0.34, sides: 2, thick: 0.07, floor: 1 },
  glsl: `${HALL}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float soft = smoothstep(0.1, 0.3, EDGE);
  float th = max(p_thick, PIXEL * SIZE.y * 1.1) * 0.5;
  float ay = abs(q.y);
  float line = max(abs(ay - p_wall) - th, abs(q.x) - p_len - th);
  float side = q.y > 0.0 ? 0.0 : 1.0;
  float hasDoors = side < 0.5 ? 1.0 : step(1.5, p_sides);
  float gap = hasDoors > 0.5 ? p_door - nearDoor(q.x, side) : -1000.0;
  float cap = max(abs(q.x - p_len) - th, ay - p_wall - th);
  float d = min(max(line, gap), cap) / SIZE.y;
  float inside = max(ay - p_wall, abs(q.x) - p_len) / SIZE.y;
  float floorA = soft * p_floor * 0.1 * fillw(inside, 0.2);
  float wallA = fillw(d, 0.04);
  vec3 col = mix(c1, inked(c0, d), step(floorA, wallA));
  return vec4(col, max(wallA, floorA));
}`,
});

/**
 * The warm wedges. Each doorway opens a wedge of light across the floor while the carer, at x = carer, is within
 * `ahead` of it, and closes it again over `linger` units once she has gone by. Soft themes fade the wedge; flat
 * themes shrink it, so nothing ghosts. c0 is the light, c1 its hot core near the door.
 */
export const corridorWedges = defineShape({
  name: 'corridor-wedges',
  about: 'Wedges of doorway light across a hallway floor that open as the carer comes up and fade behind. Sizes are in units.',
  params: { len: 3, wall: 1.1, spacing: 1.5, door: 0.34, sides: 2, reach: 1.8, spread: 0.35, lean: 0.25, carer: 0, linger: 2, ahead: 1, warm: 1 },
  glsl: `${HALL}
vec4 wedge(vec2 q, float dx, float flip, float soft) {
  float open = smoothstep(dx - p_ahead, dx, p_carer);
  float gone = smoothstep(0.0, p_linger, p_carer - dx);
  float s = open * (1.0 - gone);
  float t = flip > 0.0 ? p_wall - q.y : q.y + p_wall;
  float reach = min(p_reach, 2.0 * p_wall);
  float R = reach * mix(s, 0.45 + 0.55 * s, soft);
  float hw = p_door + max(t, 0.0) * p_spread;
  float lat = q.x - dx - p_lean * t;
  float d = max(max(abs(lat) - hw, t - R), -t) / SIZE.y;
  float along = clamp(t / max(R, 0.001), 0.0, 1.0);
  float lit = mix(1.0, s * (0.06 + 0.94 * pow(1.0 - along, 1.3)), soft);
  float on = step(mix(0.12, 0.03, soft), s);
  float hot = clamp((1.0 - along) * (1.0 - along) * p_warm * 0.7, 0.0, 1.0);
  return vec4(inked(mix(mix(c0, c2, 0.95 * along), c1, hot), d), fillw(d, 0.1) * lit * on);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float soft = smoothstep(0.1, 0.3, EDGE);
  float n = countOf();
  vec4 acc = vec4(c0, 0.0);
  for (int i = 0; i < 8; i++) {
    float on = step(float(i) + 0.5, n);
    vec4 a = wedge(q, doorX(float(i), 0.0), 1.0, soft);
    a.a *= on;
    if (a.a > acc.a) acc = a;
    vec4 b = wedge(q, doorX(float(i), 1.0), -1.0, soft);
    b.a *= on * step(1.5, p_sides);
    if (b.a > acc.a) acc = b;
  }
  return acc;
}`,
});
