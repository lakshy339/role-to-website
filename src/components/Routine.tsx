import { useState } from "react";
import { Plus, Trash2, BookOpen, Coffee, UtensilsCrossed, Sparkles, Clock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRoutine, useProfile, uid, blockMinutes, type BlockKind, type RoutineBlock } from "@/lib/store";

const KIND: Record<BlockKind, { label: string; icon: typeof BookOpen; cls: string }> = {
  study: { label: "Study", icon: BookOpen, cls: "bg-lavender" },
  break: { label: "Break", icon: Coffee, cls: "bg-sage" },
  lunch: { label: "Lunch", icon: UtensilsCrossed, cls: "bg-beige" },
  other: { label: "Other", icon: Clock, cls: "bg-pink" },
};
const TEMPLATE: Omit<RoutineBlock, "id" | "done">[] = [
  { start: "07:00", end: "07:30", title: "Wake up & get ready", kind: "other" },
  { start: "08:00", end: "09:30", title: "Study session 1", kind: "study" },
  { start: "09:30", end: "09:45", title: "Short break", kind: "break" },
  { start: "09:45", end: "11:15", title: "Study session 2", kind: "study" },
  { start: "11:15", end: "11:30", title: "Short break", kind: "break" },
  { start: "11:30", end: "13:00", title: "Study session 3", kind: "study" },
  { start: "13:00", end: "14:00", title: "Lunch", kind: "lunch" },
  { start: "14:00", end: "15:30", title: "Revision", kind: "study" },
  { start: "15:30", end: "16:00", title: "Tea break & walk", kind: "break" },
  { start: "16:00", end: "17:30", title: "Practice questions", kind: "study" },
];
const fmt = (m: number) => [Math.floor(m / 60) ? `${Math.floor(m / 60)}h` : "", m % 60 ? `${m % 60}m` : ""].join(" ").trim() || "0m";

export function Routine() {
  const [blocks, setBlocks] = useRoutine();
  const [profile] = useProfile();
  const [f, setF] = useState({ start: "09:00", end: "10:00", title: "", kind: "study" as BlockKind });
  const sorted = [...blocks].sort((a, b) => a.start.localeCompare(b.start));
  const total = (k: BlockKind) => blocks.filter((b) => b.kind === k).reduce((a, b) => a + blockMinutes(b.start, b.end), 0);
  const study = total("study");
  const goal = profile.dailyGoalHours * 60;

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.title.trim()) { toast.error("Please name this block"); return; }
    if (blockMinutes(f.start, f.end) === 0) { toast.error("End time must be after start time"); return; }
    setBlocks((b) => [...b, { id: uid(), ...f, title: f.title.trim(), done: false }]);
    setF({ ...f, start: f.end, title: "" });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-4">
        {[["Study time", fmt(study)], ["Breaks", fmt(total("break"))], ["Lunch", fmt(total("lunch"))], ["Done", `${blocks.filter((b) => b.done).length}/${blocks.length}`]].map(([l, v]) => (
          <div key={l} className="glass p-4"><p className="text-xs text-muted-foreground">{l}</p><p className="font-display text-xl font-semibold">{v}</p></div>))}
      </div>
      <p className={`text-sm ${study >= goal ? "text-success" : "text-destructive"}`}>
        {study >= goal ? `Great, this plan covers your ${profile.dailyGoalHours}h daily goal.` : `Plan ${fmt(goal - study)} more study to reach your ${profile.dailyGoalHours}h daily goal.`}
      </p>
      <form onSubmit={add} className="glass grid gap-3 p-4 sm:grid-cols-[auto_auto_1fr_auto_auto]">
        <Input type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} aria-label="Start time" />
        <Input type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} aria-label="End time" />
        <Input placeholder="What will you do? e.g. DBMS Unit 2" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={80} />
        <select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as BlockKind })} className="rounded-md border bg-background px-3 text-sm" aria-label="Type">
          {(Object.keys(KIND) as BlockKind[]).map((k) => <option key={k} value={k}>{KIND[k].label}</option>)}
        </select>
        <Button type="submit"><Plus size={16} /> Add</Button>
      </form>
      {blocks.length === 0 ? (
        <div className="glass space-y-3 p-8 text-center">
          <p className="text-muted-foreground">No routine yet. Add blocks above or start from a ready-made day.</p>
          <Button variant="outline" onClick={() => setBlocks(TEMPLATE.map((t) => ({ ...t, id: uid(), done: false })))}><Sparkles size={16} /> Use sample day</Button>
        </div>
      ) : (
        <ol className="relative space-y-2 border-l-2 border-border pl-5">
          {sorted.map((b) => { const K = KIND[b.kind]; return (
            <li key={b.id} className="glass relative flex items-center gap-3 p-3">
              <span className={`absolute -left-[31px] grid h-5 w-5 place-items-center rounded-full ${K.cls}`}><K.icon size={11} /></span>
              <input type="checkbox" checked={b.done} aria-label={`Done ${b.title}`} className="h-4 w-4 accent-[var(--primary)]" onChange={() => setBlocks((all) => all.map((x) => x.id === b.id ? { ...x, done: !x.done } : x))} />
              <div className="w-28 shrink-0 font-mono text-sm">{b.start}–{b.end}</div>
              <p className={`min-w-0 flex-1 truncate ${b.done ? "text-muted-foreground line-through" : ""}`}>{b.title}</p>
              <span className={`rounded-full px-2 py-0.5 text-xs ${K.cls}`}>{K.label} · {fmt(blockMinutes(b.start, b.end))}</span>
              <Button size="icon" variant="ghost" aria-label="Delete" onClick={() => setBlocks((all) => all.filter((x) => x.id !== b.id))}><Trash2 size={16} /></Button>
            </li>); })}
          <div className="pt-2"><Button size="sm" variant="ghost" onClick={() => setBlocks([])}>Clear routine</Button></div>
        </ol>
      )}
    </div>
  );
}
