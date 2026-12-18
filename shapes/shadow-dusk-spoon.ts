import { defineShape } from '../core/define.ts';

export const spoonProfile = defineShape({
  name: 'dusk-spoon-profile',
  about: 'A flared handle and hollow pear-shaped bowl, seen in polished metal or projected in shade.',
  params: { bowl: 0.188, grip: 0.049, cast: 0, shine: 0.5, dusk: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x * 1.28;
    float y = uv.y * 1.28;
    float h = smoothstep(-0.83, -0.18, y);
    float w = max(min(0.15,0.80*PIXEL), p_grip * (1.61 - 0.51*h + 0.21*smoothstep(0.02, 0.31, y)));
    float handle = length(vec2(x, y-clamp(y,-0.78,0.35))) - w;
    vec2 q = vec2(x / (p_bowl * (1.0 + 0.32*(y-0.56))), (y-0.56)/0.30);
    float bowl = (length(q)-1.0)*p_bowl;
    float d = min(handle,bowl) - 0.014*pow(max(0.0,1.0-abs(handle-bowl)/0.056),2.0);
    if (p_cast > 0.5) {
      float soft = smoothstep(-0.65,0.85,y);
      vec3 shade = mix(c0,c1,0.28*soft) * (0.16+0.12*soft);
      float edge = fillw(d,0.24);
      if (EDGE > 0.2) edge = mix(edge,halo(max(0.0,d),0.056),0.46*soft);
      return vec4(inked(shade,d*2.0),edge);
    }
    float rim = smoothstep(0.76,0.91,length(q));
    float band = smoothstep(-0.88,0.66,q.x-0.4*q.y);
    vec3 well = mix(c1*0.42,c0,band);
    float crescent = abs(length(q-vec2(-0.17,0.13))-0.89);
    float glint = fillw(crescent-0.11,0.14)*smoothstep(0.08,0.44,q.x-q.y);
    well = mix(well,c2,max(glint,rim*(0.72-0.26*q.x)));
    float bevel = smoothstep(-0.9,0.85,x/w);
    vec3 stem = mix(c2,c1,bevel);
    stem = mix(stem,c0,fillw(abs(x/w+0.13)-0.31,0.22));
    vec3 metal = mix(stem,well,smoothstep(0.25,0.32,y));
    float gleam = fillw(abs(y+0.5*x-p_shine)-0.047,0.09);
    metal = mix(metal,c2,0.88*gleam)*(1.0-0.32*p_dusk);
    return vec4(inked(metal,d*2.4),fillw(d,0.25));
  }`,
});

export const lastDaylight = defineShape({
  name: 'dusk-spoon-daylight',
  about: 'Low slanting light in a pool with broken horizontal reflections.',
  params: { dusk: 0, grain: 5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = vec2(uv.x,uv.y+0.09*uv.x);
    float r = length(p);
    float d = r-0.88;
    float light = clamp(0.5-0.48*p.x+0.35*p.y,0.0,1.0);
    vec3 base = mix(c1*0.68,c0,smoothstep(0.05,0.91,light));
    float row = (p.y+0.8)*p_grain;
    float offset = hash21(vec2(floor(row),PLAY));
    float dash = abs(fract(row)-0.5) + 0.55*abs(p.x+0.46-0.45*offset);
    float streak = fillw(dash-0.19,0.1)*(1.0-smoothstep(0.64,0.85,r));
    float reflection = 1.0-smoothstep(0.04,0.55,abs(p.x+0.45+0.19*p.y));
    base = mix(base,c2,0.68*reflection+0.14*smoothstep(0.65,0.86,r));
    base = mix(base,c0,0.80*streak);
    base = mix(base,c1*0.42,0.65*p_dusk);
    float a = fillw(d,0.62);
    if (EDGE > 0.2) a *= 1.0-smoothstep(0.59,0.92,r);
    return vec4(inked(base,d*2.0),a);
  }`,
});

export const settingDisc = defineShape({
  name: 'dusk-spoon-sun',
  about: 'A low sun clipped by the horizon and crossed by two narrow cloud gaps.',
  params: { sink: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float d = max(length(uv)-0.83,p_sink-uv.y);
    d = max(d,0.045-abs(uv.y+0.32));
    d = max(d,0.026-abs(uv.y+0.06));
    vec3 sun = mix(c1,c0,smoothstep(-0.6,0.44,uv.y));
    sun = mix(sun,c2,0.6*smoothstep(0.25,0.81,uv.y));
    return vec4(inked(sun,d*1.6),fillw(d,0.35));
  }`,
});
