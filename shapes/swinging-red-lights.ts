import { defineShape } from '../core/index.ts';

export const pendantCage = defineShape({
  name: 'pendant-cage',
  about: 'Suspension wire, ceiling ferrule and rolled reflector with an open guard.',
  params: { length: 2.4 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = vec2(uv.x, (uv.y+1.0)*(p_length+1.15)*0.5-1.0);
    vec2 q = vec2(abs(a.x),a.y);
    float lead = max(q.x-max(0.09,0.56*PIXEL/ASPECT),abs(q.y-p_length*0.5)-p_length*0.5);
    float clampD = max(q.x-0.235,abs(q.y-p_length+0.095)-0.105);
    float stem = max(q.x - 0.19, abs(q.y - 0.66) - 0.21);
    float hat = max(q.x + q.y * 0.89 - 0.82, abs(q.y - 0.39) - 0.235);
    float lip = max(q.x - 0.81, abs(q.y - 0.15) - 0.085);
    float rim = max(q.x - 0.48, abs(q.y + 0.69) - 0.069);
    float wire = max(abs(q.x - 0.52 - 0.13*q.y) - 0.044, abs(q.y + 0.265) - 0.43);
    float d = min(min(lead,clampD),min(min(stem, hat), min(lip, min(rim, wire))));
    float facet = smoothstep(-0.4, -0.32, a.x - 0.3*a.y) - smoothstep(-0.1, 0.01, a.x);
    vec3 metal = mix(c0, c1, 0.36 + 0.42 * facet);
    metal = mix(metal, c2, 0.82 * (1.0 - smoothstep(0.013,0.035,abs(q.y-0.195))));
    return vec4(inked(metal,d), fillw(d,0.22));
  }`,
});

export const pendantGlass = defineShape({
  name: 'pendant-glass',
  about: 'Convex fluted lens and its local light spill.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 2.35;
    float d = length(max(abs(q)-vec2(0.18,0.24),0.0))-0.26;
    float rib = 0.5 + 0.5*cos(37.0*q.y + q.x*q.x*5.0);
    float hot = 1.0-smoothstep(0.02,0.22,length(vec2(q.x,0.54*q.y)));
    float glint = 1.0-smoothstep(0.015,0.063,length(vec2(q.x+0.29,max(abs(q.y-0.065)-0.16,0.0))));
    vec3 glass = mix(c1,c0,0.54 + 0.37*rib);
    glass = mix(glass,c2,max(hot*p_power,glint*0.76));
    float body = fillw(d,0.32);
    float haze = 0.0;
    if (EDGE > 0.2) haze = 0.74*p_power*pow(max(0.0,1.0-length(uv)),2.0);
    vec3 paint = mix(c0,inked(glass*(0.26+0.74*p_power),d),body);
    return vec4(paint,max(body,haze));
  }`,
});

export const pendantPool = defineShape({
  name: 'pendant-pool',
  about: 'Oval footprint with a travelling dark notch below the beam.',
  params: { shade: 0.5, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float dist = length(uv);
    float notch = length((uv-vec2(0.46*p_sweep,0.0))*vec2(2.1,1.6))-p_shade;
    float body = EDGE < 0.2 ? fillw(dist-0.78,0.35) : pow(max(0.0,1.0-dist),1.35);
    vec3 lightPool = mix(c0,c1,smoothstep(0.18,0.91,dist));
    return vec4(mix(lightPool,c2,fillw(notch,0.21)),body);
  }`,
});

export const pendantShaft = defineShape({
  name: 'pendant-shaft',
  about: 'Splayed light shaft with a moving interruption and an axial streak.',
  params: { spread: 0.65, power: 1, shade: 0.2, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float t = 0.5-0.55*uv.y;
    float w = mix(0.16,p_spread,t);
    float edge = abs(uv.x)-w;
    float d = max(edge,abs(uv.y)-0.90);
    float miss = abs(uv.x-p_sweep*w);
    float slit = 1.0-smoothstep(0.04 + 0.13*p_shade,0.22 + 0.25*p_shade,miss/max(w,0.01));
    float blocked = p_shade*slit*smoothstep(0.22,0.39,t);
    float shaft = 1.0-smoothstep(0.0,max(PIXEL,0.38*w),abs(uv.x));
    float fade = 1.0-smoothstep(0.7,1.0,t);
    vec3 paint = mix(c0,c1,0.45*t);
    paint = mix(paint,c2,0.22*shaft);
    if (EDGE < 0.2) {
      float cut = max(abs(uv.x)-w*(0.27+0.57*p_power),abs(uv.y)-0.90);
      return vec4(paint*(0.38+0.51*p_power)*(1.0-blocked),fillw(cut,0.18));
    }
    float a = (0.54+0.33*shaft+0.12*(1.0-t))*p_power*fade;
    return vec4(paint*(1.0-0.82*blocked),fillw(d,0.16)*a);
  }`,
});
