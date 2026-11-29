import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Search, UserPlus, Users } from "lucide-react";
import { api } from "../api/client";
import PageHeader from "../components/PageHeader";
import Modal from "../components/Modal";
import Field, { inputClass } from "../components/Field";
import { EmptyState, ErrorState, LoadingState } from "../components/StateViews";

const schema = z.object({
  full_name: z.string().min(2, "Name is required"),
  email: z.string().email("Enter a valid email").or(z.literal("")),
  phone: z.string().optional(),
  preferred_language: z.string().min(2, "Choose a language"),
  location: z.string().optional(),
  consent_email: z.boolean(),
  consent_sms: z.boolean(),
  consent_whatsapp: z.boolean(),
  consent_push: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

type Member = {
  id: number;
  full_name: string;
  preferred_language: string;
  location: string;
  consent_email: boolean;
  consent_sms: boolean;
  consent_whatsapp: boolean;
  consent_push: boolean;
};

type Segment = { id: number; name: string; member_count: number };

const LANGS: Record<string, string> = { en: "English", te: "Telugu", hi: "Hindi", ta: "Tamil" };

const CONSENTS = [
  { key: "consent_email", label: "Email" },
  { key: "consent_sms", label: "SMS" },
  { key: "consent_whatsapp", label: "WhatsApp" },
  { key: "consent_push", label: "Push" },
] as const;

function AddRecipientDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      preferred_language: "en",
      consent_email: false,
      consent_sms: false,
      consent_whatsapp: false,
      consent_push: false,
    },
  });

  async function onSubmit(values: FormValues) {
    setError(null);
    try {
      await api.post("/audiences/", {
        ...values,
        phone: values.phone ?? "",
        location: values.location ?? "",
      });
      onSaved();
      onClose();
    } catch {
      setError("Could not save. Check the fields and try again.");
    }
  }

  return (
    <Modal title="Add a recipient" subtitle="Only contact people on channels they have agreed to." onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field label="Full name" error={errors.full_name?.message}>
          <input {...register("full_name")} className={inputClass} />
        </Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Email" error={errors.email?.message}>
            <input {...register("email")} className={inputClass} />
          </Field>
          <Field label="Phone">
            <input {...register("phone")} className={inputClass} />
          </Field>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Preferred language" error={errors.preferred_language?.message}>
            <select {...register("preferred_language")} className={inputClass}>
              {Object.entries(LANGS).map(([code, name]) => (
                <option key={code} value={code}>{name}</option>
              ))}
            </select>
          </Field>
          <Field label="Location">
            <input {...register("location")} className={inputClass} />
          </Field>
        </div>

        <Field label="Consent to be contacted by">
          <div className="flex flex-wrap gap-2">
            {CONSENTS.map((c) => (
              <label key={c.key}>
                <input type="checkbox" {...register(c.key)} className="peer sr-only" />
                <span className="inline-block cursor-pointer rounded-full border border-line px-4 py-2 text-sm font-medium text-muted peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white">
                  {c.label}
                </span>
              </label>
            ))}
          </div>
        </Field>

        {error && <p className="rounded-2xl bg-clay-soft p-3 text-sm text-clay">{error}</p>}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 text-sm font-medium hover:bg-card">
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-full bg-brand px-6 py-2.5 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {isSubmitting ? "Saving..." : "Save recipient"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function AudiencePage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [langFilter, setLangFilter] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  const loadMembers = useCallback(() => {
    setLoading(true);
    api
      .get<Member[]>("/audiences/")
      .then((res) => {
        setMembers(res.data);
        setError(null);
      })
      .catch(() => setError("Could not load recipients. Is the backend running?"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadMembers();
    api
      .get<Segment[]>("/segments/")
      .then((res) => setSegments(res.data))
      .catch(() => setSegments([]));
  }, [loadMembers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter(
      (m) =>
        (!langFilter || m.preferred_language === langFilter) &&
        (!q || m.full_name.toLowerCase().includes(q) || (m.location ?? "").toLowerCase().includes(q))
    );
  }, [members, search, langFilter]);

  return (
    <div>
      <PageHeader
        eyebrow="Audiences"
        title="Who hears each message"
        subtitle="Your recipient directory and reusable segments, filtered by language and region."
        actions={
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-dark"
          >
            <UserPlus size={16} /> Add recipient
          </button>
        }
      />

      <h2 className="text-2xl font-semibold">Saved segments</h2>
      <p className="mb-4 text-sm text-muted">Reuse these when planning a campaign.</p>

      {segments.length === 0 ? (
        <EmptyState title="No segments yet" hint="Segments you create will appear here." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {segments.map((s) => (
            <div key={s.id} className="flex flex-col rounded-card border border-line bg-card p-6">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-xl font-semibold">{s.name}</h3>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper text-muted">
                  <Users size={18} />
                </span>
              </div>
              <p className="mt-4">
                <span className="font-serif text-4xl font-semibold">{s.member_count}</span>{" "}
                <span className="text-sm text-muted">recipients</span>
              </p>
              <div className="mt-5 flex justify-end border-t border-line pt-4">
                <Link
                  to="/campaigns/new"
                  state={{ prefill: { segment: s.id } }}
                  className="flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
                >
                  Use in campaign <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 className="mt-10 text-2xl font-semibold">Recipients</h2>
      <div className="mb-4 mt-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            placeholder="Search by name or location"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-full border border-line bg-card py-3 pl-11 pr-4 text-sm outline-none focus:border-brand"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {[{ value: "", label: "All languages" }, ...Object.entries(LANGS).map(([value, label]) => ({ value, label }))].map(
            (l) => (
              <button
                key={l.label}
                onClick={() => setLangFilter(l.value)}
                className={`rounded-full border px-4 py-2 text-sm font-medium ${
                  langFilter === l.value ? "border-brand bg-brand text-white" : "border-line bg-card hover:bg-paper"
                }`}
              >
                {l.label}
              </button>
            )
          )}
        </div>
      </div>

      {error && <ErrorState message={error} />}
      {loading && !error && <LoadingState label="Loading recipients..." />}
      {!loading && !error && filtered.length === 0 && (
        <EmptyState title="No recipients found" hint="Try another filter, or add a recipient." />
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="overflow-x-auto rounded-card border border-line bg-card">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-[0.15em] text-muted">
                <th className="px-6 py-4 font-medium">Name</th>
                <th className="px-6 py-4 font-medium">Language</th>
                <th className="px-6 py-4 font-medium">Location</th>
                <th className="px-6 py-4 font-medium">Consent</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr key={m.id} className="border-b border-line last:border-0">
                  <td className="px-6 py-4 font-medium">{m.full_name}</td>
                  <td className="px-6 py-4">{LANGS[m.preferred_language] ?? m.preferred_language}</td>
                  <td className="px-6 py-4 text-muted">{m.location || "-"}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {CONSENTS.filter((c) => m[c.key]).map((c) => (
                        <span key={c.key} className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-brand">
                          {c.label}
                        </span>
                      ))}
                      {!CONSENTS.some((c) => m[c.key]) && (
                        <span className="rounded-full bg-line px-2.5 py-0.5 text-xs font-medium text-muted">No consent yet</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAdd && <AddRecipientDialog onClose={() => setShowAdd(false)} onSaved={loadMembers} />}
    </div>
  );
}