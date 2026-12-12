import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import axios from "axios";
import { api } from "../api/client";

type Me = {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  organization: number | null;
};
type Org = { id: number; name: string; org_type: string };
type Member = Me & { is_active: boolean };

const ROLES = [
  { value: "administrator", label: "Administrator" },
  { value: "campaign_manager", label: "Campaign Manager" },
  { value: "communication_team", label: "Communication Team" },
];
const ORG_TYPES = [
  { value: "government", label: "Government" },
  { value: "education", label: "Education" },
  { value: "healthcare", label: "Healthcare" },
  { value: "ngo", label: "NGO" },
  { value: "other", label: "Other" },
];

const roleLabel = (v: string) => ROLES.find((r) => r.value === v)?.label ?? v;

function errorText(err: unknown, fallback: string) {
  if (axios.isAxiosError(err) && err.response?.data) {
    const d = err.response.data;
    if (typeof d === "object" && d !== null) {
      if (d.detail) return String(d.detail);
      const first = Object.values(d)[0];
      if (Array.isArray(first) && first.length > 0) return String(first[0]);
      if (typeof first === "string") return first;
    }
  }
  return fallback;
}

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 className="font-medium text-stone-900">{title}</h2>
      {subtitle && <p className="mb-4 mt-0.5 text-sm text-stone-500">{subtitle}</p>}
      {!subtitle && <div className="mb-4" />}
      {children}
    </section>
  );
}

const inputClass =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none focus:border-[#1f5c4a] focus:ring-2 focus:ring-[#1f5c4a]/20 disabled:bg-stone-100 disabled:text-stone-500";

export default function SettingsPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [org, setOrg] = useState<Org | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [orgType, setOrgType] = useState("other");
  const [saving, setSaving] = useState(false);
  const [orgMsg, setOrgMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [teamError, setTeamError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const meRes = await api.get("/auth/me/");
        setMe(meRes.data);
        try {
          const o = await api.get("/auth/organization/");
          setOrg(o.data);
          setName(o.data.name);
          setOrgType(o.data.org_type);
        } catch {
          setOrg(null);
        }
        if (meRes.data.role === "administrator") {
          try {
            const u = await api.get("/users/");
            setMembers(Array.isArray(u.data) ? u.data : u.data.results ?? []);
          } catch {
            setTeamError("Could not load team members.");
          }
        }
      } catch {
        setError("Could not load settings. Is the backend running?");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function saveOrg(e: FormEvent) {
    e.preventDefault();
    setOrgMsg(null);
    setSaving(true);
    try {
      const res = await api.patch("/auth/organization/", { name: name.trim(), org_type: orgType });
      setOrg(res.data);
      setOrgMsg({ ok: true, text: "Saved." });
    } catch (err) {
      setOrgMsg({ ok: false, text: errorText(err, "Could not save changes.") });
    } finally {
      setSaving(false);
    }
  }

  async function updateMember(member: Member, changes: Partial<Member>) {
    setTeamError("");
    try {
      const res = await api.patch(`/users/${member.id}/`, changes);
      setMembers((list) => list.map((m) => (m.id === member.id ? res.data : m)));
    } catch (err) {
      setTeamError(errorText(err, "Could not update this user."));
    }
  }

  if (loading) return <p className="p-6 text-stone-500">Loading settings...</p>;
  if (error) return <p className="p-6 text-orange-700">{error}</p>;
  if (!me) return null;

  const isAdmin = me.role === "administrator";
  const fullName = `${me.first_name} ${me.last_name}`.trim() || "-";

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold text-stone-900">Settings</h1>
        <p className="text-sm text-stone-500">Your organization, your team and your account.</p>
      </div>

      <Card
        title="Organization profile"
        subtitle={isAdmin ? "Administrators can edit these details." : "Only administrators can edit these details."}
      >
        {!org ? (
          <p className="text-sm text-stone-500">You are not part of an organization yet. Ask an administrator to add you.</p>
        ) : (
          <form onSubmit={saveOrg} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="org-name" className="mb-1.5 block text-sm font-medium text-stone-700">
                Organization name
              </label>
              <input id="org-name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} disabled={!isAdmin} required />
            </div>
            <div>
              <label htmlFor="org-type" className="mb-1.5 block text-sm font-medium text-stone-700">
                Type
              </label>
              <select id="org-type" className={inputClass} value={orgType} onChange={(e) => setOrgType(e.target.value)} disabled={!isAdmin}>
                {ORG_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            {isAdmin && (
              <div className="flex items-center gap-3 sm:col-span-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#1f5c4a] px-4 py-2 text-sm font-medium text-white hover:bg-[#194b3d] disabled:opacity-70"
                >
                  {saving ? "Saving..." : "Save changes"}
                </button>
                {orgMsg && (
                  <span role="status" className={`text-sm ${orgMsg.ok ? "text-[#1f5c4a]" : "text-orange-700"}`}>
                    {orgMsg.text}
                  </span>
                )}
              </div>
            )}
          </form>
        )}
      </Card>

      {isAdmin && (
        <Card title="Team members" subtitle="Change roles and add newly registered people to your organization.">
          {teamError && <p role="alert" className="mb-3 text-sm text-orange-700">{teamError}</p>}
          {members.length === 0 ? (
            <p className="text-sm text-stone-500">No team members found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-stone-500">
                  <tr>
                    <th className="py-2 pr-4">Email</th>
                    <th className="pr-4">Role</th>
                    <th>Organization</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => {
                    const isMe = m.id === me.id;
                    return (
                      <tr key={m.id} className="border-t border-stone-100">
                        <td className="py-2 pr-4 font-medium text-stone-900">
                          {m.email}
                          {isMe && <span className="ml-2 text-xs text-stone-400">(you)</span>}
                        </td>
                        <td className="pr-4">
                          <select
                            aria-label={`Role for ${m.email}`}
                            className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 disabled:bg-stone-100"
                            value={m.role}
                            disabled={isMe}
                            onChange={(e) => updateMember(m, { role: e.target.value })}
                          >
                            {ROLES.map((r) => (
                              <option key={r.value} value={r.value}>
                                {r.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          {m.organization ? (
                            <span className="text-stone-600">{org?.name ?? "Your organization"}</span>
                          ) : org ? (
                            <button
                              type="button"
                              onClick={() => updateMember(m, { organization: org.id })}
                              className="rounded-lg border border-[#1f5c4a] px-3 py-1 text-[#1f5c4a] hover:bg-[#1f5c4a]/10"
                            >
                              Add to team
                            </button>
                          ) : (
                            <span className="text-stone-400">None</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      <Card title="Your account">
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-stone-500">Name</dt>
            <dd className="mt-0.5 font-medium text-stone-900">{fullName}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Email</dt>
            <dd className="mt-0.5 font-medium text-stone-900">{me.email}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Role</dt>
            <dd className="mt-0.5 font-medium text-stone-900">{roleLabel(me.role)}</dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-stone-400">Use the sign-out button at the bottom of the sidebar to log out.</p>
      </Card>
    </div>
  );
}