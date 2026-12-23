export function ErrorAlert({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
    >
      {message}
    </div>
  );
}

export function StatusAlert({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="rounded-lg border border-accent/30 bg-accent-soft px-4 py-3 text-sm font-medium text-accent"
    >
      {message}
    </div>
  );
}
