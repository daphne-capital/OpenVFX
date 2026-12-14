[All domains](../README.md) · [Source data](../domains/platformers.json) · [Contribution guide](../../CONTRIBUTING.md)

# Platformer Game Feel

Short, readable movement effects that make jumps, landings, pickups and checkpoints feel physical and responsive in side-scrolling play.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Takeoff and Touchdown](#takeoff-and-touchdown)
- [Wall Slides](#wall-slides)
- [Double-Jump Bursts](#double-jump-bursts)
- [Springs and Bounce Pads](#springs-and-bounce-pads)
- [Coin Pickups](#coin-pickups)
- [Crumbling Platforms](#crumbling-platforms)
- [Checkpoint Flags](#checkpoint-flags)
- [Imagined Movement Abilities](#imagined-movement-abilities)

## Takeoff and Touchdown

Squash, stretch, dust and recoil that make each jump and landing read as weight meeting a surface.

### Crouch Before Launch

At the press of the jump button, a small figure sinks into a wide flat crouch. The body stretches tall for a few frames as it leaves the ledge, then returns to its usual shape near the top.

*observed · body · once*<br>
Suggested methods — animation, displacement<br>
Controls — crouch depth, rebound speed

### Long Limbs in Freefall

Once the figure leaves the ground and starts to fall, its limbs elongate and its outline thins into a tall narrow column. The column rounds back into a normal shape as the fall begins to slow.

*designed · body · sustained*<br>
Suggested methods — animation, motion<br>
Controls — fall stretch, fall speed

### Ring of Dust at Touchdown

A boot lands on packed earth and throws a short ring of grains outward in every direction. The ring spreads across the ground, thins at its edge and dissolves before it reaches the foot's shadow.

*observed · body · once*<br>
Suggested methods — particles, volumes<br>
Controls — puff radius, grain count

### Hard Landing Scatter

A small drop from a low step leaves only a faint scatter of specks on the surface. A longer fall throws a broad cloud that rolls outward and hangs above the ground for a moment.

*designed · body · reactive*<br>
Suggested methods — particles, displacement<br>
Controls — impact threshold, puff scale

### Heel Skid Trail

Once the figure skids to a stop on a dusty slope, a pale streak of grit remains behind each heel. The streaks lighten and feather out at their far ends as the slide slows and the dust settles.

*observed · body · sustained*<br>
Suggested methods — decals, particles<br>
Controls — skid length, trail fade

### Splash on the Puddle

A figure drops into a shallow puddle and a crown of water rises around the point of impact. Individual droplets fly sideways, hang briefly against the pale wall and fall back as rings across the surface.

*observed · object · once*<br>
Suggested methods — fluids, particles<br>
Controls — splash height, drop count

### Stone Floor Shockwave

A heavy landing sends a faint ring through a stone floor, bending the grout lines as it travels outward. The ring fades near the walls and the tiles return flat to their original positions.

*designed · scene · once*<br>
Suggested methods — displacement, distortion<br>
Controls — wave speed, ground ring

### Dust Carried by Breeze

A landing puff drifts across a grassy field in a soft plume. An invisible wind field carries the grains sideways until they gather into a single thin band hovering just above the grass.

*inferred · scene · transition*<br>
Suggested methods — particles, fields<br>
Controls — gust strength, settle time

## Wall Slides

Friction, scuffs and clinging motion that show a body pressing against a vertical surface and sliding down it.

### Scuffs on the Wall

A figure presses against a rough brick wall and slides slowly downward. Pale scuffs and grit trail along the path as a dotted line that fades after a few seconds.

*observed · body · sustained*<br>
Suggested methods — decals, particles<br>
Controls — slide speed, scuff density

### Scarf Flutter on Slide

A loose scarf streams upward behind a figure sliding down a wall. The cloth flutters in quick waves and falls flat once the slide ends and the figure reaches the ground.

*designed · body · sustained*<br>
Suggested methods — meshes, displacement<br>
Controls — cloth lift, flutter rate

### Ledge Grip Flash

Catching the top of a wall produces a brief pale flash at the fingertips and a bright outline along the ledge. The outline fades after the figure pulls up and the marks on the wall go dark again.

*designed · body · once*<br>
Suggested methods — lighting, decals<br>
Controls — grip glow, hold time

### Wall Tread Dust Arcs

A figure runs along a wall in short rhythmic bursts, and each step leaves a small curved trail of sparkling dust. The arcs repeat on a steady beat and each one fades as the next appears higher on the surface.

*designed · body · loop*<br>
Suggested methods — particles, trails<br>
Controls — tread rate, arc length

### Silhouette Slips Through Plaster

A figure slides into a painted wall and only its outline stays visible through the plaster. The outline splits into flat color layers that drift past each other until the wall closes smooth again behind it.

*imagined · scene · transition*<br>
Suggested methods — masking, compositing<br>
Controls — slip depth, edge fade

### Pressure Lines on the Wall

A model of the air pushed aside by a sliding body appears as curved lines bulging out from the wall. The lines bend around the silhouette and drift outward, fading into the open space behind the figure.

*inferred · scene · sustained*<br>
Suggested methods — fields, distortion<br>
Controls — pressure width, flow speed

### Bounce Corridor Stroke

When a figure bounces between two facing walls, a bright diagonal stroke joins the corners and deepens in color with each bounce. The stroke softens into a faint zigzag once the bouncing stops.

*designed · scene · reactive*<br>
Suggested methods — trails, color<br>
Controls — corner angle, mark brightness

### Plaster Flake Crack

A hand brushes an old plaster wall and a crack races outward from the contact point. Thin flakes pop off along the line and fall gently, exposing a pale patch of brick beneath.

*observed · object · once*<br>
Suggested methods — fracture, particles<br>
Controls — crack count, flake size

## Double-Jump Bursts

Airborne second pushes that release rings, feathers and light, each with its own shape and rhythm.

### Second Push Air Ring

A figure pushes off the air a second time and a pale ring of disturbed air ripples outward from the feet. Light grains caught in the ring spread and thin until the space is clear again.

*observed · body · once*<br>
Suggested methods — volumes, particles<br>
Controls — ring radius, grain count

### Feather Fan Burst

A second jump releases a fan of white feathers that spin outward and catch the light before drifting down. Each feather turns at its own speed, so the fan opens wider for a moment before it dims.

*designed · body · once*<br>
Suggested methods — particles, animation<br>
Controls — feather count, burst spread

### Fork of Light Underfoot

A quick double tap of the jump button draws a bright fork of light beneath the feet. The fork flickers twice, branches into thin tendrils and fades before the figure reaches the peak of the second jump.

*designed · body · once*<br>
Suggested methods — lighting, trails<br>
Controls — fork count, fade speed

### Shadow Snap Below

Each time the figure jumps again, its shadow on the ground rushes out beneath it and then shrinks back. A faint ghost of the shadow stays behind at each peak of the jump and fades on a steady beat.

*designed · scene · loop*<br>
Suggested methods — shadows, depth<br>
Controls — shadow offset, stretch amount

### Soap Bubble Pop

A soap-like bubble forms around the figure at the second jump and then pops in a fine spray of drops. Each droplet is thrown in a different direction and they fall back toward the bottom edge of the frame.

*designed · object · once*<br>
Suggested methods — particles, depth<br>
Controls — bubble size, pop count

### Hoops of Light

A second jump draws a stack of glowing hoops out of the air beneath the feet, each one smaller than the last. The figure rises through them and the hoops break into motes as it reaches the peak.

*imagined · body · once*<br>
Suggested methods — geometry, lighting<br>
Controls — hoop count, hoop spacing

### Folded Wings of Light

At the second jump, a pair of translucent trails unfurls from the shoulders like folded wings. The figure beats them once and they shrink into a thin stream of light that spirals down toward the ground.

*imagined · body · once*<br>
Suggested methods — ribbons, trails<br>
Controls — wing length, trail glow

### Time Notch at the Peak

At the peak of a second jump, dust hangs motionless inside a bright bubble around the figure while the outer world keeps moving. The bubble tightens and releases, letting every held particle drop at once.

*imagined · scene · transition*<br>
Suggested methods — time, depth<br>
Controls — notch depth, return speed

## Springs and Bounce Pads

Compression, rebound and launch shapes that show stored energy leaving a spring or soft pad.

### Coil Compression Stack

A metal spring under a platform squeezes into a tight stack of rings as weight lands on it. When the load lifts, the coils snap back to full height and a ripple travels up the stack.

*observed · object · once*<br>
Suggested methods — animation, geometry<br>
Controls — coil count, compression depth

### Pad Dimple Ripple

Stepping on a soft bounce pad pushes a dimple into its surface and sends pale ripples across the fabric. The ripples reach the pad's edge, return inward and fade just as the figure rises from it.

*designed · object · reactive*<br>
Suggested methods — displacement, lighting<br>
Controls — dimple depth, ripple width

### Column of Launch Light

A spring pad releases a tall column of light that carries the figure upward through the air. The column narrows toward its top and breaks into drifting motes as the figure begins to fall.

*designed · scene · once*<br>
Suggested methods — lighting, volumes<br>
Controls — column height, column width

### Accordion Platform Wave

A row of bellows-like panels pumps up and down under a steady load. Each panel expands and folds in turn, sending a slow wave from one end of the platform to the other and back.

*observed · object · loop*<br>
Suggested methods — geometry, animation<br>
Controls — pleat count, pump rate

### Striped Pad Flash

A striped bounce pad flashes its stripes outward from the point of impact on every bounce. The bright stripes march to the rim and fade back into the pad's usual colors.

*designed · object · reactive*<br>
Suggested methods — texture, lighting<br>
Controls — stripe count, flash speed

### Net Wave Field

A large net stretched between two posts sways in waves when a jumper lands in its center. The waves travel to the edges, bounce back and settle into a shallow bowl that rocks gently in place.

*observed · scene · loop*<br>
Suggested methods — fields, displacement<br>
Controls — surface width, wave period

### Spring Unwinds into Hoppers

A worn spring breaks along a seam and its coils unwind into a row of tiny loops. The loops hop across the floor in a trail, and each one stops at a different wall.

*imagined · object · once*<br>
Suggested methods — fracture, particles<br>
Controls — coil count, tear speed

### Glowing Bounce Lattice

Each bounce on a field of pads draws a thin thread of light from the impact point into the air. The threads link into a glowing lattice that dims and returns to the bare floor once the figure stops.

*imagined · scene · transition*<br>
Suggested methods — feedback, geometry<br>
Controls — thread count, lattice fade

## Coin Pickups

Spinning, gliding and bursting reactions that mark a collected coin without cluttering the scene.

### Coin Spin Flash

A coin spins in place and flashes bright each time its face turns toward the viewer. The flashes grow, then dim, and the spin slows until the coin settles flat with a thin shadow along its edge.

*designed · object · once*<br>
Suggested methods — animation, lighting<br>
Controls — spin count, flash width

### Pull Trail Toward Hand

A nearby coin is drawn toward a figure along a curved trail of pale light. As it arrives, the trail shortens to nothing and the coin disappears in a small burst at the figure's hand.

*designed · object · transition*<br>
Suggested methods — trails, motion<br>
Controls — pull speed, trail length

### Shard Ring on Pickup

A collected coin bursts into a ring of bright shards that expands at the spot where it was picked up. The shards shrink and fall in slow arcs, leaving one glint behind before the whole ring fades out.

*designed · screen · once*<br>
Suggested methods — particles, lighting<br>
Controls — ring size, shard count

### Rising Number Stack

Each pickup lifts a small number from the coin's position, grows it briefly and floats it upward before it fades. Several numbers collected in a row stack into a neat vertical column above the spot.

*designed · screen · once*<br>
Suggested methods — typography, motion<br>
Controls — pop size, rise height

### Ledge Coin Ticker

Coins sit in a row along a ledge and light up one by one as the figure runs past. Each coin ticks once and dims, and the row goes dark again after the last coin has blinked.

*designed · scene · loop*<br>
Suggested methods — instancing, motion<br>
Controls — coin count, tick speed

### Glint Sweep on a Stack

A stack of coins on a table catches a light source, and a bright glint slides across each face. As the light moves, glints pass from coin to coin and leave the surface dark between passes.

*observed · object · sustained*<br>
Suggested methods — lighting, reflection<br>
Controls — glint rate, sweep angle

### Liquid Gold Star

A collected coin melts into a bead of liquid gold that splashes upward in a crown. The crown falls back into the shape of a small star and settles on the floor, where it glints once before going still.

*imagined · object · once*<br>
Suggested methods — fluids, particles<br>
Controls — bead count, splash height

### Pocket Glow Refill

Each coin a figure collects pulls light inward toward a pocket at its chest. The glow builds into a warm fill that spreads through the outline of the body and leaves the figure bright for a moment.

*imagined · body · transition*<br>
Suggested methods — lighting, compositing<br>
Controls — glow radius, fill speed

## Crumbling Platforms

Cracks, dust and collapse that give an unstable ledge a clear warning before it gives way.

### Cracks from Under the Feet

A stone ledge takes a figure's weight and a thin crack runs out from beneath its feet. The crack forks in two directions and widens until the surface splits cleanly along the new lines.

*observed · object · once*<br>
Suggested methods — fracture, decals<br>
Controls — crack speed, crack count

### Tile Drop Cascade

Square tiles break free in a wave that begins under the figure's heel and runs outward from the center. Each tile drops at its own moment and turns slightly as it passes the row beneath.

*observed · scene · once*<br>
Suggested methods — fracture, motion<br>
Controls — tile size, drop delay

### Dust Curtain on Collapse

When a weakened slab gives way, a broad curtain of pale dust billows up and drifts sideways over the gap. The curtain thins and reveals the empty space where the slab used to be.

*observed · scene · once*<br>
Suggested methods — particles, volumes<br>
Controls — dust height, collapse delay

### Warning Shake Before Break

A ledge rattles as weight settles on it, shifting in quick side-to-side jitters. The jitter grows until the platform sinks a little and the first chunk of stone breaks away.

*designed · object · transition*<br>
Suggested methods — displacement, time<br>
Controls — shake amplitude, warning time

### Vines Knit the Gap

After a crumbling ledge falls, green vines sprout from the broken edges and stitch the stones together. The vines close the gaps in a few seconds and the platform stands whole again.

*imagined · scene · transition*<br>
Suggested methods — growth, fields<br>
Controls — regrow speed, vine count

### Ghost Outline of Fallen Ledge

A platform that has fallen leaves a faint dotted outline where it once stood. The outline pulses at a slow, steady rhythm and brightens whenever the figure stands close to it.

*designed · object · sustained*<br>
Suggested methods — decals, lighting<br>
Controls — outline glow, ghost fade

### Crumbs Drifting Like Feathers

A slab sheds small chips and the chips break into crumbs that flutter downward at different speeds. The lightest grains drift farthest from the edge before settling on the lower ledge.

*observed · object · once*<br>
Suggested methods — particles, motion<br>
Controls — crumb count, drift spread

### Safe Stone Flicker

A ledge shifts on a steady beat between solid stone and loose gray sand. Each flip reveals a different outline, and the figure can see where the next safe stone will harden before it lands.

*imagined · scene · loop*<br>
Suggested methods — shadows, time<br>
Controls — flicker rate, outline shift

## Checkpoint Flags

Unfurling cloth, rising light and gentle motion that mark a saved spot clearly from a distance.

### Flag Unfurls on Touch

A tightly folded flag on a pole snaps open as the figure touches the checkpoint. The cloth ripples from top to bottom, fills with color and hangs still at its full length.

*designed · object · once*<br>
Suggested methods — animation, meshes<br>
Controls — cloth speed, unfurl delay

### Ring of Sparks on the Pole

A bright ring of sparks rises from the base of the pole and travels to the cap in a single sweep. The sparks flare once at the top and dim into a steady glow.

*designed · object · once*<br>
Suggested methods — particles, lighting<br>
Controls — spark count, ring radius

### Flag in a Steady Breeze

A checkpoint flag ripples in a steady breeze and its folds roll outward toward the loose edge. The waves repeat on a slow beat, and each fold passes through the same bright patch of light.

*observed · object · loop*<br>
Suggested methods — fields, animation<br>
Controls — wind speed, fold count

### Lantern Column at the Post

A checkpoint marker glows from within a soft column of light that rises past its top. The column brightens each time the figure passes through it and slowly fades back to a pale line.

*designed · object · sustained*<br>
Suggested methods — volumes, lighting<br>
Controls — column width, column height

### Check Mark Bloom

A small check mark appears on screen as the checkpoint is reached and blooms into a circle of drifting motes. The motes settle outward, the mark fades away and the flag stays bright.

*designed · screen · once*<br>
Suggested methods — typography, particles<br>
Controls — glyph size, burst radius

### Warped Return Shimmer

When the figure is sent back to the last flag, the scene shimmers as if the air were warped. The distorted picture straightens in a wave that starts at the flag and reaches the edges of the screen.

*designed · scene · transition*<br>
Suggested methods — distortion, compositing<br>
Controls — shimmer width, fade time

### Flag Silhouette at Dusk

At sunset, a checkpoint flag stands as a dark silhouette against an orange sky. Its shadow stretches across the ground as the sun drops, and the cloth's edge goes dark before the pole does.

*observed · scene · sustained*<br>
Suggested methods — shadows, lighting<br>
Controls — sun angle, flag length

### Relay of Hilltop Flags

Flags on distant hilltops light up one after another, each flaring as the previous one fades. The sequence runs from the nearest hill to the horizon and repeats along a continuous ridge.

*imagined · landscape · loop*<br>
Suggested methods — sprites, depth<br>
Controls — relay speed, flag spacing

## Imagined Movement Abilities

Invented ways to move, from kites of light to time echoes, each kept simple enough to read at a glance.

### Kite of Light Glide

The figure opens a wide kite of light from its back and drifts slowly downward. The kite bends with each gust and trails a faint ribbon that dims as the glide ends.

*imagined · body · sustained*<br>
Suggested methods — ribbons, lighting<br>
Controls — canopy width, drift speed

### Dash Smear Stripe

A quick dash across the ground leaves a smeared stripe of color behind the figure. The stripe shrinks from its far end and vanishes as the figure comes to a stop.

*designed · body · once*<br>
Suggested methods — motion, trails<br>
Controls — dash length, smear width

### Ceiling Becomes Floor

When the figure falls upward, it catches a ceiling that turns into floor beneath it. The tiles rotate into place one row at a time while the shadows swing over the new ground.

*imagined · scene · transition*<br>
Suggested methods — geometry, depth<br>
Controls — flip speed, tile rotation

### Blink Step Afterimages

The figure steps forward in an instant and leaves three afterimages at the starting point. Each afterimage dims at its own rate and fades before the figure lands at the new spot.

*imagined · body · once*<br>
Suggested methods — compositing, trails<br>
Controls — step distance, afterimage life

### Ropes of Light Wall Grip

A figure sticks to a vertical wall by sending four thin threads of light into the plaster. The threads anchor, tighten and pull the figure upward one reach at a time.

*imagined · body · sustained*<br>
Suggested methods — meshes, shadows<br>
Controls — latch strength, limb count

### Echo of the Last Leap

Each jump leaves a transparent copy of the figure that repeats the same leap a moment later. Several echoes overlap in the air and fade as the next jump begins.

*imagined · scene · loop*<br>
Suggested methods — time, feedback<br>
Controls — echo count, echo delay

### Rope Swing Arc

A rope swing carries the figure through a wide arc and its cord streaks across the frame. At the bottom of each swing the cord brightens with tension and dims as the figure slows near the top.

*observed · body · loop*<br>
Suggested methods — ribbons, motion<br>
Controls — swing arc, rope length

### Feather Hover Drift

A hover ability lets the figure float briefly while loose feathers trail below it. The feathers drift at different heights and settle to the ground once the hover ends.

*designed · body · sustained*<br>
Suggested methods — particles, depth<br>
Controls — hover duration, feather count
