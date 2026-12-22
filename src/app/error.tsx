"use client";

export default function ErrorBoundary({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <main className="mx-auto grid min-h-[60vh] max-w-xl content-center gap-4 px-4" role="alert">
      <h1>HealthTrack could not load this page</h1>
      <p>Please try again. If the problem continues, contact your administrator.</p>
      <button className="auth-button w-fit" onClick={() => retry()}>Try again</button>
    </main>
  );
}
