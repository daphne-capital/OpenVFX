[All domains](../README.md) · [Source data](../domains/life-sims.json) · [Contribution guide](../../CONTRIBUTING.md)

# Life Simulation Games

Dollhouse lots, needs meters, floating diamonds and neighbourhood views turn everyday life into bright, readable spectacle.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Build Mode Walls](#build-mode-walls)
- [Furniture Placement](#furniture-placement)
- [Need Meters](#need-meters)
- [Mood Diamonds](#mood-diamonds)
- [Thought Bubbles](#thought-bubbles)
- [Relationship Hearts](#relationship-hearts)
- [Career and Aging](#career-and-aging)
- [Neighbourhood Views](#neighbourhood-views)

## Build Mode Walls

Walls, floors and roofs rise from a bare lot while a dollhouse cutaway opens each room to the camera.

### Wall Rise Grid

Ghost wall plans spring from a bare lot and rise panel by panel. Each finished wall locks into place with a soft cast shadow.

*observed · scene · once*<br>
Suggested methods — geometry, animation, lighting<br>
Controls — wall height, rise speed, grid step

### Cutaway Roof Lift

A pitched roof tilts up on hinges and hangs in the air. The rooms beneath stay lit while the outer shell fades to a thin grey outline.

*observed · object · transition*<br>
Suggested methods — geometry, motion, shadows<br>
Controls — roof angle, lift height, eave gap

### Loose Panels Snap

Loose wall panels float above a foundation and glow where they will meet. When one drops into its slot, a thin seam of light runs along the joint and fades out.

*observed · object · reactive*<br>
Suggested methods — masking, displacement, lighting<br>
Controls — panel gap, snap force, seam glow

### Brick Courses Stacking

Bricks stack course by course in a steady rhythm, each row settling into a level bed of mortar. A shadow line climbs the wall with every new course laid.

*observed · object · loop*<br>
Suggested methods — instancing, animation, shadows<br>
Controls — course height, stack speed, mortar line

### Slab Drop Dust

A flat concrete slab falls from above and thuds onto the lot. Dust rolls outward in a low ring while the rooms above show at its edges.

*observed · scene · once*<br>
Suggested methods — volumes, motion, depth<br>
Controls — slab thickness, drop height, dust spread

### Walls Grown From Seed

Walls sprout from a seed on the lot like living hedges that curl into rooms. Pale green tendrils thicken into plaster and tiny blossoms open where windows will go.

*imagined · scene · sustained*<br>
Suggested methods — particles, growth, lighting<br>
Controls — growth rate, vine thickness, bloom count

### Inside-Out Bubble Walls

Each room inflates from its centre like a soap bubble until its skin meets the neighbours. Rainbow films shiver across the walls and pop open into straight plaster edges.

*imagined · scene · transition*<br>
Suggested methods — volumes, displacement, refraction<br>
Controls — bubble radius, skin tension, film sheen

### Mirror Floor Rise

Floors stack upward as mirrored planes that bend the light of the sky into the rooms. Each storey reflects the one below until the whole lot becomes a glowing stairwell.

*imagined · scene · sustained*<br>
Suggested methods — reflection, geometry, fields<br>
Controls — mirror tilt, floor count, reflect depth

## Furniture Placement

Sofas, beds and lamps settle into rooms with snapping rotations, soft landings and light that spreads from each new piece.

### Sofa Drop Settle

A sofa floats above a rug, turns slowly to match the wall, and drops onto its legs. The cushions sink a little and dust lifts from the fabric seams.

*observed · object · once*<br>
Suggested methods — animation, shadows, motion<br>
Controls — drop height, cushion sink, tilt angle

### Bed Turn Snap

A bed pivots in ninety-degree clicks as it is turned in place. Its shadow swings across the floor and locks into a crisp square at each stop.

*observed · object · reactive*<br>
Suggested methods — animation, lighting, motion<br>
Controls — turn step, snap speed, shadow swing

### Shelf Books Climb

Books slide off a cart and climb into rows on a tall shelf one at a time. The shelves fill from the bottom while small shadows darken each gap.

*observed · object · sustained*<br>
Suggested methods — instancing, motion, shadows<br>
Controls — shelf count, stack height, book spacing

### Lamp Warm Pool

A floor lamp is set down and switched on. A warm pool of light spreads across the room and softens as the shade tilts toward the window.

*observed · scene · transition*<br>
Suggested methods — lighting, volumes, color<br>
Controls — lamp warmth, pool radius, shade tilt

### Rug Unroll Ripple

A rolled rug unspools across the floor and flattens as it crosses the room. Fabric ripples travel ahead of its edge and smooth out behind it.

*observed · scene · transition*<br>
Suggested methods — displacement, motion, texture<br>
Controls — roll speed, ripple height, pattern scale

### Furniture Poured Like Liquid

A dining table pours from a tilted jug in a slow glossy stream and hardens into shape. Chairs form from the same flow, each one setting with a glassy sheen.

*imagined · scene · transition*<br>
Suggested methods — fluids, displacement, lighting<br>
Controls — pour viscosity, fill level, set time

### Weightless Chairs Pivot

Chairs hang in still air and turn toward the person who chose them. Each piece drifts into a new angle and hovers there, its shadow stretching over the floor.

*imagined · scene · reactive*<br>
Suggested methods — motion, fields, shadows<br>
Controls — gravity tilt, hang height, pivot count

### Modular Blocks Lock

Modular cabinet blocks fly in from the edges and lock together with sharp clicks. Each joint flashes a thin bright seam before the cabinet stands solid.

*designed · object · once*<br>
Suggested methods — geometry, animation, lighting<br>
Controls — block count, lock click, seam width

## Need Meters

Hunger, energy and comfort appear as glass fills, drifting moons, weather and draining water rather than flat bars.

### Glass Tube Fill

A thin glass tube rises beside a character as its level changes. Coloured liquid rushes up or drains away, and the bright meniscus bends the light behind it.

*observed · object · reactive*<br>
Suggested methods — fluids, lighting, refraction<br>
Controls — tube height, fill speed, glass curve

### Sink Plug Spiral

A sink plug is pulled and the water in the bowl swirls down in a slow spiral. Small bubbles pop along the rim and each ring fades before the bowl empties.

*observed · object · transition*<br>
Suggested methods — fluids, particles, audio<br>
Controls — spiral tightness, drain speed, bubble count

### Weather Over One Head

A character carries a private weather cell over their head. As comfort falls, the cloud darkens, thickens and drops a thin rain that only that person stands in.

*imagined · body · sustained*<br>
Suggested methods — volumes, color, fields<br>
Controls — cloud cover, rain weight, sun gap

### Battery Cell Dim

A glowing battery cell hangs at a character's shoulder and dims as the day wears on. Its inner charge pulses slower and slower until only a faint rim of light remains.

*designed · object · loop*<br>
Suggested methods — lighting, color, sprites<br>
Controls — charge level, pulse rate, rim glow

### Thirsty Leaf Curl

A leaf in a bedside pot curls and dulls as thirst grows. When water is poured in, colour climbs back up its veins from the stem and the leaf unfurls.

*designed · object · sustained*<br>
Suggested methods — growth, color, time<br>
Controls — leaf curl, vein glow, drink speed

### Plate Ring Closes

A ring of light around a plate shrinks clockwise as the character eats. Steam lifts from the remaining food and thins to nothing as the ring closes.

*observed · object · once*<br>
Suggested methods — masking, color, motion<br>
Controls — ring arc, steam thinning, plate glow

### Needs as Orbiting Moons

Three small moons orbit a character's head, each tied to one need. A moon sinks and dims as its need empties, then lifts back into orbit once it is met.

*imagined · body · loop*<br>
Suggested methods — motion, geometry, lighting<br>
Controls — moon count, orbit speed, halo width

### Puddle Depth Meter

A shallow puddle on a bedroom floor deepens when a need runs low and drains when it is met. Light rings spread across its surface and vanish as the water settles back to a mirror.

*designed · scene · sustained*<br>
Suggested methods — reflection, fluids, lighting<br>
Controls — puddle depth, fill rate, ripple spread

## Mood Diamonds

Small floating diamonds show a character's mood through colour, spin and height, rendered as gems above their head.

### Floating Gem Spin

A faceted diamond hovers above a character's head and turns in a slow loop. Each facet catches a flash of white light as it passes the room's lamp.

*observed · body · loop*<br>
Suggested methods — geometry, lighting, refraction<br>
Controls — spin speed, gem height, facet count

### Colour Shift Gem

A diamond changes colour when a character's mood changes, sliding from pale blue through amber to red. The hue flows through the stone's core like warm liquid before it settles.

*observed · body · reactive*<br>
Suggested methods — color, refraction, lighting<br>
Controls — hue shift, fade time, core glow

### Gem Sinks Low

A gem sinks toward the head of a sad character and wobbles against the air. Its shadow grows on the nearby floor until a small lift carries it back up.

*observed · body · transition*<br>
Suggested methods — motion, distortion, shadows<br>
Controls — drop depth, wobble amount, shadow size

### Gem Shatter Haze

A diamond cracks into shards when a mood breaks and the pieces drift down onto the shoulders. They melt into a pale haze that fades to nothing above the character.

*designed · body · once*<br>
Suggested methods — fracture, particles, lighting<br>
Controls — crack count, shard spread, haze density

### Diamond Crowd Cluster

A cluster of mood diamonds hovers above a crowded party, each one a different colour. Tints blend where the gems overlap and paint a soft rainbow across the floor.

*observed · scene · sustained*<br>
Suggested methods — instancing, lighting, color<br>
Controls — cluster size, gem spacing, tint mix

### Linked Diamond Lattice

Mood diamonds link into a transparent lattice, so one gem bends the light passing through its neighbour. The whole grid shifts colour when someone in the room changes feeling.

*imagined · scene · sustained*<br>
Suggested methods — geometry, refraction, fields<br>
Controls — lattice scale, ray bend, grid depth

### Gems Fall Through Time

When a character's mood spikes, small diamonds fall like rain and pass through the glass of a window. Each one slows in mid-air and freezes to show its colour before it resumes falling.

*imagined · body · reactive*<br>
Suggested methods — particles, refraction, time<br>
Controls — rain rate, gem size, time slow

### Gem Inversion Pocket

Each diamond holds a tiny inverted room inside its facets, reflected in endless copies. The inner room flips its colours whenever the mood changes, leaving the outer gem untouched.

*imagined · object · loop*<br>
Suggested methods — depth, reflection, geometry<br>
Controls — inner depth, mirror flip, pocket size

## Thought Bubbles

Thought bubbles rise, fold and drift as pictures of what a character is imagining, remembering or planning.

### Bubble Rise Pop

A small cloud bubble lifts from a character's head and swells with a pale outline. Inside it a picture of a meal blooms, then the bubble pops into a ring of light.

*observed · body · once*<br>
Suggested methods — sprites, animation, trails<br>
Controls — rise speed, bubble size, pop radius

### Inset Picture Bubble

A bubble holds a window-sized picture of a room the character is imagining. Its edges stay soft and the picture slowly fades as their attention drifts away.

*observed · body · sustained*<br>
Suggested methods — masking, compositing, lighting<br>
Controls — frame scale, inset depth, edge softness

### Bubble Chain Trail

A string of small bubbles drifts from one character toward the next. Each link wobbles as it passes over a table and breaks loose to float away.

*observed · body · loop*<br>
Suggested methods — trails, particles, motion<br>
Controls — chain length, link spacing, drift speed

### Thought Burst Sparks

A thought bubble bursts into tiny sparks when the character is interrupted. The sparks scatter across the floor and each one lands as a faint glow that fades slowly.

*designed · body · once*<br>
Suggested methods — fracture, particles, lighting<br>
Controls — spark count, scatter radius, glow decay

### Memory Bubble Stack

Several bubbles stack behind a character, each showing an older memory in fainter colour. The oldest layer sits furthest back and blurs into the wall.

*inferred · body · sustained*<br>
Suggested methods — compositing, depth, color<br>
Controls — memory depth, layer count, dream tint

### Thought Mist Ribbons

Thoughts leave a character's head as coloured mist ribbons that twist toward whatever they are picturing. Each ribbon curls into a small figure of its subject and unravels when the thought fades.

*imagined · body · sustained*<br>
Suggested methods — ribbons, scattering, sdf<br>
Controls — mist twist, curl size, fade rate

### Thoughts Seep Into Walls

A thought bubble sinks into the wall beside a character and spreads as a pale stain. The stain drifts along the plaster and leaves a faint image that fades room by room.

*imagined · scene · transition*<br>
Suggested methods — fluids, displacement, fields<br>
Controls — seep spread, wall tint, fade time

### Idea Spark Lamp

An idea flares as a small spark above a head and sets a nearby desk lamp flickering. The flicker runs across the room before the lamp settles back to steady light.

*inferred · object · reactive*<br>
Suggested methods — lighting, color, time<br>
Controls — spark count, lamp hue, flash length

## Relationship Hearts

Hearts link characters through glowing threads, shared halos and tinted tokens that rise, tangle and fade with each bond.

### Heart Pop Above

A small red heart pops above a character after a shared laugh. It grows, wobbles and drifts upward until it dissolves into a few pale motes.

*observed · body · once*<br>
Suggested methods — sprites, animation, trails<br>
Controls — heart scale, rise height, fade time

### Heart Thread Pull

A thin glowing thread joins two characters across a room. It brightens as they stand closer and sags into slack when they move apart.

*designed · scene · sustained*<br>
Suggested methods — ribbons, fields, lighting<br>
Controls — thread width, sag depth, glow level

### Bond Halo Ring

Two characters standing close share a faint ring of warm light around both heads. The ring pulses in time with their breathing and dims when either one steps away.

*observed · body · loop*<br>
Suggested methods — lighting, color, shadows<br>
Controls — ring size, pulse rate, dim falloff

### Heart Knot Tangle

Several heart threads tangle into a knot when three characters argue in one room. Each strand strains tight until one snaps free and whips across the floor.

*inferred · scene · reactive*<br>
Suggested methods — ribbons, motion, geometry<br>
Controls — knot count, strain tight, snap speed

### Gold Seam Heart

A heart cracks along a fine line when a friendship sours. Gold seams grow out of the crack and knit the halves back together into a glowing scar.

*designed · body · transition*<br>
Suggested methods — fracture, growth, lighting<br>
Controls — crack line, seam gold, scar glow

### Shared Crowd Hearts

A crowd of hearts drifts above a party, each linked to a pair of dancers. Their colours stream toward the pairs who share the most warmth until the room glows in one tint.

*observed · scene · sustained*<br>
Suggested methods — instancing, color, particles<br>
Controls — cluster size, tint pull, warmth spread

### Heart Vines Climb

Heart threads grow from the floor of a shared house and climb the walls as living vines. Each vine blooms a heart when two characters meet, and the petals drift slowly to the floor.

*imagined · scene · loop*<br>
Suggested methods — growth, ribbons, procedural<br>
Controls — vine reach, bloom rate, petal fall

### Two Hearts Mirror Fold

Two hearts face each other on a mirrored plane and fold into one shape. Their reflections split apart and reknit with every shift of feeling between the pair.

*imagined · body · reactive*<br>
Suggested methods — reflection, geometry, refraction<br>
Controls — mirror angle, fold depth, split speed

## Career and Aging

Promotions, desk changes and aging-up transitions show a life moving through stages with stairs, lifts and visible time.

### Promotion Stair Glow

A shiny badge rises up a glowing staircase and lights each step in turn. The top step flares as the badge settles onto a brass plinth.

*observed · object · once*<br>
Suggested methods — lighting, motion, animation<br>
Controls — step count, glow speed, plinth flare

### Nameplate Slide Swap

An old nameplate slides out of a wooden desk and a brighter one slides in. Its letters are cast as tiny raised dots that catch the light as they settle.

*observed · object · transition*<br>
Suggested methods — typography, motion, lighting<br>
Controls — slide speed, letter glint, plate gap

### Office Lift Climb

A lift car climbs a tall office tower past lit floors, each window showing a small desk. Shadows slide down the shaft as the car rises toward the top floor.

*observed · scene · sustained*<br>
Suggested methods — motion, depth, shadows<br>
Controls — lift speed, floor glow, shaft shadow

### Promotion Confetti Burst

Paper confetti bursts from a desk drawer when a promotion lands. The flakes swirl up through the office light and settle in sloping drifts on the carpet.

*observed · scene · once*<br>
Suggested methods — particles, motion, color<br>
Controls — burst count, drift speed, carpet settle

### Age Up Cross-Fade

A young face dissolves into an older one in a soft cross-fade over three seconds. Faint lines of age appear along the skin while the hair brightens toward silver.

*designed · body · transition*<br>
Suggested methods — compositing, depth, time<br>
Controls — fade length, line depth, hair silver

### Growth Spurt Pulse

A child stretches taller in a short pulse, every limb lengthening in the same breath. The clothes lift with them until the outfit fits the new height.

*observed · body · loop*<br>
Suggested methods — geometry, animation, motion<br>
Controls — stretch rate, limb count, clothing lift

### Calendar Pages Turn

Calendar pages flip over one after another, faster and faster, on a wall of a family house. The last page stops on a new year and the light in the room turns warmer.

*observed · scene · once*<br>
Suggested methods — motion, typography, time<br>
Controls — page speed, year stop, room warmth

### Life Years as Rings

A character's years grow outward as thin rings around them, like a tree trunk seen from above. Each new ring takes the colour of the season it was lived in and slowly thickens.

*imagined · body · sustained*<br>
Suggested methods — geometry, depth, color<br>
Controls — ring count, season tint, ring thickness

## Neighbourhood Views

Wide camera views of streets and houses turn day, night and the lives inside into readable pictures of a whole block.

### Dollhouse Street Pan

A camera glides along a row of houses and peels their roofs away one by one. Each house reveals a lit room where small figures move through the day.

*observed · landscape · sustained*<br>
Suggested methods — camera, depth, lighting<br>
Controls — pan speed, roof peel, window count

### Night Window Constellation

At night every lit window on the block flickers on in turn. Together the squares form a constellation that rearranges whenever a room goes dark.

*observed · landscape · loop*<br>
Suggested methods — sprites, lighting, shadows<br>
Controls — window density, flicker rate, dark spread

### Sunrise Rooftop Glow

The first sunlight slides across the rooftops and warms the tiles one row at a time. Chimney shadows stretch across the street and shrink as the sun climbs.

*observed · landscape · transition*<br>
Suggested methods — lighting, color, depth<br>
Controls — sun angle, tile warmth, shadow length

### Neighbourhood Seen From Orbit

The camera drops from orbit through a veil of cloud and sharpens into a tight street of roofs. Lit windows glow through the haze until the zoom ends on a single kitchen.

*designed · planetary · transition*<br>
Suggested methods — camera, depth, lighting<br>
Controls — zoom speed, ground glow, cloud cover

### Rain Over the Block

Rain begins on the block and gathers in gutters that run into the drains. Puddles bloom along the pavement and mirror each lit window until the rain thins out.

*observed · landscape · reactive*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — rain density, gutter flow, puddle bloom

### Lamps Switch On in Waves

Street lamps come on in a rolling wave, one block at a time, as dusk settles over the neighbourhood. Each lamp brightens with a small warm halo that fades into the next.

*designed · landscape · transition*<br>
Suggested methods — lighting, animation, time<br>
Controls — wave speed, halo size, dusk length

### Block Folded Into a Map

The whole block folds up like a paper map, creasing along its streets until one house stays visible. Then the folds open again and every window lights up at once.

*imagined · landscape · transition*<br>
Suggested methods — geometry, displacement, depth<br>
Controls — fold count, crease depth, unfold speed

### Houses Seen Through Time

Every house on the street shows its past and future layers at once, stacked like transparent slides. The camera drifts through the stack and each layer fades to a different season.

*imagined · landscape · loop*<br>
Suggested methods — depth, time, color<br>
Controls — layer count, season shift, slide spacing
