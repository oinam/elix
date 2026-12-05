# CLAUDE

This is my initial note. Feel Free to update, edit, create, and move around content and files.

Build an interactive website to visually explain topics to a 10-year old in 5th Grade school that has NCERT or similar syllabus. My daughter should be able to tinker with it and see how things works.

We can use https://threejs.org or something similar that works best for the web.

Let’s try with these topics for now;

- Organizations in Systems
    - Organisms
        - Paramecium
        - Amoeba
        - Bacteria
        - Yeast
    - Single Cell Organism
    - Multi Cell Organism

## Project notes

### Stack

- Plain HTML, CSS, and ES modules. No build step for the site. npm holds Wrangler (dev and deploy) and the Anthropic SDK, which Wrangler bundles into the Worker.
- Three.js `0.186.1` from jsDelivr through an import map in each page. `three/addons/` maps to `examples/jsm/` (OrbitControls, CSS2DRenderer). The map points at the minified build (`three.module.min.js`), and sends its `three.core.js` to `three.core.min.js`, which halves the download. Bump the version in every page’s import map and in `js/preload.js` together (`npm test` checks they match).
- Run locally with `mise run dev` (Wrangler, http://localhost:8787, or the next free port if another server has it; `scripts/dev.mjs` picks it. Installs Wrangler first if needed), or `npm run dev` without mise. It matches production: clean URLs, the 404 page, and `/api`. No-install fallback: `mise run serve` or `python3 -m http.server 8000 -d public`. `file://` won’t load modules.
- Tests: `npm test` (`scripts/check.mjs`: links, topic wiring, challenge ids, CSS colors, quotes and spelling, voice clips; no browser) and `npm run smoke` (`scripts/smoke.mjs`: every page in headless Chrome over the DevTools protocol, no dependencies; presses every button and slider, and fails on JS errors, failed requests, or a page wider than 390px). Run both after adding or changing a page.
- `mise.toml` pins Node 22 and holds the tasks (`mise tasks` lists them). Local secrets go in the gitignored `mise.local.toml` (template: `mise.local.toml.example`); production secrets go in Cloudflare with `npx wrangler secret put`.

### Deploy (Cloudflare)

- A Cloudflare Worker named `elix` serves `public/` as static assets, at `https://elix.oinam.com` (custom domain in `wrangler.jsonc`).
- Deploys from GitHub: Cloudflare Workers Builds runs `npx wrangler deploy` on every push to `main`. Manual deploy: `npm run deploy`.
- `public/` is the web root. Everything in it is public, and nothing outside it is served.
- Server-side code: `worker/index.js` (the `main` in `wrangler.jsonc`) runs only for `/api/*` (`run_worker_first`). Every other path is a static file from `public/`, or the 404 page. Its one secret is `ANTHROPIC_API_KEY`.

### README.md is human-edited

- `README.md` is written and edited by me (Brajeshwar). Keep it machine readable (plain Markdown, clear headings), but it’s mine.
- Never write to `README.md` without my explicit permission, asked for and given in chat for that specific change. This includes small fixes, run instructions, and status tables.
- Never stage or commit `README.md` as part of other work either; I edit it while you work. Stage commits by path, never `git add -A` or `git add .`.
- Reading it is fine. If something in it is out of date, tell me and suggest the change; don’t make it.

### Layout

Everything below lives in `public/`.

Each age owns its pages: everything for ELI10 lives under `10/` (`10/science/`, its `topics/` and `organisms/`), so a later ELI11 or ELI12 can reuse the same topic names. Shared code and assets (`css/`, `js/`, `fonts/`, `audio/`) stay at the root.

```
404.html                 "Lost in the pond" page (Cloudflare serves it for missing paths)
favicon.ico, favicon-*.png, apple-touch-icon.png, android-chrome-*.png
                         Icons copied from ~/dev/oinam.com; every page links them in <head>
oinam-logo.svg, oinam-logo-light.svg
                         The Oinam logo (dark mark, and the knockout version), from ~/dev/oinam.com
index.html               Home: what ELIx is (after ELI5), and a card for each age (ELI10 so far)
10/index.html            ELI10: the bookshelf (Science, Mathematics, and Social Science)
10/science/index.html    Science: its units (Units 4 to 7). Back goes to /10/
10/science/unit-4.html   Unit 4: Organization in Systems. Topic cards in the book's order,
                         "Play now" or "Coming next". Every topic page's Back goes here
10/science/unit-5.html   Unit 5: Transportation Systems in Living Things, the same way
10/science/unit-6.html   Unit 6: Making Waves, Light and Sound, the same way
10/science/unit-7.html   Unit 7: Earth’s Systems, the same way
10/social-science/       Social Science, the same shape: index.html (Units 3, 5, and 6),
                         unit-N.html, and topics/<name>.html. Its pages are 2D (HTML and
                         SVG, no Three.js). Plan, lesson ideas, tone for history, and the
                         facts the book gets wrong: docs/social-science.md. Topics:
                         Unit 3: rules, preamble, rights, amendments. Unit 5: citizenship,
                         neighborhood, elections. Unit 6: migration, word-cousins, clues,
                         vedic-village, janapadas, timeline (topic id historytimeline).
                         Each lesson's CSS is one block in style.css, its classes prefixed
                         with its topic id, placed before the Mascot section
10/mathematics/          Mathematics (Singapore style; her school's book), grouped by theme,
                         each theme page naming the book's chapter: index.html (themes),
                         measurement.html (Chapter 8: Volume of Cubes and Cuboids), and
                         topics/<name>.html. Plan, and what's decided: docs/mathematics.md.
                         Topics: cube-builder (cubebuilder; unit cubes that snap and fall,
                         colored by layer, the book's solids drawn on dots), dot-paper
                         (cubeviews; a live isometric drawing and top, front, and side
                         views, red arrows that fly the camera to each view, drawing on
                         dots, building from views), and layer-by-layer (cuboidvolume;
                         sliders stack 1-cm layers, fill a box, a 1-meter cube). Lesson 4
                         (volume of a liquid) is "Coming next" until it's scanned
_redirects               Old /science/, /topics/, and /organisms/ links go to their
                         new homes under /10/science/ (301)
css/style.css            All styles, shared by every page
js/theme.js              Light/dark toggle (plain script in <head>). Follows the OS
                         until a choice is saved; window.elixTheme.watch(fn) for 3D colors
js/preload.js            Fetches the 3D code early (plain script in <head>, after the import
                         map). A topic page asks for Three.js and the shared modules all at
                         once; a menu page fetches Three.js ahead, for the first topic
js/scene.js              createStage(): renderer, camera, lights, orbit controls,
                         labels, resize, and the animation loop (onFrame, pause).
                         Every scene gets a soft backdrop (it follows scene.background),
                         room-light reflections, and a bright edge on see-through
                         materials. A page opts in to shadows (stage.autoShadows(size)
                         for a scene of solid things on the ground; or
                         stage.castShadows(root) with receiveShadow or
                         stage.addGround(y)) and to drifting water specks
                         (stage.addMotes()). Two finishing touches are drawn over each
                         frame: soft contact shading in creases and where things touch
                         (stage.shade; solid things only, and a mesh opts out with
                         userData.noShade, for fine hairs and tangles), and a gentle glow
                         on the brightest spots (stage.glow). Both switch off by themselves
                         on a device that can't keep up. Until the first frame is drawn, the
                         stage shows a "Loading…" note (.stage:not(.ready) in css/style.css)
js/materials.js          wet(params): a material with a thin shiny coat, for living things
                         (cells, organs, organisms)
js/explorer.js           createExplorer(): tap-to-learn parts, labels, glow, info card,
                         self-ticking "Try this!" stars, Elix, Labels/Pause buttons;
                         re-exports bindSlider() and bindToggle() from js/controls.js
js/cellparts.js          Shared 3D cell parts: blob shapes, nucleus (pores, nucleolus,
                         threads that coil into chromosomes), mitochondria, vacuoles,
                         centrioles, chloroplasts, ER, Golgi body, ribosomes
js/earth.js              createEarthSurface(): the globe's map, with the real continents,
                         deserts, and ice, drawn on a canvas (material, setIce(latitude),
                         partAt(uv)); faceLongitude(lon) turns a place toward the camera.
                         Used by spheres, earth-layers, and global-warming
js/organs.js             Shared body shapes, each a smooth ball pushed into shape:
                         heartGeometry(), lungGeometry(side), stomachGeometry() (it follows
                         STOMACH_PATH, the way food goes through), liverGeometry(),
                         torsoGeometry(), headGeometry(), limbGeometry(), earGeometry(),
                         brainGeometry(), and shaped(push) to make more;
                         createFigure(material) is a whole standing person. Used by the
                         body pages, and by sound, ear, systems, and plant-transport
js/lesson.js             createLesson(): the 2D twin of createExplorer(), for pages drawn in
                         HTML (Social Science). Elix, stars, the info card, Ask Elix;
                         parts are elements with data-part="<key>". The stage has class
                         flat-stage (it grows to fit on a phone)
js/controls.js           bindSlider(), bindToggle() (no Three.js; explorer.js re-exports them)
js/drag.js               createDrag(): drag a piece onto a spot (pointer events), or tap a
                         piece then a spot; canDrop() is the rule, onRefuse() says why
js/mascot.js             Elix the cell: createMascot(dock).say(text, { mood }), celebrate()
js/voice.js              Elix’s voice: speak(text) plays a line’s clip (or the clips for its parts),
                         the 🔊 Voice toggle; voiceSentences() and voiceKey() are shared
                         with scripts/voice.mjs
js/ask.js                Ask Elix: the question box, shown only when /api/ask says it’s ready
audio/                   Voice clips, <key>.mp3, and manifest.json; made by `mise run voice`
js/progress.js           Stars per topic in localStorage; showStars() fills the menu pills
                         ("⭐ 3 of 5" per topic, or a total for data-topics="a b c")
10/science/organisms/<name>.html
                         One page per organism (paramecium, amoeba, bacteria, yeast):
                         topbar, 3D stage, control panel
10/science/topics/<name>.html
                         Concept pages: systems (a bicycle to take apart), single-cell
                         (one cell, every job; riddles), microscope (parts, eyepiece view
                         drawn in 2D, invention timeline with a how-small scale), cell
                         (membrane gatekeeper, nucleus), cytoplasm (organelles, smooth ER,
                         cytoskeleton), centrioles (cell splitting step by step),
                         plant-vs-animal, multi-cell (cell → tissue → organ → organ system
                         → organism), organ-systems (body systems; xylem and phloem in a
                         plant), special-cells (red blood, nerve, muscle, white blood
                         cells), and cancer (a gentle note: cells that stop following
                         the rules). Unit 5: plant-transport (a tree's xylem and phloem),
                         roots (slice one; tap, fibrous, prop roots), stems (woody vs soft;
                         tree rings and a mystery stump), leaves (stomata, photosynthesis,
                         a chloroplast), breathing (the path of air), alveoli (gas
                         exchange), heart, blood-vessels, digestion (a meal's trip, the gut
                         stretched out, a plate builder), and teamwork (the relay race,
                         "Which systems?"). Unit 6: waves (rope, slinky, pond), wave-parts,
                         sound (real tones; air, water, steel, space; thunder counter), ear,
                         echoes (bat, sonar, ultrasound), spectrum (radio to gamma), colors
                         (prism, colored light, mixing lamps), light-matter (transparent,
                         translucent, opaque; mirror; bent straw), and telescopes. Unit 7:
                         spheres (switch rock, water, air, and life off and on), interactions
                         (a terrarium; volcano, storm, fire, planting), earth-layers (cut open
                         and drill; moving plates), atmosphere (rocket through the layers;
                         ozone; 100 bits of air), water (100 cups; water cycle and a well),
                         farming (erosion), pollution (clean up a town; buried trash),
                         global-warming (the gas blanket; ice and sea), and recycling
js/cubes.js              Unit cubes for the Measurement pages: createCubeBoard() (tap to
                         add or take away; cubes snap and can't float), isoSvg() (the
                         book's dot-paper drawing), views() and viewSvg() (top, front,
                         side on squared paper), shapeKey() (same solid in any of 24 turns)
js/<name>.js             That page's models, animation, and controls
```

### Voice and Ask Elix

- Voice: `mise run voice` (`scripts/voice.mjs`) reads every sentence-like string in `public/js/`, and makes one ElevenLabs clip per line into `public/audio/`: a whole Elix line, or a whole tap-to-learn card (name, then text), so they flow. A line with a number or a name spliced in plays the stretches that have clips and skips the rest. It’s a dry run (counts lines and characters) until `ELEVENLABS_API_KEY` is set in `mise.local.toml`. The clips are committed; the site never calls ElevenLabs. Only topic pages speak (`createMascot(dock, { voice: true })` in `js/explorer.js`); the home, menu, and 404 pages stay quiet, and “Welcome back” is shown, not said. After changing any line, run `mise run voice` again: it only makes the new lines, and deletes clips nothing uses. The voice is Charlotte, from the ElevenLabs voice library (`ELEVENLABS_VOICE_ID` in `mise.toml`; changing it remakes every clip).
- Ask Elix: `worker/index.js` answers `POST /api/ask` with Claude Haiku 5.5 (`claude-haiku-5-5`), low effort, three short sentences at most, kept to the page’s topic (science or social science; calm and fair on history and politics). Limits: 5 questions a minute per visitor and 60 a minute for the site (`ratelimits` in `wrangler.jsonc`), and 200 characters a question. Without the key, the box doesn’t appear.

Menu pages (home, `/10/`, Science, the units, and 404) end with a contact footer (`.site-footer`): a mailto link to hi@oinam.com. The site is shared with her school and the neighbors’ kids. Topic pages are full-screen explorers and skip it.

The look follows https://coolphabets.com in spirit: Nunito (self-hosted in `fonts/`, Latin and Latin Extended only), cream dot-grid page, chunky ink outlines (`.chunky`), hard shadows with press-down buttons (`.press`), pastel pills and tiles, wavy underlines (`.wavy`), and a slight tilt on cards. Keep tilts at 2° or less, and put any motion behind `prefers-reduced-motion`.

Colors live in CSS variables in `css/style.css`, with a `[data-theme="light"]` block. Never hard-code a color in a rule; add a variable to both themes.

To add an organism: copy `10/science/organisms/paramecium.html` for the page shell, write `js/<name>.js` on top of `createStage()` and `createExplorer()`, list its challenges as `<li data-challenge="id">`, then turn its card on the unit page (`10/science/unit-4.html`) into a link with the “Play now” pill and a `<span class="pill stars" id="stars-<topic>" hidden>`, and add the topic id to the `data-topics` lists on `index.html`, `10/index.html`, and `10/science/index.html`.

Books: the scanned chapters live in `tmp/Books/` (gitignored, never published). Each unit page follows its chapter’s order; explainers are in our own words, never copied from the book.

### For the audience (a 10-year-old)

- Typography: curly quotes and apostrophes (“ ” ‘ ’) in all text she reads, docs included. Straight quotes stay only in code: JS string delimiters, HTML attributes, CSS selectors, and the SVG markup in `js/mascot.js`.
- Short sentences, everyday words. Name the real term once, in brackets: “Mouth (cytostome)”.
- Every page needs things to grab: sliders, toggles, buttons, and tap-to-learn parts with a short “what is this?” card.
- Include a “Try this!” list of experiments that ticks itself off (`data-challenge`) and earns stars, plus a “Fast facts” list.
- Elix reacts to what she does: first-time successes, mistakes, and discoveries. Keep the lines short, warm, and never scolding.
- Big type and touch-sized controls (at least 44px). Give every scene Pause and Reset view.
- Keep the science right, even when it’s simplified. Check facts against the NCERT Grade 5 to 8 books. Easy ones to get wrong: bacteria have no nucleus; yeast is a fungus and buds; the fridge stops bacteria growing but doesn’t kill them; boiling does.
- Where her school book disagrees, the site keeps the right fact. Unit 4’s timeline says electron microscopes came in the 1940s and that the 1982 tunneling microscope sees blood cells; it was 1981 and it sees atoms. Mature human red blood cells have no nucleus. Cancer is not catching, and that page stays calm and never blames anyone.
- More to keep right: magnification is eyepiece × objective; Leeuwenhoek used a single-lens microscope; the first electron microscope was 1931 (Ruska and Knoll; NCERT says 1940). Centrioles set up the spindle, but the spindle fibers do the pulling; most plant cells have no centrioles and build a new wall instead of pinching. Animal cells have small vacuoles, not none. Mitochondria are in both plant and animal cells. Unit 6’s book says amplitude is crest to trough; it’s the calm line to the crest (crest to trough is the wave height). Sound needs a medium; light doesn’t. Sound speeds: about 343 m/s in air, 1,480 in water, 5,900 in steel. High sounds move hair cells near the base of the cochlea; low sounds, near the tip. Unit 7’s book says oceans cover 97.5% of the surface; they cover about 71% and hold about 97% of the water. Its “over six billion people” is out of date (about 8 billion). The inner core is about 5,200 °C (the book says up to 5,700). The Earth-layers page draws the crust thicker than real, and says so. Warming since 1850 is “more than 1 °C”; the page’s rule of thumb is 2 °C per doubling of carbon dioxide.
