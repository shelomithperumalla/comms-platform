import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Calendar, MapPin, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { api } from "../api/client";
import type { Campaign } from "../types";
import PageHeader from "../components/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "../components/StateViews";

type Segment = { id: number; name: string; member_count: number };

const STATUSES = [
  { value: "", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
];

const badge: Record<string, string> = {
  draft: "bg-line text-muted",
  active: "bg-brand-soft text-brand",
  completed: "bg-emerald-100 text-emerald-800",
};

function formatWhen(iso: string | null) {
  if (!iso) return "Not scheduled";
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function CampaignList() {
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    api
      .get<Segment[]>("/segments/")
      .then((res) => setSegments(res.data))
      .catch(() => setSegments([]));
  }, []);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      api
        .get<Campaign[]>("/campaigns/", {
          params: { search: search || undefined, status: statusFilter || undefined },
        })
        .then((res) => {
          setCampaigns(res.data);
          setError(null);
        })
        .catch(() => setError("Could not load campaigns. Is the backend running?"))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [search, statusFilter, reloadKey]);

  async function changeStatus(c: Campaign, status: string) {
    try {
      await api.patch(`/campaigns/${c.id}/`, { status });
      setReloadKey((k) => k + 1);
    } catch {
      setError("Could not change the status. Try again.");
    }
  }

  async function remove(c: Campaign) {
    if (!window.confirm(`Delete "${c.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/campaigns/${c.id}/`);
      setReloadKey((k) => k + 1);
    } catch {
      setError("Could not delete the campaign. Try again.");
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Campaigns"
        title="Every drive, in one place"
        subtitle="Search, filter and manage awareness campaigns from first draft to delivery."
        actions={
          <Link
            to="/campaigns/new"
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-dark"
          >
            <Plus size={16} /> New campaign
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-md">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            placeholder="Search by name, objective or location"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-full border border-line bg-card py-3 pl-11 pr-4 text-sm outline-none focus:border-brand"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <button
              key={s.label}
              onClick={() => setStatusFilter(s.value)}
              className={`rounded-full border px-4 py-2 text-sm font-medium ${
                statusFilter === s.value
                  ? "border-brand bg-brand text-white"
                  : "border-line bg-card text-ink hover:bg-paper"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mb-4 mt-5 text-sm text-muted">
        {campaigns.length} campaign{campaigns.length === 1 ? "" : "s"}
      </p>

      {error && <ErrorState message={error} />}
      {loading && !error && <LoadingState label="Loading campaigns..." />}
      {!loading && !error && campaigns.length === 0 && (
        <EmptyState
          title="No campaigns found"
          hint="Try a different search or filter, or create a new campaign."
        />
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {!loading &&
          campaigns.map((c) => {
            const seg = segments.find((s) => s.id === c.segment);
            return (
              <div key={c.id} className="flex flex-col rounded-card border border-line bg-card p-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${badge[c.status] ?? badge.draft}`}>
                    {c.status}
                  </span>
                  {c.status !== "draft" && (
                    <span className="text-[11px] font-medium uppercase tracking-[0.15em] text-muted">
                      Simulated delivery
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-2xl font-semibold">{c.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted">{c.objective}</p>

                <div className="mt-4 space-y-1.5 text-sm text-muted">
                  <p className="flex items-center gap-2"><Calendar size={15} /> {formatWhen(c.scheduled_at)}</p>
                  {c.location && <p className="flex items-center gap-2"><MapPin size={15} /> {c.location}</p>}
                  <p className="flex items-center gap-2">
                    <Users size={15} /> {seg ? `${seg.name} · ${seg.member_count} people` : "No audience chosen"}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {c.channels.length === 0 && <span className="text-xs text-muted">No channels</span>}
                  {c.channels.map((ch) => (
                    <span key={ch} className="rounded-full border border-line px-2.5 py-0.5 text-xs font-medium uppercase">
                      {ch}
                    </span>
                  ))}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <div className="flex gap-1.5">
                    {STATUSES.filter((s) => s.value).map((s) => (
                      <button
                        key={s.value}
                        disabled={c.status === s.value}
                        onClick={() => changeStatus(c, s.value)}
                        className="rounded-full border border-line px-3 py-1 text-xs font-medium text-muted hover:bg-paper disabled:border-brand disabled:text-brand"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-4 text-sm font-medium">
                    <button
                      onClick={() => navigate("/campaigns/new", { state: { campaign: c } })}
                      className="flex items-center gap-1.5 text-brand hover:underline"
                    >
                      <Pencil size={15} /> Edit
                    </button>
                    <button onClick={() => remove(c)} className="flex items-center gap-1.5 text-clay hover:underline">
                      <Trash2 size={15} /> Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}