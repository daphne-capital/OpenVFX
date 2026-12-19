import { defineShape } from '../core/define.ts';

export const bookBindings = defineShape({
  name: 'book-bindings',
  about: 'Four rounded leather spines with raised cords, foil rules and inset title panels.',
  params: { gap: 0.031 },
  glsl: `vec4 shape(vec2 uv) {
    float side = step(0.0, uv.x);
    float x = abs(uv.x);
    float joint = mix(0.55, 0.46, side);
    float outer = step(joint, x);
    float inner = mix(p_gap, joint + 0.008, outer);
    float endX = mix(joint - 0.008, 0.955, outer);
    float w = (endX - inner) * 0.5;
    float h = mix(mix(0.93, 0.87, side), mix(0.78, 0.83, side), outer);
    float dx = x - inner - w;
    float dy = uv.y + 0.92 - h;
    float t = dy / h;
    float a = abs(dx) / w;
    float cap = abs(abs(t) - 0.89);
    float cord = min(cap, min(abs(t - 0.66), abs(t + 0.53)));
    float roll = fillw(cord - 0.028, 0.08);
    vec2 q = abs(vec2(dx, dy)) - vec2(w + 0.006 * roll, h) + 0.049;
    float d = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - 0.049;
    vec3 leather = mix(c0, c1, 0.12 + 0.62 * side);
    leather = mix(leather, c2, outer * (0.84 - 0.21 * side));
    float dome = 1.0 - min(1.0, a * a);
    vec3 col = leather * (0.17 + 0.32 * dome + 0.075 * roll);
    float groove = abs(a - 0.81) * w;
    col *= 1.0 - 0.47 * fillw(groove - 0.008, 0.04);
    vec2 panel = vec2(abs(dx) - 0.69 * w, abs(t - 0.39) - 0.166);
    float label = max(panel.x, panel.y);
    col = mix(col, c0 * 0.19, fillw(label, 0.15));
    float gilt = stroke(label, 0.011);
    float piping = stroke(cord - 0.021, 0.013) * (1.0 - smoothstep(0.75, 1.0, a));
    col = mix(col, c0 * (0.51 + 0.33 * dome), piping);
    float titles = min(max(abs(t - 0.426) - 0.019, abs(dx) - 0.47*w), max(abs(t - 0.345) - 0.012, abs(dx) - 0.30*w));
    vec2 motif = vec2(dx, (t + 0.165) * 0.62);
    float stamp = mix(abs(dx) + abs(motif.y), length(motif), outer) - 0.39 * w;
    float inset = fillw(length(motif) - 0.15 * w, 0.045) * side;
    float foil = max(max(gilt, inset), max(fillw(titles, 0.055), stroke(stamp, 0.018)));
    col = mix(col, mix(c2, c1, 0.25 * side) * (0.38 + 0.34 * dome), foil);
    return vec4(inked(col, d * 2.4), fillw(d, 0.14));
  }`,
});

export const bookLight = defineShape({
  name: 'book-spine-light',
  about: 'A breathing seam of light, its reflected wash and little crossed glints.',
  params: { layer: 0, gap: 0.031, reach: 0.69, spread: 0.32, count: 3, offset: 0, phase: 0, pulse: 0.73 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y - p_offset;
    float x = abs(uv.x);
    float reach = p_reach * (0.65 + 0.35 * p_pulse);
    float along = y / reach;
    float taper = max(0.0, 1.0 - along * along);
    if (p_layer < 0.5) {
      float breadth = p_spread * (0.43 + 0.57 * p_pulse);
      float across = max(0.0, x - p_gap) / breadth;
      float r = length(vec2(across, along * 0.9));
      float wash = pow(max(0.0, 1.0 - r), 2.0);
      vec3 tint = mix(c0, c1, smoothstep(0.0, 0.75, wash));
      if (EDGE < 0.2) {
        float ridge = abs(along) + across * 3.2;
        float rim = fillw((ridge - 0.52) * breadth, 0.08);
        vec3 band = mix(c2 * 0.43, tint * 0.83, 0.28 + 0.59 * rim);
        return vec4(band, fillw((ridge - 0.95) * breadth, 0.08));
      }
      return vec4(tint, wash * p_pulse * 0.82);
    }
    if (p_layer < 1.5) {
      float ray = max(0.58 * PIXEL, p_gap * (0.52 + 0.68 * p_pulse));
      float d = max(x - ray * sqrt(taper), abs(y) - reach);
      float hot = taper * (1.0 - smoothstep(0.0, ray, x));
      vec3 col = mix(mix(c2, c0, taper), c1, hot * p_pulse);
      return vec4(col, fillw(d, 0.055));
    }
    float cell = clamp(floor((along * 0.5 + 0.5) * p_count), 0.0, p_count - 1.0);
    float blink = 0.5 + 0.5 * sin(p_phase + 2.4 * cell);
    float dy = abs(y - reach * ((2.0 * cell + 1.0) / p_count - 1.0));
    float r = (0.055 + p_spread * 0.27) * (0.32 + 0.68 * blink);
    float star = min(x + 5.5 * dy, 5.5 * x + 1.55 * dy) - r;
    float d = min(star, 1.8 * (x + dy) - 0.58 * r);
    float shine = 1.0 - smoothstep(0.0, r, x + dy);
    return vec4(mix(c0, c1, 0.45 + 0.55 * max(shine, blink)), fillw(d, 0.08));
  }`,
});
