import { defineShape } from '../core/define.ts';

export const tautFabric = defineShape({
  name: 'taut-fabric-waves',
  about: 'A four-point stretch of cloth with a wave train that loses amplitude at the ties.',
  params: { panel: 0, depth: 0.38, folds: 2.2, lift: 0.1, sag: 0.05, hem: 0.055, phase: 0, gust: 0, thread: 0.013 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(uv);
    if (p_panel > 2.5) {
      // Each gust runs out to a point before its leading end wraps around.
      float side = sign(uv.y);
      float t = fract(p_gust + 0.22 * side);
      float x = uv.x - 2.5 * (t - 0.5);
      float clearance = p_depth + 0.135 + 0.47*p_lift + 0.5*(1.0-side)*p_sag*(1.0-uv.x*uv.x);
      float y = a.y - clearance - 0.034 * sin(5.0 * uv.x + 2.0 * side);
      float taper = max(0.0, 1.0 - x*x*9.0) * smoothstep(0.0, 0.32, t) * smoothstep(0.0, 0.32, 1.0-t);
      float d = min(abs(y), abs(y - 0.055) + abs(x + 0.09) * 0.06);
      return vec4(mix(c0, c1, smoothstep(-0.28, 0.28, x)), fillw(d - p_thread*taper, 0.03) * smoothstep(0.0, 0.1, taper));
    }
    if (p_panel > 1.5) {
      vec2 b = a - vec2(0.766, p_depth - 0.049);
      vec2 cord = vec2(0.19, 0.107);
      float s = clamp(dot(b, cord) / dot(cord, cord), 0.0, 1.0);
      float line = length(b - cord*s) - 1.35*p_thread;
      float eye = length(b) - 0.041;
      float knot = length((b - 0.5*cord) * vec2(1.0, 0.8)) - 1.92*p_thread;
      float d = min(eye, min(knot, line));
      vec3 rope = mix(c0*0.59, c1, 0.36 + 0.31 * sin(s * 42.0));
      vec3 rim = mix(c0*0.39, c2, smoothstep(0.012, 0.022, length(b)));
      return vec4(eye < line ? rim : rope, fillw(d, 0.044));
    }
    float x = clamp(uv.x / 0.82, -1.0, 1.0);
    float tension = 1.0 - x*x;
    float wave = 3.141593 * p_folds * x - p_phase;
    float drive = 0.79 + 0.21 * sin(6.283185 * p_gust - 2.3*x);
    float displacement = p_lift * tension * drive;
    float centre = displacement * (sin(wave) + 0.19*sin(2.0*wave + 0.65)) - p_sag*tension;
    float halfH = p_depth * (1.0 - 0.11*tension) + displacement*0.29*cos(wave - 0.35);
    float v = (uv.y - centre) / halfH;
    float edge = a.x - 0.82 + 0.052 * max(0.0, 1.0 - v*v);
    float across = abs(uv.y - centre) - halfH;
    float d = max(edge, across);
    // Bias the weave across the billow; the lit shoulder precedes the shadow.
    float angle = wave + 0.92*v - 0.49*v*v + 0.29*sin(3.4*x + 2.0*v);
    float slope = cos(angle) + 0.24*cos(2.0*angle + 0.6);
    float light = smoothstep(-0.86, 1.12, slope);
    if (p_panel > 0.5) {
      float tip = max(0.0, 1.0 - 1.38*v*v) * tension * drive;
      float ridge = abs(sin(0.5 * (angle + 0.39))) - 0.26*tip;
      float valley = abs(cos(0.5 * angle)) - 0.46*tip;
      float crease = max(d + p_hem*1.44, min(ridge, valley) * 0.19);
      return vec4(ridge < valley ? mix(c0, c2, tip*0.65) : c1*0.68, fillw(crease, 0.065)*smoothstep(0.0, 0.13, tip));
    }
    vec3 face = mix(c1*0.68, c0, 0.15 + 0.85*light);
    face *= 0.92 + 0.08*v + 0.08*drive;
    float border = max(across + p_hem, edge + p_hem*0.56);
    vec3 band = mix(c1, c2, 0.48 + 0.52*light);
    vec3 cloth = mix(face, band, smoothstep(-0.006, 0.006, border));
    float stitch = abs(across + p_hem*1.28) - 0.006;
    cloth = mix(cloth, c2, fillw(stitch, 0.02) * smoothstep(-0.1, 0.2, cos(86.0*uv.x)));
    return vec4(inked(cloth, d*2.5), fillw(d, 0.18));
  }`,
});
