import { Link, Outlet } from "@tanstack/react-router";
import { useEffect } from "react";
import { LayoutDashboard, CalendarDays, ListTodo, Timer, NotebookPen, BarChart3, Armchair, Settings, Coffee, Sparkles } from "lucide-react";
import { usePrefs } from "@/lib/store";

export const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/planner", label: "Planner", icon: CalendarDays },
  { to: "/ai-plan", label: "AI Plan", icon: Sparkles },
  { to: "/tasks", label: "To-do", icon: ListTodo },
  { to: "/focus", label: "Pomodoro", icon: Timer },
  { to: "/notes", label: "Notes", icon: NotebookPen },
  { to: "/progress", label: "Progress", icon: BarChart3 },
  { to: "/room", label: "Cozy Room", icon: Armchair },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

export function AppShell() {
  const [prefs] = usePrefs();
  useEffect(() => {
    const r = document.documentElement;
    r.classList.toggle("dark", prefs.dark);
    r.classList.remove("accent-lavender", "accent-sage");
    if (prefs.accent !== "pink") r.classList.add("accent-" + prefs.accent);
  }, [prefs.dark, prefs.accent]);

  return (
    <div className="flex min-h-screen">
      <aside className="glass sticky top-4 m-4 hidden h-[calc(100vh-2rem)] w-60 shrink-0 flex-col p-5 md:flex">
        <div className="mb-8 flex items-center gap-2">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-pink text-primary"><Coffee size={20} /></div>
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
      </aside>
      <main className="flex-1 px-4 pb-24 pt-6 md:px-6 md:pb-8">
        <Outlet />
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
