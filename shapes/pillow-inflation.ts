import { defineShape } from '../core/define.ts';

/** Pinched cloth corners stay out at the seam while the middle takes on air. */
export const pillowCase = defineShape({
  name: 'inflating-pillow-case',
  about: 'A soft pillow with gathered corners, a corded lower seam and folds pulled taut by air.',
  params: { air: 1, cord: 0.045 },
  glsl: `vec4 shape(vec2 point) {
  vec2 uv = point * 1.24;
  vec2 a = abs(uv);
  float air = p_air;
  float pinch = 0.21 - 0.025 * air;
  float slack = (1.0 - air) * 0.1 * cos(5.4 * uv.x);
  vec2 q = vec2(a.x - pinch * a.y * a.y, abs(uv.y + slack) - pinch * a.x * a.x);
  vec2 box = q - vec2(0.69, 0.62);
  float d = length(max(box, 0.0)) + min(max(box.x, box.y), 0.0) - 0.1;
  float tuck = a.y - 0.9 * a.x;
  float folds = fillw(abs(tuck) - 0.07 * smoothstep(0.31, 0.79, a.x), 0.18)
              * smoothstep(0.37, 0.8, a.x) * (1.0 - smoothstep(0.81, 0.91, a.x));
  float hem = uv.y + slack + 0.5 - 0.34 * uv.x * uv.x;
  float shade = smoothstep(-0.8, 0.33, -uv.y + uv.x * 0.28 + dot(uv,uv) * 0.29 - 0.45);
  vec3 cloth = mix(c0, c1, 0.65 * shade);
  float crown = length((uv - vec2(-0.18, 0.29)) * vec2(1.02, 1.8));
  cloth = mix(cloth, c2, (1.0 - smoothstep(0.1, 0.79, crown)) * (0.26 + air * 0.22));
  cloth = mix(cloth, c1, 0.68 * fillw(hem, 0.24));
  cloth = mix(cloth, c2, 0.89 * stroke(hem, p_cord));
  cloth = mix(cloth, c1, 0.86 * folds);
  float rim = stroke(d + 0.064, p_cord * 0.74);
  cloth = mix(cloth, c2, rim * 0.74);
  return vec4(inked(cloth, d), fillw(d, 0.36));
}`,
});
