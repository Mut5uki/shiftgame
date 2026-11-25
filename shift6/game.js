(() => {
  const { cloneBoard, boardsEqual, applyOp, solve, OPS, OP_ORDER } = window.SHIFT6;
  const LEVELS = window.LEVELS;

  const boardCv = document.getElementById("board");
  const goalCv = document.getElementById("goal");
  const bctx = boardCv.getContext("2d");
  const gctx = goalCv.getContext("2d");

  let levelIndex = 0;
  let board = null;
  let goal = null;
  let history = [];
  let moveLog = [];
  let anim = null; // { from, to, op, t0, dur }
  let won = false;
  let hintSeq = null;

  const KEY_LABEL = {
    S: { k: "S", n: "行左移" },
    H: { k: "H", n: "水平翻" },
    I: { k: "I", n: "反相" },
    F: { k: "F", n: "竖直翻" },
    T: { k: "T", n: "旋转" },
    Shift: { k: "⇧", n: "列上移" },
  };

  function css(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function drawBoard(ctx, cv, data, opts = {}) {
    const n = data.length;
    const pad = opts.pad ?? 10;
    const w = cv.width;
    const h = cv.height;
    const size = Math.min(w, h) - pad * 2;
    const cell = size / n;
    const ox = (w - size) / 2;
    const oy = (h - size) / 2;
    const c0 = css("--cell0");
    const c1 = css("--cell1");
    const edge = css("--cell1-edge");
    const line = css("--line");
    const ghost = css("--ghost");

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = css("--bg1");
    ctx.fillRect(0, 0, w, h);

    if (opts.ghostGoal) {
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if (!opts.ghostGoal[y][x]) continue;
          const px = ox + x * cell;
          const py = oy + y * cell;
          ctx.fillStyle = ghost;
          ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
        }
      }
    }

    const gap = Math.max(1.5, cell * 0.06);
    const slide = opts.slide;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox, oy, size, size);
    ctx.clip();

    const drawCell = (x, y, v, extraX, extraY) => {
      const px = ox + x * cell + gap + (extraX || 0);
      const py = oy + y * cell + gap + (extraY || 0);
      const cw = cell - gap * 2;
      const ch = cell - gap * 2;
      const r = Math.min(6, cw * 0.18);
      roundRect(ctx, px, py, cw, ch, r);
      if (v) {
        const g = ctx.createLinearGradient(px, py, px, py + ch);
        g.addColorStop(0, c1);
        g.addColorStop(1, edge);
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = c0;
      }
      ctx.fill();
      ctx.strokeStyle = line;
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        let dx = 0;
        let dy = 0;
        if (slide) {
          if (slide.axis === "x") dx = slide.amount * cell;
          if (slide.axis === "y") dy = slide.amount * cell;
        }
        drawCell(x, y, data[y][x], dx, dy);
        // wrap ghost for cyclic slide
        if (slide && slide.axis === "x") {
          drawCell(x + (slide.amount < 0 ? n : -n), y, data[y][x], dx, dy);
        }
        if (slide && slide.axis === "y") {
          drawCell(x, y + (slide.amount < 0 ? n : -n), data[y][x], dx, dy);
        }
      }
    }
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function ease(t) {
    return t * t * (3 - 2 * t);
  }

  function render() {
    let data = board;
    let slide = null;
    if (anim) {
      const raw = Math.min(1, (performance.now() - anim.t0) / anim.dur);
      const t = ease(raw);
      if (raw >= 1) {
        board = anim.to;
        data = board;
        anim = null;
        checkWin();
      } else if (anim.op === "S") {
        data = anim.from;
        slide = { axis: "x", amount: -t };
      } else if (anim.op === "Shift") {
        data = anim.from;
        slide = { axis: "y", amount: -t };
      } else if (anim.op === "I") {
        data = raw < 0.4 ? anim.from : anim.to;
      } else {
        data = raw < 0.5 ? anim.from : anim.to;
      }
    }
    const size = boardSizeFor((data || board).length);
    if (boardCv.width !== size) {
      boardCv.width = size;
      boardCv.height = size;
    }
    drawBoard(bctx, boardCv, data, { ghostGoal: goal, pad: 12, slide });
    const gs = Math.max(88, Math.min(132, 22 * goal.length + 40));
    if (goalCv.width !== gs) {
      goalCv.width = gs;
      goalCv.height = gs;
    }
    drawBoard(gctx, goalCv, goal, { pad: 8 });
  }

  function boardSizeFor(n) {
    if (n <= 3) return 320;
    if (n === 4) return 360;
    return 400;
  }

  function updateChrome() {
    const L = LEVELS[levelIndex];
    document.getElementById("levelMeta").textContent = `${levelIndex + 1} / ${LEVELS.length}`;
    document.getElementById("levelTitle").textContent = L.title;
    document.getElementById("levelBlurb").textContent = L.blurb;
    const par = L.par;
    document.getElementById("moves").textContent =
      `步数 ${moveLog.length} · 标准 ${par}` +
      (moveLog.length ? ` · ${fmtMoves(moveLog)}` : "");
    document.getElementById("winBanner").classList.toggle("show", won);
    if (won) {
      const beat = moveLog.length <= par;
      document.getElementById("winText").textContent = beat
        ? `对齐了 · ${moveLog.length} 步（≤ 标准 ${par}）`
        : `对齐了 · ${moveLog.length} 步（标准 ${par}）`;
    }
    highlightTeach(L.teach);
  }

  function fmtMoves(arr) {
    return arr.map((op) => (op === "Shift" ? "⇧" : op)).join(" ");
  }

  function highlightTeach(teach) {
    const tokens = new Set(
      String(teach)
        .split("+")
        .map((s) => s.trim())
        .filter(Boolean)
    );
    document.querySelectorAll(".key").forEach((el) => {
      el.classList.toggle("teach", tokens.has(el.dataset.op));
    });
  }

  function buildKeys() {
    const root = document.getElementById("keys");
    root.innerHTML = "";
    for (const op of OP_ORDER) {
      const lab = KEY_LABEL[op];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "key";
      btn.dataset.op = op;
      btn.innerHTML = `<span class="k">${lab.k}</span><span class="n">${lab.n}</span>`;
      btn.addEventListener("click", () => doOp(op));
      root.appendChild(btn);
    }
  }

  function loadLevel(i) {
    levelIndex = Math.max(0, Math.min(LEVELS.length - 1, i));
    const L = LEVELS[levelIndex];
    board = cloneBoard(L.start);
    goal = cloneBoard(L.goal);
    history = [];
    moveLog = [];
    anim = null;
    won = false;
    hintSeq = null;
    document.getElementById("hintLine").textContent = "";
    updateChrome();
    render();
  }

  function doOp(op) {
    if (won || anim) return;
    const from = cloneBoard(board);
    const to = applyOp(board, op);
    history.push(from);
    moveLog.push(op);
    anim = { from, to, op, t0: performance.now(), dur: 160 };
    flashKey(op);
    updateChrome();
  }

  function flashKey(op) {
    const el = document.querySelector(`.key[data-op="${op}"]`);
    if (!el) return;
    el.classList.add("pressed");
    setTimeout(() => el.classList.remove("pressed"), 120);
  }

  function checkWin() {
    if (boardsEqual(board, goal)) {
      won = true;
      updateChrome();
    }
  }

  function undo() {
    if (anim || !history.length || won) return;
    board = history.pop();
    moveLog.pop();
    won = false;
    document.getElementById("winBanner").classList.remove("show");
    updateChrome();
    render();
  }

  function reset() {
    loadLevel(levelIndex);
  }

  function hint() {
    if (won) return;
    const cur = anim ? anim.to : board;
    const sol = solve(cur, goal, 8);
    if (!sol) {
      document.getElementById("hintLine").textContent = "提示：本局面未找到 ≤8 步解（可重置）。";
      return;
    }
    hintSeq = sol;
    const next = sol[0];
    const label = next === "Shift" ? "⇧ Shift" : next;
    document.getElementById("hintLine").textContent =
      `提示：下一步按 ${label}` +
      (sol.length > 1 ? ` · 共 ${sol.length} 步` : "");
  }

  function nextLevel() {
    if (levelIndex >= LEVELS.length - 1) {
      document.getElementById("winText").textContent = "全部通关。可以重玩或自己改 levels。";
      return;
    }
    loadLevel(levelIndex + 1);
  }

  // keyboard
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const k = e.key;
    if (k === "z" || k === "Z") {
      e.preventDefault();
      undo();
      return;
    }
    if (k === "r" || k === "R") {
      e.preventDefault();
      reset();
      return;
    }
    if (k === "?" || k === "/") {
      e.preventDefault();
      hint();
      return;
    }
    if (k === "Enter" && won) {
      e.preventDefault();
      nextLevel();
      return;
    }
    const map = {
      s: "S",
      S: "S",
      h: "H",
      H: "H",
      i: "I",
      I: "I",
      f: "F",
      F: "F",
      t: "T",
      T: "T",
      Shift: "Shift",
    };
    if (map[k]) {
      e.preventDefault();
      doOp(map[k]);
    }
  });

  document.getElementById("undoBtn").addEventListener("click", undo);
  document.getElementById("resetBtn").addEventListener("click", reset);
  document.getElementById("hintBtn").addEventListener("click", hint);
  document.getElementById("nextBtn").addEventListener("click", nextLevel);

  function loop() {
    if (anim) render();
    requestAnimationFrame(loop);
  }

  buildKeys();
  loadLevel(0);
  requestAnimationFrame(loop);
})();
