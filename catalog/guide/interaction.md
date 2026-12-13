[All domains](../README.md) · [Source data](../domains/interaction.json) · [Contribution guide](../../CONTRIBUTING.md)

# Games and Interfaces

Visual cues connect a player's input to changes in menus, characters, shared spaces and game worlds.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Focus and Accessibility](#focus-and-accessibility)
- [Touch and Gestures](#touch-and-gestures)
- [Movement and Momentum](#movement-and-momentum)
- [Abilities and Status](#abilities-and-status)
- [Pickups and Rewards](#pickups-and-rewards)
- [Wayfinding and Maps](#wayfinding-and-maps)
- [Playing Together](#playing-together)
- [Puzzles and Simulations](#puzzles-and-simulations)

## Focus and Accessibility

Players can follow selection, timing and sound direction through changes in outline, texture and position.

### Corner Relay

Four corner marks frame the selected button. On a sideways move the leading pair reach the next button first, then the trailing pair close around it.

*designed · screen · reactive*<br>
Suggested methods — sdf, animation<br>
Controls — bracket length, transfer time, inset distance

### One-Switch Branch

A small branch visits each choice in turn, shedding one leaf per beat. Pressing the switch folds the remaining leaves into a check mark beside the chosen item.

*designed · screen · loop*<br>
Suggested methods — sprites, masking, time<br>
Controls — scan interval, leaf count, selection pause

### Sound at the Window

A footstep, bell or splash leaves a distinct pictogram on the nearest screen edge. Turn toward the source and the mark slips into place above it.

*designed · screen · reactive*<br>
Suggested methods — audio, sprites, geometry<br>
Controls — bearing spread, symbol size, linger time

### Same Pattern Club

Selecting a striped puzzle piece reveals matching stripes inside its possible sockets. Other sockets keep their dots or checks until the piece leaves the board.

*designed · object · reactive*<br>
Suggested methods — texture, masking, decals<br>
Controls — stripe spacing, dot radius, pattern inset

### Quiet Page Turn

With reduced motion selected, the old inventory page fades in place. A fixed border holds the selected slot as the next page appears inside the same frame.

*designed · screen · transition*<br>
Suggested methods — compositing, masking<br>
Controls — fade duration, anchor inset, border width

### Under the Reading Glass

A magnified copy of a tiny map symbol opens beside the cursor. A thin line keeps its origin visible as the copy shifts clear of the screen edge.

*designed · screen · sustained*<br>
Suggested methods — compositing, masking, geometry<br>
Controls — magnification, lens offset, leader width

### Bookmark in the Margin

Opening an item folds a small tab over its row in the list behind it. On return the tab unfolds beneath the row and leaves a thick underline.

*designed · screen · transition*<br>
Suggested methods — geometry, animation, depth<br>
Controls — tab depth, fold angle, return delay

### Beat Between Palms

Two hand silhouettes approach along the lower border and meet on each musical beat. Held notes keep the palms together until the release point.

*designed · screen · loop*<br>
Suggested methods — time, geometry, audio<br>
Controls — beat lead, contact hold, palm width

## Touch and Gestures

Contact marks show where a gesture begins, how far it has progressed and what releasing it will do.

### Dry Thumbprint

A tap leaves nested broken ovals at the point of contact. The narrow ridges dry away first, leaving one short dash where the tap landed.

*designed · screen · once*<br>
Suggested methods — sdf, masking, texture<br>
Controls — ridge spacing, print radius, evaporation time

### Hold to Unravel

Holding a control peels a cord from its rim. Let go early and it winds back up, or hold through the last turn to expose a confirmation tick.

*designed · screen · reactive*<br>
Suggested methods — ribbons, animation, time<br>
Controls — hold duration, coil count, loose end length

### Pinch Pleats

Pinching a gallery gathers the spaces between photos into accordion folds. When the fingers lift, the folds flatten into the gutters of a denser grid.

*designed · screen · reactive*<br>
Suggested methods — displacement, shadows, geometry<br>
Controls — pleat depth, fold spacing, settle time

### Turntable Detents

As two fingertips rotate a model, a toothed shadow turns beneath its base. Near a standard angle one tooth slides into a matching notch and stays seated.

*designed · object · reactive*<br>
Suggested methods — geometry, decals, motion<br>
Controls — angle step, snap range, tooth height

### Weight of a Line

A stylus draws a fine strand that spreads into parallel bristles under pressure. Lifting the tip gathers the separate tracks back into a tapered point.

*designed · screen · reactive*<br>
Suggested methods — ribbons, fields, texture<br>
Controls — pressure gain, fringe width, taper length

### Polite Refusal

A slot lifts its lower lip as an incompatible tile approaches. On release the tile slides down this little ramp and settles back into its original place.

*designed · screen · reactive*<br>
Suggested methods — masking, animation, shadows<br>
Controls — lip height, return arc, slot padding

### Past the Last Card

Dragging beyond the final card stretches a striped cloth band beneath it. The stripes spread farther apart until release pulls the hem flush with the card.

*designed · screen · reactive*<br>
Suggested methods — displacement, masking, texture<br>
Controls — pull limit, band spacing, recovery time

### Pocket on Both Sides

Drag a marble into a crease in the glass and its front half emerges under a second fingertip. For a moment a single reflection spans both halves across the screen.

*imagined · screen · transition*<br>
Suggested methods — depth, masking, compositing<br>
Controls — seam length, overlap width, exit offset

## Movement and Momentum

Footprints, contact shadows and environmental reactions make changes in speed, balance and direction visible.

### Sand at the Start

A runner's first stride digs a deep crescent into damp sand. A short fan of grains settles across the heel mark as the next footprints lengthen.

*observed · body · once*<br>
Suggested methods — particles, decals, animation<br>
Controls — toe depth, grain lift, print spacing

### Last Toe on the Ledge

As a runner leaves a ledge, the shadow of one shoe clings to the lip. It peels free the instant a late jump is no longer possible.

*designed · body · reactive*<br>
Suggested methods — animation, shadows, time<br>
Controls — grace duration, stretch length, toe lift

### Where the Kite Lands

A dashed kite silhouette marks the predicted landing patch on the grass. A gust shifts it sideways, and the dashes join into a solid outline just before touchdown.

*inferred · scene · reactive*<br>
Suggested methods — fields, decals, data<br>
Controls — crosswind gain, footprint width, update lag

### Skate the Seam

A skater balancing on a rail leaves a stitched trail along its crown. The stitches creep down either side with each lean and run straight again at center.

*designed · scene · sustained*<br>
Suggested methods — trails, geometry, decals<br>
Controls — trail length, lean gain, chevron spacing

### Drift in Stereo

One line on the track follows the kart's nose while another follows its travel. They open like scissors through a slide and merge as the wheels regain grip.

*inferred · scene · reactive*<br>
Suggested methods — ribbons, data, decals<br>
Controls — slip scale, track length, merge angle

### Cork Wall

Climbing holds sink into a cork wall as the player shifts weight onto them. Each released hold rises slowly, leaving a ring of compressed grain around the next grip.

*designed · body · reactive*<br>
Suggested methods — displacement, shadows, texture<br>
Controls — dent depth, recovery delay, grip radius

### Skip Across the Ceiling

On a gravity change the runner's reflection lets go of the floor and races overhead. Its shoes touch the ceiling just as the runner steps into them.

*imagined · scene · transition*<br>
Suggested methods — reflection, animation, depth<br>
Controls — flip duration, reflection gap, ripple size

### Road in the Rear Wheel

Behind a bicycle the traveled road winds around the rear hub, complete with miniature trees. Pedaling backward unrolls each bend to full size in reverse order.

*imagined · landscape · sustained*<br>
Suggested methods — meshes, displacement, instancing<br>
Controls — roll radius, rewind distance, unroll speed

## Abilities and Status

Changes to a character and nearby props reveal available moves, active conditions and recovery.

### Second Jump Feather

A feather tucked into a boot flicks upright on takeoff. Spending the extra jump sets it drifting down, and landing tucks a fresh one into place.

*designed · body · reactive*<br>
Suggested methods — sprites, animation, trails<br>
Controls — feather length, arc height, drift time

### Bellows Pack

The folds of a glider's backpack squeeze shut one by one during powered flight. On the ground they draw apart again from the shoulder straps downward.

*designed · body · sustained*<br>
Suggested methods — meshes, animation, shadows<br>
Controls — fold count, exhaust rate, refill delay

### Concertina Cooldown

After a musical ability ends, the keys on a tiny concertina sink flush with its case. They rise in sequence until the lid tips open for the next tune.

*designed · object · once*<br>
Suggested methods — animation, geometry, masking<br>
Controls — recovery time, key count, lid lift

### Bubbles Under the Brim

A diving cap carries a row of round air pockets along its brim. Each spent pocket slips upward as a bubble, and surfacing refills the row in one sweep.

*designed · body · reactive*<br>
Suggested methods — refraction, sprites, animation<br>
Controls — bubble count, drain interval, refill speed

### Sleepy Pockets

While a character is drowsy, little faces on the satchel pockets nod off in turn. Resting wakes them together and straightens the sagging buckles.

*designed · body · loop*<br>
Suggested methods — animation, sprites, time<br>
Controls — nod period, droop angle, blink duration

### Sticky Soles

Stepping in syrup draws elastic threads from the soles to the floor. With every slow step the threads grow shorter until the last one curls back under a heel.

*designed · body · sustained*<br>
Suggested methods — ribbons, decals, displacement<br>
Controls — strand count, stretch limit, residue time

### Borrowed Smallness

A shrinking explorer leaves a full-sized shadow standing at the doorway. As the ability expires the shadow kneels and slips over the explorer like a coat, restoring their height.

*imagined · scene · transition*<br>
Suggested methods — depth, shadows, animation<br>
Controls — shrink ratio, shadow delay, return time

### Tomorrow's Footsteps

During a time preview, wet footprints approach the player backward from several possible futures. Choosing a route dries the unused tracks and leaves one path waiting to be walked.

*imagined · scene · reactive*<br>
Suggested methods — time, compositing, decals<br>
Controls — preview horizon, step count, erase speed

## Pickups and Rewards

Collectibles travel from the world into storage, complete sets and mark milestones.

### Coin on Its Edge

On pickup a coin turns edgewise and rolls along the bottom of the screen. It drops into a slit beneath the total and tips the counter up one notch.

*designed · screen · once*<br>
Suggested methods — meshes, motion, compositing<br>
Controls — spin rate, arc height, slot width

### Berry Basket Rush

A gathering basket draws nearby berries off the bushes in widening rings. The closest berries hop the rim first and bounce aside to make room for the rest.

*designed · scene · reactive*<br>
Suggested methods — fields, instancing, animation<br>
Controls — pull radius, hop height, arrival spacing

### One Pocket Short

An extra shell hovers above a full row of pockets, casting a shell-shaped shadow. Selecting a pocket pushes its contents halfway out for a preview of the exchange.

*designed · screen · reactive*<br>
Suggested methods — shadows, masking, sprites<br>
Controls — preview size, pocket bulge, hover gap

### Duplicate Postage

A duplicate album sticker curls away from the original and separates along fresh perforations. The little stamps stack on the corner of the trading envelope.

*designed · object · transition*<br>
Suggested methods — texture, masking, animation<br>
Controls — perforation spacing, peel angle, stamp count

### The Last Tooth

The last collectible gear tooth slides into a gap on a music box. The completed wheel turns for the first time and lifts the lid on a tiny dancing figure.

*designed · object · once*<br>
Suggested methods — meshes, animation, lighting<br>
Controls — tooth spacing, turn count, latch travel

### Paper Prize Parade

Three reward cards stand in a fan, each with a paper model folded inside. Browsing raises one model at a time, and only the chosen model steps off its card.

*designed · screen · reactive*<br>
Suggested methods — depth, animation, shadows<br>
Controls — fan angle, card lift, fold delay

### A Floor for Every Level

Each level gained lifts the roof of the player's cottage. A furnished room unfolds underneath, and a staircase grows down to meet the landing below.

*imagined · scene · once*<br>
Suggested methods — geometry, growth, animation<br>
Controls — floor height, window spacing, lift duration

### Souvenir Weather

Finishing a rainy valley draws the last shower into a souvenir jar. Open it on the collection shelf and a miniature valley grows beneath the falling drops.

*imagined · landscape · transition*<br>
Suggested methods — masking, volumes, refraction<br>
Controls — jar size, cloud draw, drizzle radius

## Wayfinding and Maps

Routes, offscreen landmarks and changes of floor stay readable as the player explores.

### Compass on a String

A waypoint pin catches on the screen edge when its tower leaves view. A short thread swings toward the tower and retracts as the pin settles back onto the roof.

*designed · screen · reactive*<br>
Suggested methods — geometry, fields, animation<br>
Controls — tether length, edge padding, swing damping

### Just Around the Corner

Only the next bend of a long route appears on the pavement. Arrows curl around the curb ahead and lift away like loose tape as the player passes.

*designed · scene · reactive*<br>
Suggested methods — decals, masking, depth<br>
Controls — lookahead distance, arrow spacing, turn radius

### Up One Landing

A flat station map separates into stacked floor plans near a staircase. A solid stair ribbon joins the current floor to the destination before the plans settle together upstairs.

*designed · screen · transition*<br>
Suggested methods — depth, meshes, compositing<br>
Controls — floor gap, tilt angle, stair width

### Chalk Along the Wall

Exploring a maze leaves chalk commas at shoulder height along one wall. On the return trip their tapered tails point back toward the entrance at every fork.

*designed · scene · sustained*<br>
Suggested methods — decals, texture, geometry<br>
Controls — mark spacing, tail length, corner offset

### Clearing the Survey

Reaching a lookout clears blank paper from the map in strips that follow the terrain contours. Tall ridges emerge first and river names appear last in the valleys.

*designed · screen · once*<br>
Suggested methods — masking, procedural, texture<br>
Controls — contour step, reveal radius, edge roughness

### Bus Beyond the Hill

A distant shuttle bus disappears behind a ridge. Its roofline continues across the hillside as a dotted profile, joining the visible roof exactly as it emerges at the pass.

*inferred · landscape · reactive*<br>
Suggested methods — depth, data, compositing<br>
Controls — occlusion margin, outline width, marker height

### Exit Through the Legend

On a looping map the route reaches a bridge symbol in the legend. The player walks across the printed sample and steps off at the matching bridge in town.

*imagined · screen · transition*<br>
Suggested methods — camera, depth, masking<br>
Controls — portal width, scale ratio, crossing time

### Compass That Remembers

Turning back toward a visited valley wakes a thin line of tiny weather vanes on the map. Each points toward a different remembered landmark.

*imagined · landscape · reactive*<br>
Suggested methods — trails, geometry, lighting<br>
Controls — return delay, trail age, landmark pull

## Playing Together

Shared marks reveal who is ready, where partners are pointing and when their actions line up.

### Seats at the Table

Each ready player slides a distinctive chair up to the lobby table. When the last chair arrives, the tabletop opens into the starting board.

*designed · scene · reactive*<br>
Suggested methods — animation, instancing, shadows<br>
Controls — chair travel, seat gap, table radius

### Ribbon on the Pin

A teammate pins a location on the map. Each acknowledgment ties a narrow ribbon bearing that player's symbol beneath the pin, leaving unanswered invitations as empty loops.

*designed · object · reactive*<br>
Suggested methods — ribbons, sprites, animation<br>
Controls — knot size, ribbon length, tail spacing

### Elbows for Cursors

When several pointers meet on one tile, their handles fan outward on bent stems. The tips stay on the shared target until the players move apart.

*designed · screen · reactive*<br>
Suggested methods — geometry, compositing, motion<br>
Controls — separation radius, elbow length, return speed

### Carry It Level

Two players carry a long planter with a glass water channel along its side. Water pools toward the lower handle until both players restore an even line.

*designed · scene · reactive*<br>
Suggested methods — fluids, refraction, motion<br>
Controls — tilt gain, fluid damping, fill line

### Downbeat Drawbridge

Paired foot pedals raise opposite halves of a bridge. If both players step together, the carved arches meet overhead and their keystones click into place.

*designed · scene · reactive*<br>
Suggested methods — geometry, time, animation<br>
Controls — sync window, arch height, reset duration

### Pass the Paint

At the end of a drawing turn, a wet brushstroke runs from the outgoing player's palette around the shared canvas. It ends in the next player's brush.

*designed · screen · transition*<br>
Suggested methods — trails, masking, texture<br>
Controls — stroke width, wet edge, transfer speed

### Waiting in Wicker

A disconnected companion gradually becomes a hollow wicker figure holding their last pose. On return, solid color fills the gaps from the feet up and the weave loosens.

*designed · body · sustained*<br>
Suggested methods — masking, geometry, animation<br>
Controls — weave spacing, fade delay, rejoin time

### Across the Split

One player pushes a long ladder through the split-screen divider. Their partner catches the far end in a different valley and pulls both views into a single continuous landscape.

*imagined · screen · transition*<br>
Suggested methods — compositing, depth, distortion<br>
Controls — divider bend, reach distance, release time

## Puzzles and Simulations

Game boards, workshops and simulated worlds reveal the consequences of a move before and after commitment.

### Fit by Lamplight

A hovering puzzle tile casts a shadow into the empty cells it would fill. Any overlap rises as a striped ridge that flattens when the piece fits.

*designed · object · reactive*<br>
Suggested methods — shadows, masking, geometry<br>
Controls — cell size, shadow offset, overlap inset

### Water to the Last Row

Opening a sluice gate sends dark branching veins down irrigation furrows. Each seed bed gains a damp outline as water reaches it, leaving dry corners visible.

*inferred · scene · reactive*<br>
Suggested methods — fields, data, texture<br>
Controls — soil spread, flow speed, furrow width

### Tail in the Frame

In a wildlife photography game a broken contour traces a fox inside the viewfinder. The final gap closes only when the tail fits inside the frame too.

*designed · screen · reactive*<br>
Suggested methods — camera, masking, sdf<br>
Controls — frame inset, hold time, outline gap

### Flour on the Clock

A baking game dusts the worktop with a sequence of flour handprints. Knead on the beat to press each print into the dough and leave a clean patch behind.

*designed · object · reactive*<br>
Suggested methods — particles, decals, time<br>
Controls — beat spacing, print radius, flour drift

### Parcel Backlog

In a sorting simulation transparent parcels stack above each stalled conveyor junction. Restoring flow draws the stacks down into their belts one parcel at a time.

*inferred · scene · sustained*<br>
Suggested methods — data, instancing, depth<br>
Controls — queue scale, stack gap, sample interval

### The Vote Takes Root

During a village council game each choice grows a branch on a public tree. Votes add distinct leaves until one branch reaches the bell and rings it.

*designed · scene · transition*<br>
Suggested methods — growth, geometry, instancing<br>
Controls — branch angle, leaf size, quorum height

### Undo the Kiln

Undoing a pottery move slides the glaze off a vase in one shining sleeve. The clay unwinds to the last coil the player shaped and waits there, still turning.

*imagined · object · transition*<br>
Suggested methods — time, meshes, displacement<br>
Controls — rewind duration, glaze thickness, coil spacing

### Checkered Tide

Lifting a ferry piece pulls the board's checkered sea into standing waves. Only reachable squares remain flat, and setting the ferry down smooths the route behind it.

*imagined · scene · reactive*<br>
Suggested methods — geometry, displacement, reflection<br>
Controls — wave height, move range, crest width
