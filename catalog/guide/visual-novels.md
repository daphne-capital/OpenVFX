[All domains](../README.md) · [Source data](../domains/visual-novels.json) · [Contribution guide](../../CONTRIBUTING.md)

# Visual Novels and Dating Sims

Story-driven games where text, portraits, backdrops and choices unfold in stages, with warm emotes and a meter that tracks how a relationship is going.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Text Box Reveal](#text-box-reveal)
- [Sprite Expressions](#sprite-expressions)
- [Affection Hearts](#affection-hearts)
- [Choice Branches](#choice-branches)
- [CG Unlock](#cg-unlock)
- [Background Crossfades](#background-crossfades)
- [Route Endings](#route-endings)
- [Blush and Sweat Emotes](#blush-and-sweat-emotes)

## Text Box Reveal

Show how lines of dialogue appear inside a framed box, settle, pause and hand over to the next line without a button press.

### Ink Under the Box

Each letter of a new line sinks into the frame from a drop of ink that spreads into a crisp character. The frame grows outward from its center until the full sentence rests inside.

*designed · screen · once*<br>
Suggested methods — typography, masking, particles<br>
Controls — glyph rate, box width, ink spread

### Auto Pace Lantern

A small lantern in the corner of the box fills slowly while the last sentence stays readable. When it reaches full brightness, the text slides upward and a new line starts from the bottom.

*designed · screen · sustained*<br>
Suggested methods — time, motion, lighting<br>
Controls — pause length, glow pulse, reveal speed

### Skip Ripple

A tap on the frame sends a ring of light across the whole line, finishing every letter at once. The ripple fades out at the box edge and leaves the sentence sharp, bright and fully readable.

*designed · screen · reactive*<br>
Suggested methods — distortion, particles, lighting<br>
Controls — tap radius, ripple speed, settle delay

### Ellipsis Drift

Three dots beneath the speaker name rise in turn and fall back as the next line waits. Each pass leaves a faint trail that fades before the dots slide back into their resting row.

*designed · screen · loop*<br>
Suggested methods — typography, animation, motion<br>
Controls — dot count, drift height, pause length

### Fast Forward Smear

Holding the advance key stretches every line into a rapid blur of light. Lines already read dissolve into streaks, and the frame flashes once when the next unread text arrives.

*designed · screen · transition*<br>
Suggested methods — motion, trails, time<br>
Controls — speed factor, smear length, seen fade

### Letters Set Sail

Each word of a quiet line lifts off the frame as a paper boat made of letters. The little fleet drifts across a moonlit room and docks in a row along the windowsill.

*imagined · scene · once*<br>
Suggested methods — ribbons, particles, fluids<br>
Controls — sail count, drift speed, landing delay

### Name Plate Slide

A name plate slides in from the edge of the frame in the character's color and locks onto their shoulder. When the speaker changes, the old plate folds away before the new one slides to the other shoulder.

*designed · body · transition*<br>
Suggested methods — motion, masking, color<br>
Controls — slide distance, tab width, color shift

### Frame Breath

The empty text box slowly swells and shrinks like a sleeping chest, its edge catching a faint light at the top of each breath. A click from the player makes the frame go still for a beat.

*designed · screen · loop*<br>
Suggested methods — depth, motion, lighting<br>
Controls — breath period, glow width, frame rise

## Sprite Expressions

Follow how a character figure changes mood, from a shifted eyebrow to a full pose swap, while the scene around it stays in place.

### Eyebrow Turn

A character's brow lifts from a flat line into a sharp arch, and the eyelids widen in the same beat. The whole face holds still while only the eyes and mouth finish the change.

*designed · body · transition*<br>
Suggested methods — animation, meshes, distortion<br>
Controls — brow angle, lid droop, swap time

### Swap in Blink

A standing figure blinks in a single frame, and a second portrait of the same character takes its place on the same spot. The new sprite is slightly brighter at first and settles to its normal tone.

*designed · body · once*<br>
Suggested methods — masking, compositing, depth<br>
Controls — layer gap, swap delay, blink length

### Lip Rhythm

While a line plays, the mouth opens and closes in uneven beats that follow the rhythm of the words. Between sentences the lips rest in a soft closed curve and the head tilts slightly.

*inferred · body · loop*<br>
Suggested methods — animation, meshes, time<br>
Controls — mouth open, talk rate, lip sync

### Hair Catches Up

When a character turns toward the viewer, the hair stays behind for a moment and then swings to catch up. Strands fan out in a soft arc and settle back against the shoulders.

*designed · body · reactive*<br>
Suggested methods — ribbons, animation, motion<br>
Controls — hair lag, sway arc, settle time

### Feeling Cloud Halo

A faint cloud hangs over a character's head and changes shape with each feeling. When the mood turns gloomy, rain falls on the figure alone while the sunlit floor stays dry.

*imagined · scene · sustained*<br>
Suggested methods — fields, particles, lighting<br>
Controls — cloud count, rain delay, halo radius

### Afterimage Smile

The previous frown lingers as a pale echo behind a character's face when a smile arrives. The echo slowly drifts apart, one feature at a time, until only the new smile remains.

*imagined · body · transition*<br>
Suggested methods — trails, distortion, time<br>
Controls — echo fade, drift spread, feature count

### Shadow Mood

A sudden shadow falls across a figure's eyes when a rival line lands, dimming the face below the brow. Light returns to the cheeks in soft steps as the character turns away.

*designed · body · reactive*<br>
Suggested methods — shadows, lighting, depth<br>
Controls — shadow angle, jaw shade, fill light

### Paper Doll Layers

A figure is built from separate layers that peel apart and snap back as the outfit or face changes. Each layer slides into place in turn, so the whole sprite is rebuilt in front of the viewer.

*designed · body · transition*<br>
Suggested methods — compositing, depth, masking<br>
Controls — layer count, peel gap, stack delay

## Affection Hearts

Turn a relationship meter into visible hearts that fill, crack, scatter and gather again as the bond between two people shifts.

### Heart Meter Fill

Hearts rise one at a time along a row as a kind line is chosen, each one filling from the bottom with warm light. The row stops at the total the player has earned and holds steady.

*designed · screen · sustained*<br>
Suggested methods — growth, masking, color<br>
Controls — fill rate, heart count, glow width

### Crack in the Heart

A heart on the meter cracks along a jagged line when a harsh reply lands. Its two halves drift apart and fall in slow motion, leaving a faint outline where the heart used to be.

*designed · screen · once*<br>
Suggested methods — fracture, masking, particles<br>
Controls — crack count, shard spread, fall speed

### Hearts Drawn Home

Scattered hearts drift across the room, pulled toward the two people sitting closest together. As they gather, each heart lands on a shoulder and forms a small ring that glows softly.

*imagined · scene · transition*<br>
Suggested methods — particles, trails, fields<br>
Controls — gather radius, pull speed, settle delay

### Meter Grows as Vines

A bond shows up as a climbing vine that sprouts heart-shaped blossoms along a garden trellis. Each new bloom opens in the moonlight and sends a faint pulse down the stem toward the roots.

*imagined · landscape · sustained*<br>
Suggested methods — growth, instancing, lighting<br>
Controls — vine speed, bloom count, stem curl

### Heart Rain Bursts

A kind compliment sends a short burst of small hearts from the meter upward past the frame edge. They sparkle for a moment and fade out above the top of the screen.

*designed · screen · reactive*<br>
Suggested methods — particles, lighting, depth<br>
Controls — burst count, rise height, fade time

### Pulse of the Meter

The meter's largest heart beats slowly in a steady rhythm while the bond is strong. When the relationship cools, the beat slows, the color drains toward gray and the pulses grow faint.

*designed · screen · loop*<br>
Suggested methods — animation, lighting, color<br>
Controls — pulse rate, glow width, dim depth

### Glass Heart Refracts

A glass heart on a windowsill catches the sun and throws colored light across the room. Each added point adds a new facet that refracts a warmer color onto the wall.

*designed · object · sustained*<br>
Suggested methods — refraction, lighting, color<br>
Controls — facet count, glow depth, tint shift

### Hearts Migrate South

A flock of paper hearts crosses a wide evening sky each time the bond grows stronger. They fly in a loose V, flapping in unison, and bank toward the horizon as the sun sinks.

*imagined · landscape · loop*<br>
Suggested methods — instancing, trails, lighting<br>
Controls — flock size, wing period, turn radius

## Choice Branches

Show options appear, glow, separate and split a story path, with the chosen route brightening while the others fade into the background.

### Option Fan

Three choices unfurl from the bottom of the box like playing cards laid on a table. Each card slides into place with a little overlap, then the stack settles into an even row.

*designed · screen · transition*<br>
Suggested methods — motion, depth, lighting<br>
Controls — fan angle, option gap, fade delay

### Highlight Path

When the player hovers an option, a thin line of light runs from the current scene to that choice. The line thickens and brightens as the cursor lingers, then flows toward the answer.

*designed · screen · reactive*<br>
Suggested methods — lighting, trails, color<br>
Controls — path width, glow speed, pick delay

### Stream Fork Split

A river splits around a stone island at a bend, and the water on each side picks its own bright channel. Both streams sparkle in the same sunlight but run downhill to different valleys.

*observed · landscape · sustained*<br>
Suggested methods — fluids, reflection, displacement<br>
Controls — split depth, branch count, bank width

### Unchosen Fade

When the player commits to one line, the other choices lose their color one at a time. Each shrinks behind the chosen card and sinks under a veil of gray until only the answer remains.

*designed · screen · transition*<br>
Suggested methods — color, masking, depth<br>
Controls — fade order, shrink depth, veil density

### Question Tree of Light

A branching tree of light grows from a single question, and each choice sends a new limb reaching into the dark. The limb the player picks bears bright fruit while the rest go dim.

*imagined · scene · reactive*<br>
Suggested methods — lighting, geometry, trails<br>
Controls — branch depth, bloom count, path glow

### Crossroads Shadows

Each road at a crossroads casts its own long shadow across the field, and the path the traveler steps onto turns bright. As the sun sinks, the far shadows stretch out and vanish in the dusk.

*imagined · landscape · reactive*<br>
Suggested methods — shadows, lighting, depth<br>
Controls — road count, shadow length, sun angle

### Choice Ring Lock

A ring of icons spins around the cursor until the chosen option clicks into a fixed notch. Sparks spray from the lock and the rest of the ring drops away like loose gears.

*designed · screen · once*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — ring radius, lock speed, spark count

### Stepping Stones

A stone drops into a still pond beside three flat rocks, and its ripples fan out in rings. The rock the first ring touches lights up gold while the others slide quietly below the surface.

*observed · landscape · once*<br>
Suggested methods — displacement, fluids, lighting<br>
Controls — ripple count, stone spacing, gold delay

## CG Unlock

Reveal a full illustration in stages, from a blurred thumbnail to a finished scene, and show how a gallery entry comes to life.

### Blur to Sharp Scene

A blurred thumbnail of a new illustration sharpens line by line from the top edge. Each band of detail lands with a faint flash of light until the finished picture fills the frame.

*designed · screen · transition*<br>
Suggested methods — masking, distortion, depth<br>
Controls — blur radius, reveal speed, focus band

### Gallery Glint

A framed print on a gallery wall catches a diagonal glint that slides across its surface. The glint stops at the corner and the glass swings open like a window to reveal the new picture.

*designed · object · once*<br>
Suggested methods — lighting, reflection, motion<br>
Controls — glint speed, frame gap, sweep angle

### Brushwork Assembles

Invisible brush strokes appear one after another across a blank canvas, each one leaving a bright wet edge. After a few seconds the strokes merge and the picture stands complete on a warm linen background.

*designed · screen · once*<br>
Suggested methods — particles, displacement, texture<br>
Controls — stroke count, stroke speed, canvas tilt

### Layered Scene Reveal

The finished picture is revealed as a stack of layers, with the foreground sliding away to show the background beneath. Each layer shifts slightly when the player drags, turning the flat illustration into a small room.

*designed · scene · sustained*<br>
Suggested methods — compositing, depth, masking<br>
Controls — layer count, parallax shift, reveal band

### Frosted Glass Unlock

A locked picture hides behind a sheet of frosted glass. When it is unlocked the glass cracks into snowflakes that drift away and reveal the image.

*imagined · screen · transition*<br>
Suggested methods — fracture, particles, masking<br>
Controls — crack count, flake drift, glass fade

### Echo Pose Statues

A character steps out of an unlocked picture and repeats its pose in faint echoes behind. Each echo freezes in place, leaving a row of pale statues that fade away one by one.

*imagined · body · once*<br>
Suggested methods — trails, time, motion<br>
Controls — echo count, replay speed, fade length

### Folded Print Unfolds

A paper print folded in quarters opens along one crease at a time. When the last fold lies flat, a warm lamp glow slides across the painted surface.

*observed · object · once*<br>
Suggested methods — meshes, lighting, motion<br>
Controls — fold count, unfold speed, crease glow

### Reveal Counter Tick

A counter in the corner rolls from zero to the number of pictures found, each digit flipping like a tile. Every new flip leaves a tiny spark that drifts up and fades beside the frame.

*designed · screen · reactive*<br>
Suggested methods — typography, particles, motion<br>
Controls — tick count, digit roll, ink glow

## Background Crossfades

Blend one backdrop into the next through light, weather and time, so a scene change reads as a passage rather than a cut.

### Room Light Turns

A sunlit classroom dissolves into the same room at dusk, with desks and chairs holding still through the change. The window light shifts from gold to blue while the old wall lingers faintly beneath the new one.

*designed · scene · transition*<br>
Suggested methods — lighting, color, compositing<br>
Controls — crossfade time, light warmth, ghost opacity

### Cloud Pass Mask

A cloud drifts across a hillside and the sunlit meadow becomes a shaded field. Its soft edge travels across the grass and the color of the grass shifts from bright to muted.

*observed · landscape · sustained*<br>
Suggested methods — shadows, lighting, masking<br>
Controls — cloud speed, edge softness, shade width

### Street Turns White

Rain on a city street gives way to falling snow, and the wet pavement turns powdery white one block at a time. The change moves down the street like a slow wipe.

*observed · scene · transition*<br>
Suggested methods — particles, fields, color<br>
Controls — flake density, wash speed, street width

### Puddle Between Scenes

A rain puddle at the foot of a scene reflects the next backdrop before it appears. As ripples spread outward, the reflection rises out of the water and becomes the full new view.

*designed · scene · transition*<br>
Suggested methods — reflection, displacement, fluids<br>
Controls — ripple spread, rise speed, reflection depth

### Seasons in Sequence

A garden backdrop cycles through all four seasons in one loop, each one crossfading into the next. Blossoms open and wither behind the same fence, and the light keeps time with the change.

*imagined · landscape · loop*<br>
Suggested methods — time, color, growth<br>
Controls — season length, bloom rate, frost depth

### Layered Backdrop Slide

Each band of a backdrop is a separate sheet of sky slid into position. As the scene changes, the bands travel at different speeds, sliding one landscape into another like shuffled cards.

*imagined · scene · transition*<br>
Suggested methods — depth, displacement, compositing<br>
Controls — band count, slide speed, fold angle

### Evening Lamp Spill

A distant window in a town street lights up as a lamp turns on, spreading a warm pool across the wet cobbles. The pool sinks into the dark in a soft fade when the lamp is switched off.

*observed · scene · reactive*<br>
Suggested methods — lighting, volumes, fields<br>
Controls — lamp reach, spill warmth, fade speed

### Soft Focus Wash

A scene blurs into a pale wash of color as the backdrop changes. The blur lifts from the center outward, revealing the next place as crisp shapes condense from the haze.

*designed · screen · transition*<br>
Suggested methods — distortion, color, depth<br>
Controls — blur radius, wash tint, focus speed

## Route Endings

Build the closing moments of a story branch, from a bright finale to a quiet epilogue, each with its own color and light.

### Lanterns Released

At the close of a bright route, lanterns rise one by one from a festival square and drift toward the moon. Each lantern carries the glow of a memory, and they dim as they climb out of view.

*designed · scene · sustained*<br>
Suggested methods — instancing, lighting, motion<br>
Controls — lantern count, rise speed, glow life

### Dawn Over the Town

Dawn creeps over a quiet town as the final scene ends, lighting one window at a time. Each lit window signals a character who stayed, and the rest of the town stays dark.

*observed · landscape · transition*<br>
Suggested methods — lighting, depth, color<br>
Controls — window count, dawn speed, shadow length

### Bad End Ink

A bad ending drains the color from the picture, and cracks spread across the glass from a single corner. The image goes gray and slowly sinks behind a dark curtain of ink.

*designed · screen · transition*<br>
Suggested methods — distortion, color, masking<br>
Controls — crack spread, gray level, ink depth

### Years in One Window

The same window view repeats over several years, its trees growing taller frame by frame. Two small figures in the room gain a little gray each time the seasons pass by.

*imagined · scene · sustained*<br>
Suggested methods — time, texture, color<br>
Controls — frame rate, tree growth, gray gain

### Shattered Final Frame

The closing picture shatters into bright shards when a route ends badly, each shard holding a fragment of the last scene. The shards settle into the dark and light one by one until only a dim outline is left.

*designed · screen · once*<br>
Suggested methods — fracture, particles, lighting<br>
Controls — shard count, settle speed, outline glow

### Route Title Card

The route's title appears in large letters across the last image, each letter catching light as it lands. A thin line draws underneath, and the letters dim into the backdrop.

*designed · screen · once*<br>
Suggested methods — typography, lighting, motion<br>
Controls — letter gap, underline speed, fade delay

### Two Shadows Parting

Two figures standing side by side cast a single shadow that splits in two as they walk away. Each new shadow takes its own path across the ground until they leave the frame.

*imagined · body · once*<br>
Suggested methods — shadows, motion, depth<br>
Controls — shadow gap, walk speed, parting angle

### Star Map Coda

After the final credit, a night sky fills with stars that each represent a route ending seen. Each star pulses in a slow loop and new constellations link up whenever the player finishes another route.

*imagined · cosmic · loop*<br>
Suggested methods — instancing, lighting, depth<br>
Controls — star count, drift speed, link reach

## Blush and Sweat Emotes

Give embarrassment, surprise and nervous moments a brief, readable mark on the face and the air around a character.

### Blush Bloom

A soft pink wash spreads across a character's cheeks when a compliment lands, starting at the nose and rolling outward. It settles into a faint warm glow that stays for the rest of the scene.

*inferred · body · once*<br>
Suggested methods — color, lighting, fields<br>
Controls — flush strength, warm spread, fade time

### Sweat Drop Fall

A single bead of sweat forms at a character's temple, wobbles and drops in a small arc before splashing into a tiny dot. The dot shrinks and vanishes beside the cheek.

*designed · body · once*<br>
Suggested methods — animation, particles, motion<br>
Controls — drop arc, splash size, bead wobble

### Startle Lines

A bright cluster of short lines radiates from a character's head when they are startled. The lines spring outward, hold for a beat and retreat back into the figure's hair.

*designed · body · once*<br>
Suggested methods — particles, lighting, motion<br>
Controls — burst count, ray length, settle time

### Kettle Head Steam

When a character gets flustered, thin steam rises from the top of their head like a kettle. The steam curls up past the frame, bends in the breeze and fades into the sky above.

*imagined · body · sustained*<br>
Suggested methods — volumes, particles, fluids<br>
Controls — steam height, curl rate, fade distance

### Spiral Eyes Wobble

A dizzy character's eyes flatten into spinning spirals that wobble in place for a beat. The spirals slow down, tilt and settle into a calm pair of eyes again.

*designed · body · once*<br>
Suggested methods — animation, geometry, motion<br>
Controls — spiral count, wobble rate, settle speed

### Neck Sheen Glimmer

A thin sheen of sweat catches the light along a character's neck as the room warms up. The sheen spreads in a slow glimmer and fades as a fan turns in the corner of the room.

*observed · body · sustained*<br>
Suggested methods — lighting, texture, color<br>
Controls — sheen width, glimmer rate, fan speed

### Question Mark Pop

A bright question mark jumps above a character's head as a sudden thought arrives. It bounces once, sends out a small ring of sparks and fades into the air above them.

*designed · body · once*<br>
Suggested methods — particles, typography, motion<br>
Controls — mark size, pop height, spark count

### Rosy Ear Tips

Ear tips warm to a rosy glow when a teasing line is chosen, and a faint wisp of light trails from each. When the flustered moment passes, the glow cools to pale pink and the wisps melt away.

*imagined · body · reactive*<br>
Suggested methods — color, lighting, trails<br>
Controls — glow strength, wisp count, cool time
