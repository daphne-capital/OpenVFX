import { defineShape } from '../core/define.ts';

/** Three passes share a curved skin coordinate so that the fins and the wet edges ride the ribs. */
export const serpentHide = defineShape({
  name: 'serpent-hide',
  about: 'An arch of interlocking pointed scales, with folding dorsal fins and a passing wet reflection.',
  params: { pass: 1, rows: 9, depth: 0.32, bend: 0.38, lift: 0.25, breath: 0.25, lag: 0.3, phase: 0, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float t = 6.2831853 * (U + p_phase - p_lag * x);
  float air = 0.5 - 0.5 * cos(t + 0.23 * sin(t));
  float swell = mix(0.5, air, p_motion);
  float span = 1.0 - x*x;
  float spine = p_bend * (0.39 - 1.45*x*x) + 0.05*sin(4.1*x + p_phase) - 0.74*pow(abs(x), 8.0);
  float radius = p_depth * (1.0 + p_breath * (swell - 0.45)) * (0.54 + 0.46*span);
  float y = (uv.y - spine) / radius;
  float foot = -0.39 + 0.014*sin(15.0*x + 6.2831853*U) + 0.009*sin(31.0*x);
  float endCap = max(abs(x) - 0.94, foot - uv.y);
  float shell = max(endCap, radius*(abs(y) - 1.0));
  if (p_pass < 0.5) {
    float h = uv.y - spine - radius + 0.046;
    float sailHeight = min(p_lift * (0.75 + 0.28*swell) * span, 0.94-spine-radius);
    float v = h / (sailHeight + 0.046);
    float cell = (x - 0.105*v - 0.05*v*v)*5.7 + p_phase;
    float w = fract(cell) - 0.5;
    float tip = 0.73 + 0.23*hash21(vec2(floor(cell), p_phase));
    float edge = (abs(w) - 0.48*(1.0-v/tip))*0.17;
    float fin = max(max(edge, -h), max(endCap, abs(x)-0.85));
    vec3 sail = mix(c0, c1, clamp(v + 0.3*w, 0.0, 1.0));
    sail = mix(sail, c2, 0.8*fillw(abs(w+0.32*(1.0-v/tip))-0.05, 0.15));
    return vec4(inked(sail, fin*4.0), fillw(fin, 0.18));
  }
  // Each column ends at a lancet tip. The next column begins in its notches, half a row lower.
  float row = 2.35 * asin(clamp(y*0.97, -0.998, 0.998));
  float col = 0.5*p_rows*(x + 0.04*y*y - 0.033*swell) + p_phase;
  float i = floor(col);
  float j = floor(row + 0.5*i + 0.5);
  float side = row + 0.5*i - j;
  float lip = 0.93 - 0.76*pow(abs(side)*2.0, 1.55);
  if (fract(col) > lip) {
    i += 1.0;
    j = floor(row + 0.5*i + 0.5);
    side = row + 0.5*i - j;
    lip = 0.93 - 0.76*pow(abs(side)*2.0, 1.55);
  }
  float cut = lip - (col-i);
  float grain = hash21(vec2(i, j) + p_phase);
  float ridge = 1.0 - smoothstep(0.0, 0.39, abs(side));
  float sheen = pow(max(0.0, 0.5 + 0.5*cos(t - 2.7*x - 1.7*y + grain*0.6)), 5.0);
  float beam = mix(0.28, sheen, p_motion);
  if (p_pass > 1.5) {
    float strip = abs(cut-0.145) - (0.032 + 0.088*beam);
    float shine = max(strip, abs(side - 0.18) - 0.055 - 0.26*beam);
    float mask = max(shell+0.01, 0.115*shine);
    // Foam follows only the two places where the skin meets the surface.
    float contact = abs(foot - spine) - radius;
    float wash = max(abs(uv.y - foot) - 0.016, 0.19*(contact - 0.15));
    float echo = max(abs(uv.y - foot + 0.046) - 0.009, 0.16*(contact + 0.04));
    float foam = max(abs(x)-0.966, min(wash, echo));
    return vec4(mix(c0,c1,max(beam,0.86*fillw(foam,0.1))), fillw(min(mask,foam), 0.085));
  }
  float face = clamp(0.41 + 0.23*y + 0.27*ridge + 0.26*grain - 0.35*cut, 0.0, 1.0);
  vec3 plate = mix(c1, c0, face);
  plate = mix(plate, c2, (0.58+0.34*swell)*fillw(cut-0.43, 0.32));
  plate *= 0.32 + 0.68*smoothstep(0.025, 0.17, cut);
  plate *= 0.68 + 0.32*smoothstep(-1.0, 0.05, y);
  return vec4(inked(plate, shell*2.6), fillw(shell, 0.31));
}`,
});
