import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeftRight, Check, Languages, Plus, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { api } from "../api/client";
import PageHeader from "../components/PageHeader";
import Modal from "../components/Modal";
import Field, { inputClass } from "../components/Field";
import { EmptyState, ErrorState, LoadingState } from "../components/StateViews";

type StudioCampaign = {
  id: number;
  title: string;
  objective: string;
  segment: number | null;
  channels: string[];
  languages: string[];
  status: string;
};
type Segment = { id: number; name: string };
type Version = {
  id: number;
  campaign: number;
  language: string;
  tone: string;
  body: string;
  status: string;
  source: string;
  reviewer_name: string | null;
  reviewer_note: string;
  review_score: number | null;
  review_passed: boolean | null;
  updated_at: string;
};
type Issue = { severity: string; source: string; text: string };

const LANGS: Record<string, string> = {
  en: "English", hi: "Hindi", ta: "Tamil", te: "Telugu", bn: "Bengali", mr: "Marathi",
};
const TONES = ["informative", "urgent", "reassuring", "friendly", "formal"];

const statusStyle: Record<string, string> = {
  draft: "bg-line text-muted",
  in_review: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  needs_edits: "bg-clay-soft text-clay",
};
const statusLabel: Record<string, string> = {
  draft: "Draft", in_review: "In review", approved: "Approved", needs_edits: "Needs edits",
};
const severityStyle: Record<string, string> = {
  high: "text-clay", medium: "text-amber-700", low: "text-muted",
};

const pill =
  "inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-xs font-medium hover:bg-paper disabled:cursor-not-allowed disabled:opacity-50";
const pillPrimary =
  "inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50";

function errorText(err: unknown): string {
  const e = err as {
    code?: string;
    response?: { status?: number; data?: unknown };
  };
  if (!e.response) {
    if (e.code === "ECONNABORTED") {
      return "The request timed out. The AI can be slow, so try again.";
    }
    return "Could not reach the server. Check that the backend is running.";
  }
  const data = e.response.data;
  if (typeof data === "string" && data.length < 200) return data;
  if (Array.isArray(data)) return String(data[0]);
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (typeof d.detail === "string") {
      if (/UNAVAILABLE|high demand|busy/i.test(d.detail)) {
        return "The AI is very busy right now. Wait a minute and try again, or create a blank version and translate instead.";
      }
      return d.detail;
    }
    const first = Object.values(d)[0];
    if (Array.isArray(first)) return String(first[0]);
    if (typeof first === "string") return first;
  }
  return `The server returned an error (${e.response.status}). Check the backend window for details.`;
}

/* ---------- one language version ---------- */

