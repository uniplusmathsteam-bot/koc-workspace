/**
 * Worked solutions for S1 JM04 (B) Approximation and Estimation.
 * Every question has a step-by-step reveal that follows the teacher's red-boxed
 * working in the ANS. Q22 is printed in four parts, each with its own answer
 * space: q22 is part (a), then q22b, q22c and q22d.
 * Field reference: docs/02-book-format.md. House style: docs/03-authoring-style.md.
 */

import { m, t, h, L, lk, align } from "../../engine/authoring.js";

const U = (s) => `\\underline{\\underline{${s}}}`;
const DIGITS = "$0, 1, 2, 3, 4, 5, 6, 7, 8$ and $9$";

const LIST = [
  {
    id: "q1",
    boxes: [{
      steps: [
        m(`\\textbf{(a)}\\enspace 9753.2468 = ${U("9800")}\\ \\text{(cor. to the nearest hundred)}`),
        m(`\\textbf{(b)}\\enspace 9753.2468 \\approx ${U("9753.25")}`, "add 1 to the 2nd d.p."),
        m(`\\textbf{(c)}\\enspace 9753.2468 \\approx ${U("9700")}`, "keep 9 7, then zeros"),
      ],
    }],
  },
  {
    id: "q2",
    links: [
      { key: "r", color: "amber", note: "each number → nearest 1000", q: ["rounding off each of the numbers to the nearest 1000"] },
      { key: "n", color: "green", note: "the 4 numbers", q: ["13859, 84204, 52057 and 36693"] },
    ],
    boxes: [{
      steps: [
        m(`\\text{Total number of visitors} = ${L("n", "13\\,859 + 84\\,204 + 52\\,057 + 36\\,693")}`),
        m(`\\approx ${L("r", "14\\,000 + 84\\,000 + 52\\,000 + 37\\,000")}`),
        m(`= ${U("187\\,000")}`),
      ],
    }],
  },
  {
    id: "q3",
    links: [
      { key: "u", color: "pink", note: "round up → upper estimate", q: ["rounding up the price of each box of puzzle"] },
      { key: "m", color: "amber", note: "money the club has: \\$420", q: ["the club has $420"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          t("Total cost of the 11 boxes of puzzles"),
          m("= \\$34.6 \\times 11"),
          m(`\\approx ${L("u", "\\$35 \\times 11")}`),
          m(`= ${U("\\$385")}`),
        ],
      },
      {
        w: 250,
        steps: [
          h("(b)"),
          t("From the result of (a), the total cost is **at most** $\\$385$."),
          t(`$\\because\\ ${L("m", "\\$420")} > \\$385$`),
          t("$\\therefore$ The club has enough money to buy 11 boxes of puzzles."),
        ],
      },
    ],
  },
  {
    id: "q4",
    links: [
      { key: "d", color: "green", note: "the 4 donations", q: ["5214 4836 6015 5688"] },
      { key: "r", color: "blue", note: "round down → lower estimate", q: ["rounding down each of the donations to the nearest hundred"] },
      { key: "c", color: "amber", note: "costs \\$21 000", q: ["costs $21000"] },
    ],
    boxes: [
      {
        w: 180,
        steps: [
          h("(a)"),
          t("Total amount of donations collected"),
          m(`= \\$(${L("d", "5214 + 4836 + 6015 + 5688")})`),
          m(`${L("r", "\\approx \\$(5200 + 4800 + 6000 + 5600)")}`),
          m(`= ${U("\\$21\\,600")}`),
        ],
      },
      {
        w: 270,
        steps: [
          h("(b)"),
          t("From the result of (a), the total amount of donations is **at least** $\\$21\\,600$."),
          t(`$\\because\\ \\$21\\,600 > ${L("c", "\\$21\\,000")}$`),
          t("$\\therefore$ The total amount of donations is enough to buy medical equipment which costs $\\$21\\,000$."),
        ],
      },
    ],
  },
  {
    id: "q5",
    links: [
      { key: "p", color: "green", note: "15 × \\$8.2 and 10 × \\$11.8", q: ["15 bottles of beer and 10 bottles of apple juice"] },
      { key: "r", color: "amber", note: "each price → nearest dollar", q: ["rounding off each of the prices of the drinks to the nearest dollar"] },
    ],
    boxes: [{
      steps: [
        m(`\\text{Total amount to be paid} = \\$(${L("p", "8.2 \\times 15 + 11.8 \\times 10")})`),
        m(`\\approx ${L("r", "\\$(8 \\times 15 + 12 \\times 10)")}`),
        m("= \\$(120 + 120)"),
        m(`= ${U("\\$240")}`),
      ],
    }],
  },
  {
    id: "q6",
    links: [
      { key: "w", color: "blue", note: "load ÷ weight of one machine", q: ["maximum load of 2200 kg"] },
      { key: "r", color: "amber", note: "24.8 → 2 sig. fig.", q: ["rounding off the weight of each machine to 2 significant figures"] },
    ],
    boxes: [{
      steps: [
        t("Maximum number of machines the lorry can carry"),
        m(`= ${L("w", "\\dfrac{2200}{24.8}")}`),
        m(`\\approx \\dfrac{2200}{${L("r", "25")}}`),
        m(`= ${U("88")}`),
      ],
    }],
  },
  {
    id: "q7",
    links: [
      { key: "s", color: "blue", note: "70% of the students", q: ["70% of them wear glasses"] },
      { key: "r", color: "amber", note: "652 → nearest hundred", q: ["rounding off the total number of students to the nearest hundred"] },
    ],
    boxes: [{
      steps: [
        t("Number of students who wear glasses"),
        m(`= 652 \\times ${L("s", "70\\%")}`),
        m(`\\approx ${L("r", "700")} \\times 70\\%`),
        m(`= ${U("490")}`),
      ],
    }],
  },
  {
    id: "q8",
    links: [
      { key: "n", color: "blue", note: "5 balls → 5 times the weight", q: ["5 identical steel balls"] },
      { key: "s", color: "amber", note: "4 sig. fig.", q: ["4 significant figures"] },
    ],
    boxes: [{
      steps: [
        t("Weight of the large steel ball"),
        m(`= ${L("n", "5.417 \\times 5")}\\text{ kg}`),
        m("= 27.085\\text{ kg}"),
        m(`= ${U("27.09\\text{ kg}")}\\ ${L("s", "\\text{(cor. to 4 sig. fig.)}")}`),
      ],
    }],
  },
  {
    id: "q9",
    links: [
      { key: "y", color: "blue", note: "3 years = 3 × 12 months", q: ["3 years"] },
      { key: "s", color: "amber", note: "2 sig. fig.", q: ["2 significant figures"] },
    ],
    boxes: [{
      steps: [
        t("Total amount that she invests in the stock in 3 years"),
        m(`= \\$3869 \\times ${L("y", "3 \\times 12")}`),
        m("= \\$139\\,284"),
        m(`= ${U("\\$140\\,000")}\\ ${L("s", "\\text{(cor. to 2 sig. fig.)}")}`),
      ],
    }],
  },
  {
    id: "q10",
    links: [
      { key: "a", color: "amber", note: "3 sig. fig.", q: ["3 significant figures"] },
      { key: "b", color: "pink", note: "4 sig. fig.", q: ["4 significant figures"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          m("23.93\\text{ h} = 23.93 \\times 60\\text{ min}"),
          m("= 1435.8\\text{ min}"),
          m(`= ${U("1440\\text{ min}")}\\ ${L("a", "\\text{(cor. to 3 sig. fig.)}")}`),
        ],
      },
      {
        steps: [
          h("(b)"),
          m("23.93\\text{ h} = 23.93 \\times 60 \\times 60\\text{ s}"),
          m("= 86\\,148\\text{ s}"),
          m(`= ${U("86\\,150\\text{ s}")}\\ ${L("b", "\\text{(cor. to 4 sig. fig.)}")}`),
        ],
      },
    ],
  },
  {
    id: "q11",
    links: [
      { key: "g", color: "pink", note: "greater than 230?", q: ["greater than 230"] },
      { key: "l", color: "blue", note: "less than 290?", q: ["less than 290"] },
    ],
    boxes: [
      {
        w: 240,
        steps: [
          h("(a)"),
          t("By **rounding down** each number to the nearest ten,"),
          m("25.9 + 68.1 + 74.2 + 53.9 + 41.8"),
          m("\\approx 20 + 60 + 70 + 50 + 40"),
          m("= 240"),
          m(`${L("g", "> 230")}`),
          t("$\\therefore$ The result is greater than $230$."),
        ],
      },
      {
        w: 228,
        steps: [
          h("(b)"),
          t("By **rounding up** each number to the nearest ten,"),
          m("25.9 + 68.1 + 74.2 + 53.9 + 41.8"),
          m("\\approx 30 + 70 + 80 + 60 + 50"),
          m(`= ${L("l", "290")}`),
          t("$\\therefore$ The result is less than $290$."),
        ],
      },
    ],
  },
  {
    id: "q12",
    links: [
      { key: "r", color: "pink", note: "round up → upper estimate", q: ["rounding up each number to 3 significant figures"] },
      { key: "t", color: "amber", note: "more than 830 000?", q: ["exceeds 830000"] },
    ],
    boxes: [{
      steps: [
        t("Total number of visitors"),
        m("= 186\\,221 + 114\\,448 + 135\\,570 + 199\\,711 + 184\\,122"),
        m(`\\approx ${L("r", "187\\,000 + 115\\,000 + 136\\,000 + 200\\,000 + 185\\,000")}`),
        m("= 823\\,000"),
        m(`${L("t", "< 830\\,000")}`),
        t("$\\therefore$ The total number of visitors to the museum from January to May does not exceed $830\\,000$."),
      ],
    }],
  },
  {
    id: "q13",
    links: [
      { key: "t", color: "amber", note: "at least \\$7000 → free delivery", q: ["at least $7000"] },
      { key: "c", color: "pink", note: "3 chairs at \\$748.9", q: ["3 chairs at $748.9 each"] },
      { key: "b", color: "blue", note: "2 tables at \\$2316.2", q: ["2 tables at $2316.2 each"] },
      { key: "a", color: "purple", note: "round up: is even the upper estimate enough?", q: ["Give a suitable approximation"] },
    ],
    boxes: [{
      steps: [
        t("By [[a|**rounding up** the price of each item]] to the nearest $\\$10$,"),
        m(`\\text{total amount} = \\$(${L("c", "748.9 \\times 3")} + ${L("b", "2316.2 \\times 2")})`),
        m("\\approx \\$(750 \\times 3 + 2320 \\times 2)"),
        m("= \\$6890"),
        t(`$\\because\\ \\$6890 < ${L("t", "\\$7000")}$`),
        t("$\\therefore$ Daniel cannot enjoy free delivery service."),
      ],
    }],
  },
  {
    id: "q14",
    links: [
      { key: "u", color: "pink", note: "round up each price", q: ["rounding up the price of each gift to the nearest dollar"] },
      { key: "d", color: "blue", note: "round down each price", q: ["rounding down the price of each gift to the nearest dollar"] },
      { key: "m", color: "amber", note: "David has \\$500", q: ["If David has $500"] },
    ],
    boxes: [
      {
        steps: [
          h("(a) (i)"),
          m("\\text{Total amount} = \\$(53.7 + 96.4 + 55.7 + 63.1 + 137.8 + 102.9)"),
          m(`\\approx ${L("u", "\\$(54 + 97 + 56 + 64 + 138 + 103)")}`),
          m(`= ${U("\\$512")}`),
        ],
      },
      {
        steps: [
          h("(ii)"),
          m("\\text{Total amount} = \\$(53.7 + 96.4 + 55.7 + 63.1 + 137.8 + 102.9)"),
          m(`\\approx ${L("d", "\\$(53 + 96 + 55 + 63 + 137 + 102)")}`),
          m(`= ${U("\\$506")}`),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("From the result of (a)(ii), the total amount is **at least** $\\$506$."),
          t(`$\\because\\ \\$506 > ${L("m", "\\$500")}$`),
          t("$\\therefore$ David does not have enough money to buy all the items."),
        ],
      },
    ],
  },
  {
    id: "q15",
    links: [
      { key: "n", color: "blue", note: "from 65 000 to 68 402", q: ["from 65000 to 68402"] },
      { key: "s", color: "amber", note: "2 sig. fig.", q: ["2 significant figures"] },
    ],
    boxes: [{
      steps: [
        m(`\\text{Percentage increase} = \\dfrac{${L("n", "68\\,402 - 65\\,000")}}{65\\,000} \\times 100\\%`),
        m("= \\dfrac{3402}{65\\,000} \\times 100\\%"),
        m("= 5.23...\\%"),
        m(`= ${U("5.2\\%")}\\ ${L("s", "\\text{(cor. to 2 sig. fig.)}")}`),
      ],
    }],
  },
  {
    id: "q16",
    links: [
      { key: "m", color: "amber", note: "has \\$120: enough?", q: ["If Mrs. Ma has $120"] },
      { key: "x", color: "green", note: "exceeds \\$100 → ticket", q: ["exceeds $100"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          t("By **rounding up** the price of each item to the nearest dollar,"),
          t("total price"),
          m("= \\$(15.8 + 14.2 + 38.6 + 30.8 + 8.5)"),
          m("\\approx \\$(16 + 15 + 39 + 31 + 9)"),
          m("= \\$110"),
          t(`$\\because\\ \\$110 < ${L("m", "\\$120")}$`),
          t("$\\therefore$ Mrs Ma has enough money to buy all the items."),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("By **rounding down** the price of each item to the nearest dollar,"),
          t("total price"),
          m("= \\$(15.8 + 14.2 + 38.6 + 30.8 + 8.5)"),
          m("\\approx \\$(15 + 14 + 38 + 30 + 8)"),
          m("= \\$105"),
          t(`$\\because\\ \\$105 > ${L("x", "\\$100")}$`),
          t("$\\therefore$ Mrs Ma can get a lucky draw ticket."),
        ],
      },
    ],
  },
  {
    id: "q17",
    links: [
      { key: "p", color: "blue", note: "a square has 4 equal sides", q: ["perimeter of a square board is 2.4169 m"] },
      { key: "s", color: "amber", note: "2 sig. fig.", q: ["2 significant figures"] },
      { key: "a", color: "purple", note: "use 0.60 m from (a)", q: ["approximate value in (a)"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          t("Length of a side of the square board"),
          m(`= ${L("p", "\\dfrac{2.4169}{4}")}\\text{ m}`),
          m("= 0.604\\,225\\text{ m}"),
          m(`\\approx ${U("0.60\\text{ m}")}\\ ${L("s", "\\text{(cor. to 2 sig. fig.)}")}`),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("The required number of photos"),
          m(`\\approx ${L("a", "\\dfrac{0.6\\text{ m}}{15\\text{ cm}} \\times \\dfrac{0.6\\text{ m}}{10\\text{ cm}}")}`),
          m("= \\dfrac{60\\text{ cm}}{15\\text{ cm}} \\times \\dfrac{60\\text{ cm}}{10\\text{ cm}}", "0.6 m = 60 cm"),
          m("= 4 \\times 6"),
          m(`= ${U("24")}`),
        ],
      },
    ],
  },
  {
    id: "q18",
    links: [
      { key: "a", color: "amber", note: "4 sig. fig. → 20 200", q: ["rounded off to 4 significant figures"] },
      { key: "f", color: "pink", note: "the claim: greatest is 20 204", q: ["greatest possible value of x is 20204"] },
      { key: "w", color: "blue", note: "3 sig. fig. → 20 200", q: ["rounded off to 3 significant figures to 20200"] },
    ],
    boxes: [{
      steps: [
        lk("a", t(`**(a)** The least possible value of $x$ is $${U("20\\,195")}$.`)),
        lk("f", t("**(b)** $x$ can be a decimal greater than $20\\,204$ as long as it is less than $20\\,205$.")),
        t("$\\therefore$ Flora's claim is disagreed."),
        lk("w", t("**(c)** The least possible value of $y$ is $20\\,150$.")),
        t("$\\because\\ 20\\,150 < 20\\,195$"),
        t("$\\therefore$ Wendy's claim is agreed."),
      ],
    }],
  },
  {
    id: "q19",
    links: [
      { key: "d", color: "blue", note: "the 5 digits", q: ["digits 0, 0, 2, 4, 9"] },
      { key: "s", color: "amber", note: "1, 2 and 3 sig. fig. all agree", q: ["same result when it is rounded off to 1, 2 or 3 significant figures"] },
    ],
    boxes: [{
      steps: [
        lk("s", t("$\\because$ The number gives the same result when it is rounded off to 1, 2 or 3 significant figures.")),
        t("$\\therefore$ The thousands digit and the hundreds digit are $0$, and the tens digit is less than $5$, namely $2$ or $4$."),
        lk("d", t("$\\therefore$ The possible numbers are $20\\,049$, $40\\,029$, $90\\,024$ and $90\\,042$.")),
        t(`$\\therefore$ There are $${U("4")}$ possible numbers.`),
      ],
    }],
  },
  {
    id: "q20",
    links: [
      { key: "a", color: "pink", note: "38AB49 → 380 000", q: ["38AB49 = 380000"] },
      { key: "b", color: "blue", note: "39CDE51 → 4 000 000", q: ["39CDE51 = 4000000"] },
    ],
    boxes: [
      {
        w: 222,
        steps: [
          h("(a)"),
          t(`$\\because\\ ${L("a", "38A\\,B49 = 380\\,000")}$ (cor. to 2 sig. fig.)`),
          t("$\\therefore$ The possible values of $A$ are $0, 1, 2, 3$ and $4$."),
          t(`The possible values of $B$ are ${DIGITS}.`),
          t(`$\\therefore$ The number of possible six-digit numbers $= 5 \\times 10 = ${U("50")}$`),
        ],
      },
      {
        w: 222,
        steps: [
          h("(b)"),
          t(`$\\because\\ ${L("b", "39C\\,DE51 = 4\\,000\\,000")}$ (cor. to 2 sig. fig.)`),
          t("$\\therefore$ The possible values of $C$ are $5, 6, 7, 8$ and $9$."),
          t(`The possible values of $D$ are ${DIGITS}.`),
          t(`The possible values of $E$ are ${DIGITS}.`),
          t(`$\\therefore$ The number of possible seven-digit numbers $= 5 \\times 10 \\times 10 = ${U("500")}$`),
        ],
      },
    ],
  },

  /* ---------- Challenging questions (pages 7–8) ---------- */
  {
    id: "q21",
    links: [
      { key: "d", color: "blue", note: "round down → shortest time", q: ["rounding down,"] },
      { key: "u", color: "pink", note: "round up → longest time", q: ["rounding up"] },
      { key: "b", color: "amber", note: "2:37 p.m. to 3:15 p.m. is 38 min", q: ["3:15 p.m. and he leaves home at 2:37 p.m."] },
      { key: "w", color: "green", note: "5 min wait", q: ["5 minutes after he arrives at the clinic"] },
      { key: "e", color: "purple", note: "2:37 p.m. to 5:17 p.m.", q: ["5:17 p.m."] },
    ],
    boxes: [
      {
        w: 150,
        steps: [
          h("(a) (i)"),
          t("Time taken"),
          m("= (12.6 + 23.8 + 5.3)\\text{ min}"),
          m(`\\approx ${L("d", "(12 + 23 + 5)\\text{ min}")}`),
          m(`= ${U("40\\text{ min}")}`),
        ],
      },
      {
        w: 150,
        steps: [
          h("(ii)"),
          t("Time taken"),
          m("= (12.6 + 23.8 + 5.3)\\text{ min}"),
          m(`\\approx ${L("u", "(13 + 24 + 6)\\text{ min}")}`),
          m(`= ${U("43\\text{ min}")}`),
        ],
      },
      {
        w: 222,
        steps: [
          h("(b) (i)"),
          t("From the result of (a)(i), the time taken is **at least** $40$ min."),
          lk("b", t("$\\therefore$ The earliest time Keith arrives at the clinic is 3:17 p.m.")),
          t("$\\therefore$ Keith cannot see the dentist on time."),
        ],
      },
      {
        w: 236,
        steps: [
          h("(ii)"),
          lk("e", t("There are 2 hours 40 minutes, i.e. $160$ minutes, between 2:37 p.m. and 5:17 p.m.")),
          t("Maximum total travel time before and after the treatment"),
          m("= 2 \\times 43\\text{ min}", "from (a)(ii)"),
          m("= 86\\text{ min}"),
          t("$\\therefore$ Minimum duration of the treatment"),
          m(`= (160 - 86 - ${L("w", "5")})\\text{ min}`),
          m(`= ${U("69\\text{ min}")}`),
          t("i.e. the treatment lasts at least $69$ min."),
        ],
      },
    ],
  },
  {
    id: "q22",
    links: [
      { key: "n", color: "green", note: "A: 11 times, B: 9 times", q: ["bucket A for 11 times and bucket B for 9 times"] },
      { key: "u", color: "pink", note: "round up → upper estimate", q: ["rounding up,"] },
      { key: "d", color: "blue", note: "round down → lower estimate", q: ["rounding down"] },
    ],
    boxes: [
      {
        steps: [
          t("**(a) (i)** Total amount of water added"),
          m(`= (${L("n", "1.4 \\times 11 + 2.7 \\times 9")})\\text{ L}`),
          m(`\\approx ${L("u", "(2 \\times 11 + 3 \\times 9)\\text{ L}")}`),
          m(`= ${U("49\\text{ L}")}`),
        ],
      },
      {
        steps: [
          t("**(ii)** Total amount of water added"),
          m("= (1.4 \\times 11 + 2.7 \\times 9)\\text{ L}"),
          m(`\\approx ${L("d", "(1 \\times 11 + 2 \\times 9)\\text{ L}")}`),
          m(`= ${U("29\\text{ L}")}`),
        ],
      },
    ],
  },
  {
    id: "q22b",
    links: [
      { key: "c", color: "amber", note: "the claim: at least 40 L", q: ["at least 40 L of water"] },
    ],
    boxes: [{
      steps: [
        t("From the result of (a)(ii), the amount of water added is **at least** $29$ L."),
        t("$\\therefore$ Minimum amount of water in the tank"),
        m("= (12.3 + 29)\\text{ L}"),
        m("= 41.3\\text{ L}"),
        m(`${L("c", "> 40\\text{ L}")}`),
        t("$\\therefore$ Peter's claim is agreed."),
      ],
    }],
  },
  {
    id: "q22c",
    links: [
      { key: "f", color: "pink", note: "14.3 → 15 L per minute: the fastest", q: ["rounding up the amount of"] },
      { key: "s", color: "blue", note: "14.3 → 14 L per minute: the slowest", q: ["rounding down the amount of"] },
      { key: "g", color: "amber", note: "3 sig. fig.", q: ["correct to 3 significant figures"] },
    ],
    boxes: [
      {
        w: 216,
        steps: [
          t("**(c) (i)** Shortest time taken (least water, fastest pipe)"),
          m(`\\approx \\dfrac{12.3 + 29}{${L("f", "15")}}\\text{ min}`),
          m(`= ${U("2.75\\text{ min}")}\\ ${L("g", "\\text{(cor. to 3 sig. fig.)}")}`),
        ],
      },
      {
        w: 216,
        steps: [
          t("**(ii)** Longest time taken (most water, slowest pipe)"),
          m(`\\approx \\dfrac{12.3 + 49}{${L("s", "14")}}\\text{ min}`),
          m(`= ${U("4.38\\text{ min}")}\\ \\text{(cor. to 3 sig. fig.)}`),
        ],
      },
    ],
  },
  {
    id: "q22d",
    links: [
      { key: "t", color: "amber", note: "less than 2.5 min?", q: ["less than 2.5 min"] },
    ],
    boxes: [{
      steps: [
        t("From the result of (c)(i), the time required is **at least** $2.75$ min (cor. to 3 sig. fig.)."),
        t(`$\\because\\ 2.75\\text{ min} > ${L("t", "2.5\\text{ min}")}$`),
        t("$\\therefore$ The pipe cannot discharge all the water from the tank in less than $2.5$ min."),
      ],
    }],
  },
];

export const SOLUTIONS = LIST.map((s) => ({
  ...s,
  boxes: s.boxes.map((b) => ({ ...b, steps: align(b.steps) })),
}));
