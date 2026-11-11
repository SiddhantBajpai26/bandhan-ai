// Who may open which signed-in screen. Pure, so the server gate, the sidebar and tests share one table.
export type WeddingRole = "Couple" | "Partner" | "Family" | "Planner";

export interface Membership {
  weddingId: string;
  role: WeddingRole;
  displayName: string;
  personKey: string | null;
}

export interface AuthContext {
  userId: string;
  email: string;
  fullName: string;
  membership: Membership | null;
}

export type AppPath = "/dashboard" | "/planner" | "/my-tasks";

export const homeFor = (role: WeddingRole): AppPath =>
  role === "Planner" ? "/planner" : role === "Family" ? "/my-tasks" : "/dashboard";

// Prefixes ending in "/" match sub-pages only (e.g. "/tasks/" allows /tasks/:id but not the /tasks list).
const allowed: Record<WeddingRole, string[] | "all-but-planner"> = {
  Couple: "all-but-planner",
  Partner: "all-but-planner",
  // replan + budget: view-only (approval and budget edits are refused server-side)
  Planner: ["/planner", "/graph", "/vendors", "/events", "/guests", "/budget", "/approvals", "/tasks/", "/replan/"],
  Family: ["/my-tasks", "/tasks/"],
};

export function canAccess(role: WeddingRole, pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "") || "/";
  const rule = allowed[role];
  if (rule === "all-but-planner") return path !== "/planner" && !path.startsWith("/planner/");
  return rule.some((p) => (p.endsWith("/") ? path.startsWith(p) && path.length > p.length : path === p || path.startsWith(`${p}/`)));
}

export type AccessDecision =
  | { status: "ok"; auth: AuthContext & { membership: Membership } }
  | { status: "signin" }
  | { status: "no-wedding" }
  | { status: "forbidden"; home: AppPath };

export function decideAccess(auth: AuthContext | null, pathname: string): AccessDecision {
  if (!auth) return { status: "signin" };
  const { membership } = auth;
  if (!membership) return { status: "no-wedding" };
  if (!canAccess(membership.role, pathname)) return { status: "forbidden", home: homeFor(membership.role) };
  return { status: "ok", auth: { ...auth, membership } };
}

/** The demo screens still speak the prototype's three roles; Partner (Rahul) has couple rights. */
export const demoRoleFor = (role: WeddingRole) => (role === "Partner" ? "Couple" : role);
