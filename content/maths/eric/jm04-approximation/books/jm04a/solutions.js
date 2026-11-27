/**
 * Worked solutions for S1 JM04 (A) Approximation and Estimation.
 * Every question has a step-by-step reveal that follows the teacher's red-boxed
 * working in the ANS. The one-number drills (Q1–12, Q19–30) show the answer with
 * the digit that decides it as a side reason.
 * Field reference: docs/02-book-format.md. House style: docs/03-authoring-style.md.
 */

import { m, t, h, L, lk, align, table } from "../../engine/authoring.js";

const U = (s) => `\\underline{\\underline{${s}}}`;

/** A one-number drill: "251 ≈ 250" with the reason beside it. */
const one = (id, from, to, why, rel = "\\approx") => ({ id, boxes: [{ steps: [m(`${from} ${rel} ${U(to)}`, why)] }] });

/** A drill with (a) rounding up and (b) rounding down. */
const upDown = (id, from, up, down) => ({
  id,
  boxes: [{
    steps: [
      m(`\\textbf{(a)}\\enspace ${from} \\approx ${U(up)}`, "round up"),
      m(`\\textbf{(b)}\\enspace ${from} \\approx ${U(down)}`, "round down"),
    ],
  }],
});

/** One revealable row of a printed table: `cells` fill row `r` of the grid `xs` × `ys`. */
const row = (xs, ys, r, cells) => table({ at: { xs, ys: [ys[r], ys[r + 1]] }, rows: [cells] });

/* Q13 grid (page 2): answer columns only, body rows only. */
const X13 = [161.8, 282.3, 402.8, 516.2];
const Y13 = [405.8, 433.2, 460.8, 488.2, 515.7, 543.3];
const R13 = [
  ["$60$", "$58$", "$57.4$"],
  ["$200$", "$200$", "$199.8$"],
  ["$50$", "$48$", "$48.0$"],
  ["$-10\\,110$", "$-10\\,108$", "$-10\\,108.2$"],
  ["$-900$", "$-901$", "$-902.0$"],
];

/* Q31 grid (page 4). */
const X31 = [165.7, 293.3, 435.2, 555.7];
const Y31 = [411.5, 439.0, 466.5, 494.0, 521.5, 549.1];
const R31 = [
  ["$25\\,400$", "$26\\,000$", "$25\\,380$"],
  ["$20\\,200$", "$21\\,000$", "$20\\,160$"],
  ["$817\\,000$", "$820\\,000$", "$817\\,000$"],
  ["$0.209$", "$0.21$", "$0.209\\,2$"],
  ["$0.001\\,60$", "$0.001\\,6$", "$0.001\\,599$"],
];

