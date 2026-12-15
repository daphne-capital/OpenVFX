import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { nohMask } from '../../shapes/ambient-japanese-theatre.ts';

/** One slow breath of the lamp and the mask. 4 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 4;
// Seconds the mask takes to tip up into the light. The standing loop and the dust start there.
const GROW = 0.8;
// Seconds the ending takes after stop().
const RELEASE = 0.6;
// The face quad's half-size, in units at maskSize 1: the face is 1.48 of it tall (about 1.9 units).
const QUAD = 1.3;
// Feature positions on the face, in shape units (half the quad): the cheeks, and the chin's lowest point.
const CHEEK = { x: 0.27, y: -0.2 };
const CHIN = -0.62;

export default defineEffect({
  id: 'ambient.japanese-theatre',
  title: 'Mask tilt into the light',
  category: 'ambient',
  use: 'A stage mask or a character\'s face is lifted into a warm spot: its cheeks swell with light and a pool of light gathers at the chin as it tips up; play it over the face and stop it when the actor looks down.',
  find: {
    en: ['noh mask', 'terasu', 'mask tilt', 'kabuki', 'bunraku', 'stage spotlight', 'theatre mask', 'face lit', 'expression change', 'brighten'],
    zh: ['能面', '照', '面具', '歌舞伎', '文乐', '舞台聚光', '表情变化', '脸部打光'],
  },
  events: ['objective', 'buff.luck'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: GROW,
  extent: 2.8,
  center: [0, 0.1],
  // The mask grows with maskSize (1.6), and the spot and the dust with spotWidth (1.5).
  extentMax: 4.5,
  params: {
    tilt: { default: 0.7, min: 0.1, max: 1, about: 'How far the mask is tipped up into the light: 0.1 almost level, 1 fully raised, with the eyes arched and the features high on the face.' },
    lightAngle: { default: 0.5, min: -1.2, max: 1.2, about: 'Where the lamp stands, in radians from straight above: negative from the left, positive from the right.' },
    shadowDepth: { default: 0.6, min: 0, max: 1, about: 'How deep the shadow lies on the side away from the lamp: 0 a flat, evenly lit mask, 1 a deeply carved one.' },
    cheekSwell: { default: 1, min: 0, max: 1.6, about: 'How much the cheeks swell with light as the mask tips up; 0 for none.' },
    chinPool: { default: 1, min: 0, max: 1.6, about: 'How large a pool of light gathers at the chin as the angle opens; 0 for none.' },
    smile: { default: 0.3, min: -0.3, max: 1, about: 'How the face reads: negative a grave, drooping mask, 1 a bright smile with arched eyes and lifted lips.' },
    maskSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the mask, the spot and the dust together; 1 is a face about one and a half units tall.' },
    spotWidth: { default: 1, min: 0.6, max: 1.5, about: 'Width of the warm spot the mask stands in, as a share of the usual.' },
    dust: { default: 8, min: 0, max: 24, about: 'Specks of dust drifting through the beam; 0 for none.' },
    sway: { default: 0.6, min: 0, max: 1, about: 'How much the mask and the lamp drift with each breath: 0 holds them quite still.' },
  },
  variants: {
    moonlit: {
      about: 'A cold night scene: a pale blue spot, a sharply lit mask and a deep shadow.',
      colors: ['#cfe3ff', '#3d4f8f', '#8fb4ff', '#f4f8ff'], params: { shadowDepth: 0.9, lightAngle: -0.8, smile: 0 },
    },
    kabuki: {
      about: 'A bold stage face: a white mask under a red spot, thick shadow and a broad smile.',
      colors: ['#fff3e6', '#c8102e', '#ff8a3c', '#ffd9a8'], params: { smile: 0.9, tilt: 1, shadowDepth: 0.8, cheekSwell: 1.4 },
    },
    grave: {
      about: 'A sorrowful mask: tipped only a little, drooping features and a dim spot with no dust.',
      params: { tilt: 0.15, smile: -0.3, shadowDepth: 0.85, cheekSwell: 0.3, chinPool: 0.4, dust: 0 }, speed: 0.8,
    },
    festival: {
      about: 'A small bright festival mask: a quick cheerful sway, plenty of dust and a gold wash.',
      colors: ['#ffe9a8', '#c4741a', '#ffb347', '#fff7d6'], params: { maskSize: 0.7, dust: 22, sway: 1, smile: 0.9 }, speed: 1.2,
    },
    bare: {
      about: 'Only the mask: no spot, no cheek or chin light and no dust.',
      parts: { spot: { off: true }, cheeks: { off: true }, chin: { off: true }, dust: { off: true } },
    },
  },
  source: 'japanese-theatre/terasu-lift',
  build(fx) {
    const s = fx.p.maskSize;
    const Q = QUAD * s;
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const sway = fx.p.sway;
    const tilt = fx.p.tilt;

    // One breath per period, in whole cycles, so the loop joins up; the opening copy ends where it starts (at u = 0).
    const sw = (u: number): number => Math.sin(TAU * u);
    const lift = (u: number): number => clamp01(tilt * (1 + 0.14 * sway * sw(u)));
    const lamp = (u: number): number => fx.p.lightAngle + 0.18 * sway * sw(u + 0.25) - 0.18 * sway;
    // The opening: the mask tips up from level. At its end it equals the standing loop at u = 0.
    const opening = (u: number): number => tilt * ease.outCubic(u);
    const lampOpen = (u: number): number => fx.p.lightAngle - 0.3 * (1 - ease.outCubic(u));

    // Colours. Paper-white mask in the main colour, its shadow the deep colour, the cheeks and the chin's pool the third
    // colour and the spot the hot centre. Over a light backdrop the hot colour is deep, so the spot takes the main colour.
    const hot: Role = fx.look.backdrop === 'light' ? 'primary' : 'core';
    const closeIn = (e: number): number => (e < 0.45 ? 1 : 1 - ease.in((e - 0.45) / 0.55));
    const closeAll = soft ? { size: closeIn, alpha: (e: number) => 1 - ease.out(e) } : { size: closeIn };
    const grow = (u: number): number => 0.55 + 0.45 * ease.outBack(u);
    // The loop starts where the opening ends; at the opening's very last instant it steps aside.
    const gone = (u: number): number => (u >= 1 ? 0 : 1);

    const stand = (u: number): number => lift(u);
    const standLamp = (u: number): number => lamp(u);

    // ---- the spot: a warm pool of light behind the mask (a soft glow), or in flat themes a solid ring of light round it
    const spot = fx.p.spotWidth;
    if (soft) {
      fx.shape(glow, {
        name: 'spot', pos: [0, 0.1 * Q], size: [1.55 * Q * spot, 1.9 * Q], color: 'primary', color2: 'accent', glow: 1,
        alpha: (u) => 0.22 + 0.06 * sway * sw(u), p: { power: 1.5 }, close: { alpha: (e) => 1 - ease.out(e) },
      });
      fx.shape(glow, {
        name: 'spot', loop: false, dur: GROW, pos: [0, 0.1 * Q], size: [1.55 * Q * spot, 1.9 * Q], color: 'primary', color2: 'accent', glow: 1,
        alpha: (u) => 0.22 * ease.out(u) * gone(u), p: { power: 1.5 },
      });
    } else {
      const ring = (grown: boolean): void => {
        fx.shape(solidRing, {
          name: 'spot', ...(grown ? { loop: false, dur: GROW } : { at: GROW }), pos: [0, 0.05 * Q], size: grown ? (u: number) => (u >= 1 ? 0 : 1.55 * Q * spot * ease.outCubic(u)) : 1.55 * Q * spot,
          color: 'primary', color2: hot, glow: 0, p: { radius: 0.9, width: 0.035 * chunk },
          ...(grown ? {} : { close: { size: closeIn } }),
        });
      };
      ring(true);
      ring(false);
    }

    // ---- the mask, tipped up by `lift` and lit from the lamp's angle. It opens by growing, solid, and closes by tipping back.
    const maskP = (t: (u: number) => number, l: (u: number) => number) => ({ tilt: t, smile: fx.p.smile, light: l, shade: fx.p.shadowDepth });
    fx.shape(nohMask, {
      name: 'mask', loop: false, dur: GROW, size: (u) => (u >= 1 ? 0 : Q * grow(u)), color: 'primary', color2: 'secondary', glow: 0,
      p: maskP(opening, lampOpen),
    });
    fx.shape(nohMask, {
      name: 'mask', at: GROW, size: Q, color: 'primary', color2: 'secondary', glow: 0, p: maskP(stand, standLamp),
      close: { size: closeIn, p: { tilt: (e: number) => 1 - e } },
    });

    // ---- the cheeks swell with light as the mask tips: a soft glow, or in flat themes a solid blush disc
    const cheekSize = (t: (u: number) => number): ((u: number) => number) => (u) => Q * 0.17 * (0.55 + 0.6 * fx.p.cheekSwell * t(u));
    const cheekPos = (t: (u: number) => number, side: number): ((u: number) => [number, number]) =>
      (u) => [side * CHEEK.x * Q, (CHEEK.y + 0.11 * t(u)) * Q];
    const cheeks = (side: number, grown: boolean): void => {
      const t = grown ? opening : stand;
      const sz = cheekSize(t);
      const common = grown ? { loop: false, dur: GROW } : { at: GROW };
      if (soft) {
        fx.shape(glow, {
          name: 'cheeks', ...common, pos: cheekPos(t, side), size: (u) => 1.5 * sz(u) * (grown ? gone(u) : 1), color: 'accent', color2: hot, glow: 1,
          alpha: (u) => Math.min(0.6, 0.3 * fx.p.cheekSwell * (0.4 + t(u))), p: { power: 1.3 }, ...(grown ? {} : { close: closeAll }),
        });
      } else {
        fx.shape(disc, {
          name: 'cheeks', ...common, pos: cheekPos(t, side), size: (u) => 0.85 * sz(u) * (grown ? gone(u) : 1), color: 'accent', color2: hot, glow: 0,
          p: { radius: 0.8, bloom: 0 }, ...(grown ? {} : { close: { size: closeIn } }),
        });
      }
    };
    if (fx.p.cheekSwell > 0) {
      cheeks(-1, true); cheeks(1, true); cheeks(-1, false); cheeks(1, false);
    }

    // ---- light pools at the chin as the angle opens
    const chin = (grown: boolean): void => {
      const t = grown ? opening : stand;
      const common = grown ? { loop: false, dur: GROW } : { at: GROW };
      const w = (u: number): number => Q * (0.18 + 0.2 * fx.p.chinPool * t(u)) * (grown ? gone(u) : 1);
      const pos = (u: number): [number, number] => [0, (CHIN + 0.1 * t(u)) * Q];
      if (soft) {
        fx.shape(glow, {
          name: 'chin', ...common, pos, size: (u) => w(u) * 1.7, color: 'accent', color2: hot, glow: 1,
          alpha: (u) => Math.min(0.85, 0.35 * fx.p.chinPool * (0.3 + t(u))), p: { power: 1.2 }, ...(grown ? {} : { close: closeAll }),
        });
      } else {
        fx.shape(disc, {
          name: 'chin', ...common, pos, size: [(u: number) => w(u) * 1.2, (u: number) => w(u) * 0.55], color: 'accent', color2: hot, glow: 0,
          p: { radius: 0.8, bloom: 0 }, ...(grown ? {} : { close: { size: closeIn } }),
        });
      }
    };
    if (fx.p.chinPool > 0) {
      chin(true);
      chin(false);
    }

    // ---- dust turning in the beam, drifting up and across
    fx.sprites({
      name: 'dust', at: GROW, sprite: 'mote', rate: fx.p.dust * 0.6 * n, life: [2, PERIOD],
      from: { shape: 'box', w: 1.3 * Q * spot, h: 1.7 * Q, at: [0, 0] }, dir: Math.PI / 2, spread: 1.2, speed: [0.05, 0.2], gravity: -0.05, drag: 0.3,
      size: [0.03, 0.07], sizeOver: pix ? keys([0, 0], [0.15, 1], [0.8, 1], [1, 0]) : keys([0, 0], [0.2, 1], [0.8, 1], [1, 0.2]), alphaOver: pix ? undefined : fade(0.2, 0.3),
      wobble: { amp: 0.15, freq: 0.5 }, color: [hot, 'accent', 'primary'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
    });

    fx.light({ name: 'spot', pos: [0, 0.2], color: 'primary', radius: 3.2 * s * spot + 0.8, intensity: (u) => 0.55 + 0.12 * sway * sw(u) });

    fx.sound('rise', { volume: 0.35 });
    fx.sound('sparkle', { when: 'stop', volume: 0.3 });
  },
});
