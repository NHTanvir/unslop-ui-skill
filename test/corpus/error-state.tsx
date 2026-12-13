export function ErrorState({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4">
      <h2 className="font-semibold text-red-900">Something went wrong</h2>
      <p className="mt-1 text-red-900">{error.message}</p>
      <button type="button" className="mt-3 underline" onClick={retry}>
        Load the report again
      </button>
    </div>
  );
}

export function UploadError({ name, limit }: { name: string; limit: string }) {
  return (
    <p role="alert">
      {name} is larger than {limit}. Choose a smaller file, or split it in two.
    </p>
  );
}
