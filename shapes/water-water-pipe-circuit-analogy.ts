// Shapes for water.water-pipe-circuit-analogy: a cell-shaped centrifugal pump housing with horizontal outlet pipe
// stub filled with pulsing glowing water, and a multi-vane curved brass impeller that turns seamlessly per loop.
import { defineShape } from '../core/define.ts';

/**
 * The centrifugal cell-shaped pump housing and horizontal outlet pipe stub extending along +x.
 * c0 is the glowing pressurized water inside the chamber and pipe, c1 is the outer brass/metal casing wall and flange,
 * and c2 is the bright pulsing pressure core and glass specular sheen.
 */
export const pumpHousing = defineShape({
  name: 'pump-housing',
  about: 'A cell-shaped pump housing and horizontal outlet pipe stub filled with pulsing glowing water (c0/c2) in a c1 casing.',
  params: {
    /** Chamber radius in quad half-size units. */
    chamber: 0.42,
    /** Horizontal pipe stub length measured from chamber centre toward +x, in quad half-size units. */
    stubLen: 0.44,
    /** Half-height of the pipe stub bore in quad half-size units. */
    pipeHalf: 0.14,
    /** Casing wall thickness in quad half-size units. */
    wall: 0.065,
    /** Glowing water pressure pulse brightness 0..2. */
    pulse: 1,
    /** Whole pressure-wave cycles travelling out along the pipe per loop period (matches impeller revolutions). */
    waves: 2,
    /** Overall visibility scale 0..1 for clean shrink-out closing. */
    scale: 1,
  },
  thin: '',
  glsl: `float boxSdf(vec2 p, vec2 c, vec2 b) {
  vec2 q = abs(p - c) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

vec4 shape(vec2 uv) {
  float sc = max(p_scale, 0.001);
  float vis = step(0.06, p_scale);
  float softOn = smoothstep(0.15, 0.35, EDGE);
  // Scale around cellPos (-0.22, 0) = world (0, 0), so housing and impeller stay locked together on open & close.
  vec2 cellPos = vec2(-0.22, 0.0);
  vec2 q = (uv - cellPos) / sc;

  float rCell = p_chamber;
  float wall = p_wall;
  float pipeY = rCell * 0.36;
  float stubStart = rCell * 0.25;
  float stubEnd = rCell + p_stubLen;
  float stubMid = (stubStart + stubEnd) * 0.5;
  float stubHalfL = (stubEnd - stubStart) * 0.5;

  // Outer shell: circular cell casing + tangential outlet pipe stub + flared mouth flange collar.
  float dCellOut = length(q) - (rCell + wall);
  float dPipeOut = boxSdf(q, vec2(stubMid, pipeY), vec2(stubHalfL, p_pipeHalf + wall)) - 0.02;
  float dFlange = boxSdf(q, vec2(stubEnd - 0.025, pipeY), vec2(0.042, p_pipeHalf + wall * 1.48)) - 0.015;
  // Subtle rounded volute shoulder blending chamber into pipe.
  float dOuter = min(min(dCellOut, dPipeOut), dFlange);

  // Inner pressurized glowing water channel (chamber + bore inside the pipe stub).
  float dCellIn = length(q) - rCell;
  float dPipeIn = boxSdf(q, vec2(stubMid + 0.02, pipeY), vec2(stubHalfL + 0.02, p_pipeHalf));
  float dWater = min(dCellIn, dPipeIn);

  float bodyA = fill(dOuter) * vis;
  float waterMask = fill(dWater) * vis;

  // Metallic casing shading in c1 (secondary) with bevel sheen and brass mounting bolts around the cell flange.
  float bevel = smoothstep(0.3, 0.95, dot(normalize(q + vec2(1e-4, 0.0)), normalize(vec2(-0.55, 0.83))));
  vec3 metalCol = mix(c1, c2, bevel * 0.28);
  float boltR = rCell + wall * 0.52;
  float boltAng = atan(q.y, q.x);
  float bCell = 6.2831853 / 6.0;
  float bNear = floor(boltAng / bCell + 0.5) * bCell;
  float dBolt = length(q - boltR * vec2(cos(bNear), sin(bNear))) - max(wall * 0.24, 0.65 * PIXEL);
  metalCol = mix(metalCol, c2, fillw(dBolt, 0.14) * 0.65 * (1.0 - waterMask));

  // Pressurized glowing water: concentric swirl inside chamber + travelling bright pressure wave out the pipe stub.
  float waves = max(1.0, floor(p_waves + 0.5));
  float pipeProg = clamp((q.x - stubStart) / max(stubEnd - stubStart, 0.05), 0.0, 1.0);
  float surge = 0.5 + 0.5 * cos(6.2831853 * (pipeProg * 1.35 - waves * U));
  float inPipe = smoothstep(rCell * 0.45, rCell * 0.95, q.x);
  float radial = clamp(length(q) / max(rCell, 0.05), 0.0, 1.0);
  float coreBand = clamp((1.0 - abs(q.y - pipeY) / max(p_pipeHalf, 0.02)) * inPipe, 0.0, 1.0);
  float glowAmt = clamp(p_pulse * (0.35 + 0.55 * surge * (0.45 + 0.55 * inPipe)), 0.0, 1.4);

  // Crisp stepped water highlight in flat themes, lush luminous core in soft themes.
  float waterCoreFlat = step(0.46, coreBand * (0.55 + 0.55 * p_pulse * surge) + (1.0 - radial) * 0.35);
  float waterCoreSoft = clamp(coreBand * (0.45 + 0.65 * glowAmt) + (1.0 - radial) * 0.48 * min(p_pulse, 1.3), 0.0, 1.0);
  float hotMask = mix(waterCoreFlat, waterCoreSoft, softOn);
  vec3 waterCol = mix(c0, c2, clamp(hotMask * 0.86, 0.0, 1.0));
  // Subtle curved glass lens highlight on upper-left of the cell housing.
  float glassSpec = 1.0 - smoothstep(0.04, 0.16, length(q - vec2(-rCell * 0.38, rCell * 0.38)));
  waterCol = mix(waterCol, c2, glassSpec * 0.42);

  vec3 col = mix(metalCol, waterCol, waterMask);
  // Crisp inner wall seam line separating metal casing from glowing water.
  float seam = stroke(dWater, max(0.012, 0.65 * PIXEL)) * 0.45;
  col = mix(col, c1, seam * (1.0 - softOn * 0.35));

  // Soft outlet & cell water bloom strictly on glowing themes, fading cleanly before the quad edge.
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float haloA = softOn * clamp(0.35 + 0.28 * p_pulse, 0.0, 0.82) * halo(max(dWater, 0.0), 0.15) * edgeFade * vis;
  float alpha = max(bodyA, haloA);
  vec3 haloRgb = mix(c0, c1, smoothstep(0.0, 0.14, max(dWater, 0.0)) * 0.45);
  vec3 rgb = mix(haloRgb, inked(col, dOuter), clamp(bodyA / max(alpha, 1e-4), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});

/**
 * A curved-vane brass impeller wheel spinning cleanly inside the cell chamber.
 * Reads U with integer `spin` turns per period so looping animations close seamlessly.
 */
export const pumpImpeller = defineShape({
  name: 'pump-impeller',
  about: 'A curved-vane brass impeller wheel in c0 (accent) with c1 bevel shading and a gleaming c2 hub and vane tips.',
  params: {
    /** Outer vane tip radius in quad half-size units. */
    radius: 0.72,
    /** Number of curved impeller blades. Rounded to a whole number. */
    blades: 6,
    /** Whole turns per loop period (negative = clockwise, matching tangential discharge out the upper-right stub). */
    spin: -2,
    /** Extra turn offset in turns for seamless intro spin-up and closing coast-down. */
    turn: 0,
    /** Per-play random start angle 0..1. */
    phase: 0,
    /** Overall visibility scale 0..1. */
    scale: 1,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float sc = max(p_scale, 0.001);
  float vis = step(0.06, p_scale);
  float softOn = smoothstep(0.15, 0.35, EDGE);
  vec2 p = uv / sc;
  float r = length(p);
  float rad = max(p_radius, 0.05);
  float rn = r / rad;

  // Whole-turn rotation from U so the loop wraps with zero seam.
  float rot = 6.2831853 * (p_spin * U + p_turn + p_phase);
  float blades = max(3.0, floor(p_blades + 0.5));
  float cell = 6.2831853 / blades;

  // Backward-swept curved impeller vanes: angle bends smoothly with radius.
  float ang = atan(p.y, p.x) - rot - 0.56 * rn * rn;
  float localA = mod(ang + cell * 0.5, cell) - cell * 0.5;
  float arcDist = abs(localA) * max(r, 0.08);
  float vaneHalfW = max(mix(0.082, 0.044, rn) * (rad / 0.76), 0.85 * PIXEL);
  float dVane = max(arcDist - vaneHalfW, max(r - rad, 0.16 * rad - r));

  // Outer shroud ring segments? Keep open radial impeller tips + solid central brass hub + shaft bolt.
  float hubR = rad * 0.32;
  float dHub = r - hubR;
  float dBolt = r - hubR * 0.45;
  float dAll = min(dVane, dHub);

  float bodyA = fill(dAll) * vis;
  // Brass vane shading: vivid c0 (accent) body, c1 trailing bevel shadow, bright c2 leading tip & center bolt.
  float leadEdge = smoothstep(-0.04, 0.04, localA);
  vec3 vaneCol = mix(c1, c0, 0.45 + 0.55 * leadEdge);
  vaneCol = mix(vaneCol, c2, smoothstep(0.65, 0.98, rn) * 0.45);
  vec3 hubCol = mix(c0, c2, fillw(dBolt, 0.18) * 0.75);
  vec3 col = mix(vaneCol, hubCol, fillw(dHub, 0.16));

  float edgeFade = 1.0 - smoothstep(0.84, 0.98, r);
  float haloA = softOn * 0.36 * halo(max(dAll, 0.0), 0.10) * edgeFade * vis;
  float alpha = max(bodyA, haloA);
  float inkD = dAll * max(1.0, 0.08 / max(vaneHalfW, 1e-4));
  vec3 rgb = mix(c0, inked(col, inkD), clamp(bodyA / max(alpha, 1e-4), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});
