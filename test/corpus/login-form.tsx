import { useState, type FormEvent } from "react";

export function LoginForm({ signIn }: { signIn: (email: string) => Promise<void> }) {
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));
    try {
      await signIn(email);
    } catch {
      setError(`We could not send a link to ${email}. Check the address and try again.`);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block" htmlFor="email">
        Work email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="jane@example.com"
        aria-describedby={error ? "email-error" : undefined}
        className="w-full rounded-md border px-3 py-2 outline-none focus-visible:ring-2"
      />
      {error && (
        <p id="email-error" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button type="submit">Send a sign-in link</button>
    </form>
  );
}
