// Shapes for a lazily tipping overhead hourglass status icon (status.slow-icon):
//  - hourglassFrame: the top & bottom caps, side posts and pinched double-bulb glass vessel
//  - hourglassSand: the draining upper sand, pouring waist trickle and piling lower sand mound that physically
//    flips and settles into the new top bulb as the hourglass turns 180 degrees every cycle (zero loop seam).
// Every colour comes from c0, c1 and c2; no fixed colours are written in GLSL.
import { defineShape } from '../core/define.ts';

const GLASS_SHARED = `
// Half-width of the pinched double-bulb hourglass interior at local height ay = abs(q.y) in [0..0.62].
float bulbWidth(float ay) {
  float waist = 0.078;
  float belly = 0.41;
  // Smooth S-curve pinching tightly at ay = 0 and widening into rounded bulbs by ay = 0.42.
  float t = clamp(ay / 0.46, 0.0, 1.0);
  float s = t * t * (3.0 - 2.0 * t);
  // Subtle rounding taper right where the glass meets the cap at ay = 0.62.
  float capTaper = 1.0 - 0.1 * smoothstep(0.46, 0.63, ay);
  return (waist + (belly - waist) * s) * capTaper;
}
// Signed distance to the hourglass glass interior (negative inside the glass bulbs).
float glassInteriorSdf(vec2 q) {
  float ay = abs(q.y);
  float hw = bulbWidth(ay);
  float dSide = abs(q.x) - hw;
  float dEnd = ay - 0.61;
  return max(dSide, dEnd);
}
// Signed distance to a rounded box centered at origin with half-extents b and corner radius rad.
float rboxSdf(vec2 p, vec2 b, float rad) {
  vec2 d = abs(p) - b + rad;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - rad;
}
vec4 hgOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

/**
 * The hourglass frame & glossy glass vessel: horizontal top/bottom caps, pinched double-bulb glass wall and specular
 * highlight. Symmetric under 180-degree rotation so a slow tip from 0 to PI closes the loop with zero seam.
 */
export const hourglassFrame = defineShape({
  name: 'hourglass-frame',
  about:
    'An hourglass frame and pinched glass bulbs: c0 frame caps and glass rim, c1 glossy specular highlight, c2 deep ' +
    'frame shade. Rotates cleanly by angle (0..PI) with exact 180-degree symmetry.',
  params: {
    /** Rotation angle in radians (0..PI over one flip). */
    angle: 0,
    /** Line and cap weight multiplier (0.55..1.8). */
    weight: 1,
    /** 1 for flat themes (opaque crisp glass rim and cel-shaded caps). */
    solid: 0,
    /** Soft glow halo strength on glowing themes. */
    bloom: 1,
  },
  glsl: `${GLASS_SHARED}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float wScale = clamp(p_weight, 0.4, 2.2);
  // Rotate geometry by p_angle; at p_angle = PI, q = -uv which draws identically for symmetric geometry.
  vec2 q = rot2(p_angle) * uv;
  float ay = abs(q.y);

  // 1. Pinched double-bulb glass wall (drawn as a clean band around the interior SDF).
  float dGlassIn = glassInteriorSdf(q);
  float wallW = max(0.032 * wScale, 0.85 * PIXEL * S);
  float dWall = abs(dGlassIn) - wallW;

  // 2. Top & bottom horizontal hourglass end-caps (rounded bars at y = +/- 0.67).
  float capHalfH = (0.068 + 0.014 * wScale);
  float dCaps = rboxSdf(vec2(q.x, ay - 0.67), vec2(0.54, capHalfH), 0.032);

  // 3. Subtle slender outer support posts connecting the caps on wide frames.
  float postW = max(0.022 * wScale, 0.65 * PIXEL * S);
  float dPosts = max(abs(abs(q.x) - 0.46) - postW, ay - 0.64);

  // Subtle translucent glass body fill on soft themes (omitted on flat themes so no checkerboard dithering).
  float glassFillA = (1.0 - S) * fill(dGlassIn) * 0.16;

  // Curved glass highlight tucked slightly inside the bulb wall so toon ink never darkens it.
  float dSpec = abs(abs(q.x) - bulbWidth(ay) * 0.62) - 0.022;
  float specMask = step(0.2, ay) * step(ay, 0.48) * step(q.x * sign(q.y + 1e-4), 0.0);
  float specA = fillw(dSpec, 0.08) * specMask * mix(0.55, 0.85, S);

  float edgeFade = (1.0 - smoothstep(0.86, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.86, 0.99, abs(uv.y)));

  // Compose glass fill -> glass wall -> side posts -> end-caps.
  float wallA = max(fillw(dWall, 0.12), (1.0 - S) * EDGE * p_bloom * 0.5 * halo(max(dWall, 0.0), 0.09));
  float postA = max(fillw(dPosts, 0.1), (1.0 - S) * EDGE * p_bloom * 0.35 * halo(max(dPosts, 0.0), 0.06)) * mix(0.75, 1.0, S);
  float capA = max(fillw(dCaps, 0.16), (1.0 - S) * EDGE * p_bloom * 0.52 * halo(max(dCaps, 0.0), 0.11));

  // Colouring strictly from c0, c1, c2 (brighter top bevel in world-up uv.y so shading stays consistent after 180 flip!).
  float worldLit = clamp(0.5 + 0.5 * uv.y - 0.25 * uv.x, 0.0, 1.0);
  vec3 wallCol = mix(mix(c2, c0, 0.65), c1, 0.35 + 0.35 * worldLit);
  vec3 postCol = mix(c2, c0, 0.55);
  vec3 capCol = mix(mix(c2, c0, 0.58), mix(c0, c1, 0.55), mix(worldLit, step(0.45, worldLit), S));

  vec4 col = vec4(mix(c0, c1, 0.3), glassFillA);
  col = hgOver(vec4(postCol, postA), col);
  col = hgOver(vec4(wallCol, wallA), col);
  col = hgOver(vec4(capCol, capA), col);

  // Clean ink outline on toon/outlined themes around caps and glass wall; apply bright glass glint on top.
  float dOutline = min(dCaps, min(dWall, dPosts));
  float inkD = dOutline * max(1.0, 0.075 / max(wallW, 1e-4));
  vec4 inkedCol = hgOver(vec4(c1, specA), vec4(inked(col.rgb, inkD), col.a));
  return vec4(inkedCol.rgb, clamp(inkedCol.a * edgeFade, 0.0, 1.0));
}`,
});

/**
 * The glowing sand inside the hourglass bulbs + waist pouring stream.
 * Drains from Bulb A (q.y > 0) into Bulb B (q.y < 0) while upright, then smoothly settles as the hourglass tips
 * 0 -> PI so Bulb B arrives at the top full — matching Bulb A at angle 0 identically for a 0% loop seam.
 */
export const hourglassSand = defineShape({
  name: 'hourglass-sand',
  about:
    'Sand inside an hourglass: c0 warm sand, c1 bright pouring waist stream and highlights, c2 deeper settled sand. ' +
    'Matches hourglassFrame rotation so a 180-degree tip wraps seamlessly.',
  params: {
    /** Rotation angle in radians (0..PI, same as hourglassFrame). */
    angle: 0,
    /** Drain progress while upright, 0 (top full) to 1 (bottom full). */
    drain: 0,
    /** Strength of the thin pouring stream through the waist, 0..1 (0 while tipping). */
    stream: 1,
    /** 1 for flat themes (opaque solid sand with crisp outline). */
    solid: 0,
    /** Soft glow halo strength on glowing themes. */
    bloom: 1,
  },
  glsl: `${GLASS_SHARED}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 q = rot2(p_angle) * uv;
  float ay = abs(q.y);

  // Stay cleanly inside the glass wall.
  float dGlass = glassInteriorSdf(q) + 0.048;

  // Flip progress 0 (upright) -> 1 (inverted 180 degrees): as the hourglass finishes tipping, sand slides
  // from the cap toward the waist in the newly-top bulb and from the waist toward the cap in the newly-bottom bulb.
  float flip = clamp(p_angle / 3.14159265, 0.0, 1.0);
  float settled = smoothstep(0.32, 0.96, flip);
  float dr = clamp(p_drain, 0.0, 1.0);

  // Fill heights in Bulb A (q.y > 0) and Bulb B (q.y < 0): 0.44 when full, 0.06 when drained.
  float hA = mix(0.42, 0.07, dr);
  float hB = mix(0.07, 0.42, dr);

  // Subtle conical mound shape at the sand surface (peaks at x=0 when piled on bottom, dips gently when draining on top).
  float cone = (1.0 - clamp(abs(q.x) / 0.36, 0.0, 1.0)) * 0.095;

  // Bulb A (q.y >= 0): starts on waist [0.02 .. 0.02 + hA] at flip=0, settles onto cap [0.58 - hA .. 0.58] at flip=1.
  float aLo = mix(0.02, 0.58 - hA - cone * 0.8, settled);
  float aHi = mix(0.02 + hA - cone * 0.35, 0.58, settled);
  float dBulbA = max(max(aLo - q.y, q.y - aHi), -q.y + 0.01);

  // Bulb B (q.y <= 0): starts on cap [0.58 - hB .. 0.58] at flip=0, settles onto waist [0.02 .. 0.02 + hB] at flip=1.
  float by = -q.y;
  float bLo = mix(0.58 - hB - cone * 0.8, 0.02, settled);
  float bHi = mix(0.58, 0.02 + hB - cone * 0.35, settled);
  float dBulbB = max(max(bLo - by, by - bHi), -by + 0.01);

  float dSand = max(min(dBulbA, dBulbB), dGlass);

  // Thin glowing sand stream pouring straight down through the waist from Bulb A onto Bulb B's pile.
  float streamW = max(0.024, 0.72 * PIXEL * S);
  float streamTop = 0.06;
  float streamBot = -(0.58 - hB - cone * 0.6);
  float dStream = max(abs(q.x) - streamW, max(q.y - streamTop, streamBot - q.y));
  float streamOn = step(0.05, p_stream);

  float sandA = fillw(dSand, 0.12);
  float streamA = fillw(dStream, 0.08) * streamOn * p_stream;
  float glowA = (1.0 - S) * EDGE * p_bloom * 0.45 * halo(max(min(dSand, mix(1.0, dStream, streamOn)), 0.0), 0.1);

  // Warm sand shading derived from c0/c1/c2 so gold stays warm amber on light backdrops (never muddy brown)
  // while still following every recolour cleanly.
  float lum0 = 0.2126 * c0.r + 0.7152 * c0.g + 0.0722 * c0.b;
  float lum1 = 0.2126 * c1.r + 0.7152 * c1.g + 0.0722 * c1.b;
  vec3 hi = lum1 >= lum0 ? c1 : clamp(c0 * 1.35 + 0.3, 0.0, 1.0);
  vec3 deepSand = mix(c0 * 0.65, c2 * 0.85, 0.14);
  float surface = 1.0 - smoothstep(0.0, 0.14, abs(dSand));
  float grain = 0.9 + 0.1 * vnoise(q * 18.0 + vec2(0.0, PLAY * 11.0));
  vec3 sandCol = mix(mix(deepSand, c0, 0.74), mix(c0, hi, 0.58), surface * 0.68) * grain;
  vec3 colRgb = mix(sandCol, hi, clamp(streamA * 0.85, 0.0, 1.0));

  float alpha = max(max(sandA, streamA), glowA);
  float edgeFade = (1.0 - smoothstep(0.86, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.86, 0.99, abs(uv.y)));
  return vec4(colRgb, clamp(alpha * edgeFade, 0.0, 1.0));
}`,
});
