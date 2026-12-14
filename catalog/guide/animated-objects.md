[All domains](../README.md) · [Source data](../domains/animated-objects.json) · [Contribution guide](../../CONTRIBUTING.md)

# Objects That Come Alive

Household things move on their own, from dancing teapots to walking coats and floating umbrellas, each motion starting and settling in a legible way.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Dancing Crockery](#dancing-crockery)
- [Furniture on the Move](#furniture-on-the-move)
- [Sweeping on Its Own](#sweeping-on-its-own)
- [Paper Flocks](#paper-flocks)
- [Empty Garments](#empty-garments)
- [Kitchen Orchestra](#kitchen-orchestra)
- [Things Adrift](#things-adrift)
- [Lamps and Dolls](#lamps-and-dolls)

## Dancing Crockery

Cups, plates and pots pick up rhythm on their own, with each piece keeping its own weight, wobble and sway.

### Teapot Two-Step

A porcelain teapot lifts its lid, taps the tabletop twice and hops in a tight circle. Its shadow stays flat on the cloth while the body bounces.

*imagined · object · loop*<br>
Suggested methods — animation, shadows<br>
Controls — hop height, spin rate

### Cup Chorus Line

A row of teacups on a dresser kicks up in turn, each one clinking the saucer beside it. The line stops at the end, then starts again from the cup nearest the window.

*imagined · scene · loop*<br>
Suggested methods — instancing, animation, motion<br>
Controls — cup count, kick height

### Plate Spin

A dinner plate set on its edge rolls when someone claps near it. Each wobble rings a little lower until the plate lies flat on the table.

*observed · object · reactive*<br>
Suggested methods — motion, audio<br>
Controls — wobble decay, ring pitch, spin speed

### Mug Tipsy Waltz

A ceramic mug leans to one side and sways in three-beat arcs across the counter. Thin trails of steam trace the curve, then fade before the next turn begins.

*imagined · object · loop*<br>
Suggested methods — animation, trails, motion<br>
Controls — tilt angle, waltz tempo

### Saucer Mirror Dance

Two saucers face each other on a shelf. When one spins, the other copies the turn a beat later, catching a bright glint at each stop.

*designed · object · reactive*<br>
Suggested methods — reflection, motion, lighting<br>
Controls — mirror tilt, dance delay, glint size

### Sugar Bowl Shuffle

A sugar bowl squashes flat, then springs up and shuffles sideways across the tablecloth. Its lid rattles loose and drops into place as the bowl settles.

*imagined · object · transition*<br>
Suggested methods — animation, motion, distortion<br>
Controls — lid lift, shuffle width, squash amount

### Kettle Drumroll

A kettle lid chatters faster as the water heats and the rattle climbs in pitch. Each burst of steam lifts the lid a fraction higher on its hinge.

*observed · object · sustained*<br>
Suggested methods — audio, displacement, fields<br>
Controls — lid rattle, boil pitch, steam puff

### Gravy Boat Ballet

A gravy boat glides around a crowded table on a path of its own, looping between dishes. Each dish it passes turns slightly to watch, and a thin golden ribbon follows the route.

*imagined · scene · sustained*<br>
Suggested methods — fluids, motion, instancing<br>
Controls — glide pace, pour curve

## Furniture on the Move

Chairs, tables and cabinets shift their places when the room is empty, each piece leaving a trace of its old position.

### Chair Shuffle Night

After the lights go out, the dining chairs slide into a new circle one at a time. Each leaves a pale square on the floorboards where it used to stand.

*imagined · scene · loop*<br>
Suggested methods — motion, shadows, depth<br>
Controls — chair count, drift speed, footprint depth

### Wardrobe Quarter Turn

A tall wardrobe rotates a quarter turn on its base and its doors open in sequence. Light from the hallway slides across the new face and reveals a fresh set of shadows.

*imagined · object · once*<br>
Suggested methods — geometry, motion, shadows<br>
Controls — turn angle, door swing

### Sofa Crawl

A sofa lifts its feet one pair at a time and crawls toward the window. The rug bunches up ahead of it, then smooths out behind as the sofa passes.

*imagined · scene · transition*<br>
Suggested methods — motion, fields, distortion<br>
Controls — crawl speed, leg count, rug ripple

### Table Leaf Unfold

A folding table unfolds one leaf at a time with a soft click at each hinge. The shadow of the tabletop grows outward across the rug as the last leaf locks.

*observed · object · transition*<br>
Suggested methods — geometry, motion, shadows<br>
Controls — leaf count, hinge speed, gap width

### Chest of Drawers Hop

When the lamp is switched on, a chest of drawers hops and drawers pop open in order from the top. Each open drawer throws a warm stripe across the wall until the room goes still.

*imagined · object · reactive*<br>
Suggested methods — motion, animation, lighting<br>
Controls — drawer count, hop height, lamp glow

### Armchair Gathering

Armchairs slowly drift toward the fireplace over an evening, leaving pale dents in the carpet. Their soft creaks sync up as they settle into a half circle.

*imagined · scene · sustained*<br>
Suggested methods — motion, depth, shadows<br>
Controls — drift speed, circle radius, gap width

### Stool Stack Rise

Four stools stack themselves one by one into a tower, each landing with a neat bump. The top stool wobbles, then settles and takes a bow to the room.

*designed · object · transition*<br>
Suggested methods — motion, geometry, depth<br>
Controls — stool count, stack height, wobble rate

### Rug Rolls Itself

A rug draws itself up from the floor like a scroll, fringe first. Fibers flatten behind it and the bare floorboards show a clean, rectangular outline.

*imagined · object · once*<br>
Suggested methods — motion, displacement, texture<br>
Controls — roll speed, curl width, fringe count

## Sweeping on Its Own

Brooms, mops and dusters go about their chores without anyone holding them, leaving clean lines and small piles to show the path.

### Broom on Patrol

A broom sweeps a hallway from wall to wall without anyone holding it. Dust gathers into a neat line ahead of the bristles and collects in a pile at the threshold.

*imagined · scene · loop*<br>
Suggested methods — motion, particles, trails<br>
Controls — sweep arc, dust pile, patrol length

### Dustpan Pursuit

A dustpan skids after a stray crumb across the tile. It pounces, lifts the crumb in a tiny hop and tilts it neatly into the bin.

*imagined · object · reactive*<br>
Suggested methods — motion, particles, shadows<br>
Controls — pan speed, crumb count, chase length

### Mop Figure Eights

A mop draws slow figure eights across a wet kitchen floor. Each loop leaves a glossy trail that dries from the edges inward until the tiles look plain again.

*imagined · object · loop*<br>
Suggested methods — motion, fluids, trails<br>
Controls — eight width, wet sheen, fade time

### Feather Duster Shake

A feather duster wakes when a sunbeam lands on its bristles and shakes itself out. A slow cloud of motes drifts toward the window and vanishes in the glare.

*imagined · object · reactive*<br>
Suggested methods — particles, motion, lighting<br>
Controls — shake rate, plume density, sunbeam width

### Dust Bunny Herding

A broom gathers loose dust bunnies from under a bed and herds them into a corner. Each bunny rolls ahead of the bristles, then clumps into a soft grey heap.

*imagined · scene · sustained*<br>
Suggested methods — particles, fields, motion<br>
Controls — herd size, drift speed, corner count

### Rag Along the Shelf

A damp rag wipes itself along a shelf of framed photographs in long strokes. A pale film lifts from each wiped strip and settles faintly on the untouched wood.

*designed · object · sustained*<br>
Suggested methods — particles, motion, texture<br>
Controls — wipe width, smear count, film lift

### Doormat Beat

A doormat hangs itself over the railing, then beats itself twice against the wall. Each thud sends a grey cloud drifting into the morning light before the mat slides back onto the step.

*imagined · object · once*<br>
Suggested methods — particles, motion, displacement<br>
Controls — beat count, cloud size, settle time

### Broom Stands Guard

A broom leans on a doorframe and sways in the draft like a sentry. Each gust bends its bristles sideways and the shadow tilts across the threshold.

*observed · object · loop*<br>
Suggested methods — motion, shadows, texture<br>
Controls — lean angle, sway rate, bristle bend

## Paper Flocks

Books, letters and loose pages take to the air, flapping and gliding in shapes that look almost like birds.

### Novel in Flight

A paperback lifts from a shelf and flaps its covers like wings. Its pages flutter in a steady beat as the book climbs toward the high window.

*imagined · object · loop*<br>
Suggested methods — motion, ribbons, trails<br>
Controls — flap rate, page count, glide angle

### Pages Like a Murmuration

Loose pages rise from a desk and wheel across the room as one flock. Their shadows pass over the rug, bunch into a spiral and open into a long ribbon.

*imagined · scene · loop*<br>
Suggested methods — instancing, motion, shadows<br>
Controls — flock size, turn radius, swirl pitch

### Letter Glider

A letter folded into a paper plane slips off a desk and glides across a sunlit room in a long curve. It lands on the rug, opens a corner and lies still.

*observed · object · once*<br>
Suggested methods — motion, lighting, shadows<br>
Controls — fold angle, glide length, drop spot

### Newspaper Gull

A folded newspaper unfurls into a pair of wings when a door creaks open. It swoops once over the coat rack and lands on the back of a chair.

*imagined · object · reactive*<br>
Suggested methods — motion, shadows, displacement<br>
Controls — wing span, dive angle, wing beat

### Recipe Card Flock

A stack of recipe cards lifts off a kitchen counter and hovers in a loose cloud. Their handwritten lines catch the light as each card tilts and turns in the air.

*imagined · scene · sustained*<br>
Suggested methods — instancing, motion, texture<br>
Controls — card count, hover height, flap speed

### Atlas Wingbeat

A road atlas opens with a crack and beats its folded spread like a heavy bird. Each beat slides the shaded countries across the page, then the cover closes with a soft slap.

*imagined · object · loop*<br>
Suggested methods — fields, motion, texture<br>
Controls — fold count, wingbeat rate

### Calendar Leaves in a Draft

A calendar's torn-off days lift in a draft from an open window and flutter to the floor. Each sheet catches the light for a moment before it settles face-down.

*observed · object · loop*<br>
Suggested methods — motion, texture, lighting<br>
Controls — page speed, tear tilt, wind gap

### Storybook Rooftop

A storybook opens on a windowsill and its pages curl up into a rooftop of paper gables. As the cover drops, the sky inside the book fills the window behind it.

*imagined · landscape · transition*<br>
Suggested methods — depth, distortion, lighting<br>
Controls — page curl, roof height, sky tint

## Empty Garments

Coats, scarves, gloves and shoes walk, reach and dance as though someone were still inside them, yet no body is ever shown.

### Coat Stroll

An empty overcoat strides down a hallway with its sleeves swinging. The hem lifts with every step and its shadow bobs along the wall beside it.

*imagined · body · loop*<br>
Suggested methods — animation, shadows, motion<br>
Controls — stride length, swing arc, hem lift

### Scarf Ribbon Dance

A long scarf lifts from a hook and loops through the air like a ribbon dancer. Its tail trails behind each figure eight and settles into a neat coil at the floor.

*imagined · body · loop*<br>
Suggested methods — ribbons, motion, depth<br>
Controls — loop count, sway height, tail speed

### Glove Fingertips Walk

A pair of gloves walks across a cold table on their fingertips. Each step lands with a small rubbery tap, leaving a faint dusty print behind.

*imagined · body · sustained*<br>
Suggested methods — animation, shadows, motion<br>
Controls — finger count, step rate, gait spread

### Shoes Left at the Door

A pair of boots left by the door shuffles together when footsteps approach. Their soles tap twice on the mat and then go still, facing the stairs.

*imagined · object · reactive*<br>
Suggested methods — motion, audio, shadows<br>
Controls — pair spacing, tap pitch, sole scuff

### Hat Salute Row

A row of hats on a hallway peg lifts and tips its brims in a quick salute. Each hat drops back onto its peg with a soft thump, one after another.

*designed · object · once*<br>
Suggested methods — motion, shadows, audio<br>
Controls — hop count, brim tilt, landing thud

### Sleeve Waves

A coat sleeve sways in a draft from an open window and makes a slow wave. The fabric folds ripple along its length and die away at the cuff.

*observed · body · loop*<br>
Suggested methods — animation, fields, motion<br>
Controls — sleeve count, wave speed, fold depth

### Scarecrow Shirt Reach

An old shirt hung on a fence lifts both sleeves toward the sun. As it reaches, the fabric stretches into a long diagonal shape before shrinking back onto its hook.

*imagined · body · transition*<br>
Suggested methods — animation, distortion, shadows<br>
Controls — arm reach, lean angle, sleeve stretch

### Gown Slow Pirouette

An empty gown turns slowly on a stand in a shaft of light. Its hem flares out on each rotation and folds closed again, and the light slides across the fabric like water.

*imagined · body · sustained*<br>
Suggested methods — ribbons, motion, lighting<br>
Controls — spin rate, hem flare, fold count

## Kitchen Orchestra

Spoons, whisks and pots play themselves in an ensemble, each tapping a rhythm that is picked up and passed along the counter.

### Spoon Rattle Pulse

A teaspoon rests in a mug and rattles against the rim when the table shakes. Each tap sends a ring through the liquid that sets the spoon bobbing gently.

*observed · object · loop*<br>
Suggested methods — audio, motion, displacement<br>
Controls — tap rate, bowl depth, rebound height

### Whisk Metronome

A balloon whisk swings like a metronome, ticking against the side of a steel bowl. Every few beats it hands its rhythm to a ladle hanging from the next hook.

*imagined · object · sustained*<br>
Suggested methods — motion, audio, instancing<br>
Controls — beat tempo, wire count, swing arc

### Ladle Drumline

Ladles lift from a rack and strike the bottoms of a row of pots in a rolling beat. Each pot rings a different note, and the sound rolls down the counter from left to right.

*imagined · scene · loop*<br>
Suggested methods — audio, motion, instancing<br>
Controls — drum count, roll speed, pot pitch

### Cheese Grater Scrape Chorus

When a cook opens the pantry, three graters in a drawer begin a scraping rhythm. The sound bounces off the tiles and each grater answers the one before it.

*imagined · scene · reactive*<br>
Suggested methods — audio, instancing, fields<br>
Controls — grater count, scrape rate, echo decay

### Egg Timer Triangle

A metal egg timer hangs on a cord and taps a steel tray each time the oven fan turns. The ringing dies to a faint hum before the next tap arrives.

*observed · object · loop*<br>
Suggested methods — audio, motion, texture<br>
Controls — ring pitch, flick rate, bell decay

### Pot Lid Jig

A stack of pot lids springs apart and clatters into a little jig on the stove. Each lid spins on its rim, lands face-up and falls quiet in turn.

*imagined · object · once*<br>
Suggested methods — motion, audio, shadows<br>
Controls — lid count, hop height, clatter length

### Rolling Pin Roll Call

A rolling pin rolls down the counter and taps each spice jar in turn, like a conductor calling the roll. The jars answer with a soft rattle and a clink of lids.

*imagined · object · sustained*<br>
Suggested methods — motion, audio, instancing<br>
Controls — jar count, tap rate, answer delay

### Metal Sieves in Canon

A colander, a sieve and a steamer basket take up a canon on the drainer. Each one clangs once its neighbor has finished, and the last basket lingers in an echo.

*designed · scene · loop*<br>
Suggested methods — audio, instancing, motion<br>
Controls — sieve count, round length, chime pitch

## Things Adrift

Umbrellas, hats and loose wrappers lift off their hooks and float, drifting on currents of air that the viewer can almost see.

### Umbrella Lift Off

An umbrella rises from a stand, tips its canopy open and hovers at head height. Its shadow slides across the floor as it turns slowly in midair.

*imagined · object · once*<br>
Suggested methods — motion, shadows, depth<br>
Controls — canopy tilt, rise height, handle swing

### Umbrella Caravan

A line of closed umbrellas glides over a rainy harbor road, nose to tip, like a slow procession. Each one dips to clear a lamppost and rises again on the far side.

*imagined · landscape · loop*<br>
Suggested methods — instancing, depth, shadows<br>
Controls — canopy count, drift gap, bob height

### Hat Kite Rise

A straw hat lifts from a peg when the wind shifts and flies on a loose ribbon. It tugs toward the ceiling, then drops back when the ribbon goes slack.

*imagined · object · reactive*<br>
Suggested methods — motion, ribbons, lighting<br>
Controls — ribbon length, lift speed, tilt angle

### Wrapping Paper Updraft

A sheet of wrapping paper catches an updraft from a radiator and climbs in short jerks. Its creases flash silver each time it turns to face the light.

*observed · object · sustained*<br>
Suggested methods — fields, motion, texture<br>
Controls — sheet size, crease count, rise rate

### Napkin in the Breeze

A paper napkin lifts off a table on a draft and flutters from one chair back to the next. It catches on the rim of a glass and keeps fluttering there.

*observed · object · loop*<br>
Suggested methods — motion, fields, ribbons<br>
Controls — flutter rate, fold count, swing width

### Shopping Bag Balloon

An empty shopping bag fills with air and rises slowly over a market stall. Its handles sway like arms as it drifts past the awning.

*imagined · object · sustained*<br>
Suggested methods — motion, depth, texture<br>
Controls — bag size, handle sway, inflate rate

### Hanger Chime Drift

A row of wire hangers lifts off a rack and drifts in a loose cluster. They clink together in a rising scale, then drop one by one back onto the rail.

*imagined · scene · transition*<br>
Suggested methods — audio, instancing, motion<br>
Controls — hanger count, clink pitch, drop gap

### Lone Sock Parachute

A sock slips out of a laundry basket and drops in a slow spiral toward the floor. Its open cuff catches the draft and turns it into a small parachute.

*observed · object · once*<br>
Suggested methods — motion, fields, texture<br>
Controls — sock length, fall rate, spin speed

## Lamps and Dolls

Lamp heads tilt to peer at visitors, and a few porcelain dolls keep watch in the dark, always lightly and never threatening.

### Lamp Head Tilt

When someone walks into the room, a desk lamp tilts its head toward them. Its pool of light swings across the page and settles on the visitor's hands.

*imagined · object · reactive*<br>
Suggested methods — lighting, motion, shadows<br>
Controls — tilt angle, glow level, peer delay

### Lantern Peers Round the Door

A lantern on a hall table leans its glass head toward a half-open door. Its warm light slides through the gap and stretches across the floor until the door closes.

*imagined · scene · transition*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — door gap, glow spread, peek height

### Flexible Arm Nod

A desk lamp with a flexible arm dips when a door slams nearby, then springs back up. Its beam jitters across the wall and steadies once the arm is still.

*observed · object · reactive*<br>
Suggested methods — motion, lighting, shadows<br>
Controls — nod angle, bulb glow, return speed

### Stained Glass Lamp Nod

A stained glass lamp slowly turns its panes toward the room, like a head nodding off. Each colored panel throws its own patch of light across the wall, and the patches drift into one another before settling.

*imagined · object · sustained*<br>
Suggested methods — lighting, refraction, color<br>
Controls — panel count, halo radius, pulse rate

### Porcelain Doll on the Sill

A porcelain doll on a windowsill turns its head a few degrees toward the room and back. Each turn sends a faint halo of lamp light across its glossy cheek before fading.

*imagined · body · loop*<br>
Suggested methods — lighting, shadows, motion<br>
Controls — blink rate, head turn, glow halo

### Dolls in a Dim Hallway

A row of small dolls on a hallway shelf turns their faces toward the stairs, one at a time, as the light dims. Each painted eye catches a thin glint that fades when the last door closes.

*imagined · scene · sustained*<br>
Suggested methods — lighting, depth, shadows<br>
Controls — doll count, glow level, stare angle

### Lamp Shade Shuffle

A tall floor lamp shuffles its shade from side to side like a bashful dancer. Each sway throws a fan of light across the ceiling, then the shade hops back to its base.

*imagined · object · loop*<br>
Suggested methods — motion, shadows, lighting<br>
Controls — shade size, hop rate, pool width

### Night Lamp Blink Count

A night lamp blinks in a slow count of three and pauses before the room goes dark. A low hum rises through each blink and then drops away with the glow.

*designed · object · once*<br>
Suggested methods — lighting, time, audio<br>
Controls — blink count, pause length, hum pitch
