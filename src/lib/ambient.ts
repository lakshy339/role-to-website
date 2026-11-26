// Generates ambient sounds live in the browser (no audio files needed) with the Web Audio API.
export type SoundKind = "rain" | "forest" | "cafe" | "calm";

export class Ambient {
  private ctx: AudioContext | null = null;
  private gains = new Map<SoundKind, GainNode>();

  private noise(ctx: AudioContext, brown: boolean) {
    const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; return src;
  }

  private build(kind: SoundKind) {
    const ctx = (this.ctx ??= new AudioContext());
    const gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination);
    const filter = ctx.createBiquadFilter();
    const src = this.noise(ctx, kind !== "rain");
    if (kind === "rain") { filter.type = "highpass"; filter.frequency.value = 900; }
    if (kind === "cafe") { filter.type = "lowpass"; filter.frequency.value = 600; }
    if (kind === "calm") {
      filter.type = "lowpass"; filter.frequency.value = 350;
      // soft drone chord (A2, E3, C#4) that slowly breathes in and out
      [110, 164.8, 277.2].forEach((f, i) => {
        const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f;
        const g = ctx.createGain(); g.gain.value = 0.12 / (i + 1);
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07 + i * 0.03;
        const lg = ctx.createGain(); lg.gain.value = 0.05 / (i + 1);
        lfo.connect(lg).connect(g.gain); o.connect(g).connect(gain); o.start(); lfo.start();
      });
    }
    if (kind === "forest") {
      filter.type = "bandpass"; filter.frequency.value = 500; filter.Q.value = 0.4;
      const chirp = () => {
        if (!this.ctx || this.ctx !== ctx) return;
        const o = ctx.createOscillator(); const g = ctx.createGain(); const t = ctx.currentTime;
        o.frequency.setValueAtTime(2500 + Math.random() * 1500, t); o.frequency.exponentialRampToValueAtTime(1800, t + 0.15);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        o.connect(g).connect(gain); o.start(t); o.stop(t + 0.25);
        setTimeout(chirp, 1500 + Math.random() * 4000);
      };
      chirp();
    }
    src.connect(filter).connect(gain); src.start();
    this.gains.set(kind, gain); return gain;
  }

  set(kind: SoundKind, on: boolean, volume: number) {
    let g = this.gains.get(kind);
    if (!g && on) {
      g = this.build(kind);
    }
    if (!g || !this.ctx) return;
    if (this.ctx.state === "suspended") void this.ctx.resume();
    g.gain.setTargetAtTime(on ? volume : 0, this.ctx.currentTime, 0.3);
  }

  stop() { void this.ctx?.close(); this.ctx = null; this.gains.clear(); }
}
