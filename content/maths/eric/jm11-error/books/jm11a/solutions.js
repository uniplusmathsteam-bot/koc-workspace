/**
 * Worked solutions for S2 JM11 (A) Error.
 * Every question follows the teacher's red-boxed answer in the ANS. The key's
 * "= (24 − 1)°C" and "= 23°C" are kept as one short line here.
 *
 * Answers that belong on a printed table are filled in row by row on the print:
 * q1, q3, q6, q11, q12, q13; q5 is filled in on the three printed answer lines.
 * Field reference: docs/02-book-format.md. House style: docs/03-authoring-style.md.
 */

import { m, t, h, L, lk, align, table } from "../../engine/authoring.js";

const U = (s) => `\\underline{\\underline{${s}}}`;
const u = (unit) => `\\text{ ${unit}}`;
const HALF = "\\dfrac{1}{2} \\times";

/** One revealable row of a printed table: `cells` fill row `r` of the grid `xs` × `ys`. */
const row = (xs, ys, r, cells) => table({ at: { xs, ys: [ys[r], ys[r + 1]] }, rows: [cells] });

/** "Maximum absolute error" then "= ½ × 10 g = 5 g". `key` links the interval to the question. */
const mae = (interval, unit, value, { key, end } = {}) => [
  t("Maximum absolute error"),
  m(`= ${HALF} ${key ? L(key, interval + u(unit)) : interval + u(unit)} = ${end ? U(value + u(unit)) : value + u(unit)}`),
];

/** "Lower limit of …" then "= (24 − 1)°C = 23°C". */
const lim = (which, what, expr, value, unit, end) => [
  t(`${which} limit of ${what}`),
  m(`= (${expr})${u(unit)} = ${end ? U(value + u(unit)) : value + u(unit)}`),
];

/* Printed tables: the answer columns and the rows. */
const X1 = [142.8, 215.9, 289.1, 362.3, 435.5];
const Y1 = [436.5, 456.8, 477.2, 497.5, 517.9];
const X3 = [270.0, 369.3];
const Y3 = [117.1, 143.1, 169.1, 195.1, 221.1, 247.1];
const X5 = [466, 546];
const Y5 = [402, 429, 456, 483];
const X6 = [58.8, 158.1, 271.5, 356.5, 455.7, 555.0];
const Y6 = [637.3, 663.3, 689.4, 715.3, 741.3, 767.4, 793.4];
const X11 = [258.8, 352.4, 445.9, 545.1];
const Y11 = [187.2, 207.0, 226.9, 246.7];
const X12 = [165.4, 307.1, 400.8, 499.9];
const Y12 = [292.5, 312.3, 332.1, 352.0, 371.8];
const X13 = [256.3, 349.8, 443.4, 542.5];
const Y13 = [439.2, 476.1, 512.9, 549.8];

