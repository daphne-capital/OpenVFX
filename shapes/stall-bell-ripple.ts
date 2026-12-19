import { defineShape } from '../core/define.ts';

export const stallValance = defineShape({
  name: 'stall-valance',
  about: 'A striped canvas awning with a rolled seam and scalloped lower hem.',
  params: { panels: 9 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x / (0.94 - 0.075 * uv.y);
    float panel = (x * 0.5 + 0.5) * p_panels;
    float f = fract(panel) * 2.0 - 1.0;
    float hem = uv.y + 0.38 + 0.43 * sqrt(max(0.0, 1.0 - f*f));
    float d = max(abs(x)-1.0, max(uv.y-0.82, -hem));
    vec3 cloth = mix(c0, c1, mod(floor(panel), 2.0));
    cloth *= 0.74 + 0.18 * uv.y + 0.08 * (1.0 - f*f);
    cloth = mix(cloth, c2, fillw(abs(uv.y-0.65)-0.075, 0.15));
    cloth = mix(cloth, c2, fillw(abs(hem-0.1)-0.065, 0.13));
    return vec4(inked(cloth, d), fillw(d, 0.15));
  }`,
});

export const marketBell = defineShape({
  name: 'market-bell',
  about: 'A flared handbell with a ring handle, turned lip and round clapper.',
  params: { strike: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float foot = smoothstep(0.0, 0.55, -uv.y);
    float side = abs(uv.x) - 0.47 - 0.29 * foot * foot;
    float dome = length(vec2(uv.x, max(0.0, uv.y - 0.12))) - 0.47;
    float bowl = max(mix(side,dome,step(0.0,uv.y)), -0.54-uv.y);
    float lip = length(vec2(max(abs(uv.x)-0.7,0.0),uv.y+0.52))-0.107;
    float loopD = abs(length(uv-vec2(0.0,0.69))-0.166)-0.06;
    float bead = length(uv-vec2(p_strike,-0.655))-0.195;
    float d = min(min(bowl,lip),min(loopD,bead));
    vec3 brass = mix(c0, c1, smoothstep(-0.24,0.4,uv.x));
    float gleam = length(vec2((uv.x+0.225+foot*0.13)*2.5,uv.y-0.03))-0.265;
    brass = mix(brass, c2, fillw(min(gleam, abs(uv.y+0.31)-0.035),0.12));
    brass = mix(brass, c0, fillw(min(lip,loopD),0.16));
    brass = mix(brass, c2, fillw(bead,0.25));
    return vec4(inked(brass,d),fillw(d,0.25));
  }`,
});

// Fold the two wings of the stall into lamp-sized cells. The glass and its
// light use the same local coordinates, even when one is played on its own.
const rowParams = { spacing: 1, pairs: 3, glass: 0.43, drop: 1, phase: 0, crossing: 0.44, dimming: 1, strength: 1 };
const lampCell = `
    float span = p_pairs*p_spacing;
    vec2 world = uv*vec2(span+1.06,2.0);
    float index = clamp(floor(abs(world.x)/p_spacing+0.5),1.0,p_pairs);
    float x = (2.0*step(0.0,world.x)-1.0)*index*p_spacing;
    float phase = p_phase + x*4.7;
    float y = 0.08*sin(phase) + 0.09*mod(index,2.0);
    vec2 local = (world-vec2(x,y))/p_glass;
    float arrival = 0.16 + p_crossing * length(vec2(x,y))/span;
    float age = U-arrival;
    float recovery = min(0.21,0.81-arrival);
    float dip = smoothstep(-0.035,0.031,age)*(1.0-smoothstep(0.45*recovery,recovery,age));
    float power = (1.0-p_dimming*dip)*(0.965+0.035*sin(phase+U*12.0));
`;

export const stallLight = defineShape({
  name: 'stall-light',
  about: 'The bright wick and its pool of light collapse together as the sound arrives.',
  params: rowParams,
  glsl: `vec4 shape(vec2 uv) {
    ${lampCell}
    float wick = length(local*vec2(1.5,1.0))-0.4*power;
    float hot = fillw(wick*p_glass*0.5,0.04);
    float aura = halo(length(local),max(0.01,1.9*power))*power*EDGE;
    return vec4(mix(c1,c0,hot),max(hot,aura)*min(1.0,p_strength));
  }`,
});

export const stallLamp = defineShape({
  name: 'stall-lamp',
  about: 'Faceted hanging lantern glass held between a peaked cap and a finial.',
  params: rowParams,
  glsl: `vec4 shape(vec2 uv) {
    ${lampCell}
    vec2 a = abs(local);
    float glass = max(a.y-0.55, max(a.x-0.61, a.x+0.65*a.y-0.76));
    float lid = max(abs(local.y-0.63)-0.135, a.x + 1.45*(local.y-0.5)-0.75);
    float base = max(abs(local.y+0.595)-0.085, a.x-0.465);
    float tip = length(vec2(local.x,a.y-0.77))-0.124;
    float cord = max(abs(world.x-x)-0.034, max(world.y-p_drop-0.07,y+0.76*p_glass-world.y));
    float d = min(min(min(glass,lid),min(base,tip)),cord/p_glass);
    vec3 body = mix(c0*0.26, c1, power*(0.97-0.45*a.x));
    body = mix(body, c0*0.64, fillw(abs(a.x-0.38+0.17*a.y)-0.031,0.06));
    vec3 metal = mix(c0*0.65, c2, fillw(min(abs(local.y-0.54)-0.036,tip),0.09));
    vec3 col = mix(body, metal, fillw(min(min(lid,base),tip),0.16));
    col = mix(col,c0,fillw(cord,0.04));
    return vec4(inked(col,d),fillw(d,0.22));
  }`,
});
