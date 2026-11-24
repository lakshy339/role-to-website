import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/head";
import { usePrefs, useProfile, type Prefs } from "@/lib/store";

export const Route = createFileRoute("/settings")({
  head: pageHead("Settings", "Personalise your profile, theme and notifications."),
  component: SettingsPage,
});

function SettingsPage() {
  const [prefs, setPrefs] = usePrefs();
  const [profile, setProfile] = useProfile();
  const accents: { id: Prefs["accent"]; cls: string }[] = [{ id: "pink", cls: "bg-pink" }, { id: "lavender", cls: "bg-lavender" }, { id: "sage", cls: "bg-sage" }];
  const toggleNotify = async (v: boolean) => {
    if (v && typeof Notification !== "undefined" && Notification.permission !== "granted") {
      const p = await Notification.requestPermission();
      if (p !== "granted") toast("Browser notifications are blocked; you'll still see in-app alerts.");
    }
    setPrefs({ ...prefs, notifyTimer: v });
  };
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader title="Settings" />
      <section className="glass space-y-4 p-5">
        <h2 className="font-semibold">Profile</h2>
        <div className="space-y-1"><Label htmlFor="name">Your name</Label><Input id="name" value={profile.name} maxLength={40} onChange={(e) => setProfile({ ...profile, name: e.target.value })} placeholder="e.g. Aanya" /></div>
        <div className="space-y-1"><Label htmlFor="goal">Daily study goal (hours)</Label><Input id="goal" type="number" min={1} max={16} value={profile.dailyGoalHours} onChange={(e) => setProfile({ ...profile, dailyGoalHours: Math.max(1, Math.min(16, Number(e.target.value) || 1)) })} /></div>
      </section>
      <section className="glass space-y-4 p-5">
        <h2 className="font-semibold">Appearance</h2>
        <div className="flex items-center justify-between"><Label htmlFor="dark">Dark mode</Label><Switch id="dark" checked={prefs.dark} onCheckedChange={(v) => setPrefs({ ...prefs, dark: v })} /></div>
        <div className="flex items-center justify-between"><span className="text-sm font-medium">Theme color</span>
          <div className="flex gap-2">{accents.map((a) => <button key={a.id} aria-label={a.id} onClick={() => setPrefs({ ...prefs, accent: a.id })} className={`h-8 w-8 rounded-full border-2 ${a.cls} ${prefs.accent === a.id ? "border-primary" : "border-transparent"}`} />)}</div>
        </div>
      </section>
      <section className="glass space-y-4 p-5">
        <h2 className="font-semibold">Notifications</h2>
        <div className="flex items-center justify-between"><Label htmlFor="nt">Notify when a Pomodoro ends</Label><Switch id="nt" checked={prefs.notifyTimer} onCheckedChange={toggleNotify} /></div>
        <div className="flex items-center justify-between"><Label htmlFor="nd">Show deadline reminders on dashboard</Label><Switch id="nd" checked={prefs.notifyDeadlines} onCheckedChange={(v) => setPrefs({ ...prefs, notifyDeadlines: v })} /></div>
      </section>
    </div>
  );
}
