import { createFileRoute } from "@tanstack/react-router";
import { format, subDays } from "date-fns";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { PageHeader } from "@/components/AppShell";
import { pageHead } from "@/lib/head";
import { useSessions, useTasks, useProfile, todayKey, streak } from "@/lib/store";

export const Route = createFileRoute("/progress")({
  head: pageHead("Progress", "See your study hours, streak and goal completion in charts."),
  component: Progress,
});

function Progress() {
  const [sessions] = useSessions();
  const [tasks] = useTasks();
  const [profile] = useProfile();
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = subDays(new Date(), 6 - i); const k = todayKey(d);
    return { day: format(d, "EEE"), hours: +(sessions.filter((s) => s.date === k).reduce((a, s) => a + s.minutes, 0) / 60).toFixed(2) };
  });
  const weekHours = week.reduce((a, d) => a + d.hours, 0);
  const todayHours = week[6]?.hours ?? 0;
  const goalPct = Math.min(100, Math.round((todayHours / (profile.dailyGoalHours || 1)) * 100));
  const done = tasks.filter((t) => t.done).length;
  const pie = [{ name: "Completed", value: done }, { name: "Pending", value: tasks.length - done }];

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader title="Progress Tracker" subtitle="Every small session counts" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[["Today", `${todayHours.toFixed(1)} h`], ["This week", `${weekHours.toFixed(1)} h`], ["Completed tasks", `${done}`], ["Study streak", `${streak(sessions)} days`]].map(([l, v]) => (
          <div key={l} className="glass p-5"><p className="text-sm text-muted-foreground">{l}</p><p className="font-display text-3xl font-semibold">{v}</p></div>))}
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="glass p-5 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Study hours — last 7 days</h2>
          <div className="h-64"><ResponsiveContainer><BarChart data={week}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={12} /><YAxis stroke="var(--muted-foreground)" fontSize={12} />
            <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 }} />
            <Bar dataKey="hours" fill="var(--chart-1)" radius={[10, 10, 0, 0]} />
          </BarChart></ResponsiveContainer></div>
        </section>
        <section className="glass p-5">
          <h2 className="mb-4 font-semibold">Daily goal</h2>
          <div className="mx-auto grid h-40 w-40 place-items-center rounded-full" style={{ background: `conic-gradient(var(--chart-3) ${goalPct}%, var(--muted) 0)` }}>
            <div className="grid h-32 w-32 place-items-center rounded-full bg-background font-display text-3xl font-semibold">{goalPct}%</div>
          </div>
          <p className="mt-3 text-center text-sm text-muted-foreground">{todayHours.toFixed(1)} of {profile.dailyGoalHours} hours</p>
          <h3 className="mb-1 mt-5 text-sm font-semibold">Tasks</h3>
          {tasks.length === 0 ? <p className="text-sm text-muted-foreground">No tasks yet.</p> : (
            <div className="h-32"><ResponsiveContainer><PieChart><Pie data={pie} dataKey="value" innerRadius={30} outerRadius={50}>
              <Cell fill="var(--chart-3)" /><Cell fill="var(--chart-1)" /></Pie><Tooltip /></PieChart></ResponsiveContainer></div>)}
        </section>
      </div>
    </div>
  );
}
