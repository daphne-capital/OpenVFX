// Attack-up buff shapes: a toothed floor ring, upward-flickering floor spikes, a rhythmic rising heartbeat wave,
// and crisp upward chevrons. Every animation reads U with integer periods so loops join seamlessly in every theme.
import { defineShape } from '../core/define.ts';

/**
 * A spiky floor ring (`space: 'ground'`): a crisp ring with sharp outward teeth that flicker around the perimeter
 * and surge on each heartbeat. On flat themes (`solid: 1`) it draws opaque with the theme's ink outline and leaves
 * by shrinking/thinning rather than fading.
 */
export const spikeRing = defineShape({
  name: 'attack-spike-ring',
  about:
    'A toothed floor ring for aggressive buffs: c0 main ring and teeth, c1 hot inner ridge, c2 deeper outer edge. ' +
    'Spikes flicker seamlessly over U and kick outward on each heartbeat.',
  params: {
    radius: 0.62,
    width: 0.09,
    spikes: 10,
    spikeLen: 0.22,
    beats: 3,
    pulse: 1,
    flicker: 1,
    flare: 1,
    phase: 0,
    openTime: 0.25,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float growth = smoothstep(0.0, p_openTime, T);
  uv = uv / (0.25 + 0.75 * growth + 0.12 * sin(growth * 3.14159265));
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float n = max(3.0, floor(p_spikes + 0.5));
  float cell = TURN / n;

  // Hide cleanly when collapsed during close so stepped pixel/toon themes never leave a stray dot.
  if (p_width < 0.008 || min(SIZE.x, SIZE.y) < 0.16) return vec4(0.0);

  // Nearest spike sector around the circle.
  float idx = floor((ang + 3.14159265) / cell);
  float ca = (idx + 0.5) * cell - 3.14159265;
  vec2 dir = vec2(cos(ca), sin(ca));
  vec2 perp = vec2(-dir.y, dir.x);

  // Seamless per-spike flicker and unified heartbeat surge.
  float rnd = hash21(vec2(mod(idx, 32.0), floor(p_phase * 97.0) + 1.0));
  float flick = 1.0 + 0.28 * sin(TURN * (U * 2.0 + rnd)) * p_flicker;
  float beats = max(1.0, floor(p_beats + 0.5));
  float bt = fract(U * beats);
  float kick = exp(-bt * 6.5) * sin(min(bt * 16.0, 1.5708)) * 0.36 * p_pulse;
  float spLen = min(0.92 - p_radius, p_spikeLen * (0.25 + 0.75 * growth) * (flick + kick) * p_flare);

  // Base ring and sharp triangular tooth joined into one continuous SDF.
  // On pixel themes keep the ring band at least 1.5 art pixels wide so diagonals never break into dots.
  float w = max(p_width * 0.5, PIXEL * 0.85);
  float dRim = abs(r - p_radius) - w;
  float lx = dot(uv, dir) - p_radius;
  float ly = abs(dot(uv, perp));
  float halfBase = min(p_radius * sin(cell * 0.44), 0.15);
  vec2 en = normalize(vec2(halfBase, max(spLen, 0.001)));
  float dTooth = max(dot(vec2(lx, ly) - vec2(spLen, 0.0), en), -lx - w * 0.8);
  float d = spLen > 0.015 ? min(dRim, dTooth) : dRim;

  float body = fillw(d, 0.55);
  float glowA = (1.0 - S) * EDGE * 0.52 * halo(max(d, 0.0), 0.14 + 0.06 * p_pulse) * (1.0 - smoothstep(0.86, 1.0, r));
  float cover = max(body, glowA);

  // Colour: hot c1 along inner ring ridge, c0 through teeth, c2 toward sharp tips.
  float tip = smoothstep(0.0, max(spLen, 0.05), lx);
  float hot = 1.0 - smoothstep(0.0, max(w * 1.15, 0.02), abs(r - p_radius));
  vec3 fillRgb = mix(c0, c2, tip * 0.55);
  fillRgb = mix(fillRgb, c1, clamp(hot * (0.65 + 0.25 * kick * 2.0), 0.0, 1.0));
  float inkD = d * max(1.15, 0.08 / max(w, 1e-4));
  vec3 rgb = mix(c0, inked(fillRgb, inkD), clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Short, sharp vertical spikes of light flickering upward around the feet (`space: 'view'`).
 * Follows a curved U-arc along the front and sides of the floor ring so spikes read as rising out of the rim.
 */
export const spikeCrown = defineShape({
  name: 'attack-spike-crown',
  about:
    'A curved arc of sharp upward-flickering spikes standing round the feet: c1 hot root, c0 main spike, c2 sharp tip. ' +
    'Flares tall and sinks cleanly into the floor via height and flare.',
  params: {
    spikes: 6,
    height: 0.78,
    thick: 1,
    beats: 3,
    pulse: 1,
    flicker: 1,
    flare: 1,
    phase: 0,
    openTime: 0.25,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float growth = smoothstep(0.0, p_openTime, T);
  uv = vec2(uv.x / (0.25 + 0.75 * growth + 0.12 * sin(growth * 3.14159265)), uv.y);
  float n = clamp(floor(p_spikes + 0.5), 4.0, 12.0);
  float halfSpan = 0.86;
  float cell = (2.0 * halfSpan) / n;
  float idx = clamp(floor((uv.x + halfSpan) / cell), 0.0, n - 1.0);
  float cx = -halfSpan + (idx + 0.5) * cell;
  float normX = cx / halfSpan;

  // Curved arc hugging the front & side perimeter of the floor ring; taller on the flanks so the centre stays open.
  float alt = mod(idx, 2.0);
  float baseY = -0.84 + 0.34 * normX * normX + 0.04 * alt;
  float flank = 0.64 + 0.50 * abs(normX);

  // Seamless flicker + heartbeat surge.
  float rnd = hash21(vec2(idx + 3.0, floor(p_phase * 83.0) + 2.0));
  float flick = 0.70 + 0.30 * sin(TURN * (U * 3.0 + rnd)) * p_flicker;
  float beats = max(1.0, floor(p_beats + 0.5));
  float bt = fract(U * beats);
  float kick = exp(-bt * 6.0) * sin(min(bt * 15.0, 1.5708)) * 0.48 * p_pulse;
  float h = min(0.88 - baseY, p_height * (0.05 + 0.95 * growth) * flank * (flick + kick) * p_flare);

  // Hide cleanly once sunk into the floor.
  if (h < 0.05 || min(SIZE.x, SIZE.y) < 0.08) return vec4(0.0);

  // Bold upward dagger triangle strictly inside its cell so adjacent cells never collide.
  float w = min(cell * 0.45, max(cell * 0.40 * p_thick, PIXEL * 1.4));
  float lx = abs(uv.x - cx);
  float ly = uv.y - baseY;
  vec2 en = normalize(vec2(max(h, 0.001), w));
  float dSlant = dot(vec2(lx, ly) - vec2(0.0, h), en);
  float d = max(max(dSlant, -ly), abs(uv.x) - halfSpan - 0.02);

  float body = fillw(d, 0.38);
  float edgeFade = (1.0 - smoothstep(0.86, 1.0, abs(uv.x))) * (1.0 - smoothstep(0.86, 1.0, abs(uv.y)));
  float glowA = (1.0 - S) * EDGE * 0.52 * halo(max(d, 0.0), 0.14) * edgeFade;
  float cover = max(body, glowA);

  float up = clamp(ly / max(h, 0.01), 0.0, 1.0);
  float spine = (1.0 - clamp(lx / max(w * (1.0 - up * 0.75), 0.008), 0.0, 1.0)) * (1.0 - up * 0.65);
  vec3 fillRgb = mix(c0, c2, smoothstep(0.60, 1.0, up) * 0.35);
  fillRgb = mix(fillRgb, c1, clamp(spine * 0.8 + (1.0 - up) * 0.35, 0.0, 1.0));
  // Thin crisp ink outline in toon so bright spike colour fills the blade cleanly.
  float inkD = d * max(1.85, 0.12 / max(w, 1e-4));
  vec3 rgb = mix(c0, inked(fillRgb, inkD), clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * A rhythmic heartbeat pulse of hot light sweeping upward through the body (`space: 'view'`).
 * Fires `beats` times per period: a sharp arched primary crest followed by a tight heartbeat echo.
 */
export const heartbeatPulse = defineShape({
  name: 'attack-heartbeat-pulse',
  about:
    'A hot arched pulse of light that runs up through a character like a heartbeat: c1 hot crest, c0 body wave, ' +
    'c2 trailing edge. Thins cleanly to zero at the top so flat themes never ghost.',
  params: {
    beats: 3,
    strength: 1,
    echo: 1,
    solid: 0,
  },
  glsl: `
float pulseCrest(vec2 uv, float t, float bwBase, float hwBase, float archH, float minBw) {
  float easeT = 1.0 - pow(1.0 - t, 2.2);
  float y0 = mix(-0.82, 0.76, easeT);
  float hw = hwBase * mix(1.0, 0.68, easeT);
  float xNorm = clamp(abs(uv.x) / max(hw, 0.01), 0.0, 1.0);
  // Subtle pointed upward peak in the centre to echo the aggressive chevron silhouette.
  float arch = y0 + archH * mix(1.0 - xNorm * xNorm, 1.0 - xNorm, 0.45) - archH * 0.45;
  float env = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.64, 1.0, t));
  float taper = sqrt(max(0.0, 1.0 - xNorm * xNorm));
  float bw = bwBase * env * taper;
  if (bw < minBw) return 1.0;
  return max(abs(uv.y - arch) - bw, abs(uv.x) - hw);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float beats = max(1.0, floor(p_beats + 0.5));
  float bt = fract(U * beats);
  float str = clamp(p_strength, 0.0, 2.5);
  if (str < mix(0.04, 0.16, S) || min(SIZE.x, SIZE.y) < 0.14) return vec4(0.0);
  float minBw = mix(0.003, 0.018, S);

  // Main "lub" crest sweeps from feet to shoulders over the first 74% of the beat.
  float t1 = bt / 0.74;
  float active1 = step(bt, 0.74);
  float bw1 = (0.060 + 0.056 * str) * active1;
  float hw1 = min(0.90, 0.68 + 0.11 * str);
  float d1 = active1 > 0.5 ? pulseCrest(uv, clamp(t1, 0.0, 1.0), bw1, hw1, 0.28, minBw) : 1.0;

  // Tighter "dub" heartbeat echo right behind the main crest.
  float bt2 = bt - 0.16;
  float t2 = bt2 / 0.60;
  float active2 = step(0.0, bt2) * step(bt2, 0.60) * step(0.2, p_echo);
  float bw2 = (0.034 + 0.032 * str) * p_echo * active2;
  float hw2 = min(0.84, 0.58 + 0.09 * str);
  float d2 = active2 > 0.5 ? pulseCrest(uv, clamp(t2, 0.0, 1.0), bw2, hw2, 0.22, minBw) : 1.0;

  float d = min(d1, d2);
  if (d > 0.9) return vec4(0.0);
  float body = fillw(d, 0.35);
  float edgeFade = (1.0 - smoothstep(0.86, 1.0, abs(uv.x))) * (1.0 - smoothstep(0.86, 1.0, abs(uv.y)));

  // Soft trailing energy wake directly beneath the rising crest on glowing themes.
  float easeT1 = 1.0 - pow(1.0 - clamp(t1, 0.0, 1.0), 2.2);
  float yHead = mix(-0.82, 0.76, easeT1);
  float wakeY = clamp((yHead - uv.y) / 0.48, 0.0, 1.0);
  float wakeEnv = active1 * smoothstep(0.0, 0.15, t1) * (1.0 - smoothstep(0.65, 1.0, t1));
  float wake = (1.0 - S) * EDGE * 0.28 * str * wakeEnv * step(uv.y, yHead) * (1.0 - wakeY) * (1.0 - smoothstep(0.0, hw1 * 0.85, abs(uv.x))) * edgeFade;

  float glowA = (1.0 - S) * EDGE * (0.45 + 0.2 * str) * halo(max(d, 0.0), 0.18 + 0.08 * str) * edgeFade;
  float cover = max(body, max(glowA, wake));

  // Hot c1 core inside the main crest, c0 body, c2 on the secondary echo.
  float isMain = step(d1, d2 + 0.001);
  float coreMask = 1.0 - smoothstep(-max(bw1, 0.01) * 0.7, 0.0, d1);
  vec3 fillRgb = mix(mix(c0, c2, 0.45), mix(c0, c1, 0.55 + 0.4 * coreMask), isMain);
  float inkD = d * max(1.3, 0.10 / max(bw1, 0.02));
  vec3 rgb = mix(c0, inked(fillRgb, inkD), clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * A crisp upward chevron (`^`) that rises past the shoulders to read immediately as "attack up".
 */
export const upChevron = defineShape({
  name: 'attack-up-chevron',
  about:
    'A sharp upward chevron arrow: c1 bright top ridge, c0 main body, c2 lower bevel. Scales cleanly to zero at both ' +
    'ends of its rise.',
  params: {
    thick: 0.36,
    width: 0.54,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  if (min(SIZE.x, SIZE.y) < 0.05) return vec4(0.0);
  vec2 q = vec2(abs(uv.x), uv.y);
  float halfW = clamp(p_width, 0.22, 0.60);
  float band = min(0.55, max(p_thick, PIXEL * 2.0));
  // Centre vertically inside the quad so both the apex and the bottom tips stay well inside the border.
  float top = 0.5 * (halfW + band);

  // Exact Euclidean SDF of a bold 45-degree upward chevron.
  float dTop = (q.x + q.y - top) * 0.70710678;
  float dBot = ((top - band) - (q.x + q.y)) * 0.70710678;
  float dSide = q.x - halfW;
  float d = max(max(dTop, dBot), dSide);

  float body = fillw(d, 0.40);
  float edgeFade = (1.0 - smoothstep(0.76, 0.94, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.94, abs(uv.y)));
  float glowA = (1.0 - S) * EDGE * 0.55 * halo(max(d, 0.0), 0.22) * edgeFade;
  float cover = max(body, glowA);

  // Upper crest glows hot c1, body is c0, lower bevel dips to c2 for contrast on light backgrounds.
  float ridge = clamp((q.x + q.y - (top - band)) / max(band, 0.01), 0.0, 1.0);
  vec3 fillRgb = mix(c2, c0, smoothstep(0.0, 0.42, ridge));
  fillRgb = mix(fillRgb, c1, smoothstep(0.55, 1.0, ridge) * 0.75);
  // Thin crisp ink outline in toon so the bright chevron colour fills the arrow cleanly.
  vec3 rgb = mix(c0, inked(fillRgb, d * 1.65), clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
