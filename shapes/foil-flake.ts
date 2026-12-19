import { defineShape } from '../core/define.ts';

/** A curled scrap of foil. The reflection rolls across the fold and breaks into rays at the lip. */
export const foilFlake = defineShape({
  name: 'foil-flake',
  about: 'Clipped metal leaf with a moving specular band and a glint on its cut edge.',
  params: { tilt: 0, cut: 0.4, shine: 1, breadth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float face = cos(p_tilt);
  float span = (0.17 + 0.83 * abs(face)) * p_breadth;
  vec2 q = vec2(uv.x, uv.y / span);
  float bevel = max(abs(q.x + (p_cut-0.28)*q.y) - 0.405, abs(q.y - (0.34-p_cut)*q.x) - 0.24);
  float clipFace = max(q.x - q.y*0.69 - 0.28 - 0.18*p_cut, -q.x + q.y*(0.38+p_cut) - 0.37);
  float d = max(max(bevel, clipFace), q.x*0.54 + q.y - 0.27 - 0.16*p_cut) * span;
  float fold = q.y + 0.31*q.x - 0.07*p_cut;
  float sweep = sin(p_tilt) + 0.67*q.x - 0.32*q.y;
  float band = abs(sweep + step(0.0,fold)*0.32 - 0.17);
  vec3 metal = mix(c1, c0, 0.18 + 0.65 * step(0.0, fold*face));
  metal = mix(metal, c2, 0.82*(1.0-smoothstep(0.025,0.21,band)));
  metal = mix(metal, c2, 0.72 * smoothstep(-0.045,-0.008,d) * step(0.0,q.y));
  float body = fillw(d, 0.21);
  float peak = pow(max(0.0, cos(p_tilt - 0.24)), 16.0) * p_shine;
  vec2 ray = abs(uv - vec2(0.145,0.17*span));
  float r = max(ray.x,ray.y*1.25);
  float crossDist = min(ray.x,ray.y) + r*0.145 + 0.55*ray.x*ray.y;
  float flash = fillw(crossDist - 0.094*peak, 0.14) * smoothstep(0.03,0.18,peak);
  float haze = EDGE * peak * 0.62 * halo(length(ray),0.65);
  return vec4(mix(inked(metal,d*1.8), c2, clamp(flash+haze,0.0,1.0)), max(body,max(flash,haze)));
}`,
});
