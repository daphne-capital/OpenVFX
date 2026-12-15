// Shapes for ambient.fruit-pyramid-stall: wooden stall board, stacked pomelo pyramid settling with soft thuds, and board thud ring.
import { defineShape } from '../core/define.ts';

/**
 * Flat perspective wooden market stall board with plank seams, side bevel edge, corner tacks and fruit contact shadow.
 * c0: wood plank body (secondary); c1: sunlit edge bevel & wood grain highlights (accent); c2: warm bounce glow (primary).
 */
export const stallWoodBoard = defineShape({
  name: 'stall-wood-board',
  about:
    'A flat wooden market stall board with bevelled rim, plank lines and fruit contact shading: c0 wood body, c1 bevel & grain, c2 warm fruit glow.',
  params: {
    /** Vertical thud dip as fruit settle onto the board (0..1.5). */
    dip: 0,
    /** Contact shadow & warm bounce strength once fruit have landed (0..1). */
    settled: 0,
    /** Solid open/close scale (0..1). */
    open: 1,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft translucent glow. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= mix(0.02, 0.16, S)) return vec4(0.0);

  vec2 p = (uv - vec2(0.0, -0.10 * clamp(p_dip, 0.0, 1.5))) / max(op, 0.05);
  // Perspective trapezoidal/bevelled wooden board slab with thick front lip.
  float taper = 0.86 - 0.10 * clamp(p.y, -0.6, 0.6);
  vec2 qTop = abs(p - vec2(0.0, 0.06)) - vec2(taper, 0.42);
  float dTop = length(max(qTop, vec2(0.0))) + min(max(qTop.x, qTop.y), 0.0) - 0.08;
  vec2 qLip = abs(p - vec2(0.0, -0.18)) - vec2(0.84, 0.24);
  float dLip = length(max(qLip, vec2(0.0))) + min(max(qLip.x, qLip.y), 0.0) - 0.06;
  float d = min(dTop, dLip) * op;

  float body = fill(d);
  float onTop = 1.0 - smoothstep(-0.02, 0.02, dTop);

  // Plank seams & subtle wood grain along the board face in c1 (accent).
  float plankSeam = 1.0 - smoothstep(0.015, 0.045, abs(fract((p.y + 0.35) * 2.4) - 0.5) / 2.4);
  float grain = 0.5 + 0.5 * sin(p.x * 9.0 + sin(p.y * 16.0) * 0.6);
  float frontRim = 1.0 - smoothstep(0.0, mix(0.08, 0.06, S), abs(p.y + 0.34));
  // Subtle corner brass pins on the board corners.
  vec2 pinP = abs(p - vec2(0.0, 0.06)) - vec2(0.74, 0.26);
  float pins = 1.0 - smoothstep(0.03, 0.055, length(pinP));

  // Circular fruit contact shadow & warm bounce ring in the middle of the board once fruit settle.
  float rPool = length(vec2(p.x * 0.85, (p.y - 0.06) * 1.9));
  float shadowPool = (1.0 - smoothstep(0.42, 0.72, rPool)) * clamp(p_settled, 0.0, 1.0) * onTop;
  float bounceRing = (1.0 - smoothstep(0.0, 0.22, abs(rPool - 0.54))) * clamp(p_settled, 0.0, 1.0) * onTop;

  vec3 col = mix(c0 * 0.72, c0, onTop);
  col = mix(col, c0 * 0.58, shadowPool * 0.62);
  col = mix(col, c1, clamp(frontRim * 0.62 + plankSeam * 0.34 * onTop + grain * 0.14 * onTop + pins * 0.85, 0.0, 1.0));
  col = mix(col, c2, clamp(bounceRing * 0.55, 0.0, 1.0));

  float boxMask = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));
  float haloA = (1.0 - S) * EDGE * 0.26 * halo(max(d, 0.0), 0.14) * boxMask * op;
  float cover = max(body, haloA);
  vec3 bodyInked = inked(col, d);
  vec3 finalRgb = mix(c2, bodyInked, clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * Heavy pomelos settling into a touching base ring and optional stacked upper tiers (1..3 tiers),
 * each fruit dropping with a squash-and-rebound thud and showing glossy citrus highlight and top stem calyx.
 * c0: plump pomelo rind (primary); c1: glossy sunlit highlight (core); c2: stem leaf crown & warm rim (accent).
 */
export const pomeloPyramid = defineShape({
  name: 'pomelo-pyramid',
  about:
    'A touching ring and stacked tiers of heavy pomelos settling with squash-and-rebound thuds: c0 fruit rind, c1 sunlit gloss, c2 stem leaves & rim.',
  params: {
    /** Number of tiers stacked (1 = base ring of 4, 2 = +2 mid fruit, 3 = +1 capstone; rounded). */
    tiers: 2,
    /** Individual fruit plumpness scale (0.72..1.32). */
    fruitSize: 1,
    /** Squash/bounce intensity on landing (0.3..1.8). */
    thud: 1,
    /** Stacking timeline progress 0..1 (drops sequentially over 0..0.68, holds steady). */
    progress: 1,
    /** Solid exit scale (0..1). */
    open: 1,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft translucent glow. */
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= mix(0.02, 0.16, S)) return vec4(0.0);

  vec2 p = (uv * 1.26) / max(op, 0.05);
  float tiers = clamp(floor(p_tiers + 0.5), 1.0, 3.0);
  float fR = 0.265 * clamp(p_fruitSize, 0.7, 1.35);
  float thudAmt = clamp(p_thud, 0.25, 1.8);
  float prog = clamp(p_progress, 0.0, 1.0);

  // Up to 7 pomelos drawn back-to-front:
  // 0..3: touching 4-fruit perspective base ring (back, left, right, front); 4..5: tier 2 mid pair; 6: tier 3 capstone!
  float total = tiers < 1.5 ? 4.0 : (tiers < 2.5 ? 6.0 : 7.0);

  float dMin = 10.0;
  vec3 bestCol = c0;
  float hasHit = 0.0;

  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    if (fi < total) {
      vec2 rest = vec2(0.0, -0.42);
      float t0 = 0.0;
      float depthScale = 1.0;
      if (i == 0) { rest = vec2(0.00, -0.22); t0 = 0.02; depthScale = 0.90; }
      else if (i == 1) { rest = vec2(-0.44, -0.38); t0 = 0.08; depthScale = 0.98; }
      else if (i == 2) { rest = vec2(0.44, -0.38); t0 = 0.14; depthScale = 0.98; }
      else if (i == 3) { rest = vec2(0.00, -0.48); t0 = 0.20; depthScale = 1.05; }
      else if (i == 4) { rest = vec2(-0.24, -0.02); t0 = 0.29; depthScale = 0.98; }
      else if (i == 5) { rest = vec2(0.24, -0.02); t0 = 0.36; depthScale = 0.98; }
      else if (i == 6) { rest = vec2(0.00, 0.34); t0 = 0.44; depthScale = 1.02; }

      float loc = clamp((prog - t0) / 0.22, 0.0, 1.0);
      if (loc > 0.01) {
        // Fall phase (0..0.48): drop smoothly onto rest; Thud squash-rebound (0.48..1.0): damped bounce!
        float fallT = clamp(loc / 0.48, 0.0, 1.0);
        float dropY = (1.0 - fallT * fallT) * (0.34 + 0.10 * thudAmt);
        float post = clamp((loc - 0.48) / 0.52, 0.0, 1.0);
        float squashWave = sin(post * 6.2831853 * 1.25) * exp(-post * 3.8) * 0.16 * thudAmt * step(0.48, loc);

        float rad = fR * depthScale * smoothstep(0.0, 0.22, loc);
        vec2 sc = vec2(1.0 + squashWave, 1.0 - squashWave);
        vec2 pos = rest + vec2(0.0, dropY - squashWave * rad * 0.7);
        vec2 q = (p - pos) / sc;
        // Plump pomelo silhouette: full belly, gently tapered crown.
        float crownTaper = 1.0 + 0.12 * clamp(q.y / max(rad, 0.05), 0.0, 1.0);
        float dFruit = (length(vec2(q.x * crownTaper, q.y * 1.05)) - rad) * op;

        // Crisp stem calyx leaf tuft perched at the top of each pomelo.
        vec2 leafQ = q - vec2(0.0, rad * 0.94);
        float dLeaf = (length(vec2(leafQ.x * 0.65, leafQ.y * 1.40)) - rad * 0.28) * op;
        float dk = min(dFruit, dLeaf);

        // Front-to-back painterly overwrite with crisp per-fruit separation seam so touching pomelos stay distinct.
        float inside = step(dk, 0.008);
        if (dk < dMin || inside > 0.5) {
          dMin = min(dMin, dk);
          if (inside > 0.5 || hasHit < 0.5) {
            float isLeaf = step(dLeaf, dFruit - 0.002);
            vec2 n = q / max(rad, 0.05);
            float shade = clamp(dot(n, normalize(vec2(-0.45, 0.65))) * 0.5 + 0.58, 0.0, 1.0);
            float spec = 1.0 - smoothstep(0.08, mix(0.34, 0.24, S), length(n - vec2(-0.34, 0.38)));
            float rimA = smoothstep(0.64, 0.96, length(n)) * smoothstep(-0.2, 0.65, n.y);
            float depthDim = i == 0 ? 0.80 : (i < 3 ? 0.92 : 1.0);

            vec3 rind = mix(c0 * 0.72, c0, mix(shade, step(0.36, shade) * 0.32 + 0.68, S)) * depthDim;
            rind = mix(rind, c2, clamp(rimA * 0.52, 0.0, 1.0));
            rind = mix(rind, c1, mix(spec * 0.88, step(0.42, spec) * 0.92, S));
            vec3 itemCol = mix(rind, c2, isLeaf * 0.95);
            // Draw individual fruit contour seam where front pomelos overlap back pomelos!
            itemCol = inked(itemCol, dk * 1.15);
            if (inside > 0.5) {
              bestCol = itemCol;
              hasHit = 1.0;
            } else if (hasHit < 0.5) {
              bestCol = itemCol;
            }
          }
        }
      }
    }
  }

  if (dMin > 5.0) return vec4(0.0);
  float body = fill(dMin);
  float boxMask = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));
  float haloA = (1.0 - S) * EDGE * 0.34 * halo(max(dMin, 0.0), 0.14) * boxMask * op;
  float cover = max(body, haloA);
  vec3 bodyInked = inked(bestCol, dMin);
  vec3 finalRgb = mix(c0, bodyInked, clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * Elliptical thud ripple expanding across the wooden stall board as the pomelo ring settles, thinning cleanly to 0.
 * c0: main ripple band (accent); c1: bright inner crest (core); c2: warm outer rim (primary).
 */
export const boardThudRing = defineShape({
  name: 'board-thud-ring',
  about:
    'An elliptical thud shockwave ring spreading across a market board and thinning away: c0 band, c1 bright crest, c2 warm rim.',
  params: {
    /** Outer ellipse radius in uv units (0.25..0.88). */
    radius: 0.65,
    /** Ring thickness in uv units, thinning cleanly to 0. */
    width: 0.14,
    /** 1 for flat/opaque styles (fx.look.solid > 0), 0 for soft translucent glow. */
    solid: 0,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float w = max(p_width, 0.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minW = mix(0.004, max(0.028, 0.72 * px), S);
  if (w <= minW) return vec4(0.0);

  float r = length(uv);
  float d = abs(r - clamp(p_radius, 0.15, 0.88)) - w * 0.5;
  float body = fill(d);

  float t = clamp((r - (p_radius - w * 0.5)) / max(w, 0.01), 0.0, 1.0);
  vec3 col = mix(c1, c0, smoothstep(0.15, 0.65, t));
  col = mix(col, c2, smoothstep(0.65, 0.95, t));

  float boxMask = 1.0 - smoothstep(0.86, 0.99, r);
  float haloA = (1.0 - S) * EDGE * 0.48 * halo(max(d, 0.0), w * 1.4 + 0.05) * boxMask;
  float cover = max(body, haloA);
  float inkD = d * max(1.0, 0.10 / max(w, 0.02));
  vec3 bodyInked = inked(col, inkD);
  vec3 finalRgb = mix(c0, bodyInked, clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
