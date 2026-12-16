// Shapes for a steamy bath hall under a glass dome: slanted shafts of sunlight and the lit water in the lower corners.
// Both are drawn on a quad as wide and as tall as the hall, so `SIZE` gives the hall's real size in units.
import { defineShape } from '../core/define.ts';

/**
 * Slanted shafts of sunlight falling from small panes at the top of the quad. `soft` is the steam: at 0 each shaft is
 * a narrow, crisp, white-hearted beam; at 1 it has spread into a wide, soft, gold column. Soft styles blur the edge
 * and let the shaft fade towards the floor; flat styles keep a hard edge, widen the band and shrink its white heart.
 * A shaft's width and the pane it comes from are fixed for the whole play, so a loop repeats without a jump; the
 * shimmer is whole turns of a sine over the layer's period.
 */
export const domeShafts = defineShape({
  name: 'dome-shafts',
  thin: 'width',
  about: 'Slanted beams of light from small panes at the top of the quad, from crisp and white to wide, soft and gold.',
  params: { count: 5, spread: 0.8, slant: 0.3, width: 0.6, soft: 0.4, shimmer: 0.5, bright: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float e = clamp(EDGE, 0.0, 1.0);
  float seedv = floor(PLAY * 97.0);
  float n = max(p_count, 1.0);
  float body = 0.0;
  float hot = 0.0;
  float pane = 0.0;
  float tint = 0.0;
  float open = smoothstep(0.0, 0.03, p_width);
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, p_count) * open;
    float h1 = hash21(vec2(fi, seedv));
    float h2 = hash21(vec2(fi + 17.0, seedv));
    float slot = ((fi + 0.5) / n - 0.5) * 2.0;
    float reach = clamp(0.9 - 1.25 * abs(p_slant) / ASPECT - 0.14, 0.2, 1.0) * p_spread;
    float x0 = (slot + (h1 - 0.5) * 0.9 / n) * reach;
    float lean = p_slant * (0.8 + 0.4 * h2);
    float wave = sin(6.2831853 * (U * (1.0 + floor(h2 * 2.0)) + h1));
    float px = x0 - 0.95 * lean / ASPECT + wave * 0.012 * p_shimmer;
    // Panes sit along a curved dome arch at the top of the hall.
    float top = 0.87 - 0.28 * clamp(px * px, 0.0, 1.0);
    float depth = clamp((top - uv.y) / (top + 0.92), 0.0, 1.0);
    float below = mix(step(uv.y, top), smoothstep(top + 0.03, top - 0.05, uv.y), e);
    float cx = px + (top - uv.y) * lean / ASPECT;
    float hw0 = 0.5 * p_width * (0.55 + 0.9 * h2) / SIZE.x;
    float hw = hw0;
    hw = hw * (1.0 + 0.4 * depth) * (1.0 + p_soft * (0.2 + 0.35 * e)) * (1.0 + 0.1 * p_shimmer * wave);
    float dx = abs(uv.x - cx);
    // Soft styles feather the edge as the steam thickens; flat styles keep it hard.
    float feather = hw * (0.05 + 1.1 * p_soft);
    float soft = 1.0 - smoothstep(hw - feather, hw + feather * 1.6, dx);
    float hard = step(dx - hw, 0.0);
    float prof = mix(hard, soft, e);
    // Brighter and longer in thick steam, which catches the light; hot only down the middle.
    float run = mix(1.0, mix(0.18, 0.95, p_soft), pow(depth, 1.15));
    float cut = step(depth, 0.94);
    float vert = mix(cut, run * cut * (1.0 - smoothstep(0.72, 0.94, depth)), e) * below;
    float mottle = mix(1.0, 0.78 + 0.44 * vnoise(vec2(fi * 5.0 + dx * 9.0, depth * 5.0 + h1 * 9.0)), e);
    float beat = 1.0 - e * p_shimmer * 0.28 * (0.5 + 0.5 * wave);
    float a = prof * vert * mottle * beat * on;
    body = 1.0 - (1.0 - body) * (1.0 - a);
    float core = mix(step(dx - hw * mix(0.5, 0.12, p_soft), 0.0), pow(prof, 3.0), e);
    hot = max(hot, core * vert * on * (1.0 - 0.55 * p_soft));
    tint = max(tint, a * smoothstep(0.0, 0.7, depth));
    // The arched oculus pane the beam enters through.
    vec2 pq = vec2(uv.x - px, uv.y - top - 0.01);
    float prx = max(hw0 * 1.2, 0.008);
    float dp = (length(vec2(pq.x / prx, pq.y / 0.035)) - 1.0) * 0.035;
    float paneVis = mix(step(0.004, hw0), smoothstep(0.002, 0.014, hw0), e);
    pane = max(pane, max(mix(step(dp, 0.0), fillw(dp, 0.08), e), e * 0.55 * halo(max(dp, 0.0), 0.06)) * on * paneVis * (1.0 - 0.3 * p_shimmer * (0.5 + 0.5 * wave)));
  }
  float lit = mix(1.0, p_bright, e);
  float cover = clamp(max(body * lit, pane), 0.0, 1.0);
  vec3 rgb = mix(c0, c2, tint);
  rgb = mix(rgb, c1, clamp(hot, 0.0, 1.0));
  rgb = mix(rgb, c1, clamp(pane * mix(1.0, 1.25, e), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Lit water in the two lower corners of the hall: an ellipse of water with rings that spread out over each period,
 * a hot patch at the centre and, in soft styles, a glow that climbs the wall. `bright` is how strongly it glows.
 */
export const hallPools = defineShape({
  name: 'hall-pools',
  thin: 'grow',
  about: 'Two pools of lit water in the lower corners of the quad, with spreading rings and a glow that climbs the wall.',
  params: { inset: 0.7, base: 0.82, grow: 1, flow: 1, rx: 1.4, ry: 0.4, rings: 3, bright: 1, climb: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float e = clamp(EDGE, 0.0, 1.0);
  vec2 q = uv * SIZE;
  float fine = min(SIZE.x, SIZE.y);
  float water = 0.0;
  float ripple = 0.0;
  float heart = 0.0;
  float wall = 0.0;
  for (int s = 0; s < 2; s++) {
    float sg = float(s) * 2.0 - 1.0;
    vec2 c = vec2(sg * SIZE.x * p_inset, -SIZE.y * p_base);
    vec2 rr = vec2(max(p_rx * p_grow, 0.001), max(p_ry * p_grow, 0.001));
    vec2 g = (q - c) / rr;
    float k0 = length(g);
    float k1 = length(g / rr);
    float dw = k0 * (k0 - 1.0) / max(k1, 1e-4) / fine;
    float inside = fillw(dw, 0.2);
    water = max(water, inside);
    // Rings spread outward, one cycle of them every period.
    float ph = fract(k0 * p_rings - U * p_flow + float(s) * 0.5);
    float line = mix(step(0.74, ph), smoothstep(0.55, 0.9, ph) * (1.0 - smoothstep(0.9, 1.0, ph)), e);
    ripple = max(ripple, line * inside * (1.0 - k0 * 0.5));
    heart = max(heart, inside * mix(step(k0, 0.32), 1.0 - smoothstep(0.0, 0.6, k0), e));
    // The glow on the wall above the water, fading with height.
    vec2 w = vec2((q.x - c.x) / (rr.x * 1.0), (q.y - c.y) / (rr.y * 6.0 * (0.4 + p_climb)));
    float up = step(0.0, w.y);
    wall = max(wall, e * up * exp(-dot(w, w) * 3.0) * 0.8);
  }
  float vis = step(0.015, p_grow);
  float cover = clamp(max(water * mix(1.0, p_bright, e), wall * p_bright), 0.0, 1.0) * vis;
  vec3 rgb = mix(c0, c2, wall * (1.0 - water));
  float lines = mix(step(0.5, ripple), ripple * 0.65, e);
  float centre = mix(step(0.5, heart), heart * 0.8, e);
  rgb = mix(rgb, c1, clamp(lines + centre, 0.0, 1.0) * water);
  return vec4(rgb, cover);
}`,
});
