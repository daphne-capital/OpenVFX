[All domains](../README.md) · [Source data](../domains/birds-of-prey.json) · [Contribution guide](../../CONTRIBUTING.md)

# Birds of Prey

Eagles, hawks, falcons, owls and vultures use sharp sight, fast dives, warm air and quiet wings to hunt and travel across open land.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Eagle Eye Zoom](#eagle-eye-zoom)
- [Stoop at Speed](#stoop-at-speed)
- [Talons and Strike](#talons-and-strike)
- [Thermal Rise](#thermal-rise)
- [Owl Silent Flight](#owl-silent-flight)
- [Falconry Partnership](#falconry-partnership)
- [Vulture Wheel](#vulture-wheel)
- [Raptor Life Stages](#raptor-life-stages)

## Eagle Eye Zoom

Show how a raptor's sharp eyes pick out a distant target and magnify it through a dense central pit of vision.

### Central Pit Zoom

An illustrative model shows a raptor's view as a sharp disk inside a soft field. As the bird scans ahead, the disk glides to a distant mouse and enlarges it while the edges stay blurred.

*inferred · body · sustained*<br>
Suggested methods — distortion, depth<br>
Controls — zoom depth, pit width, falloff curve

### Eyelid Flick Focus

A translucent third eyelid sweeps across the eye in a quick white flick. The view blurs briefly, then snaps sharp as the membrane slides back to its resting edge.

*observed · body · once*<br>
Suggested methods — refraction, depth<br>
Controls — flick speed, membrane opacity

### Rangefinder Ladder

A row of range marks climbs the screen as a distant target enters the view. Each rung locks a readout, and the nearest mark brightens when the target's distance matches its step.

*designed · screen · reactive*<br>
Suggested methods — typography, geometry<br>
Controls — rung spacing, label density

### Crosshair Lock Snap

Loose crosshair rings tighten onto a small moving shape and the view zooms one notch closer. The rings meet around the target, and the shape stops jittering once every ring is locked.

*designed · screen · transition*<br>
Suggested methods — geometry, motion<br>
Controls — snap speed, ring size

### Pupil Narrowing Sun

Bright sun floods the eye and the pupil shrinks to a narrow slit. Glare at the edge of the view dims as the scene inside the eye settles into a crisp, high-contrast image.

*observed · body · transition*<br>
Suggested methods — refraction, lighting<br>
Controls — iris speed, glare spread

### Ultraviolet Tail Trace

A raptor sees faint violet paths left on the grass by running prey, drawn as glowing threads. Each thread brightens when the gaze lands on it and fades slowly behind the moving animal.

*imagined · body · loop*<br>
Suggested methods — color, lighting<br>
Controls — trace brightness, fade time

### Afterimage Hunt Trail

Each long stare leaves a colored afterimage that hangs on the screen as a soft ring. Repeated stares stack the rings, shifting them from green toward orange as they fade.

*imagined · abstract · loop*<br>
Suggested methods — feedback, color<br>
Controls — afterimage tint, stack limit

### Lens of Many Hawks

A raptor's view splits into many magnified lenses, each focused on a different branch of the same tree. The lenses drift together and merge into one sharp image as the bird settles on a single perch.

*imagined · scene · sustained*<br>
Suggested methods — instancing, depth<br>
Controls — lens count, overlap strength

## Stoop at Speed

Show a raptor's falling dive as a fast, narrow path where speed, air pressure and the target's motion decide each moment.

### Stoop Speed Ribbon

A falcon tips forward from a high perch and a thin ribbon of light streams behind it. The ribbon thickens as the bird accelerates and breaks into short dashes when it levels out above the field.

*observed · scene · once*<br>
Suggested methods — trails, motion<br>
Controls — ribbon width, fade rate

### Dive Angle Arc

An illustrative model draws the falcon's path as a curve that steepens toward the ground. A tangent line updates in real time and shows the dive angle as a number that rises as the curve bends.

*inferred · scene · sustained*<br>
Suggested methods — trails, geometry<br>
Controls — angle degrees, arc radius

### Pull Out Bend

At the bottom of the dive the bird's wings flare and its body bends upward in a sharp curve. A faint dust trail spreads behind as the bird flattens into level flight just above the grass.

*observed · body · transition*<br>
Suggested methods — displacement, motion<br>
Controls — pullout radius, wing flare

### Speed Shock Halo

A stylized halo gathers around a diving bird and stretches wider as its speed rises. The halo shrinks to a thin ring when the bird brakes, and the frame edges bend slightly with the speed.

*designed · screen · reactive*<br>
Suggested methods — distortion, depth<br>
Controls — halo size, speed scale

### Moving Target Lock

A dotted lead marker slides ahead of a running hare on the screen. The falcon's path bends toward the marker, and the marker shrinks as the dive closes the gap.

*designed · screen · reactive*<br>
Suggested methods — geometry, motion<br>
Controls — lead distance, prediction steps

### Flock Parts for a Stoop

A falcon drops into a flock of pigeons and the birds split apart in an expanding gap. The gap closes again behind the diving bird as the flock reforms into a tight sheet.

*observed · scene · reactive*<br>
Suggested methods — particles, fields<br>
Controls — parting radius, scatter speed

### Vertical Shaft of Air

A falling bird carves a vertical tunnel of clear air through a sea of mist. Each wall of the tunnel curls inward and fills behind the bird like water closing around a stone.

*imagined · landscape · sustained*<br>
Suggested methods — fluids, volumes<br>
Controls — shaft width, wind pressure

### Starlight Stoop Loop

A falcon falls toward a glowing star and its dive bends a faint line of light around the star. Each loop of the dive tightens the line until the bird circles the star at a fixed radius.

*imagined · cosmic · loop*<br>
Suggested methods — fields, motion<br>
Controls — pull strength, halo radius

## Talons and Strike

Show a raptor's grip and quick strike through closing shapes, tension and impact rings, kept gentle and free of harm.

### Talon Close Fan

Four toes snap closed around a perch in a fan-shaped sweep. Each toe tightens in turn, and a ring of faint pressure lines spreads outward from the grip point.

*observed · body · once*<br>
Suggested methods — animation, geometry<br>
Controls — toe count, close speed

### Grip Pressure Map

An illustrative map shows the pressure under a bird's foot as a warm pattern that grows where the toes tighten. Colors shift from blue to red as the grip deepens, then relax when the bird lets go.

*inferred · body · sustained*<br>
Suggested methods — color, fields<br>
Controls — pressure scale, grip spread

### Snap Strike Arc

A raptor drops its feet forward toward a moving lure on the ground. A short arc of motion trails follows the feet and vanishes once they touch down on the lure.

*observed · scene · once*<br>
Suggested methods — motion, trails<br>
Controls — arc height, trail fade

### Strike Window Timing

A moving lure sweeps across the screen while a bright window opens at a marker. A strike that lands inside the window snaps the lure into place with a ring of light.

*designed · screen · reactive*<br>
Suggested methods — geometry, motion<br>
Controls — window width, timing tolerance

### Impact Ring Stamp

A padded perch shows a soft ring of displacement when a foot lands on it. The rings spread outward, slow down, and fade across the wood's surface.

*observed · object · once*<br>
Suggested methods — displacement, distortion<br>
Controls — ring width, ring count

### Glass-Edged Talons

Each talon is a thin edge of clear glass that catches sunlight with a bright flash. The flashes run along the toes in sequence each time the foot taps the perch.

*imagined · body · loop*<br>
Suggested methods — reflection, lighting<br>
Controls — edge sheen, flash rate

### Growing Hook Crescent

A talon grows from a short hook into a longer curve as the bird leans forward. The new length locks into a crescent that stays fixed until the bird relaxes and the curve folds back to its first size.

*imagined · object · transition*<br>
Suggested methods — growth, animation<br>
Controls — hook length, curve tightness

### Lattice of Grip Bars

A grip is shown as a lattice of bars that tightens around a bright core. The bars sharpen into a dense cage and loosen into an open fan as the bird changes its hold.

*imagined · abstract · sustained*<br>
Suggested methods — sdf, geometry<br>
Controls — lattice density, grip tightness

## Thermal Rise

Show warm rising air as columns, bubbles and lift lines that a soaring bird reads and rides without flapping.

### Warm Bubble Column

Warm air rises from a sunlit field as a slow column of rounded bubbles. Each bubble swells, detaches and drifts upward until it cools into the open sky.

*observed · landscape · sustained*<br>
Suggested methods — fluids, volumes<br>
Controls — bubble rate, column width

### Lift Line Probe

A thin line of light tests the air ahead of a soaring bird and reports how fast the air rises. The line shortens and bends where lift is strongest and straightens where the air is calm.

*designed · screen · reactive*<br>
Suggested methods — fields, data<br>
Controls — probe count, lift scale

### Thermal Shimmer Stack

A column of heated air rises above a dark rooftop and bends the view of distant hills beyond it. The distortion wavers as the column breathes and drifts with the wind.

*observed · landscape · sustained*<br>
Suggested methods — refraction, distortion<br>
Controls — column height, shimmer rate

### Sink and Lift Map

A map shades warm lift zones in gold and cool sink zones in blue across a long ridge. A soaring bird's route threads through the gold patches and skirts the blue ones.

*designed · landscape · sustained*<br>
Suggested methods — color, fields<br>
Controls — sink zone, lift zone

### Ridge Wind Wall

Wind climbing a steep ridge forms a visible wall of streaming air. Soaring hawks drift up and down along its face, rising and sinking as each gust passes through.

*observed · landscape · loop*<br>
Suggested methods — fluids, trails<br>
Controls — wall height, flow speed

### Cumulus Tower Builds

Rising warm air condenses at its top and a white tower of cloud builds upward. The tower's base darkens and its crown flattens once the rising air stops.

*observed · landscape · transition*<br>
Suggested methods — growth, volumes<br>
Controls — tower height, tower speed

### Glowing Veins of Warmth

Across a dark planet, warm air rises through glowing veins that branch from the hot surface. The veins shine brighter where the rising air is strongest and dim into a cool haze at their tips.

*imagined · planetary · sustained*<br>
Suggested methods — particles, fields<br>
Controls — vein count, glow spread

### Sky Staircase of Warm Air

A bird climbs a staircase of warm air whose steps appear one by one under its feet. Each step holds for a beat and then drops away behind, leaving the bird rising in clean, even bounds.

*imagined · scene · loop*<br>
Suggested methods — volumes, motion<br>
Controls — step height, climb rate

## Owl Silent Flight

Show how soft wing edges, a wide facial disc and a quiet passage turn an owl's flight into a hush that is easy to picture.

### Sound Shadow Bubble

An illustrative model shows a quiet bubble forming around a gliding owl and dimming the sound rings the wings would otherwise send out. The bubble slides with the bird, and its edge fades softly where the sound thins out.

*inferred · scene · sustained*<br>
Suggested methods — audio, fields<br>
Controls — bubble radius, fade speed

### Snow Drop Stillness

A white owl drops onto deep snow and its wings lift a few flakes that drift down without a sound. The flakes hang in still arcs and settle slowly as the bird lifts out of frame.

*observed · landscape · once*<br>
Suggested methods — particles, fields<br>
Controls — flake count, drop height

### Facial Disc Dish

An illustrative model shows an owl's facial disc as a shallow dish that funnels sound toward its ears. Curved arcs bend along the disc and gather at the openings, brightening where the sound is strongest.

*inferred · body · sustained*<br>
Suggested methods — fields, audio<br>
Controls — disc curve, gain strength

### Silent Glide Counter

A counter on the screen ticks up with each wingbeat of a flying owl. The number stays at zero through a long glide, then wakes with a single tick when the bird flaps again.

*designed · screen · transition*<br>
Suggested methods — typography, data<br>
Controls — counter speed, flap count

### Moonlit Meadow Dim

Under a thin moon an owl glides low through a meadow, and its shadow fades out before it reaches the grass. The meadow light dims as the bird crosses the field and brightens again behind it.

*observed · scene · sustained*<br>
Suggested methods — lighting, shadows<br>
Controls — moon phase, hunt spread

### Hush Trail Afterglow

An owl's wing leaves a soft pale afterglow that fades without any sound trace. Each new stroke overwrites the previous glow, so the bird seems to fly through a clear, still layer of air.

*imagined · body · loop*<br>
Suggested methods — trails, feedback<br>
Controls — afterglow length, hush level

### Quiet Corridor Through Trees

A corridor of hushed air opens through a dense forest, and leaves at its edges stay still as the owl passes. The corridor closes behind the bird like a curtain drawn shut.

*imagined · landscape · sustained*<br>
Suggested methods — volumes, distortion<br>
Controls — corridor width, quiet depth

### Hush Owl Constellation

An owl formed from silent points of light crosses the night sky between stars. Each star it passes dims a little, then slowly brightens again once the owl has moved on.

*imagined · cosmic · loop*<br>
Suggested methods — particles, lighting<br>
Controls — star count, hush radius

## Falconry Partnership

Show the hooding, lure swinging and return flights that link a falconer and a trained falcon through short shared moments.

### Falcon Hood Lift

A leather hood is lifted from a falcon's head and the bird blinks in the sudden light. The view brightens as the hood slides off and drops away from the bird's face.

*observed · body · once*<br>
Suggested methods — masking, lighting<br>
Controls — hood speed, reveal width

### Jesses Trail Loop

Thin leather straps trail from a falcon's legs as it flies. Each strap curls and straightens with the wind, and the loose ends tie into a small loop at each landing.

*observed · object · sustained*<br>
Suggested methods — trails, motion<br>
Controls — jess length, loop tightness

### Glove Perch Hops

A falcon steps from a gloved hand to a perch in short hops. Each landing bounces slightly, and the perch settles into a flat line once the bird is steady.

*observed · scene · transition*<br>
Suggested methods — animation, geometry<br>
Controls — perch angle, hop count

### Lure Whirl Return

A falconer swings a lure on a line in wide circles, and the falcon chases it in a tightening spiral. Each loop pulls the bird closer until the lure is dropped at the falconer's feet.

*observed · landscape · loop*<br>
Suggested methods — motion, trails<br>
Controls — whirl radius, return speed

### Bell Chime Rings

A small bell on the falcon's leg rings each time the bird shifts its weight. The rings spread across the screen and grow fainter with every new chime.

*designed · screen · reactive*<br>
Suggested methods — audio, fields<br>
Controls — bell pitch, ring spread

### Bond Thread Between Hands

A thin ribbon of light links a falconer's glove to a falcon's perch. The ribbon grows brighter when the bird returns to the glove and dims when it flies off on a long chase.

*designed · scene · sustained*<br>
Suggested methods — ribbons, fields<br>
Controls — thread tension, bond glow

### Weight Dial Clock

A dial tracks a falcon's weight through the day as a slow clock hand. Each morning the hand creeps toward a target arc and resets once the bird is weighed again.

*designed · screen · loop*<br>
Suggested methods — time, typography<br>
Controls — hour count, clock hand

### Returning Falcon Bridge

A falcon's flight home to its handler forms a glowing arc across a desert of dunes. The arc hardens into a bridge that the falcon crosses to land on the glove.

*imagined · landscape · transition*<br>
Suggested methods — ribbons, geometry<br>
Controls — bridge span, arc height

## Vulture Wheel

Show vultures as patient, slow circling birds that read rising air and wheel together above open land.

### Wheel Glide Ring

A group of vultures glides in a wide, slow wheel above open plains. Each bird holds its wings flat and drifts around the rim of the same invisible circle.

*observed · landscape · loop*<br>
Suggested methods — trails, motion<br>
Controls — wheel radius, drift speed

### Scent Plume Gradient

An illustrative model paints a faint plume rising from the ground as a soft gradient that drifts downwind. Vultures wheel into the plume's edge, and a faint arrow turns toward the source as the gradient shifts.

*inferred · landscape · sustained*<br>
Suggested methods — fields, color<br>
Controls — plume spread, gradient speed

### Wingspan Scale Ticks

A line of tick marks is laid across the screen to measure a vulture's wingspan. The ticks count off and lock as the wings fully open, and a label reads the final span.

*designed · screen · once*<br>
Suggested methods — geometry, typography<br>
Controls — span marks, scale steps

### Kettle Gathering

A loose group of vultures forms a kettle that tightens into one slow column. New birds join from the edges, and the column narrows whenever a bird rises from below.

*observed · landscape · reactive*<br>
Suggested methods — particles, fields<br>
Controls — kettle radius, join rate

### Mesa Shadow Ring

A wide circle of shadow sweeps across a mesa as a group of soaring birds turns overhead. The ring grows and shrinks with the sun angle and breaks into dots over shadowed ridges.

*observed · landscape · sustained*<br>
Suggested methods — shadows, lighting<br>
Controls — ring diameter, sun angle

### Slow Wing Stall

A vulture stalls on the way down and hovers with its wings held wide. The motion pauses for a long beat, then resumes with a soft downward slide.

*observed · body · once*<br>
Suggested methods — motion, time<br>
Controls — stall length, lift moment

### Wheel Time Lapse

A day is compressed into a time-lapse where circling trails stack into bright rings. The rings sharpen during warm hours and soften as the sun drops toward the horizon.

*designed · landscape · loop*<br>
Suggested methods — time, trails<br>
Controls — day hours, wheel count

### Smoke Vulture Orbit

Vultures made of drifting smoke circle a dark planet in a wide, slow wheel. Their wakes spread into a band of faint dust that wraps the planet's middle each time they pass.

*imagined · planetary · loop*<br>
Suggested methods — particles, trails<br>
Controls — orbit count, wake density

## Raptor Life Stages

Show how a raptor's look, flight skill and hunting range change from fledgling to adult over several seasons.

### Head Color Fade

A young eagle's dark brown plumage lightens over several years until the head turns white. The change spreads through the feathers in patches and finishes at the crown.

*observed · body · transition*<br>
Suggested methods — color, time<br>
Controls — years count, fade speed

### Fledgling First Glide

A fledgling leaves the nest and drops in a shallow, unsteady glide. Its path dips and rises in short bursts until it lands on a low branch.

*observed · scene · once*<br>
Suggested methods — motion, trails<br>
Controls — glide distance, drop height

### Hunting Range Growth

Over many seasons a raptor's hunting range expands from a small circle into a wide ring across the valley. Each year adds a new band to the outer edge until the range settles at its full size.

*designed · landscape · transition*<br>
Suggested methods — growth, geometry<br>
Controls — range radius, year count

### Juvenile Wing Lag

An illustrative model shows a young bird's wingbeat lagging behind its body. The lag shrinks over the first months as coordination improves and the wingbeat matches the body's rhythm.

*inferred · body · sustained*<br>
Suggested methods — animation, displacement<br>
Controls — lag amount, wing span

### Seasonal Nest Calendar

A calendar ring marks each stage of a breeding season with a small glyph. The ring turns once a year, and the glyphs light in order from egg to fledged chick.

*designed · screen · loop*<br>
Suggested methods — typography, time<br>
Controls — month count, stage glyph

### Eye Color Deepens

A young raptor's pale eye darkens over several years into a deep gold. The color deepens slowly from the rim toward the center until the eye glows with a steady amber light.

*observed · body · transition*<br>
Suggested methods — color, lighting<br>
Controls — iris hue, eye glow

### Pair Spin Meeting

A breeding pair meets in midair, links feet briefly and spins in a tight spiral before parting. Their paths bind together for a moment and then separate again.

*observed · scene · reactive*<br>
Suggested methods — motion, trails<br>
Controls — spin tightness, meet duration

### Lineage Branch Tree

A family tree of raptors grows as glowing branches that carry each generation's colors. Each new branch sprouts from the nest root and fades into the sky above the valley.

*imagined · abstract · loop*<br>
Suggested methods — growth, geometry<br>
Controls — branch count, generation speed
