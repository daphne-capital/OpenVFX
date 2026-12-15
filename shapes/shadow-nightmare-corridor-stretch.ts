// Shapes for shadow.nightmare-corridor-stretch: receding pinstripe hallway walls, nested perspective frames, and the far ajar door.
// Every animated term reads U (0..1) with integer cycle counts so sustained loops close seamlessly with zero jump.
import { defineShape } from '../core/define.ts';

/**
 * A 1-point perspective hallway box receding into a vanishing point, with striped wallpaper bending inward along
 * the left and right walls, perspective floor/ceiling bands, and glowing wainscot rails.
 * c0 = primary wall stripe, c1 = secondary shadow/floor band, c2 = accent trim and perspective rails.
 */
export const corridorWalls = defineShape({
  name: 'corridor-walls',
  about: 'A perspective corridor with striped wallpaper bending toward the vanishing point; c0 walls, c1 depth bands, c2 rails.',
  params: {
    width: 0.74,
    height: 0.86,
    stretch: 1,
    tilt: 0.14,
    pull: 1,
    stripes: 7,
    door: 0.22,
    pulse: 1,
    phase: 0,
    solid: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float isPix = step(1e-4, PIXEL);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Uncanny Dutch tilt plus subtle inward wall lean.
  vec2 q = rot2(p_tilt * 0.42) * uv;
  q.x += p_tilt * 0.18 * q.y;

  vec2 box = vec2(max(p_width, 0.01), max(p_height, 0.01));
  float dBox = max(abs(q.x) - box.x, abs(q.y) - box.y);
  float on = step(max(0.06, 2.5 * px), min(box.x, box.y));

  vec2 n = q / box;
  float ax = abs(n.x);
  float ay = abs(n.y);
  float m = max(ax, ay);
  float breathe = 0.5 - 0.5 * cos(TURN * U);
  float effStretch = clamp(p_stretch, 0.2, 2.5) * (1.0 + 0.14 * p_pulse * breathe);
  float doorCut = clamp(p_door, 0.08, 0.55) * (1.0 - 0.11 * p_pulse * breathe);
  float outsideDoor = smoothstep(doorCut * 0.92, doorCut * 1.04, m);

  // Perspective depth coordinate z increases rapidly toward the vanishing point, amplified by stretch.
  float depthScale = 0.72 + 1.25 * effStretch;
  float z = depthScale / max(m, 0.08);
  float pullSteps = floor(p_pull + 0.5);
  float rawStripes = max(2.0, floor(p_stripes + 0.5));
  // On chunky art-pixel styles, coarsen wallpaper stripes so bands stay bold and crisp instead of 1-pixel moire.
  float stripeCount = mix(rawStripes, max(2.0, floor(rawStripes * 0.42 + 0.5)), isPix);

  // Wall stripes bend inward toward the vanishing point and scroll seamlessly by integer cycles per period.
  float isWall = step(ay, ax);
  float wallV = n.y / max(ax, 0.08);
  float bend = effStretch * 0.18 * (1.0 - m) * cos(wallV * 1.5708);
  float zStripe = z * (stripeCount * 0.34) + bend * stripeCount - U * pullSteps * 2.0 + p_phase * 2.0;
  float stripeWave = 0.5 + 0.5 * sin(zStripe * TURN);
  float stripeMask = mix(smoothstep(0.32, 0.68, stripeWave), step(0.5, stripeWave), S);

  // Horizontal wainscot / skirting rail running down each wall to the far doorway corners.
  float railDist = abs(abs(wallV) - 0.56) * max(ax, 0.08);
  float railW = mix(0.018, max(0.024, 0.85 * PIXEL), S);
  float rail = isWall * (1.0 - smoothstep(railW * 0.5, railW * 1.35, railDist)) * outsideDoor;

  // Floor and ceiling: receding runner / parquet stripes in c1 and darkened c0, flanked by c2 runner borders.
  float floorU = n.x / max(ay, 0.08);
  float floorFreq = mix(stripeCount * 0.85, max(2.0, stripeCount * 0.65), isPix);
  float floorLines = 0.5 + 0.5 * sin(abs(floorU) * floorFreq * 3.14159);
  float floorMask = mix(smoothstep(0.35, 0.65, floorLines), step(0.5, floorLines), S);
  float runnerEdge = (1.0 - isWall) * (1.0 - smoothstep(0.012, 0.032, abs(abs(floorU) - 0.58) * max(ay, 0.08))) * outsideDoor;

  // Corner seams where walls meet floor and ceiling, stopping cleanly at the far doorway corners.
  float cornerD = abs(ax - ay);
  float cornerLine = (1.0 - smoothstep(0.008, mix(0.026, max(0.024, 1.05 * PIXEL), S), cornerD)) * outsideDoor;

  // Perspective depth shading: brighter near the portal rim, moody and deep toward the far doorway.
  float depthShade = mix(0.34, 1.0, smoothstep(doorCut * 0.72, 0.98, m));
  vec3 wallCol = mix(c1 * 0.44, c0, stripeMask);
  wallCol = mix(wallCol, c2, clamp(rail * 0.85, 0.0, 1.0));

  vec3 floorCol = mix(c0 * 0.34, c1 * 0.85, floorMask);
  floorCol = mix(floorCol, c2, clamp(runnerEdge * 0.8, 0.0, 1.0));

  vec3 surf = mix(floorCol, wallCol, isWall) * depthShade;
  surf = mix(surf, c2, clamp(cornerLine * 0.72, 0.0, 1.0));

  // Outer portal frame border in c0/c2 so the corridor reads cleanly on both dark and light backdrops.
  float rimD = abs(dBox + 0.024) - 0.024;
  float rim = fill(rimD);
  surf = mix(surf, mix(c0, c2, 0.55), rim * 0.85);

  // Soft outer glow on soft themes; crisp opaque inked corridor on flat themes.
  float inside = fill(dBox);
  float outerHalo = (1.0 - S) * EDGE * 0.42 * halo(max(dBox, 0.0), 0.11) * (1.0 - smoothstep(0.88, 1.0, max(abs(uv.x), abs(uv.y))));
  float aSoft = clamp(max(inside * (0.88 + 0.12 * rim), outerHalo), 0.0, 0.96) * on;
  float aFlat = inside * on;

  vec3 outRgb = mix(surf, inked(surf, dBox), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});

/**
 * Nested receding architectural hallway frames / ceiling beams marching down the corridor toward the far doorway.
 * c0 = secondary beam body, c1 = accent lit rim, c2 = core inner glint.
 */
export const corridorFrames = defineShape({
  name: 'corridor-frames',
  about: 'Nested receding corridor frames marching toward the vanishing point; c0 beams, c1 accent edge, c2 core glint.',
  params: {
    width: 0.74,
    height: 0.86,
    stretch: 1,
    tilt: 0.14,
    pull: 1,
    frames: 5,
    door: 0.22,
    line: 1,
    pulse: 1,
    phase: 0,
    solid: 0,
  },
  thin: 'line',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float isPix = step(1e-4, PIXEL);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  vec2 q = rot2(p_tilt * 0.42) * uv;
  q.x += p_tilt * 0.18 * q.y;

  vec2 box = vec2(max(p_width, 0.01), max(p_height, 0.01));
  float dBox = max(abs(q.x) - box.x, abs(q.y) - box.y);
  float on = step(max(0.06, 2.5 * px), min(box.x, box.y)) * step(0.05, p_line);

  vec2 n = q / box;
  float m = max(abs(n.x), abs(n.y));
  float breathe = 0.5 - 0.5 * cos(TURN * U);
  float effStretch = clamp(p_stretch, 0.2, 2.5) * (1.0 + 0.14 * p_pulse * breathe);
  float doorCut = clamp(p_door, 0.08, 0.55) * (1.0 - 0.11 * p_pulse * breathe);

  // Logarithmic perspective spacing puts evenly spaced architectural frames along depth z.
  float rawCount = max(2.0, floor(p_frames + 0.5));
  float count = mix(rawCount, max(2.0, floor(rawCount * 0.55 + 0.5)), isPix);
  float pullSteps = floor(p_pull + 0.5);
  float logD = -log2(max(m, 0.06)) * (0.75 + 0.55 * effStretch);
  float pos = logD * (count * 0.48) - U * pullSteps + p_phase;
  float cell = abs(fract(pos) - 0.5);

  // Keep beams cleanly readable; on pixel art use slightly bolder, sparser frames without double-ink clutter.
  float fw = clamp(0.055 * p_line, 0.02, 0.16);
  float dFrame = (cell - fw) * max(m, 0.14) * 0.52;
  float halfW = max(fw * max(m, 0.14) * 0.52, 0.85 * PIXEL * S);

  float mask = fill(dBox) * smoothstep(doorCut * 0.95, doorCut * 1.15, m);
  float softCov = max(fill(dFrame), EDGE * 0.5 * halo(max(dFrame, 0.0), 0.04)) * mask * on;
  float flatCov = stroke(cell * max(m, 0.14) * 0.52, halfW) * step(0.75 * px, halfW) * step(dBox, 0.0) * step(doorCut * 1.04, m) * on;

  // Alternate accent/secondary tint across depth with hot c2 core crest on the frame spine.
  float ridge = 1.0 - clamp(cell / max(fw, 1e-4), 0.0, 1.0);
  float alt = 0.5 + 0.5 * sin(floor(pos) * 3.14159);
  vec3 frameRgb = mix(c0, c1, 0.45 + 0.45 * alt);
  frameRgb = mix(frameRgb, c2, ridge * mix(0.65, 0.38, S));

  // Skip heavy ink on pixel frames (keeping toon crisp ink outlines) so retro pixels stay bold and uncluttered.
  float inkD = dFrame * max(1.0, 0.14 / max(halfW, 1e-4));
  vec3 flatRgb = mix(inked(frameRgb, inkD), frameRgb, isPix);
  vec3 outRgb = mix(frameRgb, flatRgb, S);
  return vec4(outRgb, mix(softCov, flatCov, S));
}`,
});

/**
 * The eerie far doorway at the vanishing point of the stretched corridor: crisp frame, dark recessed door panel,
 * and a luminous ajar light-sliver spilling down the centre.
 * c0 = accent door frame, c1 = core ajar light-sliver & inner glow, c2 = primary recessed panel tint.
 */
export const corridorDoor = defineShape({
  name: 'corridor-door',
  about: 'An eerie ajar doorway at the vanishing point: c0 frame, c1 luminous threshold sliver, c2 recessed panel.',
  params: {
    door: 0.24,
    tilt: 0.14,
    ajar: 0.36,
    pulse: 1,
    solid: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  vec2 q = rot2(p_tilt * 0.42) * uv;
  q.x += p_tilt * 0.18 * q.y;

  // Seamless receding breath once per loop period: the far door slides back a few steps and eases forward.
  float breath = 1.0 - 0.12 * p_pulse * (0.5 - 0.5 * cos(TURN * U));
  vec2 halfDoor = vec2(p_door * 0.72, p_door * 0.96) * breath;
  float on = step(max(0.045, 2.2 * px), min(halfDoor.x, halfDoor.y));

  float dDoor = max(abs(q.x) - halfDoor.x, abs(q.y) - halfDoor.y);
  float frameW = max(halfDoor.x * 0.18, 0.95 * PIXEL * S);
  float dInner = max(abs(q.x) - max(halfDoor.x - frameW, 0.005), abs(q.y) - max(halfDoor.y - frameW, 0.005));

  // Ajar vertical light sliver along the right side of the doorway.
  float gapW = clamp(p_ajar, 0.16, 0.55) * halfDoor.x;
  float sliverX = halfDoor.x - frameW - gapW * 0.5;
  float dSliver = max(abs(q.x - sliverX) - gapW * 0.5, abs(q.y) - max(halfDoor.y - frameW, 0.005));

  float body = fillw(dDoor, max(halfDoor.x * 1.4, 0.06));
  float inner = fillw(dInner, max(halfDoor.x, 0.05));
  float sliver = fillw(dSliver, max(gapW * 1.6, 0.03));
  float frame = clamp(body - inner * 0.95, 0.0, 1.0);

  // Darkened primary panel beside the bright core ajar sliver, framed crisply in accent c0.
  vec3 panelCol = mix(c2 * 0.22, c0 * 0.36, 0.28);
  vec3 col = mix(panelCol, c1, sliver);
  col = mix(col, mix(c0, c1, 0.42), frame);

  // Luminous light spill leaking out of the ajar doorway on soft themes without washing out the door silhouette.
  float spill = (1.0 - S) * EDGE * 0.45 * halo(max(dSliver, 0.0), halfDoor.x * 1.15 + 0.04) * (1.0 - smoothstep(0.85, 1.0, length(uv)));
  float aSoft = clamp(max(body, spill), 0.0, 1.0) * on;
  float aFlat = body * on;

  vec3 softCol = mix(c1, col, clamp(body / max(aSoft, 1e-4), 0.0, 1.0));
  vec3 outRgb = mix(softCol, inked(col, dDoor), S);
  return vec4(outRgb, mix(aSoft, aFlat, S));
}`,
});
