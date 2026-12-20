/**
 * Worked solutions for S1 JM06 (B) Statistics I.
 * Every question follows the teacher's red-boxed answer in the ANS.
 *
 * Answers that belong on something printed are their own items: q9 (the
 * printed table) / q9p (the printed circle) and q16 (graph paper).
 * Two places differ from the ANS and are for the teacher to confirm:
 *   Q4(a)  the key prints "8.9 m – 9.0 m"; the tallest bar has class mark 8.7,
 *          so the class is 8.5 m – 8.9 m (which also fits the key's (b));
 *   Q10(d) the key gives no answer; the trend of the graph is used.
 * Q1 prints items a to i; the key also lists a (j), which has no question.
 * Field reference: docs/02-book-format.md. House style: docs/03-authoring-style.md.
 */

import { m, t, h, L, lk, align, table, fig } from "../../engine/authoring.js";
import { axes, rect, sector, stemLeaf, text, DATA, BLUE } from "../../engine/figures.js";

const U = (s) => `\\underline{\\underline{${s}}}`;

/** Tally marks for n: gates of five, then single strokes. */
const tally = (n) => `$${[...Array(Math.floor(n / 5)).fill("\\cancel{||||}"), ...(n % 5 ? ["|".repeat(n % 5)] : [])].join("\\;")}$`;

/** One revealable row of a printed table: `cells` fill row `r` of the grid `xs` × `ys`. */
const row = (xs, ys, r, cells) => table({ at: { xs, ys: [ys[r], ys[r + 1]] }, rows: [cells] });

/* Q1 (page 1): one answer at the end of each printed line. */
const X1 = [478, 566];
const Y1 = [239, 266, 293, 320, 347, 374, 401, 428, 455, 482];

/* Q9 (page 4): the printed table has no rules; the columns are centred under their headings. */
const X9 = [173, 269, 300, 396];
const Y9 = [503, 521.5, 540, 558.5, 577];

/* ---------- Q8: bar chart drawn in the blank space (page 4) ---------- */

const SPORTS = [["Football", 24], ["Basketball", 28], ["Badminton", 20], ["Tennis", 12], ["Table tennis", 16]];
const B8 = { w: 318, h: 186, ox: 44, oy: 150, unit: 3.6, pitch: 52, bar: 26 };
const bx8 = (k) => B8.ox + 16 + k * B8.pitch;
const layer8 = (svg, over, said) => fig({ w: B8.w, h: B8.h, over, svg, text: said });

/* ---------- Q9: pie chart on the printed circle (page 4) ---------- */

const PIE = { w: 153, h: 153, c: 76.5, r: 76.5 };
const slice = (a0, a1, name, angle, first = false) => fig({
  w: PIE.w,
  h: PIE.h,
  fixed: true,
  over: !first,
  svg: sector(PIE.c, PIE.c, PIE.r, a0, a1, { label: [name, angle], size: 9.5 }),
  text: `Sector ${name}: ${angle}`,
});

/* ---------- Q16: double bar chart on the printed graph paper (page 8) ---------- */

const G16 = { w: 231.2, h: 263, px: 231.2 / 14, py: 263 / 16 };
const CLUBS = [["Art", 25, 35], ["Science", 30, 8], ["Chess", 20, 18], ["Reading", 16, 20]];
const y16 = (v) => (13 - v / 5) * G16.py;
const bars16 = (which, fill) => CLUBS.map((c, k) => {
  const x = (2.5 + 3 * k + which) * G16.px;
  return rect(x, y16(c[1 + which]), G16.px, 13 * G16.py - y16(c[1 + which]), { fill, opacity: 0.8, stroke: "#111" });
}).join("");
const layer16 = (svg, over, said) => fig({ w: G16.w, h: G16.h, fixed: true, over, svg, text: said });
const key16 = (x, fill, name) => rect(x, 2.55 * G16.py, 9, 9, { fill, opacity: 0.8 }) + text(x + 13, 2.55 * G16.py + 8, name, { anchor: "start", size: 9 });

