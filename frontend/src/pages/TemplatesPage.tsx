import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Pencil, Plus, Search } from "lucide-react";
import { api } from "../api/client";
import PageHeader from "../components/PageHeader";
import Modal from "../components/Modal";
import Field, { inputClass } from "../components/Field";
import { EmptyState, ErrorState, LoadingState } from "../components/StateViews";

const schema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters"),
  channel: z.enum(["email", "sms", "whatsapp", "push"]),
  language: z.string().min(2, "Choose a language"),
  subject: z.string().optional(),
  body: z.string().min(5, "Message body is required"),
});

type FormValues = z.infer<typeof schema>;

type Template = {
  id: number;
  name: string;
  channel: string;
  language: string;
  subject?: string;
  body: string;
};

const LANGS: Record<string, string> = { en: "English", te: "Telugu", hi: "Hindi", ta: "Tamil" };

const CHANNEL_FILTERS = [
  { value: "", label: "All" },
  { value: "sms", label: "SMS" },
  { value: "email", label: "Email" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "push", label: "Push" },
];

const channelBadge: Record<string, string> = {
  sms: "bg-sky-100 text-sky-800",
  email: "bg-violet-100 text-violet-800",
  whatsapp: "bg-emerald-100 text-emerald-800",
  push: "bg-amber-100 text-amber-800",
};

type Dialog = { mode: "new" } | { mode: "edit"; t: Template } | { mode: "preview"; t: Template } | null;

function TemplateFormDialog({
  template,
  onClose,
  onSaved,
}: {
  template: Template | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: template
      ? {
          name: template.name,
          channel: template.channel as FormValues["channel"],
          language: template.language,
          subject: template.subject ?? "",
          body: template.body,
        }
      : { channel: "sms", language: "en", subject: "", body: "" },
  });

  const channel = watch("channel");

  async function onSubmit(values: FormValues) {
    setError(null);
    const payload = { ...values, subject: values.subject ?? "" };
    try {
      if (template) {
        await api.patch(`/templates/${template.id}/`, payload);
      } else {
        await api.post("/templates/", payload);
      }
      onSaved();
      onClose();
    } catch {
      setError("Could not save the template. Try again.");
    }
  }

  return (
    <Modal
      title={template ? "Edit template" : "New template"}
      subtitle="Start from a proven structure and reuse it across campaigns."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field label="Template name" error={errors.name?.message}>
          <input {...register("name")} className={inputClass} />
        </Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Channel">
            <select {...register("channel")} className={inputClass}>
              <option value="sms">SMS</option>
              <option value="email">Email</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="push">Push notification</option>
            </select>
          </Field>
          <Field label="Language" error={errors.language?.message}>
            <select {...register("language")} className={inputClass}>
              {Object.entries(LANGS).map(([code, name]) => (
                <option key={code} value={code}>{name}</option>
              ))}
            </select>
          </Field>
        </div>
        {channel === "email" && (
          <Field label="Subject">
            <input {...register("subject")} className={inputClass} />
          </Field>
        )}
        <Field label="Message body" error={errors.body?.message}>
          <textarea {...register("body")} rows={5} className={inputClass} />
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
            {isSubmitting ? "Saving..." : "Save template"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function TemplatesPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState("");
  const [dialog, setDialog] = useState<Dialog>(null);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get<Template[]>("/templates/")
      .then((res) => {
        setTemplates(res.data);
        setError(null);
      })
      .catch(() => setError("Could not load templates. Is the backend running?"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter(
      (t) =>
        (!channelFilter || t.channel === channelFilter) &&
        (!q || t.name.toLowerCase().includes(q) || t.body.toLowerCase().includes(q))
    );
  }, [templates, search, channelFilter]);

  function useInCampaign(t: Template) {
    navigate("/campaigns/new", { state: { prefill: { key_message: t.body } } });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Templates"
        title="Reusable messages"
        subtitle="Start from a proven structure for awareness drives, alerts, education and announcements."
        actions={
          <button
            onClick={() => setDialog({ mode: "new" })}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-dark"
          >
            <Plus size={16} /> New template
          </button>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            placeholder="Search templates"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-full border border-line bg-card py-3 pl-11 pr-4 text-sm outline-none focus:border-brand"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {CHANNEL_FILTERS.map((c) => (
            <button
              key={c.label}
              onClick={() => setChannelFilter(c.value)}
              className={`rounded-full border px-4 py-2 text-sm font-medium ${
                channelFilter === c.value ? "border-brand bg-brand text-white" : "border-line bg-card hover:bg-paper"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorState message={error} />}
      {loading && !error && <LoadingState label="Loading templates..." />}
      {!loading && !error && filtered.length === 0 && (
        <EmptyState title="No templates found" hint="Try another filter, or create a new template." />
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {!loading &&
          filtered.map((t) => (
            <div key={t.id} className="flex flex-col rounded-card border border-line bg-card p-6">
              <span
                className={`w-fit rounded-full px-3 py-1 text-xs font-medium uppercase ${
                  channelBadge[t.channel] ?? "bg-line text-muted"
                }`}
              >
                {t.channel}
              </span>
              <button
                onClick={() => setDialog({ mode: "preview", t })}
                className="mt-3 text-left font-serif text-xl font-semibold hover:text-brand"
              >
                {t.name}
              </button>
              <p className="mt-2 line-clamp-4 flex-1 text-sm text-muted">{t.body}</p>
              <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.15em] text-muted">
                {LANGS[t.language] ?? t.language}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm font-medium">
                <button onClick={() => useInCampaign(t)} className="flex items-center gap-1.5 text-brand hover:underline">
                  Use in campaign <ArrowRight size={15} />
                </button>
                <button onClick={() => setDialog({ mode: "edit", t })} className="flex items-center gap-1.5 hover:text-brand">
                  <Pencil size={15} /> Edit
                </button>
              </div>
            </div>
          ))}
      </div>

      {dialog?.mode === "preview" && (
        <Modal
          title={dialog.t.name}
          subtitle={`${dialog.t.channel.toUpperCase()} - ${LANGS[dialog.t.language] ?? dialog.t.language}`}
          onClose={() => setDialog(null)}
        >
          {dialog.t.subject && <p className="mb-2 text-sm font-medium">Subject: {dialog.t.subject}</p>}
          <p className="whitespace-pre-wrap rounded-2xl border border-line bg-card p-4 text-sm leading-relaxed">
            {dialog.t.body}
          </p>
          <div className="mt-5 flex justify-end gap-3">
            <button
              onClick={() => setDialog({ mode: "edit", t: dialog.t })}
              className="rounded-full border border-line px-5 py-2.5 text-sm font-medium hover:bg-card"
            >
              Edit
            </button>
            <button
              onClick={() => useInCampaign(dialog.t)}
              className="rounded-full bg-brand px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-dark"
            >
              Use in campaign
            </button>
          </div>
        </Modal>
      )}

      {(dialog?.mode === "new" || dialog?.mode === "edit") && (
        <TemplateFormDialog
          template={dialog.mode === "edit" ? dialog.t : null}
          onClose={() => setDialog(null)}
          onSaved={load}
        />
      )}
    </div>
  );
}