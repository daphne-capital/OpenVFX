// Whole-screen speed-line shapes for screen.speed-lines (fx.post).
// uv spans -1..1 across the screen; (uv - ANCHOR) * vec2(ASPECT, 1.0) gives round, anchor-centred coordinates.
// Every animated term reads U (0..1 per layer period) with whole-number cycles so the reactive loop is seamless.
import { defineShape } from '../core/define.ts';

/**
 * Thin, tapered speed streaks appearing around the screen edges and rushing outward from ANCHOR (mode 0)
 * or streaming sideways across the top and bottom edges (mode 1). The middle stays clear.
 */
export const speedStreaks = defineShape({
  name: 'speed-streaks',
  about: 'Thin tapered motion streaks rushing outward from the centre or sideways around a clear middle.',
  params: {
    density: 44,
    mode: 0,
    clear: 0.62,
    length: 0.45,
    width: 0.012,
    fill: 0.72,
    cycles: 3,
    layer: 0,
    px: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float hard = step(0.5, p_px);
  float lay = floor(p_layer + 0.5);
  float cyc = floor(p_cycles + 0.5);
  float seedBase = fract(PLAY * 23.17 + lay * 0.371);

  float streak = 0.0;
  float coreHit = 0.0;
  float clearMask = 0.0;
  float edgeDist = 1.0;
  float edgeW = 0.01;
  float toon = (1.0 - hard) * step(EDGE, 0.2);

  if (p_mode < 0.5) {
    // Radial mode: thin streaks spawn near the clear radius and rush outward past the screen edges.
    float r = length(q);
    float ang = atan(q.y, q.x);
    float n = max(8.0, floor(p_density + 0.5));
    float cell = 6.2831853 / n;
    float idx = floor(ang / cell + 0.5);
    float id = mod(idx, n);

    // Per-lane deterministic hashes (wrapped to small range for GPU precision).
    vec2 hk = vec2(id * 0.137 + seedBase, lay * 1.73 + 0.41);
    float hExist = hash21(hk);
    float hPhase = hash21(hk + vec2(3.1, 7.3));
    float hJitter = hash21(hk + vec2(11.7, 2.9)) - 0.5;
    float hLen = hash21(hk + vec2(5.9, 13.1));
    float hStart = hash21(hk + vec2(17.3, 4.7));

    float shown = step(hExist, clamp(p_fill, 0.0, 1.0));
    float ca = (idx + hJitter * 0.52) * cell;
    vec2 rad = vec2(cos(ca), sin(ca));
    vec2 tanv = vec2(-rad.y, rad.x);

    // Exact perpendicular distance to the streak ray (uniform crisp width, never fat wedges).
    float dPerp = abs(dot(q, tanv));
    float along = dot(q, rad);

    // Progress along the streak's brief outward rush (each lasts a few frames, then rests so no spot strobes >2 Hz).
    float rawProg = cyc > 0.5 ? fract(U * cyc + hPhase) : fract(hPhase) * 0.5;
    float duty = 0.72;
    float prog = clamp(rawProg / duty, 0.0, 1.0);
    float inDuty = cyc > 0.5 ? step(rawProg, duty) : 1.0;
    float maxReach = length(vec2(ASPECT, 1.0));
    float startR = p_clear * (0.86 + 0.36 * hStart);
    float len = max(0.08, p_length * (0.55 + 0.75 * hLen));
    float headR = mix(startR + len * 0.25, maxReach + len, prog);
    float tailR = headR - len;

    float s = (along - tailR) / max(len, 1e-4);
    float inSpan = inDuty * step(0.0, s) * step(s, 1.0);
    // Needle-sharp tail tapering up toward a bright darting head.
    float taper = smoothstep(0.0, 0.72, s) * (1.0 - smoothstep(0.78, 1.0, s));
    float lifeEnv = cyc > 0.5 ? (smoothstep(0.0, 0.14, prog) * (1.0 - smoothstep(0.78, 1.0, prog))) : 0.78;

    float w = max(p_width * (mix(0.35, 0.18, toon) + 0.95 * taper) * mix(1.0, lifeEnv, toon), hard > 0.5 ? 0.55 * PIXEL : 0.0018);
    float cov = hard > 0.5 ? step(dPerp, w) : stroke(dPerp, w);
    float softGlow = (1.0 - hard) * EDGE * 0.35 * halo(max(dPerp - w, 0.0), w * 2.1 + 0.008);
    streak = shown * inSpan * mix(lifeEnv * (0.35 + 0.65 * taper), 1.0, toon) * max(cov, softGlow);
    coreHit = smoothstep(0.45, 0.92, s) * cov;
    clearMask = smoothstep(p_clear * 0.82, p_clear * 1.12, r);
    edgeDist = dPerp - w;
    edgeW = w;
  } else {
    // Sideways mode: horizontal motion streaks zipping past across the screen around a clear middle zone.
    float n = max(12.0, floor(p_density * 0.92 + 0.5));
    float spanY = 2.0;
    float cellY = spanY / n;
    float idx = floor((q.y + 1.0) / cellY);
    float id = mod(idx, n + 4.0);

    vec2 hk = vec2(id * 0.193 + seedBase, lay * 2.17 + 0.63);
    float hExist = hash21(hk);
    float hPhase = hash21(hk + vec2(4.3, 6.7));
    float hJitter = hash21(hk + vec2(8.9, 1.3)) - 0.5;
    float hLen = hash21(hk + vec2(12.1, 9.7));

    float shown = step(hExist, clamp(p_fill * 1.15, 0.0, 1.0));
    float cy = -1.0 + (idx + 0.5 + hJitter * 0.52) * cellY;
    float dPerp = abs(q.y - cy);

    float rawProg = cyc > 0.5 ? fract(U * cyc + hPhase) : fract(hPhase) * 0.5;
    float duty = 0.58;
    float prog = clamp(rawProg / duty, 0.0, 1.0);
    float inDuty = cyc > 0.5 ? step(rawProg, duty) : 1.0;
    float halfX = ASPECT + 0.15;
    float len = max(0.18, p_length * (0.85 + 0.95 * hLen));
    // Stream rapidly across the frame around the clear gameplay corridor.
    float headX = mix(-halfX, halfX + len, prog);
    float tailX = headX - len;

    float s = (q.x - tailX) / max(len, 1e-4);
    float inSpan = inDuty * step(0.0, s) * step(s, 1.0);
    float taper = smoothstep(0.0, 0.72, s) * (1.0 - smoothstep(0.78, 1.0, s));
    float lifeEnv = cyc > 0.5 ? (smoothstep(0.0, 0.08, prog) * (1.0 - smoothstep(0.88, 1.0, prog))) : 0.78;

    float w = max(p_width * (mix(0.35, 0.18, toon) + 0.95 * taper) * mix(1.0, lifeEnv, toon), hard > 0.5 ? 0.55 * PIXEL : 0.0018);
    float cov = hard > 0.5 ? step(dPerp, w) : stroke(dPerp, w);
    float softGlow = (1.0 - hard) * EDGE * 0.35 * halo(max(dPerp - w, 0.0), w * 2.1 + 0.008);
    streak = shown * inSpan * mix(lifeEnv * (0.35 + 0.65 * taper), 1.0, toon) * max(cov, softGlow);
    coreHit = smoothstep(0.45, 0.92, s) * cov;
    // Keep an elliptical central gameplay corridor clear while packing top, bottom and side edges.
    float ellip = length(vec2(q.x * 0.66, q.y * 1.18));
    clearMask = smoothstep(p_clear * 0.72, p_clear * 1.08, ellip);
    edgeDist = dPerp - w;
    edgeW = w;
  }

  float a = clamp(streak * clearMask, 0.0, 1.0);
  vec3 shaft = mix(c0, c2, (1.0 - lay) * 0.52);
  vec3 rgb = mix(shaft, c1, coreHit);
  // Crisp anime ink rim on geometric needle edge in toon themes so bright streaks read sharply on light scenes too.
  if (toon > 0.5) {
    float inkD = edgeDist * max(1.0, 0.14 / max(edgeW, 1e-4));
    rgb = inked(rgb, inkD);
  }
  return vec4(rgb, a);
}`,
});

/**
 * Slight directional blur tint around the screen edges at high speed, leaving the centre clear.
 * c0 is the main edge wash colour, c1 its lighter directional highlight.
 */
export const speedEdgeTint = defineShape({
  name: 'speed-edge-tint',
  about: 'A slight directional motion-blur tint around the screen edges with a clear centre.',
  params: {
    clear: 0.62,
    strength: 0.32,
    mode: 0,
    cycles: 2,
  },
  glsl: `vec4 shape(vec2 uv) {
  if (p_strength <= 0.002) return vec4(0.0);
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float cyc = floor(p_cycles + 0.5);

  float edge = 0.0;
  float blurGrain = 0.5;
  if (p_mode < 0.5) {
    float r = length(q);
    float maxR = length(vec2(ASPECT, 1.0));
    edge = smoothstep(p_clear * 0.85, maxR * 1.05, r);
    // Subtle radial streak grain inside the edge wash so it reads as motion blur rather than a flat vignette.
    float ang = atan(q.y, q.x);
    vec2 dir = vec2(cos(ang), sin(ang));
    blurGrain = vnoise(dir * 14.0 + vec2(PLAY * 7.1, cyc > 0.5 ? sin(U * 6.2831853 * cyc) * 0.35 : 0.0));
  } else {
    float ellip = length(vec2(q.x * 0.45, q.y));
    edge = smoothstep(p_clear * 0.72, 1.12, ellip);
    blurGrain = vnoise(vec2(q.y * 16.0 + PLAY * 5.3, cyc > 0.5 ? cos(U * 6.2831853 * cyc) * 0.35 : 0.0));
  }

  float a = clamp(edge * edge * p_strength * (0.75 + 0.5 * blurGrain), 0.0, 0.72);
  vec3 rgb = mix(c0, c1, blurGrain * 0.45 * edge);
  return vec4(rgb, a);
}`,
});
