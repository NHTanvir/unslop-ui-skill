interface Row {
  id: string;
  customer: string;
  total: string;
}

export function OrderTable({ rows, open }: { rows: Row[]; open: (id: string) => void }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-left tabular-nums">
        <thead>
          <tr>
            <th className="p-3">Customer</th>
            <th className="p-3">Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} onClick={() => open(row.id)} className="cursor-pointer hover:bg-slate-50">
              <td className="p-3">
                <a href={`/orders/${row.id}`}>{row.customer}</a>
              </td>
              <td className="p-3">{row.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
