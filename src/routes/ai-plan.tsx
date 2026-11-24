import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { format, parseISO } from "date-fns";
import { Sparkles, CalendarPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/head";
import { useSchedules, uid, todayKey } from "@/lib/store";
import { generateStudyPlan, type AiPlan } from "@/lib/ai-plan.functions";

export const Route = createFileRoute("/ai-plan")({
  head: pageHead("AI study plan", "Enter a topic, exam date and study time to get a personalized AI study plan."),
  component: AiPlanPage,
});

function AiPlanPage() {
  const gen = useServerFn(generateStudyPlan);
  const [, setSchedules] = useSchedules();
  const [topic, setTopic] = useState("");
  const [examDate, setExamDate] = useState("");
  const [hours, setHours] = useState("2");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<AiPlan | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !examDate) { toast.error("Add a topic and exam date"); return; }
    if (examDate <= todayKey()) { toast.error("Exam date must be in the future"); return; }
    setLoading(true);
    try {
      const r = await gen({ data: { topic, examDate, hoursPerDay: Number(hours), today: todayKey(), notes } });
      if (r.error) toast.error(r.error);
      else if (r.plan) {
        setPlan(r.plan);
        window.__lovableEvents?.track?.("project.ai_plan_generated", { session_count: r.plan.sessions.length, hours_per_day: Number(hours) });
      }
    } catch (err) { toast.error(err instanceof Error ? err.message : "Something went wrong"); }
    finally { setLoading(false); }
  };

  const addToPlanner = () => {
    if (!plan) return;
    setSchedules((prev) => [...prev, ...plan.sessions.map((s) => ({ id: uid(), subject: topic, topic: s.title, date: s.date, start: s.start, end: s.end, deadline: examDate, done: false }))]);
    window.__lovableEvents?.track?.("project.ai_plan_sessions_added", { session_count: plan.sessions.length });
    toast.success(`${plan.sessions.length} sessions added to your planner`);
  };

  const safeDate = (d: string) => { try { return format(parseISO(d), "EEE, d MMM"); } catch { return d; } };

  return (
    <div>
      <PageHeader title="AI Study Plan" subtitle="Tell us what you're studying — get a plan you can actually follow." />
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <form onSubmit={submit} className="glass rounded-3xl p-5 space-y-4 h-fit">
          <div className="space-y-1.5"><Label htmlFor="topic">Course topic</Label>
            <Input id="topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Data Structures – Trees & Graphs" /></div>
          <div className="space-y-1.5"><Label htmlFor="exam">Exam date</Label>
            <Input id="exam" type="date" min={todayKey()} value={examDate} onChange={(e) => setExamDate(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="hours">Study hours per day</Label>
            <Input id="hours" type="number" min={0.5} max={12} step={0.5} value={hours} onChange={(e) => setHours(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="notes">Anything else? (optional)</Label>
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Weak areas, preferred times…" /></div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {loading ? "Creating your plan…" : "Generate plan"}
          </Button>
        </form>

        <div className="space-y-4">
          {!plan && !loading && <div className="glass rounded-3xl p-10 text-center text-muted-foreground">Your personalized plan will appear here ✨</div>}
          {plan && (<>
            <div className="glass rounded-3xl p-5 flex flex-wrap items-start justify-between gap-3">
              <p className="flex-1 min-w-60">{plan.summary}</p>
              <Button onClick={addToPlanner} variant="secondary"><CalendarPlus className="size-4" /> Add to planner</Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {plan.sessions.map((s, i) => (
                <div key={i} className="glass rounded-2xl p-4">
                  <div className="text-xs text-muted-foreground">{safeDate(s.date)} · {s.start}–{s.end}</div>
                  <div className="font-semibold mt-1">{s.title}</div>
                  <ul className="mt-2 space-y-1 text-sm list-disc pl-5">{s.tasks.map((t, j) => <li key={j}>{t}</li>)}</ul>
                </div>
              ))}
            </div>
            {plan.tips.length > 0 && <div className="glass rounded-3xl p-5"><div className="font-semibold mb-2">Tips</div>
              <ul className="list-disc pl-5 space-y-1 text-sm">{plan.tips.map((t, i) => <li key={i}>{t}</li>)}</ul></div>}
          </>)}
        </div>
      </div>
    </div>
  );
}
