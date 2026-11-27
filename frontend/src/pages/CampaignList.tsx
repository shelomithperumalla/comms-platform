import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { Campaign } from "../types";

const STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
];

type Props = {
  refreshKey: number;
  onEdit: (campaign: Campaign) => void;
  onChanged: (deletedId?: number) => void;
};

function CampaignList({ refreshKey, onEdit, onChanged }: Props) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Reload when the search, filter or refreshKey changes (waits 300 ms while typing)
  useEffect(() => {
    const timer = setTimeout(() => {
      api
        .get<Campaign[]>("/campaigns/", {
          params: {
            search: search || undefined,
            status: statusFilter || undefined,
          },
        })
        .then((res) => setCampaigns(res.data))
        .catch(() => setCampaigns([]));
    }, 300);
    return () => clearTimeout(timer);
  }, [search, statusFilter, refreshKey]);

  async function changeStatus(c: Campaign, status: string) {
    await api.patch(`/campaigns/${c.id}/`, { status });
    onChanged();
  }

  async function remove(c: Campaign) {
    if (!window.confirm(`Delete "${c.title}"? This cannot be undone.`)) return;
    await api.delete(`/campaigns/${c.id}/`);
    onChanged(c.id);
  }

  return (
    <section style={{ maxWidth: 720, margin: "24px auto", textAlign: "left" }}>
      <h2>Campaigns</h2>

      <div className="toolbar">
        <input
          placeholder="Search by title, objective or location"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {campaigns.length === 0 && <p>No campaigns found.</p>}

      {campaigns.map((c) => (
        <div key={c.id} className="campaign-item">
          <div className="campaign-head">
            <span className="campaign-title">{c.title}</span>
            <span className={`badge ${c.status}`}>{c.status}</span>
          </div>

          <div className="campaign-meta">
            {c.location && <>{c.location} · </>}
            {c.scheduled_at
              ? `Scheduled ${new Date(c.scheduled_at).toLocaleString()}`
              : "Not scheduled"}
            {" · "}
            {c.channels.length ? c.channels.join(", ").toUpperCase() : "No channels"}
          </div>

          <div className="actions">
            {STATUSES.map((s) => (
              <button
                key={s.value}
                className="small ghost"
                disabled={c.status === s.value}
                onClick={() => changeStatus(c, s.value)}
              >
                {s.label}
              </button>
            ))}
            <button className="small" onClick={() => onEdit(c)}>
              Edit
            </button>
            <button className="small danger" onClick={() => remove(c)}>
              Delete
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}

export default CampaignList;