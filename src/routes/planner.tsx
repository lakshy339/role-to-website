import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { addDays, format, startOfWeek } from "date-fns";
import { Pencil, Trash2, Plus, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/head";
import { useSchedules, uid, todayKey, type Schedule } from "@/lib/store";

export const Route = createFileRoute("/planner")({
  head: pageHead("Study planner", "Plan daily and weekly study sessions by subject, topic and deadline."),
  component: Planner,
});

const blank = (date: string): Omit<Schedule, "id"> => ({ subject: "", topic: "", date, start: "09:00", end: "10:00", deadline: date, done: false });

function Planner() {
  const [items, setItems] = useSchedules();
  const [week, setWeek] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [form, setForm] = useState<Omit<Schedule, "id"> & { id?: string }>(blank(todayKey()));
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.topic.trim()) { toast.error("Subject and topic are required"); return; }
    if (form.end <= form.start) { toast.error("End time must be after start time"); return; }
    if (form.id) setItems((all) => all.map((x) => (x.id === form.id ? (form as Schedule) : x)));
    else setItems((all) => [...all, { ...form, id: uid() }]);
    toast.success(form.id ? "Schedule updated" : "Added to your plan");
    setForm(blank(form.date));
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Study Planner" subtitle="Daily schedules and your weekly plan">
        <div className="flex items-center gap-2">
          <Button size="icon" variant="outline" onClick={() => setWeek(addDays(week, -7))} aria-label="Previous week"><ChevronLeft size={16} /></Button>
          <span className="text-sm font-medium">{format(week, "d MMM")} – {format(addDays(week, 6), "d MMM")}</span>
          <Button size="icon" variant="outline" onClick={() => setWeek(addDays(week, 7))} aria-label="Next week"><ChevronRight size={16} /></Button>
        </div>
      </PageHeader>

      <form onSubmit={submit} className="glass mb-5 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-7">
        <Input placeholder="Subject (e.g. DBMS)" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} maxLength={60} />
        <Input placeholder="Topic" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} maxLength={100} />
        <label className="text-xs text-muted-foreground">Day<Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
        <label className="text-xs text-muted-foreground">From<Input type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></label>
        <label className="text-xs text-muted-foreground">To<Input type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} /></label>
        <label className="text-xs text-muted-foreground">Deadline<Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></label>
        <div className="flex items-end gap-2">
          <Button type="submit" className="flex-1"><Plus size={16} />{form.id ? "Save" : "Add"}</Button>
          {form.id && <Button type="button" variant="outline" onClick={() => setForm(blank(form.date))}>Cancel</Button>}
        </div>
      </form>

      <div className="grid gap-3 md:grid-cols-7">
        {days.map((d) => {
          const key = todayKey(d);
          const list = items.filter((i) => i.date === key).sort((a, b) => a.start.localeCompare(b.start));
          const isToday = key === todayKey();
          return (
            <div key={key} className={`glass min-h-40 p-3 ${isToday ? "ring-2 ring-primary/50" : ""}`}>
              <button className="mb-2 w-full text-left" onClick={() => setForm({ ...blank(key) })}>
                <p className="text-xs text-muted-foreground">{format(d, "EEE")}</p>
                <p className="font-display font-semibold">{format(d, "d MMM")}</p>
              </button>
              <ul className="space-y-2">
                {list.map((i) => (
                  <li key={i.id} className={`rounded-xl p-2 text-xs ${i.done ? "bg-sage/70 opacity-70" : "bg-pink/60"}`}>
                    <label className="flex items-start gap-1.5">
                      <input type="checkbox" checked={i.done} className="mt-0.5 accent-[var(--primary)]" onChange={() => setItems((all) => all.map((x) => (x.id === i.id ? { ...x, done: !x.done } : x)))} />
                      <span><b className={i.done ? "line-through" : ""}>{i.subject}</b><br />{i.topic}<br /><span className="text-muted-foreground">{i.start}–{i.end}</span></span>
                    </label>
                    <div className="mt-1 flex justify-end gap-1">
                      <button aria-label="Edit" onClick={() => setForm(i)}><Pencil size={12} /></button>
                      <button aria-label="Delete" onClick={() => setItems((all) => all.filter((x) => x.id !== i.id))}><Trash2 size={12} /></button>
                    </div>
                  </li>))}
              </ul>
            </div>);
        })}
      </div>
    </div>
  );
}
