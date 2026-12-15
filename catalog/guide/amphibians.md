[All domains](../README.md) · [Source data](../domains/amphibians.json) · [Contribution guide](../../CONTRIBUTING.md)

# Frogs, Salamanders and Amphibians

Amphibian bodies change from gilled larvae to lunged adults, carrying color, sound and regrowth in skin and throats.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Tadpole to Frog](#tadpole-to-frog)
- [Chorus and Vocal Sacs](#chorus-and-vocal-sacs)
- [Poison Dart Colours](#poison-dart-colours)
- [Glass Frog Transparency](#glass-frog-transparency)
- [Axolotl Regrowth](#axolotl-regrowth)
- [Salamanders in Streams](#salamanders-in-streams)
- [Toad Tongues](#toad-tongues)
- [Rain Migrations](#rain-migrations)

## Tadpole to Frog

Watch a larva grow legs, lose its tail and move from water to land through visible stages.

### Gill Fade

Feathery external gills shrink from the tadpole's head as the skin thickens over them. The tail fins drain of color and the body turns a pale wet green.

*observed · object · transition*<br>
Suggested methods — animation, color, texture<br>
Controls — gill count, fade speed

### Hind Legs Unfold

Two small buds push out from the tadpole's rear and bend at the knee. Each leg stretches out, then folds tight against the flank as the swimming tail slows.

*observed · body · transition*<br>
Suggested methods — meshes, animation, geometry<br>
Controls — bud length, kink angle

### Tail Absorbed

The tail fin thins from its tip inward as its tissue is drawn back into the body. Each vanishing ribbon leaves a clean outline of skin where the fin used to be.

*observed · object · once*<br>
Suggested methods — ribbons, masking<br>
Controls — taper speed, fin width

### Lungs Inflate

At the surface the froglet gulps a bubble and its chest bulges as air fills a pair of pale sacs. Beneath the skin a dark gill slit closes while the wet lungs glow into view.

*inferred · body · once*<br>
Suggested methods — volumes, fluids, lighting<br>
Controls — gulp size, lung fill

### Tadpole Ring

A school of tadpoles links tail to head and forms a spinning ring above the pond. Each time a leg bud appears in the loop, that tadpole breaks away and leaps onto a lily pad.

*imagined · scene · loop*<br>
Suggested methods — instancing, motion, fields<br>
Controls — school size, ring radius

### Rewind Pane

A frog on a wet pane plays its leap backward, folding its legs into tail fins until a tadpole slides back into the water. Ripples in the glass then smooth flat.

*imagined · object · transition*<br>
Suggested methods — animation, time, refraction<br>
Controls — rewind speed, pane thickness

### Shore Climb

A froglet crosses a shallow shore, leaving the water as its wet body dries in warm sun. Each hop lifts it higher up the pebbles until the pond is only a distant shine.

*observed · landscape · sustained*<br>
Suggested methods — depth, lighting, motion<br>
Controls — shore slope, climb rate

### Hatchling Pool

Thousands of tadpoles hatch from a clear jelly mass in a shallow puddle. They spread across the water in loose clumps that shift and reform as they swim.

*observed · scene · loop*<br>
Suggested methods — particles, fluids, instancing<br>
Controls — egg count, drift speed

## Chorus and Vocal Sacs

Hear how throat sacs inflate, pulse and turn one call into a shared wave across a marsh.

### Throat Balloon

A male frog sings and his throat swells into a pale translucent balloon. Light passes through the thin sac and glows yellow until the note ends and the air rushes out.

*observed · body · reactive*<br>
Suggested methods — volumes, animation, lighting<br>
Controls — sac radius, pulse rate

### Call Wave Across Pond

Each croak sends a faint ring of ripples across the marsh surface. Neighbors answer in turn, so a single flicker of sound runs from pond to pond like a shimmer.

*observed · landscape · sustained*<br>
Suggested methods — fields, distortion, depth<br>
Controls — wave speed, ring spacing

### Choir Map Overlay

A night-vision map of a marsh lights up each singer as a small colored disc. The discs brighten and fade in a rolling pattern as the chorus moves from one bank to the other.

*inferred · landscape · sustained*<br>
Suggested methods — data, color, depth<br>
Controls — pitch bands, call density

### Standing Calls

Two frogs answer from opposite banks and their sound rings meet over the water. Where the rings cross they form a still pattern of bright crests that breathes with each call.

*observed · scene · loop*<br>
Suggested methods — fields, fluids, lighting<br>
Controls — call gap, ring count

### Call Bars Rise

A row of vertical bars sits beneath each frog's name on a dark screen. Every croak lifts the bars, then they fall back one at a time, leaving the loudest bar hanging last.

*designed · screen · reactive*<br>
Suggested methods — audio, geometry, color<br>
Controls — bar count, decay time

### Croak Seeds

Each croak leaves a pale seed that hangs above the pond like a bead. Over the next minute the seed unfurls into a reed shaped like a singing throat.

*imagined · landscape · transition*<br>
Suggested methods — particles, growth, lighting<br>
Controls — seed size, growth rate

### Valley Throat

Across a whole valley a faint translucent dome swells and sinks with every note the chorus sings. Mist inside the dome brightens and drifts outward like breath in winter air.

*imagined · landscape · loop*<br>
Suggested methods — volumes, lighting, motion<br>
Controls — dome radius, pulse rate

### Hand-off Circle

Eight frogs call in a rough circle and the sound passes clockwise, each throat flaring in turn. The last flare meets the first singer, who answers as the circle starts again.

*observed · scene · once*<br>
Suggested methods — animation, motion, lighting<br>
Controls — frog count, pass speed

## Poison Dart Colours

Follow warning colours across tiny skins, from bright pigment bands to the signals they send to predators.

### Warning Stripe Flash

A small frog spreads its skin fold and a bright red band lights up along its flank. A predator's shadow passes overhead and the band dims into a darker, calmer stripe.

*observed · body · reactive*<br>
Suggested methods — color, texture, lighting<br>
Controls — band width, flash rate

### Gland Beads

A close view shows glands along the frog's back swelling into bright yellow beads. Each bead splits and leaves a thin film of pale fluid spread across the skin.

*observed · micro · once*<br>
Suggested methods — particles, decals, color<br>
Controls — bead size, bead count

### Pigment Mosaic Shift

A frog's blue and black mosaic slowly drifts into a new pattern across its back. Tiles near the head change first and roll backward in a slow wave.

*inferred · object · sustained*<br>
Suggested methods — texture, color, masking<br>
Controls — tile size, shift rate

### Dart Frog Hue Map

A screen lists dart frog species as colored nodes linked by shared warning hues. Hovering over one node lights up every species that uses the same red and black pattern.

*designed · screen · sustained*<br>
Suggested methods — data, color, geometry<br>
Controls — node size, hue steps

### Mimic Swap

Two frogs of different species sit on a leaf, each with its own palette. Over several frames their edge colors trade places until both wear the same warning stripe.

*inferred · scene · transition*<br>
Suggested methods — color, texture, masking<br>
Controls — palette shift, edge width

### Predator Eye Filter

A predator's vision tints the forest floor and lights each dart frog with a bright halo. Every halo flickers in rhythm with a warning pulse that travels through the leaf litter.

*imagined · scene · loop*<br>
Suggested methods — color, depth, refraction<br>
Controls — hue shift, halo width

### Living Poison Lattice

A lattice of hexagonal scales covers an entire canopy, each cell glowing red or blue. Pulses race across the lattice whenever a predator's shadow crosses a single cell.

*imagined · abstract · loop*<br>
Suggested methods — geometry, color, procedural<br>
Controls — cell count, pulse rate

### Fade to Camouflage

As a frog settles on mossy bark, its bright pattern drains toward muted greens and browns. Only a single yellow speck stays lit on the lower leg.

*observed · body · transition*<br>
Suggested methods — color, texture, masking<br>
Controls — fade time, patch count

## Glass Frog Transparency

Watch skin, organs and blood show through a translucent body, and how that clarity shifts with each breath.

### Belly Window

Under a pale green belly, a heart beats inside a dark red window. The surrounding organs appear as soft shapes that shift as the chest rises and falls.

*observed · object · sustained*<br>
Suggested methods — refraction, lighting, depth<br>
Controls — skin clarity, heart glow

### Heartbeat Through Skin

A glass frog's heart pulses, and each beat brightens the vessels nearest to it. The light fades between beats, leaving the skin looking almost empty.

*observed · body · loop*<br>
Suggested methods — animation, lighting, volumes<br>
Controls — pulse rate, vessel count

### Vessel Tree

Thin blood vessels spread across the transparent skin like branches on frosted glass. Bright red pulses race along the largest vessel and fade at each fork.

*inferred · micro · sustained*<br>
Suggested methods — fluids, texture, scattering<br>
Controls — vessel width, flow rate

### Gut Shadows

Dark shapes of the stomach and intestines sit beneath the skin and slide when the frog moves. Their edges blur as the light passes through a thin layer of fluid.

*inferred · object · loop*<br>
Suggested methods — shadows, refraction, depth<br>
Controls — gut length, shadow softness

### Leaf Underside Vision

A glass frog clings to the underside of a leaf and almost vanishes against the sky. Only the outlines of its eyes and bones remain visible against the bright gap.

*observed · scene · sustained*<br>
Suggested methods — lighting, masking, depth<br>
Controls — leaf gap, glow radius

### Clear Skin Fade

A frog's skin clouds from clear to milky white as it settles and grows warm. Its outline reappears in a soft band as the clouding spreads across the back.

*observed · body · transition*<br>
Suggested methods — refraction, color, masking<br>
Controls — fade rate, skin thickness

### Clear Lens Gallery

Several glass frogs sit in one picture stacked at different depths. Each one slides into sharp focus as the cursor moves across it, and its neighbors blur.

*designed · screen · reactive*<br>
Suggested methods — depth, refraction, compositing<br>
Controls — stack count, clarity level

### Transparent Forest

Every tree in a misty forest turns clear like a glass frog, showing sap channels glowing in the light. Breezes sway the trunks and bright veins flicker between them.

*imagined · landscape · loop*<br>
Suggested methods — refraction, lighting, depth<br>
Controls — tree count, clarity gradient

## Axolotl Regrowth

See how a salamander rebuilds lost limbs, gills and tissue in stages, from a sealed wound to a working part.

### Limb Bud Return

After a leg is cut, a small pale cap of skin forms over the stump. Over days a bud emerges and lengthens into a new limb with tiny toe-like tips.

*observed · body · transition*<br>
Suggested methods — growth, animation, texture<br>
Controls — bud size, regrow speed

### Gill Frond Regrowth

Feathery gill stalks sprout from a pink root at the side of the head. Each stalk unfurls, lengthens and splits into thin red threads that wave in the water.

*observed · object · sustained*<br>
Suggested methods — growth, ribbons, lighting<br>
Controls — gill count, frond length

### Regrowth Scaffold

A thin white lattice appears where a limb once was, marking the future bones. Its pale rods thicken and crosslink until the scaffold is wrapped in new tissue.

*inferred · body · sustained*<br>
Suggested methods — geometry, growth, lighting<br>
Controls — scaffold width, node spacing

### Lens Rebuild

A damaged eye lens is removed and the iris edge curls inward. Over several days a small clear disc forms from that edge and grows until it fills the pupil.

*observed · micro · once*<br>
Suggested methods — growth, refraction, color<br>
Controls — lens size, clear time

### Tail Blastema

A close view of a regrowing tail shows pale cells gathering at the cut. Each cell divides and spreads into a neat row that forms the first ridge of new spine.

*inferred · micro · sustained*<br>
Suggested methods — growth, texture, color<br>
Controls — cell density, clump size

### Stone Limb Bloom

A cut stone statue of a salamander sprouts a pale limb in a single breath. The new limb fades from translucent blue to the warm tan of the surrounding stone.

*imagined · object · once*<br>
Suggested methods — growth, lighting, color<br>
Controls — bloom rate, stone hardness

### Mended Pond

A drained pond grows its banks back as a salamander crawls across cracked clay. Each footprint sends out a wave of green shoots that knit the cracks shut behind it.

*imagined · landscape · transition*<br>
Suggested methods — growth, fields, refraction<br>
Controls — pond size, heal speed

### Repair Diagram

A diagram of a salamander's limb draws itself in layers, one new tissue ring at a time. Each ring gets a label, and the finished limb holds its labels in place.

*designed · screen · once*<br>
Suggested methods — geometry, typography, growth<br>
Controls — layer count, draw speed

## Salamanders in Streams

Follow salamanders through cool water, where wet skin, slow currents and rock shelters shape how they move.

### Current Hug

A salamander presses its body flat against a stone while water rushes over its back. The tail slips sideways and the current bends around its flanks in a smooth curve.

*observed · body · sustained*<br>
Suggested methods — fluids, motion, refraction<br>
Controls — flatness, flow speed

### Ledge Shelter

Under a rock ledge a salamander rests with its head in the cool stream. Sunlight flickers across the surface above and ripple shadows slide over the mossy stones below.

*observed · scene · once*<br>
Suggested methods — fluids, shadows, lighting<br>
Controls — ledge depth, light flicker

### Sediment Plume

A salamander's sudden turn stirs fine sand from the streambed into a brown plume. The plume drifts downstream and thins to a faint thread before the water clears.

*inferred · scene · reactive*<br>
Suggested methods — particles, fluids, trails<br>
Controls — sediment density, wake length

### Gill Flutter

Feathery gills on a larval salamander fan out in the moving water. Each gill lifts and folds like a tiny oar, pushing water toward the mouth.

*observed · body · loop*<br>
Suggested methods — ribbons, fluids, animation<br>
Controls — gill length, flutter rate

### Egg Strand

A jelly-like egg strand hangs from a submerged twig and sways with the current. Each egg holds a dark speck that turns slowly inside its clear shell as the water warms.

*observed · object · sustained*<br>
Suggested methods — ribbons, fluids, lighting<br>
Controls — strand count, sway speed

### River Spine

A stream turns into a glowing salamander spine that ripples down the valley floor. Each vertebra pulses as water passes, leaving a bright trail along the banks.

*imagined · landscape · loop*<br>
Suggested methods — fluids, lighting, geometry<br>
Controls — ridge count, flow speed

### Water Skin Crawl

A salamander's skin becomes a thin mirror of water, letting it leave a stream and crawl up a bank. Its reflection stays in the water and slips with the current as the body rises.

*imagined · body · transition*<br>
Suggested methods — fluids, refraction, masking<br>
Controls — skin depth, swim speed

### Stream Survey Map

A stream map lights up each salamander sighting as a glowing node. Flow arrows swell around the node, showing how the current bends past each rock.

*designed · screen · reactive*<br>
Suggested methods — data, lighting, geometry<br>
Controls — ripple scale, flow density

## Toad Tongues

Watch a sticky tongue unroll, catch prey and retract, and see how the eyes and throat help the strike.

### Sticky Tongue Flick

A toad's tongue leaves its mouth as a flat pink ribbon and lands on a fly. The sticky tip wraps the insect before the tongue snaps back inside the jaw.

*observed · body · once*<br>
Suggested methods — ribbons, motion, lighting<br>
Controls — tongue length, flick speed

### Eye Push

As the tongue strikes, the toad's eyes sink into its head and press the food down. The eyes rise back into view as the throat swallows.

*observed · body · once*<br>
Suggested methods — animation, motion, depth<br>
Controls — eye drop, push speed

### Tongue Dew

A tongue tip touches a bead of water and picks up a thin sheet of sticky fluid. Tiny droplets hang from the tip and catch sunlight as it retracts.

*observed · micro · once*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — drop count, glint size

### Lunge Shadow

A toad lunges at a moth and the shadow of its tongue stretches across the leaf before the tongue appears. The moth's wing shadow flickers, then goes still.

*inferred · scene · once*<br>
Suggested methods — shadows, motion, depth<br>
Controls — shadow length, strike speed

### Night Hunt Beam

A beam of light sweeps across a wet path where toads sit still in the dark. Each time the light crosses a toad, its tongue shoots out and the beam jumps to the next.

*observed · scene · loop*<br>
Suggested methods — lighting, depth, fields<br>
Controls — beam width, hunt rate

### Tongue Rope Bridge

A toad's tongue unspools across a gorge and bunches into a rope bridge. Insects cross the rope in a line until it rolls back and the gorge is empty again.

*imagined · landscape · transition*<br>
Suggested methods — ribbons, geometry, motion<br>
Controls — rope count, span width

### Tongue Anemone

A pink anemone blooms on a pond rock, its tendrils tipped like toad tongues. Each tendril flicks outward on a short timer and catches floating seeds that stick to its tips.

*imagined · object · loop*<br>
Suggested methods — ribbons, growth, lighting<br>
Controls — tendril count, pulse rate

### Strike Timeline

A timeline shows a toad's strike in slow motion, its tongue path drawn as a thin ribbon above a row of frames. Scrubbing the timeline replays each frame at a chosen speed.

*designed · screen · sustained*<br>
Suggested methods — typography, motion, geometry<br>
Controls — frame count, strike speed

## Rain Migrations

Trace mass journeys triggered by rain, from crossings on wet roads to pond-bound waves that fill the night.

### Road Crossing Wave

After a warm rain, small dark shapes cross a wet road in a steady flow. Headlight beams catch their slick backs, and the line bunches at the curb.

*observed · landscape · sustained*<br>
Suggested methods — motion, lighting, texture<br>
Controls — crossing density, slick sheen

### Puddle Gate

A roadside puddle stays still until the first traveler touches its edge. Each new arrival adds a ring of ripples that crosses the water and fades at the far bank.

*observed · scene · reactive*<br>
Suggested methods — fluids, reflection, lighting<br>
Controls — puddle size, ring spacing

### Rain Streak Shadows

Falling rain streaks across a dark road as small shadows bounce on the wet asphalt. Each shadow pauses, then hops ahead when a new drop lands beside it.

*observed · scene · loop*<br>
Suggested methods — particles, shadows, depth<br>
Controls — drop density, shadow length

### Migration Route Map

A map draws each migration route as a line that thickens with every rain wave. Intersections glow where routes cross, and the lines fade once the rain ends.

*designed · screen · sustained*<br>
Suggested methods — data, geometry, color<br>
Controls — route count, line width

### Pond Tide

The first pond fills with a dense tide of travelers arriving within an hour of rain. Surface ripples from the new arrivals meet and form a loose lattice of rings.

*observed · landscape · once*<br>
Suggested methods — fluids, fields, motion<br>
Controls — pond depth, wave count

### Culvert Funnel

A culvert under a road funnels the crossing into a narrow stream of bodies. Beyond the gap the travelers spread out again on the far bank as the sky clears.

*inferred · scene · transition*<br>
Suggested methods — fluids, masking, depth<br>
Controls — culvert width, spread speed

### Thunder Tide Map

A storm front sweeps across a whole continent, and every marsh lights up as the rain arrives. The lights ripple outward, sink in dry valleys and rise again with the next wet front.

*imagined · planetary · loop*<br>
Suggested methods — fields, lighting, geometry<br>
Controls — wave period, front width

### Flooded Walkway

A dry sidewalk slowly fills with rain until it becomes a stair of shallow pools. Travelers climb each pool in turn, leaving the flooded street as a glowing set of steps.

*imagined · scene · transition*<br>
Suggested methods — reflection, geometry, lighting<br>
Controls — walkway width, flood depth
