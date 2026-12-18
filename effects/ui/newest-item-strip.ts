import { defineEffect, ease, keys } from '../../core/index.ts';
import { historyTray, newestJewel, newestMarker } from '../../shapes/newest-strip.ts';

export default defineEffect({
  id: 'ui.newest-item-strip',
  title: 'Newest item on the bottom strip',
  category: 'ui',
  use: 'Play at the centre of the HUD when a pickup joins the right end of the bottom inventory strip.',
  find: {
    en: ['bottom strip highlighting newest', 'latest pickup highlight', 'inventory hotbar new item', 'recent items row', 'new loot slot'],
    zh: ['底部物品栏高亮最新物品', '最新拾取提示', '背包快捷栏', '新道具入栏'],
  },
  events: ['pickup.coin'],
  kind: 'hud',
  objects: ['tray', 'jewel'],
  timing: 'once',
  duration: 1.6,
  extent: 3.2,
  extentMax: 4,
  params: {
    count: { default: 5, min: 3, max: 7, about: 'Number of slots including the new arrival.' },
    span: { default: 3.2, min: 2.3, max: 4, about: 'Half size of the HUD area framing the strip.' },
    level: { default: 0.57, min: 0.36, max: 0.66, about: 'Distance below the centre as a fraction of the HUD half height.' },
    tile: { default: 0.39, min: 0.32, max: 0.43, about: 'Half width of a token in slot spacings.' },
    lift: { default: 0.14, min: 0.06, max: 0.31, about: 'How far the new item stands above the row in slot spacings.' },
    arrival: { default: 0.32, min: 0.19, max: 0.52, about: 'Seconds until the new jewel locks into the tray.' },
    flare: { default: 1, min: 0.42, max: 1.45, about: 'Strength of the landing bounce and star glints.' },
  },
  variants: {
    compact: { about: 'Three large cells in a short tray for a small inventory.', params: { count: 3, span: 2.4, tile: 0.38 }, speed: 1.25 },
    rareDrop: { about: 'A raised gold jewel with an emphatic sparkle for rare loot.', colors: ['#ffb635', '#72274a', '#ffe876'], params: { lift: 0.3, flare: 1.42, arrival: 0.46 } },
    quickBar: { about: 'Seven tightly packed slots with a fast, restrained arrival for frequent pickups.', params: { count: 7, tile: 0.43, arrival: 0.2, flare: 0.48 }, speed: 1.4 },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});

function draw(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
    const { span, level, tile, lift, arrival, flare } = fx.p as Record<'span' | 'level' | 'tile' | 'lift' | 'arrival' | 'flare', number>;
    const count = Math.round(fx.p.count!);
    const impact = arrival / 1.6;
    const open = keys([0, 0], [0.05, 0.88], [0.1, 1], [0.76, 1], [0.84, 0.91], [0.92, 0.28], [0.95, 0]);
    const land = (u: number) => ease.outCubic(Math.min(1, Math.max(0, (u - 0.07) / (impact - 0.07))));
    const beat = keys([0, 0], [impact - 0.04, 0], [impact + 0.035, 1], [impact + 0.2, 0.12], [0.59, 0.58], [0.78, 0]);
    const pop = (u: number) => beat(u) * flare * Math.min(1.25, Math.sqrt(fx.intensity));
    const pitch = (u: number) => 1.54 * span * open(u) / count;
    const landed = (u: number) => calm ? 1 : land(u);
    const pulse = (u: number) => calm ? 0 : pop(u);
    const rise = (u: number) => lift + (1 - landed(u)) * 0.72 + pulse(u) * 0.07;
    const radius = (u: number) => tile * (1.07 + 0.095 * pulse(u)) * landed(u);
    const end = (u: number) => pitch(u) * (count - 1) * 0.5;
    const alpha = fx.look.solid > 0 ? () => 1 : keys([0, 0], [0.04, 1], [0.84, 1], [0.95, 0]);
    fx.shape(historyTray, {
      name: 'tray', dur: 1.6, pos: [0, -span * level], glow: 0, alpha,
      size: [u => pitch(u) * (count * 0.5 + 0.27), u => pitch(u) * 0.72],
      color: 'secondary', color2: 'primary', color3: 'accent', p: { count, tile, land: landed },
    });
    fx.shape(newestJewel, {
      name: 'jewel', dur: 1.6, glow: 0, alpha,
      pos: u => [end(u), -span * level + pitch(u) * rise(u)],
      size: u => pitch(u) * radius(u) * 1.24,
      color: 'primary', color2: 'accent', color3: 'core',
    });
    fx.shape(newestMarker, {
      name: 'highlight', dur: 1.6, glow: 0, alpha: u => landed(u) > 0 ? alpha(u) : 0,
      pos: u => [end(u), -span * level + pitch(u) * 0.73],
      size: [u => pitch(u) * 0.97, u => pitch(u) * 1.54],
      color: 'accent', color2: 'primary', color3: 'core',
      p: { radius, rise, pop: pulse, tile, land: landed },
    });
    fx.sound('coin', { at: arrival });
}
