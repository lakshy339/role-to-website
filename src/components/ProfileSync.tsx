import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useProfile, usePrefs, DEFAULT_PREFS, type Prefs } from "@/lib/store";

/** Keeps name, daily goal and settings in the student's account while signed in. */
export function ProfileSync() {
  const user = useUser();
  const [profile, setProfile] = useProfile();
  const [prefs, setPrefs] = usePrefs();
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!user) { loadedFor.current = null; return; }
    if (loadedFor.current === user.id) return;
    supabase.from("profiles").select("name, daily_goal_hours, prefs").eq("id", user.id).maybeSingle().then(({ data, error }) => {
      if (error) { console.error("profile load", error); return; }
      if (data) {
        setProfile({ name: data.name || profile.name, dailyGoalHours: Number(data.daily_goal_hours) || profile.dailyGoalHours });
        const p = data.prefs as Partial<Prefs> | null;
        if (p && Object.keys(p).length) setPrefs({ ...DEFAULT_PREFS, ...p });
      }
      loadedFor.current = user.id;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (!user || loadedFor.current !== user.id) return;
    const t = setTimeout(() => {
      supabase.from("profiles").upsert({ id: user.id, name: profile.name, daily_goal_hours: profile.dailyGoalHours, prefs: prefs as never, updated_at: new Date().toISOString() })
        .then(({ error }) => { if (error) console.error("profile save", error); });
    }, 600);
    return () => clearTimeout(t);
  }, [user, profile, prefs]);
  return null;
}
