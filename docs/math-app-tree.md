# Arkos Solvebook: plan

Status: **the plan is approved (user, 2026-12-24).** The design is redrawn for it: `design/arkos-solvebook.html`, 104 screens. It goes in rounds until the user is happy. Home with its opening, My sheets and the Problem bank's page with its list and tree are settled (user, 2026-12-24), and the list of curriculums, Progress, Settings and the Sheet, in use and empty (user, 2026-12-25). All main pages are settled. **The design review is closed (user, 2026-12-25):** what is not settled is designed while coding. That is the curriculum designer (shown, no answer yet), one problem and its editor, problems from AI and from a file, Save as, the first start, and on the sheet every tool group, the instruments, the AI, checking by a person, arithmetic, pictures that help, other exercises and charts. **Development began on 2026-12-26 on the user's word:** "one shot every page from the beginning to the end. Then we will go one by one and refine it." The first version of every page is in the public repository `arkos-solvebook`; see "First version of the app".

"(Claude)" marks something Claude chose or proposed and the user has not confirmed. Everything else comes from the user's answers. Where the older entries under Decisions differ from the text above them, the text above wins.

## Core concept
A standalone app to learn and do math in, very simply, on a computer. It is not tied to a topic or level. Everything is made with a toolbox and buttons, with the real geometry tools in digital form. It serves two uses equally: learning math, and making material.

- **AI helps a learner; it is not there for cheating.** Help is always available, because people are trusted, but it is recorded.
- **Nothing is given away unasked.** The app never shows an angle or length on its own.
- For whom: the user first, on their own PC. Later other people can download it, and children will use it too. No phone layout. One user per installation: no names, no accounts. In Arkos, its own user system applies.
- It carries the Arkos name but is a standalone app. Reuse inside Arkos is discussed in the Arkos project, not here.
- English only, so the Armenian curriculum is in English too. Other languages, word problems included, are far off and not planned for now; the app's texts just sit in one place.
- **The app runs without an AI key** (user, 2026-12-26: "remove the AI key requirement, and if AI key is not provided in the settings, make AI features disable"; it replaces "AI is always there and not optional" of 2026-12-24). It opens on Home, and the first start with its screen is gone. What needs an AI is disabled, and its title says that a key has to be put in under Settings (user). By Claude: the last AI can be removed; what the app can check itself it still checks. Later, without internet or when the credit is used up, the app still opens and everything but AI works; it says so (Claude).
- Two styles, dark and light (user, 2026-12-26: "Keep the both also. I like this white one"), chosen in Settings. The app starts dark (Claude). **For now the dark one rests** (user, the same day: "Temporary disable the dark theme"): the design is only light, Settings offers no choice, and nothing of the dark one is deleted. PDFs are black on white.

## The sheet
- **Everything happens on the sheet.** Work never opens in a separate window or screen. The one exception is the Problem bank: problems are made there, and solved on a sheet (user, 2026-12-24). **A step is worked on in an editor of its own, full screen** (user, 2026-12-27: "What we see as a step is the design itself. When you click it, it goes to editor"; after the figure, the same day, for every kind). The sheet shows only what is finished. At the right of the editor stand the problem and the steps before, because one needs them to go on (Claude).
- **A sheet can have several problems, but it shows one at a time**, on a clean page: the problem, a thin line, the solution, with no height limit (user, 2026-12-25; not one continuous page, "because that will clutter the page"). Right beside the tools stands a card in the same design as the AI's, with the list of the problems on this sheet; a click opens one. Each says how far it is (user, the same day): solved, solved with hints, failed, working on it, not started (the words by Claude). Progress counts the last two together as not solved yet. "Next problem" opens the next one that is not solved. A small × takes a problem off the sheet (user, 2026-12-25: "not only add"), with what was done on it; Undo brings both back, the problem stays in the bank, and what Progress says about it stays too (Claude). The sheet takes 90% of the room between the list and the AI (user); in small windows a little more, and wide figures get smaller instead of being cut off (Claude).
- A new sheet starts empty. Steps can be added freely, with or without a problem.
- A step is geometry, algebra, arithmetic, chart or text. Steps cannot be reordered; one can be inserted between two others.
- A problem is made of the same steps. It is made in the Problem bank and comes onto a sheet from there, locked; steps without a problem can still be added freely. A problem on a sheet is locked; "Edit" opens it in the bank's editor, which makes a new version, and the sheet asks whether to use it (Claude, because of the versions). Tools can always be laid on it.
- The sheet is plain. A single step can have squares.
- **A step says one thing** (user, 2026-12-26: two steps in one step "will cause problem"). "tan x = 6/4" and "x = 56.3°" are two steps, and so are "∠AOB = 2 × 56.3°" and "∠AOB = 112.6°". Then "It is in step 5" and "back to this step" always mean exactly one statement. AI's full solution follows the same rule. By Claude, waiting for the user: a second equals sign starts the next step by itself; an inequality with two signs, such as 1 < x < 3, and a system of equations in one brace count as one statement; text steps stay free, because they explain. A written calculation stays one step with its small moves inside (user, see Arithmetic).
- The number of a step stands in the middle of its height, also beside a tall figure (user, 2026-12-26), as do the signs at its right.
- A new step starts empty: no copying down, no "do to both sides", no suggestions.
- When an earlier value changes, later steps do not change and there is no warning. Check finds it.
- **The history is in the steps** (user, 2026-12-25; the bar at the bottom with its line of dots is gone). Every step has a small sign at its right that goes back to it. There one chooses: "Continue from here", which takes out the later steps and can be undone, or "Add a step in between", which keeps them. Each problem has its own history, because only one is seen at a time (Claude). There are no undo and redo buttons (user, the same day: "we do it on each stage itself"); the keyboard shortcuts for them stay. The zoom stands at the bottom of the tools (user). History is saved.

## Keyboard
| Allowed | Not allowed |
| --- | --- |
| Text steps, names of sheets, problems and curriculums, search, the chat box of the Problem bank | Any character of an algebra formula or a written calculation, digits too: everything there is a button |
| Sizes and names in geometry; numbers in a value table (user, 2026-12-24) | |
| Action shortcuts: undo, redo, copy, paste, delete | |
| Arrow keys to move inside a formula | |

Formulas can be placed in the middle of a text step, with the formula buttons.

## Geometry
**Shapes:** point, line, circle, rectangle, triangle, polygon, regular polygon, parallelogram, trapezoid, ellipse, arc, sector, vector, angle, label.
**Constructions:** midpoint, perpendicular, parallel, bisector, tangent, intersection.
**Marks:** equal-side ticks, right-angle marks, parallel arrows, shaded areas, dashed lines, colors, thickness.
**Transform:** rotate, reflect, translate, enlarge by exact values.

- Placing a shape: click the tool, click the sheet, then drag handles or type the size.
- Shapes are independent unless grouped. A resized group keeps its proportions, and its text keeps its size.
- Snapping is on; Alt turns it off for the moment. It is never hidden: the target glows and a small word names it ("center", "midpoint", "90°").
- Points get the next free letter by themselves; it can be renamed or hidden.
- There is no true size and no setting for it: "we are not designing real things" (user, 2026-12-25; it replaces the setting with a ruler or bank card). Centimeters are the units of a figure, not of the screen. A free label can say anything.

