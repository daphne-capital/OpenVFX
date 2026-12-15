// Puddle splash shape: a brief scalloped liquid crown snapping upward from the floor around a stepping foot.
import { defineShape } from '../core/define.ts';

/** A ripple can be only a few art pixels across at the scale of a foot. */
export const puddleRipple = defineShape({
  name: 'puddle-ripple',
  about: 'A fine spreading ripple with a bright inner edge, thinning into curved fragments as it settles.',
  params: { radius: 0.7, width: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float pixel = max(PIXEL, 0.76 * length(fwidth(uv)));
  float w = max(0.5 * p_width, 0.8 * pixel);
  float d = r - p_radius;
  float edge = abs(d) - w;
  float phase = atan(uv.y, uv.x) * 3.0 + p_radius * 12.0;
  float part = 0.5 + 0.35 * sin(phase) + 0.15 * sin(phase * 3.0);
  float end = step(0.002 + 0.034 * part, p_width);
  vec3 col = mix(c1, c0, smoothstep(-w, 0.2 * w, d));
  return vec4(inked(col, edge * max(1.0, 0.16 / max(w, 0.001))), stroke(d, w) * end);
}`,
});

export const splashCrown = defineShape({
  name: 'puddle-splash-crown',
  about:
    'A curved upward-flaring water splash crown with scalloped prongs: c0 main water colour, c1 bright foam crest, ' +
    'c2 deeper underside. Animate inner outward and thick up then down to 0 so it leaves cleanly without fading.',
  params: {
    /** Inner arc radius from the base pivot, in uv units. */
    inner: 0.25,
    /** Radial thickness of the liquid crown wall, in uv units. 0 draws nothing. */
    thick: 0.32,
    /** Half-angle of the fan in radians (1.15 is a wide shallow puddle splash). */
    span: 1.15,
    /** Number of liquid prongs along the crest. */
    peaks: 5,
    /** Per-play random phase offset for the prongs, 0..1. */
    phase: 0,
    /** 1 for flat themes (fx.look.solid > 0): crisp opaque inked splash, no translucent halo. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float S = clamp(p_solid, 0.0, 1.0);
  if (p_thick <= max(0.008, S * 0.75 * px)) return vec4(0.0);

  // Pivot sits near the bottom of the quad so the splash crown opens cleanly above the puddle floor.
  vec2 q = uv - vec2(0.0, -0.76);
  float r = length(q);
  float ang = atan(q.x, q.y); // 0 straight up (+y), +/- span at the sides
  float normA = clamp(ang / max(p_span, 0.1), -1.0, 1.0);
  float env = cos(normA * 1.5707963);

  // Scalloped liquid rim with a cohesive cup base and pointed splash prongs along the crest.
  float k = max(3.0, floor(p_peaks + 0.5));
  float prong = 0.5 + 0.5 * cos(normA * k * 3.14159265 + p_phase * 6.2831853);
  float crest = (0.48 + 0.52 * pow(prong, 1.35)) * pow(max(env, 0.0), 0.65);
  float rOut = p_inner + p_thick * crest;

  // Radial band distance: vanishes smoothly at the fan edges and as p_thick -> 0.
  float dFan = max(p_inner - r, r - rOut);
  float dAng = (abs(ang) - p_span) * max(r, p_inner);
  float d = max(dFan, dAng);

  float edgeFade = (1.0 - smoothstep(0.86, 1.0, abs(uv.x))) * (1.0 - smoothstep(0.86, 1.0, abs(uv.y)));
  float bodyA = fill(d) * step(0.004, crest);
  float haloA = (1.0 - S) * EDGE * 0.55 * halo(max(d, 0.0), p_thick * 0.6 + 0.05) * edgeFade;

  // Shade from deeper c2 near the puddle base through c0 body to bright c1 foam along the outer prongs.
  float h = clamp((r - p_inner) / max(rOut - p_inner, 0.02), 0.0, 1.0);
  vec3 fillCol = mix(mix(c2, c0, smoothstep(0.0, 0.45, h)), c1, smoothstep(0.55, 0.98, h) * 0.7);
  vec3 bodyCol = inked(fillCol, d * max(1.0, 0.14 / max(p_thick * max(crest, 0.18), 0.03)));

  float cover = max(bodyA * mix(0.92, 1.0, S), haloA);
  vec3 rgb = mix(c0, bodyCol, clamp(bodyA / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
