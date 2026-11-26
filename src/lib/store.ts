// Tiny persistent store: every module saves to the browser (localStorage) and stays in sync.
import { useSyncExternalStore, useCallback } from "react";

const listeners = new Set<() => void>();
const cache = new Map<string, unknown>();

function read<T>(key: string, fallback: T): T {
  if (cache.has(key)) return cache.get(key) as T;
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem("cozy:" + key);
    const v = raw ? (JSON.parse(raw) as T) : fallback;
    cache.set(key, v);
    return v;
  } catch {
    return fallback;
  }
}

export function usePersisted<T>(key: string, fallback: T) {
  const value = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => read(key, fallback),
    () => fallback,
  );
  const set = useCallback((next: T | ((prev: T) => T)) => {
    const prev = read(key, fallback);
    const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
    cache.set(key, v);
    localStorage.setItem("cozy:" + key, JSON.stringify(v));
    listeners.forEach((l) => l());
  }, [key, fallback]);
  return [value, set] as const;
}

export const uid = () => Math.random().toString(36).slice(2, 10);
export const todayKey = (d = new Date()) => d.toISOString().slice(0, 10);

export type Priority = "low" | "medium" | "high";
export interface Task { id: string; title: string; priority: Priority; due: string; done: boolean; }
export interface Schedule { id: string; subject: string; topic: string; date: string; start: string; end: string; deadline: string; done: boolean; }
export interface Note { id: string; title: string; subject: string; body: string; updated: number; }
export interface Session { id: string; date: string; minutes: number; at: number; }
export interface Profile { name: string; dailyGoalHours: number; }
export interface Prefs { dark: boolean; accent: "pink" | "lavender" | "sage"; notifyTimer: boolean; notifyDeadlines: boolean; }

export const EMPTY_TASKS: Task[] = [];
export const EMPTY_SCHEDULES: Schedule[] = [];
export const EMPTY_NOTES: Note[] = [];
export const EMPTY_SESSIONS: Session[] = [];
export const DEFAULT_PROFILE: Profile = { name: "", dailyGoalHours: 3 };
export const DEFAULT_PREFS: Prefs = { dark: false, accent: "pink", notifyTimer: true, notifyDeadlines: true };

export const useTasks = () => usePersisted("tasks", EMPTY_TASKS);
export const useSchedules = () => usePersisted("schedules", EMPTY_SCHEDULES);
export const useNotes = () => usePersisted("notes", EMPTY_NOTES);
export const useSessions = () => usePersisted("sessions", EMPTY_SESSIONS);
export const useProfile = () => usePersisted("profile", DEFAULT_PROFILE);
export const usePrefs = () => usePersisted("prefs", DEFAULT_PREFS);

/** Consecutive days (ending today or yesterday) with at least one focus session. */
export function streak(sessions: Session[], now = new Date()): number {
  const days = new Set(sessions.map((s) => s.date));
  const d = new Date(now);
  if (!days.has(todayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(todayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export interface ChatSession { date: string; start: string; end: string; subject: string; topic: string; }
export interface ChatMsg { id: string; role: "user" | "assistant"; text: string; sessions?: ChatSession[]; addedSessions?: number[]; done?: string[]; }
export interface ChatThread { id: string; title: string; updatedAt: number; messages: ChatMsg[]; }
export const EMPTY_CHATS: ChatThread[] = [];
export const useChats = () => usePersisted("chats", EMPTY_CHATS);

export type BlockKind = "study" | "break" | "lunch" | "other";
export interface RoutineBlock { id: string; start: string; end: string; title: string; kind: BlockKind; done: boolean; }
export const EMPTY_ROUTINE: RoutineBlock[] = [];
export const useRoutine = () => usePersisted("routine", EMPTY_ROUTINE);
/** Minutes between two "HH:MM" times (0 if end is not after start). */
export function blockMinutes(start: string, end: string): number {
  const m = (t: string) => { const [h, mm] = t.split(":").map(Number); return (h ?? 0) * 60 + (mm ?? 0); };
  return Math.max(0, m(end) - m(start));
}
/** Colour level for study hours vs goal: red below half, amber below goal, green at/over goal. */
export function hoursLevel(hours: number, goal: number): "low" | "mid" | "good" {
  if (hours >= goal) return "good";
  return hours >= goal / 2 ? "mid" : "low";
}
