import Link from "next/link";

export function Hero() {
  return (
    <section className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-[3fr_2fr]">
      <div>
        <h1 className="text-balance text-5xl font-semibold tracking-tight text-slate-950">
          Know which invoice is late before the client does
        </h1>
        <p className="mt-6 max-w-prose text-lg text-slate-700">
          Tally reads your bank feed every morning and lists the invoices that nobody has paid.
        </p>
        <div className="mt-8 flex gap-4">
          <Link href="/signup" className="rounded-md bg-emerald-800 px-5 py-3 text-white transition-colors hover:bg-emerald-900">
            Connect a bank account
          </Link>
          <a href="#how" className="px-5 py-3 underline">
            See how it works
          </a>
        </div>
      </div>
      <img src="/shots/late-invoices.png" width={640} height={480} alt="A list of three late invoices with the days overdue" />
    </section>
  );
}
