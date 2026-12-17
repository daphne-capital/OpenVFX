import { defineShape } from '../core/define.ts';

/** The near half of each iron hoop follows the bow of the staves. */
export const cask = defineShape({
  name: 'oak-cask',
  about: 'Coopered staves with curved hoops and a recessed plank lid.',
  params: { boards: 7, hoop: 0.065, tilt: 0.5, bow: 0.1, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float h = 0.49;
  float r = 0.62;
  float x = uv.x;
  float y = uv.y;
  float radius = r + p_bow * max(0.0, 1.0 - y*y/(h*h));
  float lid = length(vec2(x, (y-h)/p_tilt));
  float foot = length(vec2(x, min(y+h,0.0)/p_tilt));
  float side = max(abs(x)-radius, max(y-h, -h-y));
  float d = min(lid-r, min(side, max(foot-r, y+0.12)));
  float flank = x / radius;
  float front = sqrt(max(0.0, 1.0-flank*flank));
  float z = y + r*p_tilt*front;
  float board = asin(clamp(flank,-1.0,1.0))*p_boards/3.14159;
  float seam = abs(fract(board + 0.5)-0.5);
  float band = abs(abs(z)-0.305) - p_hoop;
  float glint = smoothstep(0.0,1.0,front*0.86-x*0.45);
  float line = board*12.0 + sin(y*6.0+floor(board)*3.0+p_grain)*0.8;
  float grain = sin(line)*0.06 + sin(2.3*line+sin(y*18.0))*0.04;
  vec3 timber = mix(c1,c0,0.58+0.11*sin(floor(board)*7.0));
  vec3 wood = timber * (0.36+glint*0.58+grain) * (0.45+0.55*smoothstep(0.01,0.06,seam));
  vec3 iron = mix(c1*0.31, c2, glint*0.68+0.15*cos(x*17.0));
  iron *= 0.48+0.52*smoothstep(0.0,0.02,-band);
  iron += c0*0.39*fillw(length(vec2(seam*0.26, abs(z)-0.305))-0.018,0.025);
  vec3 body = mix(wood, iron, fillw(band,0.07));
  float panel = x*p_boards*0.65 + 0.5;
  float join = min(fract(panel),1.0-fract(panel));
  float vein = sin(panel*17.0 + sin(y*11.0+p_grain)*1.3 + sin(panel*8.0));
  vec3 deck = mix(c1,c0,0.74+0.08*sin(floor(panel)*4.0));
  deck *= (0.67+0.05*vein-0.18*x)*(0.64+0.36*smoothstep(0.0,0.045,join));
  vec3 rim = mix(c1*0.4, c0, smoothstep(r-0.062,r-0.045,lid));
  body = mix(body, mix(deck,rim,smoothstep(r-0.087,r-0.079,lid)),fillw(lid-r,0.1));
  return vec4(inked(body,d*1.6),fillw(d,0.14));
}`,
});

export const lightTrace = defineShape({
  name: 'cask-light-trace',
  about: 'A fine reflected circle with a shifting highlight and a softer broken echo.',
  params: { radius: 0.6, width: 0.04, angle: 0, ripple: 0, broken: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.y,uv.x+0.00001);
  float phase = a-p_angle;
  float crest = 0.5+0.5*cos(2.0*phase);
  float noise = sin(phase*8.0)+0.54*sin(a*13.0+p_angle);
  float d = length(uv)-p_radius + noise*p_ripple;
  float w = p_width*(0.65+0.65*crest);
  float bright = pow(crest,6.0);
  vec3 light = mix(mix(c0,c1,crest),c2,bright);
  float mask = mix(1.0,smoothstep(-0.1,0.28,cos(phase*3.0)+noise*0.34),p_broken);
  float ring = stroke(d,w);
  return vec4(light,mask*max(ring,EDGE*0.36*halo(abs(d),w*2.8)));
}`,
});
