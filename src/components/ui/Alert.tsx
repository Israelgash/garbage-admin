export function ErrorAlert({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-[8px] border border-danger/30 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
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
      className="rounded-[8px] border border-cyan/30 bg-cyan-soft px-4 py-3 text-sm font-medium text-cyan-dark"
    >
      {message}
    </div>
  );
}
