/**
 * SHIFT engine
 * Verbs: S slide, H hit/drop, I invert, F flip-LR, T turn-CW
 * Shift synthesis: ⇧ A B => A ∘ B ∘ A⁻¹
 * H formal inverse = rise (pack up); true drop is not invertible.
 */

function cloneBoard(b) {
  return b.map((row) => row.slice());
}

function boardKey(b) {
  return b.map((row) => row.join("")).join("/");
}

function boardsEqual(a, b) {
  return boardKey(a) === boardKey(b);
}

function opS(b) {
  return b.map((row) => row.slice(1).concat(row[0]));
}
function opSInv(b) {
  return b.map((row) => [row[row.length - 1]].concat(row.slice(0, -1)));
}

/** H · Drop: solids fall down per column. */
function opH(b) {
  const n = b.length;
  const o = Array.from({ length: n }, () => Array(n).fill(0));
  for (let x = 0; x < n; x++) {
    const solids = [];
    for (let y = 0; y < n; y++) if (b[y][x]) solids.push(1);
    const start = n - solids.length;
    for (let i = 0; i < solids.length; i++) o[start + i][x] = 1;
  }
  return o;
}
/** Formal inverse for synthesis: solids rise to top. */
function opHInv(b) {
  const n = b.length;
  const o = Array.from({ length: n }, () => Array(n).fill(0));
  for (let x = 0; x < n; x++) {
    const solids = [];
    for (let y = 0; y < n; y++) if (b[y][x]) solids.push(1);
    for (let i = 0; i < solids.length; i++) o[i][x] = 1;
  }
  return o;
}

function opI(b) {
  return b.map((row) => row.map((v) => v ^ 1));
}

/** F · Flip: left-right mirror. */
function opF(b) {
  return b.map((row) => row.slice().reverse());
}

function opT(b) {
  const n = b.length;
  const o = Array.from({ length: n }, () => Array(n).fill(0));
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) o[x][n - 1 - y] = b[y][x];
  }
  return o;
}
function opTInv(b) {
  const n = b.length;
  const o = Array.from({ length: n }, () => Array(n).fill(0));
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) o[n - 1 - x][y] = b[y][x];
  }
  return o;
}

const LETTERS = ["S", "H", "I", "F", "T"];

const OPS = {
  S: { fn: opS, inv: opSInv, name: "S · 行滑", hint: "每一行循环向左" },
  H: { fn: opH, inv: opHInv, name: "H · Drop", hint: "落：每列实格沉底" },
  I: { fn: opI, inv: opI, name: "I · 反相", hint: "所有格 0↔1" },
  F: { fn: opF, inv: opF, name: "F · 左右翻", hint: "左右镜像" },
  T: { fn: opT, inv: opTInv, name: "T · 顺转", hint: "顺时针 90°" },
};

const OP_BASE = LETTERS.slice();

function applyOp(b, op) {
  if (String(op).includes(":")) {
    const [a, bLetter] = op.split(":");
    return synthesize(b, a, bLetter);
  }
  return OPS[op].fn(b);
}

function applyInv(b, letter) {
  return OPS[letter].inv(b);
}

/** A ∘ B ∘ A⁻¹ */
function synthesize(board, a, b) {
  return OPS[a].fn(OPS[b].fn(applyInv(board, a)));
}

function synthId(a, b) {
  return a + ":" + b;
}

function glyphStroke(stroke) {
  if (String(stroke).includes(":")) {
    const [a, b] = stroke.split(":");
    return "⇧" + a + b;
  }
  return stroke;
}

function applyWord(b, word) {
  let cur = b;
  for (const s of word) cur = applyOp(cur, s);
  return cur;
}

function allStrokes(ops = OP_BASE, includeSynth = true) {
  const out = ops.slice();
  if (includeSynth) {
    for (const a of ops) for (const b of ops) out.push(synthId(a, b));
  }
  return out;
}

function allWords(maxCombo = 1, ops = OP_BASE, includeSynth = true) {
  return allStrokes(ops, includeSynth).map((s) => [s]);
}

function solve(start, goal, maxDepth = 8, ops = OP_BASE, maxCombo = 1, includeSynth = true) {
  if (boardsEqual(start, goal)) return [];
  const words = allWords(maxCombo, ops, includeSynth);
  const q = [{ b: start, moves: [] }];
  const seen = new Set([boardKey(start)]);
  let qi = 0;
  while (qi < q.length) {
    const { b, moves } = q[qi++];
    if (moves.length >= maxDepth) continue;
    for (const w of words) {
      const nb = applyWord(b, w);
      const k = boardKey(nb);
      if (seen.has(k)) continue;
      const nm = moves.concat([w]);
      if (boardsEqual(nb, goal)) return nm;
      seen.add(k);
      q.push({ b: nb, moves: nm });
    }
  }
  return null;
}

function solveExact(start, goal, len, ops = OP_BASE, maxCombo = 1, includeSynth = true) {
  const sol = solve(start, goal, len, ops, maxCombo, includeSynth);
  return sol && sol.length === len ? sol : null;
}

function glyphWord(word) {
  if (!Array.isArray(word)) return glyphStroke(word);
  return word
    .map((w) => glyphStroke(Array.isArray(w) ? w[0] : w))
    .join("");
}

if (typeof window !== "undefined") {
  window.SHIFT6 = {
    cloneBoard,
    boardKey,
    boardsEqual,
    applyOp,
    applyWord,
    applyInv,
    synthesize,
    synthId,
    solve,
    solveExact,
    OPS,
    OP_BASE,
    OP_ORDER: OP_BASE,
    LETTERS,
    allStrokes,
    allWords,
    glyphWord,
    glyphStroke,
  };
}

if (typeof module !== "undefined") {
  module.exports = {
    cloneBoard,
    boardKey,
    boardsEqual,
    applyOp,
    applyWord,
    applyInv,
    synthesize,
    synthId,
    solve,
    solveExact,
    OPS,
    OP_BASE,
    OP_ORDER: OP_BASE,
    LETTERS,
    allStrokes,
    allWords,
    glyphWord,
    glyphStroke,
    opS,
    opH,
    opI,
    opF,
    opT,
  };
}
