import { defineShape } from '../core/define.ts';

/** The notch opens between two intact hems. Row zero is the point of the snag. */
export const caughtWeft = defineShape({
  name: 'caught-weft',
  about: 'A woven strip puckered into a split, with folded highlights and a running stitch on both hems.',
  params: { pull: 0, wave: 0, bend: 0.1, notch: 0.4, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = (uv.x + 0.9) / 1.8;
  float y = uv.y - p_bend * x * sin(6.2*x - p_wave) + 0.14*(1.0-x);
  float halfW = 0.69 - 0.19*x*p_pull + 0.045*sin(8.0*x - p_wave);
  float row = y / halfW;
  float lip = 0.95 - p_notch*p_pull * max(0.0,1.0-abs(row)*1.32);
  float tooth = 0.019*sin(26.0*row + p_phase) + 0.011*sin(63.0*row);
  float edge = lip + tooth + 0.035*row;
  float hem = abs(y) - halfW;
  float d = max(max(hem, 1.8*(x-edge)), -1.8*x + 0.055*sin(3.5*row+p_wave));
  float fold = sin(9.0*x - p_wave + 1.6*row + 3.0*p_pull*x*abs(row));
  float tuck = sin(21.0*row*(1.17-x) + p_phase + 2.0*x);
  float shade = smoothstep(-0.85,0.74,fold + 0.62*x*p_pull*tuck);
  vec3 dye = mix(c1,c0,0.12 + 0.88*shade);
  dye = mix(dye,c2,0.35*smoothstep(0.65,1.0,fold));
  vec2 threads = vec2(155.0*x, 75.0*row);
  float grain = sin(threads.x)*sin(threads.y);
  dye *= 0.95 + 0.05*grain;
  float band = abs(row);
  dye = mix(dye,c1,0.8*smoothstep(0.75,0.79,band));
  float sew = smoothstep(0.05,0.32,sin(87.0*x+0.6*row));
  dye = mix(dye,c2, max(stroke(band-0.75,0.036),sew*stroke(band-0.87,0.055)));
  float picked = smoothstep(0.0,0.05,x-edge+0.06);
  dye = mix(dye,c2,picked*(0.52+0.38*sin(65.0*row)));
  return vec4(inked(dye, d*1.7),fillw(d,0.24));
}`,
});
