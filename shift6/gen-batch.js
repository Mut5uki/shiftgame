/**
 * Batch level generator for SHIFT.
 * Curriculum recipes → inverse-scramble → verify exact teach → score difficulty → emit levels.js
 *
 *   node shift6/gen-batch.js
 *   node shift6/gen-batch.js --write
 */
const fs = require("fs");
const path = require("path");
const E = require("./engine.js");

const WRITE = process.argv.includes("--write");

function parseTeach(teach) {
  try {
    const strokes = E.parseTeach(teach);
    return strokes.length ? strokes : null;
  } catch (e) {
    return null;
  }
}

function teachString(strokes) {
  return E.formatTeach(strokes);
}

/** Inverse of one stroke (board transform). */
function applyInvStroke(b, stroke) {
  const s = String(stroke);
  if (s.includes(":")) {
    const [a, bLetter] = s.split(":");
    // inv(A∘B∘A⁻¹) = A∘B⁻¹∘A⁻¹
    return E.OPS[a].fn(E.OPS[bLetter].inv(E.applyInv(b, a)));
  }
  return E.applyInv(b, s);
}

function scrambleFromGoal(goal, teach) {
  let b = E.cloneBoard(goal);
  for (let i = teach.length - 1; i >= 0; i--) {
    b = applyInvStroke(b, teach[i]);
  }
  return b;
}

function solids(b) {
  let n = 0;
  for (const row of b) for (const v of row) if (v) n++;
  return n;
}

function pretty(b) {
  return b.map((r) => r.join("")).join(" ");
}

function parse(pat) {
  return pat.trim().split(/\s+/).map((row) => row.split("").map(Number));
}

/** Difficulty: higher = harder. */
function difficultyScore(L, teach) {
  let score = 0;
  score += L.len * 12;
  const hasSynth = teach.some((s) => String(s).includes(":"));
  const hasDrop =
    teach.some((s) => s === "H" || String(s).endsWith(":H")) ||
    (L.allowOps || []).includes("H");
  if (hasSynth) score += 18;
  if (hasDrop) score += 6;
  const teachLetters = new Set();
  for (const s of teach) {
    if (String(s).includes(":")) {
      const [a, b] = String(s).split(":");
      teachLetters.add(a);
      teachLetters.add(b);
    } else teachLetters.add(s);
  }
  const allow = L.allowOps || E.OP_BASE;
  const distractors = allow.filter((x) => !teachLetters.has(x)).length;
  score += distractors * 4;
  if (L.allowSynth !== false && hasSynth) score += 2;
  if (L.allowSynth === false) score -= 1;
  score += Math.max(0, solids(L.goal) - 2) * 1.5;
  score += (L.goal.length - 3) * 5;
  // Prefer unique-ish: if shorter path exists with full letters, bump (shouldn't happen)
  return score;
}

function shorterExists(start, goal, len, ops, allowSynth) {
  if (len <= 1) return false;
  const short = E.solve(start, goal, len - 1, ops, 1, allowSynth);
  return !!(short && short.length < len);
}

function strokesEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (String(a[i]) !== String(b[i])) return false;
  }
  return true;
}

function solToStrokes(sol) {
  return sol.map((w) => (Array.isArray(w) ? w[0] : w));
}

