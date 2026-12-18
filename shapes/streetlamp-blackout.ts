import { defineShape } from '../core/index.ts';

// The nearest post owns this strip of the street. Its light dies when the
// leading curl crosses its glass, not when the tail finishes passing it.
export const streetLanterns = defineShape({
  name: 'street-lanterns',
  about: 'A row of iron lanterns with tapered panes, fan-shaped light and a travelling blackout.',
  params: { count: 3, span: 1.68, height: 2, beam: 0.53, sweep: 0.57, part: 0 },
  glsl: `float lampBox(vec2 q, vec2 b) {
  vec2 d = abs(q) - b;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  vec2 world = uv * 2.85;
  float pitch = 2.0 * p_span / (p_count - 1.0);
  float slot = clamp(floor((world.x + p_span) / pitch + 0.5), 0.0, p_count - 1.0);
  float post = slot * pitch - p_span;
  float show = 1.0 - smoothstep(0.79 + 0.025 * slot, 0.975, U);
  float outAt = 0.06 + p_sweep * (post + p_span + 0.68) / (2.0 * p_span + 1.36);
  float lit = (1.0 - smoothstep(outAt - 0.027, outAt + 0.022, U))
            * (1.0 - 0.5 * exp(-pow(abs(U - outAt + 0.057) * 70.0, 2.0)));
  if (show < 0.01) return vec4(c0, 0.0);
  float foot = -1.52;
  vec2 q = vec2(world.x - post, (world.y - foot) / max(0.001, show) - p_height);
  float x = abs(q.x) / max(0.001, show);
  float y = q.y;
  float pane = lampBox(vec2(x, y), vec2(0.203 + y * 0.23, 0.235));
  if (p_part < 0.5) {
    float depth = clamp(-y / p_height, 0.0, 1.0);
    float w = min(pitch * 0.475, p_beam) * lit;
    float fan = max(x - mix(0.09 * lit, w, depth), max(y + 0.08, -y - p_height));
    float pool = length(vec2(x, (y + p_height) * 4.8)) - w;
    float ray = fillw(fan / 2.85, 0.2);
    float poolMask = fillw(pool / 2.85, 0.16);
    float hot = 1.0 - smoothstep(0.0, 0.13 + w * depth, x);
    float a = max(poolMask * 0.85, ray * (0.22 + hot * 0.25) * (1.0 - 0.52 * depth));
    if (EDGE < 0.2) a = max(poolMask, ray * step(0.54, hot));
    return vec4(mix(c0, c1, poolMask), a * step(0.01, lit));
  }
  if (p_part < 1.5) {
    float stem = lampBox(vec2(x, y + p_height * 0.5), vec2(0.041 - y * 0.012, p_height * 0.5));
    float base = lampBox(vec2(x, y + p_height - 0.15), vec2(0.115, 0.147));
    float ledge = lampBox(vec2(x, y + p_height - 0.044), vec2(0.184, 0.044));
    float neck = lampBox(vec2(x, y + 0.31), vec2(0.13 + (y + 0.31) * 0.56, 0.09));
    float lip = lampBox(vec2(x, y + 0.245), vec2(0.204, 0.03));
    float hat = max(x - 0.342 + (y - 0.25) * 1.36, max(0.25 - y, y - 0.469));
    float tip = length(vec2(x, y - 0.499)) - 0.058;
    float frame = min(min(min(stem, base), min(ledge, neck)), min(min(lip, pane), min(hat, tip)));
    float trim = min(lip, min(ledge, abs(y - 0.264) - 0.021));
    float bevel = 1.0 - smoothstep(0.004, 0.031, abs(frame + 0.019));
    vec3 metal = mix(c0 * 0.35, c1, 0.22 + 0.45 * bevel + 0.24 * (1.0 - step(0.0, trim)));
    metal = mix(metal, c2 * 0.25, fillw((pane + 0.034) / 2.85, 0.04));
    return vec4(metal, fillw(frame / 2.85, 0.065));
  }
  if (p_part > 2.5) {
    float age = clamp((U - outAt) / 0.145, 0.0, 1.0);
    float arc = atan(q.y, q.x + 0.00001) + PLAY * 3.14 + slot * 1.73;
    float rays = abs(sin(arc * 3.0));
    float reach = 0.12 + (0.41 + 0.09 * cos(arc * 3.0)) * (1.0 - (1.0 - age) * (1.0 - age));
    float d = abs(length(q) - reach) * 0.65 + rays * 0.14;
    float spark = fillw((d - 0.078 * (1.0 - age)) / 2.85, 0.035);
    return vec4(mix(c1, c0, age), spark * step(0.001, age) * (1.0 - step(0.99, age)));
  }
  float glass = max(pane + 0.034, 0.018 - x);
  float r = length(vec2(x, y));
  float aura = halo(r / 2.85, 0.24 * lit + 0.001);
  float body = fillw(glass / 2.85, 0.038);
  vec3 light = mix(c0, c1, 1.0 - smoothstep(0.04, 0.24, r));
  float star = abs(x - 0.355) + abs(y) * 2.4;
  float glint = fillw((star - 0.082 * lit) / 2.85, 0.02);
  float shine = EDGE < 0.2 ? glint : max(glint, 0.67 * aura);
  return vec4(mix(c2, light, body), max(body, shine) * lit);
}`,
});

export const blackoutRoll = defineShape({
  name: 'blackout-roll',
  about: 'Overlapping scallops of soot roll along the lamps, folding back into a thin tail.',
  params: { span: 1.68, height: 2, sweep: 0.57, radius: 0.46, curl: 0.29 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 2.85;
  float phase = clamp((U - 0.06) / p_sweep, 0.0, 1.0);
  float head = (phase * 2.0 - 1.0) * (p_span + 0.68);
  float seed = PLAY * 6.28;
  float ripple = vnoise(q * 8.0 - vec2(phase * 9.0, seed));
  float cloud = 5.0;
  float fold = 5.0;
  for (int j = 0; j < 8; j++) {
    float i = float(j);
    float px = head - 0.324 * i;
    float arc = phase * 8.0 + i * 1.74 + seed;
    float py = p_height - 1.52 + p_curl * (0.48 * sin(arc) + 0.26 * i);
    float grow = smoothstep(-p_span - 0.68, -p_span - 0.08, px);
    float die = 1.0 - smoothstep(0.05 + p_sweep + i * 0.018, 0.19 + p_sweep + i * 0.014, U);
    float leave = 1.0 - smoothstep(p_span, p_span + 0.66, px);
    float radius = p_radius * (1.0 - 0.075 * i) * (1.0 + 0.16 * cos(arc)) * grow * leave * die;
    vec2 d = q - vec2(px, py);
    float billow = length(d * vec2(0.91, 1.04)) - radius;
    cloud = min(cloud, billow + (1.0 - step(0.006, radius)));
    vec2 eddy = d + radius * vec2(cos(arc), sin(arc)) * 0.39;
    fold = min(fold, length(eddy) - radius * 0.69);
  }
  float edge = cloud + (ripple - 0.5) * 0.122;
  float ridge = 1.0 - smoothstep(0.0, 0.135, abs(fold + 0.044 * ripple));
  float rim = 1.0 - smoothstep(0.0, 0.086, abs(edge));
  vec3 soot = mix(c0, c1 * 0.52, 0.11 + 0.32 * ridge + 0.09 * ripple);
  soot = mix(soot, c2, 0.27 * rim);
  return vec4(inked(soot, edge / 2.85), fillw(edge / 2.85, 0.145));
}`,
});
