/**
 * SparklePlay Expressive Web Audio Sound & Music Engine
 *
 * - Zero external dependencies or paid audio services.
 * - Independent SFX (on by default after first user interaction) and Background Music (off by default).
 * - Rich layered procedural synthesis: marimba, harp, cartoon boings, popcorn pops, comical toot,
 *   page-turn rustle, environmental story effects, and gentle pentatonic music-box ambience.
 * - Exposes `speakText` and `playAudioUrl` hooks so future modules (such as Puppy's Phonics Adventure)
 *   can seamlessly integrate custom voice recordings alongside SparklePlay's audio settings.
 */

class SparkleSoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.musicEnabled = false;
    this.unlocked = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.popCombo = 0;
    this.lastPopTs = 0;
  }

  ensureContext() {
    if (typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    return this.ctx;
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = Boolean(enabled);
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = Boolean(enabled);
    if (this.musicEnabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  unlockFromGesture() {
    const ctx = this.ensureContext();
    if (ctx && this.musicEnabled && !this.musicTimer) {
      this.startMusic();
    }
  }

  // --- LOW-LEVEL SYNTHESIS HELPERS ---

  tone(freq, {
    type = "sine",
    duration = 0.16,
    gain = 0.16,
    delay = 0,
    endFreq = null,
    attack = 0.008
  } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noiseBurst({
    duration = 0.14,
    gain = 0.08,
    delay = 0,
    filterFreq = 1600,
    filterType = "bandpass"
  } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(env);
    env.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  // --- EXPRESSIVE SOUND EFFECTS ---

  play(type) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    switch (type) {
      case "click": {
        // Warm wooden marimba tap
        this.tone(520, { type: "triangle", duration: 0.08, gain: 0.14, endFreq: 380 });
        this.tone(1040, { type: "sine", duration: 0.04, gain: 0.05 });
        break;
      }

      case "pop": {
        // Musical pitch-climbing bubble pop for rapid Race Tap tapping
        const nowMs = Date.now();
        if (nowMs - this.lastPopTs < 450) {
          this.popCombo = (this.popCombo + 1) % 8;
        } else {
          this.popCombo = 0;
        }
        this.lastPopTs = nowMs;
        const scale = [392, 440, 494, 523, 587, 659, 740, 784];
        const base = scale[this.popCombo];
        this.tone(base * 0.72, { type: "sine", duration: 0.09, gain: 0.16, endFreq: base * 1.45 });
        break;
      }

      case "hop":
      case "boing": {
        // Bouncy cartoon spring
        this.tone(220, { type: "sine", duration: 0.24, gain: 0.18, endFreq: 560 });
        this.tone(330, { type: "triangle", duration: 0.18, gain: 0.09, delay: 0.06, endFreq: 680 });
        break;
      }

      case "placeX": {
        // Crisp joyful red-fox marimba chord
        this.tone(523.25, { type: "triangle", duration: 0.14, gain: 0.18 });
        this.tone(659.25, { type: "sine", duration: 0.16, gain: 0.12, delay: 0.04 });
        break;
      }

      case "placeO": {
        // Warm mellow blue-owl bell chord
        this.tone(440, { type: "sine", duration: 0.16, gain: 0.18 });
        this.tone(587.33, { type: "triangle", duration: 0.16, gain: 0.12, delay: 0.04 });
        break;
      }

      case "boom":
      case "raceGo": {
        // Energetic race start horn + sparkle chord
        this.tone(523.25, { type: "triangle", duration: 0.22, gain: 0.2 });
        this.tone(659.25, { type: "triangle", duration: 0.25, gain: 0.18, delay: 0.05 });
        this.tone(783.99, { type: "sine", duration: 0.32, gain: 0.2, delay: 0.1 });
        this.tone(1046.5, { type: "sine", duration: 0.35, gain: 0.14, delay: 0.14 });
        break;
      }

      case "countdown": {
        this.tone(440, { type: "triangle", duration: 0.14, gain: 0.18 });
        break;
      }

      case "boost":
      case "sparkle": {
        // Twinkling fairy star arpeggio
        [659.25, 783.99, 987.77, 1318.5].forEach((n, idx) => {
          this.tone(n, { type: "sine", duration: 0.22, gain: 0.11, delay: idx * 0.045 });
        });
        break;
      }

      case "stamp": {
        // Juicy sticker stamp plop + sparkle
        this.tone(320, { type: "sine", duration: 0.1, gain: 0.18, endFreq: 640 });
        this.tone(987.77, { type: "triangle", duration: 0.14, gain: 0.09, delay: 0.05 });
        break;
      }

      case "pageTurn": {
        // Gentle storybook paper turn
        this.noiseBurst({ duration: 0.15, gain: 0.07, filterFreq: 2100, filterType: "bandpass" });
        this.tone(420, { type: "sine", duration: 0.09, gain: 0.05, delay: 0.03, endFreq: 520 });
        break;
      }

      case "curtain": {
        // Whimsical theater reveal harp sweep
        [392, 494, 587, 784, 988, 1175].forEach((n, idx) => {
          this.tone(n, { type: "triangle", duration: 0.28, gain: 0.11, delay: idx * 0.055 });
        });
        break;
      }

      case "win":
      case "fanfare": {
        // Joyful storybook celebration fanfare
        const notes = [
          { f: 523.25, d: 0.0, dur: 0.16 },
          { f: 659.25, d: 0.11, dur: 0.16 },
          { f: 783.99, d: 0.22, dur: 0.16 },
          { f: 1046.5, d: 0.34, dur: 0.42 },
          { f: 783.99, d: 0.34, dur: 0.36 },
          { f: 1318.5, d: 0.48, dur: 0.45 }
        ];
        notes.forEach((n) => {
          this.tone(n.f, { type: "triangle", duration: n.dur, gain: 0.16, delay: n.d });
          this.tone(n.f * 2, { type: "sine", duration: n.dur * 0.7, gain: 0.05, delay: n.d });
        });
        break;
      }

      case "draw": {
        // Gentle warm tie chord
        this.tone(440, { type: "triangle", duration: 0.25, gain: 0.12 });
        this.tone(554.37, { type: "sine", duration: 0.25, gain: 0.1, delay: 0.08 });
        break;
      }

      case "fart": {
        // Hilarious cartoon brassy wobble toot!
        this.tone(138, { type: "sawtooth", duration: 0.36, gain: 0.15, endFreq: 72 });
        this.tone(104, { type: "square", duration: 0.28, gain: 0.07, delay: 0.06, endFreq: 64 });
        this.noiseBurst({ duration: 0.26, gain: 0.08, delay: 0.03, filterFreq: 480, filterType: "lowpass" });
        break;
      }

      case "popcorn": {
        // Rapid crispy popcorn pops!
        [0, 0.07, 0.13, 0.21, 0.28, 0.34].forEach((d, idx) => {
          const f = 320 + (idx % 3) * 140;
          this.tone(f, { type: "sine", duration: 0.06, gain: 0.14, delay: d, endFreq: f * 2.1 });
        });
        break;
      }

      case "slime":
      case "bubble": {
        // Bubbly squishy bloop-bloop!
        [0, 0.11, 0.22].forEach((d, idx) => {
          const base = 240 + idx * 75;
          this.tone(base, { type: "sine", duration: 0.12, gain: 0.16, delay: d, endFreq: base * 1.9 });
        });
        break;
      }

      case "tickle": {
        // Giggling xylophone trill
        [784, 988, 880, 1046, 988, 1175].forEach((f, idx) => {
          this.tone(f, { type: "sine", duration: 0.09, gain: 0.12, delay: idx * 0.055 });
        });
        break;
      }

      case "rocket": {
        // Rising rocket whoosh
        this.noiseBurst({ duration: 0.38, gain: 0.09, filterFreq: 950, filterType: "bandpass" });
        this.tone(240, { type: "triangle", duration: 0.35, gain: 0.11, endFreq: 880 });
        break;
      }

      case "splash": {
        this.noiseBurst({ duration: 0.28, gain: 0.09, filterFreq: 1400, filterType: "lowpass" });
        this.tone(420, { type: "sine", duration: 0.14, gain: 0.11, delay: 0.04, endFreq: 760 });
        break;
      }

      case "drum": {
        this.tone(150, { type: "sine", duration: 0.18, gain: 0.22, endFreq: 75 });
        this.tone(210, { type: "sine", duration: 0.15, gain: 0.18, delay: 0.14, endFreq: 95 });
        break;
      }

      case "owl": {
        this.tone(520, { type: "sine", duration: 0.16, gain: 0.12, endFreq: 460 });
        this.tone(440, { type: "sine", duration: 0.26, gain: 0.12, delay: 0.2, endFreq: 390 });
        break;
      }

      case "cheer": {
        // Bright playful cheer chime
        this.tone(587.33, { type: "triangle", duration: 0.12, gain: 0.13 });
        this.tone(880, { type: "sine", duration: 0.18, gain: 0.13, delay: 0.07 });
        break;
      }

      default: {
        this.tone(520, { type: "sine", duration: 0.1, gain: 0.12 });
      }
    }
  }

  // --- OPTIONAL GENTLE STORYBOOK BACKGROUND MUSIC (OFF BY DEFAULT) ---

  startMusic() {
    if (!this.musicEnabled || this.musicTimer) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Gentle cozy C-major pentatonic music-box lullaby phrase
    const melody = [
      523.25, 659.25, 783.99, 659.25,
      587.33, 659.25, 523.25, 392.0,
      440.0, 523.25, 659.25, 587.33,
      523.25, 0, 392.0, 0
    ];

    const playStep = () => {
      if (!this.musicEnabled) {
        this.stopMusic();
        return;
      }
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      const note = melody[this.musicStep % melody.length];
      if (note > 0) {
        this.tone(note, { type: "sine", duration: 0.55, gain: 0.032, attack: 0.03 });
        // Soft warm octave harmony every 4 beats
        if (this.musicStep % 4 === 0) {
          this.tone(note / 2, { type: "triangle", duration: 0.85, gain: 0.022, attack: 0.05 });
        }
      }
      this.musicStep += 1;
    };

    playStep();
    this.musicTimer = setInterval(playStep, 560);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  // --- SPEECH & EXTERNAL RECORDING HOOKS (for Story Time & future Phonics) ---

  speakText(text, { rate = 0.92, pitch = 1.08 } = {}) {
    if (typeof window === "undefined" || !window.speechSynthesis || !text) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate;
      utterance.pitch = pitch;
      utterance.volume = 0.9;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore if speech synthesis is unavailable
    }
  }

  stopSpeech() {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  /**
   * Plays an audio recording URL (reserved for Puppy's Phonics Adventure audio assets)
   * while respecting the global SFX toggle.
   */
  playAudioUrl(url, { volume = 0.85 } = {}) {
    if (!this.sfxEnabled || !url || typeof Audio === "undefined") return;
    try {
      const audio = new Audio(url);
      audio.volume = volume;
      const p = audio.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch {
      // Ignore
    }
  }
}

export const soundEngine = new SparkleSoundEngine();

export const playSound = (type) => soundEngine.play(type);