function VersionCard({
  v, campaign, audience, issues, setIssues, onChanged,
}: {
  v: Version;
  campaign: StudioCampaign;
  audience: string;
  issues: Issue[] | undefined;
  setIssues: (id: number, issues: Issue[]) => void;
  onChanged: () => Promise<void>;
}) {
  const [body, setBody] = useState(v.body);
  const [tone, setTone] = useState(v.tone);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState<string | null>(null);
  const dirty = body !== v.body || tone !== v.tone;

  async function run(name: string, fn: () => Promise<void>) {
    setBusy(name);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy("");
    }
  }

  const save = () =>
    run("save", async () => {
      await api.patch(`/message-versions/${v.id}/`, { body, tone });
      await onChanged();
    });

  const draft = () =>
    run("draft", async () => {
      if (body.trim() && !window.confirm("Replace the current text with an AI draft?")) return;
      const res = await api.post("/ai/generate/", {
        objective: campaign.objective,
        audience,
        tone,
        language: v.language,
        channel: campaign.channels[0] ?? "sms",
      });
      await api.patch(`/message-versions/${v.id}/`, { body: res.data.message, tone });
      await onChanged();
    });

  const review = () =>
    run("review", async () => {
      const res = await api.post(`/message-versions/${v.id}/review/`);
      setIssues(v.id, res.data.issues ?? []);
      await onChanged();
    });

  const approve = () =>
    run("approve", async () => {
      await api.post(`/message-versions/${v.id}/approve/`);
      await onChanged();
    });

  const requestEdits = () =>
    run("edits", async () => {
      const note = window.prompt("What should the writer change?");
      if (!note) return;
      await api.post(`/message-versions/${v.id}/request-edits/`, { note });
      await onChanged();
    });

  const remove = () =>
    run("delete", async () => {
      if (!window.confirm(`Delete the ${LANGS[v.language]} version?`)) return;
      await api.delete(`/message-versions/${v.id}/`);
      await onChanged();
    });

  return (
    <div className="rounded-card border border-line bg-card p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-2xl font-semibold">{LANGS[v.language] ?? v.language}</h3>
          <p className="text-sm text-muted">
            {v.source === "ai_translation" ? "AI translation" : v.source === "ai_draft" ? "AI draft" : "Written by team"}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle[v.status] ?? statusStyle.draft}`}>
          {statusLabel[v.status] ?? v.status}
        </span>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <label className="text-sm text-muted">Tone</label>
        <select
          value={tone}
          onChange={(e) => setTone(e.target.value)}
          className="rounded-full border border-line bg-card px-4 py-2 text-sm capitalize outline-none focus:border-brand"
        >
          {TONES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={1500}
        rows={5}
        placeholder="Write the message, or use AI draft."
        className="mt-3 w-full rounded-2xl border border-line bg-card px-4 py-3 text-sm outline-none focus:border-brand"
      />
      <div className="mt-1 flex justify-between text-xs text-muted">
        <span>{body.length} characters</span>
        <span>
          {v.status === "approved" && v.reviewer_name && `Approved by ${v.reviewer_name}`}
          {v.status === "needs_edits" && v.reviewer_note && `Edits requested: ${v.reviewer_note}`}
        </span>
      </div>

      <p className="mt-3 text-sm">
        {v.review_passed === null ? (
          <span className="text-muted">Not reviewed yet</span>
        ) : v.review_passed ? (
          <span className="font-medium text-brand">Quality review passed (score {v.review_score})</span>
        ) : (
          <span className="font-medium text-clay">Quality review not passed (score {v.review_score})</span>
        )}
      </p>

      {issues && issues.length > 0 && (
        <ul className="mt-2 space-y-1 rounded-2xl bg-paper p-3 text-sm">
          {issues.map((i, n) => (
            <li key={n} className={severityStyle[i.severity] ?? "text-muted"}>
              <span className="font-medium capitalize">{i.severity}</span>: {i.text}
            </li>
          ))}
        </ul>
      )}
      {issues && issues.length === 0 && (
        <p className="mt-2 rounded-2xl bg-brand-soft p-3 text-sm text-brand">The reviewer found nothing to flag.</p>
      )}

      {error && <p className="mt-3 rounded-2xl bg-clay-soft p-3 text-sm text-clay">{error}</p>}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
        <button className={pillPrimary} disabled={!dirty || !!busy} onClick={save}>
          {busy === "save" ? "Saving..." : "Save"}
        </button>
        <button className={pill} disabled={!!busy} onClick={draft}>
          <Sparkles size={14} /> {busy === "draft" ? "Drafting..." : "AI draft"}
        </button>
        <button className={pill} disabled={!!busy || dirty || !v.body.trim()} onClick={review}>
          <ShieldCheck size={14} /> {busy === "review" ? "Reviewing..." : "Run review"}
        </button>
        <button className={pill} disabled={!!busy || dirty || v.review_passed !== true || v.status === "approved"} onClick={approve}>
          <Check size={14} /> Approve
        </button>
        <button className={pill} disabled={!!busy || dirty || !v.body.trim()} onClick={requestEdits}>
          Request edits
        </button>
        <button className={`${pill} ml-auto text-clay`} disabled={!!busy} onClick={remove}>
          <Trash2 size={14} /> Delete
        </button>
      </div>
      {dirty && <p className="mt-2 text-xs text-muted">Save your changes before reviewing or approving.</p>}
    </div>
  );
}

/* ---------- dialogs ---------- */

function NewVersionDialog({
  campaign, taken, audience, onClose, onDone,
}: {
  campaign: StudioCampaign;
  taken: string[];
  audience: string;
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const available = Object.keys(LANGS).filter((l) => !taken.includes(l));
  const [language, setLanguage] = useState(available[0] ?? "");
  const [tone, setTone] = useState("informative");
  const [useAI, setUseAI] = useState(true);
  const [direction, setDirection] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      let body = "";
      let source = "manual";
      if (useAI) {
        const res = await api.post("/ai/generate/", {
          objective: campaign.objective,
          audience,
          tone,
          language,
          channel: campaign.channels[0] ?? "sms",
          direction,
        });
        body = res.data.message;
        source = "ai_draft";
      }
      await api.post("/message-versions/", { campaign: campaign.id, language, tone, body, source });
      await onDone();
      onClose();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="New language version" subtitle="Start blank, or let AI write a first draft from the campaign objective." onClose={onClose}>
      {available.length === 0 ? (
        <p className="text-sm text-muted">Every supported language already has a version.</p>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Language">
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className={inputClass}>
                {available.map((l) => (
                  <option key={l} value={l}>{LANGS[l]}</option>
                ))}
              </select>
            </Field>
            <Field label="Tone">
              <select value={tone} onChange={(e) => setTone(e.target.value)} className={`${inputClass} capitalize`}>
                {TONES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={useAI} onChange={(e) => setUseAI(e.target.checked)} />
            Generate a first draft with AI
          </label>
          {useAI && (
            <Field label="Extra direction (optional)">
              <input value={direction} onChange={(e) => setDirection(e.target.value)} maxLength={200} className={inputClass} />
            </Field>
          )}
          {error && <p className="rounded-2xl bg-clay-soft p-3 text-sm text-clay">{error}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={onClose} className="rounded-full px-5 py-2.5 text-sm font-medium hover:bg-card">Cancel</button>
            <button onClick={submit} disabled={busy} className="rounded-full bg-brand px-6 py-2.5 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-60">
              {busy ? "Working..." : "Create version"}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function TranslateDialog({
  campaign, versions, onClose, onDone,
}: {
  campaign: StudioCampaign;
  versions: Version[];
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const sources = versions.filter((v) => v.body.trim());
  const [sourceId, setSourceId] = useState(sources[0]?.id ?? 0);
  const source = sources.find((v) => v.id === sourceId);
  const targets = Object.keys(LANGS).filter((l) => l !== source?.language);
  const [target, setTarget] = useState(targets[0] ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const existing = versions.find((v) => v.language === target);

  async function submit() {
    if (!source) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.post("/ai/translate/", { text: source.body, source: source.language, target });
      if (existing) {
        await api.patch(`/message-versions/${existing.id}/`, { body: res.data.translation });
      } else {
        await api.post("/message-versions/", {
          campaign: campaign.id, language: target, tone: source.tone,
          body: res.data.translation, source: "ai_translation",
        });
      }
      await onDone();
      onClose();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Translate a message" subtitle="AI translations arrive as In review. A person must approve every language." onClose={onClose}>
      {sources.length === 0 ? (
        <p className="text-sm text-muted">Write a message in one language first, then translate it.</p>
      ) : (
        <div className="space-y-4">
          <Field label="Translate from">
            <select
              value={sourceId}
              onChange={(e) => {
                const id = Number(e.target.value);
                setSourceId(id);
                const src = sources.find((v) => v.id === id);
                setTarget(Object.keys(LANGS).find((l) => l !== src?.language) ?? "");
              }}
              className={inputClass}
            >
              {sources.map((v) => (
                <option key={v.id} value={v.id}>{LANGS[v.language]}</option>
              ))}
            </select>
          </Field>
          <Field label="Into">
            <div className="flex flex-wrap gap-2">
              {targets.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setTarget(l)}
                  className={`rounded-full border px-4 py-2 text-sm font-medium ${
                    target === l ? "border-brand bg-brand text-white" : "border-line bg-card hover:bg-paper"
                  }`}
                >
                  {LANGS[l]}
                </button>
              ))}
            </div>
          </Field>
          {existing && (
            <p className="rounded-2xl bg-paper p-3 text-sm text-muted">
              A {LANGS[target]} version exists. Translating will replace its text and send it back to review.
            </p>
          )}
          {error && <p className="rounded-2xl bg-clay-soft p-3 text-sm text-clay">{error}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={onClose} className="rounded-full px-5 py-2.5 text-sm font-medium hover:bg-card">Cancel</button>
            <button onClick={submit} disabled={busy || !target} className="rounded-full bg-brand px-6 py-2.5 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-60">
              {busy ? "Translating..." : "Translate"}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function CompareDialog({ versions, onClose }: { versions: Version[]; onClose: () => void }) {
  const [leftId, setLeftId] = useState(versions[0]?.id ?? 0);
  const [rightId, setRightId] = useState(versions[1]?.id ?? 0);
  const side = (id: number, set: (n: number) => void) => {
    const v = versions.find((x) => x.id === id);
    return (
      <div className="rounded-2xl border border-line bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <select value={id} onChange={(e) => set(Number(e.target.value))} className="rounded-full border border-line bg-card px-3 py-1.5 text-sm font-medium">
            {versions.map((x) => (
              <option key={x.id} value={x.id}>{LANGS[x.language]}</option>
            ))}
          </select>
          {v && <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyle[v.status]}`}>{statusLabel[v.status]}</span>}
        </div>
        <p className="mt-3 min-h-[8rem] whitespace-pre-wrap text-sm leading-relaxed">{v?.body || "No text yet."}</p>
        {v && <p className="mt-3 text-xs capitalize text-muted">Tone: {v.tone}</p>}
      </div>
    );
  };
  return (
    <Modal wide title="Compare language versions" subtitle="Read every version side by side before approving and scheduling." onClose={onClose}>
      <div className="grid gap-4 md:grid-cols-2">
        {side(leftId, setLeftId)}
        {side(rightId, setRightId)}
      </div>
    </Modal>
  );
}

