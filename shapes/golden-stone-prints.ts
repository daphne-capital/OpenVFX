import { defineShape } from '../core/define.ts';

// The same signed distance anchors the stone, the inlay and the light escaping around it.
export const stonePrint = defineShape({
  name: 'golden-stone-print',
  about: 'A carved sole with a narrow instep, five toe stones and a travelling vein of light.',
  params: { side: 1, grain: 0, front: 0, band: 0, reach: 0.1, arch: 0.18 },
  glsl: `float pebble(vec2 q, vec2 r) {
    return (length(q / r) - 1.0) * min(r.x, r.y);
  }
  float joinStone(float a, float b, float k) {
    float h = max(k - abs(a-b), 0.0) / k;
    return min(a,b) - 0.25 * k * h*h;
  }
  vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x*p_side, uv.y);
    float heel = pebble(q-vec2(0.035,-0.485), vec2(0.245,0.277));
    float arch = pebble(q-vec2(0.14,-0.154), vec2(p_arch,0.364));
    float ball = pebble(q-vec2(0.0,0.215),vec2(0.365,0.287));
    float d = joinStone(joinStone(heel,arch,0.119),ball,0.135);
    d = min(d,pebble(q-vec2(-0.27,0.656),vec2(0.127,0.163)));
    d = min(d,pebble(q-vec2(-0.035,0.694),vec2(0.085,0.119)));
    d = min(d,pebble(q-vec2(0.151,0.65),vec2(0.074,0.105)));
    d = min(d,pebble(q-vec2(0.309,0.568),vec2(0.065,0.093)));
    d = min(d,pebble(q-vec2(0.43,0.445),vec2(0.058,0.078)));
    float grain = vnoise(q*16.0 + p_grain);
    d += (grain - 0.5)*0.022;
    float wave = p_front - q.y;
    float heat = smoothstep(-0.08,0.14,wave);
    if (p_band > 1.5) {
      float rim = abs(d-p_reach);
      float a = EDGE > 0.2 ? halo(max(d,0.0),max(0.001,p_reach)) : stroke(rim,min(0.043,p_reach));
      return vec4(mix(c0,c1,0.36*heat),a);
    }
    vec2 rock = q*vec2(3.3,3.9)+p_grain;
    float chip = abs(fract(rock.y+0.21*abs(fract(rock.x)-0.5)+0.25*q.x)-0.5);
    float seam = min(chip,abs(fract(rock.x+0.36*floor(rock.y+0.5)+0.2*q.y)-0.5));
    float crack = 1.0-smoothstep(0.018,0.058,seam);
    float facets = floor(grain*4.0)*0.08 + 0.23*step(0.31,chip);
    if (p_band < 0.5) {
      vec3 slate = mix(c0,c1,facets)*(0.38+0.35*grain);
      slate = mix(slate,c2,0.72*crack*heat);
      return vec4(inked(slate,d*1.65),fillw(d,0.25));
    }
    float shine = 1.0-smoothstep(0.0,0.32,abs(wave));
    float cut = max(d+0.022,-wave);
    vec3 lit = mix(c0,c1,0.12+0.38*facets);
    lit = mix(lit,c2,clamp(0.72*crack+0.64*shine+0.22*smoothstep(-0.095,-0.04,d),0.0,1.0));
    return vec4(lit,fillw(cut,0.13));
  }`,
});
