# OpenVFX · Canvas 2D

If `vendor/preview.html` is present, get calls and three frames per match in one step.
`node vendor/find.mjs --code --view looks.png "blue dash" "gold coin" rain`
opens `vendor/preview.html?q=...` in headless Chrome via playwright-core. View `looks.png`.
Use a new filename each time. Without the preview, omit `--view looks.png`.

Load `<script src="vendor/openvfx.all.js"></script>` first. Put your IDs in `ids`.

```js
const V = OpenVFX, ids = ['explosion.blast'];
const bridge = V.createCanvas2dBridge(), sound = V.createSynth();
const fx = V.createVfx({effects: V.EFFECTS.filter(e => ids.includes(e.id)),
  theme: V.neon, unit: 40, yDown: true, on: sound.callbacks});
bridge.warm(fx);

function playEffect(id, x, y, style = {}) {
  return fx.play(id, {x, y, ...style});
}

function drawEffects(ctx, dt) {
  fx.update(dt);
  bridge.draw(ctx, fx);
}
```

On input call `sound.resume()`. Mute with `sound.muted`.
On an event use the printed call or `playEffect('explosion.blast', x, y, {colors: ['#ff7040', '#ffd76a']})`.
Each frame draw the world, then `drawEffects(ctx, dt)` with seconds, then the HUD.
Set `unit` to character width. Use `fx.clear()` on restart. Loops need `hold` in seconds or `handle.stop()`.
One-shots last `duration / speed`. Loops end after `hold + release / speed`.
`node vendor/find.mjs explosion.blast` shows timing, parts, ranges and variants for an ID.
