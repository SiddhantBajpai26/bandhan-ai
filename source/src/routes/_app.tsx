import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import {
  Bell, CalendarRange, CheckSquare, ChevronDown, Globe, Image, LayoutDashboard, ListTodo, Menu, MessageCircle,
  Network, ShieldCheck, Store, Users, UserCheck, Wallet, UsersRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Avatar, Logo } from "@/components/wedflow/status";
import { resetDemo, setDemo, usePlan } from "@/data/store";
import { supabase } from "@/integrations/supabase/client";
import { canAccess, demoRoleFor, type WeddingRole } from "@/lib/access";
import { guardAppRoute } from "@/lib/auth.functions";
import { daysFromToday, fmtDate } from "@/lib/format";

export const Route = createFileRoute("/_app")({
  // Runs on the server for direct loads (SSR) and as a server call on client navigation.
  beforeLoad: async ({ location }) => {
    const access = await guardAppRoute({ data: { pathname: location.pathname } });
    if (access.status === "signin") throw redirect({ to: "/login", search: { mode: "signin" } });
    if (access.status === "no-wedding") throw redirect({ to: "/welcome" });
    if (access.status === "forbidden") throw redirect({ to: access.home });
    if (access.status === "review") throw redirect({ to: "/plan/review" });
    return { auth: access.auth, plan: access.plan };
  },
  component: AppLayout,
});

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/timeline", label: "Timeline", icon: CalendarRange },
  { to: "/events", label: "Events", icon: CalendarRange },
  { to: "/tasks", label: "Tasks", icon: ListTodo },
  { to: "/graph", label: "Graph", icon: Network },
  { to: "/team", label: "Team", icon: UsersRound },
  { to: "/my-tasks", label: "My Tasks", icon: CheckSquare },
  { to: "/approvals", label: "Approvals", icon: ShieldCheck },
  { to: "/vendors", label: "Vendors", icon: Store },
  { to: "/guests", label: "Guests", icon: Users },
  { to: "/budget", label: "Budget", icon: Wallet },
] as const;

const later = [
  { label: "Guest website", icon: Globe },
  { label: "WhatsApp reminders", icon: MessageCircle },
  { label: "Gallery", icon: Image },
];
const plannerNav = [
  { to: "/planner", label: "My Tasks", icon: CheckSquare },
  { to: "/graph", label: "Wedding Graph", icon: Network },
  { to: "/vendors", label: "Vendors", icon: Store },
  { to: "/events", label: "Events", icon: CalendarRange },
  { to: "/guests", label: "Guests", icon: Users },
  { to: "/budget", label: "Budget (view only)", icon: Wallet },
  { to: "/approvals", label: "Approvals (sent)", icon: ShieldCheck },
] as const;

function SidebarContent({ onNavigate, role }: { onNavigate?: () => void; role: WeddingRole }) {
  const pending = usePlan().proposals.filter((p) => p.status === "pending").length;
  const visibleNav = role === "Planner" ? plannerNav : nav.filter((n) => canAccess(role, n.to));
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5"><Link to="/" onClick={onNavigate}><Logo /></Link></div>
      <nav className="flex-1 space-y-0.5 px-3">
        {visibleNav.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            onClick={onNavigate}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            activeProps={{ className: "!bg-sidebar-primary !text-sidebar-primary-foreground shadow-soft" }}
          >
            <n.icon className="h-4 w-4" />
            <span className="flex-1">{n.label}</span>
            {n.to === "/approvals" && pending > 0 && <span className="rounded-full bg-gold px-1.5 text-[10px] font-bold text-gold-foreground">{pending}</span>}
          </Link>
        ))}
        {role !== "Planner" && <p className="px-3 pb-1 pt-6 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Coming later</p>}
        {(role === "Planner" ? [] : later).map((l) => (
          <span key={l.label} className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground/60">
            <l.icon className="h-4 w-4" />{l.label}
          </span>
        ))}
      </nav>
    </div>
  );
}

function AppLayout() {
  const [open, setOpen] = useState(false);
  const { auth, plan } = Route.useRouteContext();
  const { wedding } = plan;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const role = auth.membership.role;
  const userName = auth.fullName.split(" ")[0] || auth.fullName;

  // Bridge: demo-store screens still read identity from the store; feed it the real session (client only).
  useEffect(() => {
    setDemo({ userName, role: demoRoleFor(role), personId: auth.membership.personKey ?? "", email: auth.email });
  }, [userName, role, auth.membership.personKey, auth.email]);

  const logOut = async () => {
    await supabase.auth.signOut();
    queryClient.clear();
    resetDemo();
    navigate({ to: "/" });
  };
  const days = daysFromToday(wedding.weddingDate);
  const alerts = plan.schedule.filter((t) => t.status === "Conflict").length;

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r bg-sidebar lg:block">
        <SidebarContent role={role} />
      </aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent role={role} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur md:px-8">
          <button className="rounded-lg p-2 hover:bg-muted lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-left hover:bg-muted">
              <div>
                <p className="font-serif text-lg font-semibold leading-none">{wedding.coupleNames}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{wedding.city} · {days} days to go</p>
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Your weddings</DropdownMenuLabel>
              <DropdownMenuItem>{wedding.coupleNames} · {fmtDate(wedding.weddingDate)} ✓</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate({ to: "/onboarding" })}>+ New wedding</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <div className="ml-auto flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger className="relative rounded-full p-2 hover:bg-muted" aria-label="Notifications">
                <Bell className="h-5 w-5" />
                {alerts + 1 > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-conflict" />}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>Notifications</DropdownMenuLabel>
                {alerts > 0 && <DropdownMenuItem onClick={() => navigate({ to: "/timeline" })}><span className="text-conflict">●</span> {alerts} task{alerts === 1 ? " is" : "s are"} in conflict</DropdownMenuItem>}
                {plan.proposals.some((p) => p.status === "pending") && <DropdownMenuItem onClick={() => navigate({ to: "/approvals" })}>{plan.proposals.filter((p) => p.status === "pending").length} planner request{plan.proposals.filter((p) => p.status === "pending").length === 1 ? "" : "s"} waiting for a decision</DropdownMenuItem>}
                <DropdownMenuItem onClick={() => navigate({ to: "/tasks/$id", params: { id: "decor-contract" } })}>Décor contract is awaiting signature</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2 rounded-full p-1 pr-2 hover:bg-muted">
                <Avatar initials={userName.slice(0, 2).toUpperCase()} />
                <span className="hidden text-sm font-medium sm:inline">{userName}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{userName} · {role}</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => navigate({ to: role === "Planner" ? "/planner" : "/my-tasks" })}><UserCheck className="mr-2 h-4 w-4" />My tasks</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logOut}>Log out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-8 md:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
