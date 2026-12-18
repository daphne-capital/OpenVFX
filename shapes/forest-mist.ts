import { defineShape } from '../core/index.ts';

// Each shaft carries a pair of travelling folds. Sample the same noisy field one
// period apart and crossfade so the vapour moves up without a jump at the seam.
export const forestMist = defineShape({
  name: 'forest-mist',
  about: 'A bank of ground fog or a slender, wind-folded curtain of rising mist.',
  params: { form: 0, phase: 0, width: 1, curl: 1, flow: 1, fadeOut: 1 },
  glsl: `
float mistField(vec2 q, float t) {
  float a = fbm(q - vec2(0., t * 3.7));
  float b = fbm(q - vec2(0., (t - 1.) * 3.7));
  return mix(a, b, smoothstep(0., 1., t));
}
vec4 shape(vec2 uv) {
  float t = fract(U * p_flow + p_phase);
  float theta = 6.2831853 * t;
  float h = uv.y * .5 + .5;
  float x = uv.x;
  float wobble = sin(theta - 7.4*h) + .43*sin(2.*theta - 14.*h + p_phase*13.);
  float lean = p_curl * wobble * (.06 + .21*h);
  vec2 q = vec2((x - lean)*2.2, h*4.8) + vec2(PLAY*9. + p_phase*17., p_phase*5.);
  float n = mistField(q, t) - .5;
  float cloud = mistField(q*2.13 + vec2(6.3, 1.7), t) - .5;
  float d;
  float tone;
  if (p_form < .5) {
    float level = uv.y + .13*sin(5.*x + theta) + .48*n + .09*cos(13.*x - theta);
    d = length(vec2(.94*x, level*1.34)) - .83 - .45*n - .21*cloud;
    tone = h + .6*n + .24*cloud;
  } else {
    float axis = x - lean - .32*n*p_curl;
    float width = (.51 + .13*cos(6.4*h) + .09*h + .55*n + .23*cloud) * p_width;
    if (p_form > 1.5) {
      axis += .23*cos(theta - h*8. + 1.2);
      width *= .44;
    }
    float rim = abs(axis) - width;
    float head = h - .81 - .31*n - .10*wobble - .13*cloud + .42*axis*axis;
    d = max(rim, max(head, .065 - h)*2.2);
    tone = .48 + .72*n + .33*cloud - .58*axis + .19*sin(theta - 11.*h);
  }
  float edge = smoothstep(.01,.16,h) * (1. - smoothstep(.76,.99,h)) * (1. - smoothstep(.72,.99,abs(x)));
  float density = clamp(.76 - d + .66*n + .24*cloud, 0., 1.);
  vec3 col = mix(mix(c1,c0,smoothstep(.08,.56,tone)), c2, smoothstep(.48,.94,tone));
  if (EDGE < .2) {
    float border = d + .085 + .86*(1. - edge) + 1.22*(1. - p_fadeOut);
    vec3 bands = mix(mix(c1,c0,step(.36,tone)),c2,step(.59,tone));
    return vec4(bands, fillw(border, .23));
  }
  return vec4(col, edge * density * halo(max(0., d + .34), .69) * p_fadeOut);
}`,
});
