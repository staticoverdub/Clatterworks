// All game audio: Web Audio, one context, a music bus and an effects bus.
// Browsers only allow sound after the first tap or key press, so nothing plays until unlock().
// Music tracks loop between exact sample points (seamless), listed in public/audio/music/tracks.json.
// Sound is presentation only: nothing here ever feeds back into the physics.

const BASE = import.meta.env.BASE_URL;

export const SFX = {
  'impact-wood-light': 0.35,
  'impact-heavy': 0.6,
  boing: 0.45,
  crate: 0.5,
  marble: 0.35,
  metal: 0.25,
  bowl: 0.6,
  squeak: 0.8,
  button: 0.7,
  snip: 0.7,
  pulley: 0.45,
  win: 0.75,
  pickup: 0.4,
  drop: 0.45,
  return: 0.5,
  nope: 0.5,
  go: 0.5,
  tap: 0.35,
  rotate: 0.45,
  'wheel-loop': 0.35,
  'conveyor-loop': 0.22,
  pop: 0.7,
  domino: 0.4,
  seesaw: 0.55,
  whoosh: 0.4,
  'fan-loop': 0.3,
  splash: 0.55,
  quack: 0.5,
  'pour-loop': 0.3,
  zap: 0.5,
  grow: 0.5,
  'motor-loop': 0.3,
  ignite: 0.45,
  rocket: 0.5,
  bang: 0.55,
  fizz: 0.35,
  hiss: 0.45,
  swish: 0.35,
  'fire-loop': 0.35,
  'whirr-loop': 0.25,
  boom: 0.6,
  crumble: 0.5,
  'rumble-loop': 0.3,
} as const;
export type Sfx = keyof typeof SFX;

/** 'all' = music + effects, 'sfx' = effects only, 'off' = silent. */
export type SoundMode = 'all' | 'sfx' | 'off';
const MODE_KEY = 'clatterworks.sound';

interface Track { file: string; loopStart?: number; loopEnd?: number; gain?: number }

export interface LoopHandle { setVolume(v: number): void; stop(): void }

