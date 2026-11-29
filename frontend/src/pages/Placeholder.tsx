export default function Placeholder({ title }: { title: string }) {
  return (
    <div>
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p className="mt-2 text-muted">This screen is coming in a later phase.</p>
    </div>
  )
}
