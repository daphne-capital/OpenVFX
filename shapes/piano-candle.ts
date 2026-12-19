import { defineShape } from '../core/define.ts';

// All passes sample the same keyboard. In particular the upper half of the
// reflection changes plane at each sharp, rather than crossing it like a decal.
export const keybed = defineShape({
  name: 'piano-keybed',
  about: 'A keybed in perspective, the spill on its keys or the broken lip of a reflected light.',
  params: { pass: 0, count: 9, reach: 0.58, band: 0.04, depth: 0.64, height: 0.06, drift: 0, warmth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = uv.x / (1.0 - 0.115*y);
  float k = (x / 1.76 + 0.5) * p_count;
  float edge = abs(fract(k) - 0.5);
  float seam = (0.5 - edge) * 1.76 / p_count;
  float stepKey = mod(floor(k + 0.5), 7.0);
  float hasSharp = step(0.5,stepKey) * step(0.5,abs(stepKey - 3.0)) * step(0.5,k) * step(k,p_count-0.5);
  float sharpX = (0.5 - edge - 0.29) * 1.76 / p_count;
  float sharp = max(sharpX, max(-0.055 - y, y - 0.56));
  float raised = hasSharp * fillw(sharp, 0.055);
  float top = raised * smoothstep(-0.055, -0.055 + p_height, y);
  float rim = max(abs(x) - 0.89, abs(y + 0.01) - 0.615);
  float face = max(abs(x) - 0.88, abs(y) - 0.55);
  float gap = smoothstep(0.002, max(0.012, PIXEL*0.55),seam);
  float deck = fillw(face,0.08);
  float q = (y - top*p_height + 0.045) / p_depth;
  vec2 local = vec2(x - p_drift, q);
  float r = length(local);
  float lamp = exp(-3.2*r*r) * p_warmth;
  if (p_pass < 0.5 || p_pass > 2.5) {
    float grain = 0.9 + 0.1*hash21(vec2(floor(k),PLAY));
    float shadow = hasSharp * fillw(max(sharpX-0.024, -0.105-y), 0.08);
    vec3 enamel = mix(c0,c2,0.25 + 0.2*smoothstep(0.1,0.56,-y));
    vec3 ivory = mix(enamel,c1,0.38 + 0.42*lamp) * grain * (0.76 + 0.19*lamp);
    ivory = mix(ivory,c0*0.48,shadow*0.73) * (0.48 + 0.52*gap);
    ivory += c1*0.18*fillw(abs(y+0.527)-0.009,0.022)*gap;
    vec3 rail = c0*(0.19 + 0.23*gap*step(y,-0.53)) + c2*0.4*fillw(abs(y-0.572)-0.009,0.025);
    vec3 ebony = c0*(0.09 + 0.16*top) + c2*top*0.13*lamp;
    ebony += c1*top*0.34*(1.0-smoothstep(0.001,0.012,abs(sharpX+0.009)));
    ebony += c2*0.45*fillw(abs(y+0.052-p_height)-0.008,0.02);
    if (p_pass > 2.5) return vec4(inked(ebony,sharp*4.0),raised);
    return vec4(inked(mix(rail,ivory,deck), rim*3.0),fillw(rim,0.12));
  }
  float shine = mix(0.32+0.68*gap,0.24+0.66*top,raised);
  if (EDGE <= 0.2) shine = max(step(0.011,seam),step(0.5,top));
  float delta = abs(r - p_reach);
  if (p_pass < 1.5) {
    float spill = halo(r,p_reach*1.18);
    float flare = halo(delta,p_band*4.7);
    vec3 bounce = mix(c1,c2,0.45 + 0.27*flare);
    if (EDGE <= 0.2) {
      float reflection = fillw(r-p_reach*0.94,0.1) * step(0.014,seam) * (1.0-step(0.5,raised));
      float grainLight = hash21(vec2(floor(k),PLAY));
      vec3 litKey = mix(bounce,c0,0.24+0.52*spill) * (0.77+0.23*grainLight);
      return vec4(litKey*p_warmth,deck*reflection);
    }
    return vec4(mix(bounce,c0,0.34+0.6*spill)*p_warmth,deck*(0.61*spill+0.5*flare)*shine);
  }
  float w = p_band*(0.85 - 0.24*q + 0.15*local.x);
  float line = fillw(delta-w,0.04);
  float hot = 1.0 - smoothstep(0.0,w*1.1,delta);
  vec3 light = mix(c0,c1,hot*0.78) * (1.0-0.32*raised);
  return vec4(light*p_warmth,deck*shine*max(line,EDGE*0.87*halo(delta,3.4*w)));
}`,
});

export const pianoVotive = defineShape({
  name: 'piano-votive',
  about: 'A low wax candle with an elliptical rim and wick, or its curling tongue of light.',
  params: { flame: 0, bend: 0, lift: 1 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_flame < 0.5) {
    float lid = length(vec2(uv.x, (uv.y-0.27)*2.9));
    float foot = length(vec2(uv.x, min(uv.y+0.48,0.0)*2.9));
    float d = min(lid-0.53,max(foot-0.53,uv.y-0.27));
    float wick = max(abs(uv.x)-0.035,abs(uv.y-0.41)-0.17);
    vec3 wax = mix(c1,c0,0.68+0.24*uv.y-0.32*uv.x);
    wax *= 1.0 - 0.43*smoothstep(0.24,0.53,abs(uv.x));
    wax = mix(wax,c2,fillw(lid-0.49,0.12));
    wax = mix(wax,c0,fillw(lid-0.36,0.12));
    wax = mix(wax,c1*0.25,fillw(wick,0.04));
    return vec4(inked(wax,d),fillw(min(d,wick),0.1));
  }
  float h = (uv.y+0.75)/(1.44*p_lift);
  float x = uv.x - p_bend*h*h - 0.08*sin(5.0*h);
  float d = length(vec2(x/(0.58-0.32*clamp(h,0.0,1.0)),h-0.5))-0.49;
  float inner = length(vec2((x+0.018)*2.8,(h-0.29)*1.3));
  vec3 fire = mix(c0,c1,1.0-smoothstep(0.12,0.34,inner));
  fire = mix(fire,c2*0.47,smoothstep(-0.12,0.0,d));
  return vec4(inked(fire,d),max(fillw(d,0.12),EDGE*0.66*halo(max(d,0.0),0.29)));
}`,
});
