// What the machine sounds like: turns physics hits, events and moving parts into sounds.

import type { PartDef } from '../sim/level.ts';
import type { Hit, Sim } from '../sim/sim.ts';
import { sound, type LoopHandle, type Sfx } from './sound.ts';
import { STRIKE, MOUSE, barFreq, bellFreq } from '../sim/geometry.ts';

const METAL = new Set<PartDef['type']>(['hamster', 'gear', 'pulley', 'hook', 'fan', 'pin', 'spout', 'bell', 'battery', 'magnet', 'socket', 'motor', 'vent', 'candle', 'winch', 'spring']);

/** The sound a loose thing makes when it hits something. */
function voiceOf(d: PartDef): { sfx: Sfx; heavy: number } | null {
  switch (d.type) {
    case 'ball':
      return d.kind === 'rubber' ? { sfx: 'boing', heavy: 0.3 } : d.kind === 'bowling' || d.kind === 'boulder' ? { sfx: 'impact-heavy', heavy: 1 } : d.kind === 'steel' ? { sfx: 'metal', heavy: 0.4 } : { sfx: 'marble', heavy: 0.1 };
    case 'crate':
      return { sfx: 'crate', heavy: 0.5 };
    case 'weight':
      return { sfx: 'impact-heavy', heavy: 1 };
    case 'dominoes':
      return { sfx: 'domino', heavy: 0.2 };
    case 'balloon':
      return { sfx: 'boing', heavy: 0 };
    case 'duck':
      return { sfx: 'quack', heavy: 0 };
    case 'raft':
      return { sfx: 'crate', heavy: 0.3 };
    case 'apple':
      return { sfx: 'crate', heavy: 0.1 };
    case 'leaf': case 'plane':
      return null;
    case 'cart':
      return { sfx: 'crate', heavy: 0.2 };
    case 'rocket':
      return { sfx: 'crate', heavy: 0.1 };
    case 'block':
      return { sfx: 'crate', heavy: d.kind === 'sand' ? 0.6 : 0.4 };
    case 'keg':
      return { sfx: 'crate', heavy: 0.4 };
    case 'minecart':
      return { sfx: 'metal', heavy: 0.6 };
    case 'pail':
      return { sfx: 'metal', heavy: 0.3 }; // a tin pail clanks
    case 'mouse': // a little tin toy
      return { sfx: 'metal', heavy: 0.1 };
    case 'waterballoon':
      return { sfx: 'boing', heavy: 0.8 }; // a squishy, low boing
    case 'lantern':
      return null; // paper: hardly a sound
    default:
      return null;
  }
}

export class GameSounds {
  private lastPair = new Map<string, number>();
  private recent: number[] = [];
  private wheels = new Map<string, LoopHandle>();
  private belts = new Map<string, LoopHandle>();
  private pulleyLen = new Map<string, number>();
  private pulleyQuiet = new Map<string, number>();
  private fans = new Map<string, LoopHandle>(); // fans and taps
  private beam = new Map<string, { a: number; w: number }>();
  private swished = new Set<string>();
  private fire: LoopHandle | null = null;

