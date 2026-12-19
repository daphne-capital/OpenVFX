import { defineShape } from '../core/define.ts';

// Both layers see the same rays. The sky is at infinity, so moving closer only enlarges the stone.
const view = `
vec3 skyRay(vec3 v) {
  float s = sin(p_elevation), c = cos(p_elevation);
  vec3 w = vec3(v.x, c*v.y + s*v.z, c*v.z - s*v.y);
  float a = sin(p_yaw), b = cos(p_yaw);
  return vec3(b*w.x + a*w.z, w.y, b*w.z - a*w.x);
}`;

export const flyaroundSky = defineShape({
  name: 'flyaround-sky', about: 'Fixed star sphere seen by a moving camera.',
  params: { yaw: 0, elevation: 0, cells: 48, flare: 0 },
  glsl: `${view}
vec4 shape(vec2 uv) {
  vec3 ray = normalize(skyRay(vec3(uv, -1.85)));
  vec2 sky = vec2(atan(ray.x, ray.z) + 3.14159265, asin(ray.y)) * (p_cells / 6.2831853);
  vec2 cell = mod(floor(sky), p_cells);
  float h = hash21(cell + 1.7);
  vec2 local = fract(sky) - 0.5 - 0.55 * (vec2(hash21(cell), hash21(cell + 4.6)) - 0.5);
  local.x *= length(ray.xz);
  float w = mix(0.047 + 0.068 * h*h, 0.025 + 0.045 * h, p_flare);
  float d = length(local) - w;
  if (p_flare > 0.5) {
    vec2 q = sqrt(abs(local));
    d = min(d, (q.x + q.y - 0.41) * 0.4);
  }
  float border = smoothstep(0.0, 0.22, 0.96 - length(uv));
  float mask = fillw(d, 0.12) * step(0.18 + 0.28 * p_flare, h);
  return vec4(mix(c0, c1, h), mask * (EDGE > 0.2 ? border : step(0.4, border)));
}`,
});

export const flyaroundStone = defineShape({
  name: 'flyaround-stone', about: 'Perspective intersection with a chipped ellipsoid, pitted in body space.',
  params: { yaw: 0, elevation: 0, turn: 0, major: 1, range: 3.45, pits: 1 },
  glsl: `${view}
vec3 body(vec3 v) {
  vec3 t = vec3(0.866*v.x + 0.5*v.y, 0.866*v.y - 0.5*v.x, v.z);
  float a = sin(p_turn), b = cos(p_turn);
  return vec3(b*t.x - a*t.z, t.y, b*t.z + a*t.x);
}
// Each pair of rock faces clips the ray to a slab; retain the frontmost visible plane.
vec2 slab(vec3 o, vec3 v, vec3 n, float halfSize) {
  float speed = dot(v, n);
  float inv = (speed < 0.0 ? -1.0 : 1.0) / max(abs(speed), 0.00001);
  float mid = -dot(o, n)*inv;
  float span = abs(inv)*halfSize;
  return vec2(mid-span, mid+span);
}
vec4 shape(vec2 uv) {
  vec3 axes = vec3(p_major, 0.74, 0.85);
  vec3 eye = body(skyRay(vec3(0.0, 0.0, p_range))) / axes;
  vec3 ray = normalize(body(skyRay(vec3(uv, -1.85))) / axes);
  float along = -dot(eye, ray);
  vec3 closest = eye + along * ray;
  float edge = length(closest) - 1.0;
  float halfChord = sqrt(max(0.0, 1.0 - dot(closest, closest)));
  float nearT = along - halfChord, farT = along + halfChord;
  vec3 face = vec3(0.0);
  for (int i=0; i<8; i++) {
    float z = (float(i)+0.4)/8.0;
    float theta = 2.4*float(i);
    vec3 n = vec3(sqrt(1.0-z*z)*vec2(cos(theta),sin(theta)), z);
    float chip = 0.075 * cos(3.7 * float(i));
    vec2 span = slab(eye - n * chip, ray, n, 0.855 + 0.085*sin(float(i)*5.2));
    if (span.x > nearT) { face = -sign(dot(n,ray))*n; nearT = span.x; }
    farT = min(farT, span.y);
  }
  float d = max(edge, (nearT - farT)*0.22) / p_range;
  if (d > 0.05) return vec4(c0, 0.0);
  vec3 pt = eye + ray * nearT;
  vec3 base = normalize(pt);
  vec3 normal = normalize((base + 1.7 * face) / axes);
  vec3 key = body(normalize(vec3(-0.76, 0.95, 0.55)));
  vec3 sight = -normalize(ray*axes);
  // Distances to scars live on the stone, not on the camera plane.
  vec3 grid = pt * 2.32 + vec3(PLAY, fract(PLAY * 3.1), fract(PLAY * 7.3));
  vec3 tile = floor(grid);
  vec2 tag = tile.xy + tile.z*6.31;
  float h = hash21(tag);
  vec3 offset = vec3(hash21(tag + 2.4), hash21(tag - 5.1), hash21(tag + 8.7)) - 0.5;
  vec3 q = fract(grid) - 0.5 - offset * (0.42 - 0.33*h);
  float r = length(q) / ((0.125 + 0.205*h) * p_pits);
  float bowl = 1.0 - smoothstep(0.69, 0.83, r);
  float lip = 1.0 - smoothstep(0.05, 0.19, abs(r-0.87));
  vec3 tangent = q - dot(q,normal)*normal;
  normal = normalize(normal + tangent * (3.5*lip - 4.0*bowl));
  float flakes = vnoise(pt.xy*9.0 + pt.z*5.0) + 0.42*vnoise(pt.yz*24.0 - pt.x*13.0);
  float sun = dot(normal,key);
  float fresnel = pow(1.0 - clamp(dot(normal,sight),0.0,1.0), 3.0);
  float value = sun + 0.36*(flakes-0.7) + 0.17*lip - 0.32*bowl;
  float day = smoothstep(-0.24, 0.45, value);
  float glint = max(smoothstep(0.49, 1.0, value), 0.8*fresnel);
  vec3 shade = mix(c1 * (0.42 + 0.34*flakes), c0, day);
  float grit = vnoise(pt.xz*37.0 + pt.y*17.0);
  float stone = 0.78 + 0.16*flakes + 0.18*grit;
  vec3 rgb = mix(shade, c2, glint) * stone * (1.0 - 0.34*bowl + 0.08*lip);
  return vec4(inked(rgb,d*2.0),fillw(d,0.24));
}`,
});
