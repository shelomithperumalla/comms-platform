import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "../api/client";
import type { Campaign } from "../types";

const schema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  objective: z.string().min(5, "Please describe the objective"),
  location: z.string().optional(),
  segment: z.string().optional(),
  scheduled_at: z.string().optional(),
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

// Turn the server's UTC time into the format a datetime-local box needs
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

const fieldStyle = { width: "100%", padding: 8 };
const errorStyle = { color: "crimson", margin: "4px 0 0" };

type Props = {
  editing: Campaign | null;
  onSaved: () => void;
  onCancelEdit: () => void;
};

function CampaignForm({ editing, onSaved, onCancelEdit }: Props) {
  const [segments, setSegments] = useState<Segment[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyValues,
  });

  // Load the segments for the "Audience" dropdown
  useEffect(() => {
    api
      .get<Segment[]>("/segments/")
      .then((res) => setSegments(res.data))
      .catch(() => setSegments([]));
  }, []);

  // When "Edit" is clicked, fill the form with that campaign
  useEffect(() => {
    if (editing) {
      setMessage(null);
      setError(null);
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
      reset(emptyValues);
    }
  }, [editing, reset]);

  async function onSubmit(values: FormValues) {
    setMessage(null);
    setError(null);
    const payload = {
      title: values.title,
      objective: values.objective,
      location: values.location ?? "",
      segment: values.segment ? Number(values.segment) : null,
      scheduled_at: values.scheduled_at
        ? new Date(values.scheduled_at).toISOString()
        : null,
      channels: values.channels,
      key_message: values.key_message,
    };
    try {
      if (editing) {
        await api.patch(`/campaigns/${editing.id}/`, payload);
        setMessage("Campaign updated.");
      } else {
        await api.post("/campaigns/", payload);
        setMessage("Campaign saved as draft.");
      }
      reset(emptyValues);
      onSaved();
    } catch {
      setError("Could not save the campaign. Check the fields and try again.");
    }
  }

  return (
    <section style={{ maxWidth: 480, margin: "24px auto", textAlign: "left" }}>
      <h2>{editing ? "Edit Campaign" : "Create Campaign"}</h2>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div style={{ marginBottom: 12 }}>
          <label>Title</label>
          <input {...register("title")} style={fieldStyle} />
          {errors.title && <p style={errorStyle}>{errors.title.message}</p>}
        </div>

        <div style={{ marginBottom: 12 }}>
          <label>Objective</label>
          <textarea {...register("objective")} rows={3} style={fieldStyle} />
          {errors.objective && (
            <p style={errorStyle}>{errors.objective.message}</p>
          )}
        </div>

        <div style={{ marginBottom: 12 }}>
          <label>Location</label>
          <input {...register("location")} style={fieldStyle} />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label>Audience</label>
          <select {...register("segment")} style={fieldStyle}>
            <option value="">-- Select a segment --</option>
            {segments.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.member_count} people)
              </option>
            ))}
          </select>
        </div>

        <div style={{ marginBottom: 12 }}>
          <label>Schedule (date and time)</label>
          <input
            type="datetime-local"
            {...register("scheduled_at")}
            style={fieldStyle}
          />
        </div>

        <div style={{ marginBottom: 12 }}>
          <p style={{ margin: "0 0 4px", fontWeight: 600, fontSize: "0.9rem" }}>
            Channels
          </p>
          {CHANNELS.map((c) => (
            <label key={c.value}>
              <input type="checkbox" value={c.value} {...register("channels")} />{" "}
              {c.label}
            </label>
          ))}
          {errors.channels && (
            <p style={errorStyle}>{errors.channels.message}</p>
          )}
        </div>

        <div style={{ marginBottom: 12 }}>
          <label>Key message</label>
          <textarea {...register("key_message")} rows={3} style={fieldStyle} />
          {errors.key_message && (
            <p style={errorStyle}>{errors.key_message.message}</p>
          )}
        </div>

        {message && <p style={{ color: "green" }}>{message}</p>}
        {error && <p style={{ color: "crimson" }}>{error}</p>}

        <div className="form-actions">
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : editing ? "Update" : "Submit"}
          </button>
          {editing && (
            <button type="button" className="ghost" onClick={onCancelEdit}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

export default CampaignForm;