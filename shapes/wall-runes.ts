import { defineShape } from '../core/index.ts';

// Each cell is one stone wide. The two shorter courses are offset by half a joint.
export const runeMasonry = defineShape({
  name: 'rune-masonry',
  about: 'Weathered blocks with bevels, chipped joints and light reflected from the inscription.',
  params: { count: 5, height: 1, wave: 0, wake: 1, strength: 1, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float span = p_count * 0.5;
    vec2 pos = uv * (span + 0.2);
    pos.y /= p_height;
    float row = step(0.68, abs(pos.y));
    float cell = floor(pos.x + span + row * 0.5);
    float x = cell + 0.5 - row * 0.5 - span;
    float seed = hash21(vec2(cell, sign(pos.y)*row + PLAY * 8.0));
    vec2 q = vec2(pos.x-x, pos.y-sign(pos.y)*row*0.845);
    float h = mix(0.68, 0.165, row);
    vec2 side = abs(q) - vec2(0.486, h-0.014);
    float edge = max(max(side.x,side.y), (side.x+side.y+0.038+seed*0.04)*0.707);
    edge = max(edge, abs(pos.x) - span + 0.012 + row*(0.08+0.085*seed));
    edge = max(edge, abs(pos.y) - 1.00 + row*0.09*seed);
    float tooth = abs(q.y - (seed-0.48)*h) + 0.54*(0.47-abs(q.x));
    edge = max(edge, 0.038-0.027*row-tooth);
    float noise = vnoise(pos*vec2(6.0,15.0)+PLAY*5.0);
    float phase = (cell-row*0.5-p_wave)/p_count;
    float light = max(0.0,1.0-abs(fract(phase+0.5)-0.5)*p_count/(p_wake+0.45));
    light = mix(light*light, 0.31, p_calm);
    vec3 rock = mix(c0,c1,0.06+seed*0.05) * (0.29+0.16*seed+0.1*noise+0.08*q.y);
    rock = mix(rock,c0*(0.52+0.19*seed+0.12*noise),row);
    float bevel = smoothstep(-0.066,-0.047,edge);
    float upper = step(0.0, mix(-q.x,q.y,step(side.x,side.y)));
    rock *= 1.0+bevel*(1.0*upper-0.52);
    rock += c2 * (0.06+0.32*light*p_strength) * (1.0-0.6*row) * (0.5+0.5*noise);
    float d = edge/(span+0.2);
    return vec4(inked(rock,d*4.0),fillw(d,0.08));
  }`,
});

export const wallInscription = defineShape({
  name: 'wall-inscription',
  about: 'Five cut stave designs that light from within as a pulse passes through each in turn.',
  params: { count: 5, height: 1, wave: 0, wake: 1, strength: 1, calm: 0, weight: 0.05, reach: 1 },
  glsl: `float staveSegment(vec2 point, vec2 a, vec2 b) {
    vec2 delta = b-a;
    vec2 v = point-a;
    return length(v-delta*clamp(dot(v,delta)/dot(delta,delta),0.0,1.0));
  }
  vec4 shape(vec2 uv) {
    float span = p_count*0.5;
    vec2 pos = uv * (span+0.2);
    float cell = clamp(floor(pos.x+span),0.0,p_count-1.0);
    vec2 q = vec2(pos.x+span-cell-0.5,pos.y/(p_height*p_reach));
    float code = mod(cell+floor(PLAY*5.0),5.0);
    vec2 mirror = vec2(abs(q.x),q.y);
    float d = staveSegment(q,vec2(0.0,-0.43),vec2(0.0,0.44));
    if (code < 0.5) {
      d = min(d,staveSegment(mirror,vec2(0.0,0.02),vec2(0.265,0.29)));
      d = min(d,staveSegment(mirror,vec2(0.265,0.29),vec2(0.265,0.45)));
      d = min(d,staveSegment(mirror,vec2(0.0,-0.14),vec2(0.20,-0.33)));
    } else if (code < 1.5) {
      d = staveSegment(q,vec2(0.0,-0.45),vec2(0.0,-0.09));
      d = min(d,staveSegment(mirror,vec2(0.0,-0.09),vec2(0.27,0.13)));
      d = min(d,staveSegment(mirror,vec2(0.27,0.13),vec2(0.0,0.46)));
      d = min(d,staveSegment(q,vec2(-0.18,-0.32),vec2(0.18,-0.22)));
    } else if (code < 2.5) {
      d = staveSegment(q,vec2(-0.17,-0.45),vec2(-0.17,0.45));
      d = min(d,staveSegment(q,vec2(-0.17,0.45),vec2(0.24,0.19)));
      d = min(d,staveSegment(q,vec2(0.24,0.19),vec2(-0.17,-0.06)));
      d = min(d,staveSegment(q,vec2(-0.17,-0.06),vec2(0.25,-0.43)));
    } else if (code < 3.5) {
      d = staveSegment(q,vec2(-0.25,0.11),vec2(0.12,0.45));
      d = min(d,staveSegment(q,vec2(-0.25,0.11),vec2(0.25,-0.11)));
      d = min(d,staveSegment(q,vec2(0.25,-0.11),vec2(-0.12,-0.45)));
      d = min(d,staveSegment(q,vec2(-0.08,0.28),vec2(0.23,0.28)));
      d = min(d,staveSegment(q,vec2(0.08,-0.28),vec2(-0.23,-0.28)));
    } else {
      d = min(d,staveSegment(mirror,vec2(0.0,0.43),vec2(0.29,0.09)));
      d = min(d,staveSegment(mirror,vec2(0.0,0.02),vec2(0.25,-0.20)));
    }
    float lag = (p_wave-cell-0.10*q.y)/p_count;
    float age = (fract(lag+0.35)-0.35)*p_count;
    float pulse = 1.0-smoothstep(0.0,p_wake,abs(age)*mix(1.65,0.86,step(0.0,age)));
    pulse = mix(pulse,0.4+0.14*pulse,p_calm);
    float width = max(p_weight*(0.96+0.33*pulse), PIXEL*(span+0.2)*0.54);
    float cut = d-width;
    vec3 body = mix(c0*0.88,c1,0.22+0.78*pulse);
    body = mix(body,c2,pulse*(1.0-smoothstep(0.08,0.74,d/width)));
    vec3 rim = c0 * 0.14;
    float lip = 1.0-smoothstep(-0.009,0.009,cut);
    vec3 paint = mix(rim, body*(0.85+0.38*p_strength*pulse),lip);
    float coverage = fillw((cut-0.032)/(span+0.2),0.045);
    float aura = halo(max(0.0,cut),0.19)*pulse;
    if (EDGE > 0.2) {
      paint += c1*aura*p_strength*0.42;
      coverage = max(coverage,aura*0.76);
    }
    return vec4(paint,coverage);
  }`,
});

export const runeGuides = defineShape({
  name: 'rune-guides',
  about: 'Paired diamond pointers and fine rails that catch the pulse above and below each rune.',
  params: { count: 5, height: 1, wave: 0, wake: 1, strength: 1, calm: 0, jewel: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float span = p_count*0.5;
    vec2 pos = uv*(span+0.2);
    float cell = clamp(floor(pos.x+span),0.0,p_count-1.0);
    float x = abs(pos.x+span-cell-0.5);
    float y = abs(abs(pos.y)/p_height-0.698);
    float phase = (cell-p_wave+0.08)/p_count;
    float beat = 1.0-smoothstep(0.0,p_wake,abs(fract(phase+0.5)-0.5)*p_count);
    beat = mix(beat,0.35+beat*0.13,p_calm);
    float radius = p_jewel*(0.059+0.105*beat);
    float gem = (x+0.76*y-radius)*0.707;
    float rail = max(abs(x-0.31)-0.125,y-0.013-0.018*beat);
    float d = min(gem,rail);
    vec3 metal = mix(c0,c1,beat);
    if (gem < -radius*0.27) metal = mix(c1,c2,beat);
    return vec4(metal*(0.65+beat*0.55*p_strength),fillw(d/(span+0.2),0.055));
  }`,
});
