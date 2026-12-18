import { defineShape } from '../core/index.ts';

// One projection for both leaves, mirrored about the centre seam. The free
// edge rises above its hinge and then passes it, exposing the pit below.
export const cargoHatch = defineShape({
  name: 'cargo-hatch',
  about: 'A recessed floor hatch with striped sills and two hinged leaves.',
  params: { open: 0, depth: 0.36 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 1.76;
    float x = abs(q.x);
    float y = q.y;
    float dx = x / (1.0 - 0.23 * y);
    float dy = abs(y) / p_depth;
    float rim = max(max(dx - 1.08, abs(y) - p_depth - 0.09), dx + abs(y) - p_depth - 1.10);
    float pit = max(dx - 0.91, abs(y) - p_depth);
    float band = step(0.5, fract(dx * 4.5 + y * 3.5));
    vec3 rail = mix(c1 * 0.50, c2, band);
    rail = mix(rail, c0, step(0.91, dx));
    rail *= 0.72 + 0.28 * step(-p_depth - 0.054, y);
    vec3 well = c1 * (0.12 + 0.36 * pow(min(dy, 1.0), 3.0));
    well += c0 * 0.44 * fillw(abs(y - p_depth + 0.055) - 0.018, 0.025);
    vec3 col = mix(rail, well, fillw(pit, 0.11));
    float angle = p_open * 2.07;
    float span = -0.91 * cos(angle);
    float rise = 0.86 * sin(angle);
    float leafX = x / (1.0 - 0.23 * clamp(y, -p_depth, p_depth) * (1.0 - p_open));
    float t = (leafX - 0.91) / (abs(span) < 0.012 ? 0.012 : span);
    float z = y - rise * clamp(t, 0.0, 1.0);
    float edge = max(abs(leafX - 0.91 - span * 0.5) - abs(span) * 0.5 - 0.012, abs(z) - p_depth);
    float panel = max(abs(t - 0.5) - 0.388, abs(z / p_depth) - 0.79);
    vec3 leaf = mix(c0, c1, 0.15 + 0.6 * p_open);
    leaf = mix(leaf, leaf * 0.46, fillw(panel, 0.12));
    float rib = abs(fract(z / p_depth * 1.85 + 0.5) - 0.5);
    leaf = mix(leaf, c0, fillw(rib - 0.075, 0.05) * step(0.0, -panel));
    leaf = mix(leaf, c2, fillw(abs(t - 0.92) - 0.047, 0.045));
    leaf *= 1.0 - 0.65 * fillw(edge + 0.035, 0.04) * step(0.97, t);
    col = mix(col, inked(leaf, edge * 1.8), fillw(edge, 0.085));
    float hinge = max(abs(x - 0.91) - 0.085, abs(abs(y) - p_depth * 0.64) - 0.061);
    col = mix(col, c2, fillw(hinge, 0.07));
    float d = min(min(rim, edge), hinge);
    return vec4(inked(col, d * 1.55), fillw(d, 0.14));
  }`,
});

export const flyingCrate = defineShape({
  name: 'flying-crate',
  about: 'A spinning cargo box with a recessed slatted face, crossed planks and corner fasteners.',
  params: { x: 0, y: 0, turn: 0, radius: 0.26, frame: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 v = (uv * p_frame - vec2(p_x, p_y)) / max(0.001, p_radius);
    float cs = cos(p_turn);
    float sn = sin(p_turn);
    vec2 q = vec2(cs * v.x + sn * v.y, cs * v.y - sn * v.x);
    // Extrude the square up and to the right. The two bevel faces stay
    // connected to the lid even while the box rolls past a quarter turn.
    q += vec2(0.16, 0.13);
    vec2 a = abs(q);
    float face = max(a.x, a.y) - 0.81;
    float hull = max(max(-q.x, -q.y) - 0.81, max(q.x - 1.13, q.y - 1.07));
    hull = max(hull, max(q.x * 0.8125 - q.y, q.y - q.x * 0.8125) - 1.468125);
    float seam = abs(fract(q.x * 2.48 + 0.5) - 0.5);
    vec3 wood = mix(c1 * 0.42, c1 * 0.77, step(0.055, seam));
    float crossbar = abs(a.x - a.y) - 0.148;
    float plank = min(crossbar, -face - 0.185);
    wood = mix(wood, mix(c0, c2, 0.22), fillw(plank, 0.06));
    wood = mix(wood, c2, fillw(abs(face + 0.135) - 0.035, 0.03));
    float nail = length(a - 0.687) - 0.062;
    wood = mix(wood, c1 * 0.26, fillw(nail, 0.05));
    vec3 bevel = mix(c1 * 0.53, c2, step((q.x - 0.81) * 0.8125, q.y - 0.81));
    vec3 col = mix(bevel, inked(wood, face), fillw(face, 0.11));
    return vec4(inked(col, hull), fillw(hull, 0.12));
  }`,
});
