[All domains](../README.md) · [Source data](../domains/point-and-click.json) · [Contribution guide](../../CONTRIBUTING.md)

# Adventure and Puzzle-Box Games

Pointer-led visuals for point-and-click play, from hotspot glints and combine sparkles to lock clicks, verb wheels, walking trails and typed parser cursors.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Hotspot Glints](#hotspot-glints)
- [Combine Sparkle](#combine-sparkle)
- [Verb Wheel](#verb-wheel)
- [Hidden Reveals](#hidden-reveals)
- [Lock Clicks](#lock-clicks)
- [Puzzle Box Motion](#puzzle-box-motion)
- [Nudge Glows](#nudge-glows)
- [Walk and Type](#walk-and-type)

## Hotspot Glints

Show which parts of a painted scene respond to the pointer, so interactive objects announce themselves without breaking the picture.

### Brass Knob Glint

As the pointer drifts over a brass doorknob, a four-point star of light blooms on its curve and slides away once the cursor moves on.

*observed · object · reactive*<br>
Suggested methods — lighting, sprites<br>
Controls — glint size, glint speed, fade time

### Sunbeam Dust Marker

Where the pointer hovers, dust motes in a sunbeam brighten and drift upward, marking a loose book on the shelf without drawing any outline.

*observed · scene · reactive*<br>
Suggested methods — particles, lighting, depth<br>
Controls — dust density, light angle

### Ink Edge Outline

A faint ink line traces the silhouette of a hovered teapot, thickening as the pointer settles and dissolving back into paper when it leaves.

*designed · object · transition*<br>
Suggested methods — trails, color, motion<br>
Controls — outline weight, ink tint

### Warm Breath on Glass

A window pane fogs in a patch around the pointer, and a clear oval opens inside the mist where the latch sits, waiting to be touched.

*observed · object · sustained*<br>
Suggested methods — fluids, distortion, fields<br>
Controls — fog spread, fog clarity

### Pulse in the Panel

A carved wall panel gives a slow inward pulse of cold blue light on each beat, and the rhythm quickens while the cursor lingers over its seam.

*designed · scene · loop*<br>
Suggested methods — animation, color, depth<br>
Controls — pulse rate, pulse radius

### Frost Lattice Marker

When the pointer nears a frozen gear, hairline crystal lattices creep across its teeth and lock into a bright, delicate rim that catches the light.

*imagined · object · reactive*<br>
Suggested methods — geometry, growth, lighting<br>
Controls — lattice density, growth rate

### Breathing Vase Reflection

A hovered vase inhales its own reflection, folding the room around it inward for a heartbeat before the image exhales back into its usual place.

*imagined · object · loop*<br>
Suggested methods — distortion, time, noise<br>
Controls — breath period, warp amount

### Hourglass Halo Rings

Over a hovered hourglass, thin rings of light lift off the glass and spin in opposite directions, one ring for each grain still falling.

*imagined · object · reactive*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — ring count, spin speed

## Combine Sparkle

Show two inventory items fusing into one, with sparks, glitter and light that mark the moment a combination succeeds or fails.

### Key Meets Wire

A bent wire is dragged onto a brass key, and a shower of tiny gold sparks spits from the join before the two shapes fuse into a single tool.

*observed · object · once*<br>
Suggested methods — particles, lighting, motion<br>
Controls — spark count, arc length

### Powder Turns Teal

A glass vial tips into a dish of ground stone, and the powder shifts from grey to a glittering teal as fine motes rise and settle back into the bowl.

*inferred · object · transition*<br>
Suggested methods — fluids, color, particles<br>
Controls — mix speed, glitter density

### Stone Cross Chime

Two chipped stones touch on the table, and a pale starburst flashes from the seam, sending a ring of light outward that fades as it spreads.

*designed · object · once*<br>
Suggested methods — sprites, audio, lighting<br>
Controls — flash size, ring count

### Failed Fit Fizzle

When two parts refuse to match, a dull grey puff bursts from the contact point and both items bounce apart, leaving scorch marks that fade slowly.

*designed · object · once*<br>
Suggested methods — particles, motion, color<br>
Controls — fizzle size, recoil speed

### Map Fragment Stitch

Two torn parchment scraps draw together along a line of glowing thread, and the stitched edge flares with sparkle as a new coordinate writes itself across the joined sheet.

*imagined · object · transition*<br>
Suggested methods — ribbons, trails, typography<br>
Controls — stitch count, thread tension

### Gem Lattice Lock

Two cut gems slide together and form one lattice, each facet lighting in turn until the whole crystal throbs with an internal sparkle that then goes still.

*imagined · object · once*<br>
Suggested methods — geometry, sdf, lighting<br>
Controls — facet count, bloom radius

### Sparkle Runs Backward

A combined amulet sparks in reverse, its glitter streaming back into two separate halves as the moment of combining plays backward and the pieces part.

*imagined · object · transition*<br>
Suggested methods — time, particles, motion<br>
Controls — rewind speed, spark drift

### Palm Joins Glow

A character holds two items above an open palm, and the glimmer climbs from the fingers into the cupped gap, flaring briefly over the shape of the combined object.

*observed · body · once*<br>
Suggested methods — lighting, particles, depth<br>
Controls — hand offset, glow radius

## Verb Wheel

Show a radial action menu opening around the cursor, with its segments lighting, turning and snapping into place as the player chooses an action.

### Petals Unfold

A ring of small verb petals opens from the pointer like a flower, each petal sliding out after a tiny delay until the full wheel stands complete.

*designed · screen · transition*<br>
Suggested methods — animation, masking, depth<br>
Controls — petal count, open speed

### Segment Lights Turn

As the pointer sweeps around the wheel, the highlighted segment swells and warms while the others dim, its glow following the cursor like a lantern.

*designed · screen · reactive*<br>
Suggested methods — lighting, motion, color<br>
Controls — segment width, turn speed

### Click Notch Snap

A chosen verb settles into place with a short mechanical notch, the segment tilting into its stop while the rest of the ring slips back into shadow.

*designed · screen · once*<br>
Suggested methods — motion, audio, depth<br>
Controls — notch count, snap stiffness

### Brass Dial Carousel

A brass rotary dial sits on the desk, and each turn of the pointer across it swings a ring of engraved words past a fixed brass window.

*observed · object · reactive*<br>
Suggested methods — meshes, lighting, reflection<br>
Controls — dial radius, tilt angle

### Ghost Verb Trail

As the cursor leaves the wheel, faint copies of each verb icon trail behind it and fade out in order, showing the path the choice took.

*designed · screen · sustained*<br>
Suggested methods — trails, fields, color<br>
Controls — trail length, ghost count

### Wheel Spun by Gaze

A floating action ring turns smoothly toward whichever symbol the player's gaze rests on, slowing down the moment the choice is near.

*imagined · screen · reactive*<br>
Suggested methods — motion, noise, time<br>
Controls — spin inertia, ring drag

### Verbs as Orbiting Moons

Tiny glowing icons circle a dim, planet-shaped hub at different speeds, and each one pauses in turn as it crosses the top of the ring, ready to be picked.

*imagined · planetary · loop*<br>
Suggested methods — animation, geometry, lighting<br>
Controls — orbit period, moon spacing

### Wheel Made of Smoke

The verb ring is made of rising grey smoke that shapes itself into labels as the cursor approaches, then clears into clean ink lines once the choice is made.

*imagined · screen · transition*<br>
Suggested methods — volumes, fluids, noise<br>
Controls — smoke thickness, wisp count

## Hidden Reveals

Bring concealed objects out of cluttered scenes with reveals that feel like something being discovered, not simply appearing.

### Dust Sheet Lift

A white dust sheet on a chair rises at one corner and folds over itself, and a lamp shape appears beneath while dust falls in slow streams.

*observed · scene · once*<br>
Suggested methods — displacement, shadows, particles<br>
Controls — sheet lift, dust count

### Ink Wash Erase

A grey wash covering a drawer is wiped away in a soft diagonal sweep, leaving a clean brass handle and a pocket watch lying beneath it.

*designed · scene · transition*<br>
Suggested methods — masking, color, trails<br>
Controls — wash width, edge softness

### Leaves Peel Aside

Leaves on a garden path curl aside one by one as the pointer drags across them, revealing a half-buried key that glints against the cold soil.

*observed · scene · once*<br>
Suggested methods — displacement, depth, motion<br>
Controls — pile height, peel speed

### Hidden Ink Fade

Writing on a letter stays invisible until a warm light passes over it, and then each line darkens from a faint shadow into legible ink.

*designed · object · reactive*<br>
Suggested methods — color, masking, lighting<br>
Controls — ink visibility, reveal radius

### Mirror Behind Paint

A painted wall is stripped thin along a moving edge, exposing a silver mirror beneath that shows a different room from the one in front.

*designed · object · transition*<br>
Suggested methods — refraction, reflection, masking<br>
Controls — paint thinness, mirror tilt

### Shelf Out of Fog

A cluttered shelf is uncovered as a warm mist thins, its items taking shape one at a time from shapeless grey glows into outlines and textures.

*observed · scene · sustained*<br>
Suggested methods — fields, noise, lighting<br>
Controls — fog density, shelf depth

### Stacked Room Layers

A room shows several slightly offset versions of itself stacked like pages, and a hidden object appears only in the layer that the pointer slides across.

*imagined · scene · loop*<br>
Suggested methods — time, depth, compositing<br>
Controls — layer count, drift speed

### Shadow Keeps the Secret

A dark object is invisible in full light, but when a lamp moves, its cast shadow stretches across the floor and traces the outline of a hidden door.

*imagined · scene · reactive*<br>
Suggested methods — shadows, lighting, sdf<br>
Controls — shadow length, slot width

## Lock Clicks

Open locks, latches and bolts with clicks, tumbler motion and shifting metal that show the mechanism working one part at a time.

### Tumbler Rise

A keyhole cover opens onto a row of brass tumblers that rise one at a time as the pick turns, each landing with a small, visible click.

*observed · object · sustained*<br>
Suggested methods — meshes, animation, lighting<br>
Controls — tumbler count, rise speed

### Combination Dial Clicks

A combination dial turns in short, tactile jumps, each notch lighting for an instant as its number passes under a fixed mark.

*observed · object · sustained*<br>
Suggested methods — meshes, motion, audio<br>
Controls — dial speed, notch count

### Pins That Slide

A padlock's internal pins slide up into alignment inside a glowing cutaway, and the shackle springs free as the last pin drops into its gap.

*observed · object · once*<br>
Suggested methods — displacement, meshes, lighting<br>
Controls — pin length, slide speed

### Chain Drops Free

A heavy iron chain slips off its hook, swings twice, and its last link drops with a dull clang that shakes dust from the door.

*observed · scene · once*<br>
Suggested methods — meshes, motion, shadows<br>
Controls — chain slack, drop height

### Gears Behind the Plate

A metal plate on a door fades to reveal interlocking gears, and each gear turns in a chain reaction until the bolt slides back into the frame.

*designed · object · transition*<br>
Suggested methods — meshes, animation, color<br>
Controls — gear count, plate opacity

### Frost Lock Splits

A padlock encased in ice splits along a branching seam of light, and the frost falls away in pieces as the shackle snaps open with a cold chime.

*imagined · object · once*<br>
Suggested methods — fracture, growth, lighting<br>
Controls — crack spread, glow depth

### Lock That Counts Backward

Each correct touch on a lock flips its numbers into a backward countdown, and when the count reaches zero the whole face slides open with a soft hiss.

*imagined · object · reactive*<br>
Suggested methods — typography, time, motion<br>
Controls — count speed, digit height

### Latch Woven From Light

A door latch is spun from thin glowing threads that tighten into a knot, and as the knot loosens from its center the bolt slides free through the gap.

*imagined · object · transition*<br>
Suggested methods — ribbons, geometry, lighting<br>
Controls — thread count, weave speed

## Puzzle Box Motion

Show the sliding panels, turning rings and hidden drawers inside a small box as each mechanism moves into its open position.

### Sliding Panel Track

Wooden panels slide along grooves on a small box, each one locking into the next with a faint, crisp tick until the outer shell finally opens.

*observed · object · sustained*<br>
Suggested methods — meshes, motion, shadows<br>
Controls — panel count, track friction

### Rings Align

Three concentric brass rings turn against one another, and when their engraved marks line up, a slim beam of light passes through the box core.

*observed · object · sustained*<br>
Suggested methods — meshes, animation, lighting<br>
Controls — ring count, rotation speed

### Hidden Drawer Pop

A tiny drawer springs out from a seam in the lid, sliding aside with a spring-loaded shudder while a small card drops from inside.

*designed · object · once*<br>
Suggested methods — meshes, displacement, shadows<br>
Controls — drawer travel, spring force

### Cube Flip Cascade

Six small faces of a box flip in sequence, each turning to reveal a different symbol until the whole cube shows one unbroken pattern.

*designed · object · transition*<br>
Suggested methods — geometry, motion, animation<br>
Controls — cube count, flip delay

### Paper Lattice Unfolds

A folded paper lattice inside the box opens in stages, each crease unfolding into a flat panel that lifts away to show what it hid.

*observed · object · transition*<br>
Suggested methods — geometry, fracture, motion<br>
Controls — fold count, unfold speed

### Glass Orrery Lock

A glass sphere inside the box holds tiny orbiting rings that align only when the outer panel tilts, and the light through the glass bends into a slim gleam.

*imagined · object · loop*<br>
Suggested methods — geometry, refraction, time<br>
Controls — orbit count, lens tilt

### Box That Breathes Open

The box seams swell like slow lungs, each one parting for a moment to let thin light escape, and then the shell unfolds outward into a bright flower of parts.

*imagined · object · once*<br>
Suggested methods — growth, distortion, motion<br>
Controls — seam count, open depth

### Sand Mechanism Shifts

Fine sand fills a hollow in the box lid and rearranges itself into a moving mechanism of ridges that slide aside, letting the lid fall open through the grains.

*imagined · object · transition*<br>
Suggested methods — particles, fields, displacement<br>
Controls — grain size, wave speed

## Nudge Glows

Give players a gentle nudge with soft glows, pulses and light trails that point toward the next useful thing without spelling out the answer.

### Soft Hint Halo

A faint warm halo breathes around an unlit candle, growing and shrinking slowly until the eye is drawn to it without any words or arrows.

*designed · object · loop*<br>
Suggested methods — lighting, sprites, color<br>
Controls — halo radius, pulse rate

### Glow Trail on Floor

A soft strip of light runs across the floorboards toward a locked cabinet, its brightness peaking near the target before fading away.

*designed · scene · sustained*<br>
Suggested methods — trails, lighting, fields<br>
Controls — trail length, trail speed

### Corner Glint Sequence

When the player lingers near a bookshelf, small glints appear one by one on the spines in the order they should be read, each one lasting a beat.

*designed · scene · reactive*<br>
Suggested methods — sprites, time, lighting<br>
Controls — glint count, glint gap

### Warm Hand Pointer

A gloved hand rests with a slight warm light along its fingertip, and the glow sways gently toward the wardrobe door without ever touching it.

*observed · body · loop*<br>
Suggested methods — lighting, motion, depth<br>
Controls — hand tilt, glow width

### Map Ink Pulses

A faded map gains a few inked dots that light up in the order a route should follow, and each dot briefly echoes the one before it.

*designed · object · reactive*<br>
Suggested methods — color, fields, typography<br>
Controls — pulse count, ink tone

### Lantern Nudge

A lantern swings slowly toward an unexplored corner, its beam shifting across the walls until the light pools on the thing worth a second look.

*observed · scene · transition*<br>
Suggested methods — lighting, shadows, refraction<br>
Controls — lantern swing, shadow stretch

### Dream Sigil Hint

A hovering rune above a sleeping figure's brow brightens in slow beats, and each beat sends faint lines of light flowing out toward the nearest hidden clue.

*imagined · object · loop*<br>
Suggested methods — sdf, lighting, time<br>
Controls — sigil size, dream speed

### Gravity-Tilt Glow

When the view tilts, every glowing hint slides toward the lower edge as though light has weight, and those that fall toward an exit gather in a bright pool.

*imagined · scene · reactive*<br>
Suggested methods — fields, motion, depth<br>
Controls — tilt angle, glow pull

## Walk and Type

Show a character gliding to a clicked point and a text cursor blinking in a typed parser prompt, with feedback that makes both feel responsive.

### Footprint Trail Path

A walking figure leaves faint footprints in the dust that shrink into the distance as the character reaches the clicked point, then slowly erode.

*observed · scene · transition*<br>
Suggested methods — trails, fields, shadows<br>
Controls — trail spacing, fade time

### Dotted Route Preview

When a destination is clicked, a line of small dots fills in along the route from the character to the target, and each dot dims once the walk passes it.

*designed · screen · sustained*<br>
Suggested methods — sprites, trails, color<br>
Controls — dot spacing, dot brightness

### Ground Ring Marker

A thin ring pulses on the floor at the clicked spot, widening and fading in a short ripple while the character turns to face it.

*designed · screen · once*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — ring size, ring speed

### Lamplight Walk Cycle

A figure walks through a pool of lamplight, and their shadow stretches and shortens on the wall with each step, keeping time with the walk.

*observed · body · loop*<br>
Suggested methods — lighting, animation, shadows<br>
Controls — stride speed, shadow sway

### Parser Blink Caret

A plain text caret blinks at the end of a typed command, slowing as the player pauses and quickening again with each new keystroke.

*designed · screen · loop*<br>
Suggested methods — typography, animation, time<br>
Controls — blink rate, caret width

### Typed Word Stamp

Each recognized word stamps into the prompt with a small ink impact, the letters settling from a slight bounce into a flat, stable line.

*designed · screen · transition*<br>
Suggested methods — typography, motion, depth<br>
Controls — stamp size, ink spread

### Unknown Word Shiver

When the parser does not understand a typed word, its letters shiver sideways for a moment, and the caret jumps back to the start of that word.

*designed · screen · reactive*<br>
Suggested methods — distortion, typography, noise<br>
Controls — shiver amount, fade delay

### Caret Leaves Letters

A text caret leaves a faint line of letters behind as it moves, each letter drifting into the air and gathering into a sentence the parser has yet to read.

*imagined · screen · reactive*<br>
Suggested methods — trails, particles, time<br>
Controls — trail density, drift speed