function verifyCandidate(start, goal, teach, allowOps, allowSynth) {
  const len = teach.length;
  if (E.boardsEqual(start, goal)) return null;
  const got = E.applyWord(start, teach);
  if (!E.boardsEqual(got, goal)) return null;
  if (shorterExists(start, goal, len, allowOps, allowSynth !== false)) return null;

  // Synth recipes must actually need synthesis (no plain-letter solution of same length).
  const needsSynth = teach.some((s) => String(s).includes(":"));
  if (needsSynth) {
    const without = E.solveExact(start, goal, len, allowOps, 1, false);
    if (without) return null;
  }

  // Single-stroke: BFS must recover the exact teach (unique pedagogical beat).
  if (len === 1) {
    const sol = E.solveExact(start, goal, 1, allowOps, 1, allowSynth !== false);
    if (!sol) return null;
    if (!strokesEqual(solToStrokes(sol), teach)) return null;
    return sol;
  }

  // Multi-stroke with synth: no plain letter may open a minimal solution
  // (player must start with a conjugation, matching the teach beat).
  if (needsSynth && len > 1) {
    const restLen = len - 1;
    for (const letter of allowOps) {
      const mid = E.applyOp(start, letter);
      if (E.solveExact(mid, goal, restLen, allowOps, 1, allowSynth !== false)) return null;
    }
  }
  return teach.map((s) => [s]);
}

/** Seed goals: stable sunk patterns + a few hand shapes. */
function goalPool(n) {
  const hand = [
    parse("000 010 000"),
    parse("000 000 100"),
    parse("000 000 010"),
    parse("000 000 001"),
    parse("000 000 110"),
    parse("000 000 011"),
    parse("000 000 111"),
    parse("000 100 100"),
    parse("100 000 100"),
    parse("100 010 001"),
    parse("110 010 011"),
    parse("111 000 111"),
    parse("010 111 010"),
    parse("101 010 101"),
    parse("110 100 000"),
    parse("011 001 000"),
    parse("111 101 111"),
  ].filter((g) => g.length === n);

  const out = hand.map((g) => E.opH(g)); // prefer sunk goals for Drop chapters
  // also keep some non-sunk for pure geometry
  for (const g of hand) out.push(g);

  // random sparse
  for (let k = 0; k < 40; k++) {
    const b = Array.from({ length: n }, () => Array(n).fill(0));
    const count = 1 + Math.floor(Math.random() * Math.min(5, n * n - 1));
    let placed = 0;
    while (placed < count) {
      const y = Math.floor(Math.random() * n);
      const x = Math.floor(Math.random() * n);
      if (!b[y][x]) {
        b[y][x] = 1;
        placed++;
      }
    }
    out.push(b);
    out.push(E.opH(b));
  }
  return out;
}

/**
 * Curriculum: pedagogical order. Each recipe is one "door".
 * Generator finds a concrete puzzle matching the teach.
 */
