import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "../api/client";

const schema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  objective: z.string().min(5, "Please describe the objective"),
  location: z.string().optional(),
  segment: z.string().optional(),
  key_message: z.string().min(5, "Key message is required"),
});

type FormValues = z.infer<typeof schema>;
type Segment = { id: number; name: string; member_count: number };

const fieldStyle = { width: "100%", padding: 8 };
const errorStyle = { color: "crimson", margin: "4px 0 0" };

function CampaignForm({ onSaved }: { onSaved: () => void }) {
  const [segments, setSegments] = useState<Segment[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  // Load the segments for the "Audience" dropdown
  useEffect(() => {
    api
      .get<Segment[]>("/segments/")
      .then((res) => setSegments(res.data))
      .catch(() => setSegments([]));
  }, []);

  async function onSubmit(values: FormValues) {
    setMessage(null);
    setError(null);
    try {
      await api.post("/campaigns/", {
        title: values.title,
        objective: values.objective,
        location: values.location ?? "",
        segment: values.segment ? Number(values.segment) : null,
        key_message: values.key_message,
      });
      setMessage("Campaign saved as draft.");
      reset();
      onSaved();
    } catch {
      setError("Could not save the campaign. Try logging in again.");
    }
  }

  return (
    <section style={{ maxWidth: 480, margin: "24px auto", textAlign: "left" }}>
      <h2>Create Campaign</h2>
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
          <label>Key message</label>
          <textarea {...register("key_message")} rows={3} style={fieldStyle} />
          {errors.key_message && (
            <p style={errorStyle}>{errors.key_message.message}</p>
          )}
        </div>

        {message && <p style={{ color: "green" }}>{message}</p>}
        {error && <p style={{ color: "crimson" }}>{error}</p>}

        <button type="submit" disabled={isSubmitting} style={{ padding: "8px 16px" }}>
          {isSubmitting ? "Saving..." : "Submit"}
        </button>
      </form>
    </section>
  );
}

export default CampaignForm;