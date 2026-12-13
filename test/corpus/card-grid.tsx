interface Plan {
  id: string;
  name: string;
  price: string;
  features: string[];
}

export function PlanGrid({ plans, onSelect }: { plans: Plan[]; onSelect: (id: string) => void }) {
  return (
    <ul className="grid gap-6 md:grid-cols-3">
      {plans.map((plan) => (
        <li key={plan.id} className="flex flex-col rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-baseline justify-between">
            <h3 className="text-lg font-semibold">{plan.name}</h3>
            <span className="rounded-full border px-2 py-0.5 text-xs">{plan.price}</span>
          </div>
          <ul className="mt-4 space-y-2 border-t pt-4">
            {plan.features.map((feature) => (
              <li key={feature} className="flex gap-2">
                <CheckIcon aria-hidden="true" className="size-4 shrink-0" />
                {feature}
              </li>
            ))}
          </ul>
          <button type="button" className="mt-auto rounded-lg border px-4 py-3" onClick={() => onSelect(plan.id)}>
            Choose {plan.name}
          </button>
        </li>
      ))}
    </ul>
  );
}
