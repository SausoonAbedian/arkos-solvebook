# What Arkos Solvebook should do

Read each line. If it is not what you want, say so: your correction decides what is correct.

"Tested" means an automatic test checks the logic. It does not mean the screen was clicked: only the main path has an automatic test with real clicks. A test covers the examples in it, not every case.

## Your work is safe

| You expect | Status |
|---|---|
| A problem you make and solve is there again after closing the app and opening it | Tested in the real Windows app, with real clicks and keys |
| Work is saved when you pause, and also if you never pause | Tested |
| A save that fails leaves the earlier work as it was | Tested |
| One visit to a problem makes one new version | Tested |
| A new problem you emptied again disappears everywhere | Tested |
| Work waiting to be saved in an older app version is brought in | Tested |
| Opening a file adds its work and overwrites nothing | Tested |
| Opening the same file twice adds it once, and it can be undone | Tested |
| A backup brings back everything that was removed | Tested |
| Removing all your data also removes what AI made and you have not kept | Tested |
| A file that is not yours from this app is refused and adds nothing | Tested |
| A damaged work database gives a clear message and is not overwritten | Tested; the message was checked in the running app |
| A failed save keeps your work and tries again | Tested |
| Closing after a failed save asks you before anything is lost | Tested; the question was checked in the running app |
| What you type while the app saves for the last time is saved too | Tested |
| Answering "No" when the app asks whether to close keeps it open, also once the save gets through | Checked in the installed app |
| A full disk loses nothing already saved | **Not tested on a really full disk** |
| One damaged sheet or problem inside a healthy database gives a clear message, is never deleted, and hides nothing else | Tested; the message was checked in the running app |
| A sheet with something in it that can't be drawn says so, and every other page still works | Checked in the running app |
| Closing the app while your work is still loading, or when it could not be opened, changes nothing | Tested, and checked in the running app |
| A new sheet or problem never takes the place of one that is there | Tested |
| While another program holds the work file, the app says that nothing can be saved, and saves as soon as it can | Tested, and checked in the running app |
| A backup keeps your own solution also when the problem it belongs to is damaged; the damaged problem itself is not in it | Tested |
| Removing everything also removes what is damaged, and says so first | Tested; the words were checked in the running app |

## Installing and updating

| You expect | Status |
|---|---|
| One file installs the app, without questions and without an administrator, and opens it | Checked with the real installer on one PC |
| It works on a PC that never had the app | The app itself: tested on GitHub's PC. The installer there: **not tested** |
| It works on Windows 10 | **Not tested** |
| Where WebView2 is missing, the installer fetches it | **Not tested** |
| A newer version is only said in a line on Home; nothing changes before you click | Checked in the installed app |
| Updating keeps everything, also what you did a moment before | Checked in the installed app |
| While your work can't be saved, an update asks before it closes; "No" changes nothing | Checked in the installed app |
| An update restarts the app only while you wait for it on Home; elsewhere it waits for your next click | Tested, and checked in the installed app |
| A damaged update is refused, and the app stays as it is | Checked in the installed app |
| Updates come from GitHub | **Not tested**: there is no release yet, a folder stood in for it |
| Removing the app removes its folder and icons, and keeps your work | Checked with the real installer, also while the app was open |

## Groups and progress

| You expect | Status |
|---|---|
| Deleting your own group keeps its problems; deleting from a curriculum does not | Tested |
| A group cannot go into itself, and moving it loses nothing | Tested |
| A problem is in a group or in the group around it, not both | Tested |
| Progress counts your best try | Tested |
| Dates read as "Today", "Yesterday" or the full date | Tested |

## Maths and checking

| You expect | Status |
|---|---|
| Formulas are built with buttons; the cursor moves to the next empty place | Tested |
| LaTeX goes in and out, and broken LaTeX does not crash | Tested |
| Formulas are worked out in the right order; dividing by zero gives no result | Tested |
| Plain calculations (3+5=8) are judged without an AI | Tested |
| Offering a check never reveals whether you are right | Tested |
| The calculator goes on from a result and counts in degrees | Tested |
| Written arithmetic gives the full solution and finds a wrong digit | Tested |
| Right work is never called wrong while you are still writing it, also with several digits or decimals | Tested |
| A row the app doesn't know is not called right: it says that it can't check it | Tested |
| Fractions and mixed numbers can be added, subtracted, multiplied and divided, part by part, and every part is checked exactly | Tested, and checked in the running app |
| A right result that can be written in a simpler way counts as right, and the app says so | Tested |
| The full solution of a calculation with fractions is right after every part | Tested |
| You can go back to a step, go on from there or add one in between | Checked in the running app |
| 0.5 is the same as 1/2, and 2½ the same as 2.5 | Tested |
| Plain calculations are compared exactly, however large. Only what need not come out even may be rounded: 1.2 + 1.24 is not 2.4 | Tested |

## Geometry and charts

| You expect | Status |
|---|---|
| Lines stay straight and points joined, however you change a figure | Tested |
| Typed lengths and angles stay, as do perpendiculars and parallels | Tested |
| You can draw wherever there is paper, in every window size | Tested, and checked in the running app |
| A finished figure is as large as what is drawn on it, and none of its words are cut off | Tested, and checked in the running app |
| What you mirror or move beyond the paper makes the figure larger and does not disappear | Tested |
| Crossing shapes make areas you can choose and shade | Tested |
| Angles, marks, letters and measures stay true when things move | Tested |
| Charts accept a comma or a minus sign as written, and skip what is no number | Tested |
| Roots of a curve are found, also where it only touches the axis, and jumps are not counted as roots | Tested |
| The labels of roots and crossings can all be read | Tested, and looked at |
| The buttons of an instrument never lie on it, however it is turned | Tested |
| Each chart type looks right on screen | Looked at once, all nine |
| Trying another kind of chart keeps the equation and the table | Tested |

## AI and keys

The tests use a pretend AI, not a real one. A real one was tried once, on 2026-12-29: DeepSeek (deepseek-flash). Other AIs were not.

| You expect | Status |
|---|---|
| The saved file holds no readable key; you see only its end | Tested with a stand-in lock |
| Windows really encrypts the key | **Not tested** |
| Each company gets only its own key | Tested |
| A rejected or unknown key is not kept | Tested |
| If one AI fails, the next takes over; one turned off is never asked | Tested |
| A conversation with AI, or problems found in a file, are there again when you come back to the page. Closing the app ends them | Checked in the running app |
| A half or broken answer is never used | Tested |
| An AI's hint does not give the solution away | Tried with a real AI: 6 of 6 hints did not |
| An AI's judgement of your work is correct | Tried with a real AI: 24 of 24, with 10 right, 10 wrong and 4 unfinished solutions. It can still be wrong |

## Files in and out

| You expect | Status |
|---|---|
| Text of a Word file is read; a broken one is refused | Tested |
| A saved LaTeX sheet keeps figures, letters and marks | Tested |
| That LaTeX file compiles | **Not tested** |
| A PDF fills its page, and a centimeter in a figure is a centimeter | Looked at in a real PDF, from a browser of the same kind as the one inside the app |
| A saved picture keeps its shape: a circle stays round | Measured in a saved picture |
| Choosing where to save, in the window of Windows | **Not tested** |

## Screens

| You expect | Status |
|---|---|
| Every button does what its name says | Tried by hand and script on every page; no automatic test |
| No page breaks in a narrow window or with very long text | Checked in the running app from 800 by 600 to 1920 by 1080 |
| Nothing shows an error while you use the app | About 8,000 random clicks, drags and keys gave none |
