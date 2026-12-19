import { defineShape } from '../core/define.ts';

export const lookingGlass = defineShape({
  name: 'snout-looking-glass',
  about: 'Bevelled oval mirror with a cut rim and moving diagonal catches of light.',
  params: { bevel: 0.06, shine: 0, flutes: 20 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float d = r - 0.96;
    float inset = d + p_bevel;
    float facet = cos(atan(uv.y, uv.x + 0.00001) * p_flutes);
    float band = abs(uv.x - 0.48 * uv.y - p_shine);
    float glint = fillw(band - 0.056, 0.1) + fillw(abs(band - 0.12) - 0.014, 0.04);
    vec3 glass = mix(c1 * 0.26, c0 * 0.57, clamp(0.44 + 0.44 * uv.y + 0.14 * uv.x, 0.0, 1.0));
    glass = mix(glass, c2, 0.36 * glint);
    vec3 rim = mix(c0, c2, 0.48 + 0.32 * facet + 0.18 * uv.y);
    vec3 col = mix(rim, glass, fillw(inset, 0.1));
    col = mix(col, c0, stroke(inset + 0.043, 0.014));
    return vec4(inked(col, d * 2.0), fillw(d, 0.22));
  }`,
});

export const changelingProfile = defineShape({
  name: 'changeling-profile',
  about: 'A side portrait with swept hair, a blinking eye and a jaw that stretches into a canine muzzle.',
  params: { side: 1, grow: 0, reach: 0.4, depth: 0.13, lid: 1, forelock: 0.1 },
  glsl: `float oval(vec2 q, vec2 radii) {
    return (length(q / radii) - 1.0) * min(radii.x, radii.y);
  }
  float lineSeg(vec2 q, vec2 a, vec2 b) {
    vec2 v = b - a;
    return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
  }
  vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x * p_side, uv.y);
    float g = p_grow;
    float tip = 0.407 + g * p_reach;
    float deep = mix(0.064, p_depth, g);
    float skull = oval(q - vec2(-0.023, 0.11), vec2(0.377, 0.452));
    float jaw = lineSeg(q, vec2(0.002,-0.107), vec2(0.197,-0.231)) - 0.133;
    float neck = lineSeg(q, vec2(-0.132,-0.19), vec2(-0.18,-0.52)) - 0.172;
    float flesh = min(skull, min(neck, jaw));
    float bridge = lineSeg(q, vec2(0.282,0.076), vec2(tip,-0.071 + g * 0.055)) - 0.052;
    float taper = g * smoothstep(0.28,tip,q.x);
    float snout = lineSeg(q, vec2(0.252,-0.128), vec2(tip - 0.047,-0.088)) - deep * (1.11 - 0.38 * taper);
    float chin = lineSeg(q, vec2(0.185,-0.24), vec2(tip - 0.105,-0.23 + 0.073*g)) - (0.081 + g * 0.025 - 0.044*taper);
    float nose = oval(q - vec2(tip,-0.067 + 0.062 * g), vec2(0.043 + 0.057*g,0.037 + 0.061*g));
    float face = min(flesh,min(min(bridge,snout),min(nose,chin)));
    float hair = oval(q - vec2(-0.084,0.238), vec2(0.412,0.418));
    hair = max(hair, min(q.x + 0.055 - 0.24*q.y, 0.32 - q.y + 0.16*q.x));
    float lock = lineSeg(q,vec2(-0.19,0.436),vec2(0.236,0.41+p_forelock)) - 0.104;
    hair = min(hair,lock);
    float earTip = 0.53 + 0.32*g;
    float wolfEar = max(max(abs(q.x + 0.23 + 0.24*(q.y - 0.44)) - 0.42*(earTip - q.y),0.36-q.y),q.y-earTip);
    hair = min(hair,wolfEar);
    float coat = oval(q - vec2(-0.136,-0.704),vec2(0.47,0.237));
    coat = max(coat,-0.77-q.y + 0.42*q.x*q.x);
    float collar = lineSeg(q,vec2(-0.359,-0.429),vec2(0.076,-0.531)) - 0.075;
    float d = min(min(face,hair),min(coat,collar));
    vec3 shade = 0.31*c1;
    vec3 col = mix(c0, c2, 0.32 * smoothstep(-0.26,0.24,q.x));
    col = mix(col,c1,0.48*fillw(q.x+0.053+0.47*q.y,0.18));
    col = mix(col,c2,0.55*g*fillw(min(snout,chin),0.13));
    col = mix(col,shade,fillw(hair,0.12));
    float sweep = abs(oval(q-vec2(-0.071,0.235),vec2(0.35,0.355))) - 0.022;
    col = mix(col,c1,fillw(max(sweep,hair+0.032),0.065));
    col = mix(col,c2,fillw(wolfEar + 0.055,0.06)*g);
    float ear = oval(q - vec2(-0.082,0.012),vec2(0.089,0.122));
    col = mix(col,c0,fillw(ear,0.08));
    col = mix(col,c1,fillw(ear + 0.039,0.06));
    col = mix(col,c1,fillw(coat,0.22));
    col = mix(col,c2,fillw(collar,0.09));
    vec2 e = q - vec2(0.208,0.122);
    float eye = oval(e,vec2(0.092,0.064*p_lid));
    float brow = lineSeg(e,vec2(-0.105,0.104 + 0.041*g),vec2(0.082,0.088 - 0.054*g)) - 0.023;
    col = mix(col,shade,fillw(min(brow,eye - 0.018),0.048));
    col = mix(col,c2,fillw(eye,0.06));
    col = mix(col,shade,fillw(max(eye,length(e-vec2(0.041,0.0))-0.042),0.04));
    float lip = lineSeg(q,vec2(0.194,-0.178+0.075*g),vec2(tip-0.052,-0.198+0.08*g)) - 0.016 - 0.009*g;
    col = mix(col,shade,fillw(lip,0.04));
    col = mix(col,shade,fillw(nose,0.064)*g);
    col = mix(col,c2,g*fillw(length(q-vec2(tip+0.019,0.007))-0.023,0.03));
    float rim = fillw(-d - 0.019, 0.035) * (1.0 - step(0.0, p_side));
    col = mix(col,c0,0.83 * rim);
    return vec4(inked(col,d*2.8),fillw(d,0.12));
  }`,
});
