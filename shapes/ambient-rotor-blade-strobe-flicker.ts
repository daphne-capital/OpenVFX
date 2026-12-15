// Rotor Blade Strobe Flicker shapes: a low evening sun with warm horizon glow, a turning
// slender-bladed rotor shadow sweeping across the barley field bed, and three lush staggered rows
// of nodding golden barley stalks that visibly dim into dark blade shadow bands and lift back to gold.
//
// Every animated term reads U (0..1) with integer pass counts and a constant per-play phase so
// looping layers close seamlessly with zero seam jump.
import { defineShape } from '../core/define.ts';

/**
 * Low evening sun sitting above the barley horizon, subtly dimming and lifting as overhead rotor
 * blades cross the light. Soft themes draw a warm sunset bloom; flat themes draw a crisp warm cel
 * sun with a clean golden outer corona (no heavy eyeball ink ring).
 */
export const barleyEveningGlow = defineShape({
  name: 'barley-evening-glow',
  about:
    'A low evening sun over a barley field: c0 warm sunset aura, c1 bright low sun core, ' +
    'c2 golden horizon wash.',
  params: {
    /** Integer blade-pass sweeps per cycle (1..3) synchronizing subtle sun-flicker with the rotor. */
    passes: 1,
    /** Number of rotor blades (2..5). */
    blades: 3,
    /** Shadow dim depth (0.25..1). */
    depth: 0.72,
    /** Constant per-play phase offset 0..1. */
    phase: 0,
    /** Open/close scale 0..1. */
    open: 1,
    /** 1 for flat/opaque themes, 0 for soft bloom themes. */
    solid: 0,
  },
  thin: 'open',
  glsl: `
vec4 begOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float open = clamp(p_open, 0.0, 1.0);
  if (open <= 0.002) return vec4(0.0);

  float sc = mix(0.22, 1.0, open);
  float passes = floor(p_passes + 0.5);
  float blades = max(2.0, floor(p_blades + 0.5));
  float strobe = 0.5 + 0.5 * cos(TURN * (U * passes * blades + p_phase));
  float dim = 1.0 - 0.34 * clamp(p_depth, 0.0, 1.0) * strobe;

  float r = length(uv);
  float quadFade = 1.0 - smoothstep(0.80, 0.98, max(abs(uv.x), abs(uv.y)));

  // Inner low evening sun disc.
  float sunR = 0.30 * sc * (0.94 + 0.06 * dim);
  float dSun = r - sunR;
  float sunA = fill(dSun) * step(0.12, open);

  // Warm outer sunset disc corona in flat themes; luminous sunset bloom in soft themes.
  float coronaR = 0.50 * sc * (0.94 + 0.08 * dim);
  float dCorona = r - coronaR;
  float softHalo = EDGE * (0.62 * halo(max(dSun, 0.0), 0.34 * sc) + 0.32 * halo(max(dSun, 0.0), 0.56 * sc)) * dim * open;
  float flatCorona = fill(dCorona) * step(0.14, open);

  vec4 col = vec4(0.0);
  vec3 coronaRgb = mix(c0, c2, 0.45);
  col = begOver(vec4(coronaRgb, clamp(mix(softHalo, flatCorona, S) * quadFade, 0.0, 1.0)), col);
  vec3 sunRgb = mix(c0, c1, 0.55 + 0.42 * dim);
  col = begOver(vec4(sunRgb, clamp(sunA * quadFade, 0.0, 1.0)), col);

  return vec4(col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});

/**
 * Perspective ground shadow of the turning overhead rotor sweeping across the sunlit barley field:
 * slender, unmistakable turning rotor blade shadow spokes (c0 secondary) radiating from a compact
 * hub across a warm golden field bed (c1 primary, c2 accent).
 */
export const barleyRotorSweep = defineShape({
  name: 'barley-rotor-sweep',
  about:
    'Turning slender-bladed rotor shadow cast across a barley field: c0 shaded rotor blade spokes, ' +
    'c1 sunlit golden field bed, c2 warm sunset rim catchlight.',
  params: {
    /** Integer full shadow-sweep rotations per 2 s period (1..3). */
    passes: 1,
    /** Number of rotor blades casting slender shadow spokes (2..5). */
    blades: 3,
    /** Depth of the shaded rotor spoke bands (0.25..1). */
    depth: 0.72,
    /** Constant per-play phase offset 0..1. */
    phase: 0,
    /** Open/close scale 0..1. */
    open: 1,
    /** 1 for flat/opaque themes, 0 for soft shaded themes. */
    solid: 0,
  },
  thin: 'open',
  glsl: `
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float open = clamp(p_open, 0.0, 1.0);
  if (open <= 0.002) return vec4(0.0);

  float sc = mix(0.20, 1.0, open);
  vec2 q = uv / max(sc, 0.05);
  float r = length(vec2(q.x / 0.86, q.y / 0.76));
  float dDisc = (r - 1.0) * 0.72 * sc;
  float body = fill(dDisc) * step(0.10, open);
  float quadFade = 1.0 - smoothstep(0.84, 0.99, max(abs(uv.x), abs(uv.y)));

  // Slender turning rotor blade shadows (authentic ~24% angular width per blade, not fat pie slices!).
  float passes = floor(p_passes + 0.5);
  float blades = max(2.0, floor(p_blades + 0.5));
  float ang = atan(q.y, q.x);
  float spin = TURN * (U * passes + p_phase);
  float spokeWave = cos((ang - spin) * blades);

  // Blade shadow width tapers slightly near the outer tips for an authentic aircraft rotor look.
  float depth = clamp(p_depth, 0.2, 1.0);
  float thresh = 0.62 - 0.14 * depth + 0.12 * r;
  float shadeSoft = smoothstep(thresh - 0.18, thresh + 0.16, spokeWave);
  float shadeFlat = step(thresh, spokeWave);
  float inShade = mix(shadeSoft, shadeFlat, S);

  // Compact dark rotor hub shadow at the centre.
  float hub = 1.0 - smoothstep(0.08, 0.20, r);
  float shadeMask = clamp(max(inShade, hub * 0.85), 0.0, 1.0);

  // Warm sunlit golden barley ground dimmed deeply where the slender rotor blades pass over it!
  vec3 litGround = mix(c1, c2, 0.36 * smoothstep(0.30, 1.0, r));
  vec3 shadedGround = mix(litGround, c0 * mix(0.82, 0.44, depth), 0.65 + 0.35 * depth);
  vec3 rgb = mix(litGround, shadedGround, shadeMask);

  float softEdge = 1.0 - smoothstep(0.76, 1.0, r);
  float alpha = body * mix(0.46 + 0.46 * softEdge, 1.0, S) * quadFade;

  float inkD = dDisc * max(1.0, 0.08 / max(0.12 * sc, 1e-4));
  return vec4(inked(rgb, inkD), clamp(alpha, 0.0, 1.0));
}`,
});

/**
 * Three lush staggered rows of tall nodding golden barley stalks with plump bearded grain heads
 * and arched leaf blades. Clear diagonal rotor blade shadow bands sweep across the field in regular
 * passes, dimming each band of stalks deeply into shade before lifting it back to bright evening gold.
 */
export const barleyStalkRows = defineShape({
  name: 'barley-stalk-rows',
  about:
    'Three lush staggered rows of golden barley stalks swept by passing rotor blade shadows: c0 sunlit golden stalks, ' +
    'c1 shaded rotor-shadow stalks, c2 evening rim highlight on grain ears.',
  params: {
    /** Integer shadow sweep passes per 2 s period (1..3). */
    passes: 1,
    /** Number of rotor blades casting shadow bands across the rows (2..5). */
    blades: 3,
    /** How deeply each shadow pass dims the stalks (0.25..1). */
    depth: 0.72,
    /** Stalk height factor inside the quad (0.70..1.18). */
    height: 1.0,
    /** Constant per-play phase offset 0..1. */
    phase: 0,
    /** Open/close scale 0..1. */
    open: 1,
    /** 1 for flat/opaque themes, 0 for soft shaded themes. */
    solid: 0,
    /** 1 in reduced-motion to hold stalk sway calm while keeping gentle shadow rhythm. */
    calm: 0,
  },
  thin: 'open',
  glsl: `
vec4 bsrOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
// Evaluates one lush horizontal row of repeating golden barley stalks + plump nodding grain heads.
// Returns vec3(bodyMask, earMask, shadowFactor).
vec3 bsrRow(vec2 uv, float rowY, float spanX, float count, float stalkH, float rowSeed, float spinPhase, float blades, float depth, float px, float S, float calm) {
  float xMask = 1.0 - smoothstep(spanX - 0.03, spanX + 0.02, abs(uv.x));
  float cellW = (2.0 * spanX) / count;
  float idx = floor((uv.x + spanX) / cellW);
  float localX = ((uv.x + spanX) - (idx + 0.5) * cellW);

  // Crisp travelling rotor blade shadow wave crossing the field from left to right (matches rotor sweep!).
  float rowXNorm = (idx + 0.5) / count;
  float waveArg = (rowXNorm * blades * 0.90 - spinPhase + rowSeed * 0.14) * 6.2831853;
  float shadowRaw = 0.5 + 0.5 * cos(waveArg);
  // Crisp, unmistakable shadow bands dimming ~35% of the field at a time before lifting back to gold!
  float inShade = mix(smoothstep(0.42 - 0.16 * depth, 0.78 - 0.14 * depth, shadowRaw), step(0.54 - 0.14 * depth, shadowRaw), S);

  // Organic height variation + gentle downwash dip as each blade shadow passes (held calm if calm = 1).
  float heightVar = 0.84 + 0.28 * fract(sin(idx * 12.989 + rowSeed * 78.23) * 437.54);
  float h = stalkH * heightVar;
  float sway = (1.0 - calm) * (0.055 * sin(waveArg) + 0.020 * sin(idx * 2.1 + spinPhase * 6.2831853));
  float y = uv.y - rowY;
  float t = clamp(y / max(h, 0.05), 0.0, 1.0);
  float bendX = localX - (0.065 + sway) * t * t;

  // Substantial golden stem rising from rowY to rowY + h.
  float stemW = max(0.024, max(0.95 * px, 1.15 * PIXEL * S));
  float dStem = max(abs(bendX) - stemW * (1.25 - 0.45 * t), max(-y, y - h * 0.78));

  // Small arched barley leaf blade branching off mid-stem for rich botanical silhouette.
  float leafDir = mod(idx + floor(rowSeed), 2.0) < 0.5 ? 1.0 : -1.0;
  vec2 lp = vec2(localX - 0.02 * t - leafDir * 0.055, y - h * 0.34);
  vec2 lRot = rot2(-leafDir * 0.72) * lp;
  float dLeaf = (length(vec2(lRot.x / 0.026, lRot.y / 0.105)) - 1.0) * 0.026;

  // Plump nodding golden barley grain head (bold angled plume at the crown of each stalk).
  vec2 headPos = vec2((0.065 + sway) * 0.85 + 0.045, h * 0.80);
  vec2 hp = rot2(0.46) * (vec2(localX, y) - headPos);
  float earRX = max(0.052, 1.25 * PIXEL * S);
  float earRY = max(0.145 * heightVar, 1.85 * PIXEL * S);
  float dEar = (length(vec2(hp.x / earRX, hp.y / earRY)) - 1.0) * earRX;

  // Fine barley awn beard extending past the plump grain ear.
  float dAwn = max(abs(hp.x) - max(0.012, 0.85 * PIXEL * S), max(-(hp.y - earRY * 0.55), (hp.y - earRY * 1.48)));

  float dStalk = min(min(dStem, dLeaf), min(dEar, dAwn));
  float cover = fillw(dStalk, max(0.07, earRX * 1.8)) * xMask;
  float earMask = fillw(dEar, max(0.06, earRX * 1.6)) * xMask;
  return vec3(cover, earMask, inShade);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float open = clamp(p_open, 0.0, 1.0);
  if (open <= 0.002) return vec4(0.0);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float sc = mix(0.22, 1.0, open);
  float passes = floor(p_passes + 0.5);
  float blades = max(2.0, floor(p_blades + 0.5));
  float depth = clamp(p_depth, 0.2, 1.0);
  float spinPhase = U * passes * blades + p_phase;
  float baseH = p_height * 0.94 * sc;
  float spanX = 0.80 * sc;
  float quadFade = 1.0 - smoothstep(0.84, 0.99, max(abs(uv.x), abs(uv.y)));

  // Three lush receding barley rows anchored into the field base so stalks grow from and retract into the ground.
  float anchorY = -0.58;
  vec3 rBack  = bsrRow(uv, anchorY + 0.24 * sc, spanX * 0.96, 8.0, baseH * 0.86, 1.1, spinPhase, blades, depth, px, S, p_calm);
  vec3 rMid   = bsrRow(uv, anchorY + 0.08 * sc, spanX * 1.00, 7.0, baseH * 0.98, 2.7, spinPhase, blades, depth, px, S, p_calm);
  vec3 rFront = bsrRow(uv, anchorY - 0.10 * sc, spanX * 0.94, 6.0, baseH * 1.08, 4.3, spinPhase, blades, depth, px, S, p_calm);

  vec4 col = vec4(0.0);

  // Back row: warm sunlit gold dimmed sharply into cool shadow when a blade passes.
  vec3 backLit = mix(c0 * 0.84, c2, 0.40 * rBack.y);
  vec3 backShd = mix(backLit, c1 * mix(0.75, 0.36, depth), 0.65 + 0.35 * depth);
  vec3 backRgb = mix(backLit, backShd, rBack.z);
  col = bsrOver(vec4(backRgb, rBack.x * step(0.10, open) * quadFade), col);

  // Middle row: luminous golden stalks with bright c2 backlit ears lifted back to gold.
  vec3 midLit = mix(c0, mix(c0, c2, 0.72), rMid.y);
  vec3 midShd = mix(midLit, c1 * mix(0.78, 0.38, depth), 0.65 + 0.35 * depth);
  vec3 midRgb = mix(midLit, midShd, rMid.z);
  col = bsrOver(vec4(midRgb, rMid.x * step(0.10, open) * quadFade), col);

  // Front row: boldest foreground barley plumes and crispest shadow-to-gold contrast.
  vec3 frontLit = mix(c0, c2, 0.62 * rFront.y);
  vec3 frontShd = mix(frontLit, c1 * mix(0.80, 0.40, depth), 0.65 + 0.35 * depth);
  vec3 frontRgb = mix(frontLit, frontShd, rFront.z);
  col = bsrOver(vec4(frontRgb, rFront.x * step(0.10, open) * quadFade), col);

  // Warm backlit rim glow on sunlit grain ears in soft themes (dimmed cleanly inside shadow bands).
  float litEars = (1.0 - S) * EDGE * 0.42 * max(rMid.y * (1.0 - rMid.z), rFront.y * (1.0 - rFront.z)) * open * quadFade;
  col = bsrOver(vec4(c2, litEars), col);

  return vec4(col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});
