import { MissingData, Unreachable } from "../data/load.ts";

export function Loading() {
  return <p className="status" role="status">Loading prices…</p>;
}

export function Failure({ error, onRetry }: { error: Error; onRetry: () => void }) {
  if (error instanceof MissingData) {
    return (
      <div className="status" role="alert">
        <h2>No prices yet</h2>
        <p>Prices update every hour. Please check back soon.</p>
        {import.meta.env.DEV && (
          <>
            <p className="muted">Development build: download the data and build the prices with one command, then reload.</p>
            <pre>npm run refresh</pre>
          </>
        )}
      </div>
    );
  }
  return (
    <div className="status" role="alert">
      <h2>Could not load the prices</h2>
      <p>{describe(error)}</p>
      <button onClick={onRetry}>Try again</button>
    </div>
  );
}

/** Says what went wrong in words a visitor can act on. */
function describe(error: Error): string {
  const status = /^HTTP (\d+)/.exec(error.message)?.[1];
  if (status) return `The server answered with an error (HTTP ${status}). It may be a temporary problem.`;
  if (error instanceof Unreachable) return "The server could not be reached. Check your connection.";
  return `Something went wrong: ${error.message}`;
}
