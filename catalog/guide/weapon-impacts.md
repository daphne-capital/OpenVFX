[All domains](../README.md) · [Source data](../domains/weapon-impacts.json) · [Contribution guide](../../CONTRIBUTING.md)

# Weapons, Hits and Impacts

Blades, bullets and armor react to contact, and each strike leaves a readable trace of its force, angle and surface.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Melee Arcs](#melee-arcs)
- [Blade Contact](#blade-contact)
- [Bullet Surfaces](#bullet-surfaces)
- [Muzzle and Barrel](#muzzle-and-barrel)
- [Ricochet Lines](#ricochet-lines)
- [Guard and Parry](#guard-and-parry)
- [Critical Strikes](#critical-strikes)
- [Armor Breaks](#armor-breaks)

## Melee Arcs

Swings and sweeps that carry a weapon through the air and leave a readable path of motion behind the blade.

### Wide Sweep Ribbon

A broad two-handed swing leaves a pale crescent hanging in the air. The crescent thins from the tip inward until only a faint shimmer marks where the blade passed.

*observed · body · once*<br>
Suggested methods — ribbons, motion<br>
Controls — arc width, blade speed, fade length

### Chain Whip Coil

A heavy chain snaps out from a hilt and unfurls into a flat loop. Each link flashes as it passes the peak, and the coil reels back in on itself.

*observed · object · loop*<br>
Suggested methods — meshes, animation, motion<br>
Controls — chain links, whip speed, coil tightness

### Ghost Blade Afterimage

A sword swings through an empty room and leaves echoes of its own motion. Each echo arrives a moment late, drifting in color until the last one fades into the wall.

*imagined · body · reactive*<br>
Suggested methods — trails, time, fields<br>
Controls — echo count, lag time, hue drift

### Staff Sweep Dust Arc

A quarterstaff sweeps low across packed earth. A bright line follows the wood and kicks up a low fan of dust that hangs and settles behind the spin.

*observed · scene · once*<br>
Suggested methods — displacement, trails, lighting<br>
Controls — sweep angle, dust height, ground cut

### Spear Thrust Streak

A spear jabs forward and drags a bright streak from its point. When the thrust ends, the streak folds back into the tip and the tip dims to steel.

*designed · object · transition*<br>
Suggested methods — trails, motion, color<br>
Controls — streak length, tip glow, recovery time

### Axe Half-Moon Wake

A heavy axe whirls through a shallow puddle in a wide half-moon. Water rises in a curved wall, then falls back in rings that wobble long after the blade has passed.

*observed · scene · sustained*<br>
Suggested methods — fluids, displacement, motion<br>
Controls — wake width, drag speed, splash height

### Flail Orbit Smear

A spiked ball on a chain orbits its wielder in a tight ring. Each pass leaves a short smear of color across the sky, and the smears stack into a glowing disk.

*designed · scene · loop*<br>
Suggested methods — motion, trails, geometry<br>
Controls — orbit radius, spin rate, smear length

### Sword That Cuts Time

A swordsman's stroke hangs in the air as a visible seam. Nearby leaves freeze, then resume falling only after the seam has traveled back to the hilt.

*imagined · body · reactive*<br>
Suggested methods — ribbons, time, distortion<br>
Controls — cut length, delay span, ripple count

## Blade Contact

Edges meeting flesh, stone and metal, with sparks, grooves and wounds that show the angle and force of each cut.

### Edge Sparks Fan

Steel edge scrapes a stone wall at a shallow angle. A fan of orange sparks spits forward, each spark curving down and fading before it hits the floor.

*observed · object · once*<br>
Suggested methods — particles, lighting, color<br>
Controls — spark count, fan angle, ember fade

### Cut Groove in Oak

A blade bites into an oak plank and peels a thin curl of wood. The cut opens a pale groove that darkens slowly as the grain fibers around it dry.

*observed · object · sustained*<br>
Suggested methods — displacement, decals, texture<br>
Controls — groove depth, grain split, wood tone

### Slash Across the Forearm

A clean slash opens the skin along the forearm. The pale edge reddens, a thin bead forms, and the wound seals into a pink line over several seconds.

*designed · body · transition*<br>
Suggested methods — decals, fluids, animation<br>
Controls — cut depth, bleed rate, closure time

### Mace Stone Notch

A heavy mace blow lands on a flagstone and knocks a crescent notch from its corner. Small chips skitter outward while a pale puff of dust rises and drifts toward the light.

*observed · object · once*<br>
Suggested methods — fracture, displacement, lighting<br>
Controls — notch depth, chip count, dust puff

### Chain Mail Rings Open

A sword blade slides across a shirt of chain mail. Several small rings spring open, one by one, and the cut line stops at the first link that holds.

*designed · object · once*<br>
Suggested methods — meshes, geometry, animation<br>
Controls — ring count, link spread, break point

### Blade Through Mist

A longsword passes through a low fog bank and carves a clean gap. The fog rushes inward to fill the slot, leaving a dark seam that slowly brightens as it closes.

*observed · scene · reactive*<br>
Suggested methods — volumes, lighting, motion<br>
Controls — mist density, slice width, gap speed

### Bone Chime Impact

A striking blade sends a visible ring of sound through a skeleton's ribs. Each bone rings in a different color, and the rings spread outward until they hit the armor behind it.

*imagined · body · once*<br>
Suggested methods — audio, displacement, color<br>
Controls — chime pitch, ring count, bone glow

### Edge That Remembers

A blade notches a metal plate, and the notch slowly grows a fine veined pattern. Over the next minute the scratches map the path of the strike like tree roots spreading through the metal.

*imagined · object · sustained*<br>
Suggested methods — growth, color, time<br>
Controls — rust spread, memory decay, bite depth

## Bullet Surfaces

How a single round marks wood, glass, stone, water and soft cloth, with each surface revealing its own kind of hit.

### Round in Pine Board

A bullet punches a neat hole through a pine board. Splinters burst from the exit side in a fan, while the entry hole stays small and round.

*observed · object · once*<br>
Suggested methods — fracture, particles, depth<br>
Controls — hole depth, splinter count, exit flare

### Glass Spider Web

A round strikes a window pane and sends a spider web of cracks out from one point. Light bends through each new fracture as the rings of broken glass spread.

*observed · object · once*<br>
Suggested methods — fracture, refraction, lighting<br>
Controls — crack count, ring spacing, impact point

### Limestone Chip Puff

A round hits a limestone wall and knocks a shallow crater into the face. A pale puff of dust rises and hangs in the low sunlight, then slowly thins into the air.

*observed · object · once*<br>
Suggested methods — particles, displacement, lighting<br>
Controls — chip count, puff size, dust fade

### Pond Entry Tail

A round slices into a pond at a steep angle. A cone of bubbles trails behind it, and the surface closes over the small hole as a ring of ripples runs outward.

*observed · scene · once*<br>
Suggested methods — fluids, particles, refraction<br>
Controls — entry angle, bubble count, tail length

### Wool Coat Pocket

A round sinks into a thick wool coat and stops. The fabric bulges outward on the far side, then slowly sags back around a small dark pocket.

*designed · body · sustained*<br>
Suggested methods — displacement, noise, shadows<br>
Controls — pocket depth, fiber tension, sag speed

### Steel Drum Spark Spray

A round clips a steel drum and throws a hot spray of sparks in a tight cone. The sparks cool from white to orange as they fall past the drum's dented rim.

*observed · object · once*<br>
Suggested methods — particles, lighting, color<br>
Controls — spark count, spray angle, ember glow

### Ice Lattice Hit

A round lands in a sheet of clear ice and a white star blooms around the hole. Within a second the star turns milky and the clear surface around it clouds over.

*designed · object · transition*<br>
Suggested methods — fracture, refraction, color<br>
Controls — lattice spacing, bloom speed, clear depth

### Mirror Crater Echo

A round hits a polished metal disc and leaves a crater that reflects the shooter's face. Each time a new round hits, the reflection splits, showing copies of the shooter from earlier shots.

*imagined · object · reactive*<br>
Suggested methods — reflection, fields, distortion<br>
Controls — crater depth, echo count, mirror tilt

## Muzzle and Barrel

Bright bursts, smoke rings and ejected casings that show a firearm's heat, pressure and rhythm at the moment it fires.

### Muzzle Bloom Flash

A rifle barrel fires with a short orange flare that swells past the muzzle. The flare shrinks to a glowing point and vanishes before the smoke rises.

*observed · object · once*<br>
Suggested methods — sprites, lighting, color<br>
Controls — flash length, bloom size, fade speed

### Gun Smoke Ring

A puff of gun smoke leaves the muzzle as a tight ring. The ring spins forward, widens and breaks apart in a breeze before it reaches the target.

*observed · object · once*<br>
Suggested methods — volumes, motion, fields<br>
Controls — ring diameter, spin speed, breeze drift

### Brass Casing Arc

A hot brass case flies out of the ejection port in a bright arc. It strikes the ground twice, rolls into a seam between paving stones, and stops with its mouth facing the shooter.

*observed · object · once*<br>
Suggested methods — motion, shadows, lighting<br>
Controls — eject angle, casing spin, bounce count

### Barrel Heat Shimmer

A rapid string of shots heats a steel barrel until its metal glows dull red. Hot air rises above the barrel in wavering columns that bend the sight line for several seconds.

*observed · object · sustained*<br>
Suggested methods — refraction, distortion, color<br>
Controls — shimmer height, barrel glow, cool rate

### Muzzle Brake Vortex

Ported brake slots blast sideways as the bullet clears the barrel. Each slot throws a pale vortex that pushes grass flat in a ring around the shooter's boots.

*designed · object · once*<br>
Suggested methods — volumes, fluids, distortion<br>
Controls — vent count, vortex spin, dust lift

### Night Courtyard Flash

A dark courtyard lights up in a burst from one rifle and then goes black again. Each shot throws a warm halo across the walls, and the room seems to breathe between flashes.

*designed · scene · loop*<br>
Suggested methods — lighting, color, post<br>
Controls — pulse rate, halo size, dark gap

### Shotgun Pellet Cloud

A shotgun blast releases a fan of tiny tracer-lit pellets. They spread across the room in a widening cloud, and the nearest ones burst into dust before the farthest reach the far wall.

*observed · scene · once*<br>
Suggested methods — particles, scattering, depth<br>
Controls — pellet count, spread width, fade depth

### Gunpowder Vein Growth

A flash ignites a thin trail of powder, and the fire spreads like branching roots across a stone floor. Each branch burns in a different color and leaves a black vein that keeps glowing faintly for a minute.

*imagined · object · reactive*<br>
Suggested methods — growth, lighting, time<br>
Controls — vein count, burn speed, ash trail

## Ricochet Lines

Rounds that skip off hard surfaces, bend their paths and mark the walls with the trail of each bounce.

### Skip Off Steel

A bullet grazes a steel rail and bounces upward at a shallow angle. Sparks trace its path through the air, then fade out in a dotted line.

*observed · object · once*<br>
Suggested methods — particles, trails, lighting<br>
Controls — bounce angle, spark count, trail fade

### Brick Wall Zigzag

A round skips off a brick wall, bounces off a metal sign and lands in a bark tree. Each impact leaves a dark scar, and the scars join into a zigzag across the wall.

*designed · scene · once*<br>
Suggested methods — trails, decals, geometry<br>
Controls — wall count, bounce angle, mark depth

### Puddle Skip Ripples

A bullet hits a flat puddle and skips across the surface like a stone. Each bounce throws a ring of ripples that run ahead of it and wash against the far bank.

*observed · landscape · sustained*<br>
Suggested methods — fluids, trails, reflection<br>
Controls — skip count, ripple spacing, puddle width

### Tracer Courtyard Loop

A tracer round ricochets around a concrete courtyard in a repeating square. Its glow fades a little at each corner, and the loop restarts from the same firing spot.

*designed · scene · loop*<br>
Suggested methods — trails, geometry, motion<br>
Controls — loop radius, tracer speed, wall gap

### Armor Bounce Sheen

A round strikes a curved breastplate and glances away with a bright sheen. The metal flashes once across the chest, leaving a shallow dent that catches the light.

*observed · body · once*<br>
Suggested methods — reflection, lighting, shadows<br>
Controls — sheen width, bounce angle, dent depth

### Mirror Ricochet Chain

A bullet hits a mirror and splits into a row of smaller bullets that travel back through their own earlier paths. Each copy leaves a faint trail, and the trails arrive at the shooter one after another.

*imagined · scene · reactive*<br>
Suggested methods — reflection, trails, time<br>
Controls — mirror count, trail delay, echo fade

### Ceiling Bounce Hail

Rounds fired into a low vaulted ceiling bounce down in a steady hail. Each fragment strikes the stone floor and leaves a pale star, and the stars spread to the edge of the room.

*designed · scene · sustained*<br>
Suggested methods — particles, displacement, shadows<br>
Controls — hail count, ceiling height, drop rate

### Bullet Turns Corner

A bullet curves around a wall it never touched, drawn along a bent line of light. Behind the corner its trail arrives a moment before the round does, then the bullet catches up and vanishes.

*imagined · scene · transition*<br>
Suggested methods — trails, geometry, time<br>
Controls — corner angle, bend speed, time gap

## Guard and Parry

Shields and blades that stop a blow, pushing back the attacker and showing the exact point where the defense held.

### Shield Flash Stop

A round-shield catches a sword blow and throws a white flash across the arm. The wielder's stance rocks back a step, and the blade slides off along the boss.

*observed · body · once*<br>
Suggested methods — lighting, displacement, sprites<br>
Controls — shield tilt, flash size, knock back

### Parry Spark Crossing

Two blades cross at the hilt and hold together for a heartbeat. Sparks pour off the crossing point in both directions until one blade slips free and flicks the other aside.

*designed · object · reactive*<br>
Suggested methods — particles, motion, lighting<br>
Controls — cross angle, spark count, hold time

### Buckler Wave Ring

A small buckler takes a hard strike and sends a ring of distortion rippling across its face. The ring runs outward to the rim, bounces back and fades before the blow can dent the metal.

*observed · object · once*<br>
Suggested methods — displacement, distortion, depth<br>
Controls — ring radius, wave speed, bounce depth

### Timed Parry Window

A duelist raises a blade just as the enemy swings. The air around the blade turns gold for one perfect instant, then the color drains back to normal as the fighters step apart.

*designed · scene · transition*<br>
Suggested methods — time, color, motion<br>
Controls — window length, glow ring, recovery speed

### Shield Wall Absorb

A line of shields takes a volley of arrows and the metal face ripples under each hit. Each shield stores a little of the impact as a glowing pulse that leaks slowly down into the ground.

*designed · scene · sustained*<br>
Suggested methods — fields, displacement, shadows<br>
Controls — wall height, absorb glow, crack spread

### Dagger Catch Bloom

A short dagger is caught between two gauntlets and held still in mid-air. A blue bloom of light opens around the grip and closes as the weapon slides free.

*observed · object · once*<br>
Suggested methods — motion, lighting, color<br>
Controls — catch width, bloom size, spin speed

### Staff Block Dust

A quarterstaff spins in front of the body and blocks a shower of thrown stones. The wood blurs into a solid disk, and each deflected stone throws a short dust streak before it falls.

*observed · body · loop*<br>
Suggested methods — motion, trails, displacement<br>
Controls — block count, spin rate, trail length

### Mirror Guard Afterimage

A guard lifts too late, yet the shield appears in its place a moment before the blow lands. The reflected shield waits in the air and blocks the strike a second time after the real one has passed.

*imagined · body · reactive*<br>
Suggested methods — reflection, time, geometry<br>
Controls — guard angle, echo delay, mirror span

## Critical Strikes

Hits that land on a weak point and briefly stop time, letting the damage bloom outward before the world resumes.

### Weak Point Flash

A blade lands on a gap in the armor and a bright white starburst opens at the joint. The starburst flares, narrows to a thin line and leaves a faint red mark where the plate met the shoulder.

*observed · body · once*<br>
Suggested methods — lighting, sprites, color<br>
Controls — flash radius, target glow, fade speed

### Hit Stop Freeze

A critical blow freezes the room for a beat. Dust hangs in the air, the defender's hair stays raised, and then every particle drops back into motion at once.

*designed · scene · once*<br>
Suggested methods — time, motion, depth<br>
Controls — freeze length, dust hang, resume speed

### Crit Number Bloom

A glowing number pops out of a struck target and grows larger with each digit. The figure bursts into gold ink, drifts upward and fades as it leaves the top edge.

*designed · screen · reactive*<br>
Suggested methods — typography, color, motion<br>
Controls — digit count, bloom speed, ink fade

### Radial Crack Halo

A heavy hit lands on a stone pillar and a halo of pale cracks radiates outward from the point of impact. The cracks glow for a moment, then settle into dark seams that catch the light.

*observed · object · once*<br>
Suggested methods — fracture, lighting, shadows<br>
Controls — crack count, halo size, hold time

### Backstab Silhouette

A blade slides between the shoulder blades and the figure's silhouette turns red. The outline glows in a thin rim while the body beneath dims toward black.

*designed · body · transition*<br>
Suggested methods — shadows, masking, lighting<br>
Controls — outline width, shade depth, fade speed

### Bleed Line Sweep

A deep cut on the thigh begins to bleed in a thin dark line. The line grows downward with gravity, pools at the boot and slowly darkens as the wound keeps running.

*observed · body · sustained*<br>
Suggested methods — decals, fluids, animation<br>
Controls — line length, bleed rate, fade time

### Critical Ember Cascade

A critical hit sends a burst of embers backward through time, so they fall up toward the swing that caused them. Each ember blooms in a new color as it reaches the hand that threw the blow.

*imagined · abstract · reactive*<br>
Suggested methods — particles, time, color<br>
Controls — ember count, cascade delay, hue shift

### Silent Ring of Impact

A blow strikes with such force that the air around the target is pushed into a dark ring. Within the ring the room goes briefly blank, then the light flows back inward from the edges.

*imagined · scene · once*<br>
Suggested methods — distortion, depth, fields<br>
Controls — ring radius, void depth, return speed

## Armor Breaks

Plates, helmets and enchanted shells that crack, peel and fall away in ways that show how much protection remains.

### Plate Crack Spread

A steel breastplate takes a heavy blow and a hairline crack races across its curve. The crack widens slowly, branches twice and stops at a rivet that holds the plate together.

*inferred · object · sustained*<br>
Suggested methods — fracture, decals, depth<br>
Controls — crack count, spread rate, plate curve

### Helmet Visor Shatter

A helmet visor cracks from corner to corner in a single instant. Glittering shards fall past the eye slit, each one catching the light before it lands on the shoulder.

*observed · body · once*<br>
Suggested methods — fracture, particles, lighting<br>
Controls — shard count, visor curve, glint speed

### Chainmail Unravel

A torn chain shirt loses its rings one by one from the hem upward. Each opened link drops away, and the mesh thins into a loose net that hangs off the ribs.

*designed · body · transition*<br>
Suggested methods — meshes, animation, motion<br>
Controls — link count, unravel speed, gap width

### Pauldron Pop Off

A bolt snaps and the shoulder pauldron leaves the armor in a hard spin. It bounces off the gauntlet, slides across the floor and comes to rest face up beside the fallen shield.

*observed · body · once*<br>
Suggested methods — motion, shadows, displacement<br>
Controls — pop height, spin count, bolt spark

### Enchanted Shell Fade

A rune-etched shell glows steadily until a strike cracks its surface. The runes flicker, lose color one at a time, and the shell dims to plain gray over the course of a minute.

*designed · object · sustained*<br>
Suggested methods — color, noise, texture<br>
Controls — glow level, shell thickness, fade rate

### Dented Greave Ripple

A heavy mace dents the front of a steel greave and the metal ripples like a struck bell. The shine dulls along the ridge, and a pale scuff spreads from the dent toward the ankle.

*observed · body · once*<br>
Suggested methods — displacement, shadows, lighting<br>
Controls — dent depth, ripple width, shine loss

### Plate Flake Storm

Each hit peels a flake of paint and metal from a line of knights. The flakes swirl upward in a glittering storm, settle on the grass and gather again for the next charge.

*designed · scene · loop*<br>
Suggested methods — particles, fracture, motion<br>
Controls — flake count, storm width, drift speed

### Armor Bloom Unmaking

A breastplate breaks into a shower of glowing petals that unfold in reverse. Each petal drifts back toward the chest and folds into a shape the armor never had, pale green and slowly closing.

*imagined · body · transition*<br>
Suggested methods — fracture, time, color<br>
Controls — plate count, unmake speed, bloom hue
