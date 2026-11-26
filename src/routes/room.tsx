import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
const Room3D = lazy(() => import("@/components/Room3D"));
import { CloudRain, Trees, Coffee, Volume2, Play, Pause, Maximize2, Minimize2, Leaf } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { pageHead } from "@/lib/head";
import { Ambient, type SoundKind } from "@/lib/ambient";
import { usePersisted } from "@/lib/store";

export const Route = createFileRoute("/room")({
  head: pageHead("Cozy Room", "A virtual cozy study room with rain, sakura, library and night scenes plus ambient sounds."),
  component: Room,
});

type Env = "rain" | "sakura" | "library" | "night";
const ENVS: Record<Env, { label: string; sky: string; wall: string; particle: "rain" | "petal" | "star" | null }> = {
  rain: { label: "Rainy Cafe", sky: "linear-gradient(#8a9bb0,#b9c3cf)", wall: "linear-gradient(#e9dccb,#d9c6ae)", particle: "rain" },
  sakura: { label: "Sakura Garden", sky: "linear-gradient(#bfe0f5,#fbe3ee)", wall: "linear-gradient(#fbeef2,#f1dbe4)", particle: "petal" },
  library: { label: "Cozy Library", sky: "linear-gradient(#f7d9a8,#f2b98a)", wall: "linear-gradient(#8a5e44,#6e4733)", particle: null },
  night: { label: "Night Study Room", sky: "linear-gradient(#141a3a,#2b2f5e)", wall: "linear-gradient(#3a3355,#2a2442)", particle: "star" },
};
const SOUNDS: { id: SoundKind; label: string; icon: typeof CloudRain }[] = [
  { id: "calm", label: "Calm focus", icon: Leaf },
  { id: "rain", label: "Rain", icon: CloudRain }, { id: "forest", label: "Forest", icon: Trees }, { id: "cafe", label: "Cafe", icon: Coffee },
];

function Room() {
  const [env, setEnv] = usePersisted<Env>("room-env", "rain");
  const [on, setOn] = useState<Record<SoundKind, boolean>>({ calm: false, rain: false, forest: false, cafe: false });
  const [vol, setVol] = useState<Record<SoundKind, number>>({ calm: 0.5, rain: 0.4, forest: 0.4, cafe: 0.4 });
  const audio = useRef<Ambient | null>(null);
  useEffect(() => () => audio.current?.stop(), []);
  const apply = (k: SoundKind, isOn: boolean, v: number) => { (audio.current ??= new Ambient()).set(k, isOn, v); };
  const e = ENVS[env];
  const box = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  useEffect(() => { const h = () => setFull(document.fullscreenElement === box.current); document.addEventListener("fullscreenchange", h); return () => document.removeEventListener("fullscreenchange", h); }, []);
  const toggleFull = () => {
    if (document.fullscreenElement) { void document.exitFullscreen(); return; }
    void box.current?.requestFullscreen();
    if (!on.calm) { setOn((o) => ({ ...o, calm: true })); apply("calm", true, vol.calm); }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Virtual Cozy Room" subtitle="Settle in. Pick a scene and some sound." />
      <div className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(ENVS) as Env[]).map((k) => <Button key={k} variant={env === k ? "default" : "outline"} onClick={() => setEnv(k)}>{ENVS[k].label}</Button>)}
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <div ref={box} className="relative bg-background">
          <ClientOnly fallback={<Scene env={env} cfg={e} />}><Suspense fallback={<Scene env={env} cfg={e} />}><Room3D env={env} full={full} /></Suspense></ClientOnly>
          <div className="absolute right-3 top-3 flex gap-2">
            {full && <Button size="sm" variant="secondary" onClick={() => { const n = !on.calm; setOn({ ...on, calm: n }); apply("calm", n, vol.calm); }}>{on.calm ? <Pause size={14} /> : <Play size={14} />} Calm sound</Button>}
            <Button size="sm" variant="secondary" onClick={toggleFull} aria-label={full ? "Exit full screen" : "Full screen"}>{full ? <Minimize2 size={14} /> : <Maximize2 size={14} />} {full ? "Exit" : "Full screen"}</Button>
          </div>
        </div>
        <section className="glass space-y-5 p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Volume2 size={18} /> Ambient sounds</h2>
          {SOUNDS.map(({ id, label, icon: Icon }) => (
            <div key={id} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm"><Icon size={16} className="text-primary" /> {label}</span>
                <Button size="sm" variant={on[id] ? "default" : "outline"} aria-label={`${on[id] ? "Pause" : "Play"} ${label}`}
                  onClick={() => { const n = !on[id]; setOn({ ...on, [id]: n }); apply(id, n, vol[id]); }}>
                  {on[id] ? <Pause size={14} /> : <Play size={14} />}
                </Button>
              </div>
              <Slider value={[vol[id] * 100]} max={100} step={1} aria-label={`${label} volume`}
                onValueChange={([v]) => { const nv = (v ?? 0) / 100; setVol({ ...vol, [id]: nv }); if (on[id]) apply(id, true, nv); }} />
            </div>))}
          <p className="text-xs text-muted-foreground">Sounds are generated live in your browser.</p>
        </section>
      </div>
    </div>
  );
}

