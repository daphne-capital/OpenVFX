import { defineShape } from '../core/index.ts';

// Mirror a pair of slanted, tapered wings about the abdomen. Only the wings
// foreshorten on the upstroke, leaving the feelers and body in place.
export const dustButterfly = defineShape({
  name: 'dust-butterfly',
  about: 'A butterfly with scalloped hindwings, divided forewings and paired eye spots.',
  params: { open: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x), uv.y);
    vec2 w = vec2(q.x / p_open, q.y);
    vec2 a = w - vec2(0.43, 0.27);
    vec2 f = vec2(0.78*a.x + 0.626*a.y, -0.626*a.x + 0.78*a.y);
    float fore = (length(vec2(f.x / 0.56, f.y / (0.256 + 0.14*f.x))) - 1.0) * 0.27;
    vec2 b = w - vec2(0.31, -0.22);
    vec2 h = vec2(0.79*b.x - 0.61*b.y, 0.61*b.x + 0.79*b.y);
    float hind = (length(h / vec2(0.39, 0.247)) - 1.0) * 0.27;
    hind += 0.019 * cos(22.0*h.y) * smoothstep(0.0, 0.34, h.x);
    float wing = min(fore, hind);
    float abdomen = (length((q + vec2(0.0, 0.055)) / vec2(0.057, 0.32)) - 1.0) * 0.065;
    float head = length(q - vec2(0.0, 0.23)) - 0.075;
    float feeler = max(abs(q.x - 1.48*(q.y-0.22)*(q.y-0.22)) - 0.016, abs(q.y-0.38)-0.16);
    float body = min(min(abdomen, head), min(feeler, length(q - vec2(0.151, 0.54))-0.034));
    float d = min(body, wing);
    float eye = length((h - vec2(0.15, 0.0)) * vec2(0.86, 1.0));
    float spots = min(length(f-vec2(0.375, 0.07))-0.054, length(f-vec2(0.305, -0.082))-0.039);
    float vein = abs(f.y + 0.047 - 0.18*f.x) - 0.014;
    vec3 paint = mix(c0, c2, smoothstep(0.06, 0.76, w.x)*0.24);
    paint = mix(paint, c1, fillw(wing * -1.0 - 0.056, 0.2));
    paint = mix(paint, c1, fillw(min(max(vein, fore), eye-0.118), 0.16));
    paint = mix(paint, c2, fillw(min(spots, eye-0.071), 0.12));
    paint = mix(paint, c1, fillw(body, 0.14));
    return vec4(inked(paint, d), fillw(d, 0.32));
  }`,
});
