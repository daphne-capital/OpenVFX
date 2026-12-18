import { defineShape } from '../core/define.ts';

/** A vertical slice through a sheaf of rays. The two ends can be offset horizontally. */
export const slotShaft = defineShape({
  name: 'slot-shaft',
  about: 'Converging light with a bright rib, streaks of suspended haze and a soft penumbra.',
  params: { aperture: 0.5, focus: 0.44, shift: 0, phase: 0, veil: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y / 0.9;
    float t = clamp(y * 0.5 + 0.5, 0.0, 1.0);
    float w = max(0.0001, max(0.62 * PIXEL / ASPECT, p_aperture * mix(p_focus, 1.0, t)));
    float x = uv.x - y * p_shift;
    float s = x / w;
    float d = abs(x) - w;
    float ribs = 0.5 + 0.5 * sin(14.0*s + 1.4*sin(5.0*s + p_phase + PLAY*4.0));
    float ray = 1.0 - smoothstep(0.02, 0.19, abs(s + 0.27));
    float hot = max(ray, pow(min(1.0,abs(y)), 6.0));
    float flatTone = step(0.19+0.51*p_veil,abs(s)) * 0.65 + step(0.86,ribs)*0.25;
    float tone = EDGE > 0.2 ? 0.15 + 0.65*abs(s) + 0.17*ribs : flatTone;
    vec3 col = mix(c0,c1,clamp(tone,0.0,1.0));
    col = mix(col,c2,EDGE > 0.2 ? hot : step(0.58,hot));
    float a = fillw(d, w * 0.36);
    if (EDGE > 0.2) {
      float vapour = vnoise(vec2(s*3.5+PLAY, t*5.0+p_phase));
      float light = p_veil*(0.5 + 0.34*ribs + 0.28*vapour);
      a *= mix(light, 0.98, hot);
      a = max(a, 0.32*halo(max(d,0.0),0.52*w));
    }
    float cap = fillw(abs(uv.y) - 0.9, 0.06);
    return vec4(col, cap * a * smoothstep(0.0,0.035,p_aperture));
  }`,
});

/** Two chamfered shutter leaves, with the opposing bevels lit by the changing gap. */
export const slotLeaves = defineShape({
  name: 'slot-leaves',
  about: 'Sliding jaws with a bright inward lip and two grooves along each outside edge.',
  params: { gap: 0.45 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x) - p_gap;
    float h = abs(uv.y);
    float d = max(max(-x,x-0.34),max(h-0.77,x+0.13*h-0.389));
    float bevel = max(1.0-smoothstep(0.02,0.065,x),1.0-smoothstep(-0.65,-0.41,uv.y));
    float grooves = min(abs(x-0.23), abs(x-0.275));
    vec3 col = mix(c0,c1,0.19+0.58*bevel);
    col *= 1.0 - 0.42*fillw(grooves-0.009,0.03);
    col = mix(col,c2,1.0-smoothstep(0.012,0.029,x));
    return vec4(inked(col,d*4.0),fillw(d,0.09));
  }`,
});

export const slotRock = defineShape({
  name: 'slot-rock',
  about: 'A chipped slab in shallow perspective, with fractures across the catching face.',
  params: { glint: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(0.055*uv.y,0.0);
    float side = max(abs(q.x)-0.9,abs(q.x+0.04)+0.43*abs(q.y)-1.035);
    float d = max(side,max(q.y-0.8+0.08*q.x, -q.y-0.77+0.055*q.x));
    float cleft = abs(q.x+0.38-0.16*q.y+0.085*abs(q.y-0.23)*2.0);
    d = max(d,min(0.39*(q.y-0.51)-cleft, q.y-0.51));
    float rim = q.y + 0.09 + min(0.0,0.57-abs(q.x))*1.35 - 0.045*q.x;
    float f = step(0.0,rim);
    float facet = step(0.49,q.x+q.y*0.23) + step(q.x+q.y*0.11,-0.65);
    vec3 col = mix(c0,c1,0.13+0.13*facet+0.30*f);
    col *= 0.47 + 0.32*f + 0.13*facet;
    float cracks = min(cleft,abs(q.x-0.54-0.13*abs(q.y+0.23)+0.23*max(q.y,0.0)));
    col *= 1.0 - 0.65*fillw(cracks-0.014,0.055);
    col = mix(col,c1,0.6*fillw(abs(rim)-0.042,0.08));
    col = mix(col,c2,p_glint*f*0.64*(1.0-smoothstep(0.0,0.6,abs(q.x))));
    return vec4(inked(col,d*1.6),fillw(d,0.22));
  }`,
});
