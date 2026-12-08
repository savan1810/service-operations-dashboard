type MetricCardProps = { label: string; value: string; detail: string };

export function MetricCard({ label, value, detail }: MetricCardProps) {
  return (
    <article className="card p-5">
      <p className="m-0 text-sm font-medium text-slate-600">{label}</p>
      <p className="my-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
      <p className="m-0 text-xs leading-5 text-slate-400">{detail}</p>
    </article>
  );
}
