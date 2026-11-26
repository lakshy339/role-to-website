import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { format } from "date-fns";
import { Plus, Search, Trash2, ExternalLink, Link2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { pageHead } from "@/lib/head";
import { useNotes, uid } from "@/lib/store";

export const Route = createFileRoute("/notes")({
  head: pageHead("Notes", "Write, organise and search your study notes by subject."),
  component: Notes,
});

function Notes() {
  const [notes, setNotes] = useNotes();
  const [q, setQ] = useState("");
  const [subject, setSubject] = useState("All");
  const [activeId, setActiveId] = useState<string | null>(null);
  const subjects = ["All", ...Array.from(new Set(notes.map((n) => n.subject).filter(Boolean)))];
  const shown = notes.filter((n) => (subject === "All" || n.subject === subject) && (n.title + n.body).toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.updated - a.updated);
  const active = notes.find((n) => n.id === activeId);

  const create = () => {
    const n = { id: uid(), title: "Untitled note", subject: subject === "All" ? "General" : subject, body: "", updated: Date.now() };
    setNotes((all) => [n, ...all]); setActiveId(n.id);
  };
  const update = (patch: Partial<typeof notes[number]>) => active && setNotes((all) => all.map((n) => (n.id === active.id ? { ...n, ...patch, updated: Date.now() } : n)));

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Digital Notes" subtitle={`${notes.length} notes`}><Button onClick={create}><Plus size={16} /> New note</Button></PageHeader>
      <FindMaterial />
      <div className="grid gap-5 md:grid-cols-[300px_1fr]">
        <section className="glass p-4">
          <div className="relative mb-3"><Search size={16} className="absolute left-3 top-2.5 text-muted-foreground" /><Input className="pl-9" placeholder="Search notes" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="mb-3 flex flex-wrap gap-1.5">{subjects.map((s) => <button key={s} onClick={() => setSubject(s)} className={`rounded-full px-3 py-1 text-xs ${subject === s ? "bg-primary text-primary-foreground" : "bg-lavender"}`}>{s}</button>)}</div>
          <ul className="max-h-[60vh] space-y-2 overflow-auto">
            {shown.length === 0 && <li className="p-4 text-center text-sm text-muted-foreground">No notes found.</li>}
            {shown.map((n) => (
              <li key={n.id}><button onClick={() => setActiveId(n.id)} className={`w-full rounded-xl p-3 text-left transition ${n.id === activeId ? "bg-pink" : "bg-background/50 hover:bg-pink/50"}`}>
                <p className="truncate font-medium">{n.title}</p><p className="text-xs text-muted-foreground">{n.subject} · {format(n.updated, "d MMM")}</p>
              </button></li>))}
          </ul>
        </section>
        <section className="glass p-5">
          {!active ? <div className="grid h-64 place-items-center text-muted-foreground">Select a note or create a new one ✍️</div> : (
            <div className="space-y-3">
              <div className="flex gap-2">
                <Input className="font-display text-lg font-semibold" value={active.title} onChange={(e) => update({ title: e.target.value })} maxLength={100} aria-label="Title" />
                <Input className="w-40" value={active.subject} onChange={(e) => update({ subject: e.target.value })} placeholder="Subject" maxLength={40} aria-label="Subject" />
                <Button variant="ghost" size="icon" aria-label="Delete note" onClick={() => { setNotes((all) => all.filter((n) => n.id !== active.id)); setActiveId(null); toast("Note deleted"); }}><Trash2 size={16} /></Button>
              </div>
              <Textarea className="min-h-[50vh] bg-background/50" value={active.body} onChange={(e) => update({ body: e.target.value })} placeholder="Start writing… (saved automatically)" />
              <p className="text-xs text-muted-foreground">Saved automatically · {format(active.updated, "d MMM, HH:mm")}</p>
            </div>)}
        </section>
      </div>
    </div>
  );
}

const SOURCES = [
  { name: "Google", url: (q: string) => `https://www.google.com/search?q=${q}+notes+pdf` },
  { name: "YouTube lectures", url: (q: string) => `https://www.youtube.com/results?search_query=${q}+lecture` },
  { name: "GeeksforGeeks", url: (q: string) => `https://www.geeksforgeeks.org/search/?gq=${q}` },
  { name: "NPTEL", url: (q: string) => `https://nptel.ac.in/courses?searchText=${q}` },
  { name: "Wikipedia", url: (q: string) => `https://en.wikipedia.org/w/index.php?search=${q}` },
  { name: "Khan Academy", url: (q: string) => `https://www.khanacademy.org/search?page_search_query=${q}` },
];

function FindMaterial() {
  const [subject, setSubject] = useState("");
  const [unit, setUnit] = useState("");
  const [q, setQ] = useState("");
  return (
    <section className="glass mb-5 p-4">
      <h2 className="mb-3 flex items-center gap-2 font-semibold"><Link2 size={18} className="text-primary" /> Need notes? Find study material</h2>
      <form className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); const t = `${subject} ${unit}`.trim(); if (!t) { toast.error("Enter a subject or unit"); return; } setQ(encodeURIComponent(t)); }}>
        <Input placeholder="Subject, e.g. DBMS" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={60} />
        <Input placeholder="Unit / topic, e.g. Unit 3 Normalization" value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={80} />
        <Button type="submit"><Search size={16} /> Find links</Button>
      </form>
      {q && <div className="mt-3 flex flex-wrap gap-2">{SOURCES.map((s) => (
        <a key={s.name} href={s.url(q)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-full bg-lavender px-3 py-1.5 text-sm hover:bg-pink">{s.name} <ExternalLink size={13} /></a>))}</div>}
    </section>
  );
}
