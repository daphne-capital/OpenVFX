[All domains](../README.md) · [Source data](../domains/mazes.json) · [Contribution guide](../../CONTRIBUTING.md)

# Mazes and Labyrinths

Corridors, hedges and walls reveal their routes, dead ends and hidden centers, from wayfinding light to mazes that could not exist.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Hedges Seen from Above](#hedges-seen-from-above)
- [Glowing Routes](#glowing-routes)
- [Walls That Move](#walls-that-move)
- [Breadcrumb Trails](#breadcrumb-trails)
- [Dead Ends Revealed](#dead-ends-revealed)
- [Labyrinth Centers](#labyrinth-centers)
- [Impossible Mazes](#impossible-mazes)
- [Cloister Light Patterns](#cloister-light-patterns)

## Hedges Seen from Above

Watch clipped hedge walls from a high camera as the paths between them slowly reveal their shape.

### Topiary Spiral

Dawn light slides across a clipped hedge maze seen from a high camera. Each wall throws a long shadow toward the center that shortens as the sun climbs.

*observed · landscape · sustained*<br>
Suggested methods — meshes, shadows, lighting<br>
Controls — wall height, path count, shadow length

### Garden Grid Weather

Rain beads on the top of a hedge maze and collects in the narrow paths below. Each corridor fills with a dark mirror that ripples when the next drop lands.

*observed · landscape · loop*<br>
Suggested methods — meshes, fluids, color<br>
Controls — rain density, puddle depth, leaf tint

### Lawn Rows Thickening

Freshly planted hedge rows thicken from thin lines into a dense green wall. The paths between them narrow until only a single gravel thread remains visible.

*inferred · landscape · transition*<br>
Suggested methods — growth, meshes, color<br>
Controls — growth rate, row width, color shift

### Hedge Mosaic Bloom

Small flowers open one by one across the hedge tops and trace corridor lines in color. Each bloom lights its neighbors until the whole maze reads as a painted floor.

*designed · landscape · once*<br>
Suggested methods — instancing, color, lighting<br>
Controls — bloom count, petal spread, color palette

### Leaf Erosion Map

Autumn wind strips leaves from a hedge maze and exposes pale gravel under the green. The bare shapes grow inward from the outer walls, slowly drawing a new route.

*observed · landscape · sustained*<br>
Suggested methods — particles, displacement, color<br>
Controls — leaf loss, wind speed, bare patch size

### Maze Wind Lines

A sudden gust sends a stream of leaves spiraling through the paths of a hedge maze. The leaves trace the corridors in a clear loop before the air settles and they drop.

*observed · landscape · reactive*<br>
Suggested methods — fields, particles, motion<br>
Controls — gust strength, stream count, lift height

### Vertical Cliff Hedge

A flat hedge maze rises on its edge until its walls stand like cliffs overhead. Each corridor turns into a deep vertical shaft that the camera can descend into.

*imagined · landscape · transition*<br>
Suggested methods — displacement, geometry, depth<br>
Controls — wall tilt, tier count, cliff height

### Hedges Breathing Slowly

Each hedge wall swells and sinks like a slow breath, pushing the paths wider and then narrower. The whole maze settles back to its neat outline at the end of every cycle.

*imagined · landscape · loop*<br>
Suggested methods — displacement, noise, motion<br>
Controls — breath period, swell amount, wall softness

## Glowing Routes

Show a walker or a search finding a way through a maze with light that marks each step.

### Lantern Walk Glow

A walker steps forward and a warm line lights each corridor cell behind them. The path fades slowly from the back so the way forward stays dark.

*designed · landscape · reactive*<br>
Suggested methods — lighting, trails, color<br>
Controls — trail length, glow radius, fade time

### Solver Ripple

From the entrance, a bright front spreads through the maze and touches every open corridor in turn. Dead walls stop the front until a single glowing path reaches the exit.

*inferred · scene · once*<br>
Suggested methods — fields, lighting, time<br>
Controls — ripple speed, frontier width, settle delay

### Hunting Light

Many thin lines of light probe outward from a start point and split at each crossing. Lines that hit a wall dim and vanish while one survivor keeps running toward the far side.

*designed · scene · sustained*<br>
Suggested methods — trails, fields, motion<br>
Controls — search speed, branch count, glow spread

### Gold Thread Choice

A glowing thread runs along the chosen route while side corridors turn grey. The grey corridors dissolve into the wall, leaving the gold line as the only visible path.

*designed · scene · transition*<br>
Suggested methods — trails, color, lighting<br>
Controls — thread width, choice count, gold tint

### Map Glow Pulse

On a paper map, a small glow beats at each junction along the marked route. Each beat travels to the next junction and leaves a faint halo behind it.

*observed · screen · loop*<br>
Suggested methods — sdf, lighting, time<br>
Controls — pulse rate, node spacing, halo size

### Corridor Lamps Sequence

Rows of small lamps in a model maze switch on one after another along the shortest route. The last lamp at the exit brightens and then every lamp settles to the same soft glow.

*designed · object · once*<br>
Suggested methods — instancing, lighting, animation<br>
Controls — lamp count, switch delay, lamp warmth

### Firefly Shortcut

A swarm of fireflies finds a shorter path through the walls and flies in a straight line across them. Their glowing trail hangs in the air as a diagonal shortcut across the maze.

*imagined · scene · reactive*<br>
Suggested methods — particles, trails, color<br>
Controls — firefly count, trail persistence, shortcut glow

### Heat Trail Map

A colored heat map spreads from a start cell and fades with each corridor step. The warmest cells line up in a narrow band that marks the most direct exit.

*inferred · screen · sustained*<br>
Suggested methods — fields, color, distortion<br>
Controls — heat falloff, gradient steps, trail width

## Walls That Move

Let hedges, stone and water shift position so that the paths through a maze keep changing.

### Sliding Hedge Panel

A hedge wall slides sideways on a rail and opens a new corridor in the maze. Its shadow sweeps across the gravel as the panel stops and locks in place.

*designed · scene · transition*<br>
Suggested methods — meshes, motion, shadows<br>
Controls — panel width, slide speed, gap size

### Quarter-Turn Walls

Each step pivots a single wall a quarter turn and changes which corridors connect. The walls swing with soft stops while the lit route bends through the new openings.

*imagined · object · reactive*<br>
Suggested methods — geometry, motion, lighting<br>
Controls — turn angle, wall count, light shift

### Breathing Corridor Width

A corridor widens and narrows around a walker in a steady rhythm. The walls lean inward at the narrowest point and the floor glows under the walker's feet.

*inferred · body · loop*<br>
Suggested methods — displacement, motion, noise<br>
Controls — width cycle, wall sway, floor pulse

### Walls Made of Water

Maze walls are standing sheets of clear water that bend the paths behind them. As the camera drifts, the corridors shift and reform through the moving sheets.

*imagined · scene · sustained*<br>
Suggested methods — fluids, refraction, distortion<br>
Controls — water depth, ripple speed, clear band

### Sand Walls Drifting

Desert sand builds into maze walls that slowly drift downwind. Corridors shrink on one side while new ones open on the other, and footprints vanish under the moving crests.

*observed · landscape · sustained*<br>
Suggested methods — particles, fluids, displacement<br>
Controls — sand flow, dune height, crest speed

### Mirror Wall Swap

Plain walls turn into mirrors in a sequence that doubles every corridor's reflection. Each mirror wall flips to glass, and the paths behind it reappear mirrored on the far side.

*designed · scene · transition*<br>
Suggested methods — reflection, refraction, geometry<br>
Controls — mirror angle, swap count, reflection tint

### Two Halves Sliding

Two halves of a maze slide past one another like sheets of card. Where the seam passes, a corridor on one half meets a corridor on the other and the new route flashes white.

*imagined · scene · once*<br>
Suggested methods — geometry, motion, lighting<br>
Controls — half offset, seam length, join flash

### Shifting Stone Blocks

A small tabletop maze of carved blocks pushes itself apart when a finger presses one block. Each block grinds slowly into a new place and dust drifts up from the seam.

*observed · object · reactive*<br>
Suggested methods — geometry, shadows, motion<br>
Controls — block count, step size, dust puff

## Breadcrumb Trails

Leave marks along a path so that the way taken, and the way back, stay visible to the eye.

### Dropped Pebbles

A small pebble lands at each junction as a walker advances through the hedge. Each pebble casts a short shadow, and a line of them marks the way back out.

*observed · object · sustained*<br>
Suggested methods — particles, shadows, lighting<br>
Controls — pebble count, drop spacing, pebble gloss

### Chalk Arrows

Chalk arrows appear on the corridor floor, one at each turn a walker takes. The marks fade in the rain until only the faintest scrape remains on the stones.

*observed · scene · once*<br>
Suggested methods — decals, texture, typography<br>
Controls — arrow count, chalk thickness, fade rate

### Thread Spool Unwinding

A spool at the entrance unwinds a thin thread that follows every corridor turn. The thread sags between the walls and snaps taut again at each corner.

*designed · scene · sustained*<br>
Suggested methods — ribbons, motion, geometry<br>
Controls — thread tension, spool rate, thread sag

### Footprint Tracks

Dew reveals a line of footprints crossing a grass maze in the early light. Each track forms a dark dent, and the marks stop where the walker turned around.

*observed · landscape · once*<br>
Suggested methods — decals, depth, lighting<br>
Controls — step count, track depth, dew shine

### Scent Haze Trail

A soft colored haze hangs in the corridors wherever someone has walked before. When a new step passes, the haze glows brighter and bends toward the walker's path.

*imagined · scene · reactive*<br>
Suggested methods — fields, trails, color<br>
Controls — scent strength, trail hue, drift speed

### Ghost Wakes Through Hedges

Faint pale wakes drift through the hedges, repeating a walker's earlier steps. Each wake fades in a loop, leaving a sharp corner where the path turns.

*imagined · scene · loop*<br>
Suggested methods — trails, ribbons, fields<br>
Controls — wake length, fade period, ghost spacing

### Bread Crumbs in Light

Crumbs fall one at a time from a walker's hand onto a dark maze floor. Each crumb catches a sliver of light before a breeze scatters the line behind it.

*observed · object · sustained*<br>
Suggested methods — particles, lighting, motion<br>
Controls — crumb size, drop rate, light glint

### Path Glow Erased

A bright breadcrumb trail fades out from the start, one step at a time. The newest step burns last and then the whole trail is gone, leaving the walls bare.

*designed · scene · transition*<br>
Suggested methods — trails, fields, feedback<br>
Controls — erase speed, trail age, last step glow

## Dead Ends Revealed

Show blind alleys in a maze by dimming, filling, staining or collapsing them as a walker or a viewer looks closer.

### Dead End Dim

As a walker enters a corridor that has no exit, the lights there dim. The dead end darkens from the back wall forward until only its entrance glows.

*designed · scene · reactive*<br>
Suggested methods — lighting, masking, fields<br>
Controls — dim speed, corridor count, reveal radius

### Fill from the Walls

Blue paint pours into each dead-end corridor and fills it from the closed end. Corridors that connect to the exit stay clear and the paint never reaches them.

*inferred · scene · once*<br>
Suggested methods — fluids, masking, color<br>
Controls — fill rate, pool depth, fill color

### Grey Cul-de-sac

A grey wash spreads slowly across the dead corridors of a stone labyrinth. Each one turns flat and faded, while the working route keeps its original warm tint.

*observed · scene · once*<br>
Suggested methods — color, masking, time<br>
Controls — grey spread, bleach rate, corridor count

### Fog Retreat

Morning fog hangs in the hedge maze, thick in the closed corners. As the sun rises the fog pulls back and reveals every blind alley at once.

*observed · landscape · transition*<br>
Suggested methods — fields, volumes, lighting<br>
Controls — fog depth, retreat speed, dead end count

### Collapsing Dead Walls

When a dead-end wall cracks, its corridor opens onto a hidden stone stair. The cracks spread through the other dead walls in a web until the blind passages crumble to rubble.

*imagined · object · once*<br>
Suggested methods — fracture, displacement, geometry<br>
Controls — wall thickness, crack count, dust cloud

### Echoed Tunnels

A clap sends a pale wave through the maze that outlines every corridor it touches. Dead ends answer with a faint return ring, while open routes carry the sound forward in bright bands.

*imagined · scene · reactive*<br>
Suggested methods — audio, fields, ribbons<br>
Controls — echo count, pulse radius, tunnel depth

### Ink Test Spills

A drop of ink falls at the entrance and runs down every corridor. Passages that end in walls pool dark, while the route to the exit stays thin and clean.

*designed · screen · transition*<br>
Suggested methods — fluids, color, reflection<br>
Controls — ink volume, spread rate, spill tint

### Dead End Stamps

Red stamps land on a printed maze map, one per blind alley, and sink into the paper. Each stamp takes the shape of the dead-end corridor it covers.

*observed · object · once*<br>
Suggested methods — decals, texture, typography<br>
Controls — stamp count, mark depth, ink shade

## Labyrinth Centers

Build the heart of a labyrinth as a point of arrival, from a rising pillar to a garden or a shaft.

### Center Rise

A stone pillar rises from the middle of a labyrinth as the surrounding paths sink. The pillar's top catches the light before its shadow falls across the rings.

*observed · landscape · transition*<br>
Suggested methods — geometry, lighting, depth<br>
Controls — rise height, plinth width, light spread

### Spiral Gather

Every corridor of a ringed maze bends toward the center in a single spiral. The trails flow inward and meet at a bright point that does not spread.

*designed · landscape · sustained*<br>
Suggested methods — trails, motion, fields<br>
Controls — spiral tightness, gather speed, trail count

### Hidden Garden Heart

At the center of a hedge maze, a small garden is revealed one bed at a time. Each flower bed opens in the order it was planted until the whole plot is in bloom.

*designed · landscape · once*<br>
Suggested methods — color, instancing, lighting<br>
Controls — flower count, bloom delay, canopy height

### Still Water Core

A round pond sits at the center of a stone labyrinth and reflects the sky above. Ripples from the outer walls reach it only faintly, bending the reflection.

*observed · landscape · sustained*<br>
Suggested methods — refraction, reflection, fluids<br>
Controls — pond radius, ripple count, sky tint

### Vertical Well Core

At the center of the maze a spiral stair descends into a shaft that glows from below. The light climbs back up along the stairs in a steady loop.

*imagined · landscape · loop*<br>
Suggested methods — depth, volumes, motion<br>
Controls — shaft depth, light column, turn count

### Inward Mirror Room

A small center room is lined with mirrors that repeat its walls in endless rows. Each reflection shows a slightly smaller room, until the rows fade into a single point of light.

*imagined · scene · loop*<br>
Suggested methods — reflection, geometry, depth<br>
Controls — mirror count, room depth, echo steps

### Core Shaft Bloom

From a single seed at the center, glowing branches grow outward into every corridor at once. The branches stop at the walls and light each path they reach.

*imagined · scene · once*<br>
Suggested methods — growth, animation, color<br>
Controls — bloom speed, branch count, core hue

### Blank Center

The middle of a maze is an empty patch of static that spreads when a walker steps near it. The static edge jitters over the walls until the walker turns away.

*imagined · screen · reactive*<br>
Suggested methods — masking, feedback, noise<br>
Controls — blank radius, static speed, edge jitter

## Impossible Mazes

Imagine labyrinths whose geometry, direction or depth breaks the rules a walker can trust.

### Stairs That Loop

A stairway climbs through a wall and comes back to where it started. The camera circles the stairs, and each lap drops the view one level without ever leaving the stair.

*imagined · scene · loop*<br>
Suggested methods — geometry, depth, camera<br>
Controls — loop count, stair height, camera speed

### Corridor Folded Back

A long corridor folds back on itself like a sheet of paper. The walls on the inner curve slide into the outer curve so a walker passes the same doorway twice.

*imagined · scene · sustained*<br>
Suggested methods — geometry, depth, distortion<br>
Controls — fold angle, corridor length, warp strength

### Doors Open Sideways

Each doorway opens onto a corridor that runs at right angles to the wall it sits in. A walker who steps through is carried sideways, and the next door lights to show the new direction.

*imagined · scene · reactive*<br>
Suggested methods — geometry, motion, lighting<br>
Controls — door count, turn angle, threshold glow

### Endless Mirror Corridor

A square room repeats itself in every direction, each copy a little smaller than the last. The rows of doorways recede into the distance without ever reaching a far wall.

*imagined · scene · loop*<br>
Suggested methods — reflection, depth, instancing<br>
Controls — hall count, recede depth, tile spacing

### Upside Down Pass

A corridor rotates slowly, and its floor becomes the ceiling until the walker stands on the roof. The lights hang above the walker's head before settling into the same familiar layout.

*imagined · scene · transition*<br>
Suggested methods — geometry, lighting, camera<br>
Controls — ceiling height, flip speed, floor glow

### Non-Euclidean Hedge

A hedge wall curves so tightly that its parallel paths meet in a cusp. Two walkers who walk side by side end up facing one another across the same bent corridor.

*imagined · landscape · sustained*<br>
Suggested methods — geometry, distortion, depth<br>
Controls — curve tightness, hedge length, warp strength

### Endless Stair Floor

Stone steps lead up one row and down one row in a repeating band across the floor. The pattern continues forever, and the same steps reappear behind every walker.

*imagined · landscape · loop*<br>
Suggested methods — geometry, texture, instancing<br>
Controls — tile count, step height, stair speed

### Walls Between Layers

Several maze floors stack on top of one another, each with its own walls. A single open door in the top floor shows the corridor below as a faint outline.

*imagined · scene · once*<br>
Suggested methods — depth, compositing, volumes<br>
Controls — layer count, gap width, wall tint

## Cloister Light Patterns

Use the light, rain, moss and inlay of a stone walkway to show routes and their changes over a day.

### Cloister Sun Stripes

Sunlight through a covered walkway lays bright bars across a stone labyrinth floor. The bars slide across the maze as the day passes, and each pillar casts a shadow.

*observed · scene · loop*<br>
Suggested methods — lighting, shadows, time<br>
Controls — stripe width, sun angle, shadow sharpness

### Tiles in Rain

Rain collects in shallow dips between the paving stones of a maze. Each puddle reflects a small patch of sky, and every drop ripples the reflection.

*observed · landscape · sustained*<br>
Suggested methods — reflection, particles, noise<br>
Controls — tile count, puddle size, drop density

### Stepping Stone Lights

Stones set into a garden path glow faintly under each footstep and dim in order behind. The path's light stays only on the stones a walker has crossed.

*designed · landscape · reactive*<br>
Suggested methods — sprites, lighting, fields<br>
Controls — stone count, light radius, step delay

### Moss on Walls

Moss creeps across the stone walls of a small maze model, starting in the damp corners. Each patch grows to meet its neighbor, and the paths turn from grey to green.

*observed · object · transition*<br>
Suggested methods — growth, texture, color<br>
Controls — moss coverage, growth rate, spore count

### Curved Floor Inlay

A line of brass inlay curves across a dark tile floor and forks into branches. Each branch lights up as the maze rings are traced, ending at a single gleaming point.

*designed · object · once*<br>
Suggested methods — decals, color, geometry<br>
Controls — inlay width, line count, gloss level

### Paper Maze Fold

A sheet of paper folds itself into a maze with each crease sharpening. The folded walls cast shadows that deepen as the sheet settles flat.

*designed · object · once*<br>
Suggested methods — geometry, shadows, depth<br>
Controls — fold count, sheet curl, crease depth

### Hall Dust Motes

Dust motes drift through a shaft of light in a long stone hall. The beam lights the corridors one at a time as the motes wander back and forth.

*observed · scene · loop*<br>
Suggested methods — particles, lighting, volumes<br>
Controls — mote count, beam angle, drift speed

### Walkway Puddle Sun

A walkway puddle catches the sun as a bright strip that runs down one corridor. Each falling drop breaks the strip into rings, and it re-forms over the next corridor step.

*observed · landscape · sustained*<br>
Suggested methods — reflection, refraction, fluids<br>
Controls — puddle width, ring count, reflection glow
