import { defineShape } from '../core/index.ts';

export const frostPane = defineShape({
  name: 'frost-pane',
  about: 'Bevelled glass with two broad, broken diagonal reflections and a clear centre.',
  params: { strength: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 edge = vec2(0.94, 0.81) - abs(uv);
    float rim = min(min(edge.x, edge.y), (edge.x + edge.y - 0.063) * 0.707);
    float bevel = abs(rim - 0.018) - 0.018 * p_strength;
    float line = abs(rim - 0.058) - 0.006 * p_strength;
    float x = uv.x - 0.49 * uv.y;
    float band = min(abs(x + 0.75) - 0.068 * p_strength, abs(x + 0.60) - 0.018 * p_strength);
    band = min(band, abs(x - 0.81) - 0.034 * p_strength);
    float closing = 1.0 - smoothstep(0.08, 0.52, p_strength);
    float shine = max(band, max(0.085 - rim, 0.15 + closing - abs(uv.y - 0.23 * uv.x)));
    bevel += closing * 0.035;
    line += closing * 0.035;
    float lip = smoothstep(-0.35, 0.65, uv.y - uv.x * 0.55);
    vec3 glass = mix(c0, c1, lip);
    float a = fillw(min(bevel, line), 0.028);
    float reflection = fillw(shine, 0.09);
    float tint = EDGE > 0.2 ? 0.10 * p_strength * fillw(0.04 - rim, 0.1) : 0.0;
    return vec4(mix(glass, c2, reflection * 0.6), max(a, max(tint, reflection * (EDGE > 0.2 ? 0.34 : 1.0))));
  }`,
});

export const glassFern = defineShape({
  name: 'glass-fern',
  about: 'A faceted ice spine with oblique pairs of barbs and fine secondary needles.',
  params: { ax: 0, ay: 0, bx: 1, by: 0, span: 0.2, pairs: 7, girth: 1, reach: 1, bend: 0, melt: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = vec2(p_ax, p_ay);
    vec2 axis = vec2(p_bx, p_by) - a;
    float len = length(axis);
    vec2 dir = axis / len;
    vec2 rel = uv - a;
    float x = dot(rel, dir);
    float t = clamp(x / len, 0.0, 1.0);
    float y = dot(rel, vec2(-dir.y, dir.x)) - p_bend * 4.0 * t * (1.0 - t);
    float w = p_girth * p_melt;
    float front = p_reach * len;
    float spine = max(abs(y) - w * (0.009 + 0.029 * (1.0 - t)), max(-x, x - front));
    float side = step(0.0, y);
    float gap = len / (p_pairs + 1.0);
    float skew = 0.70 + 0.16 * side;
    float root = x - abs(y) * skew;
    float idx = clamp(floor(root / gap + 0.5 - 0.29 * side), 1.0, p_pairs);
    float start = gap * (idx + 0.29 * side);
    float grain = hash21(vec2(idx + PLAY * 5.0, side + SEED * 3.0));
    float height = p_span * (0.64 + 0.44 * grain) * (1.0 - 0.64 * start / len);
    height = min(height, max(0.0, (front - start) * 0.82));
    float dist = root - start;
    float barb = max(abs(dist) * 0.78 - (0.009 + 0.027 * (1.0 - abs(y) / max(height, 0.001))) * w, abs(y) - height);
    float pitch = p_span * 0.15;
    float along = abs(y) - 0.48 * abs(dist);
    float slot = clamp(floor(along / pitch + 0.5), 1.0, 5.0);
    float tooth = max(abs(along - slot * pitch) - 0.010 * w, abs(dist) - min(gap * 0.46, (height - slot * pitch) * 0.63));
    float crystal = min(spine, min(barb, tooth));
    crystal = max(crystal, x - front);
    crystal += (1.0 - smoothstep(0.0, 0.22, p_melt)) * 0.045;
    crystal = max(crystal, max(abs(uv.x) - 0.911, abs(uv.y) - 0.781));
    float facet = smoothstep(-0.006, 0.006, spine < barb ? y : dist);
    vec3 ice = mix(c0, c1, 0.18 + 0.70 * facet);
    ice = mix(ice, c2, max(0.76 * step(tooth, min(spine, barb)), smoothstep(0.68, 1.0, grain) * 0.65));
    return vec4(ice, fillw(crystal, 0.024));
  }`,
});

export const frostStar = defineShape({
  name: 'frost-star',
  about: 'A pin of reflected light with four tapered rays and a diamond centre.',
  params: { cx: 0, cy: 0, ray: 0.15 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 d = uv - vec2(p_cx, p_cy);
    vec2 q = abs(vec2(d.x + d.y * 0.16, d.y - d.x * 0.16));
    float r = p_ray;
    float star = min(max(q.x * 0.72, q.y) + min(q.x, q.y) * 4.9, (q.x + q.y) * 2.25) - r;
    float pin = fillw(star * 0.3, 0.028);
    float gleam = EDGE > 0.2 ? halo(length(q), max(0.001, r * 1.16)) : 0.0;
    return vec4(mix(c0, c1, pin), max(pin, 0.65 * gleam));
  }`,
});
