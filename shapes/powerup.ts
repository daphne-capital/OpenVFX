// Vertical charging light column for pickup.powerup: a sleek, luminous shaft of rising light with crisp vertical
// energy ribs that flares up the character's body as the contracting ring lands, then pinches cleanly shut in width
// so flat themes leave zero ghosting or checkerboard.
import { defineShape } from '../core/define.ts';

// As the ring accelerates toward the player it can cross an entire art cell
// between poses. Keep the moving stroke until its radius collapses.
export const chargeHalo = defineShape({
  name: 'powerup-halo',
  about: 'Contracting charge with a bright inner lip and a solid outer edge.',
  params: { radius: 0.8, width: 0.08 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float radius = p_radius;
  float dist = length(uv) - radius;
  float w = min(0.97 - radius, max(0.5 * p_width, 0.74 * px));
  float edge = abs(dist) - w;
  float live = step(0.001, p_width) * step(0.34 * px, radius);
  vec3 color = mix(c1, c0, smoothstep(-0.6 * w, 0.4 * w, dist));
  return vec4(inked(color, edge * max(1.0, 0.11 / max(w, 0.001))), fill(edge) * live);
}`,
});

export const powerColumn = defineShape({
  name: 'power-column',
  about:
    'A sleek vertical column of charging light: c0 luminous outer shaft and glow, c1 hot inner core beam and rising ' +
    'ribs, c2 accent sheen. Animate rise to sweep up the body and pinch width to 0 to finish cleanly in every theme.',
  params: {
    /** Half-width of the light column in quad half-size units (animate to 0 to pinch shut). */
    width: 0.2,
    /** Half-height of the full column in quad half-size units. */
    height: 0.8,
    /** Vertical rise progress 0..1: sweeps the top of the light column upward from the base. */
    rise: 1,
    /** Vertical lift of the base 0..1: lifts the bottom upward as the column finishes. */
    lift: 0,
    /** 1 draws opaque flat-theme geometry with sharp faceted ends (pass 1 when fx.look.solid > 0). */
    solid: 0,
    /** Outer glow strength in soft themes. */
    bloom: 1,
  },
  glsl: `
vec4 powerOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}

// Signed distance to a slender, tapered vertical light spire spanning y in [y0, y1] with half-width w.
// Smooth Euclidean distance with gracefully pointed top & bottom tips so it reads as a light flare, never a box.
float powerBeamSd(vec2 uv, float w, float y0, float y1) {
  float mid = 0.5 * (y0 + y1);
  float hh = max(0.5 * (y1 - y0), 1e-4);
  float py = uv.y - mid;
  float ax = abs(uv.x);
  float ny = clamp(py / hh, -1.0, 1.0);
  // Sleek vertical beam: grounded near the body, flaring smoothly up into a luminous spire at the top.
  float topTaper = 1.0 - 0.88 * smoothstep(0.35, 1.0, ny);
  float botTaper = 1.0 - 0.32 * smoothstep(0.65, 1.0, -ny);
  float localW = w * max(0.06, topTaper * botTaper);
  float dx = ax - localW;
  float dy = abs(py) - hh;
  return length(max(vec2(dx, dy), 0.0)) + min(max(dx, dy), 0.0);
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = max(p_width, 0.78 * px * S);
  float yBot = mix(-p_height, p_height * 0.55, clamp(p_lift, 0.0, 1.0));
  float yTop = mix(-p_height * 0.65, p_height, clamp(p_rise, 0.0, 1.0));
  float span = yTop - yBot;
  float on = step(0.008, p_width) * step(max(0.02, 0.8 * px), span);

  float d = powerBeamSd(uv, max(w, 1e-4), yBot, max(yTop, yBot + 1e-4));
  float cw = max(w * 0.42, 0.6 * PIXEL);
  float dCore = powerBeamSd(uv, cw, yBot + span * 0.06, max(yTop - span * 0.05, yBot + span * 0.07));

  // Two slender flanking light ribs inside the shaft so it reads unmistakably as vertical rays of light.
  float ribX = abs(abs(uv.x) - w * 0.66);
  float tY = clamp((uv.y - yBot) / max(span, 0.01), 0.0, 1.0);
  float vEnv = sin(tY * 3.14159265);
  float rib = (1.0 - smoothstep(0.0, max(w * 0.22, 0.012), ribX)) * smoothstep(0.04, 0.22, tY) * (1.0 - smoothstep(0.72, 0.96, tY));

  float bodyA = fillw(d, max(w * 1.1, 0.014)) * on;
  float coreA = fillw(dCore, max(cw * 1.1, 0.01)) * on;

  // Soft themes fade gracefully toward top & bottom of the light shaft so there are zero boxy edges.
  float softEnds = mix(smoothstep(0.0, 0.24, tY) * (1.0 - smoothstep(0.72, 1.0, tY)), 1.0, S);
  float crest = 1.0 - smoothstep(0.0, 0.42, abs(tY - 0.64));

  // Tapered vertical halo on glowing themes (no boxy square blur).
  float edgeFade = 1.0 - smoothstep(0.82, 0.99, max(abs(uv.x), abs(uv.y)));
  float auraA = (1.0 - S) * EDGE * p_bloom * 0.58 * (0.35 + 0.65 * vEnv) * halo(max(d, 0.0), max(w * 1.35, 0.09)) * edgeFade * on;

  float bodyAlpha = bodyA * mix(softEnds * (0.58 + 0.34 * crest), 1.0, S);
  vec3 outerC = mix(c0, mix(c2, c1, 0.35), crest * 0.55 + rib * 0.45 * (1.0 - S));

  vec4 col = vec4(c0, clamp(auraA, 0.0, 1.0));
  col = powerOver(vec4(outerC, clamp(bodyAlpha, 0.0, 1.0)), col);
  col = powerOver(vec4(c1, clamp(coreA * mix(softEnds * 0.95, 1.0, S), 0.0, 1.0)), col);
  // Crisp accent rib highlights in soft themes.
  col = powerOver(vec4(c1, clamp((1.0 - S) * rib * bodyA * 0.5, 0.0, 1.0)), col);

  // Thin proportional ink outline in toon themes so a pinching beam keeps its vivid colour.
  float inkD = d * max(1.0, 0.12 / max(w * 2.0, 1e-4));
  return vec4(inked(col.rgb, inkD), col.a);
}
`,
});
