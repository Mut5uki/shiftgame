/**
 * SHIFT levels
 * 1–5   手法：S H I F T
 * 6–16  借向：小写两字母 = ⇧AB
 */
function P(pat) {
  return pat.trim().split(/\s+/).map((row) => row.split("").map(Number));
}

const CHAPTERS = {
  1: { name: "手法", seal: "一", line: "" },
  2: { name: "借向", seal: "二", line: "" },
};

const LEVELS = [
  // ——— 1. 手法 ———
  {
    id: 1,
    chapter: 1,
    title: "S",
    teach: "S",
    allowOps: ["S"],
    allowSynth: false,
    start: P("000 010 000"),
    goal: P("000 100 000"),
    len: 1,
  },
  {
    id: 2,
    chapter: 1,
    title: "H",
    teach: "H",
    allowOps: ["H"],
    allowSynth: false,
    start: P("010 000 000"),
    goal: P("000 000 010"),
    len: 1,
  },
  {
    id: 3,
    chapter: 1,
    title: "I",
    teach: "I",
    allowOps: ["I"],
    allowSynth: false,
    start: P("111 101 111"),
    goal: P("000 010 000"),
    len: 1,
  },
  {
    id: 4,
    chapter: 1,
    title: "F",
    teach: "F",
    allowOps: ["F"],
    allowSynth: false,
    start: P("100 010 000"),
    goal: P("001 010 000"),
    len: 1,
  },
  {
    id: 5,
    chapter: 1,
    title: "T",
    teach: "T",
    allowOps: ["T"],
    allowSynth: false,
    start: P("100 000 000"),
    goal: P("001 000 000"),
    len: 1,
  },

  // ——— 2. 借向 ———
  {
    id: 6,
    chapter: 2,
    title: "fs",
    teach: "fs",
    allowOps: ["F", "S"],
    start: P("011 000 000"),
    goal: P("101 000 000"),
    len: 1,
  },
  {
    id: 7,
    chapter: 2,
    title: "fs",
    teach: "fs",
    allowOps: ["F", "S"],
    start: P("001 100 000"),
    goal: P("100 010 000"),
    len: 1,
  },
  {
    id: 8,
    chapter: 2,
    title: "ft",
    teach: "ft",
    allowOps: ["F", "T"],
    start: P("000 000 010"),
    goal: P("000 001 000"),
    len: 1,
  },
  {
    id: 9,
    chapter: 2,
    title: "tf",
    teach: "tf",
    allowOps: ["T", "F"],
    start: P("001 100 000"),
    goal: P("000 100 001"),
    len: 1,
  },
  {
    id: 10,
    chapter: 2,
    title: "th",
    teach: "th",
    allowOps: ["T", "H"],
    start: P("010 100 000"),
    goal: P("100 100 000"),
    len: 1,
  },
  {
    id: 11,
    chapter: 2,
    title: "ts",
    teach: "ts",
    allowOps: ["T", "S"],
    start: P("110 100 000"),
    goal: P("100 000 110"),
    len: 1,
  },
  {
    id: 12,
    chapter: 2,
    title: "st",
    teach: "st",
    allowOps: ["S", "T"],
    start: P("011 000 000"),
    goal: P("010 000 010"),
    len: 1,
  },
  {
    id: 13,
    chapter: 2,
    title: "sf",
    teach: "sf",
    allowOps: ["S", "F"],
    start: P("010 100 000"),
    goal: P("001 100 000"),
    len: 1,
  },
  {
    id: 14,
    chapter: 2,
    title: "hf",
    teach: "hf",
    allowOps: ["H", "F"],
    start: P("011 000 000"),
    goal: P("000 000 110"),
    len: 1,
  },
  {
    id: 15,
    chapter: 2,
    title: "ht",
    teach: "ht",
    allowOps: ["H", "T"],
    start: P("101 000 000"),
    goal: P("000 001 001"),
    len: 1,
  },
  {
    id: 16,
    chapter: 2,
    title: "hs",
    teach: "hs",
    allowOps: ["H", "S", "F", "T"],
    start: P("101 000 000"),
    goal: P("000 000 011"),
    len: 1,
  },
];

if (typeof window !== "undefined") {
  window.LEVELS = LEVELS;
  window.CHAPTERS = CHAPTERS;
}
if (typeof module !== "undefined") module.exports = { LEVELS, CHAPTERS, P };
