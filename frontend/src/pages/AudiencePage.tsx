import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "../api/client";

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

const fieldStyle = { width: "100%", padding: 8 };
const errorStyle = { color: "crimson", margin: "4px 0 0" };

function consentText(m: Member) {
  const channels = [
    m.consent_email && "Email",
    m.consent_sms && "SMS",
    m.consent_whatsapp && "WhatsApp",
    m.consent_push && "Push",
  ].filter(Boolean);
  return channels.length ? channels.join(", ") : "no consent yet";
}

function AudiencePage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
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

  const loadMembers = useCallback(() => {
    api
      .get<Member[]>("/audiences/")
      .then((res) => setMembers(res.data))
      .catch(() => setMembers([]));
  }, []);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  async function onSubmit(values: FormValues) {
    setMessage(null);
    setError(null);
    try {
      await api.post("/audiences/", {
        ...values,
        phone: values.phone ?? "",
        location: values.location ?? "",
      });
      setMessage("Audience member saved.");
      reset();
      loadMembers();
    } catch {
      setError("Could not save. Check the fields and try again.");
    }
  }

  return (
    <section style={{ maxWidth: 480, margin: "24px auto", textAlign: "left" }}>
      <h2>Add Audience Member</h2>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div style={{ marginBottom: 12 }}>
          <label>Full name</label>
          <input {...register("full_name")} style={fieldStyle} />
          {errors.full_name && <p style={errorStyle}>{errors.full_name.message}</p>}
        </div>

        <div style={{ marginBottom: 12 }}>
          <label>Email</label>
          <input {...register("email")} style={fieldStyle} />
          {errors.email && <p style={errorStyle}>{errors.email.message}</p>}
        </div>

        <div style={{ marginBottom: 12 }}>
          <label>Phone</label>
          <input {...register("phone")} style={fieldStyle} />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label>Preferred language</label>
          <select {...register("preferred_language")} style={fieldStyle}>
            <option value="en">English</option>
            <option value="te">Telugu</option>
            <option value="hi">Hindi</option>
            <option value="ta">Tamil</option>
          </select>
        </div>

        <div style={{ marginBottom: 12 }}>
          <label>Location</label>
          <input {...register("location")} style={fieldStyle} />
        </div>

        <div style={{ marginBottom: 12 }}>
          <p style={{ margin: "0 0 4px" }}>Consent to be contacted by:</p>
          <label><input type="checkbox" {...register("consent_email")} /> Email</label>{" "}
          <label><input type="checkbox" {...register("consent_sms")} /> SMS</label>{" "}
          <label><input type="checkbox" {...register("consent_whatsapp")} /> WhatsApp</label>{" "}
          <label><input type="checkbox" {...register("consent_push")} /> Push</label>
        </div>

        {message && <p style={{ color: "green" }}>{message}</p>}
        {error && <p style={{ color: "crimson" }}>{error}</p>}

        <button type="submit" disabled={isSubmitting} style={{ padding: "8px 16px" }}>
          {isSubmitting ? "Saving..." : "Save"}
        </button>
      </form>

      <h2>Audience</h2>
      {members.length === 0 && <p>No audience members yet.</p>}
      <ul>
        {members.map((m) => (
          <li key={m.id}>
            {m.full_name} ({m.preferred_language})
            {m.location && ` - ${m.location}`}: {consentText(m)}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default AudiencePage;