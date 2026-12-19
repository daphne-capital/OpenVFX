import { defineShape } from '../core/define.ts';

/** A foreshortened view from below. Fold the four motor mounts onto a single quadrant. */
export const quadcopter = defineShape({
  name: 'morse-quadcopter',
  about: 'Guarded rotors on swept arms, with a faceted belly and a recessed camera.',
  params: { span: 0.56, depth: 0.35, rotor: 0.25, turn: 0, trim: 0.02 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 mount = vec2(p_span, p_depth);
    vec2 q = abs(uv);
    vec2 m = q - mount;
    vec2 hub = vec2(m.x, m.y * 1.34);
    float r = length(hub);
    float guard = abs(r - p_rotor) - max(p_trim * 0.91, PIXEL * 0.64);
    vec2 root = vec2(0.09, 0.07);
    vec2 arm = mount - root;
    float f = clamp(dot(q-root,arm)/dot(arm,arm), 0.0, 1.0);
    float strut = length(q-root-arm*f) - mix(0.061,0.034,f);
    float caseD = max(max(q.x-0.157, q.y-0.255), q.x+0.65*q.y-0.253);
    float shell = min(min(strut,caseD), r-0.093);
    float bevel = max(q.x-0.117, q.x+0.54*q.y-0.184);
    float panel = max(bevel,q.y-0.205);
    float stripe = max(abs(q.x-0.069)-0.015,abs(uv.y-0.092)-0.078);
    float eye = length(vec2(uv.x,uv.y+0.106));
    vec3 body = mix(c0,c1,fillw(panel,0.2));
    body = mix(body,c2,fillw(stripe,0.07));
    body = mix(body,c0,fillw(eye-0.081,0.15));
    body = mix(body,c2,fillw(eye-0.043,0.09));
    body = mix(body,c1,fillw(strut+0.029,0.07));
    body = mix(body,c0,fillw(r-0.082,0.14));
    vec2 blade = rot2(p_turn) * hub;
    float prop = length(vec2(max(abs(blade.x)-p_rotor*0.74,0.0), blade.y)) - p_trim;
    float rim = min(prop,guard);
    float cover = fillw(shell,0.13);
    vec3 edge = mix(c1,c2,fillw(prop,0.06));
    return vec4(mix(edge,inked(body,shell*2.6),cover),max(cover,fillw(rim,0.08)));
  }`,
});

export const morseLens = defineShape({
  name: 'morse-lens',
  about: 'A signalling diode with a bright centre, coloured lens and tapered diffraction rays.',
  params: { key: 1, ray: 0.8, flat: 0, span: 0.56, row: 0.35, lens: 0.34 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 local = (vec2(abs(uv.x),uv.y) - vec2(p_span,p_row)) / p_lens;
    float r = length(local);
    float lens = r - (0.117 + 0.20*p_key);
    vec2 v = abs(local) / vec2(p_ray,0.69);
    float star = sqrt(v.x) + sqrt(v.y) - p_key;
    float d = min(lens,star);
    vec3 col = mix(c0,c1,fillw(r-0.196*p_key,0.2));
    col = mix(col,c2,fillw(r-0.12*p_key,0.12));
    float light = halo(r,0.52) * p_key * (1.0-p_flat);
    return vec4(col,max(fillw(d,0.16),light));
  }`,
});
