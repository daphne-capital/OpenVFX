import { defineShape } from '../core/index.ts';

// A shallow perspective projection keeps the nearer end of the card taller.
export const flipCard = defineShape({
  name: 'check-flip-card',
  about: 'Foil-edged card with a woven diamond back and a recessed face.',
  params: { turn: 0, breadth: 0.6, frame: 0.05, gleam: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float a = p_turn * 3.141593;
    float side = sin(a);
    float face = abs(cos(a));
    float w = p_breadth * face + 0.032 * abs(side);
    vec2 q = vec2(uv.x * p_breadth / max(w, 0.001), uv.y);
    q.y *= 1.0 + 0.22 * q.x * side * sign(cos(a));
    vec2 b = abs(q) - vec2(p_breadth - 0.105, 0.695);
    float d = length(max(b, vec2(0.0))) + min(max(b.x, b.y), 0.0) - 0.105;
    float foil = fillw(d + p_frame, 0.06);
    float shine = halo(abs(q.x - 0.42 * q.y - p_gleam), 0.23);
    vec3 rim = mix(c1, c2, 0.24 + 0.38 * (q.y + 0.8) + 0.15 * shine);
    vec3 field = c0 * (0.42 + 0.15 * q.y);
    vec2 v = abs(q / vec2(p_breadth, 0.8));
    float corner = abs(v.x + v.y - 1.54);
    float notch = stroke(corner, 0.044) * fillw(0.64 - min(v.x,v.y), 0.05);
    if (p_turn < 0.5) {
      vec2 weave = abs(fract(vec2(q.x + q.y, q.x - q.y) * 3.5 + 0.5) - 0.5);
      float net = stroke(min(weave.x, weave.y), 0.064);
      float diamond = (v.x + v.y) * 0.5;
      field = mix(field, c1, 0.32 * net);
      field = mix(field, c0 * 0.36, fillw(diamond - 0.36, 0.1));
      field = mix(field, c2, stroke(diamond - 0.36, 0.024));
      float star = sqrt(abs(q.x)) + sqrt(abs(q.y * 0.72));
      field = mix(field, c1, fillw(star - 0.48, 0.12));
    } else {
      float facet = fillw(0.55 - v.y - 0.43 * v.x, 0.08);
      field = mix(field, c1, 0.12 * facet);
      float pip = abs(q.x) + abs(abs(q.y) - 0.603);
      field = mix(field, c2, fillw(pip - 0.057, 0.05));
      float rule = stroke(abs(q.y) - 0.603, 0.019) * fillw(abs(abs(v.x)-0.36)-0.17, 0.04);
      field = mix(field, c1, rule);
    }
    field = mix(field, c2, notch);
    field = mix(field, c1, 0.23 * shine);
    vec3 paint = mix(rim, field, foil * smoothstep(0.04, 0.24, face));
    return vec4(inked(paint, d), fillw(d, 0.14));
  }`,
});

export const litTick = defineShape({
  name: 'check-flip-tick',
  about: 'A rounded pen traces a short downstroke and a long glowing upsweep.',
  params: { progress: 1, breadth: 0.6, weight: 0.078, haloSize: 0.16, heat: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 start = vec2(-0.63 * p_breadth, 0.015);
    vec2 bend = vec2(-0.19 * p_breadth, -0.25);
    vec2 tip = vec2(0.64 * p_breadth, 0.302);
    vec2 first = (bend - start) * min(1.0, p_progress * 3.0);
    vec2 last = (tip - bend) * clamp(1.5 * p_progress - 0.5, 0.0, 1.0);
    vec2 v = uv - start;
    vec2 z = uv - bend;
    float left = length(v - first * clamp(dot(v,first) / max(0.00001,dot(first,first)), 0.0, 1.0));
    float right = length(z - last * clamp(dot(z,last) / max(0.00001,dot(last,last)), 0.0, 1.0));
    float d = min(left, p_progress < 0.33333 ? left : right) - p_weight;
    float pen = fillw(d, 0.07);
    float heat = EDGE < 0.2 ? fillw(d - p_haloSize * p_heat * 0.4, 0.04)
                            : halo(max(0.0, d), p_haloSize) * p_heat;
    float edge = fillw(d - 0.033, 0.06);
    vec3 paint = mix(c1, c2, edge);
    float centre = smoothstep(0.18, 0.55, (c0.r + c0.g + c0.b) / 3.0);
    paint = mix(paint, mix(c1, c0, centre), pen);
    paint = mix(paint, c1, 0.18 * fillw(d + 0.034, 0.04));
    return vec4(paint, max(edge, heat));
  }`,
});

export const checkGlint = defineShape({
  name: 'check-flip-glint',
  about: 'A narrow four-point sparkle flares at the tip of a pen.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float d = q.x * 1.2 + q.y + 3.8 * q.x * q.y - 0.88;
    return vec4(mix(c0, c1, fillw(d + 0.48, 0.1)), fillw(d, 0.12));
  }`,
});