**Lines**
- Everything hangs on points (user, 2026-12-27): two points make a line, two lines that share a point make an angle, lines that close up make a shape. What shares a point moves together; "Separate" breaks it.
- Joining never shows the angle or its value.
- Where lines cross, both stay whole and straight (Claude, 2026-12-27; before, each was cut). The crossing is a point with 4 angles, and every section can still be selected on its own.
- Deleting a section removes it completely. Nothing else shrinks or moves, and an angle that needed it is gone.
- Selecting connected sections that close up offers "Make triangle", "Make rectangle" or "Make polygon".
- **Sizes that stay** (user, 2026-12-28: "do them", on Claude's suggestion). A length or an angle that is typed is locked: a small lock stands beside it, and a click opens or closes it. A perpendicular or a parallel that is constructed stays one. When something is moved, the rest gives way; what can't be done without breaking a lock is not done, and a red line says which lock is in the way. Only these four rules, no full system as in CAD. A figure from before has no locks. Words beside a line can still say any size, for figures that are not to scale.
- Lines that are not exact (89°) stay as drawn. "Straighten to rectangle" is offered and never done alone, because the problem may be meant that way.

## Instruments
Every measuring instrument has two uses:
1. **Drag it** from the dock onto the sheet and read it yourself. It can be moved and rotated.
2. **Click it**, then a line (ruler) or two joined lines (protractor), and the app shows the value. The value goes when you click away; a pin keeps it as a label.

A problem can turn off use 2, for example when that angle is the question. Reading by hand always works.

| Instrument | Details |
| --- | --- |
| Ruler | Rotates. Lines are drawn along its edge, by pulling or with two clicks |
| Protractor, 180° and 360° | Rotates. An exact angle is drawn by marking the rim and drawing through the mark, or with a turning arm and "Draw line" |
| Set squares, 45-45-90 and 30-60-90 | Rotate. Lines along every edge, for right angles and parallels |
| Compass | Point on a center, open it with the radius shown, then swing it for an arc or press "Full circle" |
| Dividers | Pick up a distance and carry it elsewhere |
| Pencil and eraser | The pencil draws straight lines, along an edge when one is near; the eraser removes one section |
| Curve ruler | Smooth curves through points |
| Tracing paper | Copy a figure, then turn, flip or lay it on another |

**Aids, kept out of sight.** Scientific calculator, multiplication table, addition help, fraction bars, algebra tiles, number line, dice. They sit behind one quiet button, so people think first. They never fill in a step.

## Algebra
- Fractions, roots, powers, indexes, brackets, absolute value, relations, trig, log, Greek letters; systems, piecewise functions, matrices and vectors; limits, derivatives, integrals, sums and products. Any part can hold another.
- Digits, x, y and + − × ÷ = are always visible. Structures, Relations, Letters, Trig, Calculus, Greek and Matrices open in panels. (Letters other than x and y had no place in the plan; the panel Letters was added by Claude.)
- Click any place to go there. After filling one, the cursor goes to the next empty place.

## Arithmetic
Written calculation as children learn it: addition, subtraction, multiplication, division. It is its own step type, not algebra. One calculation is **one step on the sheet**, with its small moves inside.

- **Numbers:** whole numbers of any length, decimals, division with remainder, fractions and mixed numbers. An addition can have more than two numbers.
- **Signs:** × and ÷, and always a decimal point.
- **Start:** the app lines up the numbers and draws the line, nothing more. The learner adds the rows, so empty boxes do not give the method away.
- **Filling in:** one digit per box, in any order, with digit buttons. The cursor moves on as on paper, from right to left in columns.
- **Carry and borrow:** the learner writes them, in small places above the column. To borrow, they click a digit to cross it out and write the new one. The app never does it for them.
- **Division** is written with the corner on the right:

```
 156 | 12
-12  |----
---  | 13
  36
 -36
 ---
   0
```

- **Division that does not come out even:** the learner stops with a remainder, or adds the point and goes on. A repeating decimal can be written as 3.(3). The problem can say which is wanted.
- **Fractions:** worked out in moves with boxes: common denominator, new fractions, result.
- **Check, hints, full solution:** the same rules as everywhere; nothing is said before Check. The full solution is played digit by digit, with a short line of words for each move, and pause, back and next.
- **Undo:** each digit is one change (Claude).
- **Look:** the same as the app, with larger digits, larger buttons and fewer tools.

**Picture helps**, hidden until opened, each shown or hidden by the user: blocks of 1, 10 and 100; jumps on the number line; groups and rows of dots; place value names above the columns. They join the aids under Instruments.

**Other kinds of exercise**
- Word problems, which the user calls very important: the child picks the operation and the numbers, does the calculation as an arithmetic step, then writes the answer with its unit ("8 apples").
- Missing number: 7 + ? = 12, or a missing digit inside a column calculation.
- Order of operations: 2 + 3 × 4, worked out line by line.
- No mental math drill. Steps are never forced: whoever can do it in the head writes the result directly (1 + 2 = 3, or a division in one step), and Check accepts it.

No reading aloud.

## Charts
- Function graphs: from an equation, from a value table, or by placing points by hand and joining them.
- Several functions, sliders, marked roots and crossings, shaded areas, number line.
- Statistics: value table, bar chart, histogram, pie, box plot, scatter.

## AI
No chat box beside the solution.

**Check** judges the answer first. A right answer counts as solved, by any correct method, and weak steps get a remark. Unfinished work can be checked: "right so far", or something is wrong, never what comes next.

**A wrong check** gives no reason by itself. It offers three buttons: Hint, Show where, Full solution.

**Check by a person** (user, 2026-12-24, in this version): instead of AI, someone at the same computer can say if a solution is right. The user's example: a child writes 3 + 5 = 15, and a parent sees that at a glance, so no AI is needed. Suggested by Claude: Check offers "Ask AI" and "Check it myself"; in the second, the person marks the solution right or wrong, or only the step that is wrong. Right counts as solved; wrong goes back to the learner like any wrong check. There is no password, since people are trusted. Progress does not show who checked (user, 2026-12-25).

**Hint** is available from the start and grows stronger: a nudge, then the rule to use, then the first move. Then only the full solution is left. Each hint is recorded.

**Full solution** ("Give up") is always available. The learner keeps their own steps beside AI's, or has AI's replace them. AI's steps are marked "by AI".

**A shorter way** is first only announced. The learner can try to find it, reveal it, then replace or keep their steps.

**Solved:** the circuit lines light up, the solution gets a check mark and is locked, and "Next problem" opens the next one from the list.

**Making problems** happens in the Problem bank, which holds the only chat box.

**Settings:** an AI is added with its key alone; nobody has to choose a company from a list of names (user, 2026-12-25), also not at the first start. The app sees the company in how the key begins; for a key it does not know it asks for the address and never tries it out at other companies, because that would give the key to them (Claude). One AI is enough. With several, they stand in an order; one works at a time, and when it fails the next takes over silently.

- Checks are made by AI, and the app also recalculates plain numbers itself. No note says that AI can be wrong: people know that (user, 2026-12-25).
- Work that is checked goes to the company that answers, also after a silent takeover.
- Cost: per use, about 3 to 10 cents per check, hint or picture (Claude's estimate, not measured). No monthly limit.
- Keys stay on the PC, protected by Windows, never in the page or Git.

## Problem bank
[keep, closed] By the user, 2026-12-24: "Instead of make problems, we will have a new section which is called problem bank. In it, we can design problems, AI can generate some, files can be open, etc., etc."

**For whom:** the user first; later it goes to the Arkos site and is for everyone.

| Branch | What it does | Mark |
| --- | --- | --- |
| A. A problem | The problem and, if it has one, its end value | keep |
| B. Ways in | An editor, a picture, a document, AI | keep |
| C. Finding | A list of names, search, one's own groups | keep |
| D. Onto a sheet | "From the bank" after a solution | keep |
| E. Links | Home, header, empty sheet, Progress | keep |
| F. Curriculums | An order to learn in, made by hand or by AI | keep, in this version (user) |
| H. Versions | Every change to a problem makes a new version | keep |
| G. Sharing | A bank for other people | later, with Arkos |

**A. A problem.** The steps of a solution are never saved with it: "Math is not static. You can find the answer in multiple ways." Only the end value can be saved. The steps are checked by AI. The end value is optional, because a construction or a proof has none, and it is not shown before the problem is solved (Claude).

**B. Ways in,** by the user:
1. By hand: a new sheet that works as the editor for one problem, with the sheet's own tools.
2. A picture, read by AI.
3. A document, PDF or LaTeX file, read by AI.
4. Made by AI from a description.

What AI reads or makes is first shown as cards beside its source: Accept, Edit, Make another, Remove. Only accepted problems are in the bank. Files as before: picture, PDF (choose pages), Word, TXT, MD, TEX.

**C. Finding.** By the user, 2026-12-24, after seeing the first design with pictures ("a very crowded page"): all problems first, only their names, and in small light words the curriculum they belong to. Problems and curriculums are separate but related: a problem can stand in a curriculum or in none. The bank is not built around one curriculum and names no level of one, so it has no grade. This replaces sorting by difficulty, grade and number.

**My groups** (user, 2026-12-26): people group their problems themselves, for example as "Team A". Such a group has nothing to do with a curriculum. "Group by" (nothing, difficulty, curriculum) is gone everywhere. What belongs to a curriculum is seen under Curriculums, where every number says how many problems stand under it.

**One group is seen at a time, not a tree** (user, the same day). A click on a group goes into it. Above the list stands the way to it, from the root on, and every name in it can be clicked. All of it is black and of one size, as rough as the heading of the page, with big shaded arrows (user). A group holds subgroups and problems, mixed, as deep as one likes. The lines go across the whole paper, past the red line, as in My sheets, also in the designer.

By Claude, waiting for the user's yes: the root is called "All problems" and shows the groups first and then the problems that are in none. A group has the open orange folder of "From a file" (user; a blue and a closed one were tried before; one with nothing in it is not shaded, Claude) and says how many problems are in it, those in its subgroups included. "New group" stands beside the search, inside a group "Add problems" and "New subgroup". The three dots of a group add problems, rename and delete; deleting never deletes a problem and can be undone. **The problems of a deleted group, and those of every group below it, go to the group it stood in** (user, 2026-12-26); at the root they are then in no group, unless another one has them too. **In a curriculum it is different** (user, the same day, instead of an earlier "Yes, the same"): what is deleted there, a group or the whole curriculum, takes its problems and those of every group below it out of the curriculum. They stay in the bank, a problem that also stands in another group of the curriculum stays there, and Undo brings everything back. A problem's own dots, seen when it is pointed at, move it to another group, into a new one, or take it out. A problem can be in several groups (through "Add problems" and in its editor), but not in a group and in a subgroup of that one at the same time. A search looks through everything below where one is, and finds groups by name too. From a problem and from its editor one comes back to the group one was in; a problem made from inside a group goes into it. Picking for a sheet or a curriculum works the same way, and what is ticked stays ticked from group to group. Where both could be meant, these are called "My groups", because the levels of a curriculum are called groups too. **The list has pages** (user, the same day): each holds as many lines, groups and problems together, as fit into the window, with the numbers of the pages below it, so that nothing scrolls, however many thousand problems there are. When the window changes its size, the pages do too, and one stays at the place one was. If everything fits, there are no numbers. The card for picking has pages too; in a very low window a page still has five lines, and then it scrolls (Claude). In every such list the newest problem comes first, and search also finds a curriculum, a number, and easy, medium or hard. There are no topics (user, 2026-12-25).

**The curriculum is set while a problem is made or changed** (user, 2026-12-26). By Claude: the menu goes in step by step, from the curriculum to the group in it; a problem can stand in several, and "My groups" stands right below it, apart from it. Asking AI has the same menu.

Groups of a curriculum without problems stay visible there: they are in it because they are needed, and problems may be added to them later (user, 2026-12-24).

**D. Onto a sheet.** "Add from the bank" under the list opens the bank in the sheet, with search and one's own groups, as the same plain list of names (Claude, after the user turned down pictures in the bank; it had small pictures before). One or more problems are ticked, they come into the list, and it closes; the sheet is never left. Settled by the user on 2026-12-24. Turned down: the panel at the right, and going to the bank's own page and back.

A practice sheet for the reMarkable needs nothing new: pick several problems onto a sheet and save it as "only problems" (Claude).

**E. Links.** Home has only the Problem bank, no Make problems and no Open a file (user). The bank also stands in the header beside Home, My sheets, Progress and Settings, and a new, empty sheet offers "From the bank" instead of "A problem" (Claude).

**F. Curriculums** [keep, in this version, closed]. Anyone can make one. A curriculum only puts things in order, the same as in the Arkos STEM notes. Settled by the user on 2026-12-24:
1. Every curriculum has its own shape and depth, designed by whoever makes it, because another one may not work like the Armenian one. So it is a tree with one kind of entry, a **group**: it holds groups, problems or both, as deep as wanted, also under one that already has problems (user, 2026-12-25: "what if I want to add a depth there?"; a split into lessons and sections, tried the same day by Claude, made that impossible and is gone). What a depth is called, grade in one and book in another, doesn't matter to the app, so levels have no names of their own (user, 2026-12-24; replaces levels named by the maker). Every level between a curriculum and its problems is called **group**, or subgroup of the one above it (user, 2026-12-25). There are only three words: curriculum, group, problem; not lesson, section, branch or topic. No lesson texts in this app.
2. It is made by hand, by AI from a description, or from a document.
3. Problems come to an entry from the bank, picked by hand or proposed by AI and accepted. One problem can stand in several places.
4. No statistics inside a curriculum; they stand in Progress, by curriculum and by its entries. Nothing is locked.
5. The Armenian curriculum comes with the app, since it is public knowledge: names and goals of 12 grades and 382 lessons, from the private Arkos notes. The user adds others later. The bank stays empty.
6. It stands inside the Problem bank, beside the problems.
7. All curriculums are listed as plain lines (user, 2026-12-24), with the folder of a group and how many problems are in each (Claude).
8. **Changed on 2026-12-27 (user: "Yes, join them"): the curriculum designer is gone, curriculums are changed right on their page, like the problems. What follows is how it was before.** **On their tab curriculums are only looked through, on the same page and in the same list as the problems** (user, 2026-12-26: "see the depth of the curriculums like we do on the problem, exact the same way"): from "All curriculums" into a curriculum and its groups. **"Edit" opens the same place in the curriculum designer** (user, the same day: "edit should go to the curriculum designer"), and "‹ Curriculums" leads back to it. "Edit" and "Delete" stand in the three dots beside the last name in the way (user) and in those of every line; a curriculum can also be moved up and down there (Claude). **The designer is a page of its own with the same list**, where everything can be changed (user: "Same as the bank"): "Add problems", "Problems from AI" and "New group" beside the search; the three dots of a line rename, move up, move down, move to another group, also in another curriculum, and delete. At the right stand the name of what one is in, what it is part of, how much is in it, and deleting it. A new group comes last, because in a curriculum the order counts. A group can be dragged between two others, into one, or onto a name in the way above, and a problem into a group. In the bank one's own groups are changed right in the list, also with the three dots beside the last name in the way (Claude). **There are no goals, and it is not said where a curriculum is from** (user, the same day: "Remove the both"); the goals of the Armenian lessons are still in `design/app/armenia.js`, unused. A problem can also stand right under the curriculum, in no group. From a problem one comes back to the place in the curriculum. Nothing here puts problems on a sheet, that is done in the sheet section. Every change is saved at once, a deletion asks nothing and can be undone until the next change; a new curriculum that nothing was done with is not kept. In a curriculum from AI every group has a tick; taking out a group takes out what is in it (Claude).

**H. Versions.** Settled by the user: every change to a problem in the bank makes a new version. Old versions stay and can be seen; a sheet stays linked to the version it uses, so solved work never changes. Proposed by Claude: a problem that is not solved yet offers the newer version; a deleted problem disappears from the bank, but the versions that sheets use stay.

**The bank starts empty** (user). Nothing from paid books such as Art of Problem Solving is put into it: filling it with other people's work is not right.

**The rest** (Claude, told to the user):
- After a full solution, a similar problem is looked for in the bank first; if there is none, AI makes one, and it goes into the bank only when accepted.
- When a new problem looks like one that is already there, the app says so and the person decides.
- A bank of thousands of problems has pages (user, 2026-12-26), and search works on all of it.
- A sheet file carries the problems it uses, in their versions, so it opens on another PC; there the app offers to keep them in the bank.
- The backup holds sheets, bank, curriculums and progress, never the AI keys.

## What kind of app
**A Windows app with its own installer, downloaded from GitHub** (user, 2026-12-24, after four rounds): "this is an installer on the GitHub. Install this version. This is the latest version." It stands on its own, other people should use it before it is on Arkos, and giving it to them costs nothing. It is a project of its own, also for the user's resume. Arkos later uses the same core inside the site. Everyone without Windows uses the Arkos site, which will have a mobile mode.

**Three parts** (Claude, not objected to):
1. The core, which is the project: all screens in React and TypeScript, and a .NET library for sheets, bank, versions, curriculums and AI. It knows nothing about Windows or Arkos. The server of Arkos is .NET too.
2. The app: a thin window that shows the screens with WebView2, which is part of Windows 11 and is added by the installer on Windows 10 where it is missing, with SQLite, files, double click, backup and the AI keys.
3. Arkos: uses the core like any other package and gives it its own accounts and PostgreSQL.

The screens reach the PC, the AI and the storage only through one fixed door, so the app and Arkos can each put their own part behind it. Inside the app Next.js can only be used without its server parts.

**The window** (Claude): a plain .NET window (WPF) instead of .NET MAUI. MAUI was only suggested for the other platforms, and those are out; the installer tool below describes WPF and says nothing about MAUI. Since the window is thin, MAUI can replace it later.

**Installer.** Settled by the user on 2026-12-24: our own installer on GitHub, and nothing more is done about releasing. The project's page has one button for the latest version. Windows shows its warning for an unknown installer, and that is accepted: "It is what it is." The source is there to read; whoever does not trust it can use the Arkos site later. No Microsoft Store and no signing service; do not bring them up again. GitHub builds every release from the public code, free for public repositories. The app updates itself, has a start menu entry, opens sheet files with a double click, and never removes the work without asking when it is removed (Claude).

**Saving** (Claude): everything still saves by itself in the app; a sheet file can be saved anywhere and opens with a double click; a backup is written to a folder the user picks.

**The name: Arkos Solvebook** (user, 2026-12-24): a notebook, but for math, because "notebook" alone is too broad. It has to be understood by everyone, not only by Armenians. The design has the new name; this file is still called `math-app-tree.md`. Trademarks and GitHub were not checked.

## Around the sheet
- **Home** opens first: the processor, three signs (New sheet, Problem bank, progress) and under them the sheets worked on last, as plain lines with their name and time. As many show as fit into the window, at least three. No pictures, folders, filter row or search there (user, 2026-12-24).
- **My sheets** is a page of its own, in the header and at the end of the list on Home (user, 2026-12-24). All sheets stand there as the same lines: first those being worked on, then the finished ones, newest first. It has search, rename, duplicate, save as, and delete with undo. "Back up all my work" stood there too; it is in Settings since 2026-12-26 (user). No folders: the list and search are enough for now (Claude; the user looked at the page and found it good).
- **Progress** (stays, user, 2026-12-24) shows one thing only, how much is solved in each curriculum (user, 2026-12-25: "what I only care is the bottom left chart. Everything can be removed"). **It is the bank's list** (user, 2026-12-26: "what exactly we did in problem bank"; before that a tree): one group at a time, with folders, pages and search. **The way to it begins at "Overall", and under it stands one stronger bar with how much is solved of what one is in** (user: "we also need to add the overall one, overall progress"): how many of how many problems, and the percent; at the root it is everything together (Claude). A problem has a small square in the color of its state and the word beside it; a full bar for every problem was tried and turned down as loud and cluttered (user, 2026-12-25). Every line has one unbroken bar, and **100% is every problem in the group**, started or not (user, 2026-12-25). Green only, no yellow and no red (user, 2026-12-26; before that gold for hints and red for failed): four steps of one green, each brighter than the one before: not solved yet, failed, with hints, without help (user, the same day; stripes for failed were shown first). Nothing moves when a bar is pointed at (user). **Success and failure** (user, 2026-12-25): solved without help or with hints is success; once the mistake was shown or the full solution was shown, the problem counts as failed. The percent counts only what is solved. Gone, by the user: problems solved per day, time spent, the numbers of help used, who checked, right at the first check, topics and "Practice this" (nobody practices the 200 problems of a section). By Claude, waiting for the user: a failed problem counts as solved once it is solved on a later try without those two; a started problem that is not finished counts as not solved yet; a problem that stands twice in a group counts once; the numbers show when a line is pointed at; groups without problems don't show; problems in no curriculum are one line at the end. The list can be sorted (user): the curriculum's order, most solved, least solved, most hints (Claude).
- **Settings:** the AI, the backup of all work (user, 2026-12-26, moved there from My sheets), and the style: dark or light, each with a small picture of it (user, 2026-12-26). Before that only the AI (user, 2026-12-25). A section for the rain and the circuits was tried on 2026-12-26 and deleted the same day (user). Taken out by the user on 2026-12-25: the true size, "Who answered last", the line that keys stay on this PC, the list of company names, and DeepSeek. The last AI can be removed too, since the app runs without one. Open: a backup can be saved, but there is no place yet to open one.

## Files
- Sheets, the bank, progress and settings save by themselves on the PC, and survive updates.
- Sheet files open with a double click; pictures and documents come in through the Problem bank.
- What can be saved as a file: PDF, clean LaTeX, Arkos sheet file (with history, can be opened again), and PNG or SVG of one figure or chart. The design still calls this Download, and the backup "Download all my work".
- PDF: with solutions, or only problems with writing space (a little more than the solution needs; AI estimates it when no solution is known). Page breaks fall between steps.
- The page size is chosen each time:

| Size | Portrait, mm | Basis |
| --- | --- | --- |
| A4 | 210 × 297 | standard |
| US Letter | 215.9 × 279.4 | standard |
| US Legal | 215.9 × 355.6 | standard |
| reMarkable 2 and Paper Pure, 10.3" | 157.8 × 210.4 | 1404 × 1872 px at 226 ppi |
| reMarkable Paper Pro, 11.8" | 179.7 × 239.6 | 1620 × 2160 px at 229 ppi |
| reMarkable Paper Pro Move, 7.3" | 91.8 × 163.2 | 954 × 1696 px at 264 ppi |

The reMarkable millimeters are calculated from pixels and ppi. Pixels and ppi come from buyer's guides, not from reMarkable's own pages; check them before building.

## Look
- **The final Arkos STEM front page has priority** (user, 2026-12-23): `C:\arkos\private\design\stem-hero-main.html`, write-up in `C:\arkos\private\docs\stem-hero-design.md`. The sheet design `design/arkos-math.html` comes second; where it differs or lacks something, it follows STEM.
- Home uses that front page: the processor with its entrance, circuits, rain and the line under it. The entrance is the one the user accepted on the STEM page on 2026-12-23, see Decisions. What the user turned down there is not brought back. When the app opens, the processor stands alone in the middle of the window; only when its entrance has ended does it move up and everything else appear (user, 2026-12-24).
- The buttons on home, four then and three since the Problem bank, are only light (user, 2026-12-24): no boxes, a glowing sign cut from plates like the A, a name and one line of words, thin lines between them. The "A problem" card on a new, empty sheet has the same sign as Make problems (user, the same day); with the Problem bank both need a new look. When pressed, the sign dips a little and its light swells (user, the same day).
- How STEM is carried to the other screens (Claude, not yet approved): the rain falls behind every page and never restarts; frames are the processor's socket, with bolts, slits and light bars; circuits grow out of the frames' edges and thin out, instead of growing in from the window; the AI's face is the A of the header, alone, not a small processor (user, 2026-12-24): it breathes while the AI works, shines when the work is right and goes dark when it is not; titles form out of the rain's letters.
- **No yellow and no red in the app's own signs** (user, 2026-12-26). A mistake on a sheet is shown by stripes, a dashed edge and a cross (Claude). The colors for drawing figures stay as they are (user), and a photo keeps its own. The light look follows the same rule for its signs: Progress has the four greens there too, the strongest for "without help", and a mistake is hatched in pencil. Its paper, tools and pictures keep their yellow and red (Claude).
- Two fonts, by how something is entered. Anything put in with a toolbar button (digits, letters, signs) is in Playpen Sans, a handwritten font under the SIL Open Font License. Anything typed on the keyboard is in Oxanium, as in Arkos. Headings use Tektur. The light Home is written by hand as a whole (2026-12-26, follows from the user's "everything"). Fraction bars, roots and tall brackets are drawn by the app; λ and Ω are redrawn, and signs the font lacks are added (Claude).
- Rich motion: living circuit lines, glowing results, AI drawing its solution stroke by stroke. Reduced motion is respected (Claude).
- The dock shows only the active step's tools, in groups that open beside it. In Algebra the digits, the basic signs, x and y are such a group too, "Numbers" (user, 2026-12-26; the name is Claude's); before that they always lay open. For arithmetic the digits stay open (Claude).

**The light look, a notebook.** Tried on 2026-12-25, taken out by mistake, and back since 2026-12-26 (user) as one of the two styles of the app. A click in Settings changes the whole app at once, and the app remembers it (Claude). In the design the address keeps the choice: `#home~light`. All pages are the same; `design/app/light.css` lies over the dark rules, and `sketch.js` draws the A. By the user, 2026-12-25: "a simple light design with less visual cluttering for doing things easier", "using multiple colors", "I want the whole application to have the feel of a notebook". What the user did not say is by Claude:
- The app is a notebook of white pages with four holes. The holes stay, the green metal rings through them are gone (user: "I hate them"). Its index tabs give each part of the app a color: Home green, My sheets blue, Problem bank orange, Progress violet, Settings gray.
- The pages are not wider than 1280 px and stand in the middle of the window (user: "the paper is too wide"; the number by Claude). The sheet keeps its 90% between the list and the AI, because the user chose that.
- Home shows the A, sketched with a pencil (user). It carries its measures like a technical drawing: the angle between its legs and at its feet, its height, its width, and where the bar stands (user: "let's add a measurement"). They are true to the drawing. Around it stand formulas and figures as if scribbled there (user: "I like" them; which ones, Claude may choose and change). Every formula is a true one. The A is drawn with a soft, dark pencil (2B), its measures and everything around it with a hard, light one (2H), so that the A stands out; the lone ∞ is gone, and the right side reaches as near to the edge of the page as the left side to the margin line (user, 2026-12-26). The formulas and figures are small, of nearly one size, and none stands near the A or its measures (user). The crest of Arkos around the A was tried and taken away again (user). The processor, its circuits and the line "Knowledge is light" are not in this look (user); the dark look keeps them. When the app opens, the A draws itself in about 2 seconds, stroke by stroke, without a pencil or a hand to be seen (user, 2026-12-26), at the top where it stays (user, 2026-12-26; the dark look keeps its entrance in the middle and the move up), the measures and formulas come beside it, and then the rest appears.
- **The whole light look is made by hand. The user accepted it on Home on 2026-12-26 ("I accept this design. This design is very cool. Now apply this to whole design"), and since then every page has it.** By Claude: one kit for all pages (outline, dense patch, light shade, ruled line, icons drawn over with the pencil), in the colors that were there; all words are in Playpen Sans, also what is typed, so on the light look the color alone says who wrote something. On a sheet it stays calm: no formulas lie on the green there, the step being worked on has only a blue line beside it and hardly any color, and figures, charts and instruments stay exact, with only the grain of the paper on their lines. What is printed, saved, photographed, or code, is not touched.
- **Everything on Home is drawn and written by hand** (user, 2026-12-26: "Everything there should be sketch like. Yeah, use the color, but it's like you do it with pencil"). Home came first. By Claude: one graphite pencil and a few colored ones, the same pencil that draws the A. The three signs keep their shapes. The page has a drawn outline, a shadow of pencil lines, drawn holes, margin line and ruled lines; the open tab is white paper with a stripe of its color, and the others are made like the name in the header, shaded densely in their own colors with the words erased out of them (user, 2026-12-26). The name, the words on the tabs and their signs are no font and no icons but single strokes of the pencil or the eraser, each letter written anew (user, 2026-12-26: "not like the pencil", "not like handwritten thing"); by Claude: the name is "Arkos Solvebook" in small letters there, not in capitals, and stays inside its black band (user). Pointed at, the three ways to begin are shaded like the sheets, each in its own color, both equally light, stroke by stroke with loose ends and no straight edge (user: "the pencil doesn't have a fine line"; so is everything else that is pointed at or chosen), without a line under the name and with the sign standing still (user), and a tab swaps its colors without moving: a little lighter than before, with sign and word in a very dark shade of the same color, so that they stay readable (user, 2026-12-26, after darker, taller and larger ones). The open tab is as high as the others (user); beside each sheet stands a pie, a little larger than the letters (user), shaded in blue as far as the sheet is solved, all green with an erased tick when it is finished, and empty when it is not begun (chosen by the user from four, 2026-12-26: the thin rings "are not visible"); words are in the handwritten font with the grain of the paper in them. What is pointed at gets a pencil line under it, or is shaded in blue.
- **On the green beside the page stand small, faint formulas and figures** (user, the same day: "very bare", "subtle formulations", "not make the background loud"; second round: half as big, a few more; third: "position them randomly"). Place, tilt, size and order are thrown anew each time the app opens, and stay while it is open (Claude). They are other ones than around the A, all true, never on each other, never cut by the page or the window, and none comes twice before all have come. A window too narrow for them has none (Claude).
- **In the header the A is the A of Home, small, a little shorter and wider than there, in black pencil and without its measures. The name is made as if a patch had been shaded black and the letters taken out with an eraser** (user, 2026-12-26). The letters keep their own font (Claude).
- There is no rain, no glow, no machined frame and none of the processor's green metal; the compass is of steel.
- Lists stand on ruled lines, right of a red margin line. A sheet is plain white, and the numbers of its steps stand in the margin. In written arithmetic every digit has its square.
- On a sheet the notebook is open: the list of problems is the left page, the problem and its solution the right one. The tools and the AI lie beside it, without frames. The problem's parts and the number of steps are not counted there. The keys of "Numbers" are black, its signs blue.
- The color of writing says who wrote it: the problem is printed in black, the learner's steps are in blue pen, the AI writes in the processor's green, a mistake is hatched in pencil. Yellow is the highlighter, for the place that is being filled and for what is selected. It is shaded with a yellow pencil, also under the letters that were searched for (user, 2026-12-26). My sheets no longer says that everything is saved by itself (user, the same day). In the tree of a curriculum only the names of the groups stand on a ruled line, a curriculum's on a dark one and a group's on a blue one, across the whole paper; the problems have none and stand closer together, and there are no upright lines (user, 2026-12-26, who found lines under everything too cluttered there). How far a name stands in says what it belongs to. In the bank, where only one group is seen at a time, every row has its line, as in My sheets (user, the same day). The buttons of the bank and of the curriculums are shaded like all others when pointed at, and their signs stand still (user). Of several choices beside each other (Problems or Curriculums, Sort by, the difficulty) the chosen one has no outline, only a stronger pencil shading than one that is pointed at (user). The three dots of a line are scribbled thick, with a strong scribble behind them when pointed at or open (user). "All my sheets" on Home is shaded only as far as the link reaches (user). The punch holes stand halfway between the edge of the paper and the red line and are a little larger (user, the same day). There is no scroll bar: a line drawn with the pencil shows how far one has scrolled, only while something scrolls or the mouse is near the right edge, and it can be dragged (user, the same day: the bar "breaks the immersion"). What the AI says is a yellow note.
- Every group of tools has its own color, at its button and on the panel it opens. In figures straight shapes are blue and round ones orange; the ruler is yellow, the protractor clear blue, the set squares clear green. Blocks of 1, 10 and 100 are green, blue and red.
- Nothing is said by color alone. Every color of a figure has a partner in the other look.

## GitHub and running
- Public repository `arkos-solvebook` (Claude, following the new name; `arkos-stem-math` before). License AGPL-3.0 (user, 2026-12-24): whoever sells or changes the app has to hand over the full source under the same license, also when it only runs on a website, and every buyer may pass it on for free. The name and the logo are not part of it, and other people's contributions are only taken if they agree to the use in Arkos (Claude). The user's wish: people may use the app but not sell it. MIT does not fit, because anyone could close the app and sell it.
- The README says that the AI needs a key, which whoever installs the app provides, and that all else works without one.
- **Everything is public** (user, 2026-12-29: "I don't want any private thing except if he's saving the keys or something, security thing"): this plan, the design and the notes are in `docs` of the app's repository. Only keys and other secrets never go into it. It replaces the private repository `arkos-solvebook-notes`. When a feature of `ROADMAP.md` is finished or dropped, the roadmap changes with it.
- Workflow as in Arkos: a branch per feature, a pull request into `dev`, merged once this PC's check has passed. A release into `main` only on the user's word. The four testing levels apply. Claude is named as a contributor where it generated the code, and not where it only typed, committed or wrote a message for the user's own work (user, 2026-12-29; it replaces "No AI names in commits or pull requests").
- A Windows app with an installer from GitHub Releases, see "What kind of app" (replaces the Docker container at `math.stem.arkos.local`).
- React, TypeScript and Tailwind in the versions Arkos uses, with an SQLite file on the PC. When Arkos uses the core, its own database takes the place of SQLite.

## Build order
The user wants everything in version one, delivered together. The inner order (Claude), each part resting on the one before and made in both styles at once. The user sees and approves each part before the next one begins:
1. Repository, app window, installer, storage, undo, sheet and steps
2. Geometry and instruments
3. Algebra and text
4. Arithmetic, with its picture helps
5. Charts and aids
6. The Problem bank without AI: editor, list, versions, picking on a sheet, curriculums by hand, the Armenian one, checking by a person
7. AI on the sheet: keys, check, hints, solution, takeover
8. AI in the bank: making problems, reading pictures and documents, making curriculums
9. Home, Progress by curriculum, saving files, backup

The bank moved before AI, because problems now reach a sheet only from it.

**Version one is done when** the example task works from start to finish: a rectangle with a circle in it, an angle read with the protractor, a circle drawn with the compass, a chart with x and y axes, an equation solved step by step, and Check saying if it is right. The same goes for one column calculation of each kind and one word problem. And: the installer from GitHub works on a PC that never had the app; a problem made by hand, one read from a picture and one made by AI are in the bank; one is picked on a sheet, solved, checked once by AI and once by a person, and shows in Progress under the Armenian curriculum; a changed problem leaves the solved sheet as it was.

**Cost:** nothing for the user to give the app away. AI is paid by everyone with their own key. The work is not estimated.

## First version of the app
Built on 2026-12-26, all pages in one go (user). It replaces the approval of each of the 9 parts before the next one. These notes are in `docs`.

Not in it yet: opening a file with a double click, the dark style, bold, italic and lists in texts, separating a joint, tracing paper that copies a figure, pulling the points of the curve ruler, measuring turned off for a problem, algebra tiles and place values as aids, a word problem's numbers taken over with a click, the parts of a problem found on a photo marked on the photo, dragging the order of the AIs, PDF for a new curriculum.

Decided by Claude while building, waiting for the user:
- Written arithmetic and plain calculations such as 3 + 5 = 15 are checked by the app itself: exact, at once and free. An AI is asked only for the rest
- "Open a backup" stands beside "Back up all my work" in Settings. It adds the work in the file and overwrites nothing. It opens sheet files too
- A problem that is being made is kept as a draft when one leaves the page
- No Tailwind: the styles of the design are used as they are
- The best Claude Opus is the first choice for a key from Anthropic; the model can be changed in Settings

## What was redrawn
On 2026-12-24, by Claude, waiting for the user's yes: the name; home with three signs; the empty sheet; the bank (full, empty, sorted, one problem with its versions, the editor, asking AI, a picture, a document and its pages, the cards to accept); curriculums (the list, one designer for all of them, from AI, giving problems to a lesson); picking on a sheet; a newer version on a sheet; checking by a person; Progress through a curriculum, with who checked; "Save as" and "Back up all my work" instead of Download. The four Make problems screens are gone.

Chosen by Claude in it:
- One plain line for a problem is used everywhere, and the same three glowing signs lead into the bank and the curriculums: make one yourself, ask AI, from a file
- How hard a problem is shows as three slits, easy, medium and hard, on the problem's own page
- An older version can be brought back; it becomes the newest one
- "Check with AI" and "Check it myself" stand under each other

## Still open
None of these blocks the design.
1. How long version one takes: not estimated.

## Decisions
- 2026-12-23: built for the user first, with parts reused in Arkos STEM, by the user
- 2026-12-23: tools look and act like real ones, with both manual and automatic reading, by the user
- 2026-12-23: no 3D in the first version, by the user
- 2026-12-23: a general tool, not tied to a math topic or level, by the user
- 2026-12-23: no drawing by hand; everything comes from a toolbox, by the user
- 2026-12-23: a free mode and a problem mode with the problem beside the solution, by the user
- 2026-12-23: a finished problem is locked and changes only in its edit mode, by the user
- 2026-12-23: the user does the steps; AI checks when asked, hints, and shows the solution on request, by the user
- 2026-12-23: AI is in the first version, and its company and model are chosen in the settings; no monthly limit, by the user
- 2026-12-23: shapes are independent unless grouped, by the user (instead of the suggested remembered connections)
- 2026-12-23: every change is a step that can be undone, AI's too, by the user
- 2026-12-23: files are LaTeX that only the app changes, with a separate LaTeX and PDF export; no database until Arkos uses it, by the user
- 2026-12-23: PDF of what is on the screen, or only problems with writing space, by the user
- 2026-12-23: runs only on the user's PC, no phone layout, by the user (replaces the responsive web app)
- 2026-12-23: same technology as arkos.am (Next.js, React, TypeScript), suggested by Claude, not objected to
- 2026-12-23: separate histories for problem and solution, saved in the file; PDF made without a LaTeX program, by Claude
- 2026-12-23: tools can be placed on a locked problem; groups keep proportions and text size; sizes are true at 100% and the tools zoom with the board, by the user
- 2026-12-23: the look follows the Arkos STEM hero, by the user (instead of the suggested light option)
- 2026-12-23: the user chooses between side by side and one board inside the app, by the user
- 2026-12-23: the board is a sheet divided into typed steps, and a chart is one of them, by the user ("maybe", shown in rough picture 2)
- 2026-12-23: the toolbox changes with the step's type, suggested by Claude, not yet confirmed
- 2026-12-23: no squared background on the sheet; a single step can get one, set by the user or AI, by the user
- 2026-12-23: the problem is made of steps too, of any type, by the user
- 2026-12-23: no rough pictures; designs are shown at finished quality, by the user
- 2026-12-23: AI's answers moved from notes on the sheet to an AI panel at the right, by Claude in the redesign, not yet confirmed
- 2026-12-23: the design `docs/design/arkos-math.html` is good; the header shows the green A alone, with no processor behind it, by the user
- 2026-12-23: one continuous sheet instead of the two layouts: problem, thin line, solution, short line, next problem; the page height is unlimited. No problem at the left with the solution at the right, by the user. This also settles that steps stand under each other.
- 2026-12-23: no bar under the sheet. The left dock shows only the tools of the active step's type: Geometry (not "Shapes") for a geometry step, Algebra for an algebra step, Chart for a chart step, Text plus Algebra for a text step. Ruler, protractor and compass stay. The goal is no clutter, by the user
- 2026-12-23: steps cannot be moved up or down, because the order of a solution is its logic, by the user
- 2026-12-23: a step can be inserted between two others (a plus appears between steps on hover, then the type is picked), for a step that was forgotten, by the user
- 2026-12-23: the design `docs/design/arkos-math.html` is accepted as the look of the app; tweaks come later, by the user
- 2026-12-23, interview, by the user. These replace earlier entries where they differ:
  - AI teaches and never does the work unasked; hint and full solution are always available, and help is recorded (replaces the reason being shown at once after a wrong check)
  - no chat box beside the solution; the only one is in Make problems
  - algebra is entered with buttons only; geometry sizes and names may be typed
  - every instrument is read by hand, or clicked to measure; a problem can turn off click-to-measure
  - joined lines, selectable sections, and shapes made from selected lines
  - straight lines may be drawn along instruments with a pencil (loosens "no drawing by hand")
  - work is kept in the container's storage, with files in through Open and out as downloads (replaces "files are LaTeX that only the app changes")
  - Docker, at math.stem.arkos.local (replaces the double-click start)
  - a standalone app; Arkos reuse is handled in the Arkos project (replaces reuse shaping the build)
  - public repository arkos-stem-math and private arkos-stem-math-notes
  - several AIs in order, with silent takeover
  - Oxanium for text, a handwritten font for math
  - everything in version one, delivered together
  - the design of the missing screens happens in another session; no development yet
  - second round: written arithmetic for children is a step type of its own, with the corner form of division
  - second round: everything happens on the sheet, with no separate windows; mental math is a list in a step. Claude applied this to Make problems too, and kept home, progress and settings as pages, since the user chose them earlier
  - second round: the app does not run without an AI key; others may use the app but not sell it
- 2026-12-23, third round, by the user:
  - the missing screens are designed and approved before development starts
  - one user per installation; Arkos brings its own user system
  - the build is shown and approved part by part
  - SQLite for this version, replaced by the Arkos database at the merge
  - Playpen Sans for what is put in with buttons, the Arkos font for what is typed
- 2026-12-23, design of the missing screens, by the user:
  - home uses the finished front page of Arkos STEM
  - the STEM design has priority over the sheet design, and the sheets may be changed to match it
  - designs are shown and reworked, round after round, until the user is happy
  - the processor's entrance is the one the user accepted on the STEM page the same day: the processor appears in place out of the air, the A lands with green sparks and a small shake, then come the circuits, the text and the rain. No scan line, no white flash, no expanding outline
- 2026-12-24, by the user: the four buttons on home were "very, very lean and bare"; they want a sophisticated design and asked for suggestions. Four were made: modules, windows, control deck, pedestals (`design/home-buttons.png`). The user then switched the model and asked for its own redesign: a fifth, the drafting mat (the four actions lie on a cutting mat as real things: sheet and pencil, problem cards from the small processor, folder with files, counter and week chart; `design/home-buttons-5-drafting-mat.png`). Turned down the same day, see the next entry.
- 2026-12-24, by the user: those five are "very complicated"; they want "something beautiful but simple, but following the design", and asked for suggestions and for the complicated ones to be removed. All five, and the bare first tiles, are out of the design; only their pictures are left. Four simple ones were shown (`design/home-buttons-simple.png`): lit glass, metal keys, one bar, only light, each button with only a sign cut from plates like the A, a name and one line of words. **Settled by the user: only light.** "No boxes, just glow sign, only light. Let's settle this." The other three and the switch are out of the design.
- 2026-12-24, by the user: Open a file no longer leads to Make problems. In the design it goes to choosing the pages of a PDF, and Cancel there leads back to where it began.
- 2026-12-24, by the user: a new section, the Problem bank, replaces Make problems. The design still shows Make problems. First round of answers:
  - for the user first, later for everyone on the Arkos site
  - problems come from an editor (a sheet for one problem), a picture, a document, PDF or LaTeX, or AI
  - no saved solution steps, at most the end value; AI checks the steps
  - a parent checking instead of AI is for later
  - sorting by difficulty, grade, number and more
  - a button after a solution picks from the bank and leads back to the sheet
  - no Open a file and no Make problems on home, only the Problem bank (replaces the entry above about Open a file)
  - the bank starts empty, and other people's paid work is not put into it
- 2026-12-24, second round on the Problem bank, by the user:
  - picking a problem opens the bank in the sheet itself
  - curriculums are in this version
  - a change to a problem makes a new version; old ones stay, and sheets stay linked to theirs
- 2026-12-24, the opening of the app, by the user:
  - nothing else is on the page until the whole animation of the processor has ended, the header included
  - it plays in the middle of the window, then the processor moves up to its place, then the rest appears
  - it is much faster than on the STEM page: the animation takes about 2 seconds instead of 6.3, and everything on Home is there after about 3 (the user asked for faster three times)
  - the same after the first AI key is accepted: the processor moves to the middle and wakes there (Claude)
- 2026-12-24, the sheets on home, by the user:
  - the filter row with folders and "Find a sheet", and the cards with pictures, are out; home shows only the documents worked on recently, like other applications
  - a tree by curriculum was thought of and dropped at once
  - all sheets need a place of their own; the first design, My sheets, is good
- 2026-12-24, the Problem bank's page, by the user: no pictures, only names with the curriculum in light words; grouping by difficulty, by curriculum and more; not centered on one curriculum and no level of one named
- 2026-12-24, second round on the bank's page, by the user: the look is loved; the curriculums show with all their levels, and parents open and close; then "it's good", and the empty lessons stay
- 2026-12-24, curriculums, by the user: no picture cards there either; one designer for all of them; branches in branches, and the names of the depths don't matter
- 2026-12-25, topics, by the user: removed from the whole app, Progress and the bank; curriculums do the grouping. They had been Claude's suggestion. "Practice this" is gone too. This replaces "topics" in the older entries
- 2026-12-25, Progress, by the user: only the chart by curriculum stays, green without help, gold with hints, red failed, dark not solved yet, and 100% is every problem; a shown mistake or full solution is a failure; everything else on the page is removed
- 2026-12-25, the footer of the sheet, by the user: removed as a whole; the zoom goes to the tools and the history into the steps
- 2026-12-25, names, by the user: one name for every level of a curriculum, group; "I don't want to have 50 names". In older entries, lesson, section, branch and entry mean group
- 2026-12-25, the sheet, by the user: several problems on a sheet, one shown at a time, chosen in a card at the left like the AI's, each with its status; this replaces the one continuous sheet. The sheet is wider, 90% of the empty space between the bars. One separate sheet for every problem, made by Claude the same day, was a misunderstanding and is gone
- 2026-12-26, a section in Settings for the rain and the circuits, by the user: on and off, rain at the mouse, speed and intensity of the rain, growth and density of the circuits, speed and intensity of their light; the light gets a tail that slowly fades; near panels share one net; everything on Home comes out of the processor. In the second round, the same day: a shorter and thinner light without a glowing head, calmer high levels, and fainter circuits on Home that dissolve softly
- 2026-12-26, colors, by the user: no yellow and no red, above all on Progress and in the list of problems; other colors, such as those for drawing, stay. This replaces gold for hints and red for failed (2026-12-25). Progress shows its four states as four shades of green, and the squares beside the problems on a sheet are gone, the word under each name stays
- 2026-12-26, the bank, by the user: "Group by" is removed as a whole; people make their own groups, which stand for no curriculum, and the curriculum is set where a problem is made. This replaces grouping by difficulty and by curriculum (2026-12-24)
- 2026-12-26, the bank, second round, by the user: no tree of groups; one group at a time with a clickable way above it, subgroups as deep as one likes, and lines across the whole paper
- 2026-12-26, curriculums, by the user: gone through in depth on their tab, exactly like the problems; "Edit" opens the designer, a page of its own with the same list. Designing right on the tab was tried by Claude and turned down. Goals and where a curriculum is from are removed
- 2026-12-27, by the user: Problems and Curriculums are a second row of tabs inside the Problem bank; the curriculum designer is joined into Curriculums. It had been turned down the day before; Claude recommended it without saying so, and told the user afterwards
- 2026-12-27, curriculums, by the user: "Problems from AI" is removed; "Add problems" with its window stays. To do with the next change in C#: take the unused task "suggest" out of Tasks.cs and its test
- 2026-12-27, a curriculum from AI, by the user: it is a conversation now. One sees that it loads, what it thinks, its answer in words, and changes the result by writing to it. By Claude: the conversation and the curriculum are one page (user, the same day; before that the conversation stood at the right): the curriculum stands under the answer that brought it; all thoughts can be opened and closed at any time (user); an example in the box is faint, and the box gets no blue frame while one writes (user); new lines are marked, every answer brings the whole curriculum again, the version before stays above it, to be read and unselected (user, the same day), and any version can be selected again, which replaces Undo; when no line changed, the page says so, thoughts are never shown for a check or a hint, because they give the answer away. The task "suggest" is out of the C# part. Next: the same for problems from AI. The user will attach a better model later; the answers of the local one are not tuned further
- 2026-12-27, the voice of the AI, by the user: it writes as a machine, never as a person, so that nobody takes it for a human. The first line is "Arkos AI is online. Please write your command, or add a document." Its reports have no "I", no feelings, no small talk ("Curriculum created: 4 weeks, 8 lessons."); this stands in the instructions of every task. The A beside an answer is the one of the header, 10% smaller
- 2026-12-27, a curriculum from AI, by the user: "Keep this curriculum" stands in the middle under the selected version, without a border, with the green check; the box grows with what one writes, Ctrl+Enter and Shift+Enter make a new line; "Curriculum from a document" is removed, since the AI page takes documents
- 2026-12-27, problems from AI, by the user ("do whatever we did for curriculum for problem AI"): the same conversation. By Claude: the button is called "Problems from AI" like the one for curriculums; the choices of how many and how hard, the examples and "Make another" are gone, one writes it instead; what is kept goes into the group one came from, so a curriculum is no longer chosen there ("Add problems" in the curriculum does that); a problem that stays as it is is only named by its number by the AI, so its figure is never drawn anew. "From a file" is unchanged
- 2026-12-27, by the user: every AI in Settings can be turned off and on. One that is off is never asked, also not when another one fails. By Claude, the same day: DeepSeek takes no fixed answer shape, so it is told the shape in words; before that it refused every question and the next AI answered without a word about it
- 2026-12-27, by the user: the AI for curriculums reads pictures too. By Claude: so does the one for problems, since both are one page; several documents and pictures at once, 10 pictures at most; each stands in the box with its X right behind the name, and they stay for the next commands until they are removed
- 2026-12-27, by the user: the button to keep is a question, "Do you want to keep this curriculum?", and the green check behind it shows only when one points at it (the same for problems)
- 2026-12-27, the problem designer, by the user: it asks the name first, and the name can be changed later where it stands; the panel "About this problem" is gone with curriculum, my groups, difficulty and end value; "New problem, Not in the bank yet" is out of the header; the margin line goes up to the edge of the paper; every toolbox is there at the left, as on a sheet; the user will design that part further. By Claude: a tool begins a part of its own when it does not fit the open one, and a part left empty goes; the problem goes into the group one came from; a changed problem loses its old end value
- 2026-12-27, difficulty, by the user: "We don't care about difficulty". It will come from a ranking that the user explains later. By Claude: it is shown nowhere any more; the number is still kept with each problem, and AI still sets it
- 2026-12-27, the tools of the problem designer, by the user: not a toolbox, but the reverse page, a smaller one, at the left, with its holes and its margin line at the right. It is always there, also while the name is asked, and then all tools are disabled. By Claude: in a window under 1764 wide the big page gives up some of its left side for it; the sheet still has its tools beside the paper. The user likes it ("now we are talking"); where the left page is, "Arkos Solvebook" stands at its left edge (user)
- 2026-12-27, the problem designer, by the user: the paper is not wider than on the other pages, and the question for the name is small and close to Cancel
- 2026-12-27, the tools, by the user: all signs drawn anew, larger and clear (Next part, Geometry, Algebra); an open panel hovers and never moves what is written. By Claude: what a tool adds is strong, what was there before is light; the panel lies over the margins of the two pages, so nothing written is covered; the signs of charts, pictures and aids got the same look
- 2026-12-27, Transform, by the user: nothing is chosen when it opens, the chosen one has no hover mark (its name is colored, Claude), the angle box stays inside the panel, no text about a point, and the button is black text with the hover of the app. What Rotate should do is still to be thought about, and so is "Calculation" under Arithmetic (user)
- 2026-12-27, the bank, by the user: a click on a problem opens it for editing, not a page about it ("I don't want to solve it, I want to edit it"). By Claude: Save and Back lead to the list one came from; three dots beside Save hold Put it on a sheet, Older versions (when there are any) and Delete problem; the old page about a problem is now only for its older versions and from Progress
- 2026-12-27, by the user: an empty text shows no hint any more. An empty formula still says "Use the buttons at the left", because the keyboard does not write there (Claude)
- 2026-12-27, My sheets, by the user: "New sheet" stands beside the search, always; before, it was there only while there was no sheet at all
- 2026-12-27, every tool of the problem designer was tried with a problem of its own (111 of them), and 14 faults were repaired (user: "Fix all of them"): pale digits in calculations; a mark for equal or parallel sides belongs to one side, not to the whole shape; a graph on a sheet can be given its function; an open figure lay over the text above it; ellipses were cut off; a histogram takes classes and how many; pictures, squares and instruments stay seen when a part is closed; the limits of a sum were too small; a shape dragged straight sideways was only a line; the calculator counts in degrees, and with π in radians; aids go into a second row; black dice
- 2026-12-27, all AI features were tried with DeepSeek (deepseek-flash): problems in a conversation, in Armenian too, from photos, handwriting, Word, PDF, LaTeX and Markdown, a curriculum, one from a picture, hint, check, full solution, Stop. A document that gives orders is not obeyed. Repaired: the space between a number and its unit was lost; the AI can now draw angles with their arc and vectors, and names the corners; brackets and roots inside a sentence stood too high; a verdict ("Right!", "Right so far", "Not right yet") goes away as soon as the work changes, because after "Right!" a changed solution could still be finished as solved
- 2026-12-27, sheets and problem designer, round 1 of repairs (user: "fix all of the things you find without asking me only on sheets and problem designer"): after an undo in a fraction the formula buttons were dead; one undo now takes back one thing only, words one by one; Cancel in the designer can be undone; text can be pasted; a PDF drew instruments gigantic and figures larger than they are, now a centimeter is a centimeter and only what is wider than the page gets smaller; saved pictures show the instruments; a mirrored arc turned into the rest of its circle; shapes and instruments can't be lost outside of the figure; bar charts with long names and negative numbers, pie charts with many parts, blocks for large numbers; LaTeX keeps corner letters, marks and angles; aids on an empty sheet
- 2026-12-27, sheets and problem designer, rounds 2 to 7: the last round found nothing, so the loop ended. Long formulas and words stay on the paper; the Shapes panel fits in low windows; in texts Delete, Home, End, Up, Down and a click beside a line work; a PDF never runs over the bottom of a page, and steps left empty are not printed; the Save as dialog stays in the window with many figures and begins with the figure of the open problem; LaTeX for Armenian and Russian (needs XeLaTeX); the calculator goes on from a result and can take out one sign; work is saved at the latest after 3 seconds, also without a pause; compass and dividers begin in the middle of the figure; while a person judges the steps, no step is open for the tools. Checked with 111 problems on one sheet in several page sizes, and with about 40,000 random actions without an error
- 2026-12-27, opening a backup, by the user: it must not come in twice, and the app warns ("Is there any way to make to not two times restore the items and warn"). The same sheet or problem never comes a second time; when nothing is new, the line in Settings says "You have this backup already". By Claude: after opening, the app goes to the bank or to My sheets, says how many came in and how many were left out, and offers Undo; one's own groups of the same name become one; what was changed here stays, and the one from the file comes beside it
- 2026-12-27, the problem designer, by the user: there is no saving, it keeps everything by itself ("we don't save, it auto saves"), and one can come out of a part again. So Save and Cancel are gone, only Back is left. By Claude: a problem is in the bank as soon as something is written in it, and gone when it is empty again; what is changed in one visit is one new version, so sheets keep theirs; a click beside a part, Esc or a small check mark closes it, and a part left empty goes; a click beside the figure lets go what is chosen; the trash can, copy and squares are drawn like the other tools (the user called the old trash can garbage)
- 2026-12-27, the toolbox of the problem designer, by the user: a little wider, every group (Shapes, Construct, Marks, Transform and all others) opens and closes in place like Geometry and Algebra, and one must see what is chosen ("I don't know what is chosen. That's problem"). By Claude: one group is open at a time and stays open while one works; what is in the hand is filled with solid blue and nothing else is, also the pointer, the measuring tools, a chart and an aid; a closed group says the name of its chosen tool; a second click puts a tool away; a chosen point has a yellow light behind it, and the line below the figure says what is chosen (Point, Rectangle, 2 shapes); the instruments and aids open in place too. On sheets the tools still open in small windows
- 2026-12-27, the editor of a figure, by the user: a path of what is chosen (figure, triangle, side, angle, point), two points become a line, a point is attached to another and one chooses which one goes, inner and outer angle, length and slope, and a grid that can be shown or hidden, with or without snapping, with numbers for x and y, only positive ones. By Claude, not yet confirmed: an attached line moves as it is; new points get letters by themselves, those of crossings are pale and only in the editor; on a sheet sizes are hidden until "Show sizes"; the outer angle is the rest of the full turn; more and less space for a figure are gone. LaTeX and the AI text do not know the new parts yet (user: "I want the editor finished first")
- 2026-12-27, by the user: every main paper has the red line, also in an editor; the squares of a figure can be made smaller and larger, and they begin smaller than before. By Claude: they begin half as large; the drawing gets smaller with them, so no length and no coordinate changes, and letters stay as large as they are
- Still open from the tests: a figure saved as a picture does not show the instruments that lie on it; the AI cannot make graphs, charts or written calculations, only texts, formulas and figures
- 2026-12-26, Progress, by the user: the same list as in the bank instead of a tree, and the overall progress under the way
- 2026-12-26, toolbar, by the user: the number pad of Algebra opens and closes like the other groups, as "Numbers"
- 2026-12-26, steps, by the user: no two steps in one step; the step numbers stand in the middle of their step
- 2026-12-26, the look, by the user: a light notebook, a dark notebook and the dark look without circuits and rain were tried out, and all three are removed again. The first dark look is the accepted one
- 2026-12-26, rain and circuits, by the user: the section in Settings is deleted again, and both are as they were before it, also around the processor on Home
- 2026-12-26, the light look, by the user: it is back, as a second look beside the dark one, with the changes of the day in it. The dark notebook and the dark look without circuits stay removed
- 2026-12-26, two styles, by the user: the app keeps both, dark and light, and one chooses in Settings, as in the first version of the light look. The tabs DARK and LIGHT at the edge of the design are gone
- 2026-12-26, the light Home, by the user: everything on it looks drawn with pencils, in color, and faint formulas stand on the green beside the page. Second round, the same day: the formulas half as big and a few more, the A in the header black like the big one, the name erased out of a black patch. Third round: the formulas lie at random, and the opening draws the A where it stays, without moving up. Fourth round: shaded pies instead of the rings beside the sheets. Fifth: the tabs that are not open look like the name, in their own colors. Sixth: the name, and the words and signs on the tabs, are written and drawn by hand. Seventh: what the mouse points at shows clearly, on the three ways to begin and on the tabs. Eighth: a darker A with lighter formulas around it, spread out at the right. Ninth: smaller formulas, and a clear space on both sides of the A. **Then accepted, and carried to all 104 screens the same day**
- 2026-12-26, the dark style, by the user: switched off for the time being. One line in `design/app/core.js` brings it back
- 2026-12-24, kind of app, by the user after four rounds:
  - a Windows app with an installer on GitHub, always with the latest version (replaces Docker)
  - other people use it before it is on Arkos; Arkos uses the same core later
  - nothing is paid so that people can use it: no Google Play, no Apple, and no Microsoft Store either
  - the Windows warning for an unknown installer is accepted; no signing
  - the license is AGPL-3.0
  - AI stays required (Claude had suggested to let the app work without it)
  - the name is Arkos Solvebook
  - a solution can be checked by a person instead of AI
  - curriculums: free shape for each, made by hand, AI or from documents, the Armenian one comes with the app, inside the Problem bank
  - Progress stays and shows statistics by curriculum and by lesson
  - checking by a person is in this version
- 2026-12-23, chosen by Claude in the design, waiting for the user's yes:
  - the entrance on home plays when the app opens, not each time the user comes back to it
  - "From a picture" is no button of its own any more; it is inside Make problems
  - the tool dock is wider (148 px), so that digits and group names fit; on small windows the sheet slides aside for an open panel
  - after a full solution the AI offers a similar problem
  - "Download all my work" does not contain the AI keys
  - the AI companies in the lists are only examples
  - the mental math drill is removed; doing a step in the head is simply allowed (replaces the mental math list)

## Later
- The bank on the Arkos site, for everyone (user). To settle there: problems read from a book stay private to the person, and only problems someone made themselves can be shared (Claude); every problem keeps its source from the start so that this is possible.
- 3D graphs and shapes
- More languages
- Phone and tablet layout
- Checking handwritten work that comes back from the reMarkable (Claude's suggestion)

## Dropped, and why
- The app as a web app in Docker: too hard to install for other people, and it cannot save on the PC like a program.
- Microsoft Store: the user prefers an installer on GitHub. It would have been free and without a warning.
- Android, iPad and Mac versions: Google and Apple cost money or need weeks of testing; the Arkos site covers these devices.
- Side by side and one board layouts: the user wants one section, read from top to bottom.
- Drawing by hand: the user wants a toolbox instead.
- Shapes that remember connections on their own: the user prefers groups.
- Access over home Wi-Fi: the user wants it on their PC only.
- Rust (with Tauri) instead of C#: considered on 2026-12-26, and the user kept C#. The screens would be the same; Rust gives a smaller download, but Arkos's backend is C# and could not use the core directly.
- 2026-12-28, the editor of a figure, by the user on Claude's suggestion ("do them"): typed lengths and angles are locked and stay, constructed perpendiculars and parallels stay; the AI is told a figure with its letters, which point lies on what, and under "Marked in it" only the sizes and marks that are shown (a lock alone is not a given size); Grid is folded away in the right panel, and Construct (Midpoint, Perpendicular, Parallel, Bisector, Tangent) stands at the left under Shapes, where the line is clicked first. Not yet: LaTeX knows none of this, a bisector does not stay one, and a parallel does not follow the point it was drawn through
- 2026-12-28, the sheet, by the user: "technically the problem editor and the sheet are the same most of the time. Can you bring the changes from the problem editor to the sheets?" So a sheet has the page of the tools at its left like the problem editor: every toolbox, opening in place, and a tool begins a step of its own. By Claude, on the user's "what do you suggest", not yet seen by them: the list of problems is the first group on that page, "Problems" under "Sheet"; closed it says the open problem, and it is open when a problem is opened. On a solved problem and on an empty sheet the tools are pale and Problems is not. A step left empty goes, as in the editor. Still different on purpose: a learner sees sizes only after "Show sizes", and beside an open step stand the steps before it
- 2026-12-28, Arkos AI on a sheet, by the user: a white page of its own; the small pencil A and the plain words of "New curriculum from AI"; no green buttons ("I hate the green buttons", "not following the design"); what one can ask of it has no border and no background, and signs drawn like those of the toolbox, because the thin ones were not seen (said twice); the header of the whole app also on a sheet. By Claude, not yet confirmed: the name of the sheet and "Save as" stand at the top of its paper; the signs are a check in a circle (green), a person with a check (blue), a lamp (amber) and an open book (violet)
- 2026-12-28, the editor of a figure tried as a learner on a sheet (user: "go and do your tests"), by Claude: a parallel or perpendicular that was drawn through a point goes on through it; a bisector goes on halving its angle, and tangents from a point go on touching their circle, so the point can't be pulled into the circle; the red line names a lock without its size to a learner; a size that a learner types stays seen. Left as they are: the red line is gone again when the pointer is let go, and Esc does nothing while the cursor is in a field of the panel
- 2026-12-29, the real Windows app tried on an empty folder of its own (user: "Yes, do that"), by Claude: a figure with its locks and constructions was still there after a hard close and a new start; on a very wide screen the paper of a sheet ran across the whole window, now it is as wide as on every other page. Not tried: the AI with a real key
- 2026-12-29, the signs of Arkos AI on a sheet (user: "Yes, go on"), by Claude: every button with words there has a drawn sign now (try again, the key, another problem, next, show where); a test fails when a thin one is used there again, and says to use one from look/tools.js
- 2026-12-29, two leftovers of the figure editor (user: "Yes, go on"), by Claude: the red line stays after the pointer is let go, until something is done or one turns to something else, and reads "Locked: … So this can't be done. Open that lock to change it."; Esc in a field of the panel leaves the field as it was and lets go of nothing, a second Esc lets go of what is chosen
- 2026-12-29, buttons and header, by the user: no green buttons anywhere ("Yes, please"), and the tabs of the header end at the right edge of the paper at the far right ("make the headers to attach the rightest side of the papers"); accepted and merged ("Okay, merge"). By Claude: the main button of a page is the outlined one of every other button, only bolder and a little taller, with a blue sign; the green frame of a solved solution stays, it is a mark and no button
- 2026-12-29, the example task with a real AI (user: "Try the real AI"), by Claude, in the real app with DeepSeek (deepseek-flash): right, wrong and unfinished work, a figure that is not to scale, a written calculation, a graph, three hints and the full solution were answered rightly in the second run. Repaired: a graph is told as one that is drawn, because it was once judged unfinished; an answer that can't be read (1 of 8 full solutions) is asked for once more, not where it is seen while it comes; in a full solution ≈ counts as an equals sign, so that a step says one thing. Not known: why that answer could not be read. Not tried again with the real AI: the last two repairs. Not tried: Claude, OpenAI and Gemini, a picture, making problems and curriculums
- 2026-12-29, the real AI once more (user allowed it), by Claude: 24 full solutions, all readable, 2 of 24 with a step that says two things (before 3 of 7). Why one answer was unreadable earlier is still not known; it is asked for once more
- 2026-12-29, damaged work, by Claude on the user's "go have a blast": one damaged sheet or problem no longer leaves the screen empty. It is not shown, a line says so at the start, and it stays in the file untouched; damaged curriculums and groups begin anew and the old text is kept beside them. A page that can't be drawn says so. Not in a backup: what is damaged
- 2026-12-29, a second reviewer looked at how damaged work is opened (the user's rule for risky changes) and found seven faults, all repaired by Claude: closing while the work still loads wrote empty curriculums over the real ones; a new sheet could take the number of one that is there; a backup dropped a solution whose problem is damaged; a wrong number inside a document deleted it; old drafts, a sheet without its date or name, and the line about damage taking away an Undo. A second look at the repairs found four more, also repaired: numbers too large to count on from, drafts damaged further inside, removing everything while a save is running, and a file with a torn curriculum. Left as it is: the line about damage comes at every start as long as the damaged work is in the file
- 2026-12-29, the user's rule for every report: what could go wrong is tried and repaired, and what is not checked is checked, before the work is called done. Done with it by Claude: every way the app can start still saves, a backup opened after damage, damaged groups, a drawn figure after a hard kill, a work file held by another program, and windows of 900 by 600 and 1280 by 720. Found and repaired: a long list of problems on a sheet pushed the tools out of sight; the list now takes at most a third of the height and scrolls by itself, with the open problem in sight
- 2026-12-29, the installer (user: "Okay, build it. Build it."), with Velopack; `pack.ps1` builds it, and a tag builds it on GitHub as a draft release. **The icon** (user): the A that Arkos uses for its applications, gold on near-black, from the brand folder of the Arkos project. Proposed by Claude and built on the user's yes: the first version is 0.1.0; a line on Home says that there is a newer version, and nothing changes before one clicks "Update and restart"; .NET comes with the app; removing the app always keeps the work, because the uninstaller can't ask. The app is in `%LOCALAPPDATA%\ArkosSolvebookApp` and the work in `%LOCALAPPDATA%\Arkos Solvebook`, on purpose two folders: the first is deleted when the app is removed. Repaired on the way: when a save was stuck and one chose not to close, the app closed by itself once the save got through; and what was typed while the last save ran could be lost (found by a second reviewer). An update that is fetched restarts the app only if one still waits on Home, because a conversation with the AI is saved nowhere until it is kept. Not yet: the first release, which goes through `main` and waits for the user
- 2026-12-29, the app tried as a student, page by page, then repaired in a loop (user: "Do this in the loop"), by Claude. Found and repaired: right rows of a multiplication and decimals ending in zeros were called wrong; a wrong row between the numbers and the result was called right, now the app says that it can't check it; "Go back to this step" was never seen; the lower part of a figure's paper took no clicks; the digit buttons were dead while the numbers are chosen; a finished figure kept all its empty paper and became unreadably small, now it is as large as what is drawn on it, except with squares, numbers or an instrument; long names pushed buttons out of the window; 12 could not be written above a crossed out 2; another kind of chart threw the equation away; a second PDF could show pages of the first; a very long text was cut without a word. New: `tests/main-path.mjs` makes, solves, closes and opens again in the real Windows app. The test was seen to fail on a copy of the app that can't save. Round two found one fault, in a repair: long words beside a slanted side were cut off; repaired. The random clicks after it found nothing, so the loop ended. The real AI, DeepSeek (deepseek-flash), judged 24 of 24 solutions rightly and named the wrong step each time; 6 of 6 hints did not give the result away. A second reviewer then tried to break the checking of calculations (the user's rule): a result below zero with its sign was called wrong, "8+5" passed as 85, and rows in the wrong place, twice or missing were not noticed; all repaired, and 173,000 made-up cases found nothing more. On GitHub's PC, which never had the app, the main path test then found one more: with the animations of Windows turned off, Home came in the wrong size and jumped into its place, and a click got lost; repaired, and 40 of 40 fresh machines passed, where about 1 in 10 failed before. Not tried: other AIs, the installer on a PC that never had the app, Windows 10
- 2026-12-29, the open pages are refined one at a time before the installer, `main` or a release (user: "Okay, I accept your suggestion"), written arithmetic first. By the user ("fix this too"): the picture that helps stands right beside the calculation, the line below is calm, and fractions with mixed numbers are there. By Claude, not yet confirmed: "With fractions" stands beside the numbers; a calculation with fractions is one line of parts that are worth the same, as in the design; "New fractions" and "Result" add a part, "Whole number" a box in front; the arrow among the digits goes to the next box; in a division the sign between new fractions can be changed; every part is checked, and a result that is not in its simplest form is right, with a word about it; the pictures for fractions are bars; "Unit" and "Other numbers" stand small at the edge; in a division the digits stand under the number, and brackets are only there in a division
- 2026-12-29, six rounds of use and repair, Claude choosing what (user: "I want to loop at least 5 times, and you choose which you fix. But do not make the setup or main rules"), by Claude, not yet seen by the user. Charts: labels that can be read, whole marks for whole numbers, the end of a histogram, roots where a curve touches the axis. Instruments: their buttons stand below them. Checking by a person: the steps keep their numbers, and "Not right" says which step. Save as: a saved PNG was 9% too narrow and a PDF was printed at 62% of its size; a figure in LaTeX was twice as large as on the sheet; "Only the problems" says why there are none. Problems from a file and one problem: the red margin line, the name of a found problem at the left, an edge around the pages of a PDF. Math: plain calculations are compared exactly, 2½ is a number and not 2 × ½, and only what need not come out even may be rounded. My sheets shows in light words beside the name what stands on a sheet, because sheets with one's own steps are all called "New sheet" (user: "Yes, show them", and after seeing it: "Yes, keep it"); the search finds these words too
- 2026-12-29, three more rounds, Claude choosing what (user: "go on with the next round of fixes"), by Claude, not yet seen by the user. Speed: My sheets draws only the lines one can see, so it stays quick with thousands of sheets. Figures: what is mirrored or moved beyond the paper makes the figure larger instead of disappearing, and Ctrl + Z works right after a turn, a move or an enlargement. AI: a conversation, and problems found in a file, are there again when one goes to another page and comes back, as long as the app is open; "Begin anew" clears the conversation, and "Remove all my data" clears both.
