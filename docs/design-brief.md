# Design brief: Arkos Solvebook, all screens

> **Old, kept for reference (2026-12-29).** The design review closed on 2026-12-25 and the app is being built since 2026-12-26. Where this brief and `math-app-tree.md` differ, the plan is right: for example, the app now runs without an AI key. How to build and check the design, below, still holds.

Read `math-app-tree.md` first; it holds every rule. Start from `design/arkos-math.html`, whose look is accepted. Show finished quality only: the user rejects rough pictures and wireframes. Design only, no development.

Done when the user has approved every item below at 1920 × 1080 and at 1280 × 720, with nothing cut off or crowded.

**State on 2026-12-23: everything below is designed and waits for the user's approval.** Open `design/arkos-solvebook.html` in a browser; the gray tab "SCREENS" at the right edge lists all 106 screens and is not part of the app. The Problem bank, curriculums, picking, checking by a person and the new name were added on 2026-12-24; where the lists below still say Make problems or download, the plan wins. The four buttons on home are settled: only light, no boxes (user, 2026-12-24). Pictures of the main screens are in `design/screens/`.

**Two styles since 2026-12-26 (user), the dark one switched off for now:** the design opens in the light one, a notebook. `LOOKS=["dark","light"]` in `design/app/core.js` brings the dark one back, and the choice in Settings with it. Until then `#home~dark` behind the address still opens it, which `walk.mjs` uses to keep it whole. `design/app/light.css` holds it, `pencil.js` is its pencil, `sketch.js` draws the A, and `handmade.js` with `handmade.css` draws everything else, on every page (accepted by the user on Home, 2026-12-26, then carried to all screens): it lays pencil outlines, shading, icons and paper over light.css as pictures named --pz-...; pictures are in `design/screens/light/`.

The thousands of problems in the bank are made up, in `design/app/sample.js`, to show it full; the app's own bank starts empty.

To change something, edit the parts in `design/app/`, then run `node docs/design/app/build.mjs`, which packs them into that one file, and `node docs/design/app/walk.mjs`, which walks through it in both looks and says what is wrong; `dark` or `light` behind it walks only that one. `node docs/design/social.mjs header` (or `x`, `linkedin`) draws the header for X and the two videos for posts with the light look's pencil, and refuses a header that X would cut. Playpen Sans lacks 24 of the signs, among them ∠ △ ∥ ⊥ ∈ ∪ ∩ and →; they are drawn in `core.js`, as are β, λ and Ω, whose shapes in the font are easily misread.

The Arkos STEM front page has priority over the sheet design (user, 2026-12-23), see "Look" in `math-app-tree.md`.

## 1. Finish the sheet screen
- The dock with groups that open beside it: Shapes, Constructions, Marks, Transform; for algebra, Numbers (digits, x, y and + − × ÷ =), Structures, Relations, Trig, Calculus, Greek, Matrices; for charts, graphs and statistics
- All instruments: ruler, 180° and 360° protractor, two set squares, compass, dividers, pencil, eraser, curve ruler, tracing paper; each lying on the sheet, turned, and in click-to-measure use
- The quiet button for the aids, and its panel: calculator, multiplication table, addition help, fraction bars, algebra tiles, number line, dice
- Lines: joined, crossing, one section selected with its actions, "Make triangle", "Straighten to rectangle"
- Snapping: glow plus word
- An exact size being typed, a pinned value, and a problem with click-to-measure turned off
- A formula being built, and a formula inside a text step

## 2. Arithmetic, for children too
Everything happens on the sheet; no separate windows or screens for any exercise.
Same look, with larger digits, larger buttons and fewer tools. Show each on the sheet:
- Column addition with a carry, subtraction with a crossed-out digit, 348 × 26 with its rows, 156 ÷ 12 with the corner on the right, 17 ÷ 5 with a remainder, a decimal, and 1/2 + 1/3 in moves
- The start (numbers and line only), half filled in, a wrong digit after Show where, and the full solution being played with pause, back and next
- Picture helps, each open and hidden: blocks of 1, 10 and 100, number line jumps, rows of dots, place value names
- A word problem: choosing the operation and numbers, the calculation, the answer with its unit
- A missing number, and order of operations line by line

## 3. AI panel states
Before a check; right so far; wrong with Hint, Show where and Full solution; the three hint strengths; full solution with Keep mine and Replace; shorter way announced, then revealed; solved; AI not reachable.

## 4. Make problems, on the sheet
The chat box, open file, page choice and review cards stand on the sheet, where the new problem will be.

## 5. Other screens
First start without an AI key (the app does not run without one), home with the last sheets, a page with all sheets and search, progress, download choices with page sizes, settings (the AI and its key).

## Change in the accepted design
- It shows 112.6° on the protractor while the problem asks for that very angle. Values never appear unasked.
- "Shorter way" shows its formula at once; it must be announced first.
- Typed text becomes Oxanium. Everything put in with a toolbar button becomes Playpen Sans (chosen by the user; samples in `design/math-fonts.html`). Redraw its λ and Ω. Digits must be easy for a child to read.
- "Saved" stays: sheets save by themselves.
- Motion is rich: light through the circuits when solved, AI writing its solution stroke by stroke.