const LIST = [
  /* ---------- Rounding off, up and down (pages 1–3) ---------- */
  one("q1", "251", "250", "1 < 5: round down"),
  one("q2", "31.07", "31.1", "7 ≥ 5: round up"),
  one("q3", "0.857\\,5", "0.858", "5 ≥ 5: round up"),
  one("q4", "9\\,984", "10\\,000", "9 ≥ 5: round up"),
  one("q5", "40.09", "41", "ones digit + 1"),
  one("q6", "0.057\\,82", "0.058", "3rd d.p. + 1"),
  one("q7", "2.049", "2.1", "1st d.p. + 1"),
  one("q8", "1\\,999", "2\\,000", "tens digit + 1"),
  one("q9", "1\\,000", "1\\,000", "a whole hundred", "="),
  one("q10", "56.789\\,1", "56.78", "drop after 2 d.p."),
  one("q11", "0.024\\,33", "0.0", "drop after 1 d.p."),
  one("q12", "899.899", "899", "drop the decimals"),
  {
    id: "q13",
    boxes: [{ bare: true, steps: R13.map((cells, r) => row(X13, Y13, r, cells)) }],
  },
  {
    id: "q14",
    links: [
      { key: "r", color: "amber", note: "each number → nearest integer", q: ["by rounding off to nearest integer"] },
    ],
    boxes: [{
      steps: [
        m("75.6 + 13.4 + 39.3 + 6.5 + 6.05 + 40.1"),
        m(`${L("r", "\\approx 76 + 13 + 39 + 7 + 6 + 40")}`),
        m(`= ${U("181")}`),
      ],
    }],
  },
  {
    id: "q15",
    links: [
      { key: "r", color: "amber", note: "each number → nearest hundred", q: ["(to the nearest hundred)"] },
    ],
    boxes: [{
      steps: [
        m("1\\,908 + 2\\,579 - 3\\,486 \\div 3\\,546"),
        m(`\\approx ${L("r", "1\\,900 + 2\\,600 - 3\\,500 \\div 3\\,500")}`),
        m("= 4\\,500 - 1", "divide first"),
        m(`= ${U("4\\,499")}`),
      ],
    }],
  },
  {
    id: "q16",
    links: [
      { key: "r", color: "amber", note: "each number → 2 d.p.", q: ["rounding off to 2 decimal places"] },
    ],
    boxes: [{
      steps: [
        m("0.021 + 0.076 + 0.056 + 0.039"),
        m(`${L("r", "\\approx 0.02 + 0.08 + 0.06 + 0.04")}`),
        m(`= ${U("0.2")}`),
      ],
    }],
  },
  {
    id: "q17",
    links: [
      { key: "r", color: "amber", note: "each number → nearest thousand", q: ["(to the nearest thousand)"] },
    ],
    boxes: [{
      steps: [
        m("100\\,058 + 255\\,612 - 302\\,846"),
        m(`\\approx ${L("r", "100\\,000 + 256\\,000 - 303\\,000")}`),
        m(`= ${U("53\\,000")}`),
      ],
    }],
  },
  {
    id: "q18",
    links: [
      { key: "r", color: "amber", note: "round off each mixed number to an integer", q: ["rounding off the numbers in the expressions to the nearest integer"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          m("6\\tfrac{25}{46} + 5\\tfrac{17}{35} - 9\\tfrac{11}{18} + 1\\tfrac{27}{56}"),
          m(`${L("r", "\\approx 7 + 5 - 10 + 1")}`),
          m(`= ${U("3")}`),
        ],
      },
      {
        steps: [
          h("(b)"),
          m("85\\tfrac{1}{3} \\div 4\\tfrac{7}{8} \\times 20\\tfrac{3}{8}"),
          m(`${L("r", "\\approx 85 \\div 5 \\times 20")}`),
          m(`= ${U("340")}`),
        ],
      },
    ],
  },

  /* ---------- Significant figures (pages 3–4) ---------- */
  one("q19", "11\\,054", "10\\,000", "1 < 5: round down"),
  one("q20", "2\\,370", "2\\,400", "7 ≥ 5: round up"),
  one("q21", "408\\,871", "409\\,000", "8 ≥ 5: round up"),
  one("q22", "0.042\\,8", "0.04", "2 < 5: round down"),
  one("q23", "0.301\\,7", "0.30", "1 < 5: round down"),
  one("q24", "0.002\\,959", "0.002\\,96", "9 ≥ 5: round up"),
  upDown("q25", "11\\,054", "20\\,000", "10\\,000"),
  upDown("q26", "2\\,370", "2\\,400", "2\\,300"),
  upDown("q27", "408\\,871", "409\\,000", "408\\,000"),
  upDown("q28", "0.042\\,8", "0.05", "0.04"),
  upDown("q29", "0.301\\,7", "0.31", "0.30"),
  upDown("q30", "0.002\\,959", "0.002\\,96", "0.002\\,95"),
  {
    id: "q31",
    boxes: [{ bare: true, steps: R31.map((cells, r) => row(X31, Y31, r, cells)) }],
  },
  {
    id: "q32",
    links: [
      { key: "d", color: "blue", note: "speed = distance ÷ time", q: ["100 m in 12.8 seconds"] },
      { key: "s", color: "amber", note: "3 sig. fig.", q: ["3 significant figures"] },
    ],
    boxes: [{
      steps: [
        m(`\\text{Speed} = ${L("d", "\\dfrac{100}{12.8}")}\\text{ m/s}`),
        m("= 7.8125\\text{ m/s}"),
        m(`= ${U("7.81\\text{ m/s}")}\\ ${L("s", "\\text{(cor. to 3 sig. fig.)}")}`),
      ],
    }],
  },
  {
    id: "q33",
    links: [
      { key: "m", color: "blue", note: "the 4 marks", q: ["72, 81, 71, 77"] },
      { key: "a", color: "purple", note: "average mark asked", q: ["Find the average mark"] },
      { key: "s", color: "amber", note: "3 sig. fig.", q: ["correct to 3 significant figures"] },
    ],
    boxes: [{
      steps: [
        t("[[a|Average mark]]"),
        m(`= \\dfrac{${L("m", "72 + 81 + 71 + 77")}}{4}`),
        m("= 75.25"),
        m(`= ${U("75.3")}\\ ${L("s", "\\text{(cor. to 3 sig. fig.)}")}`),
      ],
    }],
  },

  /* ---------- Level 2 (pages 5–6) ---------- */
  {
    id: "q34",
    links: [
      { key: "u", color: "pink", note: "round up to the nearest hundred", q: ["rounding up each number to"] },
      { key: "d", color: "blue", note: "round down to the nearest hundred", q: ["rounding down each number to"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          m("(347.83 - 192.56) \\times 300.9"),
          m(`\\approx ${L("u", "(400 - 200) \\times 400")}`),
          m("= 200 \\times 400"),
          m(`= ${U("80\\,000")}`),
        ],
      },
      {
        steps: [
          h("(b)"),
          m("(347.83 - 192.56) \\times 300.9"),
          m(`\\approx ${L("d", "(300 - 100) \\times 300")}`),
          m("= 200 \\times 300"),
          m(`= ${U("60\\,000")}`),
        ],
      },
    ],
  },
  {
    id: "q35",
    links: [
      { key: "u", color: "pink", note: "round up to 2 sig. fig.", q: ["rounding up each number to"] },
      { key: "d", color: "blue", note: "round down to 2 sig. fig.", q: ["rounding down each number to"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          m("569.46 + 1107.84 \\div 112.03 - 153.21"),
          m(`${L("u", "\\approx 570 + 1200 \\div 120 - 160")}`),
          m("= 570 + 10 - 160"),
          m(`= ${U("420")}`),
        ],
      },
      {
        steps: [
          h("(b)"),
          m("569.46 + 1107.84 \\div 112.03 - 153.21"),
          m(`${L("d", "\\approx 560 + 1100 \\div 110 - 150")}`),
          m("= 560 + 10 - 150"),
          m(`= ${U("420")}`),
        ],
      },
    ],
  },
  {
    id: "q36",
    links: [
      { key: "b", color: "blue", note: "beans ÷ beans used per day", q: ["99.8 kg of coffee beans. If 5.3 kg of coffee beans is consumed per day"] },
      { key: "r", color: "amber", note: "each number → nearest kg", q: ["numbers to the nearest kg"] },
    ],
    boxes: [{
      steps: [
        t("The required number of days"),
        m(`= ${L("b", "\\dfrac{99.8}{5.3}")}`),
        m(`\\approx ${L("r", "\\dfrac{100}{5}")}`),
        m(`= ${U("20")}`),
      ],
    }],
  },
  {
    id: "q37",
    links: [
      { key: "l", color: "blue", note: "the 4 lengths", q: ["253 cm, 148 cm, 261 cm and 137 cm"] },
      { key: "r", color: "amber", note: "each length → nearest 10 cm", q: ["correct to the nearest 10 cm"] },
      { key: "a", color: "purple", note: "average length asked", q: ["Estimate the average length"] },
    ],
    boxes: [{
      steps: [
        t("[[a|Average length of the 4 ropes]]"),
        m(`= \\dfrac{${L("l", "253 + 148 + 261 + 137")}}{4}\\text{ cm}`),
        m(`${L("r", "\\approx \\dfrac{250 + 150 + 260 + 140}{4}")}\\text{ cm}`),
        m("= \\dfrac{800}{4}\\text{ cm}"),
        m(`= ${U("200\\text{ cm}")}`),
      ],
    }],
  },
  {
    id: "q38",
    links: [
      { key: "l", color: "pink", note: "at least 59 120 people → take a larger number", q: ["not less than 59 120 people"] },
      { key: "h", color: "amber", note: "half of the food", q: ["half of the"] },
    ],
    boxes: [{
      steps: [
        t("By taking a [[l|**larger** approximation]] of the number of people suffering from the disaster, we have:"),
        t("Estimated amount of food that should be prepared"),
        m(`= 59\\,120 \\times 10 \\times ${L("h", "\\dfrac{1}{2}")}\\text{ kg}`),
        m("\\approx 60\\,000 \\times 10 \\times \\dfrac{1}{2}\\text{ kg}"),
        m(`= ${U("300\\,000\\text{ kg}")}`),
      ],
    }],
  },
  {
    id: "q39",
    links: [
      { key: "s", color: "green", note: "6 × \\$2.6 and 5 × \\$3.7", q: ["6 $2.6-stamp and 5 $3.7-stamp"] },
      { key: "u", color: "pink", note: "round up → upper estimate", q: ["rounding up the value of each stamp"] },
      { key: "d", color: "blue", note: "round down → lower estimate", q: ["rounding down the value of each stamp"] },
      { key: "m", color: "amber", note: "money he has: \\$40", q: ["Ivan has $40"] },
    ],
    boxes: [
      {
        steps: [
          h("(a) (i)"),
          t("Total amount Ivan has to pay"),
          m(`= \\$(${L("s", "2.6 \\times 6 + 3.7 \\times 5")})`),
          m(`${L("u", "\\approx \\$(3 \\times 6 + 4 \\times 5)")}`),
          m(`= ${U("\\$38")}`),
        ],
      },
      {
        steps: [
          h("(ii)"),
          t("Total amount Ivan has to pay"),
          m("= \\$(2.6 \\times 6 + 3.7 \\times 5)"),
          m(`${L("d", "\\approx \\$(2 \\times 6 + 3 \\times 5)")}`),
          m(`= ${U("\\$27")}`),
        ],
      },
      {
        w: 180,
        steps: [
          h("(b)"),
          t("From the result of (a)(i), the total amount is **at most** $\\$38$."),
          t(`$\\because\\ \\$38 < ${L("m", "\\$40")}$`),
          t("$\\therefore$ Ivan has enough money to buy the stamps."),
        ],
      },
    ],
  },
  {
    id: "q40",
    links: [
      { key: "p", color: "green", note: "the 3 prices", q: ["$188, $95 and $214"] },
      { key: "u", color: "pink", note: "round up → upper estimate", q: ["rounding up the price of each item"] },
      { key: "d", color: "blue", note: "round down → lower estimate", q: ["rounding down the price of each item"] },
      { key: "t", color: "amber", note: "\\$450 or above → discount", q: ["$450 or above"] },
    ],
    boxes: [
      {
        steps: [
          h("(a) (i)"),
          t("Total amount Kate has to pay"),
          m(`= \\$(${L("p", "188 + 95 + 214")})`),
          m(`${L("u", "\\approx \\$(190 + 100 + 220)")}`),
          m(`= ${U("\\$510")}`),
        ],
      },
      {
        steps: [
          h("(ii)"),
          t("Total amount Kate has to pay"),
          m("= \\$(188 + 95 + 214)"),
          m(`${L("d", "\\approx \\$(180 + 90 + 210)")}`),
          m(`= ${U("\\$480")}`),
        ],
      },
      {
        w: 178,
        steps: [
          h("(b)"),
          t("From the result of (a)(ii), the total amount is **at least** $\\$480$."),
          t(`$\\because\\ \\$480 > ${L("t", "\\$450")}$`),
          t("$\\therefore$ Kate can enjoy the $5\\%$ discount."),
        ],
      },
    ],
  },

  /* ---------- Challenging questions (page 7) ---------- */
  {
    id: "q41",
    links: [
      { key: "m", color: "amber", note: "money he has: \\$300", q: ["Bobby has $300"] },
      { key: "t", color: "green", note: "5 × \\$50 = \\$250, 6 × \\$50 = \\$300", q: ["every purchase of $50"] },
      { key: "c", color: "blue", note: "the claim: 5 attempts", q: ["he will earn 5 attempts"] },
    ],
    boxes: [
      {
        w: 226,
        steps: [
          h("(a)"),
          t("By **rounding up** the unit price of each item to the nearest dollar,"),
          t("total amount to be paid"),
          m("= \\$(43.1 \\times 2 + 28.7 \\times 5 + 15.3 \\times 4)"),
          m("\\approx \\$(44 \\times 2 + 29 \\times 5 + 16 \\times 4)"),
          m("= \\$297"),
          t("$\\therefore$ The total amount to be paid is **at most** $\\$297$."),
          t(`$\\because\\ \\$297 < ${L("m", "\\$300")}$`),
          t("$\\therefore$ Bobby has enough money to buy all the items."),
        ],
      },
      {
        w: 236,
        steps: [
          h("(b)"),
          t("By **rounding down** the unit price of each item to the nearest dollar,"),
          t("total amount to be paid"),
          m("= \\$(43.1 \\times 2 + 28.7 \\times 5 + 15.3 \\times 4)"),
          m("\\approx \\$(43 \\times 2 + 28 \\times 5 + 15 \\times 4)"),
          m("= \\$286"),
          t("In addition to the result of (a), the total amount to be paid is **at least** $\\$286$ and **at most** $\\$297$,"),
          lk("t", t("i.e. more than $\\$250$ but less than $\\$300$.")),
          lk("c", t("$\\therefore$ Bobby will earn $5$ attempts for this purchase.")),
          t("$\\therefore$ Bobby's claim is agreed."),
        ],
      },
    ],
  },
  {
    id: "q42",
    links: [
      { key: "r", color: "amber", note: "each price → nearest dollar", q: ["rounding off the price of each type of packing to the nearest dollar"] },
      { key: "g", color: "blue", note: "at least 320 candies", q: ["320 guests"] },
      { key: "c", color: "green", note: "pay as little as possible", q: ["the cost is the minimum"] },
    ],
    boxes: [
      {
        w: 150,
        steps: [
          t("**(a)** For the regular packing, the price of one candy"),
          m("= \\$\\dfrac{19.9}{50}"),
          m(`\\approx ${L("r", "\\$\\dfrac{20}{50}")}`),
          m("= \\$0.4"),
        ],
      },
      {
        w: 150,
        steps: [
          t("For the family packing, the price of one candy"),
          m("= \\$\\dfrac{35.8}{100}"),
          m("\\approx \\$\\dfrac{36}{100}"),
          m("= \\$0.36"),
        ],
      },
      {
        w: 150,
        steps: [
          t("For the party packing, the price of one candy"),
          m("= \\$\\dfrac{94.9}{250}"),
          m("\\approx \\$\\dfrac{95}{250}"),
          m("= \\$0.38"),
          t("$\\therefore$ Family packing is the most economical."),
        ],
      },
      {
        w: 228,
        steps: [
          t("**(b)** From (a), family packing is the most economical and we have to check if the total price of 1 regular packing and 2 family packings is less than the price of 1 party packing."),
          t("Total price of 1 regular packing and 2 family packings"),
          m("= \\$(19.9 + 35.8 \\times 2)"),
          m("\\approx \\$(20 + 36 \\times 2)"),
          m("= \\$92"),
          m("< \\$94.9"),
        ],
      },
      {
        w: 232,
        steps: [
          t("$\\therefore$ For the first $250$ candies, Ricky should buy 1 regular packing and 2 family packings instead of 1 party packing."),
          lk("g", t("For the remaining candies, Ricky should buy one more family packing instead of 2 regular packings.")),
          lk("c", t("$\\therefore$ Ricky should buy **3 family packings and 1 regular packing** in total.")),
        ],
      },
    ],
  },
];

export const SOLUTIONS = LIST.map((s) => ({
  ...s,
  boxes: s.boxes.map((b) => ({ ...b, steps: b.bare ? b.steps : align(b.steps) })),
}));
