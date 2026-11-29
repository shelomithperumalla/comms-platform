import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "../api/client";
import type { Campaign } from "../types";
import PageHeader from "../components/PageHeader";

const schema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  objective: z.string().min(5, "Please describe the objective"),
  location: z.string().optional(),
  segment: z.string().min(1, "Choose an audience"),
  scheduled_at: z.string().min(1, "Pick a schedule date and time"),
  channels: z.array(z.string()).min(1, "Choose at least one channel"),
  key_message: z.string().min(5, "Key message is required"),
});

type FormValues = z.infer<typeof schema>;
type Segment = { id: number; name: string; member_count: number };

const CHANNELS = [
  { value: "sms", label: "SMS" },
  { value: "email", label: "Email" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "push", label: "Push" },
];

const emptyValues: FormValues = {
  title: "",
  objective: "",
  location: "",
  segment: "",
  scheduled_at: "",
  channels: [],
  key_message: "",
};

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const inputClass =
  "w-full rounded-2xl border border-line bg-card px-4 py-3 text-sm outline-none focus:border-brand";

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium">{label}</label>
      {children}
      {error && <p className="mt-1.5 text-sm text-clay">{error}</p>}
    </div>
  );
}

export default function CampaignForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const navState = location.state as {
  campaign?: Campaign;
  prefill?: { key_message?: string; segment?: number };
} | null;
  const editing = navState?.campaign ?? null;
  const prefill = navState?.prefill;

  const [segments, setSegments] = useState<Segment[]>([]);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: emptyValues });

  useEffect(() => {
    api
      .get<Segment[]>("/segments/")
      .then((res) => setSegments(res.data))
      .catch(() => setSegments([]));
  }, []);

  useEffect(() => {
    if (editing) {
      reset({
        title: editing.title,
        objective: editing.objective,
        location: editing.location ?? "",
        segment: editing.segment ? String(editing.segment) : "",
        scheduled_at: toLocalInput(editing.scheduled_at),
        channels: editing.channels ?? [],
        key_message: editing.key_message,
      });
        } else {
      reset({
        ...emptyValues,
        key_message: prefill?.key_message ?? "",
        segment: prefill?.segment ? String(prefill.segment) : "",
      });
    }
  }, [editing, prefill, reset]);

  async function onSubmit(values: FormValues) {
    setError(null);
    const payload = {
      title: values.title,
      objective: values.objective,
      location: values.location ?? "",
      segment: Number(values.segment),
      scheduled_at: new Date(values.scheduled_at).toISOString(),
      channels: values.channels,
      key_message: values.key_message,
    };
    try {
      if (editing) {
        await api.patch(`/campaigns/${editing.id}/`, payload);
      } else {
        await api.post("/campaigns/", payload);
      }
      navigate("/campaigns");
    } catch {
      setError("Could not save the campaign. Check the fields and try again.");
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow={editing ? "Edit campaign" : "Create campaign"}
        title={editing ? "Refine this drive" : "Plan a new drive"}
        subtitle="Set the objective, audience, channels and schedule. Content comes next in the studio."
      />

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="max-w-2xl space-y-5 rounded-card border border-line bg-card p-6 md:p-8"
      >
        <Field label="Title" error={errors.title?.message}>
          <input {...register("title")} className={inputClass} />
        </Field>

        <Field label="Objective" error={errors.objective?.message}>
          <textarea {...register("objective")} rows={3} className={inputClass} />
        </Field>

        <Field label="Location">
          <input {...register("location")} className={inputClass} />
        </Field>

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Audience" error={errors.segment?.message}>
            <select {...register("segment")} className={inputClass}>
              <option value="">Select a segment</option>
              {segments.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.member_count} people)
                </option>
              ))}
            </select>
          </Field>

          <Field label="Schedule (date and time)" error={errors.scheduled_at?.message}>
            <input type="datetime-local" {...register("scheduled_at")} className={inputClass} />
          </Field>
        </div>

        <Field label="Channels" error={errors.channels?.message}>
          <div className="flex flex-wrap gap-2">
            {CHANNELS.map((c) => (
              <label key={c.value}>
                <input type="checkbox" value={c.value} {...register("channels")} className="peer sr-only" />
                <span className="inline-block cursor-pointer rounded-full border border-line px-4 py-2 text-sm font-medium text-muted peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white">
                  {c.label}
                </span>
              </label>
            ))}
          </div>
        </Field>

        <Field label="Key message" error={errors.key_message?.message}>
          <textarea {...register("key_message")} rows={3} className={inputClass} />
        </Field>

        {error && <p className="rounded-2xl bg-clay-soft p-3 text-sm text-clay">{error}</p>}

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-full bg-brand px-6 py-2.5 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {isSubmitting ? "Saving..." : editing ? "Update campaign" : "Save campaign"}
          </button>
          <button
            type="button"
            onClick={() => navigate("/campaigns")}
            className="rounded-full border border-line px-6 py-2.5 text-sm font-medium hover:bg-paper"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}