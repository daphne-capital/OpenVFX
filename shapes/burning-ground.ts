// Burning ground shape: a dark scorched floor with glowing ember cracks and irregular crawling fire beds that die out
// one by one in place on stop. Loops seamlessly over U, uses PLAY (never SEED), and paints strictly with c0, c1, c2.
import { defineShape } from '../core/define.ts';

/**
 * A scorched, cracked area of ground with scattered irregular fire beds (use with space: 'ground').
 * The soil between patches is deeply charred (darkened c1 so it still recolours 100% with Styling.colors, without
 * looking like molten lava) interlaced with glowing ember fissures. Up to 8 organic fire patches crawl on independent
 * seamless rhythms and extinguish one by one in place as 'die' climbs from 0 to 1 on stop.
 */
export const scorchedGround = defineShape({
  name: 'scorched-ground',
  about: 'A dark scorched floor with glowing ember cracks and scattered crawling fire beds that die out one by one.',
  params: {
    /** Outer reach of the scorched ground inside the quad (well inside 1 so edges never clip). */
    radius: 0.82,
    /** Number of glowing patch hotspots inside the shader (clamped 1..8). */
    patches: 8,
    /** Visibility of the scorched floor and glowing ember fissures between patches, 0..2. */
    floor: 1,
    /** How deeply each hotspot flares and dims on its own rhythm, 0..2. */
    crawl: 1,
    /** Opening progress 0..1 (grows cleanly in flat themes so frame 0 has no translucent ghost). */
    grow: 1,
    /** Alive progress 1 while held down to 0 on stop (close.p scales 1 -> 0 so patches extinguish one by one in place). */
    alive: 1,
    /** Motion multiplier (0 for reduced motion). */
    motion: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float gr = clamp(p_grow, 0.0, 1.0);
  float die = clamp(1.0 - p_alive, 0.0, 1.0);
  if (gr < 0.01 || die > 0.78) return vec4(c0, 0.0);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float ph = PLAY * 6.2831853;
  float cyc = 6.2831853 * U * step(0.5, p_motion);
  vec2 seedOff = vec2(fract(PLAY * 7.13) * 5.0, fract(PLAY * 13.37) * 5.0);

  // Irregular scorched earth footprint. On stop, it breaks up and cools away in place over die = 0.22..0.72.
  float nBed = fbm(uv * 3.2 + seedOff);
  float bedFade = clamp(1.0 - max(0.0, (die - 0.22) / 0.5), 0.0, 1.0);
  float rad = p_radius * (0.45 + 0.55 * gr);
  float edgeWarp = 0.1 * sin(ang * 3.0 + ph) + 0.065 * sin(ang * 5.0 - ph * 1.6) + (nBed - 0.5) * 0.22;
  float dBed = r - (rad + edgeWarp);
  float quadFade = 1.0 - smoothstep(0.84, 0.96, r);

  // Glowing scorched fissures winding organically between the patches (rotated + domain-warped so never grid-aligned).
  vec2 warp = vec2(nBed - 0.5, fbm(uv * 2.7 + seedOff.yx + 3.1) - 0.5) * 0.95;
  vec2 crackUv = rot2(0.72) * (uv * 4.2 + warp) + seedOff * 1.4 + vec2(cos(cyc), sin(cyc)) * 0.06 * step(0.5, p_motion);
  float cr = 1.0 - abs(vnoise(crackUv) * 2.0 - 1.0);
  float fissures = pow(clamp(cr, 0.0, 1.0), 4.2);
  float floorStr = clamp(p_floor, 0.0, 2.0) * bedFade;

  // Up to 8 irregular scattered fire patch beds, flaring on independent rhythms and dying out one by one in place.
  float hotSum = 0.0;
  float hotCore = 0.0;
  float patchDist = 10.0;
  float count = clamp(floor(p_patches + 0.5), 1.0, 8.0);
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    if (fi < count) {
      float a = fi * 2.39996 + ph + (hash21(vec2(fi, fract(PLAY * 31.7))) - 0.5) * 0.45;
      float rr = rad * 0.74 * sqrt((fi + 0.55) / count);
      vec2 c = vec2(cos(a), sin(a)) * rr;

      // Staggered extinguish: patches 0..count-1 die out one by one across die = 0..0.68.
      float stopAt = (fi / max(count, 1.0)) * 0.48;
      float alive = clamp(1.0 - max(0.0, (die - stopAt) / 0.2), 0.0, 1.0);

      // Independent seamless flare rhythm per patch so the fire visibly crawls across the area.
      float freq = mod(fi, 2.0) < 0.5 ? 1.0 : 2.0;
      float pPhase = hash21(vec2(fi + 3.1, fract(PLAY * 19.3))) * 6.2831853;
      float wave = 0.5 + 0.5 * sin(cyc * freq + pPhase);
      float pulse = mix(1.0, 0.22 + 0.78 * wave, clamp(p_crawl * 0.6, 0.0, 1.0) * step(0.5, p_motion));

      // Irregular organic patch shape (lobed flame bed, never a round polka dot).
      vec2 q = uv - c;
      float qa = atan(q.y, q.x);
      float qLen = length(q);
      float qLobe = 1.0 + 0.24 * sin(qa * 3.0 + pPhase + cyc * 0.5) + 0.14 * cos(qa * 5.0 - pPhase);
      float pr = (0.11 + 0.075 * pulse) * alive * gr * qLobe;
      float d = qLen - pr;
      patchDist = min(patchDist, d);
      if (alive > 0.01) {
        float g = exp(-pow(qLen / max(pr * 1.15, 0.018), 2.0)) * (0.45 + 0.55 * pulse) * alive;
        hotSum = max(hotSum, g);
        hotCore = max(hotCore, exp(-pow(qLen / max(pr * 0.48, 0.014), 2.0)) * pulse * alive);
      }
    }
  }

  // Charred dark soil tint derived strictly from c1 (so Styling.colors recolours 100% of drawn light!).
  vec3 charCol = c1 * 0.34;

  // Soft themes: dark scorched soil + glowing ember fissures + irregular crawling patch coals.
  if (EDGE > 0.2) {
    float inside = (1.0 - smoothstep(-0.18, 0.08, dBed)) * quadFade;
    float crackGlow = inside * floorStr * fissures * 0.65;
    float soilA = inside * floorStr * (0.24 + 0.16 * nBed);
    float bedA = max(soilA, crackGlow);
    float patchA = hotSum * quadFade * 0.85;
    float a = clamp(max(bedA, patchA), 0.0, 0.9);
    vec3 bedCol = mix(charCol, mix(c1, c0, 0.65), clamp(fissures * 1.35, 0.0, 1.0));
    vec3 hotCol = mix(c0, c2, clamp(hotCore * 0.82, 0.0, 1.0));
    vec3 col = mix(bedCol, hotCol, clamp(hotSum * 1.15, 0.0, 1.0));
    return vec4(col, a);
  }

  // Flat themes (toon, pixel): charred scorched ground + glowing fissures + irregular bright coal beds.
  // As bedFade drops on stop, the charred floor erodes organically into breaking islands and disappears cleanly by die = 0.72!
  float erode = 1.0 - bedFade;
  float dFloor = max(dBed + erode * 0.75 + (0.62 - nBed) * erode * 1.25, r - 0.92);
  float hasFloor = step(0.06, floorStr) * step(0.02, bedFade) * fill(dFloor);
  float dHot = max(patchDist, r - 0.92);
  float hasHot = fill(dHot);
  float cov = max(hasFloor, hasHot);
  if (cov < 0.01) return vec4(c0, 0.0);

  // Dark charred ground with thin glowing ember cracks, clearly distinct from a molten lava surface.
  float isCrack = step(0.56, fissures) * clamp(floorStr * 0.85, 0.0, 1.0);
  vec3 floorCol = mix(charCol, c1, isCrack * 0.85);
  vec3 hotCol = mix(c0, c2, step(0.46, hotCore) * 0.72);
  vec3 col = mix(floorCol, hotCol, hasHot);
  float dInk = hasFloor > 0.5 ? dFloor : dHot;
  return vec4(inked(col, dInk), cov);
}`,
});
