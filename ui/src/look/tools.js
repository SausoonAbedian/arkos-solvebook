/* ===== the signs of the tools =====
   Each is made of parts in a square of 48 points, drawn by toolP in drawings.js. What a tool adds is strong, what is there before is light.
   f: a light area, l: a strong line, L: a thicker one, d: a strong dashed one, t: a light line, g: a light dashed one, o: a solid area, x: letters (words, middle, foot, size). */
const dot = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}z`,
  /** A plane shape: its area and its outline. */
  flat = (d, line = "l") => [
    ["f", d],
    [line, d],
  ],
  AXES = ["t", "M6 4V42H45"],
  BARS = "M10 25H18V42H10zM22 10H30V42H22zM34 18H42V42H34z",
  SQUARE = "M3 29H19V45H3z",
  EQUAL = [
    ["f", "M24 4L44 42H4z"],
    ["t", "M24 4L44 42H4z"],
    ["l", "M9.600 20.700L18.400 25.300M38.400 20.700L29.600 25.300M24 37V47"],
  ],
  UPRIGHT = [
    ["f", "M24 28H37V41H24z"],
    ["t", "M4 41H44M24 28H37V41"],
    ["L", "M24 41V5"],
  ],
  TURN = [
    ...flat("M24 14.500L33.500 24L24 33.500L14.500 24z", "t"),
    ["l", "M5 24A19 19 0 1 0 10.600 10.600"],
    ["o", "M4 18L5.800 2.800L19.200 14.200z"],
  ];

export const tools = {
  /* shapes */
  pt: [
    ["o", dot(14, 35, 6)],
    ["x", "A", 32, 27, 27],
  ],
  seg: [
    ["l", "M9 39L39 9"],
    ["o", dot(9, 39, 4.6) + dot(39, 9, 4.6)],
  ],
  circ: [...flat(dot(24, 24, 19)), ["t", "M24 24L37.400 10.600"], ["o", dot(24, 24, 3)]],
  rect: flat("M5 11H43V37H5z"),
  tri: flat("M24 6L44 40H4z"),
  poly: flat("M8 18L25 5L43 16L37 41L13 43z"),
  reg: flat("M24 4L41.300 14V34L24 44L6.700 34V14z"),
  para: flat("M14 11H45L34 37H3z"),
  trap: flat("M15 11H33L45 37H3z"),
  ell: flat("M4 24A20 12.500 0 1 1 44 24A20 12.500 0 1 1 4 24z"),
  arc: [
    ["g", "M6 31L24 41L42 31"],
    ["L", "M6 31A20.600 20.600 0 0 1 42 31"],
    ["o", dot(6, 31, 3.8) + dot(42, 31, 3.8)],
  ],
  sect: flat("M24 43L6 17A31.600 31.600 0 0 1 42 17z"),
  vec: [
    ["L", "M7 41L33 15"],
    ["o", "M43 5L37.500 23L25 10.500z"],
  ],
  ang: [
    ["f", "M6 40H25A19 19 0 0 0 18.500 25.700z"],
    ["l", "M44 40H6L34 8M25 40A19 19 0 0 0 18.500 25.700"],
  ],
  lab: [["x", "Aa", 24, 35, 32]],

  /* construct */
  mid: [
    ["t", "M6 38L42 10"],
    ["l", "M11.900 27.100L18.100 34.900M29.900 13.100L36.100 20.900"],
    ["o", dot(24, 24, 5.8)],
  ],
  perp: UPRIGHT,
  parl: [
    ["t", "M18 45L45 18"],
    ["L", "M4 30L30 4"],
  ],
  bis: [
    ["f", "M6 41H24A18 18 0 0 0 15 25.400z"],
    ["t", "M44 41H6L26 6M24 41A18 18 0 0 0 15 25.400"],
    ["L", "M6 41L43 19.600"],
  ],
  tang: [...flat(dot(19, 30, 14), "t"), ["L", "M11 2L45 36"], ["o", dot(28.9, 20.1, 4.6)]],
  inter: [
    ["t", "M5 9L43 39M5 39L43 9"],
    ["o", dot(24, 24, 6.4)],
  ],

  /* marks */
  ticks: EQUAL,
  right: [
    ["f", "M8 23H26V41H8z"],
    ["t", "M8 5V41H44"],
    ["L", "M8 23H26V41"],
  ],
  arrows: [
    ["t", "M4 14H44M4 35H44"],
    ["L", "M20 8.500L27 14L20 19.500M20 29.500L27 35L20 40.500"],
  ],
  shade: [
    ["t", "M6 6H42V42H6z"],
    ["l", "M6 21L21 6M6 36L36 6M14 42L42 14M29 42L42 29"],
  ],
  dash: [["d", "M5 38L43 10"]],
  thick: [["o", "M5 8H43V10H5zM5 18.500H43V23.500H5zM5 32H43V42H5z"]],

  /* transform */
  rot: TURN,
  refl: [["g", "M24 3V45"], ...flat("M18 11V38H4z", "t"), ...flat("M30 11V38H44z")],
  trans: [...flat(SQUARE, "t"), ...flat("M29 3H45V19H29z"), ["l", "M17 31L25 23"], ["o", "M31.500 16.500L29 28L20 19z"]],
  enl: [...flat("M4 32H16V44H4z", "t"), ["l", "M4 8H40V44H4z"], ["l", "M19 29L27 21"], ["o", "M34 14L31.500 25.500L22.500 16.500z"]],

  /* graphs and statistics */
  fx: [AXES, ["L", "M10 9C15 46 31 46 40 7"]],
  tab: [
    ["f", "M5 7H43V18H5z"],
    ["t", "M5 18H43M5 30H43M24 7V41"],
    ["l", "M5 7H43V41H5z"],
  ],
  pts: [AXES, ["o", dot(14, 32, 3.8) + dot(23, 21, 3.8) + dot(35, 12, 3.8)]],
  roots: [
    ["t", "M3 26H45"],
    ["l", "M8 6C14 50 34 50 40 6"],
    ["o", dot(12.6, 26, 4.4) + dot(35.4, 26, 4.4)],
  ],
  cross: [
    ["t", "M5 10L43 38"],
    ["l", "M5 40C18 40 24 10 43 8"],
    ["o", dot(22.8, 23.1, 4.8)],
  ],
  under: [["f", "M13 42V20C21 11 29 12 37 16V42z"], AXES, ["l", "M15 40L31 14M23 41L36 20M31 41L37 31"], ["L", "M8 28C16 8 30 10 44 20"]],
  nline: [
    ["l", "M3 24H45M9 16V32M20 16V32M42 16V32"],
    ["o", dot(31, 24, 5.4)],
  ],
  bars: [AXES, ...flat(BARS)],
  hist: [["t", "M14 28V42M24 15V42M34 22V42"], ...flat("M5 42V28H14V15H24V6H34V22H43V42z")],
  pie: [
    ["f", "M24 24V5A19 19 0 0 1 40.500 33.500z"],
    ["l", dot(24, 24, 19)],
    ["l", "M24 5V24L40.500 33.500M24 24L7.500 33.500"],
  ],
  box: [["l", "M3 24H12M36 24H45M3 16V32M45 16V32"], ...flat("M12 12H36V36H12z"), ["L", "M22 12V36"]],
  scat: [AXES, ["o", [[14, 34], [19, 25], [26, 29], [28, 18], [36, 21], [39, 9]].map(([x, y]) => dot(x, y, 3.2)).join("")]], // prettier-ignore

  /* pictures and aids */
  blocks: [
    ["t", "M12 4V28M20 4V28M4 12H28M4 20H28M35 14H43M35 24H43M35 34H43"],
    ...flat("M4 4H28V28H4zM35 4H43V44H35zM4 36H12V44H4zM18 36H26V44H18z"),
  ],
  jumps: [
    ["t", "M3 38H45"],
    ["l", "M6 33V43M18 33V43M30 33V43M42 33V43"],
    ["L", "M6 28C6 10 18 10 18 28M18 28C18 10 30 10 30 28M30 28C30 10 42 10 42 28"],
  ],
  dots: [["o", [9, 24, 39].flatMap((y) => [9, 24, 39].map((x) => dot(x, y, 4.8))).join("")]],
  place: [
    ["t", "M17 4V44M31 4V44"],
    ["l", "M3 14H45"],
    ["x", "3", 10, 36, 18],
    ["x", "2", 24, 36, 18],
    ["x", "5", 38, 36, 18],
  ],
  calculator: [
    ...flat("M8 3H40V45H8z"),
    ["l", "M15 10H33V18H15z"],
    ["o", [26, 32, 38].flatMap((y) => [16, 24, 32].map((x) => dot(x, y, 2.2))).join("")],
  ],
  mul: [
    ["t", "M17.500 5V43M30.500 5V43M5 17.500H43M5 30.500H43"],
    ["l", "M5 5H43V43H5z"],
    ["o", "M18.500 18.500H29.500V29.500H18.500z"],
  ],
  addh: [...flat("M5 5H43V43H5z"), ["L", "M24 14V34M14 24H34"]],
  fbar: [
    ["o", "M4 8H24V20H4zM4 28H17V40H4z"],
    ["l", "M4 8H44V20H4zM24 8V20M4 28H44V40H4zM17 28V40M30.500 28V40"],
  ],
  dices: [
    ["l", "M19 12V4H44V29H36"],
    ...flat("M4 19H29V44H4z"),
    ["o", dot(11, 26, 2.8) + dot(22, 37, 2.8) + dot(16.5, 31.5, 2.8) + dot(37, 11, 2.8) + dot(37, 22, 2.8)],
  ],

  /* the first three buttons for a figure */
  sel: flat("M11 4L40 23L26 27.500L19 41z"),
  "trash-2": [
    ["f", "M9 18H39L36 45H12z"],
    ["L", "M3 11H45M9 18L12 45H36L39 18"],
    ["l", "M17 10V3.500H31V10M19 24L19.800 38M29 24L28.200 38"],
  ],
  done: [["L", "M7 26L18.500 37.500L41 11"]],
  copy: [["t", "M13 34H4.500V4.500H32V13"], ...flat("M16 16H43.500V43.500H16z")],
  /* copy and delete on a step: only lines. Without the pencil they are the usual signs */
  sheets: [
    ["l", "M15 33H6V5H26L32 11V14"],
    ["L", "M17 15H35L43 23V44H17z"],
    ["l", "M35 15V23H43"],
  ],
  bin: [
    ["L", "M6 12H42M11 12L13.500 43H34.500L37 12"],
    ["l", "M18 12V6H30V12M20 19L20.800 36M28 19L27.200 36"],
  ],
  sq: [...flat("M5 5H43V43H5z"), ["t", "M17.700 5V43M30.300 5V43M5 17.700H43M5 30.300H43"]],
  "more-space": [
    ["t", "M6 4H42M6 44H42"],
    ["L", "M24 20V11M17 17L24 10L31 17M24 28V37M17 31L24 38L31 31"],
  ],
  "less-space": [
    ["t", "M6 24H42"],
    ["L", "M24 4V16M17 10L24 17L31 10M24 44V32M17 38L24 31L31 38"],
  ],

  /* the toolboxes */
  "g-shapes": [...flat("M19 20H44V44H19z"), ...flat(dot(17, 17, 13))],
  "g-construct": UPRIGHT,
  "g-marks": [
    ["l", "M4 40L44 12"],
    ["L", "M15.900 21.900L25.100 35.100M22.900 17L32.100 30.200"],
  ],
  "g-transform": TURN,
  "g-nums": [["x", "123", 24, 33, 26]],
  "g-struct": [...flat("M15 3H33V17H15zM15 31H33V45H15z", "t"), ["L", "M5 24H43"]],
  "g-rel": [["L", "M39 6L9 19L39 32M9 42H39"]],
  "g-abc": [["x", "ab", 24, 34, 33]],
  "g-trig": [
    ["t", "M3 24H45"],
    ["L", "M4 24C9 2 18 2 24 24S39 46 44 24"],
  ],
  "g-calc": [["L", "M34 11C34 2 25.500 2 24.500 12L22.500 36C21.500 46 14 46 14 37"]],
  "g-greek": [["L", "M7 16Q10 11 16 11H42M19 12C19 28 17 36 11 41M32 12V34Q32 42 41 39"]],
  "g-matrix": [
    ["L", "M14 5H6V43H14M34 5H42V43H34"],
    ["o", dot(17.5, 16, 3.6) + dot(30.5, 16, 3.6) + dot(17.5, 32, 3.6) + dot(30.5, 32, 3.6)],
  ],
  "g-graphs": [AXES, ["L", "M10 9C15 46 31 46 40 7"]],
  "g-stats": [AXES, ...flat(BARS)],

  /* what one can ask of the AI */
  "a-check": [...flat(dot(24, 24, 20), "t"), ["L", "M12 25L21 34L37 14"]],
  "a-me": [...flat(dot(19, 14, 8.5)), ["l", "M4 43C4 32 11 27 19 27C23 27 26 28 29 30"], ["L", "M27 38L33 44L44 30"]],
  "a-hint": [...flat("M16 34V30A14 14 0 1 1 32 30V34z"), ["L", "M17 40H31M20 45H28"]],
  "a-full": [
    ...flat("M4 10C11 7 18 8 24 12C30 8 37 7 44 10V40C37 37 30 38 24 42C18 38 11 37 4 40z"),
    ["L", "M24 12V42"],
    ["t", "M9 18C13 17 16 17.500 19 19M9 26C13 25 16 25.500 19 27M29 19C32 17.500 35 17 39 18M29 27C32 25.500 35 25 39 26"],
  ],

  "a-again": [
    ["L", "M40 26A16 16 0 1 1 31 10.500"],
    ["o", "M27 2L41 9L29 19z"],
  ],
  "a-key": [...flat(dot(14, 24, 10)), ["L", "M24 24H44M37 24V33M44 24V31"]],
  "a-other": [...flat("M15 5H42V32H15z", "t"), ...flat("M6 15H33V43H6z")],
  "a-next": [
    ["L", "M5 24H34"],
    ["o", "M45 24L29 13V35z"],
  ],
  "a-where": [...flat("M3 24C11 10 37 10 45 24C37 38 11 38 3 24z"), ["o", dot(24, 24, 6.5)]],

  /* the five kinds of a part */
  "s-geo": [...flat(dot(31, 17, 13.5), "t"), ...flat("M4 43H36L20 14z", "L")],
  "s-alg": [
    ["x", "x", 17, 39, 42],
    ["x", "2", 38, 20, 23],
  ],
  "s-ari": [
    ["L", "M4 13H20M12 5V21M28 13H44M6 29L18 41M18 29L6 41M28 35H44"],
    ["o", dot(36, 28, 2.8) + dot(36, 42, 2.8)],
  ],
  "s-chart": [["L", "M4 43H44"], ...flat("M8 26H17V43H8zM20 6H29V43H20zM32 16H41V43H32z")],
  "s-text": [["L", "M7 15V7H41V15M24 7V41M17 41H31"]],
};