  /** Impacts → clunks, boings and clicks, louder for faster hits. */
  hits(sim: Sim, list: Hit[] = sim.drainHits()) {
    const now = performance.now();
    this.recent = this.recent.filter((t) => now - t < 100);
    for (const h of list) {
      const A = sim.parts.get(h.a)?.def, B = sim.parts.get(h.b)?.def;
      // Instruments play their note (as well as the thing that hit them making its own sound).
      for (const P of [A, B]) {
        if (!P || h.speed < STRIKE) continue;
        const k = `note|${P.id}`;
        if (now - (this.lastPair.get(k) ?? -1e9) < 70) continue;
        const vol = Math.min(1, 0.35 + h.speed / 5);
        const pan = (h.x / 16) * 1.2 - 0.6;
        if (P.type === 'bell') { sound.tone('bell', bellFreq(P.note), vol, pan); this.lastPair.set(k, now); }
        else if (P.type === 'bar') { sound.tone('bar', barFreq(P.len), vol, pan); this.lastPair.set(k, now); }
        else if (P.type === 'drum') { sound.tone('drum', 0, vol, pan); this.lastPair.set(k, now); }
        else if (P.type === 'mushroom') { sound.play('boing', vol, { rate: 0.75, pan }); this.lastPair.set(k, now); }
        else if (P.type === 'tree') { sound.play('impact-wood-light', vol, { rate: 0.8, pan }); this.lastPair.set(k, now); }
      }
      const va = A && voiceOf(A), vb = B && voiceOf(B);
      const v = va ?? vb;
      if (!v) continue;
      const other = va ? B : A;
      const key = h.a < h.b ? `${h.a}|${h.b}` : `${h.b}|${h.a}`;
      // The same two things rattling against each other: at most one sound per 90 ms.
      if (now - (this.lastPair.get(key) ?? -1e9) < 90 || this.recent.length >= 6) continue;
      this.lastPair.set(key, now);
      this.recent.push(now);
      const loud = Math.pow(Math.min(1, (h.speed - 0.4) / 6), 0.7);
      const pan = (h.x / 16) * 1.2 - 0.6;
      let rate = (0.94 + Math.random() * 0.12) * (1 - 0.06 * v.heavy * loud);
      if ((va ? A : B)?.type === 'balloon') rate *= 1.5; // a soft, high bonk
      if ((va ? A : B)?.type === 'waterballoon') rate *= 0.6; // a heavy, wobbly squelch
      if (other && other.type === 'bowl') continue; // the bowl has its own plink (event)
      sound.play(v.sfx, loud, { rate, pan });
      if (other && METAL.has(other.type)) sound.play('metal', loud * 0.8, { rate, pan });
      else if (v.sfx !== 'boing' && v.sfx !== 'marble' && (!other || other.type === 'plank' || other.type === 'seesaw')) {
        sound.play('impact-wood-light', loud * 0.5, { rate: rate * 1.05, pan });
      }
    }
  }

  /** Something happened in the machine. */
  event(text: string, sim: Sim) {
    if (text.startsWith('Something landed in the bowl')) sound.play('bowl', 1, { rate: 0.97 + Math.random() * 0.06 });
    else if (text.startsWith('Hamster woke')) {
      sound.play('squeak');
      for (const rt of sim.parts.values()) {
        if (rt.def.type === 'hamster' && rt.awake && !this.wheels.has(rt.def.id)) this.wheels.set(rt.def.id, sound.loop('wheel-loop'));
      }
    } else if (text.startsWith('Button pressed')) sound.play('button');
    else if (text.startsWith('Snip')) sound.play('snip');
    else if (text.startsWith('Goal reached')) sound.play('win');
    else if (text.startsWith('Light on') || text.startsWith('Magnet on') || text.startsWith('Motor running')) sound.play('zap', 0.9, { rate: 0.95 + Math.random() * 0.1 });
    else if (text.startsWith('An apple fell')) sound.play('pop', 0.6, { rate: 0.7 + Math.random() * 0.1 });
    else if (text.startsWith('The sunflower')) sound.play('grow');
    else if (text.startsWith('Splash')) sound.play('splash', 1, { rate: 0.9 + Math.random() * 0.2 });
    else if (text.startsWith('Pop!')) sound.play('pop', 1, { rate: 0.95 + Math.random() * 0.1 });
    else if (text.includes('caught fire')) sound.play('ignite', 0.9, { rate: 0.9 + Math.random() * 0.2 });
    else if (text.startsWith('The rope burned')) sound.play('snip', 0.6, { rate: 0.8 });
    else if (text.startsWith('Psssh')) sound.play('hiss');
    else if (text.startsWith('Ssss')) sound.play('fizz');
    else if (text.startsWith('Whoosh! Rocket')) sound.play('rocket', 1, { rate: 0.95 + Math.random() * 0.1 });
    else if (text.startsWith('Bang!')) sound.play('bang', 1, { rate: 0.9 + Math.random() * 0.2 });
    else if (text.startsWith('Boom!')) sound.play('boom', 1, { rate: 0.9 + Math.random() * 0.2 });
    else if (text.startsWith('Crumble')) sound.play('crumble', 0.9, { rate: 0.9 + Math.random() * 0.2 });
    else if (text.startsWith('Vent switched')) sound.play('button', 0.5, { rate: 0.8 });
    else if (text.startsWith('The trapdoor') || text.startsWith('The drawbridge')) {
      sound.play('pulley', 0.9, { rate: 0.75 }); // the hinge creaks…
      sound.play('seesaw', 0.7, { rate: 0.8 }); // …and it swings down
    } else if (text.startsWith('The winch is winding')) sound.play('pulley', 0.8, { rate: 1.1 });
    else if (text.startsWith('The winch is all wound')) sound.play('button', 0.6, { rate: 0.7 });
    else if (text.startsWith('The pail is full')) sound.play('bowl', 0.9, { rate: 0.8 });
    else if (text.startsWith('Boing! The spring')) {
      sound.play('boing', 1, { rate: 0.7 + Math.random() * 0.06 });
      sound.play('whoosh', 0.5);
    } else if (text.startsWith('The mouse turned')) sound.play('squeak', 0.45, { rate: 1.5 + Math.random() * 0.2 });
    else if (text.startsWith('The sand timer started')) sound.play('fizz', 0.4, { rate: 0.6 }); // sand trickling
    else if (text.startsWith("Time's up")) sound.tone('bell', bellFreq(9), 0.7, 0);
    else if (text.startsWith('The sun panel lit')) sound.play('zap', 0.7, { rate: 1.3 });
    else if (text.startsWith('The magnifier made')) sound.play('fizz', 0.6, { rate: 1.2 });
    else if (text.startsWith('The lantern is warming')) sound.play('ignite', 0.4, { rate: 1.2 });
    else if (text.startsWith('Up, up and away')) sound.play('whoosh', 0.6, { rate: 0.7 });
    else if (text.startsWith('Rip!')) sound.play('snip', 0.8, { rate: 0.7 });
  }

