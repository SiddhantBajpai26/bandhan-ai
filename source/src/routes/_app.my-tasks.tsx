import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/wedflow/status";
import { TaskRow } from "@/components/wedflow/TaskRow";
import { useDemo, usePlan, useSchedule } from "@/data/store";
import { appHead } from "@/lib/meta";

export const Route = createFileRoute("/_app/my-tasks")({
  head: appHead("My Tasks", "Only the tasks assigned to you, for family collaborators."),
  component: MyTasks,
});

function MyTasks() {
  const schedule = useSchedule();
  // personId comes from the signed-in member's record (synced by the _app layout), not a picker.
  const { personId, userName } = useDemo();
  const { people } = usePlan();
  const firstName = people.find((p) => p.id === personId)?.name.split(" ")[0] ?? userName;
  const mine = schedule.filter((t) => t.ownerId === personId).sort((a, b) => a.newDue.localeCompare(b.newDue));
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="My Tasks" subtitle="A simple view for family collaborators: only what's assigned to you." />
      <div className="mb-4 rounded-2xl bg-gradient-wine p-5 text-primary-foreground">
        <p className="text-sm text-primary-foreground/70">Namaste, {firstName}</p>
        <p className="font-serif text-2xl font-semibold">You have {mine.filter((t) => t.status !== "Done").length} tasks for the wedding</p>
      </div>
      <div className="space-y-2">{mine.map((t) => <TaskRow key={t.id} t={t} />)}</div>
    </div>
  );
}
