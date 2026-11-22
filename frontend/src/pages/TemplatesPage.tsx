import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "../api/client";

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
  body: string;
};

const fieldStyle = { width: "100%", padding: 8 };
const errorStyle = { color: "crimson", margin: "4px 0 0" };

function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { channel: "sms", language: "en" },
  });

  const channel = watch("channel");

  const loadTemplates = useCallback(() => {
    api
      .get<Template[]>("/templates/")
      .then((res) => setTemplates(res.data))
      .catch(() => setTemplates([]));
  }, []);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  async function onSubmit(values: FormValues) {
    setMessage(null);
    setError(null);
    try {
      await api.post("/templates/", {
        ...values,
        subject: values.subject ?? "",
      });
      setMessage("Template saved.");
      reset();
      loadTemplates();
    } catch {
      setError("Could not save the template. Try again.");
    }
  }

  return (
    <section style={{ maxWidth: 480, margin: "24px auto", textAlign: "left" }}>
      <h2>Create Message Template</h2>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div style={{ marginBottom: 12 }}>
          <label>Template name</label>
          <input {...register("name")} style={fieldStyle} />
          {errors.name && <p style={errorStyle}>{errors.name.message}</p>}
        </div>

        <div style={{ marginBottom: 12 }}>
          <label>Channel</label>
          <select {...register("channel")} style={fieldStyle}>
            <option value="sms">SMS</option>
            <option value="email">Email</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="push">Push notification</option>
          </select>
        </div>

        <div style={{ marginBottom: 12 }}>
          <label>Language</label>
          <select {...register("language")} style={fieldStyle}>
            <option value="en">English</option>
            <option value="te">Telugu</option>
            <option value="hi">Hindi</option>
            <option value="ta">Tamil</option>
          </select>
        </div>

        {channel === "email" && (
          <div style={{ marginBottom: 12 }}>
            <label>Subject</label>
            <input {...register("subject")} style={fieldStyle} />
          </div>
        )}

        <div style={{ marginBottom: 12 }}>
          <label>Message body</label>
          <textarea {...register("body")} rows={4} style={fieldStyle} />
          {errors.body && <p style={errorStyle}>{errors.body.message}</p>}
        </div>

        {message && <p style={{ color: "green" }}>{message}</p>}
        {error && <p style={{ color: "crimson" }}>{error}</p>}

        <button type="submit" disabled={isSubmitting} style={{ padding: "8px 16px" }}>
          {isSubmitting ? "Saving..." : "Save"}
        </button>
      </form>

      <h2>Templates</h2>
      {templates.length === 0 && <p>No templates yet.</p>}
      <ul>
        {templates.map((t) => (
          <li key={t.id}>
            <strong>{t.name}</strong> ({t.channel}, {t.language}): {t.body}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default TemplatesPage;