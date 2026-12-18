import { defineShape } from '../core/index.ts';

// All distances below are in radii of the sphere. A tongue bends more at
// its narrow end; the two travelling waves carry a kink from root to tip.
export const orbCrown = defineShape({
  name: 'flame-orb-crown',
  about: 'A round bed of fire drawn up into five uneven, curling tips.',
  params: { height: 1, curl: 1, phase: 0, motion: 1 },
  glsl: `float tongue(vec2 q, float root, float span, float h, float lean, float clock) {
    float t = clamp((q.y - 0.18) / h, 0.0, 1.0);
    float sway = sin(6.4*t-clock) + 0.36*sin(10.0*t-2.0*clock);
    float x = root + lean*t + p_curl*t*(0.13*sway - 0.09*t);
    float w = span*(1.0-t)*(1.0+0.27*sin(9.0*t-clock));
    return max(abs(q.x-x)-w, max(0.18-q.y, q.y-0.18-h));
  }
  vec4 shape(vec2 uv) {
    vec2 q = uv*2.85;
    float a = p_phase;
    float beat = 0.12*p_motion;
    float d = length(q)-1.02;
    d = min(d, tongue(q, -0.75, 0.34, p_height*(1.07+beat*sin(a)), -0.14, a));
    d = min(d, tongue(q, -0.42, 0.45, p_height*(1.59+beat*sin(2.0*a+1.5)), -0.11, a+2.3));
    d = min(d, tongue(q, 0.02, 0.57, p_height*(1.94+beat*sin(a+2.0)), 0.16, a+4.0));
    d = min(d, tongue(q, 0.49, 0.42, p_height*(1.36+beat*cos(2.0*a)), 0.28, a+1.0));
    d = min(d, tongue(q, 0.78, 0.31, p_height*(0.87+beat*cos(a)), 0.19, a+3.0));
    float heat = -d + 0.08*sin(7.0*q.y-a+4.0*q.x);
    vec3 col = mix(c0,c1,smoothstep(0.045,0.16,heat));
    col = mix(col,c2,smoothstep(0.17,0.29,heat));
    return vec4(inked(col,d/2.85),fillw(d/2.85,0.32));
  }`,
});

export const orbMantle = defineShape({
  name: 'flame-orb-mantle',
  about: 'A spherical shell with curved streams of fire folding around the hot centre.',
  params: { phase: 0, twist: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv*1.12;
    float r = length(q);
    float d = r-1.0;
    float a = p_phase + p_twist*(3.6*r + 0.5*sin(4.0*q.y-p_phase));
    vec2 v = vec2(q.x*cos(a)-q.y*sin(a),q.y*cos(a)+q.x*sin(a));
    float curl = (2.0*v.x*v.y + 0.24*v.x)*0.24;
    float heat = 1.0-r + curl + 0.05*sin(7.0*v.x-3.0*v.y);
    vec3 col = mix(c0,c1,smoothstep(0.06,0.16,heat));
    col = mix(col,c2,smoothstep(0.33,0.43,heat));
    return vec4(inked(col,d/1.12),fill(d/1.12));
  }`,
});

export const orbKernel = defineShape({
  name: 'flame-orb-kernel',
  about: 'An incandescent seed with a pointed lick of light on one side.',
  params: { phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv*1.6;
    float a = p_phase;
    float y = max(q.y,0.0);
    q.x += y*(0.28*sin(4.0*y-a)+0.15);
    float d = length(vec2(q.x*(1.0+0.62*y),q.y*0.8))-0.86;
    float h = smoothstep(-0.58,-0.02,d);
    return vec4(mix(c0,c1,h),fillw(d/1.6,0.6));
  }`,
});