const LIST = [
  /* ---------- Data and tables (pages 1–2) ---------- */
  {
    id: "q1",
    boxes: [{
      bare: true,
      steps: ["Discrete", "Continuous", "Continuous", "Discrete", "Discrete", "Discrete", "Continuous", "Discrete", "Continuous"]
        .map((kind, r) => row(X1, Y1, r, [kind])),
    }],
  },
  {
    id: "q2",
    boxes: [{
      steps: [
        t("**(a)** Pie chart", "shares of a whole"),
        t("**(b)** Stem-and-leaf diagram", "keeps every value"),
        t("**(c)** Bar chart", "compares frequencies"),
        t("**(d)** Broken line graph", "change over time"),
      ],
    }],
  },
  {
    id: "q3",
    links: [
      { key: "mp", color: "amber", note: "most popular → greatest frequency", q: ["the most popular"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          table({
            side: 0,
            byRow: true,
            rows: [
              ["Lunch box", "Tally", "Frequency"],
              ...[["Beef", 6], ["Chicken", 10], ["Fish", 9], ["Pork", 11], ["Vegetable", 4]].map(([name, f]) => [name, tally(f), `$${f}$`]),
              ["", "Total", "$40$"],
            ],
          }),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("[[mp|Pork]] lunch box is the most popular in S1A.", "frequency 11"),
        ],
      },
    ],
  },
  {
    id: "q4",
    links: [
      { key: "hi", color: "pink", note: "tallest bar: class mark 8.7", q: ["highest frequency?"] },
      { key: "ns", color: "amber", note: "8.45 m or longer: last 3 bars", q: ["not shorter than 8.45 m?"] },
    ],
    boxes: [{
      steps: [
        t("**(a)** [[hi|$8.5$ m $-$ $8.9$ m]]"),
        t("**(b)** Number of athletes"),
        m(`= ${L("ns", "7 + 3 + 2")}`),
        m(`= ${U("12")}`),
      ],
    }],
  },

  /* ---------- Statistical charts (pages 2–5) ---------- */
  {
    id: "q5",
    links: [
      { key: "x", color: "amber", note: "three leaves 0 on stem 5", q: ["3 elderly who swim for 50 minutes"] },
      { key: "d", color: "blue", note: "last leaf − first leaf", q: ["the longest swimming time and the shortest swimming time?"] },
    ],
    boxes: [{
      w: 250,
      steps: [
        h("(a)"),
        t("$\\because$ $3$ elderly swim for $50$ minutes that day."),
        m(`\\therefore\\ ${L("x", "x = 0")}`),
        h("(b)"),
        t("Difference between the longest and the shortest swimming time"),
        m(`= ${L("d", "(75 - 30)")}\\text{ min}`),
        m(`= ${U("45\\text{ min}")}`),
      ],
    }],
  },
  {
    id: "q6",
    links: [
      { key: "lo", color: "pink", note: "the lowest point", q: ["the least number of tourists?"] },
      { key: "dr", color: "amber", note: "the only segment that goes down steeply", q: ["the largest drop"] },
    ],
    boxes: [{
      w: 262,
      steps: [
        h("(a)"),
        t("$680\\,000$ tourists visited country $A$ in $2018$.", "68 ten thousand"),
        h("(b)"),
        t("Country $A$ had the least number of tourists in [[lo|$2017$]]."),
        t("The number of tourists in that year was $440\\,000$."),
        h("(c)"),
        t("The largest drop was between [[dr|$2019$ and $2020$]]."),
        t("The drop"),
        m("= 770\\,000 - 580\\,000"),
        m(`= ${U("190\\,000")}`),
      ],
    }],
  },
  {
    id: "q7",
    links: [
      { key: "h", color: "pink", note: "horror: one fifth of the circle", q: ["of the students"] },
      { key: "r", color: "blue", note: "romance: 90°, 15 students", q: ["15 students chose romance films"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          m(`x = 360^\\circ \\times ${L("h", "\\dfrac{1}{5}")}`),
          m(`= ${U("72^\\circ")}`),
          h("(b)(i)"),
          t("Let $y$ be the total number of students."),
          m(`y \\times \\dfrac{90^\\circ}{360^\\circ} = ${L("r", "15")}`),
          m("y = 60"),
          t("$\\therefore$ There are $60$ students in the group."),
        ],
      },
      {
        steps: [
          h("(b)(ii)"),
          t("Angle of the sector for comedy"),
          m("= 360^\\circ - 18^\\circ - 72^\\circ - 72^\\circ - 90^\\circ", "∠s at a pt."),
          m("= 108^\\circ"),
          t("Number of students who chose comedy"),
          m("= 60 \\times \\dfrac{108^\\circ}{360^\\circ}"),
          m(`= ${U("18")}`),
        ],
      },
    ],
  },
  {
    id: "q8",
    links: [
      { key: "mp", color: "amber", note: "most popular → the tallest bar", q: ["the most popular sport"] },
    ],
    boxes: [
      {
        steps: [
          layer8(text(6, 9, "(a)", { anchor: "start", bold: true }) + axes({
            ox: B8.ox,
            oy: B8.oy,
            xEnd: B8.w - 4,
            yTop: 30,
            title: "Favourite sports of 100 S1 students",
            titleAt: [(B8.ox + B8.w) / 2, 12],
            xTitle: "Sport",
            yTitle: "Frequency",
            xTicks: SPORTS.map(([label], k) => ({ at: bx8(k) + B8.bar / 2, label, tick: false })),
            yTicks: [10, 20, 30].map((v) => ({ at: B8.oy - v * B8.unit, label: String(v) })),
            size: 8.5,
          }), false, "(a) Bar chart. Axes: Sport against Frequency"),
          layer8(SPORTS.map(([, f], k) => rect(bx8(k), B8.oy - f * B8.unit, B8.bar, f * B8.unit, { fill: DATA, opacity: 0.75 })
            + text(bx8(k) + B8.bar / 2, B8.oy - f * B8.unit - 3, f, { size: 8.5 })).join(""), true, "Bars: Football 24, Basketball 28, Badminton 20, Tennis 12, Table tennis 16"),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("[[mp|Basketball]] is the most popular sport among these students.", "frequency 28"),
        ],
      },
    ],
  },
  {
    id: "q9",
    with: ["q9p"],
    boxes: [{
      bare: true,
      steps: [
        row(X9, Y9, 0, [null, null, "$144^\\circ$"]),
        row(X9, Y9, 1, [null, null, "$108^\\circ$"]),
        row(X9, Y9, 2, [null, null, "$108^\\circ$"]),
        row(X9, Y9, 3, ["$20$", null, "$360^\\circ$"]),
      ],
    }],
  },
  {
    id: "q9p",
    ctlOf: "q9",
    boxes: [{
      bare: true,
      steps: [
        slice(0, 144, "Gold", "144°", true),
        slice(144, 252, "Silver", "108°"),
        slice(252, 360, "Bronze", "108°"),
      ],
    }],
  },
  {
    id: "q10",
    links: [
      { key: "e", color: "pink", note: "halfway between 2012 and 2016", q: ["in 2014."] },
      { key: "i", color: "amber", note: "read 2008 and 2020", q: ["from 2008 to 2020."] },
    ],
    boxes: [{
      w: 224,
      steps: [
        h("(a)"),
        t("The population of the country increased steadily from $2004$ to $2020$."),
        h("(b)"),
        t("The population in $2014$ was about [[e|$5.35$ million]]."),
        h("(c)"),
        t("Increase in the population"),
        m(`= ${L("i", "(5.7 - 4.9)")}\\text{ million}`),
        m(`= ${U("0.8\\text{ million}")}`),
        h("(d)"),
        t("The population of the country will most likely keep increasing in $2024$."),
      ],
    }],
  },
  {
    id: "q11",
    links: [
      { key: "k", color: "blue", note: "1 h – 3 h: 120°, 600 teenagers", q: ["600 teenagers spent 1 h – 3 h"] },
    ],
    boxes: [{
      w: 268,
      steps: [
        h("(a)"),
        m("5^\\circ + 10^\\circ + x + 2x + 120^\\circ = 360^\\circ", "∠s at a pt."),
        m("3x = 225^\\circ"),
        m(`x = ${U("75^\\circ")}`),
        h("(b)(i)"),
        t("Let $y$ be the number of teenagers in the group."),
        m(`y \\times \\dfrac{120^\\circ}{360^\\circ} = ${L("k", "600")}`),
        m("y = 1\\,800"),
        t("$\\therefore$ There are $1\\,800$ teenagers in the group."),
        h("(b)(ii)"),
        t("Number of teenagers who spent $7$ h $-$ $9$ h"),
        m("= 1\\,800 \\times \\dfrac{75^\\circ}{360^\\circ}"),
        m("= 375"),
        t("Difference"),
        m("= 600 - 375"),
        m(`= ${U("225")}`),
      ],
    }],
  },

  /* ---------- Further questions (pages 6–8) ---------- */
  {
    id: "q12",
    links: [
      { key: "n", color: "pink", note: "bars, left axis: the tallest bar", q: ["number of air conditioners sold the highest?"] },
      { key: "p", color: "blue", note: "broken line, right axis: its lowest point", q: ["average price of air conditioners the lowest?"] },
      { key: "c", color: "amber", note: "income = average price × number sold", q: ["the income from selling air conditioners was the highest in the 3rd quarter"] },
    ],
    boxes: [
      {
        w: 200,
        steps: [
          h("(a)"),
          t("The number of air conditioners sold was the highest in the [[n|2nd quarter]]."),
          t("The average price in that quarter was $\\$4\\,000$."),
          h("(b)"),
          t("The average price was the lowest in the [[p|1st quarter]]."),
          t("Difference in price"),
          m("= \\$(4\\,200 - 3\\,200)"),
          m(`= ${U("\\$1\\,000")}`),
        ],
      },
      {
        w: 264,
        steps: [
          h("(c)"),
          t("Income in the 1st quarter $= \\$3\\,200 \\times 380 = \\$1\\,216\\,000$"),
          t("Income in the 2nd quarter $= \\$4\\,000 \\times 400 = \\$1\\,600\\,000$"),
          t("Income in the 3rd quarter $= \\$4\\,200 \\times 340 = \\$1\\,428\\,000$"),
          t("Income in the 4th quarter $= \\$3\\,400 \\times 300 = \\$1\\,020\\,000$"),
          lk("c", t("$\\therefore$ The income was the highest in the 2nd quarter.")),
          t("$\\therefore$ The claim is disagreed."),
        ],
      },
    ],
  },
  {
    id: "q13",
    links: [
      { key: "d", color: "amber", note: "oldest − youngest = 19", q: ["age difference between the oldest performer and the youngest performer is 19."] },
      { key: "o", color: "blue", note: "26, 28, 28 and 31, 36, 36", q: ["older than 25?"] },
    ],
    boxes: [{
      w: 262,
      steps: [
        h("(a)"),
        t("Oldest performer: $30 + b$. Youngest performer: $10 + a$."),
        m(`${L("d", "(30 + b) - (10 + a) = 19")}`),
        m("b - a = -1"),
        t("The leaves are in ascending order, so $a$ is from $0$ to $7$ and $b$ is from $6$ to $9$."),
        t("When $b = 6$, $a = 7$."),
        t("When $b = 7$, $8$ or $9$, $a = 8$, $9$ or $10$, which is impossible."),
        m(`\\therefore\\ ${U("a = 7,\\ b = 6")}`),
        h("(b)"),
        t("Percentage of performers older than $25$"),
        m(`= \\dfrac{${L("o", "3 + 3")}}{12} \\times 100\\%`),
        m(`= ${U("50\\%")}`),
      ],
    }],
  },
  {
    id: "q14",
    links: [
      { key: "s", color: "amber", note: "shorter than 40 s: stem 3", q: ["shorter than 40 s"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          stemLeaf({
            title: "Time taken by team A and team B\nstudents to finish a task",
            stem: "Stem (10 s)",
            leaf: "Leaf (1 s)",
            left: { name: "Team A", rows: [[8, 6, 5, 3, 1], [7, 4, 3, 2], [2]] },
            right: { name: "Team B" },
            rows: [[3, [2, 6, 8]], [4, [1, 4, 5, 8, 9]], [5, [0, 4]]],
          }),
        ],
      },
      {
        w: 236,
        steps: [
          h("(b)"),
          t("Difference between the numbers of students who can enter the next round"),
          m(`= ${L("s", "5 - 3")}`),
          m(`= ${U("2")}`),
          h("(c)"),
          t("More students in team A finish the task in less than $40$ s."),
          t("$\\therefore$ Team A finishes the task faster on the whole."),
        ],
      },
    ],
  },
  {
    id: "q15",
    links: [
      { key: "e", color: "amber", note: "exact values, two groups to compare", q: ["show the exact heights and compare the height distributions"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          lk("e", t("Back-to-back stem-and-leaf diagram")),
        ],
      },
      {
        steps: [
          h("(b)"),
          stemLeaf({
            title: "Heights of the players",
            stem: "Stem (0.1 m)",
            leaf: "Leaf (0.01 m)",
            left: { name: "Team A", rows: [[], [8, 8, 6, 6, 5, 3, 2], [4, 3, 2, 0]] },
            right: { name: "Team B" },
            rows: [[17, [5, 8, 9]], [18, [0, 2, 3, 4, 6, 8]], [19, [0, 2]]],
          }),
          t("More players in team A are taller than $1.85$ m.", "8 against 4"),
          t("$\\therefore$ The players in team A are taller in general."),
        ],
      },
    ],
  },
  {
    id: "q16",
    boxes: [{
      bare: true,
      steps: [
        layer16(axes({
          ox: 2 * G16.px,
          oy: 13 * G16.py,
          xEnd: 13.8 * G16.px,
          yTop: 4.4 * G16.py,
          title: "Numbers of participants of different\nclubs in a school this year",
          titleAt: [G16.w / 2 + 6, 10],
          xTitle: "Club",
          yTitle: "Number of participants",
          yTitleX: -6,
          xTicks: CLUBS.map(([label], k) => ({ at: (3.5 + 3 * k) * G16.px, label, tick: false })),
          yTicks: [10, 20, 30, 40].map((v) => ({ at: y16(v), label: String(v) })),
        }) + key16(5 * G16.px, BLUE, "Boys") + key16(8.5 * G16.px, DATA, "Girls"), false, "Double bar chart. Axes: Club against Number of participants; key: Boys, Girls"),
        layer16(bars16(0, BLUE), true, "Boys: Art 25, Science 30, Chess 20, Reading 16"),
        layer16(bars16(1, DATA), true, "Girls: Art 35, Science 8, Chess 18, Reading 20"),
      ],
    }],
  },
];

export const SOLUTIONS = LIST.map((s) => ({
  ...s,
  boxes: s.boxes.map((b) => ({ ...b, steps: b.bare ? b.steps : align(b.steps) })),
}));
