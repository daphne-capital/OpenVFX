import { defineShape } from '../core/define.ts';

/** The outer flow turns faster than the hollow, so the expression stays legible. */
export const smokeVisage = defineShape({
  name: 'smoke-visage',
  about: 'A knot of spiral vapour with ember eyes and a crooked split grin, torn open as it disperses.',
  params: { turn: 0, phase: 0, bite: 1, glare: 1, erode: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = p_phase - p_turn + 4.9*r + 0.7*sin(5.0*r - p_turn);
  vec2 q = vec2(uv.x*cos(a) - uv.y*sin(a), uv.x*sin(a) + uv.y*cos(a));
  float billow = fbm(uv*4.3 + vec2(PLAY*6.0, -p_turn*0.45));
  q += smoothstep(0.26,0.80,r) * 0.47 * vec2(billow-0.5, vnoise(uv*4.9+p_turn*0.31)-0.5);
  float cloud = fbm(q*3.7 + vec2(2.1, PLAY*7.0 - p_turn*0.22));
  float strand = vnoise(q*9.0 + cloud*3.0 + p_phase);
  float roll = 0.66*cloud + 0.34*strand;
  vec2 f = uv + (0.024 + 0.12*p_erode)*vec2(strand-0.5, cloud-0.5);
  float x = abs(f.x);
  float y = f.y;
  float taper = 1.0 + 0.48*smoothstep(0.0, 0.52, -y);
  float hull = length(vec2(f.x*taper, (y-0.04)*0.91)) - 0.615;
  float d = hull + (0.5-roll)*0.53 + (0.45-billow)*0.38*smoothstep(0.31,0.68,r)
            + p_erode*(1.08 - 0.91*strand);
  d = max(d, r-0.94);
  float eyeX = (x-0.219)/0.149;
  float eyeY = y-0.085-0.39*(x-0.22);
  float lid = abs(eyeY) - 0.068*p_glare*(1.0-eyeX*eyeX);
  float orbit = length(vec2((x-0.224)*0.79, (eyeY+0.012)*1.15))-0.146;
  float nose = length(vec2((x-0.035)*1.45, (y+0.091)*0.75))-0.036;
  float jaw = y+0.295-1.42*x*x-0.017*sin(37.0*x+p_phase*0.32);
  float grin = abs(jaw) - 0.071*p_bite*(1.0-11.5*x*x);
  float hollow = min(orbit, min(nose, grin));
  float band = smoothstep(0.29, 0.73, roll + 0.11*sin(31.0*cloud+q.y*6.0));
  float ridge = halo(abs(orbit-0.055), 0.063)*smoothstep(-0.1, 0.06, eyeY);
  vec3 mist = mix(c0*0.42, c1, clamp(0.85*band + 0.48*ridge, 0.0, 1.0));
  mist = mix(mist, c2, 0.49*smoothstep(0.52, 0.78, roll));
  mist *= 1.0-0.91*fillw(hollow, 0.18);
  float hot = max(fillw(lid, 0.075), fillw(grin + 0.029 + 0.026*cos(61.0*x), 0.045));
  mist = mix(mist, c2*(1.0+0.6*EDGE), hot);
  mist += c2*0.48*EDGE*halo(max(0.0,lid), 0.065);
  float cover = fillw(d, 0.52);
  cover *= 1.0 - EDGE*0.7*smoothstep(0.28,0.76,r)*(1.0-band);
  return vec4(inked(mist,d*1.9), cover);
}`,
});
