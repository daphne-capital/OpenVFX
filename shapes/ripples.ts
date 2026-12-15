// Water ripple shapes: concentric expanding wave rings and directional specular highlights riding their crests,
// lying on the floor (space: 'ground'). Both shapes share the same seeded drop positions and 2 s loop timing so
// echoes and highlights sit concentrically on their primary rings while remaining independent named parts.
import { defineShape } from '../core/define.ts';

const SHARED_PARAMS = {
  /** Batch index (0, 1, 2): each draw evaluates up to 8 rings so busy showers stay within the 8-step loop cap. */
  batch: 0,
  /** Total rings spawned across one 2 s loop period. */
  count: 10,
  /** Scatter disc radius in quad UV units; 0 places every ring at the origin for a bobbing object. */
  area: 0.52,
  /** Maximum ring radius in quad UV units. */
  ring: 0.37,
  /** Base stroke half-width in quad UV units. */
  width: 0.024,
  /** Ring lifetime as a fraction of the 2 s period (0.3..0.9). */
  life: 0.65,
  /** 1 while looping; driven smoothly 1 -> 0 over the release so no new rings spawn and existing ones fade out. */
  open: 1,
  /** 1 in flat themes (no see-through paint: thin to zero instead of fading), 0 in soft themes. */
  solid: 0,
};

const RIPPLE_CORE_GLSL = `
struct RippleSlot {
  vec2 d;
  float dist;
  float age;
  float alive;
  float h;
};

RippleSlot rippleAt(vec2 uv, int idx, float batch, float count, float area, float life, float open) {
  RippleSlot s;
  float id = batch * 8.0 + float(idx);
  float used = step(id, count - 0.5);
  float play = fract(PLAY);
  float kId = mod(id, 32.0);
  float h0 = hash21(vec2(kId * 0.73 + 0.11, play * 13.17 + 0.23));
  float h1 = hash21(vec2(kId * 1.29 + 0.37, play * 19.71 + 0.41));
  float h2 = hash21(vec2(kId * 1.91 + 0.61, play * 7.47 + 0.79));

  float scatter = clamp(area * 4.0, 0.0, 1.0);
  float jitter = (h0 - 0.5) * (0.65 / max(count, 1.0)) * scatter;
  float birth = fract((id + 0.5) / max(count, 1.0) + jitter + play);
  float cyc = fract(U - birth);

  // During release (open drops 1 -> 0 over 0.684 s = 0.342 of the 2 s period), suppress newly born rings
  // while letting every ring already on the water keep spreading outward naturally.
  float closing = step(0.001, 1.0 - open);
  float noNew = mix(1.0, step((1.0 - open) * 0.342 - 0.002, cyc), closing);

  s.alive = used * step(cyc, life) * noNew * step(0.001, open);
  s.age = clamp(cyc / max(life, 0.01), 0.0, 1.0);

  // Golden-angle Vogel spiral with seeded jitter for natural rain coverage; collapses to (0, 0) when area is 0.
  float ang = id * 2.3999632 + play * 6.2831853 + (h1 - 0.5) * 1.25;
  float uRad = clamp(fract(id * 0.618034 + play * 0.73) * 0.6 + h2 * 0.4, 0.06, 0.98);
  float rad = sqrt(uRad) * area;
  vec2 center = vec2(cos(ang), sin(ang)) * rad;

  s.d = uv - center;
  s.dist = length(s.d);
  s.h = h2;
  return s;
}

float rippleRadius(float age, float ring, float area, float h) {
  float spread = 1.0 - pow(max(1.0 - age, 1e-4), 1.65);
  float sizeVar = mix(1.0, 0.78 + 0.22 * h, clamp(area * 4.0, 0.0, 1.0));
  return ring * sizeVar * (0.08 + 0.92 * spread);
}

// Half-width and visibility cutoff for flat themes (toon and pixel): stays crisp and solid without alpha ghosts
// or pixel checkerboards, thinning cleanly to zero as the ring finishes or closes.
vec2 flatRingWidth(float baseW, float age, float open, float px) {
  float grow = smoothstep(0.0, 0.08, age);
  float isPix = step(0.0001, PIXEL);
  // Pixel art rings keep a crisp 1-art-pixel line (half-width ~0.52 * PIXEL) rather than chunky multi-pixel donuts.
  float pixStart = max(baseW * 0.65, PIXEL * 0.78);
  float toonStart = max(baseW * 1.25, px * 2.6);
  float startW = mix(toonStart, pixStart, isPix);
  float decay = mix(pow(max(1.0 - age, 1e-4), 0.72), mix(1.0, 0.3, pow(max(age, 1e-4), 1.2)), isPix);
  float hw = startW * (0.5 + 0.5 * grow) * decay * open;
  float cut = mix(px * 0.8, PIXEL * 0.28, isPix);
  return vec2(mix(hw, min(hw, PIXEL * 0.54), isPix), step(cut, hw));
}
`;

