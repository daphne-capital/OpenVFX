import { defineShape } from '../core/define.ts';

export const instarFold = defineShape({
  name: 'instar-fold',
  about: 'A ring of larval skin with a ventral proleg, a lateral breathing spot and a saddle stripe.',
  params: { stripe: 0.25, leg: 1, spot: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = uv * vec2(1.14, 1.0);
    float body = length(p) - 0.79;
    float foot = length((p - vec2(0.16,-0.71)) * vec2(1.08,0.87)) - 0.226 * p_leg;
    float d = min(body,foot);
    float rim = length(p - vec2(0.12,0.15));
    vec3 col = mix(c0, c1, smoothstep(0.54,0.84,rim));
    float stripe = abs(p.x + 0.24 - 0.38*p.y*p.y) - p_stripe;
    col = mix(col,c2,fillw(max(stripe,0.06-p.y),0.24));
    col = mix(col,c1,fillw(p.y + 0.39 - 0.22*p.x*p.x,0.3));
    float eyelet = length(p - vec2(0.13,p_spot-0.14));
    col = mix(col,c2,fillw(eyelet-0.16,0.17));
    col = mix(col,c1*0.48,fillw(eyelet-0.086,0.1));
    return vec4(inked(col,d),fillw(d,0.55));
  }`,
});

export const instarHead = defineShape({
  name: 'instar-head',
  about: 'Plump cheek, beaded eye and short feelers of the newly exposed head.',
  params: { blink: 1, extend: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = uv * 1.34;
    float face = length(p*vec2(1.0,0.97))-0.82;
    float cheek = length((p-vec2(0.39,-0.32))*vec2(0.92,1.0))-0.43;
    float d = min(face,cheek);
    vec2 a = vec2(0.16,0.67);
    vec2 b = vec2(0.29,0.46)*p_extend;
    vec2 q = vec2(abs(p.x),p.y)-a;
    float stalk = length(q-b*clamp(dot(q,b)/dot(b,b),0.0,1.0))-0.047;
    float tip = length(q-b)-0.094;
    float outline = min(d,min(stalk,tip));
    vec3 skin = mix(c0,c1,smoothstep(0.54,0.94,length(p-vec2(0.12,0.18))));
    vec3 col = mix(c1,skin,fillw(d,0.4));
    col = mix(col,c0,fillw(tip,0.1));
    vec2 e = (p-vec2(0.32,-0.04))*vec2(1.0,1.0/p_blink);
    col = mix(col,c2,fillw(length(e)-0.228,0.24));
    col = mix(col,c1*0.24,fillw(length(e-vec2(0.032,0.0))-0.179,0.16));
    col = mix(col,c2,fillw(length(e-vec2(0.085,0.073))-0.059,0.07));
    float mouth = max(abs(length(p-vec2(0.71,-0.26))-0.18)-0.034,p.y+0.31);
    col = mix(col,c1*0.44,fillw(mouth,0.08));
    return vec4(inked(col,outline*1.4),fillw(outline,0.4));
  }`,
});

export const instarCap = defineShape({
  name: 'instar-cap',
  about: 'Domed head casing with a splitting crown, serrated rim and a hollow underside as it pivots free.',
  params: { split: 0, hollow: 0, lip: 0.13 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = uv*1.16;
    float dome = length(p*vec2(1.0,0.97))-0.94;
    float teeth = abs(fract(p.x*3.5+0.1)-0.5)*0.24;
    float edge = 0.06+0.34*p.x+teeth;
    float rim = edge-p.y;
    float jag = abs(fract(4.1*p.y)-0.5)*0.36;
    float fracture = abs(p.x+0.25-0.34*p.y+jag)-0.072*p_split;
    fracture = max(fracture,p.y-0.08-0.88*p_split);
    float d = max(max(dome,rim),-fracture);
    float ridge = abs(length((p-vec2(0.05,-0.08))*vec2(1.0,0.91))-0.8);
    vec3 col = mix(c0,c1,smoothstep(0.52,1.04,length(p-vec2(-0.15,0.36))));
    col = mix(col,c2,fillw(max(ridge-0.046,abs(p.x+0.31)-0.32),0.08));
    col = mix(col,c1,fillw(-rim-0.17,0.15));
    col = mix(col,c2,fillw(-rim-p_lip*0.55,0.1));
    float hollow = length(vec2(p.x,(p.y-0.19-0.34*p.x)/max(0.08,p_hollow)))-0.77;
    float cavity = max(hollow,0.05-p_hollow);
    col = mix(col,c0,fillw(cavity,0.25));
    col = mix(col,c1*0.52,fillw(cavity+0.105,0.18));
    float bevel = abs(hollow+0.16)-0.039;
    col = mix(col,c2,fillw(max(max(bevel,0.33-p_hollow),p.x+0.22),0.08));
    d = min(d,cavity);
    return vec4(inked(col,d),fillw(d,0.46));
  }`,
});
