import { defineShape } from '../core/index.ts';

// Fold each sector onto a single spoke. The edges of the felloe and the hub
// share its silhouette, so no ink line cuts across the spoke at a joint.
export const struckWheel = defineShape({
  name: 'struck-wheel',
  about: 'Spoked wheel with a bevelled segmented rim, socketed hub and inset pins.',
  params: { spokes: 8, turn: 0, band: 0.16, spoke: 0.06, glint: 0, bearing: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 1.08;
    float r = length(q);
    float a = atan(q.y, q.x + 0.00001) - p_turn;
    float stepAngle = 6.2831853 / p_spokes;
    float sector = mod(a + stepAngle * 0.5, stepAngle) - stepAngle * 0.5;
    vec2 local = r * vec2(cos(sector), sin(sector));
    float across = abs(local.y);
    float spoke = max(across - p_spoke * (1.24 - 0.48 * r), r - (1.0 - p_band * 0.4));
    float rim = abs(r - (1.0 - p_band * 0.5)) - p_band * 0.5;
    float hub = r - 0.245;
    float outline = min(min(rim, spoke), hub);
    float key = dot(q, vec2(-0.48, 0.85));
    vec3 wood = mix(c1, c0, smoothstep(-0.016, 0.016, local.y));
    float strip = abs(r - (1.0 - p_band * 0.42)) - p_band * 0.25;
    float join = smoothstep(0.008, 0.026, stepAngle * 0.5 - abs(sector));
    vec3 tyre = mix(c1, c0, fillw(strip, 0.12) * join);
    tyre = mix(tyre, c2, fillw(abs(r - 0.969) - 0.018, 0.045) * smoothstep(-0.6, 0.6, key));
    float pin = length(local - vec2(1.0 - p_band * 0.5, 0.0)) - p_band * 0.14;
    tyre = mix(tyre, c2, fillw(pin, 0.055));
    vec3 paint = mix(wood, tyre, fillw(rim, 0.16));
    vec3 cap = mix(c1, c2, fillw(r - 0.18, 0.19));
    cap = mix(cap, c0, fillw(r - 0.113, 0.12));
    cap = mix(cap, c1, fillw(r - 0.066, 0.07));
    paint = mix(paint, cap, fillw(hub, 0.2));
    float facing = dot(q, vec2(cos(p_bearing), sin(p_bearing)));
    paint = mix(paint, c2, p_glint * smoothstep(0.46, 1.0, facing));
    return vec4(inked(paint, outline * 1.5), fillw(outline, 0.16));
  }`,
});

export const axleStar = defineShape({
  name: 'axle-star',
  about: 'A sharp four-point reflection with short diagonal rays and a soft corona.',
  params: { x: 0.5, y: 0, reach: 0.35, tilt: 0, soft: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv - vec2(p_x, p_y);
    float cs = cos(p_tilt);
    float sn = sin(p_tilt);
    vec2 v = vec2(cs * q.x + sn * q.y, cs * q.y - sn * q.x);
    vec2 f = abs(v) * vec2(1.0, 1.24);
    vec2 b = abs(vec2(v.x + v.y, v.y - v.x)) * 0.7071;
    float d = min(max(f.x, f.y) * 0.16 + min(f.x, f.y) - 0.16 * p_reach,
                  max(b.x, b.y) * 0.21 + min(b.x, b.y) - 0.115 * p_reach);
    float r = length(q);
    float body = fillw(d, 0.07);
    float bloom = halo(r, p_reach * 0.66) * p_soft;
    vec3 rays = mix(c1, c0, smoothstep(0.0, 0.16 * p_reach, -d));
    return vec4(mix(c2, rays, body), max(body, bloom * 0.78));
  }`,
});
