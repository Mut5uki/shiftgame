(() => {
  const {
    cloneBoard,
    boardsEqual,
    applyOp,
    applyInv,
    applyWord,
    synthId,
    solve,
    LETTERS,
    glyphWord,
  } = window.SHIFT6;
  const LEVELS = window.LEVELS;
  const Audio = window.SHIFT_AUDIO;
  const SAVE_KEY = "shift6.progress";

  const boardCv = document.getElementById("board");
  const goalCv = document.getElementById("goal");
  const bctx = boardCv.getContext("2d");
  const gctx = goalCv.getContext("2d");
  const boardWrap = document.getElementById("boardWrap");
  const passRoot = document.getElementById("passSlots");
  const pendingEl = document.getElementById("pendingWord");

  let levelIndex = 0;
  let board = null;
  let goal = null;
  let startBoard = null;
  /** Strokes so far: each is "S" or "F:S". */
  let moves = [];
  let anim = null;
  let won = false;
  let locked = false;
  let synth = null;
  let particles = [];
  let unlockedMax = 0;
  let cleared = new Set();
  let inPlay = false;

  function loadProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}");
      unlockedMax = Math.max(0, Math.min(LEVELS.length - 1, Number(raw.unlockedMax) || 0));
      cleared = new Set(Array.isArray(raw.cleared) ? raw.cleared.map(Number) : []);
    } catch (e) {
      unlockedMax = 0;
      cleared = new Set();
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({ unlockedMax, cleared: Array.from(cleared) })
      );
    } catch (e) {}
  }

  function markCleared(index) {
    cleared.add(index);
    unlockedMax = Math.max(unlockedMax, Math.min(LEVELS.length - 1, index + 1));
    if (index >= LEVELS.length - 1) unlockedMax = LEVELS.length - 1;
    saveProgress();
  }

  function needsGuide() {
    const L = LEVELS[levelIndex];
    if (!L || won) return false;
    // 仅前 8 关给软引导；第 9 关起自己认
    if (levelIndex >= 8) return false;
    if (L.chapter === 1) return true;
    if (teachHasBorrow(L.teach)) return true;
    return false;
  }

  /** Icon-first keys (cf. The Other Way Around: rotate / mirror / drop). */
  const KEY_ICON = {
    S: `<svg class="ico" viewBox="0 0 32 32" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M6 8h16M6 16h16M6 24h16"/><path fill="currentColor" d="M4 8l4-3v6zm0 8l4-3v6zm0 8l4-3v6z"/></svg>`,
    H: `<svg class="ico" viewBox="0 0 32 32" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M8 6v14M16 4v16M24 6v14"/><path fill="currentColor" d="M8 24l-3-4h6zm8 2l-3-4h6zm8-2l-3-4h6z"/></svg>`,
    I: `<svg class="ico" viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="5" width="10" height="10" fill="currentColor"/><rect x="17" y="17" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M18 8h5v5M14 24h-5v-5"/></svg>`,
    F: `<svg class="ico" viewBox="0 0 32 32" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 3" d="M16 4v24"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M13 10H7l3-3M7 10l3 3M19 22h6l-3-3M25 22l-3 3"/></svg>`,
    T: `<svg class="ico" viewBox="0 0 32 32" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M8 14a8 8 0 1 1 2.3 5.7"/><path fill="currentColor" d="M24 8l1 7-7-1z"/></svg>`,
    Shift: `<svg class="ico" viewBox="0 0 32 32" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M10 12a6 6 0 1 1 1.8 4.2"/><path fill="currentColor" d="M22 8l.8 5.2-5.2-.8z"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M11 22v-5M11 22h5"/></svg>`,
  };
  const KEY_TITLE = {
    S: "S · 滑",
    H: "H · Drop · 落",
    I: "I · 反",
    F: "F · 翻",
    T: "T · 转",
    Shift: "⇧ · 借向",
  };

  function css(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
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

  function allowedOps() {
    const L = LEVELS[levelIndex];
    return L.allowOps && L.allowOps.length ? L.allowOps : LETTERS;
  }

  function synthAllowed() {
    return LEVELS[levelIndex].allowSynth !== false;
  }

  /** Expected solution: "S H" / "fs" / "fs T" (uppercase=verb, lowercase pair=borrow). */
  function parseTeach(teach) {
    try {
      const strokes = window.SHIFT6.parseTeach(teach);
      return strokes.length ? strokes : null;
    } catch (e) {
      return null;
    }
  }

  function teachHasBorrow(teach) {
    const t = String(teach || "");
    return /[shift]{2}/.test(t) || t.includes("⇧") || t.includes(":");
  }

  function strokeId(s) {
    return Array.isArray(s) ? String(s[0]) : String(s);
  }

  function expectedMoves() {
    const L = LEVELS[levelIndex];
    const fromTeach = parseTeach(L.teach);
    if (fromTeach && fromTeach.length === L.len) return fromTeach;
    const sol = solve(startBoard, goal, L.len, allowedOps(), 1, synthAllowed());
    return sol ? sol.map(strokeId) : null;
  }

  function movesMatchExpected(got, exp) {
    if (!exp || got.length !== exp.length) return false;
    return got.every((s, i) => strokeId(s) === strokeId(exp[i]));
  }

  function solidsOf(board) {
    const out = [];
    const n = board.length;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (board[y][x]) out.push({ x, y });
      }
    }
    return out;
  }

  function stepAnimFields(from, to, letter, opts) {
    const inv = !!(opts && opts.inv);
    const n = from.length;
    if (letter === "H") {
      return {
        stepKind: "drop",
        from,
        to,
        tracks: dropTracks(from, to),
        flash: false,
        dur: 210,
      };
    }
    if (letter === "I") {
      return {
        stepKind: "invert",
        from,
        to,
        flash: true,
        dur: 180,
      };
    }
    if (letter === "S") {
      const dx = inv ? 1 : -1;
      return {
        stepKind: "morph",
        morph: "slide",
        from,
        to,
        movers: solidsOf(from).map((p) => ({ x0: p.x, y0: p.y, dx, dy: 0 })),
        flash: false,
        dur: 180,
      };
    }
    if (letter === "F") {
      return {
        stepKind: "morph",
        morph: "flip",
        from,
        to,
        movers: solidsOf(from).map((p) => ({
          x0: p.x,
          y0: p.y,
          x1: n - 1 - p.x,
          y1: p.y,
        })),
        flash: false,
        dur: 200,
      };
    }
    if (letter === "T") {
      return {
        stepKind: "morph",
        morph: "turn",
        turnDir: inv ? -1 : 1,
        from,
        to,
        movers: solidsOf(from).map((p) => ({ x0: p.x, y0: p.y })),
        flash: false,
        dur: 240,
      };
    }
    return {
      stepKind: "cut",
      from,
      to,
      flash: false,
      dur: 140,
    };
  }

  /** 借向 ⇧AB：依次播放 A⁻¹ → B → A */
  function playBorrowAnim(from, a, b, finalTo) {
    const mid1 = applyInv(cloneBoard(from), a);
    const mid2 = applyOp(mid1, b);
    const steps = [
      { from: cloneBoard(from), to: mid1, letter: a, tag: "A⁻¹", inv: true },
      { from: mid1, to: mid2, letter: b, tag: "B", inv: false },
      { from: mid2, to: finalTo, letter: a, tag: "A", inv: false },
    ];
    anim = {
      kind: "borrow",
      a,
      b,
      steps,
      index: 0,
      t0: performance.now(),
      holdMs: 70,
      ...stepAnimFields(steps[0].from, steps[0].to, steps[0].letter, { inv: true }),
    };
    flashLetter(a);
    updatePendingBorrow(0);
  }

  function updatePendingBorrow(index) {
    if (!pendingEl) return;
    if (!anim || anim.kind !== "borrow") return;
    pendingEl.classList.add("show");
    const a = anim.a;
    const b = anim.b;
    const chain = [a + "⁻¹", b, a];
    const marks = chain.map((g, i) => (i === index ? "[" + g + "]" : g));
    pendingEl.textContent = "⇧ " + a + b + " · " + marks.join(" → ");
    setHintLine("借用展开：" + marks.join(" → "));
  }

  function advanceBorrowAnim() {
    if (!anim || anim.kind !== "borrow") return false;
    board = anim.to;
    boardWrap.classList.remove("flash");
    const next = anim.index + 1;
    if (next >= anim.steps.length) {
      anim = null;
      if (pendingEl) {
        pendingEl.textContent = "";
        pendingEl.classList.remove("show");
      }
      setHintLine("");
      updateChrome();
      evaluate();
      return true;
    }
    const step = anim.steps[next];
    flashLetter(step.letter);
    anim = {
      kind: "borrow",
      a: anim.a,
      b: anim.b,
      steps: anim.steps,
      index: next,
      t0: performance.now(),
      holdMs: 70,
      ...stepAnimFields(step.from, step.to, step.letter, { inv: !!step.inv }),
    };
    updatePendingBorrow(next);
    return true;
  }

  function dropTracks(from, to) {
    const n = from.length;
    const tracks = [];
    for (let x = 0; x < n; x++) {
      const ysFrom = [];
      const ysTo = [];
      for (let y = 0; y < n; y++) {
        if (from[y][x]) ysFrom.push(y);
        if (to[y][x]) ysTo.push(y);
      }
      const m = Math.min(ysFrom.length, ysTo.length);
      for (let i = 0; i < m; i++) {
        tracks.push({ x, y0: ysFrom[i], y1: ysTo[i] });
      }
    }
    return tracks;
  }

  function drawBoard(ctx, cv, data, opts = {}) {
    const n = data.length;
    const pad = opts.pad ?? 8;
    const w = cv.width;
    const h = cv.height;
    const size = Math.min(w, h) - pad * 2;
    const cell = size / n;
    const ox = (w - size) / 2;
    const oy = (h - size) / 2;
    const c0 = css("--cell0");
    const c1 = css("--cell1");
    const ghostRing = css("--ghost-ring") || css("--mark");
    const ink = css("--ink");
    const gap = Math.max(1.2, cell * 0.08);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = css("--paper");
    ctx.strokeStyle = css("--line");
    ctx.lineWidth = 1.5;
    roundRect(ctx, ox - 4, oy - 4, size + 8, size + 8, 3);
    ctx.fill();
    ctx.stroke();

    function paintCell(x, y, fill) {
      paintSolid(x, y, fill ? 1 : 0);
    }

    function paintSolid(xFrac, yFrac, fillAmt, scale) {
      const s = scale == null ? 1 : scale;
      if (s <= 0.02 && fillAmt) return;
      const cw0 = cell - gap * 2;
      const ch0 = cell - gap * 2;
      const cw = cw0 * (fillAmt ? s : 1);
      const ch = ch0 * (fillAmt ? s : 1);
      const px = ox + xFrac * cell + gap + (cw0 - cw) / 2;
      const py = oy + yFrac * cell + gap + (ch0 - ch) / 2;
      const r = Math.min(3, cw * 0.12);
      roundRect(ctx, px, py, Math.max(0.5, cw), Math.max(0.5, ch), r);
      ctx.fillStyle = fillAmt ? c1 : c0;
      ctx.fill();
      if (fillAmt) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    function paintAt(x, yFrac, fill) {
      paintSolid(x, yFrac, fill ? 1 : 0, 1);
    }

    function paintWrapped(x, y, fill) {
      paintAt(x, y, fill);
      if (x < 0) paintAt(x + n, y, fill);
      else if (x > n - 1) paintAt(x - n, y, fill);
      if (y < 0) paintAt(x, y + n, fill);
      else if (y > n - 1) paintAt(x, y - n, fill);
    }

    function paintGhosts(occupancy) {
      if (!opts.ghostGoal) return;
      const ring = Math.max(1.8, cell * 0.045);
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if (!opts.ghostGoal[y][x]) continue;
          const px = ox + x * cell + gap;
          const py = oy + y * cell + gap;
          const cw = cell - gap * 2;
          const ch = cell - gap * 2;
          const r = Math.min(3, cw * 0.12);
          const occ = occupancy ? occupancy[y][x] : data[y][x];
          if (!occ) {
            roundRect(ctx, px, py, cw, ch, r);
            ctx.fillStyle = css("--ghost");
            ctx.fill();
          }
          const inset = ring * 0.45;
          roundRect(ctx, px + inset, py + inset, cw - inset * 2, ch - inset * 2, Math.max(1, r - 1));
          ctx.strokeStyle = ghostRing;
          ctx.lineWidth = ring;
          ctx.stroke();
        }
      }
    }

    function paintEmptyGrid() {
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) paintCell(x, y, false);
      }
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(ox, oy, size, size);
    ctx.clip();

    if (opts.dropAnim) {
      const { tracks, t, from } = opts.dropAnim;
      paintEmptyGrid();
      const moving = new Set(tracks.map((tr) => tr.x + "," + tr.y0));
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if (from[y][x] && !moving.has(x + "," + y)) paintCell(x, y, true);
        }
      }
      for (const tr of tracks) {
        const y = tr.y0 + (tr.y1 - tr.y0) * t;
        paintAt(tr.x, y, true);
      }
      paintGhosts(data);
    } else if (opts.morphAnim) {
      const m = opts.morphAnim;
      const t = m.t;
      paintEmptyGrid();
      if (m.morph === "slide") {
        for (const mv of m.movers) {
          paintWrapped(mv.x0 + mv.dx * t, mv.y0 + (mv.dy || 0) * t, true);
        }
      } else if (m.morph === "flip") {
        for (const mv of m.movers) {
          paintAt(mv.x0 + (mv.x1 - mv.x0) * t, mv.y0 + (mv.y1 - mv.y0) * t, true);
        }
      } else if (m.morph === "turn") {
        const c = (n - 1) / 2;
        const ang = (Math.PI / 2) * m.turnDir * t;
        const cos = Math.cos(ang);
        const sin = Math.sin(ang);
        for (const mv of m.movers) {
          const dx = mv.x0 - c;
          const dy = mv.y0 - c;
          const x = c + dx * cos - dy * sin;
          const y = c + dx * sin + dy * cos;
          paintAt(x, y, true);
        }
      }
      paintGhosts(m.to || data);
    } else if (opts.invertAnim) {
      const { from, to, t } = opts.invertAnim;
      paintEmptyGrid();
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const a = from[y][x];
          const b = to[y][x];
          if (a && b) paintSolid(x, y, 1, 1);
          else if (a) paintSolid(x, y, 1, 1 - t);
          else if (b) paintSolid(x, y, 1, t);
        }
      }
      paintGhosts(t < 0.5 ? from : to);
    } else {
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) paintCell(x, y, data[y][x]);
      }
      paintGhosts();
    }
    ctx.restore();

    if (opts.particles) {
      for (const p of opts.particles) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.s, p.s);
      }
      ctx.globalAlpha = 1;
    }
  }

  function ease(t) {
    return t * t * (3 - 2 * t);
  }

  function boardSizeFor(n) {
    const room = Math.min(window.innerWidth - 120, window.innerHeight - 340);
    const base = Math.max(220, Math.min(400, Math.floor(room)));
    if (n <= 3) return base;
    // 大盘略放大画布，但限制上限以免撑破布局
    const bump = Math.min(160, (n - 3) * 40);
    return Math.min(base + bump, Math.max(base, Math.floor(room)));
  }

  function spawnBurst() {
    const cx = boardCv.width / 2;
    const cy = boardCv.height / 2;
    for (let i = 0; i < 18; i++) {
      const a = (Math.PI * 2 * i) / 18 + Math.random() * 0.2;
      const sp = 1.2 + Math.random() * 2.4;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 1,
        s: 2 + Math.random() * 2,
        color: Math.random() > 0.5 ? css("--mark") : css("--sand"),
      });
    }
  }

  function tickParticles() {
    particles = particles.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.04;
      p.life -= 0.03;
      return p.life > 0;
    });
  }

  function render() {
    let data = board;
    let dropAnim = null;
    let morphAnim = null;
    let invertAnim = null;
    if (anim) {
      const holdMs = anim.kind === "borrow" ? anim.holdMs || 0 : 0;
      const moveEnd = anim.t0 + anim.dur;
      const holdEnd = moveEnd + holdMs;
      const now = performance.now();
      if (anim.kind === "borrow" && now >= holdEnd) {
        advanceBorrowAnim();
        data = board;
      } else if (anim.kind !== "borrow" && now >= moveEnd) {
        board = anim.to;
        data = board;
        anim = null;
        boardWrap.classList.remove("flash");
        updateChrome();
        evaluate();
      } else {
        const raw = now >= moveEnd ? 1 : Math.min(1, (now - anim.t0) / anim.dur);
        const t = ease(raw);
        data = anim.to;
        if (anim.stepKind === "drop" || anim.kind === "drop") {
          dropAnim = { tracks: anim.tracks, t, from: anim.from };
        } else if (anim.stepKind === "morph") {
          morphAnim = {
            morph: anim.morph,
            movers: anim.movers,
            turnDir: anim.turnDir || 1,
            t,
            to: anim.to,
          };
        } else if (anim.stepKind === "invert") {
          invertAnim = { from: anim.from, to: anim.to, t };
          if (anim.flash && raw > 0.2 && raw < 0.65) boardWrap.classList.add("flash");
        } else {
          data = raw < 0.45 ? anim.from : anim.to;
          if (anim.flash && raw > 0.25 && raw < 0.55) boardWrap.classList.add("flash");
        }
      }
    }
    tickParticles();
    const size = boardSizeFor((data || board).length);
    if (boardCv.width !== size) {
      boardCv.width = size;
      boardCv.height = size;
    }
    drawBoard(bctx, boardCv, data, {
      ghostGoal: goal,
      pad: 10,
      particles,
      dropAnim,
      morphAnim,
      invertAnim,
    });
    const gs = Math.max(72, Math.min(110, 18 * goal.length + 36));
    if (goalCv.width !== gs) {
      goalCv.width = gs;
      goalCv.height = gs;
    }
    drawBoard(gctx, goalCv, goal, { pad: 6 });
  }

  function buildSlots() {
    const L = LEVELS[levelIndex];
    const over = moves.length > L.len;
    passRoot.classList.toggle("over", over);
    passRoot.innerHTML = "";
    for (let i = 0; i < L.len; i++) {
      const s = document.createElement("div");
      const active = !won && !over && i === moves.length;
      s.className = "slot" + (active ? " active" : "");
      if (moves[i]) {
        s.classList.add("filled");
        s.textContent = glyphWord(moves[i]);
      }
      passRoot.appendChild(s);
    }
    for (let i = L.len; i < moves.length; i++) {
      const s = document.createElement("div");
      s.className = "slot filled extra";
      s.textContent = glyphWord(moves[i]);
      passRoot.appendChild(s);
    }
  }

  function updatePending() {
    if (!pendingEl) return;
    if (anim && anim.kind === "borrow") {
      updatePendingBorrow(anim.index || 0);
      return;
    }
    if (!synth) {
      pendingEl.textContent = "";
      pendingEl.classList.remove("show");
      return;
    }
    pendingEl.classList.add("show");
    if (synth.stage === 1) {
      pendingEl.textContent = "⇧ → ? → ?";
    } else {
      pendingEl.textContent = "⇧ " + synth.a + " → ?";
    }
  }

  function setSynth(state) {
    synth = state;
    document.getElementById("keys").classList.toggle("armed", !!synth);
    const shiftBtn = document.querySelector('.key[data-mod="shift"]');
    if (shiftBtn) shiftBtn.classList.toggle("armed", !!synth);
    updatePending();
  }

  function updateChrome() {
    const storyEl = document.getElementById("storyLine");
    if (storyEl) storyEl.textContent = "";
    const levelCount = document.getElementById("levelCount");
    if (levelCount) {
      levelCount.textContent =
        String(levelIndex + 1).padStart(2, "0") + " / " + String(LEVELS.length).padStart(2, "0");
    }
    const nextBtn = document.getElementById("nextBtn");
    const canNext = won && levelIndex < LEVELS.length - 1;
    nextBtn.classList.toggle("show", canNext);
    nextBtn.disabled = !canNext;
    buildSlots();
    updatePending();
    updateGuide();
  }

  function nextGuideTarget() {
    if (!needsGuide() || locked || anim) return null;
    const expected = expectedMoves();
    if (!expected || moves.length >= expected.length) return null;
    for (let i = 0; i < moves.length; i++) {
      if (strokeId(moves[i]) !== strokeId(expected[i])) return null;
    }
    const next = strokeId(expected[moves.length]);
    if (next.includes(":")) {
      const [a, b] = next.split(":");
      if (!synth) return { el: document.querySelector('.key[data-mod="shift"]'), mark: "⇧" };
      if (synth.stage === 1) {
        return { el: document.querySelector('.key[data-letter="' + a + '"]'), mark: a };
      }
      return { el: document.querySelector('.key[data-letter="' + b + '"]'), mark: b };
    }
    if (synth) return null;
    return { el: document.querySelector('.key[data-letter="' + next + '"]'), mark: next };
  }

  function updateGuide() {
    const arrow = document.getElementById("guideArrow");
    const pad = document.getElementById("consolePad");
    document.querySelectorAll(".key.guide").forEach((el) => el.classList.remove("guide"));
    const target = nextGuideTarget();
    if (!arrow || !pad || !target || !target.el) {
      if (arrow) arrow.classList.remove("show");
      return;
    }
    target.el.classList.add("guide");
    requestAnimationFrame(() => {
      const padRect = pad.getBoundingClientRect();
      const keyRect = target.el.getBoundingClientRect();
      arrow.style.left = keyRect.left - padRect.left + keyRect.width / 2 + "px";
      arrow.style.top = keyRect.top - padRect.top + "px";
      arrow.dataset.mark = target.mark || "";
      arrow.classList.add("show");
    });
  }

  function openLevelSelect(fromPlay) {
    if (fromPlay) Audio.ui();
    buildLevelSelect();
    const el = document.getElementById("levelSelect");
    const closeBtn = document.getElementById("selectClose");
    el.classList.remove("hidden");
    el.setAttribute("aria-hidden", "false");
    if (closeBtn) closeBtn.classList.toggle("hidden", !fromPlay);
  }

  function closeLevelSelect() {
    try {
      if (Audio) Audio.ui();
    } catch (e) {}
    const el = document.getElementById("levelSelect");
    if (!el) return;
    el.classList.add("hidden");
    el.setAttribute("aria-hidden", "true");
  }

  function buildLevelSelect() {
    const root = document.getElementById("selectList");
    if (!root) return;
    root.innerHTML = "";
    const grid = document.createElement("div");
    grid.className = "select-grid";
    LEVELS.forEach((L, i) => {
      const btn = document.createElement("button");
      const isCleared = cleared.has(i);
      const isOpen = i <= unlockedMax;
      btn.type = "button";
      btn.className = "select-door";
      if (i === levelIndex && inPlay) btn.classList.add("current");
      if (isCleared) btn.classList.add("cleared");
      btn.disabled = !isOpen;
      btn.textContent = String(i + 1).padStart(2, "0");
      btn.setAttribute(
        "aria-label",
        "第 " + (i + 1) + " 关" + (isCleared ? "，已完成" : isOpen ? "，可进入" : "，未解锁")
      );
      if (isOpen) btn.addEventListener("click", () => enterLevel(i));
      grid.appendChild(btn);
      });
    root.appendChild(grid);
  }

  function enterLevel(i) {
    try {
      if (Audio) Audio.enter();
    } catch (e) {}
    closeLevelSelect();
    const cover = document.getElementById("cover");
    if (cover) {
      cover.classList.add("hidden");
      cover.setAttribute("aria-hidden", "true");
    }
    inPlay = true;
    loadLevel(i);
  }

  function buildKeys() {
    const root = document.getElementById("keys");
    root.innerHTML = "";
    for (const letter of LETTERS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "key";
      btn.dataset.letter = letter;
      btn.title = KEY_TITLE[letter];
      btn.setAttribute("aria-label", KEY_TITLE[letter]);
      btn.innerHTML = `${KEY_ICON[letter]}<span class="k">${letter}</span>`;
      btn.addEventListener("click", () => onLetter(letter));
      root.appendChild(btn);
    }
    const shiftBtn = document.createElement("button");
    shiftBtn.type = "button";
    shiftBtn.className = "key mod";
    shiftBtn.dataset.mod = "shift";
    shiftBtn.title = KEY_TITLE.Shift;
    shiftBtn.setAttribute("aria-label", KEY_TITLE.Shift);
    shiftBtn.innerHTML = `${KEY_ICON.Shift}<span class="k">⇧</span>`;
    shiftBtn.addEventListener("click", toggleSynth);
    root.appendChild(shiftBtn);
  }

  function toggleSynth() {
    if (won || anim || locked) return;
    if (synth) {
      Audio.ui();
      setSynth(null);
    } else {
      Audio.click("Shift");
      setSynth({ stage: 1 });
    }
    updateChrome();
  }

  function loadLevel(i) {
    levelIndex = Math.max(0, Math.min(LEVELS.length - 1, i));
    const L = LEVELS[levelIndex];
    startBoard = cloneBoard(L.start);
    board = cloneBoard(L.start);
    goal = cloneBoard(L.goal);
    moves = [];
    anim = null;
    won = false;
    locked = false;
    particles = [];
    setSynth(null);
    boardWrap.classList.remove("shake", "flash", "ok");
    setHintLine("");
    const boards = document.getElementById("boards");
    if (boards) {
      boards.style.animation = "none";
      void boards.offsetWidth;
      boards.style.animation = "";
    }
    updateChrome();
    render();
  }

  function commitStroke(stroke, flash) {
    moves.push(stroke);
    setHintLine("");
    Audio.click(stroke);
    const from = cloneBoard(board);
    const to = applyOp(from, stroke);
    if (String(stroke).includes(":")) {
      const [a, b] = String(stroke).split(":");
      updateChrome();
      playBorrowAnim(from, a, b, to);
    } else {
      playAnim(from, to, stroke);
      updateChrome();
    }
  }

  function onLetter(letter) {
    if (won || anim || locked) return;

    if (synth) {
      if (synth.stage === 1) {
        Audio.ui();
        flashLetter(letter);
        setSynth({ stage: 2, a: letter });
        updateChrome();
        return;
      }
      const a = synth.a;
      const b = letter;
      flashLetter(letter);
      setSynth(null);
      commitStroke(synthId(a, b), b === "I");
      return;
    }

    flashLetter(letter);
    commitStroke(letter, letter === "I");
  }

  function finishLevel() {
    won = true;
    locked = true;
    markCleared(levelIndex);
    boardWrap.classList.add("ok");
    spawnBurst();
    Audio.success();
    if (levelIndex >= LEVELS.length - 1) Audio.unlock();
    setHintLine(levelIndex >= LEVELS.length - 1 ? "全部归位。" : "");
    updateChrome();
  }

  function evaluate() {
    if (won || locked || anim) return;
    const L = LEVELS[levelIndex];
    const boardOk = boardsEqual(board, goal);
    if (moves.length > L.len) {
      if (boardOk) {
        setHintLine("形态对了，但超出 " + L.len + " 步，不能过关。");
        Audio.over();
      }
      return;
    }
    if (moves.length < L.len) return;
    const expected = expectedMoves();
    const exact = !!(expected && movesMatchExpected(moves, expected));
    if (exact || boardOk) {
      finishLevel();
      return;
    }
    Audio.fail();
    boardWrap.classList.add("shake");
    passRoot.querySelectorAll(".slot").forEach((s) => s.classList.add("bad"));
    setHintLine("未归位。可继续推演，或撤销重来。");
    locked = true;
    setTimeout(() => {
      boardWrap.classList.remove("shake");
      passRoot.querySelectorAll(".slot").forEach((s) => s.classList.remove("bad"));
      locked = false;
      updateChrome();
    }, 520);
  }

  function playAnim(from, to, stroke) {
    const letter = String(stroke);
    anim = {
      kind: letter === "H" ? "drop" : "step",
      t0: performance.now(),
      ...stepAnimFields(from, to, letter, { inv: false }),
    };
  }

  function flashLetter(letter) {
    const el = document.querySelector(`.key[data-letter="${letter}"]`);
    if (!el) return;
    el.classList.add("pressed");
    setTimeout(() => el.classList.remove("pressed"), 110);
  }

  function undo() {
    if (anim) return;
    // 过关后仍可撤销；失败抖动锁定期间除外
    if (locked && !won) return;
    if (synth) {
      Audio.ui();
      setSynth(null);
      updateChrome();
      return;
    }
    if (!moves.length) return;
    Audio.undo();
    won = false;
    locked = false;
    moves.pop();
    board = moves.length ? applyWord(cloneBoard(startBoard), moves) : cloneBoard(startBoard);
    setHintLine("");
    boardWrap.classList.remove("ok");
    updateChrome();
    render();
    evaluate();
  }

  function reset() {
    if (anim) return;
    Audio.reset();
    won = false;
    locked = false;
    moves = [];
    board = cloneBoard(startBoard);
    anim = null;
    setSynth(null);
    setHintLine("");
    boardWrap.classList.remove("shake", "ok");
    updateChrome();
    render();
  }

  function setHintLine(text, asNext) {
    const el = document.getElementById("hintLine");
    if (!el) return;
    el.textContent = text || "";
    el.classList.toggle("next-is", !!asNext && !!text);
  }

  /** 从当前盘求下一步；若仍贴着 teach 路径则优先用 teach。 */
  function nextHintStroke() {
    const L = LEVELS[levelIndex];
    const ops = allowedOps();
    const withSynth = synthAllowed();
    const expected = expectedMoves();
    if (expected && moves.length < expected.length) {
      let match = true;
      for (let i = 0; i < moves.length; i++) {
        if (strokeId(moves[i]) !== strokeId(expected[i])) {
          match = false;
          break;
        }
      }
      if (match) return strokeId(expected[moves.length]);
    }
    const maxD = Math.max(1, L.len);
    for (let d = 1; d <= maxD; d++) {
      const sol = solve(board, goal, d, ops, 1, withSynth);
      if (sol && sol.length) return strokeId(sol[0]);
    }
    return null;
  }

  function hint() {
    if (won || locked || anim) return;
    const stroke = nextHintStroke();
    if (!stroke) {
      Audio.ui();
      setHintLine("next is …");
      return;
    }
    Audio.hint();
    setHintLine("next is " + glyphWord(stroke), true);
  }

  function nextLevel() {
    if (!won || levelIndex >= LEVELS.length - 1) return;
    Audio.next();
    loadLevel(levelIndex + 1);
  }

  function openHelp() {
    Audio.ui();
    const el = document.getElementById("helpCard");
    el.classList.add("show");
    el.setAttribute("aria-hidden", "false");
  }

  function closeHelp() {
    Audio.ui();
    const el = document.getElementById("helpCard");
    el.classList.remove("show");
    el.setAttribute("aria-hidden", "true");
  }

  function toggleHelp() {
    if (document.getElementById("helpCard").classList.contains("show")) closeHelp();
    else openHelp();
  }

  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.key === "?" || e.key === "/" || e.key === "F1") {
      e.preventDefault();
      toggleHelp();
      return;
    }
    if (document.getElementById("helpCard").classList.contains("show")) {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        closeHelp();
      }
      return;
    }
    const selectEl = document.getElementById("levelSelect");
    if (selectEl && !selectEl.classList.contains("hidden")) {
      if (e.key === "Escape" && inPlay) {
        e.preventDefault();
        closeLevelSelect();
      }
      return;
    }
    if (!document.getElementById("cover").classList.contains("hidden")) return;
    const k = e.key;
    const code = e.code;
    if (k === "Shift" || code === "ShiftLeft" || code === "ShiftRight") {
      e.preventDefault();
      toggleSynth();
      return;
    }
    if (k === "Escape") {
      e.preventDefault();
      if (synth) {
        setSynth(null);
        updateChrome();
      }
      return;
    }
    if (k === "z" || k === "Z" || code === "KeyZ") {
      e.preventDefault();
      undo();
      return;
    }
    if ((k === "r" || k === "R" || code === "KeyR") && !e.shiftKey) {
      e.preventDefault();
      reset();
      return;
    }
    if (k === "Enter" || k === "ArrowRight") {
      e.preventDefault();
      if (won) nextLevel();
      return;
    }
    const letter = { s: "S", S: "S", h: "H", H: "H", i: "I", I: "I", f: "F", F: "F", t: "T", T: "T" }[k];
    if (letter) {
      e.preventDefault();
      onLetter(letter);
    }
  });

  document.getElementById("undoBtn").addEventListener("click", undo);
  document.getElementById("resetBtn").addEventListener("click", reset);
  document.getElementById("hintBtn").addEventListener("click", hint);
  document.getElementById("nextBtn").addEventListener("click", nextLevel);
  document.getElementById("helpBtn").addEventListener("click", openHelp);
  document.getElementById("helpClose").addEventListener("click", closeHelp);
  document.getElementById("helpCard").addEventListener("click", (e) => {
    if (e.target.id === "helpCard") closeHelp();
  });
  document.getElementById("muteBtn").addEventListener("click", () => {
    const m = Audio.toggleMute();
    document.getElementById("muteBtn").textContent = m ? "×" : "♪";
    document.getElementById("muteBtn").title = m ? "开启声音" : "静音";
    if (!m) Audio.ui();
  });
  document.getElementById("startBtn").addEventListener("click", () => {
    const cover = document.getElementById("cover");
    cover.classList.add("hidden");
    cover.setAttribute("aria-hidden", "true");
    try {
      if (Audio) {
        Audio.unlockCtx();
        Audio.startBed();
        Audio.enter();
      }
    } catch (e) {}
    openLevelSelect(false);
  });
  const mapBtn = document.getElementById("mapBtn");
  if (mapBtn) {
    mapBtn.addEventListener("click", () => {
      if (document.getElementById("cover") && !document.getElementById("cover").classList.contains("hidden")) return;
      openLevelSelect(!!inPlay);
    });
  }
  const selectClose = document.getElementById("selectClose");
  if (selectClose) {
    selectClose.addEventListener("click", () => {
      if (inPlay) closeLevelSelect();
    });
  }
  function loop() {
    if (anim || particles.length) render();
    requestAnimationFrame(loop);
  }

  window.addEventListener("resize", () => {
    if (board && goal) render();
    updateGuide();
  });

  loadProgress();
  buildKeys();
  startBoard = cloneBoard(LEVELS[0].start);
  board = cloneBoard(LEVELS[0].start);
  goal = cloneBoard(LEVELS[0].goal);
  updateChrome();
  render();
  requestAnimationFrame(loop);
})();
