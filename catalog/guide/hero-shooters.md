[All domains](../README.md) · [Source data](../domains/hero-shooters.json) · [Contribution guide](../../CONTRIBUTING.md)

# Hero Shooters and Arcade Shooters

Hero shooters and arcade shooters turn cooldown rings, charge meters, moving carts and cabinet light guns into readable, high-energy spectacle.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Ability Cooldown Rings](#ability-cooldown-rings)
- [Ultimate Charge Meters](#ultimate-charge-meters)
- [Payload Push](#payload-push)
- [Objective Capture Rings](#objective-capture-rings)
- [Team Colour Through Walls](#team-colour-through-walls)
- [Match Intro Play](#match-intro-play)
- [Light-Gun Offscreen Reload](#light-gun-offscreen-reload)
- [On-Rails Target Pops](#on-rails-target-pops)

## Ability Cooldown Rings

Show each ability as a ring that drains, refills and flashes when it comes back online, from clean HUD arcs to in-world sigils.

### Radial Sweep Clock

A hero's ability icon wears a bright ring that drains clockwise as the timer runs. When the last sliver closes, the ring flashes white and sets off a soft pulse.

*designed · screen · sustained*<br>
Suggested methods — sprites, masking, animation<br>
Controls — ring thickness, sweep speed, ready flash

### Ring Rebuilt in Sparks

A spent gauntlet ring unravels into loose sparks that fly outward along the arm. The sparks swirl back inward, click into a complete circle and seat onto the wrist with a bright tick.

*designed · object · transition*<br>
Suggested methods — particles, trails, lighting<br>
Controls — spark count, rebuild time, arc radius

### Dial on the Armour

A ring of glowing ticks is painted across a character's shoulder plate and sweeps once every cooldown. Each finished tick lights in turn, and one dark tick marks where the sweep is still running.

*designed · body · loop*<br>
Suggested methods — decals, depth, sprites<br>
Controls — dial size, tick spacing, glow cycle

### Cooldown Frost Sheet

A cracked frost sheet covers an ability emitter and fills in as the cooldown passes. When it reaches full coverage, cracks run outward and the frost shatters to reveal a bright core.

*imagined · object · sustained*<br>
Suggested methods — texture, fields, fracture<br>
Controls — frost cover, crack spacing, thaw rate

### Clock-Hand Fires Ahead

A glowing hand leaves a fading arc of light across a training yard, marking seconds in the air. When it reaches the starting mark, the arc flares and dies away.

*designed · scene · once*<br>
Suggested methods — motion, trails, lighting<br>
Controls — hand length, trail count, fire delay

### Reticle Ring Spill

A reload ring around the crosshair wobbles when the player fires a burst. Each hit tips some of its colour outward into the frame, and the ring slowly pulls the spill back in.

*designed · screen · reactive*<br>
Suggested methods — volumes, fields, distortion<br>
Controls — ring radius, spill width, refill speed

### Sand Timer in the Breastplate

A cooldown is kept as a sand timer built into a hero's chest. Grains fall through a funnel of light, and the upper bulb empties until a last grain drops with a bright flash.

*imagined · body · sustained*<br>
Suggested methods — particles, fluids, geometry<br>
Controls — grain count, funnel width, fill level

### Four Rings Tangled

Four cooldown rings spin around the screen and interlock when two abilities share a timer. A quick swap of a hero pulls the rings apart and each drops back to its own ring.

*designed · screen · reactive*<br>
Suggested methods — lighting, geometry, motion<br>
Controls — ring count, spin speed, lock angle

## Ultimate Charge Meters

Build one decisive charge from kills and damage, then show it fill, hold, overflow and detonate across the frame.

### Charge Column Rising

A tall meter at the bottom of the screen fills with a glowing liquid as the player deals damage. Near the top the liquid starts to boil and a shimmer runs across the surface.

*designed · screen · sustained*<br>
Suggested methods — fluids, sprites, lighting<br>
Controls — column height, fill rate, shimmer speed

### Gathering Light Around the Hero

Motes of light drift in from fallen enemies and orbit the hero's torso. As more of them circle the body, the glow builds until the motes stop moving and hang in a steady halo.

*designed · body · sustained*<br>
Suggested methods — particles, lighting, trails<br>
Controls — orb count, orbit radius, glow density

### Full Charge Overflow

A meter at full charge spills over its rim and runs in thin rivulets down the screen edge. The overflow clings to the frame and drips into a faint dotted line before it fades out.

*designed · object · once*<br>
Suggested methods — fluids, particles, distortion<br>
Controls — overflow width, spill length, bead size

### Stored Thunder Jar

A hero carries a glass jar of storm clouds that gets darker as the ultimate fills. At full charge the jar cracks along its seams and lightning slips out in thin threads that wind upward.

*imagined · object · sustained*<br>
Suggested methods — volumes, lighting, noise<br>
Controls — jar width, storm density, crack count

### Charge Ticks Dissolve

Each segment of a segmented meter dissolves into a single bright bar when the ultimate becomes ready. The dissolve sweeps from one end of the meter to the other and ends in a flash.

*designed · screen · transition*<br>
Suggested methods — sprites, masking, animation<br>
Controls — tick count, dissolve speed, flash width

### Meter Reads Through Dust

A battlefield meter sits behind a veil of drifting dust. The meter brightens row by row as charge builds, and the dust near it thickens into a warm haze.

*observed · scene · sustained*<br>
Suggested methods — particles, fields, depth<br>
Controls — dust density, fill height, haze depth

### Charge Pulses Through the Ground

A slow ring of glowing lines pulses outward from the hero's feet each time the charge gauge ticks upward. Each ring fades before the next one starts from the same spot.

*designed · landscape · loop*<br>
Suggested methods — distortion, depth, motion<br>
Controls — pulse period, ring spread, ground tint

### Ultimate Blooms Like Ink

A drop of ink lands in clear water and opens into a glowing bloom that fills the whole stage. Once the bloom covers the frame, the water clears again and the ultimate resolves into a bright open sky.

*imagined · scene · transition*<br>
Suggested methods — fluids, volumes, color<br>
Controls — bloom spread, ink density, clear time

## Payload Push

Show a heavy cart or device rolled along a route, from its first creak to the moment the slow progress turns into a race.

### Cart Creak Forward

A heavy cart rolls forward a few centimetres at a time under a crowd of pushers. Dust rises from each wheel and hangs in the air until the next lurch sends it drifting behind.

*observed · object · sustained*<br>
Suggested methods — motion, depth, texture<br>
Controls — wheel count, push rate, dust trail

### Wheel Sparks on Stone

A cart's iron rim grinds across a cobbled slope and throws bright sparks that streak backward. When the pushers brake hard, the sparks bunch together and fall in a tight fan.

*observed · object · reactive*<br>
Suggested methods — particles, lighting, trails<br>
Controls — spark count, brake force, stone grain

### Route Line Across the Map

A glowing line traces the route of the payload across a miniature landscape. As the cart advances the line brightens behind it and dims ahead, marking each checkpoint with a small notch.

*designed · landscape · sustained*<br>
Suggested methods — ribbons, depth, lighting<br>
Controls — route width, fill speed, marker count

### Track Behind the Cart

Fresh paint marks run along a road the cart has already crossed. Each new pass lays a bright stripe behind the leading wheel while older stripes fade out under the dust.

*designed · scene · loop*<br>
Suggested methods — decals, ribbons, texture<br>
Controls — track spacing, wear rate, paint colour

### Pushing Against a Tide

A payload cart is set on a moving river of light that pushes back against it. Each shove grows a bow wave ahead of the wheels, and when the wave breaks, the cart rolls a little further.

*imagined · scene · reactive*<br>
Suggested methods — fluids, fields, displacement<br>
Controls — tide strength, cart mass, surge length

### Rolling Stage Sphere

A round payload the size of a house rolls down a city avenue and leaves a glowing stripe on the pavement. Each spin lights a new panel, and the seam flickers as it moves on.

*imagined · object · sustained*<br>
Suggested methods — meshes, motion, lighting<br>
Controls — sphere radius, roll rate, glow stripe

### Cart Over the Gap

A cart reaches a gap in its track and a bridge of planks unfolds across it. The cart rolls over as the planks fold away, and loose boards tumble into the dark below.

*designed · scene · once*<br>
Suggested methods — meshes, motion, fracture<br>
Controls — gap width, lift height, plank count

### Countdown Turns Red

A countdown shows above the cart and its digits begin to shrink. As time runs out the colour shifts from white to red, and each tick sends a quick pulse through the frame.

*designed · screen · transition*<br>
Suggested methods — typography, animation, color<br>
Controls — tick speed, red shift, pulse length

## Objective Capture Rings

Show a point being claimed, contested and locked, using rings that grow, split and sweep across the ground and the air above it.

### Ring Swells Over the Point

A ring spreads across the ground while a team's player stands inside it. As the ring fills, its outer edge brightens and the fill slowly reaches the middle.

*designed · landscape · sustained*<br>
Suggested methods — sprites, lighting, depth<br>
Controls — ring radius, fill speed, edge glow

### Contested Ring Splits

Two rings of opposing colours share one circle on the ground. When a second team enters, the boundary between the colours rotates and eats into the other ring.

*designed · landscape · reactive*<br>
Suggested methods — fields, color, masking<br>
Controls — split angle, shift speed, tie width

### Capture Beam Column

A tower above a captured point is lit from its base by a column of light. The column rises in one smooth pulse and then keeps a steady glow above the upper rim.

*designed · scene · once*<br>
Suggested methods — volumes, lighting, geometry<br>
Controls — beam height, column width, hum speed

### Rings Locked in Stone

An ordinary ring of light set into a plaza turns into cut stone as the point is secured. The stone grows outward from the rim, buries the glow, and leaves a grooved seal behind.

*imagined · landscape · transition*<br>
Suggested methods — texture, growth, distortion<br>
Controls — lock speed, stone spread, ring depth

### Fog Ring Claims the Air

A grey fog that covers a point turns clear in a ring at the point's edge as a team claims it. The clear zone widens and pushes the fog outward in slow, rolling banks.

*imagined · landscape · sustained*<br>
Suggested methods — fields, volumes, noise<br>
Controls — fog density, claim radius, drift speed

### Snow Circle Packed

Boots tramp down a circle of new snow on a mountain pass. The packed ring darkens and hardens row by row until only a bare disc remains in the middle.

*observed · landscape · sustained*<br>
Suggested methods — texture, displacement, depth<br>
Controls — footprint count, packing depth, ring radius

### Ring Breaks on Loss

A held ring of light shatters into bright shards when the point is lost. The shards fall to the ground and sink through it while the ring returns to its neutral grey.

*designed · screen · reactive*<br>
Suggested methods — particles, fracture, lighting<br>
Controls — ring width, shard count, drop speed

### Capture Ring Drawn on the Map

A capture point's outline draws itself onto a tactical map one arc at a time. When the outline closes, the label blooms in and the outline erases behind a faint line of light.

*designed · screen · transition*<br>
Suggested methods — typography, compositing, trails<br>
Controls — outline speed, label size, trace delay

## Team Colour Through Walls

Show allies and enemies as coloured silhouettes that pierce cover, from the first fleeting glimpse to the gradual wear of the effect over distance.

### Silhouette Through Plaster

A hero standing behind a plaster wall shows as a coloured outline that glows through the surface. The outline thins and fades as the player moves away from the wall.

*designed · body · sustained*<br>
Suggested methods — masking, refraction, color<br>
Controls — outline width, fade distance, glow tint

### Brick Tint Bleed

A bright outline behind a brick wall tints the bricks around it as an ally moves closer. The tint fades in soft rings from the outline and drops away where the mortar joins the bricks.

*designed · scene · reactive*<br>
Suggested methods — color, masking, depth<br>
Controls — bleed radius, tint strength, wall depth

### Ghost Figure in Glass

A figure behind a pane of glass shows as a faint, offset outline through the reflected room. As the pane tilts, the outline slides across the reflection and drifts away from the figure.

*observed · object · sustained*<br>
Suggested methods — refraction, reflection, distortion<br>
Controls — glass tilt, ghost offset, outline tint

### Teammate Ghost Trail

A teammate's outline leaves a fading line of ghost silhouettes as it runs through a building. Each ghost sits briefly against the wall it passed through, then dissolves in the order it was left.

*designed · body · loop*<br>
Suggested methods — trails, color, depth<br>
Controls — trail length, pulse period, ghost spacing

### Enemy Pulse Through Concrete

A concrete wall pulses with a faint scan line that shows the shape of enemies within it. The scan sweeps across the surface every few seconds and leaves a light grain where a figure stood.

*inferred · scene · loop*<br>
Suggested methods — fields, color, noise<br>
Controls — pulse rate, concrete grain, scan width

### Coloured Veins Under Skin

A hero's team colour runs as a network of glowing veins beneath the skin of the character. The veins brighten where they point toward cover and fade wherever they reach solid stone.

*imagined · body · sustained*<br>
Suggested methods — ribbons, lighting, fields<br>
Controls — vein count, glow depth, tint spread

### Shell of Colour Fog

A thick fog carries team colour and turns clear in an outline wherever a teammate hides behind a partition. Two shapes of fog merge into a single blurred form as their outlines meet.

*imagined · scene · transition*<br>
Suggested methods — volumes, fields, depth<br>
Controls — shell thickness, fog tint, reveal speed

### Outline Through Stone Phase

A hero steps into a stone wall and the outline of their body stays visible in the stone while the solid form passes through. The outline lags behind the hero by a fraction of a second until the phase ends.

*imagined · scene · transition*<br>
Suggested methods — distortion, masking, time<br>
Controls — phase depth, lag time, outline speed

## Match Intro Play

Stage the opening of a match as a short piece of spectacle, where teams step onto the arena, colours flood in and the first moment of play begins.

### Team Lineup on the Stairs

Two teams stand on opposite staircases lit by hard spotlights as the camera circles them. Each hero steps forward in turn, and the staircase lights go out one by one before the first shot.

*designed · scene · once*<br>
Suggested methods — meshes, lighting, camera<br>
Controls — step spacing, spot width, hold time

### Arena Doors Open

Two heavy gates slide open to reveal the arena in a single, wide burst of light. The light runs across the floor and stops just short of each team's start line.

*designed · screen · once*<br>
Suggested methods — depth, motion, lighting<br>
Controls — door width, slam speed, light spill

### Name Cards Drop

Name cards fall one by one onto a glossy stage and bounce into place. Each card settles with a short shadow, and the last card lands with a deep and final bounce.

*designed · screen · once*<br>
Suggested methods — typography, animation, motion<br>
Controls — card count, drop height, settle time

### Colour Rain Before Start

Coloured rain falls on the arena and floods each team's half with its own colour. The rain stops at once, and a clean line divides the ground between the two teams.

*designed · scene · once*<br>
Suggested methods — particles, fields, color<br>
Controls — drop density, flood speed, spread width

### Confetti Stopwatch

Coloured paper pieces drift in circles and count down from the arena roof. Each piece freezes in mid air and snaps into a digit, then the whole cloud falls to the floor.

*imagined · scene · transition*<br>
Suggested methods — particles, time, lighting<br>
Controls — paper count, spin rate, count length

### Crowd Light Wave

Seats around the arena light up in a slow wave that runs from one team's side to the other. As the wave reaches the middle, the whole ring glows in the two team colours.

*designed · scene · sustained*<br>
Suggested methods — lighting, animation, instancing<br>
Controls — seat count, wave speed, seat glow

### Sky Lifted Above the Arena

The sky over the arena lifts away like a sheet to show a star field and a huge team emblem above it. The sheet drops back down and covers the stars as the match begins.

*imagined · landscape · transition*<br>
Suggested methods — texture, distortion, depth<br>
Controls — sky height, lift speed, star count

### Ghost Replay Before Start

Each hero's last match moves replay across the floor in faint trails that run backward in time. The ghosts converge on the start line and merge into the player characters just as the timer begins.

*imagined · body · transition*<br>
Suggested methods — trails, reflection, time<br>
Controls — replay length, ghost gap, fade time

## Light-Gun Offscreen Reload

Show the cabinet-style reload gesture, where a player points away from the screen to refill, and the arcade feedback that follows.

### Pull Off-Screen to Reload

The gun icon slides to the edge of the screen as the player points away. A thin edge glow spreads as the reload ring fills, and a bright flash marks the moment it completes.

*designed · screen · once*<br>
Suggested methods — sprites, animation, masking<br>
Controls — reload width, flash count, edge glow

### Reload Tab Peels Off

A cartridge tab sticks out from the bottom edge of the frame. It peels away in a curl and reveals a fresh row of rounds beneath while the screen dims at its border.

*designed · screen · transition*<br>
Suggested methods — motion, masking, depth<br>
Controls — tab width, peel speed, shadow depth

### Empty Shell Ejection

A spent brass casing flips out of a gun and bounces across a wooden floor. When the reload finishes, the casing settles in a tiny pile and a bright sparkle blinks on its rim.

*observed · object · once*<br>
Suggested methods — particles, motion, lighting<br>
Controls — shell count, eject angle, bounce count

### Cabinet Aim Beam Off the Edge

A thin beam of light leaves a cabinet's barrel and runs off the top edge of the screen. As the player aims away, the beam bends toward the edge and fades into the dark rim of the cabinet.

*observed · scene · reactive*<br>
Suggested methods — volumes, lighting, refraction<br>
Controls — beam angle, beam width, fade length

### Ammo Dots Count Down

A row of small ammunition dots sits along the bottom of the screen. Each shot drops one dot into an empty slot, and the row slowly fills back as the reload pulses through it.

*designed · screen · sustained*<br>
Suggested methods — sprites, animation, color<br>
Controls — dot count, drop speed, dim tint

### Reload Grid Rolls Over

A grid of reload cells rolls over the screen like a paper scroll. Each cell rotates to show the next bullet, and the scroll winds back up beneath the top edge.

*imagined · screen · transition*<br>
Suggested methods — instancing, displacement, motion<br>
Controls — grid cells, roll depth, return speed

### Phantom Sight Line

A pointer aimed off the screen leaves a faint sight line that projects into an empty room. Ghost copies of the line stack and fade in order, and the last one catches the reload light and goes dark.

*imagined · scene · reactive*<br>
Suggested methods — trails, lighting, compositing<br>
Controls — sight length, phantom count, echo delay

### Pump the Light Gun

A player pumps a cabinet's slide and the light gun's barrel rocks back and forth. Each stroke sends a faint bright pulse down the barrel, and the pulse dies out before it reaches the tip.

*designed · body · loop*<br>
Suggested methods — motion, animation, lighting<br>
Controls — pump rate, barrel length, flash brightness

## On-Rails Target Pops

Show targets rising, popping and falling along a fixed track, with hit feedback, rail motion and bonus flourishes that carry the pace of an arcade shooter.

### Target Pops Up

A round target springs up from a painted slot and holds still for a beat. When hit, it flashes once and collapses sideways back into the slot.

*designed · object · once*<br>
Suggested methods — animation, sprites, lighting<br>
Controls — rise speed, flash width, hold time

### Slot Row Along the Rail

A row of target slots slides past the camera along a fixed rail. Each slot pops open as it comes into view and folds away as it leaves the frame.

*designed · scene · loop*<br>
Suggested methods — instancing, motion, depth<br>
Controls — slot spacing, rail speed, pop rate

### Clay Target Bounce

A clay target bounces upward on a spring and spins as it rises. When shot, the target breaks into two halves that fall in different directions and land with a puff of dust.

*observed · object · reactive*<br>
Suggested methods — meshes, motion, shadows<br>
Controls — bounce height, spin rate, shadow spread

### Tin Can Row Falls

A row of tin cans sits on a wooden shelf and tips over one by one when hit. The falling cans send small bursts off the shelf edge and spread across the deck.

*observed · scene · sustained*<br>
Suggested methods — fracture, particles, motion<br>
Controls — can count, shot delay, fall spread

### Paper Target Tears

A paper target tears through its rings when hit and the torn edges flutter outward. The pieces drop slowly to the floor while a faint shadow of the target stays on the wall.

*designed · object · once*<br>
Suggested methods — fracture, masking, displacement<br>
Controls — tear length, flutter speed, ring count

### Hit Count Rises

A bright number pops up from the hit point and swells above the target. It drifts toward the score corner, growing smaller until it merges with the running total.

*designed · screen · transition*<br>
Suggested methods — typography, animation, depth<br>
Controls — digit size, rise height, fade speed

### Rail Spiral Through Targets

A glowing rail bends in a loop that carries the targets along a long vertical spiral. Targets pop on the outside edge of the loop and flip back into the spiral before they fall toward the centre.

*imagined · landscape · sustained*<br>
Suggested methods — ribbons, distortion, motion<br>
Controls — curl radius, rail speed, ribbon width

### Target Bursts Into Birds

A hit target bursts apart into a flock of small birds that spiral off the rail. The birds leave bright trails that fade over the horizon and settle back into a single line on the rail.

*imagined · scene · once*<br>
Suggested methods — particles, animation, color<br>
Controls — flock size, burst delay, wing speed
