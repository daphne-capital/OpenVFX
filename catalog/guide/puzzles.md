[All domains](../README.md) · [Source data](../domains/puzzles.json) · [Contribution guide](../../CONTRIBUTING.md)

# Puzzles and Brain Teasers

Clears, slides, snaps and unlocks in tile puzzles, with combo chains, hint glows, solved reveals and a few impossible boards.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Match Three Clears](#match-three-clears)
- [Sliding Tiles](#sliding-tiles)
- [Jigsaw Snaps](#jigsaw-snaps)
- [Combo Cascades](#combo-cascades)
- [Lock and Key Solves](#lock-and-key-solves)
- [Hint Glows](#hint-glows)
- [Solved Reveals](#solved-reveals)
- [Impossible Puzzles](#impossible-puzzles)

## Match Three Clears

Clear rows of matching tiles with pops, drops and sparks that read clearly at a glance.

### Triple Gem Pop

Three matching gems brighten for a beat, then burst into a ring of sparks while the empty cells above slide down to fill the gap.

*designed · screen · once*<br>
Suggested methods — particles, lighting, displacement<br>
Controls — gem count, pop speed, spark spread

### Row Wipe Sweep

A bright bar travels left across a full row, and each tile it crosses flashes white and fades to an empty square behind the beam.

*designed · screen · transition*<br>
Suggested methods — masking, motion, lighting<br>
Controls — sweep speed, row glow, fade tail

### Sugar Crystal Shatter

A sugar candy cracks along its faint internal lines and splits into glittering shards that scatter across the table in a warm light.

*observed · object · once*<br>
Suggested methods — fracture, particles, lighting<br>
Controls — crystal count, shard size, glint rate

### Ink Drop Clear

Three matching ink drops ripple outward and merge into a single clear pool that spreads, then evaporates from the edges inward.

*designed · screen · once*<br>
Suggested methods — fluids, refraction, color<br>
Controls — drop count, ripple width, fade speed

### Bubble Wall Pop

Matching bubbles tremble, then pop in a ripple that runs through the cluster, leaving thin empty rings where each one stood.

*designed · screen · once*<br>
Suggested methods — volumes, refraction, lighting<br>
Controls — bubble count, wall thickness, pop delay

### Tiles That Remember Their Color

A tile cleared in one round leaves a faint colored trail that the next matching tile follows, pulling it toward the older match in a slow arc.

*imagined · screen · reactive*<br>
Suggested methods — color, feedback, trails<br>
Controls — memory length, hue shift, fade speed

### Tiles Swap Sides

Each matching pair folds over on a hidden axis and swaps places through the board, turning inside out so the tiles' colors invert in mid-turn.

*imagined · screen · transition*<br>
Suggested methods — geometry, depth, motion<br>
Controls — flip depth, swap speed, tile gap

### Board Turns Inside Out

The whole board folds through a fourth dimension, so every cleared square becomes a window showing the cells that were stacked beneath it.

*imagined · abstract · transition*<br>
Suggested methods — geometry, depth, compositing<br>
Controls — inside depth, turn rate, seam width

## Sliding Tiles

Move numbered tiles into a single gap and show each slide as a clean, traceable path.

### Sliding Gap Trail

The empty square glows and each neighboring tile slides into it, leaving a fading trail that marks every move the player has made so far.

*designed · screen · sustained*<br>
Suggested methods — trails, motion, depth<br>
Controls — trail length, slide speed, gap glow

### Shuffled Board Scramble

A solved grid shakes apart, its numbered tiles jump in random directions, and they slide back into rough places before settling into a fresh scramble.

*designed · screen · transition*<br>
Suggested methods — displacement, motion, noise<br>
Controls — shuffle count, jitter amount, scramble speed

### Tile Slide on Glass

Small wooden letter tiles slide across a glass tabletop, each one doubled by its reflection as the gap moves from one edge toward the other.

*observed · object · sustained*<br>
Suggested methods — reflection, refraction, motion<br>
Controls — tile thickness, glide speed, reflection strength

### Sand Tray Slide

A tray of fine sand is tilted so grooves appear where a tile has passed, and wind-blown ridges soften each path as it fades behind the tile.

*observed · object · sustained*<br>
Suggested methods — displacement, fluids, texture<br>
Controls — sand depth, groove width, tilt angle

### Sliding Bricks Fit

A brick slides toward the open gap, casting a thin shadow along the seam, and locks flush with a faint click of light at the moment it fits.

*designed · screen · reactive*<br>
Suggested methods — geometry, shadows, motion<br>
Controls — brick size, shadow depth, snap speed

### Board Wraps Around a Sphere

The board curls into a hollow ball, so a tile sliding off one edge reappears on the far side and keeps moving around the curve.

*imagined · planetary · loop*<br>
Suggested methods — geometry, motion, depth<br>
Controls — sphere radius, wrap speed, seam glow

### Gap That Walks

The empty square leaves echoes of itself in the grid, and each echo drifts a beat behind until the whole board is dark except for ghost gaps.

*imagined · abstract · sustained*<br>
Suggested methods — time, motion, feedback<br>
Controls — step delay, echo count, gap speed

### Stone Puzzle Garden

Moss creeps over a grid of garden stones as each one nudges sideways into the gap, and the stone edges crack and soften under the growth.

*observed · landscape · sustained*<br>
Suggested methods — growth, displacement, texture<br>
Controls — stone count, moss spread, slide speed

## Jigsaw Snaps

Fit irregular pieces together with snaps, nudges and the faint pull of a correct edge.

### Edge Snap Home

A loose piece drifts near its slot, and as its tab reaches the matching notch, the piece slides home and a thin bright seam closes around it.

*designed · screen · once*<br>
Suggested methods — motion, lighting, depth<br>
Controls — snap distance, pull speed, glow width

### Piece Pull Field

A faint magnetic halo appears around each loose piece when the cursor passes, and the correct neighbor brightens as the pull grows stronger.

*designed · screen · reactive*<br>
Suggested methods — fields, lighting, motion<br>
Controls — pull radius, pull strength, halo width

### Cardboard Puzzle Fit

A cardboard piece drops onto a jigsaw board, sinks a few millimeters and casts a sharp shadow along its edge until it sits flush with the rest.

*observed · object · once*<br>
Suggested methods — displacement, shadows, lighting<br>
Controls — tab depth, seat height, shadow width

### Wooden Snap Joint

Two wooden pieces slide together at an angle, the grain lining up across the seam, then snap together with a short dark line where the tenon meets the mortise.

*observed · object · once*<br>
Suggested methods — geometry, shadows, texture<br>
Controls — joint angle, grain depth, snap count

### Pieces That Grow to Fit

A gap-sized piece sprouts curling tendrils from its edges, each tendril hunting for a matching notch until the new shape locks into the hole.

*imagined · object · once*<br>
Suggested methods — growth, ribbons, geometry<br>
Controls — edge growth, fit tension, curl count

### Jigsaw Mural Assembly

Sky pieces lift off a mural and float toward their places on a painted wall, sliding into the picture while the seams glow faintly and fade.

*designed · scene · sustained*<br>
Suggested methods — sprites, lighting, depth<br>
Controls — piece count, assembly pace, seam glow

### Cloud Puzzle Piece

A cloud-shaped piece drifts across a clear sky, reaching out a soft lobe to find its gap in the horizon and sliding into place with a brief brightening along the join.

*designed · landscape · loop*<br>
Suggested methods — volumes, noise, displacement<br>
Controls — cloud edge, drift speed, snap width

### Pieces Fit Across Time

Two halves of a broken picture are pulled from different years, and when their edges meet, each piece carries a little of the other's earlier color into the join.

*imagined · abstract · loop*<br>
Suggested methods — time, fields, compositing<br>
Controls — age offset, fit pull, overlap width

## Combo Cascades

Chain clears into longer cascades, with each new wave reacting to the one before it.

### Waterfall Chain Clear

Each cleared tile opens a gap that pulls the next tile down, and the chain runs in a bright cascade that spills sideways across the board.

*designed · screen · reactive*<br>
Suggested methods — fluids, particles, motion<br>
Controls — chain length, flow speed, splash height

### Combo Meter Rise

A combo meter fills with each cascade, its color warming from blue to gold, and the frame flickers faintly with every new level reached.

*designed · screen · sustained*<br>
Suggested methods — lighting, color, motion<br>
Controls — meter height, pulse rate, glow tint

### Domino Echo Run

A row of standing dominoes tips one after another, and each domino's shadow lands on the next one just before it falls.

*observed · object · once*<br>
Suggested methods — motion, time, shadows<br>
Controls — domino gap, fall speed, shadow length

### Layered Light Chain

A line of glowing links ignites one by one across a dark floor, each flash reflected in a wet stone that doubles the chain's length.

*designed · scene · once*<br>
Suggested methods — lighting, trails, reflection<br>
Controls — link count, trail fade, mirror depth

### Shock Ripple Combo

A matching cluster releases a shock ring that bends the surrounding tiles, and each bent tile flares as the ring passes beneath it.

*designed · screen · once*<br>
Suggested methods — distortion, particles, post<br>
Controls — ripple count, shock width, flare delay

### Avalanche Tiles

A loose slope of tiles gives way beneath a single touch, and the slide gathers speed, scattering dust across the lower steps.

*observed · landscape · once*<br>
Suggested methods — particles, fluids, displacement<br>
Controls — slide volume, run length, dust puff

### Cascade Upward

Clears flow uphill in a loop, each cascade remembering the last and climbing one row higher until the board finally runs out of rows to climb.

*imagined · abstract · loop*<br>
Suggested methods — motion, feedback, time<br>
Controls — climb rate, chain memory, reverse delay

### Chain That Loops Its Own Time

A chain of clears plays out, then its last link feeds back into its first, so the cascade repeats in a loop where each pass lights a longer trail.

*imagined · abstract · loop*<br>
Suggested methods — time, feedback, trails<br>
Controls — loop length, echo count, trail glow

## Lock and Key Solves

Match a key to its lock, turn the mechanism and show each tumbler falling into line.

### Pin Tumbler Set

A brass key slides into a cylinder and each pin lifts to a precise height, until the shear line clears and the plug turns with a soft glow.

*observed · object · once*<br>
Suggested methods — geometry, shadows, motion<br>
Controls — pin count, shear line, turn angle

### Key Teeth Align

Each tooth of a glowing key slides into its matching groove, one per beat, and the lock lights up in order as the last tooth clicks home.

*designed · screen · once*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — tooth count, lock glow, align speed

### Keyhole Shadow Guide

A dim keyhole casts a faint shadow shaped like the correct key, and the shadow sharpens into a crisp outline as the right key nears it.

*designed · screen · reactive*<br>
Suggested methods — shadows, lighting, masking<br>
Controls — keyhole size, shadow length, cursor speed

### Padlock Shackle Release

A rusted padlock shackle springs open as a hidden latch slides aside, shedding a few flakes of rust that drift down through a shaft of light.

*observed · object · once*<br>
Suggested methods — particles, motion, lighting<br>
Controls — shackle travel, rust flake, latch click

### Combination Dial Click

A combination dial turns in short steps, each notch brightening as the wheel passes, until three inner wheels line up and the dial sinks with a soft metallic ring.

*observed · object · sustained*<br>
Suggested methods — motion, animation, lighting<br>
Controls — dial speed, notch count, tumbler glow

### Glass Key Refraction

A cut glass key focuses light into a colored beam that strikes the lock, and each facet throws a different hue onto the matching tumbler.

*designed · object · once*<br>
Suggested methods — refraction, lighting, color<br>
Controls — facet count, refract angle, hue spread

### Lock Grows Its Own Key

A blank lock grows a key from its own hollow, each new tooth extruding out of the shadow until the shape can slide out and turn the mechanism.

*imagined · object · transition*<br>
Suggested methods — geometry, growth, color<br>
Controls — mold speed, tooth depth, hue shift

### Keys Pass Through Walls

A key slides through a solid wall of stone as if it were fog, leaving a glowing outline that dissolves behind it and reforms when the key has passed.

*imagined · object · loop*<br>
Suggested methods — compositing, depth, masking<br>
Controls — wall thickness, pass speed, glow trail

## Hint Glows

Light up the next helpful move with glows that guide without giving the answer away.

### Soft Hint Pulse

A single tile breathes with a soft amber glow every few seconds, a gentle nudge that marks a possible move without showing where it leads.

*designed · screen · loop*<br>
Suggested methods — lighting, animation, color<br>
Controls — pulse period, glow radius, fade depth

### Path Hint Trace

A faint line of light traces the shortest route between two tiles, its dashes moving toward the target and fading as the player's cursor draws near.

*designed · screen · sustained*<br>
Suggested methods — trails, lighting, motion<br>
Controls — trace length, dash speed, halo width

### Lamp Under the Board

A desk lamp leans its beam across the puzzle, casting long shadows from raised pieces that point toward the next piece worth moving.

*designed · scene · sustained*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — lamp height, beam angle, shadow softness

### Firefly Guide

Fireflies hover over the board and drift toward the next match, each blinking in a steady rhythm that slows whenever the player hesitates.

*observed · scene · loop*<br>
Suggested methods — particles, motion, lighting<br>
Controls — firefly count, wander radius, glow rate

### Dim Room Pointer

The rest of the grid dims to gray, leaving a spotlight on the one tile to try next, and the spotlight widens slowly if the player waits.

*designed · screen · reactive*<br>
Suggested methods — masking, lighting, feedback<br>
Controls — dim level, spot radius, fade time

### Ember Trail Hint

A few embers climb from the start tile toward the goal, and where the path turns they flare briefly before settling into a steady line.

*designed · screen · once*<br>
Suggested methods — particles, trails, color<br>
Controls — ember count, trail length, flare width

### Hint That Answers Back

When the player hovers over a wrong tile, the tile flushes cool blue and sends a soft echo toward the right one, which warms a shade in reply.

*imagined · screen · reactive*<br>
Suggested methods — feedback, lighting, color<br>
Controls — answer delay, echo count, warmth shift

### Glow That Reads the Board

Hints fade up across the board as a heat map where the shade of each tile reflects how many paths pass through it, and the brightest tiles glow hardest.

*imagined · abstract · sustained*<br>
Suggested methods — data, color, depth<br>
Controls — sensitivity, map scale, hue band

## Solved Reveals

Show the finished picture as a payoff, with each tile or word settling into its final place.

### Picture Assembles

Scattered tiles fly toward their places in the picture, and the completed image flashes once across the frame as the last tile clicks into its slot.

*designed · screen · transition*<br>
Suggested methods — motion, lighting, color<br>
Controls — piece count, settle speed, flash width

### Word Ladder Unlock

Each letter of the solved word drops from above and lands in its box, turning from gray to gold, until the whole word rings out in bright capitals.

*designed · screen · once*<br>
Suggested methods — typography, motion, color<br>
Controls — letter count, drop height, unlock glow

### Mosaic Blossom Open

A mosaic of tiles unfolds outward from its center, each piece opening like a petal, until the flower is complete and its colors glow against the dark ground.

*designed · object · once*<br>
Suggested methods — growth, color, lighting<br>
Controls — petal count, bloom speed, glow tint

### Glass Window Reveal

A dull glass window fills with color one pane at a time as sunlight passes through, and the full image sharpens into a stained glass scene.

*observed · object · once*<br>
Suggested methods — refraction, lighting, color<br>
Controls — pane count, reveal speed, stain depth

### Fog Lifts from the Board

Morning fog pulls back from a hill, uncovering a finished stone map one terrace at a time until its last path glows in the first clear light.

*observed · landscape · sustained*<br>
Suggested methods — volumes, masking, lighting<br>
Controls — fog depth, clearing speed, sun angle

### Confetti Win Burst

Once the puzzle clears, a small burst of colored confetti rises from the finished picture and falls back past the frame, catching light on the way down.

*designed · screen · once*<br>
Suggested methods — particles, motion, lighting<br>
Controls — confetti count, burst speed, fall time

### Picture Solves Itself Backward

A finished picture plays in reverse until it becomes a scramble, then each tile replays its path forward and lands in the solved image.

*imagined · screen · transition*<br>
Suggested methods — time, displacement, motion<br>
Controls — rewind speed, unmix depth, settle delay

### Solved Shape Sings

Each completed tile hums a single note, and the board's solved shape rises from the grid as a chord, its lines glowing brighter with each added tone.

*imagined · abstract · once*<br>
Suggested methods — audio, color, geometry<br>
Controls — note count, pitch spread, bloom size

## Impossible Puzzles

Puzzles that break ordinary rules, from pieces that fit two ways at once to boards that refuse to hold still.

### Two-Way Piece

A single piece slots into two gaps at once, flickering between both shapes until the player chooses one and the other shrinks back into the grid.

*imagined · object · reactive*<br>
Suggested methods — geometry, depth, shadows<br>
Controls — fit count, flip speed, shadow offset

### Puzzle That Solves Upside Down

The board hangs above its own reflection, and tiles that fall into place on top also settle, in reverse, on the mirror side until the two images meet.

*imagined · screen · loop*<br>
Suggested methods — reflection, geometry, motion<br>
Controls — mirror depth, flip rate, settle time

### Puzzle Hour That Stands Still

Tiles freeze mid-slide and hang in the air, and the player moves each one through the frozen board until time thaws and the slides resume.

*imagined · screen · transition*<br>
Suggested methods — time, motion, masking<br>
Controls — freeze depth, pause count, thaw speed

### Staircase That Loops Forever

A stone staircase climbs forever, and a row of gears must mesh around the loop so every step lands on the one below it, however far up the player looks.

*imagined · object · loop*<br>
Suggested methods — geometry, motion, depth<br>
Controls — stair count, gear speed, loop depth

### Shrinking Last Piece

Every piece gets smaller each time it is placed, so the final slot is always just too small, until the board grows and the whole picture resets.

*imagined · screen · sustained*<br>
Suggested methods — growth, time, displacement<br>
Controls — shrink rate, pace gap, piece count

### Board Beyond the Frame

The puzzle is solved on a board so large that the last piece sits outside the frame, and the camera pulls back to reveal a second board that fits the first.

*imagined · cosmic · once*<br>
Suggested methods — camera, depth, compositing<br>
Controls — frame width, zoom speed, overlap glow

### Gap Made of Light

The empty square turns into a lens that bends the tiles around it, so each neighbor appears to slide into the gap before it actually moves.

*imagined · abstract · transition*<br>
Suggested methods — lighting, color, refraction<br>
Controls — gap brightness, bend angle, hue cycle

### Shadow Shows the Answer

Pieces lie scattered on a table, but their shadow cast by a low lamp already forms the finished picture and the real pieces slowly drift to match it.

*imagined · object · once*<br>
Suggested methods — shadows, geometry, time<br>
Controls — shadow angle, piece count, lag length
