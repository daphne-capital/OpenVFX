import { defineShape } from '../core/index.ts';

// The negative and the fire share the same torn edge, even with the film hidden.
export const filmGate = defineShape({
  name: 'burning-film-gate',
  about: 'Perforated motion picture stock and the live edge eating through its emulsion.',
  params: { front: -0.85, breadth: 0.28, curl: 0.08, frames: 4, heat: 0.18, flame: 0, strength: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y - 0.21*x - p_curl*sin(4.0*x + 0.4);
    float h = p_breadth;
    float bend = y/h;
    float phase = PLAY*6.283 + 11.0*T;
    float ripple = sin(8.0*bend + phase) + 0.52*sin(19.0*bend - phase*1.3);
    float edge = x - p_front + 0.037*ripple + 0.038*cos(4.7*bend + phase*0.48);
    float stock = max(abs(x)-0.865, abs(y)-h);
    if (p_flame < 0.5) {
      float pitch = 1.73 / p_frames;
      float strip = (x+0.865)/pitch;
      float frameX = fract(strip)-0.5;
      float aperture = max((abs(frameX)-0.455)*pitch, abs(y)-0.63*h);
      vec2 sprocket = vec2((fract(strip*4.0)-0.5)*pitch*0.25, abs(y)-0.826*h);
      vec2 hole = abs(sprocket)-vec2(0.058*pitch,0.072*h);
      float cut = length(max(hole,vec2(0.0))) + min(max(hole.x,hole.y),0.0) - 0.008;
      float d = max(max(stock,-cut),-edge);
      vec3 base = mix(c0 * 0.42, c0 * 0.7 + c1 * 0.27, smoothstep(0.64,0.81,abs(bend)));
      base = mix(base,c1,0.68*fillw(abs(abs(y)-0.673*h)-0.004,0.02));
      // The same skyline in successive exposures, with the sun advancing across it.
      float sunX = -0.27 + 0.16*floor(strip);
      float sun = length(vec2((frameX-sunX)*pitch,y-0.205*h))-h*0.195;
      float hill = max(0.13-1.4*abs(frameX+0.21),-0.04-1.1*abs(frameX-0.23));
      vec3 sky = mix(c1,c2,0.42-0.42*bend);
      sky = mix(sky,c2,fillw(sun,0.09));
      sky = mix(sky,c0*0.66,fillw(y-h*hill,0.13));
      sky = mix(sky,c0*0.35,fillw(y+h*(0.25+0.17*sin(frameX*6.0)),0.1));
      base = mix(base,sky,fillw(aperture,0.18));
      base *= 0.24 + 0.76*smoothstep(0.02,0.13,edge);
      return vec4(inked(base, d*3.0),fillw(d,0.12));
    }
    float reach = p_heat*p_strength;
    float tongues = 0.49 + 0.28*sin(bend*10.0+phase) + 0.2*sin(bend*21.0-phase*1.6);
    float along = edge + reach*tongues;
    float crown = sin(49.0*x + 2.7*sin(14.0*y-phase) + phase);
    float top = y-h-reach*(0.52+0.48*crown);
    float fire = max(max(-along,edge-0.045*p_strength),max(top,-y-h));
    fire = max(fire,abs(x)-0.865-reach*0.3);
    float core = abs(edge-0.006) - 0.015*p_strength;
    vec3 hot = mix(c0,c1,smoothstep(-reach,0.02,edge));
    hot = mix(hot,c2,fillw(core,0.07));
    return vec4(inked(hot,fire*3.0),fillw(fire,0.14));
  }`,
});
