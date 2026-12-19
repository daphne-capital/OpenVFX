import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { roostBird } from '../../shapes/marsh-roost.ts';

const smooth = (t: number) => ease.smooth(clamp01(t));
const pi = Math.PI;

export default defineEffect({
  id: 'nature.marsh-roost', category: 'nature', title: 'Birds landing in marsh trees',
  use: 'Center on a wetland clearing at dusk as wading birds brake, drop their feet and settle in the trees.',
  find: {
    en: ['birds landing in marsh trees', 'egrets returning to roost', 'flock settling on branches', 'herons perching above the reeds', 'swamp rookery'],
    zh: ['鸟群落在沼泽的树上', '白鹭归巢', '鹭鸟栖息在树枝上', '湿地群鸟归林', '芦苇荡边的栖鸟'],
  },
  timing: 'once', duration: 3.6, extent: 3.2, extentMax: 3.85,
  kind: 'flock', objects: ['trees', 'reeds', 'water'], events: ['level.complete'],
  params: {
    count: { default: 4, min: 2, max: 4, about: 'Number of waders settling on separate boughs.' },
    size: { default: .92, min: .71, max: 1.02, about: 'Length scale of the birds, including their outstretched wings.' },
    descent: { default: 1.55, min: .82, max: 2.12, about: 'Height of the approach above the upper boughs.' },
    beats: { default: 2.6, min: 1.2, max: 3.8, about: 'Wing strokes before the final flare.' },
    spacing: { default: .075, min: .038, max: .104, about: 'Fraction of the scene between successive landings.' },
    spread: { default: 1.36, min: 1.18, max: 1.61, about: 'Distance from the clearing center to each trunk.' },
    rushes: { default: 1, min: .62, max: 1.46, about: 'Height multiplier for cattails at the waterline.' },
    girth: { default: .3, min: .2, max: .43, about: 'Width of the trees at the root flare.' },
  },
  variants: {
    lastPair: { about: 'Two large white birds glide slowly into the last light over blue shallows.',
      colors: ['#499caa','#244568','#ffad56','#fff6df'], params: { count: 2, size: .93, beats: 1.35, spread: 1.53 }, speed: .8 },
    mangroves: { about: 'A small flock drops between thick trunks over tall green rushes.',
      colors: ['#70b98c','#345651','#ed9e65','#fff1bf'], params: { count: 3, rushes: 1.42, girth: .42, descent: 1.02, size: .73 } },
    redWings: { about: 'A tight flight of scarlet birds sweeps down in quick succession.',
      colors: ['#df432f','#392543','#ff9c43','#ffcf9b'], params: { spacing: .04, descent: 1.91, beats: 3.5, size: .72, rushes: .7 }, speed: 1.24 },
  },
  build(fx) {
    const { count, size, descent, beats, spacing, spread, rushes, girth } = fx.p as Record<
      'count' | 'size' | 'descent' | 'beats' | 'spacing' | 'spread' | 'rushes' | 'girth', number>;
    const calm = fx.reduced ? .22 : 1;
    const first = fx.rand.sign();
    const scale = Math.sqrt(fx.intensity);
    const frame = (u: number) => scale * smooth(u/.09) * smooth((.977-u)/.145);
    const alpha = (u: number) => smooth((.977-u)/.108);
    const waterline = -1.92;
    const occupied = Math.round(count);
    for (let i=0; i<8; i++) {
      const x = fx.rand.range(-.23,.23) + (i%2 ? -1 : 1)*(i<2 ? spread : .42+1.33*(i%3)/2);
      const length = i<2 ? 1.06 : fx.rand.range(.35,.82);
      const level = waterline-(i<2 ? 0 : .085*(i-1));
      const offset = fx.rand.angle();
      fx.ribbon({ alpha, name: 'water', segments: 12, color: i%3 ? 'primary' : 'accent',
        width: u => frame(u)*(i<2 ? .143 : .089), taper: s => Math.sin(pi*s)**.52,
        path: (s,u) => [frame(u)*(x+(2*s-1)*length+calm*.11*Math.sin(9*u+offset)),
          frame(u)*(level+.016*Math.sin(8*s+offset+calm*12*u))] });
    }
    for (const side of [-1,1]) {
      const crown = side===first ? .82 : .48;
      const trunk = (s: number) => spread+.09*Math.sin(s*8)-.065*s;
      const height = (s: number) => waterline + (crown-waterline+.15)*s;
      fx.ribbon({ alpha, name: 'trees', segments: 14, color: ['secondary','secondary','primary'],
        path: (s,u) => [frame(u)*side*trunk(s),frame(u)*height(s)],
        width: u => girth*frame(u), taper: s => (1-s)**.75+.42*(1-s)**12 });
      for (const fork of [-1,1]) {
        fx.ribbon({ alpha, name: 'trees', segments: 7, color: 'secondary', width: u => girth*.76*frame(u),
          taper: s => 1-s*.91, path: (s,u) => [side*frame(u)*(trunk(.19)+fork*.48*s),
            frame(u)*(height(.19)-(height(.19)-waterline)*Math.sqrt(s))] });
      }
      for (let j=0; j<3; j++) {
        const base = j===2 ? .49 : spread+.52+.32*j;
        const h = rushes*fx.rand.range(.62,1.02)*(j===2 ? .69 : 1);
        const tilt = fx.rand.range(-.18,.23);
        const stem = (s: number,u: number) => side*frame(u)*(base+s*tilt+s*s*calm*.074*Math.sin(8*u+base));
        fx.ribbon({ alpha, name: 'reeds', segments: 7, color: 'primary', width: u => .044*frame(u),
          path: (s,u) => [stem(s,u),frame(u)*(waterline+h*s)] });
        fx.ribbon({ alpha, name: 'reeds', segments: 6, color: 'accent', width: u => .113*frame(u),
          taper: s => Math.sin(pi*s)**.32, path: (s,u) => [stem(.78+.32*s,u),frame(u)*(waterline+h*(.78+.32*s))] });
        for (const dir of [-1,1]) {
          fx.ribbon({ alpha, name: 'reeds', segments: 7, width: u => .092*frame(u), color: dir<0 ? 'secondary' : 'primary',
            taper: s => Math.sin(pi*s)**.68, path: (s,u) => [stem(.57*s,u)+dir*.29*s*s*frame(u),
              frame(u)*(waterline+h*(.82*s-.23*s*s))] });
        }
      }
    }
    for (let i=0; i<4; i++) {
      const side = i%2 ? -first : first;
      const lower = i>=2;
      const crown = side===first ? .82 : .48;
      const y = crown-(lower ? 1.17 : 0);
      const branch = lower ? 1 : -1;
      const x = side*(spread+branch*.69);
      const start = .047+spacing*i+fx.rand.range(0,.014);
      const land = start+.385;
      const t = (u: number) => clamp01((u-start)/.385);
      const dip = (u: number) => i<occupied ? .09*calm*Math.sin(2*pi*clamp01((u-land)/.128))*smooth((land+.128-u)/.112) : 0;
      // The fork carries the bird's weight at three quarters of its length.
      const bx = (s: number) => side*(spread+branch*.92*s);
      const by = (s: number,u: number) => y-.67*(1-s/.75)**2-dip(u)*s/.75+.14*s*(s-.75);
      fx.ribbon({ alpha, name: 'trees', segments: 16, color: ['secondary','primary'], width: u => girth*.83*frame(u),
        taper: s => (1-.63*s)*smooth((1-s)/.18), path: (s,u) => [bx(s)*frame(u),by(s,u)*frame(u)] });
      for (const sprig of [.44,.92]) {
        fx.ribbon({ alpha, name: 'trees', segments: 6, color: 'primary', width: u => girth*.27*frame(u),
          taper: s => 1-s, path: (s,u) => [(bx(sprig)+side*branch*(sprig>.5 ? .26 : -.13)*s)*frame(u),
            (by(sprig,u)+.38*s-.11*s*s)*frame(u)] });
      }
      if (i < occupied) {
        const phase = fx.rand.angle();
        const bird = size*fx.rand.range(.92,1.04);
        const climb = descent*fx.rand.range(.87,1.03)+(lower ? .63 : 0);
        const wave = (u: number) => Math.sin(phase+2*pi*beats*t(u));
        const flare = (u: number) => smooth((t(u)-.73)/.24);
        const radius = (u: number) => frame(u)*bird*smooth((u-start)/.082)*(.65+.35*smooth(t(u)));
        const tall = (u: number) => radius(u)*(1-1.68*dip(u));
        fx.shape(roostBird, { name: 'birds', size: [radius,tall], glow: 0,
          color: 'core', color2: 'secondary', color3: 'accent',
          pos: u => {
            const coast = (1-t(u))**1.55;
            const bob = Math.sin(pi*t(u))*(.078*wave(u)-.22);
            return [frame(u)*(x+side*calm*(lower ? .57 : 1.94)*coast),
              frame(u)*(y-dip(u)+calm*(climb*coast+bob))+.492*tall(u)];
          },
          p: { face: -side, reach: u => smooth((t(u)-.54)/.41),
            strokeY: u => (.16+.68*calm*wave(u))*(1-flare(u))+.88*flare(u),
            open: u => (.44+.56*calm)*smooth((land+.085-u)/.095),
            look: u => .067*Math.sin(16*u+phase)*smooth((u-land)/.105)*calm },
        });
        fx.sound('whoosh', { at: fx.duration*(land-.096), volume: .115, pitch: 1.27+.12*i });
        fx.sound('hit', { at: fx.duration*land, volume: .064, pitch: 1.6-.08*i });
      }
    }
  },
});
