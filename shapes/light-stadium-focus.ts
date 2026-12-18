import { defineShape } from '../core/define.ts';

export const stadiumOrb = defineShape({
  name: 'stadium-orb',
  about: 'A circle of confusion with a luminous lip, resolving into a faceted reflector and central emitter.',
  params: { focus: 0, flat: 0, columns: 5, span: 3, radius: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 point = uv * vec2(p_span, p_radius * 1.15);
    float halfRow = (p_columns - 1.0) * 0.5;
    float index = clamp(floor(point.x + halfRow + 0.5), 0.0, p_columns - 1.0);
    float variance = 1.0 + 0.1 * sin(3.8 * index + p_phase) * (1.0 - p_focus);
    vec2 local = vec2(point.x + halfRow - index, point.y) / max(0.001, p_radius * variance);
    float r = length(local);
    float f = p_focus;
    float d = r - 0.67;
    float lip = stroke(r - 0.59, 0.072) * (1.0 - smoothstep(0.08, 0.25, PIXEL));
    float skirt = halo(max(0.0, d + 0.19), 0.5);
    float glass = mix(0.29 * skirt + 0.36 * fill(d) + 0.17 * lip, fill(d), f);
    vec3 blur = mix(c0, c1, 0.28 + 0.42 * smoothstep(0.28, 0.68, r));
    vec2 q = abs(local);
    float facet = min(min(q.x, q.y), abs(q.x - q.y) * 0.707);
    float spokes = stroke(facet, 0.044) * smoothstep(0.24, 0.47, r);
    vec3 bowl = mix(c0, c1, 0.18 + 0.67 * smoothstep(0.33, 0.60, r));
    bowl = mix(bowl, c0, max(lip, spokes * 0.68));
    bowl = mix(bowl, c2, fillw(r - 0.34, 0.34));
    if (PIXEL > 0.18) bowl = mix(mix(c0, c1, 0.35), c2, fillw(r - 0.37, 0.37));
    vec3 rgb = mix(blur, bowl, f);
    if (p_flat > 0.5) {
      glass = fill(d);
      rgb = inked(mix(mix(c0, c1, 0.36 + 0.55 * lip), bowl, f), d);
    }
    return vec4(rgb, glass);
  }`,
});

export const stadiumHousing = defineShape({
  name: 'stadium-housing',
  about: 'A floodlight tray with a rolled rim and recessed circular sockets, measured in lamp pitches.',
  params: { columns: 5, rows: 3, reveal: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 grid = vec2(p_columns, p_rows);
    vec2 p = uv * (grid * 0.5 + 0.17);
    vec2 q = abs(p) - grid * 0.5 + 0.11;
    float d = (length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.19) * 2.0 / p_rows;
    vec2 cell = fract(p + grid * 0.5) - 0.5;
    float bezel = stroke((length(cell) - 0.41) * 2.0 / p_rows, 0.034);
    float rim = stroke(d + 0.056, 0.03);
    vec3 rgb = mix(c0 * 0.32, c1, 0.53 * bezel * (1.0 - smoothstep(0.05, 0.13, PIXEL)));
    rgb = mix(rgb, c2, rim * 0.78);
    float opening = (length(cell) - p_reveal * 0.86) * 2.0 / p_rows;
    float edge = max(d, opening);
    return vec4(inked(rgb, edge), fillw(edge, 0.23));
  }`,
});

export const stadiumGlint = defineShape({
  name: 'stadium-glint',
  about: 'Crossed diffraction rays with long tapered tips.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(uv);
    float d = min(a.x, a.y) - 0.11 * pow(max(0.0, 1.0 - max(a.x, a.y)), 2.4);
    float cap = max(a.x, a.y) - 0.92;
    return vec4(mix(c0, c1, smoothstep(0.12, 0.75, length(uv))), fillw(max(d, cap), 0.1));
  }`,
});
