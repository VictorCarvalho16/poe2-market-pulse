import { MissingData } from "../data/load.ts";

export function Loading() {
  return <p className="status" role="status">Loading prices…</p>;
}

export function Failure({ error }: { error: Error }) {
  if (error instanceof MissingData) {
    return (
      <div className="status" role="alert">
        <h2>No prices yet</h2>
        <p>Download the data and build the prices, then reload:</p>
        <pre>npm run sync{"\n"}npm run price</pre>
      </div>
    );
  }
  return (
    <div className="status" role="alert">
      <h2>Could not load the prices</h2>
      <p>{error.message}</p>
      <button onClick={() => location.reload()}>Try again</button>
    </div>
  );
}
