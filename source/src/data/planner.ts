import type { PlannerProposal, Task } from "./types";
import { people, tasks, wedding } from "./wedding";

export type DemoRole = "Couple" | "Family" | "Planner";
export interface DemoAccount {
  personId: string;
  userName: string;
  email: string;
  role: DemoRole;
  weddingId: string;
}
export const demoAccounts: DemoAccount[] = people.filter((p) => p.id === "priya" || p.id === "meera").map<DemoAccount>((p) => ({
  personId: p.id, userName: p.name.split(" ")[0] || p.name, email: p.email,
  role: p.role === "Planner" ? "Planner" : "Couple", weddingId: wedding.id,
}));
export const roleHome = (role: DemoRole) => role === "Planner" ? "/planner" as const : "/dashboard" as const;
export const canApprove = (role: DemoRole) => role === "Couple";
export const canUpdateTask = (role: DemoRole, personId: string, task: Pick<Task, "ownerId">) => role === "Couple" || task.ownerId === personId;
export const plannerTasks = <T extends Task>(list: T[], completed: string[] = []) => list.filter((t) => t.ownerId === "meera" && t.baseStatus !== "done" && !completed.includes(t.id));

export interface ProposalDraft { title: string; detail: string; affects: string[] }
export function validateProposal(draft: ProposalDraft) {
  if (!draft.title.trim()) return "Add a one-line description.";
  if (!draft.detail.trim()) return "Add a rationale for the couple.";
  if (!draft.affects.length || draft.affects.some((id) => !tasks.some((t) => t.id === id))) return "Choose at least one affected task.";
  return undefined;
}
export function createProposal(draft: ProposalDraft, id: string, submitted: string): PlannerProposal {
  return { ...draft, title: draft.title.trim(), detail: draft.detail.trim(), affects: [...new Set(draft.affects)], id, submitted, proposedBy: "meera" };
}