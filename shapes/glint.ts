// Specular glint shapes: concave optical star rays, a blinking chromatic lens halo, and a faceted diamond core.
import { defineShape } from '../core/define.ts';

/**
 * An N-point specular star with smooth concave needle rays flowing out of a central hub.
 * c0 is the mid-ray body (primary), c1 is the hot centre (core), c2 is the outer tapered ray tips (secondary).
 * Shrink reach and hub to 0 to end cleanly without alpha fades on flat themes.
 */
export const glintStar = defineShape({
  name: 'glint-star',
  about: 'A sharp specular star with concave tapered rays shading from c1 at the centre through c0 to c2 at the tips.',
  params: { rays: 4, reach: 0.88, width: 0.105, hub: 0.13, pinch: 0.72, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float len = max(p_reach, 0.0);
  float r = length(uv);
  float n = max(2.0, floor(p_rays + 0.5));
  float sector = 6.2831853 / n;
  float a = mod(atan(uv.y, uv.x) + sector * 0.5 + 6.2831853, sector) - sector * 0.5;
  float rx = r * cos(a);
  float ry = r * abs(sin(a));

  // Concave optical ray profile: sleek near the hub, tapering smoothly to a needle point at rx = len.
  float safeLen = max(len, 0.001);
  float uRay = clamp(rx / safeLen, 0.0, 1.0);
  float inv = 1.0 - uRay;
  float prof = inv * mix(1.0, inv * inv, p_pinch);
  // Keep ray shaft at least ~0.75 art pixel on pixel themes while active so needles never shatter into dots.
  float minW = PIXEL > 0.0 ? 0.68 * PIXEL * smoothstep(0.0, 0.22, inv) : 0.0;
  float halfW = max(p_width * prof, minW);

  float dx = rx - len;
  float dy = ry - halfW;
  float dOut = length(vec2(max(dx, 0.0), max(dy, 0.0)));
  float dIn = min(max(dx, dy), 0.0);
  float dRay = dOut + dIn;

  float dHub = r - p_hub;
  float k = max(p_hub * 0.45, 0.02);
  float h = clamp(0.5 + 0.5 * (dHub - dRay) / k, 0.0, 1.0);
  float d = mix(dHub, dRay, h) - k * h * (1.0 - h);

  // Drop cleanly once the star shrinks under ~1.5 pixels so no stray block or speck lingers.
  float live = step(1.5 * px, max(len, p_hub));
  float body = fillw(d, max(p_width * 2.0, 0.08)) * live;
  float edgeFade = 1.0 - smoothstep(0.88, 0.99, r);
  float glowA = EDGE * p_bloom * 0.48 * halo(max(d, 0.0), 0.095) * edgeFade * live;
  float cov = max(body, glowA);

  // Colour bands along the ray: hot centre (c1), mid shaft (c0), tapered outer spikes (c2).
  float tRad = clamp(r / safeLen, 0.0, 1.0);
  vec3 softCol = mix(c1, c0, smoothstep(0.05, 0.26, tRad));
  softCol = mix(softCol, c2, smoothstep(0.36, 0.76, tRad));
  vec3 crispCol = mix(c1, c0, step(0.20, tRad));
  crispCol = mix(crispCol, c2, step(0.42, tRad));
  vec3 baseCol = mix(crispCol, softCol, smoothstep(0.08, 0.35, EDGE));

  // Scale ink distance to local half-width so thin tips stay vividly coloured inside a fine outline.
  float localW = max(halfW, p_hub * (1.0 - smoothstep(0.0, 0.25, tRad)));
  float inkD = d * max(1.0, 0.14 / max(localW, 0.02));
  vec3 filledRgb = inked(baseCol, inkD);
  vec3 glowRgb = mix(c0, c2, smoothstep(0.22, 0.75, tRad));
  vec3 rgb = mix(glowRgb, filledRgb, clamp(body / max(cov, 0.0001), 0.0, 1.0));
  return vec4(rgb, cov);
}`,
});

/**
 * A delicate blinking lens halo ring around the glint.
 * c0 is the outer chromatic ring (accent), c1 is the inner rim (secondary), c2 is the bright crest (core).
 * On flat themes it stays solid and thins cleanly to 0; on soft themes it carries a subtle optical bloom.
 */
export const glintHalo = defineShape({
  name: 'glint-halo',
  about: 'A blinking lens-flare halo ring: c0 outer rim, c1 inner rim, c2 bright crest on soft themes.',
  params: { radius: 0.62, width: 0.06, bloom: 0.65 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float dr = r - p_radius;
  float w = p_width * 0.5;
  float d = abs(dr) - w;
  float edgeFade = 1.0 - smoothstep(0.86, 0.99, r);

  // On pixel themes snap cleanly to 1 art pixel while active; on toon cut off cleanly before hairline aliasing.
  float minCutoff = PIXEL > 0.0 ? 0.42 * PIXEL : 1.15 * px;
  float crisp = stroke(dr, max(w, 0.75 * PIXEL)) * step(minCutoff, w);
  float softFill = fillw(d, max(p_width * 1.3, 0.04));
  float body = mix(crisp, softFill, smoothstep(0.08, 0.35, EDGE)) * step(0.001, p_width);
  float glowA = EDGE * p_bloom * 0.40 * halo(max(d, 0.0), p_width * 2.0 + 0.035) * edgeFade * step(0.001, p_width);
  float cov = max(body, glowA);

  float inkD = d * max(1.0, 0.16 / max(w, 0.001));
  vec3 crispCol = inked(mix(c1, c0, step(0.0, dr)), inkD);
  float crest = 1.0 - clamp(abs(dr) / max(w, 0.001), 0.0, 1.0);
  vec3 softCol = mix(mix(c1, c0, smoothstep(-w, w, dr)), c2, crest * 0.3);
  vec3 ringRgb = mix(crispCol, softCol, smoothstep(0.08, 0.35, EDGE));
  vec3 rgb = mix(c0, ringRgb, clamp(body / max(cov, 0.0001), 0.0, 1.0));
  return vec4(rgb, cov);
}`,
});

