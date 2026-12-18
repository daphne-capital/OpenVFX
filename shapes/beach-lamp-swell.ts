import { defineShape } from '../core/define.ts';

/** A low shore light with a flared weather hood, a caged pane and a foot buried in the surf. */
export const shoreLantern = defineShape({
  name: 'shore-lantern',
  about: 'A staked lantern, its glass darkening independently of the weather hood.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float stem = max(x - max(0.145, min(0.32, 0.58 * PIXEL / max(ASPECT, 0.1))), abs(y + 0.405) - 0.531);
  float socket = max(x - 0.33, abs(y - 0.113) - 0.058);
  float caseD = max(x - (0.38 + 0.31 * y), abs(y - 0.392) - 0.24);
  float cap = max(x - 0.83 + 2.48 * (y - 0.62), abs(y - 0.723) - 0.116);
  float lip = max(x - 0.86, abs(y - 0.615) - 0.033);
  float stud = length(vec2(uv.x * 0.5, y - 0.867)) - 0.084;
  float d = min(min(stem, socket), min(caseD, min(stud, min(lip, cap))));
  float pane = max(x - (0.278 + 0.31 * y), abs(y - 0.38) - 0.189);
  float metal = 0.34 * (1.0 - smoothstep(-0.16, 0.04, uv.x)) + 0.48 * fillw(abs(y - 0.637) - 0.018, 0.1);
  vec3 body = mix(c0, c1, metal);
  float shine = 1.0 - smoothstep(0.04, 0.45, length(vec2(uv.x, (y - 0.38) * 1.45)));
  vec3 glass = mix(c0, mix(c1, c2, 0.32 + 0.68 * shine), p_power);
  float wick = length(vec2(uv.x * 0.57, y - 0.38)) - 0.164 * p_power;
  glass = mix(glass, c2, fillw(wick, 0.145) * p_power);
  return vec4(inked(mix(body, glass, fillw(pane, 0.25)), d * 1.7), fillw(d, 0.32));
}`,
});

export const brokenLight = defineShape({
  name: 'shore-broken-light',
  about: 'Four tapering fragments of a single reflection sliding across the ripples.',
  params: { phase: 0, shift: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float d = 2.0;
  for (int i = 0; i < 4; i++) {
    float j = float(i);
    float offset = p_shift + j * 2.2;
    vec2 centre = vec2(0.14 * sin(offset + p_phase), 0.56 - 0.373*j + 0.065*sin(p_phase - offset));
    float halfWidth = (0.57 - 0.082*j) * (1.0 + 0.2*cos(p_phase + offset));
    vec2 q = (uv - centre) / vec2(halfWidth, 0.14 - 0.018*j);
    d = min(d, (length(q) - 1.0) * 0.12);
  }
  return vec4(mix(c0, c1, smoothstep(0.3, 0.75, uv.y)), fillw(d, 0.13));
}`,
});

/** A finite lens of water. The crest leans into its leading face and catches a second streak just below it. */
export const beachSwell = defineShape({
  name: 'beach-swell',
  about: 'A rolling wave with a scalloped foam lip, a submerged curl and thin backwash.',
  params: { front: 0, height: 1.45, breadth: 0.9, phase: 0, grain: 0, rim: 0.07 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * 3.0;
  float y = uv.y * 2.0;
  float t = p_phase;
  float r = (x - p_front) / p_breadth;
  float h = exp(-r * r * (r > 0.0 ? 2.85 : 0.83));
  float edge = 1.0 - smoothstep(2.12, 2.96, abs(x));
  float chop = 0.041 * sin(5.0*x - t) + 0.026 * sin(9.0*x + 1.3*t + p_grain);
  float level = -0.54 + edge * (chop + h * p_height);
  float bed = -0.56 - edge * (0.83 + 0.082 * sin(3.4*x - t) + 0.034 * sin(7.7*x + t));
  float depth = level - y;
  float froth = p_rim * (1.0 + 0.44 * sin(19.0*x - t) + 0.23 * sin(34.0*x + t));
  float dist = max(max(-depth, bed - y), abs(x) - 2.91);
  float hue = clamp(0.92 - 0.89 * depth + 0.13 * sin(4.5*x + 10.0*y - t), 0.0, 1.0);
  if (EDGE < 0.2) hue = floor(hue * 3.0 + 0.5) / 3.0;
  vec3 water = mix(c1, c0, hue);
  float lip = fillw((depth - froth * (1.0 + 0.76*h)) * 0.5, 0.08);
  float curl = abs(depth - (0.20 + 0.24*h + 0.065*sin(5.1*x - t))) - 0.035;
  float vein = fillw(curl * 0.5, 0.06) * smoothstep(-0.25, 0.55, sin(3.2*x - t) + h);
  float wash = fillw((abs(y - bed - 0.05) - 0.033) * 0.5, 0.06);
  water = mix(water, c2, max(lip, max(0.65 * vein, 0.44 * wash)));
  return vec4(inked(water, dist * 1.65), fillw(dist * 0.5, 0.25));
}`,
});