class Sound {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private buffers = new Map<string, AudioBuffer>();
  private loading: Promise<void> | null = null;
  private loops = new Set<{ src: AudioBufferSourceNode; gain: GainNode }>();
  private tracks: Record<string, Track> | null = null;
  private wantTrack: string | null = null;
  private music: { key: string; src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private musicCache = new Map<string, Promise<AudioBuffer | null>>();
  /** The last sounds actually played (for automated checks). */
  log: string[] = [];
  mode: SoundMode = (localStorage.getItem(MODE_KEY) as SoundMode) || 'all';
  private listeners: ((m: SoundMode) => void)[] = [];

  /** Call from any user gesture. Safe to call often. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC({ latencyHint: 'interactive' });
      this.master = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.musicBus = this.ctx.createGain();
      // A gentle limiter so a pile-up of clunks never clips.
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.ratio.value = 6;
      this.sfxBus.connect(this.master);
      this.musicBus.connect(this.master);
      this.master.connect(comp).connect(this.ctx.destination);
      this.applyMode();
      this.loading = this.loadSfx();
      void this.loadManifest().then(() => this.setTrack(this.wantTrack, this.wantBorrow));
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  private async loadSfx() {
    await Promise.all(Object.keys(SFX).map(async (name) => {
      try {
        const res = await fetch(`${BASE}audio/sfx/${name}.mp3`);
        this.buffers.set(name, await this.ctx!.decodeAudioData(await res.arrayBuffer()));
      } catch {
        /* a missing sound just stays silent */
      }
    }));
  }

  private async loadManifest() {
    try {
      const res = await fetch(`${BASE}audio/music/tracks.json`);
      this.tracks = res.ok ? await res.json() : {};
    } catch {
      this.tracks = {};
    }
  }

  // ---------- mode (the speaker button) ----------

  onMode(fn: (m: SoundMode) => void) {
    this.listeners.push(fn);
    fn(this.mode);
  }

  cycleMode() {
    this.mode = this.mode === 'all' ? 'sfx' : this.mode === 'sfx' ? 'off' : 'all';
    localStorage.setItem(MODE_KEY, this.mode);
    this.applyMode();
    this.listeners.forEach((f) => f(this.mode));
  }

  private applyMode() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.sfxBus.gain.setTargetAtTime(this.mode === 'off' ? 0 : 0.9, t, 0.05);
    this.musicBus.gain.setTargetAtTime(this.mode === 'all' ? 0.5 : 0, t, 0.2);
  }

  // ---------- effects ----------

  /** Play a one-shot. volume 0..1 (multiplied by the sound's own level), rate = pitch, pan -1..1. */
  play(name: Sfx, volume = 1, opts: { rate?: number; pan?: number } = {}) {
    const ctx = this.ctx;
    const buf = this.buffers.get(name);
    if (!ctx || !buf || this.mode === 'off' || volume <= 0.01) return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = opts.rate ?? 1;
    const g = ctx.createGain();
    g.gain.value = Math.min(1, volume) * SFX[name];
    let node: AudioNode = src.connect(g);
    if (opts.pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, opts.pan));
      node = node.connect(p);
    }
    node.connect(this.sfxBus);
    src.start();
    this.log.push(name);
    if (this.log.length > 100) this.log.shift();
  }

  /**
   * A musical note made on the spot (exactly in tune): a bell (rich, long ring), a xylophone
   * bar (bright wooden tap) or a drum (a deep boom). freq in Hz, volume 0..1.
   */
  tone(kind: 'bell' | 'bar' | 'drum', freq: number, volume = 1, pan = 0) {
    const ctx = this.ctx;
    if (!ctx || this.mode === 'off' || volume <= 0.01) return;
    const t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.value = Math.min(1, volume) * (kind === 'drum' ? 0.9 : 0.35);
    let node: AudioNode = out;
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      node = out.connect(p);
    }
    node.connect(this.sfxBus);
    const partial = (f: number, amp: number, decay: number, type: OscillatorType = 'sine', drop = 0) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (drop) o.frequency.exponentialRampToValueAtTime(f * drop, t + decay * 0.6);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + decay + 0.05);
    };
    if (kind === 'bell') {
      // church-bell partials: hum, prime, tierce, quint, nominal
      partial(freq * 0.5, 0.35, 3.2);
      partial(freq, 0.6, 2.6);
      partial(freq * 1.19, 0.25, 1.6);
      partial(freq * 1.5, 0.2, 1.4);
      partial(freq * 2, 0.35, 1.2);
      partial(freq * 2.74, 0.12, 0.7);
    } else if (kind === 'bar') {
      partial(freq, 0.8, 0.7);
      partial(freq * 4, 0.25, 0.12);
      partial(freq * 9.2, 0.08, 0.05);
    } else {
      partial(110, 1, 0.55, 'sine', 0.45);
      partial(180, 0.35, 0.18, 'triangle', 0.5);
    }
    this.log.push(`tone:${kind}`);
    if (this.log.length > 100) this.log.shift();
  }

  /** A looping effect (hamster wheel, conveyor). Starts silent; set its volume every frame. */
  loop(name: Sfx): LoopHandle {
    const ctx = this.ctx;
    const buf = this.buffers.get(name);
    if (!ctx || !buf) return { setVolume() {}, stop() {} };
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(gain).connect(this.sfxBus);
    // Start somewhere random in the loop so two wheels don't phase together.
    src.start(0, Math.random() * buf.duration);
    const entry = { src, gain };
    this.loops.add(entry);
    return {
      setVolume: (v: number) => gain.gain.setTargetAtTime(Math.max(0, Math.min(1, v)) * SFX[name], ctx.currentTime, 0.08),
      stop: () => {
        if (!this.loops.delete(entry)) return;
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
        src.stop(ctx.currentTime + 0.3);
      },
    };
  }

  stopLoops() {
    for (const l of [...this.loops]) {
      l.gain.gain.setTargetAtTime(0, this.ctx!.currentTime, 0.05);
      l.src.stop(this.ctx!.currentTime + 0.3);
    }
    this.loops.clear();
  }

  // ---------- music ----------

  private wantBorrow: string | undefined;

  /** Switch the background music (crossfade). Keeps playing if it's already this track. */
  setTrack(key: string | null, borrow?: string) {
    this.wantTrack = key;
    this.wantBorrow = borrow;
    if (!this.ctx || !this.tracks) return;
    // A set without its own tune yet borrows one (or the workshop tune).
    const resolved = key && (this.tracks[key] ? key
      : borrow && this.tracks[borrow] ? borrow
        : key.startsWith('set:') && this.tracks['set:workshop'] ? 'set:workshop' : null);
    if (this.music?.key === resolved) return;
    this.fadeOutMusic();
    if (!resolved) return;
    void this.loadTrack(resolved).then((buf) => {
      if (!buf || this.wantTrack !== key || this.music?.key === resolved) return;
      const ctx = this.ctx!;
      const t = this.tracks![resolved];
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.loopStart = t.loopStart ?? 0;
      src.loopEnd = t.loopEnd ?? buf.duration;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(t.gain ?? 1, ctx.currentTime, 0.6);
      src.connect(gain).connect(this.musicBus);
      src.start();
      this.log.push(`music:${resolved}`);
      this.music = { key: resolved, src, gain };
    });
  }

  /** Play a track once over the top (the finale), then go back to the normal music. */
  playOnce(key: string) {
    if (!this.ctx || !this.tracks?.[key]) return;
    this.fadeOutMusic();
    void this.loadTrack(key).then((buf) => {
      if (!buf) return;
      const ctx = this.ctx!;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const gain = ctx.createGain();
      gain.gain.value = this.tracks![key].gain ?? 1;
      src.connect(gain).connect(this.musicBus);
      src.onended = () => {
        if (this.music?.src !== src) return;
        this.music = null;
        this.setTrack(this.wantTrack, this.wantBorrow);
      };
      src.start();
      this.music = { key, src, gain };
      this.log.push(`music:${key}`);
    });
  }

  private fadeOutMusic() {
    if (!this.music || !this.ctx) return;
    const { src, gain } = this.music;
    gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4);
    src.stop(this.ctx.currentTime + 2);
    this.music = null;
  }

  private loadTrack(key: string): Promise<AudioBuffer | null> {
    if (!this.musicCache.has(key)) {
      this.musicCache.set(key, (async () => {
        try {
          const res = await fetch(`${BASE}audio/music/${this.tracks![key].file}`);
          if (!res.ok) return null;
          return await this.ctx!.decodeAudioData(await res.arrayBuffer());
        } catch {
          return null;
        }
      })());
      // Keep memory low on Chromebooks: only the two most recent tracks stay decoded.
      const keys = [...this.musicCache.keys()];
      if (keys.length > 2) this.musicCache.delete(keys[0]);
    }
    return this.musicCache.get(key)!;
  }

  // ---------- narrator ----------

  private voices: Set<string> | null = null;
  private voiceNow: { src: AudioBufferSourceNode | null; done: () => void } | null = null;

  /** Is there a recorded lesson for this key? (public/audio/voice/voice.json lists them) */
  async hasVoice(key: string): Promise<boolean> {
    if (!this.voices) {
      try {
        const res = await fetch(`${BASE}audio/voice/voice.json`);
        this.voices = new Set(res.ok ? await res.json() : []);
      } catch {
        this.voices = new Set();
      }
    }
    return this.voices.has(key);
  }

  /** Can this line be read aloud: a recording, or the device's own speech voice as a stand-in. */
  async canSpeak(key: string): Promise<boolean> {
    return (await this.hasVoice(key)) || typeof speechSynthesis !== 'undefined';
  }

  /**
   * Read a line aloud (music dips while the narrator talks). Calls onEnd when finished or stopped.
   * Uses the narrator's recording if there is one, else the device's speech voice reads `text`.
   */
  async speak(key: string, onEnd: () => void = () => {}, text?: string) {
    this.stopSpeaking();
    const ctx = this.ctx;
    if (!ctx || this.mode === 'off') return onEnd();
    if (!(await this.hasVoice(key))) return text ? this.say(key, text, onEnd) : onEnd();
    try {
      const res = await fetch(`${BASE}audio/voice/${key}.mp3`);
      const buf = await ctx.decodeAudioData(await res.arrayBuffer());
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = 1;
      src.connect(g).connect(this.sfxBus);
      this.musicBus.gain.setTargetAtTime(this.mode === 'all' ? 0.16 : 0, ctx.currentTime, 0.15);
      const done = () => {
        if (this.voiceNow?.src !== src) return;
        this.voiceNow = null;
        this.applyMode();
        onEnd();
      };
      src.onended = done;
      src.start();
      this.voiceNow = { src, done };
      this.log.push(`voice:${key}`);
    } catch {
      onEnd();
    }
  }

  /** The device's speech voice (Chromebooks have good ones), for lines not recorded yet. */
  private say(key: string, text: string, onEnd: () => void) {
    if (typeof speechSynthesis === 'undefined') return onEnd();
    const u = new SpeechSynthesisUtterance(text.replace(/…/g, ','));
    const voices = speechSynthesis.getVoices();
    const pick = (re: RegExp) => voices.find((v) => re.test(v.lang) && /female|samantha|google uk english female|karen|moira|serena/i.test(v.name)) ?? voices.find((v) => re.test(v.lang));
    const v = pick(/^en-GB/i) ?? pick(/^en/i);
    if (v) u.voice = v;
    u.lang = v?.lang ?? 'en-GB';
    u.rate = 0.92;
    u.pitch = 1.05;
    let finished = false;
    // (some browsers never fire onend for long lines: don't wait forever)
    const guard = window.setTimeout(() => done(), 4000 + text.length * 110);
    const done = () => {
      if (finished) return;
      finished = true;
      clearTimeout(guard);
      if (this.voiceNow?.done === done) this.voiceNow = null;
      this.applyMode();
      onEnd();
    };
    u.onend = done;
    u.onerror = done;
    if (this.ctx) this.musicBus.gain.setTargetAtTime(this.mode === 'all' ? 0.16 : 0, this.ctx.currentTime, 0.15);
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    this.voiceNow = { src: null, done };
    this.log.push(`say:${key}`);
  }

  stopSpeaking() {
    const v = this.voiceNow;
    if (!v) return;
    if (v.src) {
      try { v.src.stop(); } catch { /* already stopped */ }
    } else if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    v.done();
  }

  get ready() {
    return this.loading;
  }
}

export const sound = new Sound();
