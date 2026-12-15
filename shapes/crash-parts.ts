// Tumbling mechanical wreckage shapes for vehicle.crash: `wheelTrim` draws a spoked hubcap / wheel rim, and
// `bentPanel` draws a crumpled, creased metal body panel. Both stay crisp in flat and pixel themes and use only
// the layer's c0/c1/c2 colour roles so every recolour reaches them.
import { defineShape } from '../core/define.ts';

export const wheelTrim = defineShape({
  name: 'wheel-trim',
  about:
    'A spoked wheel trim or hubcap: c0 outer rim and spokes, c1 dark recessed slots between spokes, and a bright c2 ' +
    'centre cap with metallic sheen.',
  params: {
    /** Outer radius as a share of the quad's half-size. */
    radius: 0.84,
    /** Number of spokes (rounded to a whole number). */
    spokes: 5,
    /** Centre hub radius as a share of the outer radius. */
    hub: 0.3,
  },
  glsl: `vec4 shape(vec2 uv) {
  float R = max(p_radius, 0.05);
  float r = length(uv);
  float dOuter = r - R;
  float cover = fill(dOuter);
  if (cover < 0.002) return vec4(0.0);

  float count = max(3.0, floor(p_spokes + 0.5));
  float ang = atan(uv.y, uv.x);
  float seg = 6.2831853 / count;
  float localA = abs(mod(ang + seg * 0.5, seg) - seg * 0.5);
  float dSpoke = r * sin(min(localA, 1.5707)) - R * 0.11;

  // Outer rim band + spokes + central hubcap form the raised metal face; between them sit dark recessed slots.
  float dRim = R * 0.7 - r;
  float dHub = r - R * p_hub;
  float dMetal = min(min(dRim, dHub), dSpoke);
  float metal = fillw(dMetal, 0.22);

  // Inner lip groove and bright central lug cap for mechanical readability.
  float groove = stroke(r - R * 0.84, max(R * 0.045, 0.55 * PIXEL));
  float cap = fillw(r - R * (p_hub * 0.62), 0.18);
  float sheen = smoothstep(-0.3, 0.85, (uv.x * 0.72 + uv.y * 0.69) / R);

  vec3 slotCol = c1 * 0.42;
  vec3 rimCol = mix(c0 * 0.84, c0 * 1.08, sheen);
  rimCol = mix(rimCol, c2, groove * 0.75);
  vec3 col = mix(slotCol, rimCol, metal);
  col = mix(col, c2, cap * 0.92);

  return vec4(inked(col, dOuter), cover);
}`,
});

export const bentPanel = defineShape({
  name: 'bent-panel',
  about:
    'A crumpled, folded metal body panel: c0 main face, c1 bent shadow half across a diagonal crease, and a crisp c2 ' +
    'fold ridge highlight.',
  params: {
    /** How deeply the panel is folded and kinked along its diagonal crease (0..1). */
    bend: 0.4,
    /** Per-play shape seed in 0..1. */
    seed: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float sd = fract(p_seed) * 11.0;
  // Diagonal fold axis across the fender / door panel.
  float crease = uv.x * 0.78 + uv.y * 0.62 - 0.06;
  float along = -uv.x * 0.62 + uv.y * 0.78;
  // Bend the coordinates slightly across the crease so the silhouette itself kinks.
  vec2 q = uv;
  q.y += abs(crease) * p_bend * 0.32 - 0.08 * p_bend;
  q.x += 0.06 * sin(along * 4.5 + sd);

  // Irregular crumpled panel polygon: tapered hood/fender silhouette with a slight dent along the top edge.
  float dTop = q.y - (0.48 - 0.12 * q.x - 0.09 * p_bend * smoothstep(0.0, 0.35, 0.35 - abs(q.x - 0.1)));
  float dBot = -q.y - (0.44 + 0.08 * q.x);
  float dRight = q.x - (0.76 - 0.14 * q.y);
  float dLeft = -q.x - (0.72 + 0.1 * q.y);
  float d = max(max(dTop, dBot), max(dRight, dLeft)) - 0.04;
  float cover = fill(d);
  if (cover < 0.002) return vec4(0.0);

  // Two distinct angled facets meeting at the sharp crease ridge.
  float side = smoothstep(-0.04, 0.04, crease);
  float ridge = stroke(crease, max(0.048, 0.65 * PIXEL));
  float rimGlint = stroke(d + 0.055, max(0.032, 0.5 * PIXEL)) * smoothstep(-0.2, 0.6, along);

  vec3 litFace = mix(c0 * 0.9, c0 * 1.12, smoothstep(-0.6, 0.6, along));
  vec3 bentFace = mix(c1 * 0.58, c1 * 0.82, smoothstep(-0.7, 0.5, along));
  vec3 col = mix(bentFace, litFace, side);
  col = mix(col, c2, clamp(ridge * 0.92 + rimGlint * 0.55, 0.0, 1.0));

  return vec4(inked(col, d), cover);
}`,
});
