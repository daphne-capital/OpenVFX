[All domains](../README.md) · [Source data](../domains/mobile.json) · [Contribution guide](../../CONTRIBUTING.md)

# Smartphones and Mobile UI

Small glass screens pull, swipe, buzz and wake in motion, and imagined handsets stretch those gestures further.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Pull and Release](#pull-and-release)
- [Swipe Gestures](#swipe-gestures)
- [Haptic Ripples](#haptic-ripples)
- [Unlock Animations](#unlock-animations)
- [App Launch Zooms](#app-launch-zooms)
- [Battery Low States](#battery-low-states)
- [Camera App Overlays](#camera-app-overlays)
- [Imagined Future Phones](#imagined-future-phones)

## Pull and Release

Show how an overscroll stretches a list, fills a refresh indicator and snaps back once the finger lets go.

### Rubber Band Overscroll

As a finger drags past the top of a feed, the first row bends like a stretched band. Releasing the finger lets the list spring back with one soft overshoot.

*designed · screen · reactive*<br>
Suggested methods — distortion, displacement, motion<br>
Controls — stretch limit, spring stiffness, bounce decay

### Refresh Ring Fill

A small ring at the top of the list fills one arc at a time as the finger pulls further down. Each new segment of the circle lights up in a slightly warmer tint.

*designed · object · reactive*<br>
Suggested methods — geometry, animation, color<br>
Controls — ring arc, fill speed, tint shift

### Spinner Settles

While new items load, a short comet of light chases itself around the ring. When the content arrives the comet slows and folds into a flat check mark.

*designed · object · loop*<br>
Suggested methods — animation, motion, trails<br>
Controls — spin speed, tail length, settle time

### Pull Past the Edge

Pulling far enough makes the whole page lift and slide down over a darker backdrop. The cards beneath cast a soft shadow that widens with every stretch of travel.

*designed · screen · transition*<br>
Suggested methods — displacement, depth, masking<br>
Controls — pull depth, page lift, shadow spread

### Release Snap

Let go of the pull and the indicator snaps back against the top edge. A thin line of light flashes once along that edge before the content settles into place.

*designed · object · once*<br>
Suggested methods — motion, trails, color<br>
Controls — snap speed, flash width, settle delay

### Header Lag

As the list is pulled, the header stays put for a beat and then catches up in a soft drag. A faint shadow trails below it until the two meet again at the top.

*designed · object · sustained*<br>
Suggested methods — depth, motion, shadows<br>
Controls — lag distance, shadow softness, catch up speed

### Fingerprint Trail

A thumb drags down a glossy screen and leaves a pale smear along its path. Light catches the smear in a few glints that slowly fade as the finger rises.

*observed · body · sustained*<br>
Suggested methods — decals, fields, texture<br>
Controls — smudge width, fade rate, glint count

### Peek Row Slide

Under a long pull, a faint row of tiles slides in from behind the list. Each tile arrives a moment after the last and is pushed out again by the next.

*designed · screen · transition*<br>
Suggested methods — motion, depth, masking<br>
Controls — peek count, row gap, slide delay

## Swipe Gestures

Track horizontal and diagonal swipes as they lift cards, fold away rows and carry momentum across the glass.

### Card Flick Away

A swipe throws a card off to the side with a slight tilt. Its corners leave short motion streaks that vanish as the next card rises into its place.

*designed · object · transition*<br>
Suggested methods — motion, trails, depth<br>
Controls — flick speed, card tilt, exit angle

### Dismiss Fold

A row slides left and its content folds shut like a paper fan. The empty space above closes in a smooth wave as the list reflows around it.

*designed · object · reactive*<br>
Suggested methods — masking, displacement, shadows<br>
Controls — fold width, drag distance, collapse speed

### Page Swipe Depth

Sliding between pages moves two layers at different speeds. The page underneath dims and sharpens as the top sheet slides across it.

*designed · scene · sustained*<br>
Suggested methods — depth, lighting, compositing<br>
Controls — layer gap, overlap light, parallax speed

### Edge Swipe Glow

Starting a swipe at the screen edge lights a narrow band along that edge. The band bends toward the finger and dims the moment the gesture stalls.

*designed · object · reactive*<br>
Suggested methods — lighting, fields, color<br>
Controls — glow width, edge reach, fade delay

### Diagonal Sweep

A diagonal swipe draws a bright arc from one corner toward the opposite one. The arc sharpens into a clean line when the finger keeps its angle and blurs when the path wobbles.

*designed · screen · reactive*<br>
Suggested methods — trails, geometry, color<br>
Controls — sweep angle, trail length, corner radius

### Fling Momentum

A quick fling sends a list scrolling far past its end. Rows blur into horizontal bands that slow along a braking curve and come to rest one by one.

*designed · abstract · transition*<br>
Suggested methods — motion, time, trails<br>
Controls — fling speed, friction, blur streak

### Two-Finger Spread

Two fingertips spread a photo outward. The space between them fills with a translucent band that stretches with the gap and snaps closed when the fingers meet.

*designed · body · reactive*<br>
Suggested methods — geometry, displacement, color<br>
Controls — spread gap, band opacity, snap threshold

### Grain Wake

A quick sweep leaves a narrow wake of grain in the glass. The grain drifts sideways and settles back into an even surface within a moment.

*designed · micro · reactive*<br>
Suggested methods — noise, fields, color<br>
Controls — wake width, grain size, fade time

## Haptic Ripples

Turn a short vibration into a visible ripple that spreads from the touch point and fades along the glass.

### Tap Ring

A single tap sends a thin ring out from the fingertip. The ring grows, thins and vanishes as its edge reaches the far corner of the screen.

*designed · screen · once*<br>
Suggested methods — fields, color, masking<br>
Controls — ring thickness, ring speed, fade radius

### Buzz Surface Wave

A sustained buzz sets the glass into a fine pattern of crests. The crests drift slowly outward and each one tints the glass for a moment before passing.

*designed · screen · sustained*<br>
Suggested methods — displacement, noise, color<br>
Controls — buzz rate, wave spacing, decay length

### Pressure Ripple

A harder press pushes a deeper dimple into the surface and throws a wider ring of light. Lifting the finger lets the dimple rebound with a smaller echo.

*designed · screen · reactive*<br>
Suggested methods — displacement, lighting, depth<br>
Controls — press force, ripple depth, light tilt

### Tremor Under Glass

A small motor beneath a sheet of glass shakes it in a rapid pattern. A card resting on the glass jitters in step, its shadow shivering across the table below.

*inferred · object · loop*<br>
Suggested methods — displacement, shadows, distortion<br>
Controls — tremor rate, sheet thickness, shadow jitter

### Motor Core Arc

A tiny off-center weight spins inside a pill of metal. Each turn throws a bright arc of reflected light across the casing.

*designed · micro · loop*<br>
Suggested methods — reflection, motion, geometry<br>
Controls — weight offset, spin rate, arc width

### Relay Ripples

Several handsets on a table buzz in turn and their ripples pass from one to the next. Each glow flashes once as the wave reaches it and then goes dark again.

*designed · scene · once*<br>
Suggested methods — feedback, lighting, time<br>
Controls — relay gap, flash length, handset count

### Vibration Echo

A double buzz leaves two rings trailing one after another across the glass. The second ring starts thinner and fades before the first one reaches the edge.

*inferred · screen · once*<br>
Suggested methods — depth, trails, fields<br>
Controls — echo count, echo spacing, echo fade

### Heartbeat Pulse

A slow double buzz pressed into the palm shows as a warm glow spreading across the fingers. The glow drops back to nothing between each pair of beats.

*designed · body · loop*<br>
Suggested methods — fields, color, depth<br>
Controls — beat gap, glow spread, fade length

## Unlock Animations

Show a locked screen opening through a glance, a press, a slide or a pattern, with each step visible as light.

### Glance Scan

A soft horizontal scan passes across the lock screen. Where it crosses, a ring of light closes around the outline of a face before the glass lifts away.

*designed · screen · transition*<br>
Suggested methods — lighting, sdf, masking<br>
Controls — scan width, ring size, lock speed

### Dot Thread

Dragging through a grid of dots leaves a glowing thread that bends at every node. Each dot lights as the finger passes over it and the thread dims once the pattern closes.

*designed · object · reactive*<br>
Suggested methods — trails, lighting, geometry<br>
Controls — dot count, thread glow, path decay

### Shackle Swing

A padlock symbol's shackle swings open with a short tick of light. The shackle's rim flashes once before the screen slides away to reveal the home grid.

*designed · object · once*<br>
Suggested methods — geometry, animation, lighting<br>
Controls — shackle arc, click delay, glow burst

### Keypad Bloom

Each digit press lights a soft bloom beneath its key. The blooms spread across the keypad and merge into one bright field when the code is complete.

*designed · screen · reactive*<br>
Suggested methods — fields, color, trails<br>
Controls — key spread, bloom radius, ring fade

### Slide Curtain

A lock screen slides upward like a curtain and a warm home screen appears beneath it. A narrow shadow band runs along the seam and narrows as the curtain climbs.

*designed · screen · transition*<br>
Suggested methods — masking, depth, shadows<br>
Controls — curtain width, shadow band, reveal speed

### Lock Dissolve

The lock screen breaks into fine grains that drift upward. A dissolve front passes across the glass and the home screen forms wherever the grains settle.

*designed · screen · transition*<br>
Suggested methods — particles, displacement, time<br>
Controls — grain size, dissolve front, settle delay

### Thumb Rest

A thumb rests on a sensor and a soft ring of light blooms outward through the glass. Each ring fades in turn until the glass is clear and ready.

*designed · body · once*<br>
Suggested methods — lighting, depth, texture<br>
Controls — rest pulse, ring count, glow radius

### Gate Split

A successful unlock opens a bright gate that divides at the center of the screen. The two halves slide apart and leave a clean frame of home screen behind them.

*designed · screen · transition*<br>
Suggested methods — masking, motion, lighting<br>
Controls — gate seam, split speed, rim glow

## App Launch Zooms

Show an icon grow into a full window while the background and neighboring icons move aside to make room.

### Icon Blooms Open

A tapped icon grows from its tile until it fills the glass. Its corners soften from rounded squares into a flat edge as the window takes over the screen.

*designed · screen · transition*<br>
Suggested methods — depth, masking, motion<br>
Controls — zoom start, frame growth, corner shift

### Background Drift

The home screen blurs and steps back behind the opening app. Its grid shrinks slightly and dims as the new window slides forward to meet the viewer.

*designed · scene · transition*<br>
Suggested methods — depth, distortion, lighting<br>
Controls — backdrop blur, drift distance, dim amount

### Neighbor Parting

The icons beside a tapped app slide apart to make room for its zoom. Each neighbor leaves a faint shadow in its old place that fades after the window opens.

*designed · screen · transition*<br>
Suggested methods — displacement, motion, shadows<br>
Controls — gap width, ripple delay, fall distance

### Zoom from the Thumb

A small window sweeps from the bottom of the glass toward the center. Its trail is a thin band of color that narrows and fades as the window finishes growing.

*designed · body · transition*<br>
Suggested methods — motion, trails, depth<br>
Controls — reach arc, trail length, pivot depth

### Launch Mark Hold

A launch mark holds at the center of the zooming window for a moment. Its color then fades into the first real frame of the app as the window fills the screen.

*designed · object · once*<br>
Suggested methods — lighting, color, animation<br>
Controls — hold time, mark size, fade speed

### Corner Unfold

A closed app card unfolds from its corner like paper. Each fold lays flat with a faint shadow until a full-screen sheet stands open in front of the viewer.

*designed · object · once*<br>
Suggested methods — geometry, animation, shadows<br>
Controls — fold angle, corner count, shadow length

### Tile Into Tunnel

Launching an app pulls the screen into a streak of rings that seem to recede forever. The rings slow down and open into the flat window as the streak collapses.

*designed · abstract · transition*<br>
Suggested methods — depth, motion, distortion<br>
Controls — tunnel depth, ring spacing, warp strength

### Liftoff Shadow

A window lifts off the table as its shadow pulls away from the base. The shadow shortens as the window rises toward the viewer and softens at its edges.

*designed · object · transition*<br>
Suggested methods — shadows, depth, lighting<br>
Controls — shadow offset, lift height, light angle

## Battery Low States

Show a battery warning as dimmed light, slowed motion and a draining bar that keeps the screen readable.

### Charge Bar Drains

A battery bar in the status line empties one segment at a time. Each segment dims from green to amber before its last glow fades into the dark frame.

*designed · object · sustained*<br>
Suggested methods — lighting, color, animation<br>
Controls — segment count, drain rate, amber shift

### Low Power Dim

When the battery falls below a set level, the screen dims and a warm vignette creeps in from the corners. The center stays readable while the edges fade to amber.

*designed · screen · sustained*<br>
Suggested methods — lighting, color, masking<br>
Controls — dim level, edge vignette, warm shift

### Motion Slows Down

As power runs low, a swipe that once flew across the glass takes a longer and softer path. Each motion has fewer in-between frames and settles without any bounce.

*designed · screen · transition*<br>
Suggested methods — time, motion, animation<br>
Controls — slowdown factor, ease curve, bounce removal

### Overheat Flush

A warm haze rises across the glass when the handset runs hot. Its color drifts from pink to orange and its grain grows coarser the longer the haze stays.

*designed · screen · sustained*<br>
Suggested methods — color, fields, noise<br>
Controls — flush warmth, grain size, flush spread

### Charging Pulse

A charging glyph glows along the bottom edge while the phone takes power. A soft pulse climbs the screen to the top edge and begins again each time it arrives.

*designed · object · loop*<br>
Suggested methods — lighting, animation, color<br>
Controls — pulse rate, fill height, edge glow

### Last Percent Flicker

As the voltage sags, the final percent on the battery bar flickers in an uneven rhythm. The last segment blinks more often until the screen dims to a single line of light.

*designed · object · loop*<br>
Suggested methods — animation, noise, lighting<br>
Controls — flicker rhythm, segment blink, sag depth

### Shutdown Fade

When power is critical the screen collapses into a thin horizontal line of light. The line shrinks to a point and disappears with one small blink.

*designed · screen · transition*<br>
Suggested methods — depth, color, masking<br>
Controls — fade speed, ember width, blink count

### Cold Snap Dimming

In cold air a handset dims and its screen flickers faintly as the battery struggles. Warm hands bring the brightness back in a slow and steady wash.

*observed · object · sustained*<br>
Suggested methods — lighting, noise, color<br>
Controls — dim depth, flicker rate, recovery time

## Camera App Overlays

Show framing guides, focus frames, exposure arcs and shutter flashes that sit over a live viewfinder.

### Grid Lines Settle

When the camera opens, a thin grid draws itself across the viewfinder one line at a time. Each line stops at the frame edge and then settles to a light tint.

*designed · screen · transition*<br>
Suggested methods — geometry, motion, lighting<br>
Controls — line count, draw speed, tint level

### Focus Frame Snap

A square frame appears over a subject and shrinks from wide to tight. When it locks, its corners blink once and the frame turns solid.

*designed · screen · once*<br>
Suggested methods — geometry, motion, lighting<br>
Controls — frame size, snap speed, lock flash

### Exposure Arc

Dragging a sun-shaped slider brightens the viewfinder through a smooth gradient. The arc glows warmer as the picture lifts and cools as the picture darkens.

*designed · screen · reactive*<br>
Suggested methods — color, lighting, geometry<br>
Controls — arc sweep, glow warmth, lift response

### Shutter Flash

Pressing the shutter flashes a white border around the viewfinder. The border fades inward into a thin outline and is gone before the frame is saved.

*designed · screen · once*<br>
Suggested methods — lighting, masking, post<br>
Controls — flash border, fade inward, outline width

### Zoom Crop Lens

Pinching to zoom shrinks the visible frame into a smaller window within the same picture. The outer edge stays dim and soft while the inner window grows crisp.

*designed · screen · reactive*<br>
Suggested methods — masking, depth, motion<br>
Controls — crop size, edge dim, blur radius

### Live Histogram Bars

A row of small bars measures the light in the scene. The bars rise and fall with each frame and turn red where the highlights clip above the top line.

*designed · screen · loop*<br>
Suggested methods — data, animation, color<br>
Controls — bar count, clip threshold, refresh rate

### Level Horizon

A thin horizon line hangs across the viewfinder and tilts with the phone. It turns from white to yellow when level and steadies into a bright bar.

*designed · screen · reactive*<br>
Suggested methods — geometry, motion, color<br>
Controls — tilt tolerance, line weight, lock color

### Lens Smudge Hint

A bright lamp in frame throws a thin smear of light across the lens cover. The smear grows as the lamp moves nearer the edge of the picture.

*observed · object · sustained*<br>
Suggested methods — refraction, lighting, noise<br>
Controls — smear length, glare strength, edge distance

## Imagined Future Phones

Imagine handsets that gain new surfaces, senses and rules, each still readable as one object at a glance.

### Pocket Lantern Slab

A flat slab opens a shallow pool of liquid light when a hand passes over it. The pool bends toward the palm and drains into the edge once the hand moves away.

*imagined · object · reactive*<br>
Suggested methods — volumes, lighting, fluids<br>
Controls — pool depth, palm reach, drain speed

### Fold That Breathes

A phone folds once and then slowly breathes open and closed inside the palm. Each breath carries a thin band of pale light from the hinge out toward the edges.

*imagined · body · loop*<br>
Suggested methods — meshes, motion, displacement<br>
Controls — breath period, fold depth, band spread

### Glass That Remembers Touch

The glass keeps a faint trace of every finger that has rested on it. The traces grow into a branching pattern over an hour and fade as the surface warms.

*imagined · object · transition*<br>
Suggested methods — fields, growth, time<br>
Controls — memory length, branch count, warmth fade

### Storm Gathers in Glass

Inside the screen a small storm gathers whenever the battery runs low. Soft clouds of light roll across the glass and their rain falls onto a charge lamp at the bottom edge.

*imagined · screen · loop*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — cloud count, rain rate, charge lamp glow

### Voice Lens

A voice in the room bends the glass like a lens. The surface swells toward the speaker and the picture beneath it shifts to follow the sound.

*imagined · screen · reactive*<br>
Suggested methods — audio, fields, refraction<br>
Controls — bulge height, voice reach, lens softness

### Unroll Into Valley

A handset opens into a wide sheet that unrolls across a valley. The horizon lifts to meet the sheet's new edge and curls back when the phone is closed.

*imagined · landscape · transition*<br>
Suggested methods — depth, motion, time<br>
Controls — sheet length, horizon lift, roll speed

### Pocket Constellation

Handsets drift as slow satellites around a dark center. Each one turns its glowing face toward the viewer in turn and the light sweeps the orbit like a lighthouse.

*imagined · cosmic · loop*<br>
Suggested methods — instancing, lighting, depth<br>
Controls — handset count, sweep period, orbit spread

### Folded Edge Hint

A closed handset shows a thin line of light along its fold when an alert arrives. The line travels once around the edge and settles into a steady glow.

*designed · object · once*<br>
Suggested methods — geometry, lighting, animation<br>
Controls — edge speed, glow width, rest delay