export const waterRings = defineShape({
  name: 'water-rings',
  about: 'A batch of up to 8 expanding water ripple rings (primary crests or trailing concentric echoes) on a water surface.',
  params: {
    ...SHARED_PARAMS,
    /** 0 for primary crests; > 0 draws trailing inner concentric echo rings behind each primary crest. */
    echo: 0,
    /** Soft glow halo strength around each ring in soft themes. */
    bloom: 0.78,
  },
  glsl: `${RIPPLE_CORE_GLSL}
vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float border = 1.0 - smoothstep(0.9, 0.99, max(abs(uv.x), abs(uv.y)));
  float sumA = 0.0;
  float maxA = 0.0;
  float hot = 0.0;
  float flatCover = 0.0;
  float minInkD = 1.0;
  float innerShade = 0.0;

  for (int i = 0; i < 8; i++) {
    RippleSlot s = rippleAt(uv, i, p_batch, p_count, p_area, p_life, p_open);
    float rMain = rippleRadius(s.age, p_ring, p_area, s.h);
    // Echo mode draws a concentric trailing wave starting a beat after the main crest, plus a subtle inner ripple at high echo.
    float eAge = clamp((s.age - 0.14) / 0.86, 0.0, 1.0);
    float eAlive = s.alive * step(0.14, s.age);
    float rEcho = rippleRadius(eAge, p_ring * 0.72, p_area, s.h);
    float isEcho = step(0.01, p_echo);
    float a = mix(s.age, eAge, isEcho);
    float alive = mix(s.alive, eAlive, isEcho);
    float r = mix(rMain, rEcho, isEcho);
    float dr = s.dist - r;

    // Optional second inner trailing echo when echo > 1.15.
    float e2Age = clamp((s.age - 0.28) / 0.72, 0.0, 1.0);
    float e2On = isEcho * step(1.15, p_echo) * s.alive * step(0.28, s.age);
    float rEcho2 = rippleRadius(e2Age, p_ring * 0.46, p_area, s.h);
    float dr2 = s.dist - rEcho2;

    if (p_solid >= 0.5) {
      vec2 fw = flatRingWidth(p_width, a, p_open, px);
      float hw = fw.x;
      float show = alive * fw.y;
      float effW = max(hw, 0.52 * PIXEL);
      float band = stroke(dr, effW) * show;
      float dBand = abs(dr) - hw;
      float inkD = mix(1.0, dBand * max(1.0, 0.16 / max(hw, 1e-4)), show);
      minInkD = min(minInkD, inkD);
      flatCover = max(flatCover, band);
      innerShade = max(innerShade, band * (1.0 - step(0.0, dr)));

      // Second inner echo in flat themes.
      vec2 fw2 = flatRingWidth(p_width * 0.8, e2Age, p_open, px);
      float show2 = e2On * fw2.y;
      float band2 = stroke(dr2, max(fw2.x, 0.52 * PIXEL)) * show2;
      float inkD2 = mix(1.0, (abs(dr2) - fw2.x) * max(1.0, 0.16 / max(fw2.x, 1e-4)), show2);
      minInkD = min(minInkD, inkD2);
      flatCover = max(flatCover, band2);
    } else {
      float fadeIn = smoothstep(0.0, 0.09, a);
      float fadeOut = pow(max(1.0 - a, 1e-4), 1.18);
      float strength = mix(1.0, clamp(0.62 + 0.32 * p_echo, 0.0, 1.0), isEcho);
      float env = alive * fadeIn * fadeOut * p_open * strength;
      float hw = p_width * mix(1.18, 0.5, a) * mix(0.45, 1.0, p_open);
      float crest = stroke(dr, hw);
      float sheen = EDGE * 0.52 * p_bloom * halo(abs(dr), hw * 2.8 + 0.022);
      float ca = max(crest, sheen) * env;
      sumA += ca;
      maxA = max(maxA, ca);
      hot = max(hot, crest * env);

      // Second inner echo in soft themes.
      float env2 = e2On * smoothstep(0.0, 0.12, e2Age) * pow(max(1.0 - e2Age, 1e-4), 1.25) * p_open * 0.7;
      float hw2 = p_width * 0.78 * mix(1.0, 0.45, e2Age) * mix(0.45, 1.0, p_open);
      float ca2 = max(stroke(dr2, hw2), EDGE * 0.42 * p_bloom * halo(abs(dr2), hw2 * 2.5 + 0.016)) * env2;
      sumA += ca2;
      maxA = max(maxA, ca2);
    }
  }

  if (p_solid >= 0.5) {
    vec3 rgb = inked(mix(c0, c1, 0.16 * innerShade), minInkD);
    return vec4(rgb, flatCover * step(0.05, border));
  }

  // Constructive wave interference brightens slightly where two ripples cross.
  float crossBoost = clamp((sumA - maxA) * 0.9, 0.0, 1.0);
  float alpha = clamp(sumA, 0.0, 1.0) * border;
  vec3 rgb = mix(c0, c1, clamp(hot * 0.28 + crossBoost * 0.42, 0.0, 0.7));
  return vec4(rgb, alpha);
}`,
});

