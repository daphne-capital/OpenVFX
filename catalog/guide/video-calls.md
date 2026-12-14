[All domains](../README.md) · [Source data](../domains/video-calls.json) · [Contribution guide](../../CONTRIBUTING.md)

# Video Calls

Show how live call tiles, speakers, frozen frames, background effects and reactions look when they reflow, lag, glitch or respond as people join and leave.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Tile Grid](#tile-grid)
- [Speaker Glow](#speaker-glow)
- [Frozen Frames](#frozen-frames)
- [Bandwidth Blocks](#bandwidth-blocks)
- [Mute Badges](#mute-badges)
- [Background Glitch](#background-glitch)
- [Share Borders](#share-borders)
- [Joins and Hands](#joins-and-hands)

## Tile Grid

Show how a grid of call tiles resizes, reorders and splits as people join, leave and pin their video.

### Tile Mosaic Reflow

When a fifth participant joins, four tiles slide inward and a new square opens in the bottom corner. Each rounded edge settles into place without overlapping its neighbors.

*designed · screen · transition*<br>
Suggested methods — meshes, motion, geometry<br>
Controls — tile count, gutter width, slide speed

### Orphan Tile Stretch

An odd tile left alone in the last row stretches sideways across an empty strip. When someone else arrives, it snaps back into a square and the gap closes.

*designed · screen · reactive*<br>
Suggested methods — geometry, motion, distortion<br>
Controls — orphan count, row width, wobble speed

### Pinned Tile Gravity

A pinned tile pulls its neighbors toward it like a small magnet. The other squares bend around its edge and spring back when the pin is released.

*imagined · screen · reactive*<br>
Suggested methods — fields, motion, depth<br>
Controls — pin strength, pull radius, settle time

### Shrinking Wall of Faces

Participants recede into a wall of tiles that shrinks as more people join. Each tile carries a thin trail of its previous position so the crowd seems to breathe.

*imagined · screen · sustained*<br>
Suggested methods — instancing, motion, depth<br>
Controls — face count, shrink rate, wall depth

### Gallery Curve

The tile grid bends into a cylinder so outer participants sit slightly behind the center ones. The curvature eases out to flat as the window is widened.

*designed · screen · sustained*<br>
Suggested methods — geometry, depth, distortion<br>
Controls — curve radius, tile spacing, tilt angle

### Empty Seat Ghost

When a participant leaves, their tile lingers as a translucent outline for a moment. The empty square drifts toward the back row and folds into the others.

*imagined · screen · transition*<br>
Suggested methods — sprites, masking, depth<br>
Controls — ghost count, fade time, seat offset

### Grid Shuffle Ripple

When the layout is reordered, tiles pass their positions along a wave that starts at the top left. Each one leaves a faint trail that fades before the new grid locks in.

*designed · screen · transition*<br>
Suggested methods — animation, trails, motion<br>
Controls — ripple speed, shuffle count, trail length

### Stutter Ladder Grid

When the connection hiccups, tiles update out of step and freeze for a few frames. Each square catches up at its own pace, leaving a staggered ladder of motion across the grid.

*observed · screen · reactive*<br>
Suggested methods — time, motion, noise<br>
Controls — stutter rate, jitter amount, lag window

## Speaker Glow

Show how the active speaker is lit, outlined and handed off as the sound moves around the call.

### Speaker Halo Pulse

The active speaker's tile is outlined by a soft halo that breathes with each word. Between sentences the halo thins into a hairline and drifts toward the next tile.

*designed · screen · loop*<br>
Suggested methods — lighting, animation, color<br>
Controls — pulse rate, halo width, glow strength

### Voice Ripple Outline

A thin outline around the speaker ripples outward in rings that match the loudness of their voice. Quiet pauses leave the outline as a single still line on the tile edge.

*observed · screen · reactive*<br>
Suggested methods — ribbons, audio, motion<br>
Controls — ripple count, loudness gain, outline width

### Speaker Handoff Trail

When the speaker changes, a bright streak runs from the old tile to the new one. The old tile's glow shrinks as the streak arrives and the new tile lights up with a short flash.

*designed · screen · transition*<br>
Suggested methods — trails, motion, lighting<br>
Controls — trail length, handoff time, glow decay

### Spotlight Cone

A soft cone of light falls from above onto whichever participant is talking, with dust motes drifting through it. The cone widens to include two people when they speak together.

*imagined · screen · sustained*<br>
Suggested methods — volumes, lighting, depth<br>
Controls — cone width, beam height, dust density

### Tile Breathing Lift

The speaking tile rises a few pixels above the grid and casts a shadow onto the tiles below. The shadow softens as the voice fades and the tile sinks back into the grid.

*designed · screen · loop*<br>
Suggested methods — motion, depth, shadows<br>
Controls — lift height, shadow spread, breath period

### Crowd Hum Map

Each tile emits a faint colored field that grows with its participant's voice. Overlapping fields blend into a shared hue where people talk at once, then fade to gray in silence.

*imagined · screen · reactive*<br>
Suggested methods — fields, color, data<br>
Controls — hum radius, hue spread, decay time

### Ear Tilt Highlight

A speaker leaning toward the microphone bends the edge of their frame and throws a thin highlight along one side. The bend straightens as they lean back and the highlight dims.

*imagined · body · reactive*<br>
Suggested methods — distortion, lighting, shadows<br>
Controls — tilt angle, edge bend, glow width

### Muted Speaker Dim

When a loud speaker mutes, their bright outline drains to gray in a steady sweep from one corner. The last edge to fade keeps a faint warm hue for one extra second.

*observed · screen · transition*<br>
Suggested methods — color, lighting, masking<br>
Controls — dim level, fade time, edge hold

## Frozen Frames

Show what a call frame looks like when the video stops, holds, decays or thaws without warning.

### Stopped Face Still

When the video freezes, a participant's face holds on the last frame while a small clock icon appears in the corner. The background keeps moving for a moment before it also stops.

*observed · screen · sustained*<br>
Suggested methods — texture, masking, time<br>
Controls — hold time, edge crop, fade delay

### Thawing Frame

A frozen image thaws from its top edge, with rows of pixels sliding back into motion. A band of smeared color crosses the tile until the live picture is complete.

*designed · screen · transition*<br>
Suggested methods — distortion, texture, time<br>
Controls — thaw speed, smear width, tear count

### Paused Smile Print

A frozen face leaves a faint ink print on the tile after the call moves on. The print slowly fades, then reappears whenever the same participant's connection drops again.

*imagined · screen · sustained*<br>
Suggested methods — decals, texture, lighting<br>
Controls — print depth, ink spread, fade rate

### Frozen Hallway

A frozen frame opens into a corridor of earlier frames, each one a step further back. The corridor pulses forward every few seconds as the stalled stream catches up.

*imagined · scene · loop*<br>
Suggested methods — depth, motion, reflection<br>
Controls — corridor depth, stall period, mirror count

### Stuck Frame Echo

A frozen frame leaves faint echoes of itself spaced a fraction of a second apart. Each echo fades as the next live frame arrives, until only the newest image remains.

*designed · screen · reactive*<br>
Suggested methods — feedback, trails, time<br>
Controls — echo count, echo delay, echo decay

### Freeze Crack

Hairline cracks spread across a frozen tile like ice on a window. Where two cracks meet, the picture behind them jumps forward by a second.

*designed · screen · transition*<br>
Suggested methods — fracture, texture, time<br>
Controls — crack count, spread speed, glint width

### Last Frame Salvage

When the stream drops, the last good frame stays in place and dims. A small badge in one corner counts up the seconds the frame has been held.

*observed · screen · once*<br>
Suggested methods — masking, compositing, time<br>
Controls — salvage count, dim level, frame age

### Frozen Time Mirror

A frozen tile reflects a room where time keeps moving. Participants in the reflection gesture and walk while their frozen counterpart on the glass stays fixed.

*imagined · scene · sustained*<br>
Suggested methods — reflection, time, depth<br>
Controls — mirror depth, hold time, drift speed

## Bandwidth Blocks

Show how low bandwidth breaks the picture into blocks, washes out color and rebuilds detail when the network recovers.

### Pixel Block Rise

As bandwidth falls, a face breaks into large blocks that sharpen again as the stream recovers. Blocks near the edges of the face resolve first and the center takes longest.

*observed · screen · transition*<br>
Suggested methods — displacement, texture, motion<br>
Controls — block size, rise speed, detail gain

### Quality Ladder Steps

A picture steps down through a stack of coarser grids, one rung at a time. Each pixel grid lasts a short beat before the next step arrives, then climbs back up in reverse.

*designed · screen · transition*<br>
Suggested methods — texture, time, geometry<br>
Controls — rung count, step time, edge ratio

### Macroblock Bloom

Blocky patches bloom across a dark background whenever the encoder struggles. Each patch takes on a faint tint that drifts away as the picture clears.

*observed · screen · sustained*<br>
Suggested methods — texture, noise, fields<br>
Controls — bloom size, tint shift, bloom decay

### Dropped Pixel Snow

Lost pixels fall from the top of a frame like soft snow, leaving pale holes behind. Each hole melts back into the picture a moment after its flake lands.

*imagined · screen · reactive*<br>
Suggested methods — particles, sprites, noise<br>
Controls — flake density, fall speed, melt time

### Starved Color Wash

When the stream is starved, color drains out of a face and leaves a flat gray wash. Hair and clothing lose their color last, holding a faint hue along the edges.

*designed · screen · sustained*<br>
Suggested methods — color, masking, depth<br>
Controls — wash width, desat level, edge hold

### Sample Grid Morph

A sparse dot grid lays itself over the face and shifts its density in slow pulses. Each pulse draws the face in fewer, larger dots, then gathers them back into fine detail.

*imagined · screen · loop*<br>
Suggested methods — geometry, animation, time<br>
Controls — grid density, morph period, cell spread

### Frame Skip Stripe

Every few frames a horizontal stripe is skipped, so a hand jumps forward in short stutters. A thin tear along the stripe boundary shows where the old and new images meet.

*observed · screen · sustained*<br>
Suggested methods — motion, time, ribbons<br>
Controls — skip rate, stripe height, tear angle

### Upscale Shimmer

When a blurred tile is upscaled, its edges shimmer with a thin bright halo. The shimmer flickers faster as the tile is enlarged and settles once a sharp image arrives.

*designed · screen · reactive*<br>
Suggested methods — lighting, noise, texture<br>
Controls — shimmer rate, edge sharp, glow width

## Mute Badges

Show how microphone and camera status icons stamp in, flicker, dim and reveal changes on a call tile.

### Mute Stamp Press

A microphone icon stamps into the tile corner with a small red flash. Its outline then cracks open and drops away, leaving the corner dark.

*designed · screen · once*<br>
Suggested methods — animation, decals, lighting<br>
Controls — stamp size, press depth, ink fade

### Muted Voice Waves

Thin waves rise from a speaker's tile while they talk. When they mute, the waves flatten into a straight line and shrink into the icon.

*designed · screen · reactive*<br>
Suggested methods — ribbons, fields, motion<br>
Controls — wave count, flatten time, wave amplitude

### Camera Off Silhouette

When a camera turns off, the face dissolves into a gray silhouette with a soft edge. The silhouette keeps one bright highlight along the shoulder until the camera returns.

*designed · screen · transition*<br>
Suggested methods — masking, depth, lighting<br>
Controls — silhouette size, fade time, edge soft

### Glyph Storm

Each time someone mutes, a small cloud of microphone glyphs bursts out of the tile and scatters toward the edges. The glyphs fall back into the corner and glow red for a moment.

*imagined · screen · reactive*<br>
Suggested methods — particles, motion, color<br>
Controls — glyph count, scatter speed, fade delay

### Badge Flicker Loop

A mute badge flickers briefly whenever the connection reports unstable audio. The badge stays lit between flickers, then settles into a steady dark dot.

*observed · screen · loop*<br>
Suggested methods — animation, noise, lighting<br>
Controls — flicker rate, badge size, hold time

### Shutter Blink

A camera icon closes like an iris in two quick blinks before the tile goes dark. The iris reopens slowly when the camera is turned back on.

*designed · screen · once*<br>
Suggested methods — masking, motion, time<br>
Controls — blink speed, lid count, open delay

### Unmuted Bloom

When a muted person speaks again, small sparks bloom from the microphone icon and drift outward. Each spark leaves a short trail before the icon turns from red to green.

*imagined · screen · transition*<br>
Suggested methods — particles, lighting, trails<br>
Controls — bloom radius, spark count, settle time

### Mute Ghost Hand

A faint translucent hand hovers over a muted participant's tile, reaching toward the microphone icon. The ghost lowers a finger onto the icon and holds there while the call continues.

*imagined · body · sustained*<br>
Suggested methods — sprites, depth, compositing<br>
Controls — ghost offset, hover time, press depth

## Background Glitch

Show blur, virtual backgrounds and segmentation edges tearing, shimmering and snapping back into place.

### Blur Halo Bleed

A background blur halo bleeds into the hair and shoulders of a participant. Strands of hair flicker between sharp and blurred as the head moves.

*observed · screen · sustained*<br>
Suggested methods — distortion, lighting, masking<br>
Controls — blur radius, edge bleed, hair detail

### Segmentation Tear

A virtual background tears along the outline of a shoulder when the person turns quickly. The torn strip shows the real room behind for a moment before it repairs.

*observed · screen · reactive*<br>
Suggested methods — masking, displacement, texture<br>
Controls — tear length, tear speed, repair time

### Backdrop Slide

A virtual beach backdrop slides sideways behind a still participant and sometimes lags a frame behind their head. The lag grows when they nod and snaps back when they stop.

*designed · screen · loop*<br>
Suggested methods — motion, depth, compositing<br>
Controls — slide speed, parallax depth, loop length

### Pixel Ghost Edge

Along the edge of a virtual background, faint copies of the participant's silhouette flicker at one pixel offset. The copies fade whenever the person holds still.

*designed · screen · reactive*<br>
Suggested methods — noise, displacement, time<br>
Controls — edge noise, ghost count, clear time

### Frozen Backdrop Mosaic

A virtual background breaks into a mosaic of tiles, each one shifted in hue. The tiles reassemble into the backdrop from the edges inward as the call stabilizes.

*imagined · screen · transition*<br>
Suggested methods — texture, geometry, color<br>
Controls — mosaic size, cell shift, hue drift

### Room Swap Flicker

Between virtual backdrops and the real room, the wall flickers in and out with each blink of the camera. Each flicker lasts only a few frames before the chosen backdrop returns.

*observed · screen · reactive*<br>
Suggested methods — compositing, lighting, time<br>
Controls — flicker rate, swap depth, overlap width

### Blur Fog Drift

A soft fog of blur drifts across the background and clears in a circle around the participant. The fog is thickest behind the shoulders and thins toward the top edge.

*designed · screen · sustained*<br>
Suggested methods — volumes, fields, noise<br>
Controls — fog density, drift speed, clear radius

### Mirror Backdrop Seam

A virtual backdrop mirrors itself across a glitching seam behind the participant. Each mirror copy flickers in and out while the participant stands still, then folds back into one picture.

*imagined · scene · loop*<br>
Suggested methods — reflection, displacement, depth<br>
Controls — mirror count, glitch rate, return time

## Share Borders

Show the frame and border around a shared screen tile inside a call and how it changes when sharing starts, stops or lags.

### Share Border Pulse

A colored border runs around the shared tile and pulses every few seconds. The line brightens at the corners to show that the share is live.

*designed · screen · loop*<br>
Suggested methods — lighting, animation, color<br>
Controls — pulse width, border hue, pulse rate

### Share Frame Drop

When sharing starts, a thin frame drops over the shared tile and casts a soft shadow. The frame settles a moment later and locks onto the tile edges.

*designed · screen · transition*<br>
Suggested methods — geometry, motion, shadows<br>
Controls — frame size, drop speed, shadow depth

### Border Chase Ribbon

A ribbon of light runs around the border of the shared tile, carrying a tail that fades behind it. The ribbon loops while the share is active and stops when the share ends.

*imagined · screen · loop*<br>
Suggested methods — ribbons, motion, lighting<br>
Controls — ribbon width, chase speed, tail length

### Share Stop Unravel

When sharing stops, the border unravels into thin strips that fall away from the corners. The tile beneath darkens and the strips dissolve before they reach the bottom edge.

*designed · screen · once*<br>
Suggested methods — fracture, motion, masking<br>
Controls — unravel speed, strip count, fade time

### Lagging Border Smear

When the shared frame stutters, its border smears and trails behind the picture. The smear keeps pace with the lag and collapses once the picture catches up.

*observed · screen · reactive*<br>
Suggested methods — motion, trails, time<br>
Controls — smear length, lag frames, border width

### Two Borders Merge

Two shared tiles are linked by a glowing edge that pulls their borders together. Where the edges touch they blend colors, then separate when one of the shares stops.

*imagined · screen · transition*<br>
Suggested methods — fields, geometry, color<br>
Controls — merge distance, blend width, hue shift

### Border Notch Reveal

A notch cut into the border reveals a sliver of the participant's face at the corner. The notch widens slowly and stays open while the screen remains shared.

*designed · screen · sustained*<br>
Suggested methods — masking, depth, lighting<br>
Controls — notch width, reveal depth, edge glow

### Glass Frame Mirror

A shared tile sits in a glass frame that reflects the grid beside it. The reflections drift across the glass as the grid reflows, turning the border into a soft mirror.

*imagined · screen · sustained*<br>
Suggested methods — reflection, depth, color<br>
Controls — frame depth, mirror tint, drift speed

## Joins and Hands

Show join chimes, arrival blooms and hand-raise reactions as they spread through a call.

### Chime Ripple Entry

When someone joins, a soft chime sends a ring of light across the tile grid. Each tile lights in turn, then the ring fades to nothing at the edge of the window.

*designed · screen · once*<br>
Suggested methods — ribbons, audio, lighting<br>
Controls — ripple count, chime width, ring speed

### Arrival Bloom

A new tile opens with a small burst of light from its center. The burst throws out sparks that fall back and settle along the tile edges.

*observed · screen · once*<br>
Suggested methods — particles, lighting, motion<br>
Controls — bloom count, spark speed, fade time

### Hand Raise Lift

A raised hand icon lifts off a participant's tile and floats toward the top corner. Its shadow stretches across the tile as it climbs and fades when it arrives.

*designed · screen · transition*<br>
Suggested methods — motion, animation, shadows<br>
Controls — lift height, hand size, raise speed

### Reaction Confetti

When someone sends a clap reaction, small paper squares burst upward from their tile. They fall in a loose arc and fade before they reach the bottom edge.

*observed · screen · once*<br>
Suggested methods — particles, color, motion<br>
Controls — confetti count, burst angle, fall speed

### Queue of Hands

Raised hands line up along the right edge in a queue, each one swaying gently. The front hand dips toward the speaker and the rest move up one place.

*imagined · screen · sustained*<br>
Suggested methods — instancing, motion, depth<br>
Controls — hand count, queue spacing, sway amount

### Welcome Wave Trail

A participant's waving hand leaves a fading trail of light that hangs in the tile for a moment. The trail curls into a small ring and then drops out of sight.

*designed · body · once*<br>
Suggested methods — trails, animation, lighting<br>
Controls — wave speed, trail length, loop count

### Lowered Hand Ripple

When a hand is lowered, the icon sinks through the tile and sends a faint ripple outward. The ripple bends the tile edges for a moment before the grid is flat again.

*designed · screen · transition*<br>
Suggested methods — distortion, ribbons, time<br>
Controls — ripple width, drop speed, settle time

### Chime Sound Glyph

Each join chime turns into a pale musical glyph that rises from the bottom of the call window. Higher notes lift the glyph further, and a crowd of glyphs thickens into a loose staff.

*imagined · screen · reactive*<br>
Suggested methods — typography, color, motion<br>
Controls — glyph size, pitch shift, fade time
