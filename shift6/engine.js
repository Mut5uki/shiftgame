/**
 * SHIFT-6 transform engine
 * Board: n x n, values 0|1, row-major string key for hashing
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

/** S: each row cyclic shift left by 1 */
function opS(b) {
  const n = b.length;
  const o = cloneBoard(b);
  for (let y = 0; y < n; y++) {
    const row = o[y];
    o[y] = row.slice(1).concat(row[0]);
  }
  return o;
}

/** H: reverse each row */
function opH(b) {
  return b.map((row) => row.slice().reverse());
}

/** I: invert */
function opI(b) {
  return b.map((row) => row.map((v) => v ^ 1));
}

/** F: reverse each column = reverse row order */
function opF(b) {
  return b.slice().reverse();
}

/** T: rotate 90 CW */
function opT(b) {
  const n = b.length;
  const o = Array.from({ length: n }, () => Array(n).fill(0));
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      o[x][n - 1 - y] = b[y][x];
    }
  }
  return o;
}

/** Shift: each column cyclic shift up by 1 */
function opShift(b) {
  const n = b.length;
  const o = cloneBoard(b);
  const first = o[0].slice();
  for (let y = 0; y < n - 1; y++) o[y] = o[y + 1].slice();
  o[n - 1] = first;
  return o;
}

const OPS = {
  S: { fn: opS, name: "S · 行左移", hint: "每一行循环向左移一格" },
  H: { fn: opH, name: "H · 水平翻", hint: "整盘左右镜像" },
  I: { fn: opI, name: "I · 反相", hint: "所有格 0↔1" },
  F: { fn: opF, name: "F · 竖直翻", hint: "整盘上下镜像" },
  T: { fn: opT, name: "T · 旋转", hint: "顺时针转 90°" },
  Shift: { fn: opShift, name: "⇧ · 列上移", hint: "每一列循环向上移一格" },
};

const OP_ORDER = ["S", "H", "I", "F", "T", "Shift"];

function applyOp(b, op) {
  return OPS[op].fn(b);
}

/** BFS shortest sequence from start to goal */
function solve(start, goal, maxDepth = 10) {
  if (boardsEqual(start, goal)) return [];
  const q = [{ b: start, moves: [] }];
  const seen = new Set([boardKey(start)]);
  let qi = 0;
  while (qi < q.length) {
    const { b, moves } = q[qi++];
    if (moves.length >= maxDepth) continue;
    for (const op of OP_ORDER) {
      const nb = applyOp(b, op);
      const k = boardKey(nb);
      if (seen.has(k)) continue;
      const nm = moves.concat(op);
      if (boardsEqual(nb, goal)) return nm;
      seen.add(k);
      q.push({ b: nb, moves: nm });
    }
  }
  return null;
}

/** Generate a level by applying random ops to a goal pattern */
function scramble(goal, steps, rng = Math.random) {
  let b = cloneBoard(goal);
  const moves = [];
  for (let i = 0; i < steps; i++) {
    const op = OP_ORDER[(rng() * OP_ORDER.length) | 0];
    b = applyOp(b, op);
    moves.push(op);
  }
  return { start: b, scramble: moves };
}

if (typeof window !== "undefined") {
  window.SHIFT6 = {
    cloneBoard,
    boardKey,
    boardsEqual,
    applyOp,
    solve,
    scramble,
    OPS,
    OP_ORDER,
  };
}

if (typeof module !== "undefined") {
  module.exports = {
    cloneBoard,
    boardKey,
    boardsEqual,
    applyOp,
    solve,
    scramble,
    OPS,
    OP_ORDER,
    opS,
    opH,
    opI,
    opF,
    opT,
    opShift,
  };
}
