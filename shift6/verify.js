/** Verify every level has an exact-length solution under its gates. */
const E = require("./engine.js");
const { LEVELS } = require("./levels.js");

function opsFor(L) {
  return L.allowOps && L.allowOps.length ? L.allowOps.slice() : E.OP_BASE.slice();
}

function parseTeach(teach) {
  try {
    const strokes = E.parseTeach(teach);
    return strokes.length ? strokes : null;
  } catch (e) {
    return null;
  }
}

let failed = 0;
for (const L of LEVELS) {
  const ops = opsFor(L);
  const synth = L.allowSynth !== false;
  const sol = E.solveExact(L.start, L.goal, L.len, ops, 1, synth);
  const teach = parseTeach(L.teach);
  let teachOk = true;
  if (teach && teach.length === L.len) {
    const got = E.applyWord(L.start, teach);
    teachOk = E.boardsEqual(got, L.goal);
  }
  let minimal = true;
  if (L.len > 1) {
    const short = E.solve(L.start, L.goal, L.len - 1, ops, 1, synth);
    if (short) minimal = false;
  }
  const ok = !!sol && teachOk && minimal;
  if (!ok) {
    failed++;
    console.log(
      "FAIL",
      L.id,
      L.title,
      "sol",
      sol ? E.glyphWord(sol) : null,
      "teach",
      teachOk,
      "minimal",
      minimal,
      teach
    );
  } else {
    console.log("OK", L.id, L.title, E.glyphWord(sol));
  }
}
console.log(failed ? `\n${failed} failed` : `\nall ${LEVELS.length} OK`);
process.exit(failed ? 1 : 0);
