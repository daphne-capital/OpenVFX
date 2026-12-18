import { defineShape } from '../core/index.ts';

// Each tuft follows an expanding circle whose centre drops as the fibres
// leave the plate. Solve for the circle through this pixel before combing it.
export const brushTufts = defineShape({
  name: 'brush-tufts',
  about: 'Splayed bundles of combed fibres with uneven clipped ends and a trailing exposure.',
  params: { phase: 0, count: 20, lean: 0.3, spread: 0.7, tilt: 0.72, blur: 0.6, seed: 0, ghost: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, (uv.y - 0.12) / p_tilt);
    float dip = 0.24 / p_tilt;
    float k = 0.58*0.58 - dip*dip;
    float b = 0.31*0.58 - q.y*dip;
    float h = dot(q,q) - 0.31*0.31;
    float t = clamp((sqrt(max(0.0, b*b + k*h)) - b)/k, 0.0, 1.0);
    q.y += dip*t;
    float r = length(q);
    float a = atan(q.y, q.x + 0.00001) - p_phase + p_lean*t*t;
    float slot = a * p_count / 6.2831853;
    float id = mod(floor(slot + 0.5), p_count);
    float f = fract(slot + 0.5) - 0.5;
    float cut = hash21(vec2(id, p_seed));
    float w = p_spread * (0.35 + 0.16*t) * (0.9 + 0.18*cut);
    float strand = (f / w + 1.0) * 1.5;
    float fibre = hash21(vec2(id + p_seed, floor(strand)));
    float tip = 0.831 + 0.074*cut + 0.084*(fibre - 0.5);
    float pitch = 6.2831853 * r / p_count;
    float edge = max(r - tip, 0.305 - r);
    float d = max(edge, (abs(f) - w)*pitch);
    float groove = abs(fract(strand) - 0.5);
    float hair = smoothstep(0.29, 0.5, groove);
    if (p_ghost > 0.5) {
      float smear = p_blur * (0.18 + 0.82*t);
      float trail = max(max(r - (0.869 + 0.035*cut), 0.34 - r), (abs(f + 0.08) - w - smear*0.38)*pitch);
      float coverage = fillw(trail, 0.18);
      float opacity = EDGE < 0.2 ? 1.0 : 0.22 + 0.45*smear;
      return vec4(mix(c0, c1, 0.45*t), coverage * opacity);
    }
    d = max(d, (groove - 0.53 + 0.18*smoothstep(0.38, 0.93, t))*pitch*w*0.667);
    vec3 dye = mix(c0, c1, step(0.68, cut));
    vec3 col = mix(c2, dye, 0.28 + 0.72*smoothstep(0.02, 0.68, t));
    col = mix(col, c2, 0.48*hair);
    col *= 0.74 + 0.26*fibre;
    return vec4(col, fillw(d, 0.045));
  }`,
});

export const brushStock = defineShape({
  name: 'brush-stock',
  about: 'Raised circular backing plate with a rolled lip, rotating bolt heads and a hexagonal spindle.',
  params: { phase: 0, tilt: 0.72 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, (uv.y - 0.18)/p_tilt);
    float r = length(q);
    float d = min(r - 0.404, length(q + vec2(0.0, 0.078/p_tilt)) - 0.408);
    float a = atan(q.y, q.x + 0.00001) - p_phase;
    float facet = mod(a + 0.523599, 1.047198) - 0.523599;
    vec2 local = r*vec2(cos(facet), sin(facet));
    vec3 col = c1 * 0.57;
    col = mix(col, c0, fillw(r - 0.397, 0.08));
    col = mix(col, c1, fillw(r - 0.344, 0.08));
    col = mix(col, c2, stroke(r - 0.369, 0.014)*smoothstep(-0.22, 0.18, q.y-q.x));
    col = mix(col, c2, fillw(length(local-vec2(0.276, 0.0))-0.028, 0.035));
    col = mix(col, c0, fillw(local.x - 0.148, 0.06));
    col = mix(col, c2, fillw(local.x - 0.118, 0.05));
    col = mix(col, c1, fillw(r - 0.068, 0.04));
    return vec4(inked(col, d), fillw(d, 0.2));
  }`,
});

export const brushTracks = defineShape({
  name: 'brush-tracks',
  about: 'Broken concentric speed strokes following the bristle ends.',
  params: { phase: 0, blur: 0.6, tilt: 0.72 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x * 1.14, (uv.y * 1.14 + 0.12)/p_tilt);
    float r = length(q);
    float a = atan(q.y, q.x + 0.00001) - p_phase;
    float d = 1.0;
    for (int i = 0; i < 3; i++) {
      float j = float(i);
      float s = fract(a*0.47746483 + j*0.37);
      float tail = 0.12 + p_blur*(0.66-0.11*j);
      float w = max(0.029 - 0.005*j, PIXEL*0.7)*smoothstep(0.0, tail*0.72, s);
      d = min(d, max(abs(r - 0.858 - 0.051*j) - w, max(s-tail, 0.015-s)*1.6));
    }
    return vec4(mix(c0, c1, smoothstep(0.87, 0.96, r)), fillw(d, 0.035));
  }`,
});
