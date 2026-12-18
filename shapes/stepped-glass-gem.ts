import { defineShape } from '../core/define.ts';

// The long faces and the two sloping ends share a centre. Scaling the same
// six planes inwards makes the concentric ledges of a step cut.
export const glassStepCut = defineShape({
  name: 'glass-step-cut',
  about: 'A pointed glass jewel with a recessed table and bevels that reflect a travelling strip of light.',
  params: { bevel: 0.32, phase: 0, sweep: 0, glass: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float side = q.x / 0.88;
    float cap = (q.y + 0.61*q.x) / 0.94;
    float level = max(side, cap);
    float d = (level - 1.0) * 0.78;
    float edge = step(side, cap);
    float rightFace = step(0.0, uv.x);
    float north = step(0.0, uv.y);
    float lit = mix(1.0-rightFace, abs(north-rightFace), edge);
    float stepDepth = (1.0-level) / p_bevel;
    float inner = step(0.52, stepDepth);
    float table = step(1.0, stepDepth);
    float lightSide = abs(lit-inner);
    vec3 face = mix(c1, c0, lightSide);
    face = mix(face, c2, edge * (0.22 + 0.52*abs(inner-north)));
    float slant = uv.y - uv.x*0.48 + p_phase;
    vec3 centre = mix(c1,c0,0.48+0.38*uv.y);
    centre = mix(centre, c2, 0.54 * step(0.04,slant) + 0.24 * step(0.44,slant));
    vec3 rgb = mix(face, centre, table);
    float seam = min(abs(stepDepth-0.52),abs(stepDepth-1.0))*p_bevel;
    float rim = max(stroke(seam,0.016),stroke(d+0.036,0.032));
    float stripe = slant - p_sweep + (1.0-table)*(lightSide-0.5)*0.37;
    float gleam = 0.75*fillw(abs(stripe)-0.075,0.12) + 0.6*fillw(abs(stripe-0.15)-0.016,0.04);
    rgb = mix(rgb, c2, max(gleam, rim*0.83));
    float clear = p_glass * (0.09 + 0.23*table) * (1.0-max(rim,gleam));
    return vec4(inked(rgb,d), fillw(d,0.24)*(1.0-clear));
  }`,
});

export const gemCatchlight = defineShape({
  name: 'gem-catchlight',
  about: 'A four-point reflection with concave sides and a short crossbar.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv) * vec2(1.25,1.0);
    float d = (q.x + q.y + 17.0*q.x*q.y - 0.93) * 0.24;
    return vec4(c0,fillw(d,0.18));
  }`,
});