const CURRICULUM = [
  // Ch1 — one verb
  { chapter: 1, title: "S", teach: "S", allowOps: ["S"], allowSynth: false, story: "每一行往左推一格。" },
  { chapter: 1, title: "H", teach: "H", allowOps: ["H"], allowSynth: false, story: "实格沉到底。" },
  { chapter: 1, title: "I", teach: "I", allowOps: ["I"], allowSynth: false, story: "亮与灭整盘对调。" },
  { chapter: 1, title: "F", teach: "F", allowOps: ["F"], allowSynth: false, story: "整盘左右对调。" },
  { chapter: 1, title: "T", teach: "T", allowOps: ["T"], allowSynth: false, story: "顺时针转 90°。五个字母：SHIFT。" },

  // Ch2 — two beats / aim then drop
  { chapter: 2, title: "F S", teach: "F S", allowOps: ["F", "S"], allowSynth: false, story: "两拍手法。先翻后滑。" },
  { chapter: 2, title: "I S", teach: "I S", allowOps: ["I", "S"], allowSynth: false, story: "先反相，再滑。" },
  { chapter: 2, title: "F T", teach: "F T", allowOps: ["F", "T"], allowSynth: false, story: "先翻后转，两拍。" },
  { chapter: 2, title: "S H", teach: "S H", allowOps: ["S", "H"], allowSynth: false, story: "先推到能落的列，再松手。" },
  { chapter: 2, title: "F H", teach: "F H", allowOps: ["F", "H"], allowSynth: false, story: "先翻到另一边，再落。" },
  { chapter: 2, title: "T H", teach: "T H", allowOps: ["T", "H"], allowSynth: false, story: "先转朝向，再落。" },
  { chapter: 2, title: "I H", teach: "I H", allowOps: ["I", "H", "S", "F"], allowSynth: false, story: "先翻面再落。多余的键会带偏。" },
  { chapter: 2, title: "F S H", teach: "F S H", allowOps: ["F", "S", "H"], allowSynth: false, story: "三拍对准：翻、滑、落。" },

  // Ch3 — conjugations
  { chapter: 3, title: "fs", teach: "fs", allowOps: ["F", "S"], story: "S 只会往左。借 F，一击反向。" },
  { chapter: 3, title: "fs", teach: "fs", allowOps: ["F", "S"], story: "再练一次借向滑。" },
  { chapter: 3, title: "ts", teach: "ts", allowOps: ["T", "S"], story: "借 T，横滑拧成竖向。" },
  { chapter: 3, title: "tf", teach: "tf", allowOps: ["T", "F"], story: "借 T，左右翻变上下翻。" },
  { chapter: 3, title: "ft", teach: "ft", allowOps: ["F", "T"], story: "借 F，顺转变成逆转。" },
  { chapter: 3, title: "th", teach: "th", allowOps: ["T", "H"], story: "落只会朝下。借 T 换向落。" },
  { chapter: 3, title: "th", teach: "th", allowOps: ["T", "H", "S"], story: "仍是换向落。别键用不上。" },

  // Ch4 — distractors / multi-beat synth
  { chapter: 4, title: "ts", teach: "ts", allowOps: ["T", "S", "H"], story: "借向换轴。别急着落。" },
  { chapter: 4, title: "fs T", teach: "fs T", allowOps: ["F", "S", "T"], story: "先反向滑，再转到位。" },
  { chapter: 4, title: "th", teach: "th", allowOps: ["T", "H", "F", "S"], story: "键多了。仍只要换向落。" },
  { chapter: 4, title: "ft", teach: "ft", allowOps: ["F", "T", "S", "H"], story: "逆转收束。" },
];

const CHAPTERS = {
  1: { name: "手法", seal: "一", line: "" },
  2: { name: "对准", seal: "二", line: "" },
  3: { name: "借向", seal: "三", line: "" },
  4: { name: "连落", seal: "※", line: "" },
};