const LIST = [
  /* ---------- Absolute error and the range of the actual value (pages 1–3) ---------- */
  {
    id: "q1",
    boxes: [{
      bare: true,
      steps: [
        ["$400$", "$410$", "$407$", "$407.0$"],
        ["$1\\,000$", "$1\\,000$", "$997$", "$997.5$"],
        ["$0.02$", "$0.019$", "$0.019\\,0$", "$0.019\\,05$"],
        ["$0.007$", "$0.007\\,2$", "$0.007\\,16$", "$0.007\\,160$"],
      ].map((cells, r) => row(X1, Y1, r, cells)),
    }],
  },
  {
    id: "q2",
    links: [
      { key: "s", color: "blue", note: "one small division of the ruler", q: ["scale interval of each ruler."] },
      { key: "a", color: "amber", note: "smaller interval → more accurate", q: ["more accurate result?"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          m(`\\text{Length of } AB \\text{ measured by ruler } X = ${U("2.25" + u("cm"))}`),
          m(`\\text{Length of } AB \\text{ measured by ruler } Y = ${U("2" + u("cm"))}`),
        ],
      },
      {
        steps: [
          h("(b)(i)"),
          m(`\\text{Scale interval of ruler } X = ${L("s", U("0.25" + u("cm")))}`),
          m(`\\text{Scale interval of ruler } Y = ${U("0.5" + u("cm"))}`),
        ],
      },
      {
        steps: [
          h("(b)(ii)"),
          t("$\\because$ The scale interval of ruler $X$ ($0.25$ cm) is [[a|smaller]]."),
          t("$\\therefore$ Ruler $X$ gives a more accurate result."),
        ],
      },
    ],
  },
  {
    id: "q3",
    ctlAt: [46, 118],
    boxes: [{
      bare: true,
      steps: ["$0.7$ s", "$0.31$ kg", "$0.244\\,^\\circ\\text{C}$", "$0.023$ cm", "$0.52$ L"].map((v, r) => row(X3, Y3, r, [v])),
    }],
  },
  {
    id: "q4",
    ctlAt: [490, 283],
    boxes: [
      { left: 67, steps: [m(`${HALF} 1${u("cm")} = ${U("0.5" + u("cm"))}`)] },
      { left: 230, steps: [m(`${HALF} 0.2${u("kg")} = ${U("0.1" + u("kg"))}`)] },
      { left: 374, steps: [m(`${HALF} 0.5${u("s")} = ${U("0.25" + u("s"))}`)] },
    ],
  },
  {
    id: "q5",
    ctlAt: [549, 404],
    boxes: [{
      bare: true,
      steps: ["$0.1$ cm", "$50$ mL", "$0.5$ s"].map((v, r) => row(X5, Y5, r, [v])),
    }],
  },
  {
    id: "q6",
    ctlAt: [559, 640],
    boxes: [{
      bare: true,
      steps: [
        [null, null, "$0.5^\\circ$", "$19.5^\\circ$", "$20.5^\\circ$"],
        [null, "$20$ g", null, "$310$ g", "$330$ g"],
        ["$70$ mm", "$10$ mm", null, "$65$ mm", null],
        [null, "$1$ cm", "$0.5$ cm", "$28.5$ cm", null],
        ["$150$ mL", null, "$5$ mL", null, "$155$ mL"],
        ["$53.5$ kg", "$1$ kg", "$0.5$ kg", null, null],
      ].map((cells, r) => row(X6, Y6, r, cells)),
    }],
  },
  {
    id: "q7",
    links: [
      { key: "i", color: "blue", note: "2nd sig. fig. of 2700 → nearest 100 mL", q: ["correct to 2 significant figures."] },
    ],
    boxes: [
      { steps: [h("(a)"), ...mae("100", "mL", "50", { key: "i", end: true })] },
      {
        steps: [
          h("(b)"),
          ...lim("Lower", "the actual capacity", "2700 - 50", "2650", "mL"),
          ...lim("Upper", "the actual capacity", "2700 + 50", "2750", "mL"),
          t("$\\therefore$ $2650$ mL $\\le$ the actual capacity $<$ $2750$ mL"),
        ],
      },
    ],
  },
  {
    id: "q8",
    links: [
      { key: "i", color: "blue", note: "nearest 0.01 s → interval 0.01 s", q: ["correct to the nearest 0.01 s."] },
    ],
    boxes: [
      { steps: [h("(a)"), ...mae("0.01", "s", "0.005", { key: "i", end: true })] },
      {
        steps: [
          h("(b)"),
          ...lim("Lower", "the actual time taken", "134.36 - 0.005", "134.355", "s", true),
          ...lim("Upper", "the actual time taken", "134.36 + 0.005", "134.365", "s", true),
        ],
      },
    ],
  },
  {
    id: "q9",
    links: [
      { key: "m", color: "blue", note: "the measured value", q: ["measured temperature is 24°C."] },
      { key: "p", color: "amber", note: "compare with the range in (b)", q: ["25.5°C?"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          t("Maximum absolute error"),
          m(`= ${HALF} 2\\,^\\circ\\text{C} = ${U("1\\,^\\circ\\text{C}")}`),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("Lower limit of the actual temperature"),
          m(`= (${L("m", "24")} - 1)\\,^\\circ\\text{C} = 23\\,^\\circ\\text{C}`),
          t("Upper limit of the actual temperature"),
          m("= (24 + 1)\\,^\\circ\\text{C} = 25\\,^\\circ\\text{C}"),
          t("$\\therefore$ $23\\,^\\circ\\text{C} \\le$ the actual temperature $< 25\\,^\\circ\\text{C}$"),
        ],
      },
      {
        steps: [
          h("(c)"),
          t("$\\because$ [[p|$25.5\\,^\\circ\\text{C}$]] is higher than the upper limit, $25\\,^\\circ\\text{C}$."),
          t("$\\therefore$ It is **impossible** that the actual room temperature is $25.5\\,^\\circ\\text{C}$."),
        ],
      },
    ],
  },
  {
    id: "q10",
    links: [
      { key: "n", color: "pink", note: "5 cans → × 5", q: ["5 identical cans"] },
      { key: "i", color: "blue", note: "MAE = half of 10 g", q: ["scale interval of the measuring tool is 10 g."] },
      { key: "p", color: "amber", note: "must lie inside the range in (b)", q: ["possible actual weight(s)"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          ...mae("10", "g", "5", { key: "i" }),
          ...lim("Lower", "the actual weight of one can", "320 - 5", "315", "g"),
          ...lim("Upper", "the actual weight of one can", "320 + 5", "325", "g"),
          t("$\\therefore$ $315$ g $\\le$ the actual weight $<$ $325$ g"),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("Lower limit of the actual weight of the pack"),
          m(`= 315 ${L("n", "{} \\times 5")}${u("g")} = 1575${u("g")}`),
          t("Upper limit of the actual weight of the pack"),
          m(`= 325 \\times 5${u("g")} = 1625${u("g")}`),
          t("$\\therefore$ $1575$ g $\\le$ the actual weight $<$ $1625$ g"),
          h("(c)"),
          t("$1575$ g and $1600$ g are inside the range."),
          t("$\\therefore$ The possible actual weights are [[p|$1575$ g and $1600$ g]]."),
        ],
      },
    ],
  },

  /* ---------- Relative error and percentage error (pages 4–5) ---------- */
  {
    id: "q11",
    ctlAt: [8, 180],
    boxes: [{
      bare: true,
      steps: [["$10$ m", "$0.1$", "$10\\%$"], ["$0.04$ L", "$0.25$", "$25\\%$"], ["$20$ g", "$0.0625$", "$6.25\\%$"]]
        .map((cells, r) => row(X11, Y11, r, cells)),
    }],
  },
  {
    id: "q12",
    ctlAt: [506, 293],
    boxes: [{
      bare: true,
      steps: [[null, "$0.02$", "$2\\%$"], [null, "$0.04$", "$4\\%$"], ["$2.5$ mL", null, "$0.625\\%$"], ["$1\\,^\\circ\\text{C}$", "$0.1$", null]]
        .map((cells, r) => row(X12, Y12, r, cells)),
    }],
  },
  {
    id: "q13",
    ctlAt: [546, 441],
    boxes: [{
      bare: true,
      steps: [
        ["$0.5$ cm", "$\\dfrac{1}{336}$", "$0.298\\%$"],
        ["$0.5$ kg", "$\\dfrac{1}{72}$", "$1.39\\%$"],
        ["$5\\text{ m}^3$", "$\\dfrac{1}{1168}$", "$0.085\\,6\\%$"],
      ].map((cells, r) => row(X13, Y13, r, cells)),
    }],
  },
  {
    id: "q14",
    links: [
      { key: "i", color: "blue", note: "nearest g → interval 1 g", q: ["correct to the nearest g."] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          ...mae("1", "g", "0.5", { key: "i" }),
          ...lim("Lower", "the actual weight", "226 - 0.5", "225.5", "g", true),
        ],
      },
      {
        steps: [
          h("(b)"),
          m(`\\text{Percentage error} = \\dfrac{0.5${u("g")}}{226${u("g")}} \\times 100\\%`),
          m(`= ${U("0.221\\%")}`, "cor. to 3 sig. fig."),
        ],
      },
    ],
  },
  {
    id: "q15",
    links: [
      { key: "i", color: "blue", note: "nearest 5 hours → interval 5 hours", q: ["correct to the nearest 5 hours."] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          ...mae("5", "hours", "2.5", { key: "i", end: true }),
          h("(b)"),
          m("\\text{Relative error} = \\dfrac{2.5}{2000}"),
          m(`= ${U("\\dfrac{1}{800}")}`),
        ],
      },
      {
        steps: [
          h("(c)"),
          t("Percentage error"),
          m("= \\dfrac{1}{800} \\times 100\\%"),
          m(`= ${U("0.125\\%")}`),
        ],
      },
    ],
  },
  {
    id: "q16",
    links: [
      { key: "i", color: "blue", note: "nearest 0.5 g → interval 0.5 g", q: ["correct to the nearest 0.5 g."] },
    ],
    boxes: [
      { steps: [h("(a)"), ...mae("0.5", "g", "0.25", { key: "i", end: true })] },
      {
        steps: [
          h("(b)"),
          m("\\text{Relative error} = \\dfrac{0.25}{145.0}"),
          m(`= ${U("0.001\\,72")}`, "cor. to 3 sig. fig."),
          h("(c)"),
          m("\\text{Percentage error} = \\dfrac{0.25}{145.0} \\times 100\\%"),
          m(`= ${U("0.172\\%")}`, "cor. to 3 sig. fig."),
        ],
      },
    ],
  },
  {
    id: "q17",
    links: [
      { key: "i", color: "blue", note: "interval 0.5 kg", q: ["correct to the nearest 0.5 kg."] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          ...mae("0.5", "kg", "0.25", { key: "i", end: true }),
          h("(c)"),
          m(`\\text{Percentage error} = \\dfrac{0.25${u("kg")}}{15.0${u("kg")}} \\times 100\\%`),
          m(`= ${U("1.67\\%")}`, "cor. to 3 sig. fig."),
        ],
      },
      {
        steps: [
          h("(b)"),
          ...lim("Lower", "the actual weight", "15.0 - 0.25", "14.75", "kg"),
          ...lim("Upper", "the actual weight", "15.0 + 0.25", "15.25", "kg"),
          t("$\\therefore$ $14.75$ kg $\\le$ the actual weight $<$ $15.25$ kg"),
        ],
      },
    ],
  },
  {
    id: "q18",
    links: [
      { key: "i", color: "blue", note: "5 small divisions in 1 cm: 0.2 cm each", q: ["scale interval of the ruler."] },
    ],
    boxes: [
      { steps: [h("(a)"), m(`\\text{Scale interval} = ${L("i", U("0.2" + u("cm")))}`)] },
      {
        steps: [
          h("(b)"),
          ...mae("0.2", "cm", "0.1"),
          m(`\\text{Percentage error} = \\dfrac{0.1${u("cm")}}{3.6${u("cm")}} \\times 100\\%`),
          m(`= ${U("2.78\\%")}`, "cor. to 3 sig. fig."),
        ],
      },
    ],
  },
  {
    id: "q19",
    links: [
      { key: "r", color: "blue", note: "the measured value is halfway between them", q: ["133 mL and 138 mL"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          t("Measured capacity of the bucket"),
          m(`= \\dfrac{${L("r", "133 + 138")}}{2}${u("mL")} = 135.5${u("mL")}`),
          t("Maximum absolute error"),
          m(`= (138 - 135.5)${u("mL")} = ${U("2.5" + u("mL"))}`),
        ],
      },
      {
        steps: [
          h("(b)"),
          m(`\\text{Percentage error} = \\dfrac{2.5${u("mL")}}{135.5${u("mL")}} \\times 100\\%`),
          m(`= ${U("1.85\\%")}`, "cor. to 3 sig. fig."),
        ],
      },
    ],
  },

  /* ---------- Level 2 (pages 6–8) ---------- */
  {
    id: "q20",
    links: [
      { key: "i", color: "blue", note: "nearest 0.1 cm → interval 0.1 cm", q: ["correct to the nearest 0.1 cm."] },
      { key: "n", color: "pink", note: "4 equal pieces → ÷ 4", q: ["4 equal pieces."] },
      { key: "c", color: "amber", note: "61 mm: compare with the least length", q: ["less than 61 mm."] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          ...mae("0.1", "cm", "0.05", { key: "i" }),
          ...lim("Lower", "the actual length", "24.7 - 0.05", "24.65", "cm"),
          ...lim("Upper", "the actual length", "24.7 + 0.05", "24.75", "cm"),
          t("$\\therefore$ $24.65$ cm $\\le$ the actual length $<$ $24.75$ cm"),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("Lower limit of the length of each piece"),
          m(`= \\dfrac{24.65}{${L("n", "4")}}${u("cm")}`),
          m(`= 6.1625${u("cm")}`),
          m(`= 61.625${u("mm")} ${L("c", "{} > 61" + u("mm"))}`),
          t("$\\therefore$ Each piece cannot be less than $61$ mm."),
          t("$\\therefore$ Helen's claim is **disagreed**."),
        ],
      },
    ],
  },
  {
    id: "q21",
    links: [
      { key: "d", color: "pink", note: "speed = 800 m ÷ time", q: ["800 m run"] },
      { key: "i", color: "blue", note: "nearest s → interval 1 s", q: ["correct to the nearest s."] },
    ],
    boxes: [
      {
        steps: [
          ...mae("1", "s", "0.5", { key: "i" }),
          ...lim("Lower", "the actual time taken", "175 - 0.5", "174.5", "s"),
          ...lim("Upper", "the actual time taken", "175 + 0.5", "175.5", "s"),
        ],
      },
      {
        steps: [
          t("Lower limit of the actual speed"),
          m(`= \\dfrac{${L("d", "800")}}{175.5}${u("m/s")}`, "longest time"),
          m(`= ${U("4.56" + u("m/s"))}`, "cor. to 3 sig. fig."),
          t("Upper limit of the actual speed"),
          m(`= \\dfrac{800}{174.5}${u("m/s")}`, "shortest time"),
          m(`= ${U("4.58" + u("m/s"))}`, "cor. to 3 sig. fig."),
        ],
      },
    ],
  },
  {
    id: "q22",
    links: [
      { key: "a", color: "blue", note: "AB: interval 0.01 cm", q: ["correct to the nearest 0.01 cm,"] },
      { key: "b", color: "pink", note: "CD: interval 0.1 cm", q: ["correct to the nearest 0.1 cm."] },
      { key: "c", color: "amber", note: "shortest AB against longest CD", q: ["must be longer than"] },
    ],
    boxes: [
      {
        steps: [
          t("For the line segment $AB$,"),
          ...mae("0.01", "cm", "0.005", { key: "a" }),
          ...lim("Lower", "the actual length", "6.53 - 0.005", "6.525", "cm"),
        ],
      },
      {
        steps: [
          t("For the line segment $CD$,"),
          ...mae("0.1", "cm", "0.05", { key: "b" }),
          ...lim("Upper", "the actual length", "6.5 + 0.05", "6.55", "cm"),
        ],
      },
      {
        steps: [
          t("$\\because$ The upper limit of $CD$ ($6.55$ cm) is [[c|greater than]] the lower limit of $AB$ ($6.525$ cm)."),
          t("$\\therefore$ $CD$ may be longer than $AB$. Peter's claim is **disagreed**."),
        ],
      },
    ],
  },
  {
    id: "q23",
    flow: "col",
    links: [
      { key: "i", color: "blue", note: "MAE = half of 0.2 cm", q: ["scale interval of the measuring tool is 0.2 cm."] },
      { key: "p", color: "amber", note: "compare with the greatest area", q: ["actual area of the piece of cloth"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          ...mae("0.2", "cm", "0.1", { key: "i" }),
          ...lim("Lower", "the actual length", "88.4 - 0.1", "88.3", "cm", true),
          ...lim("Upper", "the actual length", "88.4 + 0.1", "88.5", "cm", true),
        ],
      },
      {
        steps: [
          h("(b)"),
          ...lim("Lower", "the actual width", "10.6 - 0.1", "10.5", "cm", true),
          ...lim("Upper", "the actual width", "10.6 + 0.1", "10.7", "cm", true),
        ],
      },
      {
        steps: [
          h("(c)"),
          t("Lower limit of the actual area"),
          m("= 88.3 \\times 10.5\\text{ cm}^2 = 927.15\\text{ cm}^2"),
          t("Upper limit of the actual area"),
          m("= 88.5 \\times 10.7\\text{ cm}^2 = 946.95\\text{ cm}^2"),
          m(`\\because\\ 946.95\\text{ cm}^2 ${L("p", "{} < 950\\text{ cm}^2")}`),
          t("The upper limit of the actual area is less than $950\\text{ cm}^2$."),
          t("$\\therefore$ It is **impossible** that the actual area is $950\\text{ cm}^2$."),
        ],
      },
    ],
  },
  {
    id: "q24",
    links: [
      { key: "i", color: "blue", note: "nearest cm → interval 1 cm", q: ["the nearest cm."] },
      { key: "p", color: "amber", note: "compare with the upper limit", q: ["42 cm?"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          ...mae("1", "cm", "0.5", { key: "i" }),
          table({
            side: 1,
            byRow: true,
            rows: [
              ["", "Lower limit", "Upper limit"],
              ["$AB$", "$7.5$ cm", "$8.5$ cm"],
              ["$BC$", "$14.5$ cm", "$15.5$ cm"],
              ["$AC$", "$16.5$ cm", "$17.5$ cm"],
            ],
          }),
        ],
      },
      {
        steps: [
          t("Lower limit of the actual perimeter"),
          m(`= (7.5 + 14.5 + 16.5)${u("cm")} = 38.5${u("cm")}`),
          t("Upper limit of the actual perimeter"),
          m(`= (8.5 + 15.5 + 17.5)${u("cm")} = 41.5${u("cm")}`),
          t("$\\therefore$ $38.5$ cm $\\le$ the actual perimeter $<$ $41.5$ cm"),
          h("(b)"),
          m(`\\because\\ 41.5${u("cm")} ${L("p", "{} < 42" + u("cm"))}`),
          t("$\\therefore$ It is **impossible** that the actual perimeter is $42$ cm."),
        ],
      },
    ],
  },
  {
    id: "q25",
    links: [
      { key: "i", color: "blue", note: "nearest mL → interval 1 mL", q: ["correct to the nearest mL."] },
      { key: "n", color: "pink", note: "6 cans → × 6", q: ["6 cans of soft drink"] },
      { key: "h", color: "amber", note: "nearest 100 mL → interval 100 mL", q: ["nearest 100 mL?"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          ...mae("1", "mL", "0.5", { key: "i" }),
          t("Least possible capacity of the can"),
          m(`= (350 - 0.5)${u("mL")} = ${U("349.5" + u("mL"))}`),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("Least possible total capacity of 6 cans"),
          m(`= 349.5 ${L("n", "{} \\times 6")}${u("mL")} = 2097${u("mL")}`),
          t("If the total is measured as $2000$ mL, correct to the nearest $100$ mL, its upper limit"),
          m(`= \\left(2000 + ${HALF} ${L("h", "100")}\\right)${u("mL")} = 2050${u("mL")}`),
          m(`\\because\\ 2097${u("mL")} > 2050${u("mL")}`),
          t("$\\therefore$ It is **impossible**."),
        ],
      },
    ],
  },
  {
    id: "q26",
    links: [
      { key: "a", color: "blue", note: "nearest 4 kg → interval 4 kg", q: ["nearest 4 kg."] },
      { key: "b", color: "pink", note: "nearest kg → interval 1 kg", q: ["correct to the nearest kg."] },
      { key: "m", color: "green", note: "smaller percentage error → more accurate", q: ["more accurate?"] },
      { key: "n", color: "amber", note: "heaviest 7 boxes against the least capacity", q: ["7 boxes without overloading."] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          t("**Loading capacity**"),
          ...mae("4", "kg", "2", { key: "a" }),
          m(`\\text{Percentage error} = \\dfrac{2${u("kg")}}{340${u("kg")}} \\times 100\\%`),
          m("= 0.588\\%", "cor. to 3 sig. fig."),
        ],
      },
      {
        steps: [
          t("**Weight of each box**"),
          ...mae("1", "kg", "0.5", { key: "b" }),
          m(`\\text{Percentage error} = \\dfrac{0.5${u("kg")}}{45${u("kg")}} \\times 100\\%`),
          m("= 1.11\\%", "cor. to 3 sig. fig."),
        ],
      },
      {
        w: 494,
        steps: [
          m(`\\because\\ ${L("m", "0.588\\% < 1.11\\%")}`),
          t("$\\therefore$ The measured **loading capacity** is more accurate."),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("Lower limit of the actual loading capacity"),
          m(`= (340 - 2)${u("kg")} = ${U("338" + u("kg"))}`),
          h("(c)"),
          t("Upper limit of the actual weight of each box"),
          m(`= (45 + 0.5)${u("kg")} = ${U("45.5" + u("kg"))}`),
        ],
      },
      {
        steps: [
          h("(d)"),
          t("Upper limit of the total weight of 7 boxes"),
          m(`= 45.5 \\times 7${u("kg")} = 318.5${u("kg")}`),
          m(`\\because\\ ${L("n", `318.5${u("kg")} < 338${u("kg")}`)}`),
          t("$\\therefore$ The truck can transport 7 boxes without overloading."),
          t("$\\therefore$ Brian's claim is **agreed**."),
        ],
      },
    ],
  },
];

export const SOLUTIONS = LIST.map((s) => ({
  ...s,
  boxes: s.boxes.map((b) => ({ ...b, steps: b.bare ? b.steps : align(b.steps) })),
}));
