import type { ReactNode } from "react";

export default function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-muted">{eyebrow}</p>
        )}
        <h1 className="text-4xl font-semibold leading-tight md:text-5xl">{title}</h1>
        {subtitle && <p className="mt-3 text-base text-muted">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}