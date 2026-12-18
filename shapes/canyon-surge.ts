import { defineShape } from '../core/index.ts';

// A common downstream coordinate keeps the bank, the current and the lip in register.
export const canyonSurge = defineShape({
  name: 'canyon-surge',
  about: 'A perspective wash between terraced banks, with a scalloped advancing bore.',
  params: { layer: 0, span: 0.51, bend: 0.1, front: 1, tail: 0, rush: 0, froth: 0.1, depth: 0.28 },
  glsl: `vec4 shape(vec2 uv) {
    float z = (0.72 - uv.y) / 1.52;
    float t = clamp(z, 0.0, 1.0);
    float phase = PLAY * 6.28;
    float axis = p_bend * sin(6.3*t + 0.44) + 0.026*sin(13.0*t+phase);
    float span = p_span * (0.28 + 0.72*t) * (1.0 + 0.09*sin(11.0*t+phase));
    float x = uv.x - axis;
    float lane = x / span;
    float edge = abs(x) - span;
    float side = step(0.0,x);
    float shelf = vnoise(vec2(z*8.0 + phase, 3.0*side));
    float ledge = edge + 0.044*(shelf-0.5);
    if (p_layer < 0.5) {
      float bluff = floor((z+0.04*side)*6.0);
      float block = vnoise(vec2(bluff,side+phase));
      float h = p_depth * (0.83 + 0.16*sin(8.0*t+side*4.0) + 0.32*(shelf-0.5) + 0.3*(block-0.5));
      float stratum = ledge / h;
      float d = max(-ledge-0.024, ledge-h);
      d = max(d, max(-z-0.09*stratum, z-0.88+0.065*stratum-0.045*side));
      float fault = z*10.0 - 0.5*stratum + side*0.38;
      float crack = vnoise(vec2(floor(fault),side+phase));
      float level = stratum + 0.12*crack + 0.038*sin(z*23.0);
      vec3 rock = mix(c1,c0,0.58+0.22*crack) * (0.42 + 0.25*side);
      rock *= (0.63 + 0.32*step(0.27,level) + 0.26*step(0.56,level)) * (0.78+0.38*crack);
      rock *= 0.62+0.38*smoothstep(0.0,0.12,fract(fault));
      rock = mix(rock, c0*(0.65+0.3*crack), smoothstep(0.73,0.76,level));
      rock += c2 * (0.19*stroke(level-0.53,0.055)+0.28*stroke(level-0.79,0.04));
      return vec4(inked(rock,d*2.8),fillw(d,0.15));
    }
    float current = z - p_rush;
    float ripple = vnoise(vec2(lane*4.0+phase, current*7.0));
    float lobes = sqrt(0.51+0.49*cos(lane*13.0+phase+3.0*p_rush));
    float lip = p_front - 0.085*lane*lane + 0.035*(lobes-0.5) + 0.017*(ripple-0.5);
    float behind = lip-z;
    float end = p_tail + 0.04*lane*lane + 0.035*(ripple-0.5);
    float bank = ledge - 0.012 - 0.028*(ripple-0.5);
    float body = max(bank, max(-behind,z*(-1.0)+end));
    if (p_layer < 1.5) {
      vec2 flow = vec2(6.0*lane + 0.54*sin(current*13.0+phase), 8.0*current+lane*lane);
      float silt = vnoise(flow+0.48*ripple);
      float wave = sin(29.0*current + 4.0*silt + 1.7*lane*lane);
      vec3 mud = mix(c1,c0,0.45+0.47*silt) * (0.52+0.29*silt+0.12*wave);
      mud = mix(mud,c2,0.35*smoothstep(0.7,0.92,silt+0.14*wave));
      mud *= 1.0-0.32*smoothstep(0.7,1.0,abs(lane));
      return vec4(inked(mud,body*2.4),fillw(body,0.18));
    }
    if (p_layer < 2.5) {
      float seam = vnoise(vec2(13.0*lane+0.7*sin(14.0*current), 4.8*current+phase));
      float roll = abs(sin(current*17.0+lane*lane*2.0+2.0*ripple));
      float d = max(body+0.009, min(0.78-seam,roll+0.32-ripple)*0.13);
      vec3 glaze = mix(c0,c1,0.54+0.42*seam);
      return vec4(glaze,fillw(d,0.035));
    }
    float foam = p_froth * (0.52+0.75*ripple+0.2*sin(16.0*lane+phase));
    float d = max(max(bank-0.022,end-z),max(-behind-0.012,behind-foam));
    float bubble = vnoise(vec2(lane*10.0,behind*38.0+p_rush*4.0));
    vec3 curl = mix(c1,c0,smoothstep(0.12,0.65,behind/foam+0.4*bubble));
    curl = mix(curl,c2,smoothstep(0.55,0.7,bubble+0.32*behind/foam));
    return vec4(inked(curl,3.0*d),fillw(d,0.07));
  }`,
});
