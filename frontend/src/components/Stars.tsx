export default function Stars({ value, count }: { value: number; count: number }) {
  if (count === 0) {
    return (
      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
        New
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink">
      <span className="text-amber-500" aria-hidden="true">★</span>
      {value.toFixed(1)}
      <span className="font-normal text-muted">({count})</span>
    </span>
  );
}
