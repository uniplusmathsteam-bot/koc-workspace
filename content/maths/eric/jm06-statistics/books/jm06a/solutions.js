/**
 * Worked solutions for S1 JM06 (A) Statistics I.
 * Every question follows the teacher's red-boxed answer in the ANS.
 *
 * Answers that belong on something printed (a table to complete, graph paper,
 * a circle for a pie chart) are their own items, so each sits exactly on its
 * print: q2 / q2b (the two tables), q5 (table) / q5b, q9 / q9g (graph),
 * q10g (graph) / q10, q11 / q11b / q11c and q15 / q15b / q15c (one answer under
 * each part), q12 / q12b. The second question printed as "17" (page 11) is q18:
 * q18 (finding the first class), q18t (table), q18b, q18p (pie chart), q18c.
 * Field reference: docs/02-book-format.md. House style: docs/03-authoring-style.md.
 */

import { m, t, h, L, lk, align, table, fig } from "../../engine/authoring.js";
import { axes, cross, polyline, sector, stemLeaf, text } from "../../engine/figures.js";

const U = (s) => `\\underline{\\underline{${s}}}`;

/** Tally marks for n: gates of five, then single strokes. */
const tally = (n) => `$${[...Array(Math.floor(n / 5)).fill("\\cancel{||||}"), ...(n % 5 ? ["|".repeat(n % 5)] : [])].join("\\;")}$`;

/** One revealable row of a printed table: `cells` fill row `r` of the grid `xs` × `ys`. */
const row = (xs, ys, r, cells) => table({ at: { xs, ys: [ys[r], ys[r + 1]] }, rows: [cells] });

/** A frequency distribution table the student constructs: group, tally, frequency and the total. */
const freqTable = (head, groups) => table({
  side: 0,
  byRow: true,
  rows: [
    [head, "Tally", "Frequency"],
    ...groups.map(([name, f]) => [name, tally(f), `$${f}$`]),
    ["", "Total", `$${groups.reduce((s, g) => s + g[1], 0)}$`],
  ],
});

/* Q1 (page 1): one answer at the end of each printed line. */
const X1 = [436, 566];
const Y1 = [682, 700, 718, 736, 754, 772, 790];

/* Q2 (page 2): the tally and frequency columns of the two printed tables. */
const X2 = [140.9, 216.6, 283.9];
const Y2 = [213.5, 232.1, 250.6, 269.1, 287.6, 306.1, 324.6];
const X2B = [374.8, 446.9, 516.1];
const Y2B = [213.5, 232.1, 250.6, 269.1, 287.6];

/* Q5 (page 3): the tally and frequency columns. */
const X5 = [414.9, 491.5, 568.1];
const Y5 = [605.2, 623.9, 642.4, 660.9, 679.4, 698.1];

/* Second Q17 (page 11): class interval, class boundary, class mark, frequency. */
const X18 = [89.4, 208.9, 330.1, 448.4, 570.1];
const X18A = [89.4, 112, 126, 208.9, 330.1, 448.4, 570.1];
const Y18 = [132.1, 160.9, 189.6, 218.6, 247.4, 276.4];

/* ---------- Q9: broken line graph on the printed graph paper (page 6) ---------- */

const G9 = { w: 231.4, h: 263, px: 231.4 / 14, py: 263 / 16 };
const PIES = [240, 255, 265, 270, 295];
const x9 = (k) => (4 + 2 * k) * G9.px;
const y9 = (v) => (14 - (v - 240) / 5) * G9.py;
const P9 = PIES.map((v, k) => [x9(k), y9(v)]);
const layer9 = (svg, over, said) => fig({ w: G9.w, h: G9.h, fixed: true, over, svg, text: said });

/* ---------- Q10: broken line graph on the printed graph paper (page 7) ---------- */

const G10 = { w: 263.2, h: 311.5, px: 263.2 / 16, py: 311.5 / 19 };
const LENGTHS = [0.5, 1.2, 2.2, 3.6, 5.8, 7.6, 9.2, 10.6];
const x10 = (k) => (2 + 1.6 * (k + 1)) * G10.px;
const y10 = (v) => (16 - v) * G10.py;
const P10 = LENGTHS.map((v, k) => [x10(k), y10(v)]);
const layer10 = (svg, over, said) => fig({ w: G10.w, h: G10.h, fixed: true, over, svg, text: said });

