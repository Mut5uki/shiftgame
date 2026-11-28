/** Cozy procedural thinky-game SFX + room reverb + looped CC0 piano bed. */
(() => {
  let ctx = null;
  let muted = false;
  let bed = null;
  let master = null;
  let dryBus = null;
  let wetBus = null;
  let duckTimer = null;

  const BED_VOL = 0.14;
  // Soft C-major / F-major friendly pentatonic pitches for cozy UI & alignment cues
  const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  function createRoomImpulse(c, seconds = 0.65, decay = 3.2) {
    const len = Math.max(1, Math.floor(c.sampleRate * seconds));
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        const white = Math.random() * 2 - 1;
        // Gentle low-pass damping inside IR for a warm wooden room feel
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * env;
      }
    }
    return buf;
  }

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      master = ctx.createGain();
      master.gain.value = 0.85;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.16;

      dryBus = ctx.createGain();
      dryBus.gain.value = 1.0;

      wetBus = ctx.createGain();
      wetBus.gain.value = 0.22;

      const conv = ctx.createConvolver();
      conv.buffer = createRoomImpulse(ctx, 0.68, 3.4);

      const wetFilter = ctx.createBiquadFilter();
      wetFilter.type = "lowpass";
      wetFilter.frequency.value = 2600;

      dryBus.connect(master);
      wetBus.connect(conv);
      conv.connect(wetFilter);
      wetFilter.connect(master);

      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function route(node, wetAmt = 0.24) {
    ensure();
    if (!dryBus || !master) return;
    node.connect(dryBus);
    if (wetBus && wetAmt > 0) {
      const s = ctx.createGain();
      s.gain.value = wetAmt;
      node.connect(s);
      s.connect(wetBus);
    }
  }

  function jitter(val, amt = 0.024) {
    return val * (1 + (Math.random() * 2 - 1) * amt);
  }

  function tone(freq, dur, gain, when, type = "sine", slideTo = null, wet = 0.22) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = (when ?? c.currentTime) + 0.001;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(25, freq), t0);
    if (slideTo != null) {
      o.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(0.014, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    route(g, wet);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
  }

  /** Warm wooden marimba / kalimba voice with fast-decaying harmonic partial. */
  function marimba(freq, dur = 0.16, gain = 0.045, when = null, opts = {}) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = (when ?? c.currentTime) + 0.001;
    const f = jitter(freq, opts.jitter ?? 0.015);
    const wet = opts.wet ?? 0.26;
    const partial = opts.partial ?? 2.0;

    const o1 = c.createOscillator();
    const o2 = c.createOscillator();
    const g1 = c.createGain();
    const g2 = c.createGain();

    o1.type = "sine";
    o1.frequency.setValueAtTime(f, t0);
    if (opts.slideTo) {
      o1.frequency.exponentialRampToValueAtTime(Math.max(30, opts.slideTo), t0 + dur);
    }

    o2.type = "triangle";
    o2.frequency.setValueAtTime(f * partial, t0);

    g1.gain.setValueAtTime(0.0001, t0);
    g1.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.007);
    g1.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    g2.gain.setValueAtTime(0.0001, t0);
    g2.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * 0.32), t0 + 0.004);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(0.055, dur * 0.45));

    o1.connect(g1);
    o2.connect(g2);
    route(g1, wet);
    route(g2, wet * 0.7);

    o1.start(t0);
    o2.start(t0);
    o1.stop(t0 + dur + 0.03);
    o2.stop(t0 + dur + 0.03);
  }

  /** Soft glassy celesta / chime voice for harmonic accents. */
  function chime(freq, dur = 0.24, gain = 0.028, when = null, wet = 0.36) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = (when ?? c.currentTime) + 0.001;
    const f = jitter(freq, 0.01);
    tone(f, dur, gain, t0, "sine", null, wet);
    tone(f * 2, dur * 0.65, gain * 0.25, t0, "sine", null, wet);
  }

  /** Bandpass-filtered noise sweep for soft felt/paper/air motion. */
  function whoosh(dur = 0.15, gain = 0.026, when = null, f0 = 500, f1 = 1500, q = 1.6, wet = 0.24) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = (when ?? c.currentTime) + 0.001;
    const n = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, n, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) {
      const env = Math.sin((Math.PI * i) / n);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = c.createBufferSource();
    src.buffer = buf;

    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(60, f0), t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t0 + dur);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filter);
    filter.connect(g);
    route(g, wet);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  /** Crisp tiny wooden micro-click for mechanical keys & ratchets. */
  function woodTick(freq = 780, gain = 0.02, when = null) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = (when ?? c.currentTime) + 0.001;
    const f = jitter(freq, 0.04);
    tone(f, 0.028, gain, t0, "triangle", f * 0.55, 0.12);
  }

  function duckBed(targetVol = 0.06, holdMs = 550) {
    if (!bed || muted) return;
    bed.volume = targetVol;
    if (duckTimer) clearTimeout(duckTimer);
    duckTimer = setTimeout(() => {
      if (bed && !muted) bed.volume = BED_VOL;
    }, holdMs);
  }

  /**
   * Phase-synced verb Foley, called right when each visual animation step begins.
   * @param {string} letter S | H | I | F | T
   * @param {object} opts { inv, phase, distances, moved, dur }
   */
  function step(letter, opts = {}) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const inv = !!opts.inv;
    const phase = opts.phase || "single";
    const pitchMul = phase === "aInv" ? 1.12 : phase === "a" ? 0.94 : 1.0;
    const durSec = Math.max(0.12, (opts.dur || 200) / 1000);

    if (letter === "H") {
      // Gravity drop (or upward float for H⁻¹) + staggered wooden block landings
      const dists = Array.isArray(opts.distances) && opts.distances.length ? opts.distances : [1];
      const uniqueDists = [...new Set(dists)].sort((a, b) => a - b).slice(0, 4);
      const glideDur = Math.min(0.16, durSec * 0.72);

      if (inv) {
        tone(175 * pitchMul, glideDur, 0.016, t, "sine", 390 * pitchMul, 0.25);
      } else {
        tone(340 * pitchMul, glideDur, 0.016, t, "sine", 135 * pitchMul, 0.22);
      }
      whoosh(glideDur, 0.015, t, inv ? 380 : 900, inv ? 950 : 320, 1.3, 0.18);

      const landBase = durSec * 0.68;
      uniqueDists.forEach((d, idx) => {
        const dt = landBase + idx * 0.026;
        const baseFreq = Math.max(115, (235 - d * 18) * pitchMul);
        marimba(baseFreq, 0.14, 0.044 - idx * 0.005, t + dt, {
          slideTo: baseFreq * 0.62,
          partial: 2.4,
          wet: 0.2,
        });
        woodTick(340 + idx * 45, 0.018, t + dt);
      });
      return;
    }

    if (letter === "S") {
      // Breezy horizontal wood-tile slide
      const fStart = (inv ? 523.25 : 392.0) * pitchMul;
      const fEnd = (inv ? 392.0 : 523.25) * pitchMul;
      whoosh(durSec * 0.9, 0.024, t, inv ? 1250 : 520, inv ? 520 : 1250, 1.5, 0.24);
      marimba(fStart, 0.085, 0.032, t, { wet: 0.24 });
      marimba(fEnd, 0.13, 0.03, t + durSec * 0.36, { wet: 0.28 });
      return;
    }

    if (letter === "F") {
      // 2.5D card-flip air cut + crisp symmetrical kalimba double-tap
      whoosh(durSec * 0.85, 0.028, t, 680, 1900, 1.8, 0.22);
      marimba(440 * pitchMul, 0.09, 0.028, t + 0.01, { partial: 3.0, wet: 0.24 });
      marimba(587.33 * pitchMul, 0.13, 0.032, t + durSec * 0.48, { partial: 2.0, wet: 0.3 });
      return;
    }

    if (letter === "T") {
      // Cozy mechanical wooden dial ratchet + smooth 90° harmonic arc
      const ticks = 3;
      for (let i = 0; i < ticks; i++) {
        woodTick((inv ? 860 - i * 95 : 680 + i * 95) * pitchMul, 0.018, t + i * (durSec * 0.22));
      }
      const n1 = (inv ? 587.33 : 392.0) * pitchMul;
      const n2 = (inv ? 440.0 : 523.25) * pitchMul;
      const n3 = (inv ? 349.23 : 659.25) * pitchMul;
      marimba(n1, 0.08, 0.024, t, { wet: 0.22 });
      marimba(n2, 0.09, 0.026, t + durSec * 0.32, { wet: 0.26 });
      chime(n3, 0.16, 0.022, t + durSec * 0.62, 0.34);
      return;
    }

    if (letter === "I") {
      // Warm glassy polarity-flip shimmer (gentle celesta swell, zero harsh square)
      whoosh(durSec * 0.95, 0.018, t, 480, 2200, 1.2, 0.3);
      chime(329.63 * pitchMul, 0.14, 0.024, t, 0.32);
      chime(493.88 * pitchMul, 0.18, 0.026, t + 0.035, 0.36);
      chime(659.25 * pitchMul, 0.22, 0.02, t + 0.075, 0.4);
      return;
    }

    marimba(440 * pitchMul, 0.09, 0.026, t);
  }

  /** Key press / Shift modifier tactile click */
  function click(op) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const s = String(op || "");

    if (s === "Shift" || s.startsWith("⇧")) {
      woodTick(660, 0.016, t);
      marimba(392.0, 0.09, 0.026, t, { wet: 0.26 });
      chime(587.33, 0.15, 0.022, t + 0.045, 0.34);
      return;
    }
    woodTick(720, 0.018, t);
  }

  /** Selecting the first letter A while Shift-armed */
  function stageA() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    woodTick(820, 0.018, t);
    marimba(523.25, 0.11, 0.028, t + 0.01, { wet: 0.28 });
  }

  /** Subtle positive sparkle when a move aligns more cells with the goal */
  function align(ratio = 0.5) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const idx = Math.min(PENTA.length - 1, Math.max(0, Math.floor(ratio * (PENTA.length - 1))));
    chime(PENTA[idx], 0.18, 0.016, t + 0.02, 0.42);
  }

  function ui() {
    const c = ensure();
    if (!c || muted) return;
    woodTick(840, 0.016);
    marimba(659.25, 0.065, 0.018, null, { wet: 0.18 });
  }

  function undo() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    whoosh(0.1, 0.016, t, 1100, 480, 1.4, 0.2);
    marimba(493.88, 0.085, 0.026, t, { wet: 0.24 });
    marimba(329.63, 0.12, 0.024, t + 0.055, { wet: 0.26 });
  }

  function reset() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    whoosh(0.16, 0.022, t, 1400, 360, 1.2, 0.24);
    marimba(349.23, 0.09, 0.024, t, { wet: 0.22 });
    marimba(261.63, 0.14, 0.024, t + 0.06, { wet: 0.24 });
  }

  function hint() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    chime(587.33, 0.12, 0.022, t, 0.32);
    chime(783.99, 0.14, 0.022, t + 0.06, 0.36);
    chime(1046.5, 0.22, 0.02, t + 0.12, 0.42);
  }

  function success() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    duckBed(0.065, 850);
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((f, i) => {
      const dt = i * 0.065;
      marimba(f, 0.24, 0.036 - i * 0.003, t + dt, { wet: 0.34 });
      if (i >= 2) chime(f, 0.34, 0.018, t + dt + 0.01, 0.44);
    });
  }

  function fail() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    // Soft rubbery cartoon bounce instead of harsh buzz
    marimba(293.66, 0.12, 0.032, t, { slideTo: 210, wet: 0.2 });
    marimba(220.0, 0.18, 0.032, t + 0.085, { slideTo: 148, wet: 0.22 });
  }

  function unlock() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    duckBed(0.05, 1100);
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      chime(f, 0.36, 0.024, t + i * 0.09, 0.45);
    });
  }

  function next() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    whoosh(0.11, 0.014, t, 500, 1200, 1.4, 0.22);
    marimba(440.0, 0.08, 0.026, t, { wet: 0.24 });
    marimba(587.33, 0.13, 0.026, t + 0.055, { wet: 0.28 });
  }

  function over() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    marimba(392.0, 0.1, 0.024, t, { wet: 0.22 });
    marimba(349.23, 0.15, 0.024, t + 0.09, { wet: 0.24 });
  }

  function enter() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    marimba(392.0, 0.085, 0.026, t, { wet: 0.24 });
    marimba(523.25, 0.14, 0.026, t + 0.06, { wet: 0.3 });
  }

  function bedUrl() {
    try {
      return new URL("audio/bed.mp3", document.baseURI || window.location.href).href;
    } catch (e) {
      return "audio/bed.mp3";
    }
  }

  function ensureBed() {
    if (bed) return bed;
    bed = new Audio(bedUrl());
    bed.loop = true;
    bed.preload = "auto";
    bed.volume = BED_VOL;
    bed.addEventListener("error", () => {
      console.warn("SHIFT bed track missing or failed to load", bed && bed.src);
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
    a.volume = BED_VOL;
    const play = a.play();
    if (play && typeof play.catch === "function") play.catch(() => {});
  }

  function setMuted(m) {
    muted = m;
    const a = ensureBed();
    if (muted) {
      a.pause();
    } else {
      a.volume = BED_VOL;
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
    step,
    stageA,
    align,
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
