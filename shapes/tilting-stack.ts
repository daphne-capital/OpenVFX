import { defineShape } from '../core/define.ts';

/** The body and its shadow sample the same row of books in upright shelf coordinates. */
export const bookPile = defineShape({
  name: 'tilting-book-pile',
  about: 'Uneven leather bindings seen edge on, or their projected silhouette on the floor.',
  params: { cast: 0, count: 6, span: 0.8, height: 2.3, tilt: 0, reach: 0.5, depth: 0.7, stagger: 0.1, phase: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float s = sin(p_tilt), c = cos(p_tilt);
  float k = p_cast > 0.5 ? p_reach : 0.0;
  float slope = p_cast > 0.5 ? -p_depth : 1.0;
  // Project the two local axes. The same two vectors give the bounding box and its inverse.
  vec2 across = vec2(c - k*s, -slope*s);
  vec2 up = vec2(s + k*c, slope*c);
  vec2 halfBox = abs(across)*(p_span+p_stagger) + abs(up)*(0.5*p_height) + 0.09;
  vec2 q = uv*halfBox;
  vec2 local = vec2(dot(q, vec2(up.y,-up.x)), dot(q,vec2(-across.y,across.x))) / slope;
  local.y += 0.5*p_height;
  float pitch = p_height / p_count;
  float row = clamp(floor(local.y/pitch),0.0,p_count-1.0);
  float r = sin(7.31*row + p_phase);
  float w = p_span * (row < 0.5 ? 1.0 : 0.91 + 0.09*r);
  float x = local.x - (row < 0.5 ? 0.0 : p_stagger*cos(4.1*row + p_phase));
  float y = local.y - (row+0.5)*pitch;
  float corner = 0.13*pitch;
  vec2 b = abs(vec2(x,y)) - vec2(w,0.5*pitch) + corner;
  float d = length(max(b,0.0)) + min(max(b.x,b.y),0.0) - corner;
  float unit = max(halfBox.x,halfBox.y);
  if (p_cast > 0.5) {
    // Ease between neighbouring edges within a narrow strip at each binding.
    float neighbour = clamp(row + sign(y),0.0,p_count-1.0);
    float w2 = p_span * (neighbour < 0.5 ? 1.0 : 0.91 + 0.09*sin(7.31*neighbour + p_phase));
    float x2 = local.x - (neighbour < 0.5 ? 0.0 : p_stagger*cos(4.1*neighbour + p_phase));
    float join = 0.5*smoothstep(0.34,0.5,abs(y)/pitch);
    d = max(abs(mix(x,x2,join))-mix(w,w2,join),abs(local.y-0.5*p_height)-0.5*p_height);
    float h = clamp(local.y/p_height,0.0,1.0);
    float rim = smoothstep(-0.075,0.025,d);
    vec3 shade = mix(c0,c1,0.1+0.18*h+0.17*rim)*(0.38+0.16*h+0.10*EDGE);
    float blur = (0.012+0.065*h)*EDGE;
    float a = max(fillw(d/unit,0.06), 0.4*EDGE*halo(max(d,0.0),blur+0.001));
    return vec4(shade,a*(1.0-0.25*h*EDGE));
  }
  float t = y/pitch;
  float side = abs(x)/w;
  float which = mod(row,3.0);
  vec3 leather = which < 0.5 ? c0 : (which < 1.5 ? c1 : c2);
  vec3 rgb = leather*(0.70+0.24*cos(t*4.5)+0.22*t);
  float seam = smoothstep(0.38,0.48,abs(t));
  rgb *= (1.0-0.67*seam)*(1.0-0.36*smoothstep(0.90,1.0,side));
  if (which > 1.5) {
    float pages = (1.0-smoothstep(0.27,0.31,abs(t)))*(1.0-smoothstep(0.90,0.94,side));
    rgb = mix(rgb, mix(c2,c0,0.18)*(0.87+0.1*cos(t*43.0+r)),pages);
  } else {
    float bands = min(abs(side-0.73),abs(side-0.84));
    float foil = 1.0-smoothstep(0.021,0.036,bands);
    float badge = abs(x/w)*0.75+abs(t);
    foil = max(foil,1.0-smoothstep(0.025,0.05,abs(badge-0.19)));
    rgb = mix(rgb,c2,foil*(1.0-seam));
  }
  rgb = mix(rgb,c2,0.42*(1.0-smoothstep(0.012,0.045,abs(t-0.33))));
  return vec4(inked(rgb,d*2.8/unit),fillw(d/unit,0.07));
}`,
});
