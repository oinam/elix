# Mathematics (ELI10)

The plan for the Mathematics book. Chapter 8’s Lessons 1 to 3 are live (2026-12-05): the cube builder, dot paper and views, and layer by layer. Lesson 4 waits for its pages.

Her school teaches mathematics in the Singapore style. The first scan is `tmp/books/Mathematics - Chapter-8 Volume of Cubes and Cuboids.pdf` (book pages 147 to 163, 18 pages with the cover; pages 150 and 151 were scanned later and merged in). Lesson 4 isn’t in the scan.

## The idea: two models, one page

**Singapore Math** (see `references.md`) teaches every idea in three steps, in this order:

1. **Concrete**: hold the real thing (unit cubes, newspaper sticks).
2. **Pictorial**: draw it (isometric dots, top, front, and side views on squared paper).
3. **Abstract**: write it (5 × 4 × 2 = 40 cm³).

Its books say so in their shape: “Before you learn …”, “Learn”, a “Hands-On Activity” in pairs, “Try”, and one “Big Idea” per chapter. A child is asked to explain how she did it, not just give the answer.

**DragDropMath** (see `references.md`) adds the other half: the rule lives in the page. You can only make moves the math allows, so the rule isn’t a sentence to memorize; it’s what the page lets you do.

Together, for every math page:

- **All three steps on one screen, tied together.** The 3D cubes (concrete), the drawing (pictorial), and the number sentence (abstract) sit side by side, and change together. Add a cube and the drawing grows a cube and the sum grows a term. She can start from any of the three.
- **Only legal moves.** Cubes snap face to face, on the grid; a line on isometric dot paper only goes along the three directions a cube’s edges can; a layer only stacks on a full layer.
- **The page asks “how did you know?”** After a right answer, Elix asks her to pick how she got there (counted them, counted a layer and multiplied, used the formula). No wrong choice; it’s the Singapore habit of explaining, made tappable.
- **The same habits as the rest of the site**: Elix reacts, “Try this!” stars, “Fast facts”, tap-to-learn cards, Ask Elix, Pause and Reset view, 44px controls, 390px wide.

## Chapter 8: Volume of Cubes and Cuboids

Big Idea (the book’s): the volume of a cuboid is the product of its length, breadth, and height. Four pages, one per lesson, in the book’s order. These are 3D (Three.js): unit cubes are the whole chapter, and `createStage()` already does lights, shadows, labels, and orbit.

### 1. Cube builder (Lesson 1: Volume of a Solid)

- First, “which takes up more space?”: a watermelon or an orange, a tennis ball or a balloon, a shoe box or a jam jar, a juice can or a soccer ball. Tap the bigger one.
- Then a table of unit cubes. Tap a face to add a cube there, tap a cube to take it away. The counter says “6 cubic units”, and the panel adds it up layer by layer.
- Build the book’s Solids A to D from a picture, and the page checks it (any turn of the right shape counts). Then line them up from greatest to least volume (the book’s Try 2A): the shelf only accepts the right order.
- **Same volume, new shape**: a box of only 6 cubes. Every shape she makes says 6 cubic units. That’s the idea: volume is how many, not what shape.
- Tap-to-learn on a cube: face (6, all squares), edge (12, all equal), corner (vertex, 8).

### 2. Dot paper and views (Lesson 2: Drawing Cubes and Cuboids)

- **One cube on dots first**: the book starts Lesson 2 with a single unit cube on an isometric grid, then the three ways to draw 2 cubes side by side (stacked, left, right). A cuboid is a box-shaped solid with 6 faces.
- **Isometric dot paper**, beside the 3D model. Build a cuboid and its drawing appears on the dots, edge for edge. Turn the model and see why the drawing uses only three directions.
- **Draw it yourself**: connect dots to copy a cuboid. Lines only snap along the three cube directions (the rule in the page). It checks the shape, in any of the orientations the book shows.
- **Top, front, and side views**: three “torches” shine on a solid she builds, and each throws its view onto a squared-paper screen. Move a cube and the views change.
- **The puzzle backwards**: given three views, build a solid that makes them. Any solid that matches counts, and Elix points out when two different solids give the same views (a view hides the cubes behind).
- “Which view is this?” from the book’s Try 2B, as a tap-to-match on the three screens.

### 3. Layer by layer (Lesson 3: Volume of a Cube and a Cuboid)

