/** Find short interesting levels. node shift6/gen.js */
const {
  cloneBoard,
  applyOp,
  solve,
  boardKey,
  OP_ORDER,
} = require("./engine.js");

function parse(pat) {
  return pat.trim().split(/\s+/).map((row) => row.split("").map(Number));
}

function pretty(b) {
  return b.map((r) => r.join("")).join(" ");
}

// Hand patterns
const goals = [
  parse("000 010 000"),
  parse("111 101 111"),
  parse("100 010 001"),
  parse("110 010 011"),
  parse("1111 1001 1001 1111"),
  parse("1000 0100 0010 0001"),
  parse("0110 1001 1001 0110"),
  parse("1110 1000 1000 1111"),
];

const interesting = [];

for (const goal of goals) {
  // BFS backward from goal by applying ops (same since we search forward from scrambled)
  // Try all sequences depth 1..4 as starts
  const seen = new Set([boardKey(goal)]);
  let frontier = [{ b: cloneBoard(goal), moves: [] }];
  for (let depth = 1; depth <= 5; depth++) {
    const next = [];
    for (const { b, moves } of frontier) {
      for (const op of OP_ORDER) {
        const nb = applyOp(b, op);
        const k = boardKey(nb);
        if (seen.has(k)) continue;
        seen.add(k);
        const path = moves.concat(op);
        const forward = solve(nb, goal, depth + 1);
        if (forward && forward.length === depth) {
          // prefer using >=2 distinct op types
          const uniq = new Set(forward).size;
          if (uniq >= 1) {
            interesting.push({
              n: goal.length,
              start: pretty(nb),
              goal: pretty(goal),
              sol: forward.join(""),
              len: forward.length,
              uniq,
            });
          }
        }
        next.push({ b: nb, moves: path });
      }
    }
    frontier = next;
  }
}

interesting.sort((a, b) => a.len - b.len || b.uniq - a.uniq);
const picked = [];
const used = new Set();
for (const L of interesting) {
  const id = L.start + "->" + L.goal;
  if (used.has(id)) continue;
  used.add(id);
  picked.push(L);
  if (picked.length >= 20) break;
}

console.log(JSON.stringify(picked, null, 2));
