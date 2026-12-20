export function Placeholder({ title, step }: { title: string; step: number }) {
  return (
    <div className="p-5 text-sm">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-1 text-muted">Coming in step {step}.</p>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="h-full overflow-auto p-5 text-sm">
      <h2 className="text-base font-semibold">Page not found</h2>
      <a className="mt-2 inline-block underline" href="#/packages">
        Go to packages
      </a>
    </div>
  );
}
