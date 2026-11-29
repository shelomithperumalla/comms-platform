import type { ReactNode } from "react";

export const inputClass =
  "w-full rounded-2xl border border-line bg-card px-4 py-3 text-sm outline-none focus:border-brand";

export default function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium">{label}</label>
      {children}
      {error && <p className="mt-1.5 text-sm text-clay">{error}</p>}
    </div>
  );
}