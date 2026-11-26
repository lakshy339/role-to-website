import { Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import logo from "@/assets/logo.png";
import { useEffect } from "react";
import { LayoutDashboard, CalendarDays, ListTodo, Timer, NotebookPen, BarChart3, Armchair, Settings, Sparkles, MessageCircleHeart, LogIn, LogOut } from "lucide-react";
import { usePrefs } from "@/lib/store";
import { useUser } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { ProfileSync } from "@/components/ProfileSync";

export const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/planner", label: "Planner", icon: CalendarDays },
  { to: "/ai-plan", label: "AI Plan", icon: Sparkles },
  { to: "/chat", label: "Study Buddy", icon: MessageCircleHeart },
  { to: "/tasks", label: "To-do", icon: ListTodo },
  { to: "/focus", label: "Pomodoro", icon: Timer },
  { to: "/notes", label: "Notes", icon: NotebookPen },
  { to: "/progress", label: "Progress", icon: BarChart3 },
  { to: "/room", label: "Cozy Room", icon: Armchair },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

const SHAPES = [
  { x: "8%", y: "70%", s: "70px", c: "var(--pink)", d: "26s" },
  { x: "82%", y: "12%", s: "90px", c: "var(--lavender)", d: "32s" },
  { x: "60%", y: "78%", s: "50px", c: "var(--sage)", d: "22s" },
  { x: "35%", y: "8%", s: "40px", c: "var(--beige)", d: "28s" },
];

export function AppShell() {
  const [prefs] = usePrefs();
  useEffect(() => {
    const r = document.documentElement;
    r.classList.toggle("dark", prefs.dark);
    r.classList.remove("accent-lavender", "accent-sage");
    if (prefs.accent !== "pink") r.classList.add("accent-" + prefs.accent);
  }, [prefs.dark, prefs.accent]);

  const user = useUser();
  const path = useLocation({ select: (l) => l.pathname });
  const navigate = useNavigate();
  const isPublic = path === "/auth" || path === "/reset-password";
  useEffect(() => { if (user === null && !isPublic) void navigate({ to: "/auth", replace: true }); }, [user, isPublic, navigate]);
  useEffect(() => {
    let cur: HTMLElement | null = null;
    const reset = () => { if (cur) { cur.style.transform = ""; cur.style.boxShadow = ""; cur = null; } };
    const move = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.("main .glass") as HTMLElement | null;
      if (el !== cur) reset();
      if (!el || el.offsetHeight > 520) return;
      cur = el; const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateZ(6px)`;
      el.style.boxShadow = `${(-x * 16).toFixed(1)}px ${(14 - y * 10).toFixed(1)}px 32px -14px color-mix(in oklab, var(--primary) 35%, transparent)`;
    };
    if (window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
      window.addEventListener("pointermove", move); document.addEventListener("pointerleave", reset);
    }
    return () => { window.removeEventListener("pointermove", move); document.removeEventListener("pointerleave", reset); };
  }, []);

  if (isPublic || !user) {
    return (
      <div className="min-h-screen px-4 py-8">
        <div className="mx-auto mb-6 flex w-fit items-center gap-3"><img src={logo} alt="Cozy Study logo" width={56} height={56} className="h-14 w-14" /><span className="font-display text-2xl font-semibold">Cozy Study</span></div>
        {isPublic ? <Outlet /> : <p className="text-center text-muted-foreground">Loading your cozy space…</p>}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <ProfileSync />
      <div className="shapes3d" aria-hidden>
        {SHAPES.map((sh, i) => (
          <div key={i} className="shape3d" style={{ left: sh.x, top: sh.y, width: sh.s, height: sh.s, ["--s" as string]: sh.s, ["--c" as string]: sh.c, ["--dur" as string]: sh.d, animationDelay: `${-i * 3}s` }}>
            {[0, 1, 2, 3, 4, 5].map((f) => <i key={f} />)}
          </div>
        ))}
      </div>
      <aside className="glass sticky top-4 m-4 hidden h-[calc(100vh-2rem)] w-60 shrink-0 flex-col p-5 md:flex">
        <div className="mb-8 flex items-center gap-2">
          <img src={logo} alt="Cozy Study logo" width={44} height={44} className="h-11 w-11" />
          <div className="font-display font-semibold leading-tight">Cozy Study<br /><span className="text-xs font-normal text-muted-foreground">your study companion</span></div>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} activeOptions={{ exact: to === "/" }}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition hover:bg-sidebar-accent hover:text-foreground"
              activeProps={{ className: "bg-sidebar-accent !text-foreground" }}>
              <Icon size={18} /> {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto border-t border-border/60 pt-4">
          {user ? (
            <div className="space-y-2">
              <div className="truncate text-xs text-muted-foreground">Signed in as<br /><span className="text-foreground">{user.email}</span></div>
              <button onClick={async () => { await supabase.auth.signOut(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"><LogOut size={18} /> Sign out</button>
            </div>
          ) : user === null ? (
            <Link to="/auth" className="flex items-center gap-3 rounded-xl bg-pink px-3 py-2.5 text-sm font-medium text-foreground"><LogIn size={18} /> Sign in / Sign up</Link>
          ) : null}
        </div>
      </aside>
      <main className="flex-1 px-4 pb-24 pt-6 md:px-6 md:pb-8">
        <div key={path} className="page3d"><Outlet /></div>
      </main>
      <nav className="glass fixed inset-x-2 bottom-2 z-50 flex justify-around p-2 md:hidden">
        {NAV.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} aria-label={label} activeOptions={{ exact: to === "/" }}
            className="rounded-xl p-2 text-muted-foreground" activeProps={{ className: "bg-sidebar-accent !text-foreground" }}>
            <Icon size={20} />
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 fade-up">
      <div>
        <h1 className="text-2xl font-semibold md:text-3xl">{title}</h1>
        {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
