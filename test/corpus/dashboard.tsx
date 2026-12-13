import { Card, CardContent, CardHeader, CardTitle } from "./card";

export function Dashboard({ totals, alerts }: { totals: { label: string; value: number }[]; alerts: string[] }) {
  return (
    <main className="mx-auto max-w-6xl space-y-8 p-6">
      <h1 className="text-2xl font-semibold tracking-tight">Orders this week</h1>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {totals.map((total) => (
          <Card key={total.label}>
            <CardHeader>
              <CardTitle className="text-sm text-slate-600">{total.label}</CardTitle>
            </CardHeader>
            <CardContent className="p-6 pt-0 text-3xl tabular-nums">{total.value.toLocaleString()}</CardContent>
          </Card>
        ))}
      </section>
      <Card>
        <CardHeader>
          <CardTitle>Needs attention</CardTitle>
        </CardHeader>
        <CardContent>
          {alerts.length === 0 ? <p>No late orders.</p> : alerts.map((alert) => <p key={alert}>{alert}</p>)}
        </CardContent>
      </Card>
    </main>
  );
}
