/** Soft SFX + looped CC0 bed track. */
(() => {
  let ctx = null;
  let muted = false;
  let bed = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, dur, gain, when, type) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = (when ?? c.currentTime) + 0.001;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function click(op) {
    if (op === "H" || (typeof op === "string" && op.includes(":") && op.endsWith("H"))) {
      tone(180, 0.09, 0.022, null, "sine");
      tone(90, 0.12, 0.014);
      return;
    }
    if (op === "Shift" || (typeof op === "string" && op.startsWith("⇧"))) {
      tone(320, 0.05, 0.016);
      return;
    }
    const map = { S: 392, I: 440, F: 349, T: 415 };
    tone(map[op] || 370, 0.045, 0.018);
  }

  function success() {
    const c = ensure();
    if (!c || muted) return;
    [523.25, 659.25].forEach((f, i) => tone(f, 0.16, 0.024, c.currentTime + i * 0.07));
  }

  function fail() {
    tone(196, 0.12, 0.016);
    tone(147, 0.16, 0.012);
  }

  function unlock() {
    const c = ensure();
    if (!c || muted) return;
    tone(523.25, 0.1, 0.02);
    tone(659.25, 0.2, 0.018, c.currentTime + 0.08);
  }

  function ensureBed() {
    if (bed) return bed;
    bed = new Audio("audio/bed.mp3");
    bed.loop = true;
    bed.preload = "auto";
    bed.volume = 0.16;
    bed.addEventListener("error", () => {
      console.warn("SHIFT bed track missing or failed to load");
    });
    return bed;
  }

  function startBed() {
    ensure();
    const a = ensureBed();
    if (muted) {
      a.pause();
      return;
    }
    a.volume = 0.16;
    const play = a.play();
    if (play && typeof play.catch === "function") play.catch(() => {});
  }

  function setMuted(m) {
    muted = m;
    const a = ensureBed();
    if (muted) {
      a.pause();
    } else {
      a.volume = 0.16;
      const play = a.play();
      if (play && typeof play.catch === "function") play.catch(() => {});
    }
  }

  function toggleMute() {
    setMuted(!muted);
    return muted;
  }

  window.SHIFT_AUDIO = {
    unlockCtx: ensure,
    click,
    success,
    fail,
    unlock,
    startBed,
    toggleMute,
    isMuted: () => muted,
  };
})();
