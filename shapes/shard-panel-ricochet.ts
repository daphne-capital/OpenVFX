import { defineShape } from '../core/define.ts';

// The strike surface is the top edge in local coordinates. Turn the whole pad over for a ceiling.
export const reboundPanel = defineShape({
  name: 'rebound-panel',
  about: 'A chamfered reflector with a raised striking rail and inset end caps.',
  params: { hit: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float d = max(max(a.x - 0.94, a.y - 0.84), a.x + 0.32*a.y - 1.06);
  float rail = step(0.25, uv.y);
  float cap = step(0.69, a.x + 0.09*uv.y);
  vec3 coat = mix(c0, c1, 0.22 + 0.28*uv.y);
  coat = mix(coat, c1, cap);
  coat = mix(coat, c2, rail);
  float recess = max(a.x - 0.47, abs(uv.y + 0.28) - 0.13);
  coat = mix(coat, c1, fillw(recess, 0.13));
  float sweep = 1.0 - smoothstep(p_hit - 0.09, p_hit, a.x + 0.04);
  coat = mix(coat, c2, sweep);
  return vec4(inked(coat,d), fillw(d,0.38));
}`,
});

export const prismSplinter = defineShape({
  name: 'prism-splinter',
  about: 'A pointed four-facet crystal with a long, off-centre ridge.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x + 0.24;
  float ridge = uv.y - 0.08*uv.x;
  float d = max(abs(ridge) + x*0.68, abs(ridge) - x*1.28) - 0.79;
  float facet = step(0.0, x - ridge*0.26);
  vec3 rgb = mix(c1, c0, facet);
  rgb = mix(rgb, mix(c0, c2, facet), step(0.0, ridge));
  rgb = mix(rgb, c2, fillw(abs(ridge)-0.052,0.08));
  return vec4(inked(rgb,d), fillw(d,0.32));
}`,
});

export const panelGlint = defineShape({
  name: 'panel-glint',
  about: 'A reflected flare stretching along a panel with a short cross ray.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv) * 1.22;
  float d = min(a.x*0.22 + a.y, a.y*0.23 + a.x*1.55) - 0.2;
  float shine = halo(max(d,0.0),0.24) * EDGE * (1.0 - smoothstep(0.48,0.97,length(uv)));
  vec3 rgb = mix(c0,c1,1.0-smoothstep(0.0,0.58,length(uv)));
  return vec4(rgb,max(fillw(d,0.14),shine*0.7));
}`,
});
