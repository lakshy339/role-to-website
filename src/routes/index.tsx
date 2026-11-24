import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Clock, Target, Flame, CalendarClock, Quote } from "lucide-react";
import { NAV } from "@/components/AppShell";
import { pageHead } from "@/lib/head";
import { useProfile, useTasks, useSessions, useSchedules, usePrefs, todayKey, streak } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: pageHead("Dashboard", "Your cozy study dashboard: today's tasks, goals, focus hours and deadlines."),
  component: Dashboard,
});

const QUOTES = [
  "Small steps every day add up to big results.",
  "Focus on progress, not perfection.",
  "The secret of getting ahead is getting started.",
  "You don't have to be great to start, but you have to start to be great.",
  "Learning never exhausts the mind.",
  "Discipline is choosing what you want most over what you want now.",
];

function Dashboard() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const [profile] = useProfile();
  const [tasks, setTasks] = useTasks();
  const [sessions] = useSessions();
  const [schedules] = useSchedules();
  const [prefs] = usePrefs();

  const today = todayKey();
  const todayTasks = tasks.filter((t) => t.due === today || (!t.done && t.due && t.due < today));
  const todayMinutes = sessions.filter((s) => s.date === today).reduce((a, s) => a + s.minutes, 0);
  const totalHours = sessions.reduce((a, s) => a + s.minutes, 0) / 60;
  const goalPct = Math.min(100, Math.round((todayMinutes / 60 / (profile.dailyGoalHours || 1)) * 100));
  const doneCount = tasks.filter((t) => t.done).length;
  const progress = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
  const deadlines = [
    ...tasks.filter((t) => !t.done && t.due >= today).map((t) => ({ id: t.id, title: t.title, date: t.due })),
    ...schedules.filter((s) => !s.done && s.deadline >= today).map((s) => ({ id: s.id, title: `${s.subject}: ${s.topic}`, date: s.deadline })),
  ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  const quote = QUOTES[(now?.getDate() ?? 0) % QUOTES.length];
  const hour = now?.getHours() ?? 12;
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <section className="glass fade-up flex flex-wrap items-center justify-between gap-4 bg-gradient-to-br from-pink/60 to-lavender/60 p-6 md:p-8">
        <div>
          <p className="text-sm text-muted-foreground">{now ? format(now, "EEEE, d MMMM yyyy") : "\u00a0"}</p>
          <h1 className="mt-1 text-3xl font-semibold md:text-4xl">{greet}{profile.name ? `, ${profile.name}` : ""} ☕</h1>
          <p className="mt-2 text-muted-foreground">Make yourself comfortable. Let's have a calm, focused day.</p>
        </div>
        <div className="flex items-center gap-2 font-display text-4xl font-semibold tabular-nums md:text-5xl">
          <Clock className="text-primary" /> {now ? format(now, "HH:mm:ss") : "--:--:--"}
        </div>
      </section>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Target} label="Daily goal" value={`${goalPct}%`} sub={`${(todayMinutes / 60).toFixed(1)} / ${profile.dailyGoalHours} h today`} bar={goalPct} tone="bg-pink" />
        <Stat icon={Flame} label="Study streak" value={`${streak(sessions)} days`} sub="keep it going" tone="bg-beige" />
        <Stat icon={Clock} label="Total study hours" value={totalHours.toFixed(1)} sub={`${sessions.length} focus sessions`} tone="bg-lavender" />
        <Stat icon={Target} label="Task progress" value={`${progress}%`} sub={`${doneCount} of ${tasks.length} done`} bar={progress} tone="bg-sage" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="glass p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Today's tasks</h2><Link to="/tasks" className="text-sm text-primary">Manage →</Link></div>
          {todayTasks.length === 0 ? <Empty text="No tasks for today yet." to="/tasks" cta="Add a task" /> : (
            <ul className="space-y-2">{todayTasks.map((t) => (
              <li key={t.id} className="flex items-center gap-3 rounded-xl bg-background/50 px-3 py-2">
                <input type="checkbox" checked={t.done} onChange={() => setTasks((all) => all.map((x) => x.id === t.id ? { ...x, done: !x.done } : x))} className="h-4 w-4 accent-[var(--primary)]" aria-label={`Complete ${t.title}`} />
                <span className={t.done ? "text-muted-foreground line-through" : ""}>{t.title}</span>
                <span className="ml-auto text-xs capitalize text-muted-foreground">{t.priority}</span>
              </li>))}</ul>)}
        </section>
        <section className="glass p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><CalendarClock size={18} /> Upcoming deadlines</h2>
          {!prefs.notifyDeadlines ? <p className="text-sm text-muted-foreground">Deadline reminders are off in Settings.</p> : deadlines.length === 0 ? <p className="text-sm text-muted-foreground">Nothing due. Enjoy the calm 🌿</p> : (
            <ul className="space-y-2">{deadlines.map((d) => (
              <li key={d.id} className="flex justify-between gap-2 text-sm"><span className="truncate">{d.title}</span><span className="shrink-0 text-muted-foreground">{format(new Date(d.date), "d MMM")}</span></li>))}</ul>)}
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="glass flex gap-3 bg-sage/50 p-5"><Quote className="shrink-0 text-primary" /><p className="font-display italic">{quote}</p></section>
        <section className="glass p-5 lg:col-span-2">
          <h2 className="mb-3 font-semibold">Quick access</h2>
          <div className="grid grid-cols-4 gap-3 sm:grid-cols-7">
            {NAV.slice(1).map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className="flex flex-col items-center gap-1 rounded-2xl bg-background/50 p-3 text-xs transition hover:-translate-y-0.5 hover:bg-pink/60"><Icon size={20} className="text-primary" />{label}</Link>))}
          </div>
        </section>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, bar, tone }: { icon: typeof Clock; label: string; value: string; sub: string; bar?: number; tone: string }) {
  return (
    <div className="glass fade-up p-5">
      <div className={`mb-3 grid h-10 w-10 place-items-center rounded-2xl ${tone} text-primary`}><Icon size={20} /></div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-display text-2xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{sub}</p>
      {bar !== undefined && <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${bar}%` }} /></div>}
    </div>
  );
}

export function Empty({ text, to, cta }: { text: string; to: "/tasks" | "/planner" | "/notes"; cta: string }) {
  return <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{text} <Link to={to} className="text-primary">{cta}</Link></div>;
}
