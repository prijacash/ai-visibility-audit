"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <h1 className="display text-3xl">Something broke on this page</h1>
      <p className="mt-3 text-muted">
        The audit data is still on the server if the request finished. Try again.
        {error.digest ? ` Reference ${error.digest}.` : ""}
      </p>
      <button type="button" onClick={() => reset()} className="mt-6 rounded-full bg-teal px-4 py-2 text-sm font-semibold text-cream">
        Try again
      </button>
    </div>
  );
}
