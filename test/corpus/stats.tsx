// source: billing export of 2026-11-30, updated with every release
const numbers = [
  { value: "1,240+", label: "Paying teams" },
  { value: "99.9%", label: "Uptime in November" },
];

export function Numbers() {
  return (
    <dl className="flex gap-12">
      {numbers.map((item) => (
        <div key={item.label}>
          <dt className="text-sm text-slate-600">{item.label}</dt>
          <dd className="text-3xl tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
