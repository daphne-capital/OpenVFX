[All domains](../README.md) · [Source data](../domains/traps.json) · [Contribution guide](../../CONTRIBUTING.md)

# Traps and Dungeon Hazards

Floor triggers, falling stone, dart walls, closing rooms, rising water and swinging blades, each shown through a moment someone could sketch.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Weight on the Floor](#weight-on-the-floor)
- [Stone That Falls](#stone-that-falls)
- [Darts and Needles](#darts-and-needles)
- [Walls That Close](#walls-that-close)
- [Water Rising Through the Floor](#water-rising-through-the-floor)
- [Blades in the Passage](#blades-in-the-passage)
- [Disarm and Feedback](#disarm-and-feedback)
- [Imagined Traps](#imagined-traps)

## Weight on the Floor

Show how a floor trigger registers weight, holds a delay and releases the mechanism it wakes.

### Sinking Tile

A flagstone sinks a finger's width under a heel. A thin ring of brass light flares around its edge, then fades as the tile settles.

*designed · object · once*<br>
Suggested methods — animation, lighting, displacement<br>
Controls — travel depth, press speed

### Delayed Click

After a foot leaves a plate, a dim amber dot counts down in the seam beside it. Each second the dot brightens until the mechanism finally releases.

*designed · object · sustained*<br>
Suggested methods — animation, color, time<br>
Controls — delay length, fade curve

### Weight Ledger

Each step across a floor sends a glowing number upward from the stone, and the numbers stack into a column. Once the column reaches the mark, the far door hums open.

*imagined · scene · reactive*<br>
Suggested methods — data, lighting, typography<br>
Controls — mass scale, tally height

### Shifting Plate Pattern

A grid of plates lights in a diagonal wave that repeats across a long hall. Dust drifts up between the tiles at each pulse, showing which squares a model predicts will fire next.

*inferred · landscape · loop*<br>
Suggested methods — animation, masking, depth<br>
Controls — cycle rate, gap width

### Shadow Weigh-In

The floor plate reads a sleeper's shadow instead of their body, pulling a dark stain across the stone until it reaches the mark. Then the stain sinks and the trap wakes.

*imagined · scene · reactive*<br>
Suggested methods — shadows, fields, lighting<br>
Controls — shadow depth, mass threshold

### Hollow Floor Echo

A heel strikes a hollow section and a ring of sound ripples out across the tiles. Each ring slightly warps the dust drifting above the floor as it passes.

*observed · scene · once*<br>
Suggested methods — audio, displacement, distortion<br>
Controls — echo pitch, ripple count

### Plate Lock-On

A plate clicks down and a slab of iron slides into a groove, locking the plate in place. The surface color shifts from grey to rust as the bolt seats.

*designed · object · transition*<br>
Suggested methods — masking, color, motion<br>
Controls — lock delay, bolt speed

### Coin Balance Plate

Dropped coins pile on a balance plate and tilt it, and each coin shows a tiny glyph of its value. When the tilt reaches the mark, a grate opens above in a burst of shifting light.

*imagined · object · reactive*<br>
Suggested methods — fields, color, data<br>
Controls — coin count, tilt angle

## Stone That Falls

Show how heavy stone breaks loose, rolls, drops and breaks, with each motion readable at a glance.

### Boulder Down a Slope

A stone the size of a cart breaks free and rolls down a long gallery. Dust blooms off the floor behind it, and its shadow races ahead along the wall.

*observed · landscape · once*<br>
Suggested methods — motion, shadows, fracture<br>
Controls — slope angle, dust plume

### Shedding Boulder

A rolling stone sheds chips from its surface as it turns over ridges. Each chip skids away on its own path and rattles off the walls.

*designed · object · sustained*<br>
Suggested methods — fracture, particles, displacement<br>
Controls — crack count, shed rate

### Two Stones Converging

Two boulders roll from opposite ends of a narrow corridor and meet in the middle. Their dust trails cross in a bright X before both stones stop against the walls.

*designed · scene · once*<br>
Suggested methods — motion, trails, depth<br>
Controls — stone gap, rush speed

### Ceiling Drop Stripe

A slab in the ceiling drops in a single sheet, leaving a clean rectangle of darker stone where it was. A thin line of light marks each step of its fall until it lands.

*designed · scene · transition*<br>
Suggested methods — motion, shadows, depth<br>
Controls — drop height, stripe width

### Stone Turned Lantern

A boulder rolls with a warm light inside each crack, so the moving stone spins like a slow lantern. Every turn throws a new bright facet across the walls of the corridor.

*imagined · object · loop*<br>
Suggested methods — lighting, refraction, texture<br>
Controls — glow speed, stone facets

### Stone Remembering Its Path

A rolling stone leaves a faint ghost copy of its path that slowly drifts back toward the start. The copies grow dimmer each time the stone passes the same ridge, so the route seems to rewind.

*imagined · landscape · sustained*<br>
Suggested methods — trails, feedback, time<br>
Controls — memory length, fade rate

### Boulder Upward Spiral

A stone rolls up the inside wall of a round pit as if gravity bends along the curve. It circles higher until its dust forms a helix that hangs in the air above.

*imagined · scene · sustained*<br>
Suggested methods — motion, geometry, depth<br>
Controls — spiral tightness, climb rate

### Falling Slab Cradle

A stone slab falls onto a plinth and breaks it into a bright rain of chips. The impact sends a thin white ring across the floor that fades as it spreads outward.

*designed · object · once*<br>
Suggested methods — fracture, motion, lighting<br>
Controls — slab weight, impact flash

## Darts and Needles

Show small projectiles and stylised spike beds as they are released, revealed and then cleared from view.

### Dart Wall Volley

A wall of small slots releases a staggered volley of darts into a narrow hall. Each dart leaves a thin trail that marks its path and fades as it reaches the far wall.

*designed · scene · once*<br>
Suggested methods — particles, motion, trails<br>
Controls — dart count, launch spacing

### Lattice Dart Grid

A wall of tiny holes fires darts in a repeating sequence that sweeps the corridor like a loom. The grid resets to a quiet grey between passes so the timing can be read.

*designed · scene · loop*<br>
Suggested methods — particles, geometry, animation<br>
Controls — slot grid, cycle time

### Dart Scan Beam

A dart speeds across a thin red line of light as a body passes through the beam. The line breaks at the strike point, leaving a small scatter of sparks drifting down.

*observed · scene · reactive*<br>
Suggested methods — lighting, particles, depth<br>
Controls — beam width, dart speed

### Stylised Spike Pit

A pit's floor splits into rows of rounded spikes that rise in a bright gold cascade. Each row locks into place with a faint shine, then slowly drops back into the dark.

*designed · object · transition*<br>
Suggested methods — geometry, color, animation<br>
Controls — rise height, spike count

### Spike Shadow Shelf

A model of a hidden spike bed shows its pointed shadows stretching long over the floor as a lamp swings across. When the lamp passes, the shadows retract back into the stone.

*inferred · scene · reactive*<br>
Suggested methods — shadows, lighting, geometry<br>
Controls — lamp angle, shelf depth

### Spike Pit Bloom

A pit's spikes grow outward like a metal flower, opening slowly in pale rings of light. Each petal unfurls into a sharp point and stays open as long as the pit is armed.

*imagined · object · sustained*<br>
Suggested methods — growth, color, motion<br>
Controls — bloom rate, petal count

### Darts Held in Air

Darts that enter a stripe of air stop mid-flight and hang like pins on a corkboard. Slowly the stripe releases them, and they drift forward in a ripple of stopped time.

*imagined · scene · once*<br>
Suggested methods — fields, distortion, motion<br>
Controls — field radius, slow factor

### Needle Rain Chime

Thin metal needles fall in a dense column across a passage and spark silver where they strike. The column pauses after each volley so the pattern stays legible.

*designed · landscape · loop*<br>
Suggested methods — particles, audio, color<br>
Controls — needle density, chime tone

## Walls That Close

Show how stone walls, panels and gates move inward and seal a space, with each seam and shadow tracking the motion.

### Walls Pinch Inward

Two stone walls slide inward from both sides, leaving the corridor a shrinking slot of light. Their shadows meet first on the floor and then slide upward over the ceiling.

*designed · scene · transition*<br>
Suggested methods — displacement, motion, shadows<br>
Controls — wall speed, corridor width

### Ceiling Vice Rings

Concentric rings of stone close around a chamber, leaving a bright seam that narrows to a line. The seam flashes once where the rings meet, then the chamber goes dark.

*designed · scene · once*<br>
Suggested methods — fracture, depth, lighting<br>
Controls — ring count, close speed

### Closing Mirror Walls

Two mirrored walls drift inward while each reflection duplicates the corridor into endless rows. The reflections slowly crowd out the real hall until only a single bright line remains.

*imagined · scene · sustained*<br>
Suggested methods — reflection, geometry, depth<br>
Controls — mirror angle, closing rate

### Panel Dissolve Close

A sliding panel breaks into fine grains that fill the gap as it closes. The grains settle into a solid wall, and the seam between them slowly disappears from view.

*imagined · scene · transition*<br>
Suggested methods — particles, fracture, compositing<br>
Controls — grain size, dissolve rate

### Wall Breathing Pulse

A stone wall expands and contracts slowly, as if it breathes, closing a little more with each cycle. Ripples cross its face and run into the floor, fading as they go.

*imagined · body · loop*<br>
Suggested methods — displacement, motion, time<br>
Controls — breath rate, surface depth

### Slide Door Stack

Three stone slabs stack and slide in turn, each one slipping a little farther across the one below. Their edges catch the light in a bright stair-step pattern that narrows with every slab.

*designed · object · reactive*<br>
Suggested methods — motion, depth, shadows<br>
Controls — slab count, gap width

### Gate Shadow Lock

A portcullis drops, and its striped shadow hardens into the floor as the bars settle. The color of the shadow deepens from grey to black as the lock seats.

*designed · object · transition*<br>
Suggested methods — shadows, masking, color<br>
Controls — lock speed, shadow sharpness

### Ceiling Membrane Lowers

A taut membrane of light lowers from the ceiling and bends the room's shape as it descends. Every object it passes shows a faint outline that sinks below the membrane.

*imagined · landscape · sustained*<br>
Suggested methods — fields, distortion, lighting<br>
Controls — membrane sag, lower speed

## Water Rising Through the Floor

Show flooding as a front, a stepped shelf, a still surface and a drain, each one readable as the level climbs.

### Flood Front Rush

A wave of water rushes across a floor from a hidden drain, lifting the tiles and bending the light beneath. Its front edge leaves a clear line where the water pauses before rising.

*designed · scene · once*<br>
Suggested methods — fluids, depth, refraction<br>
Controls — flow rate, water depth

### Stepped Flood Shelves

Water rises in steps behind a sealed door, flooding one shelf after another. Each new surface gleams with a sharp reflection until the next layer covers it.

*designed · scene · sustained*<br>
Suggested methods — fluids, lighting, reflection<br>
Controls — shelf count, rise rate

### Still Flood Mirror

A still flood covers a chamber and reflects the ceiling lamps in a mirror-clear surface. Ripples from a dropped object distort the reflections in widening rings.

*observed · scene · sustained*<br>
Suggested methods — reflection, fluids, depth<br>
Controls — water level, surface calm

### Drain Swirl Reversal

Water flowing down a floor drain swirls in a tightening spiral that reverses direction on contact. Each reversal sends a thin ring of spray outward across the tiles.

*designed · object · reactive*<br>
Suggested methods — fluids, motion, geometry<br>
Controls — swirl speed, drain size

### Flood Behind Glass

A cell's glass wall fills with dark water from the bottom, clouding the view through it. The clear pane fades to a deep teal as the water line climbs past the top.

*observed · scene · transition*<br>
Suggested methods — fluids, refraction, color<br>
Controls — tint depth, pane thickness

### Breathing Water Column

A column of water pulses upward and downward as the room tries to rise and empty itself. Each beat leaves a faint outline of the room's walls, so the level can be read by eye.

*imagined · scene · loop*<br>
Suggested methods — fluids, time, geometry<br>
Controls — pulse rate, column height

### Silt Bloom

Silt rides the rising water and blooms into soft golden clouds that drift toward the ceiling. The clouds slowly settle when the water stops, leaving a fine map of the room's edges.

*imagined · scene · sustained*<br>
Suggested methods — particles, fluids, noise<br>
Controls — silt density, bloom spread

### Thaw Flood Crescent

A frozen flood chamber melts from one wall and sends a bright crescent of meltwater across the floor. The crescent widens until it fills the entire room, then goes still.

*imagined · landscape · once*<br>
Suggested methods — fluids, lighting, motion<br>
Controls — crescent width, melt speed

## Blades in the Passage

Show swinging and sweeping blades through the arcs, shadows and trails they leave, without showing harm.

### Pendulum Blade Arc

A long blade swings in a wide arc across a corridor, drawing a bright trail through the air. The trail fades before the blade returns, so each pass stays clear to the eye.

*designed · scene · loop*<br>
Suggested methods — motion, trails, depth<br>
Controls — swing arc, blade length

### Blade Fan Sweep

Several blades sweep from a single pivot in a fan that covers the floor section by section. Each blade passing a seam flashes white for an instant, marking the beat of the sweep.

*designed · scene · loop*<br>
Suggested methods — motion, geometry, lighting<br>
Controls — fan count, sweep rate

### Blade Shadow Pair

Two lamps cast the shadow of a swinging blade on both walls, so the arc is visible twice. The two shadows drift out of phase as the blade passes between the lamps.

*observed · scene · sustained*<br>
Suggested methods — shadows, motion, lighting<br>
Controls — arc speed, lamp height

### Blade Dust Stripe

A blade cuts through a long pale layer of dust and leaves a clean dark stripe behind. The dust slowly falls back into the gap, softening the edge until the stripe disappears.

*observed · scene · once*<br>
Suggested methods — particles, motion, fluids<br>
Controls — dust amount, stripe length

### Tripwire Glint

A thin wire pulls taut when a foot strikes it, and a blade flashes down at the trigger point. A small glint flickers along the wire at the moment of release, then fades.

*designed · object · reactive*<br>
Suggested methods — lighting, motion, masking<br>
Controls — glint size, wire tension

### Blade Storm Circle

A storm of thin blades circles a room like a slow metal cyclone, each leaving a faint arc. Their paths braid together into a bright wall that the room cannot be crossed without meeting.

*imagined · scene · sustained*<br>
Suggested methods — particles, motion, trails<br>
Controls — blade count, storm rate

### Blade Hum Ripple

A blade gives off a visible hum that bends the air around it in soft, curved bands. Each band passes the walls and returns smaller, so the hum can be seen crossing the room.

*imagined · scene · loop*<br>
Suggested methods — audio, distortion, fields<br>
Controls — hum pitch, ripple width

### Blade Time Slice

A swinging blade cuts a thin band through time, freezing the dust inside the band while the rest of the room keeps moving. The frozen band slides forward with the blade, leaving the rest of the room in motion.

*imagined · scene · reactive*<br>
Suggested methods — time, motion, depth<br>
Controls — slice width, slow factor

## Disarm and Feedback

Show a trap reporting its state as it is disarmed, reset or primed, using light, motion and time.

### Lock Pick Glow

A thin pick turns inside a lock, and a green glow rises from the keyhole with each click. When the last pin sets, the glow holds steady and the trap's red warning fades out.

*designed · object · once*<br>
Suggested methods — lighting, color, motion<br>
Controls — pick speed, glow tint

### Wire Cutter Flash

A cutter closes on a taut wire, and a bright white flash runs down the cut. Small sparks drift off the severed ends while the trap's indicator light turns from red to amber.

*designed · object · once*<br>
Suggested methods — lighting, fracture, particles<br>
Controls — wire count, flash size

### Glyph Silence

Warning glyphs on a trap plate dim one by one as each sensor is turned off. The last glyph fades to a steady grey, and the plate shows the trap as disarmed.

*designed · object · transition*<br>
Suggested methods — typography, color, compositing<br>
Controls — glyph count, silence rate

### Disarm Ring Settle

A set of rotating rings around a trigger slows and locks into place as the trap is disabled. Each ring turns a notch and clicks, and the last ring stops with a soft pale flash.

*designed · object · sustained*<br>
Suggested methods — geometry, motion, color<br>
Controls — ring count, settle speed

### Reset Countdown Dust

A model of a hidden reset timer shows dust swirling above a plate, its color cooling from amber to blue as the count runs down. The dust settles when the trap is ready to fire again.

*inferred · scene · reactive*<br>
Suggested methods — particles, time, color<br>
Controls — timer length, dust tint

### Disarm Ripple Verdict

A disarmed trap sends out a ripple that slows the flow of light around it for a beat. Each ripple carries a hue that shows whether the disarm succeeded or failed.

*imagined · object · once*<br>
Suggested methods — distortion, lighting, time<br>
Controls — ripple count, verdict hue

### Trap Mood Halo

A trap emits a soft halo whose color shows its current state, from calm green to alarm red. The halo tightens into a sharp ring when the trap is primed and loosens again when it sleeps.

*imagined · object · sustained*<br>
Suggested methods — color, fields, compositing<br>
Controls — halo size, mood tone

### Gear Trace Unwind

Gears inside a trap spin backward in a shining trail, unwinding the mechanism step by step. Each gear stops with a faint tick of light until the whole train lies still.

*imagined · object · transition*<br>
Suggested methods — motion, trails, geometry<br>
Controls — gear count, unwind rate

## Imagined Traps

Invent hazards whose rules are unfamiliar, each one given a plain visual cue a viewer can follow.

### Floor That Remembers Weight

A floor records every step as a faint glowing footprint that stays for a set number of passes. Once the marks cover the hall, the floor begins to pulse and the room changes its layout.

*imagined · scene · loop*<br>
Suggested methods — data, typography, color<br>
Controls — memory depth, tone shift

### Wind That Counts Breaths

A draft blows through the room and counts each breath of anyone standing inside it. The air turns from clear to pale gold as the count rises, and then a valve opens at the far end.

*imagined · scene · reactive*<br>
Suggested methods — fields, motion, data<br>
Controls — breath rate, count threshold

### Trap That Mirrors Intent

A stone plinth draws a faint outline of where a visitor is about to step and rises to block it. The outline sharpens as the visitor leans, then drops away when the body turns back.

*imagined · object · reactive*<br>
Suggested methods — sdf, lighting, motion<br>
Controls — intent scale, mirror speed

### Gravity Band Chamber

A band across the floor flips gravity for a moment, so loose objects drift toward the ceiling in a stream. The band slides across the room, and the stream reverses each time it passes a marker.

*imagined · scene · sustained*<br>
Suggested methods — motion, depth, geometry<br>
Controls — flip rate, floor band

### Living Corridor Vines

Pale vines grow across the corridor floor and curl around anything that stays still. Their tips bend away from moving feet, so the hall seems to pull back from visitors who keep walking.

*imagined · scene · sustained*<br>
Suggested methods — growth, displacement, texture<br>
Controls — vine speed, corridor width

### Sound Lattice Net

A lattice of thin light strings hangs across a passage and hums in a rhythm that matches footsteps. Each strand brightens in the order of the footfalls, and a strand that goes dark shows where the next beat will land.

*imagined · scene · loop*<br>
Suggested methods — audio, fields, geometry<br>
Controls — lattice spacing, pulse tone

### Light Wall Afterimage

A wall of light flares whenever someone passes and leaves a fading copy of itself behind. The copies stack into a tall stripe that slowly blurs and then dissolves into the room.

*imagined · scene · transition*<br>
Suggested methods — lighting, feedback, compositing<br>
Controls — wall count, afterimage length

### Floor Bowl Inversion

A floor folds upward into a shallow bowl whenever a body's shadow crosses it. The bowl's surface shows the room upside down, and it snaps flat again once the shadow leaves.

*imagined · landscape · reactive*<br>
Suggested methods — geometry, refraction, color<br>
Controls — inversion depth, tint shift