  /** Every frame while running: engines hum with their speed, pulleys creak when they move. */
  frame(sim: Sim) {
    for (const rt of sim.parts.values()) {
      const d = rt.def;
      if (d.type === 'hamster' && rt.awake) {
        const w = Math.abs(sim.omega(d.id));
        this.wheels.get(d.id)?.setVolume(Math.min(1, w / 6));
      } else if (d.type === 'fan' && rt.on) {
        if (!this.fans.has(d.id)) this.fans.set(d.id, sound.loop('fan-loop'));
        this.fans.get(d.id)?.setVolume(Math.min(1, (sim.tick - (rt.onTick ?? 0)) / 30));
      } else if (d.type === 'spout' && rt.on) {
        if (!this.fans.has(d.id)) this.fans.set(d.id, sound.loop('pour-loop'));
        this.fans.get(d.id)?.setVolume(Math.min(1, (sim.tick - (rt.onTick ?? 0)) / 20));
      } else if (d.type === 'vent' && rt.on) {
        if (!this.fans.has(d.id)) this.fans.set(d.id, sound.loop('fan-loop'));
        this.fans.get(d.id)?.setVolume(0.7 * Math.min(1, (sim.tick - (rt.onTick ?? 0)) / 20));
      } else if (d.type === 'pinwheel') {
        const w = Math.abs(sim.omega(d.id));
        if (w > 0.5 && !this.wheels.has(d.id)) this.wheels.set(d.id, sound.loop('whirr-loop'));
        this.wheels.get(d.id)?.setVolume(Math.min(1, w / 10));
      } else if (d.type === 'plane' && !rt.popped) {
        // a swish as it takes off (first time it's moving fast)
        const [vx, vy] = sim.vel(d.id);
        const fast = vx * vx + vy * vy > 4;
        if (fast && !this.swished.has(d.id)) { this.swished.add(d.id); sound.play('swish', 0.8); }
      } else if (d.type === 'minecart' || d.type === 'cart') {
        const [vx] = sim.vel(d.id);
        const v = Math.abs(vx);
        if (v > 0.3 && !this.belts.has(d.id)) this.belts.set(d.id, sound.loop(d.type === 'minecart' ? 'rumble-loop' : 'conveyor-loop'));
        this.belts.get(d.id)?.setVolume(Math.min(1, v / 2.5));
      } else if (d.type === 'motor') {
        const w = Math.abs(sim.omega(d.id));
        if (w > 0.5 && !this.wheels.has(d.id)) this.wheels.set(d.id, sound.loop('motor-loop'));
        this.wheels.get(d.id)?.setVolume(Math.min(1, w / 10));
      } else if (d.type === 'waterwheel') {
        const w = Math.abs(sim.omega(d.id));
        if (w > 0.5 && !this.wheels.has(d.id)) this.wheels.set(d.id, sound.loop('wheel-loop'));
        this.wheels.get(d.id)?.setVolume(Math.min(1, w / 8));
      } else if (d.type === 'seesaw') {
        // The beam swinging round: a whoosh if it's fast, a thunk when it hits its stop.
        const p = sim.poseOf(rt.beam);
        const prev = this.beam.get(d.id);
        const w = prev ? (p.a - prev.a) * 60 : 0;
        if (prev && Math.abs(prev.w) > 1.2 && Math.abs(w) < Math.abs(prev.w) * 0.4) {
          sound.play('seesaw', Math.min(1, Math.abs(prev.w) / 5), { rate: 0.95 + Math.random() * 0.1, pan: (d.x / 64) * 1.2 - 0.6 });
          if (Math.abs(prev.w) > 4) sound.play('whoosh', 0.7);
        }
        this.beam.set(d.id, { a: p.a, w });
      } else if (d.type === 'mouse') {
        // the clockwork whirrs while it's wound up and its wheels are turning
        const [vx] = sim.vel(d.id);
        const on = sim.tick < MOUSE.run;
        if (on && !this.wheels.has(d.id)) this.wheels.set(d.id, sound.loop('whirr-loop'));
        this.wheels.get(d.id)?.setVolume(on ? 0.35 + Math.min(0.4, Math.abs(vx) / 3) : 0);
      } else if (d.type === 'flipflap') {
        // the board clacks shut against its stop
        const a = Math.abs(sim.poseOf(rt.leaf).a - d.rot * (Math.PI / 12));
        const widest = Math.max(a, this.beam.get(d.id)?.w ?? 0); // how far it opened since it last shut
        if (a < 0.06 && widest > 0.25) sound.play('impact-wood-light', 0.6, { rate: 1.2 + Math.random() * 0.1, pan: (d.x / 64) * 1.2 - 0.6 });
        this.beam.set(d.id, { a, w: a < 0.06 ? 0 : widest });
      } else if (d.type === 'conveyor') {
        const v = Math.abs(rt.beltSpeed ?? 0);
        if (v > 0.05 && !this.belts.has(d.id)) this.belts.set(d.id, sound.loop('conveyor-loop'));
        this.belts.get(d.id)?.setVolume(Math.min(1, v / 1.8));
      }
    }
    let burning = 0;
    for (const rt of sim.parts.values()) if (rt.fireTick !== undefined && !rt.popped) burning++;
    if (burning && !this.fire) this.fire = sound.loop('fire-loop');
    this.fire?.setVolume(Math.min(1, burning * 0.45));
    const now = performance.now();
    // A winch winding: its ratchet clicks every few centimetres of rope.
    for (const rt of sim.parts.values()) {
      if (rt.def.type !== 'winch') continue;
      const w = rt.wound ?? 0, key = `winch|${rt.def.id}`;
      const prev = this.pulleyLen.get(key) ?? w;
      if (w - prev > 0.12) {
        this.pulleyLen.set(key, w);
        sound.play('tap', 0.5, { rate: 1.5 + Math.random() * 0.1 });
      } else if (w < prev) this.pulleyLen.set(key, w);
      else if (!this.pulleyLen.has(key)) this.pulleyLen.set(key, w);
    }
    for (const p of sim.pulleyViews()) {
      const len = Math.hypot(p.ga[0] - p.a[0], p.ga[1] - p.a[1]);
      const prev = this.pulleyLen.get(p.pulley) ?? len;
      this.pulleyLen.set(p.pulley, len);
      // Rope moving more than ~1 cm per frame: creak, at most every 0.6 s.
      if (Math.abs(len - prev) > 0.01 && now - (this.pulleyQuiet.get(p.pulley) ?? 0) > 600) {
        this.pulleyQuiet.set(p.pulley, now);
        sound.play('pulley', Math.min(1, Math.abs(len - prev) * 20), { rate: 0.95 + Math.random() * 0.1 });
      }
    }
  }

  /** Machine stopped: silence the engines and forget the moving state. */
  stop() {
    for (const l of [...this.wheels.values(), ...this.belts.values(), ...this.fans.values()]) l.stop();
    this.wheels.clear();
    this.belts.clear();
    this.fans.clear();
    this.beam.clear();
    this.swished.clear();
    this.fire?.stop();
    this.fire = null;
    this.pulleyLen.clear();
    this.lastPair.clear();
  }
}
