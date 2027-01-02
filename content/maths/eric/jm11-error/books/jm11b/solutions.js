/**
 * Worked solutions for S2 JM11 (B) Error (extra exercise).
 * Every question follows the teacher's red-boxed answer in the ANS. Where the key
 * writes out the limits of many lengths one by one (Q7, Q9, Q10, Q15), they are
 * collected in one table, so the area lines below can be read off it.
 * Field reference: docs/02-book-format.md. House style: docs/03-authoring-style.md.
 */

import { m, t, h, L, align, table } from "../../engine/authoring.js";

const U = (s) => `\\underline{\\underline{${s}}}`;
const u = (unit) => `\\text{ ${unit}}`;
const CM2 = "\\text{ cm}^2";
const CM3 = "\\text{ cm}^3";
const HALF = "\\dfrac{1}{2} \\times";

/** "Maximum absolute error" then "= ½ × 10 g = 5 g". `key` links the interval to the question. */
const mae = (interval, unit, value, { key, end } = {}) => [
  t("Maximum absolute error"),
  m(`= ${HALF} ${key ? L(key, interval + u(unit)) : interval + u(unit)} = ${end ? U(value + u(unit)) : value + u(unit)}`),
];

/** "Lower limit of …" then "= (24 − 1) cm = 23 cm". */
const lim = (which, what, expr, value, unit, end) => [
  t(`${which} limit of ${what}`),
  m(`= (${expr})${u(unit)} = ${end ? U(value + u(unit)) : value + u(unit)}`),
];

/** The lower and upper limits of several lengths, one row each. */
const limits = (unit, rows) => table({
  side: 1,
  byRow: true,
  rows: [["", "Lower limit", "Upper limit"], ...rows.map(([name, lo, hi]) => [name, `$${lo}$ ${unit}`, `$${hi}$ ${unit}`])],
});

