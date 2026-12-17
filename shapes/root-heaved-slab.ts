import { defineShape } from '../core/index.ts';

// The origin of the local slab is its bottom centre. The short, receding
// edges of the top face shear independently of the front fascia.
export const heavedConcrete = defineShape({
  name: 'heaved-concrete',
  about: 'A chipped paving slab with a rough aggregate face and a forked stress fracture.',
  params: { span: 1.25, depth: 0.28, turn: 0, x: 0, y: 0, split: 0, box: 2.1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * p_box - vec2(p_x, p_y);
    float co = cos(p_turn), si = sin(p_turn);
    vec2 a = vec2(dot(q, vec2(co,si)), dot(q,vec2(-si,co)));
    float h = a.y - p_depth;
    float top = clamp(h / 0.29, 0.0, 1.0);
    a.x -= 0.27 * top - 0.12;
    float chip = 0.055 * max(0.0, vnoise(a * 19.0 + PLAY * 4.0) - 0.48);
    float edge = max(abs(a.x)-p_span, max(-a.y, h-0.29));
    edge = max(edge,(abs(a.x)-p_span+abs(a.y-(p_depth+0.29)*0.5)-(p_depth+0.29)*0.5+0.07)*0.71);
    float d = edge + chip;
    float seam = a.x - p_span * 0.23 - top * 0.24 + 0.16 * abs(h) + 0.07 * sin(h * 32.0) + 0.024 * sin(h*67.0);
    float fork = abs(seam - 1.7 * (h - 0.09));
    float fissure = min(abs(seam),max(fork,0.09-h));
    float crack = max(fissure - 0.044, 0.29 - h - p_split * 0.85);
    float grit = hash21(floor((a + PLAY) * vec2(26.0,32.0)));
    float aggregate = smoothstep(0.84, 0.98, grit);
    vec3 stone = mix(c0, c2, 0.48 + 0.16 * vnoise(a * 6.0));
    vec3 front = mix(c1, c0, 0.34 + 0.15 * grit);
    vec3 col = mix(front, stone, smoothstep(-0.014, 0.0, h));
    col *= 0.96 - 0.32 * aggregate + 0.04 * grit;
    col = mix(col, c2, 0.77 * fillw(abs(h + 0.022) - 0.015, 0.06));
    col *= 1.0 - 0.36 * fillw(a.y - 0.052, 0.08);
    col *= 1.0 - 0.77 * fillw(crack, 0.06);
    return vec4(inked(col, d*1.8), fillw(d, 0.12));
  }`,
});
