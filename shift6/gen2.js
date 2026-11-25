/** Deeper levels with multiple distinct ops */
const { cloneBoard, applyOp, solve, boardKey, OP_ORDER } = require("./engine.js");

function parse(pat) {
  return pat.trim().split(/\s+/).map((row) => row.split("").map(Number));
}
function pretty(b) {
  return b.map((r) => r.join("")).join(" ");
}

const goals = [
  parse("000 010 000"),
  parse("100 010 001"),
  parse("110 010 011"),
  parse("111 000 111"),
  parse("010 111 010"),
  parse("1000 0100 0010 0001"),
  parse("0110 1001 1001 0110"),
  parse("1110 1000 1000 1111"),
  parse("1111 1001 1001 1111"),
  parse("00100 01110 11111 01110 00100"),
];

const out = [];
for (const goal of goals) {
  const seen = new Set([boardKey(goal)]);
  let frontier = [{ b: cloneBoard(goal), path: [] }];
  for (let d = 1; d <= 6; d++) {
    const next = [];
    for (const { b, path } of frontier) {
      for (const op of OP_ORDER) {
        const nb = applyOp(b, op);
        const k = boardKey(nb);
        if (seen.has(k)) continue;
        seen.add(k);
        const p2 = path.concat(op);
        next.push({ b: nb, path: p2 });
        if (d >= 2) {
          const sol = solve(nb, goal, d);
          if (sol && sol.length === d) {
            const uniq = new Set(sol).size;
            if (uniq >= Math.min(2, d)) {
              out.push({
                n: goal.length,
                start: pretty(nb),
                goal: pretty(goal),
                sol: sol.map((x) => (x === "Shift" ? "⇧" : x)).join(""),
                raw: sol,
                len: d,
                uniq,
              });
            }
          }
        }
      }
    }
    frontier = next;
    if (frontier.length > 8000) frontier = frontier.slice(0, 8000);
  }
}

out.sort((a, b) => a.len - b.len || b.uniq - a.uniq);
const picked = [];
const usedGoals = new Map();
for (const L of out) {
  const g = L.goal;
  const c = usedGoals.get(g) || 0;
  if (c >= 3) continue;
  usedGoals.set(g, c + 1);
  picked.push(L);
  if (picked.length >= 40) break;
}
console.log(JSON.stringify(picked, null, 2));
