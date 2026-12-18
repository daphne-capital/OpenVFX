import { defineShape } from '../core/index.ts';

// The lip and the die share a centre, but only the spilled wax follows the pour.
export const waxPool = defineShape({
  name: 'wax-pool',
  about: 'An uneven pool of sealing wax with a rolled lip and a pressed circular bed.',
  params: { spill: 1, heat: 1, bed: 0.55, press: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float a = atan(uv.y, uv.x + 0.00001);
    float r = length(uv);
    float seed = PLAY * 6.283185;
    float waves = 0.043*sin(3.0*a+seed) + 0.029*cos(5.0*a-seed) + 0.018*sin(8.0*a+seed);
    float drip = pow(max(0.0,cos(a+1.16+0.32*sin(seed))),36.0);
    float edge = 0.775 + p_spill*(waves+0.084*drip);
    float d = r-edge;
    float bed = r-p_bed;
    float key = dot(uv / max(r,0.001),vec2(-0.6,0.8));
    float lip = clamp((r-p_bed)/(edge-p_bed),0.0,1.0);
    float roll = sin(3.141593*lip);
    float lit = 0.52+0.44*key*(2.0*lip-1.0);
    float heat = p_heat*(1.0-smoothstep(0.23,0.90,r)*(1.0-p_heat));
    vec3 wax = mix(c1,c0,0.27+0.38*roll+0.27*heat);
    wax *= 0.48 + 0.48*lit + 0.14*roll + 0.16*heat;
    vec3 face = mix(c1,c0,0.31+0.54*heat+0.10*uv.y);
    face *= 0.45 + 0.38*heat + 0.08*key*r;
    wax = mix(wax,face,p_press*fillw(bed,0.4));
    float trench = stroke(bed,0.047)*p_press;
    wax *= 1.0-trench*(0.42+0.26*key);
    float ridge = stroke(bed-0.048,0.027)*max(0.0,-key)*p_press;
    float sheen = smoothstep(0.50,0.89,key+0.18*sin(12.0*a+seed))*stroke(d+0.081,0.049);
    wax = mix(wax,c2,clamp(0.55*ridge+sheen*(0.29+0.67*heat),0.0,1.0));
    wax *= 0.84+0.16*smoothstep(-0.08,-0.02,-d-0.09);
    return vec4(inked(wax,d),fillw(d,0.20));
  }`,
});

export const waxFlower = defineShape({
  name: 'wax-flower',
  about: 'A cut rosette with pointed petals, a bevelled border and a hot centre that sets last.',
  params: { petals: 6, heat: 1, cut: 0.2, turn: 0 },
  glsl: `float petal(vec2 v) {
    float stepA = 6.283185/p_petals;
    float a = atan(v.y,v.x+0.00001)-p_turn;
    float t = mod(a+0.5*stepA,stepA)-0.5*stepA;
    vec2 q = length(v)*vec2(cos(t),sin(t));
    float bulge = max(0.0,1.0-abs(q.x-0.45)/0.32);
    float leaf = max(abs(q.x-0.45)-0.32,abs(q.y)-p_cut*sqrt(bulge)*(0.82+0.18*bulge));
    float vein = length((q-vec2(0.48,0.0))*vec2(0.22,1.0))-p_cut*0.16;
    if (PIXEL > 0.045) vein = 1.0;
    float bead = length(q-0.69*vec2(cos(0.5*stepA),sign(t)*sin(0.5*stepA)))-0.043;
    return min(min(max(leaf,-vein),bead),length(v)-0.115);
  }
  vec4 shape(vec2 uv) {
    float r = length(uv);
    float cut = min(petal(uv),abs(r-0.88)-0.032);
    vec2 offset = vec2(-0.019,0.027);
    float wall = min(petal(uv+offset),abs(length(uv+offset)-0.88)-0.032);
    float heat = smoothstep(r*0.52,0.56+r*0.52,p_heat);
    float bevel = fillw(cut,0.13)-fillw(wall,0.13);
    vec3 face = mix(c1*0.75,c0,0.67+0.31*heat);
    face = mix(face,c2,0.69*heat+0.25*max(bevel,0.0));
    face *= 1.0+0.44*min(bevel,0.0);
    return vec4(face,fillw(min(cut,wall),0.14));
  }`,
});

export const waxHeat = defineShape({
  name: 'wax-heat',
  about: 'A shrinking pool of light reflected around a hot wax stamp.',
  params: { radius: 0.6, spill: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y,uv.x+0.00001);
    float seed = PLAY*6.283185;
    float d = r-p_radius-p_spill*(0.03*sin(3.0*a+seed)+0.02*cos(5.0*a-seed));
    vec3 light = mix(c0,c1,smoothstep(-0.22,0.17,d));
    return vec4(light,halo(max(0.0,d),0.29));
  }`,
});