/* ---------- Second Q17: pie chart on the printed circle (page 11) ---------- */

const PIE = { w: 238.4, h: 238.4, c: 119.2, r: 119.2 };
const slice = (a0, a1, name, angle, first = false) => fig({
  w: PIE.w,
  h: PIE.h,
  fixed: true,
  over: !first,
  svg: (first ? text(PIE.c, -7, "Marks of a group of students in a quiz", { size: 10.5, bold: true }) : "") + sector(PIE.c, PIE.c, PIE.r, a0, a1, { label: [name, angle] }),
  text: `Sector ${name}: ${angle}`,
});

const LIST = [
  /* ---------- Data and frequency distribution tables (pages 1–3) ---------- */
  {
    id: "q1",
    boxes: [{
      bare: true,
      steps: ["Continuous", "Discrete", "Discrete", "Continuous", "Continuous", "Discrete"].map((kind, r) => row(X1, Y1, r, [kind])),
    }],
  },
  {
    id: "q2",
    with: ["q2b"],
    ctlAt: [556, 218],
    boxes: [{
      bare: true,
      steps: [
        ...[2, 8, 10, 7, 3].map((f, r) => row(X2, Y2, r, [tally(f), `$${f}$`])),
        row(X2, Y2, 5, [null, "$30$"]),
      ],
    }],
  },
  {
    id: "q2b",
    ctlOf: "q2",
    boxes: [{
      bare: true,
      steps: [
        ...[5, 15, 10].map((f, r) => row(X2B, Y2B, r, [tally(f), `$${f}$`])),
        row(X2B, Y2B, 3, [null, "$30$"]),
      ],
    }],
  },
  {
    id: "q3",
    ctlAt: [356, 534],
    links: [
      { key: "g", color: "blue", note: "the groups: 5 dollars wide", q: ["$50 − $54, $55 − 59, etc."] },
      { key: "lt", color: "amber", note: "less than \\$60: the first two groups", q: ["less than $60"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          lk("g", freqTable("Hourly wage (\\$)", [["$50 - 54$", 3], ["$55 - 59$", 12], ["$60 - 64$", 10], ["$65 - 69$", 4], ["$70 - 74$", 1]])),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("Number of factory workers with hourly wages less than $\\$60$"),
          m(`= ${L("lt", "3 + 12")}`),
          m(`= ${U("15")}`),
        ],
      },
    ],
  },
  {
    id: "q4",
    links: [
      { key: "g", color: "blue", note: "the groups: 5 years wide", q: ["1 year – 5 years, 6 years – 10 years, etc."] },
      { key: "lo", color: "pink", note: "smallest frequency", q: ["the lowest number of employees"] },
      { key: "al", color: "amber", note: "at least 16 years: the last two groups", q: ["at least 16 years"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          lk("g", freqTable("Years of service", [["$1 - 5$", 13], ["$6 - 10$", 11], ["$11 - 15$", 7], ["$16 - 20$", 5], ["$21 - 25$", 4]])),
        ],
      },
      {
        w: 232,
        steps: [
          h("(b)"),
          t("The group [[lo|$21$ years – $25$ years]] has the lowest number of employees."),
          h("(c)"),
          t("Number of employees who can obtain the award"),
          m(`= ${L("al", "5 + 4")}`),
          m(`= ${U("9")}`),
        ],
      },
    ],
  },
  {
    id: "q5",
    with: ["q5b"],
    ctlAt: [432, 708],
    boxes: [{
      bare: true,
      steps: [
        row(X5, Y5, 0, [tally(2), null]),
        row(X5, Y5, 1, [null, "$6$"]),
        row(X5, Y5, 2, [tally(14), null]),
        row(X5, Y5, 3, [null, "$13$"]),
        row(X5, Y5, 4, [tally(5), "$5$"]),
      ],
    }],
  },
  {
    id: "q5b",
    ctlOf: "q5",
    links: [
      { key: "gt", color: "pink", note: "more than 30: the last two groups", q: ["more than 30 marks"] },
      { key: "c", color: "amber", note: "less than 60% → remedial lesson", q: ["less than 60%"] },
    ],
    boxes: [{
      w: 250,
      steps: [
        h("(b)"),
        t("Percentage of students who get more than $30$ marks"),
        m(`= \\dfrac{${L("gt", "13 + 5")}}{40} \\times 100\\%`),
        m("= 45\\%"),
        m(L("c", "{} < 60\\%")),
        t("$\\therefore$ The teacher will conduct the remedial lesson."),
      ],
    }],
  },

  /* ---------- Statistical charts (pages 5–8) ---------- */
  {
    id: "q6",
    links: [
      { key: "ch", color: "pink", note: "smallest stem, smallest leaf", q: ["the cheapest magazine"] },
      { key: "gt", color: "amber", note: "more than \\$40: stem 4", q: ["more than $40"] },
    ],
    boxes: [{
      steps: [
        t("**(a)** Total number of magazines"),
        m("= 2 + 6 + 2", "count the leaves"),
        m(`= ${U("10")}`),
        t("**(b)** The cheapest magazine costs [[ch|$\\$15$]]."),
        t("**(c)** [[gt|$2$ magazines]] cost more than $\\$40$."),
      ],
    }],
  },
  {
    id: "q7",
    ctlAt: [334, 748],
    links: [
      { key: "c", color: "blue", note: "the claim: 3 students", q: ["3 students"] },
      { key: "ab", color: "amber", note: "50 or above: stems 5 and 6", q: ["50 comic books or above"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          stemLeaf({
            title: "Numbers of comic books owned\nby a group of students",
            stem: "Stem (10)",
            leaf: "Leaf (1)",
            rows: [[3, [2, 4, 5, 9]], [4, [0, 2, 4, 4, 5, 5, 5, 6, 6, 8, 9, 9]], [5, [0, 2, 4]], [6, [1]]],
          }),
        ],
      },
      {
        left: 296,
        w: 220,
        steps: [
          h("(b)"),
          t("Number of students who own $50$ comic books or above"),
          m(`= ${L("ab", "3 + 1")}`),
          m("= 4"),
          lk("c", t("$\\therefore$ Amy's claim is disagreed.")),
        ],
      },
    ],
  },
  {
    id: "q8",
    links: [
      { key: "s", color: "pink", note: "bars: the shortest bar", q: ["sales volume of warm packs the lowest"] },
      { key: "p", color: "blue", note: "broken line: its lowest point", q: ["average temperature the lowest"] },
    ],
    boxes: [{
      w: 164,
      steps: [
        h("(a)"),
        t("The sales volume of warm packs was the lowest in [[s|September]]."),
        t("The average temperature in that month was $21.4\\,^\\circ\\text{C}$."),
        h("(b)"),
        t("The average temperature was the lowest in [[p|December]]."),
        t("The sales volume of warm packs in that month was $750$."),
      ],
    }],
  },
  {
    id: "q9",
    with: ["q9g", "q9b"],
    links: [
      { key: "tr", color: "amber", note: "a trend → broken line graph", q: ["predict the trend"] },
    ],
    boxes: [{
      w: 170,
      steps: [
        h("(a)(i)"),
        lk("tr", t("Broken line graph")),
      ],
    }],
  },
  {
    id: "q9g",
    ctlOf: "q9",
    boxes: [{
      bare: true,
      steps: [
        layer9(axes({
          ox: 2 * G9.px,
          oy: 15 * G9.py,
          xEnd: 13.5 * G9.px,
          yTop: 1.4 * G9.py,
          brk: true,
          title: "Numbers of chicken pies sold\nin the past 5 weekdays",
          titleAt: [G9.w / 2 + 8, 9],
          xTitle: "Day",
          yTitle: "Number of chicken pies sold",
          yTitleX: -6,
          xTicks: ["Mon", "Tue", "Wed", "Thu", "Fri"].map((label, k) => ({ at: x9(k), label })),
          yTicks: [240, 250, 260, 270, 280, 290, 300].map((v) => ({ at: y9(v), label: String(v) })),
        }), false, "(a)(ii) Axes: Day against Number of chicken pies sold, 240 to 300"),
        layer9(P9.map(([x, y]) => cross(x, y)).join(""), true, "Plot Mon 240, Tue 255, Wed 265, Thu 270, Fri 295"),
        layer9(polyline(P9), true, "Join the points with line segments"),
      ],
    }],
  },
  {
    id: "q9b",
    ctlOf: "q9",
    boxes: [{
      w: 170,
      steps: [
        h("(b)"),
        t("The graph goes up from Monday to Friday."),
        t("$\\therefore$ The number of chicken pies sold will most likely **increase** on Saturday."),
      ],
    }],
  },
  {
    id: "q10g",
    with: ["q10"],
    boxes: [{
      bare: true,
      steps: [
        layer10(axes({
          ox: 2 * G10.px,
          oy: 16 * G10.py,
          xEnd: 15.6 * G10.px,
          yTop: 3.4 * G10.py,
          title: "Lengths of a plant at different times",
          titleAt: [G10.w / 2 + 8, 1.6 * G10.py],
          xTitle: "Time (week)",
          yTitle: "Length (cm)",
          yTitleX: -6,
          xTicks: ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"].map((label, k) => ({ at: x10(k), label })),
          yTicks: [2, 4, 6, 8, 10, 12].map((v) => ({ at: y10(v), label: String(v) })),
        }), false, "(a) Broken line graph. Axes: Time (week) against Length (cm)"),
        layer10(P10.map(([x, y]) => cross(x, y)).join(""), true, "Plot 0.5, 1.2, 2.2, 3.6, 5.8, 7.6, 9.2, 10.6"),
        layer10(polyline(P10), true, "Join the points with line segments"),
      ],
    }],
  },
  {
    id: "q10",
    ctlOf: "q10g",
    links: [
      { key: "f", color: "amber", note: "fastest → the steepest segment", q: ["grow the fastest"] },
    ],
    boxes: [{
      w: 158,
      steps: [
        h("(b)"),
        t("The plant grew the fastest between the [[f|4th week and the 5th week]]."),
      ],
    }],
  },
  {
    id: "q11",
    with: ["q11b", "q11c"],
    boxes: [{ steps: [t("Chinese songs", "largest sector: 50%")] }],
  },
  {
    id: "q11b",
    ctlOf: "q11",
    boxes: [{
      steps: [
        m(`100\\% - 50\\% - 25\\% - 15\\% = ${U("10\\%")}`, "whole = 100%"),
      ],
    }],
  },
  {
    id: "q11c",
    ctlOf: "q11",
    boxes: [{
      steps: [
        m("360^\\circ \\times 10\\%"),
        m(`= ${U("36^\\circ")}`),
      ],
    }],
  },
  {
    id: "q12",
    with: ["q12b"],
    boxes: [{
      steps: [
        m("x^\\circ + 50^\\circ + 80^\\circ + 30^\\circ + 90^\\circ = 360^\\circ", "∠s at a pt."),
        m(`x = ${U("110")}`),
      ],
    }],
  },
  {
    id: "q12b",
    ctlOf: "q12",
    links: [
      { key: "inc", color: "amber", note: "the whole circle, 360°, is \\$7 200", q: ["monthly income of the family is $7 200"] },
    ],
    boxes: [
      {
        steps: [
          h("(i)"),
          t("Money spent on rent"),
          m(`= ${L("inc", "\\$7\\,200")} \\times \\dfrac{90^\\circ}{360^\\circ}`),
          m(`= ${U("\\$1\\,800")}`),
        ],
      },
      {
        steps: [
          h("(ii)"),
          t("Money spent on food"),
          m("= \\$7\\,200 \\times \\dfrac{80^\\circ}{360^\\circ}"),
          m(`= ${U("\\$1\\,600")}`),
        ],
      },
    ],
  },
  {
    id: "q13",
    links: [
      { key: "d", color: "green", note: "read day 1 and day 7 on each line", q: ["from day 1 to day 7"] },
      { key: "g", color: "amber", note: "the widest gap between the two lines", q: ["the difference between the weights of Gigi and Pasty the greatest"] },
    ],
    boxes: [{
      w: 196,
      steps: [
        h("(a)"),
        t("Decrease in Gigi's weight"),
        m(`= ${L("d", "(142 - 138)")}\\text{ lbs}`),
        m(`= ${U("4\\text{ lbs}")}`),
        t("Decrease in Patsy's weight"),
        m("= (140 - 137)\\text{ lbs}"),
        m(`= ${U("3\\text{ lbs}")}`),
        h("(b)"),
        t("The difference was the greatest on [[g|day 2]]."),
        t("Difference on that day"),
        m("= (142 - 139.6)\\text{ lbs}"),
        m(`= ${U("2.4\\text{ lbs}")}`),
        h("(c)"),
        t("Gigi's weight remained unchanged from day 1 to day 2, decreased steadily from day 2 to day 4, increased suddenly from day 4 to day 5, and decreased steadily again from day 5 to day 7."),
        t("Patsy's weight decreased steadily from day 1 to day 7."),
      ],
    }],
  },

  /* ---------- Mixed questions (pages 9–11) ---------- */
  {
    id: "q14",
    links: [
      { key: "ab", color: "amber", note: "above 200: the last two groups", q: ["above 200 kJ"] },
    ],
    boxes: [
      {
        w: 196,
        steps: [
          h("(a)"),
          t("Highest energy value $= 375$ kJ per $100$ g"),
          t("Lowest energy value $= 48$ kJ per $100$ g"),
          h("(b)"),
          t("Way 2 is more suitable."),
          t("Way 1 would need far too many groups."),
        ],
      },
      {
        steps: [
          h("(c)"),
          freqTable("Energy value (kJ per 100 g)", [["$1 - 100$", 3], ["$101 - 200$", 9], ["$201 - 300$", 6], ["$301 - 400$", 2]]),
        ],
      },
      {
        steps: [
          h("(d)"),
          t("Percentage of fruit with energy value above $200$ kJ per $100$ g"),
          m(`= \\dfrac{${L("ab", "6 + 2")}}{20} \\times 100\\%`),
          m(`= ${U("40\\%")}`),
        ],
      },
    ],
  },
  {
    id: "q15",
    with: ["q15b", "q15c"],
    boxes: [{ steps: [t("$60$ mm", "week 2 on the graph")] }],
  },
  {
    id: "q15b",
    ctlOf: "q15",
    boxes: [{ steps: [t("Week $4$ and week $6$", "both 40 mm")] }],
  },
  {
    id: "q15c",
    ctlOf: "q15",
    boxes: [{
      steps: [
        t("Total rainfall"),
        m("= (30 + 60 + 10 + 40 + 80 + 40)\\text{ mm}"),
        m(`= ${U("260\\text{ mm}")}`),
      ],
    }],
  },
  {
    id: "q16",
    // Keep the panel beside (c), so the review tag for 10 sandals can sit right of (a).
    ctlAt: [350, 320],
    links: [
      { key: "one", color: "green", note: "the bars and the sectors show the same ladies", q: ["each lady can only choose one favourite type of shoes"] },
      { key: "pc", color: "amber", note: "sandals or training shoes: all but boots and high heels", q: ["choose sandals or training shoes"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          t("Let $y$ be the number of ladies in the group."),
          m(`y \\times \\dfrac{90^\\circ}{360^\\circ} = ${L("one", "10")}`, "sandals"),
          m("y = 40"),
          t("$\\therefore$ There are $40$ ladies in the group."),
          h("(b)"),
          m("x = 40 \\times \\dfrac{54^\\circ}{360^\\circ}", "boots"),
          m(`= ${U("6")}`),
        ],
      },
      {
        steps: [
          h("(c)"),
          t("Number of ladies who choose sandals or training shoes"),
          m(`= ${L("pc", "40 - 6 - 16")}`),
          m("= 18"),
          t("Required percentage"),
          m("= \\dfrac{18}{40} \\times 100\\%"),
          m(`= ${U("45\\%")}`),
        ],
      },
    ],
  },
  {
    id: "q17",
    links: [
      { key: "p", color: "amber", note: "pass: 60 or above, stems 6 to 10", q: ["passing score of the test is 60"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          t("Number of students in S1A"),
          m("= 3 + 5 + 8 + 3 + 4 + 2", "count the leaves"),
          m(`= ${U("25")}`),
          t("Number of students in S1B"),
          m("= 1 + 2 + 3 + 6 + 9 + 7 + 2"),
          m(`= ${U("30")}`),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("Lowest test score in S1A $= 50$"),
          t("Lowest test score in S1B $= 48$"),
        ],
      },
      {
        steps: [
          h("(c)"),
          t("Percentage of students passing the test in S1A"),
          m(`= \\dfrac{${L("p", "5 + 8 + 3 + 4 + 2")}}{25} \\times 100\\%`),
          m(`= ${U("88\\%")}`),
        ],
      },
      {
        steps: [
          t("Percentage of students passing the test in S1B"),
          m("= \\dfrac{3 + 6 + 9 + 7 + 2}{30} \\times 100\\%"),
          m(`= ${U("90\\%")}`),
        ],
      },
    ],
  },
  {
    id: "q18",
    with: ["q18t", "q18b", "q18p", "q18c"],
    // The table fills the width, so the shared panel sits in the blank right of the pie.
    ctlAt: [508, 448],
    boxes: [{
      steps: [
        t("Let the first class interval be $1 - x$."),
        m("\\dfrac{1 + x}{2} = 3", "class mark = 3"),
        m("x = 5"),
        t("Class boundaries: $0.5$ and $5.5$"),
        t("Class width $= 5.5 - 0.5 = 5$"),
      ],
    }],
  },
  {
    id: "q18t",
    ctlOf: "q18",
    boxes: [{
      bare: true,
      steps: [
        row(X18A, Y18, 0, [null, "$5$", null, "$0.5 - 5.5$", null, null]),
        row(X18, Y18, 1, ["$6 - 10$", "$5.5 - 10.5$", "$8$", null]),
        row(X18, Y18, 2, ["$11 - 15$", "$10.5 - 15.5$", "$13$", null]),
        row(X18, Y18, 3, ["$16 - 20$", "$15.5 - 20.5$", "$18$", null]),
        row(X18, Y18, 4, [null, null, null, "$20$"]),
      ],
    }],
  },
  {
    id: "q18b",
    ctlOf: "q18",
    boxes: [{ steps: [t("$20$ students took part in this quiz.", "total frequency")] }],
  },
  {
    id: "q18p",
    ctlOf: "q18",
    boxes: [{
      bare: true,
      steps: [
        slice(0, 90, "1 – 5", "90°", true),
        slice(90, 144, "6 – 10", "54°"),
        slice(144, 252, "11 – 15", "108°"),
        slice(252, 360, "16 – 20", "108°"),
      ],
    }],
  },
  {
    id: "q18c",
    ctlOf: "q18",
    boxes: [
      {
        steps: [
          t("Angle of the sector for $1 - 5$ marks"),
          m("= 360^\\circ \\times \\dfrac{5}{20}"),
          m("= 90^\\circ"),
        ],
      },
      {
        steps: [
          t("In the same way,"),
          t("$6 - 10$ marks: $360^\\circ \\times \\dfrac{3}{20} = 54^\\circ$"),
          t("$11 - 15$ marks: $360^\\circ \\times \\dfrac{6}{20} = 108^\\circ$"),
          t("$16 - 20$ marks: $360^\\circ \\times \\dfrac{6}{20} = 108^\\circ$"),
        ],
      },
    ],
  },
];

export const SOLUTIONS = LIST.map((s) => ({
  ...s,
  boxes: s.boxes.map((b) => ({ ...b, steps: b.bare ? b.steps : align(b.steps) })),
}));
