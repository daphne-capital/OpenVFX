import { defineShape } from '../core/define.ts';

// Three parallel swatches cut from the same strip. Only the palette indices change on a beat.
export const swatches = defineShape({
  name: 'stepped-swatches',
  about: 'A triplet of slanted colour samples with clipped corners and a narrow bevel.',
  params: { lean: 0.22, gap: 0.04, cut: 0.09 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x - p_lean * uv.y;
    float slot = clamp(floor(x / 0.49 + 0.5), -1.0, 1.0);
    vec2 q = vec2(x - slot * 0.49, uv.y);
    vec2 edge = abs(q) - vec2(0.245 - p_gap * 0.5, 0.455);
    float d = max(max(edge.x, edge.y), (edge.x + edge.y + p_cut) * 0.7071);
    vec3 paint = slot < -0.5 ? c0 : (slot > 0.5 ? c2 : c1);
    float bevel = step(-0.045, d);
    float sun = step(0.0, q.y - q.x * 1.7);
    paint *= 1.0 - bevel * (0.29 - 0.27 * sun);
    return vec4(inked(paint, d * 2.8), fillw(d, 0.18));
  }`,
});

export const swapArrows = defineShape({
  name: 'stepped-arrows',
  about: 'Opposing cut-tail arrows framing the palette above and below.',
  params: { weight: 0.047, reach: 0.61, lean: 0.22 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv.y < 0.0 ? -uv : uv;
    q.x -= p_lean * 0.455;
    q.y -= 0.66;
    float stem = max(abs(q.y) - max(p_weight, min(0.085, PIXEL * 0.55)), max(-q.x - p_reach + q.y, q.x - p_reach + 0.15));
    float tip = max(p_reach - 0.205 - q.x, (q.x - p_reach + 1.25 * abs(q.y)) * 0.625);
    float d = min(stem, tip);
    vec3 paint = uv.y < 0.0 ? c1 : c0;
    return vec4(inked(paint, d * 3.8), fillw(d, 0.11));
  }`,
});

export const swapIndex = defineShape({
  name: 'stepped-index',
  about: 'A two-tone lozenge pointing to the selected sample.',
  params: { slot: 0, radius: 0.13 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x - 0.49 * p_slot, uv.y);
    float d = abs(q.x) + abs(q.y) * 0.8 - p_radius;
    vec3 paint = d < -0.36 * p_radius ? c1 : c0;
    return vec4(inked(paint, d * 3.5), fillw(d, 0.07));
  }`,
});
