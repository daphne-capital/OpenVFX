// Four-point critical-hit star glint: a long razor-sharp horizontal ray crossed by a shorter vertical ray and a
// crisp diamond core. Uses exact Euclidean blade distances so tips stay needle-sharp in every theme without clipping.
import { defineShape } from '../core/define.ts';

export const critStar = defineShape({
  name: 'crit-star',
  about:
    'A sharp four-point star glint whose horizontal ray is longest: c0 outer gold blades and tapered halo, c1 hot ' +
    'inner cross spine and diamond hub, c2 deeper outer tip tint. Animate len and width to snap open, hold crisp, ' +
    'and pinch to a point.',
  params: {
    /** Half-length of the horizontal ray as a fraction of the quad half-size (leave margin for glow). */
    len: 0.86,
    /** Vertical ray length as a fraction of the horizontal ray (0.55 makes the horizontal ray clearly longest). */
    ratio: 0.55,
    /** Half-width of the horizontal blade at the hub, in quad half-size units. */
    width: 0.105,
    /** Size of the small 45-degree diamond hub at the intersection, as a share of len. */
    hub: 0.15,
    /** 1 draws opaque flat-theme geometry with crisp inner spine (pass 1 when fx.look.solid > 0). */
    solid: 0,
    /** Halo strength in soft themes (0..1.5). */
    bloom: 1,
  },
  glsl: `
// Exact signed distance to a sharp convex diamond blade with tips (+-len, 0) and hub (0, +-halfW).
float critBladeSd(vec2 p, float len, float halfW) {
  vec2 q = abs(p);
  vec2 a = vec2(0.0, halfW);
  vec2 b = vec2(len, 0.0);
  vec2 ba = b - a;
  vec2 qa = q - a;
  float t = clamp(dot(qa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  float dist = length(qa - ba * t);
  float insideSign = qa.x * ba.y - qa.y * ba.x;
  return insideSign > 0.0 ? -dist : dist;
}

vec4 critOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float lx = p_len;
  float ly = lx * clamp(p_ratio, 0.15, 1.2);
  float wx = max(p_width, mix(0.004, 0.85 * px, S));
  float wy = max(p_width * (0.7 + 0.25 * clamp(p_ratio, 0.15, 1.2)), mix(0.004, 0.85 * px, S));
  float on = step(max(0.015, 1.2 * px), lx) * step(max(0.004, 0.65 * px), p_width);

  float dH = critBladeSd(uv, max(lx, 1e-4), wx);
  float dV = critBladeSd(uv.yx, max(ly, 1e-4), wy);
  float dCross = min(dH, dV);

  // Subtle crisp 45-degree diamond core hub so the intersection reads as a cut jewel glint.
  float hubR = max(lx * p_hub, wx * 1.05);
  vec2 q45 = rot2(0.7853982) * uv;
  float dHub = critBladeSd(q45, max(hubR, 1e-4), max(hubR * 0.56, 1e-4));
  float dBody = min(dCross, dHub);

  // Razor-sharp inner hot core spine (c1) nested inside the golden blades (c0).
  float cWx = max(wx * 0.44, 0.55 * PIXEL);
  float cWy = max(wy * 0.44, 0.55 * PIXEL);
  float dCoreH = critBladeSd(uv, max(lx * 0.88, 1e-4), cWx);
  float dCoreV = critBladeSd(uv.yx, max(ly * 0.88, 1e-4), cWy);
  float dCoreHub = critBladeSd(q45, max(hubR * 0.62, 1e-4), max(hubR * 0.36, 1e-4));
  float dCore = min(min(dCoreH, dCoreV), dCoreHub);

  // Keep blade edges razor-crisp in both soft and flat themes.
  float bodyA = fillw(dBody, max(wx * 0.9, 0.01)) * on;
  float coreA = fillw(dCore, max(cWx * 0.9, 0.008)) * on;

  // Tapered golden aura: lush glow near the hub, pinching razor-tight toward the needle tips so rays never look blunt.
  float rFrac = clamp(length(uv) / max(lx, 0.01), 0.0, 1.0);
  float edgeFade = 1.0 - smoothstep(0.84, 0.99, max(abs(uv.x), abs(uv.y)));
  float auraR = mix(max(wx * 1.45, 0.06), max(wx * 0.42, 0.018), rFrac);
  float auraA = (1.0 - S) * EDGE * p_bloom * 0.62 * (1.0 - 0.55 * rFrac) * halo(max(dCross, 0.0), auraR) * edgeFade * on;
  float hubGlow = (1.0 - S) * EDGE * p_bloom * 0.52 * halo(max(length(uv) - hubR * 0.35, 0.0), max(hubR * 1.4, 0.1)) * edgeFade * on;

  // Composite: tapered outer halo -> razor-sharp graded star blades -> hot inner spine.
  float tipMix = smoothstep(0.05, 0.65, rFrac);
  vec4 col = vec4(mix(c0, c2, 0.88 * tipMix), clamp(max(auraA, hubGlow), 0.0, 1.0));
  vec3 bladeRgb = mix(c0, c2, 0.85 * tipMix);
  col = critOver(vec4(bladeRgb, bodyA), col);
  col = critOver(vec4(c1, coreA * mix(0.95, 1.0, S)), col);

  // Keep toon ink outline a crisp comic hairline even along the tapered needle tips and while pinching down.
  float tipInk = 1.0 + 1.8 * rFrac;
  float inkD = dBody * max(1.0, 0.14 / max(wx * 2.0, 1e-4)) * tipInk;
  return vec4(inked(col.rgb, inkD), col.a);
}
`,
});
