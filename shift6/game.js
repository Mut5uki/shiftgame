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
  const LANG_KEY = "shift6.lang";
  /** Add a pack in I18N + an entry here to support another language. */
  const LANGS = [
    { id: "zh", label: "中文", html: "zh-CN" },
    { id: "en", label: "EN", html: "en" },
    { id: "ja", label: "日本語", html: "ja" },
  ];

  const I18N = {
    zh: {
      tag: "归位",
      lede: "match the seal",
      start: "开始",
      close: "关闭",
      creditsTitle: "Credits",
      creditsBody:
        "<strong>SHIFT</strong> · 归位<br />Game Off 2026<br /><br />design &amp; code · Mut5uki<br />type · DM Sans / DM Mono<br />bed · JRPG Piano by Joth (CC0)",
      helpTitle: "操作",
      helpS: "每一行向左滑一格",
      helpH: "Hit：实格沉底",
      helpI: "亮灭对调",
      helpF: "左右镜像",
      helpT: "顺时针转 90°",
      helpShift: "⇧AB = A⁻¹ → B → A",
      helpFoot:
        "槽位个数即最短步数；可继续多按推演，但超出不能过关。<br />Z 撤销 · R 重来 · Shift 借向 · 归位后 ▶ · ?",
      levelLabel: "关卡",
      mapTitle: "选关",
      helpBtnTitle: "说明 (?)",
      muteTitle: "静音",
      muteOnTitle: "开启声音",
      exitTitle: "退出到标题",
      goal: "目标",
      selectLevel: "选关",
      replay: "再推一次",
      nextTitle: "下一关",
      undoTitle: "撤销 (Z)",
      resetTitle: "重来 (R)",
      overPar: "形态对了，但超出 {n} 步，不能过关。",
      notDone: "未归位。可继续推演，或撤销重来。",
      pickA: "⇧AB：先选 A",
      pickB: "⇧{a}?：再选 B → {a}⁻¹ → B → {a}",
    },
    en: {
      tag: "return",
      lede: "match the seal",
      start: "Start",
      close: "Close",
      creditsTitle: "Credits",
      creditsBody:
        "<strong>SHIFT</strong><br />Game Off 2026<br /><br />design &amp; code · Mut5uki<br />type · DM Sans / DM Mono<br />bed · JRPG Piano by Joth (CC0)",
      helpTitle: "Controls",
      helpS: "Slide each row left by one",
      helpH: "Hit: solids fall down",
      helpI: "Invert lit and dark",
      helpF: "Mirror left–right",
      helpT: "Turn 90° clockwise",
      helpShift: "⇧AB = A⁻¹ → B → A",
      helpFoot:
        "Slots = shortest path; you may press more, but over-par cannot clear.<br />Z undo · R reset · Shift borrow · ▶ after clear · ?",
      levelLabel: "Level",
      mapTitle: "Level select",
      helpBtnTitle: "Help (?)",
      muteTitle: "Mute",
      muteOnTitle: "Unmute",
      exitTitle: "Back to title",
      goal: "Goal",
      selectLevel: "Levels",
      replay: "Play again",
      nextTitle: "Next",
      undoTitle: "Undo (Z)",
      resetTitle: "Reset (R)",
      overPar: "Shape matches, but over {n} moves — no clear.",
      notDone: "Not aligned. Keep going, or undo.",
      pickA: "⇧AB: pick A",
      pickB: "⇧{a}?: pick B → {a}⁻¹ → B → {a}",
    },
    ja: {
      tag: "帰位",
      lede: "match the seal",
      start: "はじめる",
      close: "閉じる",
      creditsTitle: "Credits",
      creditsBody:
        "<strong>SHIFT</strong> · 帰位<br />Game Off 2026<br /><br />design &amp; code · Mut5uki<br />type · DM Sans / DM Mono<br />bed · JRPG Piano by Joth (CC0)",
      helpTitle: "操作",
      helpS: "各行を左に1マスずらす",
      helpH: "Hit：実マスが下へ落ちる",
      helpI: "明暗を反転",
      helpF: "左右反転",
      helpT: "時計回りに90°回転",
      helpShift: "⇧AB = A⁻¹ → B → A",
      helpFoot:
        "スロット数＝最短手数。追加操作はできるが、超過するとクリア不可。<br />Z 戻す · R やり直す · Shift 借用 · クリア後 ▶ · ?",
      levelLabel: "ステージ",
      mapTitle: "ステージ選択",
      helpBtnTitle: "説明 (?)",
      muteTitle: "ミュート",
      muteOnTitle: "音声オン",
      exitTitle: "タイトルへ",
      goal: "目標",
      selectLevel: "ステージ",
      replay: "もう一度",
      nextTitle: "次へ",
      undoTitle: "戻す (Z)",
      resetTitle: "やり直す (R)",
      overPar: "形は合っているが、{n}手を超えたためクリアできない。",
      notDone: "まだ揃っていない。続けるか、戻してやり直そう。",
      pickA: "⇧AB：まず A を選ぶ",
      pickB: "⇧{a}?：次に B → {a}⁻¹ → B → {a}",
    },
  };

  let lang = "zh";
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved && I18N[saved]) lang = saved;
  } catch (e) {}

  function langMeta(id) {
    return LANGS.find((l) => l.id === id) || LANGS[0];
  }

  function t(key, vars) {
    let s = (I18N[lang] && I18N[lang][key]) || (I18N.en && I18N.en[key]) || (I18N.zh && I18N.zh[key]) || key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        s = s.split("{" + k + "}").join(String(vars[k]));
      });
    }
    return s;
  }

  function renderLangSelect() {
    const sel = document.getElementById("langSelect");
    if (!sel) return;
    if (sel.options.length !== LANGS.length) {
      sel.innerHTML = LANGS.map(
        (l) => `<option value="${l.id}">${l.label}</option>`
      ).join("");
    }
    sel.value = lang;
  }

  function applyLang() {
    document.documentElement.lang = langMeta(lang).html;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      el.innerHTML = t(el.getAttribute("data-i18n-html"));
    });
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      el.title = t(el.getAttribute("data-i18n-title"));
    });
    const nextBtn = document.getElementById("nextBtn");
    if (nextBtn) {
      nextBtn.title = t("nextTitle");
      nextBtn.setAttribute("aria-label", t("nextTitle"));
    }
    const undoBtn = document.getElementById("undoBtn");
    if (undoBtn) {
      undoBtn.title = t("undoTitle");
      undoBtn.setAttribute("aria-label", t("undoTitle"));
    }
    const resetBtn = document.getElementById("resetBtn");
    if (resetBtn) {
      resetBtn.title = t("resetTitle");
      resetBtn.setAttribute("aria-label", t("resetTitle"));
    }
    renderLangSelect();
    const muteBtn = document.getElementById("muteBtn");
    if (muteBtn && Audio && Audio.isMuted) {
      muteBtn.title = Audio.isMuted() ? t("muteOnTitle") : t("muteTitle");
    }
  }

  function setLang(next) {
    if (!I18N[next]) return;
    lang = next;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch (e) {}
    applyLang();
  }

  const boardCv = document.getElementById("board");
  const goalCv = document.getElementById("goal");
  const bctx = boardCv.getContext("2d");
  const gctx = goalCv.getContext("2d");
  const boardWrap = document.getElementById("boardWrap");
  const goalFrame = document.querySelector(".goal-frame");
  const consolePad = document.getElementById("consolePad");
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
  let winWaveT0 = 0;
  let lastFrameTime = performance.now();

  const boardSpring = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rot: 0,
    vrot: 0,
    sx: 1,
    sy: 1,
    vsx: 0,
    vsy: 0,
    active: false,
  };

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutBack(t, c1 = 1.45) {
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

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
    T: `<svg class="ico" viewBox="0 0 32 32" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M26 15.5A10 10 0 1 1 16 6.5c2.9 0 5.5 1 7.6 2.7"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M26 4.5v7h-7"/></svg>`,
    Shift: `<svg class="ico" viewBox="0 0 32 32" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M16 5.5L26 16.2h-5.2V26.5h-9.6V16.2H6L16 5.5z"/></svg>`,
  };
  const KEY_TITLE = {
    S: "Slide",
    H: "Hit",
    I: "Invert",
    F: "Flip",
    T: "Turn",
    Shift: "Shift · A⁻¹ → B → A",
  };

  function css(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function nudgeBoard({ x = 0, y = 0, rot = 0, sx = 1, sy = 1 } = {}) {
    if (prefersReducedMotion()) return;
    boardSpring.x += x;
    boardSpring.y += y;
    boardSpring.rot += rot;
    boardSpring.sx += sx - 1;
    boardSpring.sy += sy - 1;
    boardSpring.active = true;
  }

  function tickBoardSpring(dt) {
    if (!boardSpring.active) return;
    if (boardWrap.classList.contains("shake") || boardWrap.classList.contains("ok")) {
      boardWrap.style.transform = "";
      return;
    }
    const k = 280;
    const damp = 18;
    const step = Math.min(0.033, dt);

    boardSpring.vx += (-k * boardSpring.x - damp * boardSpring.vx) * step;
    boardSpring.vy += (-k * boardSpring.y - damp * boardSpring.vy) * step;
    boardSpring.vrot += (-k * boardSpring.rot - damp * boardSpring.vrot) * step;
    boardSpring.vsx += (-k * (boardSpring.sx - 1) - damp * boardSpring.vsx) * step;
    boardSpring.vsy += (-k * (boardSpring.sy - 1) - damp * boardSpring.vsy) * step;

    boardSpring.x += boardSpring.vx * step;
    boardSpring.y += boardSpring.vy * step;
    boardSpring.rot += boardSpring.vrot * step;
    boardSpring.sx += boardSpring.vsx * step;
    boardSpring.sy += boardSpring.vsy * step;

    const rest =
      Math.abs(boardSpring.x) < 0.04 &&
      Math.abs(boardSpring.y) < 0.04 &&
      Math.abs(boardSpring.rot) < 0.02 &&
      Math.abs(boardSpring.sx - 1) < 0.001 &&
      Math.abs(boardSpring.sy - 1) < 0.001 &&
      Math.abs(boardSpring.vx) < 0.08 &&
      Math.abs(boardSpring.vy) < 0.08 &&
      Math.abs(boardSpring.vrot) < 0.08;

    if (rest) {
      boardSpring.x = 0;
      boardSpring.y = 0;
      boardSpring.rot = 0;
      boardSpring.sx = 1;
      boardSpring.sy = 1;
      boardSpring.vx = 0;
      boardSpring.vy = 0;
      boardSpring.vrot = 0;
      boardSpring.vsx = 0;
      boardSpring.vsy = 0;
      boardSpring.active = false;
      boardWrap.style.transform = "";
      return;
    }

    boardWrap.style.transform =
      `translate3d(${boardSpring.x.toFixed(2)}px, ${boardSpring.y.toFixed(2)}px, 0) ` +
      `rotate(${boardSpring.rot.toFixed(2)}deg) ` +
      `scale(${boardSpring.sx.toFixed(4)}, ${boardSpring.sy.toFixed(4)})`;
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

  function solidsOf(b) {
    const out = [];
    const n = b.length;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (b[y][x]) out.push({ x, y });
      }
    }
    return out;
  }

  function alignmentStats(b, g) {
    if (!b || !g) return { matched: 0, total: 0, ratio: 0 };
    let matched = 0;
    let total = 0;
    for (let y = 0; y < b.length; y++) {
      for (let x = 0; x < b.length; x++) {
        if (g[y][x]) {
          total++;
          if (b[y][x]) matched++;
        }
      }
    }
    return { matched, total, ratio: total ? matched / total : 0 };
  }

  function boardGeometry(cssSize, n, pad = 10) {
    const size = cssSize - pad * 2;
    const cell = size / n;
    const ox = (cssSize - size) / 2;
    const oy = (cssSize - size) / 2;
    return { size, cell, ox, oy };
  }

  function cellCenterPx(x, y, n) {
    const cssSize = boardSizeFor(n);
    const { cell, ox, oy } = boardGeometry(cssSize, n, 10);
    return {
      x: ox + (x + 0.5) * cell,
      y: oy + (y + 0.5) * cell,
      cell,
    };
  }

  function spawnParticle(p) {
    if (prefersReducedMotion()) return;
    particles.push({
      shape: "circle",
      life: 1,
      decay: 0.03,
      vx: 0,
      vy: 0,
      g: 0.03,
      drag: 0.96,
      s: 4,
      rot: 0,
      vrot: 0,
      color: css("--mark"),
      ...p,
    });
  }

  function spawnDropDust(tracks, n, inv) {
    if (prefersReducedMotion()) return;
    const moved = tracks.filter((tr) => tr.y0 !== tr.y1);
    if (!moved.length) return;
    nudgeBoard({ y: inv ? -4.5 : 5, sx: 1.022, sy: 0.978 });
    for (const tr of moved) {
      const c = cellCenterPx(tr.x, tr.y1, n);
      const edgeY = inv ? c.y - c.cell * 0.36 : c.y + c.cell * 0.36;
      for (let side of [-1, 1]) {
        spawnParticle({
          shape: "circle",
          x: c.x + side * c.cell * 0.14,
          y: edgeY,
          vx: side * (0.9 + Math.random() * 1.1),
          vy: (inv ? 0.5 : -0.65) - Math.random() * 0.6,
          g: inv ? -0.02 : 0.02,
          s: 3 + Math.random() * 2.5,
          decay: 0.045,
          color: Math.random() > 0.35 ? css("--tray-edge") : css("--mark"),
        });
      }
    }
  }

  function spawnFlipSparks(n, isBorrow) {
    if (prefersReducedMotion()) return;
    const cssSize = boardSizeFor(n);
    const { size, ox, oy } = boardGeometry(cssSize, n, 10);
    const cx = ox + size / 2;
    const col = isBorrow ? css("--sand") : css("--mark");
    for (let i = 0; i < 6; i++) {
      const py = oy + size * (0.14 + (i / 5) * 0.72);
      spawnParticle({
        shape: "spark",
        x: cx,
        y: py,
        vx: (Math.random() - 0.5) * 2.2,
        vy: (Math.random() - 0.5) * 1.2,
        g: 0,
        s: 4 + Math.random() * 2.5,
        decay: 0.042,
        color: col,
      });
    }
  }

  function spawnAlignSparkles(from, to) {
    if (prefersReducedMotion() || !goal) return;
    const n = to.length;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (goal[y][x] && to[y][x] && !from[y][x]) {
          const c = cellCenterPx(x, y, n);
          for (let i = 0; i < 4; i++) {
            const a = (Math.PI * 2 * i) / 4 + Math.random() * 0.5;
            spawnParticle({
              shape: "circle",
              x: c.x,
              y: c.y,
              vx: Math.cos(a) * 1.1,
              vy: Math.sin(a) * 1.1,
              g: 0,
              s: 2.8,
              decay: 0.04,
              color: css("--mark"),
            });
          }
        }
      }
    }
  }

  function spawnRewindPuffs(from, to) {
    if (prefersReducedMotion()) return;
    const n = to.length;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (from[y][x] !== to[y][x]) {
          const c = cellCenterPx(x, y, n);
          for (let i = 0; i < 3; i++) {
            const a = Math.random() * Math.PI * 2;
            spawnParticle({
              shape: "circle",
              x: c.x,
              y: c.y,
              vx: Math.cos(a) * 0.85,
              vy: Math.sin(a) * 0.85,
              g: 0,
              s: 2.5 + Math.random() * 1.8,
              decay: 0.05,
              color: css("--tray-edge"),
            });
          }
        }
      }
    }
  }

  function spawnBurst() {
    if (prefersReducedMotion() || !board) return;
    const n = board.length;
    const cssSize = boardSizeFor(n);
    const cx = cssSize / 2;
    const cy = cssSize / 2;

    // Expanding soft ring shockwave
    spawnParticle({
      shape: "ring",
      x: cx,
      y: cy,
      r: cssSize * 0.14,
      vr: cssSize * 0.015,
      s: 3,
      decay: 0.026,
      color: css("--mark"),
    });

    // Cell-level celebratory confetti popping out of each solid tile
    const solids = solidsOf(board);
    const palette = [css("--mark"), css("--sand"), "#f7d788", "#9ec99b"];
    const shapes = ["circle", "roundRect", "spark"];
    for (const p of solids) {
      const c = cellCenterPx(p.x, p.y, n);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + Math.random() * 0.45;
        const sp = 1.4 + Math.random() * 2.4;
        spawnParticle({
          shape: shapes[(i + p.x + p.y) % shapes.length],
          x: c.x,
          y: c.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 1.1,
          g: 0.055,
          drag: 0.97,
          s: 3.5 + Math.random() * 3.2,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.18,
          decay: 0.019 + Math.random() * 0.01,
          color: palette[(i + p.x) % palette.length],
        });
      }
    }
  }

  function tickParticles() {
    if (!particles.length) return;
    particles = particles.filter((p) => {
      if (p.shape === "ring") {
        p.r += p.vr;
        p.life -= p.decay;
        return p.life > 0;
      }
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      p.life -= p.decay;
      return p.life > 0;
    });
  }

  function stepAnimFields(from, to, letter, opts = {}) {
    const inv = !!opts.inv;
    const n = from.length;
    const reduced = prefersReducedMotion();
    const scaleDur = (ms) => (reduced ? 12 : ms);

    if (letter === "H") {
      const tracks = dropTracks(from, to);
      const distances = tracks.map((tr) => Math.abs(tr.y1 - tr.y0)).filter((d) => d > 0);
      return {
        stepKind: "drop",
        inv,
        from,
        to,
        tracks,
        distances,
        landedFired: false,
        flash: false,
        dur: scaleDur(265),
      };
    }
    if (letter === "I") {
      return {
        stepKind: "invert",
        inv,
        from,
        to,
        flash: true,
        dur: scaleDur(245),
      };
    }
    if (letter === "S") {
      const dx = inv ? 1 : -1;
      return {
        stepKind: "morph",
        morph: "slide",
        inv,
        from,
        to,
        movers: solidsOf(from).map((p) => ({ x0: p.x, y0: p.y, dx, dy: 0 })),
        flash: false,
        dur: scaleDur(225),
      };
    }
    if (letter === "F") {
      return {
        stepKind: "morph",
        morph: "flip",
        inv,
        from,
        to,
        sparkFired: false,
        movers: solidsOf(from).map((p) => ({
          x0: p.x,
          y0: p.y,
          x1: n - 1 - p.x,
          y1: p.y,
        })),
        flash: false,
        dur: scaleDur(255),
      };
    }
    if (letter === "T") {
      return {
        stepKind: "morph",
        morph: "turn",
        inv,
        turnDir: inv ? -1 : 1,
        from,
        to,
        movers: solidsOf(from).map((p) => ({ x0: p.x, y0: p.y })),
        flash: false,
        dur: scaleDur(275),
      };
    }
    return {
      stepKind: "cut",
      from,
      to,
      flash: false,
      dur: scaleDur(140),
    };
  }

  function triggerStepFeel(stepFields, phase = "single") {
    const { stepKind, morph, inv, turnDir, distances, dur } = stepFields;
    const letter =
      stepKind === "drop"
        ? "H"
        : stepKind === "invert"
          ? "I"
          : morph === "slide"
            ? "S"
            : morph === "flip"
              ? "F"
              : morph === "turn"
                ? "T"
                : "";

    if (letter && Audio.step) {
      Audio.step(letter, { inv, phase, distances, dur });
    }
    if (morph === "slide") {
      nudgeBoard({ x: inv ? 3.8 : -3.8 });
    } else if (morph === "flip") {
      nudgeBoard({ sx: 0.968, sy: 1.024 });
    } else if (morph === "turn") {
      nudgeBoard({ rot: (turnDir || 1) * 2.5 });
    } else if (stepKind === "invert") {
      nudgeBoard({ sx: 1.018, sy: 1.018 });
    }
  }

  /** 借向 ⇧AB：依次播放 A⁻¹ → B → A */
  function playBorrowAnim(from, a, b, finalTo) {
    const mid1 = applyInv(cloneBoard(from), a);
    const mid2 = applyOp(mid1, b);
    const steps = [
      { from: cloneBoard(from), to: mid1, letter: a, tag: "A⁻¹", inv: true, phase: "aInv" },
      { from: mid1, to: mid2, letter: b, tag: "B", inv: false, phase: "b" },
      { from: mid2, to: finalTo, letter: a, tag: "A", inv: false, phase: "a" },
    ];
    const fields = stepAnimFields(steps[0].from, steps[0].to, steps[0].letter, { inv: true });
    anim = {
      kind: "borrow",
      a,
      b,
      steps,
      index: 0,
      t0: performance.now(),
      holdMs: prefersReducedMotion() ? 0 : 80,
      ...fields,
    };
    boardWrap.classList.add("borrowing");
    flashLetter(a);
    triggerStepFeel(fields, "aInv");
    updatePendingBorrow(0);
  }

  function updatePendingBorrow(index) {
    if (!pendingEl) return;
    if (!anim || anim.kind !== "borrow") return;
    pendingEl.classList.add("show");
    const a = anim.a;
    const b = anim.b;
    const chain = [a + "⁻¹", b, a];
    pendingEl.innerHTML = chain
      .map(
        (g, i) =>
          `<span class="pending-chip${i === index ? " active" : ""}">${g}</span>`
      )
      .join('<span class="pending-sep">→</span>');
    const marks = chain.map((g, i) => (i === index ? "[" + g + "]" : g));
    setHintLine("⇧" + a + b + "：" + marks.join(" → "));
  }

  function advanceBorrowAnim() {
    if (!anim || anim.kind !== "borrow") return false;
    const prevBoard = anim.steps[0].from;
    board = anim.to;
    boardWrap.classList.remove("flash");
    const next = anim.index + 1;
    if (next >= anim.steps.length) {
      const finalBoard = board;
      anim = null;
      boardWrap.classList.remove("borrowing");
      if (pendingEl) {
        pendingEl.textContent = "";
        pendingEl.classList.remove("show");
      }
      setHintLine("");
      onMoveSettled(prevBoard, finalBoard);
      updateChrome();
      evaluate();
      return true;
    }
    const step = anim.steps[next];
    const fields = stepAnimFields(step.from, step.to, step.letter, { inv: !!step.inv });
    flashLetter(step.letter);
    triggerStepFeel(fields, step.phase);
    anim = {
      kind: "borrow",
      a: anim.a,
      b: anim.b,
      steps: anim.steps,
      index: next,
      t0: performance.now(),
      holdMs: prefersReducedMotion() ? 0 : 80,
      ...fields,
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

  function syncCanvas(cv, cssSize) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const targetPx = Math.round(cssSize * dpr);
    if (cv.width !== targetPx || cv.height !== targetPx) {
      cv.width = targetPx;
      cv.height = targetPx;
    }
    if (cv.style.width !== cssSize + "px") {
      cv.style.width = cssSize + "px";
      cv.style.height = cssSize + "px";
    }
    return dpr;
  }

  function drawBoard(ctx, cssSize, dpr, data, opts = {}) {
    const n = data.length;
    const pad = opts.pad ?? 8;
    const { size, cell, ox, oy } = boardGeometry(cssSize, n, pad);
    const c0 = css("--cell0");
    const c1 = css("--cell1");
    const ghostRing = css("--ghost-ring") || css("--mark");
    const markCol = css("--mark");
    const sandCol = css("--sand");
    const ink = css("--ink");
    const gap = Math.max(1.4, cell * 0.085);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssSize, cssSize);

    // Paper tray inner border
    ctx.fillStyle = css("--paper");
    ctx.strokeStyle = opts.borrowing ? sandCol : css("--line");
    ctx.lineWidth = opts.borrowing ? 2 : 1.5;
    roundRect(ctx, ox - 4, oy - 4, size + 8, size + 8, 6);
    ctx.fill();
    ctx.stroke();

    function paintTile(xFrac, yFrac, fillAmt, tileOpts = {}) {
      const sx = tileOpts.sx == null ? 1 : tileOpts.sx;
      const sy = tileOpts.sy == null ? 1 : tileOpts.sy;
      const alpha = tileOpts.alpha == null ? 1 : tileOpts.alpha;
      const angle = tileOpts.angle || 0;
      const isGhostTrail = !!tileOpts.trail;

      if (fillAmt && (sx <= 0.02 || sy <= 0.02 || alpha <= 0.01)) return;

      const cw0 = cell - gap * 2;
      const ch0 = cell - gap * 2;
      const cw = cw0 * (fillAmt ? sx : 1);
      const ch = ch0 * (fillAmt ? sy : 1);
      const cx = ox + (xFrac + 0.5) * cell;
      const cy = oy + (yFrac + 0.5) * cell;
      const r = Math.min(6, Math.min(cw, ch) * 0.22);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);
      if (angle) ctx.rotate(angle);

      if (!fillAmt) {
        roundRect(ctx, -cw0 / 2, -ch0 / 2, cw0, ch0, Math.min(6, cw0 * 0.2));
        ctx.fillStyle = c0;
        ctx.fill();
        ctx.restore();
        return;
      }

      if (isGhostTrail) {
        roundRect(ctx, -cw / 2, -ch / 2, cw, ch, r);
        ctx.fillStyle = tileOpts.trailColor || "rgba(39, 53, 43, 0.16)";
        ctx.fill();
        ctx.restore();
        return;
      }

      // Cozy tactile block: soft base + crisp inner highlight & bottom lip
      roundRect(ctx, -cw / 2, -ch / 2, cw, ch, r);
      ctx.fillStyle = tileOpts.fillColor || c1;
      ctx.fill();

      // Subtle bottom tactile bevel
      if (ch > 8) {
        ctx.save();
        roundRect(ctx, -cw / 2, -ch / 2, cw, ch, r);
        ctx.clip();
        ctx.fillStyle = "rgba(15, 22, 17, 0.22)";
        ctx.fillRect(-cw / 2, ch / 2 - Math.max(2, ch * 0.1), cw, Math.max(2, ch * 0.12));
        ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
        ctx.fillRect(-cw / 2, -ch / 2, cw, Math.max(1.5, ch * 0.07));
        ctx.restore();
      }

      ctx.strokeStyle = tileOpts.winGlow ? markCol : ink;
      ctx.lineWidth = tileOpts.winGlow ? 1.6 : 1;
      roundRect(ctx, -cw / 2, -ch / 2, cw, ch, r);
      ctx.stroke();

      // Gentle alignment dot when solid rests on a goal cell
      if (tileOpts.matched) {
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2.2, Math.min(cw, ch) * 0.12), 0, Math.PI * 2);
        ctx.fillStyle = markCol;
        ctx.fill();
      }

      ctx.restore();
    }

    function paintCell(x, y, fill, tileOpts) {
      paintTile(x, y, fill ? 1 : 0, tileOpts);
    }

    function paintWrapped(x, y, fill, tileOpts) {
      paintTile(x, y, fill ? 1 : 0, tileOpts);
      if (x < 0) paintTile(x + n, y, fill ? 1 : 0, tileOpts);
      else if (x > n - 1) paintTile(x - n, y, fill ? 1 : 0, tileOpts);
      if (y < 0) paintTile(x, y + n, fill ? 1 : 0, tileOpts);
      else if (y > n - 1) paintTile(x, y - n, fill ? 1 : 0, tileOpts);
    }

    function paintGhosts(occupancy) {
      if (!opts.ghostGoal) return;
      const ring = Math.max(1.8, cell * 0.05);
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if (!opts.ghostGoal[y][x]) continue;
          const px = ox + x * cell + gap;
          const py = oy + y * cell + gap;
          const cw = cell - gap * 2;
          const ch = cell - gap * 2;
          const r = Math.min(6, cw * 0.2);
          const occ = occupancy ? occupancy[y][x] : data[y][x];
          if (!occ) {
            roundRect(ctx, px, py, cw, ch, r);
            ctx.fillStyle = css("--ghost");
            ctx.fill();
          }
          const inset = ring * 0.45;
          roundRect(
            ctx,
            px + inset,
            py + inset,
            cw - inset * 2,
            ch - inset * 2,
            Math.max(2, r - 1)
          );
          ctx.strokeStyle = occ ? markCol : ghostRing;
          ctx.lineWidth = occ ? ring * 1.15 : ring;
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
    roundRect(ctx, ox, oy, size, size, 4);
    ctx.clip();

    if (opts.dropAnim) {
      const { tracks, raw, from, inv } = opts.dropAnim;
      paintEmptyGrid();
      const moving = new Set(tracks.map((tr) => tr.x + "," + tr.y0));
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if (from[y][x] && !moving.has(x + "," + y)) {
            paintCell(x, y, true, { matched: !!(opts.ghostGoal && opts.ghostGoal[y][x]) });
          }
        }
      }
      const split = 0.72;
      for (const tr of tracks) {
        const dist = Math.abs(tr.y1 - tr.y0);
        if (dist === 0) {
          paintCell(tr.x, tr.y1, true, {
            matched: !!(opts.ghostGoal && opts.ghostGoal[tr.y1][tr.x]),
          });
          continue;
        }
        if (raw < split) {
          const u = raw / split;
          const grav = u * u;
          const y = tr.y0 + (tr.y1 - tr.y0) * grav;
          const stretch = Math.min(0.16, 0.06 + dist * 0.03) * u;
          paintTile(tr.x, y, 1, { sx: 1 - stretch * 0.72, sy: 1 + stretch });
        } else {
          const u = (raw - split) / (1 - split);
          const bounce = Math.sin(u * Math.PI) * (1 - u * 0.25);
          const impact = Math.min(0.24, 0.12 + dist * 0.035) * bounce;
          const yOffset = (inv ? -1 : 1) * impact * 0.12;
          paintTile(tr.x, tr.y1 + yOffset, 1, {
            sx: 1 + impact,
            sy: 1 - impact * 0.82,
            matched: !!(opts.ghostGoal && opts.ghostGoal[tr.y1][tr.x]),
          });
        }
      }
      paintGhosts(data);
    } else if (opts.morphAnim) {
      const m = opts.morphAnim;
      const raw = m.raw;
      paintEmptyGrid();
      if (m.morph === "slide") {
        const t = easeOutBack(raw, 1.15);
        const midPulse = Math.sin(Math.PI * clamp(raw, 0, 1));
        for (const mv of m.movers) {
          const xCur = mv.x0 + mv.dx * t;
          // Soft cartoon motion trail behind sliding tile
          paintWrapped(mv.x0 + mv.dx * Math.max(0, t - 0.35), mv.y0, true, {
            trail: true,
            sx: 0.92,
            sy: 0.86,
            alpha: 0.32 * (1 - raw),
          });
          paintWrapped(xCur, mv.y0 + (mv.dy || 0) * t, true, {
            sx: 1 + 0.11 * midPulse,
            sy: 1 - 0.08 * midPulse,
          });
        }
        // Subtle wrap-portal glow on left/right borders
        if (midPulse > 0.05) {
          ctx.fillStyle = opts.borrowing ? sandCol : markCol;
          ctx.globalAlpha = 0.28 * midPulse;
          ctx.fillRect(ox, oy, 3.5, size);
          ctx.fillRect(ox + size - 3.5, oy, 3.5, size);
          ctx.globalAlpha = 1;
        }
      } else if (m.morph === "flip") {
        const t = easeInOutCubic(raw);
        const flipCos = Math.abs(Math.cos(Math.PI * raw));
        const flipSin = Math.sin(Math.PI * raw);
        // Center symmetry axis beam
        ctx.save();
        ctx.strokeStyle = opts.borrowing ? sandCol : markCol;
        ctx.globalAlpha = 0.25 + 0.55 * flipSin;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(ox + size / 2, oy + 4);
        ctx.lineTo(ox + size / 2, oy + size - 4);
        ctx.stroke();
        ctx.restore();

        for (const mv of m.movers) {
          paintTile(mv.x0 + (mv.x1 - mv.x0) * t, mv.y0 + (mv.y1 - mv.y0) * t, 1, {
            sx: Math.max(0.08, flipCos),
            sy: 1 + 0.08 * flipSin,
          });
        }
      } else if (m.morph === "turn") {
        const t = easeOutBack(raw, 1.25);
        const c = (n - 1) / 2;
        const ang = (Math.PI / 2) * m.turnDir * t;
        const cos = Math.cos(ang);
        const sin = Math.sin(ang);

        // Subtle curved arc indicator around board center
        const arcPulse = Math.sin(Math.PI * clamp(raw, 0, 1));
        if (arcPulse > 0.05) {
          ctx.save();
          ctx.strokeStyle = opts.borrowing ? sandCol : markCol;
          ctx.globalAlpha = 0.28 * arcPulse;
          ctx.lineWidth = 2.5;
          ctx.lineCap = "round";
          ctx.beginPath();
          const rArc = size * 0.22;
          const a0 = -Math.PI / 2;
          const a1 = a0 + ang;
          ctx.arc(ox + size / 2, oy + size / 2, rArc, a0, a1, m.turnDir < 0);
          ctx.stroke();
          ctx.restore();
        }

        for (const mv of m.movers) {
          const dx = mv.x0 - c;
          const dy = mv.y0 - c;
          const x = c + dx * cos - dy * sin;
          const y = c + dx * sin + dy * cos;
          paintTile(x, y, 1, { angle: ang });
        }
      }
      paintGhosts(m.to || data);
    } else if (opts.invertAnim) {
      const { from, to, raw } = opts.invertAnim;
      paintEmptyGrid();
      const maxDiag = Math.max(1, 2 * (n - 1));
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const a = from[y][x];
          const b = to[y][x];
          const diag = (x + y) / maxDiag;
          const local = clamp((raw * 1.44 - diag * 0.44), 0, 1);
          if (local < 0.5) {
            if (a) {
              const s = 1 - easeOutCubic(local * 2);
              paintTile(x, y, 1, { sx: Math.max(0.06, s), sy: 1 + 0.06 * local });
            }
          } else {
            if (b) {
              const s = easeOutBack((local - 0.5) * 2, 1.4);
              paintTile(x, y, 1, {
                sx: Math.max(0.06, s),
                sy: Math.max(0.06, s),
                matched: !!(opts.ghostGoal && opts.ghostGoal[y][x]),
              });
            }
          }
        }
      }
      paintGhosts(raw < 0.5 ? from : to);
    } else if (opts.rewindAnim) {
      const { from, to, raw } = opts.rewindAnim;
      paintEmptyGrid();
      const t = easeOutBack(raw, 1.3);
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const a = from[y][x];
          const b = to[y][x];
          if (a && b) {
            paintCell(x, y, true, { matched: !!(opts.ghostGoal && opts.ghostGoal[y][x]) });
          } else if (b) {
            paintTile(x, y, 1, {
              sx: Math.max(0.06, t),
              sy: Math.max(0.06, t),
              matched: !!(opts.ghostGoal && opts.ghostGoal[y][x]),
            });
          } else if (a && raw < 0.5) {
            const s = 1 - raw * 2;
            paintTile(x, y, 1, { sx: s, sy: s, alpha: s });
          }
        }
      }
      paintGhosts(to);
    } else {
      // Idle or celebratory win wave
      const winElapsed = opts.winElapsed || 0;
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if (!data[y][x]) {
            paintCell(x, y, false);
            continue;
          }
          let sx = 1;
          let sy = 1;
          let winGlow = false;
          if (winElapsed > 0 && !prefersReducedMotion()) {
            const delay = (x + y) * 55;
            const local = clamp((winElapsed - delay) / 360, 0, 1);
            if (local > 0 && local < 1) {
              const hop = Math.sin(local * Math.PI);
              sx = 1 + 0.14 * hop;
              sy = 1 + 0.14 * hop;
              winGlow = true;
            } else if (local >= 1) {
              winGlow = true;
            }
          }
          paintCell(x, y, true, {
            sx,
            sy,
            winGlow,
            matched: !!(opts.ghostGoal && opts.ghostGoal[y][x]),
          });
        }
      }
      paintGhosts();
    }
    ctx.restore();

    if (opts.particles && opts.particles.length) {
      for (const p of opts.particles) {
        const a = Math.max(0, p.life);
        ctx.save();
        ctx.globalAlpha = a;
        if (p.shape === "ring") {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1, p.s * a);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.shape === "circle") {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, (p.s * 0.5) * (0.6 + 0.4 * a), 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === "spark") {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          const r = p.s * 0.65;
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.quadraticCurveTo(0, 0, r, 0);
          ctx.quadraticCurveTo(0, 0, 0, r);
          ctx.quadraticCurveTo(0, 0, -r, 0);
          ctx.quadraticCurveTo(0, 0, 0, -r);
          ctx.fill();
        } else {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          roundRect(ctx, -p.s / 2, -p.s / 2, p.s, p.s, 1.5);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  function boardSizeFor(n) {
    const stage = document.querySelector(".stage");
    const isNarrow = window.innerWidth <= 560;
    const overhead = isNarrow ? 156 : 56;
    const stageH =
      stage && stage.clientHeight > 120
        ? stage.clientHeight - overhead
        : window.innerHeight - (isNarrow ? 500 : 440);
    const room = Math.min(window.innerWidth - (isNarrow ? 56 : 160), stageH);
    const base = Math.max(180, Math.min(380, Math.floor(room)));
    if (n <= 3) return base;
    // 大盘略放大画布，但限制上限以免撑破布局
    const bump = Math.min(140, (n - 3) * 36);
    return Math.min(base + bump, Math.max(base, Math.floor(room)));
  }

  function onMoveSettled(fromBoard, toBoard) {
    if (!fromBoard || !toBoard || !goal) return;
    if (boardsEqual(toBoard, goal)) return;
    const before = alignmentStats(fromBoard, goal).matched;
    const afterStats = alignmentStats(toBoard, goal);
    if (afterStats.matched > before) {
      spawnAlignSparkles(fromBoard, toBoard);
      if (Audio.align) Audio.align(afterStats.ratio);
    }
  }

  function render(now = performance.now()) {
    const dt = Math.max(0.001, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    tickBoardSpring(dt);

    let data = board;
    let dropAnim = null;
    let morphAnim = null;
    let invertAnim = null;
    let rewindAnim = null;

    if (anim) {
      const holdMs = anim.kind === "borrow" ? anim.holdMs || 0 : 0;
      const moveEnd = anim.t0 + anim.dur;
      const holdEnd = moveEnd + holdMs;
      if (anim.kind === "borrow" && now >= holdEnd) {
        advanceBorrowAnim();
        data = board;
      } else if (anim.kind !== "borrow" && now >= moveEnd) {
        const prevBoard = anim.from;
        const isRewind = anim.kind === "rewind";
        board = anim.to;
        data = board;
        anim = null;
        boardWrap.classList.remove("flash");
        if (!isRewind) onMoveSettled(prevBoard, board);
        updateChrome();
        evaluate();
      } else {
        const raw = now >= moveEnd ? 1 : clamp((now - anim.t0) / anim.dur, 0, 1);
        data = anim.to;
        if (anim.stepKind === "drop" || anim.kind === "drop") {
          if (raw >= 0.72 && !anim.landedFired) {
            anim.landedFired = true;
            spawnDropDust(anim.tracks, anim.from.length, anim.inv);
          }
          dropAnim = { tracks: anim.tracks, raw, from: anim.from, inv: anim.inv };
        } else if (anim.stepKind === "morph") {
          if (anim.morph === "flip" && raw >= 0.48 && !anim.sparkFired) {
            anim.sparkFired = true;
            spawnFlipSparks(anim.from.length, anim.kind === "borrow");
          }
          morphAnim = {
            morph: anim.morph,
            movers: anim.movers,
            turnDir: anim.turnDir || 1,
            raw,
            to: anim.to,
          };
        } else if (anim.stepKind === "invert") {
          invertAnim = { from: anim.from, to: anim.to, raw };
          if (anim.flash && raw > 0.14 && raw < 0.6) boardWrap.classList.add("flash");
        } else if (anim.stepKind === "rewind") {
          rewindAnim = { from: anim.from, to: anim.to, raw };
        } else {
          data = raw < 0.45 ? anim.from : anim.to;
          if (anim.flash && raw > 0.25 && raw < 0.55) boardWrap.classList.add("flash");
        }
      }
    }

    tickParticles();

    const size = boardSizeFor((data || board).length);
    const dprB = syncCanvas(boardCv, size);
    const winElapsed =
      won && winWaveT0 ? Math.max(0, now - winWaveT0) : 0;

    drawBoard(bctx, size, dprB, data, {
      ghostGoal: goal,
      pad: 10,
      particles,
      dropAnim,
      morphAnim,
      invertAnim,
      rewindAnim,
      borrowing: !!(anim && anim.kind === "borrow"),
      winElapsed: winElapsed > 0 && winElapsed < 1100 ? winElapsed : 0,
    });

    const gs = Math.max(72, Math.min(110, 18 * goal.length + 36));
    const dprG = syncCanvas(goalCv, gs);
    drawBoard(gctx, gs, dprG, goal, { pad: 6 });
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
      pendingEl.innerHTML =
        '<span class="pending-chip active">⇧</span>' +
        '<span class="pending-sep">→</span>' +
        '<span class="pending-chip">?</span>' +
        '<span class="pending-sep">→</span>' +
        '<span class="pending-chip">?</span>';
    } else {
      pendingEl.innerHTML =
        `<span class="pending-chip">⇧</span>` +
        `<span class="pending-sep">·</span>` +
        `<span class="pending-chip active">${synth.a}</span>` +
        `<span class="pending-sep">→</span>` +
        `<span class="pending-chip">?</span>`;
    }
  }

  function setSynth(state) {
    synth = state;
    document.getElementById("keys").classList.toggle("armed", !!synth);
    if (consolePad) consolePad.classList.toggle("armed", !!synth);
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
    const pad = consolePad;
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
    closeEnding();
    closeLevelSelect();
    const cover = document.getElementById("cover");
    if (cover) {
      cover.classList.add("hidden");
      cover.setAttribute("aria-hidden", "true");
    }
    inPlay = true;
    loadLevel(i);
  }

  function exitToCover() {
    try {
      if (Audio) Audio.ui();
    } catch (e) {}
    anim = null;
    won = false;
    locked = false;
    particles = [];
    setSynth(null);
    setHintLine("");
    boardWrap.classList.remove("shake", "flash", "ok", "borrowing");
    if (goalFrame) goalFrame.classList.remove("pulse");
    closeHelp();
    closeEnding();
    closeLevelSelect();
    const cover = document.getElementById("cover");
    if (cover) {
      cover.classList.remove("hidden");
      cover.setAttribute("aria-hidden", "false");
    }
    inPlay = false;
    updateChrome();
    render();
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
    shiftBtn.innerHTML = `${KEY_ICON.Shift}<span class="k">shift</span>`;
    shiftBtn.addEventListener("click", toggleSynth);
    root.appendChild(shiftBtn);
  }

  function toggleSynth() {
    if (won || (anim && anim.kind !== "rewind") || locked) return;
    if (synth) {
      Audio.ui();
      setSynth(null);
      setHintLine("");
    } else {
      Audio.click("Shift");
      setSynth({ stage: 1 });
      setHintLine(t("pickA"));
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
    winWaveT0 = 0;
    particles = [];
    setSynth(null);
    boardWrap.classList.remove("shake", "flash", "ok", "borrowing");
    if (goalFrame) goalFrame.classList.remove("pulse");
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

  function commitStroke(stroke) {
    moves.push(stroke);
    setHintLine("");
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
    if (won || (anim && anim.kind !== "rewind") || locked) return;
    if (anim && anim.kind === "rewind") {
      board = anim.to;
      anim = null;
    }

    if (synth) {
      if (synth.stage === 1) {
        if (Audio.stageA) Audio.stageA();
        else Audio.ui();
        flashLetter(letter);
        setSynth({ stage: 2, a: letter });
        setHintLine(t("pickB", { a: letter }));
        updateChrome();
        return;
      }
      const a = synth.a;
      const b = letter;
      flashLetter(letter);
      setSynth(null);
      commitStroke(synthId(a, b));
      return;
    }

    flashLetter(letter);
    commitStroke(letter);
  }

  function openEnding() {
    const el = document.getElementById("ending");
    if (!el) return;
    const sub = document.getElementById("endingSub");
    if (sub) {
      sub.textContent =
        "SHIFT · " +
        String(LEVELS.length).padStart(2, "0") +
        " / " +
        String(LEVELS.length).padStart(2, "0");
    }
    closeLevelSelect();
    el.classList.remove("hidden");
    el.setAttribute("aria-hidden", "false");
  }

  function closeEnding() {
    const el = document.getElementById("ending");
    if (!el) return;
    el.classList.add("hidden");
    el.setAttribute("aria-hidden", "true");
  }

  function finishLevel() {
    won = true;
    locked = true;
    winWaveT0 = performance.now();
    markCleared(levelIndex);
    boardWrap.classList.remove("borrowing");
    boardWrap.classList.add("ok");
    if (goalFrame) {
      goalFrame.classList.remove("pulse");
      void goalFrame.offsetWidth;
      goalFrame.classList.add("pulse");
    }
    nudgeBoard({ sx: 1.03, sy: 0.97, y: -3 });
    spawnBurst();
    Audio.success();
    if (levelIndex >= LEVELS.length - 1) {
      Audio.unlock();
      setHintLine("");
      window.setTimeout(() => openEnding(), prefersReducedMotion() ? 220 : 980);
    } else {
      setHintLine("");
    }
    updateChrome();
  }

  function evaluate() {
    if (won || locked || anim) return;
    const L = LEVELS[levelIndex];
    const boardOk = boardsEqual(board, goal);
    if (moves.length > L.len) {
      if (boardOk) {
        setHintLine(t("overPar", { n: L.len }));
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
    setHintLine(t("notDone"));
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
    const fields = stepAnimFields(from, to, letter, { inv: false });
    anim = {
      kind: letter === "H" ? "drop" : "step",
      t0: performance.now(),
      ...fields,
    };
    triggerStepFeel(fields, "single");
  }

  function flashLetter(letter) {
    const el = document.querySelector(`.key[data-letter="${letter}"]`);
    if (!el) return;
    el.classList.remove("pressed");
    void el.offsetWidth;
    el.classList.add("pressed");
    setTimeout(() => el.classList.remove("pressed"), 180);
  }

  function undo() {
    if (anim && anim.kind !== "rewind") return;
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
    const prevBoard = anim ? anim.to : cloneBoard(board);
    won = false;
    locked = false;
    winWaveT0 = 0;
    moves.pop();
    const targetBoard = moves.length ? applyWord(cloneBoard(startBoard), moves) : cloneBoard(startBoard);
    setHintLine("");
    boardWrap.classList.remove("ok", "borrowing");
    if (goalFrame) goalFrame.classList.remove("pulse");
    if (prefersReducedMotion()) {
      board = targetBoard;
      anim = null;
      updateChrome();
      render();
      evaluate();
      return;
    }
    nudgeBoard({ x: -2.5, sx: 0.985, sy: 1.015 });
    spawnRewindPuffs(prevBoard, targetBoard);
    anim = {
      kind: "rewind",
      stepKind: "rewind",
      from: prevBoard,
      to: targetBoard,
      t0: performance.now(),
      dur: 155,
    };
    updateChrome();
  }

  function reset() {
    if (anim && anim.kind !== "rewind") return;
    Audio.reset();
    const prevBoard = anim ? anim.to : cloneBoard(board);
    won = false;
    locked = false;
    winWaveT0 = 0;
    moves = [];
    const targetBoard = cloneBoard(startBoard);
    setSynth(null);
    setHintLine("");
    boardWrap.classList.remove("shake", "ok", "borrowing");
    if (goalFrame) goalFrame.classList.remove("pulse");
    if (prefersReducedMotion() || boardsEqual(prevBoard, targetBoard)) {
      board = targetBoard;
      anim = null;
      updateChrome();
      render();
      return;
    }
    nudgeBoard({ y: -3, sx: 0.98, sy: 1.02 });
    spawnRewindPuffs(prevBoard, targetBoard);
    anim = {
      kind: "rewind",
      stepKind: "rewind",
      from: prevBoard,
      to: targetBoard,
      t0: performance.now(),
      dur: 170,
    };
    updateChrome();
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
    const creditsEl = document.getElementById("creditsCard");
    if (creditsEl && creditsEl.classList.contains("show")) {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        closeCredits();
      }
      return;
    }
    if (document.getElementById("helpCard").classList.contains("show")) {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        closeHelp();
      }
      return;
    }
    const endingEl = document.getElementById("ending");
    if (endingEl && !endingEl.classList.contains("hidden")) {
      if (e.key === "Escape" || e.key === "Enter") {
        e.preventDefault();
        closeEnding();
        openLevelSelect(true);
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
    document.getElementById("muteBtn").title = m ? t("muteOnTitle") : t("muteTitle");
    if (!m) Audio.ui();
  });
  document.getElementById("exitBtn").addEventListener("click", () => {
    if (document.getElementById("cover") && !document.getElementById("cover").classList.contains("hidden")) return;
    exitToCover();
  });
  document.getElementById("langSelect").addEventListener("change", (e) => {
    try {
      if (Audio) Audio.ui();
    } catch (err) {}
    setLang(e.target.value);
  });
  function openCredits() {
    try {
      if (Audio) Audio.ui();
    } catch (e) {}
    const el = document.getElementById("creditsCard");
    if (!el) return;
    el.classList.add("show");
    el.setAttribute("aria-hidden", "false");
  }
  function closeCredits() {
    const el = document.getElementById("creditsCard");
    if (!el) return;
    el.classList.remove("show");
    el.setAttribute("aria-hidden", "true");
  }
  document.getElementById("creditsBtn").addEventListener("click", openCredits);
  document.getElementById("creditsClose").addEventListener("click", closeCredits);
  document.getElementById("creditsCard").addEventListener("click", (e) => {
    if (e.target.id === "creditsCard") closeCredits();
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
  const endingSelectBtn = document.getElementById("endingSelectBtn");
  if (endingSelectBtn) {
    endingSelectBtn.addEventListener("click", () => {
      Audio.ui();
      closeEnding();
      openLevelSelect(true);
    });
  }
  const endingReplayBtn = document.getElementById("endingReplayBtn");
  if (endingReplayBtn) {
    endingReplayBtn.addEventListener("click", () => {
      Audio.ui();
      closeEnding();
      enterLevel(0);
    });
  }
  const mapBtn = document.getElementById("mapBtn");
  if (mapBtn) {
    mapBtn.addEventListener("click", () => {
      if (document.getElementById("cover") && !document.getElementById("cover").classList.contains("hidden")) return;
      if (document.getElementById("ending") && !document.getElementById("ending").classList.contains("hidden")) return;
      openLevelSelect(!!inPlay);
    });
  }
  const selectClose = document.getElementById("selectClose");
  if (selectClose) {
    selectClose.addEventListener("click", () => {
      if (inPlay) closeLevelSelect();
    });
  }

  function loop(now) {
    const winActive = won && winWaveT0 && now - winWaveT0 < 1100;
    if (anim || particles.length || boardSpring.active || winActive) {
      render(now);
    } else {
      lastFrameTime = now;
    }
    requestAnimationFrame(loop);
  }

  window.addEventListener("resize", () => {
    if (board && goal) render();
    updateGuide();
  });

  loadProgress();
  buildKeys();
  applyLang();
  startBoard = cloneBoard(LEVELS[0].start);
  board = cloneBoard(LEVELS[0].start);
  goal = cloneBoard(LEVELS[0].goal);
  updateChrome();
  render();
  requestAnimationFrame(loop);
})();
