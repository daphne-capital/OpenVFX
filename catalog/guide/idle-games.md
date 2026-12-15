[All domains](../README.md) · [Source data](../domains/idle-games.json) · [Contribution guide](../../CONTRIBUTING.md)

# Idle and Incremental Games

Numbers pop, climb into huge units, pause while the game sleeps and reset for lasting bonuses that make the next climb faster.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Click Pops](#click-pops)
- [Counter Ticks](#counter-ticks)
- [Unit Ladders](#unit-ladders)
- [Offline Reveals](#offline-reveals)
- [Prestige Rebirths](#prestige-rebirths)
- [Auto Collectors](#auto-collectors)
- [Upgrade Cascades](#upgrade-cascades)
- [Imagined Loops](#imagined-loops)

## Click Pops

Each tap throws a small burst whose size, color and drift follow how fast the number is growing.

### Coin Splash

A tapped coin lands in a shallow puddle and throws a crown of bright droplets. Each droplet catches the light before falling back into the same ring.

*observed · object · once*<br>
Suggested methods — particles, displacement, lighting<br>
Controls — splash count, burst speed, coin spin

### Ink Tap Bloom

A tap on the button drops a spot of ink that blooms outward in slow rings. Its color shifts toward gold as the counter speeds up, then the stain fades from its edge inward.

*designed · screen · reactive*<br>
Suggested methods — particles, fluids, color<br>
Controls — bloom radius, ink hue, fade time

### Spark Cluster

Each click releases a tight cluster of sprites that fans upward and then arcs back down. Larger bursts push their sparks farther before gravity pulls them into the counter.

*designed · screen · reactive*<br>
Suggested methods — particles, sprites, motion<br>
Controls — cluster size, spark reach, fall gravity

### Tapped Pebble Rings

A pebble dropped into a still pond sends a single ring outward. Each extra tap adds another ring that races past the last until the water is a dense lattice of crossing circles.

*observed · object · once*<br>
Suggested methods — distortion, fields, depth<br>
Controls — ring count, wave speed, pebble depth

### Button Shiver

A pressed button flattens for an instant and sends a shiver through the nearby counters. The shiver spreads outward in a fading wave that touches each number in turn.

*designed · screen · reactive*<br>
Suggested methods — displacement, animation, distortion<br>
Controls — press depth, wave speed, fade length

### Taps Turn to Moths

Each tap releases a small glowing moth from the fingertip. As the stack of moths grows, they fly in a tight column and settle on the counter as a single warm lantern.

*imagined · body · reactive*<br>
Suggested methods — sprites, particles, lighting<br>
Controls — moth count, column width, glow warmth

### Tap Echoes Inward

Every tap sends an echo of the screen deeper into itself, with a smaller copy of the counter nested inside. A held press pulls the nested copies forward until they cover the whole display.

*imagined · screen · reactive*<br>
Suggested methods — feedback, distortion, depth<br>
Controls — echo count, inward pull, depth step

### Anvil Tap

A tap lands like a hammer on hot iron and a bright dent flashes at the point of impact. Sparks scatter in a fan whose width depends on the strength of the blow.

*observed · object · once*<br>
Suggested methods — particles, displacement, lighting<br>
Controls — strike force, spark fan, dent depth

## Counter Ticks

Numbers climb through rolling digits, swelling tallies and sliding readouts that show growth at a readable pace.

### Mechanical Drum Roll

A mechanical counter has one drum per digit, and each drum rolls on its own axle. A lower drum nudges the next one slightly as it finishes, so the carry looks like a shrug.

*observed · object · loop*<br>
Suggested methods — meshes, motion, shadows<br>
Controls — drum count, roll speed, carry lag

### Digit Flip Wall

Each figure on the wall flips downward like a split-flap board, with the next value dropping in behind it. Digits that change fastest flip in a rapid ripple, while slower ones pause between cards.

*designed · screen · sustained*<br>
Suggested methods — typography, motion, masking<br>
Controls — flip delay, card height, flip speed

### Tally Inflation

A large total inflates slightly each time its value grows past a threshold, then settles back to its normal size. The numeral warms from white toward amber as the count grows faster.

*designed · screen · sustained*<br>
Suggested methods — growth, typography, color<br>
Controls — swell scale, pulse rate, tint shift

### Coins in a Jar

Coins drop one by one into a glass jar and settle on the growing stack. The light through the glass dims as the pile rises, until the jar is full and the top coin rocks briefly.

*observed · object · loop*<br>
Suggested methods — particles, shadows, refraction<br>
Controls — drop rate, pile height, jar tint

### Decimal Slide

A running total slides leftward as each new digit joins it, pushing the decimal point off the edge of the readout. The leading digits shrink in size to keep the whole figure on screen.

*designed · screen · sustained*<br>
Suggested methods — typography, motion, masking<br>
Controls — slide rate, shrink step, readout width

### Five-Bar Wall

Tally marks fill a wall in groups of five, with each fifth stroke crossing the four before it. A fresh group begins beside the last one, and the wall grows sideways until new rows start beneath it.

*observed · scene · sustained*<br>
Suggested methods — instancing, texture, depth<br>
Controls — group size, stroke angle, row spacing

### Numeral Forest

The counter grows into a row of seedlings, each digit a sapling. As the number climbs, the saplings thicken and branch until the whole horizon is a forest of numerals.

*imagined · landscape · sustained*<br>
Suggested methods — growth, instancing, lighting<br>
Controls — sapling spacing, branch count, canopy height

### Digits Migrate

Each new digit lifts off the readout as a small glowing bird and joins a flock above it. The flock wheels across the sky until the count settles, then the birds fold back into the numerals.

*imagined · scene · reactive*<br>
Suggested methods — sprites, motion, trails<br>
Controls — flock size, wheel radius, fold delay

## Unit Ladders

Numbers pass through letter suffixes and scientific steps, so each rollover into a larger unit is a visible event.

### Paper Stack Milestone

Sheets of paper pile up on a desk until the stack reaches a thousand. At that moment the sheets are bound into a brick, which slides aside to start a second stack beside it.

*observed · object · once*<br>
Suggested methods — meshes, animation, shadows<br>
Controls — bundle size, slide distance, stack height

### Letter Suffix Roll

At one thousand, the lowercase k slides in after the last digit and the number reflows to a shorter form. The new suffix glows briefly in the accent color before settling into place.

*designed · screen · once*<br>
Suggested methods — typography, motion, color<br>
Controls — suffix glow, reflow speed, settle time

### Exponent Climb

When the count passes a billion, the digits collapse into a mantissa with a small raised exponent. The exponent ticks upward by one as the mantissa rescales, each step shrinking the leftmost digits.

*designed · screen · transition*<br>
Suggested methods — typography, animation, masking<br>
Controls — exponent step, collapse speed, raise height

### Unit Tower Climb

Each new unit appears as a taller tower built from the old ones. When the count crosses a new scale, the lower towers sink into the ground and a larger one rises beside them, bearing glowing letters.

*imagined · landscape · transition*<br>
Suggested methods — geometry, displacement, lighting<br>
Controls — tower count, sink depth, rise height

### Ladder of Moons

Each unit becomes a moon around a central planet. When the count crosses a new threshold, a further moon spirals outward and the old moons drift inward into the planet's glow.

*imagined · cosmic · loop*<br>
Suggested methods — motion, lighting, trails<br>
Controls — moon count, spiral width, drift speed

### Teller Bundles

A teller bands loose bills into packs of one hundred, then stacks the packs into blocks of ten. Each completed block slides into a pile that grows until the drawer is full and a fresh tray opens.

*observed · scene · sustained*<br>
Suggested methods — meshes, shadows, geometry<br>
Controls — pack size, block size, tray depth

### Lap Counter Rollover

A mechanical lap counter reaches its last digit and the top wheel clicks over to a new unit. A small bell rings, a lamp flashes, and the counter restarts from zero with an extra column.

*observed · object · once*<br>
Suggested methods — meshes, lighting, animation<br>
Controls — wheel count, click force, lamp flash

### Overflow Tanks

A row of glass tanks fills in turn, each one labelled for a bigger unit than the last. When a tank overflows, its water spills over the rim and pours into the next, which swells to a new size.

*observed · scene · reactive*<br>
Suggested methods — fluids, volumes, displacement<br>
Controls — tank count, spill speed, swell scale

## Offline Reveals

Progress made while the game was closed is revealed in a short sequence that counts up earnings and shows what accrued.

### Dew on the Window

Overnight dew gathers on the outside of a window, forming beads that merge and run down the glass. At sunrise the beads glint one by one and the running streams are counted as the view clears.

*observed · scene · once*<br>
Suggested methods — refraction, fluids, lighting<br>
Controls — bead count, run length, clear speed

### Jar Refill Reveal

A sealed jar sits on a shelf, its level rising slowly as the earnings count climbs. The glass is lit from behind so that each new layer of liquid shows as a bright line on the surface.

*designed · object · once*<br>
Suggested methods — fluids, refraction, lighting<br>
Controls — fill speed, glass tint, layer gap

### Tide Pool Return

While the game slept, the tide went out and left a sandbar of shells. When the player returns, the tide floods back over the flats and lifts each shell, counting them as the water reaches it.

*observed · landscape · transition*<br>
Suggested methods — fluids, displacement, particles<br>
Controls — shell count, tide height, lift delay

### Sealed Envelope Reveal

A sealed envelope shows a tally of stored earnings through its paper. The flap lifts, the sheet unfolds and the figure rises up the page to fill the screen.

*designed · screen · once*<br>
Suggested methods — meshes, masking, typography<br>
Controls — flap angle, unfold speed, figure rise

### Dream Bottles

While the player slept, glass bottles drifted up from a sea and filled with light, one bottle per hour of progress. Upon return the bottles rise past the viewer and burst gently, releasing numbers as bright drifting sparks.

*imagined · landscape · once*<br>
Suggested methods — fluids, particles, refraction<br>
Controls — bottle count, rise speed, burst size

### Snow on the Sill

Snow falls outside while the player is gone, piling on the sill in a heap that grows in layers. On return, each layer is brushed away in turn and the sum of the layers appears as a number.

*observed · landscape · transition*<br>
Suggested methods — particles, displacement, lighting<br>
Controls — heap height, layer count, brush speed

### Greenhouse Harvest

A greenhouse tomato plant hangs heavy with fruit ripened during the player's absence. Each ripe fruit drops into a basket with a small bounce and counts as it lands.

*observed · object · once*<br>
Suggested methods — animation, shadows, meshes<br>
Controls — fruit count, bounce height, basket depth

### Night Sky Refund

While the player was away, a slow tide of stars rose through the night, each one carrying a coin-sized spark of progress. Upon return the stars fall toward the camera and swirl into a single bright number.

*imagined · cosmic · once*<br>
Suggested methods — particles, trails, lighting<br>
Controls — star count, fall speed, swirl radius

## Prestige Rebirths

Resetting for a permanent bonus is shown as a clean slate, a stored reward and a ring of higher starting power.

### Reset Sweep

A wiper sweeps the board from top to bottom, removing every tile and counter. Beneath it a single gold seal remains, holding the tally of everything that was swept away.

*designed · screen · transition*<br>
Suggested methods — masking, motion, lighting<br>
Controls — wipe angle, seal glow, sweep speed

### Snow Globe Reset

A glass globe is shaken hard, and the figures inside swirl into a white storm. When the flakes settle, the scene is bare except for one small figure, slightly taller than before.

*observed · object · once*<br>
Suggested methods — particles, refraction, motion<br>
Controls — shake force, flake count, figure height

### Ashes Hatch a Larger Bird

A tower of tiles burns down to a heap of warm ash. From the ash a larger egg hatches, and the new bird is taller than the tower it came from.

*imagined · object · once*<br>
Suggested methods — fracture, particles, growth<br>
Controls — ash spread, hatch delay, bird height

### Cicada Molt

A cicada sheds its brown shell on a tree, leaving a hollow husk that clings to the bark. The fresh insect, pale and wet, climbs out and unfolds wings that dry to a clean sheen.

*observed · object · once*<br>
Suggested methods — meshes, displacement, lighting<br>
Controls — wing span, dry time, husk cling

### Stacked Rebirth Rings

Each rebirth adds a ring around a central core. The rings orbit at different speeds, and the core glows brighter with every layer that joins the stack.

*designed · object · loop*<br>
Suggested methods — motion, lighting, depth<br>
Controls — ring count, orbit speed, core glow

### Multiplier Ascent

After a reset the starting multiplier begins a little higher than before. A thin line of tick marks fills from the left, each one stepping the base value up by a visible notch.

*designed · screen · reactive*<br>
Suggested methods — typography, motion, geometry<br>
Controls — notch count, step height, fill speed

### River Turns Back

At rebirth the river turns and runs back up toward its source, carrying the old riverbed's sediment with it. The water pauses at the spring and then flows down again, carving a deeper channel.

*imagined · landscape · transition*<br>
Suggested methods — fluids, displacement, time<br>
Controls — reverse speed, pause length, channel depth

### Board Folds Inward

At rebirth the board folds in on itself along a crease, and a smaller copy of the board opens inside the fold. The copy starts with a few tiles already placed, each one slightly larger than before.

*imagined · screen · transition*<br>
Suggested methods — depth, geometry, feedback<br>
Controls — fold angle, copy scale, inner tiles

## Auto Collectors

Automated collectors gather output on their own, so their motions show rhythm, capacity and the moment work gets handed off.

### Conveyor Pickup

A small conveyor belt carries crates past a chute that catches each one as it passes. Every crate that drops into the bin adds a short puff of dust and moves the counter a step higher.

*observed · object · loop*<br>
Suggested methods — meshes, motion, particles<br>
Controls — belt speed, chute width, puff size

### Bee Hive Ledge

Bees return to a hive in a steady stream, each one brushing its load onto a wax ledge. The ledge fills in hexagons, and whenever a cell is full a new one begins beside it.

*observed · scene · loop*<br>
Suggested methods — instancing, particles, geometry<br>
Controls — bee rate, cell size, ledge spread

### Mill Wheel Trough

A mill wheel turns steadily in a stream, dipping buckets into the current and tipping them into a trough. Each bucket that empties sends a bright splash down the channel toward the millpond.

*observed · landscape · sustained*<br>
Suggested methods — fluids, motion, reflection<br>
Controls — wheel speed, bucket count, splash size

### Robotic Arm Picker

A jointed arm swings between a stack of parts and a bin, closing its clamp on each piece. Its path leaves a faint glowing arc across the workbench that fades as the arm returns.

*designed · object · loop*<br>
Suggested methods — motion, trails, shadows<br>
Controls — swing arc, clamp speed, trail fade

### Collector Sweep Band

A thin scanning band crosses the screen at a fixed rate, and each number it passes lifts a little coin into a waiting column. The band repeats its sweep without pause for as long as the counter runs.

*designed · screen · loop*<br>
Suggested methods — motion, masking, particles<br>
Controls — scan speed, band width, lift height

### Pneumatic Capsules

Small capsules shoot through a glass tube with a soft thump at each station. As each one arrives, the capsule opens and drops a paper slip into the catch tray below.

*observed · object · sustained*<br>
Suggested methods — motion, refraction, lighting<br>
Controls — capsule speed, station gap, slip drop

### Snails Haul Moonlight

Glowing snails crawl across a garden and leave silver trails behind them. Each trail that reaches the pond drags a pearl of moonlight down into the water, where it sinks and lights the basin.

*imagined · landscape · loop*<br>
Suggested methods — trails, lighting, fluids<br>
Controls — snail count, trail brightness, sink depth

### Spider Silk Reapers

Spiders spin silk threads between tall posts, and each thread catches glowing motes drifting past. When a thread is full it pulls taut and reels the motes down into a basket below.

*imagined · scene · loop*<br>
Suggested methods — ribbons, particles, lighting<br>
Controls — thread count, reel speed, mote density

## Upgrade Cascades

Buying an upgrade sends a visible ripple through connected parts, so each purchase shows its knock-on effects.

### Domino Lines

A row of tilted domino blocks stands along a tabletop. When the first block is nudged, each block falls into the next and the last one lights a small lamp at the far end.

*observed · object · once*<br>
Suggested methods — motion, lighting, shadows<br>
Controls — block gap, fall speed, lamp glow

### Node Glow Network

Each purchased upgrade lights a node in a branching network, and the glow runs down every connected wire. The next tier of nodes flickers awake along the paths the signal reached first.

*designed · screen · reactive*<br>
Suggested methods — trails, lighting, feedback<br>
Controls — wire count, glow speed, flicker rate

### Vine Windows

A vine climbs a wall, and each new leaf it sprouts opens a small window in the stone. The windows open in a cascade, each one brightening the wall below it.

*designed · landscape · sustained*<br>
Suggested methods — growth, lighting, masking<br>
Controls — leaf count, window size, cascade delay

### Tower Floors Lift

Buying a floor makes the tower above it lift by one storey, and each room in the new floor lights in order from the bottom. The old rooms shift upward as the structure settles onto the new level.

*designed · scene · transition*<br>
Suggested methods — displacement, lighting, motion<br>
Controls — floor height, light order, settle speed

### Gear Train Engagement

A large gear turns a smaller one, which turns a smaller still, down to a tiny cog. Adding a gear changes the speed of every gear beyond it, and the new ratio ripples back through the train.

*observed · object · loop*<br>
Suggested methods — motion, geometry, shadows<br>
Controls — gear ratio, tooth count, spin speed

### Bell Chain Ring

A line of hand bells is rung in sequence along a village street, each one swinging after its neighbor. Every bell's ring sends a faint shimmer across the air toward the next, until the final bell rings alone.

*observed · scene · once*<br>
Suggested methods — audio, displacement, distortion<br>
Controls — bell spacing, ring delay, shimmer width

### Stairs Grow from Choices

Each purchase sprouts a new step from the hillside, and the steps climb toward a glowing crown. As each step settles, the hill beneath it hardens into stone and the mist above lifts a little.

*imagined · landscape · transition*<br>
Suggested methods — growth, displacement, fields<br>
Controls — step height, stone tint, mist lift

### Silk Tug Line

Each upgrade tugs a silk line stretched across the screen. The tug ripples down the line, lifting every upgrade it passes and slipping a bright bead onto the next.

*imagined · screen · loop*<br>
Suggested methods — ribbons, displacement, lighting<br>
Controls — line count, tug speed, bead glow

## Imagined Loops

Speculative incremental loops run on their own rhythms, from growing gardens to slow orbits that feed back into the count.

### Sunflower Clock

A field of sunflowers turns its heads toward a sun that moves across the sky. Each full turn leaves a seed behind in the soil, and the seeds sprout into the next row of the field.

*imagined · landscape · loop*<br>
Suggested methods — growth, motion, time<br>
Controls — turn speed, seed yield, row spacing

### Moon Dust Mill

A small moon circles a dark planet, scattering a glowing dust behind it. The dust gathers in a ring and tips slowly inward, feeding a fresh spark into the tally each time it crosses the planet's shadow.

*imagined · cosmic · loop*<br>
Suggested methods — particles, trails, shadows<br>
Controls — orbit radius, dust density, shadow length

### Compost Mushroom Caps

A compost heap breathes out glowing spores. Each spore that settles on the heap takes root and pushes out a mushroom whose cap shows the number it has gathered.

*imagined · object · sustained*<br>
Suggested methods — growth, particles, lighting<br>
Controls — spore rate, cap size, root depth

### Pulse Pool Glow

A glowing heartbeat travels up a person's arm into the palm, where it pools as a warm light. Each beat sends a small spark into the fingertips, and the spark leaves a bright trail that drifts toward the counter.

*imagined · body · loop*<br>
Suggested methods — lighting, trails, fields<br>
Controls — pulse rate, palm glow, trail length

### Tiny Oil Engines

Inside a drop of oil, tiny gear-shaped motes turn against one another, each one spinning off a single spark of progress. The sparks drift to the surface and flash once before sinking back into the drop.

*imagined · micro · sustained*<br>
Suggested methods — particles, fluids, motion<br>
Controls — mote count, spark rate, drop size

### Tide Buoys to Orbit

Each high tide lifts a row of buoys off the planet's ocean and sends them into a thin orbit. Each buoy that completes a lap falls back as a shower of light and adds one spark to the count.

*imagined · planetary · loop*<br>
Suggested methods — fluids, trails, lighting<br>
Controls — tide height, orbit count, lap time

### Mirror Count Tunnel

Two mirrors face each other, and every new unit adds one reflection in the depth between them. The reflections shrink into a tunnel of tiny copies of the counter, each one a step behind the last.

*imagined · screen · sustained*<br>
Suggested methods — reflection, depth, instancing<br>
Controls — mirror gap, copy scale, tunnel depth

### Hourglass Refill

Sand falls through a narrow waist and each grain landing in the lower bulb adds one to the total. When the glass runs out it flips itself over and the sand floats back up as dust.

*imagined · object · loop*<br>
Suggested methods — particles, geometry, time<br>
Controls — grain rate, waist width, float speed
