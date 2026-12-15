[All domains](../README.md) · [Source data](../domains/quests.json) · [Contribution guide](../../CONTRIBUTING.md)

# Quests and Objective Markers

Mark who offers a task, point the way to its target, record progress in the log and seal it once the work is done.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Giver Marks](#giver-marks)
- [Objective Pings](#objective-pings)
- [Waypoint Beams](#waypoint-beams)
- [Needle Guides](#needle-guides)
- [Crumb Routes](#crumb-routes)
- [Ledger Entries](#ledger-entries)
- [Completion Stamps](#completion-stamps)
- [Imagined Guidance](#imagined-guidance)

## Giver Marks

Show who holds a task and how their marker changes from available to ready to finished.

### Hovering Exclamation

A small golden mark floats above a traveler's head and bobs gently. When the player steps within range, the mark brightens and tilts toward them.

*designed · body · loop*<br>
Suggested methods — sprites, lighting, motion<br>
Controls — bob height, glow pulse, hover period

### Question Mark Dims

A glowing question mark over a tavern door fades from gold to gray once its task is taken. A thin ring of light sweeps out from the sigil before it dims.

*designed · object · transition*<br>
Suggested methods — color, lighting, sprites<br>
Controls — tint depth, sigil size, fade time

### Notice Board Glow

A torch flickers across a notice board and catches the bright edge of one pinned parchment. The pins drop away one by one as each notice is read.

*observed · object · once*<br>
Suggested methods — lighting, decals, reflection<br>
Controls — pin count, flicker rate, paper curl

### Crowded Market Marks

Several giver marks hang above the stalls of a busy market. Walking past one lifts its mark, and the others shrink as their distance from the viewer grows.

*designed · scene · reactive*<br>
Suggested methods — sprites, instancing, depth<br>
Controls — marker count, wave speed, fade distance

### Ring of Three Gates

Three concentric rings of runes orbit a city gate, each in a different colour. A ring slows and dims whenever a nearby task grows harder, until the outer ring stops at deep red.

*imagined · scene · sustained*<br>
Suggested methods — fields, lighting, animation<br>
Controls — ring count, rotation speed, ring spacing

### Bell on the Signpost

A small bell icon on a signpost sends a visible ripple across the sign when the player nears it. Each ripple fades before the next chime begins.

*designed · object · reactive*<br>
Suggested methods — sprites, audio, displacement<br>
Controls — bell size, ripple width, chime decay

### Ghost Herald Mark

A translucent herald stands at a crossroads with a mark that spins above one palm. Each turn unfolds the mark into a small map, and it folds back into a sigil.

*imagined · body · loop*<br>
Suggested methods — volumes, refraction, fields<br>
Controls — ghost opacity, mark spin, shimmer rate

### Handshake Sigil

A giver and a player press hands and a sigil passes from the giver's palm to the player's. The giver's mark goes dark as the player's mark lights up.

*designed · body · transition*<br>
Suggested methods — sprites, color, animation<br>
Controls — sigil spread, accept time, glow fade

## Objective Pings

Flash short pulses that draw the eye toward a task target without blocking the scene behind it.

### Single Pulse Ring

A pale ring blooms around a distant lever and expands outward once. The ring stops at the edge of the lever's shadow and dissolves into the scene.

*designed · screen · once*<br>
Suggested methods — sprites, distortion, fields<br>
Controls — ring radius, pulse width, fade time

### Heartbeat on the Ridge

A faint ping beats on a far ridge every few seconds. Each beat lights a thin line of grass before it fades back to the ordinary color of dusk.

*designed · landscape · loop*<br>
Suggested methods — sprites, lighting, time<br>
Controls — pulse period, ridge glow, decay time

### Ping Behind a Wall

A target hidden behind a stone wall sends a soft glow through the masonry. The glow sharpens into a clean outline when the player steps into the wall's line of sight.

*designed · object · reactive*<br>
Suggested methods — masking, lighting, depth<br>
Controls — wall thickness, ping strength, bleed radius

### Sonar Sweep

A sonar-style sweep crosses a dark harbor and leaves faint echoes on each buoy it touches. The echoes linger briefly before the sweep returns to its starting point.

*observed · landscape · loop*<br>
Suggested methods — sprites, motion, audio<br>
Controls — sweep speed, arc width, echo count

### Chain of Pings

Several pings appear in sequence along a road and light one after another toward the goal. The trail between them fades behind the last one as the goal lights up.

*designed · scene · sustained*<br>
Suggested methods — sprites, trails, time<br>
Controls — ping spacing, chain length, trail fade

### Stone in the Pool

A stone drops into a still pool and sends concentric ripples toward a distant marker. The outermost ring brushes the marker's base and fades away.

*designed · landscape · once*<br>
Suggested methods — fluids, displacement, lighting<br>
Controls — ring count, ripple speed, fade radius

### Imagined Heartwave Flight

A pulse of warm light folds itself into a bird and flies from one hilltop to the next. Its wake bends the sky into long stripes that snap back as the bird lands.

*imagined · landscape · loop*<br>
Suggested methods — fields, refraction, trails<br>
Controls — wave height, flight speed, trail curl

### Ping Swarm Choir

A cloud of tiny pings rises from a bell tower and disperses across a town. Each ping sings a note when it reaches the player, and the swarm then re-forms on the target.

*imagined · scene · reactive*<br>
Suggested methods — particles, instancing, audio<br>
Controls — swarm size, pitch spread, return speed

## Waypoint Beams

Raise vertical light columns that mark a far destination and thin or fade as the traveller closes in.

### Column of Dust Light

A shaft of light rises from a distant tower through dust hanging over the plain. The column thins and dims as the traveler walks toward its base.

*observed · landscape · sustained*<br>
Suggested methods — volumes, scattering, lighting<br>
Controls — column width, dust density, fade distance

### Lighthouse Sweep

A coastal lighthouse turns a narrow beam across the water and returns to the same point every few seconds. A waypoint beam borrows this slow sweep so the goal stays visible as the path turns.

*observed · landscape · loop*<br>
Suggested methods — volumes, lighting, motion<br>
Controls — beam sweep, beam width, pulse period

### Column Through Fog

Thick fog hides the top of a waypoint column and leaves a glowing pillar rising into gray. When the fog lifts, the beam's top tapers into a bright point.

*observed · landscape · transition*<br>
Suggested methods — volumes, scattering, depth<br>
Controls — beam height, fog density, burn off

### Rain-Lit Column

Rain falls through a waypoint column and bends into thin lines of light. Where drops strike the pavement, small splashes flash and fade across the street.

*observed · scene · sustained*<br>
Suggested methods — refraction, particles, lighting<br>
Controls — drop density, column height, splash glow

### Beam Bridges the Gap

A waypoint beam tilts sideways to span a chasm and forms a narrow glowing arch. Once the arch touches the far rim, the beam stands upright again over the new ground.

*designed · scene · transition*<br>
Suggested methods — volumes, fields, depth<br>
Controls — gap width, bridge speed, beam tilt

### Ghost Pillar Lean

A translucent pillar stands at the edge of the screen and leans toward the goal. Its edges shimmer gently and straighten whenever the player turns to face it.

*designed · screen · loop*<br>
Suggested methods — volumes, motion, distortion<br>
Controls — pillar width, lean angle, shimmer rate

### Imagined Mirror Column

Several mirrored columns rise from a dune and reflect the sky onto one another. Each reflection bends slightly toward the destination, so the furthest one points the way home.

*imagined · landscape · sustained*<br>
Suggested methods — reflection, refraction, volumes<br>
Controls — column count, mirror depth, shift speed

### Imagined Root Beam

A beam of light sinks from the planet's surface into its crust and returns as a bright thread. Where the thread climbs back out, it lifts the traveler's marker into the sky.

*imagined · planetary · transition*<br>
Suggested methods — fields, volumes, displacement<br>
Controls — root depth, rise speed, surface glow

## Needle Guides

Turn heading indicators toward goals and show uncertainty when the target lies behind the viewer.

### Brass Needle Turn

A brass needle swings toward a new goal and overshoots by a small arc. It shivers twice in a sunlit window before it settles on the north-east mark.

*observed · object · once*<br>
Suggested methods — animation, lighting, motion<br>
Controls — needle speed, overshoot, settle time

### Wobbling Heading

A pocket compass in a hand wobbles as the wearer walks over rough ground. The needle settles into a steady direction only when the traveler pauses.

*observed · body · sustained*<br>
Suggested methods — animation, motion, depth<br>
Controls — wobble width, return rate, tilt angle

### Magnetic Interference

A nearby ore deposit pulls a compass needle into loose arcs. As the walker moves away from the deposit, the needle steadies and points again toward the goal.

*observed · scene · reactive*<br>
Suggested methods — fields, displacement, noise<br>
Controls — field strength, jitter rate, return delay

### Needle Behind the Back

A compass arrow flips 180 degrees when the goal lies behind the viewer. Its color shifts from blue to amber as it rotates through the turn.

*designed · screen · transition*<br>
Suggested methods — motion, refraction, color<br>
Controls — flip angle, arrow glow, fade time

### Floating Compass Rose

A compass rose floats above the road and turns slowly around a bright center. Each cardinal mark glows as the heading passes it.

*designed · screen · loop*<br>
Suggested methods — geometry, color, motion<br>
Controls — rose size, spin rate, ring thickness

### Dial in the Snow

A compass rose is traced in a snowdrift and gradually covered by drifting flakes. Only the tip of the needle stays visible as the wind builds.

*observed · landscape · once*<br>
Suggested methods — decals, displacement, masking<br>
Controls — dial radius, drift speed, dusting depth

### Imagined Lodestone Choir

Floating lodestones hum at different pitches and tilt the nearby air. Each one aligns the light around it to point the viewer toward its own goal.

*imagined · scene · sustained*<br>
Suggested methods — particles, audio, fields<br>
Controls — lode count, pitch shift, field reach

### Imagined Bent Iron Rain

Iron grains fall through the air and curve into trails that lean toward a magnet on the far hill. As the player moves, every curved trail turns to keep pointing at the hill.

*imagined · scene · reactive*<br>
Suggested methods — particles, fields, trails<br>
Controls — grain count, bend radius, trail decay

## Crumb Routes

Lay a sequence of marks that lead through a route and dissolve once the walker has passed.

### Guide Prints in Frost

Faint guide prints appear one by one across a frost-covered field, just ahead of the walker. Each print softens as the thaw spreads in from the edge of the path.

*observed · landscape · sustained*<br>
Suggested methods — decals, displacement, time<br>
Controls — step spacing, frost depth, melt rate

### Pebble Cairns

Pebbles set on a stone path form a small cairn at each turning point. As the sun moves, each pebble's shadow stretches toward the next cairn.

*observed · landscape · once*<br>
Suggested methods — decals, lighting, shadows<br>
Controls — pebble count, stack height, shadow length

### Ember Crumbs

Glowing crumbs drift from one step of a stair to the next and stay bright for a moment. Each crumb dims after the walker's foot passes over it.

*designed · scene · loop*<br>
Suggested methods — particles, trails, lighting<br>
Controls — crumb spacing, glow life, drift speed

### Quest Line Through Bazaar

A thin ribbon runs through a crowded market, lifting above heads and sinking below stalls. The ribbon slackens and drops behind the player once they pass each turn.

*designed · scene · reactive*<br>
Suggested methods — ribbons, motion, depth<br>
Controls — thread width, sway speed, lift height

### Chalk Hint Arrows

A chalk arrow appears on a brick wall and smears slightly as a hand passes over it. The arrow's tail fades into the grain of the brick.

*observed · object · once*<br>
Suggested methods — decals, texture, lighting<br>
Controls — arrow size, chalk grain, smear width

### Dissolving Path

A glowing path across a meadow breaks into drifting motes once the player has walked it. The motes rise and scatter, leaving bare grass where the path used to run.

*designed · landscape · transition*<br>
Suggested methods — particles, masking, time<br>
Controls — dissolve speed, dust count, trail length

### Imagined Scent Trail

A faint colored scent curls off each waypoint and drifts toward the goal on the wind. The plumes trail in order, each one a little brighter where the wind pushes it.

*imagined · landscape · loop*<br>
Suggested methods — particles, fields, color<br>
Controls — scent hue, drift speed, plume width

### Imagined Echo Lane

A lane of light repeats itself a few seconds behind the walker, like a sound echo. The echoes meet at the next corner and merge into one bright gate.

*imagined · scene · sustained*<br>
Suggested methods — ribbons, geometry, time<br>
Controls — lane width, echo delay, fade length

## Ledger Entries

Write, strike and reorder quest log entries as new information arrives and tasks change.

### Ink Line Appears

A new line of ink writes itself across a blank page in a quest log. The nib pauses at each word and then carries on to the end of the sentence.

*designed · object · once*<br>
Suggested methods — typography, animation, masking<br>
Controls — line length, ink speed, nib width

### Strikethrough Note

A completed entry in a quest log receives a single diagonal stroke through its text. The stroke draws from left to right and the text greys as the line completes.

*designed · object · transition*<br>
Suggested methods — typography, masking, color<br>
Controls — stroke width, strike speed, fade level

### Page Turn Reorder

A quest log page curls over and a new entry rises to the top. The entries below shift down one step as the page settles flat again.

*designed · object · transition*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — page curl, turn speed, shadow depth

### Blotted Entry

A drop of ink falls onto a quest entry and spreads through the paper fibers. The blot covers part of a line and leaves the words beneath it unreadable.

*observed · micro · once*<br>
Suggested methods — fluids, texture, decals<br>
Controls — blot size, ink spread, drip length

### Weathering Ledger

Old entries in a log slowly fade as the paper yellows around their ink. Recent lines keep their dark tone and stand out against the older pages.

*observed · object · sustained*<br>
Suggested methods — texture, decals, lighting<br>
Controls — fiber depth, fade rate, page tone

### Torn Corner Update

A corner of a quest page tears away to reveal a fresh entry beneath. The torn flap flutters briefly before settling flat on the desk.

*designed · object · once*<br>
Suggested methods — fracture, meshes, lighting<br>
Controls — tear length, flap angle, paper thickness

### Imagined Living Log

A quest log grows new lines from its spine when the player finds a clue. Each line stretches toward the reader until the entry settles into place.

*imagined · body · reactive*<br>
Suggested methods — typography, growth, feedback<br>
Controls — line growth, ink pull, entry length

### Imagined Mirror Ledger

A reflected page writes its entries backward while the true page writes them forward. The two texts meet in the middle and swap places in a slow loop.

*imagined · object · loop*<br>
Suggested methods — typography, reflection, time<br>
Controls — mirror offset, rewrite speed, reverse rate

## Completion Stamps

Press a finished mark onto a task item, document or seal and let it settle with a readable aftereffect.

### Wax Seal Press

A warm wax seal is pressed onto a letter and spreads around the edge of the stamp. The ring of wax cools to a dull red as the stamp lifts away.

*observed · object · once*<br>
Suggested methods — fluids, lighting, displacement<br>
Controls — seal diameter, press depth, wax ring

### Rubber Stamp Strike

A rubber stamp strikes a folded task card and leaves a crisp blue mark. Faint smudges trail the edge where the stamp rocked slightly before lifting.

*observed · object · once*<br>
Suggested methods — decals, displacement, color<br>
Controls — ink density, strike force, smudge width

### Hot Iron Brand

A hot iron brand marks a wooden crate with a completion sigil. Sparks rise from the burn and fade as the brand cools to a dark outline.

*observed · object · once*<br>
Suggested methods — particles, lighting, fracture<br>
Controls — brand size, spark count, heat glow

### Stamped Document Bloom

A large green stamp lands on a document and blooms outward before settling. The bloom fades into the paper so the stamp seems to be part of the page.

*designed · screen · transition*<br>
Suggested methods — sprites, color, depth<br>
Controls — bloom radius, stamp scale, fade time

### Thumb Seal in Clay

A thumb presses into soft clay and leaves a whorled print at the center of the seal. The print darkens slowly as the clay dries around its ridges.

*observed · body · reactive*<br>
Suggested methods — decals, texture, lighting<br>
Controls — print whorl, press width, dry time

### Ink Tally Strokes

A row of tally strokes is drawn beside a quest name, one for each completed step. Each stroke draws in a short loop before the next one begins.

*designed · object · loop*<br>
Suggested methods — typography, motion, color<br>
Controls — stroke count, stroke speed, tally gap

### Imagined Frost Seal

A wax-like frost forms over a finished objective and spreads into a pale seal. Hairline cracks run through the seal as it hardens into a clear glassy stamp.

*imagined · object · transition*<br>
Suggested methods — growth, distortion, lighting<br>
Controls — frost spread, crack count, seal depth

### Imagined Stamp Migration

Completed ink marks lift from a page and fly back to the desk to rest in their own boxes. Each mark drops into place and the page waits for the next one.

*imagined · object · loop*<br>
Suggested methods — particles, motion, time<br>
Controls — ink count, return time, flight arc

## Imagined Guidance

Invent guidance forms that bend light, sound or time to lead a traveller toward a purpose.

### Chord of Light

Taut strings of light stretch across a valley and hum at different pitches. The traveler walks toward the note that sounds clearest in the chord.

*imagined · scene · sustained*<br>
Suggested methods — ribbons, audio, lighting<br>
Controls — string count, pitch spread, glow width

### Time-Lens Lane

A row of lenses stretches across a canyon and shows each traveler's path a few seconds late. The lenses slide into one line when the traveler reaches the right fork.

*imagined · landscape · transition*<br>
Suggested methods — time, refraction, depth<br>
Controls — lens count, delay spread, focus speed

### Gravity Spindle

A spindle of soft gravity turns above a moon and pulls loose debris into a spiral. Each spiral curls toward a distant ridge, the next point on the route.

*imagined · planetary · loop*<br>
Suggested methods — fields, motion, trails<br>
Controls — spindle tilt, pull radius, orbit rate

### Coloured Breeze Corridor

A breeze carries a faint color through a city street and brightens each doorway it passes. Doorways that lead toward the goal glow longest after the breeze fades.

*imagined · scene · reactive*<br>
Suggested methods — fields, particles, color<br>
Controls — breeze hue, gust width, drift speed

### Sound-Built Bridge

A low chord builds a line of glowing steps across a gorge, one step at a time. The steps fuse into a bridge as the last note fades into the stone.

*imagined · scene · once*<br>
Suggested methods — audio, geometry, lighting<br>
Controls — span length, note count, rise time

### Thought-Thread Guide

A thin thread of light leaves a traveler's temple and points toward whatever they are curious about. The thread tightens when they look at the goal and loosens when they look away.

*imagined · body · reactive*<br>
Suggested methods — ribbons, feedback, noise<br>
Controls — thread length, pull strength, flicker rate

### Inverted Sky Chart

An inverted star chart hangs over a desert and turns slowly with the night. Its brightest line points to the destination and stays aligned as the stars drift.

*imagined · cosmic · sustained*<br>
Suggested methods — reflection, geometry, time<br>
Controls — chart scale, star count, turn period

### Ripple Lattice Guide

A lattice of small glowing nodes hangs above a field and ripples in turn toward the goal. Each node brightens in sequence and fades behind the lead wave.

*imagined · landscape · loop*<br>
Suggested methods — sdf, displacement, instancing<br>
Controls — node spacing, ripple speed, node glow
