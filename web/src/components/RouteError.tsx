import { useRouteError } from "react-router";

export default function RouteError() {
  const e = useRouteError();
  const message = e instanceof Error ? e.message : "Something went wrong.";
  return (
    <div role="alert" className="h-full overflow-auto p-5 text-sm">
      <p className="font-semibold">This page crashed.</p>
      <p className="mt-1 font-mono text-xs text-muted">{message}</p>
      <a className="mt-3 inline-block underline" href="#/packages">
        Back to packages
      </a>
    </div>
  );
}
