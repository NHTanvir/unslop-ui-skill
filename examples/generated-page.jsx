// What an agent often writes when the prompt is "make a modern landing page".
export function Page({ openDemo, launch }) {
  return (
    <main>
      <h1 className="bg-gradient-to-r from-purple-500 to-blue-500 bg-clip-text text-transparent">Unlock your potential</h1>
      <p>Lorem ipsum dolor sit amet</p>
      <div className="rounded-xl border p-6">
        <div className="rounded-xl border p-6 transition-all hover:shadow-lg">
          <div className="size-12 rounded-lg bg-purple-100"><BoltIcon /></div>
          <h3>⚡ Lightning fast</h3>
        </div>
      </div>
      <p>Trusted by 10,000+ teams</p>
      <div onClick={openDemo}>Watch the demo</div>
      <button type="button" className="outline-none" onClick={launch}>🚀</button>
      <a href="#">Pricing</a>
      <p role="alert">Oops! Something went wrong.</p>
    </main>
  );
}
