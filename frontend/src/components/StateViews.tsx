export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return <p className="py-10 text-center text-sm text-muted">{label}</p>;
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-card border border-dashed border-line py-10 text-center">
      <p className="font-serif text-lg">{title}</p>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return <p className="rounded-card bg-clay-soft p-4 text-sm text-clay">{message}</p>;
}
