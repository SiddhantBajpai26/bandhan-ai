// Client-side demo state (stands in for a backend). Persisted to localStorage.
import { useMemo, useSyncExternalStore } from "react";
import { useRouteContext } from "@tanstack/react-router";
import { computeSchedule } from "./engine";
import { dependencies, printingDelay, tasks } from "./wedding";
import { resolveEvents, validateEventDetails, type EventDetails } from "./events";
import { canUpdateTask, demoAccounts, type DemoAccount } from "./planner";

export interface DemoState {
  userName: string;
  personId: string;
  email: string;
  accounts: DemoAccount[];
  role: "Couple" | "Family" | "Planner";
  planDecisions: Record<string, "accepted" | "rejected">;
  completed: string[];
  eventEdits: Record<string, EventDetails>;
}

const KEY = "wedflow-demo-v1";
const initial: DemoState = {
  userName: "Priya",
  personId: "priya",
  email: "priya@example.com",
  accounts: demoAccounts,
  role: "Couple",
  planDecisions: {},
  completed: [],
  eventEdits: {},
};

let state: DemoState = initial;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) state = { ...initial, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
}

export function setDemo(patch: Partial<DemoState> | ((s: DemoState) => Partial<DemoState>)) {
  load();
  const p = typeof patch === "function" ? patch(state) : patch;
  state = { ...state, ...p };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function resetDemo() {
  setDemo({ ...initial });
}

/** Prototype identity only; production authorization belongs on the server. */
export function getDemo() { load(); return state; }
export function loginDemo(account: DemoAccount) {
  setDemo({ userName: account.userName, role: account.role, personId: account.personId, email: account.email });
}
export function registerDemo(account: DemoAccount) {
  setDemo((s) => ({ accounts: [...s.accounts.filter((a) => a.email !== account.email), account] }));
  loginDemo(account);
}
export function toggleTaskDone(id: string) {
  const s = getDemo();
  const task = tasks.find((t) => t.id === id);
  if (!task || !canUpdateTask(s.role, s.personId, task) || task.baseStatus === "done") return;
  setDemo({ completed: s.completed.includes(id) ? s.completed.filter((x) => x !== id) : [...s.completed, id] });
}

function subscribe(l: () => void) {
  listeners.add(l);
  // Hydrate from storage after mount, then notify.
  if (!loaded) {
    load();
    queueMicrotask(() => listeners.forEach((x) => x()));
  }
  return () => listeners.delete(l);
}

export function useDemo(): DemoState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => initial,
  );
}

/** The signed-in wedding's real data, loaded (and RLS-filtered) on the server by the _app layout. */
export const usePlan = () => useRouteContext({ from: "/_app" }).plan;

/** A task owner from the wedding's real people, falling back to the name stored on the task. */
export function useOwner(ownerId: string, ownerName?: string) {
  const person = usePlan().people.find((p) => p.id === ownerId);
  if (person) return person;
  if (!ownerName) return undefined;
  const initials = ownerName.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return { id: ownerId, name: ownerName, relation: "", role: "Family" as const, email: "", phone: "", initials };
}

export function useEvents() {
  const { eventEdits } = useDemo();
  const { events } = usePlan();
  // ponytail: event edits still live in the demo store; persisting them is a later phase.
  return useMemo(() => resolveEvents(events, eventEdits), [events, eventEdits]);
}

export function saveEventDetails(id: string, details: EventDetails) {
  const error = validateEventDetails(details);
  if (error) return error;
  setDemo((s) => ({ eventEdits: { ...s.eventEdits, [id]: details } }));
  return undefined;
}

/** The wedding's current schedule, computed by the engine on the server with the page data. */
export function useSchedule() {
  const { completed } = useDemo();
  const plan = usePlan();
  // ponytail: task completion still lives in the demo store until collaboration (Phase 4) persists it.
  return useMemo(
    () => plan.schedule.map((t) => (completed.includes(t.id) ? { ...t, status: "Done" as const } : t)),
    [plan.schedule, completed],
  );
}

export function useImpactPreview() {
  return useMemo(
    () => computeSchedule(tasks, dependencies, { taskId: printingDelay.taskId, delayDays: printingDelay.delayDays }),
    [],
  );
}