export const waterHighlights = defineShape({
  name: 'water-highlights',
  about: 'Directional crescent highlights riding the lit side of each expanding water ripple ring, plus newborn drop dimples.',
  params: {
    ...SHARED_PARAMS,
    /** Direction of the light catching the ripple crests, in radians. */
    lightAngle: 2.25,
    /** Length and prominence of the specular highlight arc (0..2). */
    strength: 1,
  },
  glsl: `${RIPPLE_CORE_GLSL}
vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float border = 1.0 - smoothstep(0.9, 0.99, max(abs(uv.x), abs(uv.y)));
  float sumA = 0.0;
  float corePeak = 0.0;
  float flatCover = 0.0;
  float minInkD = 1.0;

  for (int i = 0; i < 8; i++) {
    RippleSlot s = rippleAt(uv, i, p_batch, p_count, p_area, p_life, p_open);
    float r0 = rippleRadius(s.age, p_ring, p_area, s.h);
    float ang = atan(s.d.y, s.d.x + 1e-6);
    float dAng = abs(atan(sin(ang - p_lightAngle), cos(ang - p_lightAngle)));
    float dBack = abs(atan(sin(ang - p_lightAngle - 3.14159265), cos(ang - p_lightAngle - 3.14159265)));
    float arcSpan = clamp(0.75 + 0.42 * p_strength, 0.3, 1.55) * (1.0 - 0.22 * s.age);
    float backSpan = arcSpan * 0.5;
    // Ride slightly on the outer lip of the wave crest so the highlight cleanly crowns the ring.
    float dr = s.dist - (r0 + p_width * 0.16);
    // Brief drop-contact bead right at the ripple's center as it is born.
    float beadOn = s.alive * step(s.age, 0.14) * step(0.01, p_strength);
    float beadLife = 1.0 - clamp(s.age / 0.14, 0.0, 1.0);

    if (p_solid >= 0.5) {
      vec2 fw = flatRingWidth(p_width * 0.96, s.age, p_open, px);
      float hw = fw.x;
      float show = s.alive * fw.y * step(0.01, p_strength);
      float effW = max(hw, 0.52 * PIXEL);
      float radialD = abs(dr) - effW;
      float arcFade = 0.45 + 0.55 * (1.0 - s.age) * p_open;
      float mainArcD = (dAng - arcSpan * arcFade) * max(r0, 0.06);
      float backArcD = (dBack - backSpan * arcFade) * max(r0, 0.06);
      float dArc = min(max(radialD, mainArcD), max(radialD, backArcD));
      float aa = fwidth(dArc) * 0.75 + 0.0005;
      float mask = (PIXEL > 0.0 ? step(dArc, 0.0) : (1.0 - smoothstep(-2.0 * aa, 0.0, dArc))) * show;
      float inkD = mix(1.0, dArc * max(1.0, 0.16 / max(hw, 1e-4)), show);
      minInkD = min(minInkD, inkD);
      flatCover = max(flatCover, mask);

      // Tiny newborn center bead in flat themes.
      float bRad = max(p_width * 0.95, PIXEL * 0.65) * beadLife * p_open;
      float bShow = beadOn * step(max(px * 0.75, PIXEL * 0.45), bRad);
      float bMask = (PIXEL > 0.0 ? step(s.dist, bRad) : fillw(s.dist - bRad, 0.15)) * bShow;
      flatCover = max(flatCover, bMask);
    } else {
      float fadeIn = smoothstep(0.0, 0.07, s.age);
      float fadeOut = pow(max(1.0 - s.age, 1e-4), 1.1);
      float env = s.alive * fadeIn * fadeOut * p_open * clamp(0.68 + 0.3 * p_strength, 0.0, 1.0) * step(0.01, p_strength);
      float mainArc = pow(clamp(1.0 - dAng / max(arcSpan, 0.05), 0.0, 1.0), 1.25);
      float backArc = 0.65 * pow(clamp(1.0 - dBack / max(backSpan, 0.05), 0.0, 1.0), 1.4);
      float angMask = max(mainArc, backArc);
      float hw = p_width * mix(1.08, 0.48, s.age) * mix(0.45, 1.0, p_open);
      float line = stroke(dr, hw);
      float sheen = EDGE * 0.58 * halo(abs(dr), hw * 2.6 + 0.02);
      float ca = max(line, sheen) * angMask * env;
      sumA += ca;
      corePeak = max(corePeak, line * mainArc * env);

      // Soft center drop-contact glint at birth.
      float bRad = p_width * 1.5 * beadLife * p_open;
      float bGlow = beadOn * beadLife * p_open * max(fillw(s.dist - bRad, 0.12), EDGE * 0.5 * halo(max(s.dist - bRad, 0.0), p_width * 2.5));
      sumA += bGlow * 0.85;
      corePeak = max(corePeak, bGlow * 0.7);
    }
  }

  if (p_solid >= 0.5) {
    return vec4(inked(c0, minInkD), flatCover * step(0.05, border));
  }

  float alpha = clamp(sumA, 0.0, 1.0) * border;
  vec3 rgb = mix(c0, c1, clamp(corePeak * 0.38, 0.0, 0.38));
  return vec4(rgb, alpha);
}`,
});