/* Scene is pure illustration, so it uses its own fixed palette for wood, lamp light etc. */
function Scene({ env, cfg }: { env: Env; cfg: (typeof ENVS)[Env] }) {
  const dark = env === "night" || env === "library";
  const drops = Array.from({ length: 40 }, (_, i) => i);
  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--radius)] shadow-[var(--shadow-soft)] transition-all duration-700" style={{ background: cfg.wall }}>
      {/* window */}
      <div className="absolute left-[8%] top-[8%] h-[48%] w-[38%] overflow-hidden rounded-t-[999px] border-[10px]" style={{ borderColor: "#f4ece1", background: cfg.sky }}>
        {cfg.particle === "rain" && drops.map((i) => <span key={i} className="absolute top-[-20%] block h-[18%] w-px" style={{ left: `${(i * 37) % 100}%`, background: "#ffffffaa", animation: `rain-fall ${0.6 + (i % 5) * 0.12}s linear ${(i % 7) * 0.15}s infinite` }} />)}
        {cfg.particle === "petal" && drops.slice(0, 18).map((i) => <span key={i} className="absolute top-[-10%] block h-2 w-3 rounded-full" style={{ left: `${(i * 53) % 100}%`, background: "#f6b8cf", animation: `petal-fall ${4 + (i % 4)}s linear ${i * 0.4}s infinite` }} />)}
        {cfg.particle === "star" && drops.slice(0, 25).map((i) => <span key={i} className="absolute block h-1 w-1 rounded-full" style={{ left: `${(i * 41) % 100}%`, top: `${(i * 29) % 90}%`, background: "#fff", animation: `twinkle ${2 + (i % 3)}s ease-in-out ${i * 0.2}s infinite` }} />)}
        {env === "night" && <span className="absolute right-[18%] top-[14%] h-10 w-10 rounded-full" style={{ background: "#fdf3c7", boxShadow: "0 0 30px #fdf3c7" }} />}
        <div className="absolute inset-x-0 top-1/2 h-[6px]" style={{ background: "#f4ece1" }} /><div className="absolute inset-y-0 left-1/2 w-[6px]" style={{ background: "#f4ece1" }} />
      </div>
      {/* bookshelf */}
      <div className="absolute right-[6%] top-[6%] h-[60%] w-[30%] rounded-md p-2" style={{ background: "#7a5238" }}>
        {[0, 1, 2].map((r) => (
          <div key={r} className="mb-2 flex h-[30%] items-end gap-1 border-b-4 px-1" style={{ borderColor: "#5b3c28" }}>
            {Array.from({ length: 7 }, (_, b) => <span key={b} className="block rounded-sm" style={{ width: `${9 + ((b + r) % 3) * 3}%`, height: `${60 + ((b * 7 + r * 3) % 35)}%`, background: ["#f3c6d5", "#cfc0ea", "#c6dcc6", "#efe0c4", "#e7a9a0"][(b + r) % 5] }} />)}
          </div>))}
      </div>
      {/* plant on shelf */}
      <div className="absolute bottom-[34%] left-[48%] h-[12%] w-[6%] rounded-b-lg" style={{ background: "#d9a382" }}>
        <span className="absolute -top-[110%] left-[-30%] h-[120%] w-[80%] rotate-[-25deg] rounded-full" style={{ background: "#7fa77a" }} />
        <span className="absolute -top-[140%] left-[20%] h-[140%] w-[70%] rotate-[10deg] rounded-full" style={{ background: "#93bb8c" }} />
        <span className="absolute -top-[100%] left-[60%] h-[110%] w-[70%] rotate-[35deg] rounded-full" style={{ background: "#7fa77a" }} />
      </div>
      {/* lamp glow */}
      <div className="absolute bottom-[22%] left-[10%] h-[50%] w-[40%] rounded-full" style={{ background: "radial-gradient(#ffd99a, transparent 65%)", opacity: dark ? 0.85 : 0.45, animation: "glow 4s ease-in-out infinite" }} />
      {/* desk */}
      <div className="absolute inset-x-0 bottom-0 h-[24%]" style={{ background: "linear-gradient(#b07a52,#8c5c3c)" }} />
      <div className="absolute inset-x-0 bottom-[23%] h-[3%]" style={{ background: "#c48c61" }} />
      {/* lamp */}
      <div className="absolute bottom-[26%] left-[20%] h-[22%] w-[2%]" style={{ background: "#5b3c28" }} />
      <div className="absolute bottom-[46%] left-[14%] h-[10%] w-[14%] rounded-t-full" style={{ background: "#f6c9a0" }} />
      <div className="absolute bottom-[26%] left-[17%] h-[2%] w-[8%] rounded" style={{ background: "#5b3c28" }} />
      {/* books on desk */}
      <div className="absolute bottom-[26%] left-[34%] h-[4%] w-[16%] rounded-sm" style={{ background: "#cfc0ea" }} />
      <div className="absolute bottom-[30%] left-[35%] h-[4%] w-[14%] rounded-sm" style={{ background: "#f3c6d5" }} />
      {/* mug */}
      <div className="absolute bottom-[26%] left-[60%] h-[10%] w-[6%] rounded-b-xl" style={{ background: "#fff6ee" }}>
        <span className="absolute right-[-35%] top-[20%] h-[45%] w-[45%] rounded-full border-4" style={{ borderColor: "#fff6ee" }} />
        {[0, 1].map((i) => <span key={i} className="absolute -top-6 h-5 w-1.5 rounded-full" style={{ left: `${30 + i * 25}%`, background: "#ffffff99", animation: `steam 2.5s ease-out ${i}s infinite` }} />)}
      </div>
      {/* floor plant */}
      <div className="absolute bottom-[4%] right-[8%] h-[14%] w-[8%] rounded-b-xl" style={{ background: "#e9d6c0" }}>
        {[-30, 0, 30].map((r) => <span key={r} className="absolute -top-[150%] left-[25%] h-[170%] w-[50%] origin-bottom rounded-full" style={{ background: "#6f9d6a", transform: `rotate(${r}deg)` }} />)}
      </div>
      {dark && <div className="pointer-events-none absolute inset-0" style={{ background: "#0b0a1f33" }} />}
    </div>
  );
}