const LIST = [
  /* ---------- Q1 – Q6 (pages 1–2) ---------- */
  {
    id: "q1",
    links: [
      { key: "i", color: "blue", note: "4th sig. fig. → nearest 100 000 m/s", q: ["correct to 4 significant figures."] },
    ],
    boxes: [
      {
        steps: [
          ...mae("100\\,000", "m/s", "50\\,000", { key: "i" }),
          ...lim("Lower", "the actual speed", "299\\,800\\,000 - 50\\,000", "299\\,750\\,000", "m/s"),
        ],
      },
      {
        steps: [
          ...lim("Upper", "the actual speed", "299\\,800\\,000 + 50\\,000", "299\\,850\\,000", "m/s"),
          t("$\\therefore$ The range of the actual speed of light is:"),
          m("299\\,750\\,000\\text{ m/s} \\le \\text{speed} < 299\\,850\\,000\\text{ m/s}"),
        ],
      },
    ],
  },
  {
    id: "q2",
    flow: "col",
    links: [
      { key: "i", color: "blue", note: "nearest 0.1 cm → interval 0.1 cm", q: ["correct to the nearest 0.1 cm."] },
      { key: "s", color: "amber", note: "AC = AB + BC", q: ["the actual length of AC."] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          ...mae("0.1", "cm", "0.05", { key: "i" }),
          ...lim("Lower", "$AB$", "8.2 - 0.05", "8.15", "cm", true),
          ...lim("Upper", "$AB$", "8.2 + 0.05", "8.25", "cm", true),
        ],
      },
      {
        steps: [
          h("(b)"),
          ...lim("Lower", "$BC$", "13.6 - 0.05", "13.55", "cm", true),
          ...lim("Upper", "$BC$", "13.6 + 0.05", "13.65", "cm", true),
        ],
      },
      {
        steps: [
          h("(c)"),
          t("Lower limit of $AC$"),
          m(`= (${L("s", "8.15 + 13.55")})${u("cm")} = 21.7${u("cm")}`),
          t("Upper limit of $AC$"),
          m(`= (8.25 + 13.65)${u("cm")} = 21.9${u("cm")}`),
          t("$\\therefore$ $21.7$ cm $\\le$ the actual length $<$ $21.9$ cm"),
        ],
      },
    ],
  },
  {
    id: "q3",
    flow: "col",
    links: [
      { key: "i", color: "blue", note: "nearest cm → interval 1 cm", q: ["nearest cm."] },
      { key: "p", color: "amber", note: "is any value in the range above 3 m?", q: ["exceeds 3 m?"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)(i)"),
          ...mae("1", "cm", "0.5", { key: "i" }),
          ...lim("Lower", "block $A$", "148 - 0.5", "147.5", "cm", true),
          ...lim("Upper", "block $A$", "148 + 0.5", "148.5", "cm", true),
        ],
      },
      {
        steps: [
          h("(a)(ii)"),
          ...lim("Lower", "block $B$", "152 - 0.5", "151.5", "cm", true),
          ...lim("Upper", "block $B$", "152 + 0.5", "152.5", "cm", true),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("Lower limit of the total length"),
          m(`= (147.5 + 151.5)${u("cm")}`),
          m(`= 299${u("cm")} = 2.99${u("m")}`),
          t("Upper limit of the total length"),
          m(`= (148.5 + 152.5)${u("cm")}`),
          m(`= 301${u("cm")} = 3.01${u("m")}`),
          t("$\\because$ A length greater than $3$ m, say [[p|$3.001$ m]], is within the range."),
          t("$\\therefore$ It is **possible** that the total length exceeds $3$ m."),
        ],
      },
    ],
  },
  {
    id: "q4",
    links: [
      { key: "i", color: "blue", note: "nearest 0.1 cm → interval 0.1 cm", q: ["correct to the nearest 0.1 cm."] },
      { key: "p", color: "pink", note: "perimeter = side × 4", q: ["actual perimeter,"] },
      { key: "a", color: "amber", note: "area = side × side", q: ["actual area"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          ...mae("0.1", "cm", "0.05", { key: "i" }),
          t("Lower limit of the actual perimeter"),
          m(`= (8.7 - 0.05) ${L("p", "{} \\times 4")}${u("cm")}`),
          m(`= ${U("34.6" + u("cm"))}`),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("Lower limit of the actual area"),
          m(`= (8.7 - 0.05)^{${L("a", "2")}}${CM2}`),
          m(`= ${U("74.8225" + CM2)}`),
        ],
      },
    ],
  },
  {
    id: "q5",
    links: [
      { key: "i", color: "blue", note: "MAE = half of 2 mm", q: ["scale interval of the measuring tool is 2 mm."] },
      { key: "p", color: "amber", note: "is 6250 between the two limits?", q: ["Is it possible that"] },
    ],
    boxes: [
      {
        steps: [
          ...mae("2", "mm", "1", { key: "i" }),
          t("Lower limit of the actual capacity"),
          m("= (104 - 1) \\times (326 - 1) \\times (186 - 1)\\text{ mm}^3"),
          m("= 6\\,192\\,875\\text{ mm}^3"),
          m(`= 6192.875${CM3}`, "÷ 1000"),
        ],
      },
      {
        steps: [
          t("Upper limit of the actual capacity"),
          m("= (104 + 1) \\times (326 + 1) \\times (186 + 1)\\text{ mm}^3"),
          m("= 6\\,420\\,645\\text{ mm}^3"),
          m(`= 6420.645${CM3}`, "÷ 1000"),
          m(`\\because\\ ${L("p", `6192.875${CM3} < 6250${CM3} < 6420.645${CM3}`)}`),
          t(`$\\therefore$ It is **possible** that the actual capacity is $6250${CM3}$.`),
        ],
      },
    ],
  },
  {
    id: "q6",
    links: [
      { key: "i", color: "blue", note: "nearest 0.2 cm → interval 0.2 cm", q: ["correct to the nearest 0.2 cm."] },
      { key: "s", color: "amber", note: "4 side faces + top and bottom", q: ["actual total surface area"] },
    ],
    boxes: [
      {
        w: 494,
        steps: [
          ...mae("0.2", "cm", "0.1", { key: "i" }),
          t("Lower limit of the actual total surface area"),
          m(`= {}${L("s", "\\{[(6.2 - 0.1) + (4.8 - 0.1)] \\times 2 \\times (9.4 - 0.1) + (6.2 - 0.1) \\times (4.8 - 0.1) \\times 2\\}")}${CM2}`),
          m(`= 258.22${CM2}`),
          t("Upper limit of the actual total surface area"),
          m(`= \\{[(6.2 + 0.1) + (4.8 + 0.1)] \\times 2 \\times (9.4 + 0.1) + (6.2 + 0.1) \\times (4.8 + 0.1) \\times 2\\}${CM2}`),
          m(`= 274.54${CM2}`),
          t("$\\therefore$ The range of the actual total surface area of the cuboid is:"),
          m(`258.22${CM2} \\le \\text{the actual total surface area} < 274.54${CM2}`),
        ],
      },
    ],
  },

  /* ---------- Q7 – Q12 (pages 3–5) ---------- */
  {
    id: "q7",
    with: ["q7b"],
    links: [
      { key: "i", color: "blue", note: "2nd sig. fig. → nearest 0.1 cm", q: ["correct to 2 significant figures."] },
    ],
    boxes: [{
      steps: [
        ...mae("0.1", "cm", "0.05", { key: "i" }),
        limits("cm", [["Length", "8.75", "8.85"], ["Width", "5.65", "5.75"], ["Height of $\\triangle RST$", "5.15", "5.25"]]),
      ],
    }],
  },
  {
    id: "q7b",
    ctlOf: "q7",
    links: [
      { key: "a", color: "amber", note: "rectangle + triangle", q: ["the actual area of PQRST"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)(i)"),
          t("Lower limit of the area of $PQRT$"),
          m(`= 8.75 \\times 5.65${CM2} = 49.4375${CM2}`),
          t("Upper limit of the area of $PQRT$"),
          m(`= 8.85 \\times 5.75${CM2} = 50.8875${CM2}`),
          t(`$\\therefore$ $49.4375${CM2} \\le$ the actual area $< 50.8875${CM2}$`),
        ],
      },
      {
        steps: [
          h("(a)(ii)"),
          t("Lower limit of the area of $\\triangle RST$"),
          m(`= ${HALF} 5.65 \\times 5.15${CM2} = 14.548\\,75${CM2}`),
          t("Upper limit of the area of $\\triangle RST$"),
          m(`= ${HALF} 5.75 \\times 5.25${CM2} = 15.093\\,75${CM2}`),
          t(`$\\therefore$ $14.548\\,75${CM2} \\le$ the actual area $< 15.093\\,75${CM2}$`),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("Lower limit of the area of $PQRST$"),
          m(`= (${L("a", "49.4375 + 14.548\\,75")})${CM2} = 63.986\\,25${CM2}`),
          t("Upper limit of the area of $PQRST$"),
          m(`= (50.8875 + 15.093\\,75)${CM2} = 65.981\\,25${CM2}`),
          m("\\therefore\\ 63.986\\,25 \\le A < 65.981\\,25"),
        ],
      },
    ],
  },
  {
    id: "q8",
    links: [
      { key: "d", color: "pink", note: "distance: interval 500 m = 0.5 km", q: ["correct to the nearest 500 m."] },
      { key: "h", color: "blue", note: "time: interval 6 min = 0.1 h", q: ["correct to the nearest 6 min."] },
      { key: "c", color: "amber", note: "80 is inside the range", q: ["does not exceed 80 km/h."] },
    ],
    boxes: [
      {
        steps: [
          t("**Distance**"),
          t("Maximum absolute error"),
          m(`= ${HALF} ${L("d", "0.5" + u("km"))} = 0.25${u("km")}`),
          t("Lower limit $= (127 - 0.25)$ km $= 126.75$ km"),
          t("Upper limit $= (127 + 0.25)$ km $= 127.25$ km"),
          t("**Time**"),
          t("Maximum absolute error"),
          m(`= ${HALF} ${L("h", "\\dfrac{6}{60}" + u("h"))} = 0.05${u("h")}`),
          t("Lower limit $= (1.6 - 0.05)$ h $= 1.55$ h"),
          t("Upper limit $= (1.6 + 0.05)$ h $= 1.65$ h"),
        ],
      },
      {
        steps: [
          t("Actual average speed (shortest distance, longest time)"),
          m(`> \\dfrac{126.75${u("km")}}{1.65${u("h")}}`),
          m(`= 76.8${u("km/h")}`, "cor. to 3 sig. fig."),
          t("Actual average speed (longest distance, shortest time)"),
          m(`< \\dfrac{127.25${u("km")}}{1.55${u("h")}}`),
          m(`= 82.1${u("km/h")}`, "cor. to 3 sig. fig."),
          t("$\\therefore$ $76.8$ km/h $<$ the actual average speed $<$ $82.1$ km/h"),
          t("$\\therefore$ His average driving speed [[c|may exceed $80$ km/h]]."),
          t("$\\therefore$ Paul's claim is **disagreed**."),
        ],
      },
    ],
  },
  {
    id: "q9",
    with: ["q9b"],
    links: [
      { key: "i", color: "blue", note: "nearest 0.1 cm → interval 0.1 cm", q: ["correct to the nearest 0.1 cm."] },
    ],
    boxes: [{
      steps: [
        ...mae("0.1", "cm", "0.05", { key: "i" }),
        limits("cm", [["$QR$", "6.85", "6.95"], ["$PQ$", "4.55", "4.65"], ["$VU$", "2.65", "2.75"]]),
      ],
    }],
  },
  {
    id: "q9b",
    ctlOf: "q9",
    links: [
      { key: "r", color: "pink", note: "removed → subtract", q: ["removing square TUVW from rectangle PQRS."] },
      { key: "p", color: "amber", note: "is 25 inside the range?", q: ["Is it possible"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)(i)"),
          t("Lower limit of the area of $PQRS$"),
          m(`= 6.85 \\times 4.55${CM2} = 31.1675${CM2}`),
          t("Upper limit of the area of $PQRS$"),
          m(`= 6.95 \\times 4.65${CM2} = 32.3175${CM2}`),
          t(`$\\therefore$ $31.1675${CM2} \\le$ the actual area $< 32.3175${CM2}$`),
        ],
      },
      {
        steps: [
          h("(a)(ii)"),
          t("Lower limit of the area of $TUVW$"),
          m(`= 2.65 \\times 2.65${CM2} = 7.0225${CM2}`),
          t("Upper limit of the area of $TUVW$"),
          m(`= 2.75 \\times 2.75${CM2} = 7.5625${CM2}`),
          t(`$\\therefore$ $7.0225${CM2} \\le$ the actual area $< 7.5625${CM2}$`),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("Lower limit: subtract the **largest** square"),
          m(`= (${L("r", "31.1675 - 7.5625")})${CM2} = 23.605${CM2}`),
          t("Upper limit: subtract the **smallest** square"),
          m(`= (32.3175 - 7.0225)${CM2} = 25.295${CM2}`),
          m(`\\because\\ ${L("p", `23.605${CM2} \\le 25${CM2} < 25.295${CM2}`)}`),
          t(`$\\therefore$ It is **possible** that the actual area is $25${CM2}$.`),
        ],
      },
    ],
  },
  {
    id: "q10",
    links: [
      { key: "i", color: "blue", note: "nearest cm → interval 1 cm", q: ["correct to the nearest cm."] },
      { key: "x", color: "amber", note: "x = frame − photo", q: ["region not covered by the photo"] },
    ],
    boxes: [{
      steps: [
        h("(a)"),
        ...mae("1", "cm", "0.5", { key: "i", end: true }),
        h("(b)"),
        limits("cm", [["Length of the frame", "15.5", "16.5"], ["Width of the frame", "11.5", "12.5"], ["Length of the photo", "12.5", "13.5"], ["Width of the photo", "8.5", "9.5"]]),
        t("Lower limit of the area not covered"),
        m(`= (${L("x", "15.5 \\times 11.5 - 13.5 \\times 9.5")})${CM2} = 50${CM2}`, "largest photo"),
        t("Upper limit of the area not covered"),
        m(`= (16.5 \\times 12.5 - 12.5 \\times 8.5)${CM2} = 100${CM2}`, "smallest photo"),
        t("$\\therefore$ The range of values of $x$ is $50 < x < 100$."),
      ],
    }],
  },
  {
    id: "q11",
    links: [
      { key: "a", color: "blue", note: "carton: interval 0.1 L", q: ["correct to the nearest 0.1 L."] },
      { key: "b", color: "pink", note: "glass: interval 1 mL", q: ["to the nearest mL."] },
      { key: "n", color: "amber", note: "most milk ÷ smallest glass", q: ["greatest possible value of n."] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          ...mae("0.1", "L", "0.05", { key: "a" }),
          ...lim("Lower", "the actual volume of a carton", "1.5 - 0.05", "1.45", "L", true),
          ...lim("Upper", "the actual volume of a carton", "1.5 + 0.05", "1.55", "L", true),
        ],
      },
      {
        steps: [
          h("(b)"),
          ...mae("1", "mL", "0.5", { key: "b" }),
          ...lim("Lower", "the actual volume of a glass", "207 - 0.5", "206.5", "mL", true),
          ...lim("Upper", "the actual volume of a glass", "207 + 0.5", "207.5", "mL", true),
        ],
      },
      {
        steps: [
          h("(c)"),
          m(`n < ${L("n", `\\dfrac{1.55${u("L")}}{206.5${u("mL")}}`)}`),
          m(`= \\dfrac{1550${u("mL")}}{206.5${u("mL")}}`),
          m("= 7.50\\ldots"),
          t("$\\therefore$ The greatest possible value of $n$ is $7$."),
        ],
      },
    ],
  },
  {
    id: "q12",
    links: [
      { key: "i", color: "blue", note: "nearest 10 g → interval 10 g", q: ["correct to the nearest 10 g."] },
      { key: "n", color: "pink", note: "4 packs → × 4", q: ["4 packs of tomatoes"] },
      { key: "k", color: "amber", note: "nearest kg → interval 1 kg", q: ["measured as 3 kg, correct to the nearest"] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          ...mae("10", "g", "5", { key: "i" }),
          t("Least possible weight of the pack of tomatoes"),
          m(`= (910 - 5)${u("g")} = ${U("905" + u("g"))}`),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("Least possible total weight of 4 packs"),
          m(`= 905 ${L("n", "{} \\times 4")}${u("g")}`),
          m(`= 3620${u("g")}`),
          t("If the total weight is measured as $3$ kg, correct to the nearest kg, its upper limit"),
          m(`= \\left(3 + ${HALF} ${L("k", "1")}\\right)${u("kg")}`),
          m(`= 3.5${u("kg")} = 3500${u("g")}`),
          m(`\\because\\ 3620${u("g")} > 3500${u("g")}`),
          t("$\\therefore$ It is **impossible** that the total weight is measured as $3$ kg."),
        ],
      },
    ],
  },

  /* ---------- Q13 – Q16 (pages 6–8) ---------- */
  {
    id: "q13",
    links: [
      { key: "a", color: "blue", note: "nearest 5 kg → interval 5 kg", q: ["nearest 5 kg."] },
      { key: "b", color: "pink", note: "nearest kg → interval 1 kg", q: ["correct to the nearest kg."] },
      { key: "m", color: "green", note: "smaller percentage error → more accurate", q: ["more accurate?"] },
      { key: "n", color: "amber", note: "heaviest 18 sacks against the least capacity", q: ["18 sacks without overloading."] },
    ],
    boxes: [
      {
        steps: [
          h("(a)"),
          t("**Loading capacity**"),
          ...mae("5", "kg", "2.5", { key: "a" }),
          m(`\\text{Percentage error} = \\dfrac{2.5${u("kg")}}{1800${u("kg")}} \\times 100\\%`),
          m("= 0.139\\%", "cor. to 3 sig. fig."),
        ],
      },
      {
        steps: [
          t("**Weight of each sack**"),
          ...mae("1", "kg", "0.5", { key: "b" }),
          m(`\\text{Percentage error} = \\dfrac{0.5${u("kg")}}{95${u("kg")}} \\times 100\\%`),
          m("= 0.526\\%", "cor. to 3 sig. fig."),
        ],
      },
      {
        w: 494,
        steps: [
          m(`\\because\\ ${L("m", "0.139\\% < 0.526\\%")}`),
          t("$\\therefore$ The measured **loading capacity** is more accurate."),
        ],
      },
      {
        steps: [
          h("(b)"),
          t("Lower limit of the actual loading capacity"),
          m(`= (1800 - 2.5)${u("kg")} = ${U("1797.5" + u("kg"))}`),
          h("(c)"),
          t("Upper limit of the actual weight of each sack"),
          m(`= (95 + 0.5)${u("kg")} = ${U("95.5" + u("kg"))}`),
        ],
      },
      {
        steps: [
          h("(d)"),
          t("Upper limit of the total weight of 18 sacks"),
          m(`= 95.5 \\times 18${u("kg")} = 1719${u("kg")}`),
          m(`\\because\\ ${L("n", `1719${u("kg")} < 1797.5${u("kg")}`)}`),
          t("$\\therefore$ The van can transport 18 sacks without overloading."),
          t("$\\therefore$ The farmer's claim is **agreed**."),
        ],
      },
    ],
  },
  {
    id: "q14",
    links: [
      { key: "r", color: "blue", note: "MAE ÷ 59.6", q: ["relative error of"] },
      { key: "c", color: "amber", note: "slow: 60 s or more", q: ["must not be regarded as"] },
    ],
    boxes: [
      {
        steps: [
          t("Let $x$ s be the maximum absolute error."),
          m(`${L("r", "\\dfrac{x}{59.6} = \\dfrac{2}{149}")}`),
          m("x = 0.8"),
          t("$\\therefore$ The maximum absolute error is $0.8$ s."),
        ],
      },
      {
        steps: [
          t("Upper limit of the actual time taken"),
          m(`= (59.6 + 0.8)${u("s")}`),
          m(`= 60.4${u("s")} ${L("c", "{} > 60" + u("s"))}`),
          t("$\\therefore$ Vivian may be regarded as 'slow'."),
          t("$\\therefore$ Vivian's claim is **disagreed**."),
        ],
      },
    ],
  },
  {
    id: "q15",
    with: ["q15b"],
    links: [
      { key: "i", color: "blue", note: "nearest 0.1 cm → interval 0.1 cm", q: ["correct to the nearest 0.1 cm."] },
    ],
    boxes: [{
      steps: [
        h("(a)"),
        ...mae("0.1", "cm", "0.05", { key: "i", end: true }),
        h("(b)"),
        limits("cm", [["$AB$", "6.95", "7.05"], ["$AD$", "8.95", "9.05"], ["$BI$", "5.95", "6.05"], ["$FG$", "7.95", "8.05"], ["$FI$", "4.95", "5.05"], ["$GH$", "6.95", "7.05"]]),
      ],
    }],
  },
  {
    id: "q15b",
    ctlOf: "q15",
    links: [
      { key: "s", color: "amber", note: "two rectangles − the overlap EICJ", q: ["actual area of the shaded region"] },
    ],
    boxes: [{
      steps: [
        t("Shaded area $= ABCD + EFGH - EICJ$", "EICJ is counted twice"),
        t("Lower limit of the actual area of the shaded region"),
        m(`= {}${L("s", "[8.95 \\times 6.95 + 7.95 \\times 6.95 - (8.95 - 5.95) \\times (6.95 - 4.95)]")}${CM2}`),
        m(`= 111.455${CM2}`),
        t("Upper limit of the actual area of the shaded region"),
        m(`= [9.05 \\times 7.05 + 8.05 \\times 7.05 - (9.05 - 6.05) \\times (7.05 - 5.05)]${CM2}`),
        m(`= 114.555${CM2}`),
        t("$\\therefore$ The range of values of $x$ is $111.455 \\le x < 114.555$."),
      ],
    }],
  },
  {
    id: "q16",
    links: [
      { key: "a", color: "blue", note: "Abby: cut-out sides are 9.6 − 3.2 and 8.4 − 2.8", q: ["Abby measures the lengths of AB, AF, BC and EF"] },
      { key: "b", color: "pink", note: "Coco: cut-out sides are measured directly", q: ["Coco measures the lengths of AB, AF, CD and DE"] },
      { key: "c", color: "amber", note: "compare the two percentage errors", q: ["less than that of Abby."] },
    ],
    boxes: [{
      steps: [
        h("(a)(i)"),
        ...mae("0.1", "cm", "0.05"),
        t("Lower limit of the actual area of $ABCDEF$"),
        m(`= {}${L("a", "\\{9.55 \\times 8.35 - (9.55 - 3.15) \\times (8.35 - 2.75)\\}")}${CM2}`),
        m(`= ${U("43.9025" + CM2)}`),
        t("Upper limit of the actual area of $ABCDEF$"),
        m(`= \\{9.65 \\times 8.45 - (9.65 - 3.25) \\times (8.45 - 2.85)\\}${CM2}`),
        m(`= ${U("45.7025" + CM2)}`),
        h("(a)(ii)"),
        t("Area based on the measurements"),
        m(`= [9.6 \\times 8.4 - (9.6 - 3.2) \\times (8.4 - 2.8)]${CM2} = 44.8${CM2}`),
        t(`Measured area $-$ lower limit $= (44.8 - 43.9025)${CM2} = 0.8975${CM2}$`),
        t(`Upper limit $-$ measured area $= (45.7025 - 44.8)${CM2} = 0.9025${CM2}$`),
        t(`$\\therefore$ Maximum absolute error $= 0.9025${CM2}$`, "the larger one"),
        m("\\text{Percentage error} = \\dfrac{0.9025}{44.8} \\times 100\\%"),
        m(`= ${U("2.01\\%")}`, "cor. to 3 sig. fig."),
        h("(b)"),
        t("Lower limit of the actual area of $ABCDEF$"),
        m(`= (${L("b", "9.55 \\times 8.35 - 6.45 \\times 5.65")})${CM2} = 43.3${CM2}`),
        t("Upper limit of the actual area of $ABCDEF$"),
        m(`= (9.65 \\times 8.45 - 6.35 \\times 5.55)${CM2} = 46.3${CM2}`),
        t("Area based on the measurements"),
        m(`= (9.6 \\times 8.4 - 6.4 \\times 5.6)${CM2} = 44.8${CM2}`),
        t(`$44.8 - 43.3 = 1.5$ and $46.3 - 44.8 = 1.5$`),
        t(`$\\therefore$ Maximum absolute error $= 1.5${CM2}$`),
        m("\\text{Percentage error} = \\dfrac{1.5}{44.8} \\times 100\\%"),
        m("= 3.35\\%", "cor. to 3 sig. fig."),
        m(`\\because\\ ${L("c", "3.35\\% > 2.01\\%")}`),
        t("$\\therefore$ Coco's claim is **disagreed**."),
      ],
    }],
  },
];

export const SOLUTIONS = LIST.map((s) => ({
  ...s,
  boxes: s.boxes.map((b) => ({ ...b, steps: b.bare ? b.steps : align(b.steps) })),
}));