/* ---------- the page ---------- */

export default function ContentStudio() {
  const [campaigns, setCampaigns] = useState<StudioCampaign[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [campaignId, setCampaignId] = useState<number | null>(null);
  const [versions, setVersions] = useState<Version[]>([]);
  const [issues, setIssues] = useState<Record<number, Issue[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const [dialog, setDialog] = useState<"new" | "translate" | "compare" | null>(null);

  const loadCampaigns = useCallback(async () => {
    try {
      const res = await api.get<StudioCampaign[]>("/campaigns/");
      setCampaigns(res.data);
      setCampaignId((id) => id ?? res.data[0]?.id ?? null);
      setError(null);
    } catch {
      setError("Could not load campaigns. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadVersions = useCallback(async (id: number | null) => {
    if (id === null) {
      setVersions([]);
      return;
    }
    try {
      const res = await api.get<Version[]>("/message-versions/", { params: { campaign: id } });
      setVersions(res.data);
    } catch {
      setError("Could not load language versions.");
    }
  }, []);

  useEffect(() => {
    loadCampaigns();
    api.get<Segment[]>("/segments/").then((r) => setSegments(r.data)).catch(() => setSegments([]));
  }, [loadCampaigns]);

  useEffect(() => {
    loadVersions(campaignId);
    setScheduleError(null);
  }, [campaignId, loadVersions]);

  const refresh = useCallback(async () => {
    await Promise.all([loadCampaigns(), loadVersions(campaignId)]);
  }, [loadCampaigns, loadVersions, campaignId]);

  const campaign = campaigns.find((c) => c.id === campaignId);
  const audience = segments.find((s) => s.id === campaign?.segment)?.name ?? "General public";
  const total = versions.length;
  const approved = versions.filter((v) => v.status === "approved").length;
  const allApproved = total > 0 && approved === total;
  const canSchedule = allApproved && campaign?.status === "draft";

  async function schedule() {
    if (!campaign) return;
    setScheduling(true);
    setScheduleError(null);
    try {
      await api.patch(`/campaigns/${campaign.id}/`, { status: "active" });
      await refresh();
    } catch (err) {
      setScheduleError(errorText(err));
    } finally {
      setScheduling(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Content studio"
        title="Draft, translate, review"
        subtitle="Write in one language, translate into the rest, then approve every version before scheduling."
      />

      <div className="mb-6 flex flex-wrap gap-3">
        <button className={pill} disabled={!campaign || versions.length < 2} onClick={() => setDialog("compare")}>
          <ArrowLeftRight size={15} /> Compare versions
        </button>
        <button className={pillPrimary} disabled={!campaign} onClick={() => setDialog("new")}>
          <Plus size={15} /> New language version
        </button>
        <button className={pill} disabled={!campaign || versions.length === 0} onClick={() => setDialog("translate")}>
          <Languages size={15} /> Translate with AI
        </button>
      </div>

      {error && <ErrorState message={error} />}
      {loading && !error && <LoadingState label="Loading studio..." />}

      {!loading && !error && campaigns.length === 0 && (
        <EmptyState title="No campaigns yet" hint="Create a campaign first, then come back to write its messages." />
      )}

      {!loading && campaign && (
        <>
          <div className="rounded-card border border-line bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={campaignId ?? ""}
                  onChange={(e) => setCampaignId(Number(e.target.value))}
                  className="rounded-full border border-line bg-card px-5 py-3 text-sm font-medium outline-none focus:border-brand"
                >
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
                <span className="rounded-full bg-line px-3 py-1 text-xs font-medium capitalize text-muted">{campaign.status}</span>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-sm text-muted">
                  <span className="font-medium text-ink">{approved}</span> of {total} languages approved
                </span>
                <button className={pillPrimary} disabled={!canSchedule || scheduling} onClick={schedule}>
                  {scheduling ? "Scheduling..." : campaign.status === "draft" ? "Schedule campaign" : "Already scheduled"}
                </button>
                <Link to="/campaigns" className="text-sm font-medium text-brand hover:underline">Campaign overview</Link>
              </div>
            </div>
            {campaign.status === "draft" && !allApproved && (
              <p className="mt-3 text-sm text-muted">
                {total === 0
                  ? "Add a language version to begin."
                  : `Scheduling is blocked until every language is approved (${approved} of ${total}).`}
              </p>
            )}
            {scheduleError && <p className="mt-3 rounded-2xl bg-clay-soft p-3 text-sm text-clay">{scheduleError}</p>}
          </div>

          <div className="my-4 flex gap-3 rounded-card border border-line bg-paper p-5">
            <ShieldCheck size={20} className="mt-0.5 shrink-0 text-muted" />
            <div>
              <p className="font-medium">Human review is required</p>
              <p className="text-sm text-muted">
                AI drafts and translations are starting points. A manager or admin approves each language, and only
                approved versions can be scheduled.
              </p>
            </div>
          </div>

          {versions.length === 0 ? (
            <EmptyState title="No language versions yet" hint="Use New language version to write or generate the first message." />
          ) : (
            <div className="space-y-4">
              {versions.map((v) => (
                <VersionCard
                  key={`${v.id}-${v.updated_at}`}
                  v={v}
                  campaign={campaign}
                  audience={audience}
                  issues={issues[v.id]}
                  setIssues={(id, list) => setIssues((prev) => ({ ...prev, [id]: list }))}
                  onChanged={refresh}
                />
              ))}
            </div>
          )}
        </>
      )}

      {dialog === "new" && campaign && (
        <NewVersionDialog
          campaign={campaign}
          taken={versions.map((v) => v.language)}
          audience={audience}
          onClose={() => setDialog(null)}
          onDone={refresh}
        />
      )}
      {dialog === "translate" && campaign && (
        <TranslateDialog campaign={campaign} versions={versions} onClose={() => setDialog(null)} onDone={refresh} />
      )}
      {dialog === "compare" && <CompareDialog versions={versions} onClose={() => setDialog(null)} />}
    </div>
  );
}