/**
 * A sleek concave 4-point diamond pip at the glint origin, whose tips nest along the main rays.
 * c0 is the faceted outer rim (accent), c1 is the pinpoint core (core), c2 is the mid face (primary).
 */
export const glintCore = defineShape({
  name: 'glint-core',
  about: 'A sleek concave diamond pip at the origin of a glint: c1 hot centre, c2 mid facet, c0 outer rim.',
  params: { radius: 0.45, bloom: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 q = abs(uv);
  // Subtle concave astroid-diamond (p = 0.78) so the core points gracefully into the star rays instead of looking boxy.
  float rDia = pow(pow(q.x + 1e-5, 0.78) + pow(q.y + 1e-5, 0.78), 1.0 / 0.78);
  float d = (rDia - p_radius) * 0.75;
  float live = step(1.2 * px, p_radius);
  float body = fillw(d, max(p_radius * 0.65, 0.05)) * live;
  float edgeFade = 1.0 - smoothstep(0.84, 0.99, length(uv));
  float glowA = EDGE * p_bloom * 0.48 * halo(max(d, 0.0), 0.18) * edgeFade * live;
  float cov = max(body, glowA);

  float t = clamp(rDia / max(p_radius, 0.001), 0.0, 1.0);
  vec3 softCol = mix(c1, c2, smoothstep(0.20, 0.56, t));
  softCol = mix(softCol, c0, smoothstep(0.58, 0.92, t));
  vec3 crispCol = mix(c1, c2, step(0.40, t));
  crispCol = mix(crispCol, c0, step(0.68, t));
  vec3 baseCol = mix(crispCol, softCol, smoothstep(0.08, 0.35, EDGE));

  float inkD = d * max(1.0, 0.14 / max(p_radius, 0.02));
  vec3 filledRgb = inked(baseCol, inkD);
  vec3 rgb = mix(c2, filledRgb, clamp(body / max(cov, 0.0001), 0.0, 1.0));
  return vec4(rgb, cov);
}`,
});