function generateForRecipe(recipe, usedKeys) {
  const teach = parseTeach(recipe.teach);
  const allowOps = recipe.allowOps.slice();
  const allowSynth = recipe.allowSynth !== false;
  const n = 3;
  const goals = goalPool(n);
  const candidates = [];

  for (const goal of goals) {
    const start = scrambleFromGoal(goal, teach);
    const sol = verifyCandidate(start, goal, teach, allowOps, allowSynth);
    if (!sol) continue;
    const key = pretty(start) + "->" + pretty(goal) + "|" + recipe.teach;
    if (usedKeys.has(key)) continue;
    const level = {
      chapter: recipe.chapter,
      title: recipe.title,
      teach: recipe.teach,
      allowOps,
      allowSynth: recipe.allowSynth,
      story: recipe.story || "",
      start,
      goal,
      len: teach.length,
    };
    if (level.allowSynth === undefined) delete level.allowSynth;
    if (level.allowSynth === false) {
      /* keep */
    } else {
      delete level.allowSynth; // default true
    }
    const score = difficultyScore(level, teach);
    candidates.push({ level, score, key, glyph: E.glyphWord(sol) });
  }

  // Forward-scramble: random starts → apply teach → verify
  for (let k = 0; k < 400; k++) {
    const start = Array.from({ length: n }, () => Array(n).fill(0));
    const count = 1 + Math.floor(Math.random() * Math.min(6, n * n - 1));
    let placed = 0;
    while (placed < count) {
      const y = Math.floor(Math.random() * n);
      const x = Math.floor(Math.random() * n);
      if (!start[y][x]) {
        start[y][x] = 1;
        placed++;
      }
    }
    const goal = E.applyWord(start, teach);
    if (E.boardsEqual(start, goal)) continue;
    const sol = verifyCandidate(start, goal, teach, allowOps, allowSynth);
    if (!sol) continue;
    const key = pretty(start) + "->" + pretty(goal) + "|" + recipe.teach;
    if (usedKeys.has(key)) continue;
    const level = {
      chapter: recipe.chapter,
      title: recipe.title,
      teach: recipe.teach,
      allowOps,
      story: recipe.story || "",
      start,
      goal,
      len: teach.length,
    };
    if (recipe.allowSynth === false) level.allowSynth = false;
    const score = difficultyScore(level, teach);
    candidates.push({ level, score, key, glyph: E.glyphWord(sol) });
  }

  // Enumerate small boards exhaustively for stubborn recipes
  if (candidates.length < 3) {
    const cells = n * n;
    const maxMask = 1 << cells;
    for (let mask = 1; mask < maxMask && candidates.length < 40; mask++) {
      const start = Array.from({ length: n }, () => Array(n).fill(0));
      for (let i = 0; i < cells; i++) {
        if (mask & (1 << i)) start[Math.floor(i / n)][i % n] = 1;
      }
      const goal = E.applyWord(start, teach);
      if (E.boardsEqual(start, goal)) continue;
      const sol = verifyCandidate(start, goal, teach, allowOps, allowSynth);
      if (!sol) continue;
      const key = pretty(start) + "->" + pretty(goal) + "|" + recipe.teach;
      if (usedKeys.has(key)) continue;
      const level = {
        chapter: recipe.chapter,
        title: recipe.title,
        teach: recipe.teach,
        allowOps,
        story: recipe.story || "",
        start,
        goal,
        len: teach.length,
      };
      if (recipe.allowSynth === false) level.allowSynth = false;
      candidates.push({
        level,
        score: difficultyScore(level, teach),
        key,
        glyph: E.glyphWord(sol),
      });
    }
  }

  // Drop combos / multi-beat: drop single-dot toys (too easy mid-campaign).
  const wantsBody =
    teach.length >= 2 && (teach.includes("H") || teach.length >= 3 || (recipe.allowOps || []).length >= 4);
  let pool = candidates;
  if (wantsBody) {
    const dense = candidates.filter(
      (c) => solids(c.level.start) >= 3 || solids(c.level.goal) >= 3
    );
    if (dense.length) pool = dense;
  }

  pool.sort((a, b) => a.score - b.score);
  if (!pool.length) return null;
  // Early recipes: easier third. Dense / long teaches: upper half.
  const hardBias = wantsBody;
  let pick;
  if (hardBias) {
    const hi = Math.floor(pool.length * 0.55);
    pick = pool[Math.min(pool.length - 1, Math.max(hi, 1))];
  } else {
    const band = Math.max(1, Math.ceil(pool.length / 3));
    pick = pool[Math.min(1, band - 1)] || pool[0];
  }
  usedKeys.add(pick.key);
  return pick;
}

function boardLiteral(b) {
  return `P("${pretty(b)}")`;
}

