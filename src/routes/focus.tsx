import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { Play, Pause, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/head";
import { useSessions, usePrefs, uid, todayKey } from "@/lib/store";

export const Route = createFileRoute("/focus")({
  head: pageHead("Pomodoro timer", "Stay focused with 25-minute study sessions and calm breaks."),
  component: Focus,
});

export const MODES = { focus: { label: "Focus", min: 25 }, short: { label: "Short break", min: 5 }, long: { label: "Long break", min: 15 } } as const;
type Mode = keyof typeof MODES;

function Focus() {
  const [mode, setMode] = useState<Mode>("focus");
  const [left, setLeft] = useState(MODES.focus.min * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useSessions();
  const [prefs] = usePrefs();
  const modeRef = useRef(mode); modeRef.current = mode;

  const switchMode = (m: Mode) => { setMode(m); setLeft(MODES[m].min * 60); setRunning(false); };

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [running]);

  useEffect(() => {
    if (left > 0) return;
    setRunning(false);
    const m = modeRef.current;
    if (m === "focus") {
      setSessions((all) => [...all, { id: uid(), date: todayKey(), minutes: MODES.focus.min, at: Date.now() }]);
      window.__lovableEvents?.track?.("project.focus_session_completed", { minutes: MODES.focus.min });
      toast.success("Focus session complete! Time for a break 🌸");
    } else toast("Break over — ready to focus?");
    if (prefs.notifyTimer && typeof Notification !== "undefined" && Notification.permission === "granted") new Notification("Cozy Study Space", { body: m === "focus" ? "Session complete!" : "Break finished" });
    const todayCount = sessions.filter((s) => s.date === todayKey()).length + (m === "focus" ? 1 : 0);
    switchMode(m === "focus" ? (todayCount % 4 === 0 ? "long" : "short") : "focus");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  const total = MODES[mode].min * 60;
  const pct = ((total - left) / total) * 100;
  const todays = sessions.filter((s) => s.date === todayKey());
  const mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Pomodoro Timer" subtitle={`${todays.length} sessions today`} />
      <div className="grid gap-5 md:grid-cols-[1fr_280px]">
        <section className="glass flex flex-col items-center p-8">
          <div className="mb-6 flex flex-wrap justify-center gap-2">
            {(Object.keys(MODES) as Mode[]).map((m) => <Button key={m} variant={mode === m ? "default" : "outline"} size="sm" onClick={() => switchMode(m)}>{MODES[m].label}</Button>)}
          </div>
          <div className="relative grid h-64 w-64 place-items-center rounded-full" style={{ background: `conic-gradient(var(--primary) ${pct}%, var(--muted) 0)` }}>
            <div className="grid h-56 w-56 place-items-center rounded-full bg-background">
              <span className="font-display text-6xl font-semibold tabular-nums">{mm}:{ss}</span>
            </div>
          </div>
          <div className="mt-6 flex gap-3">
            <Button size="lg" onClick={() => setRunning(!running)}>{running ? <><Pause size={18} /> Pause</> : <><Play size={18} /> Start</>}</Button>
            <Button size="lg" variant="outline" onClick={() => { setRunning(false); setLeft(total); }}><RotateCcw size={18} /> Reset</Button>
          </div>
        </section>
        <section className="glass p-5">
          <h2 className="mb-3 font-semibold">Session history</h2>
          {sessions.length === 0 ? <p className="text-sm text-muted-foreground">Finish a focus session to see it here.</p> : (
            <ul className="max-h-80 space-y-2 overflow-auto text-sm">
              {[...sessions].reverse().slice(0, 30).map((s) => (
                <li key={s.id} className="flex justify-between rounded-xl bg-background/50 px-3 py-2"><span>{format(s.at, "d MMM, HH:mm")}</span><span className="text-muted-foreground">{s.minutes} min</span></li>))}
            </ul>)}
        </section>
      </div>
    </div>
  );
}
