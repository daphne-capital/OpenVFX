import { defineShape } from '../core/define.ts';

// A shared set of clipping planes keeps the far end of the cast identical to the grip.
export const crimp = defineShape({
  name: 'crimp',
  about: 'A chipped climbing hold, its swept silhouette, or its recessed mounting bolt.',
  params: { cut: 0, face: 0, dx: 0, dy: 0, span: 1, lip: 0.25 },
  glsl: `float crag(vec2 q) {
  float top = max(q.y + .13*q.x - .49, q.y - .38*q.x - .59 - p_cut);
  float base = max(-q.y - .29*q.x - .52, -q.y + .46*q.x - .59 + p_cut);
  float ends = max(abs(q.x + .17*q.y) - .86, .75*abs(q.x) + .65*abs(q.y) - .74);
  return max(max(top,base), ends);
}
vec4 shape(vec2 uv) {
  if (p_face > 1.5) {
    float radius = length(uv);
    float hex = max(abs(uv.x), dot(abs(uv), vec2(.5,.866)));
    vec3 metal = mix(c1*.28, c0, fillw(radius-.61,.4));
    metal = mix(metal, c2, fillw(length(uv-vec2(-.09,.09))-.49,.45));
    return vec4(inked(mix(metal,c1*.17,fillw(hex-.29,.25)),radius-.83),fill(radius-.83));
  }
  vec2 ray = vec2(p_dx,p_dy);
  vec2 q = uv*p_span + .5*ray;
  float d = crag(q);
  if (p_face > .5) {
    // The overlap gets darker toward the undercut, leaving a tinted penumbra at the tip.
    // Find the minimum of the convex profile along the entire light ray. Sampling
    // only at fixed intervals leaves a scalloped edge when the cast gets long.
    float lo = 0.;
    float hi = 1.;
    for (int i=0; i<7; ++i) {
      float mid = (lo+hi)*.5;
      if (crag(q-ray*(mid-.002)) < crag(q-ray*(mid+.002))) hi = mid;
      else lo = mid;
    }
    d = min(d,min(crag(q-ray),crag(q-ray*((lo+hi)*.5))));
    float along = clamp(dot(q,ray)/max(.001,dot(ray,ray)),0.,1.);
    vec3 shade = mix(c1*.13,c0*.36,along);
    shade = mix(shade,c2*.41,smoothstep(-.19,-.02,d)*.66);
    float edge = d/p_span;
    float soft = .05 + .16*along;
    float coverage = EDGE > .2 ? (.97-.27*along)*mix(fillw(edge,.45),halo(max(0.,d+.08),soft),.62) : fillw(edge,.5);
    return vec4(shade,coverage);
  }
  float rim = crag((q-vec2(-.075,.12))/(1.-p_lip));
  float seam = q.y - .18*q.x + .21*abs(q.x+.26) - .21 - p_cut;
  vec3 rock = mix(c1*.48,c1*.86,fillw(-q.x-.36*q.y+.31,.28));
  rock = mix(rock,c0,fillw(rim,.45));
  rock = mix(rock,c2,fillw(seam*-1.,.25));
  float chip = max(abs(q.x+.44+.72*q.y)-.044, .22-q.y);
  float grain = vnoise(28.*q+17.*p_cut);
  rock *= .8 + .24*grain - .37*fillw(chip,.08);
  return vec4(inked(rock,d),fill(d));
}`,
});

export const gripPane = defineShape({
  name: 'grip-pane',
  about: 'Bevelled glass with diagonal reflections and a double edge.',
  params: { sheen: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float d = max(abs(uv.x), abs(uv.y)) - .94;
  float band = uv.x - .48*uv.y + .44;
  float shine = max(fillw(abs(band)-.09,.2),fillw(abs(band-.17)-.023,.05));
  float edge = stroke(d+.046,.018);
  vec3 glass = mix(c1,c0,.52+.33*uv.y);
  glass = mix(glass,c2, .5*shine+.45*edge);
  float a = EDGE > .2 ? .23+.3*shine+.44*edge : 1.;
  return vec4(inked(glass,d),fill(d)*a*p_sheen);
}`,
});
