[All domains](../README.md) · [Source data](../domains/fountains.json) · [Contribution guide](../../CONTRIBUTING.md)

# Fountains and Water Features

Shape water into choreographed jets, glassy arcs, splash pads, coin wells, terraces, night glows, water walls and imagined plumes.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Choreographed Jets](#choreographed-jets)
- [Laminar Arcs](#laminar-arcs)
- [Splash Pads](#splash-pads)
- [Wishing Well Coins](#wishing-well-coins)
- [Tiered Cascades](#tiered-cascades)
- [Illuminated Night Fountains](#illuminated-night-fountains)
- [Water Walls](#water-walls)
- [Imagined Fountains](#imagined-fountains)

## Choreographed Jets

Time many water jets to a sequence so each column rises, bows and drops in a pattern the eye can follow across the basin.

### Rising Line Sequence

A row of jets rises one after another from the left end of the basin like a wave passing along a rope. Each column hangs briefly at its top, then drops back as the next one lifts.

*observed · scene · loop*<br>
Suggested methods — fluids, animation, instancing<br>
Controls — jet count, wave speed, peak height

### Crossing Arches

Two sets of jets bow inward from opposite sides and meet in the middle to form pointed arches. The arches pass through one another and fall away into two separate fans of water.

*observed · scene · once*<br>
Suggested methods — fluids, animation, geometry<br>
Controls — arch span, cross angle, hold time

### Swaying Jet Pairs

Pairs of jets lean toward each other and sway in unison while their columns stay parallel. Each pair leans a little further than its neighbour, drawing a slow rolling line across the pool.

*observed · scene · sustained*<br>
Suggested methods — fluids, motion, instancing<br>
Controls — pair spacing, sway period, column width

### Column Flip Sweep

Thin columns stand in a grid, then turn one by one until the whole plaza tilts into a single sweep. Each column reverses its arc at the moment the sweep passes its position.

*designed · scene · once*<br>
Suggested methods — fluids, animation, depth<br>
Controls — flip delay, column count, spin rate

### Footstep Tilt Wall

When a walker crosses a floor sensor, a row of jets tilts toward them and spills a short veil of water. The tilt eases back slowly and leaves a fine drift of mist in the air.

*designed · scene · reactive*<br>
Suggested methods — fluids, geometry, motion<br>
Controls — tilt angle, pulse length, row depth

### Bass Line Gate

A deep bass note lifts the central jet to full height in one surge. Quieter notes raise the outer jets in smaller steps, so the basin rises and falls with the rhythm.

*designed · scene · reactive*<br>
Suggested methods — fluids, audio, animation<br>
Controls — beat threshold, jet height, decay time

### Reverse Show Reset

At the end of a show every jet drops in reverse order, from the crown down to the rim. The last spray hangs for an instant, then the pool closes flat and still.

*observed · scene · transition*<br>
Suggested methods — fluids, animation, masking<br>
Controls — settle time, jet order, cutoff line

### Breathing Jet Grid

A plaza of jets forms a vast grid that swells and sinks like a breathing sea. Each cell rises as a fold of falling water, so the whole grid seems to travel across the stone as one creature.

*imagined · landscape · loop*<br>
Suggested methods — fluids, geometry, motion<br>
Controls — grid scale, swell depth, cycle length

## Laminar Arcs

Hold water in smooth glassy arcs where the flow stays orderly and each thread keeps its line until gravity breaks it apart.

### Glass Spout Arc

A clear rope of water leaves a brass spout and falls in a smooth parabola. Past the midpoint the surface shivers and breaks into beads that flash as they catch the sun.

*observed · object · sustained*<br>
Suggested methods — fluids, refraction, lighting<br>
Controls — spout radius, arc height, breakup point

### Hanging Silk Sheet

A flat sheet of water pours from a slotted lip and hangs in pleats of glass. Each thread holds its line until the sheet thins and tears into strands above the basin.

*observed · object · sustained*<br>
Suggested methods — ribbons, refraction, trails<br>
Controls — sheet width, thread count, drop length

### Arc Ladder Row

Many thin arcs rise from a row of spouts and land in a shallow trough. Each one repeats the same smooth curve, forming a ladder of parabolas across the pool.

*observed · scene · loop*<br>
Suggested methods — fluids, geometry, instancing<br>
Controls — arc spacing, rung count, spout angle

### Fountain Bridge Span

Two arcs leap across a gap and meet at the crest to form a bridge of water. The bridge sags under its own weight, then falls as a single sheet that splashes into the basin below.

*observed · scene · once*<br>
Suggested methods — fluids, meshes, lighting<br>
Controls — span width, sag depth, crest height

### Stepped Meniscus Stair

Water climbs a stack of thin glass steps and clings to each lip before spilling over. The surface bows over every edge and catches the light as it runs down the staircase.

*designed · object · loop*<br>
Suggested methods — fluids, geometry, refraction<br>
Controls — step height, rim tension, drip rate

### Gust Reverse Arc

A passing gust bends every arc backward for a moment. The water hangs in the air, then the arcs swing back toward their spouts and sink into them one by one.

*observed · scene · reactive*<br>
Suggested methods — fluids, motion, feedback<br>
Controls — return speed, arc count, drain delay

### Thread Density Gauge

A deep trough of water falls in threads that thicken near the top and thin into mist below. Darker bands of water mark the places where the strands crowd together.

*designed · object · sustained*<br>
Suggested methods — fluids, depth, color<br>
Controls — thread density, tint depth, fall height

### Liquid Lattice Fan

A fan of water arcs weaves into a net that tightens and loosens like braided string. Where two arcs knot together, a slender ring of water rolls outward and drops into the basin.

*imagined · scene · loop*<br>
Suggested methods — fluids, geometry, instancing<br>
Controls — lattice pitch, fan count, knot rate

## Splash Pads

Turn flat ground into a play surface where jets surge from the paving and drain away through small grates.

### Jump Ring Pad

A child steps on a ring set into the paving and a dome of water pushes up through the holes. The dome sinks back into the grates as soon as the foot lifts away.

*observed · scene · reactive*<br>
Suggested methods — particles, fluids, displacement<br>
Controls — pad radius, spray height, drain speed

### Stone Animal Spit

Small stone animals spit water in quick sequence from a flat base. Each spray arcs across the paving and lands in a neat ring before the next one begins.

*observed · object · once*<br>
Suggested methods — fluids, animation, depth<br>
Controls — mouth count, arc length, jet spacing

### Puddle Bloom Dish

Shallow water fills a low dish and sends pulsing rings out from every bloom. Where two rings cross, a bright seam forms in the water and then fades.

*observed · scene · sustained*<br>
Suggested methods — fluids, distortion, depth<br>
Controls — bloom count, ring spacing, bloom life

### Ground Jet Sweep

A line of ground jets sweeps back and forth across the pad, each in turn raising a low curtain of spray. The curtain drifts forward and fades before the sweep returns.

*observed · scene · loop*<br>
Suggested methods — particles, fluids, motion<br>
Controls — sprinkler spacing, sweep speed, spray density

### Grate Rain Cloud

A single step over a grate lights a small set of jets that rise into a cloud of drifting drops. The drops fall through the sunlight and vanish into the gutter.

*observed · scene · reactive*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — grate count, rain height, fall rate

### Round Dome Burst

A round jet dome bursts into a spray of drops around a stone island. The spray hangs in a dome for a moment and then sinks through the holes in the pad.

*designed · object · once*<br>
Suggested methods — volumes, particles, masking<br>
Controls — dome width, burst count, settle time

### Wet Footprint Fade

Footprints of water left on warm paving mark each step across the pad. As the stones dry, the prints shrink to faint outlines and fade from their edges.

*observed · scene · transition*<br>
Suggested methods — decals, fluids, time<br>
Controls — print spacing, dry speed, trail length

### Splash Storm Block

A floor of splash jets forms a city block under a low sky. Each jet throws up a small cloud that rains back down and is caught by the next jet in the line.

*imagined · landscape · loop*<br>
Suggested methods — particles, fluids, depth<br>
Controls — storm cells, jet height, wind shift

## Wishing Well Coins

Follow coins dropped into wells and pools as they flash, sink, settle and leave small stories in the water.

### Penny Spiral Drop

A coin turns over as it falls toward a still pool. It strikes the surface, makes a spiral of rings and slides out of sight with a bright flash.

*observed · object · once*<br>
Suggested methods — fluids, motion, lighting<br>
Controls — coin spin, ring count, sink speed

### Coin Shaft Rain

A shower of coins tumbles down a stone shaft into a well. Each coin throws up a small crown of water that catches the light before the pool closes over it.

*observed · scene · sustained*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — coin density, shaft width, splash height

### Glints on the Floor

Dozens of coins lie on the pool floor and flash through the moving surface above. Their glints slide across the stone as the water wobbles over them.

*observed · object · sustained*<br>
Suggested methods — refraction, lighting, shadows<br>
Controls — pool depth, glint count, ripple strength

### Coin Heap Settles

A tap on the well wall sends a few coins sliding down the heap. The pile slumps into a shallower mound while the disturbed water spreads rings outward.

*observed · object · reactive*<br>
Suggested methods — particles, animation, fields<br>
Controls — pile height, shake force, slide distance

### Wish Helix Shaft

Coins drop around the inside of a well in a slow helix. Each turn of the spiral throws a faint ring of light across the wet stone of the wall.

*designed · scene · loop*<br>
Suggested methods — motion, geometry, lighting<br>
Controls — spiral pitch, coin count, shaft depth

### Lantern Coin Ripple

A lantern hung over the well throws its reflection onto the water. A coin dropped through the glow turns the reflection into bright concentric rings.

*designed · object · reactive*<br>
Suggested methods — lighting, distortion, reflection<br>
Controls — lantern glow, ring speed, coin reflect

### Coin Tray Balance

A coin falls onto a small tray hung on a chain and tips it sharply. The tray swings back and forth until the chain steadies it at a fresh angle.

*observed · object · once*<br>
Suggested methods — animation, fields, compositing<br>
Controls — scale tilt, coin count, settle time

### Coin Lake Mirage

A vast pond of coins shimmers under a hazy sky until its surface folds upward into a bright rim. The coins lift from the pond as glowing leaves and drift back down as a glittering rain.

*imagined · landscape · transition*<br>
Suggested methods — refraction, reflection, fields<br>
Controls — coin field, mirage depth, fold speed

## Tiered Cascades

Show water stepping down terraces where each basin fills, overflows and sends the next layer into motion.

### Three Bowl Overflow

Three stone bowls stacked in a column fill from the top downward. Each one overflows its rim and sends a thin sheet down to the bowl below.

*observed · object · sustained*<br>
Suggested methods — fluids, volumes, distortion<br>
Controls — bowl count, rim height, overflow rate

### Terrace Tumble

Water pours over a series of wide terraces and gathers in each pool. Every few seconds a surge breaks over one edge and rushes down to the next basin.

*observed · scene · sustained*<br>
Suggested methods — fluids, meshes, animation<br>
Controls — terrace count, step depth, surge period

### Plate Shine Cascade

Shallow plates stacked like a tower pass water from one to the next. Each plate catches the light on its thin sheet and dims as the water spreads across it.

*observed · object · loop*<br>
Suggested methods — fluids, reflection, lighting<br>
Controls — plate width, flow rate, shine count

### Stair Mist Fall

A flight of broad stone steps carries a falling sheet of water from ledge to ledge. Mist gathers at each landing and drifts upward in a slow curl.

*observed · scene · sustained*<br>
Suggested methods — volumes, scattering, depth<br>
Controls — step count, mist height, fall speed

### Stacked Ring Tip

Rings of water stack on top of each other and tip over one at a time from the crown. Each falling ring splashes into the layer beneath it.

*designed · object · once*<br>
Suggested methods — fluids, geometry, motion<br>
Controls — ring count, drop delay, ring tilt

### Tier Drain Reversal

When a tier is touched, its water pours down and the lower basins fill in reverse. The water rises from the lowest basin to the top in one neat sweep.

*designed · object · reactive*<br>
Suggested methods — fluids, feedback, motion<br>
Controls — drain delay, lift height, tier count

### Glass Tier Cascade

A tiered cascade of glass lets light pass through each sheet of falling water. The layers look like stacked panes that shift position as the viewer moves past.

*observed · object · sustained*<br>
Suggested methods — fluids, refraction, depth<br>
Controls — glass thickness, fall angle, cavity depth

### Fountain Mountain Terraces

A fountain rises into a mountain of terraces, each step pouring water into the next. As the view climbs, the highest tier spills into a drifting sea of mist over the valley.

*imagined · landscape · transition*<br>
Suggested methods — fluids, geometry, depth<br>
Controls — tier spacing, peak height, flow speed

## Illuminated Night Fountains

Light water from beneath and within so colour and glow travel through the jets while the surrounding dark frames each burst.

### Underglow Jet Column

A single jet rises above a hidden lamp and glows from its base to its crown. The colour slides upward through the column as the water lifts.

*observed · object · sustained*<br>
Suggested methods — lighting, volumes, color<br>
Controls — jet brightness, hue shift, glow radius

### Colour Ladder Swap

Rows of underwater lamps change colour in a stepwise sequence. Each jet takes on the new hue as it rises and then drops back to its old shade.

*designed · scene · loop*<br>
Suggested methods — lighting, color, instancing<br>
Controls — lamp count, swap rate, hue step

### Pulse Column Glow

A column of jets brightens when the nearby music rises. Its glow dims in soft steps as the sound falls away.

*designed · object · reactive*<br>
Suggested methods — lighting, volumes, audio<br>
Controls — pulse gain, column height, fade time

### Halo Mist Ring

A ring of fine mist hangs above a lit fountain and takes on a warm halo. The mist glows brightest where the lamp light is strongest.

*observed · scene · sustained*<br>
Suggested methods — lighting, scattering, volumes<br>
Controls — ring radius, mist density, halo glow

### Glow Through the Sheet

A thin falling sheet is lit from behind and looks like a glowing curtain. Bright bands drift through the curtain as the lamps change their positions.

*designed · object · sustained*<br>
Suggested methods — lighting, refraction, fields<br>
Controls — sheet width, lamp spacing, glow fade

### Dusk Drop Glints

At dusk the last drops of a fountain fall through the lamp light and flash in brief stripes. Long shadows of the jets stretch across the paving as the bulbs go dark.

*observed · scene · once*<br>
Suggested methods — lighting, particles, shadows<br>
Controls — drop count, glint size, shadow length

### Lantern Basin Bloom

A lit basin fades from bright gold to deep blue as the sun sets. The reflection of the lamp spreads across the water and settles into a steady glow.

*observed · scene · transition*<br>
Suggested methods — lighting, color, reflection<br>
Controls — bloom size, color shift, water depth

### Breathing Lantern Spray

A fountain spray holds a glowing core that breathes in and out with a slow rhythm. As the core swells, the spray thickens into soft mist that reflects the glow back into the jets.

*imagined · object · loop*<br>
Suggested methods — lighting, volumes, fields<br>
Controls — breath rate, spray density, core size

## Water Walls

Build vertical sheets of water that hold their shape, bend under wind and open into patterns that the viewer can walk through.

### Curtain Wall Bulge

A broad curtain of water falls from a high sill and bulges outward at the middle. Light moves through the wall and bends across it as the surface ripples.

*observed · scene · sustained*<br>
Suggested methods — fluids, refraction, distortion<br>
Controls — curtain width, sheet thickness, bend radius

### Stone Fan Wall

Water slides down a fan of carved stone ribs and forms a set of flat sheets. Each sheet falls separately, then the sheets rejoin into one wall above the basin.

*observed · object · once*<br>
Suggested methods — fluids, geometry, motion<br>
Controls — fan count, fan width, drop speed

### Mirror Rain Screen

A falling water screen reflects the viewer clearly until a strong gust blurs it. The reflection straightens again once the wind eases.

*observed · scene · reactive*<br>
Suggested methods — reflection, fluids, refraction<br>
Controls — screen width, wind shift, mirror sharpness

### Parting Water Gap

A water wall parts in a narrow channel that widens into a doorway. The gap closes behind a passing figure as the sheet falls back into one curtain.

*designed · scene · transition*<br>
Suggested methods — masking, fluids, motion<br>
Controls — gap width, open speed, edge tilt

### Horizontal Waterline

A thin horizontal sheet travels along a wall and bends into a slow wave. The crest moves from one end of the wall to the other and then returns through the sheet.

*designed · scene · loop*<br>
Suggested methods — fluids, displacement, texture<br>
Controls — line height, wave period, sheet width

### Ribbon Lattice Wall

Several vertical ribbons of water weave in and out of a horizontal rail. Each ribbon crosses over the next to form a lattice that holds its shape as it falls.

*observed · scene · sustained*<br>
Suggested methods — ribbons, fluids, geometry<br>
Controls — rib count, weave tightness, lattice spacing

### Wall Into Bottle

A tall wall of water pours into a glass bottle and fills it from the base upward. As the level reaches the neck, the glass fades and only the falling water remains, hanging in the exact shape of the bottle.

*imagined · object · transition*<br>
Suggested methods — fluids, refraction, depth<br>
Controls — bottle neck, wall thickness, fill speed

### Bridge Between Walls

Two water walls stand across a wide plaza and pulse together. Each pulse sends a bright bridge of falling sheets between them, which folds back into the walls before it reaches the ground.

*imagined · landscape · loop*<br>
Suggested methods — fluids, geometry, fields<br>
Controls — span length, wall gap, pulse rate

## Imagined Fountains

Imagine fountains whose water breaks habit, from jets that climb walls to fountains that loop uphill and fall back down.

### Uphill Stream Loop

A stream leaves a basin, climbs a hillside ramp, spills over the top and flows back down through the centre of the loop. Each pass leaves a thin mirror-smooth trail along its path.

*imagined · landscape · loop*<br>
Suggested methods — fluids, geometry, motion<br>
Controls — loop radius, climb angle, stream speed

### Fountain Orchard

Tall fountains grow like trees in an orchard, each branching into smaller jets at the top. Their spray hangs between the branches like falling blossom until a breeze carries it away.

*imagined · landscape · sustained*<br>
Suggested methods — instancing, fluids, lighting<br>
Controls — tree count, trunk height, leaf spray

### Inverted Ceiling Jets

Jets hang from a ceiling and pour down when a visitor enters the room, collecting in a bowl below. When the room empties, the water climbs back up through the jets in a steady rhythm.

*imagined · scene · reactive*<br>
Suggested methods — fluids, geometry, feedback<br>
Controls — ceiling height, drop count, catch delay

### Breathing Water Sphere

A sphere of water stands in a bowl and swells and shrinks as though it breathes. Its skin ripples in slow waves while small bubbles of air rise through its core.

*imagined · object · loop*<br>
Suggested methods — fluids, volumes, distortion<br>
Controls — sphere radius, breath rate, skin tension

### Falling Spire Hall

A grid of water spires stands tall in a vaulted hall. As the sound softens, the spires slump into soft arcs and settle into a glass floor that mirrors the vault above.

*imagined · scene · transition*<br>
Suggested methods — fluids, geometry, fields<br>
Controls — spire count, lattice pitch, drop time

### Seasons in a Pool

A calm pool fills with rings of colour, each showing a different season in turn. Every ring leaves a ghost of blossom or frost that dissolves before the next ring appears.

*imagined · scene · once*<br>
Suggested methods — fluids, color, time<br>
Controls — season count, bloom size, fade time

### Echo Memory Fountain

A fountain replays its last few arcs as faint echoes. Each echo rises a little higher than the last before it sinks back into the basin.

*imagined · scene · loop*<br>
Suggested methods — fluids, feedback, trails<br>
Controls — memory depth, echo count, return speed

### Gravity Well Jet

A wide jet bends toward a hidden well in the basin and wraps around its rim. When the well closes, every drop falls straight down into the water with a crisp ring.

*imagined · object · transition*<br>
Suggested methods — fluids, geometry, motion<br>
Controls — well radius, pull strength, return time