- Sliders for length and breadth lay one layer of 1-cm cubes; the layer says “5 × 4 = 20 cubes”. The height slider stacks layers, and the sum grows: 20 × 2 = 5 × 4 × 2 = 40 cm³. The formula appears as what she’s been doing, not before it.
- **Empty box**: a glass box with its sizes marked. How many cubes fit? She guesses, then pours them in to check.
- **Cube numbers**: the book’s table (edges 1 to 5 cm) fills itself in as she builds each cube, then edge × edge × edge.
- **How big is 1 m³?** A 1-meter cube made of newspaper sticks, next to a child her size. Then the 1-cm cubes that would fill it: 100 in a row, 10,000 in a layer, 1,000,000 in all. A wow moment, with a slider that fills it layer by layer.

### 4. Volume of a liquid (Lesson 4)

Not in the scan. From the chapter opener (pouring water into a glass box), it’s likely capacity: 1 liter = 1,000 cm³, 1 mL = 1 cm³. Waits for the pages.

## How it would be built

- Pages in `public/10/mathematics/`: `index.html` (the themes), `measurement.html` (its lessons, “Play now” or “Coming next”), and `topics/<name>.html`. The menu groups by theme, so later chapters on the same idea join the same page; each theme page names the book’s chapter too (“Volume of Cubes and Cuboids, Chapter 8 in your book”), so she can match it to her class.
- One shared module, `js/cubes.js`: the cube board (add, take away, cubes that fall), the dot-paper drawing, the views, and the shape check. The cube builder and dot paper pages build on it; layer by layer uses its colors.
- Topic ids unique across books: `cubebuilder`, `cubeviews`, `cuboidvolume`, `liquidvolume`.
- The bookshelf card on `10/index.html` goes from “Coming next” to “Open it!”.

## Keep it right

- Units in American spelling on the page (meter, liter), with the symbols the book uses (cm³, m³). The book’s word “breadth” stays, since her class uses it.
- A cube has 6 faces, 12 edges, and 8 corners (vertices); the book names only faces and edges.
- Views show shape, not depth: different solids can give the same three views.
- 1 m³ = 1,000,000 cm³ (not 100 or 1,000, the easy mistakes).

## Decided

- 3D (Three.js) for this chapter (2026-12-05).
- Pages 150 and 151 are scanned and merged into the chapter PDF (2026-12-05).
- The menu groups by theme (Measurement), and names Chapter 8 beside it (2026-12-05).
- Lesson 4 (Volume of a Liquid, book page 164 on) comes later, after Lessons 1 to 3; it shows as “Coming next” until then (2026-12-05).

- The cube builder goes first, as the pilot, the way Election day was for Social Science (2026-12-05). It’s live at `10/mathematics/topics/cube-builder.html`.

## What the pilot settled

- Cubes snap face to face, and can’t float: take one out from under others and they drop. Each layer has its own color, and the panel adds the layers up (4 + 2 = 6 cubic units), which leads into Lesson 3.
- A solid counts as copied however it’s turned, stood up, or flipped over (all 24 turns). Only a true mirror image doesn’t count, and Elix says so.
- The book’s solids are drawn as isometric pictures in the panel, from the same cells as the 3D check, so the picture and the build can’t disagree.
- “Same cubes, new shape” is a 6-cube box: no Move tool, just take a cube away and put it somewhere else.

## What Lessons 2 and 3 settled

- **Views follow the book’s arrows.** The camera sits at the front right, so the front view looks along the board from the front-left arrow, and the side view from the right. Flying to a view uses a narrow lens from far away, so it looks nearly flat, the way a view is drawn.
- **Dot paper accepts any orientation.** A cuboid drawn lying, standing, or end on counts, with or without its unit cubes drawn, anywhere on the paper. Lines snap only along the three cube directions.
- **Building from views can have more than one answer.** The third puzzle’s views come from 6 cubes, but a 2 × 2 × 2 cube makes them too; Elix says so when she finds the other one.
- **The sums come before the rule.** Layer by layer writes “5 × 4 = 20 in a layer” and “20 × 2 = 40” as she slides; the rule “length × breadth × height” sits under them, not in front.
- **1 m³ is shown, not told.** A 1-meter frame beside a 1.4-meter child, filled with 1-cm cubes: a row of 100, a layer of 10,000, then layer on layer to 1,000,000.

