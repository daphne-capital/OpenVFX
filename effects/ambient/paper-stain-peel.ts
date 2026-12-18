import { defineEffect, keys } from '../../core/index.ts';
import { paperStainPeel } from '../../shapes/paper-stain-peel.ts';

export default defineEffect({
  id: 'ambient.paper-stain-peel',
  title: 'Paper stain peeling away',
  category: 'ambient',
  use: 'Place over a journal entry as a dry blot curls back to reveal clean paper.',
  find: {
    en: ['flat paper stain peeling', 'ink stain peeling off paper', 'remove a dried ink blot', 'peel back paint', 'clean notebook page'],
    zh: ['纸面污渍剥落', '墨渍卷起', '揭去干墨斑', '清除纸上污迹', '笔记纸清洁'],
  },
  events: ['ui.confirm'],
  timing: 'once',
  duration: 1.6,
  extent: 1.75,
  extentMax: 2.25,
  kind: 'sweep',
  objects: ['paper'],
  params: {
    size: { default: 1.65, min: 1.15, max: 2.1, about: 'Half-size of the sheet and the mark on it.' },
    radius: { default: 0.54, min: 0.38, max: 0.62, about: 'Spread of dry ink across the paper.' },
    curl: { default: 0.21, min: 0.11, max: 0.35, about: 'Width of the rolled strip turned back on the stain.' },
    tilt: { default: 0.38, min: -0.55, max: 0.82, about: 'Slope of the crease as the ink comes loose.' },
    tooth: { default: 0.14, min: 0.05, max: 0.23, about: 'How jagged the dried tide line looks.' },
    grain: { default: 1, min: 0.35, max: 1.6, about: 'Strength of the ruling and texture of the paper.' },
    pause: { default: 0.18, min: 0.08, max: 0.36, about: 'Share of the play that holds the whole mark before peeling.' },
  },
  variants: {
    tea: {
      about: 'A broad ochre tea stain curls slowly off a warm cream slip.',
      colors: ['#ce8542', '#834019', '#e7ad60', '#fff3d6'], speed: 0.77,
      params: { radius: 0.61, tooth: 0.065, tilt: -0.43, curl: 0.28 },
    },
    carbon: {
      about: 'A small blue-black carbon smudge pulls away in a tight quick roll.',
      colors: ['#32446b', '#151735', '#7784b2', '#e5edfb'], speed: 1.38,
      params: { radius: 0.41, curl: 0.12, grain: 0.45, pause: 0.09 },
    },
    barePaint: {
      about: 'Peel a ragged sheet of red paint directly off existing scenery.',
      colors: ['#ef473c', '#801945', '#ff9671', '#fff2b7'], parts: { paper: { off: true } },
      params: { tooth: 0.22, tilt: 0.74, curl: 0.32 },
    },
  },
  build(fx) {
    const { size, radius, curl, tilt, tooth, grain, pause } = fx.p;
    const reach = size * Math.sqrt(fx.intensity);
    const envelope = keys([0, 0.8], [0.08, 1], [0.75, 1], [0.81, 0.93], [0.9, 0.28], [0.96, 0]);
    const front = keys([0, 1.55], [pause, 1.19], [pause + 0.09, 0.8], [0.65, -0.57], [0.78, -1.65]);
    const common = {
      dur: 1.6, size: (u: number) => reach * envelope(u), rot: -0.105, glow: 0,
    };
    const p = { radius, curl, tilt, tooth, grain, front: (u: number) => radius * front(u) };
    fx.shape(paperStainPeel, {
      ...common, name: 'paper', color: 'core', color2: 'secondary', color3: 'accent', p: { ...p, face: 0 },
    });
    fx.shape(paperStainPeel, {
      ...common, name: 'stain', color: 'primary', color2: 'secondary', color3: 'accent', p: { ...p, face: 1 },
    });
    fx.shape(paperStainPeel, {
      ...common, name: 'fold', color: 'core', color2: 'secondary', color3: 'accent', p: { ...p, face: 2 },
    });
    fx.sound('whoosh', { at: pause * 1.6 });
  },
});
