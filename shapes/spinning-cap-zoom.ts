import { defineShape } from '../core/define.ts';

export const pushIn = defineShape({
  name: 'cap-push-in',
  about: 'Sample closer to the focus point by the reciprocal of the camera magnification.',
  params: { magnification: 1 }, warp: true,
  glsl: `vec2 warp(vec2 uv) {
    vec2 ray = (uv - ANCHOR) * vec2(ASPECT, 1.0);
    return ray * (0.5 / max(p_magnification, 1.0) - 0.5);
  }`,
});

export const ballCap = defineShape({
  name: 'spinning-ball-cap',
  about: 'A six-panel cap with curved piping, eyelets, a raised button and a double-stitched bill.',
  params: { bill: 1, crown: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(0.16, 0.11);
    float x = q.x;
    float y = q.y / p_crown;
    float hem = -0.08 + 0.10*x*x - 0.065*x;
    float dome = length(vec2(x + 0.025*y, y*0.98)) - 0.588;
    float cloth = max(dome, hem-y);
    float button = length(vec2((x+0.015)*0.78, y-0.59))-0.051;
    float h = clamp(y / 0.59, 0.0, 1.0);
    float curve = sqrt(max(0.0, 1.0-h*h));
    float seam = x - 0.055*curve + 0.02*h;
    float side = x + 0.41*curve + 0.02*h;
    vec3 fabric = mix(c1, c0, 0.15 + 0.62 * smoothstep(-0.56, 0.18, x-0.25*y));
    fabric = mix(fabric, c2, 0.80 * fillw(-seam, 0.25));
    float piping = min(abs(seam), abs(side));
    fabric = mix(fabric, c1, stroke(piping, 0.019));
    fabric = mix(fabric, c1, fillw(y-hem-0.073, 0.2));
    fabric = mix(fabric, c0, stroke(y-hem-0.068, 0.018));
    float hole = min(length(vec2(x+0.142,y-0.367)), length(vec2(x+0.409,y-0.262)));
    fabric = mix(fabric, c2, fillw(hole-0.037, 0.08));
    fabric = mix(fabric, c1, fillw(hole-0.022, 0.06));
    vec2 emblem = vec2((x-0.294)*1.18 + (y-0.208)*0.32, y-0.208);
    float badge = abs(emblem.x) + abs(emblem.y);
    fabric = mix(fabric, c1, fillw(badge-0.168, 0.21));
    fabric = mix(fabric, c0, fillw(badge-0.112, 0.16));
    fabric = mix(fabric, c2, fillw(abs(emblem.x)*0.64+abs(emblem.y)-0.054, 0.09));
    fabric = mix(fabric, c1, fillw(button, 0.1));
    // A swept front edge curls down over a contrasting underside.
    float t = (x - 0.01) / p_bill;
    float top = q.y - 0.018*p_crown + 0.205*t*t - 0.068*t;
    float depth = 0.238 * sqrt(max(0.0, 1.0 - pow(clamp(abs(t-0.5)*2.0, 0.0, 1.0), 2.0)));
    float brim = max(max(top, -top-depth), max(-t,t-1.0));
    vec3 visor = mix(c1, c0, 0.85 * fillw(-top-depth*0.66, 0.16));
    visor = mix(visor, c2, stroke(top+depth*0.46, 0.018));
    float d = min(min(cloth, button), brim);
    vec3 paint = mix(fabric, visor, fillw(brim, 0.2));
    return vec4(inked(paint, d), fillw(d, 0.2));
  }`,
});
