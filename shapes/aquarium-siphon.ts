import { defineShape } from '../core/index.ts';

// A straight pickup tube, a quarter-circle elbow and a short length of ribbed hose.
export const siphonHose = defineShape({
  name: 'siphon-hose',
  about: 'A curved aquarium siphon with a flared glass intake and corrugated outlet.',
  params: { bore: 0.15, bend: 0.69 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 1.7;
    float r = p_bore;
    float b = p_bend;
    vec2 arc = q - vec2(b, 0.52);
    if (q.x < -1.7*r || q.x > 1.51 || q.y < -0.72*r || q.y > b + 0.55 + 1.1*r) {
      return vec4(c0, 0.0);
    }
    float side = q.x;
    float run = q.y;
    if (arc.x > 0.0) {
      side = b - arc.y;
      run = 0.52 + b * 1.5707963 + arc.x;
    } else if (arc.y > 0.0) {
      side = b - length(arc);
      run = 0.52 + b * atan(arc.y, max(-arc.x, 0.0001));
    }
    if (abs(side) > 1.7*r) { return vec4(c0, 0.0); }
    float flute = smoothstep(0.53, 0.65, run);
    float ridge = 0.5 + 0.5 * cos(56.0 * run);
    float neck = 1.0 - smoothstep(0.22, 0.44, run);
    float collar = 1.0 - smoothstep(0.045, 0.055, abs(run - 0.44));
    float radius = r * (1.0 + 0.34 * neck + 0.24 * collar + flute * (0.12 * ridge - 0.1));
    float wall = max(abs(side) - radius, max(-run, q.x - 1.48));
    float across = side / radius;
    float gleam = 1.0 - smoothstep(0.06, 0.22, abs(across + 0.48));
    vec3 tint = mix(c0, c1, smoothstep(-0.6, 0.85, across));
    tint = mix(tint, c1, 0.53 * flute * (1.0 - ridge));
    tint = mix(tint, c2, gleam * (0.94 - 0.5 * flute) + 0.23 * collar);
    float lip = length(q * vec2(1.0, 2.55)) - r * 1.56;
    float d = min(wall, lip) / 1.7;
    vec3 rim = mix(c0, c2, smoothstep(-r, r, -q.x));
    rim = mix(rim, c1 * 0.46, 1.0 - smoothstep(-0.5*r, -0.34*r, lip));
    tint = mix(tint, rim, 1.0 - smoothstep(-0.01, 0.01, lip));
    return vec4(inked(tint, d * 2.7), fillw(d, 0.12));
  }`,
});
