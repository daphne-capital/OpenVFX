[All domains](../README.md) · [Source data](../domains/curses.json) · [Contribution guide](../../CONTRIBUTING.md)

# Curses, Hexes and Debuffs

Afflictions and hexes made visible as ticking damage, slowed motion, spreading marks, lost senses, shaken minds and the lifting of a curse.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Poison Ticks](#poison-ticks)
- [Slow and Stun Marks](#slow-and-stun-marks)
- [Spreading Curse Marks](#spreading-curse-marks)
- [Silence and Blindness](#silence-and-blindness)
- [Fear and Confusion](#fear-and-confusion)
- [Lifting the Curse](#lifting-the-curse)
- [Imagined Afflictions](#imagined-afflictions)
- [Hexed Places and Charms](#hexed-places-and-charms)

## Poison Ticks

Show damage over time as slow, countable pulses that rise from a wound and fade as the toxin wears off.

### Green Ink Ticks

A green mark pulses on the skin once each second and lifts a faint curl of vapor. Each pulse leaves a smaller ring until the glow dims and the ticking stops.

*designed · body · loop*<br>
Suggested methods — particles, decals, lighting<br>
Controls — tick rate, pulse size, fade time

### Dye Bloom in Water

A drop of green dye spreads through a glass of clear water in a slow cloud. The cloud thins at its edge while the tint keeps deepening at the core.

*observed · object · sustained*<br>
Suggested methods — fluids, volumes, color<br>
Controls — diffusion rate, tint depth, cloud radius

### Toxin Wick in Paper

A droplet soaks into a paper towel and creeps outward in a widening stain. Each time the wet edge pauses, a darker ring marks the place where it stopped.

*observed · object · sustained*<br>
Suggested methods — fluids, texture, color<br>
Controls — wick speed, stain width, edge darkening

### Armor Drip Steps

Each step of a poisoned fighter sends a small green drop off the armor plate. Standing still pauses the drips, and a single larger splash marks the moment the fighter stops.

*designed · body · reactive*<br>
Suggested methods — sprites, animation, depth<br>
Controls — drip count, hit threshold, splash size

### Violet Motes Leak

A poisoned figure leaks motes of violet light that drift upward and wink out. Each mote carries a fraction of the lost health, and the trails shorten as the victim recovers.

*imagined · body · loop*<br>
Suggested methods — lighting, particles, trails<br>
Controls — mote count, trail length, leak rate

### Last Tick Flare

A final poison number flashes in the corner of the screen and bursts into green embers. The embers drift toward the health bar and fade just as the poison expires.

*designed · screen · once*<br>
Suggested methods — lighting, typography, particles<br>
Controls — flare radius, number size, settle time

### Lichen Breath Specks

A lungful of pale spores escapes at each beat of the chest. Each puff hangs in the air as a small glowing cloud that drifts down and dims over the next second.

*imagined · body · loop*<br>
Suggested methods — particles, volumes, motion<br>
Controls — spore count, puff interval, settle speed

### Bead Chain Counter

A dark chain of beads hangs from a vial and loses one bead every second. Each bead that drops leaves a faint green ring on the table before the chain runs out.

*designed · object · loop*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — bead count, tick speed, drain delay

## Slow and Stun Marks

Mark slowed or stunned targets with clear signals that show how much motion is lost and how long the effect will last.

### Syrup Drag Trails

Honey pulled across a spoon leaves a thick stretched ribbon that thins and sags toward the lip. Each drip slows as it falls until the last thread snaps and the ribbon drops to the plate.

*observed · object · sustained*<br>
Suggested methods — trails, fluids, motion<br>
Controls — drag length, sag depth, drip spacing

### Stutter Freeze Frames

A stunned figure steps in a choppy stagger and freezes for a beat between each hitch. A faint afterimage lingers at every frozen pose until the stun timer runs out.

*designed · body · reactive*<br>
Suggested methods — animation, time, motion<br>
Controls — stutter rate, freeze length, blur amount

### Star Ring Halo

Small glowing stars circle a stunned character once each second above its head. The ring slows in step with the timer and breaks apart when the stun ends.

*designed · body · loop*<br>
Suggested methods — sprites, lighting, motion<br>
Controls — ring count, spin speed, orbit height

### Molasses Floor Ripple

A thick brown spill crawls across a tile floor, sending slow ripples ahead of each step. The ripples flatten as the surface cools and the spill stops at the grout line.

*observed · scene · sustained*<br>
Suggested methods — distortion, displacement, fluids<br>
Controls — ripple spacing, stickiness, wave speed

### Time Lag Afterimage

A slowed fighter leaves a ghostly lag of pale light that trails each arm by a fraction of a second. The lag grows longer as the slow deepens and folds back toward the body when it fades.

*imagined · body · loop*<br>
Suggested methods — time, lighting, trails<br>
Controls — glint rate, lag length, pulse depth

### Slow Zone Rings

A pale blue wash spreads over the battlefield to mark a slowed zone. Concentric rings ripple inward from the edge and settle into the boundary of the affected tiles.

*designed · screen · sustained*<br>
Suggested methods — fields, geometry, color<br>
Controls — ring spacing, tint strength, edge softness

### Hard Stop Cracks

A heavy object strikes a crate and halts with a sharp crack. Thin fracture lines race out from the impact point and freeze before the dust cloud reaches them.

*observed · object · once*<br>
Suggested methods — fracture, shadows, lighting<br>
Controls — line count, stop angle, dust spread

### Glass Pendulum Drag

A glass pendulum swings through a viscous liquid and its arc shrinks with each pass. The refracted light on the tank floor slides toward the center and rests there.

*inferred · object · transition*<br>
Suggested methods — motion, refraction, depth<br>
Controls — arc tightness, drag force, settle height

## Spreading Curse Marks

Show a curse mark that creeps outward over skin, paper or stone, branching from a seed and stopping wherever it is broken.

### Ink Root Creep

A dark thread of ink appears on the back of a hand and branches outward. Each branch crawls toward the wrist until the whole pattern covers the skin and fades into a faint lacework.

*designed · body · transition*<br>
Suggested methods — ribbons, growth, decals<br>
Controls — root speed, branch count, fade depth

### Lichen Mark on Stone

A dark mottled patch creeps across a stone wall and branches into tiny rounded lobes. Each lobe darkens at its rim before the patch slows where a mortar line divides the stone.

*observed · object · sustained*<br>
Suggested methods — growth, decals, color<br>
Controls — spread rate, patch count, rim width

### Sigil Branch Map

A cursed word on a parchment screen sends glowing veins through every letter it touches. Clicking a node bends the veins away from the cursor and the nearby text stops glowing.

*designed · screen · reactive*<br>
Suggested methods — trails, growth, typography<br>
Controls — node count, spread speed, break radius

### Vine Curse Veins

A hillside turns violet as pale veins crawl over the grass and bloom into small dark flowers. Each bloom glows only while it is still spreading and fades when a lantern reaches it.

*imagined · landscape · sustained*<br>
Suggested methods — growth, ribbons, lighting<br>
Controls — vine width, creep speed, bloom count

### Mirror Echo Mark

A tiny mark on a mirror pulses and reproduces itself in each reflected surface. The echoes multiply once per beat until a clean wipe removes the copies and leaves only the original.

*designed · object · loop*<br>
Suggested methods — reflection, decals, depth<br>
Controls — mark size, pulse rate, echo count

### Spiral Seal Lid

A spiral curse on the lid of a box winds inward toward its center. At the middle the lines thin out and the spiral lifts away from the wood as a pale disc.

*inferred · object · transition*<br>
Suggested methods — geometry, depth, color<br>
Controls — spiral turns, seal radius, fade rate

### Ash Sigil Creep

A sigil drawn in fine ash spreads outward as a draft disturbs its edges. Each disturbed grain pushes a new line ahead of the first until the pattern meets the far wall.

*observed · object · sustained*<br>
Suggested methods — particles, displacement, decals<br>
Controls — sigil width, ash drift, spread rate

### Leaping Mark Hall

A violet mark leaps from frame to frame down a long hall, lighting each one in turn. Each frame stays bright until the next jump lands, then dims as the leap moves on down the wall.

*imagined · scene · loop*<br>
Suggested methods — sprites, lighting, depth<br>
Controls — mark count, hop rate, dim delay

## Silence and Blindness

Show silence as a withdrawn sound field and blindness as a view that loses light, color and detail in a readable order.

### Ring Drain Lake

A bell's rings spread across a lake and die one by one as they cross a silent circle. Where they cease, the water turns glass-smooth and reflects a clear sky.

*imagined · landscape · transition*<br>
Suggested methods — audio, displacement, fields<br>
Controls — dampen radius, wave speed, clear delay

### Muted Speech Bubble

A speech bubble over a character loses its letters one at a time, each struck out by a thin line. Empty bubbles stay visible and dim slowly until the silence ends.

*designed · screen · reactive*<br>
Suggested methods — typography, masking, lighting<br>
Controls — bubble count, strike speed, fade time

### Dim Iris Close

A round vignette closes over the view and the outer edges turn to plain black. The last bright spot shrinks to a single point before it goes dark.

*designed · screen · transition*<br>
Suggested methods — masking, lighting, depth<br>
Controls — iris radius, edge softness, close time

### Blind Spot Drift

A dark gray patch drifts across the lower field of view like a faint smudge. Its edges soften and fade as the patch moves away from the center of the frame.

*observed · body · sustained*<br>
Suggested methods — masking, fields, noise<br>
Controls — blot size, drift speed, edge softness

### Lamps Dimming Street

A street of lamps dims one at a time from the far end, leaving only a warm halo around each. The last halo shrinks and the colors fade to a cool gray.

*observed · scene · transition*<br>
Suggested methods — lighting, shadows, color<br>
Controls — lamp count, fall speed, hue shift

### Held Breath Halo

A singer's breath is caught as a ring of still air that holds every note inside it. The ring slowly releases the sounds as faint lines of light that wander through the shadows.

*imagined · body · loop*<br>
Suggested methods — fields, time, trails<br>
Controls — ripple count, hold length, wave decay

### Blackout Sweep Cut

A hard black bar sweeps across the frame as the picture blinks out. The bar holds for a beat before the scene returns in a sharp slice.

*designed · screen · once*<br>
Suggested methods — compositing, masking, time<br>
Controls — cut length, flash hold, blackout width

### Glasses Losing Focus

A pair of glasses set on a table loses focus as its lenses are lifted away. The sharp grain of the wood softens into a blur that spreads in from the frame edge.

*inferred · object · transition*<br>
Suggested methods — distortion, refraction, depth<br>
Controls — blur radius, lens tilt, focus speed

## Fear and Confusion

Visualize panic and muddled thinking as shaking frames, scattered attention and reversed direction that settle once the afflicted mind steadies.

### Frightened Shiver

A frightened figure trembles in a quick rattle that shifts the outline a little on every frame. The jitter widens as a cold shadow falls across the floor and eases when the fear fades.

*designed · body · sustained*<br>
Suggested methods — displacement, noise, motion<br>
Controls — shake amplitude, jitter rate, settle time

### Scatter from Shadow

A cloud of dark motes bursts away from a figure's shadow whenever the figure moves. The motes split in opposite directions and regroup into a loose cloud once the figure stands still.

*imagined · scene · reactive*<br>
Suggested methods — particles, motion, shadows<br>
Controls — flock size, scatter angle, regroup time

### Backward Step Trails

A confused walker's footprints extend in the wrong direction and fade out behind. Each reversed step lays down a ghostly print that flashes once and leaves the floor clean.

*designed · body · reactive*<br>
Suggested methods — trails, motion, time<br>
Controls — step count, reverse delay, trail fade

### Swirling Edge Vignette

The edges of the screen curl slowly inward as if the view is being pulled into a whirl. The swirl loosens once the player holds a steady key and the lines straighten again.

*designed · screen · loop*<br>
Suggested methods — distortion, masking, noise<br>
Controls — vignette width, swirl speed, wobble depth

### Gaze Lag Wobble

A camera sweeps across a room while the view of a face lags a beat behind. Each time the gaze flicks away the wobble runs longer before the picture settles on the nearest object.

*observed · body · loop*<br>
Suggested methods — displacement, motion, depth<br>
Controls — lag length, wobble rate, focus drop

### Hazed Pond Reflection

A still pond reflects a tree, but a restless breeze breaks the image into wandering fragments. The fragments gather back into one clear reflection when the air finally calms.

*observed · landscape · sustained*<br>
Suggested methods — reflection, noise, distortion<br>
Controls — ripple density, blur spread, drift speed

### Tilted Room Spin

The walls of a room lean and slowly rotate as the floor tilts beneath the viewer. Each turn slants the room a little more until a clear beat of light resets the horizon.

*imagined · scene · loop*<br>
Suggested methods — geometry, camera, depth<br>
Controls — tilt angle, spin rate, wall slant

### Scrambled Typed Letters

Typed letters on a console jump to random places and tangle with their neighbors. Each correct key pulls one letter back into its line until the sentence reforms from the left.

*designed · screen · reactive*<br>
Suggested methods — typography, displacement, noise<br>
Controls — letter scatter, recall rate, jumble depth

## Lifting the Curse

Show curses being dispelled, cleansed or broken, with clear onsets, release motions and the afterglow that remains behind.

### Knot Undone in Thread

A tangled cord slips apart as its loops pull free one by one. Each loop straightens as it leaves the knot until the cord hangs loose across the table.

*observed · object · once*<br>
Suggested methods — ribbons, geometry, motion<br>
Controls — knot count, loop speed, slack length

### Ink Wiped from Parchment

A dark mark on a parchment screen is cleared by a soft sweep from left to right. The erased ink leaves a faint warm trace that dims over the next second.

*designed · screen · once*<br>
Suggested methods — masking, decals, typography<br>
Controls — wipe width, fade edge, ink density

### Water Washes the Sigil

A stream of clean water runs over a chalk sigil on a stone slab. The lines dissolve first at their thinnest points until the slab returns to a plain gray.

*observed · object · sustained*<br>
Suggested methods — fluids, decals, displacement<br>
Controls — stream width, wash speed, rinse depth

### Lantern Unbinding

A lantern wrapped in violet bands unwinds slowly until only its warm glow remains. Each band lets go of a single point of light that drifts upward and disperses.

*imagined · object · transition*<br>
Suggested methods — ribbons, lighting, compositing<br>
Controls — ribbon count, unwind speed, lantern glow

### Smoke Cleansing Pass

A broad gust pushes a dark haze out of a room through the open doorway. The haze thins into faint threads as it leaves and the room's colors slowly return.

*observed · scene · sustained*<br>
Suggested methods — volumes, fluids, color<br>
Controls — cleanse width, sweep speed, haze fade

### Sunrise Dispels Haze

A red haze over a field lifts as the first beam of light rises above the hill. Shadows shorten and the color drains from the haze until only pale grass remains.

*designed · landscape · transition*<br>
Suggested methods — lighting, color, depth<br>
Controls — sun height, burn radius, shadow length

### Broken Seal Afterglow

A ring of dark sigils in the void shatters outward into motes of gold light. The motes drift for a while, each leaving a faint trail that fades before the void goes still.

*imagined · cosmic · once*<br>
Suggested methods — particles, lighting, trails<br>
Controls — seal radius, glow life, ember count

### Charm Lifted off the Wall

A glowing charm peels off the plaster and floats a short distance above it. Its shadow separates from the wall and fades as the charm drops back into dull stone.

*designed · object · once*<br>
Suggested methods — displacement, shadows, lighting<br>
Controls — lift height, drop shadow, shine width

## Imagined Afflictions

Invent afflictions that bend the senses in strange ways, from gravity that lags behind the body to colors that tune out of step.

### Color Out of Tune

Each heartbeat of a cursed figure makes its color slide a step out of tune. The hues return to their true shade whenever the beat falls back into rhythm.

*imagined · body · loop*<br>
Suggested methods — color, audio, lighting<br>
Controls — hue drift, tune rate, fade width

### Weightless Mantle

A cloak lifts off a cursed figure and floats in layers above the shoulders. Each layer hangs a moment longer before sinking back to the body as the curse eases.

*imagined · body · sustained*<br>
Suggested methods — ribbons, motion, geometry<br>
Controls — cloak length, float height, fall delay

### Lagging Shadow

The shadow of a cursed object refuses to follow its body and lags behind across the floor. When the lag reaches its limit the shadow snaps forward and rejoins the object.

*imagined · scene · transition*<br>
Suggested methods — shadows, time, motion<br>
Controls — lag time, shadow stretch, fade speed

### Inverted Eye Patch

A cursed patch in the eye flips the colors of a small circle as the viewer looks around. The patch shifts across the field every few seconds and each flip lasts only as long as the gaze rests.

*imagined · body · loop*<br>
Suggested methods — color, refraction, masking<br>
Controls — inversion width, flip rate, patch count

### Night That Burns Dark

A cursed night sky pulses with dark light that dims the stars around a city. Each pulse darkens a wider ring of the horizon before the stars flicker back in order.

*imagined · planetary · loop*<br>
Suggested methods — lighting, color, noise<br>
Controls — glare width, pulse rate, blackout depth

### Ghost Limbs in Glass

A cursed figure's reflection in a window carries extra arms that trail behind each motion. The extra limbs fade after a few steps and the reflection settles back into one copy.

*imagined · body · sustained*<br>
Suggested methods — reflection, trails, depth<br>
Controls — limb count, lag distance, fade rate

### Stuttering Sleeve Echo

A sleeve on a cursed arm replays its last gesture a beat late, leaving stacked copies. Each copy grows a little more transparent until the arm holds still for a full second.

*imagined · object · reactive*<br>
Suggested methods — time, motion, trails<br>
Controls — stutter count, loop length, settle delay

### Dreamed Floor Tilt

A meadow ripples into a slope that the grass refuses to follow. The horizon slides level over several seconds as the grass turns to stand upright.

*imagined · landscape · transition*<br>
Suggested methods — displacement, fields, depth<br>
Controls — tilt angle, grass sway, horizon speed

## Hexed Places and Charms

Show curses fastened to objects, doorways and ground, where a charm pulses, leaks or hangs over the place it was set.

### Doll Pin Pulse

A small cloth doll with pins glows faintly at each pin head once per second. Every pulse lights a short thread of light between the doll and the wall behind it.

*designed · object · loop*<br>
Suggested methods — lighting, geometry, decals<br>
Controls — pulse rate, pin count, glow width

### Crossroads Salt Ring

A rope of salt laid across a dusty road glows faintly where each grain sits. Wind drifts the grains, but the ring holds its shape until a cart rolls through.

*observed · landscape · sustained*<br>
Suggested methods — lighting, fields, decals<br>
Controls — ring radius, ember count, fade depth

### Threshold Sigil Breath

A doorframe carved with sigils gives off a pale glow each time someone walks through. The glow spreads across the threshold and dims back to the carved lines once the step passes.

*inferred · scene · reactive*<br>
Suggested methods — lighting, noise, depth<br>
Controls — breath speed, sigil glow, door width

### Haunted Clock Tail

A cursed clock's hands tick backward while each second leaves a glowing tail. The tails fade in sequence and the hands resume forward once the hex is broken.

*imagined · object · loop*<br>
Suggested methods — time, motion, lighting<br>
Controls — hand count, tick rate, glow trail

### Hexed Puddle Mirror

A puddle on a cursed road reflects a face slightly out of step with the sky. The reflected face blinks a moment after each drop lands and then settles back in place.

*imagined · landscape · loop*<br>
Suggested methods — reflection, distortion, depth<br>
Controls — ripple speed, image delay, pool size

### Cursed Well Rings

Dropping a coin into a dry well sends pale rings climbing its walls toward the rim. Each ring tightens as it rises and vanishes when it reaches the open sky.

*imagined · landscape · reactive*<br>
Suggested methods — ribbons, lighting, fields<br>
Controls — ring count, rise speed, fade depth

### Hex Pin on Map

A hex pin on a map screen pulls its surrounding roads into a red web. Zooming out shrinks the web to a single point until the pin is cleared.

*designed · screen · transition*<br>
Suggested methods — typography, geometry, color<br>
Controls — pin count, zoom speed, ring width

### Charm Pulled to Owner

A locket on a table slides toward its owner whenever they come close. Its glowing trail shortens as it moves and snaps back to the table once the owner steps away.

*designed · object · reactive*<br>
Suggested methods — motion, trails, lighting<br>
Controls — pull strength, trail length, snap delay
