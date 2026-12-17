import { defineShape } from '../core/define.ts';

export const rollingCell = defineShape({
  name: 'rolling-cell',
  about: 'Elastic membrane with rotating crescents.',
  params: { angle: 0, thickness: 0.1, ripple: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = rot2(p_angle) * uv * 1.35;
    float r = length(q);
    float a = atan(q.y, q.x + 0.00001);
    float d = r - 0.8 + p_ripple * (sin(a*3.0 + 0.4) + 0.45*cos(a*5.0));
    float band = abs(d) - 0.5*p_thickness;
    float gleam = smoothstep(0.65, 0.92, cos(a - 0.55)) + 0.65*smoothstep(0.78, 0.98, -cos(a));
    vec3 col = mix(c0, c1, smoothstep(-0.5,0.5,sin(a*2.0)));
    col = mix(col,c2,gleam);
    return vec4(inked(col,band*2.2), max(fill(band),EDGE*0.72*halo(max(band,0.0),0.13)));
  }`,
});

export const cellInterior = defineShape({
  name: 'cell-interior',
  about: 'A mottled fluid body with an eccentric nucleus and a scattering of vacuoles.',
  params: { angle: 0, nucleus: 0.31, ripple: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = rot2(p_angle) * uv;
    float r = length(q);
    float a = atan(q.y, q.x + 0.00001);
    float d = r - 0.8 + p_ripple * (sin(a*3.0 + 0.4) + 0.45*cos(a*5.0));
    float n = vnoise(9.0*q + PLAY*8.0);
    vec3 col = mix(c0,c1,clamp(r*0.85 + 0.3*n,0.0,1.0));
    vec2 z = q - vec2(-0.23,0.11);
    float nd = length(z * vec2(0.91,1.09)) - p_nucleus + 0.045*(n - 0.5);
    col = mix(col,c2,fill(nd));
    col = mix(col,c1,fill(nd + 0.085));
    col = mix(col,c2,fill(length(z - vec2(-0.06,0.04)) - p_nucleus*0.34));
    float beads = min(length(q-vec2(0.43,-0.1))-0.14,length(q-vec2(0.23,0.41))-0.085);
    beads = min(beads, length(q-vec2(-0.05,-0.52))-0.11);
    col = mix(col,c2,fill(beads));
    col = mix(col,c0,fill(beads+0.044));
    return vec4(inked(col,d),fill(d));
  }`,
});
