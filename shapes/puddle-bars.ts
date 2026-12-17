import { defineShape } from '../core/define.ts';

export const puddleBars = defineShape({
  name: 'puddle-bars',
  about: 'A scalloped pool, a striped or circular reflection and the crests that displace it.',
  params: { layer: 0, count: 5, breadth: 0.42, bend: 0.08, tilt: 0.2, ring: 0, origin: 0.1, travel: 0, phase: 0, chop: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float t = p_phase;
  float bank = length(uv + vec2(0.049*sin(8.0*y + 1.0), 0.046*sin(10.0*x + 2.0*y)))
             - 0.862 + 0.024*cos(18.0*y - 7.0*x) + 0.012*sin(31.0*x + 16.0*y + PLAY*6.28);
  float wet = fillw(bank, 0.18);
  vec2 q = uv - vec2(p_origin, -0.11);
  float r = length(q);
  float front = 1.58*p_travel;
  float z = r - front;
  float wake = smoothstep(-0.56,-0.17,z)*(1.0-smoothstep(-0.01,0.10,z))
             * smoothstep(0.0,0.12,front)*(1.0-smoothstep(1.26,1.55,front));
  float crest = cos(29.0*z);
  float wind = sin(21.0*y+3.0*x+t) + 0.32*sin(49.0*y-5.0*x-2.0*t);
  float turn = p_bend*(wind*0.34 + wake*crest*1.05);
  if (p_layer < 0.5) {
    float sky = clamp(0.32 + 0.26*y + 0.12*sin(4.0*x+3.0*y) + turn*1.3,0.0,1.0);
    vec3 pool = mix(c0,c1,sky)*(0.61+0.25*sky);
    float lip = smoothstep(-0.078,-0.035,bank)*smoothstep(-0.4,0.7,-y+0.35*sin(14.0*x));
    pool = mix(pool,c2,0.68*lip);
    return vec4(inked(pool,bank*2.1),wet);
  }
  if (p_layer < 1.5) {
    vec2 mirror = uv + turn*vec2(1.0,0.58) + vec2(0.0,0.018*wind*p_chop*(0.62+wake));
    float pitch = 1.49/p_count;
    float n = (mirror.x - mirror.y*p_tilt)/pitch + 0.5*(p_count-1.0);
    float bar = clamp(floor(n+0.5),0.0,p_count-1.0);
    float broken = p_chop*(wake*max(0.0,-crest)*0.88 + 0.14*wind);
    float w = p_breadth*pitch*0.5;
    float stripe = abs(n-bar)*pitch - w*(1.0-smoothstep(0.28,0.94,p_ring))*(1.0-broken-0.14*abs(y));
    float circle = abs(length(mirror)-0.53) - p_breadth*0.19*smoothstep(0.06,0.72,p_ring)*(1.0-broken);
    float d = min(stripe+0.07*smoothstep(0.74,1.0,p_ring), circle+0.1*(1.0-smoothstep(0.0,0.26,p_ring)));
    float a = fillw(max(d,bank+0.055),0.065);
    vec3 tint = mix(c0,c1,clamp(0.22-0.18*y+0.14*cos(2.8*bar)*(1.0-p_ring),0.0,1.0));
    tint = mix(tint,c2,0.18+0.7*smoothstep(0.12,0.86,0.43*wind+0.59*wake-0.12*y));
    return vec4(tint,a);
  }
  float wave = abs(fract(z*4.616+0.5)-0.5)/4.616;
  float glint = smoothstep(-0.32,0.6,0.65*sin(13.0*x+7.0*y+t)+abs(q.y)*1.2-0.16);
  float foam = wake*glint*smoothstep(0.0,0.1,front);
  float line = fillw(wave-max(0.021,PIXEL*0.62)*foam,0.035)*smoothstep(0.03,0.25,foam);
  vec3 shine = mix(c0,c1,smoothstep(0.05,0.49,-z));
  return vec4(shine,line*fillw(bank+0.03,0.08));
}`,
});
