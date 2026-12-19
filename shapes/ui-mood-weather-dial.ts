// Shapes for the Mood Weather Dial: a rounded backing card, a knurled brass dial face with equal-turn
// weather icon stops (sun, cloud, rain), and a faceted compass pointer needle.
// All GLSL is WGSL-portable (no break/continue/while/switch/discard, loops <= 8 steps, guarded math).
import { defineShape } from '../core/define.ts';

/** Soft rounded backing card with a subtle bevel border, recessed dial seat and four corner studs. */
export const moodDialCard = defineShape({
  name: 'mood-dial-card',
  about:
    'A rounded square backing card: c0 main card tone, c1 recessed circular dial well, c2 top-left bevel catchlight and corner pins.',
  params: {
    /** Half-size of the rounded card in uv units. */
    radius: 0.86,
    /** Corner rounding radius in uv units. */
    corner: 0.2,
    /** Radius of the recessed circular seat for the dial in uv units. */
    well: 0.64,
    /** 1 for flat themes (no translucent halo), 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - (b - vec2(r));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius, 0.05);
  float cr = min(p_corner, R * 0.48);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float dCard = sdRoundBox(uv, vec2(R), cr);
  // Crisp architectural edge even in soft themes so the UI card never looks like a fuzzy blob on light backdrops.
  float body = fillw(dCard, 0.22);

  // Subtle tactile diagonal lighting across the soft card face (keeps full c0 hue for recolouring).
  float grad = clamp(0.5 - 0.28 * (uv.x / R) + 0.36 * (uv.y / R), 0.0, 1.0);
  vec3 col = mix(c0 * 0.54, c0 * 0.82, grad);

  // Crisp outer rim chamfer for tactile depth on both dark and light backdrops.
  float rimW = max(0.02, 0.75 * PIXEL);
  float outerRim = fillw(abs(dCard + 0.018) - rimW * 0.5, 0.16) * body;
  float topLeft = smoothstep(-0.35, 0.45, -uv.x + uv.y);
  col = mix(col, mix(c0 * 0.36, mix(c0, c2, 0.38), topLeft), outerRim * 0.75);

  // Inner bevel trim inset from the card edge, carrying a clean c1 accent inlay.
  float bevelW = max(0.032, 0.9 * PIXEL);
  float dBevel = abs(dCard + 0.068) - bevelW * 0.5;
  float bevel = fillw(dBevel, 0.18) * body;
  col = mix(col, mix(c1 * 0.92, c2, 0.35 * topLeft), bevel * 0.88);

  // Recessed circular dial well in the centre of the card.
  float wellR = min(p_well, R * 0.92);
  float dWell = length(uv) - wellR;
  float inWell = fillw(dWell, 0.24) * body;
  float wellShade = clamp(0.5 + 0.35 * (uv.x / max(wellR, 0.05)) - 0.35 * (uv.y / max(wellR, 0.05)), 0.0, 1.0);
  col = mix(col, mix(c1 * 0.62, c1 * 0.92, wellShade), inWell * 0.90);

  // Crisp accent collar ring around the recessed well.
  float lipW = max(0.038, 1.0 * PIXEL);
  float lip = stroke(dWell, lipW) * body;
  col = mix(col, mix(c1, c2, 0.28 * (1.0 - topLeft)), lip * 0.92);

  // Four neat mounting pins near the rounded corners.
  float pinOff = R - cr * 0.62;
  vec2 pinPos = abs(uv) - vec2(pinOff);
  float dPin = length(pinPos) - max(0.044, 1.0 * px);
  float pin = fillw(dPin, 0.14) * body;
  col = mix(col, mix(c1, c2, 0.5), pin * 0.92);

  float a = max(body, (1.0 - S) * EDGE * 0.14 * halo(max(dCard, 0.0), 0.09));
  return vec4(inked(col, dCard), a);
}`,
});

/** Round brass dial face with knurled bezel, equal-turn detent notches and weather stop icons (sun, cloud, rain). */
export const moodDialFace = defineShape({
  name: 'mood-dial-face',
  about:
    'A round brass dial with knurled bezel and equal-turn weather stop icons: c0 brass bezel and face, c1 weather icons and active stop accent, c2 hot gleam and click highlight.',
  params: {
    /** Outer radius of the dial in uv units. */
    radius: 0.84,
    /** Bezel thickness as a share of radius. */
    bezel: 0.16,
    /** Number of equal-turn icon stops (2 to 6). */
    detents: 3,
    /** Current pointer angle in radians (0 is +x, PI/2 is top). */
    angle: 1.5707963,
    /** Click-arrival highlight pulse, 0..1. */
    pulse: 0,
    /** Click glow strength multiplier, 0.2..2. */
    glow: 1,
    /** 1 for flat themes (opaque, crisp), 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
// Sun icon SDF in local -1..1 space: warm disc plus 8 short radial rays.
float sdSunIcon(vec2 p) {
  float r = length(p);
  float disc = r - 0.39;
  float ang = atan(p.y, p.x);
  float sector = 0.78539816; // TAU / 8
  float aFold = abs(mod(ang + sector * 0.5, sector) - sector * 0.5);
  vec2 q = vec2(cos(aFold), sin(aFold)) * r;
  vec2 seg = q - vec2(clamp(q.x, 0.56, 0.94), 0.0);
  float rays = length(seg) - 0.105;
  return min(disc, rays);
}

// Cloud icon SDF in local -1..1 space: three rounded puffs over a flat base.
float sdCloudIcon(vec2 p) {
  float cL = length(p - vec2(-0.36, -0.06)) - 0.35;
  float cM = length(p - vec2(0.0, 0.15)) - 0.43;
  float cR = length(p - vec2(0.38, -0.06)) - 0.32;
  vec2 bq = abs(p - vec2(0.01, -0.22)) - vec2(0.38, 0.18);
  float base = length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0);
  return min(min(cL, cM), min(cR, base));
}

// Exact teardrop SDF (uneven capsule: round bulb at bottom tapering smoothly to a pointed tip).
float sdDrop(vec2 p, float sc) {
  vec2 q = p / max(sc, 1e-4);
  q.x = abs(q.x);
  q.y += 0.18;
  float r1 = 0.36;
  float r2 = 0.035;
  float h = 0.68;
  float b = (r1 - r2) / h;
  float a = sqrt(max(1.0 - b * b, 1e-4));
  float k = dot(q, vec2(-b, a));
  float d = 0.0;
  if (k < 0.0) {
    d = length(q) - r1;
  } else if (k > a * h) {
    d = length(q - vec2(0.0, h)) - r2;
  } else {
    d = dot(q, vec2(a, b)) - r1;
  }
  return d * sc;
}

// Rain icon SDF in local -1..1 space: three clean falling raindrops.
float sdRainIcon(vec2 p) {
  float d1 = sdDrop(p - vec2(0.0, 0.30), 0.72);
  float d2 = sdDrop(p - vec2(-0.38, -0.26), 0.68);
  float d3 = sdDrop(p - vec2(0.38, -0.26), 0.68);
  return min(d1, min(d2, d3));
}

// Shortest angular distance in 0..PI.
float angDist(float a, float b) {
  float d = mod(a - b + 3.14159265, 6.2831853) - 3.14159265;
  return abs(d);
}

vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  const float TOP = 1.5707963;
  float S = clamp(p_solid, 0.0, 1.0);
  float R = max(p_radius, 0.1);
  float bezW = clamp(p_bezel, 0.06, 0.34) * R;
  float innerR = max(R - bezW, R * 0.45);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float dOuter = r - R;
  // Crisp machined brass silhouette even on soft themes.
  float body = fillw(dOuter, 0.2);

  // Turned brass bezel: brushed sheen + subtle radial knurling ridges.
  float sheen = 0.5 + 0.5 * cos((ang - 2.35) * 2.0);
  float knurl = 0.5 + 0.5 * cos(ang * 24.0);
  vec3 brassRim = mix(c0 * 0.72, mix(c0, c2, 0.44), 0.38 + 0.52 * sheen);
  brassRim *= 0.90 + 0.14 * knurl;

  // Inner chamfer ring between bezel and face.
  float dInner = r - innerR;
  float inFace = fillw(dInner, 0.2);

  // Recessed brushed dial face: rich warm brass plate with clean separation from bezel and icons.
  float faceGrad = clamp(0.5 - 0.25 * (uv.x / innerR) + 0.3 * (uv.y / innerR), 0.0, 1.0);
  float radialBrush = 0.94 + 0.06 * cos(ang * 3.0 + r * 8.0);
  vec3 faceCol = mix(c0 * 0.55, c0 * 0.80, faceGrad) * radialBrush;

  // Fine concentric detent track ring inside the dial face.
  float trackR = innerR * 0.86;
  float trackW = max(0.018, 0.75 * PIXEL);
  float track = stroke(r - trackR, trackW) * inFace;
  faceCol = mix(faceCol, mix(c1, c2, 0.25), track * 0.72);

  vec3 col = mix(brassRim, faceCol, inFace);

  // Chamfer highlight line along the inner bezel step.
  float chamW = max(0.018, 0.75 * PIXEL);
  float cham = stroke(dInner, chamW) * body;
  col = mix(col, mix(c0 * 0.42, c2, 0.58 * (0.5 + 0.5 * cos(ang - 2.35))), cham * 0.88);

  // Equal-turn icon stops and detent sockets around the dial (2..6 stops).
  int count = int(clamp(floor(p_detents + 0.5), 2.0, 6.0));
  float stepAng = TURN / float(count);
  float iconRingR = innerR * 0.655;
  float iconScale = innerR * mix(0.26, 0.175, clamp((float(count) - 3.0) / 3.0, 0.0, 1.0));
  // A light backdrop can make core the darkest role. Use the brighter metal or gleam for the inset.
  vec3 gleam = mix(c2, c0, smoothstep(-0.08, 0.08, length(c0) - length(c2)));
  float notchR = R - bezW * 0.5;
  float notchSize = max(bezW * 0.28, 0.85 * px);

  for (int i = 0; i < 6; i++) {
    if (i < count) {
      float aStop = TOP - float(i) * stepAng;
      vec2 dir = vec2(cos(aStop), sin(aStop));

      // How close the pointer is to this stop: 1 when locked on, 0 elsewhere.
      float da = angDist(p_angle, aStop);
      float sel = 1.0 - smoothstep(stepAng * 0.10, stepAng * 0.34, da);
      float lit = clamp(sel * (0.68 + 0.55 * p_pulse * clamp(p_glow, 0.2, 2.0)), 0.0, 1.0);

      // Detent socket notch carved on the brass bezel rim.
      vec2 nPos = dir * notchR;
      float dNotch = length(uv - nPos) - notchSize * (1.0 + 0.25 * p_pulse * sel);
      float notchMask = fillw(dNotch, 0.12) * body;
      vec3 notchCol = mix(c1 * 0.9, c2, 0.38 + 0.62 * lit);
      col = mix(col, notchCol, notchMask);

      // Active stop circular medallion halo behind the weather icon.
      vec2 iPos = dir * iconRingR;
      float badgeR = iconScale * (1.22 + 0.07 * p_pulse * sel);
      float dBadge = length(uv - iPos) - badgeR;
      float badgeFill = fillw(dBadge, 0.12) * inFace;
      float badgeRing = stroke(dBadge, max(0.016 + 0.018 * lit, 0.75 * PIXEL)) * inFace;
      // Light the perimeter, not the symbol: the enamel behind the active glyph stays dark at peak pulse.
      float badgeHalo = (1.0 - S) * EDGE * halo(abs(dBadge), iconScale * 0.42) * inFace * sel;
      vec3 badgeCol = mix(c1 * 0.55, c1 * 0.16, sel);
      col = mix(col, badgeCol, badgeFill * (0.48 + 0.52 * sel));
      col = mix(col, mix(c1, c2, 0.48 * sel), badgeRing * (0.55 + 0.45 * sel));
      col = mix(col, mix(c1, c2, 0.55), clamp(badgeHalo * 0.5 * clamp(p_glow, 0.2, 2.0), 0.0, 0.75));

      // Crisp weather icon SDF (upright): 0 = Sun, 1 = Cloud, 2 = Rain.
      vec2 lp = (uv - iPos) / max(iconScale, 0.02);
      int kind = i - (i / 3) * 3;
      float dIcon = 1.0;
      if (kind == 0) {
        dIcon = sdSunIcon(lp);
      } else if (kind == 1) {
        dIcon = sdCloudIcon(lp);
      } else {
        dIcon = sdRainIcon(lp);
      }
      float dIconUv = dIcon * iconScale;
      // At three art pixels across, preserve the rays, flat cloud base and separated drops on the art grid.
      if (PIXEL > iconScale * 0.38 && PIXEL < innerR * 0.22) {
        vec2 cell = floor((uv - iPos) / max(PIXEL, 0.0001) + 0.5);
        vec2 q = abs(cell);
        if (kind == 0) {
          dIconUv = (q.x + q.y - 1.5) * PIXEL;
        } else if (kind == 1) {
          dIconUv = min(max(q.x - 1.5, q.y - 0.5), length(cell - vec2(0.0, 1.0)) - 0.5) * PIXEL;
        } else {
          dIconUv = (min(length(cell - vec2(0.0, 1.0)), length(vec2(q.x, cell.y) - vec2(1.0, -1.0))) - 0.5) * PIXEL;
        }
      }
      float outline = fillw(dIconUv - max(iconScale * 0.12, 0.55 * PIXEL), 0.05) * sel * inFace;
      col = mix(col, c1 * 0.05, outline);
      float iconFill = fillw(dIconUv, 0.05) * inFace;
      vec3 iconCol = mix(mix(c1, c2, 0.18), gleam * (1.0 + 0.26 * lit), sel);
      col = mix(col, iconCol, iconFill);
    }
  }

  // Centre brass pivot boss beneath the pointer needle.
  float bossR = innerR * 0.20;
  float dBoss = r - bossR;
  float bossMask = fillw(dBoss, 0.18) * body;
  vec3 bossCol = mix(c0 * 0.85, c2, 0.38 + 0.25 * sheen);
  col = mix(col, bossCol, bossMask);

  float a = max(body, (1.0 - S) * EDGE * 0.22 * halo(max(dOuter, 0.0), 0.09));
  return vec4(inked(col, dOuter), a);
}`,
});

/** Faceted compass/barometer pointer needle rotated by layer rot, pointing along +x. */
export const moodDialPointer = defineShape({
  name: 'mood-dial-pointer',
  about:
    'A faceted barometer pointer needle along +x with counterweight tail and pivot hub: c0 needle body, c1 bevel highlight and tip jewel, c2 centre brass hub.',
  params: {
    /** Tip reach along +x in uv units. */
    len: 0.74,
    /** Click pulse 0..1 brightening the tip jewel. */
    pulse: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
// Signed distance to a tapered symmetric pointer blade along x in [x0, x1] with half-widths w0..w1.
float sdTaper(vec2 p, float x0, float x1, float w0, float w1) {
  float span = max(x1 - x0, 1e-4);
  float t = clamp((p.x - x0) / span, 0.0, 1.0);
  float w = mix(w0, w1, t);
  float dx = max(x0 - p.x, p.x - x1);
  float dy = abs(p.y) - w;
  return max(dx, dy);
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float L = clamp(p_len, 0.35, 0.92);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Forward tapered needle from hub (x = 0) to crisp arrow tip (x = L).
  float dFwd = sdTaper(uv, 0.0, L, max(0.14, 1.25 * px), max(0.018, 0.65 * px));
  // Short rounded counterweight tail behind the hub.
  float dTail = sdTaper(uv, -0.26, 0.0, max(0.072, 0.9 * px), max(0.125, 1.15 * px));
  float dTailCap = length(uv - vec2(-0.26, 0.0)) - max(0.09, 1.0 * px);
  // Central pivot collar.
  float dHub = length(uv) - max(0.16, 1.25 * px);

  float dNeedle = min(min(dFwd, dTail), min(dTailCap, dHub));
  float body = fillw(dNeedle, 0.22);

  // Faceted bevel along y = 0: upper half catches light, lower half deeper shade, with crisp dark edge for contrast.
  float upper = smoothstep(-0.015, 0.015, uv.y);
  vec3 needleCol = mix(c0 * 0.76, mix(c0, c1, 0.36), upper);
  float edgeRim = fillw(abs(dNeedle + 0.015) - max(0.012, 0.55 * PIXEL), 0.14) * body;
  needleCol = mix(needleCol, c0 * 0.32, edgeRim * 0.65);

  // Tip highlight jewel near the pointer tip, flaring bright on each detent click.
  vec2 tipPos = vec2(L * 0.72, 0.0);
  float dJewel = length((uv - tipPos) * vec2(0.75, 1.35)) - max(0.052, 0.85 * px);
  float jewel = fillw(dJewel, 0.14) * body;
  needleCol = mix(needleCol, mix(c0, c1, 0.68 + 0.32 * p_pulse), jewel);

  // Brass centre hub cap + bright core rivet.
  float hubMask = fillw(dHub, 0.2);
  float rivetMask = fillw(length(uv) - max(0.062, 0.85 * px), 0.14);
  vec3 col = mix(needleCol, mix(c2 * 0.90, c1, 0.30 * upper), hubMask);
  col = mix(col, c1, rivetMask);

  float a = max(body, (1.0 - S) * EDGE * 0.35 * (0.35 + 0.65 * p_pulse) * halo(max(dNeedle, 0.0), 0.08));
  return vec4(inked(col, dNeedle), a);
}`,
});
