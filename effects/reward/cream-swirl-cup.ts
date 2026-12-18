import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { creamPeak, creamTurn, sundaeCup } from '../../shapes/cream-swirl-cup.ts';

function smooth(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x*x*(3-2*x);
}

function pipe(fx: Fx, calm: boolean) {
  const { turns, width, height, taper, stripes, piping, curl, bend } = fx.p as Record<'turns' | 'width' | 'height' | 'taper' | 'stripes' | 'piping' | 'curl' | 'bend', number>;
  const count = Math.round(turns);
  const k = Math.sqrt(fx.intensity);
  const dur = fx.duration;
  const scale = (u: number) => k * smooth(u / 0.105) * smooth((0.975-u) / 0.167);
  const fill = (u: number) => (u*dur - 0.22) / piping;
  const step = height / (count - 1);
  const thickness = 0.21 + step * 0.78;
  const cup = (front: number) => fx.shape(sundaeCup, {
    name: 'cup', dur, pos: u => [0, -0.58*scale(u)],
    size: [u => width*scale(u), u => 0.9*scale(u)],
    color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
    p: { front, stripes: Math.round(stripes), taper },
  });
  cup(0);
  for (let i = 0; i < count; i++) {
    const f = i/(count-1);
    const w = width * (0.99 - 0.49*f*f - 0.08*f);
    const offset = (fx.rand.range(-0.045, 0.045) - 0.025*f)*width;
    const base = -0.085 + i*step;
    const local = (u: number) => fill(u)*count-i;
    const grow = (u: number) => smooth(local(u) / (calm ? 1 : 0.2));
    const size = (u: number) => scale(u) * grow(u);
    const cap = Math.min(0.48, 0.26/w);
    // The far half of the spiral travels back behind this coil before the next one starts.
    if (i < count-1) {
      const back = (u: number) => smooth((local(u)-0.59)/0.41);
      const backSize = (u: number) => scale(u)*smooth((local(u)-0.59)/0.15);
      fx.shape(creamTurn, {
        name: 'swirl', dur, size: [u => 0.92*w*backSize(u), u => thickness*backSize(u)],
        pos: u => [offset*scale(u) + (calm ? 0 : 0.92*w*(0.965-cap))*(scale(u)-backSize(u)),
          (base + step*(calm ? back(u)*0.62 : 0.62))*scale(u)],
        color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
        p: { cap, bend: -0.11, rise: 0.15, direction: -1, head: u => calm ? 1 : back(u) },
      });
    }
    if (i === count-1) {
      const tip = (u: number) => scale(u)*smooth((fill(u)-0.91)/0.2);
      fx.shape(creamPeak, {
        name: 'peak', dur, size: [u => 0.383*width*tip(u), u => 0.44*tip(u)],
        pos: u => [offset*scale(u), base*scale(u) + (0.18 + 0.36*thickness + 0.16*bend)*tip(u)],
        color: 'primary', color2: 'accent', color3: 'core', glow: 0, p: { curl },
      });
    }
    fx.shape(creamTurn, {
      name: 'swirl', dur, size: [u => w*size(u), u => thickness*size(u)],
      pos: u => [offset*scale(u) - (calm ? 0 : w*(0.965-cap))*(scale(u)-size(u)),
        (base - step*(1-grow(u))*(calm ? 0.78 : 0.31))*scale(u)],
      color: i%2 ? 'accent' : 'primary', color2: i%2 ? 'primary' : 'accent', color3: 'core', glow: 0,
      p: { cap, bend, rise: 0.19, head: u => calm ? 1 : smooth(local(u)/0.71) },
    });
  }
  cup(1);
  fx.sound('pop', { at: 0.08, volume: 0.45 });
  fx.sound('rise', { at: 0.22, pitch: 1.2, volume: 0.25 });
  fx.sound('sparkle', { at: 0.22+piping, volume: 0.52 });
}

export default defineEffect({
  id: 'reward.cream-swirl-cup',
  title: 'Soft serve swirl',
  category: 'reward',
  use: 'Play at the rim of a dessert cup to pipe colorful spirals of cream for a completed order.',
  find: {
    en: ['colorful spiraling cream filling cup', 'rainbow soft serve ice cream', 'pipe whipped cream', 'frozen yogurt swirl', 'dessert order ready'],
    zh: ['彩色奶油螺旋装杯', '旋转软冰淇淋', '挤奶油', '冰激凌杯', '甜品制作完成'],
  },
  events: ['pickup.item', 'reward.big'],
  timing: 'once', duration: 2.25, extent: 1.68, extentMax: 2.05,
  kind: 'growth', objects: ['cup'],
  params: {
    turns: { default: 4, min: 3, max: 5, about: 'Number of coils laid down in the cup.' },
    width: { default: 1, min: 0.8, max: 1.28, about: 'Radius of the tub and first turn.' },
    height: { default: 0.9, min: 0.72, max: 1.16, about: 'Rise from the first coil to the last.' },
    taper: { default: 0.22, min: 0.08, max: 0.36, about: 'How steeply the paper sides narrow toward the foot.' },
    stripes: { default: 6, min: 3, max: 10, about: 'Pairs of candy stripes around the visible wrapper.' },
    piping: { default: 1.15, min: 0.78, max: 1.38, about: 'Seconds to pipe all the turns before lifting the tip.' },
    curl: { default: 0.52, min: -0.68, max: 0.68, about: 'Bend the finishing peak to the left or right.' },
    bend: { default: 0.23, min: 0.1, max: 0.35, about: 'Depth of the bow across each coil.' },
  },
  variants: {
    berry: { about: 'A squat three-turn strawberry and raspberry sundae in a wide tub.', colors: ['#ffa3c1','#842060','#ee3267','#fff3d3'], params: { width: 1.2, height: 0.72, turns: 3, stripes: 4 } },
    mintTwist: { about: 'Five tight coils of mint and cocoa with a tall left curl.', colors: ['#78edbd','#532c42','#b67253','#fff7cd'], params: { turns: 5, height: 1.14, curl: -0.65, taper: 0.12 } },
    sherbet: { about: 'A quick little orange and lemon swirl for a bonus serving.', scale: 0.76, colors: ['#ff8a28','#c0386b','#ffdc50','#fffde1'], params: { piping: 0.8, bend: 0.33, stripes: 9 } },
  },
  build(fx) { pipe(fx, false); },
  reduced(fx) { pipe(fx, true); },
});
