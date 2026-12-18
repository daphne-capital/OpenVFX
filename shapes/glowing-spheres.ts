import { defineShape } from '../core/define.ts';

// Rotate the meridians on a hemisphere while the light stays fixed in screen space.
export const trailPearl = defineShape({
  name: 'trail-pearl',
  about: 'A glassy sphere with a moving seam, a reflected crescent and a pin of light.',
  params: { angle: 0, fruit: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / 0.88;
    float d = length(uv) - 0.88;
    float z = sqrt(max(0.0, 1.0 - dot(q,q)));
    vec3 n = vec3(q, z);
    float lambert = dot(n, vec3(-0.46, 0.62, 0.63));
    float lightness = smoothstep(-0.12, 0.86, lambert);
    if (EDGE < 0.2) lightness = 0.08 + 0.92 * step(0.41, lambert);
    vec3 paint = mix(c1, c0, lightness);
    float seam = dot(n, vec3(0.86*cos(p_angle), 0.5, 0.86*sin(p_angle)));
    float band = max(fillw(abs(seam-0.23)-0.105, 0.13), 0.68*fillw(abs(seam+0.51)-0.063, 0.08));
    paint = mix(paint, c2, (1.0-p_fruit) * band * 0.78);
    float rim = smoothstep(0.65, 0.97, length(q));
    paint = mix(paint, c0, rim * 0.88);
    float gleam = fillw(length((q-vec2(-0.33,0.43))*vec2(0.83,1.39))-0.22, 0.2);
    float fleck = fillw(length(q-vec2(-0.06,0.61))-0.073, 0.08);
    float bounce = fillw(abs(length(q+vec2(0.11,-0.08))-0.86)-0.055,0.08) * smoothstep(0.18,0.56,q.x-q.y);
    paint = mix(paint,c2,max(max(gleam,fleck),0.72*bounce));
    return vec4(inked(paint,d),fill(d));
  }`,
});

// Keep the halo inside a padded quad as the ball shrinks below a pixel.
export const trailHalo = defineShape({
  name: 'trail-halo',
  about: 'A soft pool of light with a clear margin around its outer edge.',
  params: { weight: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float lightLevel = halo(r, 0.48) * (1.0-smoothstep(0.52,0.83,r));
    if (EDGE < 0.2) lightLevel = fillw(r - 0.67*p_weight, 0.3);
    return vec4(c0, lightLevel*p_weight);
  }`,
});

export const trailSprig = defineShape({
  name: 'trail-sprig',
  about: 'A short stem with a pointed leaf folded along its vein.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = uv - vec2(0.24,0.21);
    vec2 f = vec2(dot(p,vec2(0.85,0.53)),dot(p,vec2(-0.53,0.85)));
    float leaf = length(vec2(f.x,abs(f.y)+0.42))-0.74;
    float stem = length(uv-vec2(-0.29,-0.42)-vec2(-0.18,0.75)*clamp(dot(uv+vec2(0.29,0.42),vec2(-0.18,0.75))/0.5949,0.0,1.0))-0.079;
    float d = min(stem,leaf);
    vec3 paint = mix(c1,c0,step(0.0,f.y));
    return vec4(inked(paint,d),fillw(d,0.35));
  }`,
});
