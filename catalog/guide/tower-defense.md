[All domains](../README.md) · [Source data](../domains/tower-defense.json) · [Contribution guide](../../CONTRIBUTING.md)

# Tower Defense

Lanes of enemies meet rings of defenders, and placement, range, waves, slows and upgrades become visible light on the map.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Placement Preview](#placement-preview)
- [Range and Reach](#range-and-reach)
- [Incoming Waves](#incoming-waves)
- [Path Glows](#path-glows)
- [Tower Upgrades](#tower-upgrades)
- [Leaks and Breaches](#leaks-and-breaches)
- [Slow and Splash Fields](#slow-and-splash-fields)
- [Imagined Towers](#imagined-towers)

## Placement Preview

Show a tower before it is built, where it may go, and how the ground reacts when a plan is refused or confirmed.

### Ghost Tower Hover

A translucent tower follows the cursor and snaps to the center of each grid square. As it crosses a boundary, a faint outline of the square lights up beneath it.

*designed · object · reactive*<br>
Suggested methods — volumes, lighting<br>
Controls — ghost opacity, snap grid

### Refused Spot Flash

Dragging a tower over a path tints the ground red in a ring. The ring cracks outward once, the ghost tower shrinks and fades, and the cursor returns to its last valid square.

*designed · scene · once*<br>
Suggested methods — color, animation<br>
Controls — refusal tint, crack speed

### Build Dust Settle

A new tower rises from the ground as a ring of dust pushed outward by its footing. The dust drifts sideways, thins into the grass and leaves the finished tower standing clean.

*designed · object · transition*<br>
Suggested methods — particles, displacement<br>
Controls — dust volume, settle time

### Grid Snap Lattice

Buildable squares glow in a faint lattice across the ground when a tower is picked up. Squares that can take the chosen tower brighten, while blocked squares dim and sink slightly below the grass.

*designed · landscape · reactive*<br>
Suggested methods — geometry, lighting<br>
Controls — lattice brightness, sink depth

### Coin Spark Tally

Gold coin sparks stream from the purse counter toward the newly placed tower, each one pausing at a grid corner before the counter drops with a small click.

*designed · screen · transition*<br>
Suggested methods — particles, motion<br>
Controls — spark count, drop delay

### Shadow Footprint

As the ghost tower hovers, its shadow falls across the grass at the sun's angle. The shadow stretches or shortens as the cursor slides, and it sharpens into a crisp outline when the spot is confirmed.

*designed · scene · reactive*<br>
Suggested methods — shadows, lighting<br>
Controls — light angle, shadow softness

### Neighbor Link Thread

Placing a tower beside a compatible neighbor draws a thin bright thread between them. The thread tightens and pulses once as both towers settle, then stays as a steady line.

*designed · scene · reactive*<br>
Suggested methods — ribbons, lighting<br>
Controls — link width, link pulse

### Sell Back Unwind

Selling a tower runs its construction in reverse. Walls sink row by row into the ground, dust rises back into a loop above the footprint, and gold sparks fly toward the purse counter.

*designed · object · transition*<br>
Suggested methods — animation, displacement<br>
Controls — unwind speed, sink depth

## Range and Reach

Show how far each tower can see or strike, where those circles overlap, and how a blocked or clear line changes what is covered.

### Range Ring Pulse

A thin ring expands from the tower's base and fades at its edge on a steady beat. Where the ring crosses the path, a short bright tick marks each enemy that has just come within reach.

*designed · landscape · loop*<br>
Suggested methods — lighting, geometry<br>
Controls — pulse rate, ring width

### Overlap Lens

Two tower range circles drifting into each other form a bright lens where they overlap. The lens grows brighter with every additional circle, and it dims when one tower is moved away.

*designed · landscape · reactive*<br>
Suggested methods — fields, color<br>
Controls — overlap glow, circle opacity

### Line of Sight Ray

Coverage rays fan out from a tower and stop at a stone wall or hill. Rays that strike the wall leave a dark wedge behind the cover where the tower cannot reach.

*designed · scene · reactive*<br>
Suggested methods — shadows, lighting<br>
Controls — ray count, wedge darkness

### Measured Radius Tape

Holding the inspect key draws a measuring tape from the tower's center outward. Tick marks appear every few meters and the final number pops up at the tip, then the tape retracts into the base.

*designed · object · once*<br>
Suggested methods — typography, geometry<br>
Controls — tick spacing, tape speed

### Reach Breathing

The range circle slowly swells and contracts like a breath while the tower idles. It swells fully when an enemy enters, holds the wide shape for a moment, and eases back as the enemy leaves.

*designed · landscape · sustained*<br>
Suggested methods — fields, motion<br>
Controls — breath depth, breath period

### Elevation Bloom

Placing a tower on a hill lifts its range circle into a raised dome that spreads down the slope. The dome flattens over the valley below, and the contour lines stretch to show how far the extra height reaches.

*designed · landscape · transition*<br>
Suggested methods — depth, geometry<br>
Controls — height tint, bloom width

### Threat Ring Flip

An enemy with longer reach shows a red ring that crosses the tower's blue coverage. Where the rings meet, the blue turns to a warning tint and both edges flicker until one moves away.

*designed · scene · reactive*<br>
Suggested methods — color, fields<br>
Controls — threat hue, ring thickness

### Uncovered Path Stripe

Lane sections that no tower can reach fill with a dim grey stripe along the path. The stripe sharpens into a warning edge as a wave approaches, and it fades once a tower covers the gap.

*designed · landscape · reactive*<br>
Suggested methods — color, masking<br>
Controls — gap tint, warning edge

## Incoming Waves

Give the player time to read each approaching wave through banners, countdowns, spawn openings and previews of the coming enemies.

### Wave Banner Sweep

A wide banner slides across the top of the screen with the wave number in large letters. Its edges tear jagged, and it snaps shut as the first enemy steps out of the fog.

*designed · screen · once*<br>
Suggested methods — typography, motion<br>
Controls — banner hold, tear depth

### Countdown Ring

A thin ring around the next-wave button drains clockwise as the timer falls. In the last three seconds the ring turns amber and pulses with each tick until the wave begins and the ring breaks.

*designed · screen · sustained*<br>
Suggested methods — animation, lighting<br>
Controls — drain rate, amber warning

### Spawn Portal Bloom

A dark rift opens at the head of the path with a soft ripple of light. Its edges peel outward in petals, and the first silhouettes of the wave press against the rim before stepping through.

*designed · landscape · once*<br>
Suggested methods — lighting, distortion<br>
Controls — rift size, petal count

### Enemy Silhouette Preview

Along the top edge, a row of small silhouettes shows the types in the coming wave. Each icon brightens in turn as its unit is counted, and a faint number beside it climbs toward the total.

*designed · screen · reactive*<br>
Suggested methods — typography, lighting<br>
Controls — icon brightness, count speed

### Fog Column Advance

Before a wave arrives, a low grey fog rolls along the far road. Dark shapes move inside it at a steady pace, and the fog thins at the edges so the first few enemies can be counted.

*designed · landscape · sustained*<br>
Suggested methods — fluids, noise<br>
Controls — fog density, roll speed

### Wave Clear Wash

When the last enemy of a wave falls, a pale wash sweeps from the spawn to the core. Each finished lane segment lights for an instant and the wash fades out at the gate, leaving a quiet path.

*designed · landscape · once*<br>
Suggested methods — motion, lighting<br>
Controls — sweep speed, wash tint

### Threat Edge Tide

Each wave adds a band of tint around the map border, deeper and warmer as its threat grows. The tint breathes once when a heavy unit is announced and settles into the edge until the wave ends.

*designed · screen · sustained*<br>
Suggested methods — color, fields<br>
Controls — threat tint, edge width

### Wave Tempo Lattice

The coming wave announces itself as a grid of thin lines vibrating to its tempo. Each line hums at a pitch set by its enemy's speed, and the grid resolves into a chord just before arrival.

*imagined · abstract · loop*<br>
Suggested methods — audio, geometry<br>
Controls — tempo count, lattice pitch

## Path Glows

Trace the enemy route with light that shows direction, heat, danger and the stretches where enemies are slowed or cut off.

### Route Light Trail

A pale ribbon of light runs along the enemy route in steady pulses that move from spawn toward the core. Each pulse dims at corners and brightens again on the straight stretch beyond the bend.

*designed · landscape · loop*<br>
Suggested methods — trails, lighting<br>
Controls — trail speed, trail width

### Trampled Route Memory

Feet crossing the grass leave a darker stripe that slowly recovers. Each new wave of enemies deepens the stripe until the path looks worn, and the stripe fades back to green over several quiet minutes.

*inferred · landscape · sustained*<br>
Suggested methods — color, noise<br>
Controls — wear depth, recovery time

### Direction Chevron Flow

Small chevrons scroll along the route in the direction enemies will walk, so the flow of travel is readable at a glance. They slow and bunch at a narrow gap, then spread out again past it.

*designed · landscape · loop*<br>
Suggested methods — motion, depth<br>
Controls — chevron spacing, scroll speed

### Danger Path Tint

Stretches of the route tint from cool blue to hot red as more enemies crowd into them. The red spreads back along the route behind the crowd and cools again as the enemies thin out.

*designed · landscape · reactive*<br>
Suggested methods — color, fields<br>
Controls — heat threshold, spread length

### Detour Reveal

Blocking a lane with a tower reveals a dim detour in the ground, drawn as a faint dotted line. The detour brightens as enemies reroute onto it, and the original route fades to a memory of its old glow.

*designed · scene · reactive*<br>
Suggested methods — lighting, ribbons<br>
Controls — detour visibility, reroute glow

### Sealed Lane Barrier

A sealed lane draws a bright barrier across the path from wall to wall. Enemies halt at its edge and the line pulses as they press against it, breaking into sparks if one pushes through.

*designed · landscape · reactive*<br>
Suggested methods — lighting, fracture<br>
Controls — barrier pulse, spark burst

### Core Beacon Approach

The final stretch of path warms from amber to white as enemies draw closer to the core. The glow climbs the last few turns, and the core's beacon answers with a slow pulse that quickens with each approach.

*designed · landscape · sustained*<br>
Suggested methods — lighting, color<br>
Controls — warm glow reach, beacon tempo

### Footstep Rings

Each enemy leaves a tiny ring of light where its foot meets the stone. The rings spread and fade in a stagger, so a crowd looks like rain falling on a dark road.

*designed · landscape · loop*<br>
Suggested methods — distortion, lighting<br>
Controls — ring spread, stagger gap

## Tower Upgrades

Show a tower gaining rank through growth, added parts, changed light and the new reach or damage it earns along the way.

### Tier Ring Stack

A new tier adds a brass ring to the tower's base and the old ring slides upward to crown the top. Each ring locks with a bright click, and the tower's glow steps up one shade.

*designed · object · once*<br>
Suggested methods — geometry, lighting<br>
Controls — ring spacing, glow step

### Barrel Extension Growth

A stubby barrel lengthens in segments as the upgrade takes hold. Each segment slides out from the last with a soft metallic hum, and the tip lights up when the new length is reached.

*designed · object · transition*<br>
Suggested methods — animation, geometry<br>
Controls — extension length, growth speed

### Crystal Facet Growth

Crystal facets push out of the tower's core and branch in slow fractal steps. Each new facet catches light from the lantern on top, and the whole crown flares once when the branches finish.

*designed · object · transition*<br>
Suggested methods — growth, lighting<br>
Controls — branch depth, flare strength

### Aura Unlock Halo

Unlocking an aura sends a soft halo outward from the upgraded tower. Neighbors within reach catch the halo, flicker once, and keep a faint ring of the same color as long as the aura stays.

*designed · scene · once*<br>
Suggested methods — lighting, fields<br>
Controls — halo spread, ring tint

### Damage Figure Roll

A damage figure rises from the tower and grows larger with each upgrade tier. Its digits roll upward like a counter, pause on the new total, and settle into a small stamp beside the base.

*designed · screen · once*<br>
Suggested methods — typography, motion<br>
Controls — roll speed, stamp size

### Tower Merge Flash

Two matching towers slide toward the shared edge of their squares. They merge into one taller tower in a single bright flash, and their old outlines fold into the new base as faint seams.

*designed · object · transition*<br>
Suggested methods — animation, lighting<br>
Controls — merge flash, seam visibility

### Star Slot Ledger

Each earned star slides into a slot on the tower's plate with a small clink. The lit stars hum with a steady glow, and any unlit slot stays dark like an empty window at night.

*designed · object · loop*<br>
Suggested methods — lighting, geometry<br>
Controls — star count, slot glow

### Grain Ring Memory

Each upgrade adds a ring of pale grain to the tower's trunk. The rings darken where the tower fired most during past waves, so an old tower reads its own history as bands of color.

*imagined · object · sustained*<br>
Suggested methods — growth, color<br>
Controls — ring darkening, ring count

## Leaks and Breaches

Show enemies slipping past defenses, what the core loses, and how the map warns that the line has broken.

### Leak Through Gate

An enemy slips through a gap in the defense line and steps onto the final stretch. The gap flashes red, a thin crack runs along the wall, and the enemy's outline glows as it breaks past the last tower.

*designed · scene · once*<br>
Suggested methods — lighting, fracture<br>
Controls — gap flash, crack length

### Core Life Drain

Each leaking enemy snuffs one ring of light from the core's crown, starting at the top. The lost ring shatters into dim motes that drift down the pedestal, and the core dims one shade darker.

*designed · object · transition*<br>
Suggested methods — particles, lighting<br>
Controls — ring count, mote drift

### Breach Alarm Pulse

Every leak sends a red pulse in from the screen edges, and repeated leaks make the pulses come faster. Between pulses the border stays faintly red, so the lost ground still shows at the edge of view.

*designed · screen · loop*<br>
Suggested methods — color, post<br>
Controls — pulse rate, edge tint

### Leak Trail Smear

The leaking enemy leaves a dim smear on the path as it passes the core gate. The smear hangs for a moment, then slides back toward the spawn as a warning of what got through.

*designed · landscape · once*<br>
Suggested methods — motion, trails<br>
Controls — smear length, slide speed

### Lives Counter Flicker

The lives counter in the corner flickers red, and its number drops by one with a hard tick. The old digit slides off the top while the new one drops in, and the counter stays tinted briefly.

*designed · screen · once*<br>
Suggested methods — typography, animation<br>
Controls — flicker count, count drop

### Crowd Spill Surge

When the gate fails, a crowd spills through in a fan of small glowing shapes. The fan widens across the final stretch, and each shape leaves a faint trail that fades within seconds.

*designed · landscape · once*<br>
Suggested methods — particles, trails<br>
Controls — fan width, trail fade

### Lost Ground Dim

Stretches of map that enemies have already passed through slowly dim behind them. The dimming spreads from the leak point, leaving the surrounding grass in full color so the damage stands out.

*designed · landscape · sustained*<br>
Suggested methods — masking, color<br>
Controls — dim spread, dim depth

### Core Replay Leak

Each leak leaves a faint echo in the core that replays the intruder's route backward in pale light. The echo repeats a few times, growing dimmer, and then the core forgets it until the next leak.

*imagined · scene · reactive*<br>
Suggested methods — trails, feedback<br>
Controls — echo count, echo fade

## Slow and Splash Fields

Make slowing, splashing and area effects readable as the regions they cover, with edges, pulses and the enemies they change.

### Frost Field Spread

A pale frost field spreads across the grass around a cold tower, its edge crisp and white. Enemies inside it leave brief frozen trails, and the field thins as the tower's charge runs low.

*designed · landscape · sustained*<br>
Suggested methods — fields, color<br>
Controls — field radius, frost edge

### Mud Slow Ripple

A tower that throws mud darkens the ground in a wide puddle. Enemies crossing it sink a little, their feet slow, and bubbles rise slowly from the surface after they pass.

*designed · landscape · sustained*<br>
Suggested methods — fluids, displacement<br>
Controls — puddle width, sink depth

### Splash Shockwave Ring

A splash strike sends a shockwave ring across the ground, bending the grass flat where it passes. The ring leaves a brief dust halo on each enemy it touches, then collapses inward and disappears.

*designed · scene · once*<br>
Suggested methods — distortion, lighting<br>
Controls — ring radius, halo dust

### Splash Falloff Gradient

Inside a splash zone the field is brightest at its center and fades toward the edge in clean bands. Enemies in each band take a tint that matches how much of the splash reached them.

*designed · landscape · reactive*<br>
Suggested methods — color, fields<br>
Controls — band count, falloff curve

### Sticky Web Snare

A snare tower throws a net of silver threads across the lane in one fast arc. Each thread snags an enemy and tightens with a faint hum, and the net droops slowly as each enemy struggles past.

*designed · scene · once*<br>
Suggested methods — ribbons, animation<br>
Controls — thread count, net sag

### Echo Burst Chain

A splash ring that touches an enemy throws a smaller ring toward the next nearest one. Each hop is dimmer and tighter than the last, and the chain stops after three rings, leaving them as a fading row.

*designed · scene · reactive*<br>
Suggested methods — fields, lighting<br>
Controls — hop count, hop decay

### Slow Band Stack

Each slow that lands adds a band of pale blue around the enemy's feet, stacking like rings on a tree. Three bands slow it to a crawl, and a fourth freezes it in place.

*designed · body · reactive*<br>
Suggested methods — color, depth<br>
Controls — band count, band tint

### Pollen Haze Slow

A tower releases a drifting haze of pollen-colored motes that hangs over the lane. Enemies walking through it lose speed, their trails of dust hanging behind them like slow smoke, and the haze clears from the edges inward.

*designed · scene · sustained*<br>
Suggested methods — particles, fluids<br>
Controls — haze density, clear speed

## Imagined Towers

Propose tower types that no player has seen, each with a rule that the viewer can learn from its first few frames.

### Mirror Lake Tower

A tower stands on a dark pool that mirrors the lane, so enemies appear twice, once above the water and once below. Their ripples cross the pool toward the tower's base as they pass.

*imagined · landscape · sustained*<br>
Suggested methods — reflection, fluids<br>
Controls — pool depth, ripple spacing

### Inverted Gravity Spire

A spire hangs point-down from an unseen ceiling, its shadow climbing the wall behind it. Every few seconds a bead of light forms at the tip, falls to the ground, and lifts back up into the spire.

*imagined · object · loop*<br>
Suggested methods — motion, shadows<br>
Controls — bead rate, shadow climb

### Bell Wobble Tower

The tower swings a bell that sends a wobble through the air each time an enemy enters its reach. The wobble spreads as bands, and enemies caught inside a band lose a step of speed until it passes.

*imagined · scene · reactive*<br>
Suggested methods — audio, distortion<br>
Controls — wobble count, band speed

### Burrowing Root Tower

The tower sends roots underground in a branching web that tints the soil green. Each root that reaches the lane pushes through the stone with a crack, and the stone lifts a little, slowing anything that steps across it.

*imagined · landscape · transition*<br>
Suggested methods — growth, displacement<br>
Controls — root reach, lift height

### Lens Magnifier Tower

The tower holds a glass lens above its base that magnifies whatever passes beneath it. Enemies under the lens swell to twice their size and stretch along the lane, and their edges blur while the lens is focused.

*imagined · object · loop*<br>
Suggested methods — refraction, lighting<br>
Controls — magnify strength, focus blur

### Sand Funnel Tower

The tower sits in a funnel of pale sand that slides inward whenever an enemy steps onto its slope. The grains pull the enemy toward the center, and the funnel rebuilds its rim with a soft hiss.

*imagined · object · reactive*<br>
Suggested methods — displacement, particles<br>
Controls — pull strength, rim rebuild

### Harp Mist Tower

A tower shaped like a harp catches wind and stretches strings of mist across the lane. Each string quivers as an enemy passes, and the quiver slows the enemy while the string recoils.

*imagined · scene · sustained*<br>
Suggested methods — noise, ribbons<br>
Controls — string count, quiver slow

### Orbiting Moons Tower

Three small moons circle the tower on tilted rings, each one a separate range that sweeps the lane. When a moon crosses the path, a bright arc marks its reach, and the moons trade places in a steady dance.

*imagined · cosmic · loop*<br>
Suggested methods — animation, geometry<br>
Controls — moon count, orbit tilt
