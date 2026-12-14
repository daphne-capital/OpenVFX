[All domains](../README.md) · [Source data](../domains/accessibility.json) · [Contribution guide](../../CONTRIBUTING.md)

# Accessibility and Assistive Feedback

Make a scene readable to players with different senses, abilities and visual needs by using shape, text, motion and rhythm in place of a single channel.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Focus Rings](#focus-rings)
- [Captions in Motion](#captions-in-motion)
- [Hearing by Sight](#hearing-by-sight)
- [Color-Safe Cues](#color-safe-cues)
- [Calmer Motion](#calmer-motion)
- [High Contrast Modes](#high-contrast-modes)
- [Screen Reader Signals](#screen-reader-signals)
- [Touch to Sight](#touch-to-sight)

## Focus Rings

Keep the current focus visible on any background by drawing rings, brackets and pulses that respect the shape of what they outline.

### Ring on a Busy Scene

A focus ring appears around a button in a crowded menu. Each time focus moves the ring slides over, and a dark halo keeps its gold edge readable against bright artwork.

*designed · screen · reactive*<br>
Suggested methods — lighting, masking, depth<br>
Controls — ring width, halo contrast, backdrop dim

### Corner Brackets Lock On

Four corner brackets fly in from the edges of a crate and clamp around it. When focus leaves, they fold back out along the same paths and leave the crate unchanged.

*designed · object · transition*<br>
Suggested methods — geometry, motion, masking<br>
Controls — bracket length, snap speed, corner radius

### Pulse Ring Heartbeat

Two thin rings pulse outward from a selected icon, then rest for a beat. The rest gap lets the icon's own edge show clearly between each pulse.

*designed · object · loop*<br>
Suggested methods — animation, lighting, shadows<br>
Controls — pulse period, ring count, rest gap

### Ring That Follows the Shape

A focus ring traces the outline of an irregular leaf-shaped button instead of forcing a box around it. Its inner edge keeps a steady gap, so the shape stays legible.

*designed · object · reactive*<br>
Suggested methods — geometry, sdf, lighting<br>
Controls — contour offset, stroke width, corner rounding

### Shadow Ring on Snow

On a snowy map, a focus marker casts a dark offset ring across the white ground, with a thin bright rim that hugs the marker. The shadow keeps the marker findable when the view tilts.

*designed · landscape · sustained*<br>
Suggested methods — shadows, lighting, refraction<br>
Controls — shadow offset, rim glow, ground tint

### Ring Relay Between Panels

A focus ring stretches into a thin trail and travels between two menu panels. It lands on the new control with a short overshoot that tells the eye where to look.

*designed · screen · transition*<br>
Suggested methods — motion, trails, depth<br>
Controls — relay speed, trail length, panel gap

### Breadcrumb Echo

Every focus move leaves a fading ring behind, so the path through a menu forms a row of rings. The rings dissolve from oldest to newest, letting a player trace where they have been without a label.

*imagined · screen · reactive*<br>
Suggested methods — trails, feedback, depth<br>
Controls — echo count, fade time, echo spacing

### Ring Hold Clock

Holding a button fills a clock-like sweep around its border. On release the sweep drains backward in a quick reverse arc, so the action can be cancelled at any point.

*designed · object · reactive*<br>
Suggested methods — animation, geometry, motion<br>
Controls — sweep angle, hold time, ring width

## Captions in Motion

Place speech and important sounds as readable text near their source so the eye can follow both the action and the words.

### Speaker Tag Captions

Each caption sits just above the head of the character who speaks, and a small tail points toward them. When another voice starts, the old line fades before the new tag appears beside its speaker.

*designed · screen · reactive*<br>
Suggested methods — typography, depth, geometry<br>
Controls — tag offset, line length, fade delay

### Off-Screen Arrow Captions

A sound from beyond the frame appears as a short caption on the nearest screen edge, with an arrow pointing toward its source. The arrow tilts as the source moves around the viewer.

*designed · scene · reactive*<br>
Suggested methods — typography, motion, geometry<br>
Controls — arrow size, edge inset, label offset

### Word-by-Word Reveal

A spoken line reveals one word at a time in a steady rhythm, with each word brightening as it is said. Pauses in speech become visible gaps between the words, so timing reads at a glance.

*designed · screen · sustained*<br>
Suggested methods — typography, animation, time<br>
Controls — word rate, ink fade, line break

### Caption Lanes Stack Up

When several sounds happen at once, their captions stack into separate lanes instead of overlapping. Each lane keeps its own leading symbol, so a reader can match every line to its source.

*designed · screen · reactive*<br>
Suggested methods — typography, masking, depth<br>
Controls — lane height, stack limit, lane gap

### Whisper Drift

Whispered words leave the speaker as faint letters that drift across the landscape on the breeze. Their spacing widens with distance until the last syllables thin into the sky.

*imagined · landscape · sustained*<br>
Suggested methods — typography, displacement, depth<br>
Controls — drift speed, letter spacing, fade distance

### Tone Glyph Key

A brief sound opens a small legend with one glyph for each tone type, such as a sharp chime or a low thud. The legend then shrinks to a corner and keeps its glyphs.

*designed · screen · once*<br>
Suggested methods — typography, color, geometry<br>
Controls — glyph size, tone count, key fade

### Emphasis by Loudness

A shouted word grows and thickens in its caption while a whispered word shrinks and lightens. The change in size carries the volume without any extra text.

*designed · screen · reactive*<br>
Suggested methods — typography, motion, depth<br>
Controls — boost scale, weight step, hold time

### Signing Inset

A small inset in the lower corner shows a signing figure, which mirrors the speaker's gesture in time with the caption. The inset fades out during fast action and returns when the next line starts.

*designed · screen · sustained*<br>
Suggested methods — depth, masking, motion<br>
Controls — inset size, corner choice, fade threshold

## Hearing by Sight

Draw the loudness, direction, pitch and rhythm of sound as shapes that a player can read without hearing them.

### Footstep Ripples

Each footstep sends a faint ring across the floor, sized by how heavy the step sounds. Rings from distant steps are smaller and fade faster, so the crowd's approach becomes a visible pattern.

*designed · scene · reactive*<br>
Suggested methods — displacement, fields, lighting<br>
Controls — step scale, ring fade, distance falloff

### Bearing Fan

A cone of soft light opens toward the direction of a sound and narrows as the source gets closer. Its angle alone tells the player where the source is standing.

*designed · screen · reactive*<br>
Suggested methods — lighting, volumes, depth<br>
Controls — fan angle, fan reach, pulse rate

### Pitch Ladder

A tall ladder of thin stripes sits beside an instrument, with each stripe rising as the note gets higher. A held note keeps its stripe lit, while a slide carries light smoothly up the rungs.

*designed · object · loop*<br>
Suggested methods — geometry, motion, texture<br>
Controls — rung count, rung height, scroll rate

### Bass Wall Pulse

A low bass note makes the nearest wall bulge in slow waves that show through its paint. The waves gather where the sound is loudest, so a rumble becomes a shape on the surface.

*designed · scene · loop*<br>
Suggested methods — displacement, lighting, texture<br>
Controls — pulse depth, pulse width, wall tint

### Shout Shards

A sudden shout breaks into a fan of short bright shards that leave the speaker's head and fade in a few beats. A soft sigh makes only one thin, slow arc.

*designed · body · once*<br>
Suggested methods — particles, trails, motion<br>
Controls — shard count, shard speed, fade beats

### Room Echo Map

A clap in an empty hall sends a visible wave across the floor plan. Each wall it hits leaves a faint mark where the echo returns, so the room's shape is shown by its sound.

*observed · scene · once*<br>
Suggested methods — fields, trails, geometry<br>
Controls — echo delay, wall marks, fade length

### Listening Lantern

A handheld lantern brightens its beam in whichever direction a sound comes from. The beam clings to the source while it stays still and slides smoothly when the source moves, a light a player can carry.

*imagined · body · reactive*<br>
Suggested methods — lighting, fields, audio<br>
Controls — beam width, clinging speed, glow level

### Crystal Sound Garden

Each distinct sound grows into a small crystal in the landscape, with facets matching its pitch and loudness. When the sound ends, the crystal dims and breaks into dust that drifts downhill.

*imagined · landscape · transition*<br>
Suggested methods — growth, geometry, particles<br>
Controls — facet count, bloom speed, dust drift

## Color-Safe Cues

Pair every color signal with a shape, pattern or lightness step so that colorblind players can still read state, team and danger.

### Pattern Over Hue

Two teams share a palette that is hard to tell apart for red-green viewers, so each team's paint carries a different stripe pattern. The stripes stay sharp on every surface, and the hue shifts only slightly between players.

*designed · object · sustained*<br>
Suggested methods — texture, color, masking<br>
Controls — stripe spacing, hue weight, edge sharpness

### Hazard Lightness Steps

A hazard zone grows darker in clear lightness steps as a player nears it, rather than just turning from green to red. The steps stay distinct in grayscale, so the warning reads the same on any screen.

*designed · scene · reactive*<br>
Suggested methods — color, lighting, depth<br>
Controls — step count, lightness gap, ramp distance

### Grayscale Proof Sweep

A brief sweep turns the scene to grayscale and back, showing which signals still read without hue. Any cue that vanishes in that moment gains a pattern overlay that stays on.

*designed · screen · once*<br>
Suggested methods — color, masking, post<br>
Controls — sweep length, overlay strength, hold time

### Shape-Coded Allies

Allies carry a simple outline shape above their heads, such as a circle, square or triangle, that stays the same in any palette. Enemies use a different outline set, so the difference reads by silhouette alone.

*designed · body · sustained*<br>
Suggested methods — geometry, color, masking<br>
Controls — outline set, marker size, marker height

### Dusk Hue Shift

As evening light fades, reds sink toward dark while blues stay bright, so a red banner and a blue one swap their apparent brightness. The shift is gradual, and a thin edge contrast keeps both banners distinct.

*observed · scene · transition*<br>
Suggested methods — color, lighting, depth<br>
Controls — red fall, blue hold, edge contrast

### Hatched Safe Zone

A safe area is drawn with fine diagonal lines while a dangerous one is solid and flat. The contrast between line and fill survives grayscale, desaturation and most color filters.

*designed · scene · sustained*<br>
Suggested methods — texture, masking, color<br>
Controls — line spacing, line angle, fill tone

### Hue Spread Lens

A player holds a lens that spreads the hues they confuse further apart, so a red and a green stop sharing one tone. Nothing vanishes in the shift, and every hue keeps a distinct place on the scale.

*imagined · body · transition*<br>
Suggested methods — color, compositing, post<br>
Controls — spread strength, hue gap, ramp time

### Map Stamp Legend

A map legend pairs each team color with a unique stamp such as a dot, cross or wave. The stamps keep their shapes at any zoom, so the match never depends on hue.

*designed · screen · sustained*<br>
Suggested methods — typography, color, geometry<br>
Controls — stamp size, key rows, stamp contrast

## Calmer Motion

Keep the meaning of a flash, shake, zoom or sweep while swapping the moving parts for steady, slower or still forms.

### Still Shake Marks

A hard impact that would normally shake the screen leaves four short tick marks at the edges of the frame instead. The marks fade in a moment and carry the same sense of force without any camera movement.

*designed · screen · once*<br>
Suggested methods — geometry, masking, camera<br>
Controls — tick count, fade time, tick length

### Dissolve Instead of Zoom

A fast zoom into a doorway is replaced by a soft dissolve that holds the doorway's outline in place. The new room fades in around the same shape, so the change of place is clear without any movement.

*designed · scene · transition*<br>
Suggested methods — compositing, masking, depth<br>
Controls — dissolve length, outline hold, fade curve

### Burst Becomes Ring

A burst of particles that would scatter across the screen becomes one slow ring that expands and steadies. The ring keeps the burst's brightness and its direction, but it moves at a pace that does not sweep the eye.

*designed · screen · once*<br>
Suggested methods — particles, motion, lighting<br>
Controls — ring speed, ring thickness, glow hold

### Flicker Limit Glow

A flashing lamp that would strobe quickly is held at a steady glow that brightens in slow, gentle steps. Its color and pulse rate stay within a safe limit, so the alarm still reads as urgent.

*designed · object · loop*<br>
Suggested methods — lighting, time, color<br>
Controls — pulse limit, step size, glow level

### Parallax Pinned Plane

Parallax layers that normally drift past each other at different speeds are pinned into one plane when reduced motion is on. The depth remains visible as a soft shadow under each layer, so the scene keeps its structure.

*designed · scene · sustained*<br>
Suggested methods — depth, shadows, camera<br>
Controls — shadow softness, layer count, drift limit

### Frozen Wave Snapshot

A rolling wave that normally crashes repeatedly freezes into a single still frame each cycle. A thin arc marks the crest's path so the motion is implied rather than shown.

*designed · landscape · loop*<br>
Suggested methods — geometry, motion, time<br>
Controls — frame hold, arc length, stillness level

### Beat Stepper Ghosts

A player freezes a busy scene and steps through it one beat at a time. Ghosted outlines of the previous and next beats show where things are heading, so the sequence can be studied without any motion.

*imagined · screen · reactive*<br>
Suggested methods — time, trails, feedback<br>
Controls — step size, ghost count, ghost fade

### Blur Swapped for Edges

Motion blur that smears a fast object across the screen is replaced by a crisp outline with a short, steady trail of dots. The outline keeps the speed readable in a still image.

*designed · object · reactive*<br>
Suggested methods — motion, trails, geometry<br>
Controls — trail dots, trail spacing, edge weight

## High Contrast Modes

Raise edge contrast, simplify surfaces and separate figure from ground so key objects stay readable under any light or texture.

### Outline Thickening Pass

Thin edges of props gain a dark outline and a light inner rim as the mode turns on, so each prop separates from the floor. The outlines grow in over a short moment and never shift the objects' positions.

*designed · scene · transition*<br>
Suggested methods — geometry, shadows, masking<br>
Controls — outline width, rim brightness, grow time

### Flat Floor Simplifier

Busy ground textures flatten into a few large tones, with each tone separated by a hard edge. Hills and paths keep their outline, so a player can still read where the walkable ground runs.

*designed · landscape · sustained*<br>
Suggested methods — texture, color, geometry<br>
Controls — tone count, edge hardness, walkable tint

### Dim Background Veil

When a menu or key object needs attention, the scene behind it dims to a deep shade and the object keeps its full brightness. The veil lifts as soon as attention moves away, so the world is never lost.

*designed · screen · reactive*<br>
Suggested methods — masking, lighting, depth<br>
Controls — veil depth, lift speed, focus brightness

### Edge Trace Visor

A visor paints the world's edges in a bright, thin trace, with the trace thickening wherever contrast is low. Distant or dim things get the strongest trace, so the viewer can find them without any change of hue.

*imagined · body · sustained*<br>
Suggested methods — geometry, depth, lighting<br>
Controls — trace width, low contrast boost, trace tint

### Night Shadow Outline

At night the eye loses color and keeps mainly the brightness of edges, so a figure in pale clothes against dark ground still reads as a shape. The effect gives the high-contrast mode a natural precedent.

*observed · body · sustained*<br>
Suggested methods — lighting, shadows, color<br>
Controls — edge glow, figure tone, ground dark

### Sign Flip Across Skies

A band of text blocks flips from dark-on-light to light-on-dark when it crosses a bright sky, so its letters keep the same contrast as the ground behind them. The flip happens in one motion so the lettering never fades.

*designed · screen · reactive*<br>
Suggested methods — typography, compositing, lighting<br>
Controls — flip speed, band height, sky threshold

### Silhouette Lock

Important characters are drawn as solid dark silhouettes against any bright background, with their outer edges sharpened to a crisp line. The silhouette stays filled even when the backdrop turns white or yellow.

*designed · body · sustained*<br>
Suggested methods — shadows, masking, geometry<br>
Controls — edge sharpness, fill depth, backdrop tone

### Mode Switch Wipe

Switching the mode on sends one clean wipe down the frame, and every object's contrast steps up in the order it is revealed. The wipe ends at the screen corner, where a short label confirms the setting.

*designed · screen · transition*<br>
Suggested methods — masking, lighting, post<br>
Controls — wipe speed, wipe angle, settle time

## Screen Reader Signals

Show what a narrator is reading, what is coming next and when an announcement arrives, using visible marks rather than sound.

### Reading Cursor Band

A narrow band follows the words a narrator is reading, sliding from one line to the next at speaking pace. The band stays on the current item and pauses when the narrator pauses.

*designed · screen · sustained*<br>
Suggested methods — typography, motion, masking<br>
Controls — band height, band speed, band tint

### Announcement Pulse

A new announcement arrives as a soft pulse that grows from the edge of the screen where the notice sits. The pulse runs once and then holds a faint outline until the player acknowledges it.

*designed · screen · once*<br>
Suggested methods — lighting, geometry, motion<br>
Controls — pulse width, hold outline, edge anchor

### Reading Order Thread

A thin thread links the items on a screen in the order a narrator will read them, drawn as a faint curve between each pair. The thread brightens as each item is spoken and dims behind it.

*designed · scene · reactive*<br>
Suggested methods — trails, lighting, geometry<br>
Controls — thread gap, glow trail, dim rate

### Speaking Tags

Each element a narrator is reading gets a tiny tag showing its role, such as button, link or heading. The tag sits beside the element and fades when reading moves on, so roles are visible to anyone watching.

*designed · screen · reactive*<br>
Suggested methods — typography, depth, masking<br>
Controls — tag size, tag offset, fade delay

### Narrator Status Badge

A small badge in one corner shows whether the narrator is reading, paused or silent. Its shape changes rather than its color, so the state reads in grayscale and at a glance from across a room.

*designed · screen · sustained*<br>
Suggested methods — geometry, color, masking<br>
Controls — badge size, corner choice, shape set

### Ghost Reading Hand

A spectral hand hovers over each item a narrator reads, its fingertip touching the words in sequence. When the hand reaches the end of a paragraph, it lifts and folds into a small glowing check.

*imagined · body · sustained*<br>
Suggested methods — lighting, fields, animation<br>
Controls — hand glow, finger speed, check size

### Narrator Speed Ruler

A slim ruler under the text marks how fast the narrator is speaking, with ticks that spread out for slow speech and bunch up for quick speech. Players can match the ruler to their own reading pace.

*designed · screen · sustained*<br>
Suggested methods — geometry, typography, time<br>
Controls — tick spacing, ruler length, pace match

### Scroll Hint Arrows

When a list has items out of view, a row of soft arrows at its edges shows the direction to scroll, and each arrow grows as the hidden items near. Arrows vanish once the whole list is visible.

*designed · screen · reactive*<br>
Suggested methods — geometry, motion, depth<br>
Controls — arrow count, grow rate, edge inset

## Touch to Sight

Translate vibration, force and pressure into visible forms so players who feel little or no haptic feedback can still follow them.

### Rumble Dot Field

Controller rumble is shown as a field of small dots that thicken where the motor is strongest. A short buzz becomes a quick cluster of dots, while a long hum spreads them into a slow, even haze.

*designed · screen · reactive*<br>
Suggested methods — particles, fields, texture<br>
Controls — dot density, buzz spread, haze fade

### Tap Pattern Ripples

A stream of short taps is drawn as ripples spaced exactly as the taps were spaced. A faster rhythm gives tightly packed rings, and a long gap leaves an empty stretch of still water.

*designed · object · reactive*<br>
Suggested methods — displacement, fields, lighting<br>
Controls — ripple spacing, ring fade, tap gain

### Force Strain Band

Force feedback during a heavy push is shown as a stretched band across the character's shoulders that tightens with each push. The band loosens over a beat once the push ends, so effort is visible without any text.

*designed · body · sustained*<br>
Suggested methods — distortion, lighting, ribbons<br>
Controls — band tension, band width, release time

### Heartbeat Halo

A slow heartbeat vibration becomes a soft halo that swells around the screen edge on each beat. Between beats the halo shrinks to a thin line, so a steady pulse reads as a rhythm.

*designed · screen · loop*<br>
Suggested methods — lighting, masking, time<br>
Controls — halo width, swell depth, rest thickness

### Vibration Glove Glyphs

A worn glove turns each vibration pattern into a small glyph that drifts up the player's forearm. Each glyph keeps the rhythm of its buzz, so two patterns that feel alike still look different.

*imagined · body · reactive*<br>
Suggested methods — typography, ribbons, fields<br>
Controls — glyph size, drift speed, rhythm gap

### Floor Thrum Pool

A pool set into the floor shows distant machinery as slow ripples. The ripples widen as the machine speeds up and flatten when it stops, so its rhythm can be followed by sight.

*imagined · scene · loop*<br>
Suggested methods — fields, displacement, depth<br>
Controls — ripple rate, pool reach, settle time

### Pressure Sleeve

A sleeve of woven sensors lights up where it is pressed, with each patch brightening in step with its strength. The glow fades slowly after contact, so a brief touch still leaves a readable trace.

*imagined · body · sustained*<br>
Suggested methods — lighting, fields, texture<br>
Controls — patch count, glow fade, pressure gain

### Dot Reader Plate

A plate above a page shows raised braille cells as bright points, each lighting in the order a reader's finger would touch it. Word gaps stay open, so a line's rhythm can be followed by sight.

*imagined · object · sustained*<br>
Suggested methods — particles, lighting, typography<br>
Controls — dot size, line rhythm, light order