function emitLevels(levels) {
  const lines = [];
  lines.push(`/**`);
  lines.push(` * SHIFT levels — generated by gen-batch.js`);
  lines.push(` * Curriculum: Ch1 手法 → Ch2 对准 → Ch3 借向 → Ch4 连落`);
  lines.push(` * Re-run: node shift6/gen-batch.js --write`);
  lines.push(` */`);
  lines.push(`function P(pat) {`);
  lines.push(`  return pat.trim().split(/\\s+/).map((row) => row.split("").map(Number));`);
  lines.push(`}`);
  lines.push(``);
  lines.push(`const CHAPTERS = {`);
  for (const [id, meta] of Object.entries(CHAPTERS)) {
    lines.push(
      `  ${id}: { name: ${JSON.stringify(meta.name)}, seal: ${JSON.stringify(meta.seal)}, line: ${JSON.stringify(meta.line)} },`
    );
  }
  lines.push(`};`);
  lines.push(``);
  lines.push(`const LEVELS = [`);

  let lastCh = null;
  levels.forEach((L, i) => {
    if (L.chapter !== lastCh) {
      const meta = CHAPTERS[L.chapter];
      lines.push(`  // ——— ${L.chapter}. ${meta.name} ———`);
      lastCh = L.chapter;
    }
    lines.push(`  {`);
    lines.push(`    id: ${i + 1},`);
    lines.push(`    chapter: ${L.chapter},`);
    lines.push(`    title: ${JSON.stringify(L.title)},`);
    lines.push(`    teach: ${JSON.stringify(L.teach)},`);
    lines.push(`    allowOps: ${JSON.stringify(L.allowOps)},`);
    if (L.allowSynth === false) lines.push(`    allowSynth: false,`);
    lines.push(`    story: ${JSON.stringify(L.story || "")},`);
    lines.push(`    start: ${boardLiteral(L.start)},`);
    lines.push(`    goal: ${boardLiteral(L.goal)},`);
    lines.push(`    len: ${L.len},`);
    lines.push(`  },`);
  });

  lines.push(`];`);
  lines.push(``);
  lines.push(`if (typeof window !== "undefined") {`);
  lines.push(`  window.LEVELS = LEVELS;`);
  lines.push(`  window.CHAPTERS = CHAPTERS;`);
  lines.push(`}`);
  lines.push(`if (typeof module !== "undefined") module.exports = { LEVELS, CHAPTERS, P };`);
  lines.push(``);
  return lines.join("\n");
}

function main() {
  const used = new Set();
  const picked = [];
  const report = [];

  for (const recipe of CURRICULUM) {
    const hit = generateForRecipe(recipe, used);
    if (!hit) {
      console.error("FAIL recipe", recipe.title, recipe.teach);
      process.exit(1);
    }
    picked.push(hit.level);
    report.push({
      title: recipe.title,
      teach: recipe.teach,
      score: Math.round(hit.score * 10) / 10,
      glyph: hit.glyph,
      chapter: recipe.chapter,
    });
  }

  // Within each chapter, keep curriculum order but assert non-decreasing soft difficulty
  // (pedagogy > pure score). Log scores for inspection.
  console.log("difficulty curve:");
  let prev = -1;
  for (const r of report) {
    const warn = r.score + 4 < prev && r.chapter === report[report.indexOf(r) - 1]?.chapter ? " ⚠ dip" : "";
    console.log(
      `  ch${r.chapter} ${String(r.title).padEnd(8)} ${r.teach.padEnd(8)} score=${String(r.score).padStart(5)}  ${r.glyph}${warn}`
    );
    prev = r.score;
  }

  // Ch1 keeps teach order (字母表). Ch2–4 sort easy→hard by score.
  const byCh = { 1: [], 2: [], 3: [], 4: [] };
  picked.forEach((L, i) => {
    byCh[L.chapter].push({ L, score: report[i].score });
  });
  for (const ch of [2, 3, 4]) {
    byCh[ch].sort((a, b) => a.score - b.score || a.L.len - b.L.len);
  }
  const final = [1, 2, 3, 4].flatMap((ch) => byCh[ch].map((x) => x.L));

  console.log("\nfinal easy→hard (ch2–4 sorted):");
  final.forEach((L, i) => {
    const sc = difficultyScore(L, parseTeach(L.teach));
    console.log(`  ${String(i + 1).padStart(2)} ch${L.chapter} ${L.title} ${L.teach} score=${Math.round(sc * 10) / 10}`);
  });

  const text = emitLevels(final);
  if (WRITE) {
    const out = path.join(__dirname, "levels.js");
    fs.writeFileSync(out, text, "utf8");
    console.log(`\nwrote ${out} (${final.length} levels)`);
  } else {
    console.log("\n(dry-run; pass --write to emit levels.js)");
  }
}

main();
