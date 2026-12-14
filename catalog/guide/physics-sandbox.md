[All domains](../README.md) · [Source data](../domains/physics-sandbox.json) · [Contribution guide](../../CONTRIBUTING.md)

# Physics Sandbox and Toy Games

Loose bodies, contraptions and falling materials react to a player's pushes, pulls and pours, then replay the chaos at slower or reversed speed.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Ragdoll Flops](#ragdoll-flops)
- [Contraption Builds](#contraption-builds)
- [Chain Reactions](#chain-reactions)
- [Destructible Stacks](#destructible-stacks)
- [Slingshot Launches](#slingshot-launches)
- [Falling Sand](#falling-sand)
- [Gravity Pickups](#gravity-pickups)
- [Slow Motion Replays](#slow-motion-replays)

## Ragdoll Flops

Limp figures tumble, bounce and settle under the same forces that move every loose object in the sandbox.

### Limp Drop Test

A stiff mannequin is released from a stepladder and collapses into a loose heap. Each joint folds in a different order before the limbs settle at odd angles.

*designed · body · once*<br>
Suggested methods — animation, motion<br>
Controls — drop height, limb slack

### Trampoline Floppy Bounce

A floppy figure bounces across a taut sheet and rises a little higher on every pass. At each peak its arms flail upward, then drop back in a loose cascade.

*designed · body · loop*<br>
Suggested methods — animation, displacement<br>
Controls — sheet tension, rebound height

### Stairwell Tumble

A cloth figure tumbles down a staircase and strikes every edge with a flat slap. Its head bounces last, flipping once before it rests on the bottom landing.

*designed · body · once*<br>
Suggested methods — animation, geometry, motion<br>
Controls — step count, spin rate

### Beanbag Sink

A figure drops onto a squashy beanbag and sinks until only its feet remain above the fabric. The bag slowly rebounds and pushes the body back out sideways.

*designed · object · once*<br>
Suggested methods — displacement, animation, shadows<br>
Controls — beanbag give, limb fold

### Dummy Row Topple

A row of mannequins sits on a sloped floor and begins to slide in a loose wave. Each figure falls into the next until the whole line lies in a slumped heap.

*designed · scene · sustained*<br>
Suggested methods — animation, instancing, motion<br>
Controls — dummy count, topple spread

### Sandbag Pendulum Drop

A sand-filled sack hangs from a crane and swings a limp arm in the wind. When the hook releases, the figure drops into a pile and sand sprays across the floor.

*observed · body · transition*<br>
Suggested methods — animation, displacement<br>
Controls — sack weight, sway rate

### Long Shadow Slump

A dropped figure casts a long shadow that stretches across the floor as the lamp swings. When the light steadies, the shadow folds into the body's collapsed outline.

*designed · scene · reactive*<br>
Suggested methods — shadows, animation, depth<br>
Controls — light angle, slump depth

### Extra Joint Knot

A figure with many extra hinges collapses into a knot of folded limbs. Each hinge that touches the ground unfolds with a snap and the knot slowly unravels into a line.

*imagined · body · reactive*<br>
Suggested methods — animation, geometry, distortion<br>
Controls — joint count, stretch length

## Contraption Builds

Assembled vehicles and machines roll, hover and lurch as the player connects wheels, rotors and jet thrusters.

### Three Wheel Cart

A wooden box rolls on three mismatched wheels and leans toward the odd one out. The cart wobbles through a tight arc and scrapes a pale groove in the sand.

*designed · object · sustained*<br>
Suggested methods — motion, animation, geometry<br>
Controls — wheel count, axle tilt

### Thruster Board Hover

A flat board lifts off the ground under two small thrusters. Orange exhaust fans out as the board wobbles in place, then drifts sideways across the floor.

*designed · object · sustained*<br>
Suggested methods — motion, fluids, lighting<br>
Controls — thrust power, hover height

### Rotor Frame Lift

Four rotors spin on a bent frame and push a dome of dust below it. When one rotor stalls, the frame tilts and the contraption drops onto a single corner.

*designed · object · loop*<br>
Suggested methods — motion, animation, volumes<br>
Controls — rotor speed, blade count

### Ramp Buggy Launch

A wheeled buggy races up a ramp and takes off with a long dust trail. Its back wheel keeps spinning in the air before the landing scatters grit across the track.

*designed · scene · once*<br>
Suggested methods — motion, trails, depth<br>
Controls — ramp angle, launch speed

### Pinwheel Chariot

A chariot built from spinning pinwheels coasts across a playroom floor. Each spoke catches the lamp light in turn, leaving a glittering arc of thin ribbons behind it.

*designed · object · loop*<br>
Suggested methods — animation, motion, ribbons<br>
Controls — spoke count, drive speed

### Hinged Walker Steps

A crude walker lifts one leg at a time and plants each foot on a small flat plate. Its frame shudders at every step and tips a plate over whenever a hinge sticks.

*designed · body · sustained*<br>
Suggested methods — animation, geometry, motion<br>
Controls — leg length, hinge count

### Engine Core Pulse

A cutaway engine shows a heat core that brightens on each beat of the piston. Light flickers through the frame and dims just before the next thrust fires.

*inferred · object · loop*<br>
Suggested methods — lighting, volumes, noise<br>
Controls — core glow, pulse rate

### Floating Gear Sky

A sky full of gears turns slowly, each gear carrying a small tower on its rim. As the gears slip over one another, the towers tilt and drift into a new formation.

*imagined · landscape · sustained*<br>
Suggested methods — motion, depth, scattering<br>
Controls — gear size, spin drift

## Chain Reactions

Each fall or trigger sets off the next piece, so one small push can spread across a long line of pieces.

### Domino Lane Fall

A long row of standing tiles falls one after another as a wave of motion runs down the lane. Each tile slaps the next with a clack until the whole row lies flat.

*designed · scene · once*<br>
Suggested methods — motion, geometry, displacement<br>
Controls — tile spacing, fall delay

### Marble Track Relay

A ball rolls down a ramp, flips a lever and sends a second ball down another ramp. Each handoff leaves a bright trail that splits at every switch.

*designed · scene · once*<br>
Suggested methods — motion, trails, geometry<br>
Controls — ramp count, ball speed

### Cup Cascade Pour

A plucked rope topples a row of paper cups, and the pour spills into a line of tin cans. The cascade runs down the table until the last can clatters off the edge.

*designed · scene · reactive*<br>
Suggested methods — motion, fluids, displacement<br>
Controls — rope length, cascade speed

### Fuse Across Crates

A lit fuse runs along a row of crates and each one tips sideways as the flame reaches it. The crates slide through the dust and leave pale streaks where they come to rest.

*designed · scene · once*<br>
Suggested methods — motion, lighting, trails<br>
Controls — fuse length, crate gap

### Pegboard Ricochet

A ball drops through a field of pegs and rings each one with a bright pitch. Its path leaves a stitched net of light lines that fades as the ball falls out of view.

*designed · scene · sustained*<br>
Suggested methods — motion, trails, refraction<br>
Controls — peg spacing, bounce count

### Spine and Bones Pulse

Thin bones fall from a central spine, sending a ripple of motion out to both sides. The spine sways back and forth while the whole skeleton folds down in a slow pulse.

*designed · scene · loop*<br>
Suggested methods — motion, lighting, instancing<br>
Controls — bone count, chain speed

### Wind Chime Chain

A row of hanging chimes sways in a steady breeze, and each one strikes the next. The clatter travels down the line and dies out at the last chime in the row.

*observed · scene · sustained*<br>
Suggested methods — motion, audio, instancing<br>
Controls — chime length, gust spacing

### Chain Rewound Backward

A falling chain plays backward, and each tile lifts from the floor back to standing. Light trails rewind along the row until the first tile stands before the marble returns.

*imagined · scene · transition*<br>
Suggested methods — time, motion, trails<br>
Controls — tile count, reverse speed

## Destructible Stacks

Stacks of loose pieces wobble, lose supports and topple under the cursor, testing where the weight actually sits.

### Pull the Base Block

A player slides one block from the lower course of a tall tower. The stack shudders, shifts and leans before folding into a pile of loose blocks.

*designed · object · once*<br>
Suggested methods — motion, fracture, trails<br>
Controls — pull speed, tower height

### Notch Cursor Cut

A cursor drags a notch through the base of a block tower and each pass shaves one layer. The tower sways and tilts, holding only until the last thin column gives way.

*designed · object · reactive*<br>
Suggested methods — fracture, masking, motion<br>
Controls — notch size, wobble gain

### Cardboard Box Split

A tall stack of cardboard boxes tips as one corner gives way. Each box splits along its seam and sheds flat panels across the floor in a loud clatter.

*designed · object · once*<br>
Suggested methods — fracture, meshes, motion<br>
Controls — card thickness, fracture count

### Pillow Stack Sag

A tower of pillows leans like a bent column, each cushion slightly squashed under the weight above. A slow sag starts at the base and the top pillow slips sideways off the stack.

*designed · object · sustained*<br>
Suggested methods — displacement, animation, shadows<br>
Controls — pillow count, lean angle

### Sandcastle Breach

A sandcastle wall takes one hard knock and a crack races down its turret. Wet sand slumps in a soft fan, rolls into the moat and the tower sinks lower with each slide.

*designed · object · once*<br>
Suggested methods — fracture, fluids, particles<br>
Controls — wall height, wet ratio

### Cone Stack Settle

A stack of traffic cones on wet pavement wobbles in a gust and settles into a new tilt. Each cone sets down with a small bounce and casts a short shadow on the stones.

*observed · object · sustained*<br>
Suggested methods — motion, geometry, shadows<br>
Controls — cone count, wobble decay

### Book Pile Tilt

A tall stack of books tilts when a shelf is opened beneath it. The bottom volume slides, its spine fans open and the rest of the stack lies flat in a stepped heap.

*observed · object · reactive*<br>
Suggested methods — motion, depth, shadows<br>
Controls — page thickness, tilt angle

### Weight Sorting Stack

A tower of mixed objects rearranges itself so the heaviest pieces sink to the base. Each piece slides into a notch in the stack until the colors settle into distinct layers.

*imagined · object · transition*<br>
Suggested methods — motion, geometry, color<br>
Controls — weight spread, sort speed

## Slingshot Launches

Projectiles are pulled back, released and carried through arcs that end in impacts on towers and targets.

### Band Pulled Back

A slingshot band stretches into a tight V as a stone is drawn back in its pouch. The band snaps forward and the stone leaves with a thin streak of light.

*designed · object · once*<br>
Suggested methods — motion, geometry, ribbons<br>
Controls — band stretch, pull angle

### Aim Dots Bend

Dotted aim lines curve from a pulled stone toward a distant tower. As the stretch changes, the dotted path slides across the sky and locks onto the target.

*designed · screen · reactive*<br>
Suggested methods — trails, geometry, lighting<br>
Controls — pull angle, dot spacing

### Tower Brace Impact

A stone hits the lower floor of a wooden tower and the frame bends backward. Beams unlock in a ripple and the top floor sways before settling into a permanent lean.

*designed · scene · once*<br>
Suggested methods — fracture, displacement, motion<br>
Controls — tower height, impact force

### Ball Volley Breach

A volley of balls streaks into a stacked castle and each one knocks a new hole in the wall. Dust blows out of every gap until the surviving towers stand against a clear sky.

*designed · scene · sustained*<br>
Suggested methods — motion, particles, trails<br>
Controls — volley count, drop spacing

### Catapult Relay Throw

A catapult flings a stone over a ridge and the stone bounces into a second catapult. Each relay throw extends the arc and the sky fills with rising trails of dust.

*designed · scene · once*<br>
Suggested methods — motion, trails, depth<br>
Controls — arm angle, relay count

### Bird Chain Launch

A slingshot sends a paper bird across a fence of targets and it bursts into a shower of scraps. The next bird is loaded into the same pouch and the cycle repeats.

*designed · scene · loop*<br>
Suggested methods — motion, instancing, trails<br>
Controls — bird count, strike delay

### Pebble on a Crosswind

A thrown pebble leaves a wide arc that bends in a crosswind before dropping. Its path catches a brief flash of light at each slow rotation of the stone.

*observed · object · once*<br>
Suggested methods — trails, lighting, depth<br>
Controls — launch speed, wind drift

### Slingshot Moon Loop

A slingshot flings a stone past the painted sky and it returns as a tiny moon. The moon circles a sandbox planet and drops back into the pouch on each sweep.

*imagined · planetary · loop*<br>
Suggested methods — trails, motion, geometry<br>
Controls — pull strength, orbit tilt

## Falling Sand

Grains, powders and liquids pour, pile and flow through the sandbox, with each cell reacting to its neighbors.

### Pouring Sand Cone

A thin stream of sand pours from a nozzle and piles into a cone on the floor. The slope steepens until the edges slump in small avalanches.

*designed · scene · sustained*<br>
Suggested methods — particles, fluids, geometry<br>
Controls — pour rate, column width

### Two Colored Walls

Two walls of colored sand approach from opposite sides and meet at a sloped seam. Where the colors touch, grains swap places and the seam becomes a striped line.

*designed · scene · reactive*<br>
Suggested methods — particles, fields, color<br>
Controls — grain palette, wall thickness

### Water Into Sand Bed

Water poured onto a sand bed soaks into the top layer and darkens the surface. The wet grains sink into a pool that drains through the bed and leaves a clear puddle.

*designed · scene · reactive*<br>
Suggested methods — fluids, particles, refraction<br>
Controls — water volume, sand depth

### Hourglass Flow

Grains trickle through the narrow neck of an hourglass into a growing cone below. The upper bulb empties from its edges inward until the glass is turned and the flow restarts.

*observed · object · loop*<br>
Suggested methods — particles, volumes, motion<br>
Controls — neck width, fill ratio

### Powder Grain Close-Up

A close lens follows a single grain of powder as it lands on a pale surface. Its impact pushes a ring of dust outward and tiny specks lift and settle back down.

*observed · micro · once*<br>
Suggested methods — particles, displacement, lighting<br>
Controls — grain size, impact ring

### Magnet Iron Fan

A hand-held magnet pulls a fan of dark iron grains out of a sand pile. The grains rise in a streaming arc and fall back into the heap when the magnet is removed.

*designed · object · reactive*<br>
Suggested methods — particles, fields, motion<br>
Controls — magnet strength, iron share

### Layered Cavern Slides

Grain dunes build up in a cross section of cavern, where layers slide down the far wall. Each layer settles at its own angle and forms a separate sharp slope.

*inferred · scene · sustained*<br>
Suggested methods — particles, depth, geometry<br>
Controls — cavern depth, dune slope

### Liquid Grain Lattice

Grains arrange themselves into a lattice that flows like a liquid across the floor. The lattice swells, slips and reforms into a new pattern each time a cell rotates.

*imagined · scene · loop*<br>
Suggested methods — particles, procedural, color<br>
Controls — cell size, lattice sway

## Gravity Pickups

A hand-held pull-and-hold tool lifts loose things, carries them through the air and sets them down in new places.

### Tether Lift Grab

A pull-and-hold tether reaches out and grips a loose crate. The crate rises off the ground and hangs in a faint blue cradle while the cables draw toward the hand.

*designed · object · reactive*<br>
Suggested methods — motion, trails, geometry<br>
Controls — tether length, lift speed

### Carry Through a Room

A lifted barrel swings through a crowded room as the player walks. Its shadow tracks across the floor and the tether bends to keep the barrel level.

*designed · scene · sustained*<br>
Suggested methods — motion, depth, shadows<br>
Controls — carry height, sway limit

### Drop on a Target

A held can is released above a painted circle on the floor. It falls, bursts into a small puff of paper and sends a few pebbles skipping outward.

*designed · object · once*<br>
Suggested methods — motion, fracture, particles<br>
Controls — drop height, impact spread

### Release Shockwave Ring

A release wave pushes a pulsing ring outward from the tether and shoves nearby cans and pillows aside. Each object tilts away from the pulse and settles back on the floor.

*designed · object · once*<br>
Suggested methods — lighting, trails, displacement<br>
Controls — ring radius, pulse count

### Hold to Spin Ball

A held ball spins faster the longer the player holds it. Its color shifts from dull gray to hot white at top speed, then the release throws it across the room.

*designed · object · sustained*<br>
Suggested methods — motion, animation, lighting<br>
Controls — spin rate, hold time

### Balloon Bunch Lift

A bunch of balloons lifts a toy and drifts it up near the ceiling. Their strings sway in a slow loop until the toy is pulled back down.

*designed · object · loop*<br>
Suggested methods — motion, ribbons, depth<br>
Controls — balloon count, rise speed

### Magnet Crane Scrap

A magnetic crane lifts a scrap car and holds it at a tilt above the yard. The car sways in a steady arc and drops with a metallic clang when the magnet clicks off.

*observed · object · transition*<br>
Suggested methods — motion, lighting, depth<br>
Controls — magnet strength, sway period

### Gravity Tide Reversed

A sweep of the tether flips gravity for nearby objects and they rise toward the sky in a slow tide. Floors and walls peel upward until the room settles back as the tether lets go.

*imagined · scene · transition*<br>
Suggested methods — motion, depth, time<br>
Controls — flip speed, fall reach

## Slow Motion Replays

Replays and time warps reveal the same chaos at slower or reversed speed, using framing and color to mark what matters.

### Slow Motion Toss

As a thrown object nears a wall, time slows to a crawl. Its spinning seams show each rotation, and dust hangs in the air around its arc before the impact.

*designed · scene · transition*<br>
Suggested methods — time, motion, trails<br>
Controls — slow factor, trail length

### Rewind to Setup

The whole collapse reverses and each fallen block rises back onto its original place. Color drains toward a cool blue as the stack reassembles in the reverse order of its fall.

*designed · scene · transition*<br>
Suggested methods — time, motion, color<br>
Controls — rewind speed, fade cool

### Replay Camera Sweep

A replay camera circles a collapsed tower and tightens its frame on the first piece to fall. Each lens move reveals the exact slide angle that started the chain.

*designed · screen · transition*<br>
Suggested methods — camera, motion, depth<br>
Controls — orbit speed, zoom depth

### Impact Highlight Ring

At the moment of collapse, a ring of colored light marks the piece that started it. The ring pulses in time with the motion and fades as the replay moves on.

*designed · screen · reactive*<br>
Suggested methods — masking, color, lighting<br>
Controls — ring width, pulse rate

### Motion Heat Overlay

A replay overlay tints each moving object from blue for slow to red for fast. The tints drift across the sandbox as pieces slide, tumble and settle into place.

*inferred · screen · sustained*<br>
Suggested methods — color, data, fields<br>
Controls — heat scale, overlay opacity

### Ghost Trail Replay

A translucent ghost of each thrown object lingers behind it in the replay. The ghosts fade slowly and reveal the path each piece took through the chaos.

*designed · scene · sustained*<br>
Suggested methods — trails, reflection, depth<br>
Controls — ghost count, fade length

### Grainy Replay Film

A recorded run plays back as grainy, low-frame footage with sand and dust drifting through the picture. The image jitters as the playback speeds up and settles when the camera stops.

*designed · scene · transition*<br>
Suggested methods — noise, texture, post<br>
Controls — grain amount, jitter rate

### Replay Loop Galaxy

The replay zooms out until the sandbox floor becomes a pale grid and each fallen block turns into a small star. Every collapse is retold as a slow spiral of light across a black void.

*imagined · cosmic · loop*<br>
Suggested methods — time, depth, particles<br>
Controls — zoom rate, spiral tightness
