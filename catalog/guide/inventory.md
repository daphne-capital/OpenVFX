[All domains](../README.md) · [Source data](../domains/inventory.json) · [Contribution guide](../../CONTRIBUTING.md)

# Inventory and Crafting Menus

Item grids, stacks, rarity frames and workbench combinations turn carried objects into readable, tactile interface motion.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Grid Slot Snaps](#grid-slot-snaps)
- [Drag and Drop Items](#drag-and-drop-items)
- [Stack Counts](#stack-counts)
- [Rarity Borders](#rarity-borders)
- [Crafting Combines](#crafting-combines)
- [Item Tooltips](#item-tooltips)
- [Inventory Full Warnings](#inventory-full-warnings)
- [Bags of Holding](#bags-of-holding)

## Grid Slot Snaps

Show items settling into cells, locking to a grid and rearranging when the layout shifts or a slot is cleared.

### Magnet Cell

A loose gem drifts toward the nearest empty cell and overshoots its border. The cell edge flares once and the gem settles into the square with a crisp outline.

*designed · screen · transition*<br>
Suggested methods — animation, masking, lighting<br>
Controls — snap speed, overshoot, glow width

### Shuffle Down the Row

Removing the potion from the middle of a row makes every item after it slide one cell left. Each one stops exactly on its own square, leaving the trailing cell empty and dark.

*designed · screen · reactive*<br>
Suggested methods — animation, motion, depth<br>
Controls — gap width, slide speed, stagger delay

### Resize Snap

A bulky two-by-two armor piece shrinks and folds itself into a single cell when it is dropped. Its outline clips to the grid lines as the corners pull inward and lock flat.

*designed · screen · transition*<br>
Suggested methods — geometry, animation, masking<br>
Controls — cell size, morph time, border width

### Rotated Fit

A long sword turns ninety degrees over the grid while a translucent ghost shows where it would fit. When the ghost goes solid, the blade lies flat across three cells in a single row.

*designed · screen · once*<br>
Suggested methods — geometry, animation, shadows<br>
Controls — turn angle, ghost opacity, fit delay

### Snap Rejection

An item dragged over an occupied cell jitters in place, bounces off the border and returns to its origin. The occupied slot briefly tints red and then fades back to neutral.

*designed · screen · reactive*<br>
Suggested methods — animation, color, displacement<br>
Controls — nudge distance, shake count, return time

### Empty Cell Ripple

Clicking an empty cell sends a faint ring of light across the whole grid. Each slot it crosses briefly lifts a pixel and falls back into its place as the ring passes.

*designed · screen · reactive*<br>
Suggested methods — distortion, fields, lighting<br>
Controls — ripple radius, ring speed, fade length

### Grid That Breathes

The inventory grid slowly swells and contracts like a lung, and its cell borders bow outward with each breath. Items stay square and upright while their backgrounds stretch between the bowed lines.

*imagined · screen · loop*<br>
Suggested methods — distortion, animation, noise<br>
Controls — pulse period, bow depth, cell spacing

### Cells Folding Into Pockets

A flat grid of slots folds upward along its seams into a dense block of pockets. Each pocket lifts its own lid as the view tilts, revealing a deeper row of cells underneath.

*imagined · screen · transition*<br>
Suggested methods — geometry, depth, masking<br>
Controls — fold angle, pocket depth, unfold time

## Drag and Drop Items

Animate the pickup, carrying, hovering and release of items so each motion shows what the player is about to do.

### Lifted Sack

A heavy grain sack lifts off its slot and tilts toward the cursor. A soft shadow pools beneath it and spreads wider as the sack rises above the other items.

*observed · object · reactive*<br>
Suggested methods — animation, shadows, depth<br>
Controls — lift height, tilt angle, shadow spread

### Coin Pour

A stream of gold coins pours from one pouch into an open slot. The coins fill the cell, heap over its rim and glint as the pile slides gently to a stop.

*observed · object · sustained*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — pour rate, pile height, coin size

### Split Pile Drag

Holding the modifier key peels a handful of arrows off a stack and drags them as a fan. Each arrow trails slightly behind the cursor, and any unplaced ones drift back to their pile.

*designed · screen · reactive*<br>
Suggested methods — particles, motion, masking<br>
Controls — split count, drag spread, return delay

### Hover Halo Preview

Carrying an item over a valid slot paints a soft halo on the target. Incompatible slots stay dark, and the halo narrows as the item moves away from them.

*designed · screen · reactive*<br>
Suggested methods — lighting, color, masking<br>
Controls — halo width, pulse speed, target tint

### Dropped Item Bounce

A dropped ceramic jar hits a wooden floor of the inventory and squashes slightly. It bounces twice, rolls a short distance and stops against the edge of the grid.

*observed · object · once*<br>
Suggested methods — animation, shadows, motion<br>
Controls — bounce height, squash amount, settle time

### Ribbon From the Hand

A faint ribbon links the cursor to the item it carries, thinning as the item rises. The ribbon stretches and snaps back toward the hand when the item is released into a slot.

*designed · body · sustained*<br>
Suggested methods — ribbons, trails, depth<br>
Controls — ribbon width, trail length, wobble speed

### Pocket Swap Pass

Two items exchange cells by passing over and under each other in a shallow arc. The item leaving its slot slides behind the other one, which emerges from behind it in the same beat.

*designed · screen · transition*<br>
Suggested methods — animation, compositing, motion<br>
Controls — swap height, arc depth, swap time

### Telekinetic Stack Pull

Pointing at a distant item pulls it across the screen in a bundle of glowing threads. The threads gather into a bright knot at the cursor, and the item lands gently in the open hand.

*imagined · screen · reactive*<br>
Suggested methods — ribbons, fields, motion<br>
Controls — pull radius, thread count, snap force

## Stack Counts

Show quantities growing, splitting and running out so the player reads how many items remain at a glance.

### Count Ticker

When a potion stack grows from nine to ten, the single digit rolls upward and a new second digit slides into place. The badge widens by one step and holds its new width.

*designed · screen · transition*<br>
Suggested methods — typography, animation, depth<br>
Controls — digit height, roll speed, settle delay

### Stack Overflow Split

A stack that reaches its maximum size spills extra arrows into a fresh cell. The overflow arrows fly off the full stack in a short arc and drop into the new slot.

*designed · screen · once*<br>
Suggested methods — particles, animation, masking<br>
Controls — split count, spill speed, overflow gap

### Coin Count Heap

Adding coins to a purse makes the pile inside visibly swell from the bottom. The visible count rises with the heap, and loose coins slide off the top when it grows too tall.

*observed · object · reactive*<br>
Suggested methods — particles, animation, depth<br>
Controls — coin rate, heap height, spill width

### Quantity Drag Slider

Dragging a slider across a stack shows the chosen count as a fill level within the cell. The number above it ticks down as the fill shrinks toward the bottom of the cell.

*designed · screen · reactive*<br>
Suggested methods — motion, typography, masking<br>
Controls — slider speed, handle width, fill level

### Ghost Count Rewind

After a stack is used up, a faint outline of its old number trails downward and fades. The outline briefly reappears beside the empty slot as a reminder of what was consumed.

*designed · screen · transition*<br>
Suggested methods — typography, trails, feedback<br>
Controls — ghost count, fade length, rewind speed

### Stack Breakdown Tower

A tall tower of identical tiles stands in a cell, with each tile visible as a thin layer. As the count drops, the top tiles lift away one at a time until a single tile remains.

*observed · object · sustained*<br>
Suggested methods — geometry, depth, instancing<br>
Controls — tower height, unit spacing, gap width

### Ledger Swarm

Numbers on a crafting table detach and orbit one another like tiny moths. Each count drifts to the stack it belongs to and settles into its badge with a soft flutter.

*imagined · screen · loop*<br>
Suggested methods — instancing, trails, typography<br>
Controls — swarm count, trail length, orbit speed

### Hoard Multiplicity

A single gem reflects into a stack of identical copies, each one sitting a little deeper inside the cell. The copies shimmer in turn so the back row always looks slightly brighter than the front.

*imagined · object · loop*<br>
Suggested methods — instancing, depth, lighting<br>
Controls — copy count, offset depth, shimmer period

## Rarity Borders

Let frame color, motion and texture signal how rare an item is before the player reads its name.

### Common Edge

A plain wooden frame surrounds each common item in its cell. The wood grain runs along the border and dims slightly whenever the cell is not highlighted by the cursor.

*observed · object · sustained*<br>
Suggested methods — lighting, texture, color<br>
Controls — edge width, grain density, fade level

### Rare Frame Shimmer

A blue border on a rare sword sends a bright highlight around its edge once every few seconds. The highlight passes each corner in turn, then fades into the steady border color.

*designed · screen · loop*<br>
Suggested methods — lighting, color, animation<br>
Controls — shimmer width, pulse period, hue shift

### Epic Ember Ring

A purple ring around an epic amulet throws small sparks that climb along the frame. The sparks dim as they rise and vanish before reaching the corners of the cell.

*designed · screen · loop*<br>
Suggested methods — particles, lighting, depth<br>
Controls — ember rate, ring thickness, rise speed

### Legendary Gilded Seam

A golden seam on a legendary helm catches light when the cursor moves over it. The gleam sweeps across the metal and leaves a thin warm line that fades slowly.

*designed · object · reactive*<br>
Suggested methods — lighting, texture, reflection<br>
Controls — seam width, gleam angle, gold depth

### Mythic Prism Edge

A mythic gem sits inside a border that splits light into a slowly rotating rainbow. Each band of color bends around the cell and returns to its original path at the far corner.

*imagined · object · loop*<br>
Suggested methods — refraction, color, lighting<br>
Controls — prism angle, split width, spectrum speed

### Tier Upgrade Burst

An item upgraded from rare to epic flashes once and its frame changes color. A ring of light expands from the corners and fades before reaching the next cell over.

*designed · screen · once*<br>
Suggested methods — particles, lighting, masking<br>
Controls — burst radius, flash length, frame change

### Border Corrosion Warning

A cursed ring's border slowly rusts into a dull brown with thin cracks spreading across it. The cracks stop at the clean edge of the cell and leave one unbroken corner.

*observed · object · transition*<br>
Suggested methods — fracture, decals, color<br>
Controls — crack spacing, rust spread, fade time

### Frame That Hears Its Owner

A frame around a set of gloves flushes red each time its owner takes damage. The tint slowly drifts back to the rarity color, leaving a faint trail where the red passed.

*imagined · screen · reactive*<br>
Suggested methods — color, lighting, feedback<br>
Controls — tint depth, pulse rate, drift speed

## Crafting Combines

Show ingredients meeting, transforming and resolving into a new item, including the moment a combination fails.

### Ingredients Merge

Two vials dragged together pull toward a shared point and smear into one swirl of color. A bright cloud rises from the swirl and condenses into a single new flask.

*designed · screen · once*<br>
Suggested methods — particles, refraction, lighting<br>
Controls — merge radius, spark count, output glow

### Forge Hammer Fusion

Two ingots sit side by side on an anvil while a hammer strikes them in turn. Sparks fly from each blow until the bars meet and fuse into one curved blade.

*designed · screen · once*<br>
Suggested methods — fracture, particles, lighting<br>
Controls — strike count, shard size, fuse width

### Alchemy Spiral Mix

A flask of blue liquid slowly mixes with a pink one inside a spiral pattern. Streaks of color tighten into a single purple band that spreads across the surface of the flask.

*designed · object · sustained*<br>
Suggested methods — fluids, color, geometry<br>
Controls — spiral turns, flow rate, layer count

### Cooking Pot Stir

A ladle turns in a pot of stew and draws the ingredients into a slow vortex. Small bubbles rise through the spiral and pop at the surface, releasing thin wisps of steam.

*observed · object · loop*<br>
Suggested methods — fluids, volumes, motion<br>
Controls — stir speed, steam height, bubble count

### Recipe Panel Fill

Empty recipe slots fill one at a time from left to right as ingredients are placed. When the last slot fills, the result panel unmasks from its center outward.

*designed · screen · transition*<br>
Suggested methods — masking, typography, animation<br>
Controls — slot count, fill delay, reveal width

### Failed Combine Fizzle

A mixture fails in the crafting bench and throws a puff of gray smoke into the air. The ingredients scorch the table in a small ring, and the output slot stays empty.

*designed · screen · once*<br>
Suggested methods — particles, color, decals<br>
Controls — fizzle count, smoke height, char radius

### Combine Rune Circle

Placing components on a workbench draws glowing lines between them into a rune circle. When the last line closes, the ingredients lift above the circle and rotate slowly until the new item appears.

*imagined · screen · once*<br>
Suggested methods — geometry, lighting, trails<br>
Controls — rune count, ring radius, glow decay

### Grand Workshop Assembly

Dozens of loose parts float across a workshop and assemble themselves into a clock. Each part finds its slot and locks into the mechanism, so the outer frame closes last.

*imagined · scene · reactive*<br>
Suggested methods — instancing, motion, depth<br>
Controls — part count, assembly speed, fit tolerance

## Item Tooltips

Reveal stats and flavor text in a panel that opens, compares and follows the cursor without hiding the item beneath it.

### Tooltip Unfurl

A tooltip unrolls beside the hovered item like a strip of paper. Its title appears first, followed by each stat line as the scroll finishes opening.

*designed · screen · transition*<br>
Suggested methods — masking, animation, typography<br>
Controls — unfurl height, edge curl, line delay

### Stat Bars Grow

Stat bars in a tooltip grow from zero to their values with small tick marks along each track. A bar that exceeds the maximum extends past the last tick and wraps back on itself.

*designed · screen · transition*<br>
Suggested methods — animation, color, geometry<br>
Controls — bar length, fill speed, tick spacing

### Comparison Split

Holding a key splits the tooltip into two panels that lean toward each other. The panels show current and equipped values side by side, and their difference glows at the seam.

*designed · screen · reactive*<br>
Suggested methods — masking, depth, motion<br>
Controls — split width, lean angle, compare delay

### Flavor Text Typewriter

Flavor text appears one letter at a time at the bottom of an item tooltip. A thin cursor blinks at the end of the line until the final word is complete.

*designed · screen · once*<br>
Suggested methods — typography, animation, masking<br>
Controls — letter delay, cursor blink, line width

### Tooltip Pinned to Cursor

A tooltip trails the cursor with a slight lag and slides away from the screen edges. Its drop shadow lengthens as it moves across the grid of items.

*designed · screen · reactive*<br>
Suggested methods — motion, depth, shadows<br>
Controls — follow lag, edge margin, shadow depth

### Ink Stain Tooltip

A tooltip spreads outward like a drop of ink on paper and settles into a readable panel. Its edges keep a faint dark bleed that dissolves as the text becomes sharp.

*designed · screen · transition*<br>
Suggested methods — decals, masking, texture<br>
Controls — stain spread, edge bleed, fade speed

### Glass Lens Inspect

A magnifying glass hovers over an item and enlarges the tooltip text beneath its curved lens. The lens edge bends the outline of the item as the glass floats above it.

*imagined · screen · sustained*<br>
Suggested methods — refraction, lighting, depth<br>
Controls — lens radius, magnify scale, edge warp

### Item Memory Echo

A tooltip for a relic shows faint echoes of its previous stat values drifting above the panel. Each echo repeats an earlier state of the item and slowly dissolves into the background.

*imagined · screen · loop*<br>
Suggested methods — trails, feedback, typography<br>
Controls — echo count, fade delay, drift distance

## Inventory Full Warnings

Signal a cramped or overfull pack with color, strain and motion that explain the refusal without a wall of text.

### Grid Overflow Flash

When a pickup finds no free cell, the whole grid flashes red from its border inward. The warning light fades around the edge and the grid returns to its normal color.

*designed · screen · once*<br>
Suggested methods — lighting, color, masking<br>
Controls — flash width, border count, flash length

### Pack Strain Creak

A leather backpack bulges as more items are stuffed into it. Its seams open a slight gap and the strap pulls tight against the buckle until the bag is nearly full.

*observed · object · reactive*<br>
Suggested methods — geometry, texture, depth<br>
Controls — strain width, strap tension, seam gap

### Weight Meter Overspill

A weight meter in the corner fills and spills past its top edge. The overflow drips down the side of the panel and pools above the bottom border.

*designed · screen · sustained*<br>
Suggested methods — fluids, color, masking<br>
Controls — meter level, overflow height, fill speed

### Full Slot Lockout

A full cell turns gray and a small lock icon appears over the item inside it. Pressing the locked cell pulses the lock once and leaves the rest of the grid unchanged.

*designed · screen · reactive*<br>
Suggested methods — masking, animation, color<br>
Controls — lock count, pulse speed, gray depth

### Cramped Grid Jitter

When a dragged item is nearly too large for the inventory, the cells near it tremble slightly. The tremble stops as the item drops and the grid settles back into place.

*designed · screen · reactive*<br>
Suggested methods — displacement, animation, noise<br>
Controls — jitter amount, shake speed, settle time

### Overflow to Ground

A full inventory sends extra coins to the ground beside the character, scattering them in a loose arc. Each coin lands with its own small shadow and stops at a different distance.

*designed · scene · once*<br>
Suggested methods — particles, motion, shadows<br>
Controls — drop count, scatter radius, settle time

### Pocket Pressure Rings

Concentric rings of faint light pulse outward from a full satchel on the character's hip. Each ring grows larger and dims until it disappears into the surrounding room.

*imagined · body · loop*<br>
Suggested methods — ribbons, lighting, fields<br>
Controls — ring count, pressure rate, ring spacing

### Infinite Pocket Refusal

When a bag is over-full, its interior pulls inward and a door shuts slowly into a flat seam. The refused item bounces back toward the cursor through the closing seam.

*imagined · screen · transition*<br>
Suggested methods — distortion, masking, depth<br>
Controls — warp depth, door width, close time

## Bags of Holding

Imagine containers that hold far more than their outline suggests, and show the impossible space and weight through motion.

### Pocket Dimension Mouth

A cloth sack's opening widens into a dark sphere with a slowly rippling surface. Items dropped in disappear into the sphere, and the depths behind the mouth glow faintly.

*imagined · object · sustained*<br>
Suggested methods — volumes, depth, distortion<br>
Controls — mouth width, void depth, ripple speed

### Interior Larger Than Outside

Looking into a small satchel reveals a corridor of shelves that recedes farther than the bag could hold. The shelves slide in a loop as the view moves, and the far wall keeps retreating.

*imagined · object · loop*<br>
Suggested methods — geometry, depth, refraction<br>
Controls — room count, stretch depth, wall shift

### Weight Lift Hand

A heavy bag becomes light the moment a hand lifts it, and its contents rise out as a floating ribbon of smoke. The bag lowers to the hip while the smoke stretches back into its opening.

*imagined · body · transition*<br>
Suggested methods — animation, fluids, motion<br>
Controls — weight drop, float height, hand lift

### Coin Gravity Well

A stack of coins inside a bag swirls toward its center and gathers into a bright vortex. The vortex narrows as the coins sink, then releases them in a rising fountain.

*imagined · object · reactive*<br>
Suggested methods — particles, fields, motion<br>
Controls — well radius, pull strength, coin spread

### Shrink-Ray Packing

A wardrobe is folded into a sack by layered creases that compress its shape. The creases unfold when the item is taken back out, and the wardrobe regains its full size in a slow sweep.

*imagined · screen · once*<br>
Suggested methods — geometry, animation, masking<br>
Controls — shrink ratio, fold count, item size

### Bag Expansion Seam

A worn cloth bag opens along a stitched seam to reveal a grid of extra cells. Each new cell rises through the seam like a drawer sliding into a cabinet.

*imagined · object · transition*<br>
Suggested methods — geometry, masking, depth<br>
Controls — seam width, inner grid, stitch speed

### Stolen Space Thread

Threads run from the grid of one bag to a second bag and back, each carrying a small glowing item. The threads loop across the screen and tie the two inventories together.

*imagined · screen · loop*<br>
Suggested methods — ribbons, trails, depth<br>
Controls — thread count, orbit radius, loop speed

### Nested Bags Recursion

A bag opens to reveal a smaller bag inside it, and that bag holds another, each one slightly darker. The nested bags repeat toward a tiny point of light at the center of the stack.

*imagined · scene · loop*<br>
Suggested methods — instancing, depth, lighting<br>
Controls — nesting depth, bag scale, glow falloff
