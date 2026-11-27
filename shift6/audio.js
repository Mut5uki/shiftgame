/** Soft procedural SFX + looped CC0 bed track. */
(() => {
  let ctx = null;
  let muted = false;
  let bed = null;
  let master = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.72;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function dest() {
    ensure();
    return master || ctx.destination;
  }

  function tone(freq, dur, gain, when, type, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = (when ?? c.currentTime) + 0.001;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo != null) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(dest());
    o.start(t0);
    o.stop(t0 + dur + 0.03);
  }

  function noiseBurst(dur, gain, when, hp) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = (when ?? c.currentTime) + 0.001;
    const n = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, n, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (hp) {
      const f = c.createBiquadFilter();
      f.type = "highpass";
      f.frequency.value = hp;
      src.connect(f);
      f.connect(g);
    } else {
      src.connect(g);
    }
    g.connect(dest());
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  /** Verb / key feedback */
  function click(op) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const s = String(op || "");

    if (s === "H" || (s.includes(":") && s.endsWith(":H"))) {
      tone(118, 0.13, 0.048, t, "sine", 58);
      tone(236, 0.08, 0.022, t, "triangle", 145);
      noiseBurst(0.055, 0.016, t, 180);
      return;
    }
    if (s === "S") {
      tone(392, 0.07, 0.038, t, "triangle");
      tone(523, 0.09, 0.024, t + 0.045, "sine");
      return;
    }
    if (s === "F") {
      tone(392, 0.055, 0.032, t, "sine");
      tone(294, 0.085, 0.022, t + 0.035, "triangle");
      return;
    }
    if (s === "T") {
      tone(330, 0.055, 0.03, t, "triangle");
      tone(415, 0.06, 0.024, t + 0.045, "triangle");
      tone(494, 0.09, 0.02, t + 0.09, "sine");
      return;
    }
    if (s === "I") {
      tone(247, 0.055, 0.028, t, "square");
      tone(494, 0.11, 0.026, t + 0.04, "sine");
      return;
    }
    if (s === "Shift" || s.startsWith("⇧")) {
      tone(330, 0.06, 0.026, t, "sine");
      tone(494, 0.11, 0.03, t + 0.045, "triangle");
      return;
    }
    if (s.includes(":")) {
      const [, b] = s.split(":");
      tone(262, 0.06, 0.026, t, "sine");
      tone(392, 0.07, 0.028, t + 0.045, "triangle");
      if (b === "H") {
        tone(110, 0.14, 0.042, t + 0.09, "sine", 52);
      } else {
        tone(523, 0.1, 0.024, t + 0.09, "sine");
      }
      return;
    }
    tone(440, 0.055, 0.026, t, "sine");
  }

  function ui() {
    tone(620, 0.035, 0.022, null, "sine");
  }

  function undo() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    tone(494, 0.06, 0.026, t, "triangle", 330);
    tone(330, 0.09, 0.018, t + 0.05, "sine");
  }

  function reset() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    tone(330, 0.055, 0.024, t, "sine");
    tone(220, 0.1, 0.02, t + 0.05, "triangle");
    noiseBurst(0.045, 0.012, t + 0.02, 400);
  }

  function hint() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    tone(587, 0.07, 0.026, t, "sine");
    tone(880, 0.13, 0.022, t + 0.07, "triangle");
  }

  function success() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone(f, 0.2, 0.038 - i * 0.005, t + i * 0.085, i > 1 ? "triangle" : "sine");
    });
    tone(1046.5, 0.35, 0.018, t + 0.26, "sine", 880);
  }

  function fail() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    tone(220, 0.12, 0.034, t, "triangle", 150);
    tone(155, 0.18, 0.026, t + 0.07, "sine", 105);
    noiseBurst(0.08, 0.014, t, 120);
  }

  function unlock() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    tone(392, 0.09, 0.026, t, "sine");
    tone(523.25, 0.11, 0.03, t + 0.08, "triangle");
    tone(659.25, 0.2, 0.028, t + 0.16, "sine");
  }

  function next() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    tone(440, 0.06, 0.026, t, "sine");
    tone(554, 0.1, 0.024, t + 0.055, "triangle");
  }

  function over() {
    tone(210, 0.1, 0.022, null, "sine", 160);
  }

  function enter() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    tone(330, 0.06, 0.024, t, "sine");
    tone(440, 0.1, 0.022, t + 0.055, "triangle");
  }

  function ensureBed() {
    if (bed) return bed;
    bed = new Audio("audio/bed.mp3");
    bed.loop = true;
    bed.preload = "auto";
    bed.volume = 0.14;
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
    a.volume = 0.14;
    const play = a.play();
    if (play && typeof play.catch === "function") play.catch(() => {});
  }

  function setMuted(m) {
    muted = m;
    const a = ensureBed();
    if (muted) {
      a.pause();
    } else {
      a.volume = 0.14;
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
    ui,
    undo,
    reset,
    hint,
    success,
    fail,
    unlock,
    next,
    over,
    enter,
    startBed,
    toggleMute,
    isMuted: () => muted,
  };
})();
