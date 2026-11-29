import type { Status } from "../data/mock";

const styles: Record<Status, string> = {
  Draft: "bg-line text-muted",
  "In Review": "bg-amber-100 text-amber-800",
  Approved: "bg-brand-soft text-brand",
  Scheduled: "bg-sky-100 text-sky-800",
  Completed: "bg-emerald-100 text-emerald-800",
  Failed: "bg-clay-soft text-clay",
};

export default function StatusBadge({ status }: { status: Status }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}>{status}</span>;
}
