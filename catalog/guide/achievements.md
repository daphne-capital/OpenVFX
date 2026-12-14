[All domains](../README.md) · [Source data](../domains/achievements.json) · [Contribution guide](../../CONTRIBUTING.md)

# Achievements, Badges and Leaderboards

Mark progress with toasts, stamped badges, streak flames, climbing boards and medals that feel earned.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Toasts and Pop-ups](#toasts-and-pop-ups)
- [Badge Stamping](#badge-stamping)
- [Streak Flames](#streak-flames)
- [Leaderboard Climbs](#leaderboard-climbs)
- [Rank-Up Animations](#rank-up-animations)
- [Progress Milestones](#progress-milestones)
- [Medal Pinning](#medal-pinning)
- [Imagined Rewards](#imagined-rewards)

## Toasts and Pop-ups

Announce a fresh unlock with a banner that slides in, holds its ground and steps aside.

### Corner Banner Slide

A small banner slides in from the screen edge as a new unlock appears. It holds for a beat, then folds sideways and leaves the lower corner clear.

*designed · screen · transition*<br>
Suggested methods — motion, masking, typography<br>
Controls — slide distance, hold time, exit curve

### Paper Ticker Tape

A strip of paper feeds out of a printer and curls over its own edge. Each printed word appears as the tape lengthens, then the strip slides off the desk.

*observed · object · once*<br>
Suggested methods — motion, texture, shadows<br>
Controls — tape length, curl speed, ink reveal

### Stacking Toasts

Two new notices drop onto a short stack and push the older ones upward. The bottom notice fades when a third arrives and the stack settles back into place.

*designed · screen · reactive*<br>
Suggested methods — motion, depth, typography<br>
Controls — stack gap, fade delay, drop height

### Pennant Unfurl

A ceremonial ribbon unrolls across a banner, flapping once at each fold. Gold lettering appears along its length before the cloth goes still.

*observed · object · once*<br>
Suggested methods — ribbons, motion, lighting<br>
Controls — ribbon length, fold count, settle speed

### Lantern Notice

A notice is written across the sky as a string of paper lanterns, each one lit in turn. The lanterns drift upward and fade into the dark above the tree line.

*imagined · screen · transition*<br>
Suggested methods — particles, lighting, trails<br>
Controls — lantern count, rise speed, glow radius

### Ink Splash Alert

A black splash spreads outward from a single point to reveal the word unlocked. Its droplets race outward, dry at their edges and leave the text sharp.

*designed · screen · once*<br>
Suggested methods — fluids, particles, typography<br>
Controls — ink spread, splash count, dry time

### Echo Rings Message

Each new achievement sends out rings of light that carry its title outward. Where a ring meets an earlier one, the title brightens, then both fade into the background.

*imagined · screen · reactive*<br>
Suggested methods — fields, trails, lighting<br>
Controls — ring count, echo delay, ring fade

### Dismissed by Wind

A toast breaks into a flock of paper scraps as the user swipes it away. The scraps scatter in a short gust and settle quietly along the lower edge.

*designed · screen · transition*<br>
Suggested methods — particles, distortion, motion<br>
Controls — leaf count, gust strength, clear time

## Badge Stamping

Show a badge being struck, pressed or embossed onto a surface so it looks earned.

### Rubber Stamp Press

A rubber stamp drops onto a card and leaves a crisp circular mark. Ink bleeds slightly at the edge, and the stamp bounces up on a faint shadow.

*observed · object · once*<br>
Suggested methods — shadows, displacement, texture<br>
Controls — press force, ink spread, rebound height

### Coin Strike

A blank disc is struck between two dies and rings as it lands on the table. The raised rim catches the light as a clean relief of the badge emerges.

*observed · object · once*<br>
Suggested methods — lighting, meshes, motion<br>
Controls — strike angle, relief depth, spin count

### Wax Seal Drop

A drop of wax pools on a letter and sinks under a signet ring. The wax rises back around the imprint and hardens into a glossy dome.

*observed · object · once*<br>
Suggested methods — fluids, lighting, displacement<br>
Controls — wax volume, pool spread, press depth

### Laser-Etched Crest

A glowing beam traces a crest into a dark tile and leaves a trail of pale dots. The dots fuse into solid lines as the beam returns to its first point.

*designed · object · transition*<br>
Suggested methods — particles, lighting, masking<br>
Controls — etch speed, dot density, crest width

### Henna Sigil Stroke

A fine brush draws a sigil on the back of a hand one dot at a time. Each mark darkens for a moment and then settles into a softer shade.

*observed · body · sustained*<br>
Suggested methods — decals, growth, lighting<br>
Controls — brush speed, ink depth, fade rate

### Embossed Metal Plate

A flat metal plate receives a raised crest from a hydraulic press. Light slides across the new relief, and the crest appears one edge at a time.

*observed · object · sustained*<br>
Suggested methods — displacement, lighting, texture<br>
Controls — plate thickness, relief height, polish streak

### Frost Sigil on Glass

A badge appears as frost branching across a window pane in the shape of an emblem. Where a warm hand touches the glass, the crystals melt back into clear water.

*imagined · screen · reactive*<br>
Suggested methods — growth, refraction, lighting<br>
Controls — crystal spacing, spread speed, melt delay

### Imprinted Cloud Mark

A low cloud bank is stamped with a rectangular crest of brighter white. The mark holds its edge for several seconds, then slowly lets the wind tear it apart.

*imagined · landscape · once*<br>
Suggested methods — volumes, fields, lighting<br>
Controls — cloud width, press angle, dissolve time

## Streak Flames

Let a run of consecutive wins build a flame that grows, flickers and sometimes goes out.

### Kindling Streak

A small flame appears at the base of a counter after the first win. Each further win adds a tongue of light, and the flame grows taller and warmer.

*designed · object · sustained*<br>
Suggested methods — growth, lighting, particles<br>
Controls — kindle rate, ember count, flicker depth

### Torch Chain Run

A line of torches ignites one after another along a corridor as the streak extends. Long shadows swing across the stones with each new flame that catches.

*observed · scene · sustained*<br>
Suggested methods — lighting, shadows, motion<br>
Controls — torch spacing, flame lean, wind speed

### Flicker on a Miss

A tall flame dips sharply when a round goes wrong and loses its brightest tips. It climbs back over a few seconds if the next round is won.

*designed · object · reactive*<br>
Suggested methods — lighting, fields, noise<br>
Controls — flicker depth, dip time, recovery rate

### Flame Tongue Spread

A flame splits into several tongues, each one leaning toward a nearby win marker. The tongues curl around the marker and merge into a single broader flame.

*observed · object · reactive*<br>
Suggested methods — fluids, noise, lighting<br>
Controls — tongue count, lean angle, spread width

### Gutted Streak Candle

A tall candle has burned down to a red wick after a loss. A thin smoke thread rises straight up and dissolves just below the ceiling.

*observed · object · once*<br>
Suggested methods — particles, lighting, volumes<br>
Controls — wick length, snuff delay, smoke thread

### Blue Crown Streak

Once the streak passes ten wins, the flame turns blue and holds a steady crown shape. Its core pulses in a slow loop and throws faint light onto the rim.

*designed · object · loop*<br>
Suggested methods — color, lighting, noise<br>
Controls — crown height, pulse period, core tint

### Ember Trail of Victory

Each win sends a bright ember across the screen to the streak counter. The ember leaves a fading trail behind it and then sinks into the counter's flame.

*designed · screen · transition*<br>
Suggested methods — particles, trails, lighting<br>
Controls — ember count, drift speed, trail life

### Feathered Ember Cloak

A cloak of glowing feathers spreads across a player's shoulders as the streak grows. Each feather lifts once a second, shedding slow sparks that burn out before they reach the ground.

*imagined · body · loop*<br>
Suggested methods — ribbons, lighting, distortion<br>
Controls — feather count, wing span, heat shimmer

## Leaderboard Climbs

Animate a player's position rising past rivals as scores change over a board.

### Ladder Rung Climb

A name slides up a tall ladder of ranks, passing one rival at a time. At each pass the rival's row dips briefly before settling back into place.

*designed · screen · transition*<br>
Suggested methods — motion, depth, typography<br>
Controls — rung height, climb speed, pass pause

### Tide Board Rise

A marker floats up a tide gauge as the water level rises beside a harbor wall. Each passed marker turns pale once the water covers its notch.

*observed · landscape · sustained*<br>
Suggested methods — fluids, motion, masking<br>
Controls — waterline speed, marker spacing, shore width

### Hill Race Ascent

Runners on a steep hillside pass one another as the trail bends up toward a flag. The runner who gained ground leaves a short chalk trace in the dirt.

*observed · landscape · sustained*<br>
Suggested methods — motion, depth, lighting<br>
Controls — slope angle, runner spacing, flag height

### Stock Ticker Climb

A row on a board jumps several places as a new score arrives. Its digits flash green while passing rivals and fade to white once the row stops.

*designed · screen · reactive*<br>
Suggested methods — typography, trails, color<br>
Controls — tick speed, bar height, flash length

### Pinball Score Chase

A bright ball races through bumpers that each raise the score on the board. Every bumper hit adds a short arc of light before the ball drops back to the table.

*designed · screen · loop*<br>
Suggested methods — particles, motion, lighting<br>
Controls — bumper count, ball speed, flash delay

### Lightning Leaderboard

Each new high score is struck onto a board as a bolt of lightning that burns a name into a row. The row keeps glowing until a rival's bolt strikes above it.

*imagined · screen · reactive*<br>
Suggested methods — lighting, fields, feedback<br>
Controls — bolt count, strike delay, rank glow

### Migrating Flock Rank

A flock of birds moves in a v shape, and the leader rotates slowly through the line. A bird who climbs to the front brightens the edges of its wings for a moment.

*observed · scene · sustained*<br>
Suggested methods — motion, fields, color<br>
Controls — flock size, wing rate, lead shift

### Vertical Mountain Route

A climber's path rises up a mountain whose peaks rearrange into ranks. As the climber passes a summit, that summit slides below and a higher one appears.

*imagined · landscape · transition*<br>
Suggested methods — depth, motion, fields<br>
Controls — peak height, cloud band, route width

## Rank-Up Animations

Turn a promotion into a visible transformation of insignia, frame and light.

### Insignia Forging

A plain chevron glows red on an anvil as hammer strokes add two more layers. Sparks fly outward at each blow, and the finished insignia cools into a gold shine.

*designed · object · once*<br>
Suggested methods — meshes, lighting, particles<br>
Controls — bar count, forge glow, spark spread

### Chevron Unfolding

A folded paper rank badge opens layer by layer and grows a second wing. The metallic sheen runs down each new fold as the badge locks flat.

*observed · object · once*<br>
Suggested methods — motion, meshes, lighting<br>
Controls — fold count, open angle, sheen speed

### Frame Metamorphosis

A square portrait frame softens its corners into a shield-shaped outline. Its border shifts from silver through bronze into gold as the edge reshapes.

*designed · screen · transition*<br>
Suggested methods — displacement, color, masking<br>
Controls — frame thickness, corner shape, color shift

### Chrysalis Promotion

A shell cracks along a seam to release a brighter form that unfolds slowly. The new surface dries and hardens while the old husk drops away.

*observed · object · transition*<br>
Suggested methods — fracture, texture, motion<br>
Controls — shell split, emerge speed, wing spread

### Crystal Growth Rank

A dull stone grows facets from its center as it is promoted. Light runs through each new face and fixes the new shape in a bright lattice.

*observed · object · sustained*<br>
Suggested methods — growth, lighting, refraction<br>
Controls — facet count, growth rate, core glow

### Layer Ladder Sweep

A stack of rank cards rotates one step, and each card slides into the next layer. A light band crosses the whole stack as the top card settles into place.

*designed · scene · reactive*<br>
Suggested methods — depth, motion, lighting<br>
Controls — layer gap, sweep speed, highlight width

### Auroral Rank Curtain

Across a polar sky, a curtain of light rises into the shape of the new rank. Its bands ripple in order from the base upward and fade as the rank is confirmed.

*imagined · landscape · sustained*<br>
Suggested methods — ribbons, lighting, fields<br>
Controls — curtain height, ripple count, color band

### Gravity Shift Upgrade

A player's rank card tilts and lifts off its base in a slow, weightless arc. Time eases for a moment at the apex, then the card falls back onto its base upgraded.

*imagined · scene · once*<br>
Suggested methods — motion, geometry, time<br>
Controls — tilt angle, lift height, pause length

## Progress Milestones

Mark each step of a long goal with a visible threshold that fills, cracks or blooms.

### Thermometer Threshold

A column of red liquid climbs past each marked threshold on a glass tube. At each line the glass brightens and a small bulb glows behind the tube.

*observed · object · sustained*<br>
Suggested methods — fluids, lighting, masking<br>
Controls — tube height, fill rate, bulb glow

### Trophy Growth Rings

A cross-section grows one ring for every milestone reached. Each new ring is slightly lighter than the one before and pulses once as it forms.

*observed · object · sustained*<br>
Suggested methods — growth, color, lighting<br>
Controls — ring width, growth rate, bark pulse

### Cracked Glaze Levels

A glazed vessel shows cracks at the level of each milestone. As progress rises, the cracks fill with gold and the surface gains a finer shine.

*designed · object · reactive*<br>
Suggested methods — fracture, texture, lighting<br>
Controls — crack count, glaze depth, fill speed

### Bloom Over Stages

A flower bud opens one petal at a time as each stage of a goal is passed. The final petal unfolds last and sends a dusting of pollen into the air.

*observed · landscape · sustained*<br>
Suggested methods — growth, color, animation<br>
Controls — stage count, bud size, bloom speed

### Sand Lines Filling

Sand fills a glass chamber from the base upward, pausing at each marked line. When the sand reaches a line, a faint shower of settling grains marks the pause.

*observed · object · sustained*<br>
Suggested methods — particles, motion, masking<br>
Controls — line spacing, sand rate, settle delay

### Waterline Chart Stages

A wave rises in a chart toward a row of stages, each labelled with a small milestone. When it crosses a line the water ripples outward and the label lights up.

*designed · screen · sustained*<br>
Suggested methods — fluids, depth, typography<br>
Controls — stage gap, wave height, sink speed

### Dam of Progress

A dam holds back a basin of light, and each new milestone opens one more gate. Each opened gate lets a thin stream fall into a lower pool that brightens in turn.

*imagined · landscape · sustained*<br>
Suggested methods — fluids, fracture, displacement<br>
Controls — gate count, crest height, flood release

### Mist Thresholds

A valley filled with fog thins a patch at each passed milestone and reveals a new hill. The patches merge into a single clear path leading up to the next goal.

*imagined · landscape · reactive*<br>
Suggested methods — volumes, fields, masking<br>
Controls — threshold count, fog thickness, clear radius

## Medal Pinning

Attach a medal to a surface, cloth or case and let it catch light as it settles.

### Ribbon Medal Hang

A round medal drops on a ribbon and swings twice before resting on a velvet board. Its raised edge catches the light and throws a small crescent shadow.

*observed · object · once*<br>
Suggested methods — motion, lighting, shadows<br>
Controls — ribbon length, swing angle, settle time

### Lapel Pin Snap

A small enamel pin is pushed through a jacket lapel until its clasp clicks shut. The fabric puckers once around the pin and the enamel catches a sharp highlight.

*observed · body · once*<br>
Suggested methods — lighting, motion, texture<br>
Controls — clasp speed, pin glint, fabric puckering

### Case Velvet Setting

A medal is lowered into a dark velvet cushion and sinks slightly into its nap. The lid lifts and a single line of light rolls across the medal's face.

*designed · object · once*<br>
Suggested methods — lighting, shadows, texture<br>
Controls — cushion depth, lid angle, glint count

### Shield Mount Plaque

A row of medals hangs on a wooden plaque and each one swings into a straight line. A reflection drifts across their faces as the light moves across the wall.

*observed · object · sustained*<br>
Suggested methods — meshes, lighting, reflection<br>
Controls — plaque gap, screw count, reflection sweep

### Sash Pinned Wall

A long sash is pinned across a plain wall, and each medal rises into position. Shadows pool beneath each medal as the sash falls into its folds.

*observed · scene · once*<br>
Suggested methods — meshes, shadows, lighting<br>
Controls — sash length, pin count, fold depth

### Orbital Medal Ring

Several small medals orbit a central disc, each one catching light as it passes. Their paths slowly widen until the ring splits into two tilted halos.

*imagined · object · loop*<br>
Suggested methods — motion, instancing, lighting<br>
Controls — ring count, orbit speed, glint length

### Pinned to a Cloud

A medal is pressed into a cloud bank and stays suspended in the vapor. As the wind shifts, the cloud drifts apart and each medal floats down to the ground.

*imagined · landscape · transition*<br>
Suggested methods — volumes, masking, lighting<br>
Controls — pin height, drift speed, medal count

### Medal Sewn in Light

A thin line of light stitches a medal into a glowing outline on the screen. Each stitch brightens, and the outline closes when the thread meets its first knot.

*designed · screen · sustained*<br>
Suggested methods — trails, lighting, geometry<br>
Controls — stitch count, thread speed, light width

## Imagined Rewards

Picture prizes no one has built yet, from weather that pays out to glyphs that change ownership.

### Rain That Pays Out

A light rain falls over a field and each drop carries a tiny award glint. The glints gather into shallow puddles, and each puddle reflects the sky once before it sinks away.

*imagined · landscape · loop*<br>
Suggested methods — particles, fields, lighting<br>
Controls — drop rate, cloud height, pool radius

### Gravity Wells of Honor

Far above a planet, a faint well of light pulls small honor flares into orbit. Every flare that circles closely enough adds a brief new halo around the planet's rim.

*imagined · cosmic · sustained*<br>
Suggested methods — fields, lighting, trails<br>
Controls — well depth, orbit count, halo radius

### Glyph Handover

A glowing glyph leaves one stone pillar and drifts through the air to another. As it lands, the old pillar goes dark and the new one lights with a tremor.

*imagined · object · once*<br>
Suggested methods — typography, motion, lighting<br>
Controls — glyph size, transfer speed, flicker count

### Tide of Accolades

Each milestone sends a wave across a bay that carries small bright marks ashore. Where the marks land they sink into the sand and leave faint stripes.

*imagined · landscape · reactive*<br>
Suggested methods — fluids, lighting, trails<br>
Controls — wave height, mark count, foam spread

### Living Seal Ledger

A wax seal grows thin veins as it records a new accomplishment. The veins spread across its surface and change hue, and then the seal dries to a glossy finish.

*imagined · object · transition*<br>
Suggested methods — growth, color, texture<br>
Controls — seal depth, vein count, hue shift

### Dream Atlas Routes

A map lights up new routes each time a goal is met, each route curving past strange landmarks. The routes loop back on themselves and fade, leaving a glowing outline behind.

*imagined · screen · loop*<br>
Suggested methods — trails, lighting, distortion<br>
Controls — route count, bend radius, dream glow

### Mirror Trophy Pool

A still pool on a stage shows a trophy that is slightly different from its original. Each ripple from a new win alters one small detail in the reflected image.

*designed · screen · reactive*<br>
Suggested methods — reflection, refraction, fields<br>
Controls — pool depth, ripple speed, image count

### Gift of Quiet Weather

A patch of quiet weather spreads over a valley as a reward for finishing a long run. Clouds part around the valley and sunlight falls in a warm, slow wedge across the meadow.

*imagined · landscape · transition*<br>
Suggested methods — fields, volumes, depth<br>
Controls — cloud count, sun angle, calm radius